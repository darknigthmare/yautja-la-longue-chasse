# Personnalisation LOT10 — récupération des sources publiées

Le filtre **Archives → Sprites → Customisation · LOT10 · 8 vues / 2 équipements** expose les dix PNG ajoutés par la [PR #257](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257), figée au commit [`903bd5a2167b42fe30ac7c08e08495d63a7b481b`](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/903bd5a2167b42fe30ac7c08e08495d63a7b481b). La récupération part du commit de destination `c33e19e25d2ad570dd70fae141a41b4d54007833` de PR #256.

Les **10 393 848 octets natifs** sont conservés sans génération, retouche, miroir ni nouvelle extraction. Chaque PNG garde son chemin public publié, son SHA256 et son blob Git. Les nouvelles vues restent des références statiques, les armes restent des sources d’équipement ; aucun corps de PNJ, rig, cycle animé, comportement de combat ou défaut de sauvegarde de la branche productrice n’est importé.

## Sélection exacte

| Source | Nouveaux PNG LOT10 | Référence conservée | Interprétation |
| --- | ---: | --- | --- |
| Ancien athlétique | 3 : gauche, droite, dos | Face LOT09 | Trois angles d’une étude existante |
| Chasseresse athlétique | 2 : gauche, droite | Face LOT09 | La demande de dos a été refusée sans image |
| Jeune sang sec, novice adulte | 3 : gauche, droite, dos | Face LOT09 | Trois angles d’une étude existante ; le rang ne désigne pas un âge biologique |
| Ahab — lames de poignet NECA | 1 | Liens officiels et revue producteur | Un modèle constitué d’une paire de lames, avec ses racines visibles, sans gantelet |
| Exiled — Hook / War Club PHG | 1 | Liens officiels et revue producteur | Un modèle distinct du crochet Alpha |
| **Total** | **10** | **Trois faces LOT09 réutilisées** | **Huit angles de trois études et deux modèles d’équipement** |

La convention des profils est conservée : gauche signifie côté anatomique gauche visible et regard vers la gauche de l’image ; droite décrit l’inverse. Les trois faces LOT09 sont affichables directement dans **Bases natives de comparaison**, avec leur provenance épinglée. Les dix sources possèdent des fiches et identités distinctes sans remplacer les fiches précédentes.

Les tenues anthracite sont des créations du projet. Les surfaces cachées, plis arrière, détails latéraux, proportions fines et prises des armes gardent les limites indiquées par le producteur. Les marges parfois serrées et les faibles franges alpha natives sont conservées. Les statuts restent `generated-unvalidated` et `not-certified-1-to-1` ; la conservation des octets ne constitue pas une validation artistique humaine.

## Périmètre du delta

La comparaison `c741751e83c3b1f02a070aea1dd7ec6308de453c` → `903bd5a2167b42fe30ac7c08e08495d63a7b481b` contient un seul commit, dix nouveaux PNG et aucune ancienne image modifiée ou supprimée. Les dix chemins et leurs dix blobs étaient absents des **39 626 entrées** de l’arbre de destination, dont 39 622 blobs et quatre gitlinks. Le contrôle parcourt l’arbre Git complet, indépendamment des fichiers matérialisés dans le checkout.

Les compteurs de la branche productrice — 37 entrées d’équipement ou 17 images pour neuf études de corps — décrivent son catalogue global. Le présent raccord ajoute seulement les dix images de cette livraison. Les 2 794 fiches et 66 packs déjà présents sont conservés intégralement, dans leur ordre antérieur. La galerie compte désormais 2 804 fiches et 67 packs.

## Provenance et fichiers

- [`source-delivery.json`](source-delivery.json) : commit, arbre et comparaison GitHub observés.
- [`tree-comparison.json`](tree-comparison.json) : rapprochement avec l’arbre complet de la destination.
- [`baseline.json`](baseline.json) : empreintes SHA256 des 2 794 objets et 66 packs complets, ordre compris, avant raccord.
- [`manifest.json`](manifest.json) : sélection, métadonnées producteur, références, refus sans image et limites de l’import.
- [`source-files.json`](source-files.json) : empreintes des **39 fichiers copiés**, soit 35 chemins nouvellement publiés et quatre snapshots de catalogues/inventaires.
- [`known-tree.json`](known-tree.json) : 39 blobs déjà présents sur GitHub, réutilisables pour la publication de PR #256.
- [`import-source-snapshot.py`](import-source-snapshot.py) : vérifie tous les fichiers contre l’objet Git épinglé avant la copie et refuse tout écrasement de contenu différent.
- [`archiveRecoveredCustomisationPr257Lot10.json`](../../app/game/data/archiveRecoveredCustomisationPr257Lot10.json) : dix fiches consommées par la galerie.
- [`docs/customisation-lot10-delivery.md`](../../docs/customisation-lot10-delivery.md), [`production/customisation-lot10/`](../customisation-lot10/) et les fichiers `production/produced-arsenal/lot10-*` : documents producteur conservés à l’identique. Leurs tests et revendications de raccord concernent leur branche de production.
- [`source-records/`](source-records/) : copies exactes des deux catalogues et des deux inventaires LOT07 modifiés sur la branche productrice. Ces fichiers restent des preuves séparées ; les catalogues actifs et les anciens reçus de la destination restent inchangés.

Le volume copié depuis le producteur est de **10 859 576 octets**, PNG et documents compris. Aucune seconde copie des dix PNG ni des trois faces LOT09 n’est nécessaire.

## Contrôle de cette intégration

Le [reçu de vérification](verification.json) et le [résultat du banc combiné](qa/gallery/result.json) portent sur la galerie finale. **14 tests ciblés passent** : cinq contrôles LOT10, les cinq contrôles RTS V238 et les quatre contrôles des luminaires Badlands. Les assertions historiques excluent explicitement le seul nouveau pack LOT10, tout en gardant leurs empreintes exactes ; un nouveau contrôle vérifie les 2 794 fiches et 66 packs du baseline complet `c33e19e`.

Le navigateur exécute **73 contrôles**, décode 44 images — les dix nouvelles et les 34 sources du passage précédent —, vérifie les liens et références, les filtres par groupe et rôle, la pagination et les anciens compteurs. Les URL officielles sont vérifiées comme liens ; les trois faces LOT09 sont réellement décodées depuis leurs fichiers natifs locaux. Aucune erreur HTTP ou JavaScript n’est observée.

Les captures de [`qa/gallery/`](qa/gallery/) montrent le nouveau filtre, les deux équipements et trois comparaisons de vues avec leurs faces. Les dix nouvelles sources sont composées sur fonds clair, sombre et magenta, comme les neuf originaux/études RTS et Badlands rejoués dans la même passe. La revue visuelle assistant n’a pas constaté de grand halo opaque à l’échelle de ces captures ; elle ne certifie ni les pixels cachés ni la fidélité canonique. Les anciens reçus publiés restent des preuves de leurs snapshots respectifs et ne sont pas réécrits.

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/customisation-lot10-recovery-20261204.test.mjs tests/rts-v238-source-recovery-20261204.test.mjs tests/badlands-lighting-studies-20261204.test.mjs
CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-rts-v238-source-gallery-20261204.mjs /tmp/yautja-customisation-lot10-gallery-20261204 --with-lot10
```

Le [rapport de continuation](../../dlc/CUSTOMISATION_LOT10_20261204.md) et le reçu global `root-verification.json` complètent ces contrôles après le gel des sources et la vérification globale.
