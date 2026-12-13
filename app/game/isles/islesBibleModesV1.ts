/**
 * The Isles V1 · three online modes of the Bible: « Contrat de groupe » (2 to 4 hunters, 15 to 25 minutes, a harder
 * contract of the altar for a group), « Course aux trophées » (2 to 8, 20 minutes, the most honour in trophies brought
 * back to the lair, kill stealing allowed) and « Grand gibier » (2 to 8, 30 minutes, a legendary appears, the first who
 * kills it cleanly wins). Rules, score and end of the game only: pure and deterministic, the time comes from the caller
 * step by step, the draw of the legendary from the seed. The hunt reports what happens (kill, trophy delivered, hunter
 * down, fault, mark) as events; this module never reads the world.
 * Data: app/game/data/islesBibleModesV1.json; design: docs/campagne/MODE_THE_ISLES_20261121.md, section 13.2, and
 * docs/campagne/ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md, sections 3.2, 5 and 7.
 */

export type IslesBibleModeIdV1 = "contrat-de-groupe" | "course-aux-trophees" | "grand-gibier";

/** One objective of a group contract: `count` kills for two hunters, `perPlayer` more for each hunter beyond two. */
export interface IslesGroupObjectiveV1 { target: string; condition: "any" | "blade" | "night" | "dawnDusk" | "unseen"; count: number; perPlayer: number; text: string }

/** A group contract of the altar. */
export interface IslesGroupContractV1 { id: string; minutes: number; reward: number; text: string; objectives: IslesGroupObjectiveV1[] }

/** What the three modes share. */
export interface IslesBibleModeRuleV1 {
  label: string; players: [number, number]; minutes: [number, number];
  /** Rank of reputation that opens the mode. */
  reputation: number;
  pvp: boolean; killSteal: boolean; rule: string;
  timeBonus?: {perMinuteLeft: number; max: number}; cleanBonus?: number; downsPerPlayer?: number; contracts?: IslesGroupContractV1[];
  downed?: "lost";
  appearAfterSeconds?: number; markPrioritySeconds?: number; reward?: number; legendaries?: string[];
}

export interface IslesBibleModesRulesV1 { fault: number; modes: Record<IslesBibleModeIdV1, IslesBibleModeRuleV1>; texts: Record<string, string> }

/** Phases of a game, and the transitions allowed. A game is created running; it ends once. */
export type IslesBibleModePhaseV1 = "running" | "ended";
export const ISLES_BIBLE_MODE_TRANSITIONS_V1: Record<IslesBibleModePhaseV1, readonly IslesBibleModePhaseV1[]> = {running: ["ended"], ended: []};

/** A trophy a hunter carries: the prey and the honour it is worth. */
export interface IslesBibleTrophyV1 { prey: string; honor: number }

/** One hunter of a game. */
export interface IslesBibleModePlayerV1 {
  id: string;
  /** Trophies carried, not yet brought back. */
  carried: IslesBibleTrophyV1[];
  /** Honour of the trophies brought back, how many, and the second of the last one. */
  delivered: number; deliveredCount: number; lastDeliveryAt: number;
  kills: number; faults: number; downs: number; left: boolean;
}

/** How a game ended. `honor`: what each hunter takes away. */
export interface IslesBibleModeOutcomeV1 {
  reason: "contract-done" | "contract-time" | "contract-downs" | "abandoned" | "race-over" | "race-nobody" | "clean-kill" | "theft" | "unclean" | "gone";
  winners: string[]; honor: Record<string, number>; text: string;
}

/** State of a game. */
export interface IslesBibleModeStateV1 {
  mode: IslesBibleModeIdV1; phase: IslesBibleModePhaseV1;
  seconds: number; limitSeconds: number;
  players: IslesBibleModePlayerV1[];
  /** Group contract: the contract, and for each objective the kills needed and done. */
  contract: {id: string; need: number[]; done: number[]} | null;
  /** Grand gibier: the legendary, when it appears, and who marked it first and when. */
  legendary: {id: string; appearsAt: number; appeared: boolean; markedBy: string | null; markedAt: number} | null;
  outcome: IslesBibleModeOutcomeV1 | null;
}

/** What the hunt reports. */
export type IslesBibleModeEventV1 =
  | {kind: "kill"; by: string; target: string; honor: number; legendary?: string; blade?: boolean; night?: boolean; dawnDusk?: boolean; seen?: boolean}
  | {kind: "deliver"; by: string}
  | {kind: "down"; player: string}
  | {kind: "fault"; player: string}
  | {kind: "mark"; by: string}
  | {kind: "leave"; player: string};

/** A line for the log of the game. */
export interface IslesBibleModeNoteV1 { kind: "appeared" | "ended" | "objective" | "marked"; text: string; legendary?: string }

function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Honour lost for a number of faults (0, never -0, without any). */
function penalty(rules: IslesBibleModesRulesV1, faults: number): number { return faults > 0 ? faults * rules.fault : 0; }

/** Whether a group may start a mode: enough hunters and not too many, each of the rank the mode asks for. */
export function islesBibleModeCanStartV1(rules: IslesBibleModesRulesV1, mode: IslesBibleModeIdV1, players: readonly {id: string; reputation: number}[]): {ok: boolean; reason: string} {
  const rule = rules.modes[mode], [min, max] = rule.players;
  if (players.length < min) return {ok: false, reason: rule.label + " : il faut au moins " + min + " chasseurs."};
  if (players.length > max) return {ok: false, reason: rule.label + " : " + max + " chasseurs au plus."};
  if (new Set(players.map(player => player.id)).size !== players.length) return {ok: false, reason: "Un chasseur est inscrit deux fois."};
  const low = players.find(player => player.reputation < rule.reputation);
  if (low) return {ok: false, reason: rule.label + " : réputation " + rule.reputation + " demandée à chaque chasseur."};
  return {ok: true, reason: ""};
}

/** A game of a mode. The group contract is `options.contract`, or drawn from the seed; the legendary of the Grand
 * gibier is `options.legendary`, or drawn from the seed among those of the data that `options.available` allows. */
export function createIslesBibleModeV1(rules: IslesBibleModesRulesV1, mode: IslesBibleModeIdV1, playerIds: readonly string[], seed: number,
  options: {contract?: string; legendary?: string; available?: readonly string[]} = {}): IslesBibleModeStateV1 {
  const rule = rules.modes[mode];
  const players = playerIds.map(id => ({id, carried: [], delivered: 0, deliveredCount: 0, lastDeliveryAt: 0, kills: 0, faults: 0, downs: 0, left: false}));
  const state: IslesBibleModeStateV1 = {mode, phase: "running", seconds: 0, limitSeconds: rule.minutes[1] * 60, players, contract: null, legendary: null, outcome: null};
  if (mode === "contrat-de-groupe") {
    const list = rule.contracts ?? [], contract = list.find(item => item.id === options.contract) ?? list[Math.floor(hash(seed, 1) * list.length)];
    const extra = Math.max(0, playerIds.length - rule.players[0]);
    state.contract = {id: contract.id, need: contract.objectives.map(objective => objective.count + objective.perPlayer * extra), done: contract.objectives.map(() => 0)};
    state.limitSeconds = Math.min(rule.minutes[1], Math.max(rule.minutes[0], contract.minutes)) * 60;
  }
  if (mode === "grand-gibier") {
    const all = rule.legendaries ?? [], pool = options.available ? all.filter(id => options.available!.includes(id)) : all, list = pool.length ? pool : all;
    state.legendary = {id: options.legendary ?? list[Math.floor(hash(seed, 2) * list.length)], appearsAt: rule.appearAfterSeconds ?? 0, appeared: false, markedBy: null, markedAt: 0};
  }
  return state;
}

/** Score of a hunter now: honour of the trophies brought back, less his faults. */
export function islesBibleModeScoreV1(rules: IslesBibleModesRulesV1, player: IslesBibleModePlayerV1): number {
  return player.delivered + penalty(rules, player.faults);
}

/** Hunters in the order of the Course aux trophées: best score, then most trophies brought back, then the one who brought
 * his last trophy first. */
export function islesBibleModeStandingsV1(rules: IslesBibleModesRulesV1, state: IslesBibleModeStateV1): {id: string; score: number; trophies: number; carried: number; left: boolean}[] {
  return [...state.players].sort((a, b) => islesBibleModeScoreV1(rules, b) - islesBibleModeScoreV1(rules, a) || b.deliveredCount - a.deliveredCount || a.lastDeliveryAt - b.lastDeliveryAt)
    .map(player => ({id: player.id, score: islesBibleModeScoreV1(rules, player), trophies: player.deliveredCount, carried: player.carried.length, left: player.left}));
}

/** Who holds the priority on the legendary now: the first who marked it, while his mark is fresh and he is in the game. */
export function islesGrandGibierMarkerV1(rules: IslesBibleModesRulesV1, state: IslesBibleModeStateV1): string | null {
  const legendary = state.legendary;
  if (!legendary || !legendary.markedBy) return null;
  const marker = state.players.find(player => player.id === legendary.markedBy);
  return marker && !marker.left && state.seconds - legendary.markedAt < (rules.modes["grand-gibier"].markPrioritySeconds ?? 0) ? legendary.markedBy : null;
}

function end(state: IslesBibleModeStateV1, rules: IslesBibleModesRulesV1, reason: IslesBibleModeOutcomeV1["reason"], winners: string[], honor: Record<string, number>, textKey: string): {state: IslesBibleModeStateV1; notes: IslesBibleModeNoteV1[]} {
  if (!ISLES_BIBLE_MODE_TRANSITIONS_V1[state.phase].includes("ended")) return {state, notes: []};
  const text = rules.texts[textKey] ?? "";
  for (const player of state.players) honor[player.id] = honor[player.id] ?? penalty(rules, player.faults);
  return {state: {...state, phase: "ended", outcome: {reason, winners, honor, text}}, notes: [{kind: "ended", text}]};
}

function endGroup(state: IslesBibleModeStateV1, rules: IslesBibleModesRulesV1, success: boolean, reason: IslesBibleModeOutcomeV1["reason"], textKey: string) {
  const rule = rules.modes["contrat-de-groupe"], contract = (rule.contracts ?? []).find(item => item.id === state.contract?.id);
  const honor: Record<string, number> = {};
  const present = state.players.filter(player => !player.left);
  if (success && contract) {
    const minutesLeft = Math.floor(Math.max(0, state.limitSeconds - state.seconds) / 60);
    const time = Math.min(rule.timeBonus?.max ?? 0, minutesLeft * (rule.timeBonus?.perMinuteLeft ?? 0));
    const clean = state.players.every(player => player.faults === 0) ? Math.round(contract.reward * (rule.cleanBonus ?? 0)) : 0;
    // The group shares the contract: each hunter still present takes the whole reward, less his own faults.
    for (const player of present) honor[player.id] = contract.reward + time + clean + penalty(rules, player.faults);
  }
  return end(state, rules, reason, success ? present.map(player => player.id) : [], honor, textKey);
}

function endRace(state: IslesBibleModeStateV1, rules: IslesBibleModesRulesV1) {
  const honor: Record<string, number> = {};
  for (const player of state.players) honor[player.id] = islesBibleModeScoreV1(rules, player);
  const ranked = state.players.filter(player => !player.left && player.deliveredCount > 0)
    .sort((a, b) => islesBibleModeScoreV1(rules, b) - islesBibleModeScoreV1(rules, a) || b.deliveredCount - a.deliveredCount || a.lastDeliveryAt - b.lastDeliveryAt);
  if (!ranked.length) return end(state, rules, "race-nobody", [], honor, "raceNobody");
  const first = ranked[0], same = (player: IslesBibleModePlayerV1) => islesBibleModeScoreV1(rules, player) === islesBibleModeScoreV1(rules, first) &&
    player.deliveredCount === first.deliveredCount && player.lastDeliveryAt === first.lastDeliveryAt;
  return end(state, rules, "race-over", ranked.filter(same).map(player => player.id), honor, "raceOver");
}

/** Time passes. The legendary of the Grand gibier appears when its delay is over; at the end of the time the group
 * contract is lost, the Course aux trophées is counted, and the legendary withdraws. Pure. */
export function stepIslesBibleModeV1(state: IslesBibleModeStateV1, rules: IslesBibleModesRulesV1, dt: number, names: Record<string, string> = {}): {state: IslesBibleModeStateV1; notes: IslesBibleModeNoteV1[]} {
  if (state.phase !== "running" || !(dt > 0)) return {state, notes: []};
  const notes: IslesBibleModeNoteV1[] = [];
  state = {...state, seconds: Math.min(state.limitSeconds, state.seconds + dt)};
  if (state.legendary && !state.legendary.appeared && state.seconds >= state.legendary.appearsAt) {
    state = {...state, legendary: {...state.legendary, appeared: true}};
    notes.push({kind: "appeared", legendary: state.legendary!.id, text: (rules.texts.appeared ?? "").replace("{name}", names[state.legendary!.id] ?? state.legendary!.id)});
  }
  if (state.seconds >= state.limitSeconds) {
    const ended = state.mode === "contrat-de-groupe" ? endGroup(state, rules, false, "contract-time", "contractFailedTime")
      : state.mode === "course-aux-trophees" ? endRace(state, rules) : end(state, rules, "gone", [], {}, "gone");
    return {state: ended.state, notes: [...notes, ...ended.notes]};
  }
  return {state, notes};
}

/** Something the hunt reports. Events of a hunter who is not in the game, who left, or after the end, change nothing.
 * Pure: the state given is not modified. */
export function islesBibleModeEventV1(state: IslesBibleModeStateV1, rules: IslesBibleModesRulesV1, event: IslesBibleModeEventV1): {state: IslesBibleModeStateV1; notes: IslesBibleModeNoteV1[]} {
  const id = "by" in event ? event.by : event.player, actor = state.players.find(player => player.id === id);
  if (state.phase !== "running" || !actor || actor.left) return {state, notes: []};
  const notes: IslesBibleModeNoteV1[] = [];
  const update = (change: Partial<IslesBibleModePlayerV1>) => { state = {...state, players: state.players.map(player => player.id === id ? {...player, ...change} : player)}; };
  const rule = rules.modes[state.mode];

  if (event.kind === "fault") update({faults: actor.faults + 1});
  if (event.kind === "leave") {
    update({left: true, carried: []});
    const present = state.players.filter(player => !player.left);
    if (present.length < rule.players[0]) {
      // Too few hunters left: the race goes to the one who stays; the other modes stop without a winner.
      if (state.mode === "course-aux-trophees") return endRace(state, rules);
      return state.mode === "contrat-de-groupe" ? endGroup(state, rules, false, "abandoned", "abandoned") : end(state, rules, "abandoned", [], {}, "abandoned");
    }
  }
  if (event.kind === "down") {
    // A hunter who falls comes back at the lair without the trophies he carried.
    update({downs: actor.downs + 1, carried: []});
    if (state.mode === "contrat-de-groupe" && state.players.reduce((sum, player) => sum + player.downs, 0) > (rule.downsPerPlayer ?? 0) * state.players.length)
      return endGroup(state, rules, false, "contract-downs", "contractFailedDowns");
  }
  if (event.kind === "deliver" && actor.carried.length) {
    update({carried: [], delivered: actor.delivered + actor.carried.reduce((sum, trophy) => sum + trophy.honor, 0), deliveredCount: actor.deliveredCount + actor.carried.length, lastDeliveryAt: state.seconds});
  }
  if (event.kind === "mark" && state.legendary?.appeared && !islesGrandGibierMarkerV1(rules, state)) {
    state = {...state, legendary: {...state.legendary, markedBy: id, markedAt: state.seconds}};
    notes.push({kind: "marked", text: "", legendary: state.legendary!.id});
  }
  if (event.kind === "kill") {
    // The trophy goes to the one who gave the blow. In the Course aux trophées that is the rule (stealing is allowed).
    update({kills: actor.kills + 1, carried: [...actor.carried, {prey: event.legendary ?? event.target, honor: Math.max(0, Math.round(event.honor))}]});
    if (state.mode === "contrat-de-groupe" && state.contract) {
      const contract = (rule.contracts ?? []).find(item => item.id === state.contract!.id), done = [...state.contract.done];
      contract?.objectives.forEach((objective, index) => {
        const met = objective.condition === "any" || (objective.condition === "blade" && event.blade) || (objective.condition === "night" && event.night) ||
          (objective.condition === "dawnDusk" && event.dawnDusk) || (objective.condition === "unseen" && event.seen === false);
        if (objective.target === event.target && met && done[index] < state.contract!.need[index]) {
          done[index]++;
          if (done[index] === state.contract!.need[index]) notes.push({kind: "objective", text: objective.text});
        }
      });
      state = {...state, contract: {...state.contract, done}};
      if (done.every((count, index) => count >= state.contract!.need[index])) {
        const ended = endGroup(state, rules, true, "contract-done", "contractDone");
        return {state: ended.state, notes: [...notes, ...ended.notes]};
      }
    }
    if (state.mode === "grand-gibier" && state.legendary?.appeared && event.legendary === state.legendary.id) {
      const marker = islesGrandGibierMarkerV1(rules, state), reward = rule.reward ?? 0;
      const killer = state.players.find(player => player.id === id)!;
      let ended;
      // Clean: the killer committed no fault in this game, and nobody else holds the priority of the first mark.
      if (marker && marker !== id) ended = end(state, rules, "theft", [marker], {[marker]: reward + penalty(rules, state.players.find(player => player.id === marker)!.faults), [id]: penalty(rules, killer.faults + 1)}, "theft");
      else if (killer.faults > 0) ended = end(state, rules, "unclean", [], {}, "unclean");
      else ended = end(state, rules, "clean-kill", [id], {[id]: reward}, "cleanKill");
      return {state: ended.state, notes: [...notes, ...ended.notes]};
    }
  }
  return {state, notes};
}
