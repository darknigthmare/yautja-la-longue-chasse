import { invertAffine, solveHunterRig, transformPoint, type HunterRigBoneId, type HunterRigFrame, type HunterRigInput,
  type RigPoint } from './hunterRig';
import { retargetUserHunterRigFrame } from './userHunterVariants';
import { mountedGripHandSelections } from './mountedGripHands';
import type { HunterAppearance } from './types';
import type { EarthDuelNetPresentationV7 } from './earthDuelNetGestureV7';

type Hands = 'handFront' | 'handBack';
type Articulation = { front: RigPoint; back: RigPoint; frontAngle: number; backAngle: number; torso: number };
const PREPARE: Articulation = { front: { x: 202, y: 207 }, back: { x: 140, y: 174 }, frontAngle: .35, backAngle: -.6, torso: -.03 };
const ARMED: Articulation = { front: { x: 174, y: 112 }, back: { x: 146, y: 158 }, frontAngle: -.7, backAngle: -.3, torso: -.1 };
const WINDUP: Articulation = { front: { x: 158, y: 104 }, back: { x: 142, y: 156 }, frontAngle: -1, backAngle: -.3, torso: -.12 };
const RELEASE: Articulation = { front: { x: 252, y: 140 }, back: { x: 132, y: 190 }, frontAngle: 0, backAngle: .2, torso: .06 };
const FOLLOW: Articulation = { front: { x: 238, y: 168 }, back: { x: 151, y: 180 }, frontAngle: .25, backAngle: -.2, torso: .04 };
const SECURED: Articulation = { front: { x: 224, y: 195 }, back: { x: 156, y: 180 }, frontAngle: .1, backAngle: 0, torso: .02 };
const clamp = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function blend(a: Articulation, b: Articulation, amount: number): Articulation {
  const t = smooth(amount);
  return { front: { x: mix(a.front.x, b.front.x, t), y: mix(a.front.y, b.front.y, t) },
    back: { x: mix(a.back.x, b.back.x, t), y: mix(a.back.y, b.back.y, t) },
    frontAngle: mix(a.frontAngle, b.frontAngle, t), backAngle: mix(a.backAngle, b.backAngle, t), torso: mix(a.torso, b.torso, t) };
}

/** Local two-link articulation on the registered shoulder, elbow and wrist.
 * Neither pelvis, root nor the two planted feet is moved by the throw. */
function solveArticulation(pose: Articulation, facing: -1 | 1): HunterRigFrame {
  const input: HunterRigInput = { pose: 'idle', phase: 0, facing: 1,
    jointRotations: { torso: pose.torso, head: -pose.torso } };
  const base = solveHunterRig(input), torsoInverse = invertAffine(base.bones.torso);
  for (const [upper, lower, hand, target, handAngle, bend] of [
    ['armFrontUpper', 'armFrontLower', 'handFront', pose.front, pose.frontAngle, -1],
    ['armBackUpper', 'armBackLower', 'handBack', pose.back, pose.backAngle, 1],
  ] as const) {
    const localTarget = transformPoint(torsoInverse, target);
    const shoulder = base.localMatrices[upper], first = base.localMatrices[lower], second = base.localMatrices[hand];
    const dx = localTarget.x - shoulder.e, dy = localTarget.y - shoulder.f;
    const a = Math.hypot(first.e, first.f), b = Math.hypot(second.e, second.f);
    const distance = Math.max(Math.abs(a - b) + 1e-8, Math.min(a + b - 1e-8, Math.hypot(dx, dy)));
    const elbow = Math.acos(Math.max(-1, Math.min(1, (distance * distance - a * a - b * b) / (2 * a * b)))) * bend;
    const firstAngle = Math.atan2(first.f, first.e), secondAngle = Math.atan2(second.f, second.e);
    const upperAngle = Math.atan2(dy, dx) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow)) - firstAngle;
    const lowerAngle = elbow + firstAngle - secondAngle;
    input.jointRotations![upper] = upperAngle;
    input.jointRotations![lower] = lowerAngle;
    input.jointRotations![hand] = handAngle - pose.torso - upperAngle - lowerAngle;
  }
  return solveHunterRig({ ...input, facing });
}

/** Original campaign choreography on the player's real segmented anatomy.
 * The mesh is an encounter capture tool; no loadout item is created here. */
export function solveHunterNetThrowV7(appearance: HunterAppearance, presentation: EarthDuelNetPresentationV7, facing: -1 | 1 = 1) {
  const p = clamp(presentation.progress), rest = presentation.secured ? SECURED : PREPARE;
  let articulation = presentation.phase === 'armed' ? ARMED : presentation.phase === 'secured' ? SECURED : PREPARE;
  if (presentation.active) {
    if (presentation.event === 'arming') articulation = blend(PREPARE, ARMED, p);
    else if (presentation.event === 'recover') articulation = blend(ARMED, rest, p);
    else if (presentation.event === 'throw') articulation = p < .18 ? blend(ARMED, WINDUP, p / .18)
      : p < .44 ? blend(WINDUP, RELEASE, (p - .18) / .26)
      : p < .72 ? blend(RELEASE, FOLLOW, (p - .44) / .28) : blend(FOLLOW, rest, (p - .72) / .28);
  }
  const frame = solveArticulation(articulation, facing);
  const renderedFrame = retargetUserHunterRigFrame(appearance, frame);
  const releaseFrame = retargetUserHunterRigFrame(appearance, solveArticulation(RELEASE, facing));
  const throwing = presentation.active && presentation.event === 'throw';
  const released = throwing && p >= .44;
  const grippingHands: Hands[] = presentation.secured && !presentation.active ? ['handFront']
    : released && p < .78 ? ['handBack'] : ['handFront', 'handBack'];
  const handAssets = mountedGripHandSelections(appearance);
  const gripOffset = (bone: Hands, closed: boolean) => closed
    ? handAssets.find(hand => hand.bone === bone)?.asset.contactOffset ?? { x: 6, y: 13 } : { x: 6, y: 13 };
  return { frame, renderedFrame,
    handGrip: transformPoint(renderedFrame.bones.handFront, gripOffset('handFront', grippingHands.includes('handFront'))),
    rearGrip: transformPoint(renderedFrame.bones.handBack, gripOffset('handBack', grippingHands.includes('handBack'))),
    releaseGrip: transformPoint(releaseFrame.bones.handFront, gripOffset('handFront', true)),
    handAngle: Math.atan2(renderedFrame.bones.handFront.b, renderedFrame.bones.handFront.a),
    grippingHands: grippingHands as readonly Extract<HunterRigBoneId, Hands>[],
    heldMesh: (!presentation.secured || throwing) && !released,
    flightProgress: released ? clamp((p - .44) / .28) : 0,
    flightVisible: released && p < .8,
    flightOpacity: p <= .72 ? 1 : 1 - clamp((p - .72) / .08),
    showTargetNet: !throwing || p >= .72,
  };
}

export function projectHunterNetPointV7(point: RigPoint, geometry: {
  x: number; y: number; size: number; morphology: { widthScale: number; heightScale: number };
}): RigPoint {
  return { x: geometry.x + point.x * geometry.size / 256 * geometry.morphology.widthScale,
    y: geometry.y + point.y * geometry.size / 256 * geometry.morphology.heightScale };
}

export function hunterNetFlightV7(from: RigPoint, target: { x: number; bottom: number; width: number; height: number }, progress: number) {
  const t = clamp(progress), travel = smooth(t);
  return { x: mix(from.x, target.x, travel), y: mix(from.y, target.bottom - target.height / 2, travel) - Math.sin(Math.PI * t) * 23,
    width: mix(9, target.width, smooth(t)), height: mix(12, target.height, smooth(t)), angle: mix(-24, 0, t) };
}
