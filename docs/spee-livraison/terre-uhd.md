# SPEE 15 · De l’atlas à la surface de la Terre

Le même emplacement WGS84 alimente l’atlas, la vue en vol et le terrain à pied. La texture satellite suit le relief. Les routes et les volumes des bâtiments viennent des relevés vectoriels. L’altitude, les contacts de pose et les obstacles restent calculés séparément des couleurs de l’image.

## Choisir une source

Dans la pause terrestre ou la pause du vol planétaire, ouvre **Photos aériennes**. Le jeu conserve ce choix pendant la session. Le zoom, les changements d’altitude et la vitesse déterminent l’étendue demandée autour du joueur. Un demi-tour sur place conserve la même zone en mémoire.

| Source | Couverture | Fonctionnement |
| --- | --- | --- |
| Atlas intégré | Monde entier, pôles compris | [Blue Marble Next Generation de mai 2004](../../public/game/spee/earth/may/index.json), NASA Earth Observatory, MODIS, Reto Stöckli, NASA GSFC. Le produit de 21 600 × 10 800 pixels est découpé en 36 feuilles locales de 3 600 × 1 800 pixels. |
| Satellite HD en ligne | Tuiles disponibles chez EOX entre environ 85,05° S et 85,05° N | Activation explicite. Jusqu’au niveau 14, soit environ 9,55 m par pixel à l’équateur. Le fournisseur reçoit les numéros de tuiles et l’adresse IP. [Crédits et conditions](globe-detail.md). |
| Orthophotos XYZ locales | Étendue des images sélectionnées | Fichiers JPEG, PNG ou WebP de 256 ou 512 pixels de côté. Niveaux 3 à 22. Aucune lecture distante de photos dans ce mode. |

**Dossier XYZ** accepte une arborescence comme `20/551959/451287.jpg`. **Fichiers XYZ** accepte le même identifiant sous la forme `20-551959-451287.png`. Les coordonnées suivent Web Mercator XYZ, avec la colonne X vers l’est et la ligne Y vers le sud. Une source TMS doit d’abord inverser l’axe Y. Utilise des images dont tu détiens les droits et conserve les mentions du fournisseur.

Chaque image est limitée à 4 Mio et un lot à 65 536 entrées. Le lecteur vérifie les dimensions avant le décodage. Deux fichiers associés à la même adresse provoquent le refus du nouveau lot. **Revenir à l’atlas intégré** interrompt les lectures et libère la mosaïque ainsi que les images décodées.

## Continuité du zoom et de la descente

- La mosaïque locale assemble jusqu’à **8 × 8 tuiles**, donc **4 096 × 4 096 pixels** avec des sources de 512 pixels et un GPU compatible. Le jeu respecte la taille maximale des textures du matériel.
- Le lecteur décode deux images en parallèle, du centre vers les bords. Un déplacement d’une colonne réutilise jusqu’à 56 des 64 tuiles. Le cache local conserve au plus 80 images, soit 80 Mio de pixels RGBA8 pour des sources de 512 pixels. Au maximum, le canevas ajoute 64 Mio et la texture GPU environ 85 Mio avec ses niveaux de réduction. Les copies temporaires du navigateur dépendent du pilote.
- Le mode EOX conserve ses propres limites de 16 tuiles dans une fenêtre et 32 images en cache. Les deux modes d’imagerie facultative sont exclusifs. Une photo locale absente ou illisible peut être remplacée par la bonne portion de sa tuile parente. Le fond intégré reste visible dans les zones sans données.
- Le calcul en double précision recentre les images sur le repère tangent. Près du sol, le shader corrige la projection selon la latitude, l’altitude et la courbure. Cela évite les sauts de plusieurs mètres que provoquerait la soustraction de deux longitudes mondiales en précision simple. Le mode thermique conserve son propre rendu.
- La valeur en m/px donne l’échelle projetée de la source la plus proche du centre, compte tenu des limites de texture. La résolution effective et le calage géographique restent ceux des images d’origine. Une image historique peut montrer des bâtiments dont l’emprise actuelle diffère.

## Relief et rues en trois dimensions

Dans **Relief local**, charge les fichiers HGT bruts de 1 201, 3 601 ou 7 201 points de côté. Le dernier format échantillonne à 0,5 seconde d’arc, soit environ 15 m en latitude. Le lecteur extrait des bandes de moins de 1 Mio et conserve une fenêtre de terrain autour de la coque. À la limite des relevés, les mesures valides se fondent progressivement dans le relief disponible.

**Relief hors connexion** accepte des PNG Terrarium de 256 pixels de côté jusqu’au niveau 20. Sous 60 m, le niveau 20 représente un espacement d’environ 15 cm à l’équateur. Cette valeur décrit la grille d’entrée. La finesse du maillage affiché et la précision du relevé restent indépendantes. Les mesures HGT du joueur sont prioritaires, suivies du lot PNG local, puis des données intégrées. Le mode Mapzen facultatif reste limité au niveau 14.

Dans **Routes et bâtiments**, les lots locaux OpenMapTiles acceptent les niveaux 14 à 17 aux formats `z/x/y.pbf`, `z-x-y.mvt` et leurs variantes gzip. Le niveau le plus fin disponible au centre de la zone est utilisé. Le mélange de plusieurs niveaux sur le même sol créerait des murs superposés. Prévoir des tuiles voisines au même niveau pour prolonger la couverture dans toutes les directions.

Le service optionnel OpenFreeMap conserve le niveau 14. Les [priorités de relevés et règles de collision](tuiles-osm.md) restent en vigueur. La sélection des rues est verrouillée à pied et pendant la pose. L’imagerie peut être changée indépendamment.

La ville réserve d’abord les bâtiments et les voies proches. Dans la couronne intermédiaire à plus de 240 m, des silhouettes simplifiées permettent de voir le quartier avant la fin des façades et de la voirie. Les limites restent de 90 cellules, 20 Mio d’attributs et indices, et trois constructions par image. Les [compteurs de visibilité](visibilite.md) distinguent les groupes chargés et ceux réellement soumis au rendu.

## Contrôles reproductibles

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-orthophotos.test.mjs tests/spee-globe-detail.test.mjs tests/spee-visibility.test.mjs tests/spee-planet-{city,terrain,fauna,vector,quays}.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-orthophotos.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-globe-detail.mjs
```

Le contrôle Chromium hors ligne utilise 64 PNG synthétiques au niveau 20, près de 24,3° N et 9,5° E. Il compare le rendu avant et après activation et exige la présence des deux couleurs du motif dans l’atlas, à 40 m de hauteur et à pied. La mosaïque de 4 096 pixels obtenue représente environ 6,81 cm par pixel à cette latitude. Ce test contrôle le passage réel des images dans les trois rendus. Il ne valide ni une couverture photographique mondiale à cette résolution ni la disponibilité d’un service externe.
