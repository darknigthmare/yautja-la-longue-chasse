# The Isles : eau et lave (lot C, 22 décembre 2026)

Story : ISLES-RENDU-C. Suite des lots A (ciel, heure, météo) et B (nature proche).

## Ce qui change

- **Mer, étangs, marais** : couleur selon la profondeur réelle du fond, houle selon le vent, reflet du ciel de l'heure (mêmes nuages, même soleil), éclat du soleil, écume au bord et sur les crêtes, anneaux de pluie, ondes autour du chasseur qui avance dans l'eau.
- **Sous l'eau** : la surface se voit par-dessous, avec la fenêtre ronde du ciel réfracté et la réflexion totale autour. Les rayons n'ont plus de bord net en haut.
- **Fond** : lumière mouvante sur les hauts-fonds, vase et sable au lieu de l'herbe immergée, bande mouillée sur la plage.
- **Lave** : plaques de croûte portées par un courant lent, fissures qui luisent. Dehors et dans les tunnels.

## Corrections liées

- En vue subjective, l'œil d'un plongeur restait debout à 1,9 m et ressortait de l'eau. Il descend maintenant avec le corps. L'affichage et la visée emploient la même hauteur.
- Devant un nageur, le sol immergé était tramé et laissait voir le vide. L'eau et le fond ne comptent plus comme un obstacle à la vue.

## Fonctionnement

`islesWaterV1.ts` tient une carte de 160 × 160 tuiles autour du chasseur : profondeur et distance au rivage. Elle est relue par six lignes à chaque image quand il s'éloigne. Aucune passe de rendu ajoutée. Réglages : `app/game/data/islesWaterV1.json`.

Nage, gués, marées, bateaux et lave dangereuse gardent leurs règles. Mouvements réduits : l'eau et la lave sont figées.

## Coût mesuré

Même plage, 1100 × 620, dessin logiciel : seule la comparaison compte, et une mesure par cas reste approximative.

| Vue | Avant | Après |
| --- | --- | --- |
| Dessus, midi | 205 ms | 236 ms |
| Dessus, couchant | 143 ms | 137 ms |
| Œil, midi | 230 ms | 271 ms |
| Œil, couchant | 239 ms | 259 ms |

À hauteur d'œil, le nombre d'appels de dessin est le même (63 et 66) ; la mer a 8 000 triangles de plus.

## Vérifications

- `tests/isles-water-v1.test.mjs` et les tests existants de la scène.
- `QA_SEEK=shore|pond|lava`, `QA_NAGE=1|2` avec `node scripts/qa-isles-rendu-20261222.mjs`. Captures `eau-*` et `lave-*` dans `production/qa/evidence/isles-rendu-20261222/`.

## Limites

- L'eau reflète le ciel, pas les arbres ni les bâtiments.
- Les étangs gardent le contour carré de leurs tuiles.
- La lave des tunnels n'a pas été revue à l'écran.
- Aucune mesure sur une vraie carte graphique ni sur téléphone.
