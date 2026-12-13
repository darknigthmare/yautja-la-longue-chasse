/**
 * The Isles V1 · scene I-SC-12, « Le siège »: the hunters gather at the altar of Verdant and Sœur-de-Pierre sends them to
 * Ironhook (docs/campagne/ISLES_FICHES_MISSIONS_20261122.md, section 6; docs/campagne/ISLES_PRODUCTION_COMPLETE_20261121.md:
 * « briefing des 4 Yautja », 0:30; decisions of 13 December 2026: scenes played in the world, the same form as the siege).
 * Data: app/game/data/islesGrayhavenSiegeV1.json; no value of play lives in this code.
 *
 * The same form as islesSiegeIronhookV1, whose structure it reuses: alone or up to `coop.maxHunters` hunters of a room (read
 * in the rules of the siege, never copied), places around the stone drawn from the seed of the world so every hunter of a
 * room sees the same circle, and the host of the room (the eldest of the presence) leads the beats. Nobody is frozen: the
 * hunters keep moving, and walking away from the altar sends the scene back to waiting.
 *
 * A state machine with an explicit table (ISLES_GRAYHAVEN_SIEGE_SCENE_TRANSITIONS_V1). Pure and deterministic.
 */
import {islesSiegeCoopV1, islesSiegeHuntersV1, type IslesSiegeRulesV1} from "./islesSiegeIronhookV1";

export interface IslesGrayhavenSiegeBeatV1 { kind: "image" | "line"; seconds: number; speaker?: string; text: string; soloText?: string }

export interface IslesGrayhavenSiegeSceneRulesV1 {
  id: string; title: string;
  /** The mission the scene opens, the zone of the altar, and the length the production gives the scene. */
  opens: string; altar: string; durationSeconds: number;
  gather: {radius: number; seconds: number; leaveRadius: number; standMeters: number; text: string};
  beats: IslesGrayhavenSiegeBeatV1[];
  /** One more image when Vash'Tar's name was kept on the altar (islesGrayhavenCampaignV1). */
  vashtar: IslesGrayhavenSiegeBeatV1 & {flag: string};
  done: {flag: string; text: string};
}

export type IslesGrayhavenSiegeScenePhaseV1 = "waiting" | "gathering" | "briefing" | "done";

/** From a phase, what moves the scene, to which phase. */
export const ISLES_GRAYHAVEN_SIEGE_SCENE_TRANSITIONS_V1: Readonly<Record<IslesGrayhavenSiegeScenePhaseV1, Readonly<Record<string, IslesGrayhavenSiegeScenePhaseV1>>>> = {
  waiting: {arrived: "gathering"},
  gathering: {gathered: "briefing", left: "waiting"},
  briefing: {ended: "done", left: "waiting"},
  done: {},
};

/** The scene as it stands. Plain data. */
export interface IslesGrayhavenSiegeSceneStateV1 { phase: IslesGrayhavenSiegeScenePhaseV1; beat: number; seconds: number }

export type IslesGrayhavenSiegeSceneEventV1 =
  | {type: "gather"; text: string; present: number; total: number}
  | {type: "image"; scene: string; beat: number; text: string}
  | {type: "line"; scene: string; beat: number; speaker: string; text: string}
  | {type: "left"; scene: string}
  | {type: "done"; scene: string; flag: string; opens: string; text: string};

export function createIslesGrayhavenSiegeSceneV1(): IslesGrayhavenSiegeSceneStateV1 { return {phase: "waiting", beat: -1, seconds: 0}; }

/** Whether the scene may play: the siege can start (its mission is among those open) and the profile has not seen it. */
export function islesGrayhavenSiegeSceneReadyV1(scene: IslesGrayhavenSiegeSceneRulesV1, ctx: {openMissions: readonly string[]; flags: readonly string[]}): boolean {
  return ctx.openMissions.includes(scene.opens) && !ctx.flags.includes(scene.done.flag);
}

/** The beats to play: those of the data, with the image of Vash'Tar's mark after the line when his name was kept; alone,
 * each beat takes its `soloText`. */
export function islesGrayhavenSiegeBeatsV1(scene: IslesGrayhavenSiegeSceneRulesV1, siege: IslesSiegeRulesV1, hunters: number, flags: readonly string[]): IslesGrayhavenSiegeBeatV1[] {
  const solo = islesSiegeHuntersV1(siege, hunters) < 2, beats = scene.beats.slice();
  if (flags.includes(scene.vashtar.flag)) {
    const line = beats.findIndex(beat => beat.kind === "line");
    beats.splice(line + 1, 0, {kind: scene.vashtar.kind, seconds: scene.vashtar.seconds, text: scene.vashtar.text});
  }
  return beats.map(beat => ({kind: beat.kind, seconds: beat.seconds, ...(beat.speaker ? {speaker: beat.speaker} : {}), text: solo && beat.soloText ? beat.soloText : beat.text}));
}

/** Where each hunter stands before the stone: on a circle of `standMeters`, evenly spread, the circle turned by the seed of
 * the world, the places given in the order of the ids, so every client draws the same. At most `coop.maxHunters` places. */
export function islesGrayhavenSiegeStandsV1(scene: IslesGrayhavenSiegeSceneRulesV1, siege: IslesSiegeRulesV1,
  ctx: {seed: number; hunters: readonly string[]; altar: {x: number; z: number}}): {id: string; x: number; z: number; facing: number}[] {
  const ids = [...new Set(ctx.hunters)].sort().slice(0, siege.coop.maxHunters);
  const turn = ((Math.imul(ctx.seed >>> 0 ^ 0x9e3779b9, 2654435761) >>> 0) / 4294967296) * Math.PI * 2;
  return ids.map((id, index) => {
    const angle = turn + (index / Math.max(1, ids.length)) * Math.PI * 2;
    return {id, x: ctx.altar.x + Math.sin(angle) * scene.gather.standMeters, z: ctx.altar.z + Math.cos(angle) * scene.gather.standMeters, facing: angle + Math.PI};
  });
}

/**
 * One step of the scene. `hunters`: the hunters of the room with their positions (one alone); `altar`: the centre of the zone
 * of the altar. The scene waits until every hunter that counts (islesSiegeHuntersV1) stands within `gather.radius` for
 * `gather.seconds`, then plays its beats; if one of them goes beyond `gather.leaveRadius` it goes back to waiting and will
 * play again from its start. At the end it gives its flag and the mission it opens. `ready`: islesGrayhavenSiegeSceneReadyV1.
 */
export function stepIslesGrayhavenSiegeSceneV1(scene: IslesGrayhavenSiegeSceneRulesV1, siege: IslesSiegeRulesV1, state: IslesGrayhavenSiegeSceneStateV1, ctx: {
  ready: boolean; hunters: readonly {id: string; x: number; z: number}[]; altar: {x: number; z: number} | null; dt: number; flags?: readonly string[];
}): {state: IslesGrayhavenSiegeSceneStateV1; events: IslesGrayhavenSiegeSceneEventV1[]} {
  const events: IslesGrayhavenSiegeSceneEventV1[] = [];
  if (state.phase === "done" || !ctx.ready || !ctx.altar) return {state, events};
  const altar = ctx.altar, total = islesSiegeHuntersV1(siege, ctx.hunters.length), dt = Math.max(0, Number.isFinite(ctx.dt) ? ctx.dt : 0);
  const counted = [...ctx.hunters].sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, total);
  const within = (radius: number) => counted.filter(hunter => Math.hypot(hunter.x - altar.x, hunter.z - altar.z) <= radius).length;
  const move = (name: string): IslesGrayhavenSiegeScenePhaseV1 => ISLES_GRAYHAVEN_SIEGE_SCENE_TRANSITIONS_V1[state.phase][name] ?? state.phase;
  const beats = islesGrayhavenSiegeBeatsV1(scene, siege, ctx.hunters.length, ctx.flags ?? []);
  const say = (index: number) => {
    const beat = beats[index];
    if (!beat) return;
    events.push(beat.kind === "line" ? {type: "line", scene: scene.id, beat: index, speaker: beat.speaker ?? "", text: beat.text} : {type: "image", scene: scene.id, beat: index, text: beat.text});
  };
  const gatherText = (present: number) => scene.gather.text.replace("{n}", String(present)).replace("{total}", String(total));

  if (state.phase === "waiting") {
    const present = within(scene.gather.radius);
    if (present === 0) return {state, events};
    events.push({type: "gather", text: gatherText(present), present, total});
    return {state: {phase: move("arrived"), beat: -1, seconds: 0}, events};
  }
  if (within(scene.gather.leaveRadius) < counted.length && (state.phase === "briefing" || within(scene.gather.leaveRadius) === 0)) {
    events.push({type: "left", scene: scene.id});
    return {state: {phase: move("left"), beat: -1, seconds: 0}, events};
  }
  if (state.phase === "gathering") {
    const seconds = within(scene.gather.radius) === counted.length ? state.seconds + dt : 0;
    if (seconds < scene.gather.seconds) return {state: {...state, seconds}, events};
    say(0);
    return {state: {phase: move("gathered"), beat: 0, seconds: 0}, events};
  }
  // Briefing: each beat for its seconds.
  let {beat, seconds} = state;
  seconds += dt;
  while (beat < beats.length && seconds >= beats[beat].seconds) { seconds -= beats[beat].seconds; beat++; say(beat); }
  if (beat < beats.length) return {state: {phase: "briefing", beat, seconds}, events};
  events.push({type: "done", scene: scene.id, flag: scene.done.flag, opens: scene.opens, text: scene.done.text});
  return {state: {phase: move("ended"), beat: beats.length, seconds: 0}, events};
}

/** What a room says of the scene: the beat the host is at (islesRealtimeV1 would carry it as `siege-scene`). */
export interface IslesGrayhavenSiegeRoomMessageV1 { type: string; from: string; beat?: number }

/**
 * The beat a hunter of a room follows: the one the host (`hunters[0]`, the eldest of the presence) last told; null when this
 * hunter is the host, alone, or the host has not spoken yet (then his own scene). Same rule as islesCordonRoomStageV1: what
 * was heard from a hunter who is no longer the host is dropped, and the beat is bounded by the beats of the scene. Pure.
 */
export function islesGrayhavenSiegeRoomBeatV1(scene: IslesGrayhavenSiegeSceneRulesV1, held: {from: string; beat: number} | null,
  messages: readonly IslesGrayhavenSiegeRoomMessageV1[], ctx: {self: string; hunters: readonly {id: string}[]}): {held: {from: string; beat: number} | null; beat: number | null} {
  const host = ctx.hunters[0]?.id ?? null;
  if (!host || host === ctx.self) return {held: null, beat: null};
  let kept = held && held.from === host ? held : null;
  for (const message of messages) {
    if (message.type === "siege-scene" && message.from === host && Number.isInteger(message.beat)) kept = {from: host, beat: message.beat as number};
  }
  return {held: kept, beat: kept ? Math.min(scene.beats.length + 1, Math.max(-1, kept.beat)) : null};
}

/** Whether the room plays the scene together (the line then says « ensemble »): the rule of the siege itself. */
export function islesGrayhavenSiegeSceneCoopV1(siege: IslesSiegeRulesV1, hunters: number): boolean {
  return islesSiegeCoopV1(siege, hunters);
}
