/** Dessin du déroulé et des signatures de boss des chasses 4 à 8. Aucune règle ici : seules les zones simulées sont peintes. */
import { drawHuntLiquidV1 } from "./huntLiquidsV1.ts";
import type { HuntCourseFrameV1, HuntDangerZoneV1 } from "./systems/huntCourseV1.ts";

export interface HuntCourseViewV1 {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly floorY: number;
  readonly elapsed: number;
  readonly reducedMotion: boolean;
}

const LOOKS: Readonly<Record<string, readonly [fill: string, line: string]>> = {
  "sand-collapse": ["#b98a4e", "#ffd99a"], ridge: ["#c79a5b", "#ffe2ad"], erupt: ["#c6864c", "#ffd08a"],
  swell: ["#38b9d2", "#e2fbff"], leap: ["#07181d", "#8ff2ff"], lightning: ["#75f4ff", "#ffffff"],
  "memory-bloom": ["#8d4fb0", "#efb8ff"], bloom: ["#a962c3", "#f3c9ff"],
  ambush: ["#4f7a53", "#d6ffb0"], bile: ["#8fbf3a", "#e4ff8f"], echo: ["#557b9b", "#ff9adf"],
};

/** Tide strips, drawn in front of the actors like the hosted ones. */
export function drawHuntCourseWaterV1(context: CanvasRenderingContext2D, water: HuntCourseFrameV1["water"], view: HuntCourseViewV1): void {
  for (const strip of water) {
    if (strip.depth <= 1 || strip.x >= view.right || strip.x + strip.width <= view.left) continue;
    drawHuntLiquidV1(context, "water", { x: strip.x, y: view.floorY - strip.depth, width: strip.width, depth: strip.depth + 30 },
      { time: view.reducedMotion ? 0 : view.elapsed, alpha: 0.62, view: { left: view.left, right: view.right },
        taper: { width: 36, drop: strip.depth }, fade: true });
  }
}

/** Last-phase veil of the Heart-Mother. Call it before the zones so warnings stay readable. */
export function drawHuntCourseVeilV1(context: CanvasRenderingContext2D, veil: number, view: HuntCourseViewV1): void {
  if (veil <= 0) return;
  context.save();
  context.globalAlpha = veil;
  context.fillStyle = "#2b1436";
  context.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
  context.restore();
}

/** Warning: dashed outline that fills up. Contact: solid body. The two never look alike. */
export function drawHuntCourseZonesV1(context: CanvasRenderingContext2D, zones: readonly HuntDangerZoneV1[], view: HuntCourseViewV1): void {
  for (const zone of zones) {
    if (zone.x >= view.right || zone.x + zone.width <= view.left) continue;
    const [fill, line] = LOOKS[zone.kind] ?? ["#dc6b3d", "#ffffff"];
    const warning = zone.phase === "telegraph";
    context.save();
    context.fillStyle = fill;
    context.strokeStyle = line;
    context.lineWidth = warning ? 2 : 3;
    if (warning) {
      const filled = zone.height * Math.max(0, Math.min(1, zone.progress));
      context.globalAlpha = 0.3;
      context.fillRect(zone.x, zone.y + zone.height - filled, zone.width, filled);
      context.globalAlpha = view.reducedMotion ? 0.85 : 0.7 + Math.sin(view.elapsed * 12) * 0.25;
      context.setLineDash([12, 8]);
      context.strokeRect(zone.x, zone.y, zone.width, zone.height);
    } else {
      context.globalAlpha = 0.55;
      context.fillRect(zone.x, zone.y, zone.width, zone.height);
      context.globalAlpha = 0.95;
      context.beginPath();
      const teeth = Math.max(3, Math.min(24, Math.round(zone.width / 36)));
      for (let index = 0; index <= teeth; index += 1) {
        const sway = view.reducedMotion ? 0 : Math.sin(view.elapsed * 9 + index * 1.7) * 4;
        const x = zone.x + (zone.width * index) / teeth, y = zone.y + (index % 2 ? 0 : 12) + sway;
        if (index === 0) context.moveTo(x, y); else context.lineTo(x, y);
      }
      context.stroke();
    }
    context.restore();
  }
}

/** Where the subjective eye is, in the units of the passage. Structural, so that this file needs no renderer. */
export interface HuntCourseEyeV1 {
  readonly x: number; readonly eyeY: number; readonly facing: -1 | 1;
  readonly width: number; readonly height: number; readonly focal: number; readonly horizon: number;
  readonly near: number; readonly far: number;
}
export interface HuntCourseVolumeV1 { readonly depth: number; paint(context: CanvasRenderingContext2D): void }
const HALF_PASSAGE = 95;

/** The same simulated zones seen from inside the passage: a marked floor and two upright faces. */
export function huntCourseVolumesV1(eye: HuntCourseEyeV1, frame: Pick<HuntCourseFrameV1, "zones" | "water">, floorY: number,
  elapsed: number, reducedMotion: boolean): HuntCourseVolumeV1[] {
  const volumes: HuntCourseVolumeV1[] = [];
  const span = (box: { readonly x: number; readonly width: number }) => {
    const from = (box.x - eye.x) * eye.facing, to = from + box.width * eye.facing;
    const near = Math.max(eye.near, Math.min(from, to)), far = Math.min(eye.far, Math.max(from, to));
    return far > near ? { near, far } : null;
  };
  const at = (depth: number, side: number, y: number) => ({ x: eye.width / 2 + side * eye.focal / depth,
    y: eye.horizon + (y - eye.eyeY) * eye.focal / depth });
  const trace = (context: CanvasRenderingContext2D, points: readonly { x: number; y: number }[]) => {
    context.beginPath();
    points.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
    context.closePath();
  };
  const slab = (near: number, far: number, y: number) =>
    [at(near, -HALF_PASSAGE, y), at(near, HALF_PASSAGE, y), at(far, HALF_PASSAGE, y), at(far, -HALF_PASSAGE, y)];
  const face = (depth: number, top: number, bottom: number) =>
    [at(depth, -HALF_PASSAGE, top), at(depth, HALF_PASSAGE, top), at(depth, HALF_PASSAGE, bottom), at(depth, -HALF_PASSAGE, bottom)];
  for (const strip of frame.water) {
    const reach = strip.depth > 1 ? span(strip) : null;
    if (reach) volumes.push({ depth: reach.far, paint(context) {
      context.save(); context.globalAlpha = 0.42; context.fillStyle = "#2f8fa8";
      trace(context, slab(reach.near, reach.far, floorY - strip.depth)); context.fill(); context.restore();
    } });
  }
  for (const zone of frame.zones) {
    const reach = span(zone);
    if (!reach) continue;
    const [fill, line] = LOOKS[zone.kind] ?? ["#dc6b3d", "#ffffff"], warning = zone.phase === "telegraph";
    volumes.push({ depth: reach.near, paint(context) {
      const bottom = zone.y + zone.height, top = warning ? bottom - zone.height * Math.max(0.08, Math.min(1, zone.progress)) : zone.y;
      context.save(); context.fillStyle = fill; context.strokeStyle = line; context.lineWidth = warning ? 2 : 3;
      if (warning) context.setLineDash([12, 8]);
      context.globalAlpha = warning ? 0.3 : 0.5;
      trace(context, slab(reach.near, reach.far, bottom)); context.fill();
      // Standing inside, the near face would cover the whole view: the far one is enough.
      for (const depth of reach.near > eye.near ? [reach.far, reach.near] : [reach.far]) {
        context.globalAlpha = warning ? 0.16 : 0.32; trace(context, face(depth, top, bottom)); context.fill();
        context.globalAlpha = warning && !reducedMotion ? 0.7 + Math.sin(elapsed * 12) * 0.25 : 0.9; context.stroke();
      }
      context.globalAlpha = 0.9; trace(context, slab(reach.near, reach.far, bottom)); context.stroke();
      context.restore();
    } });
  }
  return volumes;
}

/** What the passage view cannot show: a zone underfoot, or one coming from behind. */
export function huntCourseWarningsV1(player: { readonly x: number; readonly width: number; readonly facing: -1 | 1 },
  zones: readonly HuntDangerZoneV1[]): string[] {
  let under = false, behind = false;
  for (const zone of zones) {
    if (zone.x < player.x + player.width && zone.x + zone.width > player.x) under = true;
    else if (((zone.x + zone.width / 2) - (player.x + player.width / 2)) * player.facing < 0 &&
      Math.min(Math.abs(zone.x - player.x - player.width), Math.abs(player.x - zone.x - zone.width)) < 260) behind = true;
  }
  return [...(under ? ["DANGER SUR VOUS · QUITTEZ LA ZONE"] : []), ...(behind ? ["DANGER DERRIÈRE VOUS"] : [])];
}
