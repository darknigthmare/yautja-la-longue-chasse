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

## Habitat et activité

- **quartiers** — DLR, [World Settlement Footprint® 3D v02](https://download.geoservice.dlr.de/WSF3D/files/global/), CC BY 4.0. Esch et al. (2022), [Remote Sensing of Environment 270, 112877](https://doi.org/10.1016/j.rse.2021.112877). Occupation du sol de 2017 à 2019 et hauteurs de 2011 à 2013. Agrégation et quantification des fractions bâties et hauteurs à partir d’une grille de 2,8 secondes d’arc, à plusieurs niveaux de détail. Les volumes, toits et façades sont des interprétations. Fiche `fabric.json`, outil `spee-world-fabric.py`.
- **habitat** — [WorldPop, University of Southampton](https://data.worldpop.org/GIS/Population/Global_2000_2020_1km_UNadj/2020/0_Mosaicked/), 2020, Unconstrained population counts, adjusted to 2019 UN estimates, 30 arc seconds, CC BY 4.0. Regroupement en classes de densité et croisement avec les zones urbaines de Natural Earth à l’échelle 1/10 000 000, domaine public. Fiche `settlement.json`, outil `spee-worldpop.py`.

## Repères et images

- **regions** — [Natural Earth](https://www.naturalearthdata.com/), contours administratifs au 1/10 000 000, domaine public. Conversion sur une grille de 30 secondes d’arc pour choisir un fournisseur et situer les repères. Les frontières restent indicatives. Fiche `countries.json`, outil `spee-countries.py`.
- **localites et recherche** — [GeoNames](https://www.geonames.org/), [extraits du 28 décembre 2026](https://download.geonames.org/export/dump/), CC BY 4.0. Sélection de 238 080 points, dont 10 995 quartiers, répartis sur 246 codes de pays et territoires. Noms français et locaux, classement et indexation par position et par préfixe. Fiche `gazetteer.json`, outil `spee-world-names.py`.
- **aerien** — [Contributeurs de l’Open Imagery Network, OpenAerialMap / HOT](https://openaerialmap.org/about/), CC BY 4.0. Index géographique de 18 871 prises de vue sélectionnées. Le fichier contient les références et emprises. Les images, quand le service est disponible, sont demandées en ligne et recadrées. Fiche `aerial.json`, outil `spee-aerial.py`.

Les versions et les dates ci-dessus désignent les données disponibles lors de la compilation. Une nouvelle exécution contre un catalogue vivant peut produire un index différent. Les services de détail connectés, dont OpenStreetMap, conservent leurs propres crédits dans le jeu.
