# SPEE V10.6 — Dépendances et incompatibilités

Les choix ci-dessous ciblent la première reconnaissance à Verdant. Ils précisent ce qui peut être testé dans une scène isolée et ce qui exige une décision avant raccordement au jeu. Les chemins et symboles de référence figurent dans [V10.2](SPEE_Systemes_Natifs_V102.md). Les règles de [cohabitation](SPEE_Architecture_Cohabitation_V82.md) et d’[isolation](SPEE_Sauvegardes_Cohabitation_V85.md) s’appliquent à tous les lots.

## 1. Décisions pour le parcours

| Sujet | Constat vérifié | Choix de conception et contrôle |
|---|---|---|
| Cycle de vie | Le mode historique peut persister des données à sa fermeture | Fermer la session native normalement avant de relever les empreintes témoins. Durant SPEE, aucun montage de l’ancien composant Isles, aucune écriture à destination du profil historique. Comparer les deux clés à la sortie avant de relancer le jeu. QA-003 à QA-006 |
| Catalogue | L’export de Base `77621eb9` échoue. Le corps d’une entité peut avoir plusieurs sources ou aucune correspondance | N’accepter que le couple révision et empreinte vérifié. Essai isolé sur `f25ac689`. Pour la production, corriger ou faire approuver explicitement un instantané compatible. Si l’identité manque, conserver la clé locale et désactiver la représentation concernée. QA-012 |
| Vaisseau | Les huit salles V21/V22 relèvent du vaisseau personnel. Le Clan Ship possède neuf salles distinctes | `avp-clan-mothership` est le porteur. Conserver séparément l’ID d’instance de l’appareil possédé, le poste, le siège, le pilote et le chargement. Sans appareil admissible ou quai libre, bloquer le départ. QA-015 et QA-019 |
| Géométrie | Les postes du plan 2,5D, les pixels d’écran et les distances natives du terrain n’ont pas la même unité | Calibrer la coque en mètres sur au moins deux repères indépendants avant de positionner seuil, siège et sas. Conserver la topologie des passages. L’empreinte au sol ne suffit pas pour déduire la hauteur d’une porte. QA-015 et QA-024 |
| Destination | L’ancien classeur de novembre, Verdant libre, la chasse inversée et l’archipel ont des références distinctes | Conserver la carte, le mode, la graine, la révision du générateur et les unités. Interdire la reprise sur la seule clé « Verdant ». QA-008, QA-013 et QA-020 |
| Rendu | Three.js 0.186.1 est déclaré. L’ancienne scène des Isles est déjà rendue | Tester Three et WebGL2 en premier, à dépendances constantes. Mesurer WebGPU à scène identique avant d’en faire une option. Un seul rendu actif, arrêt du son, des tâches et des entrées au changement. QA-004, QA-005, QA-035 |
| Identité visuelle | Un masque personnel peut avoir un ajustement spécifique et un autre corps peut utiliser des proportions de substitution | Relever la pose, le côté anatomique et la version de tête. Rendre une pièce spécifique quand le montage commun échoue. Conserver l’identité de l’objet et de sa teinte. QA-026, QA-039 et QA-055 |
| Physique et caméra | Un même personnage peut être vu en première ou troisième personne | Un seul état et une seule collision par action. Les mains visibles et le modèle extérieur partagent le même point de transfert. La caméra ne consomme aucune ressource. QA-028 et QA-036 à QA-038 |
| Anatomie | Six emplacements cosmétiques V180 coexistent avec sept emplacements fonctionnels, torse inclus | Garder deux tables, avec compatibilité par emplacement et côté. Ne pas inventer de prothèse pour un champ absent. Les conséquences d’un choix volontaire relèvent de la politique de clan. QA-054 à QA-057 |
| Population | Les correspondances de noms d’animaux et les fichiers disponibles divergent | Faire apparaître seulement une espèce correctement associée dans la scène de validation. Toute substitution est tracée comme provisoire et exclue d’un verdict 1:1. QA-018 et QA-024 |
| Droits | Les sommes de contrôle prouvent l’identité des fichiers lus | Exiger source, attribution, périmètre et autorisation d’utilisation par ressource avant diffusion. Aucune redistribution d’images, de modèles ou de sons dans le dossier. QA-001 et QA-024 |
| Progression | Les domaines campagne, Isles, PIT, guerre des clans et SPEE possèdent des règles propres | Un rapport de reconnaissance reste dans le profil SPEE. Une action confirmée porte un identifiant unique. Aucun déblocage, transfert d’honneur, progression ou crédit natif implicite. QA-009 à QA-011 et QA-063 |

## 2. Repères du terrain à reproduire

**Décision de préparation.** Commencer par `isles-verdant-free-v1` comme terrain témoin. La carte inverse à graine 7 sert de contre-exemple. L’archipel complet conserve son propre repère. Les témoins M3D-30 et M3D-31 sur l’intérieur de Port-Tahren et le karst en 9.8 se vérifient **séparément** sur l’archipel. Ils ne créent pas un raccourci de Verdant libre vers les coordonnées des zones 9.7 et 9.8.

| Témoin | Entrée | Valeur de référence | Échec à détecter |
|---|---|---|---|
| Autel libre | Tuile (560, 380) | X = 1 121 m et Z = 761 m | Décalage d’un mètre si le centre de tuile est oublié |
| Repaire libre | Tuile (300, 330) | X = 601 m et Z = 661 m | Axes inversés ou coordonnées de carte prises pour des mètres |
| Écart autel vers repaire | Déplacement en plan | ΔX = −520 m et ΔZ = −100 m, norme de 529,53 m à deux décimales | Mesure confondue avec la longueur du sentier |
| Surface de l’archipel | Plan 12 × 12,3, échelle 4 | 24 000 × 24 600 tuiles de 2 m, soit 48 × 49,2 km | Facteur appliqué deux fois ou bande des intérieurs ajoutée |

Proposition de banc d’essai local. Fixer l’origine de la scène libre au centre (1 000, 1 000) m. Pour ce test seulement, X croît vers l’est et Z vers le sud. L’autel doit alors donner Est +121, Nord +239 et le repaire Est −399, Nord +339. Le relief fournit la composante verticale. Ne pas déclarer le sol à une altitude nulle en l’absence de données. Le retour inverse doit retrouver les indices initiaux. Une erreur de sens doit échouer même si la distance scalaire reste bonne.

Pour tester les mathématiques du globe, utiliser des coordonnées synthétiques distinctes de la destination. Sur l’ellipsoïde défini dans [V2.1](SPEE_Terrain_Spherique_V21.md), l’équateur à longitude 0 et altitude 0 donne ECEF (6 378 137, 0, 0) m. Un mètre vers l’est ajoute un mètre à Y dans ce repère tangent. Vérifier également l’approche des deux pôles avec un méridien de référence explicite et le franchissement de ±180° par le trajet court. Conserver les états physiques en double précision. L’erreur locale aller-retour visée reste de 1 cm.

**Localisation terrestre non arrêtée.** La Bible situe The Isles sur Terre et le registre ne donne pas une transformation géographique complète. Avant de fixer le rectangle océanique, superposer son emprise orientée, les bordures, les îlots et les dégagements de vol à une couche côtière datée et autorisée. Refuser toute intersection avec les terres réelles. Enregistrer latitude, longitude, hauteur, convention de nord, datum, version et règle de transition. Une ancre expérimentale doit rester identifiable et révocable. La zone 9.6 et son ancienne piste ne garantissent pas la pose d’un appareil donné.

## 3. Sauvegarde et rétablissement

Après une sortie normale de l’ancien mode, relever l’existence et l’empreinte des valeurs `yautja-long-hunt.save` et `yautja.isles.profile.v1` sur des profils de test. L’absence d’une clé constitue un état à part entière. Ne conserver dans les preuves ni contenu de profil ni données personnelles. Le nom de schéma proposé reste `spee/save-v1`. La révision du catalogue, le repère et la dernière transition confirmée accompagnent chaque emplacement SPEE.

| Interruption simulée | État attendu après relance | État interdit |
|---|---|---|
| Annulation avant chargement de la scène | Le menu historique conserve les commandes. Les tâches tardives ignorent le chargement annulé | Deux boucles de rendu ou une écriture tardive |
| Arrêt entre réservation et transfert du siège | La dernière révision confirmée garde le propriétaire de la commande | Pilote à pied et assis simultanément |
| Perte de la tuile de collision pendant la descente | Attente contrôlée ou dernier point stable. La rampe reste verrouillée tant que la pose est incertaine | Contact décidé par une texture ou un relief provisoire |
| Rupture pendant le retrait du masque | La reprise résout un seul état parmi porté, en main et posé | Nouvel ID, double objet ou thermique actif sans capteur |
| Déconnexion après validation du rapport | Le même identifiant de rapport retrouve son reçu, sans second effet | Gain de campagne ou seconde attribution |
| Version de sauvegarde future ou données invalides | Préserver le fichier, expliquer le refus et proposer un autre emplacement sain | Réécriture automatique avec une version inférieure |

## 4. Seuils et mesure

Les hypothèses de [V5.8](SPEE_Optimisation_Multiplateforme_V58.md) restent des cibles. Mesurer le même trajet et les mêmes options, d’abord à froid puis à chaud, sur PC et téléphone identifiés. Séparer temps de trame, mémoire JavaScript, estimation des ressources graphiques, latence des tuiles et délais de reprise. Joindre médiane, p95, p99, durée, résolution, navigateur et profil. À 60 images/s le budget moyen est d’environ 16,67 ms, à 30 images/s de 33,33 ms. Indiquer « indisponible » quand l’API ne fournit pas une mesure.

Le [relevé historique de Verdant](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/qa/evidence/isles-performance-20261212/summary.md#L3) consigne 9,9 images/s, une médiane à 100 ms et un p95 à 117 ms pour la scène enregistrée. Ce point justifie une mesure précoce sur les appareils cibles. Il ne prédit pas les performances de la future scène. Dégrader d’abord la résolution interne, les reflets, les ombres et la densité décorative. Garder stables les collisions, les capteurs, les règles de visibilité et les identités.
