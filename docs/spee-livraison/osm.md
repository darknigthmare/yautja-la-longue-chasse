# SPEE · Sept quartiers OpenStreetMap sur trois continents

**[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)**

Sept extraits historiques permettent de parcourir des rues et des quais en Europe, en Amérique du Nord et en Asie. Les cartes contiennent **6 724 empreintes bâties et 2 817 tronçons de voirie**. Les données datent de 2015 à 2019 et présentent des lacunes, notamment dans le bâti de Baltimore. Le jeu estime les dimensions manquantes et l’apparence des façades. Les emplacements de départ et les objectifs sont des choix de jeu.

Dans l’atlas, choisir un secteur ou viser un point depuis sa carte. Une position dans un bassin ou en mer ne devient pas un point terrestre libre. Au sol, le nord reste en haut, la flèche verte indique le cap et le losange ambre indique la cible. Une échelle métrique accompagne la carte. Le jeu lit les géométries localement, sans requête vers un serveur de tuiles.

| Secteur et base dérivée | Origine WGS84, longitude puis latitude | Bâtiments | Tronçons | Espaces verts | Surfaces en eau | Traits de côte | Arbres relevés |
|---|---|---:|---:|---:|---:|---:|---:|
| [Monaco · Port Hercule](../../app/game/spee/data/osm.json) | 7.422074, 43.735143 | 2 092 | 1 073 | 22 | 16 | 15 | 199 |
| [Cap-d’Ail](../../app/game/spee/data/osm-cap-d-ail.json) | 7.405680, 43.719089 | 1 253 | 122 | 1 | 35 | 1 | 0 |
| [Roquebrune-Cap-Martin](../../app/game/spee/data/osm-roquebrune.json) | 7.467312, 43.761756 | 1 016 | 69 | 3 | 1 | 2 | 0 |
| [New York · West Village](../../app/game/spee/data/osm-new-york.json) | −74.005463, 40.737308 | 1 485 | 90 | 11 | 1 | 1 | 0 |
| [Singapour · Marina Bay](../../app/game/spee/data/osm-singapore.json) | 103.859796, 1.281625 | 30 | 222 | 13 | 10 | 0 | 29 |
| [Vaduz · Centre](../../app/game/spee/data/osm-vaduz.json) | 9.520317, 47.140129 | 372 | 238 | 32 | 8 | 0 | 12 |
| [Baltimore · Fell’s Point](../../app/game/spee/data/osm-baltimore.json) | −76.588600, 39.283840 | 476 | 1 003 | 87 | 7 | 10 | 4 |

Les compteurs portent sur des géométries après découpe. Une voie peut donner plusieurs tronçons. Un compteur nul indique une absence de données dans cette couche. La couverture s’arrête aux fenêtres terrestres du [manifeste](../../app/game/spee/data/osm-sources.json). Le relief provient des grilles SRTM3 sur la Côte d’Azur et Copernicus GLO-30 à Vaduz. Le sol reste plat à New York, Singapour et Baltimore.

## Importer un quartier dans le jeu

1. Dans l’atlas, pendant la préparation de la destination, ouvrir **+ OSM**.
2. Choisir un extrait OpenStreetMap XML 0.6 de petite taille (`.osm` ou `.xml`) ou le **JSON d’un seul secteur** produit par l’outil ci-dessous ou exporté depuis la pause. La limite est de 8 Mio. Un manifeste, du GeoJSON générique, une archive compressée ou un PBF brut ne conviennent pas à cet écran.
3. Facultatif, ajouter une grille SRTM brute `.hgt` couvrant le centre et les quatre coins du quartier, par exemple `N43E007.hgt`. Les grilles de 1 201 ou 3 601 points par côté sont acceptées. Sans relief disponible, la surface est plane.
4. Choisir **Installer et sélectionner**. Le jeu cherche une aire de pose dégagée et un accès à pied. Si le secteur est accepté, il apparaît dans « Quartiers importés ». Les cartes sont disponibles sur ce navigateur, dans la limite de six installations locales.

L’import fonctionne sans serveur de cartographie. Le [lecteur](../../app/game/spee/osmImport.ts) reconstruit uniquement les géométries utiles et leur provenance. Les adresses, noms de contributeurs, coordonnées de contact, balises inconnues et commentaires XML ne sont pas conservés. Le nom du fichier XML, sans son extension, sert de titre. Utiliser un nom public et neutre. La date provient de `meta osm_base` quand elle est disponible. La géométrie filtrée et la grille éventuelle sont enregistrées localement. Conserver les fichiers d’origine, y compris leurs noms, pour réinstaller les mêmes quartiers avant de transférer une sauvegarde sur un autre navigateur.

**Choix de la zone.** Le XML doit contenir exactement un élément `bounds` en degrés WGS84. La latitude doit rester entre −89° et +89°. Les côtés doivent mesurer entre 40 et 2 800 m, avec un rapport maximal de 12 pour 1. L’emprise ne peut pas traverser l’antéméridien. Prévoir un terrain dégagé autour du centre. Le lecteur accepte au plus 50 000 nœuds, 10 000 voies, 65 000 éléments à la racine et 80 000 sommets de tracés et de surfaces. Il faut au moins une voie, une empreinte bâtie ou un espace vert exploitable. Les plafonds par couche définis plus bas s’appliquent aussi.

**Limites du XML direct.** Les nœuds des voies doivent être présents. Les lignes sont coupées aux limites de l’emprise sans relier artificiellement des tronçons séparés. Seules les surfaces fermées entièrement dans la zone sont conservées. Les relations de transport, tunnels et niveaux de voirie ne sont pas simulés. Pour un littoral, des multipolygones de bâtiments, d’eau ou de végétation, ou des surfaces chevauchant le bord, préparer un JSON avec le script Python. Le lecteur vérifie les contours et les trous des JSON, refuse les géométries dégénérées, les auto-intersections, les identifiants en double et les zones trop complexes pour l’index de collisions. Il n’accepte ni références XML externes ni feuilles de style.

## Licence et accès aux données

Les **sept bases dérivées sont mises à disposition sous ODbL 1.0**. Chaque JSON conserve l’attribution et les liens de licence. Lors d’une diffusion publique, conserver les crédits, l’accès à la licence et la possibilité de récupérer les bases dérivées en format lisible par machine, gratuitement en ligne. Les conditions de partage des adaptations figurent aux articles 4.2 à 4.6 de la licence. La mention concerne les données cartographiques.

Dans la pause, déplier « © OpenStreetMap contributors · ODbL 1.0 » pour enregistrer chaque fichier et le manifeste. Le manifeste donne la fenêtre ouest, sud, est, nord, la révision de la source, une date UTC, le nombre de géométries par couche et les empreintes SHA-256. L’empreinte `sourceSha256` porte sur le PBF, `sha256` sur les octets du JSON UTF-8 compact terminé par un saut de ligne LF.

Les fichiers proviennent des jeux d’essai de deux moteurs de routage. Les droits sur les données sont détaillés sur la [page de droits OpenStreetMap](https://www.openstreetmap.org/copyright).

| Secteur | Distribution PBF | Date UTC | Origine de la date |
|---|---|---|---|
| Monaco et littoral français | [Project OSRM · monaco.osm.pbf](https://github.com/Project-OSRM/osrm-backend/blob/c694f3e9cf8c389b7fe20fdc3740ca91aca91618/test/data/monaco.osm.pbf) | 05/03/2016 | Réplication |
| New York | [Valhalla · nyc.osm.pbf](https://github.com/valhalla/valhalla/blob/266e7d5da262cba675e2170904cc20e8c14b9a5e/test/data/nyc.osm.pbf) | 06/02/2015 | Dernière modification |
| Singapour | [Valhalla · bayfront_singapore.osm.pbf](https://github.com/valhalla/valhalla/blob/266e7d5da262cba675e2170904cc20e8c14b9a5e/test/data/bayfront_singapore.osm.pbf) | 05/12/2019 | Dernière modification |
| Vaduz | [Valhalla · liechtenstein-latest.osm.pbf](https://github.com/valhalla/valhalla/blob/266e7d5da262cba675e2170904cc20e8c14b9a5e/test/data/liechtenstein-latest.osm.pbf) | 27/07/2015 | Réplication |
| Baltimore | [Valhalla · baltimore.osm.pbf](https://github.com/valhalla/valhalla/blob/266e7d5da262cba675e2170904cc20e8c14b9a5e/test/data/baltimore.osm.pbf) | 27/02/2015 | Dernière modification |

Quand l’en-tête du PBF ne précise aucune date de réplication, le champ `date` reprend la modification OSM la plus récente de ce fichier. Le champ `dateBasis` vaut alors `latest-edit` et un astérisque figure dans les crédits. La date de collecte du fichier reste inconnue.

## Reproduire les sept extraits

Depuis la racine du jeu, avec Python 3.11 ou plus récent. La première commande installe les dépendances hors du jeu. L’extraction elle-même fonctionne sans réseau.

```sh
python3 -m pip install --target work/spee-osm/lib osmium==4.4.0 shapely==2.2.0
export PYTHONPATH="$PWD/work/spee-osm/lib"
curl -fL 'https://raw.githubusercontent.com/Project-OSRM/osrm-backend/c694f3e9cf8c389b7fe20fdc3740ca91aca91618/test/data/monaco.osm.pbf' -o work/spee-osm/monaco.osm.pbf
valhalla='https://raw.githubusercontent.com/valhalla/valhalla/266e7d5da262cba675e2170904cc20e8c14b9a5e/test/data'
for f in nyc.osm.pbf bayfront_singapore.osm.pbf liechtenstein-latest.osm.pbf baltimore.osm.pbf; do
  curl -fL "$valhalla/$f" -o "work/spee-osm/$f" || exit 1
done
python3 scripts/spee-osm-import.py work/spee-osm --catalogue --out work/spee-osm/export
python3 scripts/spee-osm-import.py work/spee-osm --traffic --out work/spee-osm/export
for f in app/game/spee/data/osm*.json
do
  case "$f" in *osm-riviera*|*osm-larvotto*) continue ;; esac
  cmp "$f" "work/spee-osm/export/${f##*/}" || exit 1
done
python3 scripts/spee-osm-test.py
```

La commande `--traffic` produit [les attributs de voirie et les exclusions des plans intérieurs](terre-20.md) dans une couche distincte. Elle vérifie les cinq PBF puis utilise le découpage des cinq districts intégrés au jeu.

Les fichiers de la [carte régionale continue](riviera.md) ont une procédure de génération et un manifeste propres.

La commande `--catalogue` vérifie le SHA-256 de chaque PBF et attend la réussite de toutes les extractions avant d’écrire. Sans `--out`, elle régénère les sept fichiers et le manifeste dans `app/game/spee/data/`. Pour reproduire seulement les trois fichiers historiques, passer `work/spee-osm/monaco.osm.pbf --riviera` au script. Cette option écrit par défaut dans `work/spee-osm/export` pour préserver le manifeste complet. Les contrôles portent aussi sur les emprises, les identifiants, les géométries valides, la présence de la mer et le dégagement de l’origine. Un cas XML artificiel teste une cour intérieure, la découpe d’une voie, le rejet d’une origine dans un bâtiment et le filtrage des adresses.

## Préparer une autre zone

L’[importeur](../../scripts/spee-osm-import.py) lit un fichier OpenStreetMap XML `.osm` ou binaire `.osm.pbf`, avec les nœuds référencés par les voies et les relations complètes. Utiliser uniquement des données OSM redistribuables sous ODbL. Indiquer une URL publique et la date réelle de l’extrait. La commande suivante reproduit un secteur d’essai à partir du même fichier source.

```sh
python3 scripts/spee-osm-import.py work/spee-osm/monaco.osm.pbf \
  --id port-test --name "Port Hercule" --origin 7.422074 43.735143 \
  --bbox 7.412 43.727 7.432 43.743 --sea 7.43 43.7317 --sea 7.431 43.73805 \
  --date 2016-03-05T00:26:02Z \
  --url https://raw.githubusercontent.com/Project-OSRM/osrm-backend/c694f3e9cf8c389b7fe20fdc3740ca91aca91618/test/data/monaco.osm.pbf \
  --out work/spee-osm/port-test
```

- Pour utiliser un autre extrait, remplacer le chemin, l’identifiant, le nom, les coordonnées, la date et l’URL. Les coordonnées suivent l’ordre longitude, latitude en degrés. `--bbox` reçoit ouest, sud, est, nord. Séparer les cadres traversant l’antéméridien.
- Pour chaque bassin de mer isolé par le cadre, ajouter `--sea LONGITUDE LATITUDE` avec un point effectivement en mer. Omettre cette option pour une emprise sans trait de côte. Les polygones d’eau intérieure proviennent des tags OSM. Contrôler visuellement les bassins, les contours et les éventuels manques de nœuds.
- Les limites par secteur sont 3 000 empreintes bâties, 5 000 tronçons de voirie, 2 000 arbres, 300 surfaces vertes, 300 surfaces en eau et 5 000 traits de côte. Réduire le cadre en cas de dépassement.
- L’import personnalisé écrit un JSON et son manifeste dans le répertoire de préparation. Pour essayer l’exemple en jeu, choisir `work/spee-osm/port-test/osm-port-test.json` dans **+ OSM**. Pour inclure un secteur supplémentaire par défaut dans une distribution, choisir une emprise distincte, copier le JSON dans `app/game/spee/data/`, ajouter son entrée au manifeste commun et son import au tableau `regions` de [osm.ts](../../app/game/spee/osm.ts). Vérifier l’altitude, la pente, les collisions, la desserte à pied et les crédits avant de reconstruire le jeu. Conserver les identifiants déjà publiés pour les sauvegardes.

## Transformations

Les sommets sont exprimés en degrés dans le repère horizontal OGC:CRS84, au pas de 10⁻⁷ degré. Le jeu effectue la conversion WGS84 vers le repère tangent local. Les coordonnées de la carte se lisent avec l’est en X positif et le sud en Z positif. La couche OSM ne fournit pas de datum vertical.

Les voies et relations sont assemblées par libosmium, puis découpées avec Shapely. Les identifiants des fragments conservent le type et l’identifiant du PBF, par exemple `w` pour voie et `r` pour relation, suivis des indices de découpe. Certains fichiers, notamment celui de Singapour, renumérotent les objets. Les polygones de mer sont reconstruits avec le littoral et la limite du cadre. À Singapour, la relation 95 de Marina Reservoir est coupée hors du cadre. Pour cet extrait vérifié uniquement, le script conserve les segments de rive, ferme les polygones sur les bords du cadre et retient les deux parties en eau. Les trous intérieurs sont préservés. Les noms d’usagers, adresses, historiques d’édition et autres tags inutiles ne figurent pas dans les JSON du jeu.

Une hauteur OSM en mètres prime sur le nombre d’étages, converti à 3 m par niveau. En dernier recours, l’aire de l’empreinte donne une hauteur indicative de 3, 6, 10 ou 15 m. La largeur d’une voie est lue en mètres ou estimée selon la catégorie. Les champs `heightSource` et `widthSource` distinguent ces cas. Cette édition comprend 1 481 hauteurs explicites, 119 dérivées du nombre d’étages et 5 124 estimées à partir de l’aire. Cinq tronçons à Baltimore indiquent une largeur explicite. Les tunnels sont écartés. Le marquage des ponts ne suffit pas à restituer leurs niveaux. Le jeu ne doit pas servir à la navigation réelle.
