# Traverser la Riviera dans SPEE

Sélectionner **Riviera · Trois escales** pour parcourir Cap-d’Ail, Monaco et Roquebrune dans une seule scène. En vol, choisir une escale et enclencher le guidage. À pied, relever la balise de l’escale avant de lancer la marche guidée. L’itinéraire passe par le port Hercule lorsque les deux autres escales sont reliées. Le vaisseau reste à son emplacement pendant la marche.

| Trajet entre rampes | Longueur du tracé au sol | Temps de marche à 4,2 m/s |
|---|---:|---:|
| Monaco ↔ Cap-d’Ail | 2 631 m | environ 10 min 26 s |
| Monaco ↔ Roquebrune | 5 804 m | environ 23 min 02 s |
| Cap-d’Ail ↔ Roquebrune par Monaco | 8 435 m | environ 33 min 28 s |

Les distances suivent le tracé horizontal. Elles excluent les détours vers les balises. La direction change à moins de 10 cm des sommets, ce qui raccourcit le trajet réellement parcouru de quelques mètres. L’accélération enchaîne plusieurs pas physiques par image.

## Un seul repère

La [carte régionale](riviera.md) provient d’un extrait OpenStreetMap du 5 mars 2016, d’environ 6,36 × 5,33 km, mer comprise. Seul l’identifiant `riviera` charge cet extrait. Les missions de quartier, les coordonnées libres, les cartes importées et les autres astres conservent leurs secteurs respectifs.

Le plan tangent WGS84 reste centré sur le port Hercule, à 43,735143° N et 7,422074° E. Le moteur mesure X vers l’est, Z vers le sud et Y vers le haut, en mètres. Les escales, la coque, les obstacles et le joueur partagent cette origine pendant toute la traversée. Le nom du secteur suit l’escale la plus proche à l’intérieur de la carte. Les frontières administratives ne sont pas modélisées.

| Indice | Escale | X de l’aire | Z de l’aire | Hauteur relative du sol |
|---|---|---:|---:|---:|
| 0 | Port Hercule | 0 m | 0 m | 0 m |
| 1 | Cap-d’Ail | −1 321,09 m | 1 783,58 m | environ 0 m |
| 2 | Roquebrune | 3 642,85 m | −2 957,89 m | environ +159 m |

Ces hauteurs utilisent le [relief SRTM3](elevation.md) rapporté à l’origine du jeu, avec une référence verticale EGM96. Le maillage de collision comporte 577 × 577 sommets espacés de 16 m et s’étend à 4 608 m de part et d’autre de chaque axe. Le relevé radar d’origine est plus grossier, avec un pas d’environ 67 × 93 m à Monaco. Les coordonnées de jeu sont bornées à ±4 500 m par axe. Le contour réel de l’extrait limite davantage les déplacements. La pose exige notamment un dégagement de 9 m autour du centre, un sol hors de l’eau et une pente suffisamment faible. Les trois aires d’origine satisfont ces critères avec la grille embarquée.

## Données et itinéraires

Les tracés de [rivieraWalk.ts](../../app/game/spee/rivieraWalk.ts) sont dérivés de la [base régionale](../../app/game/spee/data/osm-riviera.json), [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Le [manifeste](../../app/game/spee/data/osm-riviera-source.json) précise la révision du fichier source et les empreintes des données.

Le [contrôle spatial](../../scripts/spee-osm-riviera-test.py) calcule les chemins du graphe des voies depuis Monaco. Pour examiner les sommets bruts, installer les dépendances de la [procédure régionale](riviera.md), puis lancer la commande suivante.

```sh
PYTHONPATH=work/spee-osm/lib SPEE_RIVIERA_PATHS=1 python3 -B scripts/spee-osm-riviera-test.py
```

Le fichier intermédiaire `work/spee-osm/riviera-paths.json` contient les sommets en mètres. Le tracé jouable rejoint les rampes situées 8 m au sud des aires. Les raccords contournent l’empreinte du vaisseau. Les tronçons presque rectilignes sont simplifiés avec un écart maximal de 1,3 m aux sommets intermédiaires, sous contrôle du bâti et de l’eau. Deux sommets près de Monaco ont été décalés de 50 cm vers l’est pour augmenter le dégagement. Les deux branches comportent 88 et 141 sommets, rampes incluses. Le jeu réutilise ces points dans les deux sens et ne charge aucun service de routage.

La voirie historique peut différer des rues actuelles. Les hauteurs des bâtiments sont estimées, les tunnels sont exclus et les ponts ne disposent pas de profil vertical propre. Ces trajets sont destinés au jeu. Ils ne permettent pas de vérifier les accès piétons ou la sécurité d’un parcours réel.

## Contrôle hors ligne

```sh
node --experimental-strip-types tests/spee-riviera.test.mjs
```

Le [test](../../tests/spee-riviera.test.mjs) vérifie que le port Hercule, le port de Cap-d’Ail, le port de Fontvieille et un point en mer au large de Roquebrune bloquent la pose et la marche. Il contrôle aussi deux points terrestres, dont les jardins de Saint-Martin, les trois aires et le passage de chaque rampe à sa balise.

Le test part du hangar, descend à Monaco et enchaîne les vols guidés vers Cap-d’Ail puis Roquebrune. Après la pose et la sortie, le pilote de marche transmet sa direction aux commandes normales du joueur. À 60 Hz, chaque déplacement horizontal doit mesurer 7 cm avec les collisions actives et sans action de saut. Le trajet depuis Roquebrune a demandé 120 434 pas, soit 8 430,38 m. Le retour a demandé 120 435 pas, soit 8 430,45 m. Des contrôles de sauvegarde et de distance au tracé jalonnent les deux traversées.

## Contrôle dans un SIG

Le fichier **Riviera.geojson** du lot autonome ou du lot de sources s’ouvre comme couche vectorielle dans QGIS. On peut le recréer hors ligne en utilisant Node 24 depuis la racine du jeu.

```sh
node --experimental-strip-types scripts/spee-riviera-geojson.mjs Riviera.geojson
```

Le script extrait les trois aires, les trois balises et les trois lignes bidirectionnelles directement du terrain et des parcours de jeu. Les points sont situés en longitude et latitude WGS84 avec une hauteur ellipsoïdale nulle pour la conversion horizontale, comme à l’import des emprises. Le champ `sol_relatif_m` conserve séparément la hauteur de la simulation par rapport à l’origine du port Hercule. Le champ `longueur_plan_m` suit les sommets du parcours. Les lignes commencent à la rampe, à 8 m du centre de l’aire. Le fichier contient les positions d’objets fictifs et des voies issues d’une carte historique. Il est destiné à la comparaison des données du jeu.

| Contrôle de la livraison 5 | Résultat |
|---|---:|
| Géométries GeoJSON valides | 9 sur 9 |
| Monaco ↔ Cap-d’Ail | 2 631,15 m |
| Monaco ↔ Roquebrune | 5 803,78 m |
| Cap-d’Ail ↔ Roquebrune via Monaco | 8 434,93 m |
| Écart maximal après conversion des sommets et retour au repère du jeu | 0,666 mm |

L’écart mesure uniquement la conversion numérique et l’arrondi de l’export. La précision géographique réelle dépend des relevés d’origine. Les tracés sont dérivés de données [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
