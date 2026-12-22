# SPEE · Du sol à l’orbite

Le [terrain terrestre](../../app/game/spee/PlanetTerrain.ts) accompagne la caméra du vol libre sans chargement de carte à l’atterrissage. Chaque unité Three.js correspond à un mètre. Les coordonnées restent géodésiques sur WGS84. La scène utilise un repère tangent avec X vers l’est, Y vers le haut et Z vers le sud. Les altitudes du [modèle de surface](../../app/game/spee/planetSurface.ts) sont comptées depuis le niveau moyen de la mer.

## Ce que représente le sol

Le jeu partage la même fonction de hauteur entre le pilotage, l’atterrissage, la marche et chaque niveau du maillage. Le [relief mondial](relief-planete.md) fournit le fond topographique. Les côtes suivent les polygones de terre, avec des corrections portuaires locales. Le trait de rive est interpolé par distance signée sur les triangles traversés par la côte.

Le pas de 50 cm près des pieds indique la finesse du maillage. La précision géographique reste celle des données d’origine. Les détails de relief procéduraux, rochers, brins d’herbe, plaques de neige, fractures de la banquise et rides de surface sont des choix visuels du jeu. Les végétaux bas et les pierres n’ajoutent aucun obstacle. L’océan et la glace flottante arctique gardent le statut d’eau. Les couleurs des biomes sont fondues entre cellules terrestres pour atténuer la grille du couvert.

## SPEE 8 · Lacs et cours d’eau

Chaque sommet reçoit sa hauteur, son état sec ou mouillé et sa distance signée à la rive dans un seul appel à `surfacePoint`. Un [lac](lacs-planete.md) garde son propre niveau. Le Léman apparaît ainsi à 372 m et le Titicaca à 3 812 m dans le jeu. La géométrie de l’eau suit la courbure terrestre. Une même surface relie le sol au plan d’eau et porte les reflets. L’herbe et les galets sont exclus des échantillons mouillés et des 65 premiers centimètres de rive.

Pour les [cours d’eau](hydrographie.md), les sommets proches du lit portent la direction du tronçon, sa demi-largeur et la position de son axe dans le plan tangent. La projection de cet axe sur le triangle permet d’afficher les deux rives même si les deux sommets d’une arête sont secs. Les données de rive et d’écoulement suivent le même changement de résolution que les sommets. Les rides se déplacent selon le tracé cartographique. Ce sens peut différer du sens hydraulique réel. La largeur est estimée selon le rang du cours d’eau.

Le reflet dépend de l’angle de vue, de la position du Soleil et des ondulations de surface. Une bande plus sombre marque la terre humide. Les tons verts des eaux peu profondes, l’écume, les variations de couleur du large et les courants sont des effets visuels. Les variations de lumière ne déplacent ni les appuis ni la limite physique de l’eau.

Entre 23 et 59 km de distance à la caméra, le rendu emprunte progressivement la texture des bassins de la [vue planétaire](rendu-planete.md). Elle préserve par exemple le raccord du Petit Lac à l’ouest du Léman. Les chenaux très fins, les bras de fleuve et les méandres serrés peuvent se simplifier ou disparaître au-delà de la résolution locale. Le sol, la marche et la pose continuent d’utiliser les données de surface au point géographique demandé.

## Continuité

- La [grille locale](../../app/game/spee/planetGrid.ts) intersecte l’ellipsoïde avec des droites parallèles à la verticale de son point d’ancrage. La hauteur de chaque point est appliquée selon sa propre normale géodésique. Les changements de repère et les positions absolues utilisent des nombres à double précision avant le transfert local vers le GPU.
- Des couronnes carrées de 41 × 41 sommets doublent leur pas d’un niveau au suivant. Leur centre avance par quatre cellules. Le stockage circulaire réutilise les lignes communes. Seules les nouvelles lignes demandent des échantillons de hauteur.
- Le bord fin rejoint les mêmes sommets que le bord grossier. Les sommets intermédiaires se rapprochent progressivement du triangle de résolution inférieure. Un changement de maille lié à la vitesse ou à l’altitude conserve la même diagonale de triangulation.
- Le repère tangent se recentre au-delà de 65 536 m. La texture décorative proche et la distribution des petits objets peuvent changer lors d’un tel recentrage. Les altitudes et les coordonnées géographiques restent déterminées par le modèle partagé.
- À basse altitude, le raccord au globe commence à 65 km du point survolé et se termine vers 92 km. Sa distance augmente avec l’altitude. Entre 55 et 110 km au-dessus du sol, les maillages s’effacent progressivement devant le [globe et son atmosphère](../../app/game/spee/PlanetView.ts). Le globe prend alors seul le relais.

## Rendu et ressources

Le [matériau](../../app/game/spee/planetSoil.ts) partage une texture de bruit de 128 × 128 pixels entre le sol et l’eau. Les gradients animent les reflets. L’angle de la pente, les veines rocheuses et la granulométrie font varier la couleur des surfaces. Les cartes diurne, nocturne et des bassins sont empruntées à la vue globale. La scène conserve la propriété de ces trois textures.

Sous 20 m de hauteur, deux [lots d’instances](../../app/game/spee/planetCover.ts) portent le couvert bas et les pierres. Une texture monocanal de 256 × 256 pixels porte leurs ombres de contact. Le couvert décroît entre 11 et 19 m de la caméra avant le recentrage de la fenêtre. La mémoire des maillages est bornée à 18 niveaux réutilisables, de 0,5 à 65 536 m de pas.

## Vérification

```sh
node --experimental-strip-types tests/spee-planet-terrain.test.mjs
```

Les sept [tests](../../tests/spee-planet-terrain.test.mjs) vérifient la projection WGS84, l’appui par rayons verticaux, les arêtes opposées des triangles, la continuité d’un chenal plus étroit que la maille, les niveaux d’eau, l’absence d’instances flottantes et le cycle des ressources. Les positions contrôlées incluent les pôles, le méridien de changement de date, le Léman, le Titicaca, la Seine et des points de haute montagne. La tolérance verticale de 2,5 cm s’applique aux échantillons de marche de ce test.

Dix vues isolées du terrain de SPEE 7 ont été contrôlées sous Chromium avec SwiftShader. Dans SPEE 8, dix vues de la scène complète ont été vérifiées de la rive au survol du Léman à 65 km, avec des passages sur le Titicaca, le Nil, la Seine et la Tamise. Les vues horizontales de cette passe font 840 × 500 pixels et la vue verticale 400 × 720 pixels. Les deux formats simulent un rendu logiciel sur ordinateur. La suppression de la scène intégrée libère les sept textures créées pour la vue, dont les deux textures du sol. Le moteur conserve sa table interne de réflexion.

Les mesures suivantes concernent uniquement la mise à jour CPU du terrain de SPEE 8 sous Node, hors compilation des shaders, rendu, interface et autres systèmes. Chaque trajet comporte 120 positions espacées d’un trentième de seconde. La première construction de chaque trajet est exclue des percentiles. Le premier affichage à Monaco avec initialisation des indices géographiques a pris 779 ms. Les changements de région suivants ont coûté de 13 à 48 ms pendant cette mesure.

| Départ | Hauteur sol | Vitesse | Médiane | 95e centile |
|---|---:|---:|---:|---:|
| Monaco | 1,8 m | 4,2 m/s | 0,01 ms | 1,26 ms |
| Côte d’Azur | 240 m | 190 m/s | 1,48 ms | 2,24 ms |
| Sahara | 1 200 m | 850 m/s | 1,39 ms | 2,37 ms |
| Méridien 180° | 36 000 m | 7 300 m/s | 0,79 ms | 1,56 ms |
| Pôle Nord | 500 m | 130 m/s | 0,84 ms | 1,53 ms |
| Léman | 1,8 m | 4,2 m/s | < 0,01 ms | 0,82 ms |
| Seine | 370 m | 190 m/s | 1,68 ms | 2,73 ms |
| Titicaca | 3 500 m | 350 m/s | < 0,01 ms | 1,01 ms |
