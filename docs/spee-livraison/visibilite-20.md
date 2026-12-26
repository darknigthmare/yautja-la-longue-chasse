# SPEE 20 · Dessin indirect des surfaces et du ciel

## Observer le changement en vol

Dans **Affichage et performances**, ouvre le compteur. Sur Terre, à moins de 750 m du sol, garde quelques instants une vue fixe au-dessus d’une ville, d’une prairie ou d’un port. La section **Surfaces** indique le nombre d’instances préparées par famille, les imports, les lots hors budget et les limites de mémoire. À chaque changement de vue, le dessin direct prend le relais dès qu’un résultat peut être périmé. Essaie aussi la vision thermique et un changement de qualité.

La simulation, les collisions, la portée des capteurs et le chargement à 360° suivent leur propre cycle. Le moteur peut préparer des rues derrière le pilote même quand il ne les dessine pas. L’occlusion, le champ de vision et les niveaux de détail sélectionnent les candidats avant la passe indirecte.

| Famille | Dans la couche indirecte si disponible | Dessin WebGL conservé |
| --- | --- | --- |
| Bâtiments | Enveloppes urbaines lointaines opaques | Détails, matériaux complexes et intérieurs |
| Arbres | Lots lointains, teintes individuelles et vent | Branches et feuillages proches |
| Faune | Segments d’un groupe éloigné | Animaux proches, ombres et traces |
| Véhicules | Circulation simulée entre 45 et 360 m d’altitude relative | Voitures vues depuis la rue, feux et piétons |
| Quais | Couronnements de 25 à moins de 105 m d’altitude relative | Eau du bassin, vue rapprochée |
| Prairies | Touffes et fleurs quand aucune parcelle visible n’est à moins de 22 m | Insectes et parcelles proches |

## Du calcul à la composition

Pour chaque instance, le calcul WebGPU rejette les triangles entièrement hors du champ. Il écrit le nombre retenu et la liste compacte sur le GPU. Une commande `drawIndirect` produit la couleur et la profondeur empaquetée sur 24 bits. La précision des profondeurs lointaines est préservée. La valeur nulle marque le ciel.

Le jeu attend la fin de la soumission sans bloquer la boucle. Si le cadrage, les poses, la lumière et le budget correspondent toujours, il copie les deux plans dans un canevas hors écran. WebGL importe cet atlas via `ImageBitmap`, puis restitue la profondeur pour composer le sol, la coque et les objets proches. La texture importée peut servir plusieurs images. Le catalogue stellaire emploie le même chemin avec un seul plan.

Le code du jeu ne rapatrie plus les images de scène dans des tableaux JavaScript. Le pilote et le navigateur peuvent encore réaliser des copies internes. Un test de quatre octets, une fois par périphérique, vérifie l’ordre et la précision des canaux avant de masquer le moindre objet. Les lectures des compteurs et des images du banc de contrôle restent réservées aux essais.

## Limites de charge

Le moteur prépare au plus 4 096 sommets, 16 384 indices et 256 Kio de transferts de géométrie par mise à jour. La couche peut contenir 4 096 transformations, 175 000 sommets, 550 000 indices et 500 000 triangles avant rejet. Si une famille dépasse la place restante, le lot concerné continue sur WebGL. Les autres lots gardent leur accès à la passe indirecte.

Le plafond d’allocation de la couche vaut 128 Mio en haute qualité sans pression, 72 Mio en automatique, puis 36 ou 14 Mio sous pression. L’estimation compte les cibles de travail, la profondeur, une image de présentation, la texture WebGL et les tampons du calcul. Elle exclut les réserves internes du pilote et ne mesure pas la VRAM physique.

Le jeu garde le rendu natif en l’absence de WebGPU, sur les adaptateurs logiciels reconnus, si l’import échoue ou après une perte de périphérique. Le banc dédié peut employer SwiftShader avec un compositeur Vulkan compatible. Sur cette machine, le compositeur logiciel standard perd son contexte lors de la création d’une image partagée. Le jeu écarte donc cet adaptateur avant toute tentative de présentation.

## Reproduire les contrôles

Depuis le dépôt, avec Chromium et les dépendances du projet installés, choisir le chemin local du navigateur.

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node --experimental-strip-types --test --test-isolation=none tests/spee-visibility*.test.mjs tests/spee-planet-quays.test.mjs tests/spee-woodland.test.mjs tests/spee-planet-terrain.test.mjs tests/spee-planet-biosphere.test.mjs
SPEE_GPU=off node scripts/qa-spee-surface-gpu.mjs
SPEE_GPU=software SPEE_BENCH=smoke SPEE_SAMPLES=4 node scripts/qa-spee-surface-gpu.mjs
SPEE_GPU=software SPEE_SAMPLES=36 node scripts/qa-spee-surface-gpu.mjs
SPEE_GPU=software node scripts/qa-spee-indirect.mjs
```

Le [protocole de la bible](../spee/SPEE_Benchmark_Protocol_V120.md) fixe les profils de résolution et de durée. Sur un poste équipé, le banc suivant exige un adaptateur physique identifiable. Chaque profil comporte trois passages avec 30 s de chauffe et 120 s de mesure par passage. La caméra alterne entre immobilité et virage. Les intervalles d’affichage, le coût de soumission CPU, les appels WebGL, les p50, p95, p99 et les images de plus de 50 ms sont consignés. Ces scènes synthétiques isolent la passe de dessin. Les objectifs de cadence du jeu complet nécessitent en plus un parcours en situation réelle.

```sh
for profil in low standard high
do
  SPEE_GPU=physical SPEE_BENCH=full SPEE_PROFILE="$profil" node scripts/qa-spee-surface-gpu.mjs > "surface-$profil.json" || break
done
```

## Mesures locales

Les 56 tests ciblés passent. Le banc de rendu vérifie les six familles ensemble, un obstacle devant la couche et un autre derrière, les changements de caméra, de pose, de taille, de budget et la perte d’appareil. Le banc stellaire conserve 1 294 étoiles sur 8 874 dans la direction de contrôle.

À 389 × 192, la scène de 37 lots synthétiques compte 483 instances urbaines, 963 arbres et 131 segments animaux. Le calcul garde 12 624 triangles sur 18 924. Un dessin indirect et une composition remplacent ces 37 lots quand la couche est prête. Le pic estimé des tableaux de préparation passe de 1 039 040 à 350 912 octets. L’allocation graphique estimée passe de 2 476 080 à 2 593 584 octets. Ce compromis économise la place des deux images CPU tout en réservant une cible supplémentaire côté GPU.

L’ordinateur partagé ne fournit aucun adaptateur physique. Les mesures SwiftShader servent à contrôler le rendu. Elles ne permettent pas d’annoncer un gain de FPS sur carte graphique.

Sur deux scènes à silhouettes séparées, l’écart moyen absolu par canal entre le dessin direct et la composition vaut 0,10 sur 255 pour les trois premières familles et 1,28 pour les six familles réunies. Ces essais vérifient des primitives synthétiques à pose fixe.

Voici les temps en millisecondes du dernier passage sur la scène dense sous SwiftShader, après six passages de chauffe et sur 36 mesures. Le poste exécutait d’autres validations en parallèle.

| Mesure | p50 | p95 | p99 |
| --- | ---: | ---: | ---: |
| Achèvement de la file WebGPU et retour navigateur | 1 448,7 | 5 000,8 | 7 392,4 |
| Appel JavaScript de présentation de l’atlas | 0,4 | 4,6 | 46,5 |
| Première image composée, attente comprise | 1 451,0 | 5 020,6 | 7 416,7 |
| Dessin WebGL avec atlas déjà chargé | 0,2 | 3,9 | 13,6 |
| Dessin WebGL direct | 0,9 | 11,5 | 18,7 |

La première image inclut la file et le prochain créneau d’affichage. Les deux derniers temps isolent le dessin avec `gl.finish()`. Ces durées se recouvrent. Lors des trois essais courts de 1,2 s avec caméra mobile et pose animée, les 15 images mesurées ont toutes utilisé le dessin direct. Le résultat logiciel arrivait trop tard pour être réutilisé. Le jeu conserve donc WebGL par défaut sur cet adaptateur. Il reste à mesurer la proportion d’images composées en mouvement sur un GPU physique.
