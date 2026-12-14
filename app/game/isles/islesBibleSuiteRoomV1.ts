/**
 * The Isles · Bible suite 2, shared in a room (ISLES-BIBLE-SUITE-2). Like the infestation (IslesInfestationRoomCommandV1),
 * the host (the eldest hunter of the room) is the authority: every few seconds it sends a snapshot of the trials opened and
 * won, of the suite's events under way and of the siege of Ironhook; the others follow it. Design: docs/campagne/
 * ISLES_MULTIJOUEUR_20261129.md (the host decides), ISLES_SUITE_EVENTS_20261213.md, decisions G (siege, four hunters).
 *
 * A guest never loses what it won itself: trials are merged (opened courses and medals are a union, best times stay local);
 * events and the siege are replaced by the host's. The snapshot is checked field by field on arrival (known ids only,
 * bounded sizes), as every message of the room channel is (islesRealtimeV1).
 */
import {ISLES_SUITE_EVENTS_V1, type IslesSuiteActiveEventV1} from "./islesBibleSuiteEventsV1";
import {ISLES_SUITE_SIEGE_RULES_V1, createIslesSuiteSiegeV1, type IslesSuiteSiegeStateV1} from "./islesBibleSuiteSiegeV1";
import {ISLES_SUITE_TRIALS_V1, type IslesSuiteMedalV1} from "./islesBibleSuiteTrialsV1";
import type {IslesBibleSuiteStateV1} from "./islesBibleSuiteHostV1";

/** Seconds between two snapshots of the host. */
export const ISLES_BIBLE_SUITE_ROOM_SECONDS_V1 = 2;

/** What the host shares. */
export interface IslesBibleSuiteRoomSnapV1 {
  v: 1;
  trials: {unlocked: string[]; medals: Record<string, IslesSuiteMedalV1[]>};
  /** Events under way: id, game hours [from, to). */
  events: {id: string; from: number; to: number}[];
  siege: Pick<IslesSuiteSiegeStateV1, "status" | "stage" | "stageSeconds" | "lightsCut" | "guardsDown" | "boats" | "helicopter"> | null;
}

const MEDALS: readonly IslesSuiteMedalV1[] = ["or", "argent", "bronze"];
const SIEGE_STATUS = ["running", "won", "failed"] as const;
const BOAT_STATES = ["moored", "sunk", "escaped"] as const;
const HELI_STATES = ["grounded", "spooling", "down", "airborne"] as const;
const TRIAL_IDS = new Set(ISLES_SUITE_TRIALS_V1.trials.map(t => t.id));
const EVENT_IDS = new Set(ISLES_SUITE_EVENTS_V1.list.map(e => e.id));

/** The host's snapshot of its suite. */
export function islesBibleSuiteRoomSnapV1(state: IslesBibleSuiteStateV1): IslesBibleSuiteRoomSnapV1 {
  const s = state.siege;
  return {v: 1, trials: {unlocked: [...state.trials.unlocked], medals: Object.fromEntries(Object.entries(state.trials.medals).map(([k, v]) => [k, [...v]]))},
    events: state.events.map(a => ({id: a.event.id, from: a.from, to: a.to})),
    siege: s ? {status: s.status, stage: s.stage, stageSeconds: s.stageSeconds, lightsCut: [...s.lightsCut], guardsDown: s.guardsDown,
      boats: Object.fromEntries(Object.entries(s.boats).map(([k, b]) => [k, {...b}])), helicopter: {...s.helicopter}} : null};
}

const obj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max;
const ids = (v: unknown, known: (id: string) => boolean, max: number): string[] | null =>
  Array.isArray(v) && v.length <= max && v.every(x => typeof x === "string" && x.length <= 64 && known(x)) ? [...new Set(v as string[])] : null;

/** A snapshot received from the channel after checking every field, or null when anything is wrong or unknown. */
export function parseIslesBibleSuiteRoomSnapV1(value: unknown): IslesBibleSuiteRoomSnapV1 | null {
  if (!obj(value) || value.v !== 1 || !obj(value.trials) || !Array.isArray(value.events)) return null;
  const unlocked = ids(value.trials.unlocked, id => TRIAL_IDS.has(id), TRIAL_IDS.size);
  if (!unlocked || !obj(value.trials.medals)) return null;
  const medals: Record<string, IslesSuiteMedalV1[]> = {};
  for (const [k, v] of Object.entries(value.trials.medals)) {
    const list = TRIAL_IDS.has(k) ? ids(v, id => (MEDALS as readonly string[]).includes(id), 3) : null;
    if (!list) return null;
    medals[k] = list as IslesSuiteMedalV1[];
  }
  if (value.events.length > ISLES_SUITE_EVENTS_V1.list.length) return null;
  const events: IslesBibleSuiteRoomSnapV1["events"] = [];
  for (const e of value.events) {
    if (!obj(e) || typeof e.id !== "string" || !EVENT_IDS.has(e.id) || !num(e.from, 1e7) || !num(e.to, 1e7) || e.to < e.from) return null;
    events.push({id: e.id, from: e.from, to: e.to});
  }
  let siege: IslesBibleSuiteRoomSnapV1["siege"] = null;
  if (value.siege !== null && value.siege !== undefined) {
    const s = value.siege;
    if (!obj(s) || !SIEGE_STATUS.includes(s.status as never) || !Number.isInteger(s.stage) || !num(s.stage, ISLES_SUITE_SIEGE_RULES_V1.stages.length - 1)
      || !num(s.stageSeconds, 1e6) || !num(s.guardsDown, 1e4) || !obj(s.boats) || !obj(s.helicopter)) return null;
    const lightsCut = ids(s.lightsCut, () => true, 32);
    if (!lightsCut) return null;
    const boats: IslesSuiteSiegeStateV1["boats"] = {};
    const entries = Object.entries(s.boats);
    if (entries.length > 8) return null;
    for (const [k, b] of entries) {
      if (k.length > 32 || !obj(b) || !num(b.health, 1e5) || !BOAT_STATES.includes(b.state as never)) return null;
      boats[k] = {health: b.health, state: b.state as (typeof BOAT_STATES)[number]};
    }
    const h = s.helicopter;
    if (!num(h.health, 1e5) || !HELI_STATES.includes(h.state as never)) return null;
    siege = {status: s.status as IslesSuiteSiegeStateV1["status"], stage: s.stage as number, stageSeconds: s.stageSeconds, lightsCut, guardsDown: s.guardsDown,
      boats, helicopter: {health: h.health, state: h.state as IslesSuiteSiegeStateV1["helicopter"]["state"]}};
  }
  return {v: 1, trials: {unlocked, medals}, events, siege};
}

/** The events of a snapshot as the suite holds them (unknown ids dropped). */
export function islesBibleSuiteRoomEventsV1(snap: IslesBibleSuiteRoomSnapV1): IslesSuiteActiveEventV1[] {
  return snap.events.flatMap(e => { const event = ISLES_SUITE_EVENTS_V1.list.find(x => x.id === e.id); return event ? [{event, from: e.from, to: e.to}] : []; });
}

/**
 * A guest follows the host's snapshot: trials merged (union of opened courses and medals, local best times kept), the
 * events of the host handed to the next step (`roomEvents`, read by stepIslesBibleSuiteV1), the siege replaced (started
 * here if the host's is under way and ours is not, with `hunters` of the room). Returns a new state; the input is kept.
 */
export function applyIslesBibleSuiteRoomSnapV1(state: IslesBibleSuiteStateV1, snap: IslesBibleSuiteRoomSnapV1, ctx: {hunters: number}): IslesBibleSuiteStateV1 {
  const unlocked = [...new Set([...state.trials.unlocked, ...snap.trials.unlocked])];
  const medals: Record<string, IslesSuiteMedalV1[]> = {...state.trials.medals};
  for (const [k, list] of Object.entries(snap.trials.medals)) medals[k] = [...new Set([...(medals[k] ?? []), ...list])];
  const roomEvents = islesBibleSuiteRoomEventsV1(snap);
  const key = (list: readonly IslesSuiteActiveEventV1[]) => list.map(a => a.event.id + "@" + a.from).sort().join("|");
  let siege = state.siege;
  if (snap.siege) {
    const base = siege ?? createIslesSuiteSiegeV1(ISLES_SUITE_SIEGE_RULES_V1, {hunters: ctx.hunters, flags: state.islands.flags});
    siege = {...base, status: snap.siege.status, stage: snap.siege.stage, stageSeconds: snap.siege.stageSeconds, lightsCut: [...snap.siege.lightsCut],
      guardsDown: snap.siege.guardsDown, boats: {...snap.siege.boats}, helicopter: {...snap.siege.helicopter}};
  }
  return {...state, trials: {...state.trials, unlocked, medals}, roomEvents,
    // A new list of the host is read at the next step, without waiting for the hour to turn.
    eventsHour: key(roomEvents) === key(state.events) ? state.eventsHour : -1, siege};
}
