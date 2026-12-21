# Vol planétaire et maillage de la Terre

Le [module géodésique](../../app/game/spee/planetGeodesy.ts) partage l’ellipsoïde WGS84 de [geo.ts](../../app/game/spee/geo.ts). Le demi-grand axe mesure 6 378 137 m et l’inverse de l’aplatissement vaut 298,257223563. Les positions publiques donnent la latitude géodésique et la longitude en degrés. Le cap est en radians dans le sens horaire depuis le nord géographique. Les longitudes sont ramenées dans [−180°, 180°[ et les caps dans [0, 2π[.

## Avancer et viser

`advanceGeo(p, heading, metres)` suit une géodésique de l’ellipsoïde. Réinjecter à chaque pas les coordonnées **et le cap d’arrivée** pour suivre le même trajet. Une distance négative fait reculer le véhicule en conservant l’orientation du nez. Au passage exact d’un pôle, l’arrivée conserve le méridien d’approche. La longitude change de 180° en le quittant dans la même direction.

`inverseGeo(a, b)` donne la distance de surface et le cap initial d’une géodésique minimale. Les points confondus renvoient zéro. Lorsque plusieurs géodésiques minimales existent, le module en choisit une de manière déterministe. Aucun calcul de durée, de dénivelé ou d’évitement du relief n’entre dans cette distance.

Le calcul utilise la sphère auxiliaire de latitude réduite β, avec tan β = (1 − f) tan φ. Sur cette sphère, σ mesure l’arc du grand cercle. En posant u = sin β, D = 1 − u² et s = cos β sin α, la distance élémentaire est a √(1 − e²D) dσ. La longitude géographique se déduit de la longitude sur la sphère en retranchant l’intégrale de s (1 − √(1 − e²D)) / D. Le programme intègre les deux développements jusqu’à la sixième puissance de l’excentricité au carré. Le calcul direct ajuste σ par la méthode de Newton.

Dans le calcul inverse, l’itération en longitude laisse place à une recherche par dichotomie sur l’azimut près des antipodes. Les symétries de l’ellipsoïde ramènent ces cas à un départ dans l’hémisphère sud et une arrivée vers le nord. L’angle de recherche est mesuré depuis l’est pour préserver les très petits écarts près de l’équateur. La [référence sur les géodésiques ellipsoïdales](https://doi.org/10.1007/s00190-012-0578-z) décrit la géométrie auxiliaire et les difficultés de la zone antipodale.

## Six faces et bords partagés

La projection utilise la normale géodésique. Les axes ECEF pointent vers Greenwich à l’équateur pour X, 90° Est pour Y et le pôle Nord pour Z. Sur chaque face, u augmente vers la droite et v vers le bas, entre 0 et 1.

| Face | Centre | Droite | Bas |
|---|---|---|---|
| 0 | +X | +Y | −Z |
| 1 | +Y | −X | −Z |
| 2 | −X | −Y | −Z |
| 3 | −Y | +X | −Z |
| 4 | +Z | +Y | +X |
| 5 | −Z | +Y | −X |

`cubeProject` et `cubeGeo` assurent l’aller-retour. Sur une arête, la priorité des axes X, Y, Z fixe une adresse canonique. Les niveaux 0 à 30 divisent chaque côté en 2ⁿ intervalles. `cubeTile` retourne les indices entiers de la tuile. `cubeChildren` et `cubeParent` parcourent sa hiérarchie. `cubeNeighbor` conserve le niveau en passant d’une face à l’autre. `cubeTransition` indique l’arête d’arrivée et le renversement éventuel de l’ordre des sommets.

`cubeTileXYZ` produit le point WGS84 en mètres ECEF directement depuis les coordonnées de grille. Le quatrième argument optionnel est une hauteur **ellipsoïdale**. Les altitudes orthométriques nécessitent une correction de géoïde avant conversion. `cubeTilePoint` donne les coordonnées géographiques du même sommet. L’adresse courte de `cubeKey` identifie une position de grille. Pour identifier un contenu de cache, ajouter les champs `worldKey`, `datasetHash` et `layer`. `cubeFromKey` rejette les adresses hors limites ou non canoniques.

## Vérification hors ligne

```sh
node --experimental-strip-types tests/spee-planet-geodesy.test.mjs
```

Le [banc de contrôle](../../tests/spee-planet-geodesy.test.mjs) inclut des valeurs de référence obtenues avec les fonctions `geod_direct` et `geod_inverse` de [PROJ](https://proj.org/en/stable/geodesic.html). Le jeu et les tests n’ont aucune dépendance à cette bibliothèque. Le banc couvre aussi 5 000 couples reproductibles, les deux pôles, le changement de date et les 33 sommets par bord de chaque tuile de niveau 3. Les 24 transitions orientées entre faces doivent être réciproques et donner des positions ECEF identiques.

Deux parcours de 100 000 avances chacun suivent l’équateur et un méridien complet, sans recalage intermédiaire. Les écarts de fermeture mesurés sous Node.js 24 ont été de 0,0381 mm et 0,00014 mm. Le test exige moins de 1 mm sur chacun des deux tours. Ces écarts évaluent la stabilité numérique. Ils ne mesurent ni la précision géographique des images ni celle du relief.

## Plan de vol

En vol libre, **P** ouvre la carte et suspend le mouvement. La carte reprend la cible mémorisée. Sans cible, elle propose le Sahara ou la Polynésie si l’appareil est déjà à moins de 100 km du repère saharien. Seul **Lancer le guidage** transmet la nouvelle destination. Fermer la carte annule la sélection en cours.

Choisir un point sur le fond NASA Blue Marble de mai 2004, utiliser l’un des neuf repères ou saisir les coordonnées en degrés décimaux. Le point et la virgule sont acceptés. Les boutons N/S et E/O inversent le signe du champ correspondant. Une fois la carte sélectionnée au clavier, les flèches déplacent la cible de 1° et Maj réduit le pas à 0,1°.

La flèche verte indique la position et l’orientation actuelles. Le losange ambre marque la destination. Le tracé échantillonne la géodésique WGS84 avec un intervalle maximal de 75 km et s’interrompt à l’antiméridien ou aux pôles. La projection équirectangulaire déforme les distances, surtout aux hautes latitudes. La distance affichée est mesurée sur l’ellipsoïde. Le cap indiqué est celui du départ.

La destination peut être en mer. La mention Terre ou Océan et la hauteur de surface sont fournies par le modèle du vol libre. La valeur de 0 m en mer désigne la surface de l’eau. La carte ne garantit aucun dégagement pour une pose. Le fond d’image et le modèle de relief ont des dates et des résolutions différentes.

Le bouton **Approche** ouvre une carte azimutale équidistante calculée depuis la cible avec les mêmes géodésiques que le vol. Les 256 × 128 pixels décrivent des largeurs de 200, 800, 3 200 ou 12 800 m. Les courbes de niveau sont espacées de 5, 20 ou 100 m selon le zoom. La dernière échelle échantillonne un point tous les 50 m. Il faut donc vérifier les chenaux fins en rapprochant la vue. La carte et les clics suivent le même calcul, même près des pôles. Le point non arrondi reste utilisé pour le pilotage jusqu’à la première modification des coordonnées affichées.

Le bouton **Trouver une rive** ou **Chercher une aire** lance la [recherche de terrain](../../app/game/spee/planetSurvey.ts) autour de la cible. Vingt anneaux atteignent 250 km sur 32 directions. Le pilote privilégie son cap si plusieurs aires sont à la même distance. Une traversée de rive peut être affinée jusqu’à un intervalle de 8 m. Les aires retenues ont au moins 85 m de recul d’après la géométrie disponible. Cette recherche échantillonnée peut ignorer une île ou un passage très étroit. Le vol commence seulement après validation du guidage.

Le [contrôle du composant](../../scripts/qa-spee-planet-chart.mjs) charge hors réseau la carte et les styles du mode SPEE. Il vérifie la sélection tactile, les coordonnées signées, les états de saisie invalide, les surfaces terrestres et marines ainsi que le tracé d’un vol de 178° E à 175° O. Il utilise Chromium aux formats 1 366 × 768, 390 × 844 et 844 × 390. Adapter le chemin du navigateur à la machine. La variable facultative `SPEE_QA_CAPTURE` indique le dossier où conserver les captures.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-planet-chart.mjs
```
