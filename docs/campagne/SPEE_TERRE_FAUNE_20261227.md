# SPEE · la Terre à pied : bêtes, pierres, lumière, herbe et forêts

Story : SPEE-TERRE-V30. Demandes du 26/12 (modèles) et du 27/12 (huit technologies).

## Ce qui change

- **Bêtes** : 146 corps sculptés servent aussi à SPEE (`EarthHerd.ts`), sept corps ajoutés (loup, sanglier, cinq petits).
  Oreilles traversées par la lumière, poil éclairé à contre-jour.
- **Défaut réparé** : dans le lot précédent, les pattes d'un flanc de chaque bête n'étaient attachées à aucun os.
  Les fichiers sont régénérés et `spee-earth-herd` contrôle ce point. The Isles emploie les mêmes fichiers.
- **Minerais** : roche mère et cristaux propres à chaque minerai (`fieldStone.ts`).
- **Herbe** : brins en vraie géométrie, par biome, courbés par le vent et par les pas (`EarthGrass.ts`).
- **Forêts** : chênes, résineux, grands arbres de jungle, acacias, palmiers (`treeShapes.ts`, `EarthWoods.ts`).
  Le biome, la latitude, l'altitude et l'éclaircie choisissent l'essence.
  Chaque arbre a sa place fixe sur le globe (`earthForest.ts`) : on le retrouve d'où que l'on vienne.
  Les troncs dévient le marcheur sans le bloquer ; le retour automatique les contourne.
- **Embruns et poussière** : souffle de la coque sur l'eau et le sol, course, troupeaux (`Spray.ts`). Aussi sur les mondes lointains.

## Les huit technologies demandées

| Technologie | Mondes lointains | Terre à pied | The Isles, à hauteur d'œil |
|---|---|---|---|
| Albédo | existait | existait | existait |
| Instances GPU | existait | existait, étendu à l'herbe et aux arbres | existait |
| Ombres portées (shadow maps) | existait | **ajouté** | existait |
| Diffusion atmosphérique | existait | existait | existait |
| Lumière à travers la matière (SSS, approché) | existait (peau) | **ajouté** : oreilles, herbe, feuilles | non : corps animés en images ou petits modèles |
| Embruns et particules | **ajouté** | **ajouté** | existait (pluie, poussière, cendres) |
| Rayons de soleil (god rays) | existait | **ajouté** | sous l'eau seulement |
| Courbe de film | existait | **ajouté** | **ajouté** (`islesFilmV1.ts`) |

Sur Terre, le réglage « éco » garde l'ancienne image : ni ombres, ni courbe, ni herbe ; forêt courte (110 m).
La courbe s'efface la nuit, sous terre et sous l'eau, pour garder les ombres lisibles.
Les visions du masque et la carte des îles gardent leurs couleurs : la courbe n'agit qu'en vue normale, à hauteur d'œil.

## Coût des arbres

Triangles par arbre, de près / à mi-distance / au loin : chêne 12 700 / 2 180 / 378, résineux 8 928 / 2 106 / 190,
jungle 13 312 / 2 706 / 450. Au plus 60, 320 et 4 200 arbres par niveau. Aucune mesure sur une vraie carte graphique.

## Interprétation et limites

- Paysages réels : aucune référence de franchise à reproduire. Formes, densités et couleurs sont interprétées.
- Aucun arbre dans les villes ni sur les bases bâties. Le vaisseau traverse les cimes ; elles s'ouvrent à 15 m autour de lui.
- L'horizon reste nu au-delà de la portée de la forêt.

## Preuves

- `tests/spee-earth-woods.test.mjs`, `tests/spee-earth-herd.test.mjs`, `tests/spee-field-kit.test.mjs`, `tests/isles-film-v1.test.ts`.
- Captures (rendu logiciel) : `production/qa/evidence/spee-terre-20261227/`.
