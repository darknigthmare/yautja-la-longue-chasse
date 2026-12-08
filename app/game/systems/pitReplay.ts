import {PIT_WORKBOOK_COMBAT_RECIPE_V112, PIT_WORKBOOK_COMBAT_STATE_VERSION_V112, isPitWorkbookRecipeV112 as isPitWorkbookRecipe} from './pitWorkbookCombatV112';
import {PIT_WORKBOOK_COMBAT_RECIPE_V109, PIT_WORKBOOK_COMBAT_STATE_VERSION_V109} from './pitWorkbookCombatV109';
import {PIT_WORKBOOK_COMBAT_RECIPE_V107, PIT_WORKBOOK_COMBAT_STATE_VERSION_V107, isPitWorkbookActionInputV107} from './pitWorkbookCombatV107';
import {PIT_WORKBOOK_COMBAT_RECIPE_V106, PIT_WORKBOOK_COMBAT_STATE_VERSION_V106, isPitWorkbookActionInputV106} from './pitWorkbookCombatV106';
import {PIT_WORKBOOK_COMBAT_RECIPE_V105, PIT_WORKBOOK_COMBAT_STATE_VERSION_V105} from './pitWorkbookCombatV105';
import { PIT_WORKBOOK_NORMALS_RECIPE_V104, PIT_WORKBOOK_NORMALS_STATE_VERSION_V104, ownsPitWorkbookNormalsV104 } from './pitWorkbookNormalsV104';
import { getPitUserVariant, normalizePitUserVariant } from './pitUserRoster';
import { PIT_JUNGLE_FINAL_DUEL_VARIANT } from './pitEquipmentV57';
import { isPitHoundVariantId, isPitTrackerTechniqueRecipe, type PitHoundVariantId } from './pitCompanion';
import { isPitStageJourneyForArena } from "./pitStageJourney";
import {
  createPitCombatState,
  PIT_ARENAS,
  PIT_FIGHTERS,
  PIT_STATE_VERSION,
  PIT_TICK_RATE,
  serializePitCombat,
  stepPitCombat,
  stepPitCombatV2Compatibility,
  stepPitCombatV4Compatibility,
  stepPitCombatV5Compatibility,
  stepPitCombatV6Compatibility,
  stepPitCombatV7Compatibility,
  stepPitCombatV8Compatibility,
  stepPitCombatV9Compatibility,
  stepPitCombatV10Compatibility,
  type PitCombatRules,
  type PitArenaId,
  type PitAttackKind,
  type PitCombatMode,
  type PitCombatState,
  type PitFighterId,
  type PitInput,
  type PitMatchPhase,
} from "./pitCombat";

export const PIT_REPLAY_VERSION = 3;
export const PIT_REPLAY_MAX_ENGINE_VERSION = PIT_WORKBOOK_COMBAT_STATE_VERSION_V112;
export const PIT_REPLAY_ENCODING = "input-rle-v3";
export const PIT_REPLAY_MAX_SERIALIZED_BYTES = 64 * 1024;
export const PIT_REPLAY_MAX_TICKS = PIT_TICK_RATE * 60 * 10;
export const PIT_REPLAY_MAX_SEGMENTS = 5_000;

const PIT_REPLAY_INPUT_BITS = 11;
const PIT_REPLAY_MAX_SEED = 0xffff_ffff;
const INVALID_REPLAY_MESSAGE = "Invalid or incompatible THE PIT replay.";

const INPUT_FLAGS = {
  left: 1 << 0,
  right: 1 << 1,
  down: 1 << 2,
  jump: 1 << 3,
  guardHigh: 1 << 4,
  guardLow: 1 << 5,
  throw: 1 << 6,
  resource: 1 << 10,
} as const;

const ATTACK_SHIFT = 7;
const ATTACK_CODE: Readonly<Record<PitAttackKind, number>> = {
  light: 1,
  medium: 2,
  heavy: 3,
  technique: 4,
};
const ATTACK_BY_CODE: Readonly<Record<number, PitAttackKind>> = {
  1: "light",
  2: "medium",
  3: "heavy",
  4: "technique",
};

const INPUT_KEYS = [
  "left",
  "right",
  "down",
  "jump",
  "guardHigh",
  "guardLow",
  "attack",
  "throw",
  "resource",
  "workbookAction",
] as const;
const BOOLEAN_INPUT_KEYS = [
  "left",
  "right",
  "down",
  "jump",
  "guardHigh",
  "guardLow",
  "throw",
  "resource",
] as const;
const REPLAY_KEYS = [
  "version",
  "engineVersion",
  "tickRate",
  "arenaId",
  "encoding",
  "seed",
  "rules",
  "fighters",
  "variants",
  "houndVariantId",
  "segments",
  "metadata",
] as const;
const METADATA_KEYS = [
  "ticks",
  "durationMs",
  "winnerId",
  "finalPhase",
  "completed",
  "finalFrame",
  "checksum",
] as const;

export type PitReplaySegment = readonly [ticks: number, inputPair: number];

export interface PitReplayMetadata {
  ticks: number;
  durationMs: number;
  winnerId: PitFighterId | null;
  finalPhase: PitMatchPhase;
  completed: boolean;
  finalFrame: number;
  checksum: string;
}

export interface PitReplay {
  houndVariantId?: PitHoundVariantId;
  version: typeof PIT_REPLAY_VERSION;
  engineVersion: 4 | 5 | 6 | 7 | 8 | 9 | 10 | typeof PIT_STATE_VERSION | typeof PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V112;
  tickRate: typeof PIT_TICK_RATE;
  arenaId: PitArenaId;
  encoding: typeof PIT_REPLAY_ENCODING;
  seed: number;
  rules: PitCombatRules;
  fighters: readonly [PitFighterId, PitFighterId];
  variants?: readonly [string | null, string | null];
  segments: readonly PitReplaySegment[];
  metadata: PitReplayMetadata;
}

export interface PitReplayRecordingOptions {
  houndVariantId?: PitHoundVariantId;
  fighters?: readonly [PitFighterId, PitFighterId];
  variants?: readonly [string | null, string | null];
  rules?: PitCombatRules;
  arenaId?: PitArenaId;
  seed?: number;
}

export interface PitReplayRecorder {
  readonly tickCount: number;
  readonly completed: boolean;
  readonly finished: boolean;
  append(inputs: readonly [PitInput, PitInput]): void;
  finish(): PitReplay;
}

export interface PitReplayTick {
  tick: number;
  inputs: readonly [PitInput, PitInput];
}

export type PitReplayReadResult =
  | { done: false; value: PitReplayTick }
  | { done: true; value: null };

export interface PitReplayReader {
  readonly tick: number;
  readonly totalTicks: number;
  readonly remainingTicks: number;
  readonly done: boolean;
  next(): PitReplayReadResult;
}

interface ValidatedReplay {
  replay: PitReplay;
  finalState: PitCombatState;
}

interface NormalizedRecordingOptions {
  houndVariantId?: PitHoundVariantId;
  fighters: readonly [PitFighterId, PitFighterId];
  variants?: readonly [string | null, string | null];
  rules: PitCombatRules;
  arenaId: PitArenaId;
  seed: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  const allowedKeys = new Set(allowed);
  return Object.keys(value).every((key) => allowedKeys.has(key));
}

function isIntegerBetween(value: unknown, minimum: number, maximum: number): value is number {
  return Number.isInteger(value) && (value as number) >= minimum && (value as number) <= maximum;
}

function isFighterId(value: unknown): value is PitFighterId {
  return typeof value === "string" && Object.hasOwn(PIT_FIGHTERS, value);
}

function isArenaId(value: unknown): value is PitArenaId {
  return typeof value === "string" && Object.hasOwn(PIT_ARENAS, value);
}

function isCombatMode(value: unknown): value is PitCombatMode {
  return value === "match" || value === "training";
}

function isMatchPhase(value: unknown): value is PitMatchPhase {
  return value === "round" || value === "round-over" || value === "match-over";
}

function serializedByteLength(serialized: string): number {
  return new TextEncoder().encode(serialized).byteLength;
}

/** V1 archives remain rejected. Published V2 archives migrate after their old checksum is verified. */
export type PitReplayRejectionCode =
  | "invalid-replay"
  | "legacy-version"
  | "future-version"
  | "incompatible-engine";

export class PitReplayCompatibilityError extends Error {
  readonly code: PitReplayRejectionCode;

  constructor(code: PitReplayRejectionCode = "invalid-replay") {
    super(INVALID_REPLAY_MESSAGE);
    this.name = "PitReplayCompatibilityError";
    this.code = code;
  }
}

function replayRejectionCode(value: unknown): PitReplayRejectionCode {
  if (!isRecord(value)) return "invalid-replay";
  if (typeof value.version === "number" && Number.isInteger(value.version)) {
    if (value.version < 2) return "legacy-version";
    if (value.version > PIT_REPLAY_VERSION) return "future-version";
  }
  if (value.version === PIT_REPLAY_VERSION &&
    value.engineVersion !== undefined &&
    value.engineVersion !== 4 && value.engineVersion !== 5 && value.engineVersion !== 6 && value.engineVersion !== 7 && value.engineVersion !== 8 && value.engineVersion !== 9 && value.engineVersion !== 10 && value.engineVersion !== PIT_STATE_VERSION && value.engineVersion !== PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) {
    return "incompatible-engine";
  }
  return "invalid-replay";
}

function replayError(code: PitReplayRejectionCode = "invalid-replay"): PitReplayCompatibilityError {
  return new PitReplayCompatibilityError(code);
}

function assertInput(input: unknown, engineVersion: number): asserts input is PitInput {
  if (!Number.isInteger(engineVersion) || engineVersion < 4 || engineVersion > PIT_REPLAY_MAX_ENGINE_VERSION) throw replayError('incompatible-engine');
  if (!isRecord(input) || !hasOnlyKeys(input, INPUT_KEYS)) throw replayError();
  for (const key of BOOLEAN_INPUT_KEYS) {
    if (input[key] !== undefined && typeof input[key] !== "boolean") throw replayError();
  }
  if (input.workbookAction !== undefined && (((engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) ? !isPitWorkbookActionInputV107(input.workbookAction) : engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 ? !isPitWorkbookActionInputV106(input.workbookAction) : engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 ||
    (input.workbookAction !== 'equipment' && input.workbookAction !== 'contact' && input.workbookAction !== 'counter')) || input.attack !== undefined)) throw replayError();
  if (input.attack !== undefined &&
    (typeof input.attack !== "string" || !(input.attack in ATTACK_CODE))) {
    throw replayError();
  }
}

function replayInputBits(engineVersion: number) { return engineVersion >= PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 ? 12 : PIT_REPLAY_INPUT_BITS; }
function replayInputMask(engineVersion: number) { return (1 << replayInputBits(engineVersion)) - 1; }
function replayInputFlags(engineVersion: number) { return {...INPUT_FLAGS, resource: 1 << (replayInputBits(engineVersion)-1)}; }
function validPackedInput(mask: unknown, engineVersion: number = PIT_STATE_VERSION): mask is number {
  if (!Number.isInteger(engineVersion) || engineVersion < 4 || engineVersion > PIT_REPLAY_MAX_ENGINE_VERSION) return false;
  if (!isIntegerBetween(mask, 0, replayInputMask(engineVersion))) return false;
  const attackCode = (mask >> ATTACK_SHIFT) & (engineVersion >= PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 ? 15 : 7);
  return attackCode <= ((engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) ? 12 : engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 ? 10 : engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 ? 7 : 4);
}
export function encodePitReplayInput(input: PitInput = {}, engineVersion: number = PIT_STATE_VERSION): number {
  assertInput(input, engineVersion);
  let mask = 0;
  for (const key of BOOLEAN_INPUT_KEYS) if (input[key]) mask |= replayInputFlags(engineVersion)[key];
  if (input.attack !== undefined) mask |= ATTACK_CODE[input.attack] << ATTACK_SHIFT;
  if (input.workbookAction !== undefined) mask |= ({equipment:5,contact:6,counter:7,projectile:8,shield:9,super:10,mine:11,shuriken:12}[input.workbookAction]) << ATTACK_SHIFT;
  return mask;
}
export function decodePitReplayInput(mask: number, engineVersion: number = PIT_STATE_VERSION): PitInput {
  if (!validPackedInput(mask, engineVersion)) throw replayError();
  const input: PitInput = {};
  for (const key of BOOLEAN_INPUT_KEYS) if ((mask & replayInputFlags(engineVersion)[key]) !== 0) input[key] = true;
  const attackCode = (mask >> ATTACK_SHIFT) & (engineVersion >= PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 ? 15 : 7);
  if (attackCode >= 5) input.workbookAction = ({5:'equipment',6:'contact',7:'counter',8:'projectile',9:'shield',10:'super',11:'mine',12:'shuriken'} as const)[attackCode as 5|6|7|8|9|10|11|12];
  else if (attackCode !== 0) input.attack = ATTACK_BY_CODE[attackCode];
  return input;
}
export function encodePitReplayInputs(inputs: readonly [PitInput, PitInput], engineVersion: number = PIT_STATE_VERSION): number {
  if (!Array.isArray(inputs) || inputs.length !== 2) throw replayError();
  return encodePitReplayInput(inputs[0], engineVersion) | (encodePitReplayInput(inputs[1], engineVersion) << replayInputBits(engineVersion));
}
export function decodePitReplayInputs(inputPair: number, engineVersion: number = PIT_STATE_VERSION): readonly [PitInput, PitInput] {
  const bits = replayInputBits(engineVersion);
  if (!isIntegerBetween(inputPair, 0, (1 << (bits * 2)) - 1)) throw replayError();
  return [decodePitReplayInput(inputPair & replayInputMask(engineVersion), engineVersion), decodePitReplayInput(inputPair >>> bits, engineVersion)];
}

function checksumSerializedCombat(serialized: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < serialized.length; index += 1) {
    hash ^= serialized.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function checksumCombatState(state: PitCombatState): string {
  return checksumSerializedCombat(serializePitCombat(state));
}

function checksumCombatStateForV2(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 2;
  delete canonical.pendingThrow;
  delete canonical.techniqueEffects;
  delete canonical.nextTechniqueEffectId;
  if (Array.isArray(canonical.fighters)) {
    for (const fighter of canonical.fighters) {
      if (isRecord(fighter)) delete fighter.techniqueStatus;
    }
  }
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function checksumCombatStateForV4(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 4;
  delete canonical.pendingThrow;
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function checksumCombatStateForV5(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 5;
  delete canonical.stageJourney;
  if (isRecord(canonical.rules)) delete canonical.rules.stageJourney;
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function checksumCombatStateForV6(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 6;
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function checksumCombatStateForV7(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 7;
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function checksumCombatStateForV8(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 8;
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function checksumCombatStateForV9(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 9;
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function checksumCombatStateForV10(state: PitCombatState): string {
  const canonical = JSON.parse(serializePitCombat(state)) as Record<string, unknown>;
  canonical.version = 10;
  return checksumSerializedCombat(JSON.stringify(canonical));
}

function metadataFor(state: PitCombatState, ticks: number, engineVersion: PitReplay['engineVersion'] = state.version): PitReplayMetadata {
  return {
    ticks,
    durationMs: Math.round((ticks * 1_000) / PIT_TICK_RATE),
    winnerId: state.matchWinnerId,
    finalPhase: state.phase,
    completed: state.phase === "match-over",
    finalFrame: state.frame,
    checksum: engineVersion === 4 ? checksumCombatStateForV4(state) : engineVersion === 5 ? checksumCombatStateForV5(state) : engineVersion === 6 ? checksumCombatStateForV6(state) : engineVersion === 7 ? checksumCombatStateForV7(state) : engineVersion === 8 ? checksumCombatStateForV8(state) : engineVersion === 9 ? checksumCombatStateForV9(state) : engineVersion === 10 ? checksumCombatStateForV10(state) : checksumCombatState(state),
  };
}

function equalMetadata(left: PitReplayMetadata, right: PitReplayMetadata): boolean {
  return left.ticks === right.ticks &&
    left.durationMs === right.durationMs &&
    left.winnerId === right.winnerId &&
    left.finalPhase === right.finalPhase &&
    left.completed === right.completed &&
    left.finalFrame === right.finalFrame &&
    left.checksum === right.checksum;
}

function replayVariants(fighters: readonly string[], value: unknown): readonly [string | null, string | null] | undefined | false {
  if (value !== undefined && (!Array.isArray(value) || value.length !== 2 || value.some((id, index) => id !== null && (typeof id !== 'string' || !getPitUserVariant(fighters[index], id))))) return false;
  const provided = value as readonly (string | null)[] | undefined;
  const variants = fighters.map((id, index) => normalizePitUserVariant(id, provided?.[index]) ?? null) as [string | null, string | null];
  return variants.some(Boolean) ? variants : undefined;
}
function normalizeRecordingOptions(options: PitReplayRecordingOptions): NormalizedRecordingOptions {
  if (!isRecord(options) || !hasOnlyKeys(options, ["fighters", "variants", "houndVariantId", "rules", "arenaId", "seed"])) throw replayError();
  const fighters = options.fighters ?? ["jungle-hunter", "berserker"];
  if (!Array.isArray(fighters) || fighters.length !== 2 || !isFighterId(fighters[0]) ||
    !isFighterId(fighters[1]) || fighters[0] === fighters[1]) {
    throw replayError();
  }
  const variants = replayVariants(fighters, options.variants);
  if (variants === false) throw replayError();
  if (options.houndVariantId !== undefined && (!isPitHoundVariantId(options.houndVariantId) || !fighters.includes('tracker'))) throw replayError();
  const rules = options.rules ?? { mode: "match" };
  if (!isRecord(rules) || !hasOnlyKeys(rules, ["mode", "stageJourney", "normalMoves", "trackerTechnique"]) || !isCombatMode(rules.mode)) throw replayError();
  if (rules.trackerTechnique !== undefined && (!isPitTrackerTechniqueRecipe(rules.trackerTechnique) || !fighters.includes('tracker'))) throw replayError();
  if (rules.normalMoves !== undefined && (!isPitWorkbookRecipe(rules.normalMoves) ||
    !fighters.some((id, slot) => ownsPitWorkbookNormalsV104(id, variants?.[slot])))) throw replayError();
  const arenaId = options.arenaId ?? "the-pit";
  if (!isArenaId(arenaId)) throw replayError();
  if (rules.stageJourney !== undefined && !isPitStageJourneyForArena(rules.stageJourney, arenaId)) throw replayError();
  const seed = options.seed ?? 0;
  if (!isIntegerBetween(seed, 0, PIT_REPLAY_MAX_SEED)) throw replayError();
  return {
    fighters: [fighters[0], fighters[1]],
    ...(variants ? { variants } : {}),
    ...(options.houndVariantId ? { houndVariantId: options.houndVariantId } : {}),
    rules: { mode: rules.mode, ...(isPitStageJourneyForArena(rules.stageJourney, arenaId) ? { stageJourney: rules.stageJourney } : {}), ...(rules.normalMoves ? {normalMoves: rules.normalMoves} : {}), ...(rules.trackerTechnique ? {trackerTechnique: rules.trackerTechnique} : {}) },
    arenaId,
    seed,
  };
}

function structuralReplay(value: unknown): PitReplay | null {
  if (!isRecord(value) || !hasOnlyKeys(value, REPLAY_KEYS) ||
    value.version !== PIT_REPLAY_VERSION ||
    (value.engineVersion !== 4 && value.engineVersion !== 5 && value.engineVersion !== 6 && value.engineVersion !== 7 && value.engineVersion !== 8 && value.engineVersion !== 9 && value.engineVersion !== 10 && value.engineVersion !== PIT_STATE_VERSION && value.engineVersion !== PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 && value.engineVersion !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) ||
    value.tickRate !== PIT_TICK_RATE ||
    !isArenaId(value.arenaId) ||
    value.encoding !== PIT_REPLAY_ENCODING ||
    !isIntegerBetween(value.seed, 0, PIT_REPLAY_MAX_SEED)) {
    return null;
  }

  if (!isRecord(value.rules) || !hasOnlyKeys(value.rules, value.engineVersion >= PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 ? ["mode", "stageJourney", "normalMoves", "trackerTechnique"] : value.engineVersion >= PIT_STATE_VERSION ? ["mode", "stageJourney", "trackerTechnique"] : value.engineVersion >= 6 ? ["mode", "stageJourney"] : ["mode"]) || !isCombatMode(value.rules.mode)) return null;
  if ((value.engineVersion === PIT_WORKBOOK_NORMALS_STATE_VERSION_V104) !== (value.rules.normalMoves === PIT_WORKBOOK_NORMALS_RECIPE_V104) ||
    (value.engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105) !== (value.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V105) ||
    (value.engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106) !== (value.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V106) ||
    (value.engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107) !== (value.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V107) ||
    (value.engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109) !== (value.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V109) ||
    (value.engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) !== (value.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V112)) return null;
  if (value.rules.stageJourney !== undefined && !isPitStageJourneyForArena(value.rules.stageJourney, value.arenaId)) return null;
  if (!Array.isArray(value.fighters) || value.fighters.length !== 2 ||
    !isFighterId(value.fighters[0]) || !isFighterId(value.fighters[1]) ||
    value.fighters[0] === value.fighters[1]) {
    return null;
  }
  const variants = replayVariants(value.fighters, value.variants);
  if (value.rules.trackerTechnique !== undefined && (!isPitTrackerTechniqueRecipe(value.rules.trackerTechnique) || !value.fighters.includes('tracker'))) return null;
  if (variants === false || (variants && value.engineVersion < 6)) return null;
  if (value.rules.normalMoves !== undefined && (!isPitWorkbookRecipe(value.rules.normalMoves) ||
    !value.fighters.some((id, slot) => ownsPitWorkbookNormalsV104(id, variants?.[slot])))) return null;
  if (value.engineVersion < 8 && variants?.includes(PIT_JUNGLE_FINAL_DUEL_VARIANT)) return null;
  if (value.houndVariantId !== undefined && (value.engineVersion < 7 || !isPitHoundVariantId(value.houndVariantId) || !value.fighters.includes('tracker'))) return null;
  if (!Array.isArray(value.segments) || value.segments.length > PIT_REPLAY_MAX_SEGMENTS) return null;

  let ticks = 0;
  let previousInputPair: number | null = null;
  const segments: PitReplaySegment[] = [];
  for (const segment of value.segments) {
    if (!Array.isArray(segment) || segment.length !== 2 ||
      !isIntegerBetween(segment[0], 1, PIT_REPLAY_MAX_TICKS) ||
      !isIntegerBetween(segment[1], 0, (1 << (replayInputBits(value.engineVersion as number)*2)) - 1)) {
      return null;
    }
    const [runTicks, inputPair] = segment;
    if (previousInputPair === inputPair || ticks + runTicks > PIT_REPLAY_MAX_TICKS) return null;
    try {
      decodePitReplayInputs(inputPair, value.engineVersion);
    } catch {
      return null;
    }
    ticks += runTicks;
    previousInputPair = inputPair;
    segments.push([runTicks, inputPair]);
  }

  if (!isRecord(value.metadata) || !hasOnlyKeys(value.metadata, METADATA_KEYS) ||
    !isIntegerBetween(value.metadata.ticks, 0, PIT_REPLAY_MAX_TICKS) ||
    value.metadata.ticks !== ticks ||
    !isIntegerBetween(value.metadata.durationMs, 0, Math.ceil((PIT_REPLAY_MAX_TICKS * 1_000) / PIT_TICK_RATE)) ||
    !(value.metadata.winnerId === null || isFighterId(value.metadata.winnerId)) ||
    !isMatchPhase(value.metadata.finalPhase) ||
    typeof value.metadata.completed !== "boolean" ||
    !isIntegerBetween(value.metadata.finalFrame, 0, PIT_REPLAY_MAX_TICKS) ||
    typeof value.metadata.checksum !== "string" || !/^[0-9a-f]{8}$/.test(value.metadata.checksum)) {
    return null;
  }
  if (value.metadata.winnerId !== null && !value.fighters.includes(value.metadata.winnerId)) return null;

  const replay: PitReplay = {
    version: PIT_REPLAY_VERSION,
    engineVersion: value.engineVersion,
    tickRate: PIT_TICK_RATE,
    arenaId: value.arenaId,
    encoding: PIT_REPLAY_ENCODING,
    seed: value.seed,
    rules: { mode: value.rules.mode, ...(isPitStageJourneyForArena(value.rules.stageJourney, value.arenaId) ? { stageJourney: value.rules.stageJourney } : {}), ...(value.rules.normalMoves ? {normalMoves: value.rules.normalMoves} : {}), ...(value.rules.trackerTechnique ? {trackerTechnique: value.rules.trackerTechnique} : {}) },
    fighters: [value.fighters[0], value.fighters[1]],
    ...(variants ? { variants } : {}),
    ...(isPitHoundVariantId(value.houndVariantId) ? { houndVariantId: value.houndVariantId } : {}),
    segments,
    metadata: {
      ticks: value.metadata.ticks,
      durationMs: value.metadata.durationMs,
      winnerId: value.metadata.winnerId,
      finalPhase: value.metadata.finalPhase,
      completed: value.metadata.completed,
      finalFrame: value.metadata.finalFrame,
      checksum: value.metadata.checksum,
    },
  };
  if (serializedByteLength(JSON.stringify(replay)) > PIT_REPLAY_MAX_SERIALIZED_BYTES) return null;
  return replay;
}

type PitCombatStepper = (
  state: PitCombatState,
  inputs: readonly [PitInput, PitInput],
) => PitCombatState;

function simulateReplay(
  replay: PitReplay,
  step: PitCombatStepper = replay.engineVersion === 4 ? stepPitCombatV4Compatibility : replay.engineVersion === 5 ? stepPitCombatV5Compatibility : replay.engineVersion === 6 ? stepPitCombatV6Compatibility : replay.engineVersion === 7 ? stepPitCombatV7Compatibility : replay.engineVersion === 8 ? stepPitCombatV8Compatibility : replay.engineVersion === 9 ? stepPitCombatV9Compatibility : replay.engineVersion === 10 ? stepPitCombatV10Compatibility : stepPitCombat,
): { state: PitCombatState; ticks: number } | null {
  let state = createPitReplayCombatState(replay);
  let processedTicks = 0;
  for (const [runTicks, inputPair] of replay.segments) {
    const inputs = decodePitReplayInputs(inputPair, replay.engineVersion);
    for (let runTick = 0; runTick < runTicks; runTick += 1) {
      if (state.phase === "match-over") return null;
      state = step(state, inputs);
      processedTicks += 1;
    }
  }
  return { state, ticks: processedTicks };
}

/** Validation and visible playback share the same recipe admission boundary. */
export function createPitReplayCombatState(replay: PitReplay): PitCombatState {
  return createPitCombatState(replay.fighters[0], replay.fighters[1], {
    ...replay.rules, arenaId: replay.arenaId, variants: replay.variants,
    houndVariantId: replay.houndVariantId, movesets: replay.engineVersion >= 11 ? 'current' : 'legacy',
  });
}

function migratePitReplayV2(value: unknown): PitReplay | null {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, REPLAY_KEYS) ||
    value.version !== 2 ||
    value.engineVersion !== 2 ||
    value.tickRate !== PIT_TICK_RATE ||
    value.arenaId !== "the-pit" ||
    value.encoding !== "input-rle-v2" ||
    !Array.isArray(value.fighters) ||
    value.fighters.length !== 2 ||
    (value.fighters[0] !== "jungle-hunter" && value.fighters[0] !== "berserker") ||
    (value.fighters[1] !== "jungle-hunter" && value.fighters[1] !== "berserker") ||
    value.fighters[0] === value.fighters[1]
  ) {
    return null;
  }
  const converted = structuralReplay({
    ...value,
    version: PIT_REPLAY_VERSION,
    engineVersion: 4,
    encoding: PIT_REPLAY_ENCODING,
  });
  if (!converted) return null;
  const legacySimulation = simulateReplay(
    converted,
    stepPitCombatV2Compatibility,
  );
  if (!legacySimulation) return null;
  const legacyMetadata: PitReplayMetadata = {
    ...metadataFor(legacySimulation.state, legacySimulation.ticks),
    checksum: checksumCombatStateForV2(legacySimulation.state),
  };
  if (!equalMetadata(converted.metadata, legacyMetadata)) return null;

  const currentSimulation = simulateReplay(converted);
  if (!currentSimulation) return null;
  return {
    ...converted,
    metadata: metadataFor(currentSimulation.state, currentSimulation.ticks, converted.engineVersion),
  };
}

function validateAndReplay(value: unknown): ValidatedReplay | null {
  const replay = migratePitReplayV2(value) ?? structuralReplay(value);
  if (!replay) return null;
  const simulated = simulateReplay(replay);
  if (!simulated) return null;
  const actualMetadata = metadataFor(simulated.state, simulated.ticks, replay.engineVersion);
  if (!equalMetadata(replay.metadata, actualMetadata)) return null;
  return { replay, finalState: simulated.state };
}

export function normalizePitReplay(value: unknown): PitReplay | null {
  return validateAndReplay(value)?.replay ?? null;
}

export function serializePitReplay(value: unknown): string {
  const replay = normalizePitReplay(value);
  if (!replay) throw replayError(replayRejectionCode(value));
  const serialized = JSON.stringify(replay);
  if (serializedByteLength(serialized) > PIT_REPLAY_MAX_SERIALIZED_BYTES) throw replayError();
  return serialized;
}

export function deserializePitReplay(serialized: string): PitReplay {
  if (typeof serialized !== "string" || serializedByteLength(serialized) > PIT_REPLAY_MAX_SERIALIZED_BYTES) {
    throw replayError();
  }
  let candidate: unknown;
  try {
    candidate = JSON.parse(serialized);
  } catch {
    throw replayError();
  }
  const replay = normalizePitReplay(candidate);
  if (!replay) throw replayError(replayRejectionCode(candidate));
  return replay;
}

class ReplayRecorder implements PitReplayRecorder {
  private readonly options: NormalizedRecordingOptions;
  private readonly segments: Array<[number, number]> = [];
  private state: PitCombatState;
  private sealedReplay: PitReplay | null = null;

  constructor(options: PitReplayRecordingOptions) {
    this.options = normalizeRecordingOptions(options);
    this.state = createPitCombatState(
      this.options.fighters[0],
      this.options.fighters[1],
      { ...this.options.rules, arenaId: this.options.arenaId, variants: this.options.variants, houndVariantId: this.options.houndVariantId },
    );
  }

  get tickCount(): number {
    return this.state.frame;
  }

  get completed(): boolean {
    return this.state.phase === "match-over";
  }

  get finished(): boolean {
    return this.sealedReplay !== null;
  }

  append(inputs: readonly [PitInput, PitInput]): void {
    if (this.sealedReplay || this.completed || this.tickCount >= PIT_REPLAY_MAX_TICKS) throw replayError();
    const inputPair = encodePitReplayInputs(inputs, this.state.version);
    const last = this.segments.at(-1);
    if (last?.[1] === inputPair) {
      last[0] += 1;
    } else {
      if (this.segments.length >= PIT_REPLAY_MAX_SEGMENTS) throw replayError();
      this.segments.push([1, inputPair]);
    }
    this.state = stepPitCombat(this.state, inputs);
  }

  finish(): PitReplay {
    if (this.sealedReplay) return this.sealedReplay;
    const replay: PitReplay = {
      version: PIT_REPLAY_VERSION,
      engineVersion: this.state.version,
      tickRate: PIT_TICK_RATE,
      arenaId: this.options.arenaId,
      encoding: PIT_REPLAY_ENCODING,
      seed: this.options.seed,
      rules: { ...this.options.rules },
      fighters: [...this.options.fighters],
      ...(this.options.variants ? { variants: [...this.options.variants] as [string | null, string | null] } : {}),
      ...(this.options.houndVariantId ? { houndVariantId: this.options.houndVariantId } : {}),
      segments: this.segments.map(([ticks, inputPair]) => [ticks, inputPair]),
      metadata: metadataFor(this.state, this.tickCount),
    };
    const validated = validateAndReplay(replay);
    if (!validated) throw replayError();
    this.sealedReplay = validated.replay;
    return this.sealedReplay;
  }
}

export function createPitReplayRecorder(options: PitReplayRecordingOptions = {}): PitReplayRecorder {
  return new ReplayRecorder(options);
}

export function recordPitReplay(
  frames: Iterable<readonly [PitInput, PitInput]>,
  options: PitReplayRecordingOptions = {},
): PitReplay {
  const recorder = createPitReplayRecorder(options);
  for (const inputs of frames) recorder.append(inputs);
  return recorder.finish();
}

class ReplayReader implements PitReplayReader {
  private segmentIndex = 0;
  private segmentTick = 0;
  private consumedTicks = 0;

  constructor(private readonly replay: PitReplay) {}

  get tick(): number {
    return this.consumedTicks;
  }

  get totalTicks(): number {
    return this.replay.metadata.ticks;
  }

  get remainingTicks(): number {
    return this.totalTicks - this.consumedTicks;
  }

  get done(): boolean {
    return this.consumedTicks >= this.totalTicks;
  }

  next(): PitReplayReadResult {
    if (this.done) return { done: true, value: null };
    const segment = this.replay.segments[this.segmentIndex];
    const value: PitReplayTick = {
      tick: this.consumedTicks,
      inputs: decodePitReplayInputs(segment[1], this.replay.engineVersion),
    };
    this.consumedTicks += 1;
    this.segmentTick += 1;
    if (this.segmentTick >= segment[0]) {
      this.segmentIndex += 1;
      this.segmentTick = 0;
    }
    return { done: false, value };
  }
}

export function createPitReplayReader(value: unknown): PitReplayReader {
  const replay = normalizePitReplay(value);
  if (!replay) throw replayError(replayRejectionCode(value));
  return new ReplayReader(replay);
}

/** Rendering playback must use the same rules as validation; V4 never gains V5 techs. */
export function stepPitReplayCombat(
  state: PitCombatState, inputs: readonly [PitInput, PitInput], engineVersion: PitReplay["engineVersion"],
): PitCombatState {
  if ((state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) !== (engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 && state.rules.normalMoves !== PIT_WORKBOOK_COMBAT_RECIPE_V112) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109) !== (engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 && state.rules.normalMoves !== PIT_WORKBOOK_COMBAT_RECIPE_V109) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107) !== (engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 && state.rules.normalMoves !== PIT_WORKBOOK_COMBAT_RECIPE_V107) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106) !== (engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 && state.rules.normalMoves !== PIT_WORKBOOK_COMBAT_RECIPE_V106) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105) !== (engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105) ||
    (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 && state.rules.normalMoves !== PIT_WORKBOOK_COMBAT_RECIPE_V105) ||
    (state.version === PIT_WORKBOOK_NORMALS_STATE_VERSION_V104) !== (engineVersion === PIT_WORKBOOK_NORMALS_STATE_VERSION_V104) ||
    (state.version === PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 && state.rules.normalMoves !== PIT_WORKBOOK_NORMALS_RECIPE_V104)) throw replayError('incompatible-engine');
  if (engineVersion === 4) return stepPitCombatV4Compatibility(state, inputs);
  if (engineVersion === 5) return stepPitCombatV5Compatibility(state, inputs);
  if (engineVersion === 6) return stepPitCombatV6Compatibility(state, inputs);
  if (engineVersion === 7) return stepPitCombatV7Compatibility(state, inputs);
  if (engineVersion === 8) return stepPitCombatV8Compatibility(state, inputs);
  if (engineVersion === 9) return stepPitCombatV9Compatibility(state, inputs);
  if (engineVersion === 10) return stepPitCombatV10Compatibility(state, inputs);
  if (engineVersion === PIT_STATE_VERSION || engineVersion === PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 || engineVersion === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) return stepPitCombat(state, inputs);
  throw replayError("incompatible-engine");
}

export function playPitReplay(value: unknown): PitCombatState {
  const validated = validateAndReplay(value);
  if (!validated) throw replayError(replayRejectionCode(value));
  return validated.finalState;
}
