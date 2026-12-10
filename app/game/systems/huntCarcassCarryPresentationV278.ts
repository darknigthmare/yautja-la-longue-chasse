import {
  invertAffine, solveHunterRig, transformPoint,
  type HunterRigFrame, type HunterRigInput, type RigPoint,
} from '../hunterRig.ts';
import { CANOPY_BACK_HAND_GRIP_V112, canopyBackHandGripV112 } from './canopyGripPresentationV112.ts';
import type { RiteCorpseV77 } from './ritesOfHuntV77';

/** Presentation of the already carried actor. The caller supplies the visible
 * body's attachment; this module never moves a corpse or admits a new carry. */
export interface HuntCarcassCarryInputV278 {
  carryingCorpseId: string | null | undefined;
  corpse: Pick<RiteCorpseV77, 'id' | 'erased' | 'supportId'> | null;
  anchor: RigPoint;
  player: { health: number; grounded: boolean; climbing: boolean };
  blocked?: boolean;
  reducedMotion?: boolean;
}
export interface HuntCarcassCarryV278 {
  corpseId: string;
  anchor: RigPoint;
  reducedMotion: boolean;
}
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const validPoint = (p: RigPoint) => Number.isFinite(p.x) && Number.isFinite(p.y);

/** Invalid, dropped and attached bodies cannot leave a strand in the hands.
 * A companion renderer must be excluded by its owning scene before this call. */
export function describeHuntCarcassCarryV278(input: HuntCarcassCarryInputV278): HuntCarcassCarryV278 | null {
  const { corpse, player } = input;
  if (!input.carryingCorpseId || !corpse || corpse.id !== input.carryingCorpseId || corpse.erased || corpse.supportId ||
    input.blocked || !Number.isFinite(player.health) || player.health <= 0 || !player.grounded || player.climbing ||
    !validPoint(input.anchor)) return null;
  return { corpseId: corpse.id, anchor: { ...input.anchor }, reducedMotion: !!input.reducedMotion };
}

type ArmBone = 'armFrontUpper' | 'armFrontLower' | 'handFront' | 'armBackUpper' | 'armBackLower' | 'handBack';
const pointAt = (frame: HunterRigFrame, bone: ArmBone) => ({
  x: frame.localMatrices[bone].e, y: frame.localMatrices[bone].f,
});

/** Solve two unscaled segments to a point within their natural reach. Palm
 * offset is included in the second segment, so the wrist is not mistaken for
 * the grasp. Local rotations are returned; neither segment changes length. */
function armAngles(target: RigPoint, first: RigPoint, second: RigPoint, bend: -1 | 1) {
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x, second.y);
  if (a <= 1e-5 || b <= 1e-5) return null;
  const distance = clamp(Math.hypot(target.x, target.y), Math.abs(a - b) + 1e-5, a + b - 1e-5);
  const elbow = Math.acos(clamp((distance * distance - a * a - b * b) / (2 * a * b), -1, 1)) * bend;
  const upper = Math.atan2(target.y, target.x) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow));
  const firstAngle = Math.atan2(first.y, first.x), secondAngle = Math.atan2(second.y, second.x);
  return { upper: upper - firstAngle, lower: elbow + firstAngle - secondAngle };
}

/** Only the six arm/hand rotations change. The loaded anatomy is measured
 * before posing, and the original walk, planted soles, torso, head and caster
 * remain exact. The hands hold the near end of a flexible strap; they never
 * reach for a distant corpse or stretch to follow its turn transition. */
export function solveHuntCarcassCarryRigV278(input: HunterRigInput, carry: HuntCarcassCarryV278,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
): HunterRigFrame {
  const solve = (pose: HunterRigInput) => retargetFrame(solveHunterRig(pose));
  const base: HunterRigInput = { ...input, handAimAngle: undefined, wristAimAngle: undefined };
  const native = solve(base);
  if ((input.pose !== 'idle' && input.pose !== 'run') || !validPoint(carry.anchor)) return native;
  const localAnchor = transformPoint(invertAffine(native.bones.torso), carry.anchor);
  const frontShoulder = pointAt(native, 'armFrontUpper');
  const first = pointAt(native, 'armFrontLower'), second = pointAt(native, 'handFront');
  const reach = Math.hypot(first.x, first.y) + Math.hypot(second.x + 6, second.y + 13);
  const dx = localAnchor.x - frontShoulder.x, dy = localAnchor.y - frontShoulder.y;
  const distance = Math.hypot(dx, dy);
  // Keep the grasp in front of the ribs while the real load passes behind the
  // hunter during a turn. A strap can bend around that turn; an arm cannot.
  const direction = { x: clamp(distance > 1e-5 ? dx / distance : .3, -.25, .75),
    y: clamp(distance > 1e-5 ? dy / distance : .9, .45, 1) };
  const length = Math.hypot(direction.x, direction.y);
  direction.x /= length; direction.y /= length;
  const frontTarget = { x: frontShoulder.x + direction.x * reach * .66,
    y: frontShoulder.y + direction.y * reach * .66 };
  const backTarget = { x: frontTarget.x - direction.x * reach * .20,
    y: frontTarget.y - direction.y * reach * .20 };
  const joints = { ...base.jointRotations };
  for (const [upper, lower, hand, bend, target, palm] of [
    ['armFrontUpper', 'armFrontLower', 'handFront', -1, frontTarget, { x: 6, y: 13 }],
    ['armBackUpper', 'armBackLower', 'handBack', 1, backTarget, CANOPY_BACK_HAND_GRIP_V112],
  ] as const) {
    const shoulder = pointAt(native, upper), upperSegment = pointAt(native, lower), lowerSegment = pointAt(native, hand);
    lowerSegment.x += palm.x; lowerSegment.y += palm.y;
    const angles = armAngles({ x: target.x - shoulder.x, y: target.y - shoulder.y }, upperSegment, lowerSegment, bend);
    if (!angles) continue;
    const rotation = (bone: ArmBone) => Math.atan2(native.localMatrices[bone].b, native.localMatrices[bone].a);
    joints[upper] = (base.jointRotations?.[upper] ?? 0) + angles.upper - rotation(upper);
    joints[lower] = (base.jointRotations?.[lower] ?? 0) + angles.lower - rotation(lower);
    joints[hand] = (base.jointRotations?.[hand] ?? 0) - rotation(hand);
  }
  return solve({ ...base, jointRotations: joints });
}

export interface HuntCarcassCarryCableV278 {
  anchor: RigPoint;
  frontGrip: RigPoint;
  backGrip: RigPoint;
  control: RigPoint;
  tail: RigPoint;
  collarRadius: { x: number; y: number };
}

/** Geometric slack follows the current load position. There is no separate
 * sine, random or wall-clock animation to keep moving through pause/reload. */
export function huntCarcassCarryCableV278(carry: HuntCarcassCarryV278, frame: HunterRigFrame): HuntCarcassCarryCableV278 {
  const anchor = { ...carry.anchor }, frontGrip = { ...frame.anchors.handGrip }, backGrip = canopyBackHandGripV112(frame);
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  const distance = Math.hypot(frontGrip.x - anchor.x, frontGrip.y - anchor.y);
  const slack = clamp(10 * scale - distance * .035, 1.1 * scale, 8 * scale);
  return { anchor, frontGrip, backGrip,
    control: { x: (anchor.x + frontGrip.x) / 2, y: (anchor.y + frontGrip.y) / 2 + slack },
    tail: { x: backGrip.x - frame.facing * 6 * scale, y: backGrip.y + 22 * scale },
    collarRadius: { x: Math.max(1.6, scale * 5), y: Math.max(3, scale * 12) } };
}

/** Called inside the same player/vision/cloak composite, before redrawing its
 * hands. The corpse and its loop anchor remain the world owner's one actor. */
export function drawHuntCarcassCarryV278(context: CanvasRenderingContext2D, carry: HuntCarcassCarryV278,
  frame: HunterRigFrame): void {
  const cable = huntCarcassCarryCableV278(carry, frame);
  if (![cable.anchor, cable.frontGrip, cable.backGrip, cable.control, cable.tail].every(validPoint)) return;
  context.save(); context.lineCap = 'round'; context.lineJoin = 'round';
  context.beginPath(); context.moveTo(cable.anchor.x, cable.anchor.y);
  context.quadraticCurveTo(cable.control.x, cable.control.y, cable.frontGrip.x, cable.frontGrip.y);
  context.lineTo(cable.backGrip.x, cable.backGrip.y);
  context.quadraticCurveTo(cable.backGrip.x, cable.tail.y, cable.tail.x, cable.tail.y);
  context.strokeStyle = '#171d19'; context.lineWidth = 3.2; context.stroke();
  context.strokeStyle = '#b5b39a'; context.lineWidth = 1.2; context.stroke();
  context.beginPath(); context.ellipse(cable.anchor.x, cable.anchor.y, cable.collarRadius.x, cable.collarRadius.y, 0, 0, Math.PI * 2);
  context.strokeStyle = '#171d19'; context.lineWidth = 2.8; context.stroke();
  context.strokeStyle = '#b5b39a'; context.lineWidth = 1; context.stroke();
  context.restore();
}
