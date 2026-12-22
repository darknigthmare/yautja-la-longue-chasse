# SPEE · Le pont du Larvotto

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

La mission `viaduc` utilise le [boulevard du Larvotto, voie 92627405, version 6](https://www.openstreetmap.org/way/92627405/history/6), à Monaco. Son tracé de sept sommets est déjà dans la [carte de la Riviera](riviera.md), sous l’identifiant `w92627405.0`. La [fiche de provenance](../../app/game/spee/data/osm-larvotto-source.json) décrit le même tronçon, ses six croisements en plan et ses deux raccords. Cette base dérivée est disponible sous ODbL 1.0.

## Ce que la carte établit

Le [PBF conservé dans les données de test de Project OSRM](https://github.com/Project-OSRM/osrm-backend/blob/c694f3e9cf8c389b7fe20fdc3740ca91aca91618/test/data/monaco.osm.pbf) date du **5 mars 2016 à 00 h 26 min 02 s UTC**. Sur les 50 tronçons marqués comme ponts dans la Riviera, celui-ci présente un axe continu de 150,6 m, deux voies de circulation et plusieurs passages en contrebas. Les attributs OSM du tronçon comprennent `bridge=yes`, `layer=1`, `highway=primary` et `lanes=2`. Aucune des six voies traversées ne partage un nœud avec le pont. Leur attribut `layer` est absent.

Les coordonnées sont en mètres dans le plan tangent WGS84 de Port Hercule, à 7,422074° E et 43,735143° N. X augmente vers l’est et Z vers le sud. La distance suit l’axe du sud au nord à partir du premier nœud, 252418705. Les décimales servent à reproduire le calcul informatique. La précision réelle des relevés reste inconnue.

| Voie traversée | Identifiant OSM | Distance sur le pont | X | Z |
|---|---:|---:|---:|---:|
| Trottoir | 161882804 | 46,405 | 635,557 | −648,748 |
| Avenue des Spélugues | 25103769 | 55,746 | 635,973 | −658,080 |
| Rond-Point du Portier, côté sud | 353889272 | 58,320 | 636,088 | −660,651 |
| Rond-Point du Portier, côté nord | 353889276 | 128,187 | 630,997 | −730,230 |
| Voie de service indiquée incomplète | 156251967 | 129,865 | 630,812 | −731,898 |
| Chemin piéton | 161733901 | 134,756 | 630,272 | −736,759 |

Les deux observations de jeu visent le croisement des Spélugues. Le repère arrondi **X 636, Z −658** est à moins de 10 cm du point calculé. Le bord de l’emprise bâtie ou de l’eau le plus proche se trouve à environ 25,7 m dans le plan. Cette distance décrit uniquement le fond de carte.

## Ce que le jeu reconstitue

La couche OSM indique un ordre vertical relatif. Les archives ne donnent ni l’altitude du tablier, ni son épaisseur, ni la hauteur libre sous l’ouvrage. La largeur de 8 m vient de l’estimation régionale pour une voie principale. Le profil de franchissement, les appuis, les protections, les rampes et la place disponible pour le treuil relèvent de la simulation.

Dans le [modèle de jeu](../../app/game/spee/bridge.ts) contrôlé, les deux relevés occupent le même point X et Z. Le sol se trouve à Y 17,62 m et la chaussée supérieure à Y 24,31 m. Les 6,69 m d’écart entre les deux surfaces incluent l’épaisseur simulée du tablier. Les tracés de guidage mesurent environ 160 m de la rampe au relevé supérieur, 224 m pour descendre et revenir au relevé inférieur, puis 141 m pour gagner l’aire de récupération. Ces 525 m suivent les segments du guidage en trois dimensions. Un déplacement manuel peut être plus long ou plus court.

Au sud, le boulevard se prolonge par un tunnel, voie 254596487, exclu de la carte régionale. Au nord, le dernier nœud 21918838 rejoint un autre tronçon de pont, voie 4230074. Le traitement à deux niveaux porte sur les seuls 150,6 m étudiés. Les accès, le point de pose en X 554, Z −554 et le point de récupération en X 724, Z −760 sont propres à la mission. La scène ne constitue ni un relevé d’ingénierie ni un itinéraire pour circuler sur place.

## Vérification hors ligne

L’[extracteur](../../scripts/spee-osm-larvotto.py) utilise les dépendances Python de la [procédure OSM](osm.md) et le PBF déjà présent sous `work/spee-osm/monaco.osm.pbf`. Il vérifie l’empreinte du PBF et de la carte, projette les lignes, compare leurs sommets au PBF et recherche leurs nœuds communs. L’option `--check` compare le résultat au fichier distribué sans l’écraser. Sans cette option, il produit uniquement la fiche de provenance.

```sh
export PYTHONPATH="$PWD/work/spee-osm/lib"
python3 -B scripts/spee-osm-larvotto.py --check
node --test --test-isolation=none tests/spee-osm-larvotto-data.test.mjs tests/spee-osm-riviera-data.test.mjs
```

Le [test JavaScript](../../tests/spee-osm-larvotto-data.test.mjs) applique indépendamment la projection du jeu à toutes les voies, retrouve les six intersections des segments et compare les coordonnées, les distances, le tronçon et le repère de la mission. L’extraction vérifiée fait 3 884 octets en UTF-8. Son SHA-256 est `c10cc9d4932e6c38c6e04b7e75c5119a1256bb707812bca18ede1e5956249517`.

## Parcours navigateur

Le [contrôle Chromium](../../scripts/qa-spee-viaduc.mjs) utilise le fichier autonome avec le réseau désactivé. Il choisit le profil éco et le viaduc, rejoint le vaisseau, se pose et débarque. R lance la marche guidée, F accélère, E valide chaque relevé. Le contrôle recharge la page entre les deux relevés, vérifie le refus de H sous le pont puis le rappel sur l’aire de sortie. Il suit le treuillage et le retour orbital jusqu’au dépôt du rapport. Les captures sont enregistrées dans `work/spee-viaduc/`.

```sh
node scripts/build-spee-offline.mjs work/spee-viaduc/app
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-viaduc.mjs work/spee-viaduc/app/SPEE.html
```
