# SPEE V10.7 — Plan de production des modèles 3D

**Objet.** Préparer l’aller-retour vers Verdant avec le même pilote, le même appareil et le même équipement. Le premier essai proposé porte sur le passage du porteur équipé depuis le sas jusqu’au poste de pilotage. Il révèle les désaccords d’échelle, de posture et de profondeur avant la finition des surfaces. Toute création reste conditionnée au bilan de [SPEE_Manquants_3D_V104.md](SPEE_Manquants_3D_V104.md). Ce document ne livre aucun modèle, export, animation ni résultat de test en jeu.

## 1. Ordre des travaux

[modeles.csv](modeles.csv) contient 56 travaux de préparation et de contrôle. Les dépendances de la dernière colonne portent sur des lignes M3D et se lisent de gauche à droite comme des prérequis cumulatifs. Le champ `ticket` rattache chaque travail aux responsabilités de V8.9. Les prérequis techniques des tickets restent applicables en plus des liens entre modèles. I01 et G01 indiquent un domaine de rattachement pour les extensions et ne valent pas autorisation de développer ces extensions dans le premier lot.

| Lignes | Priorité | Sortie attendue |
|---|---|---|
| M3D-01 à 03 | P0 | Révision choisie, ressources et droits qualifiés, convention d’échelle testable |
| M3D-04 à 11 | P0 | Appareil pilotable identifié, coque et accès compatibles avec le plan, poste utilisable |
| M3D-12 à 22 | P0 | Morphologie, apparence fournie, visibilité FPS/TPS, équipement et gabarit chargé vérifiés |
| M3D-23 à 32 | P0 | Terrain, pose de l’appareil, couvert, appuis, observation, témoins d’accès et niveaux de détail |
| M3D-33 | P0 | Recette de l’aller-retour et preuves de retour au mode historique |
| M3D-34 à 48 | P1 | Faune et transports complémentaires, interactions facultatives, autres scènes des Isles |
| M3D-49 à 54 | P2 | Variantes, prothèses, support de monture et d’exposition, couverture étendue |
| M3D-55 et 56 | P3 | Autres mondes, DLC et créations originales par provenance et époque |

L’ordre global suit V10.0. Les priorités locales des annexes V9.3 à V9.8 n’imposent pas de combat, de trophée, de compagnon ni de prothèse pour réussir la reconnaissance initiale. La case, le camp et le karst sont des témoins techniques proposés par V5.3 et V6.6. S’ils restent indisponibles, consigner le périmètre réellement parcouru et garder leurs lignes ouvertes. La validation du trajet minimal ne clôt pas ces lignes.

## 2. Fiche à remplir par composant

| Rubrique | Contenu obligatoire pour accepter la pièce |
|---|---|
| Identité | Domaine, ID natif, liens Base avec statut et révision, œuvre, variante fonctionnelle, morphologie, côté anatomique, vue, niveau de détail |
| Provenance | Référence fournie ou création originale, chemin source, empreinte du contenu, auteur ou origine, droit d’adaptation et de diffusion applicable, restrictions |
| Mesure | Unité native, facteur appliqué, axes avant et haut, origine, pose de mesure, dimensions en mètres ou valeur inconnue, incertitude et justification par axe |
| Assemblage | Parent, pivot local, orientation, attaches, squelette et pose de repos, enveloppe de mouvement, volumes de collision et espace nécessaire pour utiliser l’objet |
| Rendu | Géométrie, indices, matériaux, UV, textures et espaces colorimétriques, versions de compression, modèle de détail, rendu FPS ou TPS |
| Mouvement | Actions prévues, clips disponibles, synchronisation des contacts, marqueurs visuels et sonores, validation à chaque reprise |
| Décision | Réemploi, adaptation, complément, création ou blocage, motif, responsable de revue, preuve et dernier état valide |

Les valeurs inconnues restent vides ou nulles. Pour chaque dimension distinguer mesure sur source, paramètre natif de jeu, estimation et dimension inconnue. Les pivots normalisés d’images et la taille d’affichage de la vue latérale ne fixent aucune épaisseur. Les droits d’une référence visuelle se vérifient indépendamment du droit d’utiliser un fichier source.

### Chaîne de production à appliquer après décision

1. Épingler les sources. Garder les originaux intacts et isoler la représentation de travail. Comparer les empreintes des fichiers réellement lus aux empreintes attendues. Un même contenu peut alimenter plusieurs identités.
2. Tester d’abord un seul élément représentatif à l’échelle de jeu. Déterminer le sens des axes avec trois repères non alignés, puis vérifier un quatrième repère indépendant. Examiner les deux côtés pour détecter les miroirs.
3. Pour chaque pièce autorisée, vérifier normales, faces dégénérées, orientations des surfaces, coutures UV, repères de matériau et transparence. Contrôler les poids de déformation, la validité des os référencés et la pose de repos. Documenter les chevauchements UV intentionnels.
4. Essayer les attaches sur toute l’amplitude des poses. Séparer maillage visible, volume physique, volume d’utilisation et zones de détection. Garder les attaches stables lorsque la géométrie est simplifiée.
5. Conserver un fichier éditable lorsqu’il est disponible et autorisé. Tester un export GLB métrique et, si compatible, les textures KTX2. Rouvrir l’export dans un environnement isolé, charger toutes ses dépendances et comparer positions, orientation, rendu et durée des clips à l’original.
6. Établir un manifeste trié par identité et représentation avec versions d’outils, paramètres, empreintes d’entrée et de sortie, dépendances et résultats. Si une dépendance critique manque, conserver le dernier ensemble validé. Ne jamais modifier automatiquement une référence visuelle pour faire disparaître un écart.

## 3. Appareil, plan et volumes de passage

La source `app/game/systems/shipLevelLayout.ts` décrit un plan de 4 000 × 1 500 unités SVG. Les niveaux de sol sont à 700 et 1 360. L’écart vertical de 660 unités ne détermine aucune hauteur canonique en mètres. Relever séparément la hauteur du porteur équipé, la profondeur des pièces et les dimensions de l’enveloppe extérieure. Établir le facteur de conversion et son incertitude avant tout ajustement de coque.

| Pont et ordre natif | Stations à conserver | Contrôle d’usage |
|---|---|---|
| Haut, de gauche à droite | `galaxy-map`, `wall-armory`, `clan-archives`, `appearance-forge` | L’accès à la carte ne suffit pas à prouver la présence d’un siège de pilotage. Vérifier la station retenue, l’espace devant le râtelier et la mezzanine |
| Bas, de gauche à droite | `trophy-hall`, `medical-bay`, `training-arena`, `launch-airlock` | Vérifier le balcon, le dégagement du lit, les plateformes et la sortie du sas |
| Liaisons | `west-shaft`, `east-shaft`, `archive-mezzanine`, `gallery-balcony` | Contrôler le raccord des échelles dans les deux sens et les seuils occupés |

Pour les modules V22, contrôler `floor-edge` et `gantry` en répétition horizontale, `service-ladder` en répétition verticale. Préserver la taille du module et traiter l’extrémité séparément. Vérifier les zones d’usage de `medbay-bed`, `armory-rack`, `archive-terminal` et `forge-station`. Le râtelier et le support de trophée restent vides tant que l’état d’inventaire ne leur attribue rien.

**Essai du passage chargé.** Mesurer la largeur et la hauteur libres au point le plus étroit de chaque section, avec la porte réellement ouverte. Soustraire l’encombrement maximal projeté du porteur équipé dans la même orientation. Une marge négative impose le refus. Une marge positive demande encore un balayage du volume pendant les rotations, la montée et la sortie du siège. Répéter en sens inverse, puis avec un obstacle temporaire. Vérifier que la charge reste au bon emplacement après un refus. Consigner le point de contact et sa pose, sans redimensionner le pilote.

**Essai du poste.** Fixer les repères bassin, yeux, pieds et mains au référentiel de l’appareil. Vérifier jambes, dos, parures et caméra lors de l’installation, du changement de vue et de la sortie. Un second pilote doit être refusé. Rampe et train disposent d’enveloppes mobiles séparées. Une alerte de terrain indisponible doit empêcher l’engagement de la manœuvre. Après désamarrage puis retour, les identités du Clan Ship et de l’appareil personnel restent traçables.

## 4. Chasseur, équipement et états

Le premier contrôle porte sur l’apparence fournie et documentée pour le chasseur de référence. Une variante non fournie et non couverte par les droits reste au stade documentaire. Les besoins ci-dessous sont des interfaces de contrôle, sans extrapolation des parties cachées.

| Sous-ensemble | Attaches ou volumes à vérifier | Essai de refus ou de reprise |
|---|---|---|
| Corps, jambes et pieds | Racine, bassin, plantes, portée du pas et enveloppe accroupie | Pente, départ sur marche, saut puis reprise au même appui |
| Tête, regard, mandibules | Centre des yeux, ouverture de bouche et volume du masque | Essayer tête tournée, masque en place puis retiré. Signaler toute géométrie inconnue |
| Dreads, parures, filet et plaques | Crâne, épaules, torse, bord des plaques, contacts avec le dossier | Rotation assise puis lever. Refuser toute intersection durable et tout trou à la dépose |
| Biomask | Repères sur tête, main et sol, couches endommagées | Interrompre chaque transfert. Reprendre à la dernière pose validée, avec une seule instance et le canal autorisé |
| Bras et matériel dorsal | Gauche et droite anatomiques, brassards, prises, dos et points de pivot des éléments fournis | Tester la portée vers les commandes, un passage bas et le changement de vue. Le canon au repos ne doit pas traverser le siège |
| Camouflage et thermique | Surfaces du porteur, accessoires, profondeur des objets occultants | Tester une paroi opaque, une branche proche et la pluie. Comparer profil actif, dégradation et retrait du masque |

Le changement FPS/TPS conserve l’action, les mains occupées et les états de dégâts. Le rendu peut masquer des surfaces à la première personne pour éviter de filmer l’intérieur du corps, avec contrôle des ombres et du reflet. N’ajouter aucune seconde collision ni aucun événement. Conserver les horloges PIT indépendantes. Les prothèses de P2 gardent les emplacements `leftArm`, `rightArm`, `leftLeg`, `rightLeg`, `leftEye` et `rightEye`. L’absence de `cyberneticsV180` et l’option naturelle restent valides.

## 5. Verdant et ressources témoins

Le registre [islesModelsV1.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesModelsV1.json) décrit l’avant en +Z et une correction de lacet pour certains modèles. Utiliser les paramètres natifs ci-dessous comme points de contrôle de l’import. Ils ne constituent pas des dimensions biologiques, des mesures du fichier brut ou des cotes officielles des œuvres.

| Candidat | Champ de référence natif | Vérification |
|---|---|---|
| Archéologue et braconnier | `height` de 1,68 et 1,78 | Mesurer pieds et sommet dans une pose comparable. Vérifier l’alignement de la course sur la marche |
| Jaguar, sanglier, crocodile | `length` de 1,9, 1,4 et 3,6 | Fixer les extrémités de mesure et la pose avant de comparer. Contrôler le mouvement par une source séparée |
| Autel | `height` de 3,4 | Vérifier l’assise, le niveau du sol et le raccord au site |
| Pickup, bateau, avion de brousse | `length` de 5,5, 14 et 13,3 avec `yaw` de 1,5708 | Appliquer une seule fois la correction d’orientation du modèle. La rotation de l’objet sur le terrain vient ensuite |

Conserver le plan local de V10.4 et tester la conversion des huit ancres en aller-retour avant l’ancrage terrestre. Une piste nommée ne suffit pas pour autoriser une pose. Le corridor d’approche, le train, la rampe et la zone de marche doivent être dégagés. Un relief de secours visible à basse résolution ne vaut pas collision disponible.

Le parcours d’appui de V7.3 prévoit deux arbres, trois branches, une falaise et le sol. Chaque prise doit être située sur une surface porteuse identifiable, posséder une normale, une largeur et un ID rattaché à l’arbre. Vérifier la prise sèche, sous la pluie, au changement de niveau de détail et après sauvegarde. Invalider une prise perdue avant le départ. Séparer les couches du karst et de la surface. Examiner le raccord au portail réel du registre, indépendamment du centre de la zone 9.8.

## 6. Seuils expérimentaux et preuves

Les seuils servent à déclencher des revues. Les deux premiers reprennent V5.9 et V5.3. Les autres sont proposés pour le premier essai et doivent être ajustés à la précision des sources et aux conditions de jeu.

| Contrôle | Repère d’essai | Procédure et limite |
|---|---|---|
| Silhouette et proportions | Intersection sur union ≥ 0,95 et erreur moyenne des repères ≤ 2 % de la hauteur | Comparer chaque vue calibrée séparément. Mesurer aussi l’écart maximal et signaler les parties cachées. Ne pas noter une vue de focale inconnue comme conforme |
| Transformation locale | Erreur numérique aller-retour ≤ 1 cm | Mesurer à des points indépendants. Distinguer cette erreur de celle du dessin source et de l’incertitude d’altitude |
| Échelle exportée | Écart ≤ 1 % sur une cote de jeu vérifiée | Comparer dans la même pose et sur le même axe. Si la cote est inconnue, laisser le contrôle ouvert |
| Attache rigide | Dérive ≤ 2 mm et ≤ 0,5° au réimport ou au changement de détail | Mesurer dans le repère du parent, à pose égale. Une pénétration visible impose une revue même sous le seuil |
| Contact en appui | Glissement ou flottement ≤ 1 cm sur une phase d’appui fixe | Comparer au support local, y compris si celui-ci se déplace. Exclure les phases de glisse intentionnelle documentées |
| Simplification visible | Commencer l’essai à 1 pixel d’erreur projetée | Examiner aller et retour avec hystérésis, puis le passage à travers un seuil. Garder les supports, les collisions et l’identité à tous les niveaux |

Conserver face, profils gauche et droit, dos, trois-quarts et dessus quand utile. Distinguer les vues d’atelier orthographiques des captures en jeu 16:9 en FPS, TPS, cockpit et approche aérienne. Enregistrer pour chaque prise la scène, le matériel, le champ de vision, la projection, la résolution, la distance, la lumière, la pose, l’instant, la météo, la graine et les révisions. Une image de référence doit être datée et attribuée à sa propre version. Une face non documentée reste inconnue ou explicitement originale. La revue humaine précise ce qui est validé, ce qui diverge et les points non comparables.

### Budgets d’essai de V5.8

| Profil | Cadence visée | Temps par image visé au p95 | Cache textures | Cache géométrie | Appels de dessin |
|---|---|---|---|---|---|
| Mobile | 30 i/s | 33,33 ms | 128 Mio | 64 Mio | 150 |
| PC standard | 60 i/s | 16,67 ms | 384 Mio | 192 Mio | 400 |
| PC élevé | 60 i/s | 16,67 ms | 768 Mio | 384 Mio | 700 |

Ces budgets portent sur la scène. Déduire le coût propre d’une famille en comparant deux passages identiques avec puis sans son rendu. Conserver simulation et collisions identiques. Relever mémoire décodée, textures résidentes, géométrie, appels de dessin par passe, triangles visibles, temps de décodage et d’envoi au GPU. Attendre les relevés sur appareils physiques avant de fixer un plafond de triangles par modèle.

Mesurer trois passages à froid et trois à chaud de dix minutes, puis trente minutes de charge continue. Consigner temps d’image p50, p95 et p99, pointes mémoire, pertes de contexte, retards de chargement et éventuelle croissance entre cycles. En cas de dépassement, réduire d’abord effets, ombres et détails distants. Rejouer le même trajet sans affaiblir les collisions ou supprimer une prise.

## 7. Clôture et reprise

À chaque transition, relever ID de l’appareil, place occupée, porteur, emplacement du masque, charge, support et rapport. Recharger avant et après validation, contrôler la reprise et rejouer le trajet inverse. Joindre les preuves de non-régression historique et des vingt alternances prévues par J01. Si un essai échoue, isoler la représentation fautive, revenir au dernier manifeste validé et conserver les sauvegardes historiques intactes.

**Prochaine décision.** Confirmer l’appareil réellement pilotable et ses mesures, puis sélectionner les pièces dont les sources et les droits permettent l’essai du sas. Le chantier graphique peut ensuite traiter les seules incompatibilités démontrées.
