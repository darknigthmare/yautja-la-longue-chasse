# SPEE 13 · Altimétrie de la Lune et de Mars

Les reliefs régionaux de la Lune et de Mars reposent sur deux produits de la NASA. Les deux grilles couvrent l’ensemble de leur astre, de pôle à pôle, y compris la face cachée lunaire. Elles sont fournies avec le jeu et utilisables hors connexion.

## Mesures et référentiels

| Propriété | Lune | Mars |
|---|---|---|
| Mission | Lunar Reconnaissance Orbiter | Mars Global Surveyor |
| Instrument | Lunar Orbiter Laser Altimeter, LOLA | Mars Orbiter Laser Altimeter, MOLA |
| Produit | [LDEM_4, version 3](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/LDEM_4.IMG) | [MEGT90N000CB, version 2](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg004/megt90n000cb.img) |
| Notice PDS3 | [LRO-L-LOLA-4-GDR-V1.0](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/LDEM_4.LBL) | [MGS-M-MOLA-5-MEGDR-L3-V1.0](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg004/megt90n000cb.lbl) |
| Publication du produit | 15 septembre 2017 | 3 avril 2003 |
| Zéro des hauteurs | Sphère de 1 737 400 m de rayon | Aréoïde GMM3 décrit par MOLA |
| Décodage des entiers signés de 16 bits | Octet faible en premier, facteur de 0,5 m | Octet fort en premier, facteur de 1 m |
| Pas équatorial indiqué par le producteur | 7,581 km | 14,818 km |
| Valeurs extrêmes lues dans les fichiers | −8 878,5 à +10 504 m | −8 068 à +21 134 m |

Chacune des grilles contient 1 440 colonnes et 720 lignes de pas 0,25°. La première cellule est centrée à 89,875° N et 0,125° E. Le calcul utilise les latitudes planétocentriques et les longitudes positives vers l’est. La première et la dernière colonne se rejoignent au méridien origine. Deux lignes supplémentaires en mémoire rapprochent chaque cap polaire de la moyenne de sa rangée voisine et imposent une seule cote par pôle.

Les altitudes sont interpolées bilinéairement sans exagération verticale. Les données MOLA décrivent une hauteur au-dessus de l’aréoïde. La simulation l’applique au rayon moyen du catalogue, 3 389,5 km, sans recalculer la forme de cet aréoïde. Les équations de transfert restent celles du catalogue. Les coordonnées enregistrées des sites conservent leur altitude locale de zéro.

## Contrôle des repères

| Repère | Latitude | Longitude est | Hauteur interpolée |
|---|---:|---:|---:|
| Mer de la Tranquillité | 0,674° | 23,473° | −1 921,44 m |
| Tycho | −43,300° | −11,400° | −2 400,83 m |
| Olympus Mons | 18,650° | −133,800° | +19 779,29 m |
| Jezero | 18,440° | 77,450° | −2 463,52 m |

Ces valeurs permettent de vérifier le décodage et la projection. Le point de repère d’Olympus Mons et la cellule la plus haute de MOLA, à 17,375° N et 226,875° E, sont distincts. Les décimales résultent de l’interpolation. Elles ne décrivent aucune précision de mesure au centimètre.

## Du globe à la surface

- `bodyDEM.ts` décode chaque grille à sa première utilisation. Le module fournit la hauteur absolue, la hauteur relative dans le plan tangent local et un ombrage commun aux vues. Une mesure sur la surface prend en compte la courbure du corps. Le plan local compte les mètres vers l’est pour X et vers le sud pour Z.
- `solarMaterials.ts` conserve les deux octets de chaque cote dans une texture de données linéaire et son ombrage dans le canal bleu. Les vues rapprochées de l’atlas et du pilote ajustent deux fois l’intersection du rayon avec le relief. La correction s’atténue au bord apparent du disque où l’incidence est rasante. La silhouette extrême reste sphérique. Les planètes de rayon inférieur ou égal à dix pixels évitent ce chargement.
- `BodyOrbit.ts` utilise le même calcul pour pointer un lieu et tenir compte du terrain sous la caméra. La correction de hauteur s’applique entièrement jusqu’à 25 km, puis décroît jusqu’à 110 km. Le mode de vol local peut conserver le ciel et l’astre parent en masquant le disque lorsque les anneaux de terrain le remplacent.
- `geology.ts` et `terrainModel.ts` partagent les mêmes mesures pour le sol, les triangles de collision et les vérifications de pose. Une petite zone nivelée autour de la rampe et des trois prélèvements maintient le trajet jouable. Le relief rejoint progressivement la mesure sur les 128 m autour de cette zone. La poussière et les ondulations de proximité sont générées à partir de la direction fixe sur l’astre, avec une amplitude maximale de 2,66 m sur la Lune et 1,89 m sur Mars.

Lors des changements d’origine en vol rapide, la grille de collision ne prépare que les lignes et sommets traversés. Les contrôles de pose consultent les cellules susceptibles de contenir une pierre. Le premier accès au tableau des rochers pour l’affichage construit le champ complet avec la même fonction déterministe. Le test compare la hauteur, le plancher, les obstacles et la possibilité de pose avant et après cet accès.

Les textures colorées, l’éclairage, les pierres et les détails inférieurs à la maille des instruments restent des éléments de rendu et de jeu. Des cellules d’origine ont déjà été interpolées par les équipes scientifiques entre les traces des altimètres. La couverture globale autorise l’exploration continue, avec une finesse régionale. Une amélioration utile serait de charger les grilles PDS plus fines en tuiles à proximité de la zone de descente.

## Sources et réutilisation

Crédit des deux produits à David E. Smith et aux équipes LRO LOLA et MGS MOLA, NASA Goddard Space Flight Center. Archives du [Planetary Data System](https://pds.nasa.gov/datastandards/citing/), diffusion par MIT et Washington University in St. Louis. Les notices fournies par les producteurs identifient ces données publiques de mission et ne signalent aucune licence tierce. La [politique de diffusion scientifique de la NASA](https://science.nasa.gov/researchers/science-data/science-information-policy/) et les [directives de réutilisation pour les simulations graphiques](https://www.nasa.gov/nasa-brand-center/images-and-media/) précisent le cadre général. Les marques de l’agence demeurent protégées. La simulation est indépendante de la NASA.

## Reproduction et contrôle

Le script de préparation vérifie les empreintes SHA-256 des fichiers IMG et LBL, puis encode les mots PDS inchangés en base64 dans `app/game/spee/data/moonDEM.json` et `marsDEM.json`. Les deux fichiers IMG totalisent 4 147 200 octets avant encodage. Le script accepte un dossier contenant les quatre fichiers d’origine, avec leur casse d’origine. Sans argument, il les télécharge depuis les liens du tableau. Aucune récupération de données n’a lieu pendant le jeu.

```sh
node scripts/prepare-spee-body-dem.mjs
node --test --test-isolation=none tests/spee-body-dem.test.mjs tests/spee-geology.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-body-orbit.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-body-dem.mjs
```

Le contrôle Chromium vérifie Tycho, Tsiolkovski sur la face cachée, Olympus Mons et Valles Marineris, puis le matériau des deux astres en vue de pilotage. Il compare le rendu avec et sans altimétrie, contrôle une sélection voisine du centre, masque et rétablit le disque puis vérifie la libération des géométries et des textures.
