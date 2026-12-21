# SPEE · Rendu urbain 3D

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

Les [sept secteurs embarqués](osm.md) et les imports locaux passent par le même rendu. Les emprises, les cours intérieures et les hauteurs de toit utilisent les coordonnées métriques du modèle de collision. Les largeurs de rues et hauteurs manquantes suivent les estimations documentées dans la fiche OSM.

## Observer les détails

- À Monaco, suivre les quais vers le bassin. Les reflets de la lumière varient avec l’angle de vue, la position du soleil et deux trains de petites vagues. La bande turquoise reste à l’intérieur des polygones d’eau.
- À New York et Baltimore, comparer les façades en brique, les baies vitrées et les devantures entre le jour et la nuit. Les volets, stores, montants, silhouettes intérieures et teintes de lumière varient selon les bâtiments et les étages.
- À Singapour, lever la vue vers les tours pour observer les reflets du ciel. Depuis les airs, les textures de toiture suivent l’orientation du premier bord de chaque emprise.
- À Vaduz et sur la Côte d’Azur, les voies suivent le relief du secteur. La chaussée, les trottoirs, les pelouses et les bassins ont des matières distinctes.

Ces éléments architecturaux et lumineux sont des interprétations visuelles. Les extraits historiques ne précisent ni la décoration des façades, ni l’usage des pièces, ni l’emplacement des lampes ou des passages piétons. Les reflets sont calculés dans le matériau sans rendu miroir de la scène. Les corniches et les petites appliques en hauteur restent décoratives. Elles ne modifient ni la trajectoire du joueur ni le calcul des aires de pose. Les bâtiments n’ont pas d’intérieur accessible.

## Budget de rendu

[cityArchitecture.ts](../../app/game/spee/cityArchitecture.ts) assemble murs, toits, corniches et appliques dans un seul maillage indexé avec un seul matériau. Deux textures de 768 × 768 pixels contiennent les familles de façades, le masque du verre et l’éclairage. Le jeu ne crée aucune source lumineuse par fenêtre. Les reliefs décoratifs se limitent aux alentours de l’origine locale, dans un rayon de 225 m pour les corniches et 115 m pour les détails d’étage. Leur saillie maximale est de 22 cm.

[osmView.ts](../../app/game/spee/osmView.ts) prépare les deux cartes de voirie au chargement du secteur. La carte de proximité représente un carré de 256 m autour de l’origine. Elle se fond dans la carte du quartier vers les bords. Son éclairage au pied des façades utilise le canal alpha du sol opaque. Elle est libérée en même temps que la carte générale. Les textures et les motifs sont générés localement sans serveur de tuiles.

| Ressource | Pointeur précis | Pointeur principal tactile ou grossier |
|---|---:|---:|
| Carte du quartier | 3 072 × 3 072 | 2 048 × 2 048 |
| Carte de proximité | 1 280 × 1 280 | 768 × 768 |
| Détail au centre | 20 cm / pixel | 33 cm / pixel |
| Triangles décoratifs supplémentaires au maximum | 14 400 | 6 400 |

## Vérifications

Depuis la racine du dépôt, exécuter les contrôles de géométrie, de pose et de libération des ressources.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-osm-city.test.mjs tests/spee-osm-view.test.mjs
```

Le contrôle sur les sept sites vérifie les altitudes des sommets de toit, les attributs numériques du maillage et la limite de triangles supplémentaires. Le contrôle de la carte locale utilise un canevas simulé pour tester les deux résolutions et la libération de la texture.

Des captures de la scène de terrain isolée sous Chromium avec WebGL logiciel ont servi au contrôle visuel. À 848 × 480, les vues testées comptaient 3 appels de dessin à New York et 8 à 13 à Monaco, selon les objets visibles. Le point de vue du port à 640 × 360 avec pointeur tactile émulé utilisait 13 appels. Ces mesures concernent les vues contrôlées du terrain uniquement. Elles ne permettent pas de conclure sur la fréquence d’images d’un téléphone physique ou du jeu complet.
