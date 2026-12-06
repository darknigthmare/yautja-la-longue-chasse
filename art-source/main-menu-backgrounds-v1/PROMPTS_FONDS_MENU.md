# Fonds du menu principal — 100 scènes en couches (V1, prompts seulement)

Statut : **prompt-only**. Aucun fichier image n'existe encore ; aucun code n'est branché.
Version machine : [`manifest.v1.json`](manifest.v1.json) (mêmes identifiants, mêmes prompts).

Le menu actuel affiche une seule image fixe (`/game/prologue/v47/village.png`, élément
`<img className={styles.scenery}>` de `app/game/CampaignMainMenu.tsx`). Ce lot la remplace par
une scène **composée de calques indépendants** (ciel, plans lointain / moyen / proche,
éléments animés, particules) choisie d'après **le lieu où se trouve la campagne reprise**.

Les prompts destinés au générateur sont en anglais. Les notes pour toi sont en français.
Convention reprise du dépôt : bloc « Use case / Asset type / Primary request / Composition /
Style / Constraints » de `art-source/clan-ship-v1/generation.json` (générateur
`image_gen.imagegen`), et principe du « gabarit commun à coller avant chaque prompt » de la
Bible (§ Catalogue des variantes d'équipement).

---

## 1. Règles de style communes

- **Rendu** : peinture numérique 2D de jeu vidéo, très détaillée, formes réalistes mais
  **pas** de photographie ; profondeur atmosphérique (plus c'est loin, moins c'est contrasté
  et plus c'est teinté par la couleur du ciel). Même famille que les intérieurs du vaisseau de
  clan (`public/game/clan-ship/interiors/*-v1.webp`), à joindre comme référence de matière.
- **Culture yautja** : bronze patiné, basalte sombre, os, cuir tendu, tendons, gravures en
  forme de glyphes **sans écriture lisible**. Lumières de guidage turquoise pâle à bord des
  vaisseaux, ambre chaud sur Yautja Prime.
- **Lumière** : par défaut la lumière principale vient **du haut à droite / arrière droit**.
  Le côté gauche, où sont les boutons, tombe ainsi naturellement dans l'ombre. Les sprites
  partagés (silhouettes de chasseurs) sont peints avec un liseré à droite ; on les inverse
  horizontalement quand une scène a sa lumière à gauche (indiqué `mirror` dans le manifeste).
- **Palette** : chaque scène donne 4 couleurs hexadécimales dans son *rig*. Éviter que
  l'ambre vif de l'interface (`#e6bb80`, `#e5b96f`) soit la couleur dominante du point focal :
  le décor reste un ton en dessous pour que les boutons gardent la hiérarchie.
- **Ligne d'horizon** : donnée en % de la hauteur dans chaque *rig*. Tous les calques d'une
  scène la respectent, sinon le parallaxe « décolle ».

## 2. Zones de sécurité (mesurées dans `CampaignMainMenu.module.css`)

| Zone | Cadre 16:9 | Règle |
| --- | --- | --- |
| Colonne du menu | x 0–40 % | Le CSS pose un dégradé presque opaque (`#0d0b09f2` → `d9` à 32 %). Sombre, calme, peu de détails ; aucun sujet important. |
| Titre « Yautja / La Longue Chasse » | x 0–45 %, y 0–30 % | Rien de clair ni de contrasté derrière. |
| Point focal | x 48–88 %, y 18–62 % | Sujet principal, silhouette, éléments animés majeurs. |
| Légende de reprise (`.sceneCaption`) | x 68–98 %, y 62–92 % | Calme ; texte clair avec ombre portée. Pas d'élément qui scintille ici. |
| Bas d'écran | y 80–100 % | Dégradé sombre du CSS (`0deg`, 42 %) : le premier plan peut y être noir. |
| Mobile (portrait) | `object-position: 65% 46%` | Seule une bande verticale autour de x ≈ 65 % reste visible : le sujet focal doit tenir entre x 55 et 78 %. |

## 3. Pile de calques et conventions

Ordre d'arrière en avant. Chaque scène a de 6 à 9 calques.

| Préfixe | Rôle | Alpha | Taille d'export | Profondeur (parallaxe) |
| --- | --- | --- | --- | --- |
| `l0-sky` | Ciel ou fond le plus lointain | non (opaque) | 2560 × 1440 | 0.02 |
| `l1-far` | Plan lointain (montagnes, cité au loin, coque lointaine) | oui | boîte rognée | 0.06–0.10 |
| `l2-mid` | Plan moyen (sujet architectural principal) | oui | boîte rognée | 0.15–0.25 |
| `l3-near` | Premier plan, cadre (rochers, piliers, draperies), souvent sombre | oui | boîte rognée | 0.40–0.60 |
| `a1…a3` | Éléments animés propres à la scène (bannière, hologramme, créature…) | oui | planche (sprite sheet) ou image unique | selon sa position |
| `sh-…` | Éléments partagés de la bibliothèque (§ 5) : brouillard, pluie, braises, silhouettes | oui | voir § 5 | selon sa position |

- **Boîte** `[x, y, w, h]` en % du cadre 16:9. Les calques alpha sont générés plein cadre
  (pour que le générateur place le sujet au bon endroit), puis l'export rogne les marges
  transparentes et garde la boîte comme ancre. Cela divise la mémoire graphique par 2 à 4.
- **Génération** : 1536 × 1024 (format paysage du générateur). Le cadre final est la bande
  centrale 16:9 (1536 × 864) : rien d'important dans les 80 px du haut et du bas. Agrandissement
  ×1,67 vers 2560 × 1440 (voir questions ouvertes).
- **Parallaxe** : décalage = profondeur × 48 px max (pointeur, manette ou lente dérive
  automatique de 60 s). Le ciel est rendu à 104 % pour ne jamais montrer de bord.
- **Animations** (champ `animation` du manifeste) :
  `static` · `drift` (translation lente, aller-retour) · `sway` (rotation autour d'un pivot) ·
  `sheet` (planche de N images, en boucle ou aller-retour) · `scroll` (bande raccordable qui
  défile) · `pulse` (opacité ou luminosité) · `event` (geste ponctuel à intervalle aléatoire).
  `prefers-reduced-motion: reduce` fige tout sur l'image 0 (déjà respecté par le CSS du menu).
- **Variantes** (`derivedFrom`) : une variante (nuit, orage, après un événement) ne régénère
  pas sa géométrie. Elle part du calque de la scène de base en **édition** (gabarit EDIT,
  image de référence jointe), ce qui garantit des silhouettes et un horizon identiques.
  Générer donc toujours la scène de base avant ses variantes.

### Nommage des fichiers exportés

```
public/game/main-menu/v1/<id-en-minuscules>/<calque>.webp          (calque simple)
public/game/main-menu/v1/<id-en-minuscules>/<calque>.sheet.webp    (planche animée)
public/game/main-menu/v1/shared/<sh-id>.webp | .sheet.webp         (bibliothèque partagée)
art-source/main-menu-backgrounds-v1/<id>/<calque>.png              (source PNG du générateur)
```

Exemple : `public/game/main-menu/v1/mmb-001/l2-mid.webp`, `.../mmb-001/a1-banner.sheet.webp`.

## 4. Gabarits à coller avant chaque prompt

Le générateur ne voit qu'un calque à la fois. Le texte réellement envoyé est
**gabarit + rig de la scène + prompt du calque** : chaque envoi est donc autonome et redit
style, caméra et lumière. Remplacer `{RIG}`, `{PROMPT}` (et pour les planches `{FRAMES}`,
`{CELL}`, `{PIVOT}`).

**PLATE** (calque `l0-sky`, opaque)

```text
Use case: stylized-concept
Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.
Format: landscape, generated 1536x1024; the final frame is the central 16:9 band, so keep everything important away from the top and bottom 80 px.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.
Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.
This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.
Scene rig (shared by every layer of this background): {RIG}
Layer request: {PROMPT}
Constraints: no text, letters, numbers, logos, UI, border, watermark.
```

**ALPHA** (calques `l1`, `l2`, `l3` et éléments en image unique)

```text
Use case: stylized-concept
Asset type: ONE independent transparent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: native RGBA PNG, landscape, generated 1536x1024, final frame = central 16:9 band. Fully transparent (alpha 0) everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): {RIG}
Layer request: {PROMPT}
Constraints: no text, letters, numbers, logos, UI, border, watermark.
```

**SHEET** (planches animées)

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe). Native RGBA PNG, fully transparent background.
Layout: {FRAMES} frames in one horizontal row of equal cells of {CELL} px; identical scale, registration and anchor point ({PIVOT}) in every cell; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: {RIG}
Element: {PROMPT}
Constraints: no text, letters, numbers, logos, UI, watermark.
```

**TILE** (bandes raccordables : brouillard, eau, pluie)

```text
Use case: stylized-concept
Asset type: seamless horizontally tileable texture strip (left edge continues exactly into the right edge) for a scrolling layer of a 2D game main-menu background, Yautja: The Long Hunt. Native RGBA PNG, transparent where the effect is absent, soft edges top and bottom fading to alpha 0.
Style/medium: hand-painted, soft, painterly, no hard seams, no repeating obvious motif.
Scene rig: {RIG}
Element: {PROMPT}
Constraints: no text, logos, UI, watermark.
```

**EDIT** (variantes, champ `derivedFrom`)

```text
Use case: precise-object-edit
Reference: image1 is layer {DERIVED} of the base background. Keep exactly the same framing, geometry, silhouettes, positions, horizon and transparency mask as image1. Keep the same hand-painted style and detail density.
Change only: {PROMPT}
Scene rig of the variant: {RIG}
Output the same size, same alpha. No text, letters, numbers, logos, UI, watermark.
```

### Prompts négatifs de base

À ajouter à chaque calque, avec les négatifs propres au calque indiqués dans chaque fiche
(`neg+`). Si le générateur n'accepte pas de champ négatif, les ajouter en fin de prompt sous la
forme « Avoid: … ».

- **NEG-COMMON** : `text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame`
- **NEG-ALPHA** (calques transparents) : NEG-COMMON + `opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas`
- **NEG-SHEET** (planches) : NEG-ALPHA + `grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames`
- **NEG-LORE** (tout calque montrant des Yautja ou des xénomorphes) : `human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo`

## 5. Bibliothèque partagée (`sh-…`)

Générée une fois, réutilisée par de nombreuses scènes (teinte et opacité réglées par scène
dans le manifeste). Cela garantit l'unité du lot et réduit le budget de génération.
Rig générique des éléments partagés : `Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.`

| Id | Gabarit | Taille | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `sh-01-particles` | ALPHA (atlas) | 1024 × 1024, 4 × 4 cellules de 256 | utilisé par un émetteur (pas de planche) | Particle atlas, 16 separate soft particles each centred in its own 256 px cell: 2 dust motes, 2 ember sparks, 2 ash flakes, 2 snowflakes, 2 rain streaks, 2 glowing spores, 2 fireflies, 1 glass grit glint, 1 water droplet. Soft edges, centred, no overlap between cells. | identical particles, cells touching |
| `sh-02-fog-band` | TILE | 2048 × 512 | `scroll` 6–14 px/s | Wide band of drifting fog, denser in the middle, thinning to alpha 0 at top and bottom, irregular wisps, painterly. | hard edges, cloud shapes with outlines |
| `sh-03-ground-mist` | TILE | 2048 × 384 | `scroll` 4–8 px/s | Low ground-hugging mist strip, flat bottom density, ragged wispy top, very soft. | vertical columns |
| `sh-04-rain` | TILE (raccord aussi vertical) | 1024 × 1024 | `scroll` vertical 900 px/s + 6° | Slanted fine rain streaks, three depths of streak length, sparse, semi-transparent. | splashes, raindrops as circles |
| `sh-05-snow-ash` | TILE (raccord aussi vertical) | 1024 × 1024 | `scroll` vertical 40 px/s + dérive | Sparse falling flakes of three sizes, soft, can read as snow or ash once tinted. | dense blizzard wall |
| `sh-06-brazier-flame` | SHEET 8 × 256 × 256 | 2048 × 256 | `sheet` 8 i, 12 i/s, boucle | Open flame rising from a bronze brazier bowl rim (bowl not drawn), lively flickering tongues, hot core, pivot bottom centre. | smoke, bowl, sparks outside cells |
| `sh-07-torch-flame` | SHEET 8 × 128 × 128 | 1024 × 128 | `sheet` 8 i, 12 i/s | Small torch flame, narrow, wind-bent slightly to the left, pivot bottom centre. | torch handle |
| `sh-08-smoke-column` | SHEET 12 × 256 × 512 | 3072 × 512 | `sheet` 12 i, 8 i/s | Slow rising column of thin smoke, curling, widening upward, fading to alpha 0 at the top, pivot bottom centre. | fire, solid cloud |
| `sh-09-steam-burst` | SHEET 10 × 256 × 256 | 2560 × 256 | `event` toutes 6–14 s | Short burst of white steam jetting upward from a vent then dissipating, frame 1 small puff to frame 10 almost gone, pivot bottom centre. | vent drawn, fire |
| `sh-10-clan-banner` | SHEET 8 × 256 × 512 | 2048 × 512 | `sheet` 8 i, 8 i/s, aller-retour | Yautja clan banner of stretched tanned hide hanging from a horizontal bone crossbar, painted abstract tribal pattern (no letters), bone and bronze charms at the hem, swaying gently in wind; crossbar fixed at the top of every cell (pivot top centre). | flag pole, readable symbols, human heraldry |
| `sh-11-holo-scan` | TILE | 512 × 512 | `scroll` + `pulse` | Hologram overlay texture: fine horizontal scanlines, faint interference noise and soft flicker bands, single colour on alpha, to be tinted red or turquoise at runtime. | readable data, numbers |
| `sh-12-hunter-standing` | SHEET 6 × 512 × 1024 | 3072 × 1024 | `sheet` 6 i, 4 i/s, aller-retour (respiration, dreads) | Full-body Yautja hunter seen from behind three-quarter, standing still and looking into the distance to the right, broad shoulders, long dreadlocks, wrist gauntlets, shoulder plasma caster folded, mesh net under armour; near-silhouette with a strong rim light on the right edge; only breathing and dreadlocks move. Pivot feet bottom centre. | facing camera, weapon raised, human features |
| `sh-13-hunter-crouched` | SHEET 6 × 512 × 512 | 3072 × 512 | `sheet` 6 i, 4 i/s | Yautja hunter crouched on one knee on a ledge, seen in profile facing right, one hand on the edge, head tilted as if scanning prey; near-silhouette with right rim light; only breathing, head tilt and dreads move. Pivot knee/foot bottom centre. | jumping, weapon fired |
| `sh-14-elder-staff` | SHEET 6 × 512 × 1024 | 3072 × 1024 | `sheet` 6 i, 3 i/s | Elder Yautja with very long grey dreadlocks fading to white, heavy ceremonial cloak of hide, leaning on a tall carved staff, standing in profile facing left; near-silhouette with right rim light; only cloak hem and dreads move. Pivot feet bottom centre. | young body, armour bright and new |
| `sh-15-ship-flyby` | ALPHA (image unique) | 1024 × 384 | `drift` x 0→100 % en 40 s, `event` toutes 45–120 s | Small far-away Yautja ship silhouette in flight, side view heading right, organic predatory hull like a marine creature or bird of prey, two faint engine glows; flat, hazy, distant. | human aircraft, wings like a jet |
| `sh-16-lightning` | ALPHA atlas 4 éclairs | 2048 × 1024 | `event` toutes 8–20 s, 2 images de flash + 1 image de rémanence | Four separate branching lightning bolts side by side, white-violet core with soft glow, each in its own quarter, transparent around. | clouds, ground |
| `sh-17-water-shimmer` | TILE | 2048 × 256 | `scroll` 10 px/s + `pulse` | Thin strip of water surface highlights: horizontal glints and ripples on alpha, to be tinted to the scene sky. | waves breaking, foam |
| `sh-18-flyer-flock` | SHEET 8 × 256 × 256 | 2048 × 256 | `sheet` 8 i, 10 i/s + `drift` | Small flock of 5 alien gliding fauna with membranous wings, seen from far below, flapping cycle, silhouettes. | Earth birds, bats |
| `sh-19-cloak-shimmer` | aucun fichier | — | shader (réfraction) | Effet de camouflage optique : traité en code (déplacement de pixels), pas d'image à générer. | — |
| `sh-20-heat-haze` | aucun fichier | — | shader | Ondulation de chaleur en code. | — |

## 6. Comment le lieu choisit le fond

Clé de premier niveau : `resumeLocation` de la dernière sauvegarde
(`CampaignResumeLocation`, `app/game/systems/campaignSlots.ts:29` : `new-game`, `prologue`,
`youth-training`, `deck`, `clan-ship`, `wolf-castle`, `buried-cradle`, `planet-arrival`,
`homeworld`, `mission`, `game-reserve`). Clé fine (quand elle existe) :

| `resumeLocation` | Clé fine proposée | Source dans le code |
| --- | --- | --- |
| `homeworld` | district de la cité ou région extérieure | `HOMEWORLD_DISTRICTS_V54` (`app/game/systems/homeworldCity.ts:200`), `HomeworldRegionStateV68.regionId` (`homeworldRegionsV68.ts:11`) |
| `deck` | salle du vaisseau personnel | `ShipRoomId` (`app/game/systems/progression.ts:34`) |
| `clan-ship` | statut + salle | `ClanShipDockingState.status/roomId` (`clanShipDocking.ts:6-21`) |
| `wolf-castle` | salle | `WOLF_CASTLE_ROOM_IDS` (`wolfCastle.ts:11`) |
| `buried-cradle` | salle 01–12 / raccourci | `CRADLE_ROOM_IDS`, `CradleShortcutId` (`buriedCradle.ts:13-15`) |
| `planet-arrival` | planète | `ECOLOGY_V8_PLANET_IDS` (`app/game/ecologyV8.ts:22`) — **à confirmer** : je n'ai pas vérifié quel champ de `planetArrival` porte la planète |
| `game-reserve` | version du terrain | `gameReserveV66Name()` : Vharuun / Avar'Kesh (`gameReserveV66.ts:105`) |
| `youth-training`, `prologue` | étape du parcours | `youthTraining`, `soloV66…V90`, `quatzaMaskCeremonyL03`, `bloodedTempleV174` |

Règle de sélection proposée : (1) chercher les fonds dont `place.resumeLocation` et
`place.detail` correspondent ; (2) parmi eux, filtrer par état de campagne (`when`) ;
(3) choisir la variante d'heure par un tirage **stable** (graine = identifiant de partie +
date de la dernière sauvegarde) pour que le fond ne change pas à chaque rafraîchissement ;
(4) repli : fond de base du `resumeLocation`, puis `MMB-001`.
Les sous-menus *Modes de jeu* et *Archives* (`data-campaign-menu="modes"` / `"archives"`)
peuvent afficher les fonds du groupe M.

Les clés marquées « proposée » n'existent pas encore telles quelles dans la sauvegarde
(Warp, états « après événement ») : elles décrivent ce que l'intégration devra exposer.

## 7. Répartition

| Groupe | Lieu | Fonds | Ids |
| --- | --- | --- | --- |
| A | Début de campagne et nurserie (`new-game`, `prologue`) | 8 | 001–008 |
| B | Formation Unblooded, Quatza-Rij, pyramide (`youth-training`) | 9 | 009–017 |
| C | Yautja Prime, cité (`homeworld` + district) | 18 | 018–035 |
| D | Yautja Prime, régions extérieures (`homeworld` + région V68) | 10 | 036–045 |
| E | Vaisseau personnel (`deck` + salle) | 8 | 046–053 |
| F | Vaisseau de clan AVP (`clan-ship`) | 8 | 054–061 |
| G | Arrivée sur planète (`planet-arrival`) | 10 | 062–071 |
| H | Chasse suspendue (`mission`) | 2 | 072–073 |
| I | Xeno Prime, Berceau enfoui (`buried-cradle`) | 5 | 074–078 |
| J | Château du Roi, système Wolf (`wolf-castle`) | 4 | 079–082 |
| K | Réserve de chasse Vharuun / Avar'Kesh (`game-reserve`) | 5 | 083–087 |
| L | Warp, époques canon W-01 → W-05 (clé proposée) | 5 | 088–092 |
| M | Modes et archives : The Pit, The Isles, Mausolée, Guerres des clans | 8 | 093–100 |

Pondération : la cité et ses régions (28) et les vaisseaux (16) sont les lieux où l'on
revient le plus souvent entre deux chasses ; la jeunesse (17) couvre les premières heures,
que tous les joueurs voient.

Lecture des fiches : `boîte [x,y,w,h]` en % du cadre · `prof.` = profondeur de parallaxe ·
gabarit entre crochets · `neg+` = négatifs à ajouter aux bases du § 4.

---

## A. Début de campagne et nurserie

### MMB-001 — Nurserie du clan à l'aube (fond par défaut)

- **Lieu** : `resumeLocation: "new-game"` ou aucune campagne (`campaignSlots.ts:29`). Fond de repli de tout le système.
- **Variante** : aube · **Ambiance** : promesse, calme avant la vie de chasseur.
- **Intention** : reprendre l'image actuelle (`/game/prologue/v47/village.png`, à joindre en référence) en version animée.
- **Rig** : `Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` x ±12 px, 90 s | Dawn sky over an alien desert world, hot amber glow at the right horizon fading to dusty violet at the top left, thin high streaks of cloud, a large pale moon low on the right. | sun disc too bright, stars |
| `l1-far` [ALPHA] | [35,30,65,30] | 0.07 | `static` | Distant silhouette of a Yautja city: tall stepped basalt spires and a citadel crown on a ridge, right half of the frame, hazy and blue-violet from distance, its base dissolving into haze at the horizon line. | detailed windows, modern skyscrapers |
| `l2-mid` [ALPHA] | [40,38,60,40] | 0.18 | `static` | Clan nursery village on a stone terrace: low domed huts of stretched hide over bone ribs and bronze frames, carved stone thresholds, drying racks, a small training circle of standing stones, centred around x 65%, sunlit from the right. | people, oversized huts, modern materials |
| `l3-near` [ALPHA] | [0,55,100,45] | 0.48 | `static` | Dark foreground: weathered basalt ledge across the bottom, a hide curtain hanging at the far left edge, sparse dry spiky plants, all mostly in shadow with warm rim light on top edges. | bright details at left, objects in the centre |
| `a1-banner` → `sh-10-clan-banner` | [70,24,6,22] | 0.18 | `sheet` 8 i, 8 i/s, aller-retour | (partagé) bannière de clan sur un mât derrière les huttes, teinte `#c48a52`. | — |
| `a2-hearth-smoke` → `sh-08-smoke-column` | [60,26,6,22] | 0.18 | `sheet` 12 i, 8 i/s | (partagé) fumée du foyer, teinte `#b8a08a`, opacité 0,55. | — |
| `fx-dust` → `sh-01-particles` | plein cadre | 0.30 | émetteur 40 poussières, dérive gauche | (partagé) poussière dorée dans la lumière rasante. | — |

### MMB-002 — Nurserie de nuit, braseros

- **Lieu** : `new-game` / aucune campagne. **Variante** : nuit (`derivedFrom: MMB-001`).
- **Ambiance** : veillée, chaleur du clan. **Intention** : même lieu, feu au centre de la vie.
- **Rig** : `Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `pulse` étoiles 0,8–1, 6 s | Night sky over an alien desert world, deep blue-black with dense faint stars, a large pale moon high on the right, a faint violet band of a distant nebula. | daylight, clouds covering stars |
| `l1-far` [EDIT ← MMB-001/l1-far] | [35,30,65,30] | 0.07 | `static` | Relight to night: city silhouette dark blue, a few tiny warm window lights scattered on the spires. | — |
| `l2-mid` [EDIT ← MMB-001/l2-mid] | [40,38,60,40] | 0.18 | `static` | Relight to night: huts lit from below by warm brazier glow on their right faces, moonlit blue tops, doorways glowing orange. | — |
| `l3-near` [EDIT ← MMB-001/l3-near] | [0,55,100,45] | 0.48 | `static` | Relight to night: almost black, thin cold moonlight rim on the top edges. | — |
| `a1-brazier` → `sh-06-brazier-flame` | [62,52,4,7] | 0.18 | `sheet` 8 i, 12 i/s | (partagé) flamme d'un brasero entre les huttes. | — |
| `a2-brazier-2` → `sh-06-brazier-flame` | [80,55,3,6] | 0.18 | `sheet` 8 i, 12 i/s, décalé de 3 i | (partagé) second brasero. | — |
| `fx-embers` → `sh-01-particles` | [55,30,35,30] | 0.20 | émetteur 25 braises montantes | (partagé) braises orange. | — |

### MMB-003 — Nurserie sous un orage de poussière lointain

- **Lieu** : `new-game` / aucune campagne. **Variante** : crépuscule orageux (`derivedFrom: MMB-001`).
- **Ambiance** : menace à l'horizon. **Intention** : rappeler que le monde natal est dur.
- **Rig** : `Same framing as MMB-001, late dusk; horizon at 56%; key light: hard copper sun from the right under a dark storm shelf; fill: brown-grey dust light; palette #24160f, #8c4a2a copper, #c9874f dust, #3a3340 storm.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` x -20 px, 120 s | Dusk sky with a towering wall of dust storm rolling in from the right horizon, copper light breaking under its shelf, dark brown-violet upper sky. | rain, green tint |
| `l1-far` [EDIT ← MMB-001/l1-far] | [35,30,65,30] | 0.07 | `static` | Relight: city spires half-swallowed by dust haze, copper rim light only on the right edges. | — |
| `l2-mid` [EDIT ← MMB-001/l2-mid] | [40,38,60,40] | 0.18 | `static` | Relight: copper side light from the right, hide covers pulled tight, dust in the air. | — |
| `l3-near` [EDIT ← MMB-001/l3-near] | [0,55,100,45] | 0.48 | `static` | Relight: dark, copper rim on top edges, plants bent toward the left. | — |
| `a1-dust-wall` [TILE] | [30,22,70,30] | 0.05 | `scroll` 3 px/s vers la gauche | Rolling front of a dust storm, billowing brown-copper clouds, dense at the bottom, fading to alpha 0 at the top, tileable horizontally. | lightning, rain |
| `a2-lightning` → `sh-16-lightning` | [70,20,10,18] | 0.05 | `event` 10–25 s | (partagé) éclair sec dans le front de poussière, teinte `#e8c49a`. | — |
| `fx-dust` → `sh-02-fog-band` | [0,48,100,25] | 0.30 | `scroll` 14 px/s | (partagé) voile de poussière bas, teinte `#9a6a44`, opacité 0,5. | — |

### MMB-004 — La cour des Younglings

- **Lieu** : `resumeLocation: "prologue"` (`campaignSlots.ts:277`, Acte I M001–M006 : nurserie, cour, premiers ateliers).
- **Variante** : matin · **Ambiance** : apprentissage, énergie.
- **Intention** : la cour où l'on grandit ; deux jeunes s'affrontent au bâton sous l'œil d'un Ancien.
- **Rig** : `Three-quarter elevated view into an enclosed stone courtyard, horizon hidden behind walls at 40%; key light: morning sun from upper right, warm; fill: bounce from pale sand floor; palette #3a2a20, #a7764a, #e4c08a sand, #6b5a6e shade.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Pale hot morning sky above high walls, hazy ochre, a few faint clouds at the top right. | moon, stars |
| `l1-far` [ALPHA] | [0,10,100,45] | 0.08 | `static` | Courtyard walls of massive fitted basalt blocks with bronze-capped buttresses, carved friezes of abstract hunting glyphs (no letters), shaded on the left, sunlit on the right. | readable inscriptions |
| `l2-mid` [ALPHA] | [38,40,62,40] | 0.20 | `static` | Sandy training courtyard floor with a circle of standing stones and weapon racks of bone and bronze holding practice staffs, a shaded arcade at the right. | characters |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.50 | `static` | Foreground: low stone parapet and a hanging hide awning at the left, dark, warm rim light. | — |
| `a1-younglings` [SHEET 8 × 512 × 512] | [56,40,16,24] | 0.20 | `sheet` 8 i, 8 i/s, boucle | Two young Yautja (Younglings, smaller, short dreadlocks, simple leather harness, no mask) sparring with long practice staffs in a loop: strike, parry, step, reset; side view, pivot between their feet. | adult armour, blood, masks |
| `a2-elder` → `sh-14-elder-staff` | [78,36,7,30] | 0.20 | `sheet` 6 i, 3 i/s | (partagé) Ancien qui observe, teinte `#5a4636`. | — |
| `fx-dust` → `sh-01-particles` | [45,50,40,20] | 0.22 | émetteur 20, soulevé par les pas | (partagé) poussière de sable. | — |

### MMB-005 — Les premiers ateliers

- **Lieu** : `prologue` (Acte I, premiers ateliers). **Variante** : intérieur, fin de journée.
- **Ambiance** : savoir-faire, chaleur. **Intention** : l'enfance au milieu des outils du clan.
- **Rig** : `Interior side view of a vaulted workshop carved into basalt, floor line at 70%; key light: forge glow at the right (x 75%), orange; secondary: shaft of daylight from a high opening at upper right; palette #1a120e, #6b4128, #ff8a3d forge, #c9a070 daylight.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Back wall of a deep basalt workshop vault, dark, with a high round opening at the upper right letting in a dusty shaft of daylight. | furniture, people |
| `l1-far` [ALPHA] | [30,10,70,60] | 0.08 | `static` | Racks of hanging tools on the back wall: bronze tongs, bone awls, unfinished wrist-blade frames, coils of sinew, all orderly, lit warmly from the right. | firearms, modern tools |
| `l2-mid` [ALPHA] | [50,35,50,45] | 0.20 | `static` | A low stone forge with glowing coals at x 75%, a heavy bronze anvil and a workbench with a half-made small mask, warm glow on all right-facing surfaces. | open fire flames (separate layer) |
| `l3-near` [ALPHA] | [0,55,45,45] | 0.50 | `static` | Foreground left: dark pillar and stacked raw hides, nearly black. | — |
| `a1-forge-fire` → `sh-06-brazier-flame` | [72,47,6,9] | 0.20 | `sheet` 8 i, 14 i/s | (partagé) feu de forge, teinte `#ff7a2e`. | — |
| `a2-light-shaft` [ALPHA] | [60,0,30,60] | 0.10 | `pulse` 0,6–0,9, 9 s | Soft diagonal shaft of dusty daylight descending from upper right to the floor, volumetric, transparent elsewhere. | hard edges |
| `fx-sparks` → `sh-01-particles` | [68,40,15,20] | 0.22 | émetteur 15 étincelles, salves | (partagé) étincelles. | — |

### MMB-006 — La petite Fosse des novices

- **Lieu** : `prologue` (duel facultatif « petite Fosse », image existante `/game/prologue/v47/arena.png` à joindre en référence).
- **Variante** : midi · **Ambiance** : tension, regard du clan.
- **Rig** : `Elevated three-quarter view down into a small circular sand pit with stone tiers, rim of the pit at 35%; key light: high hot sun from upper right, short shadows; palette #2c1e16, #b07a46, #e8c48c sand, #4e3b3a shade.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Bleached hot sky with heat haze, almost white near the horizon, ochre at the top. | clouds |
| `l1-far` [ALPHA] | [0,15,100,35] | 0.08 | `static` | Far side of the pit: curved tiers of rough stone seats, hide awnings on bronze poles, empty, shaded under the awnings. | spectators (separate) |
| `l2-mid` [ALPHA] | [35,40,65,40] | 0.20 | `static` | Sand floor of the pit with old scuff marks, a ring of skull-topped posts around it, sunlit, focal centre at x 65%. | blood pools, bodies |
| `l3-near` [ALPHA] | [0,65,100,35] | 0.50 | `static` | Foreground: near stone tier edge and a bronze railing, dark. | — |
| `a1-crowd` [SHEET 6 × 1024 × 256] | [45,22,50,10] | 0.08 | `sheet` 6 i, 5 i/s | Row of small distant seated Yautja spectators under the awnings, silhouettes, subtle arm raises and head turns, pivot bottom left. | detailed faces |
| `a2-duelist` → `sh-12-hunter-standing` | [64,38,6,22] | 0.20 | `sheet` 6 i, 4 i/s | (partagé) jeune adversaire qui attend, réduit à 80 %. | — |
| `fx-haze` → `sh-20-heat-haze` | [0,20,100,25] | — | shader | (code) chaleur. | — |

### MMB-007 — Patrouille du désert (reconnaissance)

- **Lieu** : `prologue` (reconnaissance et patrouille du désert). **Variante** : fin d'après-midi.
- **Ambiance** : liberté, immensité. **Intention** : premier regard sur le monde au-delà de la nurserie.
- **Rig** : `Wide panoramic view from a dune crest; horizon at 52%; key light: low sun at the right, golden, long shadows to the left; palette #3b2416, #c07a3c, #f0c27a gold, #6a5a78 shadow.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` ±10 px, 80 s | Vast golden afternoon sky, warm at the right, two pale moons faintly visible high on the left side in a dimmer violet zone. | storm |
| `l1-far` [ALPHA] | [20,40,80,18] | 0.06 | `static` | Endless far dunes and mesas on the horizon, flat violet haze. | buildings |
| `l2-mid` [ALPHA] | [30,48,70,30] | 0.18 | `static` | Rolling dunes with sharp crests and ripple patterns, a half-buried giant bone arch of an ancient creature at x 70%. | vehicles |
| `l3-near` [ALPHA] | [40,62,60,38] | 0.45 | `static` | Near dune crest and wind-carved rock where the patrol stands, right half, dark warm shadow side facing camera. | — |
| `a1-patrol` → `sh-13-hunter-crouched` | [66,52,7,12] | 0.45 | `sheet` 6 i, 4 i/s | (partagé) jeune chasseur accroupi sur le rocher, réduit à 70 %. | — |
| `a2-sand-gust` [TILE] | [0,50,100,20] | 0.25 | `scroll` 30 px/s | Thin streams of blowing sand skimming over dune crests, wispy, golden. | thick clouds |
| `fx-flyers` → `sh-18-flyer-flock` | [55,15,10,8] | 0.06 | `sheet` + `drift` x 40 px/s | (partagé) planeurs lointains. | — |

### MMB-008 — Le dojo, nuit d'entraînement

- **Lieu** : `prologue` (dojo). **Variante** : nuit · **Ambiance** : discipline, concentration.
- **Rig** : `Interior straight-on view of a long open-sided dojo hall, floor line at 68%; key light: row of torches along the right pillars, warm; fill: cool moonlight through the open side at the right; palette #120e0c, #4a3426, #ff9b4f torch, #5c7090 moon.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Night view through the open side of a hall: deep blue sky with stars and the dark crest of a ridge. | daylight |
| `l1-far` [ALPHA] | [0,0,100,70] | 0.08 | `static` | Interior of a dojo of dark wooden-looking bone beams and basalt pillars, polished stone floor reflecting torchlight, open colonnade on the right showing the night. | furniture clutter |
| `l2-mid` [ALPHA] | [45,30,55,45] | 0.20 | `static` | Training props along the right side: bound-hide sparring posts, a rack of wooden staffs, a hanging gong of bronze. | weapons with blood |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Foreground left: near pillar and hanging hide curtain in near-black shadow. | — |
| `a1-torches` → `sh-07-torch-flame` ×4 | [55–90,30,2,4] | 0.20 | `sheet` 8 i, 12 i/s, décalées | (partagé) quatre torches sur les piliers de droite. | — |
| `a2-student` → `sh-12-hunter-standing` | [68,38,5,22] | 0.20 | `sheet` 6 i, 4 i/s | (partagé) élève de dos, réduit à 75 %. | — |
| `fx-dust` → `sh-01-particles` | [50,20,45,50] | 0.25 | émetteur 20 | (partagé) poussière dans la lumière des torches. | — |

---

## B. Formation Unblooded, Quatza-Rij et pyramide (`youth-training`)

Clé : `resumeLocation: "youth-training"` (`campaignSlots.ts:278`), affinée par l'étape de
`youthTraining` / `soloV66…V90`. Bible : L-01 à L-04.

### MMB-009 — Camp du pack au crépuscule

- **Variante** : crépuscule · **Ambiance** : appartenance, rivalités. **Intention** : le pack de 24 jeunes (L-01), abris et feux.
- **Rig** : `Wide eye-level view of a camp on a rocky plateau; horizon at 54%; key light: setting sun at the right, red-orange; secondary: campfires at x 55-85%; palette #1d130f, #6a3b25, #ff8c42, #4b3a55.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` ±10 px, 90 s | Red-orange sunset sky with long low cloud bands, violet above. | — |
| `l1-far` [ALPHA] | [25,38,75,22] | 0.07 | `static` | Distant mesas and the far silhouette of the clan city on the right horizon. | — |
| `l2-mid` [ALPHA] | [35,42,65,35] | 0.18 | `static` | Pack camp: rows of low hide lean-to shelters, bone weapon racks, a stone training circle, around x 50-90%, lit by sunset from the right. | characters |
| `l3-near` [ALPHA] | [0,62,100,38] | 0.48 | `static` | Foreground: rocks, a dropped hide bedroll, dark. | — |
| `a1-campfire` → `sh-06-brazier-flame` ×3 | [58/72/86,55,3,5] | 0.18 | `sheet`, décalées | (partagé) feux de camp. | — |
| `a2-pack` [SHEET 6 × 1024 × 256] | [50,48,40,12] | 0.18 | `sheet` 6 i, 4 i/s | Group of 8 small young Unblooded Yautja silhouettes sitting and standing around fires, subtle gestures, pivot bottom left. | masks, adults |
| `fx-embers` → `sh-01-particles` | [50,35,45,30] | 0.20 | émetteur 30 | (partagé) braises. | — |

### MMB-010 — Le camp à l'aube, départ en sortie

- **Variante** : aube brumeuse (`derivedFrom: MMB-009`) · **Ambiance** : départ, fraîcheur.
- **Rig** : `Same framing as MMB-009 at dawn; horizon at 54%; key light: pale sun rising at the right behind mist; palette #2a2a2e, #7a6a62, #d8b48a, #9aa4b4 mist.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Pale misty dawn sky, cream near the right horizon, grey-blue above. | — |
| `l1-far` [EDIT ← MMB-009/l1-far] | | 0.07 | `static` | Relight to misty dawn, mesas barely visible. | — |
| `l2-mid` [EDIT ← MMB-009/l2-mid] | | 0.18 | `static` | Relight to dawn: fires out, thin smoke, dew, cool light with warm right edges. | — |
| `l3-near` [EDIT ← MMB-009/l3-near] | | 0.48 | `static` | Relight to dawn, dark grey-blue. | — |
| `a1-column` [SHEET 8 × 1024 × 256] | [55,46,35,10] | 0.10 | `sheet` 8 i, 6 i/s + `drift` x 6 px/s | Distant file of young Yautja walking right along a ridge path, led by one taller adult, small silhouettes, walk cycle. | — |
| `a2-smoke` → `sh-08-smoke-column` | [70,30,5,20] | 0.18 | `sheet` | (partagé) fumée d'un feu éteint, opacité 0,4. | — |
| `fx-mist` → `sh-03-ground-mist` | [0,55,100,20] | 0.30 | `scroll` 5 px/s | (partagé) brume au sol, teinte `#b9c0c8`. | — |

### MMB-011 — Planète d'entraînement, xénomorphes de base

- **Variante** : nuit d'exercice · **Ambiance** : premier danger réel (L-01, sortie encadrée).
- **Rig** : `Low-angle view across a barren rocky training world; horizon at 50%; key light: cold white floodlight from a landed Yautja transport at the right; fill: sickly green sky glow; palette #0d1210, #2f3b36, #c8e6d8 flood, #6f8a3a sky.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Overcast night sky with a faint green-grey glow, low ragged clouds. | stars bright |
| `l1-far` [ALPHA] | [0,40,100,18] | 0.07 | `static` | Jagged black rock spires on the horizon, flat silhouette. | — |
| `l2-mid` [ALPHA] | [55,30,45,40] | 0.18 | `static` | A landed Yautja transport ship on the right, organic bronze hull, open ramp, floodlight glowing white toward the left. | human ship |
| `l3-near` [ALPHA] | [0,55,100,45] | 0.45 | `static` | Foreground: broken rock field and a strange resin-coated boulder, dark. | — |
| `a1-xeno` [SHEET 8 × 512 × 256] | [48,52,10,8] | 0.30 | `event` 15–30 s, traversée + `sheet` | Xenomorph drone silhouette crawling low on all fours across rocks toward the right, elongated head, tail, glossy black with thin highlight, crawl cycle. | facehugger, human, gore |
| `a2-floodlight` [ALPHA] | [35,25,40,35] | 0.18 | `pulse` 0,7–1, 0,15 s irrégulier | Wide cone of white floodlight with dust in it, emanating from x 70% toward the lower left, transparent elsewhere. | — |
| `fx-mist` → `sh-03-ground-mist` | [0,60,100,18] | 0.30 | `scroll` 6 px/s | (partagé) teinte `#6f8070`. | — |

### MMB-012 — Hub de la cité : le Désert

- **Variante** : jour · **Intention** : le premier des trois secteurs ouverts par le pack (Désert, Slums, Jungle humide).
- **Rig** : `Wide view from the city's outer gate onto desert; horizon at 50%; key light: high sun from upper right; palette #3b2618, #b9773d, #f2d197, #7b6a80.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | High bleached sky, faint dust haze near the horizon. | — |
| `l1-far` [ALPHA] | [30,42,70,12] | 0.06 | `static` | Endless dunes and a distant rock arch, hazy. | — |
| `l2-mid` [ALPHA] | [40,38,60,30] | 0.18 | `static` | A stone-paved desert road leaving the city between two rows of bronze-capped waymarker pillars, half-buried ruins at the right. | vehicles |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Foreground left: massive shadowed gate pillar of the city wall, carved glyphs (no letters). | — |
| `a1-banner` → `sh-10-clan-banner` | [33,10,7,30] | 0.50 | `sheet` | (partagé) bannière sur le pilier de porte, teinte `#a76a3a`. | — |
| `a2-sand` (← MMB-007/a2-sand-gust) | [30,50,70,15] | 0.25 | `scroll` 40 px/s | (réutilisé) sable soufflé. | — |
| `fx-haze` → `sh-20-heat-haze` | [30,40,70,15] | — | shader | (code). | — |

### MMB-013 — Hub de la cité : les Slums

- **Variante** : soir · **Ambiance** : marge, débrouille.
- **Rig** : `Narrow alley view between stacked shanty dwellings, vanishing point at x 66%, y 48%; key light: warm lanterns and a strip of sunset sky at the far end; palette #16100e, #4e3326, #ffb05a lanterns, #7a4c5c sky.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Thin strip of magenta-orange sunset sky at the end of an alley, the rest dark. | — |
| `l1-far` [ALPHA] | [40,10,60,60] | 0.08 | `static` | Far end of the alley: stacked dwellings of patched hide, scrap bronze and stone, rope bridges between them. | human slum signs, text |
| `l2-mid` [ALPHA] | [35,0,65,85] | 0.20 | `static` | Both alley walls: makeshift stone and metal dwellings, hanging cloth, pipes, small lantern niches, converging toward x 66%. | — |
| `l3-near` [ALPHA] | [0,0,100,100] | 0.50 | `static` | Near frame: dark hanging tarps at top left and a heap of crates at bottom right edge, black silhouettes. | — |
| `a1-cloth` [SHEET 8 × 512 × 512] | [55,8,12,20] | 0.20 | `sheet` 8 i, 8 i/s | Strips of ragged cloth hanging across the alley on a rope, swaying in wind, pivot top. | — |
| `a2-lanterns` [ALPHA] | [45,20,45,50] | 0.20 | `pulse` 0,75–1, 2–4 s | Eight small warm lantern glows scattered on both walls, transparent around. | — |
| `fx-smoke` → `sh-02-fog-band` | [40,30,60,25] | 0.15 | `scroll` 8 px/s | (partagé) fumée de cuisine, teinte `#7a5a50`, 0,4. | — |

### MMB-014 — Hub de la cité : la Jungle humide

- **Variante** : pluie tiède · **Ambiance** : moiteur, aguets.
- **Rig** : `Eye-level view into dense humid jungle; horizon hidden, light source from the canopy at upper right; key light: greenish diffuse light shafts; palette #0d1a12, #2e4a30, #9ac07a, #d8e0a0 highlights.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Deep green-grey jungle depths, misty, bright opening through the canopy at upper right. | — |
| `l1-far` [ALPHA] | [20,0,80,80] | 0.08 | `static` | Tall alien tree trunks with buttress roots fading into mist, hanging vines. | Earth palm trees |
| `l2-mid` [ALPHA] | [45,20,55,60] | 0.20 | `static` | A giant mossy root arch at x 68% over a stream, carved Yautja trail marker stone beside it. | — |
| `l3-near` [ALPHA] | [0,0,100,100] | 0.55 | `static` | Near frame: huge dark leaves at the left and top, ferns at the bottom, near black. | — |
| `a1-leaves` [SHEET 8 × 512 × 512] | [70,0,20,30] | 0.55 | `sheet` 8 i, 6 i/s, aller-retour | Cluster of broad alien leaves hanging from the top, dripping and bobbing under rain, pivot top. | — |
| `a2-rain` → `sh-04-rain` | plein cadre | 0.35 | `scroll` | (partagé) pluie fine, opacité 0,35. | — |
| `fx-fireflies` → `sh-01-particles` | [45,25,45,45] | 0.20 | émetteur 15 | (partagé) lucioles vertes. | — |

### MMB-015 — Territoire du Quatza-Rij

- **Variante** : brouillard · **Ambiance** : traque, peur saine. **Intention** : L-02 ; la bête n'est pas montrée en entier (design non fixé par la source, cf. Bible).
- **Rig** : `Eye-level view through a misty ravine of red rock; horizon at 50%; key light: diffuse pale sun high at upper right through fog; palette #1f1512, #6e3a2c, #c99a7a fog-lit, #4a4148.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Thick pale fog filling a ravine, a faint sun disc high at upper right. | — |
| `l1-far` [ALPHA] | [30,15,70,55] | 0.07 | `static` | Ravine walls of red rock fading into fog, a fallen giant tree bridging them. | — |
| `l2-mid` [ALPHA] | [40,45,60,35] | 0.18 | `static` | Ravine floor with a large carcass of a horned grazer, ribs exposed, deep claw gouges on a boulder, territorial scratch marks; muted, not gory. | fresh blood pools, gore |
| `l3-near` [ALPHA] | [0,55,100,45] | 0.48 | `static` | Foreground: huge three-toed clawed footprints in mud and dark rocks, the prints leading toward the right. | — |
| `a1-beast-shape` [ALPHA] | [64,22,22,30] | 0.10 | `event` 20–40 s : fondu 0→0,5→0 sur 6 s | Vague massive silhouette of a large quadruped predator with a broad horned head standing in the fog, only a dark shape, no detail. | clear anatomy, xenomorph |
| `a2-fog` → `sh-02-fog-band` ×2 | [0,25,100,30] / [0,50,100,25] | 0.12 / 0.30 | `scroll` 6 et 12 px/s | (partagé) brouillard en deux épaisseurs. | — |
| `fx-trio` → `sh-13-hunter-crouched` | [80,50,6,10] | 0.48 | `sheet` | (partagé) un des trois chasseurs, à l'affût, réduit à 70 %. | — |

### MMB-016 — Cérémonie du masque

- **Lieu** : `youth-training`, étape `quatzaMaskCeremonyL03` (`app/game/systems/quatzaMaskCeremonyL03.ts`). **Variante** : nuit · **Ambiance** : solennité, passage à l'âge adulte (L-03).
- **Rig** : `Low eye-level view of a ceremonial stone platform at night; floor line at 66%; key light: two braziers flanking an altar at x 60% and x 85%, orange; fill: dark blue night; palette #0e0a0a, #3d2a22, #ff8a3a, #2c3550.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `pulse` étoiles | Deep night sky with stars, the faint glow of the city far behind on the right horizon. | — |
| `l1-far` [ALPHA] | [35,15,65,50] | 0.08 | `static` | Monumental stone gateway behind the altar, carved with three circles motif at the top, ancient. | readable writing |
| `l2-mid` [ALPHA] | [50,40,45,30] | 0.20 | `static` | Stone altar at x 72% holding a large horned beast skull, two bronze braziers at x 60% and 85% (bowls only), steps of the platform. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.50 | `static` | Foreground: edges of the platform and kneeling silhouettes of three young hunters seen from behind at the bottom right, dark. | faces |
| `a1-elders` [SHEET 6 × 1024 × 1024] | [55,22,35,40] | 0.20 | `sheet` 6 i, 3 i/s | Three Elder Yautja standing behind the altar, the central one wearing a ceremonial mask of skin and bone with three circles on the forehead and no laser sight; long grey dreads, cloaks; subtle breathing and cloak motion. | standard metal bio-mask, raised weapons |
| `a2-braziers` → `sh-06-brazier-flame` ×2 | [59,40,4,7] / [84,40,4,7] | 0.20 | `sheet` | (partagé). | — |
| `fx-embers` → `sh-01-particles` | [55,20,35,30] | 0.20 | émetteur 30 | (partagé) braises. | — |

### MMB-017 — La pyramide sous la glace

- **Lieu** : `youth-training` puis rite Blooded (L-04 ; `app/game/systems/bloodedTempleV174.ts`). **Variante** : intérieur, cycle des salles.
- **Ambiance** : sacré et menace (AVP 2004). **Intention** : chambre du sarcophage, armes à reprendre.
- **Rig** : `Interior straight-on view into a vast stepped stone chamber; floor line at 70%; key light: cold blue light from cracks in an ice ceiling at upper right; secondary: faint amber glyph glow; palette #090c10, #2a3440, #9fc8e0 ice light, #c88a3a glyph.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Far wall of a colossal ancient chamber, Aztec-like stepped stone geometry mixed with Yautja carvings, in deep blue darkness. | readable glyphs |
| `l1-far` [ALPHA] | [30,0,70,60] | 0.08 | `static` | Ice ceiling with cracks letting thin blue light beams down, hanging icicles. | — |
| `l2-mid` [ALPHA] | [50,30,45,45] | 0.20 | `static` | A sarcophagus on a raised dais at x 70%, open lid, three plasma casters resting on it, faint amber glyph channels running up the dais. | xenomorph, human corpses |
| `l3-near` [ALPHA] | [0,0,100,100] | 0.50 | `static` | Near frame: massive dark stone pillars at left and right edges, a sliding stone slab at the top. | — |
| `a1-sliding-wall` [ALPHA] | [35,20,20,50] | 0.12 | `event` 25–45 s : translation verticale 12 % en 4 s | A massive carved stone wall section that slides (the rooms move by cycles), dark, with grinding dust at its edge. | — |
| `a2-glyph-pulse` [ALPHA] | [55,40,35,30] | 0.20 | `pulse` 0,3–1, 4 s | Glowing amber lines of geometric glyph channels on the dais, glow only, transparent elsewhere. | letters |
| `fx-dust` → `sh-01-particles` | [50,0,40,60] | 0.15 | émetteur 25 tombant | (partagé) poussière de pierre. | — |

---

## C. Yautja Prime — la cité (`homeworld` + district)

Clé : `resumeLocation: "homeworld"` + identifiant de `HOMEWORLD_DISTRICTS_V54`
(`app/game/systems/homeworldCity.ts:200-214`). Rig commun à la cité : *camera eye-level or
slightly elevated, Yautja Prime hot amber atmosphere, basalt and bronze architecture*.

### MMB-018 — Port des Chasses (`port`), jour

- **Ambiance** : arrivée, mouvement. **Intention** : quais, navettes, convois ; le sas vers ton vaisseau.
- **Rig** : `Elevated three-quarter view over stone quays and landing pads; horizon at 45%; key light: afternoon sun from upper right; palette #2a1e17, #8c5d36, #e9b878, #5b6a7a sky shade.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` ±10 px | Warm hazy afternoon sky, faint contrails of ships high at the right. | — |
| `l1-far` [ALPHA] | [25,25,75,25] | 0.07 | `static` | Distant city tiers and the citadel spire on the right, hazy. | — |
| `l2-mid` [ALPHA] | [40,35,60,40] | 0.18 | `static` | Spaceport quays of massive basalt with bronze mooring clamps, two circular landing pads, a large organic Yautja shuttle docked at x 70% with its ramp down, cargo cradles. | human spaceport, text signs |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Foreground: quay edge, coiled cables and sealed cargo pods, dark. | — |
| `a1-flyby` → `sh-15-ship-flyby` | [0,15,15,6] | 0.07 | `drift` + `event` 30–80 s | (partagé) navette lointaine. | — |
| `a2-cargo-crane` [SHEET 8 × 512 × 512] | [56,18,12,22] | 0.18 | `sheet` 8 i, 4 i/s, aller-retour | Bronze cargo crane arm lowering and raising a hide-wrapped crate, pivot at the top mount. | — |
| `fx-steam` → `sh-09-steam-burst` | [72,42,5,8] | 0.18 | `event` 6–14 s | (partagé) dégazage de la navette. | — |

### MMB-019 — Port des Chasses, nuit de départ

- **Variante** : nuit (`derivedFrom: MMB-018`) · **Ambiance** : départ vers la chasse.
- **Rig** : `Same framing as MMB-018 at night; horizon at 45%; key light: turquoise engine glow of the shuttle at x 70% and warm pad lights; palette #0c0d12, #263040, #6fe0d0 engine, #f2a45a lights.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `pulse` étoiles | Night sky with stars and a moon at upper right. | — |
| `l1-far` [EDIT ← MMB-018/l1-far] | | 0.07 | `static` | Relight to night, city lights scattered. | — |
| `l2-mid` [EDIT ← MMB-018/l2-mid] | | 0.18 | `static` | Relight to night: pad edge lights warm, shuttle ramp closed, its engine nacelles glowing turquoise. | — |
| `l3-near` [EDIT ← MMB-018/l3-near] | | 0.48 | `static` | Relight to night, near black. | — |
| `a1-engine-glow` [ALPHA] | [64,40,16,10] | 0.18 | `pulse` 0,6–1, 1,8 s | Turquoise engine glow halos at the shuttle nacelles, glow only. | — |
| `a2-pad-lights` [ALPHA] | [45,55,45,8] | 0.18 | `pulse` séquentiel 3 s | Row of small warm guide lights along the pad rim. | — |
| `fx-heat` → `sh-20-heat-haze` | [60,30,25,15] | — | shader | (code). | — |

### MMB-020 — Marché des Clans (`market`)

- **Ambiance** : vie, échange. **Intention** : échoppes d'artisans le long d'une route lisible.
- **Rig** : `Eye-level street view along a curved market road, vanishing at x 70%, y 50%; key light: sun from upper right filtered through hide awnings; palette #2b1d15, #8a6a48, #9ec9bd teal accent, #e5bf86.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Strip of hot sky above the market, hazy. | — |
| `l1-far` [ALPHA] | [40,20,60,35] | 0.08 | `static` | Far end of the market road: stalls stacked on terraces, distant spires. | — |
| `l2-mid` [ALPHA] | [35,25,65,55] | 0.20 | `static` | Market stalls under stretched hide awnings on bronze poles: racks of crafted armour pieces, hanging dried fauna, pottery, teal-dyed cloth, no letters on signs. | human market goods, text |
| `l3-near` [ALPHA] | [0,0,35,100] / [80,70,20,30] | 0.50 | `static` | Near: a dark awning post and hanging goods at the left edge, a crate corner bottom right. | — |
| `a1-awnings` [SHEET 8 × 1024 × 256] | [40,18,50,10] | 0.20 | `sheet` 8 i, 6 i/s | Row of hide awning edges rippling in wind, pivot top. | — |
| `a2-crowd` [SHEET 8 × 1024 × 512] | [45,42,40,20] | 0.20 | `sheet` 8 i, 6 i/s | Small crowd of Yautja civilians and artisans walking and haggling, mid-distance silhouettes with warm rim light, subtle loop. | humans, masks on civilians in excess |
| `fx-dust` → `sh-01-particles` | [40,30,50,40] | 0.22 | émetteur 25 | (partagé). | — |

### MMB-021 — Marché au crépuscule, lanternes

- **Variante** : crépuscule (`derivedFrom: MMB-020`) · **Ambiance** : fin de journée, convivialité.
- **Rig** : `Same framing as MMB-020 at dusk; key light: warm lanterns; fill: violet dusk sky; palette #160f12, #4a3036, #ffb35a, #7a5a8a.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Violet-orange dusk strip of sky. | — |
| `l1-far` [EDIT ← MMB-020/l1-far] | | 0.08 | `static` | Relight to dusk, many small lantern lights. | — |
| `l2-mid` [EDIT ← MMB-020/l2-mid] | | 0.20 | `static` | Relight to dusk, stalls lit by hanging lanterns, awnings glowing from inside. | — |
| `l3-near` [EDIT ← MMB-020/l3-near] | | 0.50 | `static` | Relight to dusk, near black. | — |
| `a1-awnings` (← MMB-020/a1) | | 0.20 | `sheet` | Réutilisé, teinte `#6a4a50`. | — |
| `a2-lanterns` [SHEET 6 × 1024 × 256] | [40,22,50,12] | 0.20 | `sheet` 6 i, 4 i/s | Row of hanging bone-and-hide lanterns glowing warm and swaying, pivot top. | — |
| `fx-fireflies` → `sh-01-particles` | [40,20,50,40] | 0.20 | émetteur 15 | (partagé) lucioles ambrées. | — |

### MMB-022 — Forges Profondes (`forges`)

- **Ambiance** : puissance, artisanat. **Rig** : `Interior wide view of a cavernous forge hall; floor line at 70%; key light: molten metal channel and furnace at the right, orange-red; palette #120a07, #4a2818, #ff6a2a, #ffc070.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dark smoky upper vault of a forge cavern, chimney openings glowing faintly at the top right. | — |
| `l1-far` [ALPHA] | [30,10,70,60] | 0.08 | `static` | Rows of furnaces carved into the back wall, chains, bronze bellows, in smoke. | — |
| `l2-mid` [ALPHA] | [45,35,55,40] | 0.20 | `static` | Great furnace mouth at x 75% and a channel of molten metal flowing toward the left across the floor, anvils and quenching troughs. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near left: dark pillar with tools hanging. | — |
| `a1-molten` [TILE] | [45,62,55,6] | 0.20 | `scroll` 12 px/s | Flowing molten metal surface strip, bright orange-yellow crust patterns. | — |
| `a2-smith` [SHEET 8 × 512 × 512] | [64,38,10,20] | 0.20 | `sheet` 8 i, 8 i/s | Yautja smith in leather apron hammering a glowing blade on an anvil, side view facing left, hammer cycle with spark on impact frame. | — |
| `fx-sparks` → `sh-01-particles` | [60,35,25,25] | 0.20 | émetteur synchronisé à l'impact | (partagé). | — |

### MMB-023 — Sous-Cité (`undercity`)

- **Ambiance** : secret, témoins. **Rig** : `Low eye-level view inside a maintenance gallery; vanishing at x 68%; key light: violet-blue bioluminescent fungus and one warm lamp; palette #0c0a12, #2c2640, #a494ce, #e0a060.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Far end of a vaulted tunnel, soft violet glow. | — |
| `l1-far` [ALPHA] | [40,15,60,60] | 0.08 | `static` | Tunnel arches receding, old pipes, refuge niches with hide curtains. | — |
| `l2-mid` [ALPHA] | [35,10,65,75] | 0.20 | `static` | Gallery walls with bronze ducts, a narrow stair going up, a warm lamp at a doorway at x 75%. | — |
| `l3-near` [ALPHA] | [0,0,100,100] | 0.50 | `static` | Near: dark arch frame and dripping pipes, black. | — |
| `a1-witness` [SHEET 6 × 512 × 1024] | [73,38,5,22] | 0.20 | `sheet` 6 i, 3 i/s | Hooded Yautja exile half-hidden in a doorway, silhouette with violet rim, slight head turn. | Bad Blood markings explicit |
| `a2-drips` [SHEET 8 × 256 × 512] | [55,10,6,30] | 0.20 | `sheet` 8 i, 10 i/s | Water drips falling from a pipe, pivot top. | — |
| `fx-spores` → `sh-01-particles` | [40,20,50,50] | 0.20 | émetteur 20 | (partagé) spores violettes. | — |

### MMB-024 — Esplanade des Trophées (`esplanade`)

- **Ambiance** : fierté, mémoire des prises. **Intention** : l'entrée du Mausolée y est aussi (`mausoleum-service`).
- **Rig** : `Wide elevated view across a ceremonial plaza; horizon at 48%; key light: golden late sun from right; palette #2a1d14, #9a7040, #d9c28a, #5a4a5a.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Golden late afternoon sky. | — |
| `l1-far` [ALPHA] | [25,25,75,25] | 0.07 | `static` | City terraces and the Memory House on the far left in shadow, citadel far right. | — |
| `l2-mid` [ALPHA] | [40,30,60,45] | 0.18 | `static` | Plaza lined with tall trophy pylons of bronze and basalt displaying alien beast skulls (no human skulls), a monumental mausoleum facade at x 75% with closed stone doors. | human skulls, gore |
| `l3-near` [ALPHA] | [0,62,100,38] | 0.48 | `static` | Near: steps and a low wall, dark. | — |
| `a1-banners` → `sh-10-clan-banner` ×3 | [55/68/90,15,5,22] | 0.18 | `sheet` décalées | (partagé). | — |
| `a2-visitor` → `sh-12-hunter-standing` | [62,42,5,20] | 0.18 | `sheet` | (partagé). | — |
| `fx-dust` → `sh-01-particles` | plein cadre | 0.25 | émetteur 30 | (partagé). | — |

### MMB-025 — Terrasses des Chasseurs (`terraces`)

- **Ambiance** : mobilité, entraînement libre. **Rig** : `Elevated view of stepped training terraces with jungle-green accents; horizon at 42%; key light: morning sun upper right; palette #22201a, #6c7a4a, #a8c98a, #e0c48a.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Clear morning sky with high haze. | — |
| `l1-far` [ALPHA] | [20,25,80,25] | 0.07 | `static` | Distant city skyline and hills. | — |
| `l2-mid` [ALPHA] | [35,30,65,50] | 0.18 | `static` | Stepped stone terraces with climbing posts, target hides, camouflage training screens of woven grass, small trees with green leaves. | firearms targets |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: terrace edge and planter, dark. | — |
| `a1-climber` [SHEET 8 × 512 × 1024] | [66,20,7,30] | 0.18 | `sheet` 8 i, 6 i/s | Young hunter climbing a tall post, climb loop, silhouette with rim light. | — |
| `a2-target-hide` [SHEET 6 × 256 × 512] | [80,32,4,14] | 0.18 | `sheet` 6 i, 5 i/s | Hanging hide target swinging after being hit, pivot top. | — |
| `fx-leaves` → `sh-01-particles` | [40,10,55,50] | 0.25 | émetteur 10 | (partagé) feuilles, teinte verte. | — |

### MMB-026 — Domaine des Clans (`clans`)

- **Ambiance** : diplomatie, repos. **Rig** : `Eye-level view of a courtyard of clan lodges; horizon at 45%; key light: soft late sun right; palette #1f1d1c, #4e6a72, #8bbaca, #d4a870.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Soft pale sky with long clouds. | — |
| `l1-far` [ALPHA] | [25,20,75,30] | 0.07 | `static` | Several lodges of different clans in the distance, each with a different banner colour silhouette. | — |
| `l2-mid` [ALPHA] | [40,30,60,45] | 0.18 | `static` | Delegation lodge with wide steps, healing pool under a canopy, bronze tables of the delegations. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: pool rim and canopy shadow. | — |
| `a1-banners` → `sh-10-clan-banner` ×3 | variées | 0.07 | `sheet` | (partagé) teintes `#4e6a72`, `#8a3a2a`, `#b89a50`. | — |
| `a2-pool` → `sh-17-water-shimmer` | [50,60,35,5] | 0.18 | `scroll` | (partagé). | — |
| `fx-steam` → `sh-02-fog-band` | [50,52,35,10] | 0.18 | `scroll` 3 px/s | (partagé) vapeur des bains, 0,3. | — |

### MMB-027 — Bastion des Enforcers (`enforcers`)

- **Ambiance** : justice, rigueur. **Rig** : `Low-angle view up at a fortress gate; horizon at 60%; key light: cold overcast light; palette #18191b, #4a4c50, #c3b8b0, #8a3a2a accent.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Overcast grey sky, heavy clouds moving. | — |
| `l1-far` [ALPHA] | [35,5,65,55] | 0.08 | `static` | Massive bastion walls of grey stone and dark bronze, narrow vertical slits, austere. | — |
| `l2-mid` [ALPHA] | [50,30,45,40] | 0.20 | `static` | Gate with two guard statues of masked hunters holding spears, chains, a hanging cage. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.50 | `static` | Near: stone steps, dark. | — |
| `a1-guard` → `sh-12-hunter-standing` | [66,38,5,22] | 0.20 | `sheet` | (partagé) Enforcer en faction, teinte `#5a5050`. | — |
| `a2-cage` [SHEET 6 × 256 × 512] | [80,15,5,18] | 0.20 | `sheet` 6 i, 3 i/s | Empty hanging iron-bronze cage swaying slightly on its chain, pivot top. | prisoner |
| `fx-rain` → `sh-04-rain` | plein cadre | 0.35 | `scroll` | (partagé) bruine, 0,2. | — |

### MMB-028 — Maison de la Mémoire (`memory`)

- **Ambiance** : registres, recueillement. **Rig** : `Interior view of a tall archive hall; floor line at 72%; key light: cold turquoise light from archive niches; palette #0c1214, #2a3c40, #99cbd1, #c09a60.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Tall back wall of an archive hall honeycombed with small niches, dim. | — |
| `l1-far` [ALPHA] | [30,0,70,70] | 0.08 | `static` | Hundreds of archive niches with crystalline data slates glowing faint turquoise, a high gallery. | readable text |
| `l2-mid` [ALPHA] | [45,30,55,45] | 0.20 | `static` | Keeper's reading table of bronze, a skull register on a plinth, glowing slates. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near left pillar, dark. | — |
| `a1-holo` [ALPHA] + `sh-11-holo-scan` | [62,22,16,22] | 0.20 | `pulse` + `scroll` | Hologram of a rotating alien beast skull above the table, turquoise, transparent. | text |
| `a2-keeper` → `sh-14-elder-staff` | [78,36,6,28] | 0.20 | `sheet` | (partagé) gardienne, miroir. | — |
| `fx-dust` → `sh-01-particles` | [40,10,50,60] | 0.20 | émetteur 20 | (partagé). | — |

### MMB-029 — Grandes Arènes (`arenas`)

- **Ambiance** : clameur. **Rig** : `Exterior view of a colossal arena wall; horizon at 55%; key light: sun from right; palette #2b1b15, #8a4f3a, #d59b8e, #e8c890.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Hot sky with tall clouds. | — |
| `l1-far` [ALPHA] | [30,10,70,50] | 0.07 | `static` | Curved colossal arena wall of red stone with arches, trophy reliefs, crowd glimpsed at the top. | — |
| `l2-mid` [ALPHA] | [45,35,55,40] | 0.18 | `static` | THE PIT entrance gate: a heavy bronze portcullis between two skull-crowned towers. | text |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: plaza stones and pennants' poles, dark. | — |
| `a1-crowd-roar` [SHEET 6 × 1024 × 256] | [35,10,60,8] | 0.07 | `sheet` 6 i, 6 i/s | Tiny crowd silhouettes at the top rim raising arms. | — |
| `a2-banners` → `sh-10-clan-banner` ×2 | [55,18,5,22] / [85,18,5,22] | 0.18 | `sheet` | (partagé) teinte `#a04a3a`. | — |
| `fx-dust` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-030 — Temple des Rites (`temple`)

- **Ambiance** : spiritualité, rang. **Rig** : `Low eye-level view up a long stair to a temple; horizon at 62%; key light: sun behind the temple at upper right (backlight); palette #1c1820, #4c4060, #c5b6db, #f0c890.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Pale lavender sky with radiant backlight behind the temple position at upper right. | — |
| `l1-far` [ALPHA] | [45,5,55,55] | 0.08 | `static` | Stepped temple with three tall dark shrines on top, backlit, rim of golden light, glyph carvings without letters. | Mayan copy, readable glyphs |
| `l2-mid` [ALPHA] | [40,40,60,35] | 0.20 | `static` | Long stair with statues of Temple Guards lining both sides. | — |
| `l3-near` [ALPHA] | [0,65,100,35] | 0.50 | `static` | Near: first steps and braziers at the bottom, dark. | — |
| `a1-light-rays` [ALPHA] | [50,0,50,55] | 0.08 | `pulse` 0,6–1, 10 s | God rays fanning from behind the temple. | — |
| `a2-incense` → `sh-08-smoke-column` ×2 | [60,30,5,20] / [88,30,5,20] | 0.20 | `sheet` | (partagé) encens, teinte `#d8c8e0`. | — |
| `fx-motes` → `sh-01-particles` | [50,10,45,50] | 0.20 | émetteur | (partagé). | — |

### MMB-031 — Temple, nuit de reconnaissance

- **Variante** : nuit cérémonielle (`derivedFrom: MMB-030`) · **Clé** : `homeworld/temple` après un passage de rang (rang reconnu, `rite-keeper`).
- **Rig** : `Same framing as MMB-030 at night; key light: torches lining the stair and fire atop the temple; palette #0c0a10, #2c2438, #ff9a4a, #8a7aa8.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `pulse` étoiles | Night sky with stars and violet nebula. | — |
| `l1-far` [EDIT ← MMB-030/l1-far] | | 0.08 | `static` | Relight to night: fire glow on the summit shrines. | — |
| `l2-mid` [EDIT ← MMB-030/l2-mid] | | 0.20 | `static` | Relight to night: statues lit by torches from below. | — |
| `l3-near` [EDIT ← MMB-030/l3-near] | | 0.50 | `static` | Relight to night. | — |
| `a1-torches` → `sh-07-torch-flame` ×8 | le long de l'escalier | 0.20 | `sheet` décalées | (partagé). | — |
| `a2-summit-fire` → `sh-06-brazier-flame` | [72,8,5,8] | 0.08 | `sheet` | (partagé). | — |
| `fx-embers` → `sh-01-particles` | [55,0,40,40] | 0.10 | émetteur | (partagé). | — |

### MMB-032 — Citadelle du Trône (`citadel`)

- **Ambiance** : pouvoir. **Rig** : `Low-angle majestic view of a citadel on a cliff; horizon at 65%; key light: sun from upper right, gold; palette #1f170f, #6a4a20, #e2c56a, #4a4050.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Dramatic golden sky with towering clouds. | — |
| `l1-far` [ALPHA] | [40,0,60,65] | 0.08 | `static` | Citadel of the Hunt King: tall crown-like towers of basalt and gold-bronze on a cliff, huge skull reliefs. | — |
| `l2-mid` [ALPHA] | [35,45,65,30] | 0.20 | `static` | Audience road climbing in switchbacks, guard posts. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.50 | `static` | Near: rock and banner base, dark. | — |
| `a1-royal-banners` → `sh-10-clan-banner` ×2 | [60,5,5,22] / [82,5,5,22] | 0.08 | `sheet` | (partagé) teinte `#c8a040`. | — |
| `a2-flyers` → `sh-18-flyer-flock` | [70,10,10,6] | 0.05 | `sheet` + `drift` | (partagé). | — |
| `fx-flyby` → `sh-15-ship-flyby` | [0,20,15,5] | 0.05 | `event` | (partagé). | — |

### MMB-033 — Citadelle, le Trône fracturé

- **Variante** : crise (`derivedFrom: MMB-032`) · **Clé proposée** : `homeworld/citadel` + acte `fractured-throne` (`HOMEWORLD_CAMPAIGN_ACTS`, actuellement `not-playable`).
- **Rig** : `Same framing as MMB-032, smoky crisis dusk; key light: red sun through smoke; fires in the city; palette #120a08, #4a1e14, #e0582a, #6a5a5a smoke.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Smoke-filled red sky, blood-red sun disc low at the right. | — |
| `l1-far` [EDIT ← MMB-032/l1-far] | | 0.08 | `static` | Relight: smoke, one tower damaged, red light. | — |
| `l2-mid` [EDIT ← MMB-032/l2-mid] | | 0.20 | `static` | Relight: fires on the road, barricades. | — |
| `l3-near` [EDIT ← MMB-032/l3-near] | | 0.50 | `static` | Relight. | — |
| `a1-smoke` → `sh-08-smoke-column` ×3 | variées | 0.08–0.20 | `sheet` | (partagé) teinte `#3a2a26`. | — |
| `a2-fires` → `sh-06-brazier-flame` ×2 | [52,58,4,6] / [78,50,4,6] | 0.20 | `sheet` | (partagé). | — |
| `fx-ash` → `sh-05-snow-ash` | plein cadre | 0.35 | `scroll` | (partagé) cendre, `#8a7a70`. | — |

### MMB-034 — Ateliers des convois (`convoy-works`)

- **Ambiance** : logistique. **Rig** : `Elevated view of a logistic yard; horizon at 40%; key light: afternoon sun right, dusty; palette #2a1e15, #8a6440, #dca574, #4a4a4a.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dusty sky. | — |
| `l1-far` [ALPHA] | [20,20,80,25] | 0.07 | `static` | Forge chimneys and quays in the distance. | — |
| `l2-mid` [ALPHA] | [35,35,65,45] | 0.18 | `static` | Yard with large sleds and hover-cradles for convoy cargo, bronze gantries, crates of hide. | trucks, wheels of human design |
| `l3-near` [ALPHA] | [0,65,100,35] | 0.48 | `static` | Near: cargo straps and stones. | — |
| `a1-gantry` [SHEET 8 × 1024 × 512] | [55,20,25,25] | 0.18 | `sheet` 8 i, 4 i/s | Gantry crane moving a cargo pod left and right, pivot top. | — |
| `a2-porters` [SHEET 8 × 512 × 512] | [50,48,12,14] | 0.18 | `sheet` 8 i, 8 i/s + `drift` | Two Yautja porters carrying a pole-slung load, walking cycle. | — |
| `fx-dust` → `sh-02-fog-band` | [0,60,100,15] | 0.3 | `scroll` | (partagé). | — |

### MMB-035 — Promenade des remparts (`rampart-walk`), coucher de soleil

- **Ambiance** : contemplation, la cité vue d'en haut. **Rig** : `View along a high rampart walkway over the city; horizon at 50%; key light: setting sun at right; palette #1e140f, #7a4628, #f2a050, #4e5070.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Large sunset, sun half below horizon at x 80%. | — |
| `l1-far` [ALPHA] | [20,40,80,20] | 0.06 | `static` | Whole city spread below in silhouette, warm lights starting. | — |
| `l2-mid` [ALPHA] | [40,30,60,45] | 0.18 | `static` | Rampart walkway receding to the right with crenels and watchtowers. | — |
| `l3-near` [ALPHA] | [0,55,100,45] | 0.48 | `static` | Near crenel and parapet, dark. | — |
| `a1-hunter` → `sh-12-hunter-standing` | [70,30,6,26] | 0.18 | `sheet` | (partagé) chasseur face au couchant. | — |
| `a2-flyers` → `sh-18-flyer-flock` | [55,20,10,6] | 0.06 | `sheet` + `drift` | (partagé). | — |
| `fx-dust` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

> Dans les variantes, une boîte vide signifie « identique au calque de base » ; un calque
> marqué `(← MMB-xxx/…)` réutilise le fichier d'une autre scène sans régénération.

---

## D. Yautja Prime — régions extérieures (`homeworld` + région V68)

Clé : `resumeLocation: "homeworld"` + `HomeworldRegionStateV68.regionId`
(`app/game/systems/homeworldRegionsV68.ts:11`). Chaque fiche peut joindre en référence le
panorama existant de la région (champ `panorama` des spécifications, l. 51-60). Teinte
d'accent = champ `accent` du code.

### MMB-036 — Marches de Cendre (`ash-marches`)

- **Ambiance** : âpreté, convois. **Intention** : Halte des Porte-Cendres, corniche des convoyeurs, brouteur cuirassé (référence : `/game/homeworld/v67/ash-causeway-vista.png`).
- **Rig** : `Wide eye-level view along a causeway over ash plains; horizon at 52%; key light: dim orange sun through ash haze at right; palette #241c18, #443830, #da9a60, #7a6a62.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Ash-laden grey-orange sky, dim sun disc at right. | — |
| `l1-far` [ALPHA] | [20,38,80,18] | 0.06 | `static` | Grey ash plains and smoking distant cones. | — |
| `l2-mid` [ALPHA] | [35,35,65,40] | 0.18 | `static` | Raised stone causeway with signal beacons on posts, sled ruts, a basalt-walled halt at x 75%. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: ash drifts and broken beacon, dark. | — |
| `a1-grazer` [SHEET 8 × 1024 × 512] | [55,45,18,14] | 0.18 | `sheet` 8 i, 5 i/s + `drift` lent | Armoured grazer beast, heavy plated back like a living boulder, slow walk cycle in profile toward the left. | dinosaur copy |
| `a2-beacon` [ALPHA] | [66,30,3,6] | 0.18 | `pulse` 0,3–1, 2 s | Warm signal glow atop a beacon post. | — |
| `fx-ash` → `sh-05-snow-ash` | plein cadre | 0.35 | `scroll` | (partagé) cendre `#9a8a80`. | — |

### MMB-037 — Désert de Verre (`glass-desert`)

- **Ambiance** : éblouissement, menace sous le sol. **Référence** : `/game/homeworld/v67/glass-processional-vista.png`.
- **Rig** : `Wide view of vitrified desert plates; horizon at 50%; key light: high sun at upper right causing glints; palette #2e241a, #514537, #dbb979, #a8d0d0 glass glints.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Bleached sky, white-hot near the horizon. | — |
| `l1-far` [ALPHA] | [25,40,75,15] | 0.06 | `static` | Arches of the Departure in the far distance, hazy. | — |
| `l2-mid` [ALPHA] | [35,45,65,35] | 0.18 | `static` | Plains of fused glass plates in amber and smoky tones, cracked, a cistern village dome at x 78%. | — |
| `l3-near` [ALPHA] | [0,62,100,38] | 0.48 | `static` | Near: shattered glass slabs. | — |
| `a1-burrower` [SHEET 8 × 512 × 256] | [55,58,12,6] | 0.18 | `event` 15–30 s | Ridge of sand and glass shards rising as an unseen burrowing predator moves underground, then subsiding. | creature visible |
| `a2-glints` [ALPHA] | [35,45,65,35] | 0.18 | `pulse` aléatoire | Small star-shaped glints on glass. | — |
| `fx-glass-dust` → `sh-02-fog-band` | [0,55,100,18] | 0.3 | `scroll` 25 px/s | (partagé) poussière de verre, `#e0d0a0`. | — |

### MMB-038 — Jungle des Piliers (`pillar-jungle`)

- **Ambiance** : hauteur, guet. **Rig** : `View between giant stone pillars covered in jungle; horizon hidden; key light: sun shafts from upper right; palette #142018, #354437, #83ba79, #d8d090.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Misty green depths, bright sky glimpses at top right. | — |
| `l1-far` [ALPHA] | [25,0,75,80] | 0.08 | `static` | Giant rock pillars with trees on their tops, rope walkways between them. | — |
| `l2-mid` [ALPHA] | [45,15,55,55] | 0.20 | `static` | Terrace village of the High Branches on a pillar, winches, watch posts. | — |
| `l3-near` [ALPHA] | [0,0,35,100] | 0.50 | `static` | Near: vine-covered pillar at left, black. | — |
| `a1-stalker` [SHEET 8 × 512 × 256] | [70,40,8,6] | 0.20 | `event` 20–40 s | Six-legged stalker creature creeping along a branch, crawl cycle, silhouette. | — |
| `a2-walkway` [SHEET 6 × 1024 × 256] | [50,25,25,8] | 0.20 | `sheet` 6 i, 3 i/s | Rope walkway swaying gently, pivot both ends. | — |
| `fx-mist` → `sh-02-fog-band` | [0,50,100,25] | 0.15 | `scroll` | (partagé). | — |

### MMB-039 — Marais Luminescents (`luminous-marshes`)

- **Ambiance** : mystère calme. **Référence** : `/game/backgrounds/swamp-depth-v8.png`.
- **Rig** : `Eye-level view over still marsh water at dusk; horizon at 50%; key light: bioluminescent teal from water plants; fill: dim violet sky; palette #0c1614, #29483e, #6cd3b3, #5a4a70.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dusk violet sky reflected in still water. | — |
| `l1-far` [ALPHA] | [25,35,75,20] | 0.07 | `static` | Root-trees with hanging moss on the horizon. | — |
| `l2-mid` [ALPHA] | [40,35,60,35] | 0.18 | `static` | Stilt houses of the Root Vigil on a causeway of roots, teal lights. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: reeds and glowing water plants. | — |
| `a1-water` → `sh-17-water-shimmer` | [30,55,70,8] | 0.25 | `scroll` | (partagé) teinte `#6cd3b3`. | — |
| `a2-ripples` [SHEET 8 × 512 × 256] | [60,60,10,5] | 0.25 | `sheet` 8 i, 8 i/s | Concentric ripples spreading on dark water, glowing teal edges. | — |
| `fx-spores` → `sh-01-particles` | [35,30,60,40] | 0.2 | émetteur | (partagé) spores turquoise. | — |

### MMB-040 — Chaîne des Orages (`storm-chain`)

- **Ambiance** : vent, vertige. **Rig** : `View across ravines and rope bridges in a mountain chain; horizon at 45%; key light: flash-lit storm, cold; palette #14171c, #38414b, #a7b9d2, #e0e8f0.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Dark storm clouds with bright breaks. | — |
| `l1-far` [ALPHA] | [25,20,75,40] | 0.07 | `static` | Jagged peaks. | — |
| `l2-mid` [ALPHA] | [40,30,60,45] | 0.18 | `static` | Refuge of the Three Winds with houses turned away from wind, bridges over ravines. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: cliff edge and a weather vane post. | — |
| `a1-lightning` → `sh-16-lightning` | [55,5,15,30] | 0.05 | `event` | (partagé). | — |
| `a2-glider` [SHEET 8 × 512 × 256] | [65,20,10,6] | 0.10 | `sheet` + `drift` | Armoured glider creature with stiff feathered plates soaring, wing cycle. | — |
| `fx-rain` → `sh-04-rain` | plein cadre | 0.35 | `scroll` | (partagé). | — |

### MMB-041 — Côte des Léviathans (`leviathan-coast`)

- **Ambiance** : houle, démesure. **Référence** : `/game/backgrounds/ocean-depth-v8.png`.
- **Rig** : `View from a cliff over a stormy sea coast; horizon at 48%; key light: silver sun through clouds at right; palette #10181c, #344b51, #68b5cb, #d0d8d0.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Grey-silver sky, sun rays on the sea. | — |
| `l1-far` [ALPHA] | [20,44,80,10] | 0.05 | `static` | Sea horizon with a vast dark back of a leviathan barely breaking the surface. | — |
| `l2-mid` [ALPHA] | [40,35,60,40] | 0.18 | `static` | Port of the Long Tides: quays separated from streets, cliff houses. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: wet rocks. | — |
| `a1-surf` [SHEET 8 × 1024 × 256] | [30,60,70,10] | 0.30 | `sheet` 8 i, 8 i/s | Surf waves breaking on rocks, foam. | — |
| `a2-leviathan` [ALPHA] | [60,44,20,5] | 0.05 | `event` 40–90 s : monte/descend 8 s | Huge dark sea creature back with ridge plates emerging from water. | — |
| `fx-spray` → `sh-02-fog-band` | [0,55,100,20] | 0.3 | `scroll` | (partagé) embruns. | — |

### MMB-042 — Grottes Thermiques (`thermal-caves`)

- **Ambiance** : chaleur moite. **Rig** : `Interior cavern view; floor line at 70%; key light: orange lava glow at right; palette #140c0a, #4a3532, #ed9562, #c8c0b8 steam.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Deep cavern back wall glowing faint orange. | — |
| `l1-far` [ALPHA] | [25,10,75,65] | 0.08 | `static` | Galleries with fumaroles and pipes. | — |
| `l2-mid` [ALPHA] | [40,35,60,40] | 0.20 | `static` | Enclave of the Low Forges in cool pockets, mineral deposits white. | — |
| `l3-near` [ALPHA] | [0,0,100,100] | 0.50 | `static` | Near: stalactite frame. | — |
| `a1-steam` → `sh-09-steam-burst` ×2 | [60,40,6,14] / [82,45,6,14] | 0.20 | `event` | (partagé). | — |
| `a2-lava` [TILE] | [50,62,50,5] | 0.20 | `scroll` | Slow lava stream. | — |
| `fx-haze` → `sh-20-heat-haze` | — | — | shader | (code). | — |

### MMB-043 — Couronne Froide (`cold-crown`)

- **Ambiance** : silence glacé. **Rig** : `View across high snow massifs; horizon at 50%; key light: cold low sun at right; palette #141c22, #455760, #b5dae0, #f0f4f4.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Pale cold sky. | — |
| `l1-far` [ALPHA] | [20,20,80,35] | 0.06 | `static` | Huge peaks with snow plumes. | — |
| `l2-mid` [ALPHA] | [40,35,60,40] | 0.18 | `static` | Viaduct of the Crown, village with vestibules, snow fences. | — |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: snowdrift and frozen rope of an old expedition. | — |
| `a1-plume` [SHEET 8 × 1024 × 256] | [55,20,30,8] | 0.06 | `sheet` | Snow plume blowing off a peak crest. | — |
| `a2-carnivore` [SHEET 8 × 512 × 256] | [70,55,10,6] | 0.18 | `event` | Thick-furred carnivore walking in snow, silhouette. | — |
| `fx-snow` → `sh-05-snow-ash` | plein cadre | 0.35 | `scroll` | (partagé). | — |

### MMB-044 — Ruines de la Première Cité (`first-city-ruins`)

- **Ambiance** : patrimoine, pièges. **Référence** : `/game/backgrounds/ruins-depth-v8.png`.
- **Rig** : `View down an avenue of steles in ruins; horizon at 50%; key light: late sun at right; palette #1e1a14, #474035, #c2aa7d, #6a8aa0 sentinel light.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dusty gold sky. | — |
| `l1-far` [ALPHA] | [30,20,70,35] | 0.07 | `static` | Ruined monumental gates. | — |
| `l2-mid` [ALPHA] | [40,30,60,45] | 0.18 | `static` | Avenue of carved steles, archive camp tents on separate platforms. | readable inscriptions |
| `l3-near` [ALPHA] | [0,60,100,40] | 0.48 | `static` | Near: fallen stele. | — |
| `a1-sentinel` [ALPHA] | [60,30,25,20] | 0.18 | `drift` rotation ±20°, 8 s | Pale blue scanning beam cone from an ancient sentinel device. | — |
| `a2-dust` → `sh-02-fog-band` | [0,55,100,20] | 0.3 | `scroll` | (partagé). | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-045 — Réserve Interdite (`forbidden-reserve`)

- **Ambiance** : confinement, malaise. **Rig** : `View from an observation gallery over containment pens in a dark jungle; horizon at 45%; key light: violet floodlights; palette #120e16, #3d3547, #bd78b6, #c8e0c0.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dark overcast sky with violet glow. | — |
| `l1-far` [ALPHA] | [20,30,80,30] | 0.07 | `static` | Dark jungle canopy. | — |
| `l2-mid` [ALPHA] | [40,35,60,40] | 0.18 | `static` | Containment pens with bronze bars and energy fences, observation towers. | — |
| `l3-near` [ALPHA] | [0,55,100,45] | 0.48 | `static` | Near: gallery railing. | — |
| `a1-fence` [ALPHA] + `sh-11-holo-scan` | [45,50,50,10] | 0.18 | `pulse` | Energy fence shimmer violet. | — |
| `a2-searchlight` [ALPHA] | [50,10,30,40] | 0.10 | `drift` rotation | Searchlight beam sweeping. | — |
| `fx-mist` → `sh-03-ground-mist` | [0,60,100,15] | 0.3 | `scroll` | (partagé). | — |

---

## E. Vaisseau personnel (`deck` + salle)

Clé : `resumeLocation: "deck"` (libellé « Vaisseau personnel ») + `ShipRoomId`
(`app/game/systems/progression.ts:34`). Le modèle de coque dépend du joueur
(`shipCatalogue`) : ces fonds montent l'intérieur, jamais une coque précise vue de dehors.
Rig commun : *dark bronze ribbed interior, turquoise guide lights, warm amber accents*.

### MMB-046 — Passerelle et carte (`bridge-map`), orbite de Yautja Prime

- **Rig** : `Interior view of a ship bridge facing a large viewport; floor line at 72%; key light: planet glow through viewport at right; palette #0a0d10, #2a2a2a, #6fe0d0, #e0a060.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` lent | Space view of Yautja Prime, amber planet with clouds, stars. | — |
| `l1-far` [ALPHA] | [0,0,100,100] | 0.08 | `static` | Ship bridge viewport frame of organic bronze ribs, open window area transparent. | — |
| `l2-mid` [ALPHA] | [45,45,55,35] | 0.20 | `static` | Command console and star-map table. | readable data |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near: pilot seat back, dark. | — |
| `a1-holomap` [ALPHA] + `sh-11-holo-scan` | [55,30,25,25] | 0.20 | `pulse` + rotation | Holographic star map sphere, red, glyphs abstract. | text |
| `a2-lights` [ALPHA] | [40,40,60,30] | 0.20 | `pulse` | Turquoise guide lights. | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-047 — Passerelle en transit

- **Variante** : transit (`derivedFrom: MMB-046`) · **Clé** : `deck/bridge-map` quand le joueur est en voyage (à confirmer).
- **Rig** : `Same framing as MMB-046, deep space transit; palette #05060a, #1a2028, #9fe8ff, #e0a060.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Deep space with a nebula. | — |
| `l1-far` (← MMB-046/l1-far) | | 0.08 | `static` | Réutilisé, teinte `#1a2028`. | — |
| `l2-mid` [EDIT ← MMB-046/l2-mid] | | 0.20 | `static` | Relight: cold blue starlight. | — |
| `l3-near` (← MMB-046/l3-near) | | 0.50 | `static` | Réutilisé. | — |
| `a1-starstreaks` [TILE] | [40,0,60,60] | 0.05 | `scroll` 200 px/s | Star streaks for fast travel. | — |
| `a2-holomap` (← MMB-046/a1) | | 0.20 | `pulse` | Réutilisé. | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-048 — Hangar personnel (`hangar`)

- **Rig** : `Interior side view of a ship hangar; floor line at 70%; key light: open bay at right; palette #0c0e10, #2a2620, #6fe0d0, #d0a060.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Space through open bay. | — |
| `l1-far` [ALPHA] | [0,0,100,70] | 0.08 | `static` | Hangar back wall with bay opening at right. | — |
| `l2-mid` [ALPHA] | [45,35,55,40] | 0.20 | `static` | Drop pod in its cradle, cables. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near: dark rib. | — |
| `a1-forcefield` [ALPHA] + `sh-11-holo-scan` | [70,10,25,55] | 0.10 | `pulse` | Faint turquoise bay energy shield. | — |
| `a2-steam` → `sh-09-steam-burst` | [60,55,5,8] | 0.20 | `event` | (partagé). | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-049 — Armurerie (`armory`)

- **Rig** : `Interior view of armory; floor line at 72%; key light: amber spotlights from above at right; palette #0e0c0a, #3a2a1e, #e0a060, #6fe0d0.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dark bronze back wall. | — |
| `l1-far` [ALPHA] | [30,0,70,70] | 0.08 | `static` | Wall racks with smart disc, combistick, spear, wrist blades. | firearms |
| `l2-mid` [ALPHA] | [45,30,55,45] | 0.20 | `static` | Armour stand with mask and plates. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near rib. | — |
| `a1-spot` [ALPHA] | [55,0,30,60] | 0.10 | `pulse` | Amber light cone. | — |
| `a2-mask-glint` [ALPHA] | [62,30,6,8] | 0.20 | `event` | Glint on mask. | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-050 — Salle des trophées (`trophy-hall`)

- **Rig** : `Interior trophy gallery; floor line at 72%; key light: narrow warm spotlights; palette #0c0a08, #3a2818, #e0b070, #4a6a70.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dark ribbed wall. | — |
| `l1-far` [ALPHA] | [30,0,70,70] | 0.08 | `static` | Rows of display niches with beast skulls and a xenomorph skull. | human skulls in focus |
| `l2-mid` [ALPHA] | [45,30,55,45] | 0.20 | `static` | Central pedestal with a prized skull. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near rib. | — |
| `a1-spots` [ALPHA] | [40,0,60,60] | 0.10 | `pulse` | Spotlights. | — |
| `a2-hunter` → `sh-12-hunter-standing` | [70,35,6,26] | 0.20 | `sheet` | (partagé). | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-051 — Infirmerie (`medbay`)

- **Rig** : `Interior medical bay; floor line at 72%; key light: pale green clinical light; palette #0a100e, #2a3a36, #9fe0c0, #d0d8d0.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dark wall with sterile glass chambers. | — |
| `l1-far` [ALPHA] | [30,0,70,70] | 0.08 | `static` | Surgical rails, glass chambers. | red crosses |
| `l2-mid` [ALPHA] | [45,35,55,40] | 0.20 | `static` | Medical bed and med kit open. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near rib. | — |
| `a1-vitals` [ALPHA] + `sh-11-holo-scan` | [60,25,15,15] | 0.20 | `pulse` | Holographic vitals display, abstract. | numbers |
| `a2-liquid` [SHEET 8 × 256 × 512] | [80,20,5,20] | 0.08 | `sheet` | Bubbles rising in a green glass tank. | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-052 — Salle d'entraînement (`training`)

- **Rig** : `Interior training hall; floor line at 72%; key light: red ember backlights; palette #100808, #3a1e18, #e05a3a, #d0a070.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Ribbed wall with ember lights. | — |
| `l1-far` [ALPHA] | [30,0,70,70] | 0.08 | `static` | Training fixtures recesses. | — |
| `l2-mid` [ALPHA] | [45,35,55,40] | 0.20 | `static` | Sparring floor with markings. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near rib. | — |
| `a1-holo-prey` [ALPHA] + `sh-11-holo-scan` | [60,30,12,30] | 0.20 | `pulse` | Red hologram of a prey creature for simulated hunt. | humans |
| `a2-hunter` → `sh-12-hunter-standing` | [75,35,6,26] | 0.20 | `sheet` | (partagé). | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

### MMB-053 — Archives du vaisseau (`archives`)

- **Rig** : `Interior archive room; floor line at 72%; key light: cool turquoise data slits; palette #080c10, #1e2a30, #6fe0d0, #c09060.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `static` | Dark wall with niches. | — |
| `l1-far` [ALPHA] | [30,0,70,70] | 0.08 | `static` | Archive niches with crystals. | text |
| `l2-mid` [ALPHA] | [45,35,55,40] | 0.20 | `static` | Archive console. | — |
| `l3-near` [ALPHA] | [0,0,30,100] | 0.50 | `static` | Near rib. | — |
| `a1-holo` [ALPHA] + `sh-11-holo-scan` | [55,25,20,20] | 0.20 | `pulse` | Hologram of a planet. | — |
| `a2-data` [ALPHA] | [30,10,70,50] | 0.08 | `pulse` | Data slits glowing. | — |
| `fx-motes` → `sh-01-particles` | plein cadre | 0.25 | émetteur | (partagé). | — |

---

## F. Vaisseau de clan AVP (`clan-ship`)

Clé : `resumeLocation: "clan-ship"` + `ClanShipDockingState.status` et `roomId`
(`app/game/systems/clanShipDocking.ts:6-21`). **Joindre en référence** le fond existant de la
salle (`public/game/clan-ship/interiors/<salle>-v1.webp`) pour l2/l1 : mêmes matières, même
lumière ; le menu en fait une version cadrée et animée. Rig commun repris de
`art-source/clan-ship-v1/generation.json` : *dark weathered bronze and charcoal metal, pale
turquoise guide lights, warm amber edge lights*.

### MMB-054 — Approche du vaisseau de clan (`status: approach`)

- **Rig** : `Space view of a 1 km clan mothership; key light: star at right; palette #05070a, #2a2420, #e0a060, #6fe0d0.`

| Calque | Boîte | Prof. | Animation | Prompt (EN) | neg+ |
| --- | --- | --- | --- | --- | --- |
| `l0-sky` [PLATE] | plein cadre | 0.02 | `drift` | Starfield with a gas giant. | — |
| `l1-far` [ALPHA] | [35,15,65,50] | 0.07 | `static` | Clan mothership shaped like marine predator, bronze hull. | human ship |
| `l2-mid` [ALPHA] | [55,30,20,15] | 0.20 | `drift` | Personal ship approaching. | — |
| `l3-near` [ALPHA] | [0,60,40,40] | 0.50 | `static` | Asteroid debris. | — |
| `a1-lights` [ALPHA] | [35,15,65,50] | 0.07 | `pulse` | Hull lights. | — |
| `a2-engine` [ALPHA] | [62,34,4,4] | 0.20 | `pulse` | Engine glow. | — |
| `fx-stars` → `sh-01-particles` | plein cadre | 0.02 | émetteur | (partagé). | — |

### MMB-055 à MMB-061 — Intérieurs (`hangar`, `conseil`, `armurerie`, `trophees`, `soins`, `archives`, `entrainement`)

Même structure ; la référence obligatoire est le fond existant de la salle.

| Id | `roomId` | Intention | Élément animé `a1` (prompt EN) | Élément `a2` |
| --- | --- | --- | --- | --- |
| MMB-055 | `hangar` | Hangar colossal, baie étoilée | Distant clan dropship gliding out through the starfield bay (`drift`). | `sh-09-steam-burst` |
| MMB-056 | `conseil` | Conseil, alcôves vides | Holographic star chart ring rotating slowly in the inset relief (`pulse` + rotation). | `sh-14-elder-staff` |
| MMB-057 | `armurerie` | Armurerie aux voûtes | Furnace glow pulsing in recessed vaults (`pulse`). | `sh-06-brazier-flame` |
| MMB-058 | `trophees` | Galerie des trophées | Narrow amber spotlights flickering on bone silhouettes (`pulse`). | `sh-12-hunter-standing` |
| MMB-059 | `soins` | Infirmerie clinique | Bubbles in vertical glass chambers (`sheet` 8 i). | `sh-11-holo-scan` |
| MMB-060 | `archives` | Voûte mémoire | Turquoise data slits flowing upward (`scroll`). | `sh-11-holo-scan` |
| MMB-061 | `entrainement` | Salle d'entraînement | Two sparring hunters silhouettes in red backlight (`sheet` 8 i). | `sh-01-particles` |

Calques de ces sept fiches (identiques en structure, détaillés dans le manifeste) :
`l0-sky` [PLATE] mur du fond de la salle d'après la référence · `l1-far` [ALPHA] architecture
haute · `l2-mid` [ALPHA] le cœur de la salle à x 60–85 % · `l3-near` [ALPHA] côte de bronze à
gauche, noire · `a1`, `a2` ci-dessus · `fx` poussières `sh-01`. Rig commun :
`Interior view of the room of an AVP-inspired clan mothership, floor seam at 62%, cool turquoise light from the rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.`

---

## G. Arrivée sur planète (`planet-arrival`)

Clé : `resumeLocation: "planet-arrival"` + planète (`ECOLOGY_V8_PLANET_IDS`,
`app/game/ecologyV8.ts:22`). **Biomes déduits du nom, à vérifier** contre `ecologyV8.ts`
avant génération.

| Id | Planète | Variante | Biome proposé | `a1` | `a2` |
| --- | --- | --- | --- | --- | --- |
| MMB-062 | `oseris-iv` | jour | jungle tempérée dense | `sh-18-flyer-flock` | drop pod fumant (`sh-08`) |
| MMB-063 | `oseris-iv` | nuit (`derivedFrom` 062) | jungle de nuit, lucioles | `sh-01` lucioles | `sh-13-hunter-crouched` |
| MMB-064 | `nivalis-k` | blizzard | glace et neige | `sh-05` neige | `sh-02` brouillard |
| MMB-065 | `cinder-12` | éruption | volcanique, coulées | coulée de lave `TILE` | `sh-08` fumée |
| MMB-066 | `naraka-delta` | crépuscule | delta marécageux brûlant | `sh-17` eau | `sh-03` brume |
| MMB-067 | `serekh-9` | midi | désert de dunes rouges | rafale de sable `TILE` | `sh-20` chaleur |
| MMB-068 | `pelagos-m` | houle | archipel océanique | vagues `SHEET` | `sh-02` embruns |
| MMB-069 | `mycora-v` | brume | forêt de champignons géants | `sh-01` spores | `sh-03` brume |
| MMB-070 | `acheron-sigma` | jour | roche noire, ciel orageux | `sh-16` éclairs | `sh-04` pluie |
| MMB-071 | `acheron-sigma` | orage (`derivedFrom` 070) | idem, ciel en furie | `sh-16` | `sh-04` |

Calques : `l0-sky` ciel de la planète · `l1-far` horizon · `l2-mid` paysage focal à x 55–85 %
avec la capsule d'arrivée · `l3-near` premier plan sombre · `a1`, `a2` · `fx`. Les prompts
complets sont dans le manifeste.

---

## H. Chasse suspendue (`mission`)

Clé : `resumeLocation: "mission"` (`hasActiveHunt`, libellé « Chasse suspendue »).

| Id | Variante | Intention | `a1` | `a2` |
| --- | --- | --- | --- | --- |
| MMB-072 | pluie | chasseur camouflé sur une branche, proie hors champ | `sh-19-cloak-shimmer` sur `sh-13` | `sh-04` pluie |
| MMB-073 | nuit | chasseur sur une falaise, feux d'un camp lointain | `sh-12-hunter-standing` | lueur de camp `pulse` |

---

## I. Xeno Prime — Berceau enfoui (`buried-cradle`)

Clé : `resumeLocation: "buried-cradle"` + salle (`CRADLE_ROOM_IDS` 01–12) ou raccourci
(`perch-forest`, `fault-river`, `roots-fault`, `app/game/systems/buriedCradle.ts:13-15`).
Rig commun : *alien world under a sickly sky, resin and bone-like hive textures; xenomorphs
glossy black; acid green-yellow accents used sparingly*. NEG-LORE obligatoire.

| Id | Clé fine | Variante | Intention | `a1` | `a2` |
| --- | --- | --- | --- | --- | --- |
| MMB-074 | salles 01–03 | arrivée | surface de Xeno Prime, entrée du Berceau dans une falaise résineuse | `sh-15-ship-flyby` (vaisseau qui repart) | `sh-03` brume |
| MMB-075 | `perch-forest` | crépuscule | forêt de perchoirs pétrifiés, silhouettes de drones accrochées | drone qui se déplie (`event`) | `sh-02` brouillard |
| MMB-076 | `fault-river` | nuit | rivière souterraine dans une faille, reflets verts | `sh-17` eau | gouttes `SHEET` |
| MMB-077 | `roots-fault` / salles 10–11 | profondeur | ruche organique, œufs en rangées | œuf qui palpite (`pulse`) | `sh-03` brume |
| MMB-078 | salle 12 | après la reine (clé proposée : reine tuée) | chambre vide, crête arrachée, acide qui fume | fumée d'acide `sh-08` teinte verte | `sh-12` chasseur de dos |

## J. Château du Roi — système Wolf (`wolf-castle`)

Clé : `resumeLocation: "wolf-castle"` + `WolfCastleRoomId` (`app/game/systems/wolfCastle.ts:11`).
Rig commun : *royal Yautja architecture, black stone and gold-bronze, red ceremonial cloth,
cold starlight from a vast window*.

| Id | `roomId` | Intention | `a1` | `a2` |
| --- | --- | --- | --- | --- |
| MMB-079 | `royal-berth` | amarrage : ton vaisseau arrimé à la forteresse spatiale | lumières d'amarrage `pulse` | `sh-15` navette |
| MMB-080 | `royal-gallery` | galerie des trophées royaux | `sh-07` torches | `sh-10` bannières royales |
| MMB-081 | `royal-audience` | salle d'audience, trône vide sous un dais | `sh-06` braseros | garde `sh-12` |
| MMB-082 | `royal-court` | cour intérieure sous la verrière | `sh-17` bassin | `sh-18` faune captive |

## K. Réserve de chasse (`game-reserve`)

Clé : `resumeLocation: "game-reserve"` + version de terrain (`gameReserveV66Name()`,
`app/game/systems/gameReserveV66.ts:105` : Vharuun, Avar'Kesh pour la version 4).
Vharuun est une réserve originale, pas une planète canonique.

| Id | Terrain | Variante | Intention | `a1` | `a2` |
| --- | --- | --- | --- | --- | --- |
| MMB-083 | Vharuun | jour | belvédère de la réserve (`gameReserveLookoutV104`) | `sh-18` vol | `sh-13` chasseur au guet |
| MMB-084 | Vharuun | crépuscule | zone d'extraction, balise d'extraction | balise `pulse` | `sh-08` fumée signal |
| MMB-085 | Vharuun | pluie | secteur fluvial, gué | `sh-17` eau | `sh-04` pluie |
| MMB-086 | Vharuun | nuit | combattants armés au loin autour d'un feu | `sh-06` feu | `sh-19` camouflage |
| MMB-087 | Avar'Kesh | jour | terrain V4, plateau rocheux | `sh-18` | `sh-02` |

## L. Warp — époques canon (clé proposée)

Pas de `resumeLocation` dédié : clé proposée `deck` + branche Warp active (W-01 → W-05,
Bible § L-10). Aucun personnage de film ; le chasseur reste une silhouette.

| Id | Branche | Intention | `a1` | `a2` |
| --- | --- | --- | --- | --- |
| MMB-088 | W-01 Scandinavie 841 | fjord en hiver, longhouses, drakkar | `sh-05` neige | `sh-08` fumée |
| MMB-089 | W-02 Japon 1629 | château de nuit, cerisiers, lune | pétales `sh-01` | `sh-07` lanternes |
| MMB-090 | W-03 port 1715 | port caribéen, voiliers, brume | `sh-17` eau | `sh-02` brume |
| MMB-091 | W-04 Grandes Plaines 1719 | prairie, bisons au loin, ciel immense | herbes `SHEET` | `sh-18` oiseaux (terrestres) |
| MMB-092 | W-05 1942 | aérodrome du désert nord-africain | avion qui passe `drift` | `sh-20` chaleur |

## M. Modes et archives

Clé : sous-menus `data-campaign-menu="modes"` / `"archives"` ou dernier mode joué.

| Id | Mode / lieu | Clé dans le code | Intention | `a1` | `a2` |
| --- | --- | --- | --- | --- | --- |
| MMB-093 | The Pit, arène | `MainMenuGameModeV81 = 'the-pit'` | fosse de duel vue des gradins | foule `SHEET` | `sh-06` braseros |
| MMB-094 | The Pit, couloir du roster | `the-pit` | couloir des combattants, grille | `sh-07` torches | `sh-12` combattant |
| MMB-095 | The Isles, Calder | `islesArchipelagoV1.json` id `calder` | métropole de nuit vue d'une falaise | lumières de ville `pulse` | `sh-04` pluie |
| MMB-096 | The Isles, Verdant | id `verdant` | jungle tropicale, Chasse inversée | `sh-19` camouflage | `sh-18` oiseaux |
| MMB-097 | The Isles, Ironhook | id `ironhook` (base et ARGOS) | base militaire, projecteurs | projecteur `drift` | `sh-04` pluie |
| MMB-098 | The Isles, Ember | id `ember` | volcan et port | `sh-08` fumée | `sh-17` eau |
| MMB-099 | Mausolée des Grandes Chasses | `mausoleum-service` (esplanade) | nef du mausolée, reproductions d'étude | `sh-07` torches | poussière `sh-01` |
| MMB-100 | Guerres des clans | `clan-war` | flotte de clans au-dessus d'une planète | `sh-15` vaisseaux | éclats de tirs `event` |

Les prompts complets des groupes F à M (rig + 6 à 7 calques chacun) sont dans le
manifeste.

---

## 8. Ordre de production conseillé

1. Bibliothèque partagée `sh-01` à `sh-18` (une fois).
2. Une scène pilote par groupe (MMB-001, 018, 046, 055) : contrôle de l'alignement des
   calques, de l'horizon et des zones de sécurité sur le vrai menu, capture d'écran dans
   `production/qa/evidence/`.
3. Scènes de base, puis variantes `derivedFrom` (édition de la base).
4. Vérification artistique par fiche : alpha propre, horizon respecté, rien de vif dans la
   colonne du menu, lisibilité de la légende.

