/**
 * The Isles V1 · missions of the Hale arc in the whole archipelago (docs/campagne/ISLES_FICHES_MISSIONS_20261122.md,
 * section 8; data: app/game/data/islesMissionsV1.json). Pure and deterministic: a mission opens with a rank of reputation
 * or a finished mission, starts when the hunter reaches its island, and its steps advance with his position, the G key and
 * the deaths around him. The optional objectives of honour are kept or lost as the mission goes.
 */
import type {IslesEventZoneV1} from "./islesEventsV1";

export type IslesMissionStepV1 =
  | {kind: "reach"; zone: string; radius: number; minAltitude?: number; text: string}
  | {kind: "clue"; zone: string; offset?: [number, number]; here?: boolean; radius: number; text: string; read: string}
  | {kind: "hold"; zone: string; offset?: [number, number]; radius: number; seconds: number; text: string}
  | {kind: "listen"; zone: string; radius: number; seconds: number; text: string; read?: string}
  | {kind: "target"; zone: string; type: string; spare?: boolean; text: string; spared?: string}
  | {kind: "leave"; zone: string; meters: number; text: string};

export type IslesMissionObjectiveV1 =
  | {kind: "noCivilianHurt"; text: string}
  | {kind: "alertMax"; level: number; text: string}
  | {kind: "unseen"; text: string};

export interface IslesMissionV1 {
  id: string; title: string; island: string; brief: string;
  opens: {reputation?: number; after?: string};
  /** The mission plays at night only (it waits for the night to start, and pauses by day). */
  night?: boolean;
  /** Population of zones while the mission is under way (guards, hired hunters). */
  population?: Record<string, IslesEventZoneV1>;
  steps: IslesMissionStepV1[];
  objectives: IslesMissionObjectiveV1[];
  reward: {honor: number; codex: string};
}

export interface IslesMissionsRulesV1 { interactRadius: number; spareRadius: number; objectiveBonus: number; list: IslesMissionV1[] }

/** The mission under way: its step, the seconds held or listened at the step, the point the last `reach` was completed at,
 * the objectives lost, and how the target step ended. */
export interface IslesMissionStateV1 {
  id: string | null; step: number; seconds: number; anchor: {x: number; y: number; z: number} | null;
  lost: number[]; spared: boolean;
}

export function createIslesMissionStateV1(): IslesMissionStateV1 {
  return {id: null, step: 0, seconds: 0, anchor: null, lost: [], spared: false};
}

/** Id of the named target of a mission step (one person, placed once). */
export function islesMissionTargetIdV1(mission: IslesMissionV1, step: number): string {
  return "m:" + mission.id + ":" + step;
}

/** Missions that may start now: not done, open by reputation or by a finished mission, in the order of the data. */
export function islesMissionsOpenV1(rules: IslesMissionsRulesV1, reputation: number, done: Record<string, "done">): IslesMissionV1[] {
  return rules.list.filter(mission => !done[mission.id] &&
    (mission.opens.reputation === undefined || reputation >= mission.opens.reputation) &&
    (mission.opens.after === undefined || done[mission.opens.after] === "done"));
}

/** What the world tells a step of the mission. */
export interface IslesMissionContextV1 {
  hunter: {x: number; y: number; z: number};
  islandId: string;
  night: boolean;
  /** G pressed this step, and G held. */
  interact: boolean; interactHeld: boolean;
  dt: number;
  /** Centre of a zone, in metres (null when unknown). */
  zoneAt: (zoneId: string) => {x: number; z: number} | null;
  /** Types and ids of the people killed by the hunter this step, and whether he wounded or killed a civilian. */
  killed: {id: string; type: string}[]; civilianHurt: boolean;
  /** Alert level now, and whether somebody reported the hunter this step. */
  alert: number; reported: boolean;
  /** The named target of the step, when it is near: its id, position and whether it fights. */
  target?: {id: string; x: number; z: number; calm: boolean; dead: boolean} | null;
}

export type IslesMissionEventV1 =
  | {type: "started"; mission: string; text: string}
  | {type: "step"; mission: string; step: number; text: string}
  | {type: "read"; mission: string; text: string}
  | {type: "objectiveLost"; mission: string; text: string}
  | {type: "done"; mission: string; honor: number; codex: string; kept: number; spared: boolean};

/** Where the point of a step is: its zone centre, moved by its offset, or the place the last `reach` was completed at. */
export function islesMissionPointV1(step: IslesMissionStepV1, state: IslesMissionStateV1, zoneAt: IslesMissionContextV1["zoneAt"]): {x: number; z: number} | null {
  if (step.kind === "clue" && step.here && state.anchor) return {x: state.anchor.x, z: state.anchor.z};
  const centre = zoneAt(step.zone);
  if (!centre) return null;
  const offset = (step.kind === "clue" || step.kind === "hold") ? step.offset ?? [0, 0] : [0, 0];
  return {x: centre.x + offset[0], z: centre.z + offset[1]};
}

/** One step of the missions: starts the first open mission of the hunter's island when none is under way, then advances the
 * current one. Returns the new state, the events for the log, and the honour won. Pure. */
export function stepIslesMissionV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1, reputation: number,
  done: Record<string, "done">, ctx: IslesMissionContextV1): {state: IslesMissionStateV1; events: IslesMissionEventV1[]; honor: number} {
  const events: IslesMissionEventV1[] = [];
  let next = state;
  if (next.id === null) {
    const mission = islesMissionsOpenV1(rules, reputation, done).find(item => item.island === ctx.islandId && (!item.night || ctx.night));
    if (!mission) return {state, events, honor: 0};
    next = {...createIslesMissionStateV1(), id: mission.id};
    events.push({type: "started", mission: mission.id, text: "Contrat : " + mission.title + " — " + mission.brief});
    events.push({type: "step", mission: mission.id, step: 0, text: mission.steps[0].text});
  }
  const mission = rules.list.find(item => item.id === next.id);
  if (!mission) return {state: createIslesMissionStateV1(), events, honor: 0};
  if (mission.night && !ctx.night) return {state: next, events, honor: 0};

  // Objectives of honour: lost once, for good.
  const lost = [...next.lost];
  mission.objectives.forEach((objective, index) => {
    if (lost.includes(index)) return;
    const broken = objective.kind === "noCivilianHurt" ? ctx.civilianHurt : objective.kind === "alertMax" ? ctx.alert > objective.level : ctx.reported;
    if (broken) { lost.push(index); events.push({type: "objectiveLost", mission: mission.id, text: "Objectif manqué : " + objective.text}); }
  });
  next = {...next, lost};

  const step = mission.steps[next.step];
  const point = islesMissionPointV1(step, next, ctx.zoneAt);
  const away = point ? Math.hypot(ctx.hunter.x - point.x, ctx.hunter.z - point.z) : Infinity;
  let complete = false, spared = next.spared, seconds = next.seconds, anchor = next.anchor;
  switch (step.kind) {
    case "reach":
      complete = away <= step.radius && ctx.hunter.y >= (step.minAltitude ?? -Infinity);
      if (complete) anchor = {...ctx.hunter};
      break;
    case "clue":
      complete = ctx.interact && away <= Math.max(step.radius, rules.interactRadius);
      if (complete) events.push({type: "read", mission: mission.id, text: step.read});
      break;
    case "hold":
      seconds = away <= step.radius && ctx.interactHeld ? seconds + ctx.dt : 0;
      complete = seconds >= step.seconds;
      break;
    case "listen":
      seconds = away <= step.radius ? seconds + ctx.dt : 0;
      complete = seconds >= step.seconds;
      if (complete && step.read) events.push({type: "read", mission: mission.id, text: step.read});
      break;
    case "target": {
      const id = islesMissionTargetIdV1(mission, next.step), target = ctx.target && ctx.target.id === id ? ctx.target : null;
      if (ctx.killed.some(item => item.id === id) || target?.dead) complete = true;
      else if (step.spare && ctx.interact && target && target.calm && Math.hypot(ctx.hunter.x - target.x, ctx.hunter.z - target.z) <= rules.spareRadius) {
        complete = true; spared = true;
        if (step.spared) events.push({type: "read", mission: mission.id, text: step.spared});
      }
      break;
    }
    case "leave":
      complete = away >= step.meters;
      break;
  }
  if (!complete) return {state: {...next, seconds, anchor, spared}, events, honor: 0};
  if (next.step + 1 < mission.steps.length) {
    events.push({type: "step", mission: mission.id, step: next.step + 1, text: mission.steps[next.step + 1].text});
    return {state: {...next, step: next.step + 1, seconds: 0, anchor, spared}, events, honor: 0};
  }
  const kept = mission.objectives.length - lost.length;
  const honor = Math.round(mission.reward.honor * (1 + rules.objectiveBonus * kept));
  events.push({type: "done", mission: mission.id, honor, codex: mission.reward.codex, kept, spared});
  return {state: createIslesMissionStateV1(), events, honor};
}

/** The populations of the mission under way, as an event the people rules know how to merge (islesPeopleRulesWithEventsV1). */
export function islesMissionPopulationV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1): {island: string; zones: Record<string, IslesEventZoneV1>} | null {
  const mission = rules.list.find(item => item.id === state.id);
  return mission?.population ? {island: mission.island, zones: mission.population} : null;
}
