# SPEE 14 · Relief et visibilité sur Terre

Dans **Affichage et performances**, active **Compteur de performances**. Avec le masque, le vol terrestre affiche la cadence, le mode de sélection du couvert et les tuiles de relief retenues. Fais demi-tour à altitude constante, puis monte au-dessus de la ville. La sélection suit la caméra. Le chargement dépend de la position et de la vitesse.

## Ce qui reste en mémoire

| Couche | Proximité et limites | Ce qui part au rendu |
| --- | --- | --- |
| Relief WGS84 | Anneaux de 41 × 41 sommets, à partir de 50 cm de pas au sol. Deux anneaux inactifs au plus pendant 45 images, avec priorité à l’atterrissage. | Chaque anneau est découpé en 16 tuiles. Les indices visibles forment une seule plage de rendu. |
| Quartiers OSM | Rayon de 1 370 à 3 800 m, prolongé de 240 à 2 200 m selon la vitesse. Limites de 90 cellules et 20 Mio d’attributs et indices. | Bâtiments et rues partagent une boîte par cellule après projection sur le relief. |
| Tuiles vectorielles | Jusqu’à neuf tuiles XYZ au niveau 14, deux lectures simultanées et trois anciennes tuiles décodées en réserve. | Une seule publication par image, suspendue à pied et en phase de pose. Une tuile en réserve ne participe plus aux collisions. |
| Végétation et galets | Disque de 24 m. Les transformations et couleurs complètes restent disponibles hors champ. | Trois lots d’instances. La disparition progressive du shader se termine à 19 m de la caméra. |
| Faune | Animaux jusqu’à 240 m et traces jusqu’à 18 m à pied. | Sélection avant animation détaillée. Les seuils de 24 et 48 m ont une hystérésis de 12 %. Le suivi écologique conserve ses propres données. |

La ville alloue au plus trois nouveaux groupes par image. Sa file donne la priorité aux cellules les plus proches. Le budget de travail est de 64 étapes et de 4 ms visées par image. Le relief prépare en avance les bandes de quatre cellules vers lesquelles le joueur se déplace. Cette préparation est limitée à 192 échantillons et vise 0,75 ms. Les échantillons indispensables à une arrivée ou un déplacement rapide restent prioritaires et peuvent dépasser ce temps.

Le rendu WebGL de Three.js peut également préparer les attributs de deux géométries cachées par image, dans la limite de 512 Kio. Les géométries sont partagées, le matériau de préparation reste invisible. Les indices sont liés lors du premier dessin. Les budgets indiqués excluent les textures, le coût des objets JavaScript et les allocations internes du pilote graphique.

## Sélection et invalidation

- Le relief tient compte des deux positions extrêmes de chaque sommet pendant le changement de niveau. En montée, le niveau fin reste disponible 12 % au-delà de la fin de la transition.
- Jusqu’à 750 m de hauteur, WebGL 2 interroge la profondeur après le rendu de la scène. Les boîtes statiques utilisent au plus six requêtes par image et dix-huit en attente. En altitude, les deux plages de profondeur du cockpit et du paysage gardent le test géométrique.
- Pour le couvert, WebGPU peut traiter les lots à partir de 512 sphères. Le calcul est asynchrone. Un résultat absent, périmé ou incompatible avec les nouveaux plans de caméra entraîne un test CPU immédiat. La capacité du module générique atteint 1 048 576 sphères. La parcelle terrestre dispose de 3 944 emplacements.
- Une excavation ou un changement de vol appelle `PlanetView.invalidateTerrain()`. Les échantillons anticipés, le couvert et les anciennes réponses d’occlusion sont invalidés. Les empreintes et les animaux utilisent le repère tangent local.

## Mesure reproductible

```sh
node --experimental-strip-types scripts/qa-spee-visibility.mjs
node --experimental-strip-types --test --test-isolation=none tests/spee-visibility.test.mjs tests/spee-planet-{city,terrain,fauna,vector,quays}.test.mjs
```

Le banc tourne de 1° par image pendant 360 images après préchauffage, avec un champ vertical de 64°, un écran 16/9 et une inclinaison de −0,18 radian. Les totaux ci-dessous proviennent de Node 24.19.0. Ils comparent les éléments éligibles à ceux soumis après la sélection CPU, avant les tests du pilote graphique.

| Scène | Éléments | Éligibles | Soumis | Écartés |
| --- | --- | ---: | ---: | ---: |
| Monaco, 80 m au-dessus du sol | Triangles du relief | 12 816 000 | 3 645 510 | 71,56 % |
| Monaco | Groupes OSM | 32 400 | 11 242 | 65,30 % |
| 46,41039° N, 6,53217° E, à pied | Triangles du relief | 12 816 000 | 4 988 940 | 61,07 % |
| Même emplacement | Touffes et galets | 372 240 | 67 086 | 81,98 % |

Les deux tours ont nécessité **zéro nouvel échantillon de relief et zéro reconstruction de quartier**. Les temps CPU médians mesurés étaient de 0,129 ms à Monaco et 0,056 ms à pied. Les 95ᵉ centiles étaient de 0,288 et 0,187 ms. Ils varient selon la machine. Le banc couvre la mise à jour des couches de relief, de couvert et de ville. Mesurer la cadence du jeu complet demande un essai graphique distinct, avec le chargement à froid, les requêtes de profondeur et les changements de direction en vol.

Les compteurs détaillés de `PlanetView.visibilityStats` distinguent les requêtes statiques (`gpu`), la sélection du couvert (`cover`), les anneaux et tuiles (`terrain`), la ville (`city`), la faune (`fauna`), les lectures vectorielles (`stream`) et les tests mobiles et transferts anticipés (`view`). Le champ `view.uploaded` compte les géométries dont Three.js a envoyé les positions après leur préparation hors champ.

## Requêtes en navigateur

Le script `scripts/qa-spee-gpu.mjs` présente un mur opaque, trois boîtes devant la caméra et une derrière. Il vérifie le retrait progressif de la boîte masquée, puis son rétablissement lors d’une translation, d’un retournement ou de la désactivation du test de profondeur. Le résultat d’une requête de profondeur n’est lu que lorsque WebGL le déclare disponible.

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node scripts/qa-spee-gpu.mjs
SPEE_TEST_WEBGPU=1 node scripts/qa-spee-gpu.mjs
```

Sur un lot synthétique de 1 000 000 de sphères éloignées des plans limites, le test CPU et le calcul WGSL retournent chacun les 500 000 éléments attendus, sans divergence. Un demi-tour et la modification des données invalident le résultat précédent. Près des plans limites, la marge du calcul asynchrone autorise quelques envois supplémentaires pour éviter les trous.

Dans cet environnement, Vulkan et WebGL utilisent SwiftShader. Ce contrôle vérifie la logique du programme et le chemin de secours. Il ne mesure ni le débit d’une carte physique ni le coût du dessin d’un million d’objets. Les sorties WebGPU sont des indicateurs de visibilité. La préparation des instances et le rendu restent assurés côté CPU et WebGL 2.
