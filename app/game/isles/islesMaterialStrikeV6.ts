/** Short material contacts emitted by an executed bite or downward melee blow.
 * This is a conservative gameplay sweep in world metres, not a reconstruction
 * of a film rig. The caller retains perception, cadence, accuracy and damage. */
import { sweepIslesGroundMaskV5, type IslesGroundMaskContactV5, type IslesGroundMaskPointV5,
  type IslesGroundMaskSurfaceV5 } from "./islesGroundMaskGeometryV5";

export type IslesMaterialStrikeKindV6 = "bite" | "melee";
export interface IslesGroundMaterialContactV6 extends IslesGroundMaskContactV5 {
  kind: IslesMaterialStrikeKindV6;
  sourceId: string;
  origin: IslesGroundMaskPointV5;
  direction: IslesGroundMaskPointV5;
  range: number;
}
export interface IslesGroundMaterialHitV6 {
  amount: number;
  kind: IslesMaterialStrikeKindV6;
  sourceId: string;
  contact: IslesGroundMaterialContactV6;
}

/** Local low bite and descending hand strike. Reach always comes from the
 * producer's existing action. No circle around the dropped mask is queried. */
export const ISLES_MATERIAL_STRIKE_PROFILES_V6 = Object.freeze({
  bite: Object.freeze({ startHeight: .35, endHeight: .18, radius: .10 }),
  melee: Object.freeze({ startHeight: .85, endHeight: .12, radius: .10 }),
});
const finitePoint = (p: IslesGroundMaskPointV5 | null | undefined): p is IslesGroundMaskPointV5 =>
  !!p && [p.x, p.y, p.z].every(Number.isFinite);

/** Only an object strictly before the intended body's conservative front may
 * intercept the strike. A tie belongs to that body. A rejected/absent surface
 * leaves the producer's existing body contract untouched. */
export function interceptIslesMaterialStrikeV6(input: {
  kind: IslesMaterialStrikeKindV6;
  sourceId: string;
  from: IslesGroundMaskPointV5;
  target: IslesGroundMaskPointV5;
  targetRadius?: number;
  range: number;
  surface: IslesGroundMaskSurfaceV5 | null | undefined;
  clear(from: IslesGroundMaskPointV5, to: IslesGroundMaskPointV5): boolean;
}): IslesGroundMaterialContactV6 | null {
  const profile = ISLES_MATERIAL_STRIKE_PROFILES_V6[input.kind];
  const targetRadius = input.targetRadius ?? .30;
  if (!profile || !input.sourceId || !finitePoint(input.from) || !finitePoint(input.target) ||
      !Number.isFinite(input.range) || input.range <= 0 || input.range > 6 ||
      !Number.isFinite(targetRadius) || targetRadius <= 0 || targetRadius > 2 || !input.surface) return null;
  const origin = { ...input.from, y: input.from.y + profile.startHeight };
  const aim = { ...input.target, y: input.target.y + profile.endHeight };
  const delta = { x: aim.x - origin.x, y: aim.y - origin.y, z: aim.z - origin.z };
  const length = Math.hypot(delta.x, delta.y, delta.z);
  if (length <= 1e-8) return null;
  const direction = { x: delta.x / length, y: delta.y / length, z: delta.z / length };
  // The target footprint plus swept radius guards its front. This intentionally
  // favours the body over an overlapping shell, including a zero-distance bite.
  const bodyDistance = Math.max(0, length - targetRadius - profile.radius);
  const end = { x: origin.x + direction.x * input.range,
    y: origin.y + direction.y * input.range, z: origin.z + direction.z * input.range };
  const contact = sweepIslesGroundMaskV5(origin, end, profile.radius, input.surface, bodyDistance / input.range);
  if (!contact || !input.clear(origin, contact.point)) return null;
  return { ...contact, kind: input.kind, sourceId: input.sourceId, origin, direction, range: input.range };
}
