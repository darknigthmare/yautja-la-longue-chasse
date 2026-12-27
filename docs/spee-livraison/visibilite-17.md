# SPEE 17 · Visibilité sur Terre

## Vérifier en vol

Active **Affichage et performances** puis **Compteur de performances**. Place-toi à pied face à un quartier ou une vallée. Immobilise la caméra quelques images. Sur un appareil compatible, la ligne **Hi-Z** indique combien de boîtes semblent cachées dans la profondeur, combien de rejets ont été confirmés et la mémoire estimée des textures de profondeur. Le temps GPU apparaît seulement si le navigateur fournit une mesure valide.

Fais demi-tour. Les résultats précédents sont écartés immédiatement. Les secteurs proches restent disponibles à 360°. La sélection par le champ de vision reste active pendant le mouvement. Les règles de chargement sont détaillées dans [Relief et visibilité](visibilite.md) et les contacts physiques dans [Du relevé terrestre au contact](terre-17.md).

## Ajustement du détail

| Pression | Portée des modèles détaillés | Préparation de géométries cachées par image |
| --- | ---: | ---: |
| Normale | 100 % | 512 Kio |
| Intermédiaire | 77 % | 256 Kio |
| Forte | 63 % | 128 Kio |

En **Adaptatif**, 15 images consécutives sous 32 images/s réduisent la portée d'un cran. Il faut 120 images consécutives au-dessus de 48 images/s pour remonter d'un cran. La transition est progressive. Les pas de temps nuls ou dépassant 250 ms sont ignorés. **Haute définition** et **Économie** fixent respectivement la cible normale et la cible réduite.

La portée agit sur les modèles de la faune, des arbres et des bâtiments. Pour le relief, la réduction entre progressivement en jeu de 35 à 135 m au-dessus du terrain. Le pas minimal de 50 cm reste disponible à pied et à l'atterrissage. La préparation ne concerne que les attributs de deux géométries cachées au maximum. Le détail visuel ne change ni les distances physiques ni les tests de collision.

## Ordre des contrôles

1. Le CPU écarte les boîtes hors du champ. L'occlusion différée concerne les boîtes fixes du relief et des quartiers, à 750 m ou moins au-dessus du sol. Elle exige une caméra, des coordonnées géographiques et une résolution stables.
2. Sur une surface WebGL 2 plein écran avec profondeur et pochoir 24/8, le moteur copie uniquement la profondeur de la scène terminée. Quatre passes conservent la profondeur la plus lointaine par blocs de 4, 16, 64 et 256 pixels de côté. Chaque bord incomplet est pris en compte. Un pixel ouvert préserve ainsi les trous du décor dans la pyramide.
3. Dès 32 boîtes admissibles, un shader teste les huit coins de 512 boîtes au maximum. Il ignore les intersections avec le plan proche et ajoute une marge de projection. Une seule lecture asynchrone d'au plus 2 Kio est en vol. Le moteur rejette les réponses de plus de douze images, d'une vue précédente ou d'une boîte remplacée.
4. La pyramide économise des requêtes sur les boîtes dégagées pendant 24 images. Pour masquer un objet, il faut une confirmation par `ANY_SAMPLES_PASSED_CONSERVATIVE` sur la profondeur d'origine. Cette précaution protège les ouvertures plus petites qu'un pixel avec l'anticrénelage multisample. Six requêtes au maximum partent par image, trois sous forte pression. La file contient au plus 18 requêtes. Le moteur consulte la disponibilité avant de lire une réponse. Une confirmation expire six images après son émission.
5. Le moteur espace les copies de 20 images, ou 48 quand le chronomètre GPU ou la cadence signale une surcharge. Les grandes textures sont libérées après 60 images sans copie ou à la fermeture de la vue.

La copie est désactivée au-delà de 2,4 millions de pixels et, sous forte pression, au-delà d'un million. Le moteur conserve alors les requêtes natives. Il fait de même si le format de profondeur est incompatible. Sans requêtes GPU, la sélection par le champ reste utilisable. Les niveaux de profondeur et leurs cibles de couleur à un canal utilisent environ 10,55 Mio en 1 920 × 1 080, hors allocations internes du pilote et petits tampons fixes. Les objets mobiles et le couvert conservent leurs propres sélections.

## Contrôles reproductibles

Depuis la racine du dépôt, avec Node 24 et Chromium local, adapter le chemin du navigateur.

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node --experimental-strip-types --test --test-isolation=none tests/spee-visibility*.test.mjs
node --experimental-strip-types scripts/qa-spee-visibility.mjs
node scripts/qa-spee-gpu.mjs
SPEE_TEST_WEBGPU=1 node scripts/qa-spee-gpu.mjs
SPEE_HIZ_BENCH=1 node scripts/qa-spee-hiz.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/spee-{planet-view,deployment-world,docking-world,world-trip}.test.mjs
```

Sous Chromium avec SwiftShader, le banc du mur fendu a soumis 93 boîtes pendant 52 images en 493 × 251. Le nombre de requêtes varie légèrement selon l'arrivée des réponses.

| Configuration | Requêtes natives | Maximum de boîtes cachées simultanément | Rejets cumulés |
| --- | ---: | ---: | ---: |
| Requêtes seules | 306 | 10 | 162 |
| Hi-Z sans anticrénelage | 184 | 10 | 456 |
| Hi-Z avec anticrénelage | 178 | 10 | 466 |

Les objets devant le mur et dans la fente restent visibles. Le test vérifie aussi le demi-tour, la focale, le déplacement d'une boîte, l'invalidation pendant la lecture, le redimensionnement et la libération des textures. La scène terrestre en 640 × 360 a soumis 75 boîtes près des Alpes, dont quatre candidates, avec 1 228 930 octets pour la copie et ses niveaux.

- Deux rotations de 360° à Monaco et en zone rurale n'ont nécessité aucune reconstruction de quartier ni nouvel échantillon de relief.
- Le banc séparé du champ de vision a sélectionné 500 000 sphères sur un million, sans écart entre CPU et WebGPU. Ce chiffre porte sur des volumes de test. Il ne mesure pas un million de modèles dessinés.
- En 1 920 × 1 080, la médiane de neuf retours asynchrones après préchauffage était de 89,1 ms avec copie, contre 29,6 ms pour la lecture témoin. Cette latence inclut la file du navigateur et l'ordonnancement sur une machine partagée en rendu logiciel. Le test évalue les rejets et la validité des réponses. Le coût GPU et le gain de cadence restent à mesurer sur les cartes physiques visées.
