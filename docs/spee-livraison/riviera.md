# SPEE · Carte continue de la Riviera

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

La carte `riviera` couvre les trois repères de Cap-d’Ail, Port Hercule et Roquebrune-Cap-Martin, ainsi que tout l’intervalle entre les trois fenêtres cartographiques historiques. Le script extrait une seule emprise du fichier source. Les voies et les surfaces qui traversaient les anciennes limites se prolongent dans la même carte.

La [base dérivée de la Riviera](../../app/game/spee/data/osm-riviera.json) est distribuée sous ODbL 1.0 avec son [manifeste indépendant](../../app/game/spee/data/osm-riviera-source.json). Les [sept secteurs de quartier](osm.md) conservent leurs identifiants, leurs cartes et leur propre manifeste. Le périmètre de la Riviera recouvre trois de ces secteurs. Additionner les quantités des deux catalogues compterait deux fois une partie du territoire.

## Emprise et distances

Les coordonnées horizontales suivent le repère OGC:CRS84, longitude puis latitude WGS84. La fenêtre s’étend de 7,394° à 7,473° Est et de 43,716° à 43,764° Nord. Elle mesure environ **6,36 km d’ouest en est et 5,33 km du nord au sud**, mer comprise. Le plan tangent d’origine est celui de Monaco. X croît vers l’est et Z vers le sud.

| Repère | Longitude, latitude | X en m | Z en m | Distance plane à l’origine en m |
|---|---|---:|---:|---:|
| Port Hercule | 7,422074° E, 43,735143° N | 0 | 0 | 0 |
| Cap-d’Ail | 7,405680° E, 43,719089° N | −1 321,09 | 1 783,58 | 2 219,56 |
| Roquebrune-Cap-Martin | 7,467312° E, 43,761756° N | 3 642,85 | −2 957,89 | 4 692,50 |

Le coin nord-est est à 5 206,15 m de l’origine. Les extrêmes de la fenêtre projetée sont environ −2 262 à 4 104 m en X et −3 207 à 2 127 m en Z. Les repères désignent les anciennes origines de quartier. Les aires de pose retenues par le jeu peuvent être décalées en fonction du relief et des obstacles.

## Contenu et limites

| Couche | Objets après découpe |
|---|---:|
| Empreintes bâties | 12 335 |
| Tronçons de voirie et chemins | 2 102 |
| Espaces verts | 87 |
| Surfaces en eau, mer comprise | 94 |
| Traits de côte | 21 |
| Arbres cartographiés | 211 |

La mer forme une surface continue avec un anneau intérieur. Sa limite provient des traits de côte découpés et des bords de la fenêtre. Un point en mer à 7,43° E et 43,7317° N désigne le bassin à remplir. Les contrôles portent sur plusieurs points des ports et au large de Roquebrune, ainsi que sur les jardins de Saint-Martin à terre.

Le PBF est un instantané du **5 mars 2016 à 00 h 26 min 02 s UTC**. L’inventaire historique est incomplet. Les 12 335 hauteurs du bâti sont estimées selon la surface de chaque empreinte. Un seul tronçon possède une largeur explicite. Les 50 tronçons marqués comme ponts ne décrivent pas leur profil vertical. Les tunnels sont écartés. Le relief et les règles de collision sont traités séparément. La carte ne convient pas à la navigation réelle.

Le fichier régional dépasse les plafonds du lecteur de petits quartiers, notamment pour l’étendue et le nombre d’empreintes. Seul l’outil dédié accepte cette taille pour le PBF dont l’empreinte est vérifiée. Le lecteur de quartiers conserve ses limites.

## Provenance et reproduction hors ligne

Le fichier local `work/spee-osm/monaco.osm.pbf` correspond au [jeu d’essai Project OSRM](https://github.com/Project-OSRM/osrm-backend/blob/c694f3e9cf8c389b7fe20fdc3740ca91aca91618/test/data/monaco.osm.pbf). L’[outil régional](../../scripts/spee-osm-riviera.py) réutilise le [traitement des quartiers](../../scripts/spee-osm-import.py) avec sa validation SHA-256 et la même attribution. Il n’effectue aucune requête réseau. Il écrit exclusivement les deux fichiers de la Riviera.

| Fichier | SHA-256 |
|---|---|
| PBF d’origine | `36c0f0029ed838897322382611b67e8e5e7bcb07d5b17a25f3574dec54f1c23c` |
| JSON régional, 3 765 549 octets | `35a8724c4ddad196afdc36772d22ecf4d143f338ff7963ca72c60caa5237bae1` |
| Manifeste régional | `750c578ac1967f37510bb26e4e38256a35f4c869fa1eeebfc32376044c553e19` |

Depuis la racine du jeu, utiliser Python 3.11 ou plus récent avec les bibliothèques de la [procédure OSM](osm.md) déjà installées, osmium 4.4.0 et Shapely 2.2.0. Pour vérifier le résultat sans remplacer les fichiers distribués, exécuter les commandes suivantes.

```sh
export PYTHONPATH="$PWD/work/spee-osm/lib"
python3 -B scripts/spee-osm-riviera.py --out work/spee-osm/recheck-riviera
cmp app/game/spee/data/osm-riviera.json work/spee-osm/recheck-riviera/osm-riviera.json
cmp app/game/spee/data/osm-riviera-source.json work/spee-osm/recheck-riviera/osm-riviera-source.json
node --test --test-isolation=none tests/spee-osm-riviera-data.test.mjs
python3 -B scripts/spee-osm-riviera-test.py
```

Sans `--out`, le script de génération écrit les deux JSON sous `app/game/spee/data`. Une seconde extraction indépendante a reproduit les deux fichiers à l’octet près. La réexportation du JSON compact par `JSON.stringify` suivi d’un saut de ligne LF restitue également le fichier régional original.

## Contrôle de continuité

Le [test JavaScript](../../tests/spee-osm-riviera-data.test.mjs) vérifie le manifeste, les dimensions, les identifiants et la conservation des références OSM de chaque ancienne carte. Le [test spatial](../../scripts/spee-osm-riviera-test.py) vérifie les géométries avec GEOS, puis convertit les sommets en mètres dans le plan tangent de Monaco. Il relie uniquement les sommets partagés à coordonnées identiques. Il exclut les autoroutes, leurs bretelles et les pistes de course, puis retire les segments passant à 40 cm ou moins de l’eau ou du bâti et à 80 cm ou moins des arbres.

Les sommets restants les plus proches des trois repères se trouvent à moins de 21 m de chacun. Ils appartiennent au même réseau connecté. Les longueurs suivantes excluent les quelques mètres entre le repère et son sommet le plus proche.

| Chemin sur le graphe plan | Distance |
|---|---:|
| Port Hercule → Cap-d’Ail | 2 632,8 m |
| Port Hercule → Roquebrune | 5 808,2 m |
| Cap-d’Ail → Roquebrune | 8 196,1 m |

Le calcul ignore les sens de circulation, les droits d’accès et la pente. Il prouve la continuité géométrique des tracés. La validation d’un déplacement complet en jeu nécessite ses propres essais. Pour préparer ces essais, lancer `SPEE_RIVIERA_PATHS=1 python3 -B scripts/spee-osm-riviera-test.py`. Le fichier local `work/spee-osm/riviera-paths.json` contient les deux suites de coordonnées X et Z depuis le Port. Chacune inclut aussi les raccords aux repères à ses extrémités, en dehors du calcul de longueur.
