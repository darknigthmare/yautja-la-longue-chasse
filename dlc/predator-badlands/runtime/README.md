# Badlands dans la galerie Yautja

Le lecteur public démarre les deux campagnes de la v0.2 reconstruite et l’expédition originale **Héritages de Prime**, ajoutée le 9 décembre 2026. Il réutilise le moteur et les données de l’archive, puis charge ses extensions de gameplay, de codex et de présentation depuis ce dossier. Les versions historiques ont leur propre lanceur.

## Jouer

Un chasseur de rang **Blooded** ou supérieur peut examiner le piédestal Badlands dans la deuxième alcôve des **Grandes Chasses** au Mausolée. Le bouton **Jouer à Badlands** ouvre le choix entre Weyland-Yutani (25 scènes), Dek (44 scènes) et Héritages de Prime (six étapes suivies d’une des trois chasses proposées au cockpit). Pour jouer directement après téléchargement, ouvrir le [lecteur autonome](../../../public/game/dlc/predator-badlands/index.html).

L’expédition ajoute le littoral de Yautja Prime, la grotte ambrée, une épreuve de parades, la salle des trophées et le cockpit. Son arsenal comprend l’épée repliable, le grappin, le bouclier frontal, les lames à réserve finie, les pièges et le scan. Le [rapport d’intégration](../../../docs/BADLANDS_INTEGRATION_20261209.md) décrit les commandes, les sources et les limites de chaque réalisation. Les références encore insuffisantes ne sont pas déclarées fidèles 1:1.

| Weyland-Yutani au laboratoire | Dek et Bud sur Genna |
| --- | --- |
| ![Campagne Weyland-Yutani, Tessa dans son chargeur au laboratoire](apercus/weyland.webp) | ![Campagne de Dek, Bud et le camp dans la forêt de Genna](apercus/dek.webp) |

Le codex propose 26 fiches sourcées et une recherche. La section « Illustrations et variantes » réunit les 94 images de l’édition précédente et les six nouveaux sprites. Chaque vignette utilise les mêmes données d’image que le jeu. Les aperçus ci-dessus et [l’ancien codex illustré](apercus/codex.webp) documentent l’édition précédente ; les captures du nouveau lot se trouvent dans [les preuves du 9 décembre](../../../docs/badlands-qa-20261209/).

## Construction

Depuis la racine du dépôt, exécuter `python3 dlc/predator-badlands/runtime/build.py`. Le fichier produit est `public/game/dlc/predator-badlands/index.html`. Il fonctionne aussi après téléchargement, sans serveur et sans accès réseau. L’option `--check` compare ses octets à la construction courante.

Le lecteur charge chaque atlas une seule fois. Les rectangles du manifeste conservent les proportions des sujets sur les quatre plans de jeu. Les nouvelles images transparentes sont exportées en WebP à partir des PNG originaux par `node dlc/predator-badlands/runtime/export_new_sprites.mjs` (Sharp est une dépendance du projet). Le build HTML réutilise les exports committés et reste indépendant de Sharp. Les changements de pose correspondent aux états de jeu, sans interpolation entre les images documentaires.

## Images

Le codex réunit les 76 cadres de l’atlas principal et les 18 variantes du supplément. Douze variantes du supplément apparaissent aussi dans les scènes de la campagne, dont le nid du vautour, les ossements du champ de Spike Pods et les accessoires du laboratoire. [Notes sur les variantes](VARIANTES.md)

L’atlas principal comporte 76 cadres. Les 70 sources réutilisées incluent les personnages, les variantes d’attaque, la flore, les accessoires, les deux vaisseaux de la famille de Dek et la capsule. La sélection distingue notamment les jambes autonomes, le portage de Thia, le garde du clan et l’armure organique de Dek. Smyth et son unité représentent les synthétiques de terrain. Les états de Dek et de ses compagnons suivent les chapitres des données historiques.

Les six dessins complémentaires de l’édition précédente se trouvent dans `originals/`. La consigne de génération demandait une planche de six objets isolés en trois quarts pour le jeu latéral, avec un éclairage industriel diffus et des silhouettes entières. Les sujets étaient le débris orbital, la sonde de prélèvement, le médi-kit intact, sa version récupérée, la lame improvisée et le pupitre de pilotage. Les découpes conservent un canal alpha. Ces six accessoires comprennent des détails interprétés pour leur fonction ludique.

Chaque entrée de `sprites.json` indique le fichier source, son SHA-256, le rectangle de découpe et le libellé de production. Pour recréer l’atlas depuis un checkout contenant ces sources, exécuter `python3 dlc/predator-badlands/runtime/pack_sprites.py` avec Pillow, puis reconstruire le lecteur. Le build HTML courant réutilise les atlas committés et n’a aucune dépendance Python externe.

Les sources de visuels et les variantes antérieures figurent dans [l’index des 166 sprites](../../../art-source/project-recovery-20261117/badlands-october/INDEX_SPRITES_CONVERSATION.md) et le [complément V15](../../../art-source/predator-badlands/v15/README.md). Les équipes de production documentent les silhouettes et le travail sur les créatures dans leurs [extraits de Wētā FX](https://www.youtube.com/watch?v=j2VHrjz2az8) et le [dossier The Yard VFX](https://theyard-vfx.com/2026/01/20/inside-the-vfx-of-predator-badlands/). La vérification artistique plan par plan reste ouverte.

Les 18 entrées du deuxième atlas couvrent treize familles de détails du relevé V14. L’Elephant Tree, la quatorzième, utilise son dessin existant. Douze variantes du supplément apparaissent aussi en scène. Les planches maîtresses, les découpes et les limites de chaque restitution sont consignées dans [les notes des variantes](VARIANTES.md).

Les décors du clan, du laboratoire et de la forêt proviennent des panoramas Badlands déjà peints pour les arènes du projet. Leurs fichiers source et leurs empreintes figurent dans [l’inventaire des décors](backdrops/sources.json).

Les nouveaux décors de Prime et du vaisseau, les créatures et les éléments de tenue disposent de leurs propres inventaires : [new-backdrops.json](new-backdrops.json) et [new-sprites.json](new-sprites.json). Les originaux PNG sont conservés dans `public/game/badlands-codex-20261209/`. Leur statut reste `generated-review-pending`.

## Contrôles

- `node --test dlc/predator-badlands/runtime/tests/roles.test.mjs` vérifie les identifiants de rendu de tous les ennemis et équipements ainsi que les acteurs et objectifs des trois campagnes.
- `node --test dlc/predator-badlands/runtime/tests/hunt-kit.test.mjs` vérifie les règles d’arsenal, les collisions, ressources, sauvegardes, parades, choix de route, annonces et les 69 objectifs historiques avec les extensions actives.
- `python3 dlc/predator-badlands/runtime/tests/check_codex_assets.py` vérifie les images originales et leurs exports, les dimensions, empreintes et transparences ainsi que les 26 fiches du codex (Pillow requis).
- `python3 dlc/predator-badlands/runtime/tests/check_images.py --sources` vérifie les rectangles, leur séparation, les canaux alpha, les références aux planches et les empreintes déclarées. Ce contrôle utilise Pillow et le checkout complet des images.
- `python3 dlc/predator-badlands/runtime/build.py --check` contrôle le lecteur HTML autonome.
- `python3 dlc/predator-badlands/runtime/tests/test_player.py` vérifie dans Chromium le jeu hors ligne, les trois campagnes, neuf reprises sur disque, l’isolation entre chasseurs et les pixels de chaque vignette du codex. Ce test utilise Playwright.
- `python3 dlc/predator-badlands/runtime/tests/test_codex_player.py` parcourt les commandes réelles de l’expédition, les panneaux, les cristaux, l’épreuve, la sélection de proie et la largeur 390 pixels. Il produit un rapport avec empreinte du lecteur et des captures ; `BADLANDS_QA_OUTPUT` choisit le dossier de sortie.
- `node --test tests/hunter-dread-inertia-v1.test.mjs tests/pit-badlands-amber-cave-v1.test.mjs tests/pit-arena-extensions.test.mjs` vérifie les raccords natifs associés au lot.

Les deux tests navigateur acceptent `CHROMIUM_PATH` pour un binaire existant et `CHROMIUM_ARGS` pour des options explicites. Les exécuter séquentiellement évite de cumuler les moteurs de rendu sur une machine contrainte. Les tests de moteur et de navigateur ne certifient pas la fidélité artistique.

## Sauvegardes

Le Mausolée transmet l’identifiant `createdAt` de la sauvegarde hôte au lecteur. Chaque profil dispose de ses propres emplacements manuels, automatiques et de secours par campagne. L’ouverture directe sans identifiant conserve les clés historiques v0.2 et la reprise v0.1. Le jeu accepte le message de suspension du parent de même origine et mémorise la progression à la fermeture.
