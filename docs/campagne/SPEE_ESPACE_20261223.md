# SPEE : sortie de l'atmosphère et étoiles atteignables (23/12/2026)

Demande : voir les couches du ciel à chaque sortie de planète, et pouvoir identifier, viser et atteindre tout objet lointain.
Story : SPEE-CARRIERE-V35.

## Les étoiles sont des lieux

- `starfield.ts` : chaque point du ciel d'un système est un système de `frontier-v1`. Plus aucun point décoratif.
- Trois échelles de blocs, puis une quatrième, tiennent le ciel en quelques milliers de points : tout le voisinage, puis une étoile
  par bloc de plus en plus grand. L'étoile d'un bloc est aussi celle d'un de ses morceaux : une étoile vue reste au ciel quand on s'en approche.
- `glimpse(id)` donne la place, le nom et la lumière sans dessiner le système. `generateFrontier` lit la même source.
- Les 18 systèmes écrits à la main ont maintenant une place, tirée de leur carte.
- Autour du Soleil, le ciel reste celui du catalogue mesuré. Chaque étoile y mène au système placé dans sa direction.
- Sous le viseur : nom, distance en années-lumière, type. **T** y va (28 % en navette, 22 % en vaisseau-mère). Un monde devant le nez passe en premier.
- **C** nomme aussi les étoiles les plus proches.

## Les couches de l'air

`SkyShells.ts` les dessine par géométrie, sans marche dans le volume, du sol à l'orbite et autour des mondes voisins.
`data/airLayers.json` tient les hauteurs ; elles rétrécissent avec les petits mondes.

| Hauteur | Couche | Ce qu'on voit |
|---|---|---|
| 0 à 12 km | Troposphère | brume de la couleur de l'air du monde |
| à 50 km | Stratosphère | bande bleue froide vers 26 km |
| à 85 km | Mésosphère | nuages lumineux fins vers 83 km, surtout au crépuscule |
| à 600 km | Ionosphère | lueur de nuit à 96 et 250 km, aurores de 100 à 265 km |
| au-delà | Exosphère | dernier halo |

- Traverser vite l'air entre 16 et 105 km allume un feu autour de la coque et la fait trembler. « Animations réduites » coupe le tremblement et ralentit les flammes.
- La hauteur affiche le nom de la couche.
- Le globe gagne trois niveaux de détail quand on descend.

## Interprétation

Hauteurs calées sur l'atmosphère terrestre. Couleurs d'aurore, force des lueurs, seuils du feu, coûts et touche T : choix du projet.
Le feu apparaît aussi en montant, à cause des vitesses du jeu.

## Vérifications

- `tests/spee-starfield.test.mjs`, `tests/spee-air-layers.test.mjs`.
- Recette `qa-spee-exo-hunt.mjs atmosphere etoiles` ; `SPEE_QA_SOLEIL=1 qa-spee-vol.mjs` sur la version hors ligne.
- Captures : `production/qa/evidence/spee-espace-20261223/`.

## Limites

- Rendu vérifié sans carte graphique : aucune mesure d'images par seconde réelle.
- Près d'une planète, un sol très clair reste très lumineux de jour.
- En orbite terrestre, avant le premier passage en vue « Système », seules les 18 étoiles de la carte peuvent être visées.
- La persistance reste celle d'avant : relevés, systèmes visités et changements au sol, sous 512 Kio.
