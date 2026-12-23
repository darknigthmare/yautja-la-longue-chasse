import { drawHuntPassageDepthV1, type HuntFpsSceneryV1 } from "./huntPassageDepthV1.ts";
import { drawHuntGroundV1 } from "./huntGroundV1.ts";
import { drawFpsImmersionMeterV1 } from "./fpsImmersionV1.ts";
import { drawHuntFpsLedgeV1, drawHuntFpsPlatformShadowV1, shadeHuntFpsPlatformV1, type HuntFpsReliefV1 } from "./huntPassageReliefV1.ts";
import type { HuntCustomMaterialsV1 } from "../systems/huntCustomLevelV1.ts";
import type { FpsHandsFrameV1 } from "./fpsHandsV1.ts";
import type { WeaponDefinition } from "../types";
import { drawFpsBiomaskHudV1, fpsBiomaskHudReadoutBottomV1, type FpsBiomaskHudFrameV1 } from "./fpsBiomaskHudV1.ts";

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
export interface HuntFpsRectV1 extends HuntFpsPointV1 { width: number; height: number; side?: number }
export type HuntFirstPersonZoomV1 = 1 | 2 | 4;
export interface HuntFpsPlatformV1 extends HuntFpsRectV1 { id?: string; material?: string; collision?: "solid" | "one-way" }
export interface HuntFpsCameraV1 {
  x: number; eyeY: number; facing: -1 | 1;
  width: number; height: number; focal: number; horizon: number; near: number; far: number;
  zoom?: HuntFirstPersonZoomV1;
}
export interface HuntFpsProjectionV1 { x: number; y: number; depth: number; scale: number }
export interface HuntFpsProjectedRectV1 extends HuntFpsRectV1 { depth: number; scale: number }
export interface HuntFpsActorV1 extends HuntFpsRectV1 {
  id: string; hostile: boolean; alive: boolean; occluded?: boolean;
  paint(context: CanvasRenderingContext2D, side?: number): void;
}
export interface HuntFpsProjectileV1 extends HuntFpsPointV1 { radius: number; color: string; hostile: boolean }
export interface HuntFpsSegmentV1 { from: HuntFpsPointV1; to: HuntFpsPointV1; color: string; width: number }
export interface HuntFpsMarkerV1 extends HuntFpsPointV1 { label: string; color?: string }
export interface HuntFpsFrameV1 {
  camera: HuntFpsCameraV1; seconds: number; floorY: number;
  palette: { sky: string; haze: string; ground: string; platform?: string; accent: string; danger: string };
  backdrop?: CanvasImageSource | null;
  passageWidth?: number;
  backdropParallax?: number;
  materials?: HuntCustomMaterialsV1;
  relief?: HuntFpsReliefV1;
  scenery?: HuntFpsSceneryV1;
  groundTexture?: HTMLImageElement | null;
  platforms: readonly HuntFpsPlatformV1[];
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
  /** Danger volumes of the course and the boss, sorted with everything else. */
  volumes?: readonly { readonly depth: number; paint(context: CanvasRenderingContext2D): void }[];
  /** Darkness between the scene and the hands, 0 to 1. */
  veil?: { color: string; alpha: number };
  drawHands(context: CanvasRenderingContext2D): void;
}
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

/** A 4:3 gate preserves scale across desktop and portrait without stretching. */
export function huntFirstPersonCameraV1(player: HuntFpsRectV1 & { facing: -1 | 1 }, width: number, height: number,
  zoom: HuntFirstPersonZoomV1 = 1): HuntFpsCameraV1 {
  width = Math.max(1, width); height = Math.max(1, height);
  zoom = zoom === 2 || zoom === 4 ? zoom : 1;
  return { x: player.x + player.width / 2, eyeY: player.y + player.height * .24,
    facing: player.facing, width, height, zoom, focal: zoom * Math.min(width, height * 4 / 3) / (2 * Math.tan(36 * Math.PI / 180)),
    horizon: height * .44, near: 24, far: 2800 };
}
export function projectHuntFirstPersonV1(camera: HuntFpsCameraV1, point: HuntFpsPointV1, side = 0): HuntFpsProjectionV1 | null {
  const depth = (point.x - camera.x) * camera.facing;
  if (!Number.isFinite(depth) || depth < camera.near || depth > camera.far) return null;
  const scale = camera.focal / depth;
  return { x: camera.width / 2 + side * scale, y: camera.horizon + (point.y - camera.eyeY) * scale, depth, scale };
}
export function projectHuntFirstPersonRectV1(camera: HuntFpsCameraV1, rect: HuntFpsRectV1): HuntFpsProjectedRectV1 | null {
  const p = projectHuntFirstPersonV1(camera, { x: rect.x + rect.width / 2, y: rect.y }, rect.side);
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

export interface HuntFpsScreenSegmentV1 { from: HuntFpsPointV1; to: HuntFpsPointV1 }
export interface HuntFpsPlatformFaceV1 {
  kind: "top" | "underside" | "front" | "left" | "right";
  points: readonly HuntFpsPointV1[];
  /** Physical edges only: a viewport/near-plane cut never creates a new cap. */
  outline: readonly HuntFpsScreenSegmentV1[];
  depth: number; near: number; far: number;
}

function clipScreenPolygonV1(points: readonly HuntFpsPointV1[], width: number, height: number): HuntFpsPointV1[] {
  let result = [...points];
  for (const [axis, edge, direction] of [["x", 0, 1], ["x", width, -1], ["y", 0, 1], ["y", height, -1]] as const) {
    const input = result; result = []; if (!input.length) break;
    for (let i = 0; i < input.length; i++) {
      const a = input[i], b = input[(i + 1) % input.length];
      const insideA = (a[axis] - edge) * direction >= 0, insideB = (b[axis] - edge) * direction >= 0;
      if (insideA) result.push(a);
      if (insideA !== insideB) {
        const t = (edge - a[axis]) / (b[axis] - a[axis]);
        result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
  }
  return result.map(p => ({ x: clamp(p.x, 0, width), y: clamp(p.y, 0, height) }));
}
function clipScreenSegmentV1(a: HuntFpsPointV1, b: HuntFpsPointV1, width: number, height: number): HuntFpsScreenSegmentV1 | null {
  const dx = b.x - a.x, dy = b.y - a.y; let low = 0, high = 1;
  for (const [p, q] of [[-dx, a.x], [dx, width - a.x], [-dy, a.y], [dy, height - a.y]]) {
    if (Math.abs(p) < 1e-10) { if (q < 0) return null; continue; }
    const t = q / p;
    if (p < 0) low = Math.max(low, t); else high = Math.min(high, t);
    if (low > high) return null;
  }
  const at = (t: number) => ({ x: clamp(a.x + dx * t, 0, width), y: clamp(a.y + dy * t, 0, height) });
  return { from: at(low), to: at(high) };
}

const platformHalfWidth = (platform: HuntFpsPlatformV1) => platform.collision === "solid" && platform.height >= 96 ? 115 : 80;

/** A finite display extrusion of the native X/Y rectangle. Its width is a
 * drawing convention, never a third movement axis or a new collision envelope.
 * Tall solid walls span the passage; thin supports leave their side silhouette.
 * Crossing a clip plane removes pixels without manufacturing a closing wall. */
export function projectHuntFirstPersonPlatformV1(camera: HuntFpsCameraV1, platform: HuntFpsPlatformV1): HuntFpsPlatformFaceV1[] {
  if (![platform.x, platform.y, platform.width, platform.height].every(Number.isFinite) || platform.width <= 0 || platform.height <= 0) return [];
  const a = (platform.x - camera.x) * camera.facing, b = (platform.x + platform.width - camera.x) * camera.facing;
  const actualNear = Math.min(a, b), actualFar = Math.max(a, b);
  const near = Math.max(camera.near, actualNear), far = Math.min(camera.far, actualFar);
  if (far <= near) return [];
  const halfWidth = platformHalfWidth(platform);
  type Vertex = { depth: number; side: number; y: number };
  const at = (depth: number, side: number, y: number): Vertex => ({ depth, side, y });
  const project = (v: Vertex): HuntFpsPointV1 => ({ x: camera.width / 2 + v.side * camera.focal / v.depth,
    y: camera.horizon + (v.y - camera.eyeY) * camera.focal / v.depth });
  const ntl = at(near, -halfWidth, platform.y), ntr = at(near, halfWidth, platform.y);
  const nbl = at(near, -halfWidth, platform.y + platform.height), nbr = at(near, halfWidth, platform.y + platform.height);
  const ftl = at(far, -halfWidth, platform.y), ftr = at(far, halfWidth, platform.y);
  const fbl = at(far, -halfWidth, platform.y + platform.height), fbr = at(far, halfWidth, platform.y + platform.height);
  const faces: HuntFpsPlatformFaceV1[] = [];
  const add = (kind: HuntFpsPlatformFaceV1["kind"], vertices: readonly Vertex[]) => {
    const points = clipScreenPolygonV1(vertices.map(project), camera.width, camera.height);
    const area = Math.abs(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p.x * q.y - q.x * p.y; }, 0)) / 2;
    if (points.length < 3 || area < .001) return;
    const outline = vertices.flatMap((v, i) => {
      const next = vertices[(i + 1) % vertices.length];
      if (v.depth === next.depth && (v.depth === near && actualNear < near || v.depth === far && actualFar > far)) return [];
      const edge = clipScreenSegmentV1(project(v), project(next), camera.width, camera.height); return edge ? [edge] : [];
    });
    faces.push({ kind, points, outline, near, far, depth: vertices.reduce((sum, v) => sum + v.depth, 0) / vertices.length });
  };
  // Side planes go first at a shared depth so top/underside and the nearer
  // physical end correctly cover their hidden portions in the painter pass.
  add("left", [ntl, ftl, fbl, nbl]); add("right", [ntr, nbr, fbr, ftr]);
  if (camera.eyeY <= platform.y) add("top", [ntl, ntr, ftr, ftl]);
  if (camera.eyeY >= platform.y + platform.height) add("underside", [nbl, fbl, fbr, nbr]);
  if (actualNear >= camera.near) add("front", [ntl, nbl, nbr, ntr]);
  return faces;
}

export interface HuntFpsMarkerMemberV1 { marker: HuntFpsMarkerV1; index: number; anchor: HuntFpsProjectionV1 }
export interface HuntFpsMarkerLabelV1 {
  /** The full derived title and fitted display text; source labels remain in members. */
  label: string; text: string; count: number; members: readonly HuntFpsMarkerMemberV1[];
  rect: HuntFpsRectV1; leaders: readonly HuntFpsScreenSegmentV1[]; depth: number; farDepth: number; color?: string;
}
export interface HuntFpsMarkerLayoutV1 { fontSize: number; labels: readonly HuntFpsMarkerLabelV1[] }

/** At most six annotations in two disjoint columns. Nearby identical labels
 * cluster; excess distinct groups share an explicitly counted summary. Every
 * source marker, its true projected anchor and native depth stays in members. */
export function layoutHuntFirstPersonMarkersV1(camera: HuntFpsCameraV1, markers: readonly HuntFpsMarkerV1[],
  measureText?: (text: string, fontSize: number) => number, occupiedHalfWidth = 0): HuntFpsMarkerLayoutV1 {
  const unit = Math.min(camera.width / 390, camera.height / 520), fontSize = 11 * unit;
  const gap = 4 * unit, padding = 6 * unit, margin = 12 * unit, height = fontSize * 1.5 + padding * 2;
  const top = camera.height * .42, bottom = camera.height * .60;
  // Reserve the visible group in the middle and leave the coloured HUD rails
  // outside both columns. Long names are still retained in the label record.
  const clearance = clamp(occupiedHalfWidth, 0, camera.width * .30);
  const outer = clearance > 0 ? Math.max(margin, camera.width * .07) : margin;
  const columnWidth = camera.width / 2 - outer - gap - clearance;
  const perColumn = Math.max(1, Math.floor((bottom - top + gap) / (height + gap))), capacity = Math.min(6, perColumn * 2);
  const visible = markers.flatMap((marker, index) => {
    const anchor = projectHuntFirstPersonV1(camera, marker);
    return anchor && Number.isFinite(anchor.y) ? [{ marker, index, anchor }] : [];
  }).sort((a, b) => a.anchor.depth - b.anchor.depth || a.index - b.index);
  let groups: HuntFpsMarkerMemberV1[][] = [];
  for (const member of visible) {
    const group = groups.find(g => g[0].marker.label === member.marker.label && g[0].marker.color === member.marker.color &&
      Math.hypot(g[0].anchor.x - member.anchor.x, g[0].anchor.y - member.anchor.y) <= fontSize * 2.2);
    if (group) group.push(member); else groups.push([member]);
  }
  if (groups.length > capacity) groups = [...groups.slice(0, capacity - 1), groups.slice(capacity - 1).flat()];
  const measured = (text: string) => {
    const value = measureText?.(text, fontSize) ?? text.length * fontSize * .61;
    return Number.isFinite(value) ? Math.max(0, value) : text.length * fontSize * .61;
  };
  const labels = groups.map((members, index): HuntFpsMarkerLabelV1 => {
    const same = members.every(m => m.marker.label === members[0].marker.label);
    const label = same ? members[0].marker.label + (members.length > 1 ? ` ×${members.length}` : "") : `${members.length} REPÈRES`;
    const textWidth = columnWidth - padding * 2; let text = label;
    if (measured(text) > textWidth) {
      while (text.length && measured(text + "…") > textWidth) text = text.slice(0, -1);
      text = text ? text + "…" : "";
    }
    const width = Math.min(columnWidth, measured(text) + padding * 2);
    return { label, text, count: members.length, members,
      rect: { x: index % 2 === 0 ? camera.width / 2 - clearance - gap - width : camera.width / 2 + clearance + gap,
        y: clamp(members[0].anchor.y - height / 2, top, bottom - height), width, height },
      leaders: [], depth: members[0].anchor.depth, farDepth: Math.max(...members.map(member => member.anchor.depth)),
      color: members.every(m => m.marker.color === members[0].marker.color) ? members[0].marker.color : undefined };
  });
  for (let column = 0; column < 2; column++) {
    const stack = labels.filter((_, i) => i % 2 === column).sort((a, b) => a.rect.y - b.rect.y || a.depth - b.depth);
    let previous = top - gap;
    for (const label of stack) { label.rect.y = Math.max(label.rect.y, previous + gap); previous = label.rect.y + height; }
    let next = bottom + gap;
    for (const label of [...stack].reverse()) { label.rect.y = Math.min(label.rect.y, next - gap - height); next = label.rect.y; }
  }
  for (const label of labels) label.leaders = label.members.flatMap(member => {
    const { rect } = label, anchor = member.anchor;
    const endpoint = { x: clamp(anchor.x, rect.x, rect.x + rect.width), y: clamp(anchor.y, rect.y, rect.y + rect.height) };
    const line = clipScreenSegmentV1(anchor, endpoint, camera.width, camera.height); return line ? [line] : [];
  });
  return { fontSize, labels };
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
/** Native painters are transformed as rigid billboards. Their registered
 * sprites, articulated anatomy, damage poses and status effects are retained. */
export function drawHuntFirstPersonV1(context: CanvasRenderingContext2D, frame: HuntFpsFrameV1): void {
  const { camera: c, palette } = frame, w = c.width, h = c.height;
  context.save(); context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, w, h);
  const sky = context.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, palette.sky); sky.addColorStop(.55, palette.haze); sky.addColorStop(1, palette.ground);
  context.fillStyle = sky; context.fillRect(0, 0, w, h);
  drawHuntGroundV1(context, frame);
  drawHuntPassageDepthV1(context, frame);
  for (const platform of frame.platforms) drawHuntFpsPlatformShadowV1(context, frame, platform, platformHalfWidth(platform));
  type Layer = { depth: number; paint(): void };
  const layers: Layer[] = frame.platforms.flatMap(platform => projectHuntFirstPersonPlatformV1(c, platform).map(face => ({
    depth: face.depth, paint() {
      // Original readability shading modulates the host's own material colour;
      // it does not assign a new material or change the native top surface.
      poly(context, face.points, palette.ground);
      const shadow = face.kind === "top" ? 0 : face.kind === "front" ? .24 : face.kind === "underside" ? .64 : .42;
      if (shadow > 0) {
        context.save(); context.globalAlpha = shadow; poly(context, face.points, "#000"); context.restore();
      }
      shadeHuntFpsPlatformV1(context, frame, platform, face);
      // The stone sprite supplies the irregular light-catching edge. Keep
      // the underlying geometry opaque through the gaps between its blocks.
      if (drawHuntFpsLedgeV1(context, frame, platform, face, platformHalfWidth(platform))) return;
      if (frame.relief?.ledge && platform.collision === "one-way" && face.kind !== "top") return;
      context.strokeStyle = face.kind === "top" ? palette.haze : palette.ground;
      context.lineWidth = Math.max(.5, w / 960);
      for (const edge of face.outline) { context.beginPath(); context.moveTo(edge.from.x, edge.from.y); context.lineTo(edge.to.x, edge.to.y); context.stroke(); }
    },
  })));
  let occupiedHalfWidth = 0;
  for (const actor of frame.actors) {
    if (actor.occluded) continue;
    const projected = projectHuntFirstPersonRectV1(c, actor); if (!projected) continue;
    if (actor.hostile && actor.alive && projected.y < h * .60 && projected.y + projected.height > h * .42) {
      occupiedHalfWidth = Math.max(occupiedHalfWidth, w / 2 - projected.x, projected.x + projected.width - w / 2);
    }
    layers.push({ depth: projected.depth, paint() {
      context.save(); context.translate(projected.x, projected.y); context.scale(projected.scale, projected.scale);
      context.translate(-actor.x, -actor.y); actor.paint(context, actor.side); context.restore();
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
  for (const volume of frame.volumes ?? []) layers.push({ depth: volume.depth, paint: () => volume.paint(context) });
  layers.sort((a, b) => b.depth - a.depth).forEach(layer => layer.paint());
  if (frame.veil && frame.veil.alpha > 0) {
    context.save(); context.globalAlpha = frame.veil.alpha; context.fillStyle = frame.veil.color; context.fillRect(0, 0, w, h); context.restore();
  }
  frame.drawHands(context);
  if (frame.hud) drawFpsBiomaskHudV1(context, frame.hud);
  const markerLayout = layoutHuntFirstPersonMarkersV1(c, frame.markers, (text, size) => {
    context.font = `${size}px monospace`; return context.measureText(text).width;
  }, occupiedHalfWidth);
  context.save(); context.font = `${markerLayout.fontSize}px monospace`; context.textAlign = "center"; context.textBaseline = "middle";
  for (const label of markerLayout.labels) {
    const ink = label.color ?? palette.accent;
    context.strokeStyle = ink; context.lineWidth = Math.max(.5, w / 960); context.globalAlpha = occupiedHalfWidth > 0 ? .19 : .68;
    for (const leader of label.leaders) { context.beginPath(); context.moveTo(leader.from.x, leader.from.y); context.lineTo(leader.to.x, leader.to.y); context.stroke(); }
    for (const { anchor } of label.members) if (anchor.x >= 0 && anchor.x <= w && anchor.y >= 0 && anchor.y <= h) {
      const radius = 2.5 * Math.min(w / 390, h / 520);
      context.beginPath(); context.moveTo(anchor.x, anchor.y - radius); context.lineTo(anchor.x + radius, anchor.y);
      context.lineTo(anchor.x, anchor.y + radius); context.lineTo(anchor.x - radius, anchor.y); context.closePath(); context.stroke();
    }
    context.globalAlpha = .94; context.fillStyle = "#081711e8";
    context.fillRect(label.rect.x, label.rect.y, label.rect.width, label.rect.height);
    context.strokeRect(label.rect.x, label.rect.y, label.rect.width, label.rect.height);
    context.globalAlpha = 1; context.fillStyle = ink;
    context.fillText(label.text, label.rect.x + label.rect.width / 2, label.rect.y + label.rect.height / 2, label.rect.width - 12 * Math.min(w / 390, h / 520));
  }
  context.restore();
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
  let noticesBottom = frame.hud ? fpsBiomaskHudReadoutBottomV1(frame.hud) ?? 0 : 0;
  if (frame.alerts?.length) {
    const alertFont = Math.max(10, Math.min(w, h) * .023), gap = alertFont * 1.6;
    // On a wide screen the boss phase sits between the two mask gauges and
    // leaves the adversary visible. Narrow or jammed views stack it below.
    const betweenGauges = !!frame.hud && !frame.hud.jammed && w >= h * 1.35;
    const top = betweenGauges ? (frame.hud?.insetTop ?? 0) + gap * 1.4
      : Math.max(h * .08, noticesBottom + alertFont + 4);
    context.font = `700 ${alertFont}px monospace`; context.textAlign = 'center';
    const width = Math.min(betweenGauges ? w * .36 : w - pad * 2,
      Math.max(...frame.alerts.map(text => context.measureText(text).width)) + gap * 2);
    context.fillStyle = '#171710dc'; context.fillRect((w - width) / 2, top - alertFont, width, gap * frame.alerts.length + 4);
    context.fillStyle = '#ffd2a0';
    frame.alerts.forEach((alert, index) => context.fillText(alert, w / 2, top + index * gap, width - gap));
    noticesBottom = Math.max(noticesBottom, top - alertFont + gap * frame.alerts.length + 4);
  }
  if (frame.hands?.immersion) drawFpsImmersionMeterV1(context, frame.hands.immersion, noticesBottom);
  else if (frame.ritual) {
    const boxWidth = Math.min(w * .7, 420), x = (w - boxWidth) / 2, y = Math.max(h * .22, noticesBottom + font * 1.8 + 4);
    context.fillStyle = '#09140fe8'; context.fillRect(x - 12, y - font * 1.8, boxWidth + 24, font * 4.1);
    context.textAlign = 'center'; context.fillStyle = '#e9d8ae'; context.fillText(frame.ritual.label, w / 2, y - font * .4);
    context.fillStyle = '#41574b'; context.fillRect(x, y + font * .5, boxWidth, font * .7);
    context.fillStyle = '#e9d8ae'; context.fillRect(x + clamp(frame.ritual.meter, 0, 1) * (boxWidth - 5), y + font * .2, 5, font * 1.3);
    context.fillText('ERREURS ' + frame.ritual.errors, w / 2, y + font * 2.3);
  }
  context.restore(); context.restore();
}
