import type { BiomaskBoundsV4, BiomaskGroundColliderV4 } from './biomaskGroundContactV4.ts';
import type { RigPoint } from './hunterRig.ts';
import type { BiomaskPointV1 } from './systems/biomaskLifecycleV1.ts';

/** A contact with the already fitted, visible ground rectangle. The host owns
 * attack cadence, occlusion, target ordering, damage and pickup identity. */
export interface BiomaskGroundAttackContactV5 {
  maskId: string;
  ground: BiomaskPointV1;
  point: RigPoint;
  distance: number;
}
const EPSILON = 1e-9;
const validPoint = (point: RigPoint): boolean => Number.isFinite(point.x) && Number.isFinite(point.y);

function nearestPolygonPoint(origin: RigPoint, polygon: readonly RigPoint[]): RigPoint {
  let positive = false, negative = false, nearest = polygon[0], distanceSquared = Infinity;
  for (let index = 0; index < polygon.length; index++) {
    const a = polygon[index], b = polygon[(index + 1) % polygon.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const cross = dx * (origin.y - a.y) - dy * (origin.x - a.x);
    positive ||= cross > EPSILON; negative ||= cross < -EPSILON;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared <= EPSILON ? 0 : Math.max(0, Math.min(1,
      ((origin.x - a.x) * dx + (origin.y - a.y) * dy) / lengthSquared));
    const point = { x: a.x + dx * t, y: a.y + dy * t };
    const current = (origin.x - point.x) ** 2 + (origin.y - point.y) ** 2;
    if (current < distanceSquared) { nearest = point; distanceSquared = current; }
  }
  return positive && negative ? { ...nearest } : { ...origin };
}

function contact(origin: RigPoint, point: RigPoint, collider: BiomaskGroundColliderV4): BiomaskGroundAttackContactV5 {
  return { maskId: collider.maskId, ground: { ...collider.ground }, point,
    distance: Math.hypot(point.x - origin.x, point.y - origin.y) };
}

/** Blast range touches the actual oriented rectangle, never its empty world
 * AABB corners. Damage/cover attenuation stays in the existing weapon host. */
export function biomaskGroundRadialContactV5(origin: RigPoint, radius: number,
  collider: BiomaskGroundColliderV4 | null | undefined): BiomaskGroundAttackContactV5 | null {
  if (!collider || !validPoint(origin) || !Number.isFinite(radius) || radius <= 0) return null;
  const found = contact(origin, nearestPolygonPoint(origin, collider.corners), collider);
  return found.distance <= radius ? found : null;
}

/** Clip the visible rectangle by the attack's actual world hitbox. The chosen
 * occlusion point lies in both shapes. Edge-only touches are excluded, matching
 * the native melee hitbox's strict overlap contract. */
export function biomaskGroundRectContactV5(origin: RigPoint, hitbox: BiomaskBoundsV4,
  collider: BiomaskGroundColliderV4 | null | undefined): BiomaskGroundAttackContactV5 | null {
  if (!collider || !validPoint(origin) ||
      ![hitbox.x, hitbox.y, hitbox.width, hitbox.height].every(Number.isFinite) ||
      hitbox.width <= 0 || hitbox.height <= 0) return null;
  let polygon = collider.corners.map(point => ({ ...point }));
  const edges: readonly { axis: 'x' | 'y'; boundary: number; sign: number }[] = [
    { axis: 'x', boundary: hitbox.x, sign: 1 },
    { axis: 'x', boundary: hitbox.x + hitbox.width, sign: -1 },
    { axis: 'y', boundary: hitbox.y, sign: 1 },
    { axis: 'y', boundary: hitbox.y + hitbox.height, sign: -1 },
  ];
  for (const { axis, boundary, sign } of edges) {
    const next: RigPoint[] = [];
    for (let index = 0; index < polygon.length; index++) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const insideA = (a[axis] - boundary) * sign >= 0;
      const insideB = (b[axis] - boundary) * sign >= 0;
      if (insideA) next.push(a);
      if (insideA !== insideB) {
        const t = (boundary - a[axis]) / (b[axis] - a[axis]);
        next.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    polygon = next;
    if (polygon.length < 3) return null;
  }
  const twiceArea = Math.abs(polygon.reduce((area, a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    return area + a.x * b.y - b.x * a.y;
  }, 0));
  if (twiceArea <= EPSILON) return null;
  return contact(origin, nearestPolygonPoint(origin, polygon), collider);
}
