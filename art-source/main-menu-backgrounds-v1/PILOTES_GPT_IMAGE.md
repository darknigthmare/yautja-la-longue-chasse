# Pilotes GPT Image — fonds du menu principal (jour + nuit, plaque d'abord, acteurs vivants)

Fichier généré par `node scripts/build-menu-backgrounds-v2.mjs` à partir de `manifest.v1.json` (inchangé), de `v2-authoring.json` et de `actors-v2.json`. Ne pas éditer à la main : modifier la source et relancer.

Les prompts sont en anglais et **autonomes** : chaque bloc se colle tel quel dans ChatGPT (génération d'image) ou part dans l'API Images. Les négatifs sont repliés en une phrase « Avoid: … » (GPT Image n'a pas de champ négatif).

## Méthode : la plaque d'abord

Générer chaque calque séparément donnait des vignettes indépendantes et des empilements incohérents (`production/qa/evidence/main-menu-pilots-20261205/mmb-098-day.png`). L'essai « plaque d'abord » a fonctionné (`mmb-001-plate-first-test.png`) : on peint la scène entière, puis on en découpe les calques.

1. **Plaque de jour** : une image opaque 1536×1024 de toute la scène (`generations`). Pour une ambiance dérivée d'un autre fond (orage, aube…), édition de la plaque de jour de ce fond.
2. **Plaque de nuit** : édition de la plaque de jour « Same scene, same framing, at night » (opaque). Les paires (MMB-002 = nuit de MMB-001, MMB-019 de MMB-018, MMB-063 de MMB-062) : la plaque de nuit appartient au fond de nuit et part de la plaque de jour du fond de jour.
3. **Découpes** de chaque plaque (`edits`, l'image jointe est la plaque) : `l0-sky` opaque (ciel et brume seuls, tout ce qui est sous l'horizon remplacé par le ciel : il bouche les trous laissés entre les plans), `l1-far`, `l2-mid`, `l3-near` transparents, alignés au pixel.
4. **Exporter** : bande centrale 16:9 (1536×864 à y = 80), agrandie en 2560×1440 (Lanczos), WebP qualité 90. Les calques de rôle restent **plein cadre** (boîte [0, 0, 100, 100]). Seuls les éléments propres générés à part sont rognés à leur contenu et ajustés dans leur boîte.
5. **Éléments animés, bibliothèque partagée et acteurs** : générés à part, isolés sur fond transparent (planches de sprites).
6. **Canon visuel** (`canon-v2.json`) : les plaques peintes (`generations`), les acteurs et les éléments yautja ou xénomorphes reçoivent une ligne « House design of Yautja: The Long Hunt » (designs originaux créés pour ce jeu, jamais copiés d’un film : anatomie, équipement par rang, chiens, vaisseaux, architecture, créatures Kainde Amedha, époques humaines), sourcée dans la Bible (les films ne servent que de provenance lore) ; les éditions (nuit, ambiances) et les découpes n'en portent pas. Les sujets xénomorphes restent limités aux lieux canon.

Modèle par défaut : `gpt-image-2.6-flare` (`gpt-image-2` refuse `background: transparent`). Édition : `POST /v1/images/edits` multipart avec `image[]`, sans `input_fidelity`.

Via l'API : `node scripts/generate-menu-backgrounds-v2.mjs --pilots --dry-run` (affiche), puis sans `--dry-run` avec `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt OPENAI_API_KEY=proxy-injected` derrière le proxy. Les PNG sources restent hors de git ; leurs empreintes vont dans `sources.sha256.json` (versionné).

## Acteurs vivants

Chaque fond place 1 à 3 acteurs (personnages, animaux, véhicules) tirés d'une bibliothèque commune (`actors-v2.json`) : 43 planches générées + 4 reprises de la bibliothèque partagée, 187 placements. Un acteur porte sa ligne de sol (y %), sa plage en x, son échelle (hauteur en % du cadre), sa planche (images, fps, boucle), un trajet facultatif (de x % à x %, durée, sens, pause) et ses moments (jour, nuit). Le dessin est de profil vers la droite ; le moteur le retourne pour un trajet vers la gauche.

## Ordre et volumes

- Requêtes pilotes : **76** = 10 plaques + 40 découpes + 2 éléments propres + 10 éléments partagés + 14 acteurs, toutes en tête de `generation-queue.v2.jsonl` (plaques, puis découpes, puis le reste).
- Lot complet : 1123 requêtes = 194 plaques (97 jour, 97 nuit) + 772 découpes (dont 194 ciels) + 96 éléments propres + 18 éléments partagés (+ 2 shaders sans image) + 43 acteurs. 247 générations, 876 éditions.

## Éléments partagés et acteurs nécessaires aux pilotes

Générés une seule fois, teintés à l'exécution (pas de version nuit). Les prompts complets sont dans la file (`id` = `shared/<sh-id>` ou `actors/<ac-id>`).

### sh-01-particles — utilisé par MMB-001, MMB-002, MMB-055

- Taille 1024x1024 · fond transparent · qualité high
- Export : crop 1024x1024 at (0, 0) -> resize 1024x1024 -> WebP `public/game/main-menu/v1/shared/sh-01-particles.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-01-particles.png`

```text
Use case: stylized-concept
Asset type: ONE isolated element (or element atlas) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs).
Format: PNG with a transparent background, canvas 1024x1024. Paint only inside the central band of 1024x1024 px (the whole canvas); everything outside the band and around the subject stays fully transparent. Divide the band into 4 x 4 equal cells, one separate item centred in each cell, items never touching the cell borders. Clean anti-aliased edges, no white or coloured fringe, no backdrop.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Particle atlas, 16 separate soft particles each centred in its own 256 px cell: 2 dust motes, 2 ember sparks, 2 ash flakes, 2 snowflakes, 2 rain streaks, 2 glowing spores, 2 fireflies, 1 glass grit glint, 1 water droplet. Soft edges, centred, no overlap between cells.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, identical particles, cells touching.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### sh-02-fog-band — utilisé par MMB-072

- Taille 1536x1024 · fond transparent · qualité high
- Export : crop 1536x384 at (0, 320) -> resize 2048x512 -> WebP `public/game/main-menu/v1/shared/sh-02-fog-band.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-02-fog-band.png`

```text
Use case: stylized-concept
Asset type: seamless tileable texture for a scrolling layer of a 2D game main-menu background, Yautja: The Long Hunt.
Format: PNG with a transparent background, canvas 1536x1024. The texture fills a full-width horizontal band 1536x384 px centred vertically and is seamless horizontally: its left edge continues exactly into its right edge; transparent where the effect is absent, soft edges fading to full transparency.
Style/medium: hand-painted, soft, painterly, no hard seams, no repeating obvious motif.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Wide band of drifting fog, denser in the middle, thinning to alpha 0 at top and bottom, irregular wisps, painterly.
Constraints: no text, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, hard edges, cloud shapes with outlines.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### sh-04-rain — utilisé par MMB-072, MMB-095

- Taille 1024x1024 · fond transparent · qualité high
- Export : crop 1024x1024 at (0, 0) -> resize 1024x1024 -> WebP `public/game/main-menu/v1/shared/sh-04-rain.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-04-rain.png`

```text
Use case: stylized-concept
Asset type: seamless tileable texture for a scrolling layer of a 2D game main-menu background, Yautja: The Long Hunt.
Format: PNG with a transparent background, canvas 1024x1024. The texture fills the whole canvas and is seamless both horizontally (left edge continues into the right edge) and vertically (top edge continues into the bottom edge); transparent where the effect is absent, soft edges fading to full transparency.
Style/medium: hand-painted, soft, painterly, no hard seams, no repeating obvious motif.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Slanted fine rain streaks, three depths of streak length, sparse, semi-transparent, tileable horizontally and vertically.
Constraints: no text, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, splashes, raindrops as circles.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### sh-06-brazier-flame — utilisé par MMB-002

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 3x3 cells of 341x341, fit each into 256x256 (aligned bottom), re-pack 8 frames in one row 2048x256 -> WebP `public/game/main-menu/v1/shared/sh-06-brazier-flame.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-06-brazier-flame.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (original designs).
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 3 columns x 3 rows of equal cells of 341x341 px, read left to right then top to bottom; the last 1 cell stays empty and fully transparent; identical scale, registration and anchor point (bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Open flame rising from a bronze brazier bowl rim (bowl not drawn), lively flickering tongues, hot core.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, smoke, bowl, sparks outside cells.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### sh-08-smoke-column — utilisé par MMB-001, MMB-098

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 6x2 cells of 256x512, fit each into 256x512 (aligned bottom), re-pack 12 frames in one row 3072x512 -> WebP `public/game/main-menu/v1/shared/sh-08-smoke-column.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-08-smoke-column.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (original designs).
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 12 animation frames arranged in a grid of 6 columns x 2 rows of equal cells of 256x512 px, read left to right then top to bottom; identical scale, registration and anchor point (bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Slow rising column of thin smoke, curling, widening upward, fading to alpha 0 at the top.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, fire, solid cloud.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### sh-09-steam-burst — utilisé par MMB-055

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 4x3 cells of 384x341, fit each into 256x256 (aligned bottom), re-pack 10 frames in one row 2560x256 -> WebP `public/game/main-menu/v1/shared/sh-09-steam-burst.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-09-steam-burst.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (original designs).
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 10 animation frames arranged in a grid of 4 columns x 3 rows of equal cells of 384x341 px, read left to right then top to bottom; the last 2 cells stay empty and fully transparent; identical scale, registration and anchor point (bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Short burst of white steam jetting upward from a vent then dissipating, frame 1 small puff to frame 10 almost gone.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, vent drawn, fire.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### sh-10-clan-banner — utilisé par MMB-001

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 4x2 cells of 256x512, fit each into 256x512 (aligned top), re-pack 8 frames in one row 2048x512 -> WebP `public/game/main-menu/v1/shared/sh-10-clan-banner.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-10-clan-banner.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (original designs).
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 4 columns x 2 rows of equal cells of 256x512 px, read left to right then top to bottom; identical scale, registration and anchor point (top centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Yautja clan banner of stretched tanned hide hanging from a horizontal bone crossbar, painted abstract tribal pattern (no letters), bone and bronze charms at the hem, swaying gently in wind; crossbar fixed at the top of every cell.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Yautja markings: abstract glyph motifs of dots and angular strokes and clan symbols, painted or etched, never letters or readable text.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, flag pole, readable symbols, human heraldry.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### sh-12-hunter-standing — utilisé par MMB-095

- Taille 1024x1536 · fond transparent · qualité high
- Export : cut 3x2 cells of 341x768, fit each into 512x1024 (aligned bottom), re-pack 6 frames in one row 3072x1024 -> WebP `public/game/main-menu/v1/shared/sh-12-hunter-standing.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-12-hunter-standing.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (original designs).
Format: PNG with a transparent background, canvas 1024x1536.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 341x768 px, read left to right then top to bottom; identical scale, registration and anchor point (feet bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Full-body Yautja figure seen from behind three-quarter, standing calmly and looking into the distance to the right, relaxed empty hands at the sides, broad shoulders, backswept quill crest, carved bone-and-bronze helm, scale-hide armour and a plain hide cape; peaceful contemplative pose; near-silhouette with a strong rim light on the right edge; only breathing, the cape hem and the crest quills move.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Adult Yautja anatomy (house design): towering reptilian hunter about 2.2 m tall, heavier and broader than a human, thick neck, long powerful arms, clawed fingers; fine reptilian scales, slate grey-green on the back fading to dull ochre on the chest, with darker rust-coloured bands across the shoulders and limbs; a bony head ridge from which a crest of stiff backswept keratin quills falls to the shoulders, a few quills bound with braided cord.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, facing camera, arms raised, human features, drawn blades, combat pose, aggressive stance.
Output: one 1024x1536 PNG, transparent background (alpha), isolated element.
```

### sh-13-hunter-crouched — utilisé par MMB-072

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 3x2 cells of 512x512, fit each into 512x512 (aligned bottom), re-pack 6 frames in one row 3072x512 -> WebP `public/game/main-menu/v1/shared/sh-13-hunter-crouched.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-13-hunter-crouched.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (original designs).
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 512x512 px, read left to right then top to bottom; identical scale, registration and anchor point (knee and foot bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Yautja hunter crouched on one knee on a ledge, seen in profile facing right, one hand on the edge, head tilted as if scanning the distance; near-silhouette with right rim light; only breathing, head tilt and crest quills move.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Adult Yautja anatomy (house design): towering reptilian hunter about 2.2 m tall, heavier and broader than a human, thick neck, long powerful arms, clawed fingers; fine reptilian scales, slate grey-green on the back fading to dull ochre on the chest, with darker rust-coloured bands across the shoulders and limbs; a bony head ridge from which a crest of stiff backswept keratin quills falls to the shoulders, a few quills bound with braided cord. Blooded hunter kit (house design): a carved hunting helm of pale bone bound in dark bronze, with a jutting beak-like brow and one narrow horizontal visor slit glowing faint amber; layered armour of scale-hide and small overlapping bronze lamellar plates over a wrapped dark leather undersuit, a hide kilt with bronze studs; a broad bronze bracer on each forearm, the right one carrying a single folding blade laid flat along the forearm; a short recurved bolt-thrower slung across the back; small carved bone charms at the belt.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, jumping, sudden action pose.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### sh-17-water-shimmer — utilisé par MMB-098

- Taille 1536x1024 · fond transparent · qualité high
- Export : crop 1536x192 at (0, 416) -> resize 2048x256 -> WebP `public/game/main-menu/v1/shared/sh-17-water-shimmer.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-17-water-shimmer.png`

```text
Use case: stylized-concept
Asset type: seamless tileable texture for a scrolling layer of a 2D game main-menu background, Yautja: The Long Hunt.
Format: PNG with a transparent background, canvas 1536x1024. The texture fills a full-width horizontal band 1536x192 px centred vertically and is seamless horizontally: its left edge continues exactly into its right edge; transparent where the effect is absent, soft edges fading to full transparency.
Style/medium: hand-painted, soft, painterly, no hard seams, no repeating obvious motif.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Thin strip of water surface highlights: horizontal glints and ripples on alpha, to be tinted to the scene sky.
Constraints: no text, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, waves breaking, foam.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-hunter-walk — utilisé par MMB-055

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 4x2 cells of 256x512, fit each into 256x512 (aligned bottom), re-pack 8 frames in one row 2048x512 -> WebP `public/game/main-menu/v1/actors/ac-hunter-walk.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-hunter-walk.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 4 columns x 2 rows of equal cells of 256x512 px, read left to right then top to bottom; identical scale, registration and anchor point (feet bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place walk cycle: the body stays centred in its cell and the legs cycle under it (treadmill); the game moves the sprite across the scene.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Adult Yautja hunter (Blooded rank) walking calmly, helmed: carved bone-and-bronze hunting helm with a single visor slit, backswept quill crest, scale-hide armour with bronze lamellar plates, a broad bracer on each forearm with its blade folded flat, short bolt-thrower slung across the back; heavy, deliberate, unhurried gait.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Adult Yautja anatomy (house design): towering reptilian hunter about 2.2 m tall, heavier and broader than a human, thick neck, long powerful arms, clawed fingers; fine reptilian scales, slate grey-green on the back fading to dull ochre on the chest, with darker rust-coloured bands across the shoulders and limbs; a bony head ridge from which a crest of stiff backswept keratin quills falls to the shoulders, a few quills bound with braided cord. Blooded hunter kit (house design): a carved hunting helm of pale bone bound in dark bronze, with a jutting beak-like brow and one narrow horizontal visor slit glowing faint amber; layered armour of scale-hide and small overlapping bronze lamellar plates over a wrapped dark leather undersuit, a hide kilt with bronze studs; a broad bronze bracer on each forearm, the right one carrying a single folding blade laid flat along the forearm; a short recurved bolt-thrower slung across the back; small carved bone charms at the belt.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### ac-youngling-run — utilisé par MMB-001

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 4x2 cells of 384x512, fit each into 256x384 (aligned bottom), re-pack 8 frames in one row 2048x384 -> WebP `public/game/main-menu/v1/actors/ac-youngling-run.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-youngling-run.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 8 animation frames arranged in a grid of 4 columns x 2 rows of equal cells of 384x512 px, read left to right then top to bottom; identical scale, registration and anchor point (feet bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place walk cycle: the body stays centred in its cell and the legs cycle under it (treadmill); the game moves the sprite across the scene.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Yautja youngling (a child of the species at small scale: short soft quill crest without cords, plain hide wrap, no armour, no helm, empty hands) running playfully.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Youngling, a Yautja child (house design): the same species at child scale (slate-and-ochre scales, four small tusked mandible plates, a short soft quill crest without cords), a plain hide wrap; no helm, no armour, no bracer; at most a wooden practice tool.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-elder-walk — utilisé par MMB-002

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 4x2 cells of 256x512, fit each into 256x512 (aligned bottom), re-pack 8 frames in one row 2048x512 -> WebP `public/game/main-menu/v1/actors/ac-elder-walk.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-elder-walk.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 4 columns x 2 rows of equal cells of 256x512 px, read left to right then top to bottom; identical scale, registration and anchor point (feet bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place walk cycle: the body stays centred in its cell and the legs cycle under it (treadmill); the game moves the sprite across the scene.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Elder Yautja with a tall crest of long grey-white quills, unmasked, heavy hide cloak and carved bone charms, walking slowly with a tall carved staff-spear planted at every second step.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Adult Yautja anatomy (house design): towering reptilian hunter about 2.2 m tall, heavier and broader than a human, thick neck, long powerful arms, clawed fingers; fine reptilian scales, slate grey-green on the back fading to dull ochre on the chest, with darker rust-coloured bands across the shoulders and limbs; a bony head ridge from which a crest of stiff backswept keratin quills falls to the shoulders, a few quills bound with braided cord. Elder (house design): aged but still massive Yautja, slightly stooped, a tall backswept crest of long grey quills fading to white whose base is set with engraved silver-bronze plates, weathered paler scales, long ceremonial cape of hide, necklace of carved bone charms, tall carved staff-spear. Unmasked by default (long reptilian face with four tusked mandible plates); masked only when the request names the rite: then the ceremonial mask of the Quatza-Rij rite, made of the beast's skin and bone, three circles on the forehead.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### ac-hound-idle — utilisé par MMB-001, MMB-002

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 3x2 cells of 512x512, fit each into 384x384 (aligned bottom), re-pack 6 frames in one row 2304x384 -> WebP `public/game/main-menu/v1/actors/ac-hound-idle.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-hound-idle.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 512x512 px, read left to right then top to bottom; identical scale, registration and anchor point (feet bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: idle loop: breathing, small head and limb movements, feet fixed at the anchor.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Yautja hunting hound standing alert on all four legs (not sitting), head low and forward, tusked jaws slightly open panting, the short neck quills rising and settling, head turning slowly.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Yautja hunting hound (house design of this game): low-slung reptilian quadruped the size of a large boar, deep chest and powerful shoulders, a broad flat head armoured by a shovel-shaped bony plate, two curved lower tusks, a short mane of stiff quills on the neck only, banded slate-and-rust scaled hide, clawed feet and a long thin tail; it stands and moves like a hunting dog on four legs, never sits upright like a statue or gargoyle, no wings, no armour or collar.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-raptor-glide — utilisé par MMB-001

- Taille 1024x1536 · fond transparent · qualité high
- Export : cut 2x4 cells of 512x384, fit each into 384x256 (aligned centre), re-pack 8 frames in one row 3072x256 -> WebP `public/game/main-menu/v1/actors/ac-raptor-glide.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-raptor-glide.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1024x1536.
Layout: 8 animation frames arranged in a grid of 2 columns x 4 rows of equal cells of 512x384 px, read left to right then top to bottom; identical scale, registration and anchor point (centre of the body) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place flight cycle: wing beats and glides, body centred in its cell; the game moves the sprite across the scene.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Wild Razorwing of the Yautja homeworld: predatory flier with four sickle-shaped wings, dark body, long tail and narrow armoured head, cruising with a few strong wing beats and short glides; no saddle, no rider.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Razorwing, wild flier of the Yautja worlds: predatory flier with four sickle-shaped wings, dark body, long tail and a narrow armoured head; no saddle, no rider.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1024x1536 PNG, transparent background (alpha), isolated element.
```

### ac-bat-flutter — utilisé par MMB-072

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 3x2 cells of 512x512, fit each into 256x256 (aligned centre), re-pack 6 frames in one row 1536x256 -> WebP `public/game/main-menu/v1/actors/ac-bat-flutter.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-bat-flutter.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 512x512 px, read left to right then top to bottom; identical scale, registration and anchor point (centre of the body) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place flight cycle: wing beats and glides, body centred in its cell; the game moves the sprite across the scene.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Bat in flight, wings flapping fast, dark silhouette with a faint rim light.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-seabird-flap — utilisé par MMB-095, MMB-098

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 3x3 cells of 341x341, fit each into 256x256 (aligned centre), re-pack 8 frames in one row 2048x256 -> WebP `public/game/main-menu/v1/actors/ac-seabird-flap.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-seabird-flap.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 3 columns x 3 rows of equal cells of 341x341 px, read left to right then top to bottom; the last 1 cell stays empty and fully transparent; identical scale, registration and anchor point (centre of the body) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place flight cycle: wing beats and glides, body centred in its cell; the game moves the sprite across the scene.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Gull-like sea bird flying: a few flaps then a short glide, white and grey plumage.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### ac-parrot-flap — utilisé par MMB-072

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 3x3 cells of 341x341, fit each into 256x256 (aligned centre), re-pack 8 frames in one row 2048x256 -> WebP `public/game/main-menu/v1/actors/ac-parrot-flap.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-parrot-flap.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 3 columns x 3 rows of equal cells of 341x341 px, read left to right then top to bottom; the last 1 cell stays empty and fully transparent; identical scale, registration and anchor point (centre of the body) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place flight cycle: wing beats and glides, body centred in its cell; the game moves the sprite across the scene.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Tropical parrot flying, long tail, vivid red and blue plumage softened by distance.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### ac-monkey-idle — utilisé par MMB-072

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 3x2 cells of 512x512, fit each into 384x384 (aligned bottom), re-pack 6 frames in one row 2304x384 -> WebP `public/game/main-menu/v1/actors/ac-monkey-idle.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-monkey-idle.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 512x512 px, read left to right then top to bottom; identical scale, registration and anchor point (feet bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: idle loop: breathing, small head and limb movements, feet fixed at the anchor.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Small monkey sitting on a branch, scratching, looking around, tail hanging; the branch is NOT painted (only the monkey).
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-fish-jump — utilisé par MMB-098

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 4x2 cells of 384x512, fit each into 256x384 (aligned bottom), re-pack 8 frames in one row 2048x384 -> WebP `public/game/main-menu/v1/actors/ac-fish-jump.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-fish-jump.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 8 animation frames arranged in a grid of 4 columns x 2 rows of equal cells of 384x512 px, read left to right then top to bottom; identical scale, registration and anchor point (water line bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: jump loop anchored at the water line: rest, leap, fall back, splash.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Silver fish leaping out of water and falling back, with a small splash ring at the bottom of every frame (frames 1 and 8: only small ripples).
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-yautja-skiff — utilisé par MMB-055

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 2x3 cells of 768x341, fit each into 512x256 (aligned centre), re-pack 6 frames in one row 3072x256 -> WebP `public/game/main-menu/v1/actors/ac-yautja-skiff.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-yautja-skiff.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 6 animation frames arranged in a grid of 2 columns x 3 rows of equal cells of 768x341 px, read left to right then top to bottom; identical scale, registration and anchor point (centre of the body) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place hover: gentle up-down bob and pulsing lights, centred in its cell; the game moves the sprite.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Small Yautja skiff (the clan's river and highland skiff) hovering: organic predatory hull of dark bronze like a marine creature, two turquoise engine glows pulsing, gentle up-down bob.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Yautja spacecraft (house design): long asymmetric hull shaped like a marine predator or a bird of prey, built of overlapping bronze scale plates over a ribbed keel, a forked spearhead bow and swept fin-blades, weathered dark bronze, gunmetal and verdigris, sparse turquoise engine glow and small red running lights; never a human spaceship or aircraft.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-maint-drone — utilisé par MMB-055

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 3x2 cells of 512x512, fit each into 256x256 (aligned centre), re-pack 6 frames in one row 1536x256 -> WebP `public/game/main-menu/v1/actors/ac-maint-drone.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-maint-drone.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 512x512 px, read left to right then top to bottom; identical scale, registration and anchor point (centre of the body) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place hover: gentle up-down bob and pulsing lights, centred in its cell; the game moves the sprite.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Small Yautja service drone (project design, not from the films): ribbed bronze disc with three hanging bone-like probes and one blinking turquoise light, hovering and bobbing.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Yautja technology look: dark bronze and gunmetal in organic ribbed shapes, engraved dot-and-stroke glyph motifs (unreadable), small turquoise status lights; nothing like a human drone.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### ac-fishing-boat — utilisé par MMB-098

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 2x3 cells of 512x341, fit each into 512x384 (aligned bottom), re-pack 6 frames in one row 3072x384 -> WebP `public/game/main-menu/v1/actors/ac-fishing-boat.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-fishing-boat.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 6 animation frames arranged in a grid of 2 columns x 3 rows of equal cells of 512x341 px, read left to right then top to bottom; identical scale, registration and anchor point (waterline bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place rocking on water, waterline fixed at the anchor; the game moves the sprite.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Small wooden tropical fishing boat with a cabin and a short mast with a lamp, rocking gently on water; waterline at the bottom of each frame.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Present-day Earth (the era of the films): contemporary buildings, vehicles and equipment, no futuristic technology, no legible signs or brands.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### ac-car-drive — utilisé par MMB-095

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 2x2 cells of 768x512, fit each into 384x192 (aligned bottom), re-pack 4 frames in one row 1536x192 -> WebP `public/game/main-menu/v1/actors/ac-car-drive.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/actors/ac-car-drive.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 4 animation frames arranged in a grid of 2 columns x 2 rows of equal cells of 768x512 px, read left to right then top to bottom; identical scale, registration and anchor point (wheels bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.
Motion: in-place drive cycle: wheels turning, small suspension bounce, centred in its cell; the game moves the sprite.
View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.
Actor: Modern compact car driving, side view, headlights and tail lights on, wheels turning; no logos or plates.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Present-day Earth (the era of the films): contemporary buildings, vehicles and equipment, no futuristic technology, no legible signs or brands.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, film character, recognisable person, scenery behind the actor, ground plane, several different actors.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

## MMB-001 — Yautja Prime homeworld - clan nursery village (night = sibling MMB-002)

- menuSceneKey : `new-game:village` (vérifié, app/game/nurseryArtManifest.ts) · repli resumeLocation `new-game`
- Éclairage v1 : day · politique nuit : pair:MMB-002
- Rig jour : Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.
- Rig nuit : Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.
- Calques partagés (aucune génération) : a1-banner → sh-10-clan-banner · a2-hearth-smoke → sh-08-smoke-column · fx-dust → sh-01-particles
- Acteurs : MMB-001/ac1-youngling-run (ac-youngling-run, sol 72 %, x 52–73 %, échelle 8 %, trajet 52→70 % en 9 s pingpong) · MMB-001/ac2-hound-idle (ac-hound-idle, sol 74 %, x 77–79.81 %, échelle 5 %) · MMB-001/ac3-raptor-glide (ac-raptor-glide, sol 27 %, x 45–100 %, échelle 5 %, trajet 45→100 % en 35 s wrap) · MMB-002/ac1-elder-walk (ac-elder-walk, sol 72 %, x 60–78.81 %, échelle 10 %, trajet 60→76 % en 26 s pingpong) · MMB-002/ac2-hound-idle (ac-hound-idle, sol 74 %, x 80–82.81 %, échelle 5 %)
- La nuit de MMB-001 est la plaque de nuit de MMB-002 (édition de la plaque de jour de MMB-001) et ses découpes : ce sont les étapes « night » ci-dessous.

### 1. MMB-001/plate@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/plate.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Painted key art for a video game main menu, 3:2 landscape, one single coherent scene. Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.
Composition from back to front: (1) Dawn sky over an alien desert world, hot amber glow at the right horizon fading to dusty violet at the top left, thin high streaks of cloud, a large pale moon low on the right; (2) far: Distant silhouette of a Yautja city: tall stepped basalt spires and a citadel crown on a ridge, right half of the frame, hazy and blue-violet from distance, its base dissolving into haze at the horizon line; (3) middle: Clan nursery village on a stone terrace: low domed huts of stretched hide over bone ribs and bronze frames, carved stone thresholds, drying racks, a small training circle of standing stones, centred around x 65%, sunlit from the right; (4) foreground: Dark foreground: weathered basalt ledge across the bottom, a hide curtain hanging at the far left edge, sparse dry spiky plants, all mostly in shadow with warm rim light on top edges.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Yautja Prime, the Yautja homeworld: a harsh hot world of dark basalt, ash, red rock, glassy desert and dense humid jungle under a heavy hazy sky; nothing human, no Earth plants or animals. Yautja architecture is monumental, tribal and martial, never human: stepped masses of dark basalt, bronze-capped ribs and buttresses, bone and stretched hide, carved abstract glyph motifs of dots and angular strokes (never letters or readable text), bronze braziers.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-001/l0-sky@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-001/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l0-sky.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-001/l0-sky.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (Dawn sky over an alien desert world, hot amber glow at the right horizon fading to dusty violet at the top left, thin high streaks of cloud, a large pale moon low on the right) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 3. MMB-001/l1-far@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-001/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l1-far.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-001/l1-far.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — Distant silhouette of a Yautja city: tall stepped basalt spires and a citadel crown on a ridge, right half of the frame, hazy and blue-violet from distance, its base dissolving into haze at the horizon line —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 4. MMB-001/l2-mid@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-001/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l2-mid.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-001/l2-mid.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — Clan nursery village on a stone terrace: low domed huts of stretched hide over bone ribs and bronze frames, carved stone thresholds, drying racks, a small training circle of standing stones, centred around x 65%, sunlit from the right —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 5. MMB-001/l3-near@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-001/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l3-near.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-001/l3-near.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — Dark foreground: weathered basalt ledge across the bottom, a hide curtain hanging at the far left edge, sparse dry spiky plants, all mostly in shadow with warm rim light on top edges —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 6. MMB-002/plate@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-001/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/plate.night.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Same scene, same framing, at night: Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.
Changes from back to front: (1) sky: Night sky over an alien desert world, deep blue-black with dense faint stars, a large pale moon high on the right, a faint violet band of a distant nebula; (2) far: city silhouette dark blue, a few tiny warm window lights scattered on the spires; (3) middle: huts lit from below by warm brazier glow on their right faces, moonlit blue tops, doorways glowing orange; (4) foreground: almost black, thin cold moonlight rim on the top edges.
Keep the camera, the horizon and every shape and position exactly as in the attached image; change only light, colour, weather and light sources.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 7. MMB-002/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-002/plate.night.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-002/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l0-sky.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-002/l0-sky.night.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (Night sky over an alien desert world, deep blue-black with dense faint stars, a large pale moon high on the right, a faint violet band of a distant nebula) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 8. MMB-002/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-002/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-002/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l1-far.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-002/l1-far.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — Distant silhouette of a Yautja city: tall stepped basalt spires and a citadel crown on a ridge, right half of the frame, hazy and blue-violet from distance, its base dissolving into haze at the horizon line —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 9. MMB-002/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-002/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-002/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l2-mid.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-002/l2-mid.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — Clan nursery village on a stone terrace: low domed huts of stretched hide over bone ribs and bronze frames, carved stone thresholds, drying racks, a small training circle of standing stones, centred around x 65%, sunlit from the right —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 10. MMB-002/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-002/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-002/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l3-near.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-002/l3-near.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — Dark foreground: weathered basalt ledge across the bottom, a hide curtain hanging at the far left edge, sparse dry spiky plants, all mostly in shadow with warm rim light on top edges —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

## MMB-055 — Clan mothership - colossal hangar (night = ship night cycle)

- menuSceneKey : `clan-ship:hangar` (vérifié, app/game/systems/clanShipDocking.ts) · repli resumeLocation `clan-ship`
- Éclairage v1 : day · politique nuit : authored-night-counterpart
- Rig jour : Interior view of the hangar of a Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
- Rig nuit : Interior view of the hangar of a Yautja clan mothership during the ship's night cycle, floor seam at 62%; main amber overhead lights dimmed to faint embers; key light: cold blue-white starlight from the starfield bay at the right rear; secondary: turquoise guide strips on the deck and a few red standby lights on the gantries; palette #030406, #16120e, #4ad0c8, #b02a1c.
- Calques partagés (aucune génération) : a2-steam → sh-09-steam-burst · fx-motes → sh-01-particles
- Acteurs : MMB-055/ac1-yautja-skiff (ac-yautja-skiff, sol 50 %, x 60–75.75 %, échelle 14 %) · MMB-055/ac2-hunter-walk (ac-hunter-walk, sol 62 %, x 50–83.38 %, échelle 12 %, trajet 50→80 % en 20 s pingpong) · MMB-055/ac3-maint-drone (ac-maint-drone, sol 35 %, x 55–90.25 %, échelle 4 %, trajet 55→88 % en 22 s pingpong)

### 1. MMB-055/plate@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/plate.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Painted key art for a video game main menu, 3:2 landscape, one single coherent scene. Interior view of the hangar of a Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
Composition from back to front: (1) Huge starfield bay at the rear, deep space with faint nebula, framed by distant gantries silhouettes; (2) far: Cathedral-height ribbed arch vaults of dark weathered bronze and charcoal metal, layered docking gantries; the bay opening at the right stays transparent; (3) middle: Two docked organic Yautja dropships in cradles at x 60-90%, service arms, turquoise guide strips on the deck; (4) foreground: dark bronze rib at the left edge and deck edge at the bottom.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Yautja ship interior (house design): dim, smoky and humid, ribbed vaults of dark bronze and charcoal metal like a creature's ribcage, overlapping scale panels, steam vents, teal-green ambient light with small red accent lights, wall panels etched with dot-and-stroke glyphs (not letters). Yautja spacecraft (house design): long asymmetric hull shaped like a marine predator or a bird of prey, built of overlapping bronze scale plates over a ribbed keel, a forked spearhead bow and swept fin-blades, weathered dark bronze, gunmetal and verdigris, sparse turquoise engine glow and small red running lights; never a human spaceship or aircraft.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-055/plate@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-055/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/plate.night.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Same scene, same framing, at night: Interior view of the hangar of a Yautja clan mothership during the ship's night cycle, floor seam at 62%; main amber overhead lights dimmed to faint embers; key light: cold blue-white starlight from the starfield bay at the right rear; secondary: turquoise guide strips on the deck and a few red standby lights on the gantries; palette #030406, #16120e, #4ad0c8, #b02a1c.
Changes from back to front: (1) sky: the starfield bay at the rear is darker and deeper, fewer bright stars, the faint nebula cooler; gantry silhouettes framing it almost black, with two or three tiny red standby lights; (2) far: the ribbed arch vaults sink into darkness, the high amber edge lights reduced to faint ember dots, cold starlight rim along the right edges of the ribs, a few tiny red standby lights on the docking gantries; the bay opening at the right stays fully transparent; (3) middle: the two docked dropships in deep shadow, their hulls outlined by cold starlight rims, small turquoise interior lights at their hatches, turquoise guide strips on the deck glowing brighter against the dark; (4) foreground: the bronze rib at the left and the deck edge almost black, a thin turquoise rim from the guide strips.
Keep the camera, the horizon and every shape and position exactly as in the attached image; change only light, colour, weather and light sources.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 3. MMB-055/l0-sky@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-055/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l0-sky.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l0-sky.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (Huge starfield bay at the rear, deep space with faint nebula, framed by distant gantries silhouettes) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 4. MMB-055/l1-far@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-055/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l1-far.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l1-far.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — Cathedral-height ribbed arch vaults of dark weathered bronze and charcoal metal, layered docking gantries; the bay opening at the right stays transparent —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 5. MMB-055/l2-mid@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-055/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l2-mid.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l2-mid.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — Two docked organic Yautja dropships in cradles at x 60-90%, service arms, turquoise guide strips on the deck —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 6. MMB-055/l3-near@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-055/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l3-near.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l3-near.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — dark bronze rib at the left edge and deck edge at the bottom —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 7. MMB-055/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.night.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-055/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l0-sky.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l0-sky.night.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (the starfield bay at the rear is darker and deeper, fewer bright stars, the faint nebula cooler; gantry silhouettes framing it almost black, with two or three tiny red standby lights) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 8. MMB-055/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-055/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l1-far.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l1-far.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — the ribbed arch vaults sink into darkness, the high amber edge lights reduced to faint ember dots, cold starlight rim along the right edges of the ribs, a few tiny red standby lights on the docking gantries; the bay opening at the right stays fully transparent —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 9. MMB-055/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-055/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l2-mid.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l2-mid.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — the two docked dropships in deep shadow, their hulls outlined by cold starlight rims, small turquoise interior lights at their hatches, turquoise guide strips on the deck glowing brighter against the dark —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 10. MMB-055/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-055/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l3-near.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-055/l3-near.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — the bronze rib at the left and the deck edge almost black, a thin turquoise rim from the guide strips —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 11. MMB-055/a1-dropship@both — jour + nuit

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/a1-dropship.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), rogner au contenu peint puis l'ajuster (contain) dans la boîte 256x86 à (1792, 288) -> WebP `public/game/main-menu/v1/mmb-055/a1-dropship.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (original designs). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Interior view of the hangar of a Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
Layer request: Distant small Yautja dropship silhouette gliding, side view heading right, engine glow.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Yautja spacecraft (house design): long asymmetric hull shaped like a marine predator or a bird of prey, built of overlapping bronze scale plates over a ribbed keel, a forked spearhead bow and swept fin-blades, weathered dark bronze, gunmetal and verdigris, sparse turquoise engine glow and small red running lights; never a human spaceship or aircraft.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

## MMB-072 — Hunting jungle - cloaked hunter on a rainforest branch

- menuSceneKey : `mission:rainforest-branch` (non vérifié dans le code) · repli resumeLocation `mission`
- Éclairage v1 : day · politique nuit : authored-night-counterpart
- Rig jour : Eye-level view in a rainforest from treetop height; horizon hidden at 50%; key light: grey rain light from upper right; palette #0a120e, #26382c, #8aa090, #d0d8c8.
- Rig nuit : Eye-level view in a rainforest from treetop height at night in light rain; horizon hidden at 50%; key light: cold diffuse moonlight from upper right filtering through rain and canopy; secondary: pale green bioluminescent fungus on bark and scattered fireflies; palette #03060a, #10201a, #7090b0 moonlight, #6ad0a0 bioluminescence.
- Calques partagés (aucune génération) : a1-hunter-cloaked → sh-13-hunter-crouched · a2-rain → sh-04-rain · fx-mist → sh-02-fog-band
- Acteurs : MMB-072/ac1-monkey-idle (ac-monkey-idle, sol 55 %, x 66–70.5 %, échelle 8 %) · MMB-072/ac2-parrot-flap (ac-parrot-flap, sol 30 %, x 50–100 %, échelle 5 %, trajet 100→50 % en 9 s wrap, day seulement) · MMB-072/ac3-bat-flutter (ac-bat-flutter, sol 30 %, x 50–100 %, échelle 4 %, trajet 50→100 % en 8 s wrap, night seulement)

### 1. MMB-072/plate@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/plate.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Painted key art for a video game main menu, 3:2 landscape, one single coherent scene. Eye-level view in a rainforest from treetop height; horizon hidden at 50%; key light: grey rain light from upper right; palette #0a120e, #26382c, #8aa090, #d0d8c8.
Composition from back to front: (1) Grey rain-soaked jungle depths with mist, light from upper right; (2) far: Silhouettes of tall trees fading in rain and mist; (3) middle: A massive horizontal tree branch crossing from x 50% to the right edge at y 45%, moss and vines, wet; (4) foreground: dripping dark leaves at the left and bottom.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Earth rainforest of the films' era: dense Central American tropical jungle, giant buttressed trees, lianas, mist and rain; only Earth plants and animals; no futuristic technology.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-072/plate@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-072/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/plate.night.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Same scene, same framing, at night: Eye-level view in a rainforest from treetop height at night in light rain; horizon hidden at 50%; key light: cold diffuse moonlight from upper right filtering through rain and canopy; secondary: pale green bioluminescent fungus on bark and scattered fireflies; palette #03060a, #10201a, #7090b0 moonlight, #6ad0a0 bioluminescence.
Changes from back to front: (1) sky: very dark blue-green rain-soaked jungle depths with mist, a faint cold moonlit haze at upper right where the canopy thins; no daylight; (2) far: tall tree silhouettes dark blue, fading into black mist, faint cold moonlight on their right edges; (3) middle: the massive branch dark and wet, cold moonlit rim along its top, small patches of pale green glowing fungus in the moss, rain beads catching light; (4) foreground: dripping leaves at the left and bottom almost black, wet rims catching cold moonlight.
Keep the camera, the horizon and every shape and position exactly as in the attached image; change only light, colour, weather and light sources.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 3. MMB-072/l0-sky@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-072/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l0-sky.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l0-sky.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (Grey rain-soaked jungle depths with mist, light from upper right) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 4. MMB-072/l1-far@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-072/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l1-far.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l1-far.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — Silhouettes of tall trees fading in rain and mist —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 5. MMB-072/l2-mid@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-072/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l2-mid.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l2-mid.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — A massive horizontal tree branch crossing from x 50% to the right edge at y 45%, moss and vines, wet —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 6. MMB-072/l3-near@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-072/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l3-near.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l3-near.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — dripping dark leaves at the left and bottom —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 7. MMB-072/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.night.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-072/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l0-sky.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l0-sky.night.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (very dark blue-green rain-soaked jungle depths with mist, a faint cold moonlit haze at upper right where the canopy thins; no daylight) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 8. MMB-072/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-072/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l1-far.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l1-far.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — tall tree silhouettes dark blue, fading into black mist, faint cold moonlight on their right edges —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 9. MMB-072/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-072/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l2-mid.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l2-mid.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — the massive branch dark and wet, cold moonlit rim along its top, small patches of pale green glowing fungus in the moss, rain beads catching light —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 10. MMB-072/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-072/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l3-near.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-072/l3-near.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — dripping leaves at the left and bottom almost black, wet rims catching cold moonlight —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

## MMB-095 — Human city - Calder metropolis, The Isles (v1 art is night; day counterpart authored)

- menuSceneKey : `isles:calder` (vérifié, app/game/data/islesArchipelagoV1.json) · repli resumeLocation `null`
- Éclairage v1 : night · politique nuit : authored-day-counterpart
- Rig jour : View from a cliff above a modern coastal metropolis on a humid overcast day after rain; horizon at 45%; key light: soft diffuse daylight from upper right breaking through clouds; fill: grey-blue sky light; wet surfaces glistening; palette #1a2028 shadow, #4a5868 concrete, #c8d0d8 cloud light, #6a90a8 sea.
- Rig nuit : View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
- Calques partagés (aucune génération) : a2-rain → sh-04-rain · fx-hunter → sh-12-hunter-standing
- Acteurs : MMB-095/ac1-car-drive (ac-car-drive, sol 72 %, x 45–100 %, échelle 2.5 %, trajet 45→100 % en 14 s wrap) · MMB-095/ac2-seabird-flap (ac-seabird-flap, sol 30 %, x 50–100 %, échelle 3 %, trajet 50→100 % en 14 s wrap, day seulement)

### 1. MMB-095/plate@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/plate.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Painted key art for a video game main menu, 3:2 landscape, one single coherent scene. View from a cliff above a modern coastal metropolis on a humid overcast day after rain; horizon at 45%; key light: soft diffuse daylight from upper right breaking through clouds; fill: grey-blue sky light; wet surfaces glistening; palette #1a2028 shadow, #4a5868 concrete, #c8d0d8 cloud light, #6a90a8 sea.
Composition from back to front: (1) overcast grey sky after rain, bright breaks in the clouds at upper right, no orange city glow, no moon; (2) far: the modern skyline in grey-blue daylight haze, glass towers reflecting the cloudy sky, windows dark, bay and bridges readable; no readable signs or logos; (3) middle: lower city blocks and the coastal road at the cliff foot in soft daylight, wet asphalt, street lights off; (4) foreground: wet cliff-top rocks and the radio mast base dark grey with soft daylight sheen.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Present-day Earth (the era of the films): contemporary buildings, vehicles and equipment, no futuristic technology, no legible signs or brands.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-095/plate@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-095/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/plate.night.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Same scene, same framing, at night: View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
Changes from back to front: (1) sky: Overcast night sky lit orange from below by city light; (2) far: Modern city skyline with skyscrapers at x 45-100%, lit windows, a bay with bridges; (3) middle: Lower city blocks and coastal road at the cliff foot, street lights; (4) foreground: cliff top with wet rocks and a radio mast base, dark.
Keep the camera, the horizon and every shape and position exactly as in the attached image; change only light, colour, weather and light sources.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 3. MMB-095/l0-sky@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-095/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l0-sky.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l0-sky.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (overcast grey sky after rain, bright breaks in the clouds at upper right, no orange city glow, no moon) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 4. MMB-095/l1-far@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-095/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l1-far.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l1-far.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — the modern skyline in grey-blue daylight haze, glass towers reflecting the cloudy sky, windows dark, bay and bridges readable; no readable signs or logos —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 5. MMB-095/l2-mid@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-095/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l2-mid.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l2-mid.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — lower city blocks and the coastal road at the cliff foot in soft daylight, wet asphalt, street lights off —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 6. MMB-095/l3-near@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-095/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l3-near.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l3-near.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — wet cliff-top rocks and the radio mast base dark grey with soft daylight sheen —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 7. MMB-095/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.night.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-095/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l0-sky.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l0-sky.night.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (Overcast night sky lit orange from below by city light) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 8. MMB-095/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-095/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l1-far.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l1-far.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — Modern city skyline with skyscrapers at x 45-100%, lit windows, a bay with bridges —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 9. MMB-095/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-095/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l2-mid.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l2-mid.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — Lower city blocks and coastal road at the cliff foot, street lights —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 10. MMB-095/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-095/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l3-near.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-095/l3-near.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — cliff top with wet rocks and a radio mast base, dark —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 11. MMB-095/a1-city-lights@both — jour + nuit

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/a1-city-lights.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), rogner au contenu peint puis l'ajuster (contain) dans la boîte 1664x504 à (896, 288) -> WebP `public/game/main-menu/v1/mmb-095/a1-city-lights.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (original designs). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
Layer request: Scattered small window lights and aircraft warning lights over a skyline, light only.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

## MMB-098 — The Isles - Ember volcano and old port

- menuSceneKey : `isles:ember` (vérifié, app/game/data/islesArchipelagoV1.json) · repli resumeLocation `null`
- Éclairage v1 : day · politique nuit : authored-night-counterpart
- Rig jour : View across a harbour toward a smoking tropical volcano; horizon at 52%; key light: orange sunset at the right; palette #120a08, #4a2a1a, #f09050, #3a5a6a.
- Rig nuit : View across a harbour toward a smoking tropical volcano at night; horizon at 52%; key light: deep red-orange glow of the volcano's summit crater reflected on its smoke plume; secondary: warm sodium street lamps and house windows of the small port town, fishing boat masthead lights; fill: pale moonlight from upper right on the water; palette #06060a night, #1a1418 rock, #ff6a2a crater glow, #ffb060 port lights.
- Calques partagés (aucune génération) : a1-volcano-smoke → sh-08-smoke-column · a2-water → sh-17-water-shimmer
- Acteurs : MMB-098/ac1-fishing-boat (ac-fishing-boat, sol 66 %, x 58–78.5 %, échelle 6 %, trajet 58→74 % en 60 s pingpong) · MMB-098/ac2-seabird-flap (ac-seabird-flap, sol 30 %, x 50–100 %, échelle 3 %, trajet 50→100 % en 14 s wrap, day seulement) · MMB-098/ac3-fish-jump (ac-fish-jump, sol 70 %, x 72–73.13 %, échelle 3 %)

### 1. MMB-098/plate@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/plate.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Painted key art for a video game main menu, 3:2 landscape, one single coherent scene. View across a harbour toward a smoking tropical volcano; horizon at 52%; key light: orange sunset at the right; palette #120a08, #4a2a1a, #f09050, #3a5a6a.
Composition from back to front: (1) Orange-violet sunset sky; (2) far: Tropical volcano with green lower slopes and a smoking summit at x 72%; (3) middle: Small port town with a pier, fishing boats and colourful houses; (4) foreground: dark volcanic rocks at the shore.
House design of Yautja: The Long Hunt (original designs made for this game; never copy a film or franchise character, creature, costume, mask, gear or prop design; original composition, no actor likeness, no logo): Present-day Earth (the era of the films): contemporary buildings, vehicles and equipment, no futuristic technology, no legible signs or brands.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-098/plate@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-098/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/plate.night.png`
- Export : aucun export (plaque source, sert d'entrée aux découpes)

```text
Same scene, same framing, at night: View across a harbour toward a smoking tropical volcano at night; horizon at 52%; key light: deep red-orange glow of the volcano's summit crater reflected on its smoke plume; secondary: warm sodium street lamps and house windows of the small port town, fishing boat masthead lights; fill: pale moonlight from upper right on the water; palette #06060a night, #1a1418 rock, #ff6a2a crater glow, #ffb060 port lights.
Changes from back to front: (1) sky: deep blue-violet night sky with stars and a pale moon high at upper right, the lower part of the sky faintly lit red by the volcano; no sunset colours; (2) far: the volcano dark green-black, its summit crater glowing deep red-orange and lighting the underside of its smoke from below, a few faint lava glints near the summit only; (3) middle: the small port town with warm lit windows and sodium street lamps along the pier, fishing boats with small masthead lights, colourful houses now muted in shadow; no readable signs; (4) foreground: volcanic shore rocks black with thin wet glints from the port lights.
Keep the camera, the horizon and every shape and position exactly as in the attached image; change only light, colour, weather and light sources.
The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 3. MMB-098/l0-sky@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-098/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l0-sky.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l0-sky.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (Orange-violet sunset sky) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 4. MMB-098/l1-far@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-098/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l1-far.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l1-far.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — Tropical volcano with green lower slopes and a smoking summit at x 72% —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 5. MMB-098/l2-mid@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-098/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l2-mid.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l2-mid.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — Small port town with a pier, fishing boats and colourful houses —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 6. MMB-098/l3-near@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-098/plate@day`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l3-near.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l3-near.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — dark volcanic rocks at the shore —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 7. MMB-098/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.night.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG · après `MMB-098/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l0-sky.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l0-sky.night.webp`

```text
Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze (deep blue-violet night sky with stars and a pale moon high at upper right, the lower part of the sky faintly lit red by the volcano; no sunset colours) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects.
Output: same size 1536x1024, opaque PNG, fully painted, no transparency.
```

### 8. MMB-098/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-098/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l1-far.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l1-far.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the far layer — the volcano dark green-black, its summit crater glowing deep red-orange and lighting the underside of its smoke from below, a few faint lava glints near the summit only —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 9. MMB-098/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-098/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l2-mid.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l2-mid.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the middle-ground layer — the small port town with warm lit windows and sodium street lamps along the pier, fishing boats with small masthead lights, colourful houses now muted in shadow; no readable signs —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```

### 10. MMB-098/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/plate.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG · après `MMB-098/plate@night`
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l3-near.night.cut.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) (plein cadre) -> WebP `public/game/main-menu/v1/mmb-098/l3-near.night.webp`

```text
Layer separation of this exact painting. Keep ONLY the foreground layer — volcanic shore rocks black with thin wet glints from the port lights —, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.
Avoid: reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character, xenomorph creatures, alien hive resin, moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas.
Output: same size 1536x1024, PNG with a transparent background (alpha 0 outside the kept part).
```
