import type { HuntCustomBackdropV1, HuntCustomBackdropVariantV1 } from "./systems/huntCustomLevelV1";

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
export const OPEN_AIR_BACKDROP_DEFAULTS_V1: Readonly<Record<Exclude<HuntCustomBackdropVariantV1, "ship-hull">,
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
  variant: Exclude<HuntCustomBackdropVariantV1, "ship-hull">, cameraX: number, cameraY: number,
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
