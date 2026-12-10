import type { FpsHandsFrameV1 } from "./fpsHandsV1.ts";
import type { WeaponDefinition } from "../types";
import { drawFpsBiomaskHudV1, type FpsBiomaskHudFrameV1 } from "./fpsBiomaskHudV1.ts";

/** A perspective presentation of the native side-view passage. X remains the
 * real longitudinal axis and Y the real height; this adds no third play axis. */
export type HuntFirstPersonModeV1 = "classic" | "mobile" | "fixed";
/** The native weapon entry point owns ranged/support actions. rangedPrimary is
 * only a model exception for a melee family, not the general projectile flag. */
export function huntFirstPersonPrimaryActionV1(mode: HuntFirstPersonModeV1,
  attackType: WeaponDefinition["attackType"], rangedPrimary: boolean): "weapon" | "melee" {
  return mode !== "classic" && (attackType !== "melee" || rangedPrimary) ? "weapon" : "melee";
}

/** Unsupported spatial volumes stay on their complete native presentation. */
export function huntFirstPersonUnavailableV1(facts: { primitives?: boolean; waters?: boolean; shipInterior?: boolean;
  mounts?: boolean; bossMotion?: boolean; exploration?: boolean; specialEncounter?: boolean }): string | null {
  if (facts.shipInterior) return "Les compartiments et mécanismes de ce vaisseau demandent encore leur représentation subjective.";
  if (facts.primitives) return "Les portes, obstacles et passages spéciaux de ce lieu ne sont pas encore cartographiés en vue subjective.";
  if (facts.waters) return "Les volumes d’eau et leurs traversées demandent encore leur représentation subjective.";
  if (facts.mounts) return "Les sections montées conservent leur représentation classique.";
  if (facts.bossMotion) return "Les trajectoires aériennes ou sous-marines de cette cible conservent leur représentation classique.";
  if (facts.exploration || facts.specialEncounter) return "Les volumes et mécanismes propres à cette rencontre conservent leur représentation classique.";
  return null;
}
export interface HuntFpsPointV1 { x: number; y: number }
export interface HuntFpsRectV1 extends HuntFpsPointV1 { width: number; height: number }
export interface HuntFpsCameraV1 {
  x: number; eyeY: number; facing: -1 | 1;
  width: number; height: number; focal: number; horizon: number; near: number; far: number;
}
export interface HuntFpsProjectionV1 { x: number; y: number; depth: number; scale: number }
export interface HuntFpsProjectedRectV1 extends HuntFpsRectV1 { depth: number; scale: number }
export interface HuntFpsActorV1 extends HuntFpsRectV1 {
  id: string; hostile: boolean; alive: boolean; occluded?: boolean;
  paint(context: CanvasRenderingContext2D): void;
}
export interface HuntFpsProjectileV1 extends HuntFpsPointV1 { radius: number; color: string; hostile: boolean }
export interface HuntFpsSegmentV1 { from: HuntFpsPointV1; to: HuntFpsPointV1; color: string; width: number }
export interface HuntFpsMarkerV1 extends HuntFpsPointV1 { label: string; color?: string }
export interface HuntFpsFrameV1 {
  camera: HuntFpsCameraV1; seconds: number; floorY: number;
  palette: { sky: string; haze: string; ground: string; accent: string; danger: string };
  backdrop?: CanvasImageSource | null;
  platforms: readonly HuntFpsRectV1[];
  actors: readonly HuntFpsActorV1[]; projectiles: readonly HuntFpsProjectileV1[];
  segments?: readonly HuntFpsSegmentV1[];
  markers: readonly HuntFpsMarkerV1[];
  aim: HuntFpsPointV1; maskOn: boolean; vision: string; mode: HuntFirstPersonModeV1;
  health: number; maxHealth: number; energy: number; maxEnergy: number;
  ammo: number | null; weapon: string; objective: string;
  ritual?: { label: string; meter: number; errors: number };
  hud?: FpsBiomaskHudFrameV1;
  hands?: FpsHandsFrameV1;
  alerts?: readonly string[];
  drawHands(context: CanvasRenderingContext2D): void;
}
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

/** A 4:3 gate preserves scale across desktop and portrait without stretching. */
export function huntFirstPersonCameraV1(player: HuntFpsRectV1 & { facing: -1 | 1 }, width: number, height: number): HuntFpsCameraV1 {
  width = Math.max(1, width); height = Math.max(1, height);
  return { x: player.x + player.width / 2, eyeY: player.y + player.height * .24,
    facing: player.facing, width, height, focal: Math.min(width, height * 4 / 3) / (2 * Math.tan(36 * Math.PI / 180)),
    horizon: height * .44, near: 24, far: 2800 };
}
export function projectHuntFirstPersonV1(camera: HuntFpsCameraV1, point: HuntFpsPointV1, side = 0): HuntFpsProjectionV1 | null {
  const depth = (point.x - camera.x) * camera.facing;
  if (!Number.isFinite(depth) || depth < camera.near || depth > camera.far) return null;
  const scale = camera.focal / depth;
  return { x: camera.width / 2 + side * scale, y: camera.horizon + (point.y - camera.eyeY) * scale, depth, scale };
}
export function projectHuntFirstPersonRectV1(camera: HuntFpsCameraV1, rect: HuntFpsRectV1): HuntFpsProjectedRectV1 | null {
  const p = projectHuntFirstPersonV1(camera, { x: rect.x + rect.width / 2, y: rect.y });
  if (!p) return null;
  return { x: p.x - rect.width * p.scale / 2, y: p.y, width: rect.width * p.scale,
    height: rect.height * p.scale, depth: p.depth, scale: p.scale };
}

/** Clip native beam endpoints against the actual passage eye before projecting.
 * This keeps a laser crossing the eye plane visible without inventing a port. */
export function projectHuntFirstPersonSegmentV1(camera: HuntFpsCameraV1, from: HuntFpsPointV1, to: HuntFpsPointV1):
  { from: HuntFpsProjectionV1; to: HuntFpsProjectionV1 } | null {
  const a = (from.x - camera.x) * camera.facing, b = (to.x - camera.x) * camera.facing, delta = b - a;
  if (![a, b, from.y, to.y].every(Number.isFinite)) return null;
  if (Math.abs(delta) < 1e-8) {
    const p = projectHuntFirstPersonV1(camera, from), q = projectHuntFirstPersonV1(camera, to);
    return p && q ? { from: p, to: q } : null;
  }
  const nearT = (camera.near - a) / delta, farT = (camera.far - a) / delta;
  const low = Math.max(0, Math.min(nearT, farT)), high = Math.min(1, Math.max(nearT, farT));
  if (low > high) return null;
  const point = (t: number): HuntFpsProjectionV1 => {
    const depth = clamp(a + delta * t, camera.near, camera.far), scale = camera.focal / depth;
    return { x: camera.width / 2, y: camera.horizon + (from.y + (to.y - from.y) * t - camera.eyeY) * scale,
      depth, scale };
  };
  return { from: point(low), to: point(high) };
}

/** Screen selection becomes an actual native world aim point. No image-space
 * hit or damage is awarded here: native ballistics/LOS still decides the hit. */
export function huntFirstPersonAimV1(camera: HuntFpsCameraV1, pointer: HuntFpsPointV1,
  actors: readonly (HuntFpsRectV1 & { alive: boolean; occluded?: boolean })[]): HuntFpsPointV1 {
  const candidates = actors.filter(a => a.alive && !a.occluded).flatMap(actor => {
    const p = projectHuntFirstPersonRectV1(camera, actor);
    return p && pointer.x >= p.x && pointer.x <= p.x + p.width && pointer.y >= p.y && pointer.y <= p.y + p.height ? [{ actor, p }] : [];
  }).sort((a, b) => a.p.depth - b.p.depth);
  const picked = candidates[0];
  if (picked) return { x: picked.actor.x + picked.actor.width / 2,
    y: picked.actor.y + clamp((pointer.y - picked.p.y) / picked.p.height, 0, 1) * picked.actor.height };
  return { x: camera.x + camera.facing * camera.far,
    y: camera.eyeY + (pointer.y - camera.horizon) * camera.far / camera.focal };
}

/** Fixed presentation suppresses voluntary locomotion only. Physical state is
 * never rewound to this anchor; a displacement makes the presentation mobile. */
export function canUseHuntFixedPostV1(actor: { grounded: boolean; climbing: boolean; velocityX: number; velocityY: number;
  canopySwing?: unknown; health: number }, transitioning = false): boolean {
  return actor.grounded && !actor.climbing && !actor.canopySwing && actor.health > 0 &&
    Math.abs(actor.velocityX) < 1 && Math.abs(actor.velocityY) < 1 && !transitioning;
}
export function huntFixedPostDisplacedV1(anchor: HuntFpsPointV1 & { facing?: -1 | 1 }, actor: HuntFpsPointV1 & { facing?: -1 | 1 }, transitioning = false): boolean {
  return transitioning || (anchor.facing !== undefined && actor.facing !== undefined && anchor.facing !== actor.facing) || Math.abs(anchor.x - actor.x) > .75 || Math.abs(anchor.y - actor.y) > .75;
}
export const HUNT_FIXED_POST_ACTIONS_V1: readonly string[] = ["left", "right", "up", "down", "jump", "leap"];

function poly(context: CanvasRenderingContext2D, points: readonly HuntFpsPointV1[], fill: string, stroke?: string): void {
  if (points.length < 3) return;
  context.beginPath(); context.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) context.lineTo(p.x, p.y);
  context.closePath(); context.fillStyle = fill; context.fill();
  if (stroke) { context.strokeStyle = stroke; context.stroke(); }
}
function surface(camera: HuntFpsCameraV1, from: number, to: number, y: number, halfWidth: number): HuntFpsPointV1[] {
  return [[from, -halfWidth], [from, halfWidth], [to, halfWidth], [to, -halfWidth]].map(([depth, side]) => ({
    x: camera.width / 2 + side * camera.focal / depth,
    y: camera.horizon + (y - camera.eyeY) * camera.focal / depth,
  }));
}

/** Native painters are transformed as rigid billboards. Their registered
 * sprites, articulated anatomy, damage poses and status effects are retained. */
export function drawHuntFirstPersonV1(context: CanvasRenderingContext2D, frame: HuntFpsFrameV1): void {
  const { camera: c, palette } = frame, w = c.width, h = c.height;
  context.save(); context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, w, h);
  const sky = context.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, palette.sky); sky.addColorStop(.55, palette.haze); sky.addColorStop(1, palette.ground);
  context.fillStyle = sky; context.fillRect(0, 0, w, h);
  if (frame.backdrop) { context.save(); context.globalAlpha = .65; context.drawImage(frame.backdrop, 0, 0, w, h * .7); context.restore(); }
  // These guides express the width of the presentation, not additional collision walls.
  const passageHalfWidth = 115;
  for (let i = 23; i >= 0; i--) {
    const a = c.near * Math.pow(c.far / c.near, i / 24), b = c.near * Math.pow(c.far / c.near, (i + 1) / 24);
    poly(context, surface(c, a, b, frame.floorY, passageHalfWidth), i % 2 ? palette.ground : palette.haze);
    context.globalAlpha = .18;
    poly(context, surface(c, a, b, frame.floorY, passageHalfWidth), "#06100c"); context.globalAlpha = 1;
  }
  const solids = frame.platforms.flatMap(platform => {
    const d0 = (platform.x - c.x) * c.facing, d1 = (platform.x + platform.width - c.x) * c.facing;
    const near = Math.max(c.near, Math.min(d0, d1)), far = Math.min(c.far, Math.max(d0, d1));
    return far > near && platform.y > c.eyeY - 180 ? [{ platform, near, far }] : [];
  });
  type Layer = { depth: number; paint(): void };
  const layers: Layer[] = solids.map(({ platform: p, near, far }) => ({ depth: (near + far) / 2, paint() {
    poly(context, surface(c, near, far, p.y, passageHalfWidth), palette.ground, "#6e887a");
    const top = surface(c, near, near, p.y, passageHalfWidth), bottom = surface(c, near, near, p.y + p.height, passageHalfWidth);
    poly(context, [top[0], top[1], bottom[1], bottom[0]], palette.ground, "#263b31");
  } }));
  for (const actor of frame.actors) {
    if (actor.occluded) continue;
    const projected = projectHuntFirstPersonRectV1(c, actor); if (!projected) continue;
    layers.push({ depth: projected.depth, paint() {
      context.save(); context.translate(projected.x, projected.y); context.scale(projected.scale, projected.scale);
      context.translate(-actor.x, -actor.y); actor.paint(context); context.restore();
    } });
  }
  for (const projectile of frame.projectiles) {
    const p = projectHuntFirstPersonV1(c, projectile); if (!p) continue;
    layers.push({ depth: p.depth, paint() {
      context.save(); context.fillStyle = projectile.color; context.shadowColor = projectile.color;
      context.shadowBlur = 12; context.beginPath(); context.arc(p.x, p.y, clamp(projectile.radius * p.scale, 2, 20), 0, Math.PI * 2); context.fill(); context.restore();
    } });
  }
  for (const segment of frame.segments ?? []) {
    const p = projectHuntFirstPersonSegmentV1(c, segment.from, segment.to); if (!p) continue;
    layers.push({ depth: (p.from.depth + p.to.depth) / 2, paint() {
      context.save(); context.strokeStyle = segment.color; context.lineWidth = Math.max(1, segment.width);
      context.shadowColor = segment.color; context.shadowBlur = 5; context.beginPath();
      context.moveTo(p.from.x, p.from.y); context.lineTo(p.to.x, p.to.y); context.stroke(); context.restore();
    } });
  }
  layers.sort((a, b) => b.depth - a.depth).forEach(layer => layer.paint());
  context.save(); context.font = `${Math.max(11, Math.min(w, h) * .026)}px monospace`; context.textAlign = "center";
  let previousLabelY = -Infinity;
  const visibleMarkers = frame.markers.flatMap(marker => {
    const p = projectHuntFirstPersonV1(c, marker); return p ? [{ marker, p }] : [];
  }).sort((a, b) => a.p.depth - b.p.depth).slice(0, 4);
  for (const { marker, p } of visibleMarkers) {
    const y = Math.max(clamp(p.y, h * .2, h * .68), previousLabelY + Math.max(14, h * .026));
    previousLabelY = y;
    context.fillStyle = marker.color ?? palette.accent;
    context.fillText("◇ " + marker.label, p.x, y, w * .9);
  }
  context.restore();
  frame.drawHands(context);
  if (frame.hud) drawFpsBiomaskHudV1(context, frame.hud);
  const color = frame.maskOn ? "#e67c62" : "#d8dfcd", font = Math.max(10, Math.min(w, h) * .024), pad = Math.max(12, w * .025);
  context.save(); context.strokeStyle = color; context.lineWidth = Math.max(1, w / 850);
  if (!frame.hud) {
  context.beginPath(); context.moveTo(frame.aim.x - 7, frame.aim.y); context.lineTo(frame.aim.x + 7, frame.aim.y);
  context.moveTo(frame.aim.x, frame.aim.y - 7); context.lineTo(frame.aim.x, frame.aim.y + 7); context.stroke();
  context.font = `${font}px monospace`; context.fillStyle = color; context.textAlign = "left";
  context.fillText(frame.mode === "fixed" ? "POSTE D’AFFÛT · AXE FIXE" : "CHASSE SUBJECTIVE · PASSAGE", pad, pad + font);
  if (frame.maskOn) {
    context.fillText("VISION " + frame.vision.toUpperCase(), pad, pad + font * 2.4);
    context.textAlign = "right"; context.fillText(frame.weapon.toUpperCase(), w - pad, pad + font);
    context.fillText(`ÉNERGIE ${Math.ceil(frame.energy)}/${frame.maxEnergy}${frame.ammo === null ? "" : " · RÉSERVE " + frame.ammo}`, w - pad, pad + font * 2.4);
  }
  context.textAlign = "left"; context.fillText(`VITAL ${Math.ceil(frame.health)}/${frame.maxHealth}`, pad, h - pad);
  }
  if (frame.alerts?.length) {
    const alertFont = Math.max(10, Math.min(w, h) * .023), gap = alertFont * 1.6;
    const top = h * .31;
    context.fillStyle = '#171710dc'; context.fillRect(pad, top - alertFont, w - pad * 2, gap * frame.alerts.length + 6);
    context.font = `700 ${alertFont}px monospace`; context.textAlign = 'center'; context.fillStyle = '#ffd2a0';
    frame.alerts.forEach((alert, index) => context.fillText(alert, w / 2, top + index * gap, w - pad * 3));
  }
  if (frame.ritual) {
    const boxWidth = Math.min(w * .7, 420), x = (w - boxWidth) / 2, y = h * .22;
    context.fillStyle = '#09140fe8'; context.fillRect(x - 12, y - font * 1.8, boxWidth + 24, font * 4.1);
    context.textAlign = 'center'; context.fillStyle = '#e9d8ae'; context.fillText(frame.ritual.label, w / 2, y - font * .4);
    context.fillStyle = '#41574b'; context.fillRect(x, y + font * .5, boxWidth, font * .7);
    context.fillStyle = '#e9d8ae'; context.fillRect(x + clamp(frame.ritual.meter, 0, 1) * (boxWidth - 5), y + font * .2, 5, font * 1.3);
    context.fillText('ERREURS ' + frame.ritual.errors, w / 2, y + font * 2.3);
  }
  context.restore(); context.restore();
}
