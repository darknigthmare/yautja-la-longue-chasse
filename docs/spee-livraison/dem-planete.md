# Relief local hors ligne de la Terre SPEE

Le vol planétaire combine le [relief mondial](relief-planete.md) et les relevés locaux disponibles à la position du joueur. Le rendu, la garde au sol et la marche passent par la même surface. La résolution locale dépend des données disponibles. La Terre entière reste accessible avec le relief mondial seul.

| Couverture fournie | Pas nord-sud approximatif | Référence verticale |
|---|---:|---|
| Vaduz, 47,04° à 47,24° N et 9,42° à 9,62° E | 31 m, Copernicus GLO-30 | EGM2008 |
| Riviera, 43,5° à 44° N et 7° à 8° E | 93 m, SRTM3 | EGM96 |
| Fichiers HGT ajoutés à la compilation, un degré par dalle | 31 ou 93 m | EGM96 ou EGM2008 selon le lot |

Les deux grilles existantes, `elevationVaduz.json` et `elevationRiviera.json`, sont lues directement. Leurs crédits, licences et limites figurent dans [Relief terrestre dans SPEE](elevation.md). Le manifeste initial de 100 octets ne contient aucune dalle supplémentaire. Le navigateur travaille hors ligne, sans envoyer les coordonnées ni télécharger de carte.

## Ajouter des dalles

Préparer les fichiers bruts décompressés et leur mention d’attribution. Avec Node 24, depuis la racine du dépôt, remplacer le chemin et les mentions entre guillemets par ceux du lot.

```sh
node scripts/spee-planet-dem.mjs --source "Nom du produit" --credit "Crédit et licence du diffuseur" --datum EGM96 ./mes-hgt/
```

La commande accepte plusieurs fichiers ou dossiers, parcourt les sous-dossiers et remplace `app/game/spee/data/planetDEM.json` après validation du lot entier. Inclure toutes les dalles souhaitées à chaque génération. Pour produire une copie d’essai, utiliser `--output /tmp/atlas.json`. La compilation du jeu utilise le chemin par défaut. Relancer ensuite la compilation habituelle. La commande suivante rétablit le manifeste vide et conserve les deux régions intégrées.

```sh
node scripts/spee-planet-dem.mjs --empty
```

- Un nom comme `S04W180.hgt` désigne le coin sud-ouest à 4° S et 180° O. Les lignes commencent au nord et vont d’ouest en est.
- Le lecteur attend 1 201 ou 3 601 points par côté, bords compris, en entiers signés de 16 bits grand-boutistes. Zéro est valide. La valeur −32 768 désigne une lacune.
- La grille horizontale emploie les degrés géodésiques WGS84. Les hauteurs sont des mètres au-dessus du géoïde déclaré. Aucune conversion entre EGM96, EGM2008 et hauteurs ellipsoïdales n’est appliquée.
- L’attribution est obligatoire. Le produit, la référence verticale et le crédit sont communs au lot. Conserver les mentions imposées par le diffuseur et vérifier les droits de redistribution avant de partager une compilation. Le nom et le SHA-256 de chaque dalle identifient les données utilisées.
- Le générateur lit une dalle à la fois et refuse les doublons géographiques. La taille du jeu compilé augmente avec le lot. Choisir les régions utiles, en tenant compte de la mémoire nécessaire à la compilation.

## Échantillonnage et mémoire

`demDetail(lat, lon)` dans `app/game/spee/planetDEM.ts` renvoie `null` en l’absence de détail ou un relevé `{height, weight, resolutionM, source}`. Le moteur interpole les quatre points voisins en excluant les valeurs absentes. Le raccord suit la formule `base + weight * (height - base)`. La priorité va au lot HGT, puis aux grilles régionales, puis au fond mondial. La carte de l’eau et le traitement des berges restent à la charge de `planetSurface.ts`. Un pas de 31 m sur une grille n’indique ni la précision verticale ni la taille d’un triangle affiché.

Le poids revient progressivement à zéro sur une minute d’arc près des bords sans couverture. Deux dalles adjacentes se rejoignent sur une bande de 12 secondes d’arc de part et d’autre du bord partagé, y compris à l’antiméridien et entre deux résolutions. Les lacunes atténuent le relevé sur huit intervalles de grille. Un halo de huit points conserve cette atténuation lorsque la lacune touche la limite d’un bloc.

Le format `spee-dem-v1` indexe les dalles par degré et les blocs par ligne et colonne. Chaque bloc couvre 120 × 120 cellules et transporte ses différences d’altitude signées, les répétitions et le halo en base64. Les grilles intégrées réutilisent leurs lignes brutes, décodées par fragments. Le cache garde les blocs les plus récemment consultés et évince le plus ancien avant de dépasser son budget.

| Mémoire des tableaux décodés | Valeur |
|---|---:|
| Un bloc de 137 × 137 points, altitude sur 2 octets et distance aux lacunes sur 1 octet | 56 307 octets |
| Budget par défaut | 4 194 304 octets |
| 74 blocs résidents | 4 166 718 octets |

`demCacheStats()` expose les octets décodés, le budget, le nombre de dalles, les blocs résidents, les décodages et les évictions. Ce budget couvre les tableaux du cache. Les chaînes compressées incluses dans le jeu, les index JavaScript, les chaînes temporaires de décodage et le relief mondial occupent de la mémoire en plus. `demCredits` expose les attributions de la compilation.

## Contrôles reproductibles

```sh
node --test --test-isolation=none tests/spee-planet-dem.test.mjs
```

Les tests comparent les deux grilles à leurs valeurs binaires, traversent une lacune réelle sur la Riviera et vérifient l’éviction et le rechargement. Un lot temporaire de trois dalles artificielles couvre l’antiméridien, une jonction à trois coins, deux pas de grille et un trou en bord de bloc. Il occupe 2 510 777 octets en JSON pour 31 704 006 octets bruts. Deux dalles de cet essai sont planes et se compressent particulièrement bien. La taille d’un lot réel dépend du relief.

Les données sont destinées au jeu. Les mesures peuvent inclure la végétation et des constructions, et le fond mondial lisse les vallées étroites. Ces résultats ne conviennent pas à la navigation réelle.
