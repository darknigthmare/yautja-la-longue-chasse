# SPEE : détail selon la distance et surface préparée à l'approche

Story : `SPEE-DETAIL-V24`. Code : `app/game/spee/Slim.ts`, `SpaceView.ts`, `ExoView.ts`.

## Ce qui existait déjà

Relief en deux anneaux chargé par tranches, animaux, plantes et bâtiments en lots avec trois
niveaux de détail, objets hors champ ou cachés non dessinés, sommets envoyés à la carte
graphique avec un budget par image.

## Modèles allégés

Chasseurs, chiens, montures, vaisseaux, armes, camps et épaves étaient toujours dessinés entiers.
Les sommets plus proches entre eux que 0,75 pixel de l'écran deviennent un seul sommet. Un
modèle allégé n'est qu'un nouvel index sur les mêmes sommets : peau, os, couleurs et textures
sont partagés. Le niveau dépend de la taille réelle d'un pixel (distance, focale, définition),
avec une marge pour ne pas clignoter. Le calcul est étalé : 90 000 sommets au plus par lecture.
Les formes déformées à la main restent entières.

Mesure sur trois chasseurs et deux chiens (ombres comprises, 1280 × 720, seuils voisins) :

| Distance | Triangles entiers | Allégés à 0,55 px | Allégés à 0,92 px |
|---|---|---|---|
| 7 m | 1 019 740 | 998 248 | 874 064 |
| 12 m | 1 019 740 | 874 064 | 539 258 |
| 20 m | 1 019 740 | 539 258 | 490 030 |
| 30 m | 1 019 740 | 539 258 | 222 632 |
| 60 m | 1 019 740 | 222 632 | 82 594 |

Dans tous ces cas, l'image change moins que si la caméra glissait de 0,3 pixel (écart moyen
8,2 contre 23,2 à 20 m pour 0,55 px ; 9,2 contre 23,2 pour 0,92 px).

## Surface préparée à l'approche

En orbite basse (jusqu'à trois rayons de la planète), la surface est construite et ses matériaux
sont compilés avant la descente. Blocage à la descente, rendu logiciel : 7,3 s avant, 4,7 s après.
La construction (1,2 à 1,5 s ici) se fait maintenant en orbite.

## Limites

- Mesures faites sans vraie carte graphique : les triangles sont exacts, les durées non.
- De près, un chasseur garde tous ses triangles.
- La première image au sol reste longue ; le relief et les espèces du lieu s'y créent encore.
