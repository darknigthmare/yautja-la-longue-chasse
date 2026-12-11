/** Existing, bulky Canopy harness carried against the chosen anatomy. No new art,
 * compact pack, hidden reverse surface or flight model is introduced here. */
import spec from './data/canopyCarryV262.json';
import { solveHunterRig, multiplyAffine, invertAffine, transformPoint,
  type HunterRigFrame, type AffineMatrix, type RigPoint } from './hunterRig';
import { retargetUserHunterRigFrame } from './userHunterVariants';
import { hunterWorldMorphologyV1 } from './hunterWorldMorphologyV1';
import { mountedHunterContactOffsets } from './hunterMountedPose';
import { drawTraversalAvatarV246, traversalInspectionAppearanceV260, type TraversalPlayerVisualV246 } from './homeworldTraversalAvatarV246';
import { canopyWingSourceReadyV261 } from './canopyWingRigV261';
import { canopyWingImageV262 } from './canopyWingRasterV262';
import { CANOPY_CARRY_GESTURE_TICKS_V262, type CanopyCarryStateV262 } from './systems/homeworldCanopyCarryModelV262';

export const CANOPY_CARRY_REGISTRATION_V262 = spec;
export interface CanopyCarryMotionV262 {
  x: number; y: number; heading: number; speed: number; distance: number;
  tick: number; zoom: number; reducedMotion?: boolean;
}
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a: RigPoint, b: RigPoint, t: number): RigPoint => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Same on-foot registration, including the independent body width and selected
 * modular bind. The source vehicle below never inherits this anatomical scale. */
export function canopyCarryFootFrameV262(visual: TraversalPlayerVisualV246, motion: CanopyCarryMotionV262,
  gestureAmount = 0): HunterRigFrame {
  const { x, y, heading, speed, distance, tick, zoom, reducedMotion } = motion;
  const appearance = visual.inspectionHideEquipmentV260 ? traversalInspectionAppearanceV260(visual.appearance) : visual.appearance;
  const morph = hunterWorldMorphologyV1(appearance), moving = Math.abs(speed) > 5;
  const frame = retargetUserHunterRigFrame(appearance, solveHunterRig({
    pose: moving && !reducedMotion ? Math.abs(speed) > 145 ? 'run' : 'walk' : 'idle',
    facing: Math.cos(heading) >= 0 ? 1 : -1,
    phase: reducedMotion ? 0 : moving ? distance / 95 % 1 : tick / 240 % 1,
    speed: reducedMotion ? 0 : speed, scale: 68 / 346 * zoom * morph.heightScale,
    worldX: x - 128, worldY: y - 366,
    jointRotations: { torso: -.1 * gestureAmount, head: .065 * gestureAmount },
  }));
  const ratio = morph.widthScale / morph.heightScale;
  const width: AffineMatrix = { a: ratio, b: 0, c: 0, d: 1, e: x * (1 - ratio), f: 0 };
  frame.localMatrices.root = multiplyAffine(width, frame.localMatrices.root);
  for (const id of Object.keys(frame.bones) as (keyof HunterRigFrame['bones'])[]) frame.bones[id] = multiplyAffine(width, frame.bones[id]);
  for (const key of Object.keys(frame.anchors) as (keyof HunterRigFrame['anchors'])[]) frame.anchors[key] = transformPoint(width, frame.anchors[key]);
  return frame;
}
/** Native source size and uniform world scale are conserved for every body. */
export function canopyBackMatrixV262(frame: HunterRigFrame, zoom: number): AffineMatrix {
  const rear = frame.localMatrices.armBackUpper;
  const attachment = transformPoint(frame.bones.torso, {
    x: rear.e + spec.backOffsetFromRearShoulder[0], y: rear.f + spec.backOffsetFromRearShoulder[1],
  });
  const torso = frame.bones.torso, length = Math.hypot(torso.a, torso.b) || 1;
  const x = torso.a / length, y = torso.b / length, scale = spec.worldWidth / spec.sourceSize[0] * zoom;
  const a = -x * scale, b = -y * scale, c = -y * frame.facing * scale, d = x * frame.facing * scale;
  return { a, b, c, d, e: attachment.x - a * spec.backPivot[0] - c * spec.backPivot[1],
    f: attachment.y - b * spec.backPivot[0] - d * spec.backPivot[1] };
}
export function canopyGroundMatrixV262(point: RigPoint, heading: number, zoom: number): AffineMatrix {
  const scale = spec.worldWidth / spec.sourceSize[0] * zoom, flip = Math.cos(heading) >= 0 ? -1 : 1;
  return { a: scale * flip, b: 0, c: 0, d: scale,
    e: point.x - spec.sourceSize[0] * .5 * scale * flip,
    f: point.y - spec.sourceSize[1] * .94 * scale };
}
function moveHarness(from: AffineMatrix, to: AffineMatrix, amount: number, lift: number): AffineMatrix {
  const pivot = { x: spec.backPivot[0], y: spec.backPivot[1] };
  const point = mix(transformPoint(from, pivot), transformPoint(to, pivot), amount);
  point.y -= Math.sin(amount * Math.PI) * lift;
  const firstAngle = Math.atan2(from.b, from.a), lastAngle = Math.atan2(to.b, to.a);
  const angle = firstAngle + Math.atan2(Math.sin(lastAngle - firstAngle), Math.cos(lastAngle - firstAngle)) * amount;
  const scale = Math.hypot(from.a, from.b), parity = Math.sign(from.a * from.d - from.b * from.c);
  const a = Math.cos(angle) * scale, b = Math.sin(angle) * scale, c = -Math.sin(angle) * scale * parity, d = Math.cos(angle) * scale * parity;
  return { a, b, c, d, e: point.x - a * pivot.x - c * pivot.y, f: point.y - b * pivot.x - d * pivot.y };
}
/** Arm rotations only, solved in the torso's coordinate system so reflection and
 * body width cannot stretch a limb. Requests beyond reach remain measurable. */
function poseHand(frame: HunterRigFrame, side: 'Front' | 'Back', target: RigPoint, contact: RigPoint, reach: number): number {
  const upper = `arm${side}Upper` as const, lower = `arm${side}Lower` as const, hand = `hand${side}` as const;
  const parent = frame.bones.torso, localTarget = transformPoint(invertAffine(parent), target);
  const shoulder = frame.localMatrices[upper], first = frame.localMatrices[lower], second = frame.localMatrices[hand];
  const natural = multiplyAffine(invertAffine(parent), frame.bones[hand]);
  let handAngle = Math.atan2(natural.b, natural.a) * (1 - reach);
  const l1 = Math.hypot(first.e, first.f), l2 = Math.hypot(second.e, second.f);
  const contactLength = Math.hypot(contact.x, contact.y), targetRadius = Math.hypot(localTarget.x - shoulder.e, localTarget.y - shoulder.f);
  const wristAt = (angle: number): RigPoint => ({ x: localTarget.x - Math.cos(angle) * contact.x + Math.sin(angle) * contact.y,
    y: localTarget.y - Math.sin(angle) * contact.x - Math.cos(angle) * contact.y });
  const desired = wristAt(handAngle), desiredRadius = Math.hypot(desired.x - shoulder.e, desired.y - shoulder.f);
  const solvedRadius = clamp(desiredRadius, Math.abs(l1 - l2) + .001, l1 + l2 - .001);
  // The actual hand has length too. Rotate its existing contact offset when the
  // default wrist direction is beyond reach; no segment length is changed.
  if (Math.abs(solvedRadius - desiredRadius) > 1e-8 && targetRadius * contactLength > 1e-8) {
    const opening = Math.acos(clamp((targetRadius * targetRadius + contactLength * contactLength - solvedRadius * solvedRadius)
      / (2 * targetRadius * contactLength), -1, 1));
    const direction = Math.atan2(localTarget.y - shoulder.f, localTarget.x - shoulder.e) - Math.atan2(contact.y, contact.x);
    const turns = [direction + opening, direction - opening].map(angle => Math.atan2(Math.sin(angle - handAngle), Math.cos(angle - handAngle)));
    handAngle += turns.sort((a, b) => Math.abs(a) - Math.abs(b))[0];
  }
  const wrist = wristAt(handAngle);
  const dx = wrist.x - shoulder.e, dy = wrist.y - shoulder.f;
  const radius = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .001, l1 + l2 - .001);
  const direction = Math.atan2(dy, dx), bend = side === 'Front' ? 1 : -1;
  const firstAngle = direction - bend * Math.acos(clamp((l1 * l1 + radius * radius - l2 * l2) / (2 * l1 * radius), -1, 1));
  const elbow = { x: shoulder.e + Math.cos(firstAngle) * l1, y: shoulder.f + Math.sin(firstAngle) * l1 };
  const end = { x: shoulder.e + Math.cos(direction) * radius, y: shoulder.f + Math.sin(direction) * radius };
  const upperAngle = firstAngle - Math.atan2(first.f, first.e);
  const lowerAngle = Math.atan2(end.y - elbow.y, end.x - elbow.x) - Math.atan2(second.f, second.e) - upperAngle;
  for (const [bone, angle] of [[upper, upperAngle], [lower, lowerAngle], [hand, handAngle - upperAngle - lowerAngle]] as const) {
    const matrix = frame.localMatrices[bone]; frame.localMatrices[bone] = { ...matrix,
      a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle) };
  }
  frame.bones[upper] = multiplyAffine(parent, frame.localMatrices[upper]);
  frame.bones[lower] = multiplyAffine(frame.bones[upper], frame.localMatrices[lower]);
  frame.bones[hand] = multiplyAffine(frame.bones[lower], frame.localMatrices[hand]);
  const actual = transformPoint(frame.bones[hand], contact);
  return Math.hypot(actual.x - target.x, actual.y - target.y);
}
export function solveCanopyCarryPoseV262(visual: TraversalPlayerVisualV246, motion: CanopyCarryMotionV262,
  carry: CanopyCarryStateV262, groundPoint: RigPoint) {
  const gesture = carry.gesture;
  const phase = gesture ? clamp((motion.tick - gesture.startTick) / CANOPY_CARRY_GESTURE_TICKS_V262) : 1;
  const effective = motion.reducedMotion ? 1 : phase;
  const reach = gesture && !motion.reducedMotion ? smooth(effective / .2) * (1 - smooth((effective - .8) / .2)) : 0;
  const approach = gesture?.approachFrom, approachWeight = 1 - smooth(effective / .2);
  const actor = approach && gesture ? { ...motion,
    x: motion.x + (approach.x - gesture.ground.x - spec.pickupOffsetWorld[0] * (Math.cos(gesture.ground.heading) >= 0 ? 1 : -1)) * motion.zoom * approachWeight,
    y: motion.y + (approach.y - gesture.ground.y - spec.pickupOffsetWorld[1]) * motion.zoom * .8 * approachWeight,
    ...(approachWeight > 0 && approachWeight < 1 ? { speed: 20, distance: effective / .2 * 45 } : {}) } : motion;
  const frame = canopyCarryFootFrameV262(visual, actor, gesture ? Math.sin(effective * Math.PI) : 0);
  const back = canopyBackMatrixV262(frame, motion.zoom);
  const ground = canopyGroundMatrixV262(groundPoint, gesture?.ground.heading ?? motion.heading, motion.zoom);
  const motionAmount = smooth((effective - .2) / .6);
  const matrix = gesture ? moveHarness(ground, back, gesture.kind === 'lift' ? motionAmount : 1 - motionAmount, 8 * motion.zoom) : back;
  const offsets = mountedHunterContactOffsets(visual.inspectionHideEquipmentV260 ? traversalInspectionAppearanceV260(visual.appearance) : visual.appearance, reach > .95);
  const errors = [0, 0];
  const contacts = spec.sourceGrips.map(([x, y]) => transformPoint(matrix, { x, y }));
  if (reach > 0) for (const [index, side] of (['Front', 'Back'] as const).entries()) {
    const hand = `hand${side}` as const, start = transformPoint(frame.bones[hand], offsets[hand]);
    errors[index] = poseHand(frame, side, mix(start, contacts[index], reach), offsets[hand], reach);
  }
  return { frame, matrix, contacts, phase, reach, contactError: Math.max(...errors), sourceScale: spec.worldWidth / spec.sourceSize[0] * motion.zoom };
}
export function drawCanopyCarriedV262(g: CanvasRenderingContext2D, visual: TraversalPlayerVisualV246,
  motion: CanopyCarryMotionV262, carry: CanopyCarryStateV262, groundPoint: RigPoint,
  image: HTMLImageElement | null) {
  const pose = solveCanopyCarryPoseV262(visual, motion, carry, groundPoint);
  const sourceReady = canopyWingSourceReadyV261(image), m = pose.matrix;
  if (sourceReady) {
    const source = canopyWingImageV262(g.canvas, image!, 0, spec.worldWidth * motion.zoom);
    g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    g.drawImage(source, 0, 0, spec.sourceSize[0], spec.sourceSize[1]); g.restore();
  } else {
    const anchor = transformPoint(m, { x: spec.backPivot[0], y: spec.backPivot[1] });
    g.save(); g.strokeStyle = '#d7bd84'; g.lineWidth = 2 * motion.zoom; g.setLineDash([4 * motion.zoom, 3 * motion.zoom]);
    g.strokeRect(anchor.x - 12 * motion.zoom, anchor.y - 20 * motion.zoom, 24 * motion.zoom, 35 * motion.zoom);
    g.setLineDash([]); g.fillStyle = '#ead7ab'; g.font = `${11 * motion.zoom}px sans-serif`;
    g.fillText('Canopy · image indisponible', anchor.x - 58 * motion.zoom, anchor.y - 25 * motion.zoom); g.restore();
  }
  // Visible presentation ties join the original harness to the actual rear
  // shoulder and pelvis; the saved dorsal equipment is never removed or moved.
  if (!carry.gesture || pose.phase > .7 && carry.gesture.kind === 'lift' || pose.phase < .3 && carry.gesture.kind === 'place') {
    g.save(); g.strokeStyle = '#8f6242'; g.lineWidth = 2.4 * motion.zoom;
    const targets = [pose.frame.bones.armBackUpper, pose.frame.bones.pelvis];
    for (let i = 0; i < targets.length; i++) { g.beginPath(); g.moveTo(pose.contacts[i].x, pose.contacts[i].y);
      g.lineTo(targets[i].e, targets[i].f); g.stroke(); }
    g.restore();
  }
  const result = drawTraversalAvatarV246(g, visual, pose.frame, pose.reach > .95);
  return { ...result, sourceReady, phase: pose.phase, contactError: pose.contactError };
}
