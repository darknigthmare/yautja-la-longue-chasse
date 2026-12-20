# Larvotto · Le pont en 3D

Dans la mission `viaduc`, la chaussée du boulevard du Larvotto passe au-dessus des rues du Portier. Le tracé de 150,6 m suit les sept sommets du tronçon `w92627405.0` de l’[extrait historique de la Riviera](viaduc-osm.md), [© les contributeurs d’OpenStreetMap](https://www.openstreetmap.org/copyright), sous ODbL 1.0. Les hauteurs, la largeur estimée de 8 m, les piles, les garde-corps et les finitions sont des choix de simulation. Le jeu ne fournit aucune mesure du gabarit réel de l’ouvrage.

## Repères en jeu

- Suivre la chaussée depuis l’accès sud jusqu’au losange ambre à un trait. Le relevé du dessus se fait à 24,31 m dans le repère local.
- Continuer jusqu’à l’extrémité nord et redescendre par l’est. La balise à deux traits se trouve au même emplacement horizontal, à 17,62 m. La hauteur libre simulée sous la dalle est de 5,84 m.
- Une fois les deux relevés effectués, les losanges passent au turquoise. Un anneau segmenté au sol et un repère à trois traits indiquent la zone de récupération au nord-est. Ces guides lumineux laissent le passage libre.

## Rendu et collisions

Le [maillage du pont](../../app/game/spee/bridgeView.ts) reprend les sections du [modèle physique](viaduc-physique.md). Les faces supérieure et inférieure du tablier partagent la même diagonale de triangulation pour conserver 85 cm d’épaisseur verticale, y compris au niveau des dévers. Les deux parapets pleins de 1,25 m suivent leurs propres triangles de collision. Chaque pile de rayon 76 cm comporte 32 facettes autour du cylindre physique.

Seul le tracé du tablier est retiré des deux textures du sol pour cette mission. Les voies à niveau restent visibles. Les données de la ville et le rendu de la [traversée de la Riviera](riviera-3d.md) demeurent inchangés.

Trois maillages regroupent la dalle, les parapets et les piles. Ils partagent un matériau et le grain déjà utilisé par le terrain. Les coordonnées en mètres servent aux bandes de rive, aux traces de roulement, aux joints et aux réflecteurs. Les luminaires encastrés sous la dalle sont espacés de 12 m. Leurs halos au sol et l’ombre de contact sont peints sur les textures de rues à chaque recentrage. Leur intensité lumineuse varie avec le jour. Cette ombre fixe ne suit pas la course du Soleil.

## Vérification

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/spee-bridge-view.test.mjs tests/spee-riviera-view.test.mjs
```

Le [test de rendu](../../tests/spee-bridge-view.test.mjs) lance des rayons sur les deux faces des six travées géométriques, les garde-corps et les trois piles. Il contrôle les trois étapes, la libération des ressources et le retour de la route au sol quand on recharge la carte sans cette mission.

Le contrôle visuel hors interface dans Chromium avec SwiftShader couvre l’accès sud, la chaussée, le dessous depuis deux directions, le profil, une vue aérienne et l’extraction en 900 × 510 pixels, ainsi qu’une vue de nuit au format vertical 400 × 720. Ce dernier contrôle simule les dimensions d’un écran mobile. Après destruction du terrain et nouveau rendu, la scène de test ne contient plus d’objet et les compteurs WebGL reviennent à zéro pour les géométries et les textures.
