/**
 * The Isles V1 · missions of the Hale arc in the whole archipelago (docs/campagne/ISLES_FICHES_MISSIONS_20261122.md,
 * section 8; data: app/game/data/islesMissionsV1.json). Pure and deterministic: a mission opens with a rank of reputation
 * or a finished mission, starts when the hunter reaches its island, and its steps advance with his position, the G key and
 * the deaths around him. The optional objectives of honour are kept or lost as the mission goes.
 *
 * I-MP-07 and I-MP-08 add what the boss fights need (app/game/isles/islesBossV1.ts), without changing the other missions:
 * a `reach` or a `clue` may lie inside a place below or inside (`place`, and a `tile` of it), a `boss` step ends when the
 * world reports the boss defeated or spared, and a `choice` step ends with the final choice of the player.
 *
 * Lot R (docs/campagne/ISLES_LOT_R_MISSIONS_ILES_20261215.md; data: app/game/data/islesMissionsIlesV1.json) adds, all optional:
 * a mission found on the spot through a cue of the Bio-mask (`discover`, LD10), open only in some weather or season (`when`,
 * LD8), a `prey` step (a beast of the signature species of the island killed, LD7), and two objectives of GD10: `blade`
 * (the prey or the target finished with the blade) and `noMassacre` (no more than `max` dead besides the target).
 *
 * Lot W (docs/campagne/ISLES_LOT_W_PROIES_LEGENDAIRES_20261216.md): the signature prey of an island has one source, the
 * `islands` of islesLegendaryMindV1.json (lot C), filled into the missions at load (islesMissionsWithSignatureV1); and a
 * `legendary` step ends when the named legendary of islesLivingWorldV1.json is taken (now or before: it never comes back).
 */
import type {IslesEventZoneV1} from "./islesEventsV1";

/** A point inside a place below or inside (islesUndergroundV1): the place id, and a tile of it (u east, v south). Without a
 * tile, being inside the place is enough. */
export interface IslesMissionPlaceV1 { place?: string; tile?: [number, number] }

export type IslesMissionStepV1 =
  | ({kind: "reach"; zone: string; radius: number; minAltitude?: number; text: string} & IslesMissionPlaceV1)
  | ({kind: "clue"; zone: string; offset?: [number, number]; here?: boolean; radius: number; text: string; read: string} & IslesMissionPlaceV1)
  | {kind: "hold"; zone: string; offset?: [number, number]; radius: number; seconds: number; text: string}
  | {kind: "listen"; zone: string; radius: number; seconds: number; text: string; read?: string}
  | {kind: "target"; zone: string; type: string; spare?: boolean; text: string; spared?: string}
  | {kind: "leave"; zone: string; meters: number; text: string}
  /** A boss fight (islesBossV1), set at the zone centre moved by `offset`, or at a tile of a place. It ends when the world
   * reports the boss in `bossDefeated` (killed, or brought to its final choice). */
  | ({kind: "boss"; zone: string; boss: string; offset?: [number, number]; text: string} & IslesMissionPlaceV1)
  /** The final choice after a boss: it ends when the world reports one of `options` in `choice`. */
  | {kind: "choice"; zone: string; boss: string; options: string[]; text: string}
  /** Lot R: `count` beasts of `species` killed by the hunter on the island of the mission (LD7). */
  | {kind: "prey"; zone: string; species: string; count?: number; text: string; read?: string}
  /** Lot W: the legendary `legendary` (an adult of islesLivingWorldV1.json `legendaries`) is taken. */
  | {kind: "legendary"; zone: string; legendary: string; text: string; read?: string};

export type IslesMissionObjectiveV1 =
  | {kind: "noCivilianHurt"; text: string}
  | {kind: "alertMax"; level: number; text: string}
  | {kind: "unseen"; text: string}
  /** Lot R (GD10): the prey or the target of the mission is finished with the blade. */
  | {kind: "blade"; text: string}
  /** Lot R (GD10): no more than `max` people killed during the mission besides its target. */
  | {kind: "noMassacre"; max: number; text: string};

/** Lot R (LD10): where a mission is found, a cue of the Bio-mask at its zone centre moved by `offset`. */
export interface IslesMissionDiscoverV1 { zone: string; offset?: [number, number]; radius: number; cue: string; read: string }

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
  /** Lot R: found on the spot (G at the cue, the Bio-mask in a vision) instead of starting when the hunter lands. */
  discover?: IslesMissionDiscoverV1;
  /** Lot R (LD8): weather types or seasons the mission can be found in (either list absent: any). */
  when?: {weather?: string[]; season?: string[]};
  /** Lot R: signature prey of the island (LD7, filled from islesLegendaryMindV1.json by islesMissionsWithSignatureV1, lot W),
   * duration tier (GD7), thread of the Bible, kind of place it plays in. */
  signature?: string; palier?: "ordinaire" | "grande"; fil?: "argos" | "hale" | "bad-blood"; lieu?: string;
}

export interface IslesMissionsRulesV1 {
  interactRadius: number; spareRadius: number; objectiveBonus: number; list: IslesMissionV1[];
  /** Lot R: how far the cue of a mission to find shows through the Bio-mask, and its colour. */
  discovery?: {cueMeters: number; color: string;
    /** Lot X: within this many metres of the zone of a `prey` step, a beast of its species is put there when none is near. */
    preyCallMeters?: number};
}

/** The mission under way: its step, the seconds held or listened at the step, the point the last `reach` was completed at,
 * the objectives lost, and how the target step ended. */
export interface IslesMissionStateV1 {
  id: string | null; step: number; seconds: number; anchor: {x: number; y: number; z: number} | null;
  lost: number[]; spared: boolean;
  /** The final choice made at a `choice` step (absent before, and in the missions without one). */
  choice?: string;
  /** Lot R: people killed during the mission besides its target, and beasts of the `prey` step under way. */
  kills?: number; prey?: number;
}

/** Lot X: whether the hunter stands close enough to a cue for G to read it (the radius of its `discover`, at least the
 * interact radius). The mode gives such a G to the mission before a passing vehicle. */
export function islesMissionCueInReachV1(rules: Pick<IslesMissionsRulesV1, "interactRadius">, cue: {x: number; z: number; mission: Pick<IslesMissionV1, "discover">},
  hunter: {x: number; z: number}): boolean {
  return Math.hypot(hunter.x - cue.x, hunter.z - cue.z) <= Math.max(cue.mission.discover?.radius ?? 0, rules.interactRadius);
}

/** Lot X: what G at the cue of a night mission tells by day (the mission does not start). */
export const ISLES_MISSION_NIGHT_CUE_V1 = "La piste ne se suit qu'à la nuit tombée : revenir de nuit.";

export function createIslesMissionStateV1(): IslesMissionStateV1 {
  return {id: null, step: 0, seconds: 0, anchor: null, lost: [], spared: false};
}

/** Id of the named target of a mission step (one person, placed once). */
export function islesMissionTargetIdV1(mission: IslesMissionV1, step: number): string {
  return "m:" + mission.id + ":" + step;
}

/** Missions that may start now: not done, open by reputation or by a finished mission, in the order of the data. */
export function islesMissionsOpenV1(rules: IslesMissionsRulesV1, reputation: number, done: Record<string, "done">): IslesMissionV1[] {
  return rules.list.filter(mission => !done[mission.id] && islesMissionOpenNowV1(mission, reputation, done));
}

function islesMissionOpenNowV1(mission: IslesMissionV1, reputation: number, done: Record<string, "done">): boolean {
  return (!done[mission.id] &&
    (mission.opens.reputation === undefined || reputation >= mission.opens.reputation) &&
    (mission.opens.after === undefined || done[mission.opens.after] === "done"));
}

/** Lot R: the missions of `extra` added to `base` (one list, the ids of `base` first; a repeated id is kept once). */
export function islesMissionsMergeV1(base: IslesMissionsRulesV1, extra: {list: IslesMissionV1[]; discovery?: IslesMissionsRulesV1["discovery"]}): IslesMissionsRulesV1 {
  const ids = new Set(base.list.map(mission => mission.id));
  return {...base, ...(extra.discovery ? {discovery: extra.discovery} : {}), list: [...base.list, ...extra.list.filter(mission => !ids.has(mission.id))]};
}

/** Lot R (GD7): ids of the missions that are great targets (an hour or more). */
export function islesMissionsGrandesV1(rules: IslesMissionsRulesV1): string[] {
  return rules.list.filter(mission => mission.palier === "grande").map(mission => mission.id);
}

/** Lot R (LD8): the weather and the season allow the mission (unknown weather or season fails a list that names some). */
export function islesMissionWhenV1(mission: IslesMissionV1, weather?: string | null, season?: string | null): boolean {
  const w = mission.when;
  if (!w) return true;
  return (!w.weather || (!!weather && w.weather.includes(weather))) && (!w.season || (!!season && w.season.includes(season)));
}

/** Lot R (LD10): the cues of the missions to find on an island now, with their point (open, not done, weather and season right). */
export function islesMissionCuesV1(rules: IslesMissionsRulesV1, reputation: number, done: Record<string, "done">, islandId: string,
  zoneAt: IslesMissionContextV1["zoneAt"], weather?: string | null, season?: string | null): {mission: IslesMissionV1; x: number; z: number}[] {
  const cues: {mission: IslesMissionV1; x: number; z: number}[] = [];
  for (const mission of rules.list) {
    if (!mission.discover || mission.island !== islandId || !islesMissionOpenNowV1(mission, reputation, done) || !islesMissionWhenV1(mission, weather, season)) continue;
    const centre = zoneAt(mission.discover.zone);
    if (centre) cues.push({mission, x: centre.x + (mission.discover.offset?.[0] ?? 0), z: centre.z + (mission.discover.offset?.[1] ?? 0)});
  }
  return cues;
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
  /** Types and ids of the people killed by the hunter this step (and the weapon, lot R), and whether he wounded or killed a civilian. */
  killed: {id: string; type: string; weapon?: "blade" | "plasma"}[]; civilianHurt: boolean;
  /** Alert level now, and whether somebody reported the hunter this step. */
  alert: number; reported: boolean;
  /** The named target of the step, when it is near: its id, position and whether it fights. */
  target?: {id: string; x: number; z: number; calm: boolean; dead: boolean} | null;
  /** The place below or inside the hunter is in (null or absent on the surface), and the centre of a tile of a place in metres. */
  inside?: string | null;
  placeAt?: (placeId: string, u: number, v: number) => {x: number; z: number} | null;
  /** Ids of the bosses defeated (killed, or brought to their final choice) this step or before. */
  bossDefeated?: string[];
  /** The final choice of the player this step, if any. */
  choice?: string | null;
  /** Lot R: the Bio-mask is worn in a vision (cues show), the weather and the season of the island, the beasts killed this step. */
  masked?: boolean; weather?: string | null; season?: string | null;
  preyKilled?: {species: string; weapon?: "blade" | "plasma"}[];
  /** Lot W: the legendaries taken this step (and by which weapon), and all those taken in the profile. */
  legendaryKilled?: {id: string; weapon?: "blade" | "plasma"}[];
  legendariesTaken?: readonly string[];
}

export type IslesMissionEventV1 =
  | {type: "started"; mission: string; text: string; discovered?: boolean}
  | {type: "step"; mission: string; step: number; text: string}
  | {type: "read"; mission: string; text: string}
  | {type: "objectiveLost"; mission: string; text: string}
  | {type: "done"; mission: string; honor: number; codex: string; kept: number; spared: boolean; choice?: string};

/** Where the point of a step is: a tile of its place, its zone centre moved by its offset, or the place the last `reach` was
 * completed at. A step inside a place has no point without `placeAt` or without a tile. */
export function islesMissionPointV1(step: IslesMissionStepV1, state: IslesMissionStateV1, zoneAt: IslesMissionContextV1["zoneAt"],
  placeAt?: IslesMissionContextV1["placeAt"]): {x: number; z: number} | null {
  if (step.kind === "clue" && step.here && state.anchor) return {x: state.anchor.x, z: state.anchor.z};
  const inPlace = (step.kind === "reach" || step.kind === "clue" || step.kind === "boss") ? step.place : undefined;
  if (inPlace !== undefined) {
    const tile = (step as IslesMissionPlaceV1).tile;
    return tile && placeAt ? placeAt(inPlace, tile[0], tile[1]) : null;
  }
  const centre = zoneAt(step.zone);
  if (!centre) return null;
  const offset = (step.kind === "clue" || step.kind === "hold" || step.kind === "boss") ? step.offset ?? [0, 0] : [0, 0];
  return {x: centre.x + offset[0], z: centre.z + offset[1]};
}

/** One step of the missions: starts the first open mission of the hunter's island when none is under way, then advances the
 * current one. Returns the new state, the events for the log, and the honour won. Pure. */
export function stepIslesMissionV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1, reputation: number,
  done: Record<string, "done">, ctx: IslesMissionContextV1): {state: IslesMissionStateV1; events: IslesMissionEventV1[]; honor: number} {
  const events: IslesMissionEventV1[] = [];
  let next = state;
  if (next.id === null) {
    const mission = islesMissionsOpenV1(rules, reputation, done).find(item => item.island === ctx.islandId && !item.discover && (!item.night || ctx.night));
    if (!mission) {
      // Lot R (LD10): a mission to find starts with G at its cue, seen through the Bio-mask.
      if (!ctx.interact || !ctx.masked) return {state, events, honor: 0};
      const reached = islesMissionCuesV1(rules, reputation, done, ctx.islandId, ctx.zoneAt, ctx.weather, ctx.season)
        .filter(cue => islesMissionCueInReachV1(rules, cue, ctx.hunter));
      const found = reached.find(cue => !cue.mission.night || ctx.night);
      // Lot X: the cue of a night mission shows by day too; G there said nothing. It now tells the hunter to come back at night.
      if (!found && reached.length) events.push({type: "read", mission: reached[0].mission.id,
        text: "Repère : " + (reached[0].mission.discover?.cue ?? reached[0].mission.title) + ". " + ISLES_MISSION_NIGHT_CUE_V1});
      if (!found) return {state, events, honor: 0};
      const m = found.mission;
      events.push({type: "read", mission: m.id, text: "Repère : " + (m.discover?.read ?? "")});
      events.push({type: "started", mission: m.id, text: "Mission : " + m.title + " — " + m.brief, discovered: true});
      events.push({type: "step", mission: m.id, step: 0, text: m.steps[0].text});
      // The G that read the cue does not also act on the first step.
      return {state: {...createIslesMissionStateV1(), id: m.id}, events, honor: 0};
    }
    next = {...createIslesMissionStateV1(), id: mission.id};
    events.push({type: "started", mission: mission.id, text: "Contrat : " + mission.title + " — " + mission.brief});
    events.push({type: "step", mission: mission.id, step: 0, text: mission.steps[0].text});
  }
  const mission = rules.list.find(item => item.id === next.id);
  if (!mission) return {state: createIslesMissionStateV1(), events, honor: 0};
  if (mission.night && !ctx.night) return {state: next, events, honor: 0};

  // Objectives of honour: lost once, for good.
  const lost = [...next.lost];
  const stepNow = mission.steps[next.step], targetId = stepNow?.kind === "target" ? islesMissionTargetIdV1(mission, next.step) : null;
  const kills = (next.kills ?? 0) + ctx.killed.filter(item => item.id !== targetId).length;
  // GD10: the prey or the target finished this step by another weapon than the blade.
  const notBlade = (stepNow?.kind === "target" && ctx.killed.some(item => item.id === targetId && item.weapon !== undefined && item.weapon !== "blade"))
    || (stepNow?.kind === "prey" && (ctx.preyKilled ?? []).some(item => item.species === stepNow.species && item.weapon !== undefined && item.weapon !== "blade"))
    || (stepNow?.kind === "legendary" && (ctx.legendaryKilled ?? []).some(item => item.id === stepNow.legendary && item.weapon !== undefined && item.weapon !== "blade"));
  mission.objectives.forEach((objective, index) => {
    if (lost.includes(index)) return;
    const broken = objective.kind === "noCivilianHurt" ? ctx.civilianHurt : objective.kind === "alertMax" ? ctx.alert > objective.level
      : objective.kind === "blade" ? notBlade : objective.kind === "noMassacre" ? kills > objective.max : ctx.reported;
    if (broken) { lost.push(index); events.push({type: "objectiveLost", mission: mission.id, text: "Objectif manqué : " + objective.text}); }
  });
  next = {...next, lost, ...(kills ? {kills} : {})};

  const step = mission.steps[next.step];
  const point = islesMissionPointV1(step, next, ctx.zoneAt, ctx.placeAt);
  const away = point ? Math.hypot(ctx.hunter.x - point.x, ctx.hunter.z - point.z) : Infinity;
  /** A step inside a place: the hunter must be in it (and near its tile when it has one). */
  const inPlace = (place: string | undefined, tile: [number, number] | undefined, radius: number) =>
    ctx.inside === place && (tile === undefined || away <= radius);
  let complete = false, spared = next.spared, seconds = next.seconds, anchor = next.anchor, choice = next.choice;
  switch (step.kind) {
    case "reach":
      complete = (step.place !== undefined ? inPlace(step.place, step.tile, step.radius) : away <= step.radius) && ctx.hunter.y >= (step.minAltitude ?? -Infinity);
      if (complete) anchor = {...ctx.hunter};
      break;
    case "clue":
      complete = ctx.interact && (step.place !== undefined
        ? inPlace(step.place, step.tile, Math.max(step.radius, rules.interactRadius)) : away <= Math.max(step.radius, rules.interactRadius));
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
    case "boss":
      complete = (ctx.bossDefeated ?? []).includes(step.boss);
      break;
    case "choice":
      if (ctx.choice && step.options.includes(ctx.choice)) { complete = true; choice = ctx.choice; }
      break;
    case "prey": {
      const got = (next.prey ?? 0) + (ctx.islandId === mission.island ? (ctx.preyKilled ?? []).filter(item => item.species === step.species).length : 0);
      complete = got >= (step.count ?? 1);
      next = {...next, prey: complete ? 0 : got};
      if (complete && step.read) events.push({type: "read", mission: mission.id, text: step.read});
      break;
    }
    case "legendary":
      complete = (ctx.legendaryKilled ?? []).some(item => item.id === step.legendary) || (ctx.legendariesTaken ?? []).includes(step.legendary);
      if (complete && step.read) events.push({type: "read", mission: mission.id, text: step.read});
      break;
  }
  const withChoice = choice !== undefined ? {choice} : {};
  if (!complete) return {state: {...next, seconds, anchor, spared}, events, honor: 0};
  if (next.step + 1 < mission.steps.length) {
    events.push({type: "step", mission: mission.id, step: next.step + 1, text: mission.steps[next.step + 1].text});
    return {state: {...next, step: next.step + 1, seconds: 0, anchor, spared, ...withChoice}, events, honor: 0};
  }
  const kept = mission.objectives.length - lost.length;
  const honor = Math.round(mission.reward.honor * (1 + rules.objectiveBonus * kept));
  events.push({type: "done", mission: mission.id, honor, codex: mission.reward.codex, kept, spared, ...withChoice});
  return {state: createIslesMissionStateV1(), events, honor};
}

/** The populations of the mission under way, as an event the people rules know how to merge (islesPeopleRulesWithEventsV1). */
export function islesMissionPopulationV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1): {island: string; zones: Record<string, IslesEventZoneV1>} | null {
  const mission = rules.list.find(item => item.id === state.id);
  return mission?.population ? {island: mission.island, zones: mission.population} : null;
}

/** The boss of the step under way (a `boss` or a `choice` step): which boss, its zone, and where to set its arena — the zone
 * centre moved by `offset`, or a tile of a place. Null when the step under way has no boss. */
export function islesMissionBossV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1):
  {mission: string; step: number; kind: "boss" | "choice"; boss: string; zone: string; offset: [number, number]; place?: string; tile?: [number, number]} | null {
  const mission = rules.list.find(item => item.id === state.id), step = mission?.steps[state.step];
  if (!mission || !step || (step.kind !== "boss" && step.kind !== "choice")) return null;
  const at = step.kind === "boss" ? {offset: step.offset ?? [0, 0] as [number, number], ...(step.place !== undefined ? {place: step.place} : {}),
    ...(step.tile ? {tile: step.tile} : {})} : {offset: [0, 0] as [number, number]};
  return {mission: mission.id, step: state.step, kind: step.kind, boss: step.boss, zone: step.zone, ...at};
}

/** Lot W: the missions with the signature prey of their island taken from the one list of islesLegendaryMindV1.json
 * (`islands.<id>.signature.species`); a mission of an island the list does not know keeps none. The rules are not changed. */
export function islesMissionsWithSignatureV1(rules: IslesMissionsRulesV1, islands: Record<string, {signature: {species: string}}>): IslesMissionsRulesV1 {
  return {...rules, list: rules.list.map(mission => {
    const species = islands[mission.island]?.signature.species;
    if (species) return {...mission, signature: species};
    const rest = {...mission}; delete rest.signature; return rest;
  })};
}

/** Lot X: the beast the `prey` step under way waits for, its zone and island, and the id one more of it would take when the
 * populations brought none near the zone (`mission:<id>:<step>:<beasts taken>`), or null. The game puts that beast near the
 * zone, so that a mission never hangs on the luck of the draw of the fauna. */
export function islesMissionPreyV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1): {species: string; zone: string; island: string; id: string} | null {
  const mission = rules.list.find(item => item.id === state.id), step = mission?.steps[state.step];
  if (!mission || step?.kind !== "prey") return null;
  return {species: step.species, zone: step.zone, island: mission.island, id: "mission:" + mission.id + ":" + state.step + ":" + (state.prey ?? 0)};
}

/** Lot W: the legendary the step under way calls for (a `legendary` step), or null. While it is, the legendary shows up at
 * its hours without waiting for its day. */
export function islesMissionLegendaryV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1): string | null {
  const step = rules.list.find(item => item.id === state.id)?.steps[state.step];
  return step?.kind === "legendary" ? step.legendary : null;
}

/** ISLES-LOT-AB: whether a beast killed on `island` is the one the step under way asks for — the legendary of a `legendary`
 * step, or a beast of the species of a `prey` step on the island of the mission. The side missions of the Bible use it to
 * leave such a kill out of an objective like « Aucun animal tué par vous » (I-AN-01, `objective.ignore`). */
export function islesMissionWantsBeastV1(rules: IslesMissionsRulesV1, state: IslesMissionStateV1,
  beast: {species?: string | null; legendary?: string | null; island?: string | null}): boolean {
  const mission = rules.list.find(item => item.id === state.id), step = mission?.steps[state.step];
  if (!mission || !step) return false;
  if (step.kind === "legendary") return !!beast.legendary && beast.legendary === step.legendary;
  if (step.kind === "prey") return !!beast.species && beast.species === step.species && beast.island === mission.island;
  return false;
}
