import type { HuntCarcassCarryCableV278 } from './huntCarcassCarryPresentationV278';
import type { HuntSuspensionCableV271 } from './huntSuspensionPresentationV271';

export interface TrophyCuePointV278 { x: number; y: number }
export interface TrophyCueBoundsV278 extends TrophyCuePointV278 { width: number; height: number }
export interface TrophyCueLayoutV278 {
  point: TrophyCuePointV278;
  compact: boolean;
  leader: null | { from: TrophyCuePointV278; to: TrophyCuePointV278 };
  side?: -1 | 1;
  /** Pass this width to fillText as well as using it for placement. */
  labelMaxWidth: number;
}

const clampCue = (value: number, low: number, high: number) =>
  low <= high ? Math.min(high, Math.max(low, value)) : (low + high) / 2;

/** A carried body is drawn along the ground, while its strap rises to the
 * actual posed palms. Protect their shared envelope, including the carrier,
 * so a displaced secondary label cannot simply land on the hunter instead.
 * This is presentation only: none of these bounds enters pickup or collision. */
export function carriedHuntTrophyCueBoundsV279(input: {
  corpse: TrophyCuePointV278;
  bodySize: { width: number; height: number };
  carrier: TrophyCueBoundsV278;
  cable: HuntCarcassCarryCableV278;
}): TrophyCueBoundsV278 | null {
  const { corpse, bodySize, carrier, cable } = input;
  const points = [cable.anchor, cable.frontGrip, cable.backGrip, cable.control, cable.tail,
    { x: cable.backGrip.x, y: cable.tail.y }];
  if (![corpse.x, corpse.y, bodySize.width, bodySize.height, carrier.x, carrier.y,
    carrier.width, carrier.height, carrier.x + carrier.width, carrier.y + carrier.height,
    cable.collarRadius.x, cable.collarRadius.y, ...points.flatMap(point => [point.x, point.y])].every(Number.isFinite) ||
    bodySize.width <= 0 || bodySize.height <= 0 || carrier.width <= 0 || carrier.height <= 0 ||
    cable.collarRadius.x < 0 || cable.collarRadius.y < 0) return null;
  // The authored human rotates around its ankle origin with this full length.
  // A native death cell fits its actor width/height; the reduced fallback uses
  // a 15 px minimum half-width. Their union remains valid across a gore toggle
  // or an unavailable sprite, without sampling or modifying the artwork.
  const length = Math.min(92, bodySize.height * .8);
  const halfWidth = Math.max(15, bodySize.width / 2, length / 2);
  points.push(
    { x: corpse.x - halfWidth, y: corpse.y - bodySize.height },
    { x: corpse.x + halfWidth, y: corpse.y + length * .15 },
    { x: carrier.x, y: carrier.y },
    { x: carrier.x + carrier.width, y: carrier.y + carrier.height },
    { x: cable.anchor.x - cable.collarRadius.x, y: cable.anchor.y - cable.collarRadius.y },
    { x: cable.anchor.x + cable.collarRadius.x, y: cable.anchor.y + cable.collarRadius.y },
  );
  if (!points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y))) return null;
  // Quadratic curves stay inside the convex hull of these endpoints and
  // controls. Four pixels also enclose the 3.2 px strand's rounded stroke.
  const left = Math.min(...points.map(point => point.x)) - 4;
  const top = Math.min(...points.map(point => point.y)) - 4;
  const right = Math.max(...points.map(point => point.x)) + 4;
  const bottom = Math.max(...points.map(point => point.y)) + 4;
  const width = right - left, height = bottom - top;
  return [left, top, width, height].every(Number.isFinite) ? { x: left, y: top, width, height } : null;
}

/** Enclose the start/end load poses plus the actual hauling palms. The caller
 * expands the load poses for their small rotation before supplying them, so
 * this envelope remains clear throughout the admitted lift, not only after
 * its attachment receipt exists. */
export function hoistingHuntTrophyCueBoundsV279(input: {
  bodyBounds: readonly TrophyCueBoundsV278[];
  carrier: TrophyCueBoundsV278;
  cable: HuntSuspensionCableV271;
}): TrophyCueBoundsV278 | null {
  const { cable } = input, boxes = [...input.bodyBounds, input.carrier];
  if (!input.bodyBounds.length || !boxes.every(box =>
    [box.x, box.y, box.width, box.height, box.x + box.width, box.y + box.height].every(Number.isFinite) &&
    box.width > 0 && box.height > 0)) return null;
  const points = [cable.anchor, cable.frontGrip, cable.backGrip, cable.tail,
    { x: cable.backGrip.x, y: cable.tail.y },
    ...boxes.flatMap(box => [{ x: box.x, y: box.y }, { x: box.x + box.width, y: box.y + box.height }])];
  if (!points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y))) return null;
  const left = Math.min(...points.map(point => point.x)) - 4;
  const top = Math.min(...points.map(point => point.y)) - 4;
  const width = Math.max(...points.map(point => point.x)) + 4 - left;
  const height = Math.max(...points.map(point => point.y)) + 4 - top;
  return [left, top, width, height].every(Number.isFinite) ? { x: left, y: top, width, height } : null;
}

/** A secondary claim stays at its real harvest point. Only its annotation is
 * placed beside an attached body, leaving the cable and ritual silhouette clear.
 * This helper has no access to the drop, its receipt, or interaction distance. */
export function layoutHuntTrophyCueV278(input: {
  source: TrophyCuePointV278;
  protectedBounds?: TrophyCueBoundsV278 | null;
  labelWidth?: number;
  preferredSide?: -1 | 1;
  viewport: { left: number; right: number; top?: number; bottom?: number };
}): TrophyCueLayoutV278 {
  const { source, protectedBounds: body } = input;
  const labelWidth = Number.isFinite(input.labelWidth) ? Math.min(240, Math.max(0, input.labelWidth!)) : 0;
  const unchanged: TrophyCueLayoutV278 = {
    point: { ...source }, compact: false, leader: null, labelMaxWidth: labelWidth,
  };
  if (!body || ![source.x, source.y, body.x, body.y, body.width, body.height,
    body.x + body.width, body.y + body.height, input.viewport.left, input.viewport.right].every(Number.isFinite) ||
    body.width <= 0 || body.height <= 0 || input.viewport.right <= input.viewport.left) return unchanged;
  // This is a nearby annotation, not an off-screen objective. Preserve native
  // canvas clipping when its entire body has left the view; clamping here would
  // bring every abandoned trophy back onto a camera edge.
  if (body.x + body.width <= input.viewport.left || body.x >= input.viewport.right ||
    Number.isFinite(input.viewport.top) && body.y + body.height <= input.viewport.top! ||
    Number.isFinite(input.viewport.bottom) && body.y >= input.viewport.bottom!) return unchanged;
  // The unchanged annotation includes its 34 px ring and label above it.
  const originalHalfWidth = Math.max(34, labelWidth / 2);
  if (source.x + originalHalfWidth < body.x || source.x - originalHalfWidth > body.x + body.width ||
    source.y + 34 < body.y || source.y - 62 > body.y + body.height) return unchanged;

  const radius = 19, gap = 12, labelTop = 62;
  const left = input.viewport.left + 8, right = input.viewport.right - 8;
  const top = Number.isFinite(input.viewport.top) ? input.viewport.top! + 8 : -Infinity;
  const bottom = Number.isFinite(input.viewport.bottom) ? input.viewport.bottom! - 8 : Infinity;
  const rightStart = Math.max(left, body.x + body.width + gap);
  const leftEnd = Math.min(right, body.x - gap);
  const rightSpace = Math.max(0, right - rightStart), leftSpace = Math.max(0, leftEnd - left);
  const wantedWidth = Math.max(radius * 2, labelWidth);
  // The caller retains the first choice as presentation state. A subsequent
  // sway/camera movement shrinks the label or moves vertically, never flips it.
  const side: -1 | 1 = input.preferredSide ?? (rightSpace >= wantedWidth ? 1 :
    leftSpace >= wantedWidth ? -1 : rightSpace >= leftSpace ? 1 : -1);
  const sideSpace = side === 1 ? rightSpace : leftSpace;
  if (sideSpace >= radius * 2) {
    const labelMaxWidth = Math.min(labelWidth, sideSpace);
    const halfWidth = Math.max(radius, labelMaxWidth / 2);
    const point = {
      x: side === 1 ? rightStart + halfWidth : leftEnd - halfWidth,
      y: clampCue(source.y, top + labelTop, bottom - radius),
    };
    const edge = side === 1 ? body.x + body.width : body.x;
    return { point, compact: true, side, labelMaxWidth, leader: {
      from: { x: point.x - side * 21, y: point.y },
      to: { x: edge + side * 4, y: clampCue(point.y, body.y, body.y + body.height) },
    } };
  }

  // No room for even the compact ring on the selected flank. Keep the entire
  // annotation above/below the cable/body rather than clamping through it.
  const labelMaxWidth = Math.min(labelWidth, Math.max(0, right - left));
  const halfWidth = Math.max(radius, labelMaxWidth / 2);
  const aboveY = body.y - gap - radius;
  const belowY = body.y + body.height + gap + labelTop;
  const aboveFits = aboveY - labelTop >= top;
  const belowFits = belowY + radius <= bottom;
  const above = aboveFits || !belowFits && body.y - top >= bottom - body.y - body.height;
  const point = {
    x: clampCue(source.x, left + halfWidth, right - halfWidth),
    y: above ? aboveY : belowY,
  };
  // A viewport entirely occupied by the protected body has no collision-free
  // visible slot. Preserve the silhouette in that degenerate case, even if the
  // chosen annotation is clipped; never move its real pickup anchor.
  return { point, compact: true, side, labelMaxWidth, leader: {
    from: { x: point.x, y: point.y + (above ? radius + 2 : -labelTop - 2) },
    to: { x: clampCue(point.x, body.x, body.x + body.width),
      y: above ? body.y - 4 : body.y + body.height + 4 },
  } };
}
