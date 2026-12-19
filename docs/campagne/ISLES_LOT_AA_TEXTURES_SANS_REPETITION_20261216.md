# The Isles — lot AA : sol sans répétition visible (16 décembre 2026)

Story : `ISLES-LOT-AA`. Branche `claude/isles-lot-aa-textures-sans-repetition-1216` (depuis `codex/retour-du-chasseur-20261215`).

Demande : éviter la répétition visible des textures « comme dans les jeux vidéo modernes, avec un système pour éviter la
répétitivité des textures (terrain par exemple) », avec des textures générées par l’API OpenAI si besoin.

Décisions de l’utilisateur :
- qualité `high` par défaut partout, qui reste réglable dans le JSON ;
- adoucir avec un bruit à grande échelle les bords nets des couleurs par tuile (Tallgrass) ;
- générer aussi une texture de détail par finition (herbe, route, roche, sable, vase).

## 1. Audit (avant)

Captures : `production/qa/evidence/isles-lot-aa-20261216/avant-*` et `audit-avant.json`.

- Le terrain est un `MeshLambertMaterial` à couleurs par sommet (`islesSceneV1.ts`, matériau `terrain`). Il n’a aucune texture
  d’albédo. Le détail est calculé dans le shader (`islesFpsSurfaceV1.ts`, `onBeforeCompile`).
- **Vue d’ensemble (isométrique)** : le détail est uniquement arithmétique (`islesGroundOverview`), sans texture, donc sans
  répétition. Le lot AA n’y touche pas.
- **Vue à hauteur d’yeux** :
  - le relief du sol lit `surface.png` en `MirroredRepeatWrapping` à `p * 0.19`, soit un motif en miroir qui revient tous les
    10,5 m environ (diagonales visibles à Redmesa, 1S.1) ;
  - chaque tuile a sa couleur, et la lisière herbe/piste suit les bords des tuiles (carrés nets à Tallgrass, 14.1).

## 2. Système

Les réglages sont dans `app/game/data/islesAntiTilingV1.json`. Le code et le GLSL sont dans
`app/game/isles/islesAntiTilingV1.ts`, et le branchement dans `app/game/isles/islesFpsSurfaceV1.ts`.

| Couche | Rôle | Réglages |
|---|---|---|
| Échantillonnage stochastique | `high` : pavage hexagonal à la Heitz & Neyret (forme pratique de Mikkelsen). Trois lectures, chaque sommet de l’hexagone a son décalage et l’une des 8 symétries du carré, avec un mélange barycentrique accentué et une variance conservée. `low` : deux lectures mélangées le long d’un index de bruit basse fréquence (technique 3 de Quilez). `off` : l’ancienne lecture unique, à l’identique. | `hex.cellsPerRepeat`, `hex.blendExponent`, `hex.rotate`, `grit.scale` |
| Variation macro | Bruit de valeur en coordonnées monde (46 m, puis 11 m) sur l’albédo, plus fort au loin, là où le détail s’efface. | `macro.*` |
| Détail par finition | Albédo GPT Image (herbe 1, route 2, roche 6, sable 7, vase 8) en rapport à sa couleur moyenne : la teinte de la tuile reste, la texture ajoute brins, grains et fissures. Il s’applique de près (fondu entre `distance.near` et `distance.far`), et à la roche verticale (falaises) par la projection plane existante. | `detail.finishes.*`, `distance.*` |
| Lisière adoucie | La limite herbe/piste serpente (bruit de 3 m, ±`verge.wanderMeters`) et s’élargit (`verge.softness`) au lieu de suivre le bord des tuiles. | `verge.*` |

Choix techniques :
- Les cinq détails sont regroupés dans **une seule texture tableau** (`DataArrayTexture`, 512² × 5). Le shader n’a ainsi qu’un
  chemin, quelle que soit la finition. Une chaîne de cinq `sampler2D` faisait exécuter toutes les branches.
- Les détails se chargent **à la demande**, au premier passage en vue à hauteur d’yeux. Une image manquante ou en échec laisse
  sa couche éteinte, et la finition garde l’aspect d’avant.
- Le hachage n’utilise pas de sinus (Hoskins), et les rotations sont les symétries du carré : il n’y a pas de trigonométrie par
  pixel.
- Les dérivées sont implicites (`texture`, pas `textureGrad`). Le décalage est constant à l’intérieur de l’échantillon d’un
  sommet, donc le niveau de mip est juste, sauf sur des lignes d’un pixel le long des arêtes des triangles, où ce sommet ne pèse
  presque rien. Dans la recette, `textureGrad` triplait le coût.
- Le terrain est un matériau Lambert, sans canal de rugosité. Seul l’albédo varie, et la rugosité n’est pas modulée.
- Au-delà de `distance.far`, le relief en `high` passe à l’échantillonneur à deux lectures.

Lectures de texture par fragment du sol (plaque de relief + détail ; les lectures de bruit existantes ne changent pas) :
- `off` : 1 ;
- `low` : 4 ;
- `high` : 6 de près, 2 au-delà de `distance.far`.

L’anti-répétition n’ajoute aucun appel de dessin. La mémoire GPU augmente d’environ 7 Mo (texture tableau 512² × 5 × 4 octets
avec mips), et les fichiers pèsent 474 Ko.

## 3. Textures générées

- Script : `scripts/generate-isles-terrain-detail-v1.mjs`. Il réutilise les champs de requête et le registre de
  `scripts/generate-menu-backgrounds-v2.mjs`.
- Modèle : `gpt-image-2.6-flare`, en 1024², qualité `medium`.
- Traitement : réduction à 512², raccord des bords par mélange avec la copie décalée d’une demi-taille (`makeTileableV1`), puis
  WebP q80.
- Fichiers : `public/game/assets/isles/terrain-detail-v1/{grass,road,rock,sand,mud}.webp`, de 81 à 121 Ko.
- Provenance (invite, modèle, date, empreintes de la source et du fichier) : `art-source/isles-terrain-detail-v1/provenance.json`.
- Les PNG sources ne sont pas conservés (place disque).
- Contenu original, sans texte ni logo.

## 4. Vérifications

- **Sources** : `eslint --max-warnings=0` sur les fichiers modifiés ; `tsc --noEmit` filtré sur `isles`, sans erreur.
- **Tests unitaires** :
  - `tests/isles-anti-tiling-v1.test.mjs` : réglages, refus des réglages fautifs, niveaux, emplacements, uniformes, grille
    hexagonale (poids ≥ 0, somme 1, continuité), mélange accentué, uniformes déclarés dans le GLSL ;
  - `tests/isles-terrain-detail-v1.test.mjs` : invites, raccord, taille des fichiers, provenance ;
  - avec `isles-lot-t-decors-v1`, tout est vert.
- **Navigateur** : `node scripts/qa-isles-lot-aa-20261216.mjs [zones]`. Aux lieux 1S.1, 2.1, 4.1 et 14.1 :
  - la vue isométrique ;
  - la vue à hauteur d’yeux, regard vers le sol puis vers l’horizon, avec la même caméra en `off` (`avant-*`), `low`
    (`apres-low-*`) et `high` (`apres-*`) ;
  - rapports : `verification-recette-*.json`.

Intervalles d’image moyens / p95 en ms (SwiftShader, rendu logiciel sans GPU, **indicatifs seulement**, à comparer entre eux) :

| Lieu | sol off | sol low | sol high | horizon off | horizon high |
|---|---|---|---|---|---|
| 1S.1 Redmesa | 194 / 217 | 253 / 283 | 315 / 383 | 119 / 183 | 247 / 317 |
| 2.1 Hollowpine | 194 / 300 | 258 / 300 | 242 / 350 | 159 / 300 | 242 / 317 |
| 4.1 Calder | 205 / 433 | 253 / 467 | 229 / 483 | 181 / 400 | 199 / 400 |
| 14.1 Tallgrass | 208 / 233 | 255 / 317 | 255 / 317 | 214 / 250 | 245 / 300 |

**Réduction du coût (LOD, commit bb57fcf4).** Le jeu construit la grille hexagonale une seule fois, et le grain comme le détail
s’en servent. Il ne lit plus un échantillon dont le poids passe sous un seuil qui grandit avec la distance (`lod.cutNear` → `lod.cutFar`,
de `lod.nearMeters` à `lod.farMeters`). Les lectures passent par `textureLod`, et le détail n’est plus lu là où son poids est nul.
Mesure : Redmesa 1S.1 en 960×540, médiane de trois alternances off/high, fenêtres de 4 s. Rapports :
`perf-lod-avant-1S.1.json` et `perf-lod-apres-1S.1.json`.

| Vue | off | high | surcoût |
|---|---|---|---|
| Sol, avant | 161,5 | 266,7 | +65 % |
| Sol, après | 211,7 | 284,4 | **+34 %** |
| Horizon, avant | 112,5 | 107,0 | aucun |
| Horizon, après | 115,3 | 108,6 | aucun |

Dans cette mesure, la vue horizon ne montre aucun surcoût, ni avant ni après. Le +108 % du premier tableau ne se reproduit pas.
Le temps `off` varie d’environ 50 ms d’un passage à l’autre : seul le rapport high/off d’un même passage a un sens.

En rendu logiciel, chaque lecture de texture se paie sur le processeur. Un GPU réel absorbe bien mieux six lectures filtrées : il
faut mesurer sur matériel cible avant de conclure. Si le coût dépasse le budget, passer `quality` à `low`, ou réduire la distance
de détail (`distance.far`).

- **Revue artistique** (lecture des captures, sans validation de la direction artistique) :
  - Tallgrass : les carrés nets et le motif en miroir disparaissent sous l’herbe de détail ;
  - Redmesa : les diagonales en miroir ne se voient plus ;
  - Calder : la capture du sol est prise au pied d’un mur, en combat. Elle ne juge pas la chaussée, et le chasseur tombe pendant
    la vue horizon (indiqué dans le rapport).

## 5. Points ouverts

- Mesurer sur un vrai GPU (le budget de lectures du sol n’est pas fixé dans le projet).
- Calder : choisir un point de vue sur une rue calme pour juger la chaussée.
- La validation artistique des cinq textures et de la lisière adoucie revient à la direction artistique.
- Le réglage n’est pas exposé dans le menu des options : il se fait dans le JSON, et dans la recette par le crochet QA
  `window.__islesAntiTilingV1`.
