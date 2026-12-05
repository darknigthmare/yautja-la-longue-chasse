# Pilotes GPT Image — fonds du menu principal (jour + nuit)

Fichier généré par `node scripts/build-menu-backgrounds-v2.mjs` à partir de `manifest.v1.json` (inchangé) et de `v2-authoring.json`. Ne pas éditer à la main : modifier la source et relancer.

Les prompts sont en anglais et **autonomes** : chaque bloc se colle tel quel dans ChatGPT (génération d'image) ou part dans l'API Images. Les négatifs sont repliés en une phrase « Avoid: … » (GPT Image n'a pas de champ négatif).

## Pipeline

1. **Générer** au format natif GPT Image (1536×1024, 1024×1536 ou 1024×1024), qualité `high`, PNG. Calques transparents : `background: transparent` (dans ChatGPT : demander « transparent background PNG, isolated element », c'est déjà écrit dans le prompt). Ciel / plaque : opaque.
2. **Éditer** pour la variante complémentaire (nuit d'un fond de jour, jour d'un fond de nuit) : joindre l'image source indiquée (`edits`). La géométrie, l'horizon et le masque alpha restent identiques.
3. **Exporter** : rogner la bande centrale 16:9 (1536×864 à y = 80), agrandir ×1,6667 en 2560×1440 (Lanczos), rogner la boîte du calque, WebP qualité 90. `scripts/generate-menu-backgrounds-v2.mjs` le fait avec sharp (déjà dans `node_modules`).
4. **Ranger** : source PNG dans `art-source/main-menu-backgrounds-v1/<ID>/<calque>[.night].png`, WebP dans `public/game/main-menu/v1/<id>/<calque>[.night].webp`.

Via l'API : `node scripts/generate-menu-backgrounds-v2.mjs --pilots --dry-run` (affiche), puis sans `--dry-run` quand `OPENAI_API_KEY` est défini (`proxy-injected` si le proxy ajoute l'en-tête).

## Ordre et volumes

- Requêtes pilotes : **52** (éléments partagés des pilotes compris), toutes en tête de `generation-queue.v2.jsonl`.
- Lot complet : 886 requêtes = 386 calques jour + 386 calques nuit + 96 éléments propres (une image pour jour et nuit) + 18 éléments partagés (+ 2 shaders sans image).

## Éléments partagés nécessaires aux pilotes

Générés une seule fois, teintés à l'exécution (pas de version nuit). Les prompts complets sont dans la file (`id` = `shared/<sh-id>`) ; ils sont repris ci-dessous.

### sh-01-particles — utilisé par MMB-001, MMB-002, MMB-055

- Taille 1024x1024 · fond transparent · qualité high
- Export : crop 1024x1024 at (0, 0) -> resize 1024x1024 -> WebP `public/game/main-menu/v1/shared/sh-01-particles.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-01-particles.png`

```text
Use case: stylized-concept
Asset type: ONE isolated element (or element atlas) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).
Format: PNG with a transparent background, canvas 1024x1024. Paint only inside the central band of 1024x1024 px (the whole canvas); everything outside the band and around the subject stays fully transparent. Divide the band into 4 x 4 equal cells, one separate item centred in each cell, items never touching the cell borders. Clean anti-aliased edges, no white or coloured fringe, no backdrop.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Particle atlas, 16 separate soft particles each centred in its own 256 px cell: 2 dust motes, 2 ember sparks, 2 ash flakes, 2 snowflakes, 2 rain streaks, 2 glowing spores, 2 fireflies, 1 glass grit glint, 1 water droplet. Soft edges, centred, no overlap between cells.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, identical particles, cells touching.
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
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, hard edges, cloud shapes with outlines.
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
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, splashes, raindrops as circles.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### sh-06-brazier-flame — utilisé par MMB-002

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 3x3 cells of 341x341, fit each into 256x256 (aligned bottom), re-pack 8 frames in one row 2048x256 -> WebP `public/game/main-menu/v1/shared/sh-06-brazier-flame.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-06-brazier-flame.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 3 columns x 3 rows of equal cells of 341x341 px, read left to right then top to bottom; the last 1 cell stays empty and fully transparent; identical scale, registration and anchor point (bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Open flame rising from a bronze brazier bowl rim (bowl not drawn), lively flickering tongues, hot core.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, smoke, bowl, sparks outside cells.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### sh-08-smoke-column — utilisé par MMB-001, MMB-098

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 6x2 cells of 256x512, fit each into 256x512 (aligned bottom), re-pack 12 frames in one row 3072x512 -> WebP `public/game/main-menu/v1/shared/sh-08-smoke-column.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-08-smoke-column.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 12 animation frames arranged in a grid of 6 columns x 2 rows of equal cells of 256x512 px, read left to right then top to bottom; identical scale, registration and anchor point (bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Slow rising column of thin smoke, curling, widening upward, fading to alpha 0 at the top.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, fire, solid cloud.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### sh-09-steam-burst — utilisé par MMB-055

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 4x3 cells of 384x341, fit each into 256x256 (aligned bottom), re-pack 10 frames in one row 2560x256 -> WebP `public/game/main-menu/v1/shared/sh-09-steam-burst.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-09-steam-burst.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 10 animation frames arranged in a grid of 4 columns x 3 rows of equal cells of 384x341 px, read left to right then top to bottom; the last 2 cells stay empty and fully transparent; identical scale, registration and anchor point (bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Short burst of white steam jetting upward from a vent then dissipating, frame 1 small puff to frame 10 almost gone.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, reproduction of a specific film frame, actor likeness, franchise logo, vent drawn, fire.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### sh-10-clan-banner — utilisé par MMB-001

- Taille 1024x1024 · fond transparent · qualité high
- Export : cut 4x2 cells of 256x512, fit each into 256x512 (aligned top), re-pack 8 frames in one row 2048x512 -> WebP `public/game/main-menu/v1/shared/sh-10-clan-banner.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-10-clan-banner.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).
Format: PNG with a transparent background, canvas 1024x1024.
Layout: 8 animation frames arranged in a grid of 4 columns x 2 rows of equal cells of 256x512 px, read left to right then top to bottom; identical scale, registration and anchor point (top centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Yautja clan banner of stretched tanned hide hanging from a horizontal bone crossbar, painted abstract tribal pattern (no letters), bone and bronze charms at the hem, swaying gently in wind; crossbar fixed at the top of every cell.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, flag pole, readable symbols, human heraldry.
Output: one 1024x1024 PNG, transparent background (alpha), isolated element.
```

### sh-12-hunter-standing — utilisé par MMB-095

- Taille 1024x1536 · fond transparent · qualité high
- Export : cut 3x2 cells of 341x768, fit each into 512x1024 (aligned bottom), re-pack 6 frames in one row 3072x1024 -> WebP `public/game/main-menu/v1/shared/sh-12-hunter-standing.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-12-hunter-standing.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).
Format: PNG with a transparent background, canvas 1024x1536.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 341x768 px, read left to right then top to bottom; identical scale, registration and anchor point (feet bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Full-body Yautja hunter seen from behind three-quarter, standing still and looking into the distance to the right, broad shoulders, long dreadlocks, wrist gauntlets, shoulder plasma caster folded, mesh net under armour; near-silhouette with a strong rim light on the right edge; only breathing and dreadlocks move.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, facing camera, weapon raised, human features.
Output: one 1024x1536 PNG, transparent background (alpha), isolated element.
```

### sh-13-hunter-crouched — utilisé par MMB-072

- Taille 1536x1024 · fond transparent · qualité high
- Export : cut 3x2 cells of 512x512, fit each into 512x512 (aligned bottom), re-pack 6 frames in one row 3072x512 -> WebP `public/game/main-menu/v1/shared/sh-13-hunter-crouched.sheet.webp`
- Source : `art-source/main-menu-backgrounds-v1/shared/sh-13-hunter-crouched.png`

```text
Use case: stylized-concept
Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).
Format: PNG with a transparent background, canvas 1536x1024.
Layout: 6 animation frames arranged in a grid of 3 columns x 2 rows of equal cells of 512x512 px, read left to right then top to bottom; identical scale, registration and anchor point (knee and foot bottom centre) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.
Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.
Scene rig: Neutral light rig for reusable element: key light from upper right, soft neutral grey-white fill; the element will be colour-tinted at runtime, so paint it in desaturated warm greys with clear value structure.
Element: Yautja hunter crouched on one knee on a ledge, seen in profile facing right, one hand on the edge, head tilted as if scanning prey; near-silhouette with right rim light; only breathing, head tilt and dreads move.
Constraints: no text, letters, numbers, logos, UI, watermark.
Avoid: text, numbers, logo, UI, watermark, photograph, cartoon, anime, blurry, opaque background, ground fill, painted checkerboard, halo, white fringe, grid lines, frame numbers, different scale between frames, camera move between frames, different subject between frames, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, jumping, weapon fired.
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
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, waves breaking, foam.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

## MMB-001 — Yautja Prime homeworld - clan nursery village (night = sibling MMB-002)

- menuSceneKey : `new-game:village` (vérifié, app/game/nurseryArtManifest.ts) · repli resumeLocation `new-game`
- Éclairage v1 : day · politique nuit : pair:MMB-002
- Rig jour : Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.
- Rig nuit : Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.
- Calques partagés (aucune génération) : a1-banner → sh-10-clan-banner · a2-hearth-smoke → sh-08-smoke-column · fx-dust → sh-01-particles
- La nuit de MMB-001 réutilise les calques de MMB-002 (même lieu, déjà peint en nuit par édition de MMB-001) : ce sont les étapes « night » ci-dessous.

### 1. MMB-001/l0-sky@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l0-sky.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-001/l0-sky.webp`

```text
Use case: stylized-concept
Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.
Format: opaque landscape image 1536x1024, no transparency; the final frame is the central 16:9 band (80 px are cropped at the top and at the bottom), so keep everything important away from the top and bottom 80 px.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.
Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.
This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.
Scene rig (shared by every layer of this background): Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.
Layer request: Dawn sky over an alien desert world, hot amber glow at the right horizon fading to dusty violet at the top left, thin high streaks of cloud, a large pale moon low on the right.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, sun disc too bright, stars.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-001/l1-far@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l1-far.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 896, top 432, 1664x432 -> WebP `public/game/main-menu/v1/mmb-001/l1-far.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.
Layer request: Distant silhouette of a Yautja city: tall stepped basalt spires and a citadel crown on a ridge, right half of the frame, hazy and blue-violet from distance, its base dissolving into haze at the horizon line.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, detailed windows, modern skyscrapers.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 3. MMB-001/l2-mid@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l2-mid.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1024, top 547, 1536x576 -> WebP `public/game/main-menu/v1/mmb-001/l2-mid.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.
Layer request: Clan nursery village on a stone terrace: low domed huts of stretched hide over bone ribs and bronze frames, carved stone thresholds, drying racks, a small training circle of standing stones, centred around x 65%, sunlit from the right.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, people, oversized huts, modern materials.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 4. MMB-001/l3-near@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-001/l3-near.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 792, 2560x648 -> WebP `public/game/main-menu/v1/mmb-001/l3-near.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Wide eye-level view across a high basalt terrace of Yautja Prime at dawn; horizon at 56% of frame height; key light: low sun just above the horizon at the far right, warm amber, long shadows toward the left; fill: dusty violet sky light; palette #2a1f19 basalt, #8a5a32 bronze, #e0a56a dawn haze, #5c3f52 violet shadow.
Layer request: Dark foreground: weathered basalt ledge across the bottom, a hide curtain hanging at the far left edge, sparse dry spiky plants, all mostly in shadow with warm rim light on top edges.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, bright details at left, objects in the centre.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 5. MMB-002/l0-sky@night — night

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l0-sky.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-002/l0-sky.night.webp`

```text
Use case: stylized-concept
Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.
Format: opaque landscape image 1536x1024, no transparency; the final frame is the central 16:9 band (80 px are cropped at the top and at the bottom), so keep everything important away from the top and bottom 80 px.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.
Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.
This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.
Scene rig (shared by every layer of this background): Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.
Layer request: Night sky over an alien desert world, deep blue-black with dense faint stars, a large pale moon high on the right, a faint violet band of a distant nebula.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, daylight, clouds covering stars.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 6. MMB-002/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/l1-far.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l1-far.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 896, top 432, 1664x432 -> WebP `public/game/main-menu/v1/mmb-002/l1-far.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-001/l1-far of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: city silhouette dark blue, a few tiny warm window lights scattered on the spires.
Scene rig of this variant: Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 7. MMB-002/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/l2-mid.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l2-mid.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1024, top 547, 1536x576 -> WebP `public/game/main-menu/v1/mmb-002/l2-mid.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-001/l2-mid of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: huts lit from below by warm brazier glow on their right faces, moonlit blue tops, doorways glowing orange.
Scene rig of this variant: Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 8. MMB-002/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-001/l3-near.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-002/l3-near.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 792, 2560x648 -> WebP `public/game/main-menu/v1/mmb-002/l3-near.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-001/l3-near of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: almost black, thin cold moonlight rim on the top edges.
Scene rig of this variant: Same framing as MMB-001, night; horizon at 56%; key light: braziers in the village at x 60-75% casting warm orange light upward; fill: cold blue moonlight from upper right; palette #120d10 night, #2b2433 basalt in moonlight, #ff9a4a fire, #6f86a8 moonlight.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

## MMB-055 — Clan ship AVP - colossal hangar (night = ship night cycle)

- menuSceneKey : `clan-ship:hangar` (vérifié, app/game/systems/clanShipDocking.ts) · repli resumeLocation `clan-ship`
- Éclairage v1 : day · politique nuit : authored-night-counterpart
- Rig jour : Interior view of the hangar of an AVP-inspired Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
- Rig nuit : Interior view of the hangar of an AVP-inspired Yautja clan mothership during the ship's night cycle, floor seam at 62%; main amber overhead lights dimmed to faint embers; key light: cold blue-white starlight from the starfield bay at the right rear; secondary: turquoise guide strips on the deck and a few red standby lights on the gantries; palette #030406, #16120e, #4ad0c8, #b02a1c.
- Calques partagés (aucune génération) : a2-steam → sh-09-steam-burst · fx-motes → sh-01-particles

### 1. MMB-055/l0-sky@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l0-sky.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-055/l0-sky.webp`

```text
Use case: stylized-concept
Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.
Format: opaque landscape image 1536x1024, no transparency; the final frame is the central 16:9 band (80 px are cropped at the top and at the bottom), so keep everything important away from the top and bottom 80 px.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.
Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.
This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.
Scene rig (shared by every layer of this background): Interior view of the hangar of an AVP-inspired Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
Layer request: Huge starfield bay at the rear, deep space with faint nebula, framed by distant gantries silhouettes.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-055/l1-far@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l1-far.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 0, 2560x893 -> WebP `public/game/main-menu/v1/mmb-055/l1-far.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Interior view of the hangar of an AVP-inspired Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
Layer request: Cathedral-height ribbed arch vaults of dark weathered bronze and charcoal metal, layered docking gantries; the bay opening at the right stays transparent.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 3. MMB-055/l2-mid@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l2-mid.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1152, top 432, 1408x576 -> WebP `public/game/main-menu/v1/mmb-055/l2-mid.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Interior view of the hangar of an AVP-inspired Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
Layer request: Two docked organic Yautja dropships in cradles at x 60-90%, service arms, turquoise guide strips on the deck.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 4. MMB-055/l3-near@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l3-near.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 0, 2560x1440 -> WebP `public/game/main-menu/v1/mmb-055/l3-near.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Interior view of the hangar of an AVP-inspired Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
Layer request: Near: dark bronze rib at the left edge and deck edge at the bottom.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 5. MMB-055/a1-dropship@both — jour + nuit

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/a1-dropship.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1792, top 288, 256x86 -> WebP `public/game/main-menu/v1/mmb-055/a1-dropship.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Interior view of the hangar of an AVP-inspired Yautja clan mothership, floor seam at 62%, cool turquoise light from a starfield bay at the right rear, warm amber edge lights high overhead; palette #0b0d10, #2c241d, #6fd8cc, #d89a52.
Layer request: Distant small Yautja dropship silhouette gliding, side view heading right, engine glow.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 6. MMB-055/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/l0-sky.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l0-sky.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-055/l0-sky.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-055/l0-sky of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. The image stays fully opaque.
Change only: Ship night-cycle version: the starfield bay at the rear is darker and deeper, fewer bright stars, the faint nebula cooler; gantry silhouettes framing it almost black, with two or three tiny red standby lights.
Scene rig of this variant: Interior view of the hangar of an AVP-inspired Yautja clan mothership during the ship's night cycle, floor seam at 62%; main amber overhead lights dimmed to faint embers; key light: cold blue-white starlight from the starfield bay at the right rear; secondary: turquoise guide strips on the deck and a few red standby lights on the gantries; palette #030406, #16120e, #4ad0c8, #b02a1c.
Output: same size (1536x1024), opaque PNG. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 7. MMB-055/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/l1-far.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l1-far.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 0, 2560x893 -> WebP `public/game/main-menu/v1/mmb-055/l1-far.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-055/l1-far of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to ship night cycle: the ribbed arch vaults sink into darkness, the high amber edge lights reduced to faint ember dots, cold starlight rim along the right edges of the ribs, a few tiny red standby lights on the docking gantries; the bay opening at the right stays fully transparent.
Scene rig of this variant: Interior view of the hangar of an AVP-inspired Yautja clan mothership during the ship's night cycle, floor seam at 62%; main amber overhead lights dimmed to faint embers; key light: cold blue-white starlight from the starfield bay at the right rear; secondary: turquoise guide strips on the deck and a few red standby lights on the gantries; palette #030406, #16120e, #4ad0c8, #b02a1c.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 8. MMB-055/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/l2-mid.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l2-mid.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1152, top 432, 1408x576 -> WebP `public/game/main-menu/v1/mmb-055/l2-mid.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-055/l2-mid of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to ship night cycle: the two docked dropships in deep shadow, their hulls outlined by cold starlight rims, small turquoise interior lights at their hatches, turquoise guide strips on the deck glowing brighter against the dark.
Scene rig of this variant: Interior view of the hangar of an AVP-inspired Yautja clan mothership during the ship's night cycle, floor seam at 62%; main amber overhead lights dimmed to faint embers; key light: cold blue-white starlight from the starfield bay at the right rear; secondary: turquoise guide strips on the deck and a few red standby lights on the gantries; palette #030406, #16120e, #4ad0c8, #b02a1c.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, human face on a Yautja, smooth skin, mammal ears, superhero costume, film poster composition, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 9. MMB-055/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-055/l3-near.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-055/l3-near.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 0, 2560x1440 -> WebP `public/game/main-menu/v1/mmb-055/l3-near.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-055/l3-near of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to ship night cycle: the bronze rib at the left and the deck edge almost black, a thin turquoise rim from the guide strips.
Scene rig of this variant: Interior view of the hangar of an AVP-inspired Yautja clan mothership during the ship's night cycle, floor seam at 62%; main amber overhead lights dimmed to faint embers; key light: cold blue-white starlight from the starfield bay at the right rear; secondary: turquoise guide strips on the deck and a few red standby lights on the gantries; palette #030406, #16120e, #4ad0c8, #b02a1c.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

## MMB-072 — Hunting jungle - cloaked hunter on a rainforest branch

- menuSceneKey : `mission:rainforest-branch` (non vérifié dans le code) · repli resumeLocation `mission`
- Éclairage v1 : day · politique nuit : authored-night-counterpart
- Rig jour : Eye-level view in a rainforest from treetop height; horizon hidden at 50%; key light: grey rain light from upper right; palette #0a120e, #26382c, #8aa090, #d0d8c8.
- Rig nuit : Eye-level view in a rainforest from treetop height at night in light rain; horizon hidden at 50%; key light: cold diffuse moonlight from upper right filtering through rain and canopy; secondary: pale green bioluminescent fungus on bark and scattered fireflies; palette #03060a, #10201a, #7090b0 moonlight, #6ad0a0 bioluminescence.
- Calques partagés (aucune génération) : a1-hunter-cloaked → sh-13-hunter-crouched · a2-rain → sh-04-rain · fx-mist → sh-02-fog-band

### 1. MMB-072/l0-sky@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l0-sky.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-072/l0-sky.webp`

```text
Use case: stylized-concept
Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.
Format: opaque landscape image 1536x1024, no transparency; the final frame is the central 16:9 band (80 px are cropped at the top and at the bottom), so keep everything important away from the top and bottom 80 px.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.
Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.
This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.
Scene rig (shared by every layer of this background): Eye-level view in a rainforest from treetop height; horizon hidden at 50%; key light: grey rain light from upper right; palette #0a120e, #26382c, #8aa090, #d0d8c8.
Layer request: Grey rain-soaked jungle depths with mist, light from upper right.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-072/l1-far@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l1-far.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 512, top 0, 2048x1152 -> WebP `public/game/main-menu/v1/mmb-072/l1-far.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Eye-level view in a rainforest from treetop height; horizon hidden at 50%; key light: grey rain light from upper right; palette #0a120e, #26382c, #8aa090, #d0d8c8.
Layer request: Silhouettes of tall trees fading in rain and mist.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 3. MMB-072/l2-mid@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l2-mid.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1280, top 504, 1280x360 -> WebP `public/game/main-menu/v1/mmb-072/l2-mid.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Eye-level view in a rainforest from treetop height; horizon hidden at 50%; key light: grey rain light from upper right; palette #0a120e, #26382c, #8aa090, #d0d8c8.
Layer request: A massive horizontal tree branch crossing from x 50% to the right edge at y 45%, moss and vines, wet.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 4. MMB-072/l3-near@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l3-near.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 0, 2560x1440 -> WebP `public/game/main-menu/v1/mmb-072/l3-near.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): Eye-level view in a rainforest from treetop height; horizon hidden at 50%; key light: grey rain light from upper right; palette #0a120e, #26382c, #8aa090, #d0d8c8.
Layer request: Near: dripping dark leaves at the left and bottom.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 5. MMB-072/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/l0-sky.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l0-sky.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-072/l0-sky.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-072/l0-sky of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. The image stays fully opaque.
Change only: Night version: very dark blue-green rain-soaked jungle depths with mist, a faint cold moonlit haze at upper right where the canopy thins; no daylight.
Scene rig of this variant: Eye-level view in a rainforest from treetop height at night in light rain; horizon hidden at 50%; key light: cold diffuse moonlight from upper right filtering through rain and canopy; secondary: pale green bioluminescent fungus on bark and scattered fireflies; palette #03060a, #10201a, #7090b0 moonlight, #6ad0a0 bioluminescence.
Output: same size (1536x1024), opaque PNG. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 6. MMB-072/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/l1-far.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l1-far.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 512, top 0, 2048x1152 -> WebP `public/game/main-menu/v1/mmb-072/l1-far.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-072/l1-far of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: tall tree silhouettes dark blue, fading into black mist, faint cold moonlight on their right edges.
Scene rig of this variant: Eye-level view in a rainforest from treetop height at night in light rain; horizon hidden at 50%; key light: cold diffuse moonlight from upper right filtering through rain and canopy; secondary: pale green bioluminescent fungus on bark and scattered fireflies; palette #03060a, #10201a, #7090b0 moonlight, #6ad0a0 bioluminescence.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 7. MMB-072/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/l2-mid.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l2-mid.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1280, top 504, 1280x360 -> WebP `public/game/main-menu/v1/mmb-072/l2-mid.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-072/l2-mid of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: the massive branch dark and wet, cold moonlit rim along its top, small patches of pale green glowing fungus in the moss, rain beads catching light.
Scene rig of this variant: Eye-level view in a rainforest from treetop height at night in light rain; horizon hidden at 50%; key light: cold diffuse moonlight from upper right filtering through rain and canopy; secondary: pale green bioluminescent fungus on bark and scattered fireflies; palette #03060a, #10201a, #7090b0 moonlight, #6ad0a0 bioluminescence.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 8. MMB-072/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-072/l3-near.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-072/l3-near.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 0, 2560x1440 -> WebP `public/game/main-menu/v1/mmb-072/l3-near.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-072/l3-near of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: dripping leaves at the left and bottom almost black, wet rims catching cold moonlight.
Scene rig of this variant: Eye-level view in a rainforest from treetop height at night in light rain; horizon hidden at 50%; key light: cold diffuse moonlight from upper right filtering through rain and canopy; secondary: pale green bioluminescent fungus on bark and scattered fireflies; palette #03060a, #10201a, #7090b0 moonlight, #6ad0a0 bioluminescence.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

## MMB-095 — Human city - Calder metropolis, The Isles (v1 art is night; day counterpart authored)

- menuSceneKey : `isles:calder` (vérifié, app/game/data/islesArchipelagoV1.json) · repli resumeLocation `null`
- Éclairage v1 : night · politique nuit : authored-day-counterpart
- Rig jour : View from a cliff above a modern coastal metropolis on a humid overcast day after rain; horizon at 45%; key light: soft diffuse daylight from upper right breaking through clouds; fill: grey-blue sky light; wet surfaces glistening; palette #1a2028 shadow, #4a5868 concrete, #c8d0d8 cloud light, #6a90a8 sea.
- Rig nuit : View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
- Calques partagés (aucune génération) : a2-rain → sh-04-rain · fx-hunter → sh-12-hunter-standing

### 1. MMB-095/l0-sky@night — night

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l0-sky.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-095/l0-sky.night.webp`

```text
Use case: stylized-concept
Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.
Format: opaque landscape image 1536x1024, no transparency; the final frame is the central 16:9 band (80 px are cropped at the top and at the bottom), so keep everything important away from the top and bottom 80 px.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.
Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.
This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.
Scene rig (shared by every layer of this background): View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
Layer request: Overcast night sky lit orange from below by city light.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-095/l1-far@night — night

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l1-far.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 896, top 288, 1664x504 -> WebP `public/game/main-menu/v1/mmb-095/l1-far.night.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
Layer request: Modern city skyline with skyscrapers at x 45-100%, lit windows, a bay with bridges.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, readable signs, logos.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 3. MMB-095/l2-mid@night — night

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l2-mid.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 768, top 648, 1792x360 -> WebP `public/game/main-menu/v1/mmb-095/l2-mid.night.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
Layer request: Lower city blocks and coastal road at the cliff foot, street lights.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 4. MMB-095/l3-near@night — night

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l3-near.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1024, top 864, 1536x576 -> WebP `public/game/main-menu/v1/mmb-095/l3-near.night.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
Layer request: Near: cliff top with wet rocks and a radio mast base, dark.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 5. MMB-095/a1-city-lights@both — jour + nuit

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/a1-city-lights.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 896, top 288, 1664x504 -> WebP `public/game/main-menu/v1/mmb-095/a1-city-lights.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View from a cliff above a modern coastal metropolis at night in rain; horizon at 45%; key light: city glow; fill: cold moon behind clouds; palette #06080c, #1a2230, #ffb060, #6a90c0.
Layer request: Scattered small window lights and aircraft warning lights over a skyline, light only.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 6. MMB-095/l0-sky@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/l0-sky.night.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l0-sky.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-095/l0-sky.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-095/l0-sky of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. The image stays fully opaque.
Change only: Day version: overcast grey sky after rain, bright breaks in the clouds at upper right, no orange city glow, no moon.
Scene rig of this variant: View from a cliff above a modern coastal metropolis on a humid overcast day after rain; horizon at 45%; key light: soft diffuse daylight from upper right breaking through clouds; fill: grey-blue sky light; wet surfaces glistening; palette #1a2028 shadow, #4a5868 concrete, #c8d0d8 cloud light, #6a90a8 sea.
Output: same size (1536x1024), opaque PNG. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 7. MMB-095/l1-far@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/l1-far.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l1-far.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 896, top 288, 1664x504 -> WebP `public/game/main-menu/v1/mmb-095/l1-far.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-095/l1-far of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to day: the modern skyline in grey-blue daylight haze, glass towers reflecting the cloudy sky, windows dark, bay and bridges readable; no readable signs or logos.
Scene rig of this variant: View from a cliff above a modern coastal metropolis on a humid overcast day after rain; horizon at 45%; key light: soft diffuse daylight from upper right breaking through clouds; fill: grey-blue sky light; wet surfaces glistening; palette #1a2028 shadow, #4a5868 concrete, #c8d0d8 cloud light, #6a90a8 sea.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, readable signs, logos.
```

### 8. MMB-095/l2-mid@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/l2-mid.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l2-mid.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 768, top 648, 1792x360 -> WebP `public/game/main-menu/v1/mmb-095/l2-mid.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-095/l2-mid of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to day: lower city blocks and the coastal road at the cliff foot in soft daylight, wet asphalt, street lights off.
Scene rig of this variant: View from a cliff above a modern coastal metropolis on a humid overcast day after rain; horizon at 45%; key light: soft diffuse daylight from upper right breaking through clouds; fill: grey-blue sky light; wet surfaces glistening; palette #1a2028 shadow, #4a5868 concrete, #c8d0d8 cloud light, #6a90a8 sea.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 9. MMB-095/l3-near@day — day

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-095/l3-near.night.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-095/l3-near.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1024, top 864, 1536x576 -> WebP `public/game/main-menu/v1/mmb-095/l3-near.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-095/l3-near of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to day: wet cliff-top rocks and the radio mast base dark grey with soft daylight sheen.
Scene rig of this variant: View from a cliff above a modern coastal metropolis on a humid overcast day after rain; horizon at 45%; key light: soft diffuse daylight from upper right breaking through clouds; fill: grey-blue sky light; wet surfaces glistening; palette #1a2028 shadow, #4a5868 concrete, #c8d0d8 cloud light, #6a90a8 sea.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

## MMB-098 — The Isles - Ember volcano and old port

- menuSceneKey : `isles:ember` (vérifié, app/game/data/islesArchipelagoV1.json) · repli resumeLocation `null`
- Éclairage v1 : day · politique nuit : authored-night-counterpart
- Rig jour : View across a harbour toward a smoking tropical volcano; horizon at 52%; key light: orange sunset at the right; palette #120a08, #4a2a1a, #f09050, #3a5a6a.
- Rig nuit : View across a harbour toward a smoking tropical volcano at night; horizon at 52%; key light: deep red-orange glow of the volcano's summit crater reflected on its smoke plume; secondary: warm sodium street lamps and house windows of the small port town, fishing boat masthead lights; fill: pale moonlight from upper right on the water; palette #06060a night, #1a1418 rock, #ff6a2a crater glow, #ffb060 port lights.
- Calques partagés (aucune génération) : a1-volcano-smoke → sh-08-smoke-column · a2-water → sh-17-water-shimmer

### 1. MMB-098/l0-sky@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l0-sky.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-098/l0-sky.webp`

```text
Use case: stylized-concept
Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.
Format: opaque landscape image 1536x1024, no transparency; the final frame is the central 16:9 band (80 px are cropped at the top and at the bottom), so keep everything important away from the top and bottom 80 px.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.
Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.
This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.
Scene rig (shared by every layer of this background): View across a harbour toward a smoking tropical volcano; horizon at 52%; key light: orange sunset at the right; palette #120a08, #4a2a1a, #f09050, #3a5a6a.
Layer request: Orange-violet sunset sky.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, opaque, fully painted, no transparency.
```

### 2. MMB-098/l1-far@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l1-far.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1152, top 144, 1408x648 -> WebP `public/game/main-menu/v1/mmb-098/l1-far.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View across a harbour toward a smoking tropical volcano; horizon at 52%; key light: orange sunset at the right; palette #120a08, #4a2a1a, #f09050, #3a5a6a.
Layer request: Tropical volcano with green lower slopes and a smoking summit at x 72%.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 3. MMB-098/l2-mid@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l2-mid.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 896, top 648, 1664x360 -> WebP `public/game/main-menu/v1/mmb-098/l2-mid.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View across a harbour toward a smoking tropical volcano; horizon at 52%; key light: orange sunset at the right; palette #120a08, #4a2a1a, #f09050, #3a5a6a.
Layer request: Small port town with a pier, fishing boats and colourful houses.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, readable signs.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 4. MMB-098/l3-near@day — day

- Mode : nouvelle image · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l3-near.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 936, 2560x504 -> WebP `public/game/main-menu/v1/mmb-098/l3-near.webp`

```text
Use case: stylized-concept
Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.
Format: PNG with a transparent background, landscape 1536x1024; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.
Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).
Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.
Scene rig (shared by every layer of this background): View across a harbour toward a smoking tropical volcano; horizon at 52%; key light: orange sunset at the right; palette #120a08, #4a2a1a, #f09050, #3a5a6a.
Layer request: Near: dark volcanic rocks at the shore.
Constraints: no text, letters, numbers, logos, UI, border, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
Output: one 1536x1024 PNG, transparent background (alpha), isolated element.
```

### 5. MMB-098/l0-sky@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/l0-sky.png` · taille 1536x1024 · fond **opaque** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l0-sky.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos) -> WebP `public/game/main-menu/v1/mmb-098/l0-sky.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-098/l0-sky of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. The image stays fully opaque.
Change only: Night version: deep blue-violet night sky with stars and a pale moon high at upper right, the lower part of the sky faintly lit red by the volcano; no sunset colours.
Scene rig of this variant: View across a harbour toward a smoking tropical volcano at night; horizon at 52%; key light: deep red-orange glow of the volcano's summit crater reflected on its smoke plume; secondary: warm sodium street lamps and house windows of the small port town, fishing boat masthead lights; fill: pale moonlight from upper right on the water; palette #06060a night, #1a1418 rock, #ff6a2a crater glow, #ffb060 port lights.
Output: same size (1536x1024), opaque PNG. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, split screen, photograph, photorealistic 3D render, cartoon, anime, chibi, oversaturated neon, lens flare spam, blurry, low detail, jpeg artefacts, cropped focal subject, bright busy detail in the left 40% of the frame, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 6. MMB-098/l1-far@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/l1-far.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l1-far.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 1152, top 144, 1408x648 -> WebP `public/game/main-menu/v1/mmb-098/l1-far.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-098/l1-far of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: the volcano dark green-black, its summit crater glowing deep red-orange and lighting the underside of its smoke from below, a few faint lava glints near the summit only.
Scene rig of this variant: View across a harbour toward a smoking tropical volcano at night; horizon at 52%; key light: deep red-orange glow of the volcano's summit crater reflected on its smoke plume; secondary: warm sodium street lamps and house windows of the small port town, fishing boat masthead lights; fill: pale moonlight from upper right on the water; palette #06060a night, #1a1418 rock, #ff6a2a crater glow, #ffb060 port lights.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```

### 7. MMB-098/l2-mid@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/l2-mid.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l2-mid.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 896, top 648, 1664x360 -> WebP `public/game/main-menu/v1/mmb-098/l2-mid.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-098/l2-mid of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: the small port town with warm lit windows and sodium street lamps along the pier, fishing boats with small masthead lights, colourful houses now muted in shadow; no readable signs.
Scene rig of this variant: View across a harbour toward a smoking tropical volcano at night; horizon at 52%; key light: deep red-orange glow of the volcano's summit crater reflected on its smoke plume; secondary: warm sodium street lamps and house windows of the small port town, fishing boat masthead lights; fill: pale moonlight from upper right on the water; palette #06060a night, #1a1418 rock, #ff6a2a crater glow, #ffb060 port lights.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin, readable signs.
```

### 8. MMB-098/l3-near@night — night

- Mode : **édition** — joindre `art-source/main-menu-backgrounds-v1/MMB-098/l3-near.png` · taille 1536x1024 · fond **transparent** · qualité high · PNG
- Source : `art-source/main-menu-backgrounds-v1/MMB-098/l3-near.night.png`
- Export : crop 1536x864 at (0, 80) -> resize 2560x1440 (Lanczos), then crop the box left 0, top 936, 2560x504 -> WebP `public/game/main-menu/v1/mmb-098/l3-near.night.webp`

```text
Use case: precise-object-edit
Reference: the attached image is layer MMB-098/l3-near of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. Keep the same transparency mask: everything transparent in the attached image stays fully transparent.
Change only: Relight to night: volcanic shore rocks black with thin wet glints from the port lights.
Scene rig of this variant: View across a harbour toward a smoking tropical volcano at night; horizon at 52%; key light: deep red-orange glow of the volcano's summit crater reflected on its smoke plume; secondary: warm sodium street lamps and house windows of the small port town, fishing boat masthead lights; fill: pale moonlight from upper right on the water; palette #06060a night, #1a1418 rock, #ff6a2a crater glow, #ffb060 port lights.
Output: same size (1536x1024), PNG with a transparent background. No text, letters, numbers, logos, UI, watermark.
Avoid: text, letters, readable glyphs, numbers, logo, UI, HUD, watermark, signature, border, frame, multi-panel, collage, photograph, photorealistic 3D render, cartoon, anime, blurry, low detail, bright busy detail in the left 40% of the frame, opaque background, sky fill, ground fill outside the subject, painted checkerboard, gradient backdrop, vignette, halo, white fringe, drop shadow on empty canvas, reproduction of a specific film frame, actor likeness, franchise logo, xenomorph creatures, alien hive resin.
```
