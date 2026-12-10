import { solveHunterRig, type HunterRigFrame, type HunterRigInput, type RigPoint } from '../hunterRig.ts';
import {
  captureHuntAnatomyPoseV282, huntArmTargetV282, huntSmoothV282,
  huntStillRigInputV282, mixHuntAnatomyPoseV282, normalizeHuntAnatomyPoseV282,
  reachableHuntHandTargetV282, solveHuntHandTargetsV282, solveHuntPlantedPoseV282,
  huntSupportedTrophyTargetsV282,
  type HuntAnatomyPoseV282, type HuntAnatomyRetargetV282, type HuntTrophyShapeV282,
} from './huntAnatomyPoseV282.ts';

export type HuntTrophyVictoryVariantV282 = 'secure' | 'raise' | 'present' | 'inspect';
export interface HuntTrophyVictoryReceiptV282 {
  accepted: boolean;
  receiptId: string;
  specimenId: string;
  sourceId: string;
  speciesId: string;
  partId: string;
  shape?: HuntTrophyShapeV282;
  heldRotation?: number;
}
/** Simulation facts, supplied by the native hunt. This module cannot accept a
 * harvest, grant an item, consume durability or make the actor invulnerable. */
export interface HuntTrophyVictoryContextV282 {
  x: number;
  y: number;
  facing: -1 | 1;
  health: number;
  damage: number;
  grounded: boolean;
  climbing?: boolean;
  moving?: boolean;
  combat?: boolean;
  danger?: boolean;
  handsBusy?: boolean;
  healing?: boolean;
  paused?: boolean;
  lastReceiptId?: string | null;
}
export interface HuntTrophyVictoryStateV282 {
  version: 1;
  receiptId: string;
  specimenId: string;
  sourceId: string;
  speciesId: string;
  partId: string;
  shape: HuntTrophyShapeV282;
  variant: HuntTrophyVictoryVariantV282;
  elapsed: number;
  duration: number;
  roarConsumed: boolean;
  origin: RigPoint;
  facing: -1 | 1;
  startHealth: number;
  startDamage: number;
  entryPose: HuntAnatomyPoseV282;
  entryHeldRotation: number;
}
export interface HuntTrophyVictoryStepV282 {
  state: HuntTrophyVictoryStateV282 | null;
  roar: boolean;
  completed: boolean;
  interrupted: boolean;
}
const DURATION: Readonly<Record<HuntTrophyVictoryVariantV282, number>> = { secure: .36, raise: 3.5, present: 3.4, inspect: 1.8 };
const ROAR: Readonly<Record<HuntTrophyVictoryVariantV282, number | null>> = { secure: null, raise: .80, present: .74, inspect: null };
const shapes: readonly HuntTrophyShapeV282[] = ['small', 'elongated', 'head', 'heavy'];
const identity = (frame: HunterRigFrame) => frame;
const validId = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 512;
function seed(value: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/** An individual field gesture in this campaign, not a universal Yautja rite.
 * Forty percent of accepted source receipts invite a celebration. The other
 * receipts use a short silent handoff, which the same interruption rules end. */
export function selectHuntTrophyVictoryV282(receiptId: string): Exclude<HuntTrophyVictoryVariantV282, 'secure'> | null {
  if (!validId(receiptId)) return null;
  const hash = seed(`field-victory-v282:${receiptId}`);
  return hash % 10 >= 4 ? null : (['raise', 'present', 'inspect'] as const)[(hash >>> 8) % 3];
}

export function captureHuntTrophyVictoryEntryV282(input: HunterRigInput, frame: HunterRigFrame,
  retargetFrame: HuntAnatomyRetargetV282 = identity,
): HuntAnatomyPoseV282 {
  return captureHuntAnatomyPoseV282(input, frame, retargetFrame);
}

function available(context: HuntTrophyVictoryContextV282) {
  return [context.x, context.y, context.health, context.damage].every(Number.isFinite) &&
    (context.facing === 1 || context.facing === -1) && context.health > 0 && context.damage >= 0 &&
    context.grounded === true && !context.climbing && !context.moving && !context.combat &&
    !context.danger && !context.handsBusy && !context.healing;
}

export function beginHuntTrophyVictoryV282(receipt: HuntTrophyVictoryReceiptV282,
  context: HuntTrophyVictoryContextV282, entry: HuntAnatomyPoseV282,
): HuntTrophyVictoryStateV282 | null {
  const entryPose = normalizeHuntAnatomyPoseV282(entry);
  if (receipt.accepted !== true || !available(context) || context.paused || !entryPose ||
    receipt.heldRotation !== undefined && !Number.isFinite(receipt.heldRotation) ||
    ![receipt.receiptId, receipt.specimenId, receipt.sourceId, receipt.speciesId, receipt.partId].every(validId) ||
    receipt.receiptId === context.lastReceiptId) return null;
  const variant = selectHuntTrophyVictoryV282(receipt.receiptId) ?? 'secure';
  return {
    version: 1, receiptId: receipt.receiptId, specimenId: receipt.specimenId, sourceId: receipt.sourceId,
    speciesId: receipt.speciesId, partId: receipt.partId,
    shape: receipt.shape && shapes.includes(receipt.shape) ? receipt.shape : 'small',
    variant, elapsed: 0, duration: DURATION[variant], roarConsumed: ROAR[variant] === null,
    origin: { x: context.x, y: context.y }, facing: context.facing,
    startHealth: context.health, startDamage: context.damage, entryPose,
    entryHeldRotation: Math.atan2(Math.sin(receipt.heldRotation ?? 0), Math.cos(receipt.heldRotation ?? 0)),
  };
}

/** Loading never emits an accent. A missing/false consumed marker after the
 * cue is normalized to consumed, preventing replay after pause/save/reload. */
export function normalizeHuntTrophyVictoryV282(value: unknown): HuntTrophyVictoryStateV282 | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<HuntTrophyVictoryStateV282>;
  if (raw.version !== 1 || ![raw.receiptId, raw.specimenId, raw.sourceId, raw.speciesId, raw.partId].every(validId) ||
    !raw.variant || !Object.hasOwn(DURATION, raw.variant) || !raw.shape || !shapes.includes(raw.shape) ||
    raw.facing !== 1 && raw.facing !== -1 || !raw.origin ||
    ![raw.elapsed, raw.duration, raw.origin.x, raw.origin.y, raw.startHealth, raw.startDamage].every(Number.isFinite) ||
    raw.duration !== DURATION[raw.variant] || raw.elapsed! < 0 || raw.elapsed! >= raw.duration ||
    raw.startHealth! <= 0 || raw.startDamage! < 0 || typeof raw.roarConsumed !== 'boolean' ||
    raw.entryHeldRotation !== undefined && (!Number.isFinite(raw.entryHeldRotation) || Math.abs(raw.entryHeldRotation) > Math.PI * 4)) return null;
  const entryPose = normalizeHuntAnatomyPoseV282(raw.entryPose);
  if (!entryPose) return null;
  const marker = ROAR[raw.variant];
  return {
    version: 1, receiptId: raw.receiptId!, specimenId: raw.specimenId!, sourceId: raw.sourceId!,
    speciesId: raw.speciesId!, partId: raw.partId!, shape: raw.shape, variant: raw.variant,
    elapsed: raw.elapsed!, duration: raw.duration, roarConsumed: raw.roarConsumed || marker === null || raw.elapsed! >= marker,
    origin: { x: raw.origin.x, y: raw.origin.y }, facing: raw.facing,
    startHealth: raw.startHealth!, startDamage: raw.startDamage!, entryPose,
    entryHeldRotation: Math.atan2(Math.sin(raw.entryHeldRotation ?? 0), Math.cos(raw.entryHeldRotation ?? 0)),
  };
}

/** The object preserves its work-frame orientation at the receipt. Its own
 * smooth settling is separate from the hand's native rig interpolation. */
export function sampleHuntTrophyRotationV282(state: HuntTrophyVictoryStateV282): number {
  const settleSeconds = state.variant === 'secure' ? state.duration : .55;
  return state.entryHeldRotation * (1 - huntSmoothV282(state.elapsed / settleSeconds));
}

export function stepHuntTrophyVictoryV282(previous: HuntTrophyVictoryStateV282 | null, deltaSeconds: number,
  context: HuntTrophyVictoryContextV282,
): HuntTrophyVictoryStepV282 {
  if (!previous) return { state: null, roar: false, completed: false, interrupted: false };
  if (!available(context) || context.facing !== previous.facing || context.health < previous.startHealth ||
    context.damage > previous.startDamage || Math.hypot(context.x - previous.origin.x, context.y - previous.origin.y) > 1.5)
    return { state: null, roar: false, completed: false, interrupted: true };
  if (context.paused || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0)
    return { state: previous, roar: false, completed: false, interrupted: false };
  const elapsed = Math.min(previous.duration, previous.elapsed + deltaSeconds), marker = ROAR[previous.variant];
  const roar = !previous.roarConsumed && marker !== null && previous.elapsed < marker && elapsed >= marker;
  const state = { ...previous, elapsed, roarConsumed: previous.roarConsumed || roar || marker === null };
  const completed = elapsed >= previous.duration;
  return { state: completed ? null : state, roar, completed, interrupted: false };
}

/** The native rig and loaded anatomy provide every joint, sole and hand.
 * Small pieces are inspected near the chest/face; heavy pieces receive the
 * free palm beneath the same held attachment instead of changing hands. */
export function solveHuntTrophyVictoryRigV282(input: HunterRigInput, state: HuntTrophyVictoryStateV282,
  retargetFrame: HuntAnatomyRetargetV282 = identity, options: { reducedMotion?: boolean } = {},
): HunterRigFrame {
  const base = huntStillRigInputV282({ ...input, facing: state.facing });
  const elapsed = Math.max(0, Math.min(state.duration, state.elapsed));
  if (elapsed === 0) return retargetFrame(solveHunterRig({ ...base,
    rootOffset: state.entryPose.rootOffset, jointRotations: state.entryPose.joints }));
  const quiet: HuntAnatomyPoseV282 = { rootOffset: { x: 0, y: 0 }, joints: {} };
  if (state.variant === 'secure') return solveHuntPlantedPoseV282(base,
    mixHuntAnatomyPoseV282(state.entryPose, quiet, huntSmoothV282(elapsed / state.duration)), retargetFrame);
  const progress = elapsed / state.duration, rise = huntSmoothV282(elapsed / .68);
  // The real 2.1-second voice finishes before the two vocal poses settle.
  const exitStart = state.variant === 'inspect' ? .73 : 1 - .55 / state.duration;
  const exit = huntSmoothV282((progress - exitStart) / (1 - exitStart));
  const small = state.shape === 'small', heavy = state.shape === 'heavy';
  const authored: HuntAnatomyPoseV282 = {
    rootOffset: { x: state.variant === 'present' ? 3 : 0, y: state.variant === 'inspect' ? 7 : 6 },
    joints: { pelvis: 0, torso: state.variant === 'raise' ? -.055 : state.variant === 'present' ? .045 : .09,
      head: state.variant === 'inspect' ? .20 : -.20,
      armBackUpper: state.variant === 'raise' ? .16 : .02, armBackLower: state.variant === 'raise' ? -.08 : .08 },
  };
  const body = solveHuntPlantedPoseV282(base, authored, retargetFrame);
  const inspectMotion = options.reducedMotion ? 0 : Math.sin(huntSmoothV282((progress - .34) / .39) * Math.PI) * .10;
  const direction = small ? (state.variant === 'raise' ? -1.60 : -1.95 + inspectMotion)
    : state.variant === 'raise' ? -1.05 : state.variant === 'present' ? -.15 : -.65 + inspectMotion;
  const authoredTarget = huntArmTargetV282(body, 'front', direction,
    small ? .52 : heavy ? .68 : state.variant === 'raise' ? .84 : .76);
  const target = heavy ? huntSupportedTrophyTargetsV282(body, authoredTarget)?.front ?? authoredTarget : authoredTarget;
  const front = reachableHuntHandTargetV282(body, target);
  let back: { target: RigPoint; weight: number } | null = null;
  if (heavy) {
    const scale = Math.hypot(body.bones.root.a, body.bones.root.b);
    const under = { x: front.x - state.facing * 12 * scale, y: front.y + 16 * scale };
    back = { target: reachableHuntHandTargetV282(body, under, 'back'), weight: 1 };
  }
  const held = solveHuntHandTargetsV282(base, body, front, back, retargetFrame);
  const heldPose = captureHuntAnatomyPoseV282(base, held, retargetFrame);
  // Blend whole local poses, not a changing IK solution multiplied by a
  // fading weight. The latter can flip its shortest-angle branch while the
  // arm returns, even when the target itself moves continuously.
  return solveHuntPlantedPoseV282(base,
    mixHuntAnatomyPoseV282(mixHuntAnatomyPoseV282(state.entryPose, heldPose, rise), quiet, exit), retargetFrame);
}
