# SPEE · Rivages et aspect du sol

La [surface](../../app/game/spee/planetSurface.ts) répond à trois questions. Peut-on marcher à cet endroit ? À quelle altitude se tiennent les pieds ? Quel aspect donner au sol ? Le [rendu](rendu-planete.md), le [vol](vol-planete.md) et le [plan de vol](geodesie-planete.md) utilisent ces réponses.

## Distinguer une rive du niveau de la mer

Dans SPEE 8, `surfacePoint` renvoie séparément l’altitude en mètres, la présence d’eau et la distance signée à la rive dans la bande proche. La distance sature au-delà. Une hauteur positive peut donc correspondre à un lac. Les systèmes de marche, de pose et de retour consultent le drapeau `wet`. L’eau de l’océan reste à zéro dans le jeu.

Le fond géographique suit les [terres Natural Earth au 1:10 000 000](cote-planete.md). Le calcul ignore les fermetures artificielles au méridien de 180°. La distance aux segments proches sert à abaisser la côte sur environ 6 km. La version antérieure au 1:50 000 000 est conservée pour la lecture des sauvegardes.

Les [plans d’eau intérieurs](hydrographie.md) sont prioritaires sur le masque marin, notamment en Caspienne. Ailleurs sur terre, les [axes fluviaux](fleuves-planete.md) creusent des lits à largeur indicative. L’influence des deux berges se combine à l’approche d’un lac. Les axes et les polygones de rive ont été simplifiés séparément dans les données sources.

Dans les six secteurs portuaires fournis, les [polygones d’eau OSM](../../app/game/spee/planetBanks.ts) prennent le relais avec leurs trous et les avancées des quais. Le passage se fait sur les 0,0004° extérieurs de chaque emprise. Une petite terre absente du fond global peut alors apparaître près du niveau de l’eau. Un quai peut se retrouver à une dizaine de centimètres au-dessus de la mer. Les données de ces ports sont historiques. Les fichiers installés par le joueur et les immeubles des missions ne sont pas projetés sur le globe du vol libre.

© OpenStreetMap contributors · [ODbL 1.0](https://www.openstreetmap.org/copyright). Les fichiers utilisés, leurs dates et les crédits figurent dans les sources du jeu. Natural Earth diffuse ses [données dans le domaine public](https://www.naturalearthdata.com/about/terms-of-use/).

## Donner un aspect à la surface

Le [prétraitement](../../scripts/spee-planet-cover.mjs) vérifie l’empreinte de Blue Marble Next Generation de mai 2004, NASA Earth Observatory, distribuée par NASA Web WorldWind. Il classe les couleurs réduites au quart de degré en quatre groupes, neutre, vert sombre, ocre et blanc. Deux bits par cellule occupent 259 200 octets avant encodage en base64. Les seuils de latitude et d’altitude permettent ensuite de sélectionner l’un des sept aspects disponibles, dont l’océan. Un nuage, la saison choisie ou un versant sombre peuvent fausser cette estimation. Une prairie au-dessus d’une ville décrit la matière du sol du jeu.

Sur le fond mondial, la hauteur brute est relevée à 3 m minimum avant les effets de rive. Deux champs déterministes en trois dimensions apportent ensemble au plus 9,2 m de détail, atténué à basse altitude. Le calcul part de la normale au globe, commune aux deux côtés de la ligne de date. Un dernier décalage de 10 cm garde les surfaces jouables au-dessus du zéro. Les dépressions continentales sous le niveau marin sont donc surélevées. Le jeu ne corrige pas localement l’écart entre géoïde et ellipsoïde.

## Insérer une équipe au point de survol

Le [sélecteur de mission](../../app/game/spee/places.ts) garde les identifiants GPS historiques et ceux de la version 7, terminés par `~7`. Les nouveaux points du vol libre hors OSM prennent le suffixe `~8`. L’atlas direct choisit aussi ce terrain si possible. Un ancien point GPS terrestre situé trop près de la berge reste accessible par la sélection classique. Dans ce cas, l’interface indique que le terrain est simulé. Un nouveau point dans l’eau est refusé.

Le [modèle local](../../app/game/spee/elevation.ts) échantillonne la surface de vol dans le repère tangent. Les [grilles natives ou HGT](dem-planete.md) précisent le sol et le lit du cours d’eau là où les données sont disponibles. Les régions OSM gardent leurs propres règles. Le plan de mer a un fond de collision simplifié à −2 m, distinct de la bathymétrie.

Le passage en mission planétaire demande au moins 65 m de recul selon le modèle de rive. La clairière de la [mission locale](../../app/game/spee/terrainModel.ts) finit sa transition vers le relief entre 57 et 65 m au plus tard. Le lac conserve sa cote. Le maillage rapproche les berges visuelles de l’eau, avec des écarts possibles à l’échelle d’un triangle. La marche, la pose, le treuil et la végétation vérifient directement le masque d’eau. Les [scénarios de rive](../../tests/spee-hydro-mission.test.mjs) couvrent le Léman et la Seine.

## Contrôles reproductibles

Depuis la racine du projet, avec Node.js 24, les dépendances installées et Python 3, vérifie les échantillons de surface et le [catalogue des lacs](lacs-planete.md). Ces commandes fonctionnent hors connexion.

```sh
node scripts/spee-planet-cover.mjs --check
python3 scripts/spee-planet-lakes.py --check
node --experimental-strip-types --test --test-concurrency=1 tests/spee-planet-surface.test.mjs tests/spee-planet-shore.test.mjs tests/spee-planet-water.test.mjs tests/spee-planet-rivers.test.mjs tests/spee-planet-dem.test.mjs
node --experimental-strip-types scripts/spee-planet-profile.mjs > profils.html
node --experimental-strip-types scripts/qa-spee-planet-world.mjs SPEE-Carte.html
```

La [coupe interactive](../../scripts/spee-planet-profile.mjs) suit cinq grands itinéraires géodésiques par intervalles de 8 km au plus, puis deux traversées du Léman et du Titicaca en 400 intervalles chacune. Le trait gris montre la grille NOAA, fonds marins compris. Les couleurs indiquent le sol, l’océan ou une eau intérieure. Les hauteurs sont arrondies au mètre, avec un minimum affiché de 1 m sur terre et de 0,1 m pour l’eau intérieure. Un cours d’eau étroit peut passer entre deux sondes.

## Explorer la Terre hors connexion

Ouvre `SPEE-Carte.html` dans un navigateur récent compatible avec `DecompressionStream`. Le fichier contient les cartes, les données régionales et le calcul du jeu. Il n’appelle aucun service de tuiles. **Mesures, sources et licences** réunit les crédits et les effectifs du contrôle.

- **Hydrographie** montre les lacs en bleu, les réservoirs en orange et les axes fluviaux en turquoise. Le tracé est épaissi pour rester visible à petite échelle. Quand une touche proche d’un tracé déplace le repère sur l’eau, un message signale cet ajustement.
- **Milieux** affiche les catégories du jeu. **Relief et fonds marins** montre la grille NOAA historique. Change de couche sans déplacer le repère pour comparer les deux lectures. À Vaduz et sur la Riviera, la fiche précise aussi la hauteur et le pas de la grille régionale lorsqu’elle est disponible.
- Clique ou touche la carte. Les touches **+** et **−** centrent le zoom sur le repère. Fais glisser la carte agrandie, puis relâche pour recalculer la vue. Les flèches déplacent le repère de 0,25° divisé par le facteur de zoom. **Maj** multiplie le pas par dix. **Monde** ou la touche **Début** rétablit la vue d’ensemble.
- Choisis **Explorer les eaux** pour accéder à 1 116 lacs, 230 réservoirs et 1 063 repères fluviaux vérifiés dans l’eau. Les huit raccourcis donnent des exemples. Pour viser un point précis, saisis sa latitude et sa longitude en degrés décimaux puis sélectionne **Rejoindre**. Dans le jeu, la touche **P** ouvre le plan de vol où reporter les coordonnées.

La vue mondiale reprend une grille de 1 440 × 720 cases. Chaque agrandissement recalcule 540 × 270 sondes. La fiche du repère interroge directement `surfacePoint` aux coordonnées choisies. L’étiquette d’eau dépend de `wet`, y compris quand une rive sèche porte le nom d’un lac voisin. Le zoom maximal ×4 096 agrandit les géométries disponibles. Les détails d’une mare absente de Natural Earth restent inconnus.

### Parcours de vérification

| Action | Résultat attendu |
| --- | --- |
| Choisir **Léman**, puis changer de couche | Lac à 372 m. Le relief NOAA diffère de la surface de jeu. |
| Choisir **Nasser**, puis **Amazone** | Réservoir à 183 m, puis cours d’eau de largeur simulée 600 m. |
| Rejoindre 31.5°, 35.5° | Mer Morte à 0,1 m dans le jeu, cote historique −422 m. |
| Rejoindre 45.021511°, 50.2961448° | Terre émergée sur une île de la Caspienne. |
| Choisir **Lac · 60.55°, -121.05°** | Petit plan d’eau canadien à niveau estimé, zoom ×4 096. |
| Rejoindre 47.140129°, 9.520185°, puis 43.735143°, 7.422074° | Grilles Copernicus GLO-30 et SRTM3 aux pas respectifs de 31 et 93 m. |

### Vérifier toute la couverture

Avant d’écrire le HTML, le [programme de contrôle](../../scripts/qa-spee-planet-world.mjs) vérifie la catégorie du point, les bornes des hauteurs, la présence d’eau et le signe de la distance à la rive au centre de 1 036 800 cases. Il compare les deux bords du méridien de 180° sur 720 latitudes et contrôle chaque pôle sur 1 440 longitudes. Il vérifie aussi le nombre de segments de rivière et les repères aquatiques du menu.

La version 8 a donné les effectifs suivants.

| Milieu | Sondes | Milieu | Sondes |
| --- | ---: | --- | ---: |
| Océan | 693 175 | Lac | 2 832 |
| Glaces | 148 177 | Réservoir | 380 |
| Montagne | 10 566 | Cours d’eau | 135 |
| Désert | 44 806 | Prairie | 76 053 |
| Forêt | 59 706 | Zone humide | 970 |

Ces effectifs dépendent de la projection. Une cellule proche du pôle couvre une aire plus faible qu’une cellule équatoriale. Pour calculer une fraction de la surface terrestre, il faudrait pondérer chaque ligne par sa superficie sur l’ellipsoïde. Les seuls 135 centres de cases situés dans un cours d’eau illustrent l’intérêt de superposer les axes fluviaux à la grille.
