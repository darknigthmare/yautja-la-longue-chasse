# SPEE · Lacs et réservoirs de la Terre

Le [catalogue embarqué](../../app/game/spee/data/planetLakes.json) décrit **1 346 plans d’eau** sélectionnés à l’échelle mondiale, dont 230 réservoirs et 69 lacs classés alcalins par Natural Earth. Il couvre surtout les grands bassins. L’échelle 1:10 000 000 correspond au niveau de généralisation de la carte. De nombreux étangs, chenaux, petites îles et retenues en sont absents. Ces données historiques ne conviennent ni à la navigation ni à la prévision des crues.

| Élément contrôlé | Nombre |
|---|---:|
| Plans d’eau | 1 346 |
| Polygones | 1 356 |
| Anneaux intérieurs | 244 |
| Sommets, fermeture comprise | 164 412 |
| Noms renseignés | 745 |
| Niveaux documentés, dont 7 sous le niveau marin | 118 |
| Niveaux à estimer | 1 228 |

## Contours et îles

Le [script de préparation](../../scripts/spee-planet-lakes.py) traite les 1 355 objets de la [couche des lacs](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_lakes.geojson). Il retire quatre copies exactes, deux petits fragments déjà contenus dans un lac et quatre baies presque intégralement recouvertes par les lacs Supérieur et Huron. Pour ces baies, la rive du grand lac prime. La part située hors du contour principal représente moins de 0,04 % de chaque baie en coordonnées planes.

Deux tracés reviennent sur eux-mêmes en un sommet. L’outil détache la boucle triangulaire du contour extérieur et l’inscrit comme anneau intérieur, sans changer l’aire. Cette correction concerne `ne1159112221` et le réservoir de Bratsk, `ne1159125163`. Les sommets consécutifs identiques sont éliminés.

La **mer Caspienne** provient de la [couche terrestre 1:10M](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_land.geojson) à la même révision. L’unique anneau intérieur du continent donne sa rive. Les seize polygones de terre entièrement inclus dans cette rive deviennent des îles. Le point 42° N, 51° E se trouve dans l’eau. Le point 45,021511° N, 50,2961448° E appartient à une île.

Les 1 346 géométries décodées ont été vérifiées avec Shapely 2.2.0 pendant la préparation. Toutes sont valides et fermées. Cinq couples de contours voisins gardent de petits recouvrements hérités des sources, notamment à la rivière Sainte-Marie. Ces intersections sont prises en compte par l’[index des eaux intérieures](../../app/game/spee/planetWater.ts). La préparation et l’exécution du jeu ne nécessitent pas Shapely.

## Noms et altitudes

Les noms proviennent de `name_fr`, avec repli sur le nom d’origine. Des noms locaux subsistent dans la colonne française. Le script harmonise deux appellations canadiennes et complète Prespa, Ohrid et Hazen. Il corrige également deux étiquettes italiennes décalées en s’appuyant sur la position géographique des bassins. Le polygone étiqueté Côme correspond au lac Majeur, celui étiqueté Bracciano au lac de Bolsena. Pour les 601 objets restés anonymes, le jeu emploie une désignation générique.

Natural Earth ne fournit pas de cote de surface dans cette couche. Une table explicite d’identifiants associe 116 objets de la couche des lacs aux entrées correspondantes du catalogue [MONDIAL](https://github.com/ullenboom/mondial-database/blob/22dfe550027f8882038ea2ec6f8e045acd7c76fd/mondial.xml), après examen des noms et des positions. La Caspienne utilise le même catalogue. Pour Smallwood, seule la valeur numérique de 471 m provient de la [fiche historique du réservoir](https://github.com/chapmanjacobd/wiki-welcome/blob/45baa1750c34e0e6f43b9e2bd419a74daa7140fa/articles/Smallwood_Reservoir.txt). Ces cotes sont indicatives. Les retenues varient suivant leur exploitation, les mers intérieures évoluent et des plans d’eau historiques peuvent s’être asséchés.

| Bassin | Cote de référence en mètres |
|---|---:|
| Mer Morte, deux parties | −422 |
| Mer Caspienne | −28 |
| Ontario | 75 |
| Michigan et Huron | 176 |
| Nasser | 183 |
| Supérieur | 184 |
| Léman | 372 |
| Baïkal | 455 |
| Smallwood | 471 |
| Victoria | 1 134 |
| Titicaca | 3 812 |

Les niveaux négatifs restent signés dans le fichier. L’index du jeu distingue la cote de référence et le niveau de la surface rendue. Si la cote manque, l’index l’estime à partir du [relief mondial ETOPO5](relief-planete.md). L’écart peut être élevé dans les vallées encaissées, surtout si les reliefs voisins se trouvent dans la même cellule que le lac.

## Format et contrôle hors connexion

Le format est versionné par `version: 1`. Chaque objet de `lakes` conserve un identifiant stable, `name`, `level` en mètres ou `null`, les indicateurs `reservoir` et `alkaline`, puis `polygons`. L’identifiant reprend le numéro Natural Earth précédé de `ne`, sauf `ne10m-caspian`. Chaque polygone commence par sa rive extérieure, suivie de ses anneaux intérieurs. Dans chaque anneau fermé, les deux premiers entiers donnent la longitude et la latitude en millionièmes de degré, dans l’ordre OGC:CRS84. Ajouter chaque paire suivante à la précédente permet de retrouver les coordonnées absolues.

Python 3.9 ou plus récent suffit. Le premier contrôle fonctionne sans réseau, y compris dans une copie ne contenant que les fichiers du jeu. Lorsque les archives sont disponibles sous `work/spee-lakes/`, il effectue aussi une nouvelle extraction et compare le résultat octet par octet. Toute archive présente avec une empreinte incorrecte interrompt le contrôle.

```sh
python3 -B scripts/spee-planet-lakes.py --check
node --experimental-strip-types --test --test-isolation=none tests/spee-planet-water.test.mjs
```

Pour rapatrier les cinq archives manquantes à leurs révisions épinglées et vérifier le résultat complet, utiliser `python3 -B scripts/spee-planet-lakes.py --fetch --check`. Pour recréer le JSON depuis les archives déjà présentes, lancer `python3 -B scripts/spee-planet-lakes.py`. Les URL et les SHA-256 des fichiers d’entrée figurent dans `sources`. Le catalogue UTF-8 compact de 2 021 662 octets se termine par un saut de ligne LF. Son SHA-256 est `95ec58ad9411ac36dc3e5841c6dab270d615d9c5518eb1f93190a3792242521f`.

## Attribution

- Natural Earth, Nathaniel V. Kelso, Tom Patterson et NACIS. Lacs et terres 1:10M, [révision ca96624](https://github.com/nvkelso/natural-earth-vector/tree/ca96624a56bd078437bca8184e78163e5039ad19), [domaine public](https://www.naturalearthdata.com/about/terms-of-use/).
- Wolfgang May, *Information Extraction and Integration with Florid: The MONDIAL Case Study*, rapport 131, université de Fribourg, 1999. [Base MONDIAL, université de Göttingen](https://www.dbis.informatik.uni-goettingen.de/Mondial/), [conditions de la copie utilisée](https://github.com/ullenboom/mondial-database/blob/22dfe550027f8882038ea2ec6f8e045acd7c76fd/README.md#terms-of-use), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). SPEE sélectionne les cotes et les rattache aux contours Natural Earth.
- Contributeurs de Wikipédia, [Smallwood Reservoir](https://en.wikipedia.org/wiki/Smallwood_Reservoir). Seule la cote factuelle du réservoir est retenue.
