# The Isles · terrain naturel (12 décembre 2026)

Demande du propriétaire : un terrain « moins cubique et plus naturel », une flore plus variée, et une meilleure
perspective pour le personnage 2D. Ce lot ne change que le **rendu**. Les règles (marche, escalade, couvert,
lignes de vue, sauvegarde, réseau) lisent toujours une hauteur par tuile et ne lisent aucun des fichiers ci-dessous.

## Ce qui change à l'écran

| Avant | Après |
|---|---|
| Colonnes carrées, une marche de 3 m par terrasse | Sol ouvert en pentes : une marche s'étale sur environ trois tuiles |
| Une teinte tirée au hasard par tuile (damier) | Couleurs fondues entre biomes, plaques claires, sombres et sèches, terre nue sur les pentes |
| Sol nu entre les arbres | Touffes, fougères, fleurs, pierres et arbustes semés par plaques, par type de sol |
| Arbres identiques au centre de leur tuile | Hauteur, largeur, place et teinte variables ; seconde couronne sur une partie des feuillus |
| Personnage 2D écrasé par l'inclinaison de la caméra, sans ombre | Plan étiré à sa hauteur dessinée, disque d'ombre au sol |

Les tuiles bâties (bâtiment, mur, toit, pilier, caisse, ruine), les lieux souterrains et les dénivelés de plus de
`cliffMeters` gardent une face verticale : falaises, quais et façades restent nets.

## Fichiers

- `app/game/isles/islesTerrainSurfaceV1.ts` : surface dessinée (neuf hauteurs par tuile, huit triangles), bruit de
  plaques, semis du couvert. Module pur, testé par `tests/isles-terrain-surface-v1.test.mjs`.
- `app/game/data/islesTerrainLookV1.json` : tous les réglages (seuil de falaise, terre nue, plaques, couvert par
  sol, variété des arbres, étirement et ombre des corps 2D).
- `app/game/isles/islesSceneV1.ts` : `buildZoneGeometry` dessine la surface ; arbres, props, couvert et corps sont
  posés dessus. Un corps au sol est dessiné à la hauteur de la surface ; l'écart avec la hauteur de règle (un quart
  de marche au plus) s'efface entre 0,6 m et 3,6 m au-dessus du sol, donc un saut reste continu.

## Limites connues

- Une terrasse de 3 m se dessine comme une pente, mais se franchit toujours par l'escalade : la règle n'a pas changé.
- La frontière entre une zone proche et une zone lointaine (tuiles fusionnées par deux) est fermée par un tablier
  vertical court, pas par un raccord exact.
- Les volumes de repli des corps (boîtes) ne sont pas concernés par l'étirement : il vise les plans 2D natifs
  (chasseur modulaire, chien de chasse).

## Vérification (12 décembre 2026)

- Tests : `tests/isles-terrain-surface-v1.test.mjs` (8), `isles-render-resources-v270`, `isles-shadow-reuse-v274`,
  `isles-vision-render-v272` : 38 réussis, 0 échec. Dix tests de `isles-render-resources-v270` échouaient déjà sur
  `main` (le faux moteur de rendu du test n'avait ni contexte ni envoi de texture) ; ils repassent.
- Navigateur : `scripts/qa-isles-archipelago-browser-v1.mjs`, captures avant/après dans
  `production/qa/evidence/isles-terrain-20261212/`.
- Navigateur : la recette passe 26 étapes puis s'arrête sur la prise de trophée (délai de 60 s dépassé). Sur `main`,
  dans le même conteneur, elle s'arrêtait une étape plus tôt (« la proie est abattue au plasma »). La prise de
  trophée n'a donc pas été observée ici, ni avant ni après ce lot.
- Chasseur 2D natif : `scripts/qa-isles-parity-v268.mjs` (vraie scène, vrai peintre modulaire) : 22 contrôles sur
  22 au second passage ; le premier s'est arrêté sur un délai de 25 s, comme un passage sur `main` (à une autre
  étape). Capture `apres-chasseur-2d-natif.png` : plan droit, ombre au sol.
- Performances (`scripts/perf-isles-archipelago-v1.mjs`, Chromium en rendu logiciel, même conteneur, une passe
  chacun ; tableaux complets dans `performance-avant.md` et `performance-apres.md`) :

| Lieu | Triangles avant → après | Images/s avant → après |
| --- | --- | --- |
| Verdant | 61 914 → 94 310 | 11,8 → 10,5 |
| Calder Midtown | 60 052 → 85 756 | 5,1 → 5,1 |
| Calder Downtown | 59 006 → 87 790 | 4,0 → 3,8 |
| Hollowpine forêt | 60 426 → 73 074 | 8,9 → 8,3 |
| Tallgrass savane | 51 254 → 64 882 | 8,6 → 8,4 |
| Shallows mer | 39 832 → 56 998 | 9,1 → 8,4 |

  Le rendu logiciel n'est pas celui d'une carte graphique : ces chiffres bornent le surcoût, ils ne prédisent pas
  la cadence chez un joueur. Aucune mesure sur matériel réel n'a été faite.
- Non vérifié : l'inventaire figé V113 (`docs/qa/current-integration-20261208`) n'a pas été régénéré ; son contrôle
  sera rouge tant que ce lot n'y est pas admis.
