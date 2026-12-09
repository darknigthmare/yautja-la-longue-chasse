/** Evidence-driven continuation of the existing V147 Pister order.
 *
 * Detection radii, timings and progress credit are original game-design values,
 * not a claim about a film animal. This module has no actor-position lookup,
 * movement solver, combat effect, random generator or persistence side effect.
 * A trail point is an observation of an existing native trace, never a prey.
 */
import { FIELD_GADGET_OBSERVATION_SECONDS_V1, FIELD_GADGET_SAMPLE_SECONDS_V1,
  type FieldGadgetObservationV1, type FieldGadgetPointV1, type FieldGadgetTraceV1, type FieldGadgetsStateV1 } from "./fieldGadgetsV1";

export const HOUND_TRACKING_RULES_V4 = Object.freeze({
  detectionPx: 180, trackerBonusPx: 45, arrivalPx: 18, verticalReachPx: 42,
  memorySeconds: 8, sniffSeconds: 0.65, lostAfterSeconds: 5,
});

export type HoundTrackingPhaseV4 = "idle" | "seeking" | "following" | "sniffing" | "lost" | "blocked";
export type HoundTrackingBlockV4 = "obstacle" | "leash";
export interface HoundTrackingObservationV4 extends FieldGadgetObservationV1 {
  origin: "hound" | "wolf";
}
export interface HoundTrackingStateV4 {
  version: 4; runId: string; missionId: string; houndId: string; elapsed: number;
  phase: HoundTrackingPhaseV4; phaseSince: number;
  blockedReason: HoundTrackingBlockV4 | null;
  sourceId: string | null; signature: string | null;
  /** Last accepted calibration; its clock cannot be renewed by a reload. */
  sampledAt: number | null;
  target: HoundTrackingObservationV4 | null;
  /** Monotonic trail cursor, not a second enemy list. */
  lastReached: { traceId: string; createdAt: number } | null;
  searchSince: number; sniffUntil: number | null;
  /** One completed order at most, even if the hound follows many footprints. */
  credited: boolean;
}
export interface HoundTrackingContextV4 {
  runId: string; missionId: string; now: number; suspended?: boolean;
  tracking: boolean;
  hound: FieldGadgetPointV1 & { id: string; available: boolean; tracker?: boolean };
  traces: readonly FieldGadgetTraceV1[];
  sample: FieldGadgetsStateV1["sample"];
  observations: readonly FieldGadgetObservationV1[];
  cleanedIds: readonly string[];
  canSense: (from: FieldGadgetPointV1, to: FieldGadgetPointV1) => boolean;
  blocked: (target: FieldGadgetPointV1) => HoundTrackingBlockV4 | null;
}
export type HoundTrackingEventV4 =
  | { type: "evidence-reached"; sourceId: string; traceId: string; x: number; y: number; at: number; first: boolean }
  | { type: "trail-lost"; sourceId: string | null; at: number }
  | { type: "trail-blocked"; reason: HoundTrackingBlockV4; at: number }
  | { type: "tracking-interrupted"; at: number };
export interface HoundTrackingResultV4 { state: HoundTrackingStateV4; events: HoundTrackingEventV4[] }
export interface HoundTrackingScopeV4 { runId: string; missionId: string; houndId: string; now: number }

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) < 1e8;
const time = (value: unknown): value is number => finite(value) && value >= 0;
const id = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 160 && !/[\u0000-\u001f]/.test(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const point = (value: unknown): value is FieldGadgetPointV1 => object(value) && finite(value.x) && finite(value.y);
const distance = (a: FieldGadgetPointV1, b: FieldGadgetPointV1) => Math.hypot(a.x - b.x, a.y - b.y);
const phases: readonly HoundTrackingPhaseV4[] = ["idle", "seeking", "following", "sniffing", "lost", "blocked"];

export function createHoundTrackingV4(scope: HoundTrackingScopeV4): HoundTrackingStateV4 {
  if (!id(scope.runId) || !id(scope.missionId) || !id(scope.houndId) || !time(scope.now)) throw new Error("Identité de pistage invalide.");
  return { version: 4, runId: scope.runId, missionId: scope.missionId, houndId: scope.houndId,
    elapsed: scope.now, phase: "idle", phaseSince: scope.now, blockedReason: null,
    sourceId: null, signature: null, sampledAt: null, target: null, lastReached: null,
    searchSince: scope.now, sniffUntil: null, credited: false };
}

function validContext(state: HoundTrackingStateV4, context: HoundTrackingContextV4): boolean {
  return context.runId === state.runId && context.missionId === state.missionId && context.hound.id === state.houndId &&
    time(context.now) && context.now >= state.elapsed && point(context.hound) && Array.isArray(context.traces) &&
    Array.isArray(context.observations) && Array.isArray(context.cleanedIds) &&
    typeof context.canSense === "function" && typeof context.blocked === "function";
}
function live(trace: FieldGadgetTraceV1, now: number): boolean {
  return point(trace) && id(trace.id) && id(trace.sourceId) && trace.sourceId !== "hunter" && id(trace.signature) &&
    ["footprint", "blood", "residue", "corpse"].includes(trace.kind) && time(trace.createdAt) && trace.createdAt <= now &&
    time(trace.expiresAt) && trace.expiresAt > now;
}
function sameTrace(observation: FieldGadgetObservationV1, trace: FieldGadgetTraceV1): boolean {
  return observation.traceId === trace.id && observation.sourceId === trace.sourceId && observation.signature === trace.signature &&
    observation.createdAt === trace.createdAt && observation.x === trace.x && observation.y === trace.y;
}
function newerThan(trace: Pick<FieldGadgetObservationV1, "traceId" | "createdAt">, cursor: HoundTrackingStateV4["lastReached"]): boolean {
  return !cursor || trace.createdAt > cursor.createdAt || (trace.createdAt === cursor.createdAt && trace.traceId.localeCompare(cursor.traceId) > 0);
}
function phase(state: HoundTrackingStateV4, next: HoundTrackingPhaseV4, now: number,
  blockedReason: HoundTrackingBlockV4 | null = null): HoundTrackingStateV4 {
  return { ...state, phase: next, phaseSince: state.phase === next && state.blockedReason === blockedReason ? state.phaseSince : now, blockedReason };
}
function validSample(sample: FieldGadgetsStateV1["sample"], now: number): sample is NonNullable<FieldGadgetsStateV1["sample"]> {
  return !!sample && id(sample.signature) && id(sample.traceId) && time(sample.sampledAt) && sample.sampledAt <= now &&
    time(sample.expiresAt) && sample.expiresAt > now && sample.expiresAt - sample.sampledAt <= FIELD_GADGET_SAMPLE_SECONDS_V1 + 1e-6;
}

/** Local nose perception and already observed Wolf readings are the only inputs
 * that can create a waypoint. Even a Wolf reading must still match a real trace;
 * cleaned/expired evidence is never reconstructed from its owner's position. */
function observe(context: HoundTrackingContextV4, traces: readonly FieldGadgetTraceV1[]): HoundTrackingObservationV4[] {
  const found: HoundTrackingObservationV4[] = [];
  const range = HOUND_TRACKING_RULES_V4.detectionPx + (context.hound.tracker ? HOUND_TRACKING_RULES_V4.trackerBonusPx : 0);
  for (const trace of traces) {
    if (Math.abs(trace.y - context.hound.y) > HOUND_TRACKING_RULES_V4.verticalReachPx) continue;
    if (distance(context.hound, trace) <= range && context.canSense(context.hound, trace)) {
      found.push({ traceId: trace.id, sourceId: trace.sourceId, signature: trace.signature, x: trace.x, y: trace.y,
        createdAt: trace.createdAt, observedAt: context.now,
        expiresAt: Math.min(trace.expiresAt, context.now + HOUND_TRACKING_RULES_V4.memorySeconds), origin: "hound" });
      continue;
    }
    if (!validSample(context.sample, context.now) || trace.signature !== context.sample.signature) continue;
    const reading = context.observations.find(entry => sameTrace(entry, trace) && time(entry.observedAt) &&
      entry.observedAt >= entry.createdAt && entry.observedAt >= context.sample!.sampledAt && entry.observedAt <= context.now &&
      time(entry.expiresAt) && entry.expiresAt > context.now && entry.expiresAt <= trace.expiresAt &&
      entry.expiresAt <= context.sample!.expiresAt && entry.expiresAt <= entry.observedAt + FIELD_GADGET_OBSERVATION_SECONDS_V1 + 1e-6);
    if (reading) found.push({ traceId: reading.traceId, sourceId: reading.sourceId, signature: reading.signature,
      x: reading.x, y: reading.y, createdAt: reading.createdAt, observedAt: reading.observedAt,
      expiresAt: reading.expiresAt, origin: "wolf" });
  }
  return found;
}

/** Once per native simulation tick. Pause/foreign ownership/backward clocks
 * preserve the exact previous object; recall and injury erase the active trail.
 * The caller alone moves the existing hound and grants one order credit. */
export function stepHoundTrackingV4(previous: HoundTrackingStateV4, context: HoundTrackingContextV4): HoundTrackingResultV4 {
  if (!validContext(previous, context) || context.suspended) return { state: previous, events: [] };
  if (!context.tracking || !context.hound.available) return {
    state: createHoundTrackingV4({ runId: context.runId, missionId: context.missionId, houndId: context.hound.id, now: context.now }),
    events: previous.phase === "idle" ? [] : [{ type: "tracking-interrupted", at: context.now }],
  };
  let state = { ...previous, elapsed: context.now };
  const events: HoundTrackingEventV4[] = [];
  if (state.phase === "idle") state = phase({ ...state, searchSince: context.now }, "seeking", context.now);
  if (validSample(context.sample, context.now) && (state.sampledAt === null || context.sample.sampledAt > state.sampledAt)) {
    const changed = state.signature !== context.sample.signature;
    state = { ...state, signature: context.sample.signature, sampledAt: context.sample.sampledAt,
      ...(changed ? { sourceId: null, target: null, lastReached: null, sniffUntil: null, searchSince: context.now } : {}) };
    if (changed) state = phase(state, "seeking", context.now);
  }
  const traces = context.traces.filter(trace => live(trace, context.now) && !context.cleanedIds.includes(trace.id));
  const targetRemoved = !!state.target && (state.target.expiresAt <= context.now ||
    !traces.some(trace => sameTrace(state.target!, trace)));
  if (targetRemoved) state = { ...state, target: null, sniffUntil: null };
  if (state.phase === "sniffing" && state.target && state.sniffUntil !== null && context.now < state.sniffUntil) return { state, events };
  if (state.phase === "sniffing") state = { ...state, target: null, sniffUntil: null };

  if (!state.target) {
    const candidates = observe(context, traces).filter(entry => (!state.signature || entry.signature === state.signature) &&
      (!state.sourceId || entry.sourceId === state.sourceId) && newerThan(entry, state.lastReached));
    candidates.sort((a, b) => b.createdAt - a.createdAt || distance(context.hound, a) - distance(context.hound, b) || a.traceId.localeCompare(b.traceId));
    const next = candidates[0];
    if (next) state = { ...state, target: next, sourceId: next.sourceId, signature: next.signature, searchSince: context.now };
  }
  if (!state.target) {
    const lost = previous.phase === "lost" || targetRemoved || context.now - state.searchSince >= HOUND_TRACKING_RULES_V4.lostAfterSeconds;
    if (lost && previous.phase !== "lost") events.push({ type: "trail-lost", sourceId: state.sourceId, at: context.now });
    return { state: phase(state, lost ? "lost" : "seeking", context.now), events };
  }
  const blocked = context.blocked(state.target);
  if (blocked) {
    if (previous.phase !== "blocked" || previous.blockedReason !== blocked) events.push({ type: "trail-blocked", reason: blocked, at: context.now });
    return { state: phase(state, "blocked", context.now, blocked), events };
  }
  if (Math.abs(context.hound.x - state.target.x) <= HOUND_TRACKING_RULES_V4.arrivalPx &&
      Math.abs(context.hound.y - state.target.y) <= HOUND_TRACKING_RULES_V4.verticalReachPx) {
    const target = state.target;
    events.push({ type: "evidence-reached", sourceId: target.sourceId, traceId: target.traceId, x: target.x, y: target.y,
      at: context.now, first: !state.credited });
    state = phase({ ...state, credited: true, lastReached: { traceId: target.traceId, createdAt: target.createdAt },
      searchSince: context.now, sniffUntil: context.now + HOUND_TRACKING_RULES_V4.sniffSeconds }, "sniffing", context.now);
  } else state = phase(state, "following", context.now);
  return { state, events };
}

function copyObservation(value: HoundTrackingObservationV4): HoundTrackingObservationV4 {
  return { traceId: value.traceId, sourceId: value.sourceId, signature: value.signature, x: value.x, y: value.y,
    createdAt: value.createdAt, observedAt: value.observedAt, expiresAt: value.expiresAt, origin: value.origin };
}

/** Explicit recognized shape: no retained references or serialized event queue. */
export function snapshotHoundTrackingV4(state: HoundTrackingStateV4): HoundTrackingStateV4 {
  return { version: 4, runId: state.runId, missionId: state.missionId, houndId: state.houndId, elapsed: state.elapsed,
    phase: state.phase, phaseSince: state.phaseSince, blockedReason: state.blockedReason,
    sourceId: state.sourceId, signature: state.signature, sampledAt: state.sampledAt,
    target: state.target ? copyObservation(state.target) : null,
    lastReached: state.lastReached ? { traceId: state.lastReached.traceId, createdAt: state.lastReached.createdAt } : null,
    searchSince: state.searchSince, sniffUntil: state.sniffUntil, credited: state.credited };
}

/** Optional old saves have no V4 state. Invalid V4 data is rejected, never
 * repaired into a new trail or given a renewed observation lifetime. The native
 * bridge rechecks any restored waypoint against actual traces before moving. */
export function restoreHoundTrackingV4(raw: unknown, scope: HoundTrackingScopeV4): HoundTrackingStateV4 | null {
  if (!object(raw) || raw.version !== 4 || !id(scope.runId) || !id(scope.missionId) || !id(scope.houndId) || !time(scope.now) ||
      raw.runId !== scope.runId || raw.missionId !== scope.missionId || raw.houndId !== scope.houndId ||
      !time(raw.elapsed) || raw.elapsed > scope.now || !phases.includes(raw.phase as HoundTrackingPhaseV4) ||
      !time(raw.phaseSince) || raw.phaseSince > raw.elapsed || !time(raw.searchSince) || raw.searchSince > raw.elapsed ||
      typeof raw.credited !== "boolean" || (raw.sourceId !== null && (!id(raw.sourceId) || raw.sourceId === "hunter")) ||
      (raw.signature !== null && !id(raw.signature)) || (raw.sourceId !== null && raw.signature === null) ||
      (raw.sampledAt !== null && (!time(raw.sampledAt) || raw.sampledAt > raw.elapsed || raw.signature === null)) ||
      (raw.phase === "blocked" ? raw.blockedReason !== "leash" && raw.blockedReason !== "obstacle" : raw.blockedReason !== null)) return null;
  const targetPhase = raw.phase === "following" || raw.phase === "sniffing" || raw.phase === "blocked";
  if (targetPhase !== (raw.target !== null)) return null;
  if (raw.target !== null) {
    const target = raw.target;
    if (!object(target) || !point(target) || !id(target.traceId) || target.sourceId !== raw.sourceId || target.signature !== raw.signature ||
        (target.origin !== "hound" && target.origin !== "wolf") || !time(target.createdAt) || !time(target.observedAt) ||
        target.observedAt < target.createdAt || target.observedAt > raw.elapsed || !time(target.expiresAt) ||
        target.expiresAt <= raw.elapsed || target.expiresAt > target.observedAt + HOUND_TRACKING_RULES_V4.memorySeconds + 1e-6 ||
        (target.origin === "wolf" && (raw.sampledAt === null || target.observedAt < (raw.sampledAt as number) ||
          target.expiresAt > target.observedAt + FIELD_GADGET_OBSERVATION_SECONDS_V1 + 1e-6))) return null;
  }
  if (raw.lastReached !== null && (!object(raw.lastReached) || !id(raw.lastReached.traceId) || !time(raw.lastReached.createdAt) ||
      raw.lastReached.createdAt > raw.elapsed || !raw.credited || raw.sourceId === null)) return null;
  if (raw.phase === "sniffing") {
    if (!time(raw.sniffUntil) || raw.sniffUntil < raw.elapsed || raw.sniffUntil > raw.elapsed + HOUND_TRACKING_RULES_V4.sniffSeconds + 1e-6 ||
        !object(raw.target) || !object(raw.lastReached) || raw.lastReached.traceId !== raw.target.traceId || raw.lastReached.createdAt !== raw.target.createdAt ||
        !raw.credited) return null;
  } else if (raw.sniffUntil !== null) return null;
  if (raw.phase === "idle" && (raw.target !== null || raw.lastReached !== null || raw.sourceId !== null || raw.signature !== null ||
      raw.sampledAt !== null || raw.credited)) return null;
  if (object(raw.target) && object(raw.lastReached) && raw.phase !== "sniffing" &&
      !newerThan(raw.target as unknown as HoundTrackingObservationV4, raw.lastReached as unknown as NonNullable<HoundTrackingStateV4["lastReached"]>)) return null;
  return snapshotHoundTrackingV4(raw as unknown as HoundTrackingStateV4);
}

export interface HoundTrackingUiV4 { phase: HoundTrackingPhaseV4; label: string; detail: string; sourceId: string | null; target: FieldGadgetPointV1 | null }
export function houndTrackingUiV4(state: HoundTrackingStateV4 | null | undefined): HoundTrackingUiV4 {
  const phase = state?.phase ?? "idle";
  const label = { idle: "Pistage au repos", seeking: "Cherche une piste", following: "Suit les empreintes", sniffing: "Renifle une trace",
    lost: "Piste perdue", blocked: state?.blockedReason === "leash" ? "Piste hors de laisse" : "Piste bloquée" }[phase];
  const detail = phase === "lost" ? "Aucune nouvelle empreinte observée. Approche une autre trace ou rappelle le chien."
    : phase === "blocked" ? state?.blockedReason === "leash" ? "Rapproche-toi, allonge la laisse ou lâche la poignée."
      : "Un obstacle ferme le passage vers la trace observée."
    : phase === "seeking" ? "Le chien inspecte les traces proches ; un prélèvement Wolf peut préciser la signature."
    : phase === "following" || phase === "sniffing" ? "Le repère indique une empreinte constatée, sans localisation actuelle de la proie."
    : "L’ordre Pister utilise les traces réelles de la chasse.";
  return { phase, label, detail, sourceId: state?.sourceId ?? null,
    target: state?.target ? { x: state.target.x, y: state.target.y } : null };
}
