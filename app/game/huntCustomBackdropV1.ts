import type { HuntCustomBackdropV1, HuntCustomBackdropVariantV1, HuntCustomCavernFamilyV1,
  HuntCustomOpenAirBackdropVariantV1 } from "./systems/huntCustomLevelV1";

/**
 * Backdrops for hosted custom hunt levels (V1).
 *
 * Drawn in SCREEN space, before the world transform; they replace the
 * mission's sky and panorama. When the level names an `image` and the runtime
 * loaded it, that panorama is tiled with horizontal parallax. Otherwise the
 * variant is drawn in code, all original shapes of this game:
 * - "ship-hull": dark bulkheads, structural ribs, conduit runs, emergency strips;
 * - "high-massif": jagged snow-capped ridges; "ash-plain": flat-topped mesas;
 * - "pillar-forest": stone columns; "dune-sea": rolling dunes;
 * - "shore-cliffs": headlands over a moving water line.
 * - "natural-cavern": enclosed walls with twelve terrain-specific silhouettes;
 *   an optional world span keeps the arrival and extraction under the open sky.
 * Open-air variants shift their horizon a quarter of the vertical camera move.
 *
 * Hot path: called once per rendered frame. It allocates nothing (flat fills
 * and paths, no gradients, no arrays) and leaves the context state as it found
 * it. Main-thread Canvas 2D only.
 *
 * @example
 * drawHuntCustomBackdropV1(context, level.backdrop, cameraX, state.elapsed, reducedMotion, 1280, 720, 624 - cameraY,
 *   assets.customBackdropV1 ?? null, cameraY);
 */
export const SHIP_HULL_BACKDROP_DEFAULTS_V1 = {
  bulkhead: "#0b0f12",
  rib: "#1a2226",
  conduit: "#27343a",
  emergency: "#c2261c",
} as const;

const RIB_SPACING = 320;
const RIB_PARALLAX = 0.42;
const PANEL_SPACING = 520;
const PANEL_PARALLAX = 0.18;
const CONDUIT_PARALLAX = 0.3;
const EMERGENCY_PERIOD_SECONDS = 2.4;

/** Default colours of the open-air variants (`sky`, `far`, `near`, `accent`). */
export const OPEN_AIR_BACKDROP_DEFAULTS_V1: Readonly<Record<HuntCustomOpenAirBackdropVariantV1,
  { sky: string; far: string; near: string; accent: string }>> = {
  "high-massif": { sky: "#0b1a2a", far: "#29455c", near: "#17293a", accent: "#d8eef6" },
  "ash-plain": { sky: "#1d1514", far: "#4a3029", near: "#2a1c19", accent: "#ff8a4c" },
  "pillar-forest": { sky: "#0f1d17", far: "#2c4737", near: "#182a20", accent: "#a7d48a" },
  "dune-sea": { sky: "#2a1d12", far: "#7a5a37", near: "#4c3520", accent: "#f2c98a" },
  "shore-cliffs": { sky: "#0c1a24", far: "#2f4a57", near: "#183039", accent: "#7fd4e0" },
};

const DEFAULT_IMAGE_PARALLAX = 0.12;
const FAR_PARALLAX = 0.08;
const NEAR_PARALLAX = 0.22;
const RIDGE_STEP = 12;

const frac = (value: number): number => value - Math.floor(value);
/** Triangle wave in [0, 1]: sharp, deterministic ridges. */
const tri = (value: number): number => 1 - Math.abs(2 * frac(value) - 1);

/** Silhouette height above the horizon at world-parallax x, per variant and layer (0 far, 1 near). */
function ridgeHeight(variant: HuntCustomBackdropVariantV1, layer: 0 | 1, x: number, elapsed: number): number {
  switch (variant) {
    case "high-massif":
      return layer === 0 ? 70 + 230 * tri(x / 420) + 70 * tri(x / 160 + 0.3) : 30 + 120 * tri(x / 270 + 0.5) + 30 * tri(x / 85);
    case "ash-plain":
      return layer === 0 ? 50 + (frac(x / 640) < 0.42 ? 130 : 26) + 8 * Math.sin(x / 40)
        : 26 + (frac(x / 380 + 0.2) < 0.3 ? 70 : 10);
    case "pillar-forest":
      return layer === 0 ? (frac(x / 150) < 0.2 ? 460 : 70 + 30 * Math.sin(x / 90))
        : (frac(x / 240 + 0.4) < 0.16 ? 560 : 36 + 14 * Math.sin(x / 50));
    case "dune-sea":
      return layer === 0 ? 80 + 50 * Math.sin(x / 300) + 22 * Math.sin(x / 97) : 36 + 28 * Math.sin(x / 180 + 1);
    case "shore-cliffs":
      return layer === 0 ? 120 + 110 * tri(x / 560) * (frac(x / 1120) < 0.5 ? 1 : 0.35)
        : 18 + 6 * Math.sin(x / 38 + elapsed * 1.4) + 4 * Math.sin(x / 13 - elapsed);
    default:
      return 0;
  }
}

function fillRidge(context: CanvasRenderingContext2D, variant: HuntCustomBackdropVariantV1, layer: 0 | 1,
  offsetX: number, horizon: number, elapsed: number, viewWidth: number, viewHeight: number): void {
  context.beginPath();
  context.moveTo(0, viewHeight);
  for (let x = 0; x <= viewWidth + RIDGE_STEP; x += RIDGE_STEP) {
    context.lineTo(x, horizon - ridgeHeight(variant, layer, x + offsetX, elapsed));
  }
  context.lineTo(viewWidth + RIDGE_STEP, viewHeight);
  context.closePath();
}

function drawOpenAirBackdrop(context: CanvasRenderingContext2D, backdrop: HuntCustomBackdropV1,
  variant: HuntCustomOpenAirBackdropVariantV1, cameraX: number, cameraY: number,
  elapsedSeconds: number, reducedMotion: boolean, viewWidth: number, viewHeight: number, floorY: number): void {
  const defaults = OPEN_AIR_BACKDROP_DEFAULTS_V1[variant];
  const sky = backdrop.palette?.sky ?? defaults.sky;
  const far = backdrop.palette?.far ?? defaults.far;
  const near = backdrop.palette?.near ?? defaults.near;
  const accent = backdrop.palette?.accent ?? defaults.accent;
  const elapsed = reducedMotion ? 0 : elapsedSeconds;
  // `floorY` is already in screen space (world floor - cameraY); the horizon follows a quarter of a vertical move.
  const horizon = floorY - 70 + cameraY * 0.75;
  context.save();
  context.globalAlpha = 1;
  context.fillStyle = sky;
  context.fillRect(0, 0, viewWidth, viewHeight);
  context.globalAlpha = 0.22;
  context.fillStyle = far;
  context.fillRect(0, horizon - 260, viewWidth, 140);
  context.globalAlpha = 0.36;
  context.fillRect(0, horizon - 120, viewWidth, viewHeight);
  context.globalAlpha = 1;
  fillRidge(context, variant, 0, cameraX * FAR_PARALLAX, horizon - 40, elapsed, viewWidth, viewHeight);
  context.fillStyle = far;
  context.fill();
  context.globalAlpha = variant === "ash-plain" ? 0.7 : 0.55;
  context.strokeStyle = accent;
  context.lineWidth = 2;
  context.stroke();
  context.globalAlpha = 1;
  fillRidge(context, variant, 1, cameraX * NEAR_PARALLAX, horizon + 30, elapsed, viewWidth, viewHeight);
  context.fillStyle = near;
  context.fill();
  if (variant === "shore-cliffs") {
    context.globalAlpha = 0.5;
    context.strokeStyle = accent;
    context.stroke();
  }
  context.restore();
}

/** Native wall colours. Families also change geometry; these are not sprite variants. */
export const NATURAL_CAVERN_BACKDROP_DEFAULTS_V1: Readonly<Record<HuntCustomCavernFamilyV1,
  { sky: string; far: string; near: string; accent: string }>> = {
  canopy: { sky: "#101a14", far: "#283b2a", near: "#354331", accent: "#78936b" },
  savanna: { sky: "#201b16", far: "#43392b", near: "#554837", accent: "#a18b66" },
  karst: { sky: "#141d20", far: "#304249", near: "#435256", accent: "#89a9ac" },
  "ice-shelf": { sky: "#11202a", far: "#284758", near: "#3e6274", accent: "#a2ccd4" },
  basalt: { sky: "#16181c", far: "#30333a", near: "#41434b", accent: "#898b94" },
  marsh: { sky: "#131c17", far: "#2e3c2c", near: "#414a35", accent: "#869773" },
  dunes: { sky: "#241e19", far: "#4c3e2d", near: "#62513c", accent: "#b39b75" },
  tidal: { sky: "#101d23", far: "#28444c", near: "#3b545a", accent: "#82b0b7" },
  fungal: { sky: "#1c1825", far: "#3a3247", near: "#4d4354", accent: "#a2a997" },
  ruins: { sky: "#1c1e1c", far: "#3d423b", near: "#565b4f", accent: "#a3aa8f" },
  storm: { sky: "#171d26", far: "#313e4c", near: "#465362", accent: "#90a2b7" },
  industrial: { sky: "#121c20", far: "#2c3c43", near: "#42545b", accent: "#9aaba8" },
};

const CAVERN_FEATURE_SPACING_V1: Readonly<Record<HuntCustomCavernFamilyV1, number>> = {
  canopy: 290, savanna: 430, karst: 180, "ice-shelf": 230, basalt: 140, marsh: 240,
  dunes: 350, tidal: 390, fungal: 270, ruins: 320, storm: 250, industrial: 360,
};

/** Fixed integer noise: no wall changes shape when a session or frame resumes. */
function cavernNoise(index: number, seed: number): number {
  let n = Math.imul(index | 0, 374761393) ^ seed;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 0xffffffff;
}

function cavernRoofDepth(family: HuntCustomCavernFamilyV1, x: number): number {
  switch (family) {
    case "canopy": return 94 + 80 * Math.pow(.5 + .5 * Math.sin(x / 115), 3);
    case "savanna": return 136 + 13 * Math.sin(x / 145) + 7 * Math.sin(x / 38);
    case "karst": return 66 + 112 * Math.pow(tri(x / 155), 5) + 30 * tri(x / 63);
    case "ice-shelf": return 76 + 74 * tri(x / 220) + 24 * tri(x / 55 + .4);
    case "basalt": return 97 + 44 * Math.sin(x / 330) + 9 * tri(x / 48);
    case "marsh": return 128 + 76 * Math.pow(.5 + .5 * Math.sin(x / 93), 5);
    case "dunes": return 128 + 39 * Math.sin(x / 178) + 13 * Math.sin(x / 62);
    case "tidal": return 92 + 47 * Math.sin(x / 235) + 18 * Math.sin(x / 72);
    case "fungal": return 106 + 36 * Math.sin(x / 120) + 28 * Math.pow(tri(x / 67), 4);
    case "ruins": return 142 + (frac(x / 320) < .16 ? 48 : 0);
    case "storm": return 78 + 102 * tri(x / 260 + .13) + 18 * tri(x / 73);
    case "industrial": return 134 + (frac(x / 360) < .13 ? 34 : 0);
  }
}

function drawCavernDetails(context: CanvasRenderingContext2D, family: HuntCustomCavernFamilyV1,
  seed: number, offset: number, ceiling: number, floor: number, width: number,
  far: string, near: string, accent: string, elapsed: number): void {
  const spacing = CAVERN_FEATURE_SPACING_V1[family];
  const first = Math.floor(offset / spacing) - 1;
  context.save();
  context.strokeStyle = accent; context.fillStyle = near; context.lineWidth = 2;
  for (let index = first; index * spacing - offset < width + spacing; index++) {
    const x = index * spacing - offset;
    const variation = cavernNoise(index, seed);
    const top = ceiling + 95 + variation * 42;
    switch (family) {
      case "canopy": {
        // Broad root buttresses fork into the roof; no sky between the forks.
        context.globalAlpha = .7; context.fillStyle = near;
        context.beginPath(); context.moveTo(x - 40, ceiling);
        context.bezierCurveTo(x + 88, top + 8, x + 36, floor - 84, x + 116, floor + 24);
        context.lineTo(x + 66, floor + 24);
        context.bezierCurveTo(x + 3, floor - 90, x + 58, top + 80, x - 70, ceiling); context.fill();
        context.globalAlpha = .24; context.beginPath(); context.moveTo(x - 12, top);
        context.bezierCurveTo(x + 80, top + 80, x + 9, floor - 125, x + 88, floor); context.stroke();
        context.beginPath(); context.moveTo(x + 36, top + 118); context.quadraticCurveTo(x + 125, top + 45, x + 205, top - 10); context.stroke();
        break;
      }
      case "savanna": {
        // A low erosion shelter: long bedding lines and a broad worn support.
        context.globalAlpha = .36;
        for (let row = 0; row < 6; row++) {
          const y = top + 35 + row * 41;
          context.beginPath(); context.moveTo(x, y);
          context.bezierCurveTo(x + 126, y + 19, x + 260, y - 16, x + spacing, y + 3); context.stroke();
        }
        context.globalAlpha = .42; context.fillStyle = near;
        context.beginPath(); context.moveTo(x + 145, top);
        context.quadraticCurveTo(x + 105, floor - 90, x + 86, floor + 12); context.lineTo(x + 178, floor + 12);
        context.quadraticCurveTo(x + 144, floor - 135, x + 187, top); context.fill();
        break;
      }
      case "karst": {
        context.globalAlpha = .55; context.fillStyle = near;
        context.beginPath(); context.moveTo(x + 8, top - 50); context.lineTo(x + 45, top + 115 + variation * 60);
        context.lineTo(x + 80, top - 50); context.closePath(); context.fill();
        context.beginPath(); context.moveTo(x + 85, floor + 15); context.lineTo(x + 117, floor - 54 - variation * 74);
        context.lineTo(x + 151, floor + 15); context.closePath(); context.fill();
        context.globalAlpha = .25; context.beginPath(); context.moveTo(x + 45, top + 16);
        context.lineTo(x + 45, top + 100); context.stroke();
        break;
      }
      case "ice-shelf": {
        // Angular fractures and translucent planar faces, not stone teeth recoloured blue.
        context.globalAlpha = .31; context.fillStyle = accent;
        context.beginPath(); context.moveTo(x + 16, top - 55); context.lineTo(x + 101, top + 24);
        context.lineTo(x + 167, floor - 48); context.lineTo(x + 94, floor + 8);
        context.lineTo(x + 54, top + 160); context.closePath(); context.fill();
        context.globalAlpha = .55; context.beginPath(); context.moveTo(x + 101, top + 24);
        context.lineTo(x + 83, top + 137); context.lineTo(x + 142, floor - 71); context.stroke();
        break;
      }
      case "basalt": {
        // Cold columns and a continuous tube; warmth belongs to actual active vents.
        context.globalAlpha = .37 + variation * .14; context.fillStyle = near;
        context.beginPath(); context.moveTo(x + 12, top - 70); context.lineTo(x + 86, top - 61);
        context.lineTo(x + 110, floor + 24); context.lineTo(x + 28, floor + 24); context.closePath(); context.fill();
        context.globalAlpha = .27; context.beginPath(); context.moveTo(x + 86, top - 61);
        context.lineTo(x + 110, floor + 24); context.stroke();
        for (let row = 0; row < 4; row++) {
          const y = top + 42 + row * 73;
          context.beginPath(); context.moveTo(x + 22, y); context.lineTo(x + 100, y + 12 - variation * 24); context.stroke();
        }
        break;
      }
      case "marsh": {
        // A dry pocket beneath a root mat, with hanging bent roots and a damp back wall.
        context.globalAlpha = .6; context.lineWidth = 12 + variation * 13; context.strokeStyle = near;
        context.beginPath(); context.moveTo(x + 22, ceiling);
        context.bezierCurveTo(x - 20, top + 126, x + 168, top + 65, x + 82, floor - 36); context.stroke();
        context.lineWidth = 2; context.strokeStyle = accent; context.globalAlpha = .26;
        context.beginPath(); context.moveTo(x + 110, top - 10); context.quadraticCurveTo(x + 73, top + 130, x + 128, top + 205); context.stroke();
        context.fillStyle = far; context.globalAlpha = .7; context.fillRect(x, floor - 43, spacing, 34);
        break;
      }
      case "dunes": {
        // Scalloped sandstone undercuts, continuous through adjacent wall panels.
        context.globalAlpha = .32;
        for (let row = 0; row < 7; row++) {
          const y = top + 8 + row * 38;
          context.beginPath(); context.moveTo(x, y + 17);
          context.bezierCurveTo(x + 105, y - 45, x + 247, y + 58, x + spacing, y + 17); context.stroke();
        }
        context.globalAlpha = .3; context.fillStyle = near;
        context.beginPath(); context.ellipse(x + 180, floor - 7, 112, 31, -.08, Math.PI, Math.PI * 2); context.fill();
        break;
      }
      case "tidal": {
        // Rounded marine erosion and a distant waterline; never an implied exit to the sky.
        context.globalAlpha = .35;
        for (let row = 0; row < 4; row++) {
          const y = top + 35 + row * 42;
          context.beginPath(); context.moveTo(x, y);
          context.bezierCurveTo(x + 120, y - 32, x + 250, y + 34, x + spacing, y); context.stroke();
        }
        context.fillStyle = far; context.globalAlpha = .75; context.fillRect(x, floor - 58, spacing, 52);
        context.globalAlpha = .3;
        for (let row = 0; row < 3; row++) {
          const y = floor - 53 + row * 13;
          context.beginPath(); context.moveTo(x + 15, y);
          context.quadraticCurveTo(x + 175, y + Math.sin(elapsed * .35 + row) * 3, x + spacing - 15, y); context.stroke();
        }
        break;
      }
      case "fungal": {
        // Shelf formations and fine hanging filaments; decoration does not spawn fauna.
        context.globalAlpha = .45; context.fillStyle = near;
        context.beginPath(); context.ellipse(x + 80, top + 112, 91, 26, -.16, 0, Math.PI * 2); context.fill();
        context.beginPath(); context.ellipse(x + 180, floor - 75, 80, 23, .12, 0, Math.PI * 2); context.fill();
        context.globalAlpha = .34;
        for (let strand = 0; strand < 6; strand++) {
          const sx = x + 22 + strand * 19;
          context.beginPath(); context.moveTo(sx, top + 120);
          context.quadraticCurveTo(sx - 15, top + 177, sx + 4, top + 214 + (strand % 3) * 22); context.stroke();
        }
        break;
      }
      case "ruins": {
        // A masonry cistern. Its old use is local fiction, with no canonical attribution.
        context.globalAlpha = .45; context.fillStyle = near;
        context.fillRect(x + 8, top + 24, 40, floor - top + 8);
        context.fillRect(x + spacing - 48, top + 24, 40, floor - top + 8);
        context.lineWidth = 18; context.strokeStyle = near;
        context.beginPath(); context.moveTo(x + 28, top + 83);
        context.bezierCurveTo(x + 49, top - 60, x + spacing - 49, top - 60, x + spacing - 28, top + 83); context.stroke();
        context.globalAlpha = .25; context.lineWidth = 2; context.strokeStyle = accent;
        for (let row = 0; row < 5; row++) {
          context.beginPath(); context.moveTo(x + 55, top + 92 + row * 49);
          context.lineTo(x + spacing - 55, top + 92 + row * 49); context.stroke();
        }
        break;
      }
      case "storm": {
        // Long inclined slate fractures form an asymmetric sheltered cleft.
        context.globalAlpha = .5; context.fillStyle = near;
        context.beginPath(); context.moveTo(x + 126, top - 85); context.lineTo(x + 220, top - 54);
        context.lineTo(x + 98, floor + 22); context.lineTo(x + 4, floor + 22); context.closePath(); context.fill();
        context.globalAlpha = .35; context.beginPath(); context.moveTo(x + 198, top - 47);
        context.lineTo(x + 66, floor + 11); context.stroke();
        context.beginPath(); context.moveTo(x + 129, top + 101); context.lineTo(x + 182, top + 129);
        context.moveTo(x + 61, floor - 85); context.lineTo(x + 114, floor - 57); context.stroke();
        break;
      }
      case "industrial": {
        // Closed maintenance tunnel: braces, panels and conduit, no stars or ship identity.
        context.globalAlpha = .65; context.fillStyle = near;
        context.fillRect(x + 14, top - 20, 29, floor - top + 40);
        context.fillRect(x + 14, top - 20, spacing - 28, 22);
        context.globalAlpha = .28; context.strokeRect(x + 67, top + 37, spacing - 103, floor - top - 79);
        context.fillStyle = accent; context.globalAlpha = .38; context.fillRect(x + 65, top + 16, spacing - 65, 5);
        context.fillRect(x + 65, floor - 38, spacing - 65, 4);
        break;
      }
    }
  }
  context.restore();
}

/** Drawn behind physical walls and platforms. No collision or traversal is implied by a backdrop. */
function drawNaturalCavernBackdrop(context: CanvasRenderingContext2D, backdrop: HuntCustomBackdropV1,
  cameraX: number, cameraY: number, elapsedSeconds: number, reducedMotion: boolean,
  width: number, height: number, floorY: number): void {
  const family = backdrop.cavernFamily ?? "karst", seed = backdrop.cavernSeed ?? 0;
  const defaults = NATURAL_CAVERN_BACKDROP_DEFAULTS_V1[family];
  const wall = backdrop.palette?.sky ?? defaults.sky, far = backdrop.palette?.far ?? defaults.far;
  const near = backdrop.palette?.near ?? defaults.near, accent = backdrop.palette?.accent ?? defaults.accent;
  const phase = (seed % 997) * .73, offset = cameraX * .28 + phase;
  const ceiling = height * .08 - cameraY * .28;
  const floor = floorY - 28 + cameraY * .72;
  context.save(); context.globalAlpha = 1; context.fillStyle = wall; context.fillRect(0, 0, width, height);
  // The recessed wall is enclosed above and below. Its contour has no horizon or sunlight disc.
  context.fillStyle = far; context.beginPath(); context.moveTo(0, floor);
  for (let x = 0; x <= width + 12; x += 12) context.lineTo(x,
    ceiling + cavernRoofDepth(family, x + cameraX * .1 + phase));
  context.lineTo(width + 12, floor); context.closePath(); context.fill();
  drawCavernDetails(context, family, seed, offset, ceiling, floor, width, far, near, accent,
    reducedMotion ? 0 : elapsedSeconds);
  // A continuous near roof and foot wall make the enclosure readable even without image assets.
  context.fillStyle = near; context.beginPath(); context.moveTo(0, -1);
  for (let x = 0; x <= width + 12; x += 12) context.lineTo(x,
    ceiling - 55 + cavernRoofDepth(family, x + offset) * .55);
  context.lineTo(width + 12, -1); context.closePath(); context.fill();
  context.globalAlpha = .72; context.beginPath(); context.moveTo(0, height + 1);
  for (let x = 0; x <= width + 16; x += 16) context.lineTo(x,
    floor + 9 + 9 * Math.sin((x + offset) / 120) + 6 * tri((x + offset) / 63));
  context.lineTo(width + 16, height + 1); context.closePath(); context.fill();
  context.restore();
}

function drawImageBackdrop(context: CanvasRenderingContext2D, image: HTMLImageElement, parallax: number,
  cameraX: number, viewWidth: number, viewHeight: number): void {
  const drawHeight = viewHeight;
  const drawWidth = Math.max(1, drawHeight * (image.naturalWidth / Math.max(1, image.naturalHeight)));
  const offset = -((cameraX * parallax) % drawWidth);
  context.save();
  context.globalAlpha = 1;
  for (let x = offset - drawWidth; x < viewWidth + drawWidth; x += drawWidth) {
    context.drawImage(image, x, 0, drawWidth, drawHeight);
  }
  context.restore();
}

export function drawHuntCustomBackdropV1(
  context: CanvasRenderingContext2D,
  backdrop: HuntCustomBackdropV1,
  cameraX: number,
  elapsedSeconds: number,
  reducedMotion: boolean,
  viewWidth: number,
  viewHeight: number,
  floorY: number,
  image: HTMLImageElement | null = null,
  cameraY = 0,
): void {
  if (backdrop.variant === "natural-cavern") {
    const span = backdrop.cavernSpan;
    if (span) {
      drawOpenAirBackdrop(context, backdrop, span.exterior, cameraX, cameraY, elapsedSeconds, reducedMotion,
        viewWidth, viewHeight, floorY);
      const x = span.x - cameraX;
      if (x >= viewWidth || x + span.width <= 0) return;
      context.save(); context.beginPath(); context.rect(x, 0, span.width, viewHeight); context.clip();
      drawNaturalCavernBackdrop(context, backdrop, cameraX, cameraY, elapsedSeconds, reducedMotion, viewWidth, viewHeight, floorY);
      context.restore();
    } else drawNaturalCavernBackdrop(context, backdrop, cameraX, cameraY, elapsedSeconds, reducedMotion, viewWidth, viewHeight, floorY);
    return;
  }
  if (image && image.naturalWidth > 0) {
    drawImageBackdrop(context, image, backdrop.imageParallax ?? DEFAULT_IMAGE_PARALLAX, cameraX, viewWidth, viewHeight);
    return;
  }
  if (backdrop.variant !== "ship-hull") {
    drawOpenAirBackdrop(context, backdrop, backdrop.variant, cameraX, cameraY, elapsedSeconds, reducedMotion,
      viewWidth, viewHeight, floorY);
    return;
  }
  const palette = backdrop.palette;
  const bulkhead = palette?.bulkhead ?? SHIP_HULL_BACKDROP_DEFAULTS_V1.bulkhead;
  const rib = palette?.rib ?? SHIP_HULL_BACKDROP_DEFAULTS_V1.rib;
  const conduit = palette?.conduit ?? SHIP_HULL_BACKDROP_DEFAULTS_V1.conduit;
  const emergency = palette?.emergency ?? SHIP_HULL_BACKDROP_DEFAULTS_V1.emergency;
  context.save();
  context.globalAlpha = 1;
  context.fillStyle = bulkhead;
  context.fillRect(0, 0, viewWidth, viewHeight);

  // Far plating: recessed panels with a seam, slowest layer.
  context.fillStyle = rib;
  context.globalAlpha = 0.35;
  const panelOffset = -(((cameraX * PANEL_PARALLAX) % PANEL_SPACING) + PANEL_SPACING) % PANEL_SPACING;
  for (let x = panelOffset - PANEL_SPACING; x < viewWidth + PANEL_SPACING; x += PANEL_SPACING) {
    context.fillRect(x + 24, 96, PANEL_SPACING - 48, floorY - 236);
  }
  context.fillStyle = bulkhead;
  context.globalAlpha = 0.6;
  for (let x = panelOffset - PANEL_SPACING; x < viewWidth + PANEL_SPACING; x += PANEL_SPACING) {
    context.fillRect(x + 24, 96 + (floorY - 236) / 2 - 2, PANEL_SPACING - 48, 4);
  }

  // Conduit runs along the overhead and the lower wall.
  const conduitOffset = -(((cameraX * CONDUIT_PARALLAX) % 180) + 180) % 180;
  context.fillStyle = conduit;
  context.globalAlpha = 0.9;
  context.fillRect(0, 54, viewWidth, 14);
  context.fillRect(0, 76, viewWidth, 6);
  context.fillRect(0, floorY - 118, viewWidth, 10);
  context.fillStyle = bulkhead;
  for (let x = conduitOffset - 180; x < viewWidth + 180; x += 180) {
    context.fillRect(x, 52, 10, 18);
    context.fillRect(x + 90, floorY - 120, 8, 14);
  }

  // Structural ribs with an emergency strip each; nearest layer.
  const ribOffset = -(((cameraX * RIB_PARALLAX) % RIB_SPACING) + RIB_SPACING) % RIB_SPACING;
  const pulse = reducedMotion
    ? 0.55
    : 0.35 + 0.3 * (0.5 + 0.5 * Math.sin((elapsedSeconds / EMERGENCY_PERIOD_SECONDS) * Math.PI * 2));
  for (let x = ribOffset - RIB_SPACING; x < viewWidth + RIB_SPACING; x += RIB_SPACING) {
    context.globalAlpha = 1;
    context.fillStyle = rib;
    context.fillRect(x, 0, 44, floorY);
    context.fillRect(x - 18, 0, 80, 40);
    context.fillRect(x - 12, floorY - 46, 68, 46);
    context.fillStyle = bulkhead;
    context.fillRect(x + 8, 40, 4, floorY - 86);
    context.fillRect(x + 32, 40, 4, floorY - 86);
    context.globalAlpha = pulse;
    context.fillStyle = emergency;
    context.fillRect(x + 18, 150, 8, 96);
    context.globalAlpha = pulse * 0.18;
    context.fillRect(x - 6, 126, 56, 144);
  }
  context.restore();
}
