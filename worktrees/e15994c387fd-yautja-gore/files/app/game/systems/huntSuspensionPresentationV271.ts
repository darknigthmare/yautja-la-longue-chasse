import {
  invertAffine, solveHunterRig, transformPoint,
  type HunterRigFrame, type HunterRigInput, type RigPoint,
} from '../hunterRig.ts';
import { CANOPY_BACK_HAND_GRIP_V112, canopyBackHandGripV112 } from './canopyGripPresentationV112.ts';
import type { RiteCorpseV77, RiteOperationV77, RiteSupportV77 } from './ritesOfHuntV77';
import { HUNT_SUSPENSION_TIMING_V279, huntSuspensionHaulProgressV279 } from './huntSuspensionTimingV279.ts';

/** A read-only pose for the current, already admitted suspension. The rite
 * owns its duration, load, anchor, cancellation and eventual attachment. */
export interface HuntSuspensionInputV271 {
  operation: Pick<RiteOperationV77, 'action' | 'elapsed' | 'corpseId' | 'supportId'> | null;
  corpse: Pick<RiteCorpseV77, 'id' | 'erased' | 'supportId'>;
  support: Pick<RiteSupportV77, 'id' | 'x' | 'y' | 'suitable'> | null;
  player: { x: number; y: number; width: number; height: number; grounded: boolean; climbing: boolean; facing?: -1 | 1 };
  duration: number;
  reducedMotion?: boolean;
}
export interface HuntSuspensionV271 {
  corpseId: string;
  supportId: string;
  anchor: RigPoint;
  elapsed: number;
  duration: number;
  progress: number;
  phase: 'take-line' | 'haul' | 'lock-line';
  facing: -1 | 1;
  settle: number;
  pull: number;
  reducedMotion: boolean;
}
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const at = (frame: HunterRigFrame, bone: keyof HunterRigFrame['bones']) => transformPoint(frame.bones[bone], { x: 0, y: 0 });
const unit = (from: RigPoint, to: RigPoint, facing: -1 | 1) => {
  const x = to.x - from.x, y = to.y - from.y, length = Math.hypot(x, y);
  return length > 1e-5 ? { x: x / length, y: y / length } : { x: facing * .2, y: -Math.sqrt(.96) };
};

/** Simulation time alone drives the two deliberate pulls. A restored active
 * operation reconstructs the same pose; repainting cannot advance its clock. */
export function describeHuntSuspensionV271(input: HuntSuspensionInputV271): HuntSuspensionV271 | null {
  const { operation, corpse, support, player } = input;
  if (!operation || operation.action !== 'hang' || operation.corpseId !== corpse.id || corpse.erased || corpse.supportId ||
    !support || !support.suitable || operation.supportId !== support.id || !player.grounded || player.climbing ||
    ![operation.elapsed, input.duration, support.x, support.y, player.x, player.y, player.width, player.height].every(Number.isFinite) ||
    operation.elapsed < 0 || input.duration <= 0 || player.width <= 0 || player.height <= 0) return null;
  const progress = clamp(operation.elapsed / input.duration);
  const centerX = player.x + player.width / 2;
  const facing = Math.abs(support.x - centerX) < 1e-5 ? player.facing ?? 1 : support.x < centerX ? -1 : 1;
  const { takeLineUntil, haulUntil, releaseFrom } = HUNT_SUSPENSION_TIMING_V279;
  const settle = smooth(progress / takeLineUntil) * (1 - smooth((progress - releaseFrom) / (1 - releaseFrom)));
  const haul = huntSuspensionHaulProgressV279(progress);
  // Reduced motion keeps a single stable brace instead of repetitive tugs.
  const pull = input.reducedMotion ? .5 : .5 - .5 * Math.cos(haul * Math.PI * 4);
  return { corpseId: corpse.id, supportId: support.id, anchor: { x: support.x, y: support.y },
    elapsed: operation.elapsed, duration: input.duration, progress,
    phase: progress < takeLineUntil ? 'take-line' : progress < haulUntil ? 'haul' : 'lock-line',
    facing, settle, pull, reducedMotion: !!input.reducedMotion };
}

function twoBone(target: RigPoint, first: RigPoint, second: RigPoint, bend: -1 | 1) {
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x, second.y);
  const distance = clamp(Math.hypot(target.x, target.y), Math.abs(a - b) + 1e-9, a + b);
  const elbow = Math.acos(clamp((distance * distance - a * a - b * b) / (2 * a * b), -1, 1)) * bend;
  const upper = Math.atan2(target.y, target.x) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow));
  const firstAngle = Math.atan2(first.y, first.x), secondAngle = Math.atan2(second.y, second.x);
  return { upper: upper - firstAngle, lower: elbow + firstAngle - secondAngle };
}

/** Retarget first, then bend the existing segments. Both original soles stay
 * planted and no limb stretches to the overhead support: the free cable runs
 * down to the actual, naturally reachable palms. Collision coordinates stay put. */
export function solveHuntSuspensionRigV271(input: HunterRigInput, suspension: HuntSuspensionV271,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
): HunterRigFrame {
  const solve = (pose: HunterRigInput) => retargetFrame(solveHunterRig(pose));
  const base: HunterRigInput = { ...input, pose: 'idle', phase: 0, facing: suspension.facing,
    aimAngle: undefined, handAimAngle: undefined, wristAimAngle: undefined, recoil: 0,
    extractionProgress: undefined, jointRotations: undefined, rootOffset: undefined, rootRotation: 0 };
  const standing = solve(base), amount = suspension.settle;
  const localPoint = (bone: keyof HunterRigFrame['bones']): RigPoint => ({
    x: standing.localMatrices[bone].e, y: standing.localMatrices[bone].f,
  });
  const effort = amount * (.55 + .45 * suspension.pull);
  const joints: NonNullable<HunterRigInput['jointRotations']> = {
    pelvis: .035 * effort, torso: -.14 * effort, head: -.08 * amount,
  };
  const posed: HunterRigInput = { ...base, rootOffset: { x: -8 * effort, y: 24 * effort }, jointRotations: joints };
  let frame = solve(posed);
  const inversePelvis = invertAffine(frame.bones.pelvis);
  for (const [upper, lower, foot] of [
    ['legFrontUpper', 'legFrontLower', 'footFront'], ['legBackUpper', 'legBackLower', 'footBack'],
  ] as const) {
    const hip = localPoint(upper), first = localPoint(lower), second = localPoint(foot);
    const target = transformPoint(inversePelvis, at(standing, foot));
    // Keep the authored knee side, including variants whose shin angles differ.
    const bend = first.x * second.y - first.y * second.x < 0 ? -1 : 1;
    const angles = twoBone({ x: target.x - hip.x, y: target.y - hip.y }, first, second, bend);
    joints[upper] = angles.upper; joints[lower] = angles.lower;
    joints[foot] = -(joints.pelvis ?? 0) - angles.upper - angles.lower;
  }
  frame = solve(posed);
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  const shoulder = at(frame, 'armFrontUpper');
  const first = localPoint('armFrontLower'), second = localPoint('handFront');
  const reach = (Math.hypot(first.x, first.y) + Math.hypot(second.x + 6, second.y + 13)) * scale;
  const toward = unit(shoulder, suspension.anchor, suspension.facing);
  const frontTarget = { x: shoulder.x + suspension.facing * reach * .28 + toward.x * reach * (.35 - .55 * suspension.pull),
    y: shoulder.y + toward.y * reach * (.35 - .55 * suspension.pull) };
  const backTarget = { x: frontTarget.x - toward.x * reach * .25, y: frontTarget.y - toward.y * reach * .25 };
  const inverseTorso = invertAffine(frame.bones.torso);
  for (const [upper, lower, hand, bend, worldTarget, palm] of [
    ['armFrontUpper', 'armFrontLower', 'handFront', -1, frontTarget, { x: 6, y: 13 }],
    ['armBackUpper', 'armBackLower', 'handBack', 1, backTarget, CANOPY_BACK_HAND_GRIP_V112],
  ] as const) {
    const shoulderLocal = localPoint(upper), upperSegment = localPoint(lower), lowerSegment = localPoint(hand);
    lowerSegment.x += palm.x; lowerSegment.y += palm.y;
    const point = transformPoint(inverseTorso, worldTarget);
    const angles = twoBone({ x: point.x - shoulderLocal.x, y: point.y - shoulderLocal.y }, upperSegment, lowerSegment, bend);
    joints[upper] = angles.upper * amount; joints[lower] = angles.lower * amount;
  }
  return solve(posed);
}

export interface HuntSuspensionCableV271 {
  anchor: RigPoint;
  frontGrip: RigPoint;
  backGrip: RigPoint;
  tail: RigPoint;
  opacity: number;
}
/** These points use the solved palms, never the unreachable overhead socket as
 * a hand target. The separate load-bearing cable remains with the real corpse. */
export function huntSuspensionCableV271(suspension: HuntSuspensionV271, frame: HunterRigFrame): HuntSuspensionCableV271 {
  const frontGrip = { ...frame.anchors.handGrip }, backGrip = canopyBackHandGripV112(frame);
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  const away = unit(suspension.anchor, backGrip, suspension.facing);
  const length = (28 + 36 * suspension.progress) * scale;
  return { anchor: { ...suspension.anchor }, frontGrip, backGrip,
    tail: { x: backGrip.x + away.x * length, y: backGrip.y + away.y * length + 4 * scale },
    opacity: suspension.settle };
}

/** Render after the body/armor and before its two hands. The existing player
 * renderer owns this layering, alpha, vision and equipment visibility. */
export function drawHuntSuspensionV271(context: CanvasRenderingContext2D, suspension: HuntSuspensionV271,
  frame: HunterRigFrame): void {
  const cable = huntSuspensionCableV271(suspension, frame);
  if (cable.opacity <= 0) return;
  context.save(); context.globalAlpha *= cable.opacity;
  context.lineCap = 'round'; context.lineJoin = 'round';
  context.beginPath(); context.moveTo(cable.anchor.x, cable.anchor.y);
  context.lineTo(cable.frontGrip.x, cable.frontGrip.y);
  context.lineTo(cable.backGrip.x, cable.backGrip.y);
  context.quadraticCurveTo(cable.backGrip.x, cable.tail.y, cable.tail.x, cable.tail.y);
  context.strokeStyle = '#131b1a'; context.lineWidth = 3.2; context.stroke();
  context.strokeStyle = '#a4aaa0'; context.lineWidth = 1.1; context.stroke();
  // A small guide at the already authored support joins the existing load line
  // and this free hauling strand. It does not create another world attachment.
  context.fillStyle = '#35413c'; context.strokeStyle = '#acb5a8'; context.lineWidth = .9;
  context.beginPath(); context.arc(cable.anchor.x, cable.anchor.y, 3.2, 0, Math.PI * 2); context.fill(); context.stroke();
  context.restore();
}
