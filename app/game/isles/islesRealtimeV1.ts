import {buildIslesHunterAppearanceV269, createIslesPresentationStoreV269, islesPresentationSessionV269, islesPresentationSessionValidV269,
  parseIslesAppearancePacketV269, parseIslesPresentationFrameV269, parseIslesPresentationPacketV269, ISLES_PRESENTATION_LIMITS_V269,
  type IslesHunterAppearanceV269, type IslesHunterPresentationFrameV269, type IslesHunterPresentationViewV269,
  type IslesAppearancePacketV269, type IslesPresentationPacketV269} from "./islesHunterPresentationV269";
import {parseIslesBibleSuiteRoomSnapV1, type IslesBibleSuiteRoomSnapV1} from "./islesBibleSuiteRoomV1";
import {createIslesVocalSenderV270, createIslesVocalStoreV270, parseIslesVocalPacketV270,
  type IslesVocalEventV270, type IslesVocalPacketV270, type IslesVocalViewV270} from "./islesVocalProtocolV270";
import {ISLES_BIOMASK_NETWORK_LIMITS_V3, parseIslesBiomaskPacketV3, parseIslesBiomaskSnapshotV3,
  type IslesBiomaskPacketV3, type IslesBiomaskSnapshotV3} from "./islesBiomaskNetworkV3";
import {hunterBiomaskIdentityV2} from "../systems/biomaskIdentityV2";
import {createIslesBiomaskSfxSenderV4,createIslesBiomaskSfxStoreV4,parseIslesBiomaskSfxPacketV4,
  type IslesBiomaskSfxPacketV4,type IslesBiomaskSfxViewV4} from "./islesBiomaskSfxProtocolV4";
import type {IslesBiomaskSfxEventV4} from "./islesBiomaskSfxV4";
import {infestationRoomParseV1, type InfestationRoomMessageV1, type InfestationRoomOutgoingV1} from "./islesInfestationRoomV1";
/**
 * The Isles V1 · hunting together in the whole archipelago, over Supabase Realtime (docs/campagne/ISLES_MULTIJOUEUR_20261129.md).
 * The room code gives the channel and the seed of the world, so every hunter of a room has the same archipelago; the
 * channel carries the hunters (presence), their state ten times a second, the kills, the clock of the eldest hunter and
 * the events it forces, the mission the eldest leads, the honour of a kill shared with the companions in range, and short
 * phrases from a closed list (never free text). Plain WebSocket and the Realtime protocol: no extra dependency. Everything
 * that arrives is checked; a type it does not know is ignored, so an older client keeps playing with a newer one.
 */
import roomJson from "../data/islesRoomV1.json";
import pvpJson from "../data/islesHunterPvpV1.json";
import {islesHunterPvpParseV1, type IslesHunterPvpRulesV1} from "./islesHunterPvpV1";
import roomModesJson from "../data/islesRoomModesV1.json";
import {ISLES_ASYM_MATCH_EVENTS_V1, islesRoomModesParseV1, type IslesRoomModesMessageV1, type IslesRoomModesRulesV1} from "./islesRoomModesV1";

/** Letters and digits that cannot be mistaken for one another. */
export const ISLES_ROOM_ALPHABET_V1 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ISLES_ROOM_CODE_LENGTH_V1 = 6;
export const ISLES_ROOM_MAX_HUNTERS_V1 = 6;
/** Seconds between two `state`, between two `clock` of the eldest, and the delay of the remote view (ms). */
export const ISLES_REALTIME_TIMING_V1 = {stateSeconds: 0.1, clockSeconds: 5, viewDelayMs: 150, heartbeatMs: 25000};

/** Rules of the room (app/game/data/islesRoomV1.json): the share of the honour of a kill and the closed list of phrases. */
export interface IslesRoomRulesV1 {
  /** The killer keeps `killerShare` of the honour; the companions within `rangeMeters` share the rest equally. */
  trophy: {killerShare: number; rangeMeters: number};
  /** One phrase per hunter every `minIntervalMs`; the `keep` last ones are kept `maxAgeSeconds`. */
  say: {minIntervalMs: number; keep: number; maxAgeSeconds: number; phrases: {id: string; text: string}[]};
}
export const ISLES_ROOM_RULES_V1: IslesRoomRulesV1 = roomJson;
/** At most 8 phrases in the closed list; a mission has at most 64 steps. */
export const ISLES_ROOM_MAX_PHRASES_V1 = 8;
export const ISLES_ROOM_MAX_MISSION_STEPS_V1 = 64;

/** A new room code from a random source in [0, 1). */
export function islesRoomCodeV1(random: () => number): string {
  let code = "";
  for (let i = 0; i < ISLES_ROOM_CODE_LENGTH_V1; i++) code += ISLES_ROOM_ALPHABET_V1[Math.floor(random() * ISLES_ROOM_ALPHABET_V1.length) % ISLES_ROOM_ALPHABET_V1.length];
  return code;
}

/** A typed code, cleaned (spaces, lower case), or null when it is not a room code. */
export function islesRoomCodeParseV1(value: string): string | null {
  const code = value.replace(/\s+/g, "").toUpperCase();
  return code.length === ISLES_ROOM_CODE_LENGTH_V1 && [...code].every(char => ISLES_ROOM_ALPHABET_V1.includes(char)) ? code : null;
}

/** The seed of the world of a room: the same code, the same archipelago. */
export function islesRoomSeedV1(code: string): number {
  let hash = 2166136261;
  for (const char of code) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return 1 + ((hash >>> 0) % 99999);
}

/** The state of a hunter, as it travels. */
export interface IslesHunterStateV1 { x: number; y: number; z: number; facing: number; cloaked: boolean; health: number; riding: string | null; inside: string | null }

export type IslesRealtimeMessageV1 =
  | {type: "appearance"; from: string; packet: IslesAppearancePacketV269}
  | {type: "presentation"; from: string; packet: IslesPresentationPacketV269}
  | {type: "biomask"; from: string; packet: IslesBiomaskPacketV3}
  | {type: "biomask-sfx"; from: string; packet: IslesBiomaskSfxPacketV4}
  | {type: "vocal"; from: string; packet: IslesVocalPacketV270}
  | {type: "state"; from: string; t: number; state: IslesHunterStateV1; session?: string}
  | {type: "kill"; from: string; target: string; kind: "person" | "animal"}
  | {type: "clock"; from: string; seconds: number}
  | {type: "event"; from: string; id: string}
  /** The mission the room follows: its id, the index of its step (from 0) and where it stands. */
  | {type: "mission"; from: string; mission: string; step: number; status: IslesRoomMissionStatusV1}
  /** A kill that gives honour: the target, the hunter who struck the fatal blow (always the sender), its base honour,
   * whether it was a fault (a civilian), and the companions the killer saw in range with their distance in metres. */
  | {type: "trophy"; from: string; target: string; kind: "person" | "animal"; by: string; honor: number; fault: boolean; near: IslesTrophyNearV1[]}
  /** A phrase of the closed list (its id), never free text. */
  | {type: "say"; from: string; phrase: string}
  /** A blow given to a shared boss (the commander of the siege of Ironhook, islesSiegeIronhookV1): each hunter's copy of the
   * boss takes it after its own checks (boss under way, damage cap, rate). */
  | {type: "bossHit"; from: string; boss: string; damage: number; weapon: "blade" | "plasma"; part?: string}
  /** The host's stage of the cordon of ARGOS: the room follows it (islesCordonV1 islesCordonRoomStageV1). */
  | {type: "cordon"; from: string; stage: number}
  /** A blow of a hunter on another (islesHunterPvpV1): the target checks it again with its own state before taking it. */
  | {type: "hunterHit"; from: string; to: string; damage: number; weapon: string}
  /** The friendly fire of the room, set by the eldest (islesHunterPvpV1 setIslesHunterRoomCombatV1). */
  | {type: "roomCombat"; from: string; friendlyFire: boolean}
  /** A duel asked, accepted, refused or yielded between two hunters of the room (islesHunterPvpV1, consented duel). */
  | {type: "duel"; from: string; to: string; action: "challenge" | "accept" | "refuse" | "yield"}
  /** The host's snapshot of the Bible suite (trials, events, siege), followed by the others (islesBibleSuiteRoomV1). */
  | {type: "bibleSuite"; from: string; snap: IslesBibleSuiteRoomSnapV1}
  /** The modes of the room (lot O): mode held by the eldest, honour challenges, seats and lobby of the asymmetric mode (islesRoomModesV1). */
  | IslesRoomModesMessageV1;

export type IslesRoomMissionStatusV1 = "started" | "step" | "done" | "failed";
const MISSION_STATUSES: readonly IslesRoomMissionStatusV1[] = ["started", "step", "done", "failed"];
/** A companion the killer saw within reach, `meters` away. */
export interface IslesTrophyNearV1 { id: string; meters: number }

const finite = (value: unknown, limit: number): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length > 0 && value.length <= max;
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const phraseOf = (id: unknown, rules: IslesRoomRulesV1["say"]) => typeof id === "string" ? rules.phrases.slice(0, ISLES_ROOM_MAX_PHRASES_V1).find(item => item.id === id) ?? null : null;

/** The companions of a `trophy`: at most 5, each once, never the killer, a distance in [0, 10 000] m; null when wrong. */
function nearOf(value: unknown, from: string): IslesTrophyNearV1[] | null {
  if (!Array.isArray(value) || value.length > ISLES_ROOM_MAX_HUNTERS_V1 - 1) return null;
  const near: IslesTrophyNearV1[] = [];
  for (const entry of value) {
    if (!object(entry) || !text(entry.id, 64) || entry.id === from || near.some(item => item.id === entry.id)) return null;
    if (!finite(entry.meters, 1e4) || entry.meters < 0) return null;
    near.push({id: entry.id, meters: entry.meters});
  }
  return near;
}

/** A message of the channel after checking its type, its numbers and the length of its texts; null when anything is wrong. */
export function islesRealtimeParseV1(event: unknown, payload: unknown, rules: IslesRoomRulesV1 = ISLES_ROOM_RULES_V1): IslesRealtimeMessageV1 | null {
  if (!object(payload) || !text(payload.from, 64)) return null;
  const from = payload.from;
  if (event === "appearance" || event === "presentation" || event === "vocal" || event === "biomask" || event === "biomask-sfx") {
    if (Object.keys(payload).some(key => key !== "from" && key !== "packet")) return null;
    if(event==="biomask-sfx"){const packet=parseIslesBiomaskSfxPacketV4(payload.packet);return packet?{type:"biomask-sfx",from,packet}:null;}
    if (event === "biomask") { const packet = parseIslesBiomaskPacketV3(payload.packet); return packet ? {type: "biomask", from, packet} : null; }
    if (event === "vocal") { const packet = parseIslesVocalPacketV270(payload.packet); return packet ? {type: "vocal", from, packet} : null; }
    if (event === "appearance") { const packet = parseIslesAppearancePacketV269(payload.packet); return packet ? {type: "appearance", from, packet} : null; }
    const packet = parseIslesPresentationPacketV269(payload.packet); return packet ? {type: "presentation", from, packet} : null;
  }
  if (event === "state" && finite(payload.t, 1e9) && object(payload.state)) {
    const s = payload.state;
    if (payload.session !== undefined && !islesPresentationSessionValidV269(payload.session)) return null;
    if (!finite(s.x, 1e6) || !finite(s.y, 1e5) || !finite(s.z, 1e6) || !finite(s.facing, 100) || typeof s.cloaked !== "boolean" || !finite(s.health, 1e4)) return null;
    const riding = s.riding === null || s.riding === undefined ? null : text(s.riding, 64) ? s.riding : undefined;
    const inside = s.inside === null || s.inside === undefined ? null : text(s.inside, 64) ? s.inside : undefined;
    if (riding === undefined || inside === undefined) return null;
    return {type: "state", from, t: payload.t, ...(islesPresentationSessionValidV269(payload.session) ? {session: payload.session} : {}), state: {x: s.x, y: s.y, z: s.z, facing: s.facing, cloaked: s.cloaked, health: Math.max(0, s.health), riding, inside}};
  }
  if (event === "kill" && text(payload.target, 80) && (payload.kind === "person" || payload.kind === "animal")) return {type: "kill", from, target: payload.target, kind: payload.kind};
  if (event === "clock" && finite(payload.seconds, 1e9) && payload.seconds >= 0) return {type: "clock", from, seconds: payload.seconds};
  if (event === "event" && text(payload.id, 64)) return {type: "event", from, id: payload.id};
  if (event === "mission" && text(payload.mission, 32) && Number.isInteger(payload.step) && finite(payload.step, ISLES_ROOM_MAX_MISSION_STEPS_V1 - 1)
    && (payload.step as number) >= 0 && MISSION_STATUSES.includes(payload.status as IslesRoomMissionStatusV1)) {
    return {type: "mission", from, mission: payload.mission, step: payload.step as number, status: payload.status as IslesRoomMissionStatusV1};
  }
  if (event === "trophy" && text(payload.target, 80) && (payload.kind === "person" || payload.kind === "animal") && payload.by === from
    && finite(payload.honor, 1e5) && typeof payload.fault === "boolean") {
    const near = nearOf(payload.near, from);
    return near ? {type: "trophy", from, target: payload.target, kind: payload.kind, by: from, honor: payload.honor, fault: payload.fault, near} : null;
  }
  if (event === "say" && phraseOf(payload.phrase, rules.say)) return {type: "say", from, phrase: payload.phrase as string};
  if (event === "bossHit" && text(payload.boss, 32) && finite(payload.damage, 1e4) && payload.damage > 0 && (payload.weapon === "blade" || payload.weapon === "plasma")
    && (payload.part === undefined || text(payload.part, 32))) {
    return {type: "bossHit", from, boss: payload.boss, damage: payload.damage, weapon: payload.weapon, ...(payload.part !== undefined ? {part: payload.part as string} : {})};
  }
  if (event === "cordon" && Number.isInteger(payload.stage) && (payload.stage as number) >= 1 && (payload.stage as number) <= ISLES_ROOM_MAX_CORDON_STAGE_V1) {
    return {type: "cordon", from, stage: payload.stage as number};
  }
  if (event === "bibleSuite") {
    if (Object.keys(payload).some(key => key !== "from" && key !== "snap")) return null;
    const snap = parseIslesBibleSuiteRoomSnapV1(payload.snap);
    return snap ? {type: "bibleSuite", from, snap} : null;
  }
  if (event === "hunterHit" || event === "roomCombat" || event === "duel") {
    const pvp = islesHunterPvpParseV1(event, payload, pvpJson as unknown as IslesHunterPvpRulesV1);
    return pvp && (pvp.type === "hunterHit" || pvp.type === "roomCombat" || pvp.type === "duel") ? pvp : null;
  }
  if (event === "roomMode" || event === "honorChallenge" || event === "asymSeat" || event === "asymLobby" || event === "asymVerify" || ISLES_ASYM_MATCH_EVENTS_V1.includes(event as string)) {
    return islesRoomModesParseV1(event, payload, roomModesJson as unknown as IslesRoomModesRulesV1);
  }
  return null;
}

/** The highest stage of the cordon a room message may carry (the data has 6; room for more). */
export const ISLES_ROOM_MAX_CORDON_STAGE_V1 = 32;

/** The hunters present, from the presence state of the channel: id, name and the time they joined, the eldest first. */
export interface IslesHunterPresenceV1 { id: string; name: string; joinedAt: number; presentationSession?: string }

export function islesRealtimePresenceV1(state: unknown): IslesHunterPresenceV1[] {
  if (!object(state)) return [];
  const hunters: IslesHunterPresenceV1[] = [];
  for (const [key, entry] of Object.entries(state)) {
    const metas = object(entry) && Array.isArray(entry.metas) ? entry.metas : [];
    const meta = metas.find(object);
    if (!meta || key.length > 64) continue;
    hunters.push({id: key, name: text(meta.name, 24) ? meta.name : "Chasseur", joinedAt: finite(meta.joinedAt, 1e13) ? meta.joinedAt : 0,
      ...(islesPresentationSessionValidV269(meta.presentationSession) ? {presentationSession: meta.presentationSession} : {})});
  }
  return hunters.sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
}

/** Applies a presence diff (joins and leaves) to a presence state. Pure. */
export function islesRealtimePresenceDiffV1(state: Record<string, unknown>, diff: unknown): Record<string, unknown> {
  if (!object(diff)) return state;
  const next = {...state};
  if (object(diff.joins)) for (const [key, entry] of Object.entries(diff.joins)) next[key] = entry;
  if (object(diff.leaves)) for (const key of Object.keys(diff.leaves)) delete next[key];
  return next;
}

/** The remote hunter seen `delayMs` in the past: linear between the two states around that time (received times, ms). */
export function islesRealtimeInterpolateV1(samples: {at: number; state: IslesHunterStateV1}[], now: number, delayMs: number): IslesHunterStateV1 | null {
  if (!samples.length) return null;
  const time = now - delayMs;
  let before = samples[0], after = samples[samples.length - 1];
  for (const sample of samples) {
    if (sample.at <= time) before = sample;
    if (sample.at >= time) { after = sample; break; }
  }
  if (after.at <= before.at || time <= before.at) return time <= before.at ? before.state : after.state;
  const f = Math.min(1, (time - before.at) / (after.at - before.at)), a = before.state, b = after.state;
  let turn = b.facing - a.facing;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  return {...b, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, facing: a.facing + turn * f};
}

/** The mission the room follows, as one hunter knows it; `idle` when there is none. */
export interface IslesRoomMissionV1 { mission: string | null; step: number; status: IslesRoomMissionStatusV1 | "idle" }
export const ISLES_ROOM_NO_MISSION_V1: IslesRoomMissionV1 = {mission: null, step: 0, status: "idle"};

/**
 * The mission and the step the room follows, from the local state and the messages received (in order). Pure. Rules:
 * 1. Only the `mission` messages of hunters present count; one's own is ignored; with `steps` (number of steps of each
 *    known mission), an unknown mission or a step past its end is ignored.
 * 2. The eldest has the last word: its message is taken as it is (start, step, even backwards, done, failed).
 * 3. Another hunter can only move the room forward in the mission it follows: a later step is joined (status `step`),
 *    a `done` ends it for everyone. Its `started` of another mission, its `failed`, an earlier or equal step are ignored.
 * 4. `completed` (or `failed`) names the mission when it ends here while this hunter was following it (started or step):
 *    a `done` counts for everyone present who followed the mission, and only once.
 */
export function islesRoomMissionV1(local: IslesRoomMissionV1, messages: readonly IslesRealtimeMessageV1[],
  context: {self: string; hunters: readonly IslesHunterPresenceV1[]; steps?: Readonly<Record<string, number>>}):
  {mission: IslesRoomMissionV1; changed: boolean; completed: string | null; failed: string | null} {
  const eldest = context.hunters[0]?.id ?? null, present = new Set(context.hunters.map(item => item.id));
  let mission = local, completed: string | null = null, failed: string | null = null;
  const following = (state: IslesRoomMissionV1) => state.status === "started" || state.status === "step";
  for (const message of messages) {
    if (message.type !== "mission" || message.from === context.self || !present.has(message.from)) continue;
    if (context.steps && !(Object.hasOwn(context.steps, message.mission) && message.step < context.steps[message.mission])) continue;
    const same = mission.mission === message.mission;
    let next: IslesRoomMissionV1 | null = null;
    if (message.from === eldest) next = {mission: message.mission, step: message.step, status: message.status};
    else if (same && following(mission) && message.status === "done") next = {mission: message.mission, step: Math.max(mission.step, message.step), status: "done"};
    else if (same && following(mission) && (message.status === "step" || message.status === "started") && message.step > mission.step) next = {mission: message.mission, step: message.step, status: "step"};
    if (!next) continue;
    if (same && following(mission) && next.status === "done") completed = next.mission;
    if (same && following(mission) && next.status === "failed") failed = next.mission;
    mission = next;
  }
  const changed = mission.mission !== local.mission || mission.step !== local.step || mission.status !== local.status;
  return {mission: changed ? mission : local, changed, completed, failed};
}

/** The share of the honour of one kill for one hunter. */
export interface IslesRoomTrophyShareV1 { id: string; honor: number; role: "killer" | "companion" }

/**
 * The honour of a kill shared in the room. Pure. The killer must be present. A fault (a civilian) or a kill without
 * honour gives nothing to anyone (the killer's penalty stays on its own profile). Otherwise the companions present, other
 * than the killer, within `rangeMeters`, share `1 - killerShare` of the honour equally (whole points, rounded down) and the
 * killer keeps the rest; alone, the killer keeps everything. The total is always the rounded honour of the kill.
 */
export function islesRoomTrophyShareV1(kill: {by: string; honor: number; fault: boolean; near: readonly IslesTrophyNearV1[]},
  hunters: readonly {id: string}[], rules: IslesRoomRulesV1["trophy"] = ISLES_ROOM_RULES_V1.trophy):
  {fault: boolean; shares: IslesRoomTrophyShareV1[]} {
  const present = new Set(hunters.map(item => item.id));
  if (!present.has(kill.by)) return {fault: kill.fault, shares: []};
  const honor = Math.round(kill.honor);
  if (kill.fault || !(honor > 0)) return {fault: kill.fault, shares: [{id: kill.by, honor: 0, role: "killer"}]};
  const ids = [...new Set(kill.near.filter(item => item.id !== kill.by && present.has(item.id) && item.meters >= 0 && item.meters <= rules.rangeMeters)
    .map(item => item.id))].sort();
  const each = ids.length ? Math.floor(honor * Math.min(1, Math.max(0, 1 - rules.killerShare)) / ids.length) : 0;
  return {fault: false, shares: [{id: kill.by, honor: honor - each * ids.length, role: "killer"},
    ...ids.map(id => ({id, honor: each, role: "companion" as const}))]};
}

/** A companion on the map: on the surface where it stands; below or inside, at the entrance of its place. */
export interface IslesRoomMarkerV1 { id: string; x: number; z: number; label: string; tone: "hunter" | "cloaked" | "down" | "below" }

/**
 * The map markers of the companions, from `remotes()`. Pure. On the surface: where they stand, `down` at no health,
 * `cloaked` when cloaked (companions see each other), `hunter` otherwise. Below or inside (`state.inside`): at the entrance
 * that `entranceOf` gives for the place, tone `below`; excluded when there is no `entranceOf` or no entrance for it
 * (a place below lies in a band far from the islands: its coordinates mean nothing on the map). Sorted by id.
 */
export function islesRoomMarkersV1(remotes: readonly {id: string; name: string; state: IslesHunterStateV1}[],
  entranceOf?: (placeId: string) => {x: number; z: number} | null): IslesRoomMarkerV1[] {
  const markers: IslesRoomMarkerV1[] = [];
  for (const remote of remotes) {
    const label = remote.name.slice(0, 24) || "Chasseur", s = remote.state;
    if (s.inside !== null) {
      const at = entranceOf?.(s.inside);
      if (at && Number.isFinite(at.x) && Number.isFinite(at.z)) markers.push({id: remote.id, x: at.x, z: at.z, label, tone: "below"});
      continue;
    }
    markers.push({id: remote.id, x: s.x, z: s.z, label, tone: s.health <= 0 ? "down" : s.cloaked ? "cloaked" : "hunter"});
  }
  return markers.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** A phrase said in the room: who, the phrase id and its text, and when (ms, the client's clock). */
export interface IslesRoomChatLineV1 { from: string; name: string; phrase: string; text: string; at: number }

/**
 * The chat after the `say` messages of this frame (one's own included, the sender does not receive its own broadcast).
 * Pure. Only a phrase of the closed list from a hunter present is kept, at most one per hunter every `minIntervalMs`
 * (a second line too soon is dropped, even from a modified client); lines older than `maxAgeSeconds` go, the `keep` last stay.
 */
export function islesRoomChatV1(log: readonly IslesRoomChatLineV1[], messages: readonly IslesRealtimeMessageV1[], now: number,
  hunters: readonly IslesHunterPresenceV1[], rules: IslesRoomRulesV1["say"] = ISLES_ROOM_RULES_V1.say): IslesRoomChatLineV1[] {
  const names = new Map(hunters.map(item => [item.id, item.name]));
  const lines = log.filter(line => now - line.at <= rules.maxAgeSeconds * 1000);
  for (const message of messages) {
    if (message.type !== "say" || !names.has(message.from)) continue;
    const phrase = phraseOf(message.phrase, rules);
    if (!phrase || lines.some(line => line.from === message.from && now - line.at < rules.minIntervalMs)) continue;
    lines.push({from: message.from, name: names.get(message.from) ?? "Chasseur", phrase: phrase.id, text: phrase.text, at: now});
  }
  return lines.slice(-Math.max(0, rules.keep));
}

/** The chat as shown: author, text and age in whole seconds, the oldest first. */
export function islesRoomChatViewV1(log: readonly IslesRoomChatLineV1[], now: number): {from: string; name: string; text: string; ageSeconds: number}[] {
  return log.map(line => ({from: line.from, name: line.name, text: line.text, ageSeconds: Math.max(0, Math.floor((now - line.at) / 1000))}));
}

/** The minimal WebSocket the client needs (the browser's, or a fake one in the tests). */
export interface IslesSocketV1 {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((event: {data: unknown}) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
}

export type IslesRealtimeStatusV1 = "connecting" | "open" | "full" | "closed" | "error";

/** A message as sent: the sender (and, for a `trophy`, the killer, who is always the sender) is added by the client. */
export type IslesRealtimeOutgoingV1 = IslesRealtimeMessageV1 extends infer M ? M extends IslesRealtimeMessageV1 ? Omit<M, "from" | "by"> : never : never;

export interface IslesRealtimeClientV1 {
  readonly code: string; readonly id: string; readonly status: IslesRealtimeStatusV1;
  /** Hunters present, the eldest first (it gives the clock). */
  hunters(): IslesHunterPresenceV1[];
  eldest(): boolean;
  /** Sends when the room is open and the message passes the same checks as on arrival; a `say` at most once every
   * `say.minIntervalMs` (the others are dropped). True when it went out. */
  send(message: IslesRealtimeOutgoingV1): boolean;
  sendAppearance(profile: IslesHunterAppearanceV269): boolean;
  sendPresentation(frame: IslesHunterPresentationFrameV269): boolean;
  sendBiomask(snapshot: IslesBiomaskSnapshotV3): boolean;
  sendBiomaskSfx(event:IslesBiomaskSfxEventV4):boolean;
  biomaskSfx(id:string,now?:number):IslesBiomaskSfxViewV4|null;
  presentation(id: string, now?: number): IslesHunterPresentationViewV269 | null;
  sendVocal(event: IslesVocalEventV270): boolean;
  vocal(id: string, now?: number): IslesVocalViewV270 | null;
  /** The other hunters, interpolated (now in ms, the same clock as the received times). */
  remotes(now: number): {id: string; name: string; state: IslesHunterStateV1}[];
  /** Messages received since the last call (kills, clock, events, missions, trophies, phrases). */
  take(): IslesRealtimeMessageV1[];
  /** Infestation in a room (islesInfestationRoomV1): sends an `inf-…` message when the room is open, it passes the same
   * checks as on arrival and its frame fits the transport; true when it went out. An older client ignores these events. */
  sendInfestation(message: InfestationRoomOutgoingV1): boolean;
  /** The `inf-…` messages received since the last call, from hunters present, never one's own. */
  takeInfestation(): InfestationRoomMessageV1[];
  close(): void;
}

/** Address of the Realtime socket of a Supabase project. */
export function islesRealtimeUrlV1(projectUrl: string, publishableKey: string): string {
  const url = new URL("/realtime/v1/websocket", projectUrl);
  url.protocol = url.protocol === "http:" ? "ws:" : "wss:";
  url.searchParams.set("apikey", publishableKey);
  url.searchParams.set("vsn", "1.0.0");
  return url.toString();
}

/** Joins the room `code` as `name`. `open` makes the socket (the browser's WebSocket in the game); `clock` gives ms. */
export function createIslesRealtimeClientV1(options: {projectUrl: string; publishableKey: string; code: string; id: string; name: string;
  open: (url: string) => IslesSocketV1; clock: () => number; onChange?: () => void; setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (handle: unknown) => void; rules?: IslesRoomRulesV1}): IslesRealtimeClientV1 {
  const rules = options.rules ?? ISLES_ROOM_RULES_V1;
  let saidAt = -Infinity;
  const session = islesPresentationSessionV269(), cosmetics = createIslesPresentationStoreV269(ISLES_ROOM_MAX_HUNTERS_V1);
  const vocals = createIslesVocalStoreV270(cosmetics.clock, ISLES_ROOM_MAX_HUNTERS_V1);
  const maskSounds=createIslesBiomaskSfxStoreV4((id,now)=>{
    const clock=cosmetics.clock(id),profile=cosmetics.view(id,now)?.profile;
    return clock&&profile?{clock,maskId:hunterBiomaskIdentityV2(profile.appearance)}:null;
  },ISLES_ROOM_MAX_HUNTERS_V1);
  let localAppearance: IslesAppearancePacketV269 | null = null, localPresentation: IslesPresentationPacketV269 | null = null;
  let localBiomask: IslesBiomaskPacketV3 | null = null, biomaskAt = -Infinity, biomaskSeq = 0;
  let localBiomaskBlocked=true;
  let appearanceKey = "", appearanceSent = 0, appearanceAt = -Infinity, presentationAt = -Infinity, presentationSeq = 0;
  const stateTimes = new Map<string, number>(), memberVersions = new Map<string, string>();
  const topic = "realtime:isles:" + options.code, joinRef = "1";
  let status: IslesRealtimeStatusV1 = "connecting", presence: Record<string, unknown> = {}, ref = 1;
  const samples = new Map<string, {at: number; state: IslesHunterStateV1}[]>(), inbox: IslesRealtimeMessageV1[] = [], infestationInbox: InfestationRoomMessageV1[] = [];
  const socket = options.open(islesRealtimeUrlV1(options.projectUrl, options.publishableKey));
  const changed = () => options.onChange?.();
  const push = (event: string, payload: unknown, topicOf = topic) => {
    if (socket.readyState !== 1) return;
    socket.send(JSON.stringify({topic: topicOf, event, payload, ref: String(++ref), join_ref: topicOf === topic ? joinRef : undefined}));
  };
  const vocalSender = createIslesVocalSenderV270(session, options.clock, packet => {
    if (status !== "open" || socket.readyState !== 1) return false;
    push("broadcast", {type: "broadcast", event: "vocal", payload: {from: options.id, packet}}); return true;
  });
  const maskSoundSender=createIslesBiomaskSfxSenderV4(session,options.clock,packet=>{
    if(status!=="open"||socket.readyState!==1)return false;
    push("broadcast",{type:"broadcast",event:"biomask-sfx",payload:{from:options.id,packet}});return true;
  });
  const beat = (options.setInterval ?? ((fn: () => void, ms: number) => setInterval(fn, ms)))(() => push("heartbeat", {}, "phoenix"), ISLES_REALTIME_TIMING_V1.heartbeatMs);
  const hunters = () => islesRealtimePresenceV1(presence);
  const reannounce = () => {
    if (status !== "open" || socket.readyState !== 1) return;
    if (localAppearance) { push("broadcast", {type: "broadcast", event: "appearance", payload: {from: options.id, packet: localAppearance}}); appearanceSent = localAppearance.revision; }
    if (localPresentation && localAppearance?.revision === localPresentation.revision)
      push("broadcast", {type: "broadcast", event: "presentation", payload: {from: options.id, packet: {...localPresentation, baseline: true, ageMs: Math.min(60000, Math.max(0, options.clock() - localPresentation.t * 1000))}}});
    if (localBiomask && localAppearance?.revision === localBiomask.revision)
      push("broadcast", {type: "broadcast", event: "biomask", payload: {from: options.id, packet: {...localBiomask, baseline: true, ageMs: Math.min(60000, Math.max(0, options.clock() - localBiomask.t * 1000))}}});
  };
  const syncMembers = () => {
    const list = hunters().slice(0, ISLES_ROOM_MAX_HUNTERS_V1), present = new Set(list.map(v => v.id));
    cosmetics.sync(list); vocals.sync(list);maskSounds.sync(list,options.clock());
    for (const id of memberVersions.keys()) if (!present.has(id)) { samples.delete(id); stateTimes.delete(id); memberVersions.delete(id); }
    for (const member of list) {
      const version = `${member.joinedAt}:${member.presentationSession ?? "legacy"}`;
      if (memberVersions.get(member.id) !== version) { samples.delete(member.id); stateTimes.delete(member.id); memberVersions.set(member.id, version); }
    }
  };
  const clearRoom = () => { cosmetics.clear(); vocals.clear(); vocalSender.clear();maskSounds.clear();maskSoundSender.clear();localBiomaskBlocked=true; samples.clear(); stateTimes.clear(); memberVersions.clear(); inbox.splice(0); infestationInbox.splice(0); presence = {}; };
  const checkFull = () => {
    const list = hunters(), rank = list.findIndex(item => item.id === options.id);
    if (rank >= ISLES_ROOM_MAX_HUNTERS_V1) { status = "full"; socket.close(); }
  };
  socket.onopen = () => {
    socket.send(JSON.stringify({topic, event: "phx_join", ref: joinRef, join_ref: joinRef,
      payload: {config: {broadcast: {self: false, ack: false}, presence: {key: options.id}, private: false}}}));
  };
  socket.onmessage = event => {
    if (status === "closed" || status === "full") return;
    let frame: unknown;
    const raw = String(event.data); if (raw.length > ISLES_PRESENTATION_LIMITS_V269.transportBytes) return;
    try { frame = JSON.parse(raw); } catch { return; }
    if (!object(frame) || frame.topic !== topic) return;
    if (frame.event === "phx_reply" && frame.ref === joinRef) {
      const ok = object(frame.payload) && frame.payload.status === "ok";
      status = ok ? "open" : "error";
      if (ok) push("presence", {type: "presence", event: "track", payload: {name: options.name.slice(0, 24), joinedAt: options.clock(), presentationSession: session}});
      changed();
    } else if (frame.event === "presence_state") { presence = object(frame.payload) ? {...frame.payload} : {}; checkFull(); syncMembers(); reannounce(); changed(); }
    else if (frame.event === "presence_diff") {
      presence = islesRealtimePresenceDiffV1(presence, frame.payload);
      if (object(frame.payload) && object(frame.payload.leaves)) for (const key of Object.keys(frame.payload.leaves)) { samples.delete(key); stateTimes.delete(key); }
      checkFull(); syncMembers();
      if (object(frame.payload) && object(frame.payload.joins) && Object.keys(frame.payload.joins).length) reannounce();
      changed();
    } else if (frame.event === "broadcast" && object(frame.payload) && typeof frame.payload.event === "string" && frame.payload.event.startsWith("inf-")) {
      const message = infestationRoomParseV1(frame.payload.event, frame.payload.payload);
      if (!message || message.from === options.id || status !== "open" || !hunters().slice(0, ISLES_ROOM_MAX_HUNTERS_V1).some(v => v.id === message.from)) return;
      infestationInbox.push(message); if (infestationInbox.length > 256) infestationInbox.shift();
    } else if (frame.event === "broadcast" && object(frame.payload)) {
      const message = islesRealtimeParseV1(frame.payload.event, frame.payload.payload, rules);
      if (!message || message.from === options.id || status !== "open" || !hunters().slice(0, ISLES_ROOM_MAX_HUNTERS_V1).some(v => v.id === message.from)) return;
      if (message.type === "appearance") { if (cosmetics.appearance(message.from, message.packet, options.clock())) changed(); return; }
      if (message.type === "presentation") { if (cosmetics.receivePresentation(message.from, message.packet, options.clock()).accepted) changed(); return; }
      if (message.type === "biomask") {
        const now=options.clock();
        if(cosmetics.biomask(message.from,message.packet,now)){maskSounds.observeBiomask(message.from,message.packet,now);changed();}return;
      }
      if(message.type==="biomask-sfx"){maskSounds.receive(message.from,message.packet,options.clock());changed();return;}
      if (message.type === "vocal") {
        vocals.receive(message.from, message.packet, options.clock());
        // A refused newer sequence can still clear the old voice. Notify after
        // the store consumes it, without waiting for another scene frame.
        changed(); return;
      }
      if (message.type === "state") {
        // V1 legacy t is the adjustable simulation clock. Only V269 session-tagged states promise monotonic t.
        if (message.session) {
          if (hunters().find(v => v.id === message.from)?.presentationSession !== message.session || message.t < (stateTimes.get(message.from) ?? -Infinity)) return;
          stateTimes.set(message.from, message.t);
        }
        const list = samples.get(message.from) ?? [];
        list.push({at: options.clock(), state: message.state});
        while (list.length > 20) list.shift();
        samples.set(message.from, list); changed();
      } else { inbox.push(message); if (inbox.length > 256) inbox.shift(); }
    } else if (frame.event === "phx_error" || frame.event === "phx_close") { status = "error"; clearRoom(); changed(); }
  };
  socket.onclose = () => { if (status !== "full") status = "closed"; clearRoom(); changed(); };
  socket.onerror = () => { status = "error"; clearRoom(); changed(); };
  return {
    code: options.code, id: options.id,
    get status() { return status; },
    hunters,
    eldest: () => hunters()[0]?.id === options.id,
    send(message) {
      if (status !== "open" || socket.readyState !== 1) return false;
      const {type, ...rest} = message;
      const payload = {...rest, from: options.id, ...(type === "trophy" ? {by: options.id} : {}), ...(type === "state" ? {session} : {})};
      if (!islesRealtimeParseV1(type, payload, rules)) return false;
      if (type === "say") {
        const now = options.clock();
        if (now - saidAt < rules.say.minIntervalMs) return false;
        saidAt = now;
      }
      const parsed = islesRealtimeParseV1(type, payload, rules)!;
      const {type: eventType, ...cleanPayload} = parsed;
      push("broadcast", {type: "broadcast", event: eventType, payload: cleanPayload});
      return true;
    },
    sendAppearance(profile) {
      const clean = buildIslesHunterAppearanceV269(profile); if (!clean) return false;
      const key = JSON.stringify(clean);
      if (key !== appearanceKey) {maskSoundSender.send({action:"stop"},0);localBiomaskBlocked=true; appearanceKey = key; localAppearance = {v: 1, session, revision: (localAppearance?.revision ?? 0) + 1, profile: clean}; }
      if (!localAppearance || status !== "open" || socket.readyState !== 1) return false;
      if (appearanceSent === localAppearance.revision) return true;
      const now = options.clock(); if (now - appearanceAt < ISLES_PRESENTATION_LIMITS_V269.appearanceIntervalMs) return false;
      appearanceAt = now; reannounce(); return true;
    },
    sendPresentation(frame) {
      const clean = parseIslesPresentationFrameV269(frame), now = options.clock();
      if (!clean || !localAppearance || appearanceSent !== localAppearance.revision || status !== "open" || socket.readyState !== 1 || now - presentationAt < ISLES_PRESENTATION_LIMITS_V269.presentationIntervalMs) return false;
      presentationAt = now; localPresentation = {v: 1, session, revision: localAppearance.revision, seq: ++presentationSeq, t: Math.max(0, now / 1000), frame: clean};
      push("broadcast", {type: "broadcast", event: "presentation", payload: {from: options.id, packet: localPresentation}}); return true;
    },
    sendBiomask(snapshot) {
      if (!localAppearance || appearanceSent !== localAppearance.revision || status !== "open" || socket.readyState !== 1) return false;
      const now = options.clock(), clean = parseIslesBiomaskSnapshotV3(snapshot, hunterBiomaskIdentityV2(localAppearance.profile.appearance));
      if(!clean)return false;
      localBiomaskBlocked=clean.paused||!clean.item;
      if(localBiomaskBlocked)maskSoundSender.send({action:"stop"},0);
      if(now-biomaskAt<ISLES_BIOMASK_NETWORK_LIMITS_V3.intervalMs)return false;
      biomaskAt = now; localBiomask = {v: 1, session, revision: localAppearance.revision, seq: ++biomaskSeq, t: Math.max(0, now / 1000), snapshot: clean};
      push("broadcast", {type: "broadcast", event: "biomask", payload: {from: options.id, packet: localBiomask}}); return true;
    },
    sendBiomaskSfx(event) {
      if(status!=="open"||socket.readyState!==1)return false;
      if(event.action==="stop")return maskSoundSender.send(event,0);
      if(!localAppearance||appearanceSent!==localAppearance.revision||localPresentation?.revision!==localAppearance.revision||
        localBiomask?.revision!==localAppearance.revision||localBiomaskBlocked||
        event.maskId!==hunterBiomaskIdentityV2(localAppearance.profile.appearance)||event.world!==localBiomask.snapshot.world)return false;
      return maskSoundSender.send(event,localAppearance.revision);
    },
    biomaskSfx:(id,now=options.clock())=>maskSounds.view(id,now),
    presentation: (id, now = options.clock()) => cosmetics.view(id, now),
    sendVocal(event) {
      if (status !== "open" || socket.readyState !== 1) return false;
      if (event.action === "stop") return vocalSender.send(event, 0);
      if (!localAppearance || appearanceSent !== localAppearance.revision || localPresentation?.revision !== localAppearance.revision ||
        status !== "open" || socket.readyState !== 1) return false;
      return vocalSender.send(event, localAppearance.revision);
    },
    vocal: (id, now = options.clock()) => vocals.view(id, now),
    remotes(now) {
      const names = new Map(hunters().map(item => [item.id, item.name]));
      const out: {id: string; name: string; state: IslesHunterStateV1}[] = [];
      for (const [id, list] of samples) {
        if (!names.has(id)) continue;
        const state = islesRealtimeInterpolateV1(list, now, ISLES_REALTIME_TIMING_V1.viewDelayMs);
        if (state) out.push({id, name: names.get(id) ?? "Chasseur", state});
      }
      return out;
    },
    take() { return inbox.splice(0, inbox.length); },
    sendInfestation(message) {
      if (status !== "open" || socket.readyState !== 1) return false;
      const {type, ...rest} = message, parsed = infestationRoomParseV1(type, {...rest, from: options.id});
      if (!parsed) return false;
      const {type: eventType, ...payload} = parsed;
      const frame = JSON.stringify({topic, event: "broadcast", payload: {type: "broadcast", event: eventType, payload}, ref: String(ref + 1), join_ref: joinRef});
      if (frame.length > ISLES_PRESENTATION_LIMITS_V269.transportBytes) return false;
      push("broadcast", {type: "broadcast", event: eventType, payload}); return true;
    },
    takeInfestation() { return infestationInbox.splice(0, infestationInbox.length); },
    close() {
      (options.clearInterval ?? ((handle: unknown) => clearInterval(handle as ReturnType<typeof setInterval>)))(beat);
      if (socket.readyState === 1) push("phx_leave", {});
      socket.close();
      status = "closed"; clearRoom();
    },
  };
}
