# Homeworld V236 — trente objets actuels et leurs dérivés publiés

Ce lot récupère les **30 objets régionaux V236 toujours sélectionnés** par le
manifeste de PR255 au commit `375c8ae621231ec6de12f810e41655ec849e283c`.
Le catalogue artistique est inchangé depuis le relevé
`f40c3fc9595a28e9b5ee9dbeb7b6247a037aa867` : ces sources actuelles n’ont pas été
remplacées par les composants et compositions V241.

## Trente objets, soixante représentations

Chacune des dix régions possède un poste d’observation, un coffre de
ravitaillement et un mémorial. Pour chaque objet, la galerie donne accès au PNG
original final et au WebP de diffusion déjà publié par le producteur.

| Nature | Fichiers | Octets | Portée |
| --- | ---: | ---: | --- |
| PNG originaux | 30 | 68 162 674 | Trente objets fixes indépendants. |
| WebP dérivés | 30 | 7 152 836 | Les mêmes trente objets, avec réduction et encodage de diffusion. |
| Total | 60 | 75 315 510 | Soixante fiches pour trente objets, sans nouvelle génération. |

Le pack `homeworld-v236-pr255-sources-20261204` est accessible par le bouton
**Homeworld V236 · 30 PNG / 30 WebP**. Chaque dérivé renvoie à son PNG, avec
empreinte, dimensions et lien au commit source. Les groupes régionaux conservent
leurs trois sujets dans les deux formats. Les originaux sont des références ;
les dérivés sont des décors statiques.

Les WebP V236 ont un grand côté limité à 1 024 pixels et une qualité de 90 chez
le producteur. Ce sont des images **avec pertes**, différentes des composants
WebP sans perte de V241. La récupération conserve tous les fichiers publiés à
l’octet, sans nouvelle conversion. Les deux corrections de fond sélectionnées,
`cold-crown-cache` et `storm-chain-cache`, sont reprises dans leur version finale ;
aucun ancien essai n’est ajouté.

Les dix PNG de coffres et `first-city-ruins-archive` culminent à un alpha de 254,
sans pixel strictement opaque à 255. Cette propriété native est conservée.
Les fichiers ne sont pas des sources 4K. Ils ne constituent ni des lieux
canoniques certifiés, ni des personnages, ni des animations d’ouverture ou
d’activation.

## Provenance et installation

- [source-delivery.json](source-delivery.json) documente la version actuelle,
  les compteurs, les deux corrections retenues et l’absence d’import de gameplay.
- [source-files.json](source-files.json) vérifie **98 chemins installés**,
  issus de **68 chemins source** et de **67 blobs Git uniques**.
- [tree-comparison.json](tree-comparison.json) confirme l’absence des 60 chemins
  et de leurs blobs dans l’arbre complet de départ `8b944fe2` de la PR256.
- [known-tree.json](known-tree.json) réutilise les objets Git déjà publiés.
- [source-selection.json](source-selection.json) et
  [import-published-sources.py](import-published-sources.py) décrivent la copie
  vérifiée depuis le Git source, sans exécuter le code producteur.

Les originaux gardent leurs chemins `art-source/homeworld-traversal-v236/`.
Leurs trente miroirs publics sont des liens physiques dans ce chantier pour
éviter une deuxième occupation disque de 68 Mo ; la publication Git conserve
des fichiers ordinaires. Les trente WebP gardent leurs chemins publics natifs.
Le manifeste compact du moteur producteur et son outil de construction sont
conservés sous `source-records/`, comme preuves documentaires séparées.

Le raccord se limite à **Archives → Sprites**. Aucun sélecteur de sites,
renderer, placement, collision, interaction, progression ou sauvegarde de
PR255 n’est importé.

## Contrôles

Le test `tests/homeworld-v236-source-recovery-20261204.test.mjs` vérifie les
octets, formats, trente paires, dix régions, corrections finales, correspondance
au manifeste compact actuel et exclusion des consommateurs PNJ.

Le banc de galerie commun décode les 60 images et leurs références, exerce
les filtres et les quatre pages, conserve les liens de provenance, et compare
trois paires sur fonds clair, sombre et magenta. La planche des trente originaux
permet leur revue visuelle. Le reçu combiné est
[qa/gallery/result.json](../homeworld-v241-recovery-20261204/qa/gallery/result.json).
Le contrôle de ce lot est [verification.json](verification.json) ; le contrôle
global reste [root-verification.json](../homeworld-v241-recovery-20261204/root-verification.json).

Les statuts de production restent `generated-awaiting-human-review`, sans
validation humaine ni certification canonique 1:1. L’intégrité, le décodage et
la revue visuelle de l’assistant sont des preuves distinctes.
