import { biomaskGroundMatrixV1, type BiomaskAttachmentV1 } from './biomaskPresentationV1.ts';
import { transformPoint, type AffineMatrix, type HunterRigFrame, type RigPoint } from './hunterRig.ts';
import type { BiomaskLifecycleV1, BiomaskPointV1 } from './systems/biomaskLifecycleV1.ts';

export interface BiomaskBoundsV4 { x: number; y: number; width: number; height: number }
interface GroundAxisV4 { x: number; y: number; minimum: number; maximum: number }
/** All geometry is in HuntCanvas world pixels. The source rectangle is in the
 * same rig coordinates as attachment.placement, before its fitted matrix. */
export interface BiomaskGroundColliderV4 {
  readonly maskId: string;
  readonly ground: Readonly<BiomaskPointV1>;
  readonly matrix: Readonly<AffineMatrix>;
  readonly sourceBounds: Readonly<BiomaskBoundsV4>;
  readonly corners: readonly RigPoint[];
  readonly bounds: Readonly<BiomaskBoundsV4>;
  readonly axes: readonly GroundAxisV4[];
}
export interface BiomaskGroundContactV4 {
  /** Fraction of the submitted projectile segment, from 0 to 1. */
  time: number;
  /** Projectile centre at first contact, matching the existing square sweep. */
  point: RigPoint;
  normal: RigPoint;
  maskId: string;
  /** Snapshot of the item's grip point for the ground damage identity guard. */
  ground: BiomaskPointV1;
}
const EPSILON = 1e-9;
const pointValid = (point: RigPoint): boolean => Number.isFinite(point.x) && Number.isFinite(point.y);
const boundsValid = (bounds: BiomaskBoundsV4): boolean =>
  [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) && bounds.width > 0 && bounds.height > 0;
function contains(outer: BiomaskBoundsV4, inner: BiomaskBoundsV4): boolean {
  return inner.x >= outer.x - EPSILON && inner.y >= outer.y - EPSILON &&
    inner.x + inner.width <= outer.x + outer.width + EPSILON &&
    inner.y + inner.height <= outer.y + outer.height + EPSILON;
}

/** Read actual authored alpha once at image load, using the native device-art
 * threshold (>16/255). This only measures; it never edits or recolours pixels.
 * The host caches the result by decoded image, including a failed/empty read. */
export function measureBiomaskAlphaBoundsV4(pixels: ArrayLike<number>, width: number, height: number): BiomaskBoundsV4 | null {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0 ||
    !Number.isSafeInteger(width * height * 4) || pixels.length !== width * height * 4) return null;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!(pixels[(y * width + x) * 4 + 3] > 16)) continue;
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  return right < left ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** Convert measured image pixels into the unchanged drawImage placement.
 * A 256x384 registered plate and a compact high-resolution cutout therefore
 * share the same source-to-world calculation without assuming identical art. */
export function placeBiomaskAlphaBoundsV4(bounds: BiomaskBoundsV4, imageWidth: number, imageHeight: number,
  placement: BiomaskBoundsV4): BiomaskBoundsV4 | null {
  const image = { x: 0, y: 0, width: imageWidth, height: imageHeight };
  if (!boundsValid(bounds) || !boundsValid(image) || !boundsValid(placement) || !contains(image, bounds)) return null;
  return { x: placement.x + bounds.x / imageWidth * placement.width,
    y: placement.y + bounds.y / imageHeight * placement.height,
    width: bounds.width / imageWidth * placement.width, height: bounds.height / imageHeight * placement.height };
}

/** The fitted, rotated rectangle follows the exact ground rendering matrix.
 * It is a tight alpha bounding rectangle, not per-pixel collision: transparent
 * holes inside the silhouette remain solid. Legacy full-canvas placements
 * require measured sourceBounds; their large transparent padding is never a
 * fallback collider. A compact placement can use its explicit authored box. */
export function createBiomaskGroundColliderV4(frame: HunterRigFrame,
  mask: BiomaskLifecycleV1 | null | undefined, attachment: BiomaskAttachmentV1,
  sourceBounds?: BiomaskBoundsV4 | null): BiomaskGroundColliderV4 | null {
  if (mask?.location !== 'ground' || !mask.ground || !pointValid(mask.ground) || !mask.maskId ||
    !boundsValid(attachment.placement)) return null;
  const placement = attachment.placement;
  // Explicit null means an empty/unreadable image, even for a compact asset.
  const source = sourceBounds === undefined
    ? placement.width > 160 || placement.height > 180 ? null : placement : sourceBounds;
  if (!source || !boundsValid(source) || !contains(placement, source)) return null;
  const matrix = biomaskGroundMatrixV1(frame, mask.ground, attachment, mask.groundMotionV6);
  if (![matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].every(Number.isFinite) ||
    Math.abs(matrix.a * matrix.d - matrix.b * matrix.c) < EPSILON) return null;
  const corners = [
    { x: source.x, y: source.y }, { x: source.x + source.width, y: source.y },
    { x: source.x + source.width, y: source.y + source.height }, { x: source.x, y: source.y + source.height },
  ].map(point => transformPoint(matrix, point));
  if (!corners.every(pointValid)) return null;
  const left = Math.min(...corners.map(point => point.x)), right = Math.max(...corners.map(point => point.x));
  const top = Math.min(...corners.map(point => point.y)), bottom = Math.max(...corners.map(point => point.y));
  const directions = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
  for (const index of [1, 3]) {
    const dx = corners[index].x - corners[0].x, dy = corners[index].y - corners[0].y;
    const length = Math.hypot(dx, dy);
    if (length < EPSILON) return null;
    directions.push({ x: -dy / length, y: dx / length });
  }
  const axes = directions.map(axis => {
    const projected = corners.map(point => point.x * axis.x + point.y * axis.y);
    return { ...axis, minimum: Math.min(...projected), maximum: Math.max(...projected) };
  });
  return { maskId: mask.maskId, ground: { ...mask.ground }, matrix, sourceBounds: { ...source }, corners,
    bounds: { x: left, y: top, width: right - left, height: bottom - top }, axes };
}

/** First contact of the runtime's axis-aligned square projectile with the fitted
 * mask rectangle. SAT axes include both shapes, so a rotated mask does not gain
 * the empty corners of its world AABB. No image reads occur here.
 *
 * maxTime is an exclusive earlier obstacle/body boundary: ties belong to that
 * obstacle. Infinity permits the whole segment, including contact at t=1.
 * The caller alone consumes/returns the projectile and applies condition wear. */
export function sweepBiomaskGroundV4(from: RigPoint, to: RigPoint, radius: number,
  collider: BiomaskGroundColliderV4 | null | undefined, maxTime = Infinity): BiomaskGroundContactV4 | null {
  if (!collider || !pointValid(from) || !pointValid(to) || !Number.isFinite(radius) || radius < 0 ||
    Number.isNaN(maxTime) || maxTime <= 0) return null;
  const movement = { x: to.x - from.x, y: to.y - from.y };
  let entry = 0, exit = 1;
  const length = Math.hypot(movement.x, movement.y);
  let normal = length > EPSILON ? { x: -movement.x / length, y: -movement.y / length } : { x: 0, y: 0 };
  for (const axis of collider.axes) {
    const support = radius * (Math.abs(axis.x) + Math.abs(axis.y));
    const minimum = axis.minimum - support, maximum = axis.maximum + support;
    const origin = from.x * axis.x + from.y * axis.y;
    const velocity = movement.x * axis.x + movement.y * axis.y;
    if (Math.abs(velocity) < EPSILON) {
      if (origin < minimum || origin > maximum) return null;
      continue;
    }
    const a = (minimum - origin) / velocity, b = (maximum - origin) / velocity;
    const first = Math.min(a, b), last = Math.max(a, b);
    if (first > entry) {
      entry = first;
      const direction = velocity > 0 ? -1 : 1;
      normal = { x: axis.x * direction, y: axis.y * direction };
    }
    exit = Math.min(exit, last);
    if (entry > exit) return null;
  }
  if (entry >= maxTime) return null;
  return { time: entry, point: { x: from.x + movement.x * entry, y: from.y + movement.y * entry }, normal,
    maskId: collider.maskId, ground: { ...collider.ground } };
}
