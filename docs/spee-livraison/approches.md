# SPEE 5 · Approches, insertion et treuillage

## Ce que voit le pilote

En vue subjective, le combiné affiche la hauteur au-dessus du terrain. Le repère sur la verrière affiche en vol libre la **marge** entre les patins et le plancher de vol calculé par le terrain. Ce plancher tient compte des obstacles autour du vaisseau. Une marge inférieure à deux mètres déclenche le signal ambré. Elle peut devenir négative pendant une remontée automatique. En phase de pose, le repère indique la distance au sol jusqu’au contact.

Les segments convergent dans les 16 derniers mètres de marge ou les 42 derniers mètres d’approche. La décélération verticale tient compte de la poussée, de la gravité et de la résistance de l’air. Une perte rapide de vitesse horizontale active aussi le signal de freinage. Sur la Riviera, le nom, le cap relatif et la distance se rapportent à l’escale sélectionnée par le pilote. Un changement d’escale rafraîchit immédiatement l’écran, normalement actualisé au plus à 12 Hz.

## Mouvement et contact

Le roulis et le tangage suivent la vitesse dans le repère du pilote avec un amortissement sur environ 110 ms. Leur amplitude décroît entre 28 et 3 m du sol. Le champ de vision s’élargit avec la vitesse de 7° au maximum en poursuite et de 2° au poste. Les réacteurs tournent en sens opposés. Les jets bleus de marche avant et les rétrojets ambrés utilisent le même groupe d’instances que les jets verticaux. Le rendu déduit la propulsion horizontale de la vitesse et de ses variations. Ces effets restent visuels et conservent les positions, commandes et collisions de la simulation.

| Équipement | Déclenchement |
| --- | --- |
| Repère de pose | Apparition sous 80 m, intensité maximale sous 38 m, effacement sur les 70 derniers centimètres |
| Train du vaisseau | Sortie progressive entre 25 et 7 m |
| Rampe | Coulissement à partir de 2,6 m, puis inclinaison jusqu’au contact |
| Deux battants arrière | Ouverture sous 95 cm |
| Patins de capsule | Sortie entre 26 et 4 m |

Le repère épouse le relief grâce à une grille de hauteurs, recalculée quand le terrain ou l’emplacement change. Le treuil mesure la distance entre le tambour et le crochet. Le tambour tourne selon la longueur dévidée et son rayon de 18,6 cm. Les mâchoires se ferment en fin de descente du crochet. Le marquage du câble passe de l’ambre au vert. La caméra se rapproche du verrouillage puis recule pour cadrer la charge et le porteur pendant la montée.

## Contrôle de rendu

Comparaison avant et après sur Verdant dans Chromium avec SwiftShader, scène WebGL seule en 800 × 450 et ratio 1. Les entrées de simulation sont identiques pour chaque série. Sept vues suivent le vaisseau du vol stationnaire au débarquement, cinq suivent la capsule de la chute au treuillage et deux suivent la reprise au harnais. Aucune erreur WebGL sur les 28 images de la comparaison.

| Vue | Appels avant | Appels après | Triangles avant | Triangles après |
| --- | ---: | ---: | ---: | ---: |
| Vol en translation | 21 | 25 | 431 758 | 433 466 |
| Instruments à 14 m | 23 | 24 | 431 094 | 431 888 |
| Sortie de la rampe | 20 | 26 | 432 984 | 432 124 |
| Freinage de capsule | 20 | 22 | 427 092 | 428 068 |
| Treuillage de capsule | 30 | 39 | 436 316 | 438 568 |
| Treuillage du pilote | 45 | 53 | 438 084 | 439 872 |
| Moyenne des 14 vues | 25,93 | 28,50 | 435 086 | 434 976 |

Les compteurs de `World.stats` couvrent toute la scène. Les changements de cadrage affectent les objets visibles et la version du terrain évoluait durant cette passe. Ces mesures donnent un ordre de grandeur du travail de dessin. La fréquence d’images sur GPU matériel reste à mesurer.

### Tests ciblés

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-approaches.test.mjs tests/spee-cockpit.test.mjs tests/spee-deployment.test.mjs
```

Les 13 tests passent avec Chromium. Ils couvrent notamment la cible de la Riviera, le dégagement, l’attitude, la cinématique du train et de la rampe, la projection sur pente, le verrouillage, la longueur de câble, le harnais et le fonctionnement des effets dans le vide.
