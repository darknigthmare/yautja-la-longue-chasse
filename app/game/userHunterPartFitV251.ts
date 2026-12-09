import { invertAffine, multiplyAffine, relativeBoneMatrix, transformPoint,
  type AffineMatrix, type HunterRigBoneId, type HunterRigFrame } from './hunterRig';

/** A borrowed limb must meet both joints, not only its attachment pivot. */
export const USER_HUNTER_DISTAL_JOINTS_V251: Readonly<Partial<Record<HunterRigBoneId, HunterRigBoneId>>> = {
  armBackUpper: 'armBackLower', armBackLower: 'handBack',
  armFrontUpper: 'armFrontLower', armFrontLower: 'handFront',
  legBackUpper: 'legBackLower', legBackLower: 'footBack',
  legFrontUpper: 'legFrontLower', legFrontLower: 'footFront',
};

/**
 * Fit a foreign segment to the recipient's current joint spacing. A similarity
 * transform preserves the source segment's own width/length ratio; it does not
 * certify that skin contours from different drawings join seamlessly. Head,
 * trunk and unmeasured accessories keep their existing registration.
 *
 * Work in each bone's local coordinates so the recipient's reflection, world
 * scale and mounted rotations are retained, including a left-facing pose.
 */
export function fitUserHunterForeignPartV251(frame: HunterRigFrame, source: HunterRigFrame,
  bone: HunterRigBoneId): AffineMatrix {
  const distal = USER_HUNTER_DISTAL_JOINTS_V251[bone];
  if (!distal) return relativeBoneMatrix(frame, source, bone);
  const sourceInverse = invertAffine(source.bones[bone]);
  const from = transformPoint(sourceInverse, transformPoint(source.bones[distal], { x: 0, y: 0 }));
  const to = transformPoint(invertAffine(frame.bones[bone]), transformPoint(frame.bones[distal], { x: 0, y: 0 }));
  const lengthSquared = from.x * from.x + from.y * from.y;
  if (lengthSquared < 1e-8 || to.x * to.x + to.y * to.y < 1e-8
    || ![from.x, from.y, to.x, to.y].every(Number.isFinite)) return relativeBoneMatrix(frame, source, bone);
  if (Math.abs(from.x - to.x) < 1e-8 && Math.abs(from.y - to.y) < 1e-8)
    return relativeBoneMatrix(frame, source, bone);
  const a = (to.x * from.x + to.y * from.y) / lengthSquared;
  const b = (to.y * from.x - to.x * from.y) / lengthSquared;
  return multiplyAffine(frame.bones[bone], multiplyAffine({ a, b, c: -b, d: a, e: 0, f: 0 }, sourceInverse));
}
