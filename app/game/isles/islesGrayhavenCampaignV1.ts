/**
 * The Isles V1 · Grayhaven, the quarantine zone: the eight missions I-GH-01 to I-GH-08, the duel with Mara la Grise, the
 * twenty traces of 2003 and the judgement of Vash'Tar (docs/campagne/ISLES_GRAYHAVEN_FICHES_20261122.md;
 * docs/campagne/ISLES_EXTENSION_METROPOLE_QUARANTAINE_20261122.md, section 10; decisions of 13 December 2026: eight
 * missions, Vash'Tar judged as the Bible writes it). Data: app/game/data/islesGrayhavenCampaignV1.json; no value of play
 * lives in this code.
 *
 * The missions keep the shape of islesMissionsV1 and are advanced by its step function, so the helpers of that module
 * (population, point of the step, boss of the step) read `state.mission` as they read any mission. This module adds what
 * that engine cannot say, per mission (`ext`): a step it resolves itself (`gates`: one of three ways through the wall, or a
 * number of people to bring down), an optional gesture (`actions`), objectives of honour of its own (contamination, soldiers
 * spared, the Restés untouched, no image sent, a race), conditions of failure, and what the mission gives.
 *
 * The campaign is a state machine with an explicit table (ISLES_GRAYHAVEN_TRANSITIONS_V1):
 * idle → active → idle … → judgement → closed, with active ⇄ failed. Pure and deterministic: the world tells each step
 * what happened (positions, G, deaths, the gauge of islesGrayhavenContaminationV1), nothing is drawn at random here except
 * the blows of Mara, which come from the seeded generator of islesBossV1.
 *
 * Nobody under age lives in the zone: the Restés are old people, never targets (hurting one loses an objective, and the
 * code of the people already makes it a grave fault).
 */
import {createIslesBossV1, stepIslesBossV1, type IslesBossDefV1, type IslesBossEventV1, type IslesBossInputV1, type IslesBossLineV1,
  type IslesBossPointV1, type IslesBossStateV1, type IslesBossTrophyV1, type IslesBossesRulesV1} from "./islesBossV1";
import {createIslesMissionStateV1, islesMissionsOpenV1, stepIslesMissionV1, type IslesMissionContextV1, type IslesMissionEventV1,
  type IslesMissionStateV1, type IslesMissionV1, type IslesMissionsRulesV1} from "./islesMissionsV1";

/** A point placed by hand: metres from the centre of a zone. */
export interface IslesGrayhavenSpotV1 { zone: string; offset: [number, number]; radius: number }

/** One way through the wall. `listen`: something to hear first (Vey and the scavengers), for its seconds, near its point. */
export interface IslesGrayhavenRouteV1 extends IslesGrayhavenSpotV1 {
  id: string; label: string; text: string;
  listen?: IslesGrayhavenSpotV1 & {seconds: number; read: string};
}

/** A step this module resolves itself: one of several routes, or people of some types to bring down. */
export type IslesGrayhavenGateV1 =
  | {kind: "routes"; routes: IslesGrayhavenRouteV1[]}
  | {kind: "eliminate"; types: string[]; count: number};

/** An optional gesture of a mission: G held near its point sets a flag of the campaign. */
export interface IslesGrayhavenActionV1 extends IslesGrayhavenSpotV1 { id: string; seconds: number; flag: string; prompt: string; done: string }

/** An objective of honour of Grayhaven, lost once and for good (`flag` and `withinSeconds` are judged as the mission goes). */
export type IslesGrayhavenObjectiveV1 = {id: string; text: string} & (
  | {kind: "contaminationMax"; fraction: number}
  | {kind: "noKill"; types: string[]}
  | {kind: "noHurt"; types: string[]}
  | {kind: "notSeenBy"; types: string[]}
  | {kind: "flag"; flag: string}
  | {kind: "withinSeconds"; fromStep: number; beforeStep: number; seconds: number});

export type IslesGrayhavenFailV1 = "death" | "countdown";

export interface IslesGrayhavenItemV1 { id: string; label: string; kind: string }

/** What a mission adds to its shape of islesMissionsV1. Step indices are the keys of `gates` and `traces`. */
export interface IslesGrayhavenExtV1 {
  gates?: Record<string, IslesGrayhavenGateV1>;
  actions?: IslesGrayhavenActionV1[];
  objectives: IslesGrayhavenObjectiveV1[];
  /** Step completed → number of the trace of 2003 it reads. */
  traces?: Record<string, number>;
  fail: IslesGrayhavenFailV1[];
  /** While the mission lasts, on Grayhaven, the alert never falls under this level. */
  alertFloor?: number;
  reward: {items: IslesGrayhavenItemV1[]; flags: string[]; trophies: IslesBossTrophyV1[]};
}

/** What a choice gives (the fields of islesBossV1 `IslesBossEffectsV1`, plus the scene it plays). */
export interface IslesGrayhavenEffectsV1 {
  label: string; honor: number; reputation: number; fault: boolean; badBlood: boolean;
  codex: string[]; trophies: IslesBossTrophyV1[]; flags: string[];
  text?: string; line?: IslesBossLineV1; scene?: string;
  /** Needs an object of 2003 in the hunter's hands (`mara.giftKind`). */
  requiresGift?: boolean;
  /** Never offered: given by the world (Mara fallen weapon in hand). */
  hidden?: boolean;
}

export interface IslesGrayhavenMaraRulesV1 {
  boss: IslesBossDefV1;
  /** Phase 2: each discharge of the bracelet burns Mara too, never under `selfFloor` of her health. */
  bracelet: {part: string; phase: string; attack: string; selfDamage: number; selfFloor: number};
  /** Phase 3: the count; when it ends with the bracelet still on her arm, the backlash hurts the hunter within `radius`. */
  countdown: {phase: string; downPhase: string; backlash: {damage: number; radius: number}; text: string};
  /** The option the world gives when Mara fell weapon in hand. */
  fallen: string;
  giftKind: string;
  choice: {prompt: string; options: Record<string, IslesGrayhavenEffectsV1>};
}

export type IslesGrayhavenSentenceV1 = "erase" | "keep";

export interface IslesGrayhavenSentenceRulesV1 {
  label: string; line: IslesBossLineV1; text: string; after: string;
  engraving: {id: string; label: string};
  flags: string[]; codex: string[];
  /** Entries of the codex that no longer open after the sentence. */
  codexClosed: string[];
  /** At each visit of the altar, the other hunters keep away for this long. */
  shunSeconds: number;
}

export interface IslesGrayhavenJudgementRulesV1 {
  scene: string; after: string; altar: string; radius: number; success: string; setting: string;
  beats: {speaker: string; text: string; seconds: number}[];
  prompt: string;
  options: Record<IslesGrayhavenSentenceV1, IslesGrayhavenSentenceRulesV1>;
  both: {codex: string[]; flags: string[]};
  /** Hale left to ARGOS at the end of his arc: the radio tells that his trial opens. */
  haleTrial: {whenHaleChoice: string; flag: string; radio: string};
}

export interface IslesGrayhavenTraceV1 { n: number; place: string; zone: string; offset: [number, number]; trace: string; tells: string }

export interface IslesGrayhavenRulesV1 {
  opens: {reputation: number; after: string};
  missions: IslesMissionsRulesV1;
  ext: Record<string, IslesGrayhavenExtV1>;
  /** The posts of the wall: a report by one of `reporters` on the island raises the alert to `reportAlert` at once. */
  wall: {island: string; reportAlert: number; reporters: string[]; text: string};
  /** Types of people to join to those of the living world, and the named people of the zone with their place. */
  people: {types: Record<string, Record<string, unknown>>; named: {id: string; type: string; label: string; zone: string; offset: [number, number]; note?: string}[]};
  mara: IslesGrayhavenMaraRulesV1;
  judgement: IslesGrayhavenJudgementRulesV1;
  traces: {honor: number; radius: number; codex: string; prompt: string; list: IslesGrayhavenTraceV1[]};
  text: {failed: Record<IslesGrayhavenFailV1, string>; route: string; objectiveLost: string; judgementOpen: string};
}

export type IslesGrayhavenPhaseV1 = "idle" | "active" | "failed" | "judgement" | "closed";

/** The transitions of the campaign: from a phase, what moves it, to which phase. Nothing else is reachable. */
export const ISLES_GRAYHAVEN_TRANSITIONS_V1: Readonly<Record<IslesGrayhavenPhaseV1, Readonly<Record<string, IslesGrayhavenPhaseV1>>>> = {
  idle: {start: "active"},
  active: {done: "idle", fail: "failed", last: "judgement"},
  failed: {retry: "active"},
  judgement: {sentence: "closed"},
  closed: {},
};

/** The phase after a move; the same phase when the table has no such move (an invalid state is never reached). */
export function islesGrayhavenNextPhaseV1(phase: IslesGrayhavenPhaseV1, move: string): IslesGrayhavenPhaseV1 {
  return ISLES_GRAYHAVEN_TRANSITIONS_V1[phase][move] ?? phase;
}

/** The scene of the judgement under way: the beat said (-1 before the first), the seconds spent on it, and whether the altar
 * waits for the word. */
export interface IslesGrayhavenJudgementStateV1 { beat: number; seconds: number; awaiting: boolean }

/** Everything the campaign remembers. Plain data: it can be saved as it is. */
export interface IslesGrayhavenStateV1 {
  phase: IslesGrayhavenPhaseV1;
  /** The mission under way, as islesMissionsV1 keeps it. */
  mission: IslesMissionStateV1;
  /** Missions of Grayhaven finished. */
  done: Record<string, "done">;
  /** Ids of the objectives of this module lost in the mission under way. */
  lost: string[];
  /** Seconds since the mission started, and the clock at which each step began. */
  clock: number; stepAt: number[];
  /** The step this module resolves: seconds listened, people brought down, what was heard. */
  gate: {step: number; seconds: number; kills: number; heard: boolean};
  /** Seconds G was held on the optional gesture. */
  action: {id: string | null; seconds: number};
  /** The way taken through the wall, by mission. */
  routes: Record<string, string>;
  flags: string[];
  items: IslesGrayhavenItemV1[];
  /** Numbers of the traces of 2003 read. */
  traces: number[];
  failed: {mission: string; reason: IslesGrayhavenFailV1; text: string} | null;
  judgement: IslesGrayhavenJudgementStateV1 | null;
  sentence: IslesGrayhavenSentenceV1 | null;
}

const freshGate = (step = -1) => ({step, seconds: 0, kills: 0, heard: false});

/** A campaign not begun. */
export function createIslesGrayhavenV1(): IslesGrayhavenStateV1 {
  return {phase: "idle", mission: createIslesMissionStateV1(), done: {}, lost: [], clock: 0, stepAt: [], gate: freshGate(), action: {id: null, seconds: 0},
    routes: {}, flags: [], items: [], traces: [], failed: null, judgement: null, sentence: null};
}

/** What the world tells a step of the campaign, besides what it tells any mission. */
export interface IslesGrayhavenContextV1 extends IslesMissionContextV1 {
  /** The gauge of contamination, 0 to 1 (islesGrayhavenContaminationV1). */
  contamination: number;
  /** The hunter died this step. */
  dead?: boolean;
  /** People the hunter wounded or killed this step. */
  hurt?: {type: string; killed: boolean}[];
  /** Types of the people who reported the hunter this step. */
  seenBy?: string[];
  /** Where the duel with Mara stands (stepIslesGrayhavenMaraV1). */
  mara?: IslesGrayhavenMaraStatusV1 | null;
}

export type IslesGrayhavenEventV1 =
  | IslesMissionEventV1
  | {type: "route"; mission: string; route: string; text: string}
  | {type: "action"; mission: string; action: string; flag: string; text: string}
  | {type: "trace"; n: number; honor: number; text: string}
  | {type: "failed"; mission: string; reason: IslesGrayhavenFailV1; text: string}
  | {type: "reward"; mission: string; items: IslesGrayhavenItemV1[]; flags: string[]; trophies: IslesBossTrophyV1[]}
  | {type: "choice"; mission: string; choice: string; effects: IslesGrayhavenEffectsV1}
  | {type: "judgementOpen"; scene: string; text: string};

/** The missions of the Hale arc (and the siege) with those of Grayhaven after them, once. For the lists and the cordon. */
export function islesGrayhavenMissionRulesV1(missions: IslesMissionsRulesV1, rules: IslesGrayhavenRulesV1): IslesMissionsRulesV1 {
  const known = new Set(missions.list.map(item => item.id));
  const more = rules.missions.list.filter(item => !known.has(item.id));
  return more.length ? {...missions, list: [...missions.list, ...more]} : missions;
}

/** The types of people with those of Grayhaven added (the Restés, the synthetics and the guards of W-Y); known types are kept. */
export function islesGrayhavenPeopleTypesV1<T>(types: Record<string, T>, rules: IslesGrayhavenRulesV1): Record<string, T> {
  return {...(rules.people.types as Record<string, T>), ...types};
}

/** The mission of Grayhaven by id. */
export function islesGrayhavenMissionV1(rules: IslesGrayhavenRulesV1, id: string | null): IslesMissionV1 | null {
  return rules.missions.list.find(item => item.id === id) ?? null;
}

/** The mission that may start now on the island, as islesMissionsV1 would choose it. `done`: every mission finished, the
 * Hale arc included. */
export function islesGrayhavenOpenV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1, reputation: number, done: Record<string, "done">): IslesMissionV1[] {
  return islesMissionsOpenV1(rules.missions, reputation, {...done, ...state.done});
}

function spotAt(spot: {zone: string; offset: [number, number]}, zoneAt: IslesMissionContextV1["zoneAt"]): {x: number; z: number} | null {
  const centre = zoneAt(spot.zone);
  return centre ? {x: centre.x + spot.offset[0], z: centre.z + spot.offset[1]} : null;
}

function near(spot: IslesGrayhavenSpotV1, ctx: IslesMissionContextV1): boolean {
  const at = spotAt(spot, ctx.zoneAt);
  return at !== null && Math.hypot(ctx.hunter.x - at.x, ctx.hunter.z - at.z) <= spot.radius;
}

/** Where a spot of the data stands in the world (a route, an action, a trace, a named person); null when its zone is unknown. */
export function islesGrayhavenSpotPointV1(spot: {zone: string; offset: [number, number]}, zoneAt: IslesMissionContextV1["zoneAt"]): {x: number; z: number} | null {
  return spotAt(spot, zoneAt);
}

/** The level the alert must be raised to now (null when nothing to do): on Grayhaven, a report by a post of the wall raises
 * it to `wall.reportAlert` at once; during a mission with an `alertFloor` (I-GH-08), it never falls under it. */
export function islesGrayhavenAlertV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1,
  ctx: {islandId: string; level: number; reportedBy?: readonly string[]}): number | null {
  if (ctx.islandId !== rules.wall.island) return null;
  let level = ctx.level;
  if ((ctx.reportedBy ?? []).some(type => rules.wall.reporters.includes(type))) level = Math.max(level, rules.wall.reportAlert);
  const floor = state.mission.id ? rules.ext[state.mission.id]?.alertFloor : undefined;
  if (floor !== undefined) level = Math.max(level, floor);
  return level > ctx.level ? level : null;
}

/** The routes of the step under way with their points (for the markers of the HUD); empty when the step has none. */
export function islesGrayhavenRoutesV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1, zoneAt: IslesMissionContextV1["zoneAt"]):
  {id: string; label: string; x: number; z: number; radius: number}[] {
  const gate = state.mission.id ? rules.ext[state.mission.id]?.gates?.[String(state.mission.step)] : undefined;
  if (!gate || gate.kind !== "routes") return [];
  return gate.routes.flatMap(route => { const at = spotAt(route, zoneAt); return at ? [{id: route.id, label: route.label, ...at, radius: route.radius}] : []; });
}

/** The optional gesture near the hunter, with its progress (for the prompt); null when none is offered. */
export function islesGrayhavenActionNearV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1, ctx: IslesMissionContextV1):
  {id: string; prompt: string; progress: number} | null {
  const actions = state.phase === "active" && state.mission.id ? rules.ext[state.mission.id]?.actions ?? [] : [];
  const action = actions.find(item => !state.flags.includes(item.flag) && near(item, ctx));
  return action ? {id: action.id, prompt: action.prompt, progress: state.action.id === action.id ? Math.min(1, state.action.seconds / action.seconds) : 0} : null;
}

function addUnique<T>(list: readonly T[], more: readonly T[]): T[] {
  return [...list, ...more.filter((item, index) => !list.includes(item) && more.indexOf(item) === index)];
}

function addItems(list: readonly IslesGrayhavenItemV1[], more: readonly IslesGrayhavenItemV1[]): IslesGrayhavenItemV1[] {
  return [...list, ...more.filter(item => !list.some(kept => kept.id === item.id))];
}

/** Reads a trace of 2003 by its number: honour at the first reading only, one line of the codex. Pure. */
export function islesGrayhavenReadTraceV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1, n: number):
  {state: IslesGrayhavenStateV1; honor: number; event: IslesGrayhavenEventV1 | null} {
  const trace = rules.traces.list.find(item => item.n === n);
  if (!trace || state.traces.includes(n)) return {state, honor: 0, event: null};
  return {state: {...state, traces: [...state.traces, n].sort((a, b) => a - b)}, honor: rules.traces.honor,
    event: {type: "trace", n, honor: rules.traces.honor, text: rules.traces.codex + " — " + trace.place + " : " + trace.trace + " (" + trace.tells + ")."}};
}

/** The trace not yet read within reach of the hunter (the nearest one), for the prompt; null when none. */
export function islesGrayhavenTraceNearV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1,
  ctx: {hunter: {x: number; z: number}; zoneAt: IslesMissionContextV1["zoneAt"]}): {n: number; prompt: string; x: number; z: number} | null {
  let best: {n: number; prompt: string; x: number; z: number} | null = null, bestAway = Infinity;
  for (const trace of rules.traces.list) {
    if (state.traces.includes(trace.n)) continue;
    const at = spotAt(trace, ctx.zoneAt);
    if (!at) continue;
    const away = Math.hypot(ctx.hunter.x - at.x, ctx.hunter.z - at.z);
    if (away <= rules.traces.radius && away < bestAway) { best = {n: trace.n, prompt: rules.traces.prompt + " : " + trace.trace, ...at}; bestAway = away; }
  }
  return best;
}

/** Whether an objective of this module is broken this step. */
function broken(objective: IslesGrayhavenObjectiveV1, state: IslesGrayhavenStateV1, ctx: IslesGrayhavenContextV1): boolean {
  switch (objective.kind) {
    case "contaminationMax": return ctx.contamination > objective.fraction;
    case "noKill": return ctx.killed.some(item => objective.types.includes(item.type));
    case "noHurt": return (ctx.hurt ?? []).some(item => objective.types.includes(item.type)) || ctx.killed.some(item => objective.types.includes(item.type));
    case "notSeenBy": return (ctx.seenBy ?? []).some(type => objective.types.includes(type));
    case "withinSeconds": {
      const from = state.stepAt[objective.fromStep];
      return from !== undefined && state.mission.step < objective.beforeStep && state.clock - from > objective.seconds;
    }
    case "flag": return false;
  }
}

/**
 * One step of the campaign. `done`: every mission the profile has finished (the Hale arc opens Grayhaven). Returns the new
 * state, the events for the log and the honour won. While the campaign is failed, in judgement or closed, nothing moves
 * (see islesGrayhavenRetryV1, stepIslesGrayhavenJudgementV1 and islesGrayhavenSentenceV1). Pure.
 */
export function stepIslesGrayhavenV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1, reputation: number,
  done: Record<string, "done">, ctx: IslesGrayhavenContextV1): {state: IslesGrayhavenStateV1; events: IslesGrayhavenEventV1[]; honor: number} {
  const events: IslesGrayhavenEventV1[] = [];
  if (state.phase !== "idle" && state.phase !== "active") return {state, events, honor: 0};
  const allDone = {...done, ...state.done};
  // The mission under way, or the one the engine of the missions is about to start.
  const current = state.mission.id !== null ? islesGrayhavenMissionV1(rules, state.mission.id)
    : islesGrayhavenOpenV1(rules, state, reputation, done).find(item => item.island === ctx.islandId && (!item.night || ctx.night)) ?? null;
  if (!current) return {state: state.mission.id === null ? state : {...state, mission: createIslesMissionStateV1(), phase: "idle"}, events, honor: 0};
  const ext: IslesGrayhavenExtV1 = rules.ext[current.id] ?? {objectives: [], fail: [], reward: {items: [], flags: [], trophies: []}};
  const starting = state.mission.id === null;
  let next: IslesGrayhavenStateV1 = starting
    ? {...state, phase: islesGrayhavenNextPhaseV1(state.phase, "start"), lost: [], clock: 0, stepAt: [0], gate: freshGate(0), action: {id: null, seconds: 0}, failed: null}
    : {...state, clock: state.clock + (current.night && !ctx.night ? 0 : Math.max(0, ctx.dt))};
  const stepIndex = starting ? 0 : state.mission.step;
  let honor = 0;

  // Failure: the hunter fell, or the bracelet finished its count.
  const reason: IslesGrayhavenFailV1 | null = !starting && ctx.dead && ext.fail.includes("death") ? "death"
    : !starting && ctx.mara === "burnt" && ext.fail.includes("countdown") ? "countdown" : null;
  if (reason) {
    const failed = {mission: current.id, reason, text: rules.text.failed[reason]};
    events.push({type: "failed", ...failed});
    return {state: {...next, phase: islesGrayhavenNextPhaseV1(next.phase, "fail"), failed, mission: {...next.mission, seconds: 0}, gate: freshGate(stepIndex),
      action: {id: null, seconds: 0}}, events, honor: 0};
  }

  // Objectives of honour of this module: lost once, for good.
  for (const objective of ext.objectives) {
    if (next.lost.includes(objective.id) || !broken(objective, next, ctx)) continue;
    next = {...next, lost: [...next.lost, objective.id]};
    events.push({type: "objectiveLost", mission: current.id, text: rules.text.objectiveLost.replace("{text}", objective.text)});
  }

  // The optional gesture: G held near its point.
  const action = (ext.actions ?? []).find(item => !next.flags.includes(item.flag) && near(item, ctx));
  if (action && ctx.interactHeld && !starting) {
    const seconds = (next.action.id === action.id ? next.action.seconds : 0) + ctx.dt;
    if (seconds >= action.seconds) {
      next = {...next, flags: addUnique(next.flags, [action.flag]), action: {id: null, seconds: 0}};
      events.push({type: "action", mission: current.id, action: action.id, flag: action.flag, text: action.done});
    } else next = {...next, action: {id: action.id, seconds}};
  } else if (next.action.id !== null) next = {...next, action: {id: null, seconds: 0}};

  // A step resolved here: the engine of the missions sees its point under the hunter's feet once the gate is passed.
  const gate = ext.gates?.[String(stepIndex)];
  let passed = false;
  if (gate) {
    let tracker = next.gate.step === stepIndex ? next.gate : freshGate(stepIndex);
    if (gate.kind === "eliminate") {
      tracker = {...tracker, kills: tracker.kills + ctx.killed.filter(item => gate.types.includes(item.type)).length};
      passed = tracker.kills >= gate.count;
    } else {
      for (const route of gate.routes) {
        if (route.listen && !tracker.heard) {
          const seconds = near(route.listen, ctx) ? tracker.seconds + ctx.dt : 0;
          tracker = {...tracker, seconds, heard: seconds >= route.listen.seconds};
          if (tracker.heard) events.push({type: "read", mission: current.id, text: route.listen.read});
        }
      }
      const route = gate.routes.find(item => near(item, ctx) && (!item.listen || tracker.heard));
      if (route) {
        passed = true;
        next = {...next, routes: {...next.routes, [current.id]: route.id}};
        events.push({type: "route", mission: current.id, route: route.id, text: rules.text.route.replace("{label}", route.label) + " " + route.text});
      }
    }
    next = {...next, gate: tracker};
  }
  // Mara fallen weapon in hand: the choice is made by the world.
  const step = current.steps[stepIndex];
  const choice = step?.kind === "choice" && ctx.mara === "dead" ? rules.mara.fallen : ctx.choice;
  const gift = next.items.some(item => item.kind === rules.mara.giftKind);
  const allowed = step?.kind === "choice" && choice ? rules.mara.choice.options[choice] : undefined;
  const maraOver = ctx.mara === "down" || ctx.mara === "dead";
  const inner: IslesMissionContextV1 = {
    ...ctx,
    bossDefeated: maraOver ? [...(ctx.bossDefeated ?? []), rules.mara.boss.id] : ctx.bossDefeated,
    zoneAt: gate ? () => (passed ? {x: ctx.hunter.x, z: ctx.hunter.z} : null) : ctx.zoneAt,
    choice: allowed && (!allowed.requiresGift || gift) && (!allowed.hidden || ctx.mara === "dead") ? choice : null,
  };
  const out = stepIslesMissionV1(rules.missions, next.mission, reputation, allDone, inner);
  events.push(...out.events.filter(event => event.type !== "done"));
  const before = stepIndex, after = out.state.id === null ? current.steps.length : out.state.step;
  // Steps completed this call: their traces are read, their clocks noted.
  if (after > before || out.state.id === null) {
    for (let index = before; index < after; index++) {
      const trace = ext.traces?.[String(index)];
      if (trace !== undefined) {
        const read = islesGrayhavenReadTraceV1(rules, next, trace);
        next = read.state; honor += read.honor;
        if (read.event) events.push(read.event);
      }
    }
    const stepAt = next.stepAt.slice();
    for (let index = before + 1; index <= Math.min(after, current.steps.length - 1); index++) stepAt[index] = next.clock;
    next = {...next, stepAt, gate: freshGate(Math.min(after, current.steps.length - 1))};
  }
  next = {...next, mission: out.state};

  const finished = out.events.find((event): event is Extract<IslesMissionEventV1, {type: "done"}> => event.type === "done");
  if (!finished) return {state: next, events, honor: honor + out.honor};

  // The mission is done: the objectives judged at the end, the honour, what it gives, the choice made.
  const lost = [...next.lost];
  for (const objective of ext.objectives) {
    if (objective.kind === "flag" && !next.flags.includes(objective.flag) && !lost.includes(objective.id)) {
      lost.push(objective.id);
      events.push({type: "objectiveLost", mission: current.id, text: rules.text.objectiveLost.replace("{text}", objective.text)});
    }
  }
  const keptHere = ext.objectives.length - lost.length;
  const bonus = Math.round(current.reward.honor * rules.missions.objectiveBonus * keptHere);
  honor += out.honor + bonus;
  let flags = addUnique(next.flags, ext.reward.flags), items = addItems(next.items, ext.reward.items);
  events.push({...finished, honor: finished.honor + bonus, kept: finished.kept + keptHere});
  events.push({type: "reward", mission: current.id, items: ext.reward.items, flags: ext.reward.flags, trophies: ext.reward.trophies});
  const effects = finished.choice ? rules.mara.choice.options[finished.choice] : undefined;
  if (effects && finished.choice) {
    honor += effects.honor;
    flags = addUnique(flags, effects.flags);
    if (effects.requiresGift) { const given = items.findIndex(item => item.kind === rules.mara.giftKind); if (given >= 0) items = items.filter((_, index) => index !== given); }
    events.push({type: "choice", mission: current.id, choice: finished.choice, effects});
  }
  const last = current.id === rules.judgement.after;
  next = {...next, phase: islesGrayhavenNextPhaseV1(next.phase, last ? "last" : "done"), done: {...next.done, [current.id]: "done"}, lost: [], clock: 0, stepAt: [],
    gate: freshGate(), action: {id: null, seconds: 0}, flags, items, judgement: last ? {beat: -1, seconds: 0, awaiting: false} : null};
  if (last) events.push({type: "judgementOpen", scene: rules.judgement.scene, text: rules.judgement.setting});
  return {state: next, events, honor};
}

/** After a failure: the mission goes on from the step it failed at. The world sets the hunter back and starts the duel with
 * Mara again (createIslesGrayhavenMaraV1) before it calls this, or the same failure is read again. */
export function islesGrayhavenRetryV1(state: IslesGrayhavenStateV1): IslesGrayhavenStateV1 {
  if (state.phase !== "failed") return state;
  return {...state, phase: islesGrayhavenNextPhaseV1(state.phase, "retry"), failed: null};
}

/** An object of 2003 given by a Resté helped unseen (activities of the ruins): it can be left to Mara to honour her. */
export function islesGrayhavenGiveItemV1(state: IslesGrayhavenStateV1, item: IslesGrayhavenItemV1): IslesGrayhavenStateV1 {
  return {...state, items: addItems(state.items, [item])};
}

// ——— The judgement of Vash'Tar (scene I-SC-GH-08) ———

export type IslesGrayhavenJudgementEventV1 =
  | {type: "line"; speaker: string; text: string}
  | {type: "choiceAwaited"; prompt: string; options: {id: IslesGrayhavenSentenceV1; label: string}[]};

/**
 * One step of the scene at the altar: Sœur-de-Pierre says her lines one after the other, each for its seconds (`skip`, G,
 * goes to the next), then the altar waits for the word of the hunter. The scene only runs while the hunter stands within
 * `judgement.radius` of the altar; away from it, it waits where it was. Pure.
 */
export function stepIslesGrayhavenJudgementV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1,
  ctx: {hunter: {x: number; z: number}; zoneAt: IslesMissionContextV1["zoneAt"]; dt: number; skip?: boolean}):
  {state: IslesGrayhavenStateV1; events: IslesGrayhavenJudgementEventV1[]} {
  const events: IslesGrayhavenJudgementEventV1[] = [], j = rules.judgement, scene = state.judgement;
  if (state.phase !== "judgement" || !scene || scene.awaiting) return {state, events};
  const altar = ctx.zoneAt(j.altar);
  if (!altar || Math.hypot(ctx.hunter.x - altar.x, ctx.hunter.z - altar.z) > j.radius) return {state, events};
  let {beat, seconds} = scene;
  const say = () => { if (beat < j.beats.length) events.push({type: "line", speaker: j.beats[beat].speaker, text: j.beats[beat].text}); };
  if (beat < 0) { beat = 0; seconds = 0; say(); }
  else {
    seconds += Math.max(0, ctx.dt);
    if (beat < j.beats.length && (seconds >= j.beats[beat].seconds || ctx.skip)) { beat++; seconds = 0; say(); }
  }
  const awaiting = beat >= j.beats.length;
  if (awaiting) events.push({type: "choiceAwaited", prompt: j.prompt,
    options: (Object.keys(j.options) as IslesGrayhavenSentenceV1[]).map(id => ({id, label: j.options[id].label}))});
  return {state: {...state, judgement: {beat, seconds, awaiting}}, events};
}

/** What the sentence changes in the world. */
export interface IslesGrayhavenVerdictV1 {
  sentence: IslesGrayhavenSentenceV1; line: IslesBossLineV1; text: string; after: string;
  engraving: {id: string; label: string}; success: string;
  flags: string[]; codex: string[]; codexClosed: string[]; shunSeconds: number;
  /** The news of the radio when Hale lives (left to ARGOS); null otherwise. */
  radio: string | null;
}

/**
 * The word of the hunter: Vash'Tar's name erased, or kept with the fault. Only once the altar waits for it. `haleChoice`:
 * how the Hale arc ended (islesBossV1 choice), to open his trial on the radio. Returns the state closed and the verdict;
 * a null verdict (and the state unchanged) when the altar does not wait or the sentence is unknown.
 */
export function islesGrayhavenSentenceV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1, sentence: IslesGrayhavenSentenceV1,
  haleChoice: string | null = null): {state: IslesGrayhavenStateV1; verdict: IslesGrayhavenVerdictV1 | null} {
  const j = rules.judgement, option = j.options[sentence];
  if (state.phase !== "judgement" || !state.judgement?.awaiting || !option) return {state, verdict: null};
  const trial = haleChoice === j.haleTrial.whenHaleChoice;
  const flags = [...j.both.flags, ...option.flags, ...(trial ? [j.haleTrial.flag] : [])];
  const verdict: IslesGrayhavenVerdictV1 = {sentence, line: option.line, text: option.text, after: option.after, engraving: option.engraving, success: j.success,
    flags, codex: [...j.both.codex, ...option.codex], codexClosed: option.codexClosed.slice(), shunSeconds: option.shunSeconds, radio: trial ? j.haleTrial.radio : null};
  return {state: {...state, phase: islesGrayhavenNextPhaseV1(state.phase, "sentence"), judgement: null, sentence, flags: addUnique(state.flags, flags)}, verdict};
}

/** Seconds the other hunters keep away from the player at a visit of the altar (0 when the name was kept, or not judged). */
export function islesGrayhavenShunSecondsV1(rules: IslesGrayhavenRulesV1, state: IslesGrayhavenStateV1): number {
  return state.sentence ? rules.judgement.options[state.sentence].shunSeconds : 0;
}

// ——— The duel with Mara la Grise (I-GH-06) ———

export type IslesGrayhavenMaraStatusV1 = "fighting" | "down" | "dead" | "burnt";

/** The duel under way: the fight of islesBossV1 and where it stands. */
export interface IslesGrayhavenMaraStateV1 {
  boss: IslesBossStateV1; status: IslesGrayhavenMaraStatusV1;
  /** Seconds left on the count of the bracelet (null out of its phase). */
  countdown: number | null;
}

export type IslesGrayhavenMaraEventV1 =
  | IslesBossEventV1
  | {type: "selfHarm"; boss: string; damage: number}
  | {type: "down"; boss: string; prompt: string; options: {id: string; label: string}[]}
  | {type: "countdownEnded"; boss: string; text: string; damage: number};

/** The rules of the bosses with Mara added (the engine of islesBossV1 then knows her). */
export function islesGrayhavenBossRulesV1(bosses: IslesBossesRulesV1, rules: IslesGrayhavenRulesV1): IslesBossesRulesV1 {
  return {...bosses, bosses: {...bosses.bosses, [rules.mara.boss.id]: rules.mara.boss}};
}

/** The duel about to start, Mara at `at` (the roof of the store). `bosses` must know her (islesGrayhavenBossRulesV1). */
export function createIslesGrayhavenMaraV1(bosses: IslesBossesRulesV1, rules: IslesGrayhavenRulesV1, at: IslesBossPointV1, seed: number): IslesGrayhavenMaraStateV1 {
  return {boss: createIslesBossV1(bosses, rules.mara.boss.id, at, seed), status: "fighting", countdown: null};
}

/** The choices offered once Mara is down: `honor` only with an object of 2003 in hand; the hidden one never. */
export function islesGrayhavenMaraOptionsV1(rules: IslesGrayhavenRulesV1, hasGift: boolean): {id: string; label: string}[] {
  return Object.entries(rules.mara.choice.options).filter(([, option]) => !option.hidden && (!option.requiresGift || hasGift)).map(([id, option]) => ({id, label: option.label}));
}

/**
 * One step of the duel, by the engine of islesBossV1, with what Grayhaven adds: the bracelet can only be torn off during the
 * count (a blow aimed at it earlier lands on the body); each discharge of the bracelet burns Mara too; when the count ends
 * with the bracelet on her arm the backlash hurts the hunter and the duel is to be fought again (`burnt`); once the bracelet
 * is torn off she is down and no blow is passed on (finishing her is the choice `finish`, a grave fault, never an accident).
 */
export function stepIslesGrayhavenMaraV1(bosses: IslesBossesRulesV1, rules: IslesGrayhavenRulesV1, state: IslesGrayhavenMaraStateV1, input: IslesBossInputV1,
  dt: number, hasGift = false): {state: IslesGrayhavenMaraStateV1; events: IslesGrayhavenMaraEventV1[]; hunterDamage: number} {
  if (state.status !== "fighting") return {state, events: [], hunterDamage: 0};
  const m = rules.mara, def = m.boss, phaseId = (index: number) => def.phases[index]?.id ?? "";
  const counting = phaseId(state.boss.phase) === m.countdown.phase;
  const hits = input.hits.map(hit => (hit.target === m.bracelet.part && !counting ? {...hit, target: "body"} : hit));
  const out = stepIslesBossV1(bosses, state.boss, {...input, hits}, dt);
  const events: IslesGrayhavenMaraEventV1[] = [...out.events];
  let boss = out.state;
  const hunterDamage = out.hunterDamage;
  if (boss.status === "defeated") return {state: {boss, status: "dead", countdown: null}, events, hunterDamage};

  // The half-woken bracelet burns her too, never to death.
  const burns = out.events.filter(event => event.type === "attack" && event.attack === m.bracelet.attack).length;
  if (burns > 0 && phaseId(boss.phase) === m.bracelet.phase) {
    const floor = m.bracelet.selfFloor * def.health, health = Math.max(Math.min(boss.health, floor), boss.health - burns * m.bracelet.selfDamage);
    if (health < boss.health) { events.push({type: "selfHarm", boss: def.id, damage: boss.health - health}); boss = {...boss, health}; }
  }
  const now = phaseId(boss.phase);
  if (now === m.countdown.downPhase) {
    if ((boss.parts[m.bracelet.part] ?? 0) > 0) {
      const away = Math.hypot(input.hunter.x - boss.x, input.hunter.z - boss.z), damage = away <= m.countdown.backlash.radius ? m.countdown.backlash.damage : 0;
      events.push({type: "countdownEnded", boss: def.id, text: m.countdown.text, damage});
      return {state: {boss, status: "burnt", countdown: 0}, events, hunterDamage: hunterDamage + damage};
    }
    events.push({type: "down", boss: def.id, prompt: m.choice.prompt, options: islesGrayhavenMaraOptionsV1(rules, hasGift)});
    return {state: {boss, status: "down", countdown: null}, events, hunterDamage};
  }
  const limit = def.phases[boss.phase]?.until.seconds;
  return {state: {boss, status: "fighting", countdown: now === m.countdown.phase && limit !== undefined ? Math.max(0, limit - boss.phaseSeconds) : null}, events, hunterDamage};
}
