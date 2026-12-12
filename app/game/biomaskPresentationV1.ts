import {
  invertAffine, multiplyAffine, relativeBoneMatrix, solveHunterRig, transformPoint,
  type AffineMatrix, type HunterRigFrame, type HunterRigInput, type RigPoint,
} from './hunterRig.ts';
import {
  biomaskLifecycleProfileV1,
  type BiomaskLifecycleV1,
} from './systems/biomaskLifecycleV1.ts';
import { withVisionSignature } from './visionCanvas.ts';
import { biomaskDamageSurfaceV5, type BiomaskDamageSourceV5 } from './biomaskDamageSurfaceV5.ts';

/** Timings are an original gameplay adaptation. The existing mask texture and
 * its per-anatomy fitting remain authoritative; no new film asset is invented. */
export interface BiomaskAttachmentV1 {
  placement: { x: number; y: number; width: number; height: number };
  matrix: AffineMatrix;
  /** Optional measured source-space palm contact for an unusual mask atlas. */
  grip?: RigPoint;
}
export interface BiomaskPresentationV1 {
  kind: 'remove' | 'equip' | 'recover';
  stage: 'reach' | 'disconnect' | 'lift' | 'stow' | 'release' | 'seat' | 'connect' | 'calibrate' | 'pickup';
  label: string;
  elapsed: number;
  duration: number;
  progress: number;
  settle: number;
  handContact: number;
  supportingHand: number;
  /** 1 at the source (face, or belt for a stored drop), 0 at the destination. */
  faceAmount: number;
  fromStowed: boolean;
  lift: number;
  turn: number;
  /** World roll retained at pickup, then unwound while the hand stows it. */
  groundAngleV6?: number;
  crouch: number;
  vapor: number;
  drawCarried: boolean;
  destination: 'stowed' | 'ground';
  ground: RigPoint | null;
  pickupAt: number;
  reducedMotion: boolean;
}
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const pointMix = (a: RigPoint, b: RigPoint, amount: number): RigPoint => ({ x: mix(a.x, b.x, amount), y: mix(a.y, b.y, amount) });
const IDENTITY: AffineMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BIND = solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });

/** Read-only projection of the simulation clock. Repeated rendering, pause and
 * checkpoint restore cannot advance the hands or replay a sound. */
export function sampleBiomaskPresentationV1(
  state?: BiomaskLifecycleV1 | null,
  options: { reducedMotion?: boolean } = {},
): BiomaskPresentationV1 | null {
  const operation = state?.operation;
  if (!state || !operation || !Number.isFinite(operation.elapsed) || operation.elapsed < 0) return null;
  const profile = biomaskLifecycleProfileV1(state.maskId), kind = operation.kind;
  if (kind !== 'remove' && kind !== 'equip' && kind !== 'recover') return null;
  const timing = profile[kind], duration = timing.duration, t = clamp(operation.elapsed, 0, duration);
  const progress = t / duration, settle = smooth(t / .16) * (1 - smooth((t - (duration - .17)) / .17));
  let stage: BiomaskPresentationV1['stage'] = 'reach', faceAmount = 1, lift = 0, turn = 0;
  let drawCarried = false, supportingHand = 0, handContact = settle, crouch = 0, vapor = 0, groundAngleV6 = 0;
  const ground = operation.ground ?? state.ground;
  const fromStowed = kind === 'remove' && operation.fromStowed === true;
  if (kind === 'remove') {
    const marks = profile.remove;
    stage = t < marks.disconnect ? 'reach' : t < marks.detach ? 'disconnect' : t < marks.release ? 'lift' : 'release';
    const transfer = smooth((t - marks.detach) / Math.max(.001, marks.release - marks.detach));
    faceAmount = 1 - transfer;
    lift = Math.sin(transfer * Math.PI) * (options.reducedMotion ? 0 : 1);
    turn = fromStowed ? .32 : transfer * .32;
    drawCarried = t >= marks.detach && t < marks.release;
    handContact = smooth(t / Math.max(.001, marks.disconnect * .8)) * (1 - smooth((t - marks.release) / Math.max(.001, duration - marks.release)));
    supportingHand = fromStowed ? 0 : smooth(t / Math.max(.001, marks.disconnect * .7)) * (1 - smooth((t - marks.detach) / .20));
    if (profile.hoses && !fromStowed) {
      const age = t - marks.disconnect;
      vapor = age >= 0 && age < .30 ? Math.sin(Math.PI * age / .30) : 0;
    }
    if (operation.destination === 'ground') crouch = smooth((t - marks.detach) / Math.max(.001, marks.release - marks.detach)) * (1 - smooth((t - marks.release) / Math.max(.001, duration - marks.release)));
  } else if (kind === 'equip') {
    const marks = profile.equip;
    stage = t < marks.seat ? 'lift' : t < marks.connect ? 'seat' : t < marks.boot ? 'connect' : 'calibrate';
    faceAmount = smooth((t - .16) / Math.max(.001, marks.seat - .16));
    lift = Math.sin(faceAmount * Math.PI) * (options.reducedMotion ? 0 : 1);
    turn = (1 - faceAmount) * .32;
    drawCarried = t >= .12 && t < marks.seat;
    // Reach the belt before revealing and lifting the stored object. It cannot
    // float away while the fingers are still travelling toward the grip.
    handContact = smooth(t / .12) * (1 - smooth((t - marks.connect) / Math.max(.001, duration - marks.connect)));
    supportingHand = smooth(t / Math.max(.001, marks.seat)) * (1 - smooth((t - marks.connect) / Math.max(.001, duration - marks.connect)));
  } else {
    const marks = profile.recover;
    stage = t < marks.pickup ? 'reach' : t < duration - .1 ? 'pickup' : 'stow';
    faceAmount = 0;
    handContact = smooth(t / .16) * (1 - smooth((t - (duration - .07)) / .07));
    drawCarried = t >= marks.pickup && t < duration - .07;
    crouch = smooth(t / Math.max(.001, marks.pickup * .78)) * (1 - smooth((t - marks.pickup) / Math.max(.001, duration - marks.pickup)));
    turn = .32;
    const savedAngle = operation.groundAngleV6 ?? state.groundMotionV6?.angle ?? 0;
    const carried = smooth((t - marks.pickup) / Math.max(.001, duration - marks.pickup - .07));
    groundAngleV6 = Number.isFinite(savedAngle) ? savedAngle * (1 - carried) : 0;
  }
  const labels: Record<BiomaskPresentationV1['stage'], string> = {
    reach: kind === 'recover' ? 'Récupération du biomask' : 'Prise du biomask',
    disconnect: 'Déconnexion du biomask', lift: kind === 'equip' ? 'Pose du biomask' : 'Retrait du biomask',
    stow: 'Rangement du biomask', release: operation.destination === 'ground' ? 'Biomask déposé au sol' : 'Biomask rangé',
    seat: 'Verrouillage du biomask', connect: 'Reconnexion des capteurs', calibrate: 'Calibration des capteurs', pickup: 'Biomask récupéré',
  };
  return { kind, stage, label: labels[stage], elapsed: t, duration, progress, settle, handContact,
    supportingHand, faceAmount, fromStowed, lift, turn, groundAngleV6, crouch, vapor, drawCarried,
    destination: operation.destination, ground: ground ? { ...ground } : null,
    pickupAt: profile.recover.pickup, reducedMotion: !!options.reducedMotion };
}

/** Full-canvas registered legacy plates contain transparent padding. Their
 * grip is the anatomical mask rim, not the corner of the entire 256x384 atlas. */
export function biomaskSourceGripV1(attachment: BiomaskAttachmentV1): RigPoint {
  if (attachment.grip) return { ...attachment.grip };
  const p = attachment.placement;
  return p.width > 160 || p.height > 180
    ? { x: 169, y: 80 }
    : { x: p.x + p.width * .78, y: p.y + p.height * .72 };
}

function fittedFaceMatrix(frame: HunterRigFrame, attachment: BiomaskAttachmentV1): AffineMatrix {
  return multiplyAffine(relativeBoneMatrix(frame, BIND, 'head'), attachment.matrix);
}
function beltGrip(frame: HunterRigFrame): RigPoint {
  return transformPoint(frame.bones.pelvis, { x: 45, y: 10 });
}

function objectGrip(frame: HunterRigFrame, sample: BiomaskPresentationV1, attachment: BiomaskAttachmentV1): RigPoint {
  const face = transformPoint(fittedFaceMatrix(frame, attachment), biomaskSourceGripV1(attachment));
  const belt = beltGrip(frame), scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  if (sample.kind === 'recover') {
    const target = sample.ground ?? transformPoint(frame.bones.footFront, { x: 14, y: 8 });
    const pickup = sample.pickupAt;
    // The real ground
    // location survives pickup in operation.ground until the hand is stowed.
    const fraction = smooth((sample.elapsed - pickup) / Math.max(.001, sample.duration - pickup - .07));
    return pointMix(target, belt, fraction);
  }
  const destination = sample.destination === 'ground' && sample.kind === 'remove'
    ? sample.ground ?? transformPoint(frame.bones.footFront, { x: 18, y: 8 }) : belt;
  const point = pointMix(destination, sample.fromStowed ? belt : face, sample.faceAmount);
  point.x += sample.lift * 22 * scale * frame.facing;
  point.y -= sample.lift * 12 * scale;
  return point;
}

function twoBone(target: RigPoint, first: RigPoint, second: RigPoint, bend: -1 | 1) {
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x, second.y);
  const distance = clamp(Math.hypot(target.x, target.y), Math.abs(a - b) + 1e-8, a + b - 1e-8);
  const elbow = Math.acos(clamp((distance * distance - a * a - b * b) / (2 * a * b), -1, 1)) * bend;
  const upper = Math.atan2(target.y, target.x) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow));
  const firstAngle = Math.atan2(first.y, first.x), secondAngle = Math.atan2(second.y, second.x);
  return { upper: upper - firstAngle, lower: elbow + firstAngle - secondAngle };
}

/** Same bones, registrations and segment lengths as production. The hands are
 * solved after anatomy retargeting. Feet keep their standing contacts while
 * the actor crouches to retrieve or place the physical object. */
export function solveBiomaskRigV1(
  input: HunterRigInput,
  sample: BiomaskPresentationV1,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
  attachment: BiomaskAttachmentV1 = { placement: { x: 107, y: 15, width: 79, height: 88 }, matrix: IDENTITY },
): HunterRigFrame {
  const solve = (pose: HunterRigInput) => retargetFrame(solveHunterRig(pose));
  const base: HunterRigInput = { ...input, pose: 'idle', phase: 0, speed: 0, verticalVelocity: 0,
    aimAngle: undefined, handAimAngle: undefined, wristAimAngle: undefined, recoil: 0,
    jointRotations: undefined, rootOffset: undefined, rootRotation: 0 };
  const standing = solve(base), crouch = sample.crouch;
  const joints: NonNullable<HunterRigInput['jointRotations']> = {
    pelvis: -.16 * crouch, torso: .58 * crouch - .025 * sample.settle,
    head: .20 * crouch - .025 * sample.settle,
  };
  const posed: HunterRigInput = { ...base, rootOffset: { x: 8 * crouch, y: 116 * crouch }, jointRotations: joints };
  let frame = solve(posed);
  const localPoint = (bone: keyof HunterRigFrame['bones']): RigPoint => ({ x: standing.localMatrices[bone].e, y: standing.localMatrices[bone].f });
  if (crouch > 0) {
    const inversePelvis = invertAffine(frame.bones.pelvis);
    for (const [upper, lower, foot, bend] of [
      ['legFrontUpper', 'legFrontLower', 'footFront', 1], ['legBackUpper', 'legBackLower', 'footBack', -1],
    ] as const) {
      const hip = localPoint(upper), target = transformPoint(inversePelvis, transformPoint(standing.bones[foot], { x: 0, y: 0 }));
      const angles = twoBone({ x: target.x - hip.x, y: target.y - hip.y }, localPoint(lower), localPoint(foot), bend);
      joints[upper] = angles.upper; joints[lower] = angles.lower;
      joints[foot] = -(joints.pelvis ?? 0) - angles.upper - angles.lower;
    }
    frame = solve(posed);
  }
  const frontTarget = objectGrip(frame, sample, attachment);
  const backTarget = transformPoint(frame.bones.head, { x: -18, y: -7 });
  const inverseTorso = invertAffine(frame.bones.torso);
  for (const [upper, lower, hand, bend, worldTarget, amount] of [
    ['armFrontUpper', 'armFrontLower', 'handFront', -1, frontTarget, sample.handContact],
    ['armBackUpper', 'armBackLower', 'handBack', 1, backTarget, sample.supportingHand],
  ] as const) {
    const shoulder = localPoint(upper), first = localPoint(lower), second = localPoint(hand);
    second.x += 6; second.y += 13;
    const point = transformPoint(inverseTorso, worldTarget);
    const angles = twoBone({ x: point.x - shoulder.x, y: point.y - shoulder.y }, first, second, bend);
    joints[upper] = angles.upper * amount; joints[lower] = angles.lower * amount;
  }
  return solve(posed);
}

/** Source-canvas coordinates to world coordinates, including the selected
 * per-mask/per-body fit. The rim stays at the actual palm after detachment. */
export function biomaskObjectMatrixV1(
  frame: HunterRigFrame, sample: BiomaskPresentationV1, attachment: BiomaskAttachmentV1,
): AffineMatrix {
  const face = fittedFaceMatrix(frame, attachment);
  const faceAmount = sample.fromStowed ? 0 : sample.faceAmount;
  if (faceAmount >= 1 && sample.kind !== 'recover') return face;
  const sourceGrip = biomaskSourceGripV1(attachment);
  const recovering = sample.kind === 'recover';
  const angle = sample.turn * (recovering ? 1 : frame.facing) + (sample.groundAngleV6 ?? 0);
  const rotate: AffineMatrix = { a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle), e: 0, f: 0 };
  const upright = multiplyAffine(relativeBoneMatrix(frame, BIND, 'root'), attachment.matrix);
  // The actual ground renderer is canonical facing +1. A left-facing hunter
  // still picks up that same side of the shell; mirroring it at palm contact
  // would teleport every pixel except the grip. The hand IK keeps its facing.
  if (recovering) { upright.a *= frame.facing; upright.c *= frame.facing; }
  const rotated = multiplyAffine(rotate, {
    a: mix(upright.a, face.a, faceAmount), b: mix(upright.b, face.b, faceAmount),
    c: mix(upright.c, face.c, faceAmount), d: mix(upright.d, face.d, faceAmount), e: 0, f: 0,
  });
  const grip = sample.drawCarried ? frame.anchors.handGrip : objectGrip(frame, sample, attachment);
  const rim = transformPoint(rotated, sourceGrip);
  return { ...rotated, e: grip.x - rim.x, f: grip.y - rim.y };
}

/** Pass this frame to drawRegisteredLayer with the existing placement and no
 * additional registration: its head-relative matrix already contains the fit. */
export function biomaskObjectFrameV1(frame: HunterRigFrame, matrix: AffineMatrix): HunterRigFrame {
  return { ...frame, bones: { ...frame.bones, head: multiplyAffine(matrix, BIND.bones.head) } };
}

/** A dropped mask uses the same fitted geometry and texture. Ground position
 * denotes its grip point; no reward, duplicate item or recovery is created. */
export function biomaskGroundMatrixV1(
  frame: HunterRigFrame, ground: RigPoint, attachment: BiomaskAttachmentV1,
  motion?: { angle: number; lift: number },
): AffineMatrix {
  const fitted = multiplyAffine(relativeBoneMatrix(frame, BIND, 'root'), attachment.matrix), grip = biomaskSourceGripV1(attachment);
  // Positive lift rises in the world (canvas Y decreases). Physics roll is a
  // world angle, independent of the source's anatomical facing or draw scale.
  const angle = .32 * frame.facing + (Number.isFinite(motion?.angle) ? motion!.angle : 0);
  const lift = Number.isFinite(motion?.lift) ? Math.max(0, motion!.lift) : 0;
  const c = Math.cos(angle), s = Math.sin(angle);
  const rotated = multiplyAffine({ a: c, b: s, c: -s, d: c, e: 0, f: 0 }, { ...fitted, e: 0, f: 0 });
  const rim = transformPoint(rotated, grip);
  return { ...rotated, e: ground.x - rim.x, f: ground.y - lift - rim.y };
}

/** Use this at the interaction boundary when a nearby prop could still be
 * outside the hands' natural reach. A distant object is never dragged into the
 * palm to conceal a gap. The scene may move closer, then repeat the command. */
export function biomaskRecoveryReachableV1(
  input: HunterRigInput, ground: RigPoint,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
): boolean {
  if (!Number.isFinite(ground.x) || !Number.isFinite(ground.y)) return false;
  const mask = { version: 1 as const, maskId: 'jungle', location: 'ground' as const, condition: 100, ground,
    operation: { kind: 'recover' as const, elapsed: .48, destination: 'stowed' as const, forced: false, ground } };
  const frame = solveBiomaskRigV1(input, sampleBiomaskPresentationV1(mask)!, retargetFrame);
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  return Math.hypot(frame.anchors.handGrip.x - ground.x, frame.anchors.handGrip.y - ground.y) <= Math.max(.25, scale * .8);
}

/** One brief release at the known connection, only on hose-equipped profiles.
 * It inherits neither living-body warmth nor powered-device spectral signal. */
export function drawBiomaskVaporV1(
  context: CanvasRenderingContext2D, frame: HunterRigFrame, sample: BiomaskPresentationV1,
): void {
  if (sample.vapor <= 0) return;
  const anchor = transformPoint(frame.bones.head, { x: -18, y: -7 });
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  withVisionSignature(context, { material: 'water', heat: .12, electrical: 0, predtech: 0 }, () => {
    context.save(); context.translate(anchor.x, anchor.y); context.scale(scale * frame.facing, scale);
    context.globalAlpha *= sample.vapor * (sample.reducedMotion ? .28 : .42);
    context.fillStyle = '#d7e5df';
    for (let i = 0; i < (sample.reducedMotion ? 2 : 5); i++) {
      const travel = sample.reducedMotion ? .5 : sample.vapor;
      context.beginPath(); context.ellipse(-5 - i * 6 * travel, 2 + i * 2, 4 + i * 1.8, 2 + i * .8, -.3, 0, Math.PI * 2); context.fill();
    }
    context.restore();
  });
}

/** Authored damage marks over the existing mask. Deliberately modest; this is
 * not a new artist-certified broken mask or an automatic change of identity. */
export function drawBiomaskDamageV1(
  context: CanvasRenderingContext2D, matrix: AffineMatrix,
  placement: BiomaskAttachmentV1['placement'], condition: number,
  source?: BiomaskDamageSourceV5 | null,
): void {
  if (!Number.isFinite(condition) || condition >= 75) return;
  const severity = clamp((75 - condition) / 75);
  if (source !== undefined) {
    if (![matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f,
      placement.x, placement.y, placement.width, placement.height].every(Number.isFinite) ||
      placement.width <= 0 || placement.height <= 0) return;
    const surface = biomaskDamageSurfaceV5(source, condition);
    if (!surface) return;
    withVisionSignature(context, { material: 'metal', heat: .08, electrical: 0, predtech: 0 }, () => {
      context.save();
      try {
        context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
        context.globalAlpha *= .40 + severity * .45;
        context.drawImage(surface, placement.x, placement.y, placement.width, placement.height);
      } finally { context.restore(); }
    });
    return;
  }
  // Legacy four-argument previews already own their source-atop clipping.
  // Runtime callers pass an explicit image or null and never enter this path.
  const full = placement.width > 160 || placement.height > 180;
  const p = full ? { x: 112, y: 25, width: 67, height: 68 } : placement;
  withVisionSignature(context, { material: 'metal', heat: .08, electrical: 0, predtech: 0 }, () => {
    context.save(); context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    context.globalAlpha *= .40 + severity * .45; context.lineWidth = Math.max(.7, p.width * .014);
    context.strokeStyle = '#181a16'; context.lineCap = 'round';
    const crack = (points: readonly [number, number][]) => {
      context.beginPath(); context.moveTo(p.x + points[0][0] * p.width, p.y + points[0][1] * p.height);
      for (const [x, y] of points.slice(1)) context.lineTo(p.x + x * p.width, p.y + y * p.height);
      context.stroke();
    };
    crack([[.55, .28], [.60, .40], [.56, .48], [.64, .58]]);
    if (severity > .4) crack([[.56, .48], [.43, .52], [.38, .67]]);
    if (severity > .8) crack([[.60, .40], [.73, .37], [.80, .48]]);
    context.restore();
  });
}

/** Local damage in the optical display, drawn after the world pass. It never
 * covers the centre, shakes the simulation, or adds a wall-clock timer. The
 * caller enables this only while the same damaged mask is electronically on. */
export function drawBiomaskOpticDamageV1(context: CanvasRenderingContext2D, options: {
  width: number; height: number; condition: number; elapsed?: number; reducedMotion?: boolean;
}): void {
  const { width, height, condition } = options;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 ||
    !Number.isFinite(condition) || condition >= 60 || condition <= 0) return;
  const severity = clamp((60 - condition) / 60);
  context.save(); context.globalAlpha *= .10 + severity * .20;
  context.strokeStyle = '#b2c7b9'; context.lineWidth = Math.max(.7, Math.min(1.7, width / 1000));
  context.lineCap = 'round';
  const path = (points: readonly [number, number][]) => {
    context.beginPath(); context.moveTo(points[0][0] * width, points[0][1] * height);
    for (const [x, y] of points.slice(1)) context.lineTo(x * width, y * height);
    context.stroke();
  };
  path([[0, .13], [.035, .18], [.025, .24], [.075, .31], [.060, .39], [.12, .43]]);
  if (severity > .3) path([[.025, .24], [.08, .20], [.11, .26]]);
  if (severity > .6) path([[1, .77], [.97, .73], [.955, .65], [.91, .63], [.88, .57]]);
  if (severity > .5) {
    const time = Number.isFinite(options.elapsed) ? Math.max(0, options.elapsed!) : 0;
    // At most six short edge fragments. Reduced motion freezes the fault
    // pattern; there is no full-screen flash or render-time randomness.
    const offset = options.reducedMotion ? 0 : Math.floor(time * 4) % 4;
    context.fillStyle = '#bad3c5'; context.globalAlpha *= .5;
    for (let i = 0; i < 6; i++) {
      const y = (.12 + ((i * 3 + offset) % 17) / 22) * height;
      const right = i % 2 === 1;
      context.fillRect(right ? width * .94 : 0, y, width * (.025 + (i % 3) * .014), 1);
    }
  }
  context.restore();
}

/** Original layered synthesis recipes. These are explicitly not film samples.
 * The existing GameSound engine owns output volume, audio context and cleanup. */
export type BiomaskSfxIdV1 = 'mask-unlatch' | 'mask-air-release' | 'mask-seat' | 'mask-connect' |
  'mask-boot' | 'mask-handle' | 'mask-ground' | 'mask-damage' | 'mask-failure';
export type BiomaskSynthLayerV1 =
  | { kind: 'tone'; delay: number; frequency: number; duration: number; gain: number; type: OscillatorType; endFrequency?: number; filterFrequency?: number }
  | { kind: 'noise'; delay: number; duration: number; gain: number; filterType: BiquadFilterType; filterFrequency: number; endFilterFrequency?: number };
export const BIOMASK_SFX_SYNTH_V1: Readonly<Record<BiomaskSfxIdV1, readonly BiomaskSynthLayerV1[]>> = {
  'mask-unlatch': [
    { kind: 'noise', delay: 0, duration: .055, gain: .055, filterType: 'highpass', filterFrequency: 1800 },
    { kind: 'tone', delay: .012, frequency: 248, endFrequency: 128, duration: .09, gain: .026, type: 'triangle' },
  ],
  'mask-air-release': [
    { kind: 'noise', delay: 0, duration: .34, gain: .075, filterType: 'bandpass', filterFrequency: 2100, endFilterFrequency: 390 },
    { kind: 'noise', delay: .03, duration: .22, gain: .023, filterType: 'lowpass', filterFrequency: 430, endFilterFrequency: 120 },
  ],
  'mask-seat': [
    { kind: 'noise', delay: 0, duration: .08, gain: .045, filterType: 'lowpass', filterFrequency: 900 },
    { kind: 'tone', delay: .012, frequency: 180, endFrequency: 105, duration: .11, gain: .026, type: 'triangle' },
  ],
  'mask-connect': [
    { kind: 'noise', delay: 0, duration: .055, gain: .04, filterType: 'bandpass', filterFrequency: 1400 },
    { kind: 'tone', delay: .025, frequency: 320, endFrequency: 460, duration: .10, gain: .022, type: 'sine' },
  ],
  'mask-boot': [
    { kind: 'tone', delay: 0, frequency: 250, endFrequency: 620, duration: .14, gain: .028, type: 'sine' },
    { kind: 'tone', delay: .11, frequency: 730, endFrequency: 880, duration: .075, gain: .022, type: 'triangle' },
  ],
  'mask-handle': [{ kind: 'noise', delay: 0, duration: .09, gain: .025, filterType: 'lowpass', filterFrequency: 800, endFilterFrequency: 330 }],
  'mask-ground': [
    { kind: 'noise', delay: 0, duration: .12, gain: .055, filterType: 'lowpass', filterFrequency: 1500, endFilterFrequency: 280 },
    { kind: 'tone', delay: 0, frequency: 270, endFrequency: 130, duration: .13, gain: .025, type: 'triangle' },
  ],
  'mask-damage': [
    { kind: 'noise', delay: 0, duration: .09, gain: .07, filterType: 'highpass', filterFrequency: 1400 },
    { kind: 'tone', delay: .01, frequency: 410, endFrequency: 120, duration: .12, gain: .038, type: 'triangle' },
  ],
  'mask-failure': [
    { kind: 'tone', delay: 0, frequency: 600, endFrequency: 75, duration: .3, gain: .033, type: 'sawtooth', filterFrequency: 850 },
    { kind: 'noise', delay: .07, duration: .17, gain: .025, filterType: 'bandpass', filterFrequency: 1200, endFilterFrequency: 250 },
  ],
};
export function biomaskLifecycleSfxV1(event: { type: string }): BiomaskSfxIdV1 | null {
  const sounds: Readonly<Record<string, BiomaskSfxIdV1>> = {
    'seal-release': 'mask-unlatch', 'air-release': 'mask-air-release', attach: 'mask-seat',
    connect: 'mask-connect', boot: 'mask-boot', 'ground-impact': 'mask-ground',
    'ground-damage': 'mask-damage', 'ground-failure': 'mask-ground',
    impact: 'mask-damage', failure: 'mask-failure', detach: 'mask-handle', stow: 'mask-handle', pickup: 'mask-handle',
  };
  return Object.hasOwn(sounds, event.type) ? sounds[event.type] : null;
}
