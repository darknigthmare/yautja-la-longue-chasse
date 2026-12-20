# Larvotto · Marcher dessus et dessous

La mission **Larvotto · Sous le viaduc** reprend le plan tangent de Port Hercule et l’extrait cartographique de la [Riviera](riviera.md). Seule la destination `viaduc` ajoute les volumes du pont. Les parties de la [traversée régionale](traversee.md) conservent leurs trois escales et leur sol d’origine.

## Parcours

À la sortie du vaisseau, rejoindre l’extrémité sud du boulevard du Larvotto. En suivant la chaussée, relever le point supérieur au-dessus de l’avenue des Spélugues. Continuer jusqu’à l’autre bout du pont, descendre par l’est et revenir au même croisement, cette fois sous la dalle. Le treuil ne peut pas traverser le tablier. Après le relevé inférieur, sortir par l’est puis gagner la zone de récupération au nord-est.

| Étape | X est, m | Z sud, m | Y local, m | Distance horizontale parcourue depuis l’étape précédente |
|---|---:|---:|---:|---:|
| Vaisseau | 554 | −554 | 40,16 | |
| Rampe | 554 | −546 | 40,72 | 8 m |
| Relevé supérieur | 636 | −658 | 24,31 | 157,22 m |
| Relevé inférieur | 636 | −658 | 17,62 | 222,39 m |
| Récupération | 724 | −760 | 1,65 | 139,44 m |

Les trois étapes à pied représentent **519,05 m** dans le plan horizontal de la simulation, soit environ 2 min 04 s à 4,2 m/s sans accélération. Le [tracé en trois dimensions](viaduc-osm.md) est plus long car il prend en compte les dénivelés. Le jeu peut aussi suivre le chemin du bas pour regagner la rampe depuis la balise en environ 187 m.

## Géométrie et provenance

L’axe suit les sept sommets du tronçon `w92627405.0` de la [base régionale](../../app/game/spee/data/osm-riviera.json), [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Le [relevé des croisements](viaduc-osm.md) décrit les limites de l’instantané du 5 mars 2016. Le sol reprend le [modèle SRTM3](elevation.md), interpolé sur les triangles de la carte. Y désigne la différence d’altitude avec l’origine du jeu.

Le profil vertical est conçu pour la mission. La largeur estimée de la chaussée est de 8 m. Le [modèle](../../app/game/spee/bridge.ts) relie les extrémités au sol du jeu avec un ressaut de 6 cm sur l’axe et un dévers suivant la pente de chaque approche. Les cinq altitudes intermédiaires sont 20,36, 21,64, 25,30, 26,12 et 26,30 m. La dalle de 85 cm d’épaisseur verticale s’appuie sur trois piles cylindriques de rayon 76 cm. Deux garde-corps pleins mesurent 1,25 m de haut sur 18 cm d’épaisseur.

Au croisement, la chaussée et le sol sont distants de 6,69 m verticalement. La hauteur libre sous dalle est d’environ **5,84 m**. Ces dimensions décrivent la simulation. Les sources disponibles ne permettent pas de connaître la hauteur libre réelle. Seul ce tronçon de 150,6 m reçoit ce traitement.

## Collisions

Le [calcul des volumes](../../app/game/spee/bridgeCollision.ts) utilise la même diagonale de triangulation que le rendu. Chaque triangle de dalle ou de garde-corps produit un prisme délimité par deux plans inclinés parallèles. Les piles sont des cylindres verticaux. Le modèle garde le sol naturel sous chaque prisme.

- `m.floor(x,z,y)` choisit l’appui accessible depuis la hauteur des pieds avec la tolérance de marche de 36 cm. Sans Y, la fonction conserve le terrain naturel pour les anciens appels.
- `m.ceiling(x,z,y,r)` donne l’altitude du premier obstacle du pont au-dessus du joueur, ou `Infinity` si la colonne est libre. Une recherche de rayon nul mesure la hauteur ponctuelle. Avec le rayon de marche de 34 cm, la marge de pente tient compte de l’emprise du corps.
- `m.blocked` vérifie le volume du joueur de 1,90 m de haut. Les collisions sur X et Z restent indépendantes. Le saut et la chute utilisent l’appui courant et le plafond.
- `m.visiblePoint` coupe le segment de visée par les plans de chaque prisme et les parois des piles. Le joueur ne peut pas relever la balise inférieure à travers la chaussée.
- `m.bridge.top` et `m.bridge.intersects` vérifient les volumes de l’ouvrage. Le contrôle du treuil tient aussi compte du sol, du bâti et de la végétation. L’approche d’une pose doit éviter l’ensemble du pont.
- `m.bridge.route` relie les étapes dans les deux sens. La reprise du guidage utilise la position en trois dimensions pour distinguer les deux points superposés.

## Vérification hors ligne

```sh
node --experimental-strip-types tests/spee-bridge.test.mjs
node --experimental-strip-types --test tests/spee-riviera.test.mjs tests/spee-terrain.test.mjs
```

Le [test physique](../../tests/spee-bridge.test.mjs) installe le joueur à pied sur la rampe et envoie les commandes de marche au moteur à 60 Hz. Il vérifie l’aller, le retour et le raccourci dans les deux sens. Chaque pas horizontal de 7 cm doit réussir sans saut ni traversée d’un obstacle. Deux essais de saut comparent la liberté de mouvement au-dessus du pont et le plafond bas sous l’approche sud. Le test vérifie également les deux lignes de visée, les garde-corps, le contact des piles et les 121 positions autour de chacune des deux zones dégagées.

## Export GeoJSON de la mission

Depuis la racine du dépôt, exécuter la commande suivante avec Node.js 24.

```sh
node --experimental-strip-types scripts/spee-viaduc-geojson.mjs Larvotto.geojson
```

Sans chemin de sortie, le [script](../../scripts/spee-viaduc-geojson.mjs) écrit le GeoJSON sur la sortie standard et les contrôles sur la sortie d’erreur. Il lit le modèle et les sources embarquées hors ligne. Il vérifie les raccords des trois trajets, les positions des deux balises, la hauteur libre, les piles, l’axe historique et la conversion des sommets entre le plan du jeu et les coordonnées géographiques.

Le fichier contient huit points et quatre lignes. Les points représentent l’aire, la rampe, les deux balises, la sortie et les trois piles. Les lignes suivent l’axe du boulevard et les trois étapes de marche dans leur ordre de jeu. Le tracé de la deuxième étape revient exactement au même point sur une carte plane. Sélectionner les deux balises par identifiant ou par `niveau` pour voir leurs deux fiches.

Les coordonnées GeoJSON sont en **longitude puis latitude WGS84**, sans troisième composante. Les propriétés `sol_relatif_m` des points et `profil_y_m` des lignes indiquent les hauteurs de jeu en mètres par rapport au sol de Port Hercule. Le profil contient une valeur par sommet, dans l’ordre des coordonnées. Pour une pile, les propriétés `base_y_m` et `sommet_y_m` indiquent les extrémités du volume simulé.

La longueur 3D cumulée des trois lignes de guidage est de 524,63 m. Le calcul relie les sommets par des segments. Le déplacement à pied suit le terrain et arrondit légèrement chaque virage. Le dénivelé net mesure la différence entre les hauteurs de départ et d’arrivée. La précision numérique de la conversion ne garantit aucune précision topographique. Les profils et les dégagements servent uniquement à la simulation.

Le [générateur du profil](../../scripts/spee-viaduc-profil.mjs) relit les trois lignes du GeoJSON et produit le fragment HTML autonome de la bible illustrée. Il contrôle la coïncidence des deux balises et recalcule les longueurs dans le repère du jeu. L’altitude est interpolée entre les sommets du guidage. La hauteur du terrain entre les sommets peut varier. Le tracé en plan mesure 519,60 m en additionnant les trois longueurs arrondies. Les 519,05 m du tableau correspondent au parcours effectif à pied.

```sh
node --experimental-strip-types scripts/spee-viaduc-profil.mjs Larvotto.geojson > profil.html
```
