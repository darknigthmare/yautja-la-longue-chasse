import type { HuntCustomBackdropV1 } from "./systems/huntCustomLevelV1";

/**
 * Procedural backdrops for hosted custom hunt levels (V1).
 *
 * "ship-hull" is an original interior of this game: dark bulkheads, structural
 * ribs, conduit runs and emergency strips. It is drawn in SCREEN space, before
 * the world transform, and replaces the mission's sky and panorama.
 *
 * Hot path: called once per rendered frame. It allocates nothing (flat fills,
 * no gradients, no arrays) and leaves the context state as it found it.
 * Main-thread Canvas 2D only.
 *
 * @example
 * drawHuntCustomBackdropV1(context, level.backdrop, cameraX, state.elapsed, reducedMotion, 1280, 720, 624);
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

export function drawHuntCustomBackdropV1(
  context: CanvasRenderingContext2D,
  backdrop: HuntCustomBackdropV1,
  cameraX: number,
  elapsedSeconds: number,
  reducedMotion: boolean,
  viewWidth: number,
  viewHeight: number,
  floorY: number,
): void {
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
