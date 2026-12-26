# SPEE 19 · Rendu indirect des surfaces terrestres

Dans **Affichage et performances**, active **Compteur de performances**. À moins de 750 m du sol, garde une vue fixe sur des bâtiments éloignés, des arbres ou un troupeau. La ligne **Surfaces** apparaît après la première commande indirecte ou un dépassement de budget. Elle indique le mode réellement utilisé, les dessins lancés, les images composées et les coûts mémoire estimés. Le compteur de faune compte les segments des corps, plusieurs par animal.

## Objets concernés

La sélection des lots se fait après les contrôles de visibilité de la scène. Les rayons de chargement, les collisions, les changements de détail, les mouvements des animaux et les contrôles d’occlusion restent indépendants de cette passe. Le [ciel](visibilite-18.md) garde son propre budget.

| Source en jeu | Admissible en WebGPU | Conservé en WebGL |
| --- | --- | --- |
| Bâti OSM | Coques opaques du niveau lointain, couleurs par sommet | Intérieurs, détails, textures complexes |
| Végétation terrestre | Lots d’arbres lointains, teintes individuelles et vent | Branches et matériaux proches |
| Faune terrestre | Segments visibles des animaux lorsque tout le groupe est éloigné | Groupe avec animal proche, traces et effets |

La projection, les matrices et les teintes des instances sont actualisées sans reconstruire la géométrie à chaque animation. Un groupe de 64 threads WebGPU parcourt les triangles de chaque instance. Il écarte les triangles entièrement au-delà d’un même plan du champ de vision. Les autres sont compactés dans un tampon GPU. Le compteur atomique alimente directement `drawIndirect` avec trois sommets par triangle retenu. La profondeur départage ensuite les surfaces. Seul le banc de contrôle lit la commande sur le CPU.

La scène finale utilise WebGL 2. Couleur et profondeur passent par une copie asynchrone en mémoire centrale, puis par deux textures WebGL. Un écran de composition rétablit la profondeur avec `gl_FragDepth`, applique la brume et respecte les occultations du terrain et des objets proches. La couche opaque utilise un éclairage diffus, sans anticrénelage multisample. Le grain des matériaux lointains peut différer.

## Garde-fous

- Une seule copie en vol. Quand la caméra change, que la pose a expiré ou que la couche est en préparation, la vue WebGL reste disponible. Seuls les objets effectivement remplacés sont masqués pendant le rendu. Leurs états sont restaurés même en cas d’exception.
- En cas de retour trop tardif d’une pose animée, les lots dynamiques restent sur WebGL pendant 120 mises à jour. Le bâti peut continuer seul. Les allocations sont libérées après plus de 60 images sans utilisation.
- La vision thermique, le rendu en deux plages de profondeur au-dessus de 750 m, la profondeur logarithmique ou inversée, un appareil perdu ou WebGPU absent laissent la scène sur WebGL.
- Préparation limitée à 4 096 sommets par mise à jour. Plafonds de 4 096 transformations, 175 000 sommets, 550 000 indices et 500 000 triangles avant rejet. Le dépassement d’un plafond renvoie le lot complet vers WebGL.
- Budget graphique de 72, 36 ou 14 Mio selon la pression. Il couvre les attributs, les indices, les transformations, la liste compactée, les commandes, les cibles de couleur et de profondeur, le tampon de transfert et les textures WebGL. L’estimation RAM comprend la préparation et les copies alignées sur 256 octets. Ces valeurs excluent le reste de la scène et les allocations internes du pilote. À 3 840 × 2 160, les surfaces seules dépassent le budget maximal.

## Reproduire les essais

```sh
export SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium
node --experimental-strip-types --test --test-isolation=none tests/spee-visibility*.test.mjs tests/spee-woodland.test.mjs tests/spee-planet-terrain.test.mjs
SPEE_GPU=off node scripts/qa-spee-surface-gpu.mjs
SPEE_GPU=software node scripts/qa-spee-surface-gpu.mjs
SPEE_GPU=physical node scripts/qa-spee-surface-gpu.mjs
```

Le banc Chromium vérifie la commande, les couleurs des trois familles, un obstacle WebGL devant la couche et un autre derrière, la restauration après mouvement, le budget et la perte d’appareil. Il effectue six passages de chauffe puis 36 mesures par défaut. `SPEE_SAMPLES` accepte de 4 à 120 mesures. Le mode physique refuse les pilotes logiciels ou non identifiables pour les deux API.

Les 36 tests ciblés passent. Le mode sans WebGPU conserve le dessin natif. Avec SwiftShader, à 389 × 192, la première scène synthétique a rendu 72 triangles sur 108. L’écart absolu moyen entre les images est de 0,10 sur 255 par canal. Un essai complémentaire à partir des maillages générés par les modules du jeu a donné une commande `[3, 1540, 0, 0]` pour un lot urbain, un arbre et 21 segments de cervidé.

La scène dense utilise 37 lots de boîtes synthétiques, soit 483 instances urbaines, 963 arbres et 131 segments. Le GPU a produit `[3, 12624, 0, 0]` pour 18 924 triangles candidats. Un dessin indirect et une composition remplacent les 37 lots. Deux obstacles WebGL restent indépendants. La passe estime 2 476 080 octets graphiques et 1 039 040 octets en RAM.

| SwiftShader, machine partagée | Médiane sur 36 essais | 95e centile | Médiane sur 8 essais de contrôle | 95e centile |
| --- | ---: | ---: | ---: | ---: |
| Attente couleur et profondeur | 1 339,2 ms | 2 970,6 ms | 3 592,1 ms | 5 481,8 ms |
| Dessin WebGL avec couche déjà prête | 0,2 ms | 5,3 ms | 4,0 ms | 17,4 ms |
| Dessin WebGL direct | 0,7 ms | 9,2 ms | 1,3 ms | 4,3 ms |

Les deux lignes de dessin chronomètrent le rendu et `gl.finish()` hors préparation et transfert. Le délai de retour comprend le calcul, le dessin indirect, la copie et l’ordonnancement du navigateur. Sur cette machine le retour logiciel est trop lent pour suivre une action continue. Le mode physique s’est arrêté avec `WebGPU unavailable`. La cadence en jeu et le bénéfice éventuel restent à mesurer sur une carte physique.
