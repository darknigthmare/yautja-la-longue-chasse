# SPEE 20 · De la rue aux bâtiments en L

## Trouver une entrée

À pied, active le masque avec **M**. Dans un rayon de 60 m, suis la distance et le cap vers le cadre turquoise. **Entrée simulée** désigne une porte inventée pour le jeu. **Entrée publique OSM** exige un sommet commun à la façade et à une entrée explicitement publique. À l’intérieur, monte avec **ZQSD** ou **WASD** et rejoins la volée suivante au palier. Le masque indique le niveau. Reviens à ciel ouvert avant d’appeler le treuil avec **H**. La Terre reste indestructible.

Les nouveaux plans suivent le contour des ailes en L et des polygones irréguliers jusqu’à 18 sommets. Le jeu vérifie la largeur du seuil, la pente et le dégagement de la cage d’escalier. Il découpe les trémies et le passage dans les murs du bâtiment. Les parties évidées restent à ciel ouvert. Les cours intérieures, élévations sur pilotis et contours découpés identifiés restent fermés. Une porte publique trop proche d’un angle ou devant un obstacle ne se déplace pas sur une autre façade.

Les imports XML, MVT et PBF recherchent une entrée `entrance=main` ou `entrance=yes` avec `access=yes` ou `access=public`. Les bâtiments signalés comme privés, résidentiels ou à accès restreint sont exclus. Un point voisin isolé ne suffit pas. Le JSON normalisé emploie l’indice `publicDoor` sur l’anneau extérieur. La source d’un import local reste à vérifier par son auteur. Les intérieurs et leurs circulations sont fictifs dans tous les cas.

## Couverture mesurée

Les cinq districts intégrés passent de **97 à 355 plans admissibles sur 14 698 empreintes**, dont 271 plans irréguliers. Dans chaque district, un parcours numérique a relié la porte d’un bâtiment irrégulier au niveau suivant. Le contrôle des accès et des coupures de cadre écarte 444 empreintes avant la génération des plans. Les extraits d’origine ne contiennent aucune entrée explicitement publique satisfaisant le filtre. Les contrôles d’entrées publiques utilisent donc des géométries de test.

| District | Empreintes | Plans | Dont irréguliers | Tronçons avec attributs | Sens uniques | Vitesses | Repères routiers |
|---|---:|---:|---:|---:|---:|---:|---:|
| Riviera | 12 335 | 61 | 54 | 725 | 455 | 76 | 543 |
| New York | 1 485 | 131 | 119 | 75 | 61 | 0 | 160 |
| Singapour | 30 | 5 | 3 | 125 | 108 | 67 | 85 |
| Vaduz | 372 | 73 | 33 | 66 | 7 | 38 | 55 |
| Baltimore | 476 | 85 | 62 | 288 | 195 | 31 | 248 |
| **Total** | **14 698** | **355** | **271** | **1 279** | **826** | **212** | **1 091** |

Un repère compte une référence à un sommet portant un passage piéton, un feu ou un stop. Plusieurs tronçons peuvent partager un même sommet. Ces chiffres décrivent les extraits embarqués et ne mesurent pas la couverture mondiale.

## Traverser et circuler

Jusqu’à 36 véhicules suivent les voies du quartier sous 360 m d’altitude relative. Le graphe local couvre au plus 12 cellules et 640 segments. Les limitations explicites en km/h ou mph plafonnent les vitesses de simulation. Les véhicules anticipent les feux et stops sur plusieurs segments, cèdent le passage au joueur et s’arrêtent pendant les traversées.

Les feux partagent un cycle simulé de 40 secondes avec deux axes alternés. Sur les passages balisés, les 16 dernières secondes sont réservées aux piétons. La marche occupe 12 secondes entre deux marges de sécurité. Le rendu regroupe les marquages, les feux et les silhouettes dans un lot instancié pour les 24 sites les plus proches à moins de 190 m. Les marcheurs apparaissent jusqu’à 110 m de haut sur les passages au sol de 14 m de large au maximum. Ces déplacements sont simulés localement, sans horaires ni trafic réel.

## Relevés photogrammétriques

Les [relevés PLY locaux](ciel-et-terrain.md#ajouter-ses-relevés-photogrammétriques) acceptent les coordonnées flottantes sur 32 ou 64 bits, les triangles et les quadrilatères convexes. Le décodeur contrôle les indices et la géométrie des quadrilatères avant de produire deux triangles. Limites par fichier de 4 Mio, 65 535 sommets à moins de 512 m de l’origine et 131 072 triangles après découpe.

Le chargement privilégie les cinq sites proches. Il anticipe ensuite jusqu’à trois fichiers en évaluant le point de passage le plus proche le long du trajet prévu sur 2,5 s ou 1 100 m. Une seule tâche décode les données par lots. Le cache conserve au maximum huit fichiers et 20 Mio de géométrie et de contacts. Un fichier anticipé ne devient visible et solide qu’à la demande. La couverture dépend des relevés locaux sélectionnés.

## Reproduction

Pour récupérer la couche complémentaire, ouvre [osm-traffic.json](../../app/game/spee/data/osm-traffic.json) dans le dépôt et choisis **Download raw file**. Tu peux aussi copier directement le fichier depuis `app/game/spee/data/`. Le menu de pause fournit les extraits géographiques historiques. Le dépôt fournit la couche supplémentaire. La clé `districts` associe les attributs aux identifiants des tronçons et `closed` contient uniquement des indices de bâtiments à laisser fermés dans chaque extrait.

Les références routières proviennent des cinq PBF répertoriés dans [le catalogue OSM](osm.md). Données [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), sous ODbL 1.0. Après préparation des fichiers et des dépendances du catalogue, cette commande vérifie leurs empreintes SHA-256 et régénère les attributs sans changer les empreintes des bâtiments.

```sh
python3 scripts/spee-osm-import.py --traffic work/spee-osm --out work/spee-osm/export
cmp app/game/spee/data/osm-traffic.json work/spee-osm/export/osm-traffic.json
```

Les tests `spee-earth-levels` vérifient le seuil public, l’escalier en L, le cycle piéton et toutes les références de voirie. Les tests `spee-planet-vector`, `spee-osm-import` et `spee-scans` couvrent les imports. La scène de contrôle `spee-earth-uhd` sous Chromium mesure les pixels du passage et des feux, le déplacement de la circulation, la hauteur du pont et le rendu des relevés.
