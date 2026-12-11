import {
  invertAffine, solveHunterRig, transformPoint,
  type HunterRigFrame, type HunterRigInput, type RigPoint,
} from '../hunterRig.ts';
import { CANOPY_BACK_HAND_GRIP_V112 } from './canopyGripPresentationV112.ts';
import { withHunterVisionPartV269 } from '../hunterVisionV269.ts';
import { withVisionSignature } from '../visionCanvas.ts';

/** Existing gameplay durations. The sub-phases below are an authored adaptation,
 * not a claim that the 1987 shot lasts 1.9 seconds. */
export const MEDICOMP_PHASE_SECONDS_V270 = { preparation: .65, application: 1.25 } as const;
/** One event at the actual clamp, derived from the saved application clock. */
export const MEDICOMP_PAIN_AT_V270 = .26;
export interface MedicompTreatmentV270 {
  phase: keyof typeof MEDICOMP_PHASE_SECONDS_V270;
  remainingSeconds: number;
  interrupted: boolean;
}
export type MedicompStageV270 = 'open-kit' | 'draw-tool' | 'position-tool' | 'close-wound' | 'recover' | 'stow-kit';
export interface MedicompPresentationV270 {
  stage: MedicompStageV270;
  label: string;
  elapsed: number;
  progress: number;
  settle: number;
  kitOpen: number;
  drawer: number;
  toolReach: number;
  /** The tool fades only while being returned into the still-open tray. */
  toolVisibility: number;
  toolClosure: number;
  pain: number;
  tremor: number;
  contact: number;
}
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const labels: Record<MedicompStageV270, string> = {
  'open-kit': 'Ouverture du médicomp', 'draw-tool': 'Retrait de la pince',
  'position-tool': 'Positionnement de la pince', 'close-wound': 'Fermeture de la blessure',
  recover: 'Reprise du souffle', 'stow-kit': 'Rangement du médicomp',
};

/** Read-only projection of the real treatment. Pause needs no second timer;
 * interruption releases the actor immediately while the dose stays owned by gameplay. */
export function sampleMedicompV270(
  treatment?: MedicompTreatmentV270 | null,
  options: { reducedMotion?: boolean } = {},
): MedicompPresentationV270 | null {
  if (!treatment || treatment.interrupted || !Object.hasOwn(MEDICOMP_PHASE_SECONDS_V270, treatment.phase) ||
    !Number.isFinite(treatment.remainingSeconds) || treatment.remainingSeconds < 0 ||
    treatment.remainingSeconds > MEDICOMP_PHASE_SECONDS_V270[treatment.phase]) return null;
  const preparation = treatment.phase === 'preparation';
  const age = MEDICOMP_PHASE_SECONDS_V270[treatment.phase] - treatment.remainingSeconds;
  const elapsed = age + (preparation ? 0 : MEDICOMP_PHASE_SECONDS_V270.preparation);
  const total = MEDICOMP_PHASE_SECONDS_V270.preparation + MEDICOMP_PHASE_SECONDS_V270.application;
  // Keep the hands on the kit until the tool is inside. Standing up before
  // that transfer pulled the visible clamp away from an already closed tray.
  const settle = smooth(elapsed / .24) * (1 - smooth((elapsed - (total - .23)) / .23));
  const pain = preparation ? 0 : smooth((age - MEDICOMP_PAIN_AT_V270) / .12) * (1 - smooth((age - .70) / .30));
  const contact = preparation ? 0 : smooth((age - .19) / .04) * (1 - smooth((age - .78) / .07));
  const stage: MedicompStageV270 = preparation ? age < .25 ? 'open-kit' : 'draw-tool'
    : age < MEDICOMP_PAIN_AT_V270 ? 'position-tool' : age < .72 ? 'close-wound' : age < 1.02 ? 'recover' : 'stow-kit';
  return {
    stage, label: labels[stage], elapsed, progress: elapsed / total, settle,
    kitOpen: smooth(elapsed / .24) * (1 - smooth((elapsed - 1.75) / .15)),
    drawer: smooth((elapsed - .20) / .27) * (1 - smooth((elapsed - 1.67) / .13)),
    toolReach: preparation ? smooth((age - .40) / .25) * .18 : mix(.18, 1, smooth(age / .22)) * (1 - smooth((age - .84) / .13)),
    toolVisibility: smooth((elapsed - .3) / .22) * (1 - smooth((elapsed - 1.62) / .05)),
    toolClosure: preparation ? 0 : smooth((age - .13) / .13) * (1 - smooth((age - .73) / .18)),
    pain, contact,
    // No noise/random/wall-clock dependence: reload and pause keep the same pose.
    tremor: options.reducedMotion ? 0 : Math.sin(elapsed * 53) * pain * .014,
  };
}

/** Crossing comparison, rather than a separate boolean, prevents replay when an
 * application is resumed or restored after the painful stage. No charge/HP change. */
export function medicompPainCueCrossedV270(treatment: MedicompTreatmentV270, nextRemainingSeconds: number): boolean {
  const marker = MEDICOMP_PHASE_SECONDS_V270.application - MEDICOMP_PAIN_AT_V270;
  return treatment.phase === 'application' && !treatment.interrupted &&
    Number.isFinite(treatment.remainingSeconds) && treatment.remainingSeconds <= MEDICOMP_PHASE_SECONDS_V270.application &&
    Number.isFinite(nextRemainingSeconds) && treatment.remainingSeconds > marker && nextRemainingSeconds <= marker;
}

function twoBone(target: RigPoint, first: RigPoint, second: RigPoint, bend: -1 | 1) {
  const a = Math.hypot(first.x, first.y), b = Math.hypot(second.x, second.y);
  const distance = clamp(Math.hypot(target.x, target.y), Math.abs(a - b) + 1e-9, a + b);
  const elbow = Math.acos(clamp((distance * distance - a * a - b * b) / (2 * a * b), -1, 1)) * bend;
  const upper = Math.atan2(target.y, target.x) - Math.atan2(b * Math.sin(elbow), a + b * Math.cos(elbow));
  const firstAngle = Math.atan2(first.y, first.x), secondAngle = Math.atan2(second.y, second.x);
  return { upper: upper - firstAngle, lower: elbow + firstAngle - secondAngle };
}

/** The wound belongs to the front thigh, and therefore follows the same leg in
 * both facings and at every morph scale. It is not a new collision/damage area. */
export function medicompWoundAnchorV270(frame: HunterRigFrame): RigPoint {
  return transformPoint(frame.bones.legFrontUpper, { x: 9, y: 29 });
}
export function medicompKitAnchorV270(frame: HunterRigFrame): RigPoint {
  return transformPoint(frame.bones.pelvis, { x: -40, y: 12 });
}
/** Palm contact on the existing kit body, which is painted upright at the
 * pelvis anchor. The wrist itself is not a grasping point. */
export function medicompKitGripV274(frame: HunterRigFrame): RigPoint {
  const kit = medicompKitAnchorV270(frame), scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  return { x: kit.x - 13 * scale * frame.facing, y: kit.y + 3 * scale };
}

/** Same skeleton and registrations as the equipped hunter. The original foot
 * pivots remain planted through the crouch; arms use their original lengths. */
export function solveMedicompRigV270(input: HunterRigInput, treatment: MedicompPresentationV270,
  retargetFrame: (frame: HunterRigFrame) => HunterRigFrame = frame => frame,
): HunterRigFrame {
  // Solve after registration for the selected anatomy. Retargeting only after
  // native IK would preserve rotations but move the tool away from the thigh.
  const solve = (pose: HunterRigInput) => retargetFrame(solveHunterRig(pose));
  const base: HunterRigInput = { ...input, pose: 'idle', phase: 0,
    aimAngle: undefined, handAimAngle: undefined, wristAimAngle: undefined, recoil: 0,
    jointRotations: undefined, rootOffset: undefined, rootRotation: 0 };
  const standing = solve(base), amount = treatment.settle;
  const joints: NonNullable<HunterRigInput['jointRotations']> = {
    pelvis: -.035 * amount,
    torso: (.21 - treatment.pain * .29 + treatment.tremor) * amount,
    head: (.09 - treatment.pain * .38 - treatment.tremor * .7) * amount,
  };
  const posed: HunterRigInput = { ...base, rootOffset: { x: 5 * amount, y: 40 * amount }, jointRotations: joints };
  let frame = solve(posed);
  const inversePelvis = invertAffine(frame.bones.pelvis);
  const localPoint = (bone: keyof HunterRigFrame['bones']): RigPoint => ({
    x: standing.localMatrices[bone].e, y: standing.localMatrices[bone].f,
  });
  for (const [upper, lower, foot, bend] of [
    ['legFrontUpper', 'legFrontLower', 'footFront', 1],
    ['legBackUpper', 'legBackLower', 'footBack', -1],
  ] as const) {
    const hip = localPoint(upper), first = localPoint(lower), second = localPoint(foot);
    const target = transformPoint(inversePelvis, transformPoint(standing.bones[foot], { x: 0, y: 0 }));
    const angles = twoBone({ x: target.x - hip.x, y: target.y - hip.y }, first, second, bend);
    joints[upper] = angles.upper; joints[lower] = angles.lower;
    joints[foot] = -(joints.pelvis ?? 0) - angles.upper - angles.lower;
  }
  frame = solve(posed);
  const wound = medicompWoundAnchorV270(frame), kit = medicompKitAnchorV270(frame);
  const inverseTorso = invertAffine(frame.bones.torso);
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  const frontTarget = { x: mix(kit.x + 14 * scale * frame.facing, wound.x - 19 * scale * frame.facing, treatment.toolReach),
    y: mix(kit.y - 2 * scale, wound.y - 12 * scale, treatment.toolReach) };
  const backTarget = medicompKitGripV274(frame);
  for (const [upper, lower, hand, bend, worldTarget] of [
    ['armFrontUpper', 'armFrontLower', 'handFront', -1, frontTarget],
    ['armBackUpper', 'armBackLower', 'handBack', 1, backTarget],
  ] as const) {
    const shoulder = localPoint(upper), first = localPoint(lower), second = localPoint(hand);
    if (hand === 'handFront') { second.x += 6; second.y += 13; }
    else {
      // Include the registered palm in the second segment, just as the front
      // grip does. Targeting only the wrist left the fingers below the box.
      second.x += CANOPY_BACK_HAND_GRIP_V112.x; second.y += CANOPY_BACK_HAND_GRIP_V112.y;
    }
    const point = transformPoint(inverseTorso, worldTarget);
    const angles = twoBone({ x: point.x - shoulder.x, y: point.y - shoulder.y }, first, second, bend);
    joints[upper] = angles.upper * amount; joints[lower] = angles.lower * amount;
  }
  return solve(posed);
}

/** Original small-scale kit illustration with independent lid, sliding drawer,
 * spring jaws and ratchet. The documented prop construction guides the motion;
 * this vector art is not a screen-extracted or artist-certified 1:1 asset. */
export function drawMedicompV270(
  context: CanvasRenderingContext2D, treatment: MedicompPresentationV270, frame: HunterRigFrame,
  options: { blood?: boolean; reducedMotion?: boolean;
    /** A cosmetic instrument may replace the default clamp only once decoded.
     * The existing treatment owns its timing and the original tool is fallback. */
    drawTool?: (context: CanvasRenderingContext2D, treatment: MedicompPresentationV270, frame: HunterRigFrame) => boolean;
  } = {},
): void {
  if (treatment.settle <= 0) return;
  const kit = medicompKitAnchorV270(frame), wound = medicompWoundAnchorV270(frame);
  const scale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  // Both pieces are mechanical. Reuse the carried-metal signatures instead of
  // inheriting the warm skin and technology signal of the surrounding hunter.
  withHunterVisionPartV269(context, 'armor', () => {
    context.save(); context.globalAlpha *= treatment.settle;
    context.translate(kit.x, kit.y); context.scale(frame.facing * scale, scale);
    // Body, hinge, opening lid and actual sliding tray use independent transforms.
    context.lineWidth = 2; context.strokeStyle = '#b7b1a3'; context.fillStyle = '#373b36';
    context.beginPath(); context.roundRect(-26, -8, 52, 23, 3); context.fill(); context.stroke();
    context.fillStyle = '#101b14'; context.fillRect(-21, -6, 42, 14);
    context.save(); context.translate(-26, -8); context.rotate(-treatment.kitOpen * 1.12);
    context.fillStyle = '#4c4a3e'; context.fillRect(0, -6, 51, 6); context.strokeRect(0, -6, 51, 6);
    context.strokeStyle = '#c9c1a8'; context.beginPath(); context.moveTo(6, -4); context.lineTo(45, -4); context.stroke(); context.restore();
    context.fillStyle = '#54574c'; context.strokeStyle = '#c9c1a8';
    context.fillRect(-21 + treatment.drawer * 22, 6, 40, 8); context.strokeRect(-21 + treatment.drawer * 22, 6, 40, 8);
    context.fillStyle = '#b5c775';
    for (let i = 0; i < 3; i++) context.fillRect(-16 + i * 10 + treatment.drawer * 22, 8, 5, 3);
    context.restore();
  });

  const hand = frame.anchors.handGrip, direction = Math.atan2(wound.y - hand.y, wound.x - hand.x);
  // Tool follows the actual grip. It never stretches to disguise a distant hand.
  withHunterVisionPartV269(context, 'blade', () => {
    if (options.drawTool?.(context, treatment, frame)) return;
    context.save(); context.globalAlpha *= treatment.settle * treatment.toolVisibility;
    context.translate(hand.x, hand.y); context.rotate(direction); context.scale(scale, scale);
    context.strokeStyle = '#d1d1b5'; context.fillStyle = '#555b47'; context.lineWidth = 2.4;
    context.beginPath(); context.ellipse(-4, 0, 7, 4, 0, 0, Math.PI * 2); context.fill(); context.stroke();
    const gap = 2.2 + (1 - treatment.toolClosure) * 4;
    for (const side of [-1, 1]) {
      context.beginPath(); context.moveTo(-2, side * 3); context.lineTo(10, side * gap);
      context.lineTo(20, side * gap * .5); context.lineTo(23, side * 1.2); context.stroke();
    }
    context.strokeStyle = '#baaa72'; context.lineWidth = 1.4;
    context.beginPath(); context.moveTo(2, -3); context.lineTo(4, 2); context.lineTo(6, -2); context.lineTo(8, 3); context.stroke();
    for (let i = 0; i < 4; i++) { context.beginPath(); context.moveTo(8 + i * 2.2, 1); context.lineTo(9 + i * 2.2, 3); context.stroke(); }
    context.restore();
  });

  if (treatment.contact > 0) {
    context.save(); context.globalAlpha *= treatment.contact;
    context.translate(wound.x, wound.y); context.scale(scale, scale);
    withHunterVisionPartV269(context, 'skin', () => {
      context.strokeStyle = '#a0b3a5'; context.lineWidth = 2;
      context.beginPath(); context.moveTo(-3, -6); context.lineTo(3, 5); context.stroke();
    });
    if (options.blood !== false) {
      // Fresh fluid has the same signature as the scene's emitted blood. Its
      // visible glow does not turn it into powered Yautja equipment.
      withVisionSignature(context, { material: 'water', heat: .72, electrical: 0, predtech: 0 }, () => {
        // Low-volume fluorescent residue at treatment contact, not healing damage.
        context.globalAlpha *= .75 * (1 - treatment.toolClosure * .35);
        context.fillStyle = '#bcff36'; context.shadowColor = '#8aff26'; context.shadowBlur = 7 * scale;
        context.beginPath(); context.ellipse(-2, 1, 2.7, 4.5, -.4, 0, Math.PI * 2); context.fill();
        context.shadowBlur = 0;
      });
    }
    context.restore();
  }
}
