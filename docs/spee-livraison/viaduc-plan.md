# Viaduc du Larvotto sur le globe et le plan

Dans les missions régionales, choisir le viaduc centre le globe sur le croisement des deux niveaux. Les repères **Aire de pose**, **Viaduc · Larvotto** et **Extraction**, ainsi que leurs étiquettes, sélectionnent tous la mission `viaduc`. Le jeu conserve le port Hercule comme origine WGS84 pour les positions sauvegardées. Le centre de la vue est à 636 m à l’est et 658 m au nord de cette origine.

La caméra vise une hauteur de 530 m sur grand écran et de 720 m sur écran étroit. Le zoom descend à 150 m pour cette mission. Près du pont, sous 1 100 m, le globe emploie une carte locale de 1 280 m de côté. Le fond vient de [l’extrait Riviera](riviera.md), © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Le tracé suit le tronçon `w92627405.0`. La hauteur du tablier, les pentes et les piles sont simulées.

## Lire le plan

Le nord est en haut. La barre d’échelle donne les distances horizontales. Le triangle vert indique la position et le cap du joueur. La coque apparaît en bleu à sa taille dans le jeu.

| Repère | Signification |
| --- | --- |
| P | Aire de pose et cercle de dégagement de 9 m de rayon |
| R | Rampe du vaisseau, visible à pied |
| Chevrons bleus | Accès aux extrémités du viaduc |
| 1 | Relevé sur le tablier |
| 2 | Relevé au sol sous le tablier |
| X | Point d’extraction |

Les traits des deux numéros rejoignent leur position commune sur le plan. Le bandeau indique **VOL**, **SOL** ou **TABLIER**. Au sol, le contour discontinu du tablier laisse voir ses piles. Sur le tablier, le contour devient continu. L’ambre indique la cible et une coche verte confirme chaque relevé.

Le plan dessine le trajet fourni par la simulation. Les segments de l’autre niveau apparaissent en gris bleuté. Sans itinéraire, les tirets ambre donnent uniquement la direction de la cible. Ce plan sert au jeu et ne vérifie pas les accès piétons réels.

## Vérification

Le test Chromium contrôle le centre WGS84, les six cibles tactiles, les deux niveaux au même emplacement, le trajet et l’extraction.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-bridge-map.test.mjs
```
