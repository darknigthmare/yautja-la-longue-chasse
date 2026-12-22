# Relief terrestre dans SPEE

Les trois grilles embarquées et les fichiers HGT importés servent à la visualisation et au jeu. Ils sont impropres à la navigation, au levé topographique ou à la préparation d’un atterrissage réel. Le jeu les lit localement sans envoyer de coordonnées à un service externe.

| Échelle | Produit distribué | Pas de grille | Référence verticale |
|---|---|---|---|
| Vues mondiales | ETOPO1 Ice Surface rééchantillonné par Open Topo Data | 1° soit environ 111 km nord-sud | Niveau de la mer, profondeurs négatives |
| Côte d’Azur et Monaco | SRTM3 v2.1, moitié nord de N43E007 | 3 secondes d’arc, environ 93 m nord-sud et 67 m est-ouest à Monaco | Géoïde EGM96, approximation du niveau moyen de la mer |
| Vallée du Rhin à Vaduz | Copernicus GLO-30, extrait de N47E009 | 1 seconde d’arc, environ 31 m nord-sud et 21 m est-ouest à Vaduz | Géoïde EGM2008 |

## Utilisation

`elevationMSL(lat, lon)` échantillonne la grille mondiale en mètres. L’interpolation bilinéaire traverse l’antiméridien. La grille grossière mélange terres et fonds marins près des côtes. L’altitude interpolée d’une petite île, d’une ville, d’une montagne ou d’un port peut donc être très éloignée du terrain local. Elle n’est pas utilisée pour calculer la hauteur des bâtiments ou l’assise d’une coque.

Par défaut, `createElevation(site)` donne accès à la grille régionale entre 43,5° et 44° N et entre 7° et 8° E. Le relevé radar de février 2000 peut inclure végétation et constructions. Les ouvrages plus récents, remblais et quais peuvent ne pas correspondre au relevé. L’eau marine est généralement codée à zéro. Cette grille ne renseigne pas les profondeurs portuaires.

À Vaduz, la grille de référence couvre 47,04° à 47,24° N et 9,42° à 9,62° E. Le modèle numérique de surface Copernicus inclut les bâtiments et la végétation visibles lors des mesures radar. Les hauteurs des objets individuels d’OpenStreetMap peuvent ainsi s’ajouter à un relief déjà influencé par la présence de constructions.

Le résultat expose `originMSL` en mètres au repère de départ et `relativeHeight(x,z)` en mètres au-dessus ou au-dessous de ce repère. X pointe vers l’est, Z vers le sud. La conversion du plan tangent à la latitude géodésique applique la formule de Bowring. Le pas de grille indiqué ne constitue pas une garantie de précision. Les modèles du jeu peuvent en outre lisser une zone de pose. Les coordonnées du catalogue conservent leur hauteur ellipsoïdale WGS84. Une altitude orthométrique EGM96 ou EGM2008 ne peut pas lui être substituée directement.

Sur les repères côtiers, les valeurs SRTM interpolées au mètre le plus proche sont d’environ 2 m au Port Hercule, 2 m à Cap-d’Ail et 161 m à Roquebrune. Ce sont les valeurs du modèle au point choisi. Le moteur renvoie `null` pour une origine fictive, une zone régionale non couverte ou une interpolation régionale qui toucherait une lacune résiduelle. L’île fictive de Verdant ne prend aucune altitude à cette grille.

## Import local d’une tuile SRTM

Choisir un fichier brut `.hgt` couvrant le repère du site. Extraire au préalable les archives ZIP. Le nom indique le coin sud-ouest de la tuile d’un degré. Par exemple, `N43E005.hgt` couvre Marseille, de 43° à 44° N et de 5° à 6° E. Dans l’hémisphère sud, `S15W077.hgt` couvre les latitudes −15° à −14° et les longitudes −77° à −76°. Les majuscules et minuscules sont acceptées.

| Produit | Points par côté | Taille brute en octets | Pas nord-sud approximatif |
|---|---:|---:|---:|
| SRTM1 | 3 601 | 25 934 402 | 31 m |
| SRTM3 | 1 201 | 2 884 802 | 93 m |

Chaque point est une hauteur signée sur 16 bits en ordre grand-boutiste. Les lignes vont du nord au sud et les colonnes d’ouest en est. Le lecteur suppose des hauteurs SRTM en mètres référencées au géoïde EGM96. Le format HGT ne permet pas de vérifier la provenance, la licence ou la référence verticale. Vérifier ces informations auprès du diffuseur du fichier. Les mentions des grilles embarquées ci-dessous concernent uniquement ces grilles.

Une tuile associée à un site terrestre prend la priorité sur la grille régionale pour ce seul repère. Le globe et ses images restent inchangés. La valeur zéro est une hauteur valide. Le code −32 768 signale une lacune. Une interpolation nécessitant un point manquant, ou une position hors tuile, renvoie `null`. L’origine du site doit donc disposer d’une mesure valide. Ailleurs, le terrain jouable retient la hauteur du repère dans les zones sans mesure et peut aplanir l’aire de pose. Une discontinuité est possible en bord de tuile ou de lacune.

### Intégration

`readHGT(buffer, filename)` dans `app/game/spee/hgt.ts` vérifie le nom, les limites géographiques et le nombre d’octets. La grille expose `id` sans extension, `resolutionM` et `sample(lat, lon)`. Elle conserve une vue du tampon fourni, qui doit rester disponible et inchangé. Vérifier que `grid.sample(site.lat, site.lon) !== null` avant d’appeler `attachElevation(site.id, grid)`. Le prochain appel à `createElevation(site)` utilisera cette grille et indiquera `source === 'HGT'`. L’appel `detachElevation(site.id)` rétablit la sélection par défaut. Recréer le modèle de terrain après chaque changement afin que le rendu, la physique et les collisions utilisent les mêmes hauteurs.

## Reproduction et contrôle

Depuis la racine du dépôt, ces commandes régénèrent les fichiers puis contrôlent le résultat.

```sh
python3 scripts/spee-elevation.py
node --experimental-strip-types --test tests/spee-elevation.test.mjs
```

Le script de préparation utilise la bibliothèque standard de Python 3. Il télécharge uniquement les trois fichiers aux révisions indiquées ci-dessous, contrôle chaque SHA-256 avant lecture et écrit les grilles dans `app/game/spee/data/`. Les tests et le jeu n’ont besoin d’aucun accès réseau pour lire ces fichiers. Les hauteurs entières signées sont sérialisées sur 16 bits en ordre grand-boutiste, de l’ouest à l’est puis du nord au sud. La taille cumulée des trois JSON est de 3 486 387 octets.

### Grille de Vaduz

- [Copernicus GLO-30, N47E009](https://github.com/radiopath/testfiles/tree/72cacdc6d64636d11c99cd599bc214734f94dbfa), rééchantillonné dans le format HGT par [radiopath](https://github.com/radiopath/radiopath/blob/main/scripts/sync-dem-s3.sh). La dénomination du répertoire « srtm1 » indique le format d’échange. Les données de cette tuile proviennent du programme Copernicus.
- SHA-256 du fichier de 25 934 402 octets `cab85ff4f6e564b5c9bfe6c87584effbfdf9ab7a8b08d32cb5df5f6ee7de467a`.
- Conservation des lignes 2 736 à 3 456 et des colonnes 1 512 à 2 232 incluses, numérotées à partir de zéro, sans interpolation supplémentaire au découpage.
- SHA-256 des hauteurs extraites avant encodage Base64 `b60290112e14f3454a76eeef5a5501a3cecef091c24d7fbe35fef64e8f5c779f`.

### Grille régionale

- [Archive N43E007.hgt.zip](https://raw.githubusercontent.com/graphhopper/graphhopper/0259d12b51ec924f397cdcbf4d6f2f49cec6e562/core/files/N43E007.hgt.zip) conservée par GraphHopper. Le [fournisseur de cette révision](https://github.com/graphhopper/graphhopper/blob/0259d12b51ec924f397cdcbf4d6f2f49cec6e562/core/src/main/java/com/graphhopper/reader/dem/SRTMProvider.java) identifie le répertoire USGS `srtm/version2_1/SRTM3/`. Le [guide NASA sur la mission et ses versions](https://github.com/ajnisbet/opentopodata/blob/2f365f8d9018aea7b3d70a762bc8c29515c9dd1b/docs/assets/NASA_SRTM_V3.pdf) décrit le géoïde EGM96 et le traitement de la version 2.1.
- SHA-256 de l’archive `ba877c24063e98b0d73684b811c880ef89010258588c48ecabd1c0da739ce3cb`.
- Sélection des 601 premières lignes de 1 201 nœuds, à partir de 44° N. Parmi 1 595 nœuds vides, 1 574 sont estimés par moyenne pondérée des seuls voisins d’origine situés à quatre pas de grille au plus. Les poids sont inversement proportionnels au carré de la distance dans la grille. Les 21 nœuds sans voisin admissible gardent la valeur réservée −32 768.
- SHA-256 des hauteurs transformées avant encodage Base64 `a7454e97d21ab7d7175fd03887e2d24f971061f6e7f687568c183199a6c18f63`.

### Grille mondiale

- [ETOPO1 Ice Surface, NOAA/NCEI, DOI 10.7289/V5C8276M](https://doi.org/10.7289/V5C8276M). [Description du produit](https://github.com/ajnisbet/opentopodata/blob/2f365f8d9018aea7b3d70a762bc8c29515c9dd1b/docs/datasets/etopo1.md) et [GeoTIFF rééchantillonné par Open Topo Data](https://raw.githubusercontent.com/ajnisbet/opentopodata/2f365f8d9018aea7b3d70a762bc8c29515c9dd1b/tests/data/datasets/test-etopo1-resampled-1deg/ETOPO1_Ice_g_geotiff.resampled-1deg.tif). La résolution native du produit NOAA est de 1 minute d’arc. Le fichier utilisé dans le jeu est déjà rééchantillonné à 1 degré.
- SHA-256 du GeoTIFF `98abba252a7c03fa19b99c620cbb826c3a2f3cc49fc3183bd828aa1f1d57dc63`.
- Le GeoTIFF EPSG:4326 non compressé contient 361 colonnes et 181 lignes, son premier centre de pixel est à 180° O et 90° N. La colonne finale, redondante à l’antiméridien, est supprimée pour obtenir une grille cyclique de 360 colonnes. Les hauteurs sont arrondies au mètre.
- SHA-256 des hauteurs transformées avant encodage Base64 `a0e2b171692365d69efaa49cf47892aa741f64eea5185d642673ae29a5202ae5`.

## Provenance et droits

**Vaduz · Copernicus DEM GLO-30** — produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.

Toute redistribution du modèle ou de cet extrait reste soumise à la [licence Copernicus WorldDEM-30](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf), notamment aux obligations d’attribution et d’information des utilisateurs ultérieurs de l’article 6. Le programme Copernicus ne cautionne pas ce jeu.

Les [mentions de distribution des produits publics SRTM et ETOPO1](https://github.com/tilezen/joerd/blob/0b86765156d0612d837548c2cf70376c43b3405c/docs/attribution.md), également référencées dans le [registre des données ouvertes AWS](https://github.com/awslabs/open-data-registry/blob/main/datasets/terrain-tiles.yaml), identifient ces relevés fédéraux comme relevant du domaine public aux États-Unis. Les notices USGS rappellent les droits revendiqués hors des États-Unis. Seules les données des deux produits sont reprises. Les scripts de calcul et d’intégration de SPEE sont propres au jeu.

**SRTM** — NASA/NGA, observations de février 2000, diffusion USGS. SRTM data courtesy of the U.S. Geological Survey. © COPYRIGHT BY THE UNITED STATES GOVERNMENT. NO COPYRIGHT CLAIMED UNDER TITLE 17 U.S.C.

**ETOPO1** — DOC/NOAA/NESDIS/NCEI > National Centers for Environmental Information, NESDIS, NOAA, U.S. Department of Commerce. Produced by the NOAA National Geophysical Data Center. Not subject to copyright protection within the United States. Not to be used for navigation. NOAA makes no warranty, expressed or implied, nor does the fact of distribution constitute such a warranty.

Le jeu reprend le rééchantillonnage diffusé par [Open Topo Data sous licence MIT](https://github.com/ajnisbet/opentopodata/blob/2f365f8d9018aea7b3d70a762bc8c29515c9dd1b/LICENSE.md).

```text
MIT License

Copyright (c) 2020 Andrew Nisbet

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
