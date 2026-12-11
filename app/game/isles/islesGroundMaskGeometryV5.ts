/** Camera-independent 2.5D contact envelope measured from the native ground copy.
 * Horizontal extent encloses the measured alpha offsets around the ground grip
 * for every billboard rotation; vertical extent uses its real registration.
 * This explicit gameplay box is not
 * a reconstructed 3D helmet. No readable alpha means no collider. Units: metres. */
import type { BiomaskBoundsV4 } from "../biomaskGroundContactV4";

export interface IslesGroundMaskPointV5 { x: number; y: number; z: number }
export interface IslesGroundMaskSurfaceV5 {
  version: 5;
  ownerId: string;
  session: number;
  maskId: string;
  world: string;
  ground: IslesGroundMaskPointV5;
  /** Motion-adjusted offsets relative to the terrain anchor, never camera yaw. */
  left: number; right: number; bottom: number; top: number; back: number; front: number;
  bounds: { min: IslesGroundMaskPointV5; max: IslesGroundMaskPointV5 };
  source: { width: number; height: number; footY: number; alpha: BiomaskBoundsV4 };
}
export interface IslesGroundMaskContactV5 {
  version: 5;
  ownerId: string;
  session: number;
  maskId: string;
  world: string;
  ground: IslesGroundMaskPointV5;
  /** Fraction of the queried segment. A prior body or obstacle owns ties. */
  time: number;
  point: IslesGroundMaskPointV5;
  normal: IslesGroundMaskPointV5;
  distance: number;
}
const EPS = 1e-9;
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const point = (p: IslesGroundMaskPointV5 | null | undefined): p is IslesGroundMaskPointV5 => !!p && finite(p.x) && finite(p.y) && finite(p.z);
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const valid = (s: IslesGroundMaskSurfaceV5 | null | undefined): s is IslesGroundMaskSurfaceV5 => !!s && s.version === 5 && point(s.ground) &&
  [s.left, s.right, s.bottom, s.top, s.back, s.front].every(finite) && s.right > s.left && s.top > s.bottom && s.front > s.back;
const local = (p: IslesGroundMaskPointV5, s: IslesGroundMaskSurfaceV5) => ({ x: p.x - s.ground.x, y: p.y - s.ground.y, z: p.z - s.ground.z });
const world = (p: IslesGroundMaskPointV5, s: IslesGroundMaskSurfaceV5) => ({ x: s.ground.x + p.x, y: s.ground.y + p.y, z: s.ground.z + p.z });

export function createIslesGroundMaskSurfaceV5(input: {
  ownerId: string; session: number; maskId: string; world: string; ground: IslesGroundMaskPointV5;
  width: number; height: number; footY: number; alpha: BiomaskBoundsV4 | null;
  /** Native canvas roll in radians; lift in the shared world pixels (160/m). */
  motion?: { angle: number; lift: number };
}): IslesGroundMaskSurfaceV5 | null {
  const { alpha, width, height, footY, motion } = input;
  if (!input.ownerId || !Number.isSafeInteger(input.session) || input.session < 1 || !input.maskId || !input.world || !point(input.ground) ||
    !Number.isInteger(width) || !Number.isInteger(height) || width !== 384 || height !== 512 ||
    !finite(footY) || footY < 0 || footY > height || !alpha ||
    ![alpha.x, alpha.y, alpha.width, alpha.height].every(finite) || alpha.x < 0 || alpha.y < 0 ||
    alpha.width <= 0 || alpha.height <= 0 || alpha.x + alpha.width > width || alpha.y + alpha.height > height ||
    motion && (!finite(motion.angle) || !finite(motion.lift) || motion.lift < 0)) return null;
  // attachNative uses exactly 384×512 over 2.4×3.2m. Refuse other dimensions
  // instead of silently inventing geometry for a renderer we have not measured.
  const metresPerPixel = 3.2 / height;
  // The grip is canvas x192, not necessarily the alpha rectangle's centre.
  // This is the smallest fixed AABB enclosing that rectangle as it billboards.
  // Keep the measured source intact. Rotate its corners about the registered
  // grip, then invert canvas Y into world up. The same transform is applied to
  // the static bitmap mesh; movement does not need another alpha readback.
  const angle = motion?.angle ?? 0, lift = motion?.lift ?? 0, c = Math.cos(angle), s = Math.sin(angle);
  const corners = [
    { x: alpha.x, y: alpha.y }, { x: alpha.x + alpha.width, y: alpha.y },
    { x: alpha.x + alpha.width, y: alpha.y + alpha.height }, { x: alpha.x, y: alpha.y + alpha.height },
  ].map(p => {
    const x = p.x - width / 2, y = p.y - footY;
    return { x: (c * x - s * y) * metresPerPixel, y: (lift - s * x - c * y) * metresPerPixel };
  });
  const horizontal = Math.max(...corners.map(p => Math.abs(p.x)));
  const bottom = Math.min(...corners.map(p => p.y)), top = Math.max(...corners.map(p => p.y));
  return { version: 5, ownerId: input.ownerId, session: input.session, maskId: input.maskId, world: input.world,
    ground: { ...input.ground },
    left: -horizontal, right: horizontal, back: -horizontal, front: horizontal,
    bottom, top,
    bounds: { min: { x: input.ground.x - horizontal, y: input.ground.y + bottom, z: input.ground.z - horizontal },
      max: { x: input.ground.x + horizontal, y: input.ground.y + top, z: input.ground.z + horizontal } },
    source: { width, height, footY, alpha: { ...alpha } } };
}

export function closestIslesGroundMaskPointV5(p: IslesGroundMaskPointV5, surface: IslesGroundMaskSurfaceV5 | null | undefined):
  { point: IslesGroundMaskPointV5; distance: number } | null {
  if (!point(p) || !valid(surface)) return null;
  const q = local(p, surface), nearest = { x: clamp(q.x, surface.left, surface.right), y: clamp(q.y, surface.bottom, surface.top), z: clamp(q.z, surface.back, surface.front) };
  return { point: world(nearest, surface), distance: Math.hypot(q.x - nearest.x, q.y - nearest.y, q.z - nearest.z) };
}

/** Swept sphere versus the measured stable box. Partition at its boundaries:
 * within each interval squared distance to the box is quadratic. Keeping the
 * rounded projectile corners avoids the extra hits of a simply expanded AABB.
 * A radius of zero is the actual hitscan ray. */
export function sweepIslesGroundMaskV5(from: IslesGroundMaskPointV5, to: IslesGroundMaskPointV5, radius: number,
  surface: IslesGroundMaskSurfaceV5 | null | undefined, maximumTime = Infinity): IslesGroundMaskContactV5 | null {
  if (!point(from) || !point(to) || !finite(radius) || radius < 0 || radius > 100 || !valid(surface) ||
    !(maximumTime > 0) || Number.isNaN(maximumTime)) return null;
  const a = local(from, surface), b = local(to, surface), d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const end = Math.min(1, maximumTime), intervals = [0, end];
  for (const [origin, velocity, low, high] of [[a.x, d.x, surface.left, surface.right], [a.y, d.y, surface.bottom, surface.top], [a.z, d.z, surface.back, surface.front]]) {
    if (Math.abs(velocity) <= EPS) continue;
    for (const edge of [low, high]) { const t = (edge - origin) / velocity; if (t > 0 && t < end) intervals.push(t); }
  }
  intervals.sort((x, y) => x - y);
  let time: number | null = null;
  for (let i = 0; i + 1 < intervals.length; i++) {
    const start = intervals[i], until = intervals[i + 1], middle = (start + until) / 2;
    let aa = 0, bb = 0, cc = -radius * radius;
    for (const [origin, velocity, low, high] of [[a.x, d.x, surface.left, surface.right], [a.y, d.y, surface.bottom, surface.top], [a.z, d.z, surface.back, surface.front]]) {
      const sample = origin + velocity * middle;
      if (sample < low || sample > high) {
        const offset = origin - (sample < low ? low : high);
        aa += velocity * velocity; bb += 2 * offset * velocity; cc += offset * offset;
      }
    }
    if ((aa * start + bb) * start + cc <= EPS * EPS) { time = start; break; }
    if (aa <= EPS * EPS) continue;
    const discriminant = bb * bb - 4 * aa * cc;
    if (discriminant < -EPS * Math.max(1, bb * bb, Math.abs(4 * aa * cc))) continue;
    const entry = (-bb - Math.sqrt(Math.max(0, discriminant))) / (2 * aa);
    if (entry >= start - EPS && entry <= until + EPS) { time = clamp(entry, start, until); break; }
  }
  if (time === null || time >= maximumTime - EPS) return null;
  const center = { x: from.x + (to.x - from.x) * time, y: from.y + (to.y - from.y) * time, z: from.z + (to.z - from.z) * time };
  const nearest = closestIslesGroundMaskPointV5(center, surface)!;
  const delta = { x: center.x - nearest.point.x, y: center.y - nearest.point.y, z: center.z - nearest.point.z };
  const travel = Math.hypot(d.x, d.y, d.z);
  const q = local(nearest.point, surface);
  const faces = [
    { gap: Math.abs(q.x - surface.left), speed: -d.x, normal: { x: -1, y: 0, z: 0 } },
    { gap: Math.abs(q.x - surface.right), speed: d.x, normal: { x: 1, y: 0, z: 0 } },
    { gap: Math.abs(q.y - surface.bottom), speed: -d.y, normal: { x: 0, y: -1, z: 0 } },
    { gap: Math.abs(q.y - surface.top), speed: d.y, normal: { x: 0, y: 1, z: 0 } },
    { gap: Math.abs(q.z - surface.back), speed: -d.z, normal: { x: 0, y: 0, z: -1 } },
    { gap: Math.abs(q.z - surface.front), speed: d.z, normal: { x: 0, y: 0, z: 1 } },
  ].filter(face => face.gap <= EPS * 100).sort((a, b) => a.speed - b.speed);
  const normal = nearest.distance > EPS ? { x: delta.x / nearest.distance, y: delta.y / nearest.distance, z: delta.z / nearest.distance }
    : faces[0]?.normal ?? (travel > EPS ? { x: -d.x / travel, y: -d.y / travel, z: -d.z / travel } : { x: 0, y: 1, z: 0 });
  return { version: 5, ownerId: surface.ownerId, session: surface.session, maskId: surface.maskId, world: surface.world, ground: { ...surface.ground },
    time, point: nearest.point, normal, distance: Math.hypot(center.x - from.x, center.y - from.y, center.z - from.z) };
}

/** The same geometry serves an existing radial weapon or melee reach. No new
 * radius is authored for the mask; callers supply their actual attack range. */
export function radialIslesGroundMaskV5(center: IslesGroundMaskPointV5, radius: number,
  surface: IslesGroundMaskSurfaceV5 | null | undefined): IslesGroundMaskContactV5 | null {
  const nearest = closestIslesGroundMaskPointV5(center, surface);
  if (!nearest || !surface || !finite(radius) || radius <= 0 || nearest.distance > radius) return null;
  const d = nearest.distance;
  return { version: 5, ownerId: surface.ownerId, session: surface.session, maskId: surface.maskId, world: surface.world, ground: { ...surface.ground },
    time: 0, point: nearest.point, distance: d, normal: d > EPS ? {
      x: (center.x - nearest.point.x) / d, y: (center.y - nearest.point.y) / d, z: (center.z - nearest.point.z) / d,
    } : { x: 0, y: 1, z: 0 } };
}
