# SPEE · Poste de pilotage et baie du Clan Ship

## Accès au poste

Le chemin vers le poste central conserve la rampe et les collisions du hangar. La commande d’interaction installe la caméra au siège en 0,54 seconde. Le pilotage utilise le même modèle de vaisseau lors du passage de la baie au terrain. Les deux vues partagent l’état et les commandes de la simulation. Les maillages des mains et le tableau de bord restent purement visuels.

Le siège affiche la destination choisie. **E** déclenche une [sortie continue](bible-spee-10.md) en caméra arrière. La caméra accompagne la coque jusqu’à la reprise des commandes. **V** redevient disponible en vol local. La vue subjective reste utilisable pendant la pose, le stationnement et la remontée. La séparation d’une capsule, le saut et la récupération disposent de leur propre cadrage. Les vues orbitales, la carte et les transferts conservent leurs référentiels spécifiques.

## Lire les instruments

La console utilise une texture dynamique de 1 440 × 360 pixels sur une plaque inclinée à environ 1,23 m devant le pilote. Elle lit l’état de mission jusqu’à douze fois par seconde, avec mise à jour immédiate en cas de changement de phase. Les libellés se resserrent en portrait. L’interface principale fournit les commandes clavier, manette et tactiles.

| Indication | Lecture |
| --- | --- |
| ALT | Hauteur du train au-dessus du terrain local, en mètres. Le plancher de la baie est le zéro à quai. |
| Vitesse sol et VZ | Norme des deux composantes horizontales et vitesse verticale signée, en m/s. |
| Cap et cadran | Nord à 000°. Le chevron orange pointe vers la zone d’atterrissage proposée, la distance horizontale figure au centre et le point vert indique la direction du déplacement au sol. |
| Poussée | Amplitude rapportée à la capacité de propulsion dans le sens demandé. |
| P EXT | Pression extérieure calculée pour le corps et l’altitude actuels. Le tiret à quai indique une donnée indisponible. |
| Approche | Contrôle d’obstacle et de pente à la position du vaisseau via le même test que l’autorisation d’atterrir. |

La baie partage les textures Blue Marble et VIIRS de l’atlas, les nuages simulés et la direction du Soleil à la date de mission. À 408 km, la vue vers l’est est ancrée à l’extrémité de l’arc de départ ou de retour terrestre. Elle utilise une Terre sphérique de rayon moyen pour le décor. Les départs interplanétaires emploient un point de référence équatorial fixe au méridien de Greenwich. La baie ne simule pas la course du porteur pendant la marche dans le hangar. La coque, le pilote, les instruments et les marques de pont sont des créations procédurales originales. Cette version ne simule ni second occupant, ni circuits de redistribution d’énergie, ni panne d’instrument.

## Qualité et vérification

Le mode automatique limite le rapport de pixels à 1,5, le réduit jusqu’à 0,6 après neuf images lentes consécutives et le remonte après 180 images rapides. Les modes économique et élevé fixent respectivement un plafond de 0,8 et de 2, dans la limite de la densité de l’écran. Les statistiques agrègent les appels de dessin et les triangles des passes d’une image.

```sh
node --test --test-isolation=none tests/spee-cockpit.test.mjs tests/spee-deployment.test.mjs
```

Le contrôle Chromium sous SwiftShader couvre le hangar, la rampe, le siège, la vue cockpit, le pilotage et la poursuite en 960 × 540, ainsi que l’écran portrait en 390 × 720. Sur ce parcours le hangar demandait 26 appels de dessin et le poste amarré 15. Ces chiffres dépendent de la caméra et du contenu visible.
