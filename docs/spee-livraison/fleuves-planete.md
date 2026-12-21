# Fleuves et rivières du vol planétaire

Le vol planétaire reprend les axes de cours d’eau de Natural Earth. Le jeu leur attribue une largeur et un niveau pour distinguer l’eau de la terre au survol et à la pose. On peut par exemple survoler le Nil à 18,144135° N et 33,95102° E ou l’Amazone à 1,87619° S et 53,57415° O. Sur ces deux tronçons, on atteint une berge à environ 300 m de l’axe en allant perpendiculairement au tracé.

## Origine et couverture

Le [fichier source](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_rivers_lake_centerlines.geojson) provient de Natural Earth, révision `ca96624a56bd078437bca8184e78163e5039ad19`, [domaine public](https://www.naturalearthdata.com/about/terms-of-use/). La mention « 10m » désigne l’échelle cartographique du 1:10 000 000. Le tracé est généralisé. La couche mondiale ne recense ni chaque rivière, ni chaque bras d’un delta.

Le [script de préparation](../../scripts/spee-planet-rivers.py) conserve les objets de classe `River`. Il écarte les lignes de traversée des lacs, puisque les [polygones lacustres](hydrographie.md) décrivent déjà ces surfaces. Il arrondit longitude et latitude au cent-millième de degré, supprime les sommets consécutifs identiques et écarte les chemins réduits à un point. Cet arrondi fixe la précision de l’encodage. Il ne garantit aucune précision métrique du tracé d’origine.

Le [catalogue embarqué](../../app/game/spee/data/planetRivers.json) contient 1 201 objets cartographiques, répartis en 1 992 chemins indépendants, 246 446 sommets et 244 454 segments. Plusieurs objets peuvent faire partie d’un même fleuve. Chaque chemin repart d’une origine propre. Ses coordonnées successives sont codées par différences entières signées, puis en entiers de longueur variable. Le flux binaire occupe 993 080 octets avant le passage en Base64. Le jeu le décode localement sans accès réseau.

## Axes, largeurs et berges

Le [calcul fluvial](../../app/game/spee/planetRivers.ts) classe les segments dans des cellules de 1/8° avec une marge englobant les deux berges. Pour chaque interrogation, le moteur projette le point sur le segment dans un plan local aux échelles est et nord de WGS84. La projection reste limitée aux deux extrémités, ce qui arrondit les bouts du chenal. Le rang cartographique `scalerank` détermine une largeur indicative de jeu en mètres.

| Rang | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Largeur totale | 600 | 600 | 390 | 250 | 150 | 108 | 76 | 54 | 38 | 28 | 20 |

`riverBank(lat,lon)` donne le nom, la largeur, le point de l’axe le plus proche sur le tronçon retenu et trois mesures.

| Champ | Interprétation |
|---|---|
| `distance` | Distance à l’axe moins la demi-largeur en mètres. Négative dans le chenal, nulle au bord, positive sur la rive. |
| `flow` | Angle en radians, mesuré depuis le nord dans le sens horaire. Il suit l’ordre des sommets de la source. Le sens réel du courant peut être opposé. |
| `lateral` | Distance à l’axe en mètres, négative à gauche et positive à droite suivant cet ordre. |

Aux confluences, la plus petite distance signée l’emporte. Ainsi, au confluent de l’Aldan et de la Léna, le chenal plus large de la Léna peut couvrir une partie de l’axe de l’Aldan. À partir de 350 m de la berge la plus proche, la fonction renvoie `null`.

## Eau et altitude dans le jeu

Le [modèle de surface](../../app/game/spee/planetSurface.ts) prend d’abord en compte les plans d’eau et quais OSM des six secteurs portuaires. Vaduz reste hors de cette correction et conserve le profil de la berge du Rhin. Ailleurs, les intérieurs des lacs et l’océan ont priorité sur les axes fluviaux. Les mentions `inland` et `name` peuvent aussi apparaître sur une rive sèche. Le champ `wet` permet de savoir si le point est sur l’eau.

Le niveau d’un tronçon est estimé à partir du [relief mondial](relief-planete.md) échantillonné sur l’axe, complété par les grilles locales disponibles. L’abaissement de jeu atteint 1,8 m à l’intérieur des terres et décroît près de la mer. Le niveau minimal des eaux intérieures est de 0,1 m. La rive se raccorde au terrain sur 350 m. Près d’un lac, le moteur applique ensuite le profil du bassin sur 2 km. Ces traitements gardent le même ordre lorsque le nom de la berge la plus proche change.

**Limite au lac Majeur.** Près de 46,170285° N et 8,848° E, le relief de la rive sèche reste continu lorsque le nom passe du lac Majeur au Tessin (`Ticino`). Plus à l’ouest, le dernier sommet du Tessin, à 46,17170° N et 8,84319° E, s’arrête à environ 114 m du polygone du lac. Avec une demi-largeur de 19 m, il reste environ 95 m de terre au plus court entre les deux eaux simulées. Le jeu conserve cette interruption des données. D’autres embouchures peuvent aussi présenter des écarts.

Les largeurs et niveaux simulés ne reproduisent pas les mesures hydrologiques. Une crête dans le relief grossier peut même faire remonter le profil de l’eau. La simulation ne calcule ni le débit, ni la profondeur, ni les crues. Ces données ne conviennent pas à la navigation réelle.

## Reproduction et contrôle

La commande suivante télécharge la révision indiquée dans `work/spee-hydro/rivers.geojson`, vérifie son empreinte SHA-256 et compare le résultat au catalogue livré. Retirer `--fetch` réutilise le cache, retirer `--check` régénère le catalogue.

```sh
python3 -B scripts/spee-planet-rivers.py --fetch --check
```

Le [test hors ligne](../../tests/spee-planet-rivers.test.mjs) relit les coordonnées par un décodeur indépendant, vérifie l’empreinte des coordonnées absolues et sonde le milieu de chaque segment. Dans cette révision, 244 438 milieux retrouvent leur largeur et leur orientation, et 16 sont couverts par un chenal plus large. Douze traversées perpendiculaires contrôlent les deux rives sur six continents. La suite couvre aussi la confluence de l’Aldan, les chemins séparés du Mississippi, la transition du Tessin, les ports OSM et le Rhin près de Vaduz.

```sh
node --experimental-strip-types tests/spee-planet-rivers.test.mjs
```
