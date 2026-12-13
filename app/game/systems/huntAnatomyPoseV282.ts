import {
  invertAffine, solveHunterRig, transformPoint,
  type HunterRigBoneId, type HunterRigFrame, type HunterRigInput, type RigPoint,
} from '../hunterRig.ts';

export type HuntAnatomyRetargetV282 = (frame: HunterRigFrame) => HunterRigFrame;
export type HuntTrophyShapeV282 = 'small' | 'elongated' | 'head' | 'heavy';
const BODY_BONES = ['pelvis', 'torso', 'head', 'armFrontUpper', 'armFrontLower', 'handFront',
  'armBackUpper', 'armBackLower', 'handBack', 'legFrontUpper', 'legFrontLower', 'footFront',
  'legBackUpper', 'legBackLower', 'footBack'] as const;
export type HuntPoseBoneV282 = typeof BODY_BONES[number];
/** Local rotations and canonical root offsets survive serialization without
 * serializing a render frame or applying a loaded anatomy's bind map twice. */
export interface HuntAnatomyPoseV282 {
  rootOffset: RigPoint;
  joints: Partial<Record<HuntPoseBoneV282, number>>;
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const huntSmoothV282 = (n: number) => { const t = clamp(n, 0, 1); return t * t * (3 - 2 * t); };
export const huntMixV282 = (a: number, b: number, t: number) => a + (b - a) * t;
const angle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export const huntMixAngleV282 = (a: number, b: number, t: number) => a + angle(b - a) * t;
const at = (frame: HunterRigFrame, bone: HunterRigBoneId) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
const local = (frame: HunterRigFrame, bone: HunterRigBoneId) => ({ x: frame.localMatrices[bone].e, y: frame.localMatrices[bone].f });

export function huntStillRigInputV282(input: HunterRigInput): HunterRigInput {
  return { ...input, pose: 'idle', phase: 0, speed: 0, verticalVelocity: 0,
    aimAngle: undefined, handAimAngle: undefined, wristAimAngle: undefined, recoil: 0,
    extractionProgress: 0, rootOffset: undefined, rootRotation: 0, jointRotations: undefined };
}

export function captureHuntAnatomyPoseV282(input: HunterRigInput, frame: HunterRigFrame,
  retarget: HuntAnatomyRetargetV282 = frame => frame,
): HuntAnatomyPoseV282 {
  const standing = retarget(solveHunterRig(huntStillRigInputV282({ ...input, facing: frame.facing })));
  const relativeRoot = transformPoint(invertAffine(standing.bones.root), at(frame, 'root'));
  const joints: HuntAnatomyPoseV282['joints'] = {};
  for (const bone of BODY_BONES) joints[bone] = angle(Math.atan2(frame.localMatrices[bone].b,
    frame.localMatrices[bone].a) - Math.atan2(standing.localMatrices[bone].b, standing.localMatrices[bone].a));
  return { rootOffset: relativeRoot, joints };
}

export function normalizeHuntAnatomyPoseV282(value: unknown): HuntAnatomyPoseV282 | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<HuntAnatomyPoseV282>;
  if (!raw.rootOffset || !raw.joints || typeof raw.joints !== 'object' ||
    ![raw.rootOffset.x, raw.rootOffset.y].every(n => Number.isFinite(n) && Math.abs(n) <= 240)) return null;
  const joints: HuntAnatomyPoseV282['joints'] = {};
  for (const bone of BODY_BONES) {
    const n = raw.joints[bone];
    if (n !== undefined && (!Number.isFinite(n) || Math.abs(n) > Math.PI * 4)) return null;
    if (n !== undefined) joints[bone] = angle(n);
  }
  return { rootOffset: { x: raw.rootOffset.x, y: raw.rootOffset.y }, joints };
}

export function mixHuntAnatomyPoseV282(a: HuntAnatomyPoseV282, b: HuntAnatomyPoseV282, t: number): HuntAnatomyPoseV282 {
  const joints: HuntAnatomyPoseV282['joints'] = {};
  for (const bone of BODY_BONES) joints[bone] = huntMixAngleV282(a.joints[bone] ?? 0, b.joints[bone] ?? 0, t);
  return { rootOffset: { x: huntMixV282(a.rootOffset.x, b.rootOffset.x, t),
    y: huntMixV282(a.rootOffset.y, b.rootOffset.y, t) }, joints };
}

function twoBone(target: RigPoint, first: RigPoint, second: RigPoint, bend: -1 | 1) {
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x, second.y);
  const radius = clamp(Math.hypot(target.x, target.y), Math.abs(a - b) + 1e-9, a + b);
  const elbow = Math.acos(clamp((radius * radius - a * a - b * b) / (2 * a * b), -1, 1)) * bend;
  const firstAngle = Math.atan2(first.y, first.x), secondAngle = Math.atan2(second.y, second.x);
  return { upper: Math.atan2(target.y, target.x) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow)) - firstAngle,
    lower: elbow + firstAngle - secondAngle };
}

/** Soles stay at the selected anatomy's original pivots. Root offsets are
 * authored knee bends; no segment, bind translation or image is stretched. */
export function solveHuntPlantedPoseV282(input: HunterRigInput, pose: HuntAnatomyPoseV282,
  retarget: HuntAnatomyRetargetV282 = frame => frame,
): HunterRigFrame {
  const base = huntStillRigInputV282(input), standing = retarget(solveHunterRig(base));
  const joints: NonNullable<HunterRigInput['jointRotations']> = { ...pose.joints };
  const posed = { ...base, rootOffset: { ...pose.rootOffset }, jointRotations: joints };
  const body = retarget(solveHunterRig(posed)), inverse = invertAffine(body.bones.pelvis);
  for (const [upper, lower, foot, defaultBend] of [
    ['legFrontUpper', 'legFrontLower', 'footFront', 1],
    ['legBackUpper', 'legBackLower', 'footBack', -1],
  ] as const) {
    const hip = local(standing, upper), target = transformPoint(inverse, at(standing, foot));
    const first = local(standing, lower), second = local(standing, foot);
    // Loaded anatomies can place the shin on the other side of the hip/sole
    // line. Keep that native knee branch throughout the planted motion so a
    // zero offset returns to its exact standing joints, not a mirrored knee.
    const nativeBend = first.x * second.y - first.y * second.x;
    const bend = Math.abs(nativeBend) > 1e-9 ? nativeBend < 0 ? -1 : 1 : defaultBend;
    const solved = twoBone({ x: target.x - hip.x, y: target.y - hip.y }, first, second, bend);
    joints[upper] = solved.upper; joints[lower] = solved.lower;
    joints[foot] = -(joints.pelvis ?? 0) - solved.upper - solved.lower;
  }
  return retarget(solveHunterRig(posed));
}

export function huntArmTargetV282(frame: HunterRigFrame, hand: 'front' | 'back', direction: number,
  reachFraction: number, gripOffset: RigPoint = { x: 6, y: 13 },
): RigPoint {
  const upper = hand === 'front' ? 'armFrontUpper' : 'armBackUpper';
  const lower = hand === 'front' ? 'armFrontLower' : 'armBackLower';
  const palm = hand === 'front' ? 'handFront' : 'handBack';
  const first = local(frame, lower), second = local(frame, palm), shoulder = local(frame, upper);
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x + gripOffset.x, second.y + gripOffset.y);
  const radius = clamp((a + b) * reachFraction, Math.abs(a - b) + 1, (a + b) * .96);
  return transformPoint(frame.bones.torso, { x: shoulder.x + Math.cos(direction) * radius,
    y: shoulder.y + Math.sin(direction) * radius });
}

/** For detached objects only: author a target in the true arm's annulus.
 * Source cuts never use this function, so a failed incision stays a failure. */
export function reachableHuntHandTargetV282(frame: HunterRigFrame, target: RigPoint,
  hand: 'front' | 'back' = 'front', gripOffset: RigPoint = { x: 6, y: 13 },
): RigPoint {
  const upper = hand === 'front' ? 'armFrontUpper' : 'armBackUpper';
  const lower = hand === 'front' ? 'armFrontLower' : 'armBackLower';
  const palm = hand === 'front' ? 'handFront' : 'handBack';
  const point = transformPoint(invertAffine(frame.bones.torso), target), shoulder = local(frame, upper);
  const first = local(frame, lower), second = local(frame, palm);
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x + gripOffset.x, second.y + gripOffset.y);
  const dx = point.x - shoulder.x, dy = point.y - shoulder.y, distance = Math.hypot(dx, dy);
  // Match the exact IK bounds. Adding a safety inset here would suddenly bend
  // a fully extended release elbow, even though its hand had barely moved.
  const radius = clamp(distance, Math.abs(a - b) + 1e-9, a + b);
  return transformPoint(frame.bones.torso, { x: shoulder.x + (distance ? dx / distance : 0) * radius,
    y: shoulder.y + (distance ? dy / distance : 1) * radius });
}

/** A heavy attachment must fit both real arm annuli. Moving only the rear
 * hand toward an unreachable point would merely pretend to support it. The
 * finite candidate set contains the nearest admissible point on either ring
 * and their intersections, so both hands agree on one object placement. */
export function huntSupportedTrophyTargetsV282(frame: HunterRigFrame, desired: RigPoint):
  { front: RigPoint; back: RigPoint } | null {
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  const offset = { x: -frame.facing * 12 * scale, y: 16 * scale };
  const ring = (side: 'front' | 'back') => {
    const upper = side === 'front' ? 'armFrontUpper' : 'armBackUpper';
    const lower = side === 'front' ? 'armFrontLower' : 'armBackLower';
    const hand = side === 'front' ? 'handFront' : 'handBack';
    const first = local(frame, lower), second = local(frame, hand), center = at(frame, upper);
    const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x + 6, second.y + 13);
    return { center: side === 'front' ? center : { x: center.x - offset.x, y: center.y - offset.y },
      min: Math.abs(a - b) * scale + 1e-7, max: (a + b) * scale - 1e-7 };
  };
  const a = ring('front'), b = ring('back'), candidates: RigPoint[] = [{ ...desired }];
  for (const circle of [a, b]) for (const radius of [circle.min, circle.max]) {
    const dx = desired.x - circle.center.x, dy = desired.y - circle.center.y, length = Math.hypot(dx, dy);
    candidates.push({ x: circle.center.x + (length ? dx / length : 0) * radius,
      y: circle.center.y + (length ? dy / length : 1) * radius });
  }
  const dx = b.center.x - a.center.x, dy = b.center.y - a.center.y, distance = Math.hypot(dx, dy);
  if (distance > 1e-9) for (const radiusA of [a.min, a.max]) for (const radiusB of [b.min, b.max]) {
    if (distance > radiusA + radiusB || distance < Math.abs(radiusA - radiusB)) continue;
    const along = (radiusA * radiusA - radiusB * radiusB + distance * distance) / (2 * distance);
    const height = Math.sqrt(Math.max(0, radiusA * radiusA - along * along));
    for (const side of [-1, 1]) candidates.push({
      x: a.center.x + along * dx / distance - side * height * dy / distance,
      y: a.center.y + along * dy / distance + side * height * dx / distance,
    });
  }
  const accepted = candidates.filter(point => [a, b].every(circle => {
    const radius = Math.hypot(point.x - circle.center.x, point.y - circle.center.y);
    return radius >= circle.min - 1e-6 && radius <= circle.max + 1e-6;
  }));
  accepted.sort((a, b) => Math.hypot(a.x - desired.x, a.y - desired.y) - Math.hypot(b.x - desired.x, b.y - desired.y));
  const front = accepted[0];
  return front ? { front, back: { x: front.x + offset.x, y: front.y + offset.y } } : null;
}

export function solveHuntHandTargetsV282(input: HunterRigInput, body: HunterRigFrame,
  front: RigPoint, back: { target: RigPoint; weight: number } | null,
  retarget: HuntAnatomyRetargetV282 = frame => frame,
): HunterRigFrame {
  const pose = captureHuntAnatomyPoseV282(input, body, retarget), inverse = invertAffine(body.bones.torso);
  for (const [upper, lower, hand, bend, target, weight, grip] of [
    ['armFrontUpper', 'armFrontLower', 'handFront', -1, front, 1, { x: 6, y: 13 }],
    ['armBackUpper', 'armBackLower', 'handBack', 1, back?.target ?? at(body, 'handBack'), back?.weight ?? 0, { x: 6, y: 13 }],
  ] as const) {
    if (weight <= 0) continue;
    const shoulder = local(body, upper), first = local(body, lower), second = local(body, hand);
    second.x += grip.x; second.y += grip.y;
    const point = transformPoint(inverse, target);
    const solved = twoBone({ x: point.x - shoulder.x, y: point.y - shoulder.y }, first, second, bend);
    pose.joints[upper] = huntMixAngleV282(pose.joints[upper] ?? 0, solved.upper, weight);
    pose.joints[lower] = huntMixAngleV282(pose.joints[lower] ?? 0, solved.lower, weight);
    pose.joints[hand] = 0;
  }
  return retarget(solveHunterRig({ ...huntStillRigInputV282(input), rootOffset: pose.rootOffset, jointRotations: pose.joints }));
}
