# Rivage mondial dans le vol planétaire

La version 8 du vol libre utilise les polygones de terre de **Natural Earth à l’échelle 1 pour 10 000 000**. Cette échelle cartographique indique le degré de généralisation du rivage. Elle ne garantit aucune résolution en mètres. Des îlots, ouvrages côtiers et passages étroits peuvent manquer. Le contour ne décrit ni la marée ni la profondeur.

## Source et transformation

Natural Earth, Nathaniel V. Kelso, Tom Patterson et NACIS. Les [conditions d’utilisation](https://www.naturalearthdata.com/about/terms-of-use/) placent les données dans le domaine public. La source est le fichier [ne_10m_land.geojson](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_land.geojson) à la révision `ca96624a56bd078437bca8184e78163e5039ad19`.

Le [script de préparation](../../scripts/spee-planet-shore.py) exclut la géométrie marquée `Null island`. Ce rectangle artificiel entoure les coordonnées 0° N, 0° E dans le golfe de Guinée. Les 25 sondes de contrôle réparties sur cette emprise donnent de l’eau.

Le [fichier embarqué](../../app/game/spee/data/planetShore.json) conserve **6 836 polygones, 439 333 segments et 446 170 sommets**, fermeture des anneaux comprise. Les coordonnées suivent l’ordre longitude puis latitude, en millionièmes de degré. Chaque anneau est encodé en écarts d’entiers signés de longueur variable puis stocké en Base64. Les 2 317 062 octets binaires occupent 3 089 723 octets avec l’enveloppe JSON.

| Fichier | Empreinte SHA-256 |
|---|---|
| Source Natural Earth | `1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416` |
| Fichier embarqué | `276e27db5291d07478f4d02eb1776ae244d0eb3333f6ae53bc27131a6937d69d` |
| Coordonnées absolues et tailles des anneaux après décodage | `d26026767e53220f2cfc94217a163902d1b4533227b7d01ea1d57da1d82b4d57` |

La troisième empreinte a été calculée indépendamment à partir du GeoJSON initial. Dans l’ordre de la source, chaque polygone commence par le nombre d’anneaux. Chaque anneau commence par son nombre de points, suivi des coordonnées absolues. Tous ces nombres sont des entiers sur 32 bits en ordre petit-boutiste.

## De la carte au terrain

Le [module du rivage](../../app/game/spee/planetShore.ts) expose les contours décodés par `worldOutlines()`. Il construit séparément l’index de terrain. Une grille de cellules de 0,25° distingue les régions intérieures et les cellules proches d’un rivage. Près d’une côte, une bande de latitude de 1/64° limite le nombre de segments à examiner pour déterminer si un point est à terre. La recherche de distance considère aussi les cellules adjacentes de l’autre côté du méridien de changement de date.

`marineMargin(lat,lon)` renvoie une marge normalisée positive sur terre et négative en mer. Sa valeur absolue est limitée à 1. La bande d’influence mesure 0,052° en latitude, soit environ 5,8 km. La composante est-ouest est pondérée par le cosinus de la latitude, avec un minimum de 0,15 pour borner les recherches polaires. Le jeu utilise cette marge pour adoucir les raccords du relief. Les [eaux intérieures](hydrographie.md) et les [corrections portuaires](osm.md) ont leur propre traitement. Les fonctions de compatibilité de la version 7 conservent le rivage antérieur au 1 pour 50 000 000.

## Passage de l’antiméridien

La découpe de la source à ±180° produit six intervalles de fermeture en Antarctique, aux Fidji et en Russie. Les latitudes d’une même extrémité peuvent différer de 0,001384° entre les deux bords de la carte, soit environ 154 m. Cette différence suffisait à créer un changement artificiel de milieu lors d’un vol au-dessus des Fidji.

Pour construire l’index, le moteur identifie les extrémités des segments verticaux de fermeture. Les sommets intermédiaires communs à deux segments s’annulent. Les extrémités restantes sont appariées du sud au nord entre les deux bords. Chaque paire reçoit sa latitude moyenne. La correction maximale est de 0,000692° par bord. Les fermetures à ±180° et au pôle Sud sont exclues des mesures de distance à la côte. Les sommets renvoyés par `worldOutlines()` restent fidèles au fichier source. Un très petit écart visuel entre ce dessin et l’index est donc possible exactement au raccord.

## Contrôle hors ligne

Depuis la racine du dépôt, ces commandes contrôlent le fichier embarqué et le calcul des rivages.

```sh
python3 -B scripts/spee-planet-shore.py --check
node --experimental-strip-types tests/spee-planet-shore.test.mjs
```

La commande Python présuppose la source locale dans `work/spee-hydro/land.geojson`. L’option `--fetch --check` récupère la révision épinglée et contrôle son empreinte si la source manque. Le test Node.js se contente des données embarquées.

Le [test du rivage](../../tests/spee-planet-shore.test.mjs) décode indépendamment les entiers, classe les segments par longitude, lance ses rayons vers le nord et calcule les distances par l’aire du triangle formé avec chaque segment. Il compare le signe et la valeur de la marge à ceux du moteur. Il ne consulte ni les hauteurs du terrain ni le catalogue des lacs.

| Contrôle | Résultat |
|---|---|
| De part et d’autre des côtes | 2 074 sondes à terre et 2 074 en mer |
| Grille mondiale indépendante | 5 417 sondes à terre et 10 783 en mer, dont 382 dans la bande littorale |
| Îles réelles et rectangle artificiel de l’origine | 9 îles identifiées et 25 positions en eau |
| Antiméridien | 18 000 latitudes, les extrémités des six intervalles et les deux pôles contrôlés |

Entre le méridien exact et les deux sondes placées à un milliardième de degré de part et d’autre, l’écart maximal de marge normalisée mesuré a été de 1,844 × 10⁻⁸. Cette mesure évalue la continuité numérique du raccord.
