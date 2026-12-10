/** Wolf's collecting syringe and dissolving liquid are attested props from AVPR.
 * Charges, timings, evidence lifetime and contact limits are game-design values.
 * The scene owns traces/corpses, noise, animation and durable writes. This pure
 * module never creates evidence or reads an unseen actor's current position. */
export type FieldGadgetIdV1 = "wolf-trace-syringe" | "wolf-cleaner";
export interface FieldGadgetPointV1 { readonly x: number; readonly y: number }
export interface FieldGadgetSlotV1 {
  readonly slotIndex: 0 | 1; readonly gearId: string;
  readonly charges: number; readonly cooldownRemainingSeconds: number;
}
export interface FieldGadgetTraceV1 extends FieldGadgetPointV1 {
  readonly id: string;
  readonly sourceId: string;
  readonly signature: string;
  readonly kind: "blood" | "footprint" | "residue" | "corpse";
  readonly createdAt: number;
  readonly expiresAt: number;
  readonly sampleable: boolean;
  readonly cleanable: boolean;
  /** Mission/objective protection, not the moral status of an enemy. */
  readonly protected?: boolean;
  /** A corpse may be removed only after the scene has resolved its trophy/loot. */
  readonly trophyResolved?: boolean;
}
export interface FieldGadgetContextV1 {
  readonly runId: string;
  readonly missionId: string;
  /** Simulation seconds, frozen by the scene during pause. */
  readonly now: number;
  readonly actor: FieldGadgetPointV1 & {
    readonly health: number; readonly alive: boolean; readonly grounded: boolean;
    readonly interrupted?: boolean;
  };
  readonly suspended?: boolean;
  /** A removed/damaged biomask stops calibration and new optical readings. */
  readonly scanEnabled?: boolean;
  readonly traces: readonly FieldGadgetTraceV1[];
  /** Existing arsenal slots are the sole authority for charges and cooldowns. */
  readonly slots: readonly FieldGadgetSlotV1[];
  readonly canSee: (from: FieldGadgetPointV1, to: FieldGadgetPointV1) => boolean;
}
export interface FieldGadgetObservationV1 extends FieldGadgetPointV1 {
  traceId: string; sourceId: string; signature: string;
  createdAt: number; observedAt: number; expiresAt: number;
}
export interface FieldGadgetOperationV1 {
  gadgetId: FieldGadgetIdV1; slotIndex: 0 | 1; targetId: string; targetCreatedAt: number;
  targetSignature: string; startedAt: number; completesAt: number;
  startPosition: FieldGadgetPointV1; startHealth: number;
}
export interface FieldGadgetsStateV1 {
  version: 1; runId: string; missionId: string; elapsed: number;
  operation: FieldGadgetOperationV1 | null;
  sample: { signature: string; traceId: string; sampledAt: number; expiresAt: number } | null;
  observations: FieldGadgetObservationV1[];
  cleanedIds: string[];
  nextScanAt: number;
  sequence: number;
}
export type FieldGadgetEventV1 =
  | { kind: "sampled"; id: string; traceId: string; signature: string; at: number }
  | { kind: "cleaned"; id: string; traceId: string; sourceId: string; traceKind: FieldGadgetTraceV1["kind"]; at: number }
  | { kind: "noise"; id: string; x: number; y: number; at: number; radius: number; loudness: number }
  | { kind: "interrupted"; id: string; gadgetId: FieldGadgetIdV1; at: number };
export type FieldGadgetCommandV1 = { kind: "sample" | "clean"; targetId: string } | { kind: "cancel" };
export interface FieldGadgetResultV1 {
  state: FieldGadgetsStateV1; accepted: boolean; message: string; events: FieldGadgetEventV1[];
  /** Candidate only: the arsenal bridge commits this debit with the new state. */
  consumption: { slotIndex: 0 | 1; gadgetId: FieldGadgetIdV1; targetId: string; target: FieldGadgetPointV1 } | null;
}

export const FIELD_GADGET_RULES_V1 = Object.freeze({
  "wolf-trace-syringe": Object.freeze({ name: "Seringue de traçage de Wolf", charges: 3, seconds: 1.6, contactPx: 86 }),
  "wolf-cleaner": Object.freeze({ name: "Liquide dissolvant de Wolf", charges: 2, seconds: 1.8, contactPx: 86 }),
});
export const FIELD_GADGET_SCAN_RANGE_V1 = 520;
export const FIELD_GADGET_SAMPLE_SECONDS_V1 = 45;
export const FIELD_GADGET_OBSERVATION_SECONDS_V1 = 6;
const MAX_OBSERVATIONS = 64;
const MAX_CLEANED = 256;
const ids: readonly FieldGadgetIdV1[] = ["wolf-trace-syringe", "wolf-cleaner"];
export function isFieldGadgetV1(value: string): value is FieldGadgetIdV1 { return ids.includes(value as FieldGadgetIdV1); }
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) < 1e8;
const id = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 160 && !/[\u0000-\u001f]/.test(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const point = (value: unknown): value is FieldGadgetPointV1 => object(value) && finite(value.x) && finite(value.y);
const distance = (a: FieldGadgetPointV1, b: FieldGadgetPointV1) => Math.hypot(a.x - b.x, a.y - b.y);
const result = (state: FieldGadgetsStateV1, accepted: boolean, message = "", events: FieldGadgetEventV1[] = []): FieldGadgetResultV1 =>
  ({ state, accepted, message, events, consumption: null });
function contextValid(state: FieldGadgetsStateV1, context: FieldGadgetContextV1): boolean {
  return state.runId === context.runId && state.missionId === context.missionId && finite(context.now) &&
    context.now >= state.elapsed && point(context.actor) && finite(context.actor.health) &&
    Array.isArray(context.traces) && Array.isArray(context.slots) && typeof context.canSee === "function";
}
function availableSlot(gadgetId: FieldGadgetIdV1, context: FieldGadgetContextV1, slotIndex?: 0 | 1) {
  return context.slots.find(slot => slot.gearId === gadgetId && (slotIndex === undefined || slot.slotIndex === slotIndex) &&
    (slot.slotIndex === 0 || slot.slotIndex === 1) && Number.isSafeInteger(slot.charges) && slot.charges > 0 &&
    finite(slot.cooldownRemainingSeconds) && slot.cooldownRemainingSeconds === 0);
}
function liveTrace(trace: FieldGadgetTraceV1, now: number): boolean {
  return point(trace) && id(trace.id) && id(trace.sourceId) && id(trace.signature) &&
    ["blood", "footprint", "residue", "corpse"].includes(trace.kind) && finite(trace.createdAt) && finite(trace.expiresAt) &&
    trace.createdAt >= 0 && trace.createdAt <= now && trace.expiresAt > now;
}
function availableTrace(state: FieldGadgetsStateV1, targetId: string, context: FieldGadgetContextV1) {
  return context.traces.find(trace => trace.id === targetId && liveTrace(trace, context.now) && !state.cleanedIds.includes(trace.id));
}
function contact(state: FieldGadgetsStateV1, gadgetId: FieldGadgetIdV1, trace: FieldGadgetTraceV1, context: FieldGadgetContextV1): boolean {
  if (!context.actor.alive || context.actor.health <= 0 || !context.actor.grounded || context.actor.interrupted ||
      distance(context.actor, trace) > FIELD_GADGET_RULES_V1[gadgetId].contactPx || !context.canSee(context.actor, trace)) return false;
  if (gadgetId === "wolf-trace-syringe") return trace.sampleable === true && context.scanEnabled !== false;
  return trace.cleanable === true && !trace.protected &&
    (trace.kind !== "corpse" || trace.trophyResolved === true) && state.cleanedIds.length < MAX_CLEANED;
}
function expire(state: FieldGadgetsStateV1, now: number): FieldGadgetsStateV1 {
  const sample = state.sample && state.sample.expiresAt > now ? state.sample : null;
  return { ...state, elapsed: now, sample,
    observations: sample ? state.observations.filter(observation => observation.expiresAt > now && observation.signature === sample.signature &&
      !state.cleanedIds.includes(observation.traceId)) : [] };
}

/** Creation grants no equipment or supplies. Arsenal remains the only stock. */
export function createFieldGadgetsV1(runId: string, missionId: string): FieldGadgetsStateV1 {
  if (!id(runId) || !id(missionId)) throw new Error("Identité de chasse invalide.");
  return { version: 1, runId, missionId, elapsed: 0, operation: null, sample: null,
    observations: [], cleanedIds: [], nextScanAt: 0, sequence: 0 };
}

export function commandFieldGadgetV1(previous: FieldGadgetsStateV1, command: FieldGadgetCommandV1,
  context: FieldGadgetContextV1): FieldGadgetResultV1 {
  if (!contextValid(previous, context) || context.suspended) return result(previous, false, "Gadget indisponible dans cette scène.");
  const state = expire(previous, context.now);
  if (command.kind === "cancel") return result({ ...state, operation: null }, !!state.operation, "Manipulation interrompue ; aucune charge utilisée.");
  if (state.operation) return result(state, false, "Termine ou annule la manipulation en cours.");
  if (command.kind !== "sample" && command.kind !== "clean") return result(state, false, "Commande inconnue.");
  const gadgetId = command.kind === "sample" ? "wolf-trace-syringe" : "wolf-cleaner";
  const trace = availableTrace(state, command.targetId, context);
  if (!trace || !contact(state, gadgetId, trace, context)) return result(state, false,
    command.kind === "sample" ? "Approche une trace fraîche et accessible pour prélever." : "Nettoyage impossible : portée, obstacle, objectif ou trophée non traité.");
  const slot = availableSlot(gadgetId, context);
  if (!slot) return result(state, false, "Gadget non équipé, épuisé ou en recharge.");
  if (gadgetId === "wolf-trace-syringe" && state.sample?.signature === trace.signature)
    return result(state, false, "Cette signature est déjà calibrée.");
  return result({ ...state, operation: { gadgetId, slotIndex: slot.slotIndex, targetId: trace.id, targetCreatedAt: trace.createdAt,
    targetSignature: trace.signature, startedAt: context.now, completesAt: context.now + FIELD_GADGET_RULES_V1[gadgetId].seconds,
    startPosition: { x: context.actor.x, y: context.actor.y }, startHealth: context.actor.health } }, true,
  command.kind === "sample" ? "Prélèvement en cours. Reste au contact de la trace." : "Dissolution en cours. Reste au contact des restes.");
}

/** Call once per simulation tick. Returned effects are consumed by the scene
 * once; the state contains no event queue that could replay after a reload. */
export function stepFieldGadgetsV1(previous: FieldGadgetsStateV1, context: FieldGadgetContextV1): FieldGadgetResultV1 {
  if (!contextValid(previous, context) || context.suspended) return result(previous, false);
  let state = expire(previous, context.now);
  const events: FieldGadgetEventV1[] = [];
  let consumption: FieldGadgetResultV1["consumption"] = null;
  let message = "";
  const operation = state.operation;
  if (operation) {
    const trace = availableTrace(state, operation.targetId, context);
    const valid = trace && trace.createdAt === operation.targetCreatedAt && trace.signature === operation.targetSignature &&
      contact(state, operation.gadgetId, trace, context) && context.actor.health >= operation.startHealth &&
      distance(context.actor, operation.startPosition) <= 12 && availableSlot(operation.gadgetId, context, operation.slotIndex);
    if (!valid) {
      state = { ...state, operation: null, sequence: state.sequence + 1 };
      events.push({ kind: "interrupted", id: `${state.runId}:field:${state.sequence}`, gadgetId: operation.gadgetId, at: context.now });
      message = "Manipulation interrompue ; aucune charge utilisée.";
    } else if (context.now >= operation.completesAt) {
      state = { ...state, operation: null, sequence: state.sequence + 1 };
      consumption = { slotIndex: operation.slotIndex, gadgetId: operation.gadgetId, targetId: trace.id, target: { x: trace.x, y: trace.y } };
      const eventId = `${state.runId}:field:${state.sequence}`;
      if (operation.gadgetId === "wolf-trace-syringe") {
        state = { ...state, sample: { signature: trace.signature, traceId: trace.id, sampledAt: context.now,
          expiresAt: context.now + FIELD_GADGET_SAMPLE_SECONDS_V1 }, observations: [], nextScanAt: context.now };
        events.push({ kind: "sampled", id: eventId, traceId: trace.id, signature: trace.signature, at: context.now });
        message = "Signature calibrée : seules ses traces visibles sont relevées.";
      } else {
        state = { ...state, cleanedIds: [...state.cleanedIds, trace.id],
          observations: state.observations.filter(observation => observation.traceId !== trace.id) };
        events.push({ kind: "cleaned", id: eventId, traceId: trace.id, sourceId: trace.sourceId, traceKind: trace.kind, at: context.now });
        message = "Restes traités ; une dose de dissolvant consommée.";
      }
      events.push({ kind: "noise", id: `${eventId}:noise`, x: trace.x, y: trace.y, at: context.now,
        radius: operation.gadgetId === "wolf-trace-syringe" ? 110 : 220,
        loudness: operation.gadgetId === "wolf-trace-syringe" ? 0.18 : 0.38 });
    }
  }
  if (state.sample && context.scanEnabled !== false && context.actor.alive && context.actor.health > 0 && context.now >= state.nextScanAt) {
    const observations = new Map(state.observations.map(observation => [observation.traceId, observation]));
    for (const trace of context.traces) {
      if (!liveTrace(trace, context.now) || trace.signature !== state.sample.signature || state.cleanedIds.includes(trace.id) ||
          distance(context.actor, trace) > FIELD_GADGET_SCAN_RANGE_V1 || !context.canSee(context.actor, trace)) continue;
      observations.set(trace.id, { traceId: trace.id, sourceId: trace.sourceId, signature: trace.signature, x: trace.x, y: trace.y,
        createdAt: trace.createdAt, observedAt: context.now,
        expiresAt: Math.min(trace.expiresAt, state.sample.expiresAt, context.now + FIELD_GADGET_OBSERVATION_SECONDS_V1) });
    }
    state = { ...state, nextScanAt: context.now + 0.25,
      observations: [...observations.values()].sort((a, b) => b.observedAt - a.observedAt || b.createdAt - a.createdAt || a.traceId.localeCompare(b.traceId)).slice(0, MAX_OBSERVATIONS) };
  }
  return { ...result(state, true, message, events), consumption };
}

/** Thin adapter for huntSystems.NoiseEvent. The existing perception/occlusion
 * engine decides who hears the action. This adds no second decoy implementation. */
export function fieldGadgetNoiseV1(event: FieldGadgetEventV1, ownerId: string) {
  if (event.kind !== "noise" || !id(ownerId)) return null;
  return { id: event.id, sourceId: ownerId, kind: "trap" as const, x: event.x, y: event.y,
    createdAtSeconds: event.at, durationSeconds: 0.45, radius: event.radius, loudness: event.loudness, highFrequency: 0.25 };
}

/** Strict restoration: invalid snapshots are rejected, never turned into fresh
 * supplies. The outer checkpoint owner decides how to present a corrupt save. */
export function normalizeFieldGadgetsV1(raw: unknown, runId: string, missionId: string): FieldGadgetsStateV1 | null {
  if (!object(raw) || raw.version !== 1 || raw.runId !== runId || raw.missionId !== missionId || !id(runId) || !id(missionId) ||
      !finite(raw.elapsed) || raw.elapsed < 0 || !Number.isSafeInteger(raw.sequence) || (raw.sequence as number) < 0 ||
      !finite(raw.nextScanAt) || raw.nextScanAt < 0 || raw.nextScanAt > raw.elapsed + 0.251 ||
      !Array.isArray(raw.cleanedIds) || raw.cleanedIds.length > MAX_CLEANED || !raw.cleanedIds.every(id) || new Set(raw.cleanedIds).size !== raw.cleanedIds.length ||
      !Array.isArray(raw.observations) || raw.observations.length > MAX_OBSERVATIONS) return null;
  if (raw.sample !== null && (!object(raw.sample) || !id(raw.sample.signature) || !id(raw.sample.traceId) ||
    !finite(raw.sample.sampledAt) || raw.sample.sampledAt < 0 || raw.sample.sampledAt > raw.elapsed || !finite(raw.sample.expiresAt) ||
    raw.sample.expiresAt <= raw.elapsed || Math.abs(raw.sample.expiresAt - raw.sample.sampledAt - FIELD_GADGET_SAMPLE_SECONDS_V1) > 1e-6)) return null;
  if (!raw.sample && raw.observations.length) return null;
  const observationIds = new Set<string>();
  for (const observation of raw.observations) {
    if (!object(observation) || !point(observation) || !id(observation.traceId) || !id(observation.sourceId) || !object(raw.sample) ||
        observation.signature !== raw.sample.signature || !finite(observation.createdAt) || observation.createdAt < 0 ||
        !finite(observation.observedAt) || observation.observedAt < observation.createdAt || observation.observedAt > raw.elapsed ||
        !finite(observation.expiresAt) || observation.expiresAt <= raw.elapsed || observation.expiresAt > observation.observedAt + FIELD_GADGET_OBSERVATION_SECONDS_V1 + 1e-6 ||
        observation.expiresAt > (raw.sample.expiresAt as number) || raw.cleanedIds.includes(observation.traceId) || observationIds.has(observation.traceId)) return null;
    observationIds.add(observation.traceId);
  }
  if (raw.operation !== null) {
    const operation = raw.operation;
    if (!object(operation) || !ids.includes(operation.gadgetId as FieldGadgetIdV1) || (operation.slotIndex !== 0 && operation.slotIndex !== 1) || !id(operation.targetId) || !id(operation.targetSignature) ||
        !finite(operation.targetCreatedAt) || operation.targetCreatedAt < 0 || !finite(operation.startedAt) || operation.startedAt < operation.targetCreatedAt || operation.startedAt > raw.elapsed ||
        !finite(operation.completesAt) || operation.completesAt < raw.elapsed || !point(operation.startPosition) || !finite(operation.startHealth) || operation.startHealth <= 0 ||
        Math.abs(operation.completesAt - operation.startedAt - FIELD_GADGET_RULES_V1[operation.gadgetId as FieldGadgetIdV1].seconds) > 1e-6 ||
        raw.cleanedIds.includes(operation.targetId)) return null;
  }
  // Copy only the recognized top-level shape; the caller cannot mutate the raw
  // checkpoint after restoration to alter this instance's observations.
  const state = raw as unknown as FieldGadgetsStateV1;
  return { version: 1, runId, missionId, elapsed: state.elapsed,
    operation: state.operation ? { ...state.operation, startPosition: { ...state.operation.startPosition } } : null,
    sample: state.sample ? { ...state.sample } : null, observations: state.observations.map(observation => ({ ...observation })),
    cleanedIds: [...state.cleanedIds], nextScanAt: state.nextScanAt, sequence: state.sequence };
}
