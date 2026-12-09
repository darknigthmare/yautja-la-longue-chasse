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
