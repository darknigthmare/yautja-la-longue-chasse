# SPEE · Relief mondial et fonds marins

Le [module de relief](../../app/game/spee/planetRelief.ts) lit la [grille embarquée](../../app/game/spee/data/planetRelief.json) de NOAA ETOPO5. Le pas est de **5 minutes d’arc**, soit 1/12 de degré ou environ 9,3 km du nord au sud. La grille couvre toutes les longitudes et les deux pôles. Aucun téléchargement, service cartographique ou générateur de nombres aléatoires n’intervient dans sa lecture.

## Interpréter une mesure

`planetHeight(latitude, longitude)` fournit une altitude en mètres relativement au niveau de la mer. Les fonds marins portent des valeurs négatives. La fonction interpole les quatre nœuds voisins et traverse l’antiméridien de manière périodique. Elle limite la latitude aux deux pôles et refuse les entrées non finies avec une exception `RangeError`.

| Point de grille | Valeur originale | Valeur après décodage |
|---|---:|---:|
| Pôle Nord | −4 290 m | −4 290 m |
| Atlantique, 0° N et 0° E | −4 876 m | −4 880 m |
| Bassin parisien, 48°50′ N et 2°20′ E | 27 m | 27 m |
| Asie centrale, 36°20′ N et 75°05′ E | 7 833 m | 7 830 m |
| Pacifique, 11°20′ N et 142°20′ E | −10 376 m | −10 380 m |
| Pôle Sud | 2 810 m selon la notice | 2 810 m |

Il s’agit d’un modèle historique du relief. Sa [notice de distribution](https://github.com/dankelley/oce/blob/927a1bbdbd9e13ddaf07c920cae6bc4a8452e5e1/create_data/topoWorld/etopo5_documentation.txt) indique que les mesures d’origine ont des résolutions comprises entre 5′ et 1°, suivant les régions. Des sommets, fosses, côtes et petites îles peuvent être décalés ou absents. Une altitude côtière interpolée peut même passer sous le niveau de la mer à terre. Le point culminant de cette grille diffère du point culminant réel de la Terre.

La fonction donne la valeur interpolée de la grille. La [surface jouable](../../app/game/spee/planetSurface.ts) traite séparément le trait de côte, le niveau de l’eau et le détail de proximité. Ces adaptations ludiques peuvent changer l’altitude locale. Les [grilles des missions régionales et imports HGT](elevation.md) conservent leurs usages propres. Les mesures de ce fichier ne sont pas des hauteurs ellipsoïdales WGS84. **Ne pas utiliser ces données pour la navigation, la plongée ou un atterrissage réel.**

## Préparation et format embarqué

L’[archive ETOPO5.DAT de NCAR](https://github.com/NCAR/geocat-datafiles/blob/ad7bedcc2a14a37f08da1a5ce3f0859ad9e51023/binary_files/ETOPO5.DAT) contient 2 160 lignes de 4 320 entiers signés de 16 bits en ordre grand-boutiste. La première ligne couvre le pôle Nord. Les colonnes vont de Greenwich vers l’est par pas de 5′. Le [script de préparation](../../scripts/spee-planet-relief.py) effectue les opérations suivantes.

1. Vérifier les empreintes des données et de la licence.
2. Permuter les deux moitiés de chaque ligne pour partir de 180° O. Le point à 180° E rejoint la première colonne.
3. Compléter le pôle Sud avec les 2 810 m indiqués dans la notice. La dernière rangée de l’archive s’arrête à 89°55′ S.
4. Conserver intégralement les hauteurs de −100 m à +100 m et arrondir les autres au multiple de 10 m le plus proche. Les demi-intervalles sont arrondis en s’éloignant du zéro. L’écart ajouté par cette opération est de 5 m au maximum et de 2,26 m en moyenne absolue sur toute la grille. Aucun point ne change de signe.
5. Pour les valeurs arrondies hors de la bande centrale, remplacer leur magnitude par 90 plus la magnitude divisée par dix. Calculer ensuite la différence verticale de chaque colonne et coder sa variation horizontale. Les prédicteurs repartent de zéro au bord de la grille.
6. Transformer chaque résidu entier `d` en `2 × |d| + 1` si `d ≥ 0` ou `2 × |d|` sinon. Utiliser un code gamma d’Elias, puis du Base64 pour embarquer la suite binaire.

Le fichier JSON de 5 927 595 octets inclut le crédit, le texte de la licence et un flux binaire de 4 436 320 octets avant Base64. Le premier appel à `planetGrid()` ou `planetHeight()` décompresse le flux et mémorise un `Int16Array` de 18 671 040 octets. Le tableau partagé doit rester en lecture seule. La cellule d’indice `j × 4320 + i` correspond à la latitude `90 − j/12` et la longitude `−180 + i/12`. Le pas, la source et les mentions sont accessibles par `RELIEF_STEP_DEG`, `RELIEF_SOURCE` et `RELIEF_CREDIT`.

## Reproduire et vérifier

L’outil Python 3 utilise la bibliothèque standard. La première commande télécharge uniquement les deux fichiers épinglés qui manquent dans `work/spee-relief/`. Si ces fichiers sont déjà disponibles, omettre `--fetch`. L’option `--check` compare le résultat à l’octet près sans remplacer le JSON livré. Pour le régénérer, retirer cette option.

```sh
python3 -B scripts/spee-planet-relief.py --fetch --check
node --experimental-strip-types --test --test-isolation=none tests/spee-planet-relief.test.mjs
```

| Fichier ou représentation | SHA-256 |
|---|---|
| ETOPO5.DAT | `471d3dd534144aa9a6551fe3e76320a06a45dade6fd8d45f7d6ad981d59f93c3` |
| LICENSE | `0dc7f2d972bfa83425ccfa6ecbaf59c93d11424cc629c59477d3ee86c5827d46` |
| planetRelief.json | `e915e14f92ef2d30fbbfce5828764858da1013c29c37f72fdfa2c492f21cd3c9` |
| Grille décodée, entiers 16 bits signés grand-boutistes | `36392e99e5e12c7d0f30c35bb6c8664ec539a195be436adec2c49185d7edc592` |

Les [tests](../../tests/spee-planet-relief.test.mjs) comparent la grille à une empreinte calculée directement depuis le fichier brut après permutation et arrondi. Ils vérifient les 9 335 520 valeurs, les deux lignes polaires, chaque cellule de la couture à 180° et plusieurs positions sur les quatre hémisphères. Un contrôle séparé dans Chromium 154 hors connexion a reproduit la même empreinte que Node 24.19.0.

Sur l’environnement de validation, le premier décodage a pris environ 0,18 à 0,22 s dans Node et 0,30 s dans Chromium. Un million d’interpolations sur grille déjà chargée ont pris 52 ms dans Node et 68 ms dans Chromium. Ces mesures concernent uniquement le calcul de relief. Elles ne mesurent ni le rendu du terrain ni la cadence d’affichage.

## Sources et droits

Le National Geophysical Data Center de la NOAA a produit ETOPO5 à partir de la topographie terrestre et de la bathymétrie DBDB-5 de l’US Naval Oceanographic Office. La [notice](https://github.com/dankelley/oce/blob/927a1bbdbd9e13ddaf07c920cae6bc4a8452e5e1/create_data/topoWorld/etopo5_documentation.txt) détaille les contributeurs et le format des données.

Le jeu reprend le fichier du dépôt [NCAR GeoCAT-datafiles](https://github.com/NCAR/geocat-datafiles/tree/ad7bedcc2a14a37f08da1a5ce3f0859ad9e51023), révision `ad7bedcc2a14a37f08da1a5ce3f0859ad9e51023`. La [licence Apache 2.0 de cette distribution](https://github.com/NCAR/geocat-datafiles/blob/ad7bedcc2a14a37f08da1a5ce3f0859ad9e51023/LICENSE) est reproduite en entier dans `licenseText`. Les transformations apportées par SPEE figurent dans `credit`.

Copyright 2019 University Corporation for Atmospheric Research.

Visualization & Analysis Systems Technologies (2020). [Geoscience Community Analysis Toolkit · GeoCAT-datafiles](https://doi.org/10.5281/zenodo.6684782). Boulder, CO, NSF NCAR Computational and Information Systems Lab.
