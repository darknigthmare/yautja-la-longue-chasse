# SPEE 9 · Relief terrestre progressif

Le vol planétaire combine le [relief mondial](relief-planete.md) et les relevés locaux disponibles à la position du joueur. Le rendu, la garde au sol et la marche passent par la même surface. La résolution locale dépend des données disponibles. La Terre entière reste accessible avec le relief mondial seul.

| Couverture fournie | Pas nord-sud approximatif | Référence verticale |
|---|---:|---|
| Vaduz, 47,04° à 47,24° N et 9,42° à 9,62° E | 31 m, Copernicus GLO-30 | EGM2008 |
| Riviera, 43,5° à 44° N et 7° à 8° E | 93 m, SRTM3 | EGM96 |
| Fichiers HGT ajoutés à la compilation, un degré par dalle | 31 ou 93 m | EGM96 ou EGM2008 selon le lot |

Les deux grilles existantes, `elevationVaduz.json` et `elevationRiviera.json`, sont lues directement. Leurs crédits, licences et limites figurent dans [Relief terrestre dans SPEE](elevation.md). Le manifeste initial de 100 octets ne contient aucune dalle supplémentaire. Le mode initial fonctionne hors connexion. La diffusion en ligne est une option séparée.

## Charger un dossier depuis la pause

Dans **Terre entière**, mets le vol en pause avec **Échap**. Ouvre **Relief local**. **Dossier** parcourt aussi les sous-dossiers lorsque le navigateur prend en charge cette sélection. **Fichiers** permet de choisir plusieurs dalles à la fois. Les fichiers doivent être décompressés et respecter les noms et dimensions HGT décrits plus bas. Sur un même degré, choisis une seule résolution. Si l’un des fichiers HGT est mal nommé, incomplet ou en double, le jeu conserve la sélection précédente. Les autres extensions sont ignorées.

Reprends le vol et descends sous 110 km de hauteur sol. Le vaisseau lit les portions de dalles voisines de sa position. Le masque affiche **HGT local** lorsque la source du relief est visible. À très basse altitude, les indications de pose ont priorité. Pour comparer le sol au relevé initial, choisis **Retirer** depuis la pause et reprends le vol. La lecture se fait sur ton appareil. Aucun fichier HGT ni chemin de dossier n’est envoyé à un service distant ou enregistré dans le signet.

Les changements de relief sont suspendus pendant la pose et la marche. La sélection est libérée au retour à l’atlas ou à la fermeture de SPEE. Une recharge complète de la page nécessite de choisir à nouveau les fichiers. Le signet garde une position recalée sur le terrain permanent. Une aire dont les appuis seraient dangereux après la reprise entraîne un retour en vol. Les missions classiques et les exports restent indépendants de ce dossier temporaire.

## Activer le relief Mapzen

La pause du vol libre propose aussi **Activer Mapzen**. L’option démarre désactivée. Si tu l’actives, le navigateur communique à Amazon S3 ton adresse IP et les numéros des tuiles proches du vaisseau. Ces numéros décrivent une zone de la Terre choisie dans le jeu. Les requêtes n’envoient ni coordonnées GPS de ton appareil ni état de partie. **Désactiver Mapzen** interrompt les lectures et vide le cache du jeu. Quitter le vol ferme aussi cette session.

Le service [Terrain Tiles sur AWS Open Data](https://registry.opendata.aws/terrain-tiles/) propose les images Terrarium de Mapzen dans la projection Web Mercator. À partir de 30 km de hauteur sol en descente, le jeu demande au plus quatre images de 256 × 256 pixels par fenêtre, au niveau 12. Chaque pixel couvre approximativement 38 m à l’équateur. La précision des [relevés d’origine](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md) varie avec le lieu. Le jeu interpole les hauteurs à travers les bords des images, y compris au méridien de 180°. La grille permanente et les dalles locales restent accessibles au-delà des latitudes couvertes, environ 85,05° au nord et au sud.

La fenêtre attend 350 ms de stabilité et limite la lecture à deux requêtes simultanées. Un déplacement du vaisseau qui change de fenêtre annule les résultats périmés. Une lecture est limitée à 512 Kio par image et la fenêtre à huit secondes. Un échec entraîne un délai de reprise de trente secondes. Les pixels transparents ou hors de la plage de −12 000 à 9 500 m sont traités comme des lacunes. Le moteur atténue le raccord sur 24 pixels près des bords et des trous. Le relief de secours reste disponible en cas de panne, de blocage réseau ou de refus par le navigateur.

Les [mentions demandées par les producteurs](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) figurent sous **Sources du relief Mapzen** dans la pause. La contribution des producteurs varie selon la zone. La livraison ne redistribue aucune tuile réseau Mapzen.

## Cycle de lecture et mémoire

La priorité, à couverture complète, est le dossier HGT de la session, puis le lot HGT compilé et les relevés régionaux, puis Mapzen, puis le fond mondial NOAA. Les bandes de raccord mélangent les sources. Les masques de lacs, de chenaux et de mer continuent à déterminer les surfaces en eau.

Le contrôleur de vol [Expedition](../../app/game/spee/Expedition.ts) appelle `updatePlanetDEM` avant la simulation. Les lectures asynchrones préparent une fenêtre. Seule la mise à jour suivante peut l’activer. À chaque changement, `rebasePlanetFlight` conserve la garde au sol à faible altitude, puis le rendu invalide les maillages concernés. La position et le relief restent figés pendant le cadrage d’une photo. Le marqueur `planetDemRevision` identifie les changements de grille pour les bâtiments. La sauvegarde exécute son calcul sur une copie avec `withoutPlanetDEM` afin de conserver les contrôles du pilote en direct.

| Ressource temporaire | Limite de fonctionnement |
|---|---|
| Index du dossier HGT | Une référence de fichier par degré couvert, chargement des métadonnées à la sélection. |
| [Lecture locale](../../app/game/spee/planetDemWindow.ts) | Fenêtre de 0,3° × 0,3° déplacée par pas de 0,1°. Au plus quatre degrés de fichiers concernés. Une seule lecture à la fois, au plus 128 lignes et moins de 1 Mio par lecture. |
| Haute résolution HGT | Moins de 2,5 Mio par fenêtre de valeurs brutes avec son halo. La fenêtre active et celle en préparation peuvent coexister. Cache d’interpolation supplémentaire de 4 Mio. |
| [Relief en ligne](../../app/game/spee/planetTerrarium.ts) | Douze images d’altitudes décodées en mémoire au maximum, soit 3 Mio. Une mosaïque de 512 × 512 pixels utilise 1,25 Mio pour les hauteurs et les distances aux lacunes. |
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

Les essais de lecture progressive couvrent les zones polaires, le méridien de 180°, les trous, les dalles HGT à une ou trois secondes d’arc, les fichiers tronqués, l’annulation des lectures, les seuils d’altitude et l’arrêt en pose. La fenêtre d’essai HGT à une seconde d’arc contient 2 406 818 octets. La plus grande des neuf lectures mesure 916 848 octets.

Le [contrôle Chromium](../../scripts/qa-spee-planet-dem.mjs) sélectionne un dossier puis un fichier HGT synthétique à 987 m. Des images PNG Terrarium synthétiques à 987,5 m vérifient le décodage et la priorité du relevé local. Le même essai contrôle les erreurs HTTP 403 et les images tronquées, sans sortie réseau. Une demande directe d’une tuile du Sahara a reçu un refus HTTP 403 du proxy de vérification. La disponibilité du serveur public et les autorisations de lecture de chaque navigateur restent à vérifier en conditions réelles.
