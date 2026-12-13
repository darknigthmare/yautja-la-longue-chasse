/**
 * Compass tape of The Isles HUD (ISLES-HUD-AAA). Bearings in degrees,
 * 0 = north, clockwise; offsets are −1 (left edge) .. 1 (right edge).
 */
import {islesWorldBearingV1, wrapIslesAngleV1, type IslesHudPointV1} from "./islesHudFeedV1";

/** French cardinal and intercardinal letters, every 45°. */
export const ISLES_COMPASS_LETTERS_V1 = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] as const;

/** One mark of the tape. */
export interface IslesCompassTickV1 { bearing: number; offset: number; label: string | null; major: boolean }

/** Marks every 15° within ±span/2 of the heading; letters on the 45° marks. */
export function islesCompassTicksV1(heading: number, span = 150): IslesCompassTickV1[] {
  const half = span / 2, out: IslesCompassTickV1[] = [];
  for (let bearing = 0; bearing < 360; bearing += 15) {
    const delta = wrapIslesAngleV1(bearing - heading);
    if (Math.abs(delta) > half) continue;
    const major = bearing % 45 === 0;
    out.push({bearing, offset: delta / half, label: major ? ISLES_COMPASS_LETTERS_V1[bearing / 45] : null, major});
  }
  return out.sort((a, b) => a.offset - b.offset);
}

/** A target on the tape: its offset (clamped to the edge, with `clamped`) and distance in metres. */
export function islesCompassTargetV1(heading: number, from: IslesHudPointV1, to: IslesHudPointV1, span = 150):
  {offset: number; clamped: boolean; distance: number; bearing: number} | null {
  const bearing = islesWorldBearingV1(from, to);
  if (bearing === null) return null;
  const raw = wrapIslesAngleV1(bearing - heading) / (span / 2);
  return {offset: Math.max(-1, Math.min(1, raw)), clamped: Math.abs(raw) > 1, distance: Math.hypot(to.x - from.x, to.z - from.z), bearing};
}

/** Distance text: metres under one kilometre, then kilometres with one decimal (French comma). */
export function islesDistanceTextV1(metres: number): string {
  if (!Number.isFinite(metres)) return "";
  return metres < 1000 ? Math.round(metres) + " m" : (metres / 1000).toFixed(1).replace(".", ",") + " km";
}
