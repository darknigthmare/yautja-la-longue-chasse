# Monde natal — Kit modulaire des lieux et grottes V241

Ce lot fournit **24 sprites indépendants**, issus de deux planches générées,
pour construire les entrées, structures et accessoires des lieux du monde
natal. Le jeu assemble les pièces séparément : il ne charge pas une image unique
représentant tout un village ou toute la capitale.

## Origine et continuité artistique

Les deux planches ont été produites avec la génération d’images intégrée, le
4 décembre 2026. Les prompts complets et les références sont conservés dans
[prompts.json](prompts.json). Les références de style et de matériau sont deux
ressources déjà présentes dans le jeu :

- [Relais des Ruines de la Première Cité V232](../../public/game/homeworld/traversal-v232/first-city-ruins-waystation.png).
- [Obélisque de chasse V231](../../public/game/homeworld/traversal-v231/ancient-hunt-obelisk.png).

Elles servent à conserver le basalte usé, les renforts de bronze ancien, les
formes anguleuses et les lumières ambrées. Les identités des clans et villages
proviennent des catalogues du jeu ; leurs bâtiments sont des adaptations
originales de ce lore. Les grottes comportent aussi des structures sculptées.
**Ce lot n’est pas une reconstitution certifiée 1:1 d’un lieu de film**, notamment
de *Predator: Badlands*. Aucune image du film n’est déclarée comme référence
visuelle directe de ces deux générations.

## Planches et découpe

| Source originale | Dimensions | Pièces extraites |
|---|---:|---:|
| [clan-components.png](clan-components.png) | 1448 × 1086 | 12 : socle, paroi arrière, deux piédroits, linteau, tour, paroi latérale, auvent, brasero, citerne, établi, stèle. |
| [cave-components.png](cave-components.png) | 1448 × 1086 | 12 : sol, paroi, angle de paroi, deux piédroits rocheux, linteau, escalier, pont, stalagmites, cristaux, évent, porte ancienne. |

Les originaux sont conservés. Le découpage utilise les **rectangles exacts
enregistrés dans le catalogue**, puis ajoute 16 pixels transparents sur chaque
bord. Il n’effectue ni repeinture, ni remplacement de l’alpha, ni recoloration.
Les pièces sont encodées en **WebP sans perte**, sans redimensionnement à cette
étape. Ce sont des images statiques ; leur nombre ne représente pas un nombre
d’animations.

Le [catalogue](catalogue.json) conserve, pour chaque pièce, son rectangle dans
la planche, ses dimensions, son pivot, sa largeur de dessin, les mesures d’alpha
et son SHA256. Les fichiers servis au jeu sont dans
[public/game/homeworld/instances-v241](../../public/game/homeworld/instances-v241).
Le registre léger utilisé par les compositions est
[homeworldInstanceArtV241.json](../../app/game/data/homeworldInstanceArtV241.json).

## Assemblages réellement placés

Le [catalogue des assemblages](../../app/game/systems/homeworldLandmarkAssembliesV241.ts)
répartit **345 pièces dans 24 ensembles extérieurs** : dix grottes, dix lieux de
clan, la maison du clan dans la capitale et les trois services historiques
(forges, trophées, chenil). Chaque pièce garde sa position, son pivot, sa couche
et, lorsqu’elle est solide, son empreinte physique.

Les piédroits et leur linteau restent liés au seuil réel. Sols, parois et toiture
forment des groupes structurels rigides ; tours, citernes et autres accessoires
peuvent occuper des positions distinctes autour du lieu. Les identifiants des
services existants sont conservés. Cette présentation ne crée pas de récompense
ou de service supplémentaire à elle seule.

## Références composées et reproductibilité

Depuis la racine du dépôt, avec les dépendances verrouillées du projet :

```bash
node tools/build-homeworld-instance-art-v241.mjs
node tools/compose-homeworld-landmarks-v241.mjs
```

Le premier outil reproduit les 24 découpes et leurs manifestes. Le second charge
les placements de production et produit trois références :

- [Grotte de la Couronne Froide — 13 pièces](assemblies/grotte-couronne-froide.png).
- [Clan des Citernes — 17 pièces](assemblies/clan-citernes.png).
- [Capitale et ses trois services — 45 pièces](assemblies/capitale-clan-et-services.png).

Le [manifeste des compositions](assemblies/manifest.json) référence les empreintes
des sources et des images. Chaque PNG possède un JSON adjacent contenant toutes
les positions, les pivots, les élévations et l’ordre de dessin. Réexécuter la
composition après toute modification de ces données pour actualiser les preuves.

Ces images reprennent la projection native (sol × 0,8, élévation × 0,6), les
pivots et les dimensions du renderer. Les sols sont dessinés en premier, puis
les autres pièces suivant la profondeur de leur pied. L’export Sharp effectue
un rééchantillonnage cubique et arrondit les coordonnées finales au pixel.

**Les compositions ne sont pas des captures natives du jeu.** Elles isolent les
pièces sur un fond sombre, sans terrain environnant, acteur, guidage ou variation
d’opacité liée à l’occlusion du chasseur. Elles permettent de comparer
l’assemblage à ses composants, mais ne prouvent pas à elles seules la traversée,
le chargement d’une instance, la sauvegarde, les performances ou le rendu du
navigateur au pixel près.

## État de validation

Les manifestes distinguent les contrôles techniques (dimensions, alpha visible,
marges et encodage) de la revue artistique. Les ressources et références
composées ont été inspectées visuellement pendant l’intégration ; cette
inspection ne constitue pas une validation humaine.

Les statuts demeurent `generated-awaiting-human-review`,
`humanArtisticValidation: false` et `canon1to1Validated: false`.
Les contrôles de placement et de collision sont définis séparément dans
[homeworld-landmark-assemblies-v241.test.mjs](../../tests/homeworld-landmark-assemblies-v241.test.mjs).
