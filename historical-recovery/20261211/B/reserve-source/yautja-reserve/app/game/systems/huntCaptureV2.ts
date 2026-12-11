import type { MissionResult } from '../types';
import type { HuntCaptureReturnV2 } from './huntCaptureReturnV2';
import { evaluateReserveCaptureOccurrenceV2, reserveCaptureDefinitionV2, reserveCaptureHistoricalNamedV242, RESERVE_CAPTURE_SOURCE_LOCATIONS_V2, RESERVE_CAPTURE_SOURCES_V2,
  type ReserveCaptureOccurrenceV2, type ReserveCaptureProfileV2, type ReserveCaptureSourceV2 } from './reserveCaptureCatalogueV2';

/** HuntCanvas also hosts explicitly transferred native profiles in a fresh
 * capture expedition; no original quest actor is removed by this adapter. */
export type HuntCaptureProfileSourceV2 = ReserveCaptureSourceV2;
export interface ReserveCaptureExpeditionConfigV2 {
  version: 2; ownerCreatedAt: string; sourceBatch: number; sourceRunId: string;
  profileSource: HuntCaptureProfileSourceV2; profileDefinitionId: string;
  actorId: string; generation: 1; origin: string; sourceLocationId: string; capacity: 1;
}
export interface HuntCaptureNetWitnessV2 {
  trapId: string; tick: number; expiresTick: number; targetHealth: number; targetMaxHealth: number; x: number; y: number;
}
export interface HuntCaptureSecureWitnessV2 {
  tick: number; targetHealth: number; hunterX: number; hunterY: number; targetX: number; targetY: number;
}
export interface HuntCaptureBoardWitnessV2 {
  tick: number; dropShipPhase: 'complete'; hunterHealth: number; extractionX: number; extractionY: number;
}
export interface HuntCaptureRuntimeV2 {
  version: 2; config: ReserveCaptureExpeditionConfigV2;
  hostility: ReserveCaptureOccurrenceV2['hostilityWitness'] | null;
  net: HuntCaptureNetWitnessV2 | null; secure: HuntCaptureSecureWitnessV2 | null;
}
export interface HuntCaptureWitnessV2 extends HuntCaptureRuntimeV2 {
  net: HuntCaptureNetWitnessV2; secure: HuntCaptureSecureWitnessV2; board: HuntCaptureBoardWitnessV2;
}
export interface HuntCaptureDeliveryV2 {
  version: 2; kind: 'hunt'; profileSource: HuntCaptureProfileSourceV2; profileDefinitionId: string;
  sourceRunId: string; sourceBatch: number; actorId: string; generation: number;
  captureTick: number; extractionTick: number; origin: string; sourceLocationId: string; method: 'net'; witness: HuntCaptureWitnessV2;
}
export type HuntCaptureResultV2 = MissionResult & { reserveCaptureDeliveryV2?: HuntCaptureDeliveryV2; reserveCaptureReturnV2?: HuntCaptureReturnV2 };
export const HUNT_CAPTURE_REACH_V2 = 145;
export const HUNT_CAPTURE_TICKS_V2 = 60;
export const huntCaptureTickV2 = (elapsed: number) => Math.round(elapsed * HUNT_CAPTURE_TICKS_V2);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min = 0, max = 1_000_000_000): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1_000_000;
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 180 && !/[\u0000-\u001f]/.test(value);
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

/** Fixed authored destinations for profiles without one native world. This is
 * a new repeatable encounter, never a named character borrowed from a quest. */
const BASE_LOCATIONS: Readonly<Record<string, string>> = Object.freeze({
  'rifle-soldier': 'oseris-iv', scout: 'oseris-iv', heavy: 'oseris-iv',
  'cryostalker-runner': 'nivalis-k', 'cryostalker-brute': 'nivalis-k',
  'razor-hound': 'cinder-12', 'bad-blood-initiate': 'cinder-12',
});
export function huntCaptureLocationV2(profile: ReserveCaptureProfileV2): string | null {
  if (profile.source === 'hunt-base') return BASE_LOCATIONS[profile.definitionId] ?? null;
  const native = Object.entries(RESERVE_CAPTURE_SOURCE_LOCATIONS_V2).find(([, origin]) => origin === profile.nativeOrigin)?.[0];
  if (native) return native;
  // The six authored interplanetary profiles are actually in the planetary
  // encounter deck. This dedicated meeting locates them on Oseris-IV.
  return profile.source === 'hunt-ecology-v8' && [
    'common--interplanetary-scavenger', 'common--spore-tick', 'common--colonial-patrol',
    'common--weyland-security-synth', 'common--wandering-xeno-drone', 'common--bad-blood-scout',
  ].includes(profile.definitionId) ? 'oseris-iv' : null;
}
function captureConfigV2(owner: string, sourceBatch: number, profileSource: unknown, profileDefinitionId: unknown,
  historical: boolean): ReserveCaptureExpeditionConfigV2 | null {
  if (!text(owner) || !integer(sourceBatch, 1, 1_000_000) || !RESERVE_CAPTURE_SOURCES_V2.includes(profileSource as ReserveCaptureSourceV2)) return null;
  const profile = reserveCaptureDefinitionV2(profileSource, profileDefinitionId);
  if (!profile || !['eligible', 'requires-combat-proof'].includes(profile.eligibility)
    && !(historical && reserveCaptureHistoricalNamedV242(profile.source, profile.definitionId))) return null;
  const location = huntCaptureLocationV2(profile);
  if (!location) return null;
  return { version: 2, ownerCreatedAt: owner, sourceBatch, sourceRunId: `reserve-capture:${owner}:${sourceBatch}`,
    profileSource: profile.source as HuntCaptureProfileSourceV2, profileDefinitionId: profile.definitionId,
    actorId: `capture-quarry:${sourceBatch}:1`, generation: 1,
    origin: RESERVE_CAPTURE_SOURCE_LOCATIONS_V2[location], sourceLocationId: location, capacity: 1 };
}
export function createHuntCaptureConfigV2(owner: string, sourceBatch: number, profileSource: unknown, profileDefinitionId: unknown): ReserveCaptureExpeditionConfigV2 | null {
  return captureConfigV2(owner, sourceBatch, profileSource, profileDefinitionId, false);
}
export function readHuntCaptureConfigV2(raw: unknown): ReserveCaptureExpeditionConfigV2 | null {
  if (!record(raw) || !exact(raw, ['version', 'ownerCreatedAt', 'sourceBatch', 'sourceRunId', 'profileSource', 'profileDefinitionId',
    'actorId', 'generation', 'origin', 'sourceLocationId', 'capacity']) || typeof raw.ownerCreatedAt !== 'string' || typeof raw.sourceBatch !== 'number') return null;
  // Reading a published configuration does not authorize a new departure.
  // The campaign writer replays every start through createHuntCaptureConfigV2.
  const config = captureConfigV2(raw.ownerCreatedAt, raw.sourceBatch, raw.profileSource, raw.profileDefinitionId, true);
  return config && Object.entries(config).every(([key, value]) => raw[key] === value) ? config : null;
}
export function huntCaptureOccurrenceV2(config: ReserveCaptureExpeditionConfigV2, hostility: HuntCaptureRuntimeV2['hostility']): ReserveCaptureOccurrenceV2 {
  const profile = reserveCaptureDefinitionV2(config.profileSource, config.profileDefinitionId)!;
  return { source: config.profileSource, definitionId: config.profileDefinitionId, runtimeId: config.actorId,
    runId: config.sourceRunId, generation: config.generation, origin: config.origin, sourceLocationId: config.sourceLocationId,
    authoredRole: profile.bodyKind === 'human' || profile.bodyKind === 'yautja' || profile.bodyKind === 'synthetic' || profile.bodyKind === 'alien' ? 'hostile' : 'wild',
    repeatable: true, unique: false, questBlocking: false, mandatoryDeath: false, rescueSubject: false, noncombatant: false, allied: false, simulated: false,
    combatEvidence: hostility ? 'witnessed-hostility' : profile.bodyKind === 'human' || profile.bodyKind === 'yautja' || profile.bodyKind === 'alien' ? 'authored-armed' : 'not-required',
    ...(hostility ? { hostilityWitness: hostility } : {}) };
}
export function createHuntCaptureRuntimeV2(config: ReserveCaptureExpeditionConfigV2): HuntCaptureRuntimeV2 {
  return { version: 2, config, hostility: null, net: null, secure: null };
}
/** A canonical pre-existing configuration keeps its original physical run and
 * receipts. No occurrence flag can request this compatibility path, and the
 * writer cannot issue one of these configurations from a new start command. */
function recordedCaptureAdmissibleV2(config: ReserveCaptureExpeditionConfigV2, hostility: HuntCaptureRuntimeV2['hostility']): boolean {
  if (!readHuntCaptureConfigV2(config)) return false;
  return evaluateReserveCaptureOccurrenceV2(huntCaptureOccurrenceV2(config, hostility)).admissible
    || reserveCaptureHistoricalNamedV242(config.profileSource, config.profileDefinitionId);
}
function readHostility(raw: unknown, actorId: string): HuntCaptureRuntimeV2['hostility'] | undefined {
  if (raw === null) return null;
  if (!record(raw) || !exact(raw, ['actorId', 'target', 'tick']) || raw.actorId !== actorId || raw.target !== 'player' || !integer(raw.tick)) return undefined;
  return { actorId, target: 'player', tick: raw.tick };
}
function readNet(raw: unknown): HuntCaptureNetWitnessV2 | null {
  if (!record(raw) || !exact(raw, ['trapId', 'tick', 'expiresTick', 'targetHealth', 'targetMaxHealth', 'x', 'y']) ||
      !text(raw.trapId) || !/^netgun:(0|[1-9][0-9]{0,8})$/.test(raw.trapId) || !integer(raw.tick) || !integer(raw.expiresTick, raw.tick + 1) || raw.expiresTick - raw.tick > 3600 ||
      !finite(raw.targetHealth) || !finite(raw.targetMaxHealth) || raw.targetHealth <= 0 || raw.targetHealth > raw.targetMaxHealth ||
      !finite(raw.x) || !finite(raw.y)) return null;
  return { trapId: raw.trapId, tick: raw.tick, expiresTick: raw.expiresTick, targetHealth: raw.targetHealth,
    targetMaxHealth: raw.targetMaxHealth, x: raw.x, y: raw.y };
}
function readSecure(raw: unknown, net: HuntCaptureNetWitnessV2): HuntCaptureSecureWitnessV2 | null {
  if (!record(raw) || !exact(raw, ['tick', 'targetHealth', 'hunterX', 'hunterY', 'targetX', 'targetY']) ||
      !integer(raw.tick, net.tick, net.expiresTick - 1) || !finite(raw.targetHealth) || raw.targetHealth <= 0 || raw.targetHealth > net.targetHealth ||
      !finite(raw.hunterX) || !finite(raw.hunterY) || !finite(raw.targetX) || !finite(raw.targetY) ||
      Math.hypot(raw.hunterX - raw.targetX, raw.hunterY - raw.targetY) > HUNT_CAPTURE_REACH_V2) return null;
  return { tick: raw.tick, targetHealth: raw.targetHealth, hunterX: raw.hunterX, hunterY: raw.hunterY, targetX: raw.targetX, targetY: raw.targetY };
}
export function normalizeHuntCaptureRuntimeV2(raw: unknown, expected?: ReserveCaptureExpeditionConfigV2): HuntCaptureRuntimeV2 | null {
  if (!record(raw) || !exact(raw, ['version', 'config', 'hostility', 'net', 'secure']) || raw.version !== 2) return null;
  const config = readHuntCaptureConfigV2(raw.config);
  if (!config || expected && !same(config, expected)) return null;
  const hostility = readHostility(raw.hostility, config.actorId), net = raw.net === null ? null : readNet(raw.net);
  if (hostility === undefined || raw.net !== null && !net) return null;
  const secure = raw.secure === null ? null : net && readSecure(raw.secure, net);
  if (raw.secure !== null && !secure || secure && hostility && hostility.tick > secure.tick) return null;
  const runtime = { version: 2 as const, config, hostility, net, secure };
  if (secure && !recordedCaptureAdmissibleV2(config, hostility)) return null;
  return runtime;
}
export function recordHuntCaptureNetV2(runtime: HuntCaptureRuntimeV2, event: HuntCaptureNetWitnessV2): HuntCaptureRuntimeV2 | null {
  if (runtime.secure || !readNet(event)) return null;
  return normalizeHuntCaptureRuntimeV2({ ...runtime, net: event });
}
export function secureHuntCaptureV2(runtime: HuntCaptureRuntimeV2, event: HuntCaptureSecureWitnessV2): HuntCaptureRuntimeV2 | null {
  const state = normalizeHuntCaptureRuntimeV2(runtime);
  if (!state || state.secure || !state.net || !readSecure(event, state.net) ||
      !recordedCaptureAdmissibleV2(state.config, state.hostility)) return null;
  return normalizeHuntCaptureRuntimeV2({ ...state, secure: event });
}
export function boardHuntCaptureV2(runtime: HuntCaptureRuntimeV2, board: HuntCaptureBoardWitnessV2): HuntCaptureDeliveryV2 | null {
  const state = normalizeHuntCaptureRuntimeV2(runtime);
  if (!state?.net || !state.secure) return null;
  const { config } = state;
  return readHuntCaptureDeliveryV2({ version: 2, kind: 'hunt', profileSource: config.profileSource,
    profileDefinitionId: config.profileDefinitionId, sourceRunId: config.sourceRunId, sourceBatch: config.sourceBatch,
    actorId: config.actorId, generation: config.generation, captureTick: state.secure.tick, extractionTick: board.tick,
    origin: config.origin, sourceLocationId: config.sourceLocationId, method: 'net', witness: { ...state, board } });
}
export function readHuntCaptureDeliveryV2(raw: unknown): HuntCaptureDeliveryV2 | null {
  if (!record(raw) || !exact(raw, ['version', 'kind', 'profileSource', 'profileDefinitionId', 'sourceRunId', 'sourceBatch',
    'actorId', 'generation', 'captureTick', 'extractionTick', 'origin', 'sourceLocationId', 'method', 'witness']) ||
      raw.version !== 2 || raw.kind !== 'hunt' || raw.method !== 'net' || !record(raw.witness) ||
      !exact(raw.witness, ['version', 'config', 'hostility', 'net', 'secure', 'board'])) return null;
  const { board, ...body } = raw.witness;
  const runtime = normalizeHuntCaptureRuntimeV2(body);
  if (!runtime?.net || !runtime.secure || !record(board) || !exact(board, ['tick', 'dropShipPhase', 'hunterHealth', 'extractionX', 'extractionY']) ||
      !integer(board.tick, runtime.secure.tick + 1) || board.dropShipPhase !== 'complete' || !finite(board.hunterHealth) || board.hunterHealth <= 0 ||
      !finite(board.extractionX) || !finite(board.extractionY)) return null;
  const config = runtime.config;
  for (const key of ['profileSource', 'profileDefinitionId', 'sourceRunId', 'sourceBatch', 'actorId', 'generation', 'origin', 'sourceLocationId'] as const)
    if (raw[key] !== config[key]) return null;
  if (raw.captureTick !== runtime.secure.tick || raw.extractionTick !== board.tick) return null;
  return { version: 2, kind: 'hunt', profileSource: config.profileSource, profileDefinitionId: config.profileDefinitionId,
    sourceRunId: config.sourceRunId, sourceBatch: config.sourceBatch, actorId: config.actorId, generation: config.generation,
    captureTick: runtime.secure.tick, extractionTick: board.tick, origin: config.origin, sourceLocationId: config.sourceLocationId, method: 'net',
    witness: { ...runtime, net: runtime.net, secure: runtime.secure, board: { tick: board.tick, dropShipPhase: 'complete',
      hunterHealth: board.hunterHealth, extractionX: board.extractionX, extractionY: board.extractionY } } };
}
