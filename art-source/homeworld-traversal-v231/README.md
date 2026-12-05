# Monde natal — sprites de la Traversée libre V231

Ce dossier conserve la provenance des **22 sprites indépendants** du lot du
4 décembre 2026 : 12 reliefs et repères, 8 modules d’eau/végétation/sol et
2 silhouettes de transport. Les fichiers de jeu sont dans
`public/game/homeworld/traversal-v231/`, avec un PNG transparent par élément et
un WebP destiné au rendu. Les WebP ont un grand côté limité à 1 024 pixels.

## Inventaire et provenance

| Fichier | Contenu |
| --- | --- |
| `manifest-primary12.json` | Crevasse, crête, rocher côtier, arche, racines, arbre pilier, verre, évent, lave, obélisque, pont et rampe ; prompts, empreintes, dimensions, pivots et contrôles alpha. |
| `manifest-secondary8.json` | Méandre, gué, cascade, canopée, champignons, croûte de lave, talus et borne ; sources, prompts, versions de rendu et provenance. |
| `manifest-transport2.json` | Sand Skimmer et Kha’Rha ; références exactes du dépôt identifiées par leur blob Git, prompts d’adaptation zénithale et orientation de rendu. |
| `manifest-materials10.json` | Huit sols régionaux, eau et lave ; prompts réellement soumis, sources et empreintes des dix textures. |
| `catalogue.json` | Inventaire unifié des 32 images, tailles, formats, empreintes et contrôles sur les fichiers présents. |
| `qa-primary12.json` | Mesures de transparence, contenu visible et occupation des bords des 12 premiers sprites. |
| `review-sprites22.json` | Inspection technique des 22 WebP et observations de la planche d’ensemble. |
| `contact-sprites22.png` | Planche sur damier, créée à partir des 22 WebP réellement utilisés, avec noms français et identifiants. |
| `contact-primary12.png`, `contact-transport2.png` | Planches détaillées des deux lots correspondants. |

Les dossiers `sources/` et `originals/` conservent les PNG générés avant leur
encodage de rendu. Les deux fichiers `*-diagonal-study.png` sont les études
initiales du pont et de la rampe ; les versions retenues ont un axe nord–sud.
Ces études ne font pas partie des 22 sprites actifs.

Les images ont été produites avec l’outil intégré `image_gen`. La direction
artistique des environnements reprend les matériaux du monde natal déjà présents
dans le projet : basalte sombre, renforts de bronze anguleux et accents ambrés.
Les transports sont des adaptations des références existantes indiquées dans
leur manifeste. Les prompts soumis sont conservés sans les réécrire a posteriori.

## Utilisation dans le jeu

Le raccordement des URL et le rendu sont réalisés dans
`app/game/homeworldTraversalRendererV231.ts`. Les identifiants géographiques et
les règles de terrain appartiennent à
`app/game/systems/homeworldTerrainV231.ts` ; les pixels d’une image ne définissent
pas sa collision. Les PNG restent disponibles comme éléments indépendants pour
la production artistique, tandis que le jeu charge les WebP.

Le pont et la rampe utilisent un axe nord–sud de référence, puis sont placés
sur la géométrie des passages. Les décors verticaux conservent leur pivot au sol.
Le Sand Skimmer et le Kha’Rha sont vus du dessus, orientés vers le haut et centrés
sur le pivot `(0.5, 0.5)`. Pour une orientation du moteur dont zéro pointe à droite,
leur rotation est `heading + Math.PI / 2`.

Les deux transports sont **des silhouettes statiques sans cavalier**. Ce lot
n’ajoute pas de rig complet, de cycle de marche ou de planche d’animation.
Les modules de ruisseau, de fissure et de lave sont des décors superposables ;
leur répétition bord à bord n’est pas déclarée sans raccord visible. Les échelles
de la planche de contact servent à comparer les détails, pas les tailles du monde.

## Statuts et contrôles

- **Généré :** les 22 images existent, leurs originaux et leurs prompts sont conservés.
- **Intégré :** les URL WebP sont raccordées au renderer et aux identifiants de terrain ;
  les vérifications de parcours et de comportement restent décrites dans les preuves
  d’intégration de la modification applicative.
- **Contrôlé techniquement :** dimensions, transparence réelle, présence de pixels visibles,
  empreintes et inspection sur damier. L’alpha généré est conservé ; aucun fond n’a été
  remplacé par un détourage automatique inventé pour faire réussir les contrôles.
- **Revue artistique humaine :** non attestée par ce dossier. Le statut technique et une
  inspection de génération ne certifient pas une fidélité canonique 1:1.

L’inspection d’ensemble montre des silhouettes séparées et des matériaux cohérents.
Les marges de quelques détails fins sont étroites ; les images complètes et leurs
proportions doivent être conservées au chargement. Les effets de vapeur et d’eau sont
contenus dans les images statiques, même si le moteur ajoute ensuite ses propres effets.

## Complément de matières de sol

Le complément contient **10 textures opaques** : eau, lave, givre, basalte,
sol forestier, tourbe, sable vitrifié, sable côtier, sol soufré et pavement ancien.
Leur manifeste est `manifest-materials10.json` et leurs originaux sont dans
`materials/`. Elles sont distinctes des 22 sprites à alpha et leur planche est
`contact-materials10.png`. Le renderer les applique entières aux surfaces, avec
une origine fixe dans le monde, sans construire des motifs symétriques à partir
de recadrages des sprites de décor. Les prompts demandent un raccord bord à bord ;
une inspection visuelle ne constitue pas une garantie de raccord mathématiquement parfait.

L’inventaire public `public/game/homeworld/traversal-v231/manifest.json` et
`catalogue.json` sont reconstruits avec
`node tools/build-homeworld-traversal-art-v231.mjs`. Ce contrôle vérifie la présence
des 22 sprites et des 10 matériaux, leurs empreintes, les dimensions de rendu et
l’alpha des sprites indépendants.

Aucune archive ZIP duplicative n’est créée : les fichiers de travail et leurs manifestes
sont conservés directement avec les sources du projet.
