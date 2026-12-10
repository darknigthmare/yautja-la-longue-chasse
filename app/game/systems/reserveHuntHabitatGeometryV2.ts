/** Physical helpers for the explicitly launched all-sector habitat. Historical
 * habitat rules keep their original predicates and interpolation. */
import type { ReserveHabitatPerchV1 } from './reserveHuntHabitatWorldsV1';
import { reservePointInRectV2, type ReserveHuntSceneV2, type ReservePointV2 } from './reserveHuntWorldsV2';

export interface ReserveHabitatPointV2 extends ReservePointV2 { z: number }
export interface ReserveHabitatPerchV2 extends ReserveHabitatPerchV1 {
  /** Unit world direction. New isometric branches use (1,-1)/sqrt(2), which
   * projects horizontally without tilting or deforming the native branch art. */
  axis?: ReservePointV2;
}
const EPS = .00001;
const HEIGHTS = { root: 150, rock: 110, cargo: 120, ice: 160, ruin: 100 } as const;
export function reserveHuntHabitatPerchPointV2(perch: ReserveHabitatPerchV2, offset = 0): ReserveHabitatPointV2 {
  const axis = perch.axis ?? { x: 1, y: 0 };
  return { x: perch.x + axis.x * offset, y: perch.y + axis.y * offset, z: perch.z };
}
export function reserveHuntHabitatPerchSegmentV2(perch: ReserveHabitatPerchV2, inset = 0): { from: ReserveHabitatPointV2; to: ReserveHabitatPointV2 } {
  const half = Math.max(0, perch.width / 2 - inset);
  return { from: reserveHuntHabitatPerchPointV2(perch, -half), to: reserveHuntHabitatPerchPointV2(perch, half) };
}
export function reserveHuntHabitatPerchOffsetV2(perch: ReserveHabitatPerchV2, point: ReservePointV2): number {
  const axis = perch.axis ?? { x: 1, y: 0 };
  return (point.x - perch.x) * axis.x + (point.y - perch.y) * axis.y;
}
export function reserveHuntHabitatPerchContainsV2(perch: ReserveHabitatPerchV2, point: ReserveHabitatPointV2, inset = 18): boolean {
  const offset = reserveHuntHabitatPerchOffsetV2(perch, point), expected = reserveHuntHabitatPerchPointV2(perch, offset);
  return Math.abs(offset) <= perch.width / 2 - inset + EPS && Math.abs(point.x - expected.x) < EPS
    && Math.abs(point.y - expected.y) < EPS && Math.abs(point.z - perch.z) < EPS;
}
/** Obstacle tops and body footprints use the same heights as optical/projectile
 * sight. An airborne actor may pass above a real blocker, never through it. */
export function reserveHuntHabitatBodyClearV2(scene: ReserveHuntSceneV2, point: ReserveHabitatPointV2, radius = 18): boolean {
  return point.x >= radius && point.y >= radius && point.x <= scene.width - radius && point.y <= scene.height - radius
    && (scene.mode !== 'side' || Math.abs(point.y - scene.height / 2) < EPS)
    && !scene.obstacles.some(rect => reservePointInRectV2(point, rect, radius) && point.z < HEIGHTS[rect.kind] - EPS);
}
/** A clear footprint alone is not a floor: side gaps and the height of each
 * one-way platform are checked separately, with room for both feet. */
export function reserveHuntHabitatSupportedV2(scene: ReserveHuntSceneV2, point: ReserveHabitatPointV2, radius = 18): boolean {
  if (!reserveHuntHabitatBodyClearV2(scene, point, radius)) return false;
  if (Math.abs(point.z) < EPS) return scene.mode !== 'side'
    || !scene.gaps.some(gap => point.x + radius > gap.x && point.x - radius < gap.x + gap.width);
  return scene.mode === 'side' && scene.platforms.some(platform => Math.abs(point.z - platform.z) < EPS
    && point.x >= platform.x + radius && point.x <= platform.x + platform.width - radius);
}
/** Highest real landing below a trunk/perch. Ground is considered only when it
 * exists; descending cannot silently replace a platform with a z=0 pose. */
export function reserveHuntHabitatLandingPointV2(scene: ReserveHuntSceneV2, point: ReservePointV2, belowZ: number): ReserveHabitatPointV2 | null {
  const levels = [...(scene.mode === 'side' ? scene.platforms.map(platform => platform.z) : []), 0]
    .filter(z => z < belowZ - EPS).sort((a, b) => b - a);
  for (const z of levels) {
    const candidate = { x: point.x, y: point.y, z };
    if (reserveHuntHabitatSupportedV2(scene, candidate)) return candidate;
  }
  return null;
}
export function reserveHuntHabitatArcPointV2(from: ReserveHabitatPointV2, to: ReserveHabitatPointV2, t: number, arc = 0): ReserveHabitatPointV2 {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t + Math.sin(Math.PI * t) * arc };
}
/** Sweep the authored flight. One-way platforms permit upward passage, but a
 * descending body must land on the first crossed surface instead of tunnelling
 * through it. A route whose locked destination lies below it is unavailable. */
export function reserveHuntHabitatArcClearV2(scene: ReserveHuntSceneV2, from: ReserveHabitatPointV2, to: ReserveHabitatPointV2, arc = 0): boolean {
  const steps = Math.max(1, Math.ceil((Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) + arc * 2) / 3));
  let previous = from;
  for (let i = 0; i <= steps; i++) {
    const point = reserveHuntHabitatArcPointV2(from, to, i / steps, arc);
    if (!reserveHuntHabitatBodyClearV2(scene, point)) return false;
    if (scene.mode === 'side' && point.z < previous.z - EPS) for (const platform of scene.platforms) {
      if (previous.z < platform.z - EPS || point.z >= platform.z - EPS) continue;
      const t = (previous.z - platform.z) / (previous.z - point.z);
      const x = previous.x + (point.x - previous.x) * t;
      if (x + 18 > platform.x && x - 18 < platform.x + platform.width) return false;
    }
    previous = point;
  }
  return true;
}
/** Screen directions use precisely the same inverse projection as ground
 * movement. The result remains in authored world coordinates. */
export function reserveHuntHabitatInputVectorV2(scene: ReserveHuntSceneV2, sx: number, sy: number): ReservePointV2 {
  if (scene.mode === 'side') return { x: sx, y: 0 };
  return scene.mode === 'isometric' ? { x: (sx + sy) / Math.SQRT2, y: (sy - sx) / Math.SQRT2 } : { x: sx, y: sy };
}
/** A short evasive step stays on the current support. It may not choose a
 * destination across a pit merely because its ground footprint is clear. */
export function reserveHuntHabitatSupportedSegmentV2(scene: ReserveHuntSceneV2, from: ReserveHabitatPointV2, to: ReserveHabitatPointV2): boolean {
  if (!reserveHuntHabitatArcClearV2(scene, from, to)) return false;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3));
  for (let i = 0; i <= steps; i++) if (!reserveHuntHabitatSupportedV2(scene, reserveHuntHabitatArcPointV2(from, to, i / steps), 0)) return false;
  return true;
}
