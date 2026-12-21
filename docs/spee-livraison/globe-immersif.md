# SPEE · Globe terrestre

Dans l’atlas, la caméra peut aller de 20 000 km à **150 m** au-dessus de l’ellipsoïde WGS84. Le zoom change la distance de vue. La hauteur du vaisseau et la simulation de vol restent indépendantes. Les noms et les repères sont sélectionnables à la souris ou au toucher. Le zoom sépare les groupes de sites proches. Un clic ailleurs sur le globe reprend le rayon de la caméra en coordonnées ECEF et son intersection avec WGS84.

Le [gros plan terrestre](globe-detail.md) détaille les sources hors ligne et l’option satellite. Les [tuiles OpenFreeMap](tuiles-osm.md) peuvent aussi compléter la carte à l’approche et suivre la navette.

## Du ciel aux quartiers

- Le Soleil, la Lune et la rotation apparente des étoiles suivent la date de mission. La bande diffuse de la Voie lactée est une illustration procédurale orientée vers le centre et le pôle nord galactiques. Les étoiles ponctuelles proviennent du catalogue de NASA Web WorldWind.
- [Blue Marble de mai 2004 et VIIRS de 2012](../../public/game/spee/earth/manifest.json) donnent les teintes mondiales et les lumières nocturnes. Le reflet sur l’eau, la diffusion lumineuse, la lueur crépusculaire, les nuages et leurs ombres sont simulés. Les nuages dérivent d’un tour en quinze jours de mission. Leur forme ne décrit aucune météo observée.
- Sous 2 400 km, une tuile mobile reprend les polygones du [littoral Natural Earth](littoral.md) et leur découpage à l’antiméridien. Sa résolution varie avec l’altitude. La carte mondiale reste généralisée, en particulier sur les petites îles et les eaux intérieures.
- Sur la Riviera et à Vaduz, [les données de relief](elevation.md) produisent un ombrage en fonction des pentes et du Soleil. À l’échelle du quartier, les [extraits OpenStreetMap](osm.md) permettent d’identifier empreintes de bâtiments, routes, parcs et bassins. © OpenStreetMap contributors, ODbL. La couverture détaillée s’arrête aux limites des relevés. Les couleurs, les ombres et l’éclairage sont des conventions graphiques.
- Pendant le vol, la caméra se redresse à l’approche du sol. Les deux couches de nuages utilisent la même orientation lumineuse et le même rendu de part et d’autre du raccord à 20 km. Le voile disparaît à 4 km.

## Coût et vérification

Les ressources sont déjà embarquées. Les tuiles de côte et de quartier de 1 024 × 1 024 pixels sont réutilisées. Les reliefs sont décodés à la demande. Les noms partagent une texture et une commande de dessin. Les variations fines du sol et le second échantillonnage des ombres nuageuses sont réservés aux vues rapprochées.

Le [test WebGL](../../tests/spee-globe.test.mjs) vérifie les clics, les légendes, la sélection tactile en portrait, les vues diurne et nocturne, le zoom de détail, la réutilisation de la tuile urbaine, le raccord au pixel près et la libération des ressources graphiques. Pour le lancer avec Chromium installé localement, exécuter la commande suivante.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-globe.test.mjs
```
