# SPEE 10 · Relief terrestre progressif

Le vol planétaire combine le [relief mondial](relief-planete.md) et les relevés locaux disponibles à la position du joueur. Le rendu, la garde au sol et la marche passent par la même surface. La résolution locale dépend des données disponibles. La Terre entière reste accessible avec le relief mondial seul.

| Couverture fournie | Pas nord-sud approximatif | Référence verticale |
|---|---:|---|
| Vaduz, 47,04° à 47,24° N et 9,42° à 9,62° E | 31 m, Copernicus GLO-30 | EGM2008 |
| Riviera, 43,5° à 44° N et 7° à 8° E | 93 m, SRTM3 | EGM96 |
| Fichiers HGT ajoutés à la compilation, un degré par dalle | 31 ou 93 m | EGM96 ou EGM2008 selon le lot |

Les deux grilles existantes, `elevationVaduz.json` et `elevationRiviera.json`, sont lues directement. Leurs crédits, licences et limites figurent dans [Relief terrestre dans SPEE](elevation.md). Le manifeste initial de 100 octets ne contient aucune dalle supplémentaire. Le mode initial fonctionne hors connexion. La diffusion en ligne est une option séparée.

## Charger un dossier depuis la pause

Dans **Terre entière**, mets le vol en pause avec **Échap**. Ouvre **Relief local**. Le panneau affiche le nom HGT du degré sous la coque. À Berlin, à 52,543° N et 13,392° E, cherche `N52E013.hgt`. **Dossier** parcourt aussi les sous-dossiers lorsque le navigateur prend en charge cette sélection. **Fichiers** permet de choisir plusieurs dalles à la fois. Les fichiers doivent être décompressés et respecter les noms et dimensions HGT décrits plus bas. Sur un même degré, choisis une seule résolution. Si l’un des fichiers HGT est mal nommé, incomplet ou en double, le jeu conserve la sélection précédente. Les autres extensions sont ignorées.

Reprends le vol et descends sous 110 km de hauteur sol. Le vaisseau lit les portions de dalles voisines de sa position. Le masque affiche **HGT local** lorsque la source du relief est visible. À très basse altitude, les indications de pose ont priorité. Pour comparer le sol au relevé initial, choisis **Retirer** depuis la pause et reprends le vol. La lecture se fait sur ton appareil. Aucun fichier HGT ni chemin de dossier n’est envoyé à un service distant ou enregistré dans le signet.

Les changements de relief sont suspendus pendant la pose et la marche. La sélection est libérée au retour à l’atlas ou à la fermeture de SPEE. Une recharge complète de la page nécessite de choisir à nouveau les fichiers. Le signet garde une position recalée sur le terrain permanent. Une aire dont les appuis seraient dangereux après la reprise entraîne un retour en vol. Les missions classiques et les exports restent indépendants de ce dossier temporaire.

## Charger des images de relief hors connexion

Dans la même pause, ouvre **Relief hors connexion · PNG Terrarium**. À Berlin, le panneau indique les fichiers `9/275/167.png`, `12/2200/1342.png` et `14/8801/5371.png`. Ces références désignent les cellules qui contiennent le point. Ajoute les images voisines pour que le relief traverse leurs bords, en particulier à l’équateur et au méridien de 180°.

- **Dossier PNG** accepte l’arborescence XYZ `z/x/y.png`. Sélectionne le dossier parent qui contient les niveaux. **Fichiers PNG** accepte les noms plats comme `14-8801-5371.png`. Le lot peut contenir jusqu’à 65 536 tuiles uniques aux niveaux 1 à 15. Les index commencent à zéro au nord-ouest. L’axe Y augmente vers le sud.
- Fournis des PNG Terrarium de 256 × 256 pixels, au plus 512 Kio chacun. La hauteur en mètres vaut `256 × rouge + vert + bleu / 256 − 32768`. La transparence indique une lacune. Les PNG photographiques et le codage Terrain-RGB de Mapbox donneraient des hauteurs erronées. Le jeu ne sait pas reconnaître le codage géographique par les couleurs seules.
- L’import valide les adresses, les tailles et les doublons avant de remplacer le lot. Il ouvre les images selon les déplacements. Si une image locale est illisible, les autres niveaux et le fond mondial prennent le relais. Une adresse absente du lot ne déclenche aucune requête.
- Un lot PNG local désactive Mapzen. Le HGT local continue à fonctionner avec les PNG. **Retirer les PNG** libère le lot à la reprise du vol. Pour réutiliser le service en ligne, active-le explicitement. Les mêmes règles de verrouillage au sol, de fermeture et de confidentialité que pour le HGT s’appliquent aux PNG.

## Activer le relief Mapzen

La pause du vol libre propose aussi **Activer Mapzen**. L’option démarre activée depuis le [lot Terre 1:1](../campagne/SPEE_TERRE_1_1_20261227.md) et le choix est mémorisé. Tant qu’elle est active, le navigateur communique à Amazon S3 ton adresse IP et les numéros des tuiles proches du vaisseau. Ces numéros décrivent une zone de la Terre choisie dans le jeu. Les requêtes n’envoient ni coordonnées GPS de ton appareil ni état de partie. **Désactiver Mapzen** interrompt les lectures et vide le cache du jeu. Quitter le vol ferme aussi cette session.

Le service [Terrain Tiles sur AWS Open Data](https://registry.opendata.aws/terrain-tiles/) propose les images Terrarium de Mapzen dans la projection Web Mercator. Le moteur charge les niveaux successivement et conserve les plus larges pendant la descente. Le tableau donne les dimensions approximatives à l’équateur. Elles diminuent avec le cosinus de la latitude. Le pas numérique ne garantit ni la résolution des [relevés d’origine](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) ni leur précision verticale.

| Hauteur au-dessus du sol | Niveau Mapzen supplémentaire | Pas par pixel | Largeur des deux images côte à côte |
|---|---:|---:|---:|
| 110 km ou moins | 9 | 306 m | 156,5 km |
| 30 km ou moins | 12 | 38 m | 19,6 km |
| 1 200 m ou moins | 14 | 9,55 m | 4,89 km |

En mode local, le moteur conserve les trois niveaux les plus fins qui ont des tuiles voisines dans le lot, avec les mêmes plafonds de niveau que dans le tableau et jusqu’au niveau 15 sous 1 200 m. Un seul fichier de niveau 14 suffit pour obtenir un relevé local à basse altitude au centre de cette tuile. En dehors de la couverture Web Mercator, au-delà d’environ 85,05° au nord ou au sud, le fond mondial et les dalles HGT restent disponibles.

Chaque niveau assemble au plus quatre images de 256 × 256 pixels. Les altitudes sont interpolées à travers les bords, y compris au méridien de 180°. La grille la plus fine s’atténue sur 24 pixels près des bords et des trous. Le niveau précédent complète le relief dans cette bande. Les pixels transparents ou hors de la plage de −12 000 à 9 500 m sont traités comme des lacunes.

En ligne, chaque fenêtre attend 350 ms de stabilité. Deux lectures au maximum se partagent la file, tous niveaux confondus. Un déplacement du vaisseau qui change de fenêtre annule les résultats périmés et préserve le géoréférencement de l’ancienne grille en attendant la suivante. Une lecture est limitée à 512 Kio par image et la fenêtre à huit secondes. Un échec entraîne un délai de reprise de trente secondes pour cette fenêtre. Un échec complet suspend les autres demandes réseau pendant ce délai.

Les [mentions demandées par les producteurs](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) figurent sous **Sources du relief Mapzen** dans la pause. La contribution des producteurs varie selon la zone. La livraison ne redistribue aucune tuile réseau Mapzen.

## Cycle de lecture et mémoire

La priorité, à couverture complète, est le dossier HGT de la session, puis le lot HGT compilé et les relevés régionaux, puis les PNG Terrarium locaux ou Mapzen, puis le fond mondial NOAA. Les bandes de raccord mélangent les sources. Les masques de lacs, de chenaux et de mer continuent à déterminer les surfaces en eau.

Le contrôleur de vol [Expedition](../../app/game/spee/Expedition.ts) appelle `updatePlanetDEM` avant la simulation. Les lectures asynchrones préparent une fenêtre. Seule la mise à jour suivante peut l’activer. À chaque changement, `rebasePlanetFlight` conserve la garde au sol à faible altitude, puis le rendu invalide les maillages concernés. La position et le relief restent figés pendant le cadrage d’une photo. Le marqueur `planetDemRevision` identifie les changements de grille pour les bâtiments. La sauvegarde exécute son calcul sur une copie avec `withoutPlanetDEM` afin de conserver les contrôles du pilote en direct.

| Ressource temporaire | Limite de fonctionnement |
|---|---|
| Index du dossier HGT | Une référence de fichier par degré couvert, chargement des métadonnées à la sélection. |
| [Lecture locale](../../app/game/spee/planetDemWindow.ts) | Fenêtre de 0,3° × 0,3° déplacée par pas de 0,1°. Au plus quatre degrés de fichiers concernés. Une seule lecture à la fois, au plus 128 lignes et moins de 1 Mio par lecture. |
| Haute résolution HGT | Fenêtre lue directement, sans copie en blocs. Deux octets par point et un seul octet supplémentaire pour la distance aux lacunes si la zone lue en contient. La fenêtre active et celle en préparation peuvent coexister. |
| [Terrarium local ou en ligne](../../app/game/spee/planetTerrarium.ts) | Douze images d’altitudes décodées en mémoire au maximum, soit 3 Mio. Trois mosaïques de 512 × 512 pixels à 1,25 Mio chacune. Cache et mosaïques occupent 6,75 Mio au complet, jusqu’à 8 Mio avec une mosaïque en préparation. |
| Autres allocations | Les conversions PNG, le cache HTTP du navigateur, les objets JavaScript et les tampons provisoires s’ajoutent aux tableaux ci-dessus. |

## Ajouter des dalles à la compilation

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

`demDetail(lat, lon)` dans `app/game/spee/planetDEM.ts` renvoie `null` en l’absence de détail ou un relevé `{height, weight, resolutionM, source}`. Le moteur interpole les quatre points voisins en excluant les valeurs absentes. Le raccord suit la formule `base + weight * (height - base)`. Pour la compilation seule, le lot HGT est prioritaire sur les grilles régionales et le fond mondial. La carte de l’eau et le traitement des berges restent à la charge de `planetSurface.ts`. Un pas de 31 m sur une grille n’indique ni la précision verticale ni la taille d’un triangle affiché.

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
node --test --test-isolation=none tests/spee-planet-dem.test.mjs tests/spee-planet-dem-stream.test.mjs tests/spee-planet-terrarium.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-planet-dem.mjs
```

Les tests comparent les deux grilles à leurs valeurs binaires, traversent une lacune réelle sur la Riviera et vérifient l’éviction et le rechargement. Un lot temporaire de trois dalles artificielles couvre l’antiméridien, une jonction à trois coins, deux pas de grille et un trou en bord de bloc. Il occupe 2 510 777 octets en JSON pour 31 704 006 octets bruts. Deux dalles de cet essai sont planes et se compressent particulièrement bien. La taille d’un lot réel dépend du relief.

Les données sont destinées au jeu. Les mesures peuvent inclure la végétation et des constructions, et le fond mondial lisse les vallées étroites. Ces résultats ne conviennent pas à la navigation réelle.

Les essais de lecture progressive couvrent les zones polaires, le méridien de 180°, les trous, les dalles HGT à une ou trois secondes d’arc, les fichiers tronqués, l’annulation des lectures, les seuils d’altitude et l’arrêt en pose. La fenêtre d’essai HGT à une seconde d’arc contient 2 406 818 octets sans lacune et 3 610 227 octets avec une lacune. La plus grande des neuf lectures mesure 916 848 octets.

Le [contrôle Chromium](../../scripts/qa-spee-planet-dem.mjs) sélectionne un dossier puis un fichier HGT synthétique à 987 m. Des images PNG Terrarium synthétiques à 987,5 m vérifient les imports par dossier et fichier, le décodage, les trois niveaux de réseau simulés et la priorité du relevé HGT. Les essais de déplacement vérifient le raccord entre niveaux et le maintien des anciennes coordonnées pendant le chargement. Le même essai contrôle les erreurs HTTP 403 et les images tronquées, sans sortie réseau. Une demande directe d’une tuile du Sahara a reçu un refus HTTP 403 du proxy de vérification. La disponibilité du serveur public et les autorisations de lecture de chaque navigateur restent à vérifier en conditions réelles.
