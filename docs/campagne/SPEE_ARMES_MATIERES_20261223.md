# SPEE — armes : matières et formes reprises sur plusieurs références

Date : 23 décembre 2026. Suite de `SPEE_ARSENAL_20261222.md`, `SPEE_ARSENAL_TIR_20261222.md`
et `SPEE_MANIEMENT_20261223.md`.

## Matières

`app/game/spee/ExoMatter.ts` donne à chaque sommet une matière lue dans sa teinte : acier, bronze, os,
cuir, bois ou laque. Un seul matériau par arme la rend :

- grain en relief : fibres du bois, fissures de l'os, plis du cuir, acier brossé, patine du bronze ;
- arêtes frottées, creux encrassés ;
- reflet du ciel et du sol pris dans la lumière de la planète ;
- boîtes et tiges aux bords adoucis, pour que l'arête prenne la lumière.

Toutes les armes tenues, les lames de poignet, les canons, les armes de jet, les outils et les pièges
passent par lui. Les parties lumineuses restent intactes.

## Formes corrigées

Pour chaque arme, plusieurs vues ont été comparées (accessoire de tournage, réplique, dessin de production,
image de film). Ces images ont servi à l'étude et ne sont pas dans le dépôt.

| Arme | Correction |
|---|---|
| Lance de bronze | manche épais à relief d'écorce, fenêtre à trois signes, peau écailleuse à bords découpés, étages cannelés, ailettes couchées sur la hampe |
| Lance de l'exilé | fût ocre gravé entre deux ligatures obliques, deux boîtiers à fente rouge, nœuds barbelés, talon en fer de bêche |
| Lames en aiguille | segments obliques emboîtés au lieu de tiges lisses |
| Disque du chasseur | échancrures ouvertes sur le bord, bronze sombre, colonne de circuits et voyants, trous de doigts inégaux |
| Disque d'acier | deux croissants clairs, rotor riveté, fentes rayonnantes |
| Disque à roue | cinq ouvertures, seize dents |
| Étoile à six lames | six lames crantées dans le même sens, anneau ovale à incrustations d'ambre |
| Étoile à deux lames | déployée en S, épaules gravées, croissants dentés |
| Fusil à traits guidés | longue crosse gravée, platine à anneaux, garde en plumes |
| Canon de la ville | caisson plat sous des feuilles superposées, bouche à cadre clair |
| Canon jumeau et pistolet jumeau | moyeu denté, panneau de signes, cage à fentes, sabot d'épaule |

Défauts retirés en chemin : pointes flottantes sous les rails de cinq armes (fusil à traits guidés, fusil à lances,
canon tempête, canon à rails, lanceur de poignet), traits parasites sous deux autres, couvercle des tiges dessiné
deux fois.

## Limites

- Les règles de jeu ne changent pas : dégâts, portées et souffle sont ceux des lots précédents.
- Le reflet est celui d'un ciel et d'un sol simplifiés ; les objets voisins ne s'y voient pas.
- Une arme va d'environ 300 à 22 000 triangles, sans version allégée au loin. Aucune mesure sur vrai téléphone.
- Quand les références se contredisent, la version la mieux documentée a été retenue. Les dos et dessous
  jamais montrés sont extrapolés.

## Vérifications

- `tests/spee-exo-matter.test.mjs` : volumes fermés et tournés vers le dehors, matière de chaque teinte,
  parties lumineuses épargnées.
- Planches de tous les modèles et scènes du jeu : `production/qa/evidence/spee-armes-matieres-20261223/`.
