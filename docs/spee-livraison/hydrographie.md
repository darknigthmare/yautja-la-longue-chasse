# Lacs et réservoirs dans le vol planétaire

Les lacs et réservoirs possèdent une surface horizontale propre. Survoler le Léman à 400 m dans le jeu laisse environ 28 m entre le vaisseau et l’eau. La même altitude au-dessus du lac Titicaca placerait le véhicule sous la surface. Le calcul du dégagement utilise donc le niveau du bassin survolé.

Les contours proviennent de [Natural Earth](https://www.naturalearthdata.com/). La [fiche des données](lacs-planete.md) précise les sources des niveaux, les corrections de contours et les limites de l’inventaire. La grille de secours est décrite dans [Relief planétaire](relief-planete.md). Le jeu fonctionne hors connexion.

## Interpréter le niveau

Le [module des eaux intérieures](../../app/game/spee/planetWater.ts) conserve deux valeurs en mètres. `referenceLevel` restitue le niveau du catalogue ou sa valeur estimée. `level` désigne la surface utilisée par le moteur. Dans les dépressions, la simulation impose un minimum de 0,1 m pour distinguer ces eaux de l’océan. La mer Morte et la Caspienne gardent ainsi leurs références négatives dans les données alors que leur hauteur de jeu est positive.

| Bassin | Niveau utilisé dans le jeu | Nature |
|---|---:|---|
| Léman | 372 m | Lac |
| Supérieur | 184 m | Lac |
| Baïkal | 455 m | Lac |
| Titicaca | 3 812 m | Lac |
| Nasser | 183 m | Réservoir |
| Mer Morte et Caspienne | 0,1 m | Niveaux relevés pour la simulation |

Lorsqu’un niveau manque, le moteur choisit la composante de plus grande étendue horizontale. Il échantillonne le [relief NOAA ETOPO5](relief-planete.md) à 33 positions réparties le long de la rive extérieure, sans les îles. La médiane arrondie au mètre devient le niveau commun à toutes les composantes du bassin. Le champ `estimated` indique ce recours à la grille. Une mesure de relief toutes les cinq minutes d’arc peut mélanger versants, plaine et fond du lac. Cette estimation peut donc s’écarter sensiblement de l’altitude réelle.

Ces niveaux sont fixes. Les variations saisonnières, les dates de remplissage, la gestion des barrages, la profondeur et les courants du lac ne sont pas déduits des contours. Le résultat sert au jeu et ne convient pas à la navigation réelle.

## Rives, îles et raccords

`inlandWater(lat,lon)` reçoit des coordonnées géodésiques en degrés. Le résultat donne l’identifiant, le nom, les indicateurs `reservoir` et `alkaline`, les niveaux et la distance signée à la rive. Un secteur sans lac à moins de 2 km renvoie `null`.

| Position | Valeur de `distance` |
|---|---|
| À l’intérieur du plan d’eau | Négative, limitée à −2 000 m |
| Sur le contour | 0 m |
| Sur la rive ou sur une île | Positive jusqu’à 2 000 m |

Les polygones du [jeu de données](../../app/game/spee/data/planetLakes.json) commencent par un anneau extérieur suivi des éventuels trous. Les coordonnées sont codées en millionièmes de degré, longitude puis latitude, avec des écarts successifs après le premier sommet. Chaque anneau est déroulé autour du même méridien de référence. Une île qui franchit la ligne de changement de date reste dans le bon bassin.

Le moteur calcule la distance aux segments dans un plan local dont les deux échelles viennent des rayons de courbure WGS84 à la latitude interrogée. Le signe dépend des intersections du rayon vers l’est avec tous les anneaux. Une île redevient ainsi de la terre. En cas de chevauchement, le moteur choisit la distance signée la plus basse, puis départage les égalités selon l’identifiant stable. Une zone intérieure a priorité sur une berge extérieure. Dans un recouvrement, la distance reste celle du contour retenu.

Le [modèle de surface](../../app/game/spee/planetSurface.ts) utilise la distance positive pour raccorder les berges au terrain et conserve les corrections locales des ports. La fonction `waterPolygons()` fournit les contours et les mêmes niveaux au rendu. La couche du globe peut simplifier le dessin des rives à distance.

## Coût et contrôles

Le premier accès construit un index de cellules de 0,5° et un arbre de rectangles englobants par polygone. Les recherches suivantes parcourent les tableaux sans pile de récursion. Une cellule vide renvoie immédiatement `null`. Les secteurs intérieurs éloignés de la rive partagent un résultat immuable par lac.

L’index mémorise une seule position par polygone lorsque toutes ses rives sont à plus de 2 200 m. À moins de 85° de latitude, la même réponse saturée est réutilisable dans un carré de ±0,001° par axe. Le coin le plus éloigné est à moins de 159 m. La marge de 200 m couvre aussi la variation de l’échelle locale dans ce carré. La mémoire de ce cache reste indépendante de la durée du vol.

```sh
node --experimental-strip-types tests/spee-planet-water.test.mjs
```

Le [contrôle hors ligne](../../tests/spee-planet-water.test.mjs) compare l’index à un balayage indépendant des arêtes de six bassins, dans les deux sens de parcours. Il vérifie notamment les îles d’Isle Royale et d’Olkhon, les niveaux négatifs, les polygones à plusieurs composantes, les chevauchements et un anneau artificiel traversant l’antiméridien. Un banc chronomètre aussi un million de recherches près du Léman, après initialisation. Ce temps ne mesure ni le rendu ni la fréquence d’images du jeu.
