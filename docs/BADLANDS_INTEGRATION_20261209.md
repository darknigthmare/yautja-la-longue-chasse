# Badlands — intégration du 9 décembre 2026

## Périmètre livré

Le lecteur Badlands accessible au Mausolée propose désormais **Héritages de Prime**, une expédition originale à côté des campagnes Weyland-Yutani (25 scènes) et Dek (44 scènes). Elle comporte **neuf définitions de scène, dont trois fins alternatives : sept scènes par parcours**. Le lecteur public est reconstruit dans `public/game/dlc/predator-badlands/index.html` et fonctionne hors ligne.

Dans le jeu natif, une nouvelle arène **Caverne ambrée · Yautja Prime** rejoint The PIT et les personnages articulés des scènes de chasse et du monde natal reçoivent une amélioration de l’inertie des dreadlocks.

Les images de ce lot sont des adaptations latérales de références inspectées. **Aucune n’est déclarée validée artistiquement ou fidèle 1:1 à un plan du film.** Les six sprites et quatre décors portent le statut `generated-review-pending`. Les pièces du film, les règles de gameplay et le serpent inventé ont des provenances distinctes dans le codex.

## Accès et parcours

Depuis un profil **Blooded** ou supérieur : **Mausolée → Grandes Chasses → Badlands → Jouer à Badlands → Héritages de Prime**. Le lecteur téléchargé directement donne également accès aux trois campagnes. Les sauvegardes restent séparées par campagne et par identifiant de chasseur transmis par le Mausolée.

| Étape | Scène | Action jouable |
|---|---|---|
| 1 | Le rivage des anciens | Explorer quatre plans, relever les points du littoral salin, voir les statues Amengi et le squelette côtier. |
| 2 | Une proie en cache une autre | Observer la succession des trois créatures puis rejoindre l’abri. Le scorpion est pour l’instant représenté par une trace de scanner. |
| 3 | La faille ambrée | Traverser les repères, utiliser les ancrages, contourner les piliers et déclencher la chute des cristaux. |
| 4 | La main et le tranchant | Activer l’appareil au deuxième plan, puis effectuer trois parades au signal doré. |
| 5 | Ce que les chasses laissent | Parcourir la salle des trophées, examiner les points et se réapprovisionner au râtelier. |
| 6 | Choisir sa chasse | Approcher la console du cockpit au deuxième plan et choisir la proie. Une annonce écrite de signature approchante se déclenche une fois. |
| 7a | Sous les strates | Affronter le serpent original. |
| 7b | La charge du troupeau | Affronter le Bone Bison. |
| 7c | Respecter l’invincible | Observer le Kalisk puis se retirer ; le combat ne peut pas le tuer. |

Le nouveau parcours utilise une édition de la base historique de Dek avec la main vide. L’arme est ensuite dessinée séparément selon son état réel. Il ne crée pas un nouveau personnage canonique ni un modèle articulé complet. Les 69 définitions de scènes historiques et le moteur archivé ne sont pas modifiés ; le lecteur courant charge des extensions de gameplay après ce moteur.

## Arsenal et interaction

| Commande | Fonction et règle |
|---|---|
| A/D ou flèches | Marcher ; les colonnes bloquent le déplacement au même plan. |
| Q / Espace / E | Changer de plan / sauter / utiliser ou franchir le passage. |
| F / V / R / H | Attaquer / changer d’arme / recharger l’arme / utiliser un soin. |
| 1 | Déployer ou ranger l’épée. Repliée, elle reste visible à la hanche et ne peut pas attaquer. Le déploiement est un changement d’état instantané avec VFX rouge. |
| 2 ou G | Grappin vers un ancrage accessible du même plan, traction progressive et consommation d’énergie. Il ne traverse pas une colonne et n’agit pas comme une téléportation. |
| 3 | Bouclier frontal rouge ; il consomme de l’énergie et laisse le dos exposé. |
| 4 | Piège triangulaire rouge à stock limité, délai d’armement et déclenchement de dégâts. Aucune immobilisation par filet n’est implémentée. |
| 5 / 6 | Lancer une lame / frapper avec la wristblade. Une frappe contre un pilier peut coincer la lame. |
| 7 / 8 / 9 | Détacher une lame coincée / récupérer une lame au sol une seule fois / recharger depuis la réserve. Le stock initial compte deux lames chargées et quatre de réserve. |
| 0 | Attaquer le cristal visé ; deux impacts déclenchent un avertissement avant sa chute. L’impact peut blesser joueur et ennemis. |
| M | Scan des cibles et objets proches avec réticules triangulaires. |
| L | Parade de l’épreuve dans sa fenêtre active. |
| P | Hologramme des proies. Le choix exige la proximité de la console et change réellement la scène suivante. |
| Tab / Arsenal | Accéder aux mêmes actions, au râtelier, à l’épreuve et à l’option de tunique. |
| Échap | Fermer la fenêtre active ou suspendre la simulation. Les minuteries sont figées. |

Les actions importantes disposent de boutons tactiles ou de boutons dans l’arsenal. Une action choisie dans l’arsenal ou l’hologramme pendant la pause reprend la simulation et s’exécute. Fermer simplement une fenêtre conserve la pause préalable.

Les nouvelles capacités technologiques sont disponibles dans l’expédition et les séquences appropriées de Dek. Elles ne sont pas ajoutées au personnage Weyland-Yutani ou aux séquences où l’équipement technologique de Dek n’est plus disponible. Les charges restantes passent aux scènes suivantes ; le râtelier assure le réapprovisionnement explicite.

## Codex et références

Le codex contient **26 entrées et 15 sources**, une recherche textuelle, un filtre par catégorie, les sources détaillées et les **100 illustrations** du lecteur : les 94 images existantes plus les six nouveaux sprites.

Les décisions de référence importantes sont documentées dans [BADLANDS_REFERENCES_20261209.md](BADLANDS_REFERENCES_20261209.md) :

- Les statues sont **Amengi**, selon la réponse du réalisateur ; elles ne sont pas étiquetées statues yautja.
- Le littoral reprend les strates inclinées, le sel, le calcaire et la mer décrits par The Yard. Cette région ne redéfinit pas toutes les autres régions du monde natal.
- La grotte emploie des cristaux ambrés sombres partiellement translucides, conformément au studio VFX.
- L’épée conserve une lame physique repliable. Son port à la taille est corroboré par la figurine Hot Toys, dont les photos sont marquées prototype.
- Le cockpit et la salle des trophées utilisent des concepts précoces de Benjamin Last ; leur géométrie finale n’est pas certifiée.
- Le bouclier rouge est une adaptation demandée pour le jeu. Le concept Wētā inspecté est bleu et ne prouve pas cette couleur dans le film.
- Le serpent vivant, les règles de l’épreuve et les règles de ressources sont des créations du jeu.

L’[inventaire de production](BADLANDS_PRODUCTION_20261209.json) relie chaque demande à ses sources, ses fichiers d’implémentation et ses limites.

## Images et exports

Les originaux sont dans `public/game/badlands-codex-20261209/` :

| Fichier | Format et dimensions | Usage |
|---|---|---|
| `prime-coast.png` | PNG 1672 × 941 | Rivage, mer, statues Amengi et squelette de fond. |
| `amber-cave.png` | PNG 1672 × 941 | Traversée, épreuve et arène native The PIT. |
| `kwei-trophy-room.png` | PNG 1672 × 941 | Salle des trophées. |
| `kwei-cockpit.png` | PNG 1672 × 941 | Cockpit. |
| `folded-sword.png` | PNG alpha 2172 × 724 | Épée repliée à la hanche. |
| `prime-serpent.png` | PNG alpha 2172 × 724 | Créature originale et carte de proie. |
| `prime-beetle.png` | PNG alpha 1361 × 1156 | Première créature de la succession. |
| `prime-lizard.png` | PNG alpha 2172 × 724 | Dernière créature de la succession. |
| `tunic.png` | PNG alpha 1086 × 1448 | Overlay de tenue dans l’expédition. |
| `dek-unarmed.png` | PNG alpha 1024 × 1536 | Édition de la base historique de Dek, main vide ; l’arme est une couche séparée. |

Les sprites disposent d’exports WebP limités à 1024 pixels sur le plus grand côté. Le build HTML embarque ces exports et les quatre décors WebP, ce qui réduit son poids sans toucher aux originaux. Les dimensions, empreintes et consignes de production sont conservées dans `runtime/new-sprites.json` et `runtime/new-backdrops.json`. Les références photographiques officielles consultées ne sont pas distribuées comme assets du jeu.

La tunique est un overlay statique de cette expédition : elle n’ajoute pas encore une nouvelle catégorie de vêtements au vestiaire du personnage natif. Le squelette et les statues sont inclus dans le décor côtier, pas exportés comme pièces indépendantes.

## Intégration native

**The PIT.** L’arène `arena-badlands-amber-cave`, numéro de catalogue 188, est enregistrée dans le catalogue, les associations de personnages et le rendu. Dek et Kwei peuvent y être associés. La nouvelle image fournit P0 et une bande de sol P4 ; P1, P2, P3 et P5 ne contiennent pas de nouveaux éléments. Les dangers sont désactivés pour le duel. Les cristaux destructibles du lecteur Badlands ne sont donc pas annoncés comme présents dans cette arène native.

**Dreadlocks.** Les ressorts existants reçoivent une impulsion bornée en fonction de l’accélération, du freinage et de la réception. Le changement de direction reprojette la vitesse précédente. Les téléportations et longues interruptions réinitialisent le mouvement secondaire. `dt=0` conserve strictement la pause. L’historique transitoire est exclu des checkpoints ; les collisions du rig restent gérées par le solveur existant. Les appels sans nouveau contexte restent compatibles.

Le rendu de l’arène a été vérifié avec son véritable moteur de production et l’asset servi en HTTP. Ce contrôle ne constitue pas un parcours complet du menu React de sélection ou de toutes les animations des combattants.

## Vérification

Les suites automatisées ont passé 101 tests de kit/expédition et de compatibilité des objectifs historiques, deux tests de rôles visuels, 88 tests du moteur historique, 13 tests natifs d’inertie/arène et deux contrôles historiques de ressorts/collisions. Les suites sont distinctes et ne constituent pas une mesure de couverture exhaustive.

Les commandes réexécutables se trouvent dans [le README du lecteur](../dlc/predator-badlands/runtime/README.md). Les preuves de navigateur et de rendu natif sont conservées dans `docs/badlands-qa-20261209/` avec leur périmètre et leur empreinte de build.

La recette finale du lecteur courant a passé **61 contrôles navigateur avec Chromium sans argument additionnel** : actions depuis pause, scan, épée, bouclier, tunique, collision des piliers, conservation des lames, cristaux, épreuve, choix de route, reprise de sauvegarde et largeur 390 pixels. Le test de sauvegardes hérité couvre désormais les trois campagnes, trois identités de stockage (dont l’accès direct), neuf sauvegardes et neuf reprises après fermeture complète de Chromium.

Deux exécutions intermédiaires ont rencontré un crash du processus Chromium, sans erreur JavaScript observée. La cause n’est pas établie. La recette finale du lecteur optimisé et le parcours de sauvegardes séquentiel ont réussi. Une largeur de viewport mobile ne vaut pas validation sur appareil physique.

La compilation complète de l’application et un test de bout en bout de tous ses modes n’ont pas été exécutés dans ce checkout partiel. Les tests de physique, d’arène, la vérification TypeScript ciblée, le moteur historique et les comportements du lecteur sont documentés séparément ; leurs succès ne sont pas présentés comme une validation de tout le projet.

## Éléments restant à réaliser ou à vérifier

1. **Scorpion et prédation animée.** Obtenir une image finale exploitable, produire son sprite puis les attaques/mises à mort. Le code actuel montre une succession de trois états avec trace intermédiaire.
2. **Skiff de Njohrr.** La source de l’artiste est identifiée, mais la silhouette complète n’a pas été inspectée. Aucun nouveau véhicule pilotable n’est annoncé.
3. **Astre proche.** Référence nécessaire pour sa taille, sa position et sa couleur ; aucun nom ou statut planète/lune n’est inventé.
4. **Accueil rituel de Dek.** Capture nécessaire pour la pose et le rythme avant création de l’introduction The PIT. Aucun nouveau sprite de mutilation n’est livré.
5. **Finition des animations.** L’épée possède deux états, la tunique un overlay statique, les créatures une image chacune. Ce lot ne comporte pas de cycles animés complets ni de vêtement natif articulé.
6. **Exactitude visuelle.** Comparer chaque reconstruction aux plans finaux, corriger les proportions et faire approuver les images avant de changer leur statut artistique.
