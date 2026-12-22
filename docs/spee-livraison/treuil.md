# SPEE 6 · Dégagement du treuil

À pied, **H** appelle le vaisseau si le câble, la charge et la coque disposent d’un passage libre. En cas d’obstruction, le pilote reste sur place et le jeu indique le motif du refus. La commande permet aussi de sonder les environs. Si le jeu propose une zone, suivre le cap et la distance indiqués puis relancer le rappel. Avec le masque, un repère vert sur la boussole indique le cap à suivre. Sur les plans OSM, un anneau vert indique le point de prise. La capsule reste sur son aire de pose. Il faut regagner sa porte pour la récupérer.

Sur le parcours du Larvotto, les deux balises partagent les mêmes coordonnées horizontales. À la balise inférieure, la chaussée se trouve à 17,62 m dans le repère local et le tablier à 24,31 m. Le câble serait prisonnier du viaduc. Le sondage y trouve une verticale libre environ 5 m à l’est. La marche guidée **R** rejoint quant à elle l’aire de récupération balisée de la mission. Sur le tablier, l’altimètre et le repère de reprise utilisent la hauteur du pont.

## Enveloppes vérifiées

Les dimensions suivantes sont des marges de jeu exprimées en mètres. Elles incluent le volume du crochet ouvert et l’équipement du pilote.

| Élément | Dimensions prises en compte |
| --- | --- |
| Crochet du harnais | Axe de 0,68 m de rayon, attache à 1,59 m avec un déport dorsal de 0,36 m |
| Crochet de la capsule | Axe centré de 0,32 m de rayon, attache à 3,76 m |
| Pilote équipé | Rayon de 0,79 m pendant la montée ou la descente |
| Capsule | Rayon de 1,80 m, avec contrôle du débattement de la porte et de la sortie jusqu’à 3 m |
| Porteur | Six disques couvrent le nez, le fuselage et les ailes, en stationnaire à 12 m au-dessus de la zone. Le treuil se situe 4,45 m derrière le centre. |

`winchBlock` contrôle directement la verticale. Il tient compte des volumes du pont, des bâtiments cartographiés, du toit de l’abri, des rochers et de la couronne des arbres. Seize points autour de la charge vérifient l’appui sur le niveau courant. Les contrôles de largage incluent aussi la future récupération. Le posé du vaisseau conserve ses propres critères de pente et de surface libre.

`nearbyWinch` sonde 48 directions jusqu’à 48 m, par pas de marche de 25 cm. Les parois, les ruptures de niveau et le vaisseau stationné coupent le sondage. Chaque mètre, le jeu teste les directions encore praticables. La méthode cherche un passage direct. Elle peut manquer une petite ouverture ou une zone accessible par un détour.

`winchCeiling` vérifie le plafond de transit à intervalles de 4 m au maximum avec le relief latéral et la marge du bâti. `winchRoute` calcule la montée, la traversée et la descente. La commande d’annulation parcourt cette même trajectoire à rebours. La reprise recalcule le dégagement, le plafond minimal, la position du porteur et celle de la charge selon l’avancement enregistré. Le calcul utilise un câble tendu et un porteur orienté au nord pendant la récupération. Les oscillations au vent et la déformation du câble ne sont pas simulées.

## Contrôles

```sh
node --test --test-isolation=none tests/spee-winch-clearance.test.mjs tests/spee-viaduc.test.mjs tests/spee-insertion.test.mjs tests/spee-circuit.test.mjs tests/spee-world-trip.test.mjs
```

Le test dédié vérifie notamment le refus sous le tablier, le passage à pied à la verticale voisine, le treuillage sur le pont et à la sortie, le refus de sauvegardes incohérentes et les cas de relief, toiture, branches ou gabarit insuffisant. Les essais Chromium en 800 × 450 avec SwiftShader ont couvert les deux niveaux à pied et les deux positions de montée du pilote sans erreur WebGL.

Sur le poste de contrôle, le test de dégagement d’un point du viaduc a pris entre 0,03 et 0,14 ms en moyenne selon la position. La recherche aux alentours de la balise inférieure a pris environ 7 ms après échauffement. Elle est réservée à une demande explicite du joueur. Ces mesures dépendent de la géométrie locale et du matériel.
