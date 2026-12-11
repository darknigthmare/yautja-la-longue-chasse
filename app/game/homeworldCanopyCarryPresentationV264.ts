/** Body-specific dorsal registration for the existing native-size compact Canopy.
 * Only an explicitly V264 departure opts in. V262/V263 poses and pixels stay intact. */
import { drawCanopyCarriedV262, solveCanopyCarryPoseV262, canopyCarryFootFrameV262,
  canopyBackMatrixV262, CANOPY_CARRY_REGISTRATION_V262, type CanopyCarryMotionV262 } from './homeworldCanopyCarryPresentationV262';
import { canopyCarryCompactProgressV263 } from './homeworldCanopyCarryPresentationV263';
import { CANOPY_COMPACT_RIG_V263, canopyCompactImageV263, canopyCompactSourcesReadyV263 } from './canopyCompactRigV263';
import { drawTraversalAvatarV246, traversalInspectionAppearanceV260, type TraversalPlayerVisualV246 } from './homeworldTraversalAvatarV246';
import { mountedHunterContactOffsets } from './hunterMountedPose';
import { hunterWorldMorphologyV1 } from './hunterWorldMorphologyV1';
import { invertAffine, multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type RigPoint } from './hunterRig';
import type { CanopyCarryStateV262 } from './systems/homeworldCanopyCarryModelV262';

/** V263's measured alpha envelope [374,490,766,996], conservatively padded for
 * the raster fringe. This is a flat source-space bound, never a collision volume. */
export const CANOPY_CARRY_FIT_V264 = Object.freeze({ sourceBounds: [368, 480, 772, 1002] as const,
  minimumClearance: 4, calibrationMargin: .5, sourceSha256: CANOPY_COMPACT_RIG_V263.sourceSha256 });
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const bounds = CANOPY_CARRY_FIT_V264.sourceBounds;
const corners = [{ x: bounds[0], y: bounds[1] }, { x: bounds[2], y: bounds[1] },
  { x: bounds[2], y: bounds[3] }, { x: bounds[0], y: bounds[3] }];
export function canopyCompactBottomV264(matrix: AffineMatrix): number {
  return Math.max(...corners.map(p => transformPoint(matrix, p).y));
}

const registrations = new Map<string, number>();
/** A fixed attachment in torso coordinates, calibrated once per anatomical bind.
 * It cannot slide with the gait, alter the source scale or stretch a hunter limb.
 * Locomotion extrema use the production solver, including both facing directions. */
export function canopyDorsalLiftV264(visual: TraversalPlayerVisualV246): number {
  const morphology = hunterWorldMorphologyV1(visual.appearance);
  const key = JSON.stringify([morphology, visual.appearance.userVariant?.variantId ?? null]);
  const cached = registrations.get(key); if (cached !== undefined) return cached;
  let lift = 0;
  for (const heading of [0, Math.PI]) for (const speed of [0, 120, 300]) for (const phase of [0, .25, .5, .75]) {
    const frame = canopyCarryFootFrameV262(visual, { x: 0, y: 0, heading, speed,
      distance: phase * 95, tick: phase * 240, zoom: 1 });
    const bottom = canopyCompactBottomV264(canopyBackMatrixV262(frame, 1));
    const up = frame.bones.torso.d;
    if (up > 1e-6) lift = Math.max(lift,
      (bottom + CANOPY_CARRY_FIT_V264.minimumClearance + CANOPY_CARRY_FIT_V264.calibrationMargin) / up);
  }
  if (registrations.size >= 32) registrations.delete(registrations.keys().next().value!);
  registrations.set(key, lift); return lift;
}

/** Solve the two native arm chains by rotation, including each real hand contact.
 * Unreachable targets remain measurable; no bone length or source part is changed. */
function fitHand(frame: HunterRigFrame, side: 'Front' | 'Back', target: RigPoint, contact: RigPoint, reach: number): number {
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
  if (Math.abs(solvedRadius - desiredRadius) > 1e-8 && targetRadius * contactLength > 1e-8) {
    const opening = Math.acos(clamp((targetRadius * targetRadius + contactLength * contactLength - solvedRadius * solvedRadius)
      / (2 * targetRadius * contactLength), -1, 1));
    const direction = Math.atan2(localTarget.y - shoulder.f, localTarget.x - shoulder.e) - Math.atan2(contact.y, contact.x);
    const turns = [direction + opening, direction - opening].map(angle => Math.atan2(Math.sin(angle - handAngle), Math.cos(angle - handAngle)));
    handAngle += turns.sort((a, b) => Math.abs(a) - Math.abs(b))[0];
  }
  const wrist = wristAt(handAngle), dx = wrist.x - shoulder.e, dy = wrist.y - shoulder.f;
  const radius = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + .001, l1 + l2 - .001);
  const direction = Math.atan2(dy, dx), bend = side === 'Front' ? 1 : -1;
  const firstAngle = direction - bend * Math.acos(clamp((l1 * l1 + radius * radius - l2 * l2) / (2 * l1 * radius), -1, 1));
  const elbow = { x: shoulder.e + Math.cos(firstAngle) * l1, y: shoulder.f + Math.sin(firstAngle) * l1 };
  const end = { x: shoulder.e + Math.cos(direction) * radius, y: shoulder.f + Math.sin(direction) * radius };
  const upperAngle = firstAngle - Math.atan2(first.f, first.e);
  const lowerAngle = Math.atan2(end.y - elbow.y, end.x - elbow.x) - Math.atan2(second.f, second.e) - upperAngle;
  for (const [bone, angle] of [[upper, upperAngle], [lower, lowerAngle], [hand, handAngle - upperAngle - lowerAngle]] as const) {
    frame.localMatrices[bone] = { ...frame.localMatrices[bone], a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle) };
  }
  frame.bones[upper] = multiplyAffine(parent, frame.localMatrices[upper]);
  frame.bones[lower] = multiplyAffine(frame.bones[upper], frame.localMatrices[lower]);
  frame.bones[hand] = multiplyAffine(frame.bones[lower], frame.localMatrices[hand]);
  const actual = transformPoint(frame.bones[hand], contact);
  return Math.hypot(actual.x - target.x, actual.y - target.y);
}

export function solveCanopyCarryPoseV264(visual: TraversalPlayerVisualV246, motion: CanopyCarryMotionV262,
  carry: CanopyCarryStateV262, groundPoint: RigPoint) {
  const prior = solveCanopyCarryPoseV262(visual, motion, carry, groundPoint), frame = prior.frame;
  const lift = canopyDorsalLiftV264(visual), effective = motion.reducedMotion ? 1 : prior.phase;
  const t = smooth((effective - .2) / .6);
  const amount = carry.gesture ? carry.gesture.kind === 'lift' ? t : 1 - t : 1;
  const shift = { x: -frame.bones.torso.c * lift * amount, y: -frame.bones.torso.d * lift * amount };
  const matrix = { ...prior.matrix, e: prior.matrix.e + shift.x, f: prior.matrix.f + shift.y };
  const contacts = CANOPY_CARRY_REGISTRATION_V262.sourceGrips.map(([x, y]) => transformPoint(matrix, { x, y }));
  let contactError = prior.contactError;
  if (lift > 0 && prior.reach > 0) {
    const gesture = carry.gesture!, approach = gesture.approachFrom, weight = 1 - smooth(effective / .2);
    const actor = approach ? { ...motion,
      x: motion.x + (approach.x - gesture.ground.x - CANOPY_CARRY_REGISTRATION_V262.pickupOffsetWorld[0]
        * (Math.cos(gesture.ground.heading) >= 0 ? 1 : -1)) * motion.zoom * weight,
      y: motion.y + (approach.y - gesture.ground.y - CANOPY_CARRY_REGISTRATION_V262.pickupOffsetWorld[1]) * motion.zoom * .8 * weight,
      ...(weight > 0 && weight < 1 ? { speed: 20, distance: effective / .2 * 45 } : {}) } : motion;
    const natural = canopyCarryFootFrameV262(visual, actor, Math.sin(effective * Math.PI));
    const appearance = visual.inspectionHideEquipmentV260 ? traversalInspectionAppearanceV260(visual.appearance) : visual.appearance;
    const offsets = mountedHunterContactOffsets(appearance, prior.reach > .95), errors = [];
    for (const [i, side] of (['Front', 'Back'] as const).entries()) {
      const hand = `hand${side}` as const;
      for (const bone of [`arm${side}Upper`, `arm${side}Lower`, hand] as const) {
        frame.localMatrices[bone] = { ...natural.localMatrices[bone] }; frame.bones[bone] = { ...natural.bones[bone] };
      }
      const start = transformPoint(frame.bones[hand], offsets[hand]);
      errors.push(fitHand(frame, side, { x: start.x + (contacts[i].x - start.x) * prior.reach,
        y: start.y + (contacts[i].y - start.y) * prior.reach }, offsets[hand], prior.reach));
    }
    contactError = Math.max(...errors);
  }
  return { ...prior, frame, matrix, contacts, contactError, dorsalLift: lift,
    dorsalShift: shift, compactGroundClearance: (motion.y - canopyCompactBottomV264(matrix)) / motion.zoom };
}

export function drawCanopyCarriedV264(g: CanvasRenderingContext2D, visual: TraversalPlayerVisualV246,
  motion: CanopyCarryMotionV262, carry: CanopyCarryStateV262, groundPoint: RigPoint,
  image: HTMLImageElement | null, auxiliary: HTMLImageElement | null) {
  const fallback = () => ({ ...drawCanopyCarriedV262(g, visual, motion, carry, groundPoint, image),
    compact: false, compactProgress: 0, auxiliaryReady: false, carryPresentationVersion: 262, dorsalLift: 0,
    compactGroundClearance: null as number | null });
  if (!canopyCompactSourcesReadyV263(image, auxiliary)) return fallback();
  const pose = solveCanopyCarryPoseV264(visual, motion, carry, groundPoint);
  const progress = canopyCarryCompactProgressV263(carry, pose.phase, motion.reducedMotion);
  const source = canopyCompactImageV263(g.canvas, image!, auxiliary!, progress, CANOPY_CARRY_REGISTRATION_V262.worldWidth * motion.zoom);
  if (!source) return fallback();
  const m = pose.matrix; g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  g.drawImage(source, 0, 0, CANOPY_COMPACT_RIG_V263.sourceSize[0], CANOPY_COMPACT_RIG_V263.sourceSize[1]); g.restore();
  if (!carry.gesture || pose.phase > .7 && carry.gesture.kind === 'lift' || pose.phase < .3 && carry.gesture.kind === 'place') {
    g.save(); g.strokeStyle = '#8f6242'; g.lineWidth = 2.4 * motion.zoom;
    const targets = [pose.frame.bones.armBackUpper, pose.frame.bones.pelvis];
    for (let i = 0; i < targets.length; i++) { g.beginPath(); g.moveTo(pose.contacts[i].x, pose.contacts[i].y);
      g.lineTo(targets[i].e, targets[i].f); g.stroke(); } g.restore();
  }
  return { ...drawTraversalAvatarV246(g, visual, pose.frame, pose.reach > .95), sourceReady: true,
    phase: pose.phase, contactError: pose.contactError, compact: true, compactProgress: progress, auxiliaryReady: true,
    carryPresentationVersion: 264, dorsalLift: pose.dorsalLift,
    compactGroundClearance: progress === 1 && !carry.gesture ? pose.compactGroundClearance : null };
}
