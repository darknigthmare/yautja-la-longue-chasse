import type { HunterRigFrame, HunterRigInput, RigPoint } from '../hunterRig.ts';
import { solveHuntFieldWorkRigV112 } from './huntFieldPresentationV112.ts';
import { solveHuntFieldWorkRigV272 } from './huntFieldworkPresentationV272.ts';
import { CANOPY_BACK_HAND_GRIP_V112 } from './canopyGripPresentationV112.ts';
import type { HuntFieldWorkPresentationV281, HuntFieldWorkV281 } from './huntFieldworkPresentationV281.ts';
import {
  captureHuntAnatomyPoseV282, huntArmTargetV282, huntMixV282, huntSmoothV282,
  mixHuntAnatomyPoseV282, reachableHuntHandTargetV282, solveHuntHandTargetsV282,
  huntSupportedTrophyTargetsV282,
  solveHuntPlantedPoseV282, type HuntAnatomyPoseV282, type HuntAnatomyRetargetV282,
} from './huntAnatomyPoseV282.ts';

const pointMix = (a: RigPoint, b: RigPoint, t: number) => ({ x: huntMixV282(a.x, b.x, t), y: huntMixV282(a.y, b.y, t) });
function raw(input: HunterRigInput, work: HuntFieldWorkV281, retarget: HuntAnatomyRetargetV282) {
  return solveHuntFieldWorkRigV112(input, work, retarget, {
    backPalmTarget: work.bracePoint, backPalmWeight: work.braceWeight,
    backPalmOffset: CANOPY_BACK_HAND_GRIP_V112, allowFreeHand: true,
    bodyPose: work.bodyPoseV281, frontGripTarget: work.frontGripTargetV281,
    supportReference: work.supportReferenceV281,
  });
}
export interface HuntFieldWorkPoseV282 {
  work: HuntFieldWorkPresentationV281;
  frame: HunterRigFrame;
}

/** Cuts keep their actual anatomical source point and V281 contact solver.
 * Once separated, the same native hand follows a path authored from that
 * anatomy's shoulder and segment lengths. Hitbox width cannot demand a longer
 * arm, and neither the inspection target nor the held sprite hides a clamp. */
export function resolveHuntFieldWorkPoseV282(input: HunterRigInput, work: HuntFieldWorkPresentationV281,
  retarget: HuntAnatomyRetargetV282 = frame => frame,
): HuntFieldWorkPoseV282 {
  if (!('techniqueV281' in work)) return { work, frame: solveHuntFieldWorkRigV272(input, work, retarget) };
  if (!work.heldShapeV282 || work.progress <= work.releaseProgress) return { work, frame: raw(input, work, retarget) };
  const base = { ...input, facing: work.facing };
  // This is the exact settled boundary pose, shared across every later sample.
  // It depends on the admitted site and saved technique, never frame history.
  const release: HuntFieldWorkV281 = { ...work, progress: work.releaseProgress, settle: 1, pull: 0, stroke: 0,
    bladeVisibility: 0, inspectionV281: 0, workPoint: { ...work.incisionPoint },
    frontGripTargetV281: { ...work.incisionPoint }, braceWeight: work.releaseBraceWeightV282,
    bodyPoseV281: { ...work.bodyPoseV281, head: work.bodyPoseV281.head + work.inspectionV281 * .15 } };
  const entryFrame = raw(base, release, retarget), entry = captureHuntAnatomyPoseV282(base, entryFrame, retarget);
  const lift = work.liftProgressV282, secure = work.secureProgressV282;
  const index = work.techniqueV281.endsWith('-1') ? 1 : 0, careful = work.methodV281 === 'careful';
  const hold: HuntAnatomyPoseV282 = { rootOffset: { x: index ? 1 : 0, y: 8 }, joints: {
    pelvis: 0, torso: careful ? .045 : -.025, head: careful ? .09 : -.055,
    armBackUpper: index ? .13 : -.03, armBackLower: index ? -.08 : .10,
  } };
  const carried: HuntAnatomyPoseV282 = { rootOffset: { x: 0, y: 5 }, joints: { torso: .015, head: .02 } };
  const pose = mixHuntAnatomyPoseV282(mixHuntAnatomyPoseV282(entry, hold, lift), carried, secure);
  const body = solveHuntPlantedPoseV282(base, pose, retarget);
  const shape = work.heldShapeV282, small = shape === 'small', heavy = shape === 'heavy';
  const inspectTurn = work.reducedMotion ? 0 : work.inspectionV281 * .12;
  const direction = small ? -1.88 + index * .25 + inspectTurn : work.heldPartV281 === 'spine'
    ? -.72 + index * .22 : work.heldPartV281 === 'limb' ? .22 - index * .22
      : -.45 + index * .20 + inspectTurn;
  const authoredTarget = huntArmTargetV282(body, 'front', direction, small ? .52 : heavy ? .68 : .78);
  const target = heavy ? huntSupportedTrophyTargetsV282(body, authoredTarget)?.front ?? authoredTarget : authoredTarget;
  const carry = huntArmTargetV282(body, 'front', small ? 1.62 : 1.20, small ? .54 : .65);
  const staged = pointMix(pointMix(entryFrame.anchors.handGrip, target, lift), carry, secure);
  const front = reachableHuntHandTargetV282(body, staged);
  let back: { target: RigPoint; weight: number } | null = null;
  if (heavy) {
    const scale = Math.hypot(body.bones.root.a, body.bones.root.b);
    back = { target: reachableHuntHandTargetV282(body,
      { x: front.x - work.facing * 12 * scale, y: front.y + 16 * scale }, 'back'),
    weight: huntSmoothV282((lift - .35) / .65) * (1 - secure) };
  }
  const frame = solveHuntHandTargetsV282(base, body, front, back, retarget);
  return { frame, work: { ...work, workPoint: front, frontGripTargetV281: front } };
}
