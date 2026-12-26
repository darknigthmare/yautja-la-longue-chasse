# SPEE 18 · Anticipation du relief et ciel WebGPU

## En jeu

Active **Affichage et performances** puis **Compteur de performances**. Pendant une descente terrestre, la ligne **Anticipation** indique les points en réserve, ceux réutilisés sur cette image et le délai prévu avant l’apparition d’un niveau plus fin. Les deux jauges du relief distinguent les données en mémoire centrale et les tampons graphiques.

De nuit ou en orbite terrestre, maintiens la vue vers le ciel. La ligne **Étoiles** indique le passage à **WebGPU indirect** sur les configurations compatibles. Au demi-tour, le catalogue WebGL reprend immédiatement le dessin. Les autres couches conservent leurs contrôles de [visibilité et d’occlusion](visibilite-17.md).

## Préparation du relief

Le moteur projette la vitesse et la route au sol dans le repère local WGS84 des anneaux déjà en mémoire. La direction de la caméra n’intervient pas. Il calcule la première limite de grille qui sera franchie dans les 2,5 prochaines secondes. Une seule bande est préparée, sauf si les deux axes défilent pendant la même image. Les niveaux les plus urgents passent en premier.

En descente, le moteur cherche aussi à quel instant le relief aura besoin du niveau plus fin, jusqu’à trois secondes à l’avance. Il tient compte de la vitesse verticale, de la vitesse au sol et du réglage de détail. Il prépare par tranches les points du futur carré de 41 × 41 sommets. Une arrivée décalée, un virage ou un changement d’origine ne peuvent réutiliser que des points du bon repère et des bonnes coordonnées.

| Pression | RAM des anneaux | VRAM des anneaux | Points préparés au maximum par image | Temps visé |
| --- | ---: | ---: | ---: | ---: |
| Normale | 4,5 Mio | 3,5 Mio | 192 | 0,75 ms |
| Intermédiaire | 4 Mio | 3,15 Mio | 128 | 0,50 ms |
| Forte | 3,5 Mio | 2,8 Mio | 64 | 0,25 ms |

Le temps est vérifié tous les huit points. Si le navigateur annonce au plus 4 Gio de mémoire, la préparation applique au minimum le niveau intermédiaire. Les anneaux actifs gardent la priorité. Le moteur conserve au plus deux anneaux inactifs et libère d’abord les réserves inutiles. Un anneau comprend 213 224 octets de tableaux CPU et 194 024 octets d’attributs et indices destinés au GPU. Chaque point anticipé ajoute une estimation de 256 octets en RAM. Ces jauges couvrent le relief et excluent les autres objets de la scène et les allocations internes du pilote.

## Rendu indirect du catalogue

Sur une vue stable, un calcul WebGPU transforme les directions des 8 874 étoiles du catalogue. Il tient compte de la projection, du limbe de l’ellipsoïde, du Soleil, de la Lune et de l’exposition. Les étoiles retenues sont compactées sur le GPU. Un compteur atomique fournit directement le nombre d’instances à `drawIndirect`. Chaque étoile occupe un quadrilatère de six sommets.

La composition finale de la scène reste en WebGL 2. Seule la couche de couleur terminée transite par un tampon asynchrone, avec une seule opération en cours. Les arguments du dessin et les positions restent sur le GPU. L’image est réutilisée tant que les transformations, l’exposition et la taille de l’écran restent compatibles. Pendant les mouvements, les calculs en attente, en cas de perte du périphérique ou si WebGPU est absent, le moteur utilise les points WebGL.

Le budget propre au ciel est de 26 Mio, ramené à 6 Mio sous pression. Il couvre les tampons et la couleur WebGPU ainsi que la texture WebGL. Une copie RGBA réside aussi en RAM, avec des lignes alignées sur 256 octets. Les grandes surfaces sont libérées après plus de 60 images sans utilisation. Le coût du transfert entre les deux API reste à profiler sur les cartes visées.

## Contrôles et mesures

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node --experimental-strip-types --test --test-isolation=none tests/spee-visibility*.test.mjs tests/spee-planet-terrain.test.mjs
node --experimental-strip-types scripts/qa-spee-relief-prefetch.mjs
SPEE_GPU=off node scripts/qa-spee-indirect.mjs
SPEE_GPU=software node scripts/qa-spee-indirect.mjs
SPEE_TEST_WEBGPU=1 node --experimental-strip-types --test tests/spee-planet-view.test.mjs
```

Le banc du relief descend de 180 m à 0 m en neuf secondes, à 6 m/s vers l’est, avec rotation de la caméra. Sur 540 images après initialisation, les compteurs ont donné les résultats suivants.

| Mode | Points récupérés en réserve | Points calculés à l’apparition | Pic RAM estimé | Pic VRAM estimé |
| --- | ---: | ---: | ---: | ---: |
| Haute définition | 8 569 | 0 | 3 796 632 octets | 2 910 360 octets |
| Économie | 9 259 | 7 | 3 669 912 octets | 2 910 360 octets |

Les mesures dépendent de la route et du temps disponible. Le travail de calcul est réparti avant l’arrivée. Ces chiffres ne mesurent pas la cadence du jeu.

Sous Chromium avec SwiftShader, le banc du ciel en 512 × 256 a lu dans le tampon indirect les quatre valeurs `[6, 1294, 0, 0]` sur le catalogue et `[6, 1, 0, 0]` sur trois sondes dont une visible. Seul le banc lit ce tampon. Dans le cockpit de la scène terrestre en 640 × 360, les captures WebGL et WebGPU à pose fixe présentent un écart moyen inférieur à 0,016 sur 255 par canal. Le demi-tour réactive les points WebGL.

### Banc sur carte physique

```sh
SPEE_GPU=physical node scripts/qa-spee-indirect.mjs
```

Ce mode refuse le rendu logiciel ou un adaptateur impossible à identifier. Le rapport donne l’adaptateur, les arguments du dessin, les pixels éclairés, les tailles des tampons et les latences médiane et au 95e centile sur 36 changements de vue après préchauffage. Ces latences comprennent l’attente de la couleur et l’ordonnancement du navigateur. La machine de contrôle ne propose aucun adaptateur matériel. Elle renvoie `WebGPU unavailable` sur ce mode. Les mesures physiques et le gain éventuel de cadence restent à établir.
