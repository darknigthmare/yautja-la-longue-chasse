# Terre • sources du fond mondial de SPEE 21

Les distances au sol utilisent l’ellipsoïde WGS84. La précision des observations varie avec la couche, la date et la latitude. Chaque secteur est lu à la demande. Les hauteurs statistiques servent à peupler une zone en attendant des données plus précises. Une construction générée ne permet pas de déduire la forme réelle d’un immeuble.

Les fichiers sont placés dans `public/game/spee/relief`. Les fiches de `app/game/spee/data` donnent les adresses de téléchargement, la version, les paramètres de grille et les empreintes disponibles. Les générateurs correspondants se trouvent dans `scripts`. Les adaptations des œuvres sous [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) sont décrites ci-dessous. Conserver les attributions et les liens en cas de redistribution.

## Référence verticale

- **Géoïde** — [NGA EGM2008 et EGM96 distribués par PROJ](https://github.com/OSGeo/PROJ-data/blob/master/us_nga/us_nga_README.txt), domaine public. La préparation par `scripts/spee-geoid.py` vérifie les empreintes des deux entrées et conserve les hauteurs signées au centimètre. La grille de référence EGM96 de PROJ s’appelle `egm96_15.gtx`. Le modèle [EGM2008 à 2,5 minutes d’arc](https://cdn.proj.org/us_nga_egm08_25.tif) comprend 8 640 colonnes et 4 321 lignes.
- Les deux modèles à 15′ restent disponibles sans réseau. Les 648 secteurs EGM2008 plus fins occupent 16 126 394 octets dans la distribution complète. Quatre secteurs au maximum restent actifs, avec une cinquième lecture en attente. L’activation est suspendue pendant le poser et la marche.
- L’altitude de vol et du sol est exprimée en mètres au-dessus de la mer. La position cartésienne ECEF prend la hauteur au-dessus de l’ellipsoïde WGS84, obtenue en ajoutant l’ondulation locale du géoïde. Le raccord des hauteurs SRTM à EGM2008 se fait avant le mélange des sources. Les rasters Terrarium sans référence verticale homogène gardent leur niveau publié.
- La maille affichée dans l’atlas mesure le pas du relevé. L’arrondi au centimètre du géoïde décrit son encodage. La précision géographique réelle dépend du levé, des obstacles, des raccords et de la pente.

## Terrain et eau

- **terre** — NOAA National Centers for Environmental Information (2022). [ETOPO 2022 15 Arc-Second Global Relief Model](https://doi.org/10.25921/fd45-gt74). NOAA National Centers for Environmental Information. Variante fournie à 60 secondes d’arc, surface, référence EGM2008. Altitudes signées arrondies au mètre, découpage et compression de 233 280 000 échantillons. Espacement nord-sud voisin de 1,85 km. Fiche `etopo2022.json`, outil `spee-etopo-2022.py`.
- **eaux** — Source: EC JRC/Google. [Global Surface Water, v1.4](https://global-surface-water.appspot.com/download), saisonnalité 2021. Pekel J.-F., Cottam A., Gorelick N., Belward A.S. (2016). [High-resolution mapping of global surface water and its long-term changes](https://doi.org/10.1038/nature20584). Nature 540, 418–422. Seuil de 11 mois d’eau observée, regroupement des cellules et conservation sélective de détails au voisinage des zones bâties à l’aide de WSF® 3D v02 du DLR (CC BY 4.0). Le masque peut manquer des rivières étroites et saisonnières. Fiche `surfaceWater.json`, outil `spee-world-water.py`.

### Écorégions et végétation

La distribution inclut une adaptation de la [carte RESOLVE Ecoregions 2017](https://storage.googleapis.com/teow2016/Ecoregions2017.zip). Dinerstein, E. et al. (2017), [An Ecoregion-Based Approach to Protecting Half the Terrestrial Realm](https://doi.org/10.1093/biosci/bix014), *BioScience*, 67(6), 534–545. Licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les 847 noms, les numéros de région, les royaumes biogéographiques et les 14 biomes proviennent du fichier source. Les légendes françaises des milieux et les règles de peuplement sont des adaptations du jeu.

Le script [spee-ecoregions.py](../../scripts/spee-ecoregions.py) vérifie l’empreinte de l’archive et la licence de chaque enregistrement. Il échantillonne les polygones au centre des cellules WGS84. La grille de 43 200 × 21 600 contient 307 141 837 cellules classées. Un secteur de 10° de côté conserve les changements de code dans l’ordre des lignes. Le code nul désigne une absence de donnée. Les numéros d’origine sont décalés de un pour conserver la région 0.

- **Fond** — carte de 15′ incluse dans l’application. Sur une côte émergée qui tombe dans une cellule sans classe, les peuplements peuvent employer la cellule terrestre la plus proche de la couronne voisine. L’étiquette du relevé reste celle de la cellule survolée.
- **Approche** — 463 secteurs de 30″ totalisant 6 974 686 octets, soit environ 930 m de maille à l’équateur. Un seul chargement à la fois. Les quatre secteurs actifs sont limités à 640 000 octets de plages décodées. L’activation attend la fin de la pose ou du déplacement à pied.
- **Terrain** — le relief, les obstacles, les plans d’eau et les occupations du sol locales priment sur les milieux possibles. Les arbres sauvages reçoivent un emplacement stable. Les villages, les vergers et les parcelles conservent leurs propres règles. Le rayon du tronc sert aux collisions au sol. Le volume de visibilité comprend la cime et le balancement.

Cette carte décrit des milieux. Les peuplements, les âges, les dimensions individuelles et les positions précises des arbres relèvent de la simulation. Les limites fines des peuplements ne sont pas connues partout.

### Matières au sol

[Poly Haven](https://polyhaven.com/license) distribue les matériaux suivants sous [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Le jeu les utilise comme **exemples physiques de matières**. Un sol de mangrove peut avoir le grain d’un échantillon de vase mesuré ailleurs. Les images locales, les emprises et le relief restent distincts de cette simulation visuelle.

| Analogue dans le jeu | Échantillon et crédit | Largeur du motif |
| --- | --- | ---: |
| Herbage | [grass_ground](https://polyhaven.com/a/grass_ground) · Charlotte Baglioni | 2,51 m |
| Mousse et feuilles | [forest_leaves_02](https://polyhaven.com/a/forest_leaves_02) · Rob Tuytel | 3,001 m |
| Vase du sous-bois | [mud_forest](https://polyhaven.com/a/mud_forest) · eye-candy.xyz | 2,35 m |
| Terre de culture | [farm_soil](https://polyhaven.com/a/farm_soil) · Amal Kumar | 2 m |
| Sable | [dense_sand](https://polyhaven.com/a/dense_sand) · Dimitrios Savva | 1,8 m |
| Neige | [snow_02](https://polyhaven.com/a/snow_02) · Rob Tuytel | 2 m |
| Roche | [rocks_ground_04](https://polyhaven.com/a/rocks_ground_04) · Rob Tuytel | 2 m |
| Herbe sèche | [withered_grass](https://polyhaven.com/a/withered_grass) · Charlotte Baglioni | 2 m |
| Sol sec fissuré | [dry_ground_rocks](https://polyhaven.com/a/dry_ground_rocks) · Rob Tuytel | 4 m |
| Sable de rive | [damp_beach_sand](https://polyhaven.com/a/damp_beach_sand) · Dimitrios Savva | 2 m |
| Litière de feuilles | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) · Rob Tuytel | 1,5 m |
| Steppe | [sparse_grass](https://polyhaven.com/a/sparse_grass) · Amal Kumar | 2 m |
| Sol rouge | [red_dirt_mud_01](https://polyhaven.com/a/red_dirt_mud_01) · Rob Tuytel | 1,5 m |
| Éboulis | [rock_ground](https://polyhaven.com/a/rock_ground) · Rob Tuytel | 1,5 m |

Le [registre de sources](../../scripts/spee-sols-sources.json) fixe les 42 empreintes SHA-256 des fichiers 1K. La commande `node scripts/spee-sols.mjs /tmp/sols` vérifie les images, atténue les creux avec l’occlusion ambiante et convertit la normale OpenGL en directions est et sud. Les deux parties de chaque planche contiennent la couleur et le relief fin avec la rugosité. Le [catalogue](../../app/game/spee/data/sols.json) précise la taille, l’échelle et l’empreinte des 14 planches WebP, qui totalisent 5 507 542 octets. Chaque carré utile de 576 pixels conserve une marge répétée de 32 pixels afin que le filtrage ne mélange pas les canaux.

Les échantillons des anneaux de relief sous la caméra donnent les priorités sur 360°. Le moteur prépare les textures à moins de 460 m du sol, une lecture et un décodage à la fois. Il limite les planches visibles à une en qualité économique, deux en automatique et trois en qualité haute. L’économie emploie la demi-résolution. Le maximum théorique des trois textures avec les niveaux de détail est d’environ 13,1 Mo, hors coût du pilote graphique. Les images décodées sont libérées à l’éviction et au départ.

Le terrain lointain, la maçonnerie, les falaises de glace et les photos résolues gardent la priorité. Les deux projections locales d’un même échantillon conservent sa largeur en mètres. Le soleil éclaire les microreliefs et la pluie agit sur leur reflet. L’ombrage ne change aucune hauteur de collision. Les brins les plus proches s’ouvrent autour du joueur et se redressent après le passage des six derniers pas. Ces déformations sont visuelles et temporaires.

### Mammifères et observations de terrain

Le jeu utilise les [services cartographiques de GBIF.org](https://techdocs.gbif.org/en/openapi/v2/maps) et le total indépendant de recherche d’occurrences. L’extrait retient 299 352 observations humaines de présence de 1990 à 2025 sous [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), avec coordonnées et sans anomalie géographique signalée par GBIF. Les comptes sont agrégés par taxon et par cellule WGS84 de 1,40625° de côté, soit environ 156 km du nord au sud. La taille est-ouest varie avec la latitude.

Le [fichier du jeu](../../app/game/spee/data/mammals.json) contient 7 389 couples non vides et les identifiants des 89 taxons. Seuls les comptes sont repris. Les cartes et le carnet ne diffusent ni les coordonnées précises ni les noms des observateurs. Les points GPS du carnet sont ceux des rencontres **dans la partie**. Aucun relevé du filtre ne couvre le dingo, l’anoa ou le sanglier de Java dans cet extrait. Leur présence relève intégralement de la simulation.

Les conditions de [peuplement](../../app/game/spee/regionalWildlife.ts) dépendent du royaume biogéographique, de la région, de l’altitude, de l’eau et du milieu local. Un relevé isolé ne suffit pas à autoriser une espèce hors de sa région de jeu. Là où le comptage intervient dans le tirage, son multiplicateur est plafonné à trois. Les relevés favorisent les lieux visités et les espèces faciles à identifier. On ne peut en déduire une densité d’animaux, ni conclure qu’une espèce est absente dans une maille vide. Les secteurs approximatifs, les tailles individuelles, les portées et les comportements des prédateurs relèvent du jeu.

La commande `/usr/bin/python3 scripts/spee-mammals.py --cache /tmp/spee-occurrences` s’appuie sur GDAL et curl. Elle confronte la somme des cellules à l’index de chaque taxon avant écriture. Une nouvelle collecte peut produire des totaux différents. Le [générateur Blender](../../scripts/blender/spee_faune_regions.py) ajoute 41 maillages articulés à la collection du jeu, en mètres. Depuis la racine, `node scripts/spee-wildlife-lod.mjs` tire des modèles les 89 silhouettes de premier affichage. Celles-ci regroupent 26 474 triangles dans le fichier de 245 890 octets. Elles restent utilisables au loin ou en attendant le détail, même en mode thermique.

### Modèles de surface Copernicus

Les fichiers **massif** sont des extraits de [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/). Le script `scripts/spee-massifs.py` conserve 481 × 481 échantillons par secteur, à leur position sur la grille WGS84. Les hauteurs se réfèrent à EGM2008. Un pas de 20 cm dans les fichiers limite l’erreur d’arrondi à 10 cm. La précision du relevé dépend du terrain et de la méthode d’acquisition.

- GLO-30 couvre 78 fenêtres dont les 20 points du registre de missions. Une seconde d’arc de latitude correspond à environ 31 m. Le pas en longitude varie selon la bande de latitude. Le mont Ararat emploie GLO-90 à trois secondes d’arc.
- Le découpage occupe 12 757 869 octets. Quatre fenêtres décompressées au maximum représentent 1 850 888 octets de hauteurs actives. Les bords rejoignent progressivement la couche suivante. Le jeu garde la grille fixe au posé et à pied.
- Les deux produits sont des modèles de surface. Ils peuvent inclure des arbres et des immeubles. Les rues, les rives et les ouvrages disposent de corrections locales. La hauteur du terrain jouable peut donc différer du radar.
- Pour 27 crêtes, une estimation combine le profil local et le repère GeoNames. La correction est positive, limitée à un voisinage de 145 à 570 m. Le repère doit se trouver près d’un maximum local et dans un relief suffisant. Les écarts de plus de 260 m au point visé sont écartés. Le détail de la carte distingue la mesure interpolée et la reconstruction.

Le relief connecté exploite les index publics [GLO-30](https://copernicus-dem-30m.s3.amazonaws.com/tileList.txt) et [GLO-90](https://copernicus-dem-90m.s3.amazonaws.com/tileList.txt). Le [générateur](../../scripts/spee-copernicus.py) conserve les empreintes des deux listes dans `copernicus.json`. Les 26 450 dalles de 1° de la première liste sont toutes dans la seconde. Celle-ci couvre 25 emprises supplémentaires. La présence au catalogue ne garantit ni la disponibilité du service ni la qualité d’une mesure au sol.

Le navigateur lit les dalles proches via [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/dataset/cop-dem-glo-30). Une fenêtre de quatre tuiles WorldCRS84Quad au niveau 12 peut croiser plusieurs degrés, soit jusqu’à neuf portions de relevés. Les pixels répétés par le service sont regroupés aux coordonnées des points d’origine. L’espacement nominal nord-sud est de 1″ ou 3″. La densité est-ouest varie avec la latitude. Le moteur conserve le masque des valeurs absentes, interpole entre points valides et raccorde les six bandes sur les mêmes méridiens.

Les dalles valides sont compactées avant stockage. L’adresse IP et les numéros de tuiles sont communiqués au service lorsque le relief en ligne est actif. Les jeux HGT et XYZ de l’utilisateur restent locaux et prioritaires. Le chargement sur le réseau dépend des autorisations de l’édition utilisée. Un service inaccessible laisse les modèles embarqués utilisables.

[Licences GLO-30 et GLO-90, articles 6](https://dataspace.copernicus.eu/sites/default/files/media/files/2025-06/copernicus_contributing_mission_data_access_v2_cop_dem_licenses.pdf). Toute redistribution est soumise aux obligations de l’article 6 des licences correspondantes. La diffusion de ces données n’implique aucune approbation du jeu par les organismes cités.

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved
>
> The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.
>
> produced using Copernicus WorldDEM™-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved
>
> The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM™-90.

## Antarctique

> Data from the SCAR Antarctic Digital Database, 2026

© SCAR, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les deux jeux de polygones de l’édition du 12 novembre 2026 sont adaptés dans le jeu.

- Gerrish, L., Ireland, L., Fretwell, P., Cooper, P., & Skachkova, A. (2026). [High resolution vector polygons of the Antarctic coastline](https://doi.org/10.5285/1c81cf24-576f-43df-be72-a5c7dbb51ffb) (Version 7.13) [Data set]. NERC EDS UK Polar Data Centre.
- Gerrish, L., Ireland, L., Fretwell, P., Cooper, P., & Skachkova, A. (2026). [Medium resolution vector polygons of the Antarctic coastline](https://doi.org/10.5285/96ffb7ba-69a9-4ec3-aede-07e746f1555a) (Version 7.13) [Data set]. NERC EDS UK Polar Data Centre.

Le [générateur](../../scripts/spee-antarctique.py) lit les deux archives originales en projection stéréographique polaire sud EPSG:3031. Il arrondit les sommets au décimètre, enlève les segments sans longueur, fusionne les limites communes et découpe les grandes arêtes. Les segments restent interrogeables dans des cellules de 2 km avec une marge de 150 m sur les fronts marins. Deux surfaces qui se touchent restent praticables de part et d’autre de leur limite.

Le jeu embarque le tracé général et charge jusqu’à quatre des 868 secteurs détaillés de 64 km de côté autour du pilote. Les changements attendent la fin de la marche ou du poser. Le rendu reprojette le tracé pour la caméra. Au fort zoom, il utilise la distance au rivage pour distinguer l’eau de la glace sur un même pixel.

Les 125 867 hauteurs de secours sont tirées du relief de surface NOAA ETOPO 2022 à 60 secondes d’arc. Elles sont rééchantillonnées tous les 4 km et prolongées par le poste positif le plus proche là où l’interpolation rencontrerait le fond marin. Une mesure de surface positive plus fine prend le relais quand elle est disponible. La banquise saisonnière et les déplacements récents du front ne sont pas simulés. L’arrondi des coordonnées ne donne aucune garantie sur la précision du relevé de terrain. Utilisation ludique uniquement.

## Habitat et activité

- **quartiers** — DLR, [World Settlement Footprint® 3D v02](https://download.geoservice.dlr.de/WSF3D/files/global/), CC BY 4.0. Esch et al. (2022), [Remote Sensing of Environment 270, 112877](https://doi.org/10.1016/j.rse.2021.112877). Occupation du sol de 2017 à 2019 et hauteurs de 2011 à 2013. Agrégation et quantification des fractions bâties et hauteurs à partir d’une grille de 2,8 secondes d’arc, à plusieurs niveaux de détail. Les volumes, toits et façades sont des interprétations. Fiche `fabric.json`, outil `spee-world-fabric.py`.
- **habitat** — [WorldPop, University of Southampton](https://data.worldpop.org/GIS/Population/Global_2000_2020_1km_UNadj/2020/0_Mosaicked/), 2020, Unconstrained population counts, adjusted to 2019 UN estimates, 30 arc seconds, CC BY 4.0. Regroupement en classes de densité et croisement avec les zones urbaines de Natural Earth à l’échelle 1/10 000 000, domaine public. Fiche `settlement.json`, outil `spee-worldpop.py`.

## Repères et images

- **regions** — [Natural Earth](https://www.naturalearthdata.com/), contours administratifs au 1/10 000 000, domaine public. Conversion sur une grille de 30 secondes d’arc pour choisir un fournisseur et situer les repères. Les frontières restent indicatives. Fiche `countries.json`, outil `spee-countries.py`.
- **localites et recherche** — [GeoNames](https://www.geonames.org/), [extraits du 28 décembre 2026](https://download.geonames.org/export/dump/), CC BY 4.0. Sélection de 238 080 points, dont 10 995 quartiers, répartis sur 246 codes de pays et territoires. Noms français et locaux, classement et indexation par position et par préfixe. Fiche `gazetteer.json`, outil `spee-world-names.py`.
- **nature et nom-nature** — [GeoNames](https://www.geonames.org/), [extraits du 29 décembre 2026](https://download.geonames.org/export/dump/), CC BY 4.0. Le script `scripts/spee-natural.py` relie les graphies locales, les noms français, anglais et les variantes disponibles de 1 306 380 lieux physiques. 323 265 fiches comprennent une altitude indicative. Index, tri et compression par secteur pour la recherche et la carte.
- **couleurs** — 74 emprises d’environ 10 km de côté autour des 79 points du lot de relief Copernicus. Le composite médian annuel [ESA WorldCover](https://esa-worldcover.org), sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), couvre 49 emprises. © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. Pour les 25 autres, le répertoire [Earth Search, Element 84](https://earth-search.aws.element84.com/v1/) donne les métadonnées des scènes Sentinel-2 L2A. Contains modified Copernicus Sentinel data (2025) · [conditions Copernicus](https://dataspace.copernicus.eu/terms-and-conditions).
- **Préparation des couleurs** — [Choix des scènes](../../scripts/spee-couleurs-scenes.json) par date, couverture, ensoleillement et examen des images. [Générateur](../../scripts/spee-couleurs.py) sous Python avec GDAL, NumPy et WebP. Lecture de 553 plages de fichiers COG, reprojection sur la grille WGS84 de 12 000 pixels par degré, adaptation du contraste et compression. L’index `couleurs.json` conserve les empreintes des plages, des images et les références des bandes. Pour 24 scènes de 2025, les canaux rouge, vert et bleu proviennent des bandes B04, B03 et B02. La dernière utilise le produit couleur TCI. Le masque conserve 11 391 pixels transparents. La maille affichée peut être plus fine que les quelque 10 m de l’observation. Neige, nuages, ombres et saisons appartiennent à chaque prise de vue.
- **aerien** — [Contributeurs de l’Open Imagery Network, OpenAerialMap / HOT](https://openaerialmap.org/about/), CC BY 4.0. Index géographique de 18 871 prises de vue sélectionnées. Le fichier contient les références et emprises. Les images, quand le service est disponible, sont demandées en ligne et recadrées. Fiche `aerial.json`, outil `spee-aerial.py`.

Les versions et les dates ci-dessus désignent les données disponibles lors de la compilation. Une nouvelle exécution contre un catalogue vivant peut produire un index différent. Les services de détail connectés, dont OpenStreetMap, conservent leurs propres crédits dans le jeu.
