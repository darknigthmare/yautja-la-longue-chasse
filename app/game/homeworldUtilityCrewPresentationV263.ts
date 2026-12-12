/** Four authored workers assembled from existing native body cutouts. Source
 * machinery is never redrawn, scaled to a worker, or called canonically valid. */
import registration from './data/homeworldUtilityCrewsV263.json';
import { solveHunterRig, multiplyAffine, invertAffine, transformPoint,
  type HunterRigFrame, type HunterRigBoneId, type AffineMatrix, type RigPoint } from './hunterRig';
import { retargetUserHunterRigFrame } from './userHunterVariants';
import { hunterWorldMorphologyV1 } from './hunterWorldMorphologyV1';
import { mountedHunterContactOffsets } from './hunterMountedPose';
import { drawTraversalAvatarV246, traversalInspectionAppearanceV260,
  type TraversalPlayerVisualV246 } from './homeworldTraversalAvatarV246';
import type { HunterAppearance } from './types';
import type { UtilityCrewIdV263, UtilityWorkStateV263 } from './systems/homeworldUtilityWorkV263';

export const UTILITY_CREW_REGISTRATION_V263 = registration;
export type UtilityCrewStationV263 = typeof registration.utilities[number];
export type UtilityCrewOperatorV263 = UtilityCrewStationV263['operators'][number];
const stationWidthByOperator = new Map(registration.utilities.flatMap(station =>
  station.operators.map(operator => [operator.id, station.worldWidth] as const)));
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const smooth = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a: RigPoint, b: RigPoint, t: number): RigPoint => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export function utilityCrewStationV263(id: UtilityCrewIdV263): UtilityCrewStationV263 {
  return registration.utilities.find(station => station.id === id)!;
}
export function utilityCrewVisualV263(operator: UtilityCrewOperatorV263, inspection = false): TraversalPlayerVisualV246 {
  const appearance: HunterAppearance = {
    presetId: 'custom', bodyMorphId: operator.bodyMorphId as HunterAppearance['bodyMorphId'],
    headStyleId: 'reference', skinId: operator.skinId as HunterAppearance['skinId'], biomaskId: null,
    dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic',
    armorTintId: operator.armorTintId as HunterAppearance['armorTintId'], trophyAdornmentId: 'none',
    laserColorId: 'crimson',
  };
  return { appearance, armorId: 'scout', weaponIds: [], gearIds: [], inspectionHideEquipmentV260: inspection };
}

/** Same rotation-only analytical contact used by the V262 carrying gesture,
 * expressed in the actor's torso space. Bone offsets are never rewritten. */
function aimLimb(frame: HunterRigFrame, kind: 'arm' | 'leg', side: 'Front' | 'Back', target: RigPoint, contact: RigPoint, reach: number): number {
  const upper = `${kind}${side}Upper` as HunterRigBoneId, lower = `${kind}${side}Lower` as HunterRigBoneId;
  const hand = `${kind === 'arm' ? 'hand' : 'foot'}${side}` as HunterRigBoneId;
  const parent = frame.bones[kind === 'arm' ? 'torso' : 'pelvis'], localTarget = transformPoint(invertAffine(parent), target);
  const shoulder = frame.localMatrices[upper], first = frame.localMatrices[lower], second = frame.localMatrices[hand];
  const natural = multiplyAffine(invertAffine(parent), frame.bones[hand]);
  let handAngle = Math.atan2(natural.b, natural.a) * (kind === 'arm' ? 1 - reach : 1);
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
  const direction = Math.atan2(dy, dx), bend = kind === 'leg' || side === 'Front' ? 1 : -1;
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

/** Source-canvas coordinates. The standing feet remain on the same painted
 * platform for the entire gesture; only upper-body joint angles change. */
export function solveUtilityCrewPoseV263(operator: UtilityCrewOperatorV263, visual: TraversalPlayerVisualV246,
  state: UtilityWorkStateV263 | null, operatorIndex: number, reducedMotion = false) {
  const working = !!state && state.stage !== 'complete' && state.stage !== 'idle';
  const progress = working ? clamp(state!.elapsedTicks / state!.durationTicks) : 0;
  const phase = reducedMotion && working ? .48 : progress;
  const delayed = phase - operatorIndex * .045;
  const reach = working ? smooth((delayed - .06) / .14) * (1 - smooth((phase - .72 + operatorIndex * .025) / .20)) : 0;
  // Bend before reaching for a low winch, release before standing. A straight
  // interpolation from an almost extended resting arm would demand stretching.
  const stance = working ? smooth(delayed / .1) * (1 - smooth((phase - .89) / .11)) : 0;
  const appearance = visual.inspectionHideEquipmentV260 ? traversalInspectionAppearanceV260(visual.appearance) : visual.appearance;
  const morph = hunterWorldMorphologyV1(appearance);
  const sourceScale = registration.nativeWorldHeight / 346 / (stationWidthByOperator.get(operator.id)! / registration.sourceDimensions[0]) * morph.heightScale;
  const gesture = reducedMotion ? 0 : Math.sin(phase * Math.PI * 6 + operatorIndex * Math.PI) * .035 * reach;
  const frame = retargetUserHunterRigFrame(appearance, solveHunterRig({ pose: 'idle', phase: 0,
    facing: operator.facing < 0 ? -1 : 1, scale: sourceScale,
    worldX: operator.floor[0] - 128, worldY: operator.floor[1] - 366,
    jointRotations: { torso: operator.lean * stance + gesture, head: -.5 * gesture - .08 * reach },
  }));
  const ratio = morph.widthScale / morph.heightScale;
  const width: AffineMatrix = { a: ratio, b: 0, c: 0, d: 1, e: operator.floor[0] * (1 - ratio), f: 0 };
  frame.localMatrices.root = multiplyAffine(width, frame.localMatrices.root);
  for (const id of Object.keys(frame.bones) as (keyof HunterRigFrame['bones'])[]) frame.bones[id] = multiplyAffine(width, frame.bones[id]);
  for (const key of Object.keys(frame.anchors) as (keyof HunterRigFrame['anchors'])[]) frame.anchors[key] = transformPoint(width, frame.anchors[key]);
  const offsets = mountedHunterContactOffsets(appearance, reach > .95);
  const feet = (['footFront', 'footBack'] as const).map(bone => transformPoint(frame.bones[bone], offsets[bone]));
  const footCorrection = operator.floor[1] - Math.max(...feet.map(point => point.y));
  const ground: AffineMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: footCorrection };
  frame.localMatrices.root = multiplyAffine(ground, frame.localMatrices.root);
  for (const id of Object.keys(frame.bones) as (keyof HunterRigFrame['bones'])[]) frame.bones[id] = multiplyAffine(ground, frame.bones[id]);
  for (const key of Object.keys(frame.anchors) as (keyof HunterRigFrame['anchors'])[]) frame.anchors[key] = transformPoint(ground, frame.anchors[key]);
  const planted = (['footFront', 'footBack'] as const).map(bone => transformPoint(frame.bones[bone], offsets[bone]));
  const lower: AffineMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: operator.crouch * stance };
  frame.localMatrices.root = multiplyAffine(lower, frame.localMatrices.root);
  for (const id of Object.keys(frame.bones) as (keyof HunterRigFrame['bones'])[]) frame.bones[id] = multiplyAffine(lower, frame.bones[id]);
  for (const key of Object.keys(frame.anchors) as (keyof HunterRigFrame['anchors'])[]) frame.anchors[key] = transformPoint(lower, frame.anchors[key]);
  if (stance > 0) for (const [index, side] of (['Front', 'Back'] as const).entries()) {
    const foot = `foot${side}` as const;
    aimLimb(frame, 'leg', side, planted[index], offsets[foot], stance);
  }
  const errors: number[] = [], requests: RigPoint[] = [], contacts: RigPoint[] = [];
  for (const [index, side] of (['Front', 'Back'] as const).entries()) {
    const hand = `hand${side}` as const, start = transformPoint(frame.bones[hand], offsets[hand]);
    const [x, y] = operator.hands[index], requested = mix(start, { x, y }, reach);
    errors.push(reach > 0 ? aimLimb(frame, 'arm', side, requested, offsets[hand], reach) : 0);
    requests.push(requested); contacts.push(transformPoint(frame.bones[hand], offsets[hand]));
  }
  return { frame, sourceScale, reach, stance, progress, contacts, requests, contactError: Math.max(...errors),
    feet: (['footFront', 'footBack'] as const).map(bone => transformPoint(frame.bones[bone], offsets[bone])) };
}

export function utilityCrewImageReadyV263(image: Pick<HTMLImageElement, 'complete' | 'naturalWidth' | 'naturalHeight'> | null): boolean {
  return !!image && image.complete && image.naturalWidth === registration.sourceDimensions[0]
    && image.naturalHeight === registration.sourceDimensions[1];
}
/** Caller owns image lifecycle and canvas. There is no cross-canvas work clock. */
export function drawUtilityCrewSceneV263(g: CanvasRenderingContext2D, id: UtilityCrewIdV263,
  image: HTMLImageElement | null, state: UtilityWorkStateV263 | null,
  options: { inspection?: boolean; reducedMotion?: boolean; width?: number; height?: number } = {}) {
  const station = utilityCrewStationV263(id), width = options.width ?? g.canvas.width, height = options.height ?? g.canvas.height;
  g.save(); g.clearRect(0, 0, width, height); g.fillStyle = '#161b19'; g.fillRect(0, 0, width, height);
  const sourceReady = utilityCrewImageReadyV263(image);
  if (!sourceReady) { g.fillStyle = '#e8dcc6'; g.font = '16px sans-serif'; g.fillText('Atelier : image indisponible', 22, 42); g.restore();
    return { sourceReady: false, operatorsReady: false, selected: 0, ready: 0, failed: 0, contactError: 0 }; }
  const scale = Math.min(width / registration.sourceDimensions[0], height / registration.sourceDimensions[1]);
  g.translate((width - registration.sourceDimensions[0] * scale) / 2, (height - registration.sourceDimensions[1] * scale) / 2);
  g.scale(scale, scale); g.drawImage(image!, 0, 0);
  let selected = 0, ready = 0, failed = 0, contactError = 0;
  for (const [index, operator] of station.operators.entries()) {
    const visual = utilityCrewVisualV263(operator, options.inspection);
    const pose = solveUtilityCrewPoseV263(operator, visual, state, index, options.reducedMotion);
    const result = drawTraversalAvatarV246(g, visual, pose.frame, pose.reach > .95);
    selected += result.selected; ready += result.ready; failed += result.failed;
    contactError = Math.max(contactError, pose.contactError);
  }
  // Only visible native pixels are re-used in front of bodies. This pass does
  // not invent an interior or conceal a separately moving painted mechanism.
  for (const polygon of station.foreground) {
    g.save(); g.beginPath(); polygon.forEach(([x, y], i) => { if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath(); g.clip(); g.drawImage(image!, 0, 0); g.restore();
  }
  g.restore(); return { sourceReady, operatorsReady: selected > 0 && ready === selected && failed === 0,
    selected, ready, failed, contactError };
}
