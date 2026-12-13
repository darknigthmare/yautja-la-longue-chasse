/** The Isles · the Chasse inversée played online, through the rooms that already exist (docs/campagne/ISLES_MULTIJOUEUR_20261129.md;
 * decision of 13 December 2026, chantier 1, answer 24). This module is the protocol only: the messages, their checks, who may
 * send what, the lobby and the snapshot of a match. It opens no socket: the messages travel on the channel of the room as
 * broadcast events whose names start with `rh:`, which a client without this update ignores (islesRealtimeParseV1 returns null).
 *
 * Authority. The host is the eldest hunter of the room, as for the clock and the missions. It alone runs the match
 * (islesReverseHuntV1) and alone may send `rh:lobby`, `rh:start`, `rh:snap` and `rh:outcome`. The others ask for a seat
 * (`rh:seat`), send their inputs (`rh:input`) and speak on the radio (`rh:radio`); the host checks every request against the
 * lobby before it acts on it. Everything that arrives is checked: type, bounds of the numbers, length of the texts.
 * Pure and deterministic: time and randomness are given by the caller. Rules: app/game/data/islesReverseHuntV2Net.json. */
import type {HumanStatusV1, ReverseHuntInputV1, ReverseHuntStateV1, ReverseOutcomeKindV1, ReverseOutcomeV1, ReverseRoleIdV1} from "./islesReverseHuntV1";

/** Rules of the protocol (islesReverseHuntV2Net.json). */
export interface ReverseNetRulesV2 {
  protocol: number;
  /** Ids of the maps a room may play, and the roles a human seat may ask for. */
  maps: string[]; roles: ReverseRoleIdV1[];
  teamSizeRange: [number, number];
  /** Seconds between two snapshots of the host and between two inputs of a player. */
  snapshotSeconds: number; inputSeconds: number;
  /** Least time between two messages of the same type from the same sender, in milliseconds. */
  minIntervalMs: Record<string, number>;
  limits: {coord: number; height: number; health: number; seconds: number; seed: number; match: number; seq: number; humans: number; pieces: number; beasts: number; id: number; honor: number};
  /** Radio of the survivors: number of channels and the closed list of phrase ids (texts in islesSurvivorV1.json). */
  radio: {channels: number; phrases: string[]};
}

export type ReverseNetSideV2 = "yautja" | "human";
export type ReverseLobbyPhaseV2 = "lobby" | "running" | "over";

/** A player of the room seated in the match. `role` is the role a human asked for, null to let the draw decide. */
export interface ReverseSeatV2 { id: string; side: ReverseNetSideV2; role: ReverseRoleIdV1 | null; ready: boolean }

/** The lobby of the room, as the host states it. `match` counts the matches of the room: a message of another match is stale. */
export interface ReverseLobbyV2 {
  protocol: number; phase: ReverseLobbyPhaseV2; map: string; seed: number; teamSize: number; friendlyFire: boolean; match: number;
  seats: ReverseSeatV2[];
}

/** What a player presses, as it travels. `facing` is the aim of a human player, in radians. */
export interface ReverseNetInputV2 {
  moveX: number; moveZ: number; facing: number;
  run: boolean; jump: boolean; cloak: boolean; strike: boolean; plasma: boolean; trophyHeld: boolean; selfDestruct: boolean; acceptDuel: boolean; thermal: boolean;
}

/** The match as the host shows it to the room. */
export interface ReverseNetSnapshotV2 {
  time: number; night: boolean; rain: boolean; fog: boolean;
  yautja: {x: number; y: number; z: number; facing: number; cloaked: boolean; revealed: boolean; health: number; honor: number};
  humans: {id: string; x: number; z: number; facing: number; health: number; status: HumanStatusV1; armed: boolean; carrying: string | null}[];
  pieces: {id: string; found: boolean; carrier: string | null}[];
  beasts: {id: string; x: number; z: number; alive: boolean}[];
  extraction: {phase: ReverseHuntStateV1["extraction"]["phase"]; eta: number; progress: number};
}

export type ReverseNetMessageV2 =
  /** Host: the lobby, said again at every change and when a player enters. */
  | {type: "rh:lobby"; from: string; lobby: ReverseLobbyV2}
  /** Anyone: asks for a seat, changes it, or leaves it (`side: "none"`). */
  | {type: "rh:seat"; from: string; side: ReverseNetSideV2 | "none"; role: ReverseRoleIdV1 | null; ready: boolean}
  /** Host: the match begins; everyone builds the same map from `map` and follows the snapshots. */
  | {type: "rh:start"; from: string; match: number; map: string; seed: number; teamSize: number}
  /** A seated player: its inputs, numbered. */
  | {type: "rh:input"; from: string; match: number; seq: number; input: ReverseNetInputV2}
  /** Host: the state of the match, numbered. */
  | {type: "rh:snap"; from: string; match: number; seq: number; snap: ReverseNetSnapshotV2}
  /** A seated human: a phrase of the closed list on a radio channel, from where it stands. */
  | {type: "rh:radio"; from: string; match: number; channel: number; phrase: string; x: number; z: number}
  /** Host: the match is over. */
  | {type: "rh:outcome"; from: string; match: number; outcome: ReverseOutcomeV1};

/** A message as sent: the client adds the sender. */
export type ReverseNetOutgoingV2 = ReverseNetMessageV2 extends infer M ? M extends ReverseNetMessageV2 ? Omit<M, "from"> : never : never;

/** Event names of the protocol on the channel of the room. */
export const REVERSE_NET_EVENTS_V2 = ["rh:lobby", "rh:seat", "rh:start", "rh:input", "rh:snap", "rh:radio", "rh:outcome"] as const;
/** Types only the host may send. */
export const REVERSE_NET_HOST_ONLY_V2: readonly ReverseNetMessageV2["type"][] = ["rh:lobby", "rh:start", "rh:snap", "rh:outcome"];

const STATUSES: readonly HumanStatusV1[] = ["active", "downed", "dead", "trophy", "escaped"];
const PHASES: readonly ReverseLobbyPhaseV2[] = ["lobby", "running", "over"];
const EXTRACTION = ["none", "calling", "inbound", "landed", "gone"] as const;
const OUTCOMES: readonly ReverseOutcomeKindV1[] = ["fuite", "tenir", "abattu", "autodestruction", "autodestruction-parfaite", "chasse", "chasse-parfaite", "faute", "duel"];
const BUTTONS = ["run", "jump", "cloak", "strike", "plasma", "trophyHeld", "selfDestruct", "acceptDuel", "thermal"] as const;

const finite = (value: unknown, limit: number): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
const count = (value: unknown, max: number, min = 0): value is number => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length > 0 && value.length <= max;
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const bool = (value: unknown): value is boolean => typeof value === "boolean";
const round = (value: number) => Math.round(value * 100) / 100;

function roleOf(value: unknown, rules: ReverseNetRulesV2): ReverseRoleIdV1 | null | undefined {
  if (value === null || value === undefined) return null;
  return typeof value === "string" && rules.roles.includes(value as ReverseRoleIdV1) ? value as ReverseRoleIdV1 : undefined;
}

function lobbyOf(value: unknown, rules: ReverseNetRulesV2): ReverseLobbyV2 | null {
  const L = rules.limits;
  if (!object(value) || value.protocol !== rules.protocol || !PHASES.includes(value.phase as ReverseLobbyPhaseV2) || !rules.maps.includes(value.map as string)) return null;
  if (!count(value.seed, L.seed) || !count(value.teamSize, rules.teamSizeRange[1], rules.teamSizeRange[0]) || !bool(value.friendlyFire) || !count(value.match, L.match)) return null;
  if (!Array.isArray(value.seats) || value.seats.length > rules.teamSizeRange[1] + 1) return null;
  const seats: ReverseSeatV2[] = [];
  for (const entry of value.seats) {
    if (!object(entry) || !text(entry.id, L.id) || (entry.side !== "yautja" && entry.side !== "human") || !bool(entry.ready)) return null;
    const role = roleOf(entry.role, rules);
    if (role === undefined || seats.some(seat => seat.id === entry.id)) return null;
    if (entry.side === "yautja" && (role !== null || seats.some(seat => seat.side === "yautja"))) return null;
    if (entry.side === "human" && role !== null && seats.some(seat => seat.side === "human" && seat.role === role)) return null;
    seats.push({id: entry.id, side: entry.side, role, ready: entry.ready});
  }
  if (seats.filter(seat => seat.side === "human").length > value.teamSize) return null;
  return {protocol: rules.protocol, phase: value.phase as ReverseLobbyPhaseV2, map: value.map as string, seed: value.seed, teamSize: value.teamSize,
    friendlyFire: value.friendlyFire, match: value.match, seats};
}

function inputOf(value: unknown): ReverseNetInputV2 | null {
  if (!object(value) || !finite(value.moveX, 1) || !finite(value.moveZ, 1) || !finite(value.facing, 100)) return null;
  for (const key of BUTTONS) if (!bool(value[key])) return null;
  const input = {moveX: value.moveX, moveZ: value.moveZ, facing: value.facing} as ReverseNetInputV2;
  for (const key of BUTTONS) input[key] = value[key] as boolean;
  return input;
}

function snapshotOf(value: unknown, rules: ReverseNetRulesV2): ReverseNetSnapshotV2 | null {
  const L = rules.limits;
  if (!object(value) || !finite(value.time, L.seconds) || value.time < 0 || !bool(value.night) || !bool(value.rain) || !bool(value.fog)) return null;
  const y = value.yautja, e = value.extraction;
  if (!object(y) || !finite(y.x, L.coord) || !finite(y.y, L.height) || !finite(y.z, L.coord) || !finite(y.facing, 100) || !bool(y.cloaked) || !bool(y.revealed)
    || !finite(y.health, L.health) || !finite(y.honor, L.honor)) return null;
  if (!object(e) || !EXTRACTION.includes(e.phase as typeof EXTRACTION[number]) || !finite(e.eta, L.seconds) || !finite(e.progress, L.seconds)) return null;
  if (!Array.isArray(value.humans) || value.humans.length > L.humans || !Array.isArray(value.pieces) || value.pieces.length > L.pieces
    || !Array.isArray(value.beasts) || value.beasts.length > L.beasts) return null;
  const humans: ReverseNetSnapshotV2["humans"] = [], pieces: ReverseNetSnapshotV2["pieces"] = [], beasts: ReverseNetSnapshotV2["beasts"] = [];
  for (const h of value.humans) {
    if (!object(h) || !text(h.id, L.id) || !finite(h.x, L.coord) || !finite(h.z, L.coord) || !finite(h.facing, 100) || !finite(h.health, L.health)
      || !STATUSES.includes(h.status as HumanStatusV1) || !bool(h.armed) || !(h.carrying === null || text(h.carrying, L.id)) || humans.some(o => o.id === h.id)) return null;
    humans.push({id: h.id, x: h.x, z: h.z, facing: h.facing, health: h.health, status: h.status as HumanStatusV1, armed: h.armed, carrying: h.carrying as string | null});
  }
  for (const p of value.pieces) {
    if (!object(p) || !text(p.id, L.id) || !bool(p.found) || !(p.carrier === null || text(p.carrier, L.id))) return null;
    pieces.push({id: p.id, found: p.found, carrier: p.carrier as string | null});
  }
  for (const b of value.beasts) {
    if (!object(b) || !text(b.id, L.id) || !finite(b.x, L.coord) || !finite(b.z, L.coord) || !bool(b.alive)) return null;
    beasts.push({id: b.id, x: b.x, z: b.z, alive: b.alive});
  }
  return {time: value.time, night: value.night, rain: value.rain, fog: value.fog,
    yautja: {x: y.x, y: y.y, z: y.z, facing: y.facing, cloaked: y.cloaked, revealed: y.revealed, health: Math.max(0, y.health), honor: y.honor},
    humans, pieces, beasts, extraction: {phase: e.phase as ReverseNetSnapshotV2["extraction"]["phase"], eta: e.eta, progress: e.progress}};
}

function outcomeOf(value: unknown, rules: ReverseNetRulesV2): ReverseOutcomeV1 | null {
  const L = rules.limits;
  if (!object(value) || (value.winner !== "humans" && value.winner !== "yautja") || !OUTCOMES.includes(value.kind as ReverseOutcomeKindV1)) return null;
  if (!finite(value.humanScore, L.honor) || !finite(value.honor, L.honor) || !count(value.escaped, L.humans) || !count(value.alive, L.humans)) return null;
  return {winner: value.winner, kind: value.kind as ReverseOutcomeKindV1, humanScore: value.humanScore, honor: value.honor, escaped: value.escaped, alive: value.alive};
}

/** A message of the protocol after checking its type, its numbers and its texts; null when anything is wrong or when the
 * event is not of this protocol. Unknown fields are dropped. */
export function reverseNetParseV2(event: unknown, payload: unknown, rules: ReverseNetRulesV2): ReverseNetMessageV2 | null {
  const L = rules.limits;
  if (!object(payload) || !text(payload.from, L.id)) return null;
  const from = payload.from;
  if (event === "rh:lobby") { const lobby = lobbyOf(payload.lobby, rules); return lobby ? {type: "rh:lobby", from, lobby} : null; }
  if (event === "rh:seat") {
    const role = roleOf(payload.role, rules);
    if (role === undefined || !bool(payload.ready) || (payload.side !== "yautja" && payload.side !== "human" && payload.side !== "none")) return null;
    return {type: "rh:seat", from, side: payload.side, role: payload.side === "human" ? role : null, ready: payload.side !== "none" && payload.ready};
  }
  if (!count(payload.match, L.match, 1)) return null;
  const match = payload.match;
  if (event === "rh:start" && rules.maps.includes(payload.map as string) && count(payload.seed, L.seed) && count(payload.teamSize, rules.teamSizeRange[1], rules.teamSizeRange[0])) {
    return {type: "rh:start", from, match, map: payload.map as string, seed: payload.seed, teamSize: payload.teamSize};
  }
  if (event === "rh:input" && count(payload.seq, L.seq)) { const input = inputOf(payload.input); return input ? {type: "rh:input", from, match, seq: payload.seq, input} : null; }
  if (event === "rh:snap" && count(payload.seq, L.seq)) { const snap = snapshotOf(payload.snap, rules); return snap ? {type: "rh:snap", from, match, seq: payload.seq, snap} : null; }
  if (event === "rh:radio" && count(payload.channel, rules.radio.channels, 1) && rules.radio.phrases.includes(payload.phrase as string) && finite(payload.x, L.coord) && finite(payload.z, L.coord)) {
    return {type: "rh:radio", from, match, channel: payload.channel, phrase: payload.phrase as string, x: payload.x, z: payload.z};
  }
  if (event === "rh:outcome") { const outcome = outcomeOf(payload.outcome, rules); return outcome ? {type: "rh:outcome", from, match, outcome} : null; }
  return null;
}

/** The host of the room: the eldest hunter present (the list of the room client is already eldest first), or null. */
export function reverseNetHostV2(hunters: readonly {id: string}[]): string | null {
  return hunters[0]?.id ?? null;
}

/** Whether a checked message may be acted on: the host's types come from the host only; a seat request never comes from
 * nowhere; an input comes from a seated player and a radio phrase from a seated human, both during the match they name. */
export function reverseNetAcceptV2(message: ReverseNetMessageV2, context: {hostId: string | null; lobby: ReverseLobbyV2 | null}): boolean {
  const {hostId, lobby} = context;
  if (REVERSE_NET_HOST_ONLY_V2.includes(message.type)) {
    if (!hostId || message.from !== hostId) return false;
    // A snapshot or an outcome of a match that is not the one of the lobby is stale.
    if ((message.type === "rh:snap" || message.type === "rh:outcome") && lobby && message.match !== lobby.match) return false;
    return true;
  }
  if (message.type === "rh:seat") return !!lobby && lobby.phase === "lobby";
  if (message.type !== "rh:input" && message.type !== "rh:radio") return false;
  if (!lobby || lobby.phase !== "running" || message.match !== lobby.match) return false;
  const seat = lobby.seats.find(item => item.id === message.from);
  if (!seat) return false;
  return message.type === "rh:input" || seat.side === "human";
}

/** Keeps the pace and the order of what arrives: at most one message of a type per sender every `minIntervalMs`, and the
 * numbered ones (`rh:input`, `rh:snap`) only when their number is higher than the last one of their match. */
export function createReverseNetGateV2(rules: ReverseNetRulesV2) {
  const last = new Map<string, number>(), numbers = new Map<string, {match: number; seq: number}>();
  return {
    /** True when the message passes; it is then counted. `nowMs`: any clock that only goes forward. */
    allow(message: ReverseNetMessageV2, nowMs: number): boolean {
      const key = message.from + "|" + message.type, wait = rules.minIntervalMs[message.type] ?? 0, before = last.get(key);
      if (before !== undefined && nowMs - before < wait) return false;
      if (message.type === "rh:input" || message.type === "rh:snap") {
        const seen = numbers.get(key);
        if (seen && (message.match < seen.match || (message.match === seen.match && message.seq <= seen.seq))) return false;
        numbers.set(key, {match: message.match, seq: message.seq});
      }
      last.set(key, nowMs);
      return true;
    },
    /** Forgets a player who left the room. */
    forget(id: string) { for (const map of [last, numbers]) for (const key of [...map.keys()]) if (key.startsWith(id + "|")) map.delete(key); },
  };
}

/** An empty lobby on the first map of the rules. */
export function createReverseLobbyV2(rules: ReverseNetRulesV2, map: string = rules.maps[0], teamSize = rules.teamSizeRange[1]): ReverseLobbyV2 {
  const size = Math.min(rules.teamSizeRange[1], Math.max(rules.teamSizeRange[0], Math.round(teamSize)));
  return {protocol: rules.protocol, phase: "lobby", map: rules.maps.includes(map) ? map : rules.maps[0], seed: 0, teamSize: size, friendlyFire: false, match: 0, seats: []};
}

/** Host: the settings of the room (map, size of the team, friendly fire) before the match. A change un-readies everyone,
 * and a smaller team keeps its first human seats. Refused (same lobby returned) outside the lobby phase or for an unknown map. */
export function reverseLobbySetV2(lobby: ReverseLobbyV2, change: {map?: string; teamSize?: number; friendlyFire?: boolean}, rules: ReverseNetRulesV2): ReverseLobbyV2 {
  if (lobby.phase !== "lobby" || (change.map !== undefined && !rules.maps.includes(change.map))) return lobby;
  const teamSize = change.teamSize === undefined ? lobby.teamSize : Math.min(rules.teamSizeRange[1], Math.max(rules.teamSizeRange[0], Math.round(change.teamSize)));
  let humans = 0;
  const seats = lobby.seats.filter(seat => seat.side === "yautja" || ++humans <= teamSize).map(seat => ({...seat, ready: false}));
  return {...lobby, map: change.map ?? lobby.map, teamSize, friendlyFire: change.friendlyFire ?? lobby.friendlyFire, seats};
}

/** Host: answers a seat request. One hunter; humans up to the size of the team; a role is held by one human at most.
 * A request that cannot be granted leaves the lobby as it was (the same object is returned). */
export function reverseLobbySeatV2(lobby: ReverseLobbyV2, request: {from: string; side: ReverseNetSideV2 | "none"; role: ReverseRoleIdV1 | null; ready: boolean}, rules: ReverseNetRulesV2): ReverseLobbyV2 {
  if (lobby.phase !== "lobby") return lobby;
  const others = lobby.seats.filter(seat => seat.id !== request.from);
  if (request.side === "none") return others.length === lobby.seats.length ? lobby : {...lobby, seats: others};
  if (request.side === "yautja") {
    if (others.some(seat => seat.side === "yautja")) return lobby;
    return {...lobby, seats: [...others, {id: request.from, side: "yautja", role: null, ready: request.ready}]};
  }
  if (others.filter(seat => seat.side === "human").length >= lobby.teamSize) return lobby;
  if (request.role !== null && (!rules.roles.includes(request.role) || others.some(seat => seat.side === "human" && seat.role === request.role))) return lobby;
  return {...lobby, seats: [...others, {id: request.from, side: "human", role: request.role, ready: request.ready}]};
}

/** Host: the players still in the room keep their seat, the others lose it. */
export function reverseLobbyPresenceV2(lobby: ReverseLobbyV2, present: readonly string[]): ReverseLobbyV2 {
  const seats = lobby.seats.filter(seat => present.includes(seat.id));
  return seats.length === lobby.seats.length ? lobby : {...lobby, seats};
}

/** Whether the host may start: a hunter is seated and every seated player is ready. `reason` is shown when it may not. */
export function reverseLobbyCanStartV2(lobby: ReverseLobbyV2): {ok: boolean; reason: string} {
  if (lobby.phase !== "lobby") return {ok: false, reason: "Une partie est déjà en cours."};
  if (!lobby.seats.some(seat => seat.side === "yautja")) return {ok: false, reason: "Il faut un chasseur."};
  if (lobby.seats.some(seat => !seat.ready)) return {ok: false, reason: "Tous les joueurs ne sont pas prêts."};
  return {ok: true, reason: ""};
}

/** Host: starts the match with a seed (drawn by the caller). Returns the running lobby and the `rh:start` to send, or null
 * when the lobby cannot start. Empty human places are played by the engine. */
export function reverseLobbyStartV2(lobby: ReverseLobbyV2, seed: number, rules: ReverseNetRulesV2): {lobby: ReverseLobbyV2; start: Extract<ReverseNetOutgoingV2, {type: "rh:start"}>} | null {
  if (!reverseLobbyCanStartV2(lobby).ok) return null;
  const clean = Math.min(rules.limits.seed, Math.max(1, Math.floor(Math.abs(seed)) || 1)), match = lobby.match + 1;
  const running: ReverseLobbyV2 = {...lobby, phase: "running", seed: clean, match};
  return {lobby: running, start: {type: "rh:start", match, map: lobby.map, seed: clean, teamSize: lobby.teamSize}};
}

/** Host: the match is over (outcome reached); the seats stay. */
export function reverseLobbyEndV2(lobby: ReverseLobbyV2): ReverseLobbyV2 {
  return lobby.phase === "running" ? {...lobby, phase: "over"} : lobby;
}

/** Host: back to the lobby for another match; everyone must say ready again. */
export function reverseLobbyAgainV2(lobby: ReverseLobbyV2): ReverseLobbyV2 {
  return {...lobby, phase: "lobby", seats: lobby.seats.map(seat => ({...seat, ready: false}))};
}

/** The host left. Only the host holds the match, so a running match is abandoned (phase `over`, no outcome, no honour);
 * the new host inherits the lobby and may start again. Outside a match nothing changes. */
export function reverseLobbyHostLeftV2(lobby: ReverseLobbyV2): {lobby: ReverseLobbyV2; abandoned: boolean} {
  return lobby.phase === "running" ? {lobby: {...lobby, phase: "over"}, abandoned: true} : {lobby, abandoned: false};
}

/** Which human of the match each seated human follows: the one of the role it asked for when the draw gave that role,
 * otherwise the first human left, in the order of the seats. */
export function reverseNetAssignV2(lobby: ReverseLobbyV2, humans: readonly {id: string; role: ReverseRoleIdV1}[]): Record<string, string> {
  const assigned: Record<string, string> = {}, taken = new Set<string>(), seats = lobby.seats.filter(seat => seat.side === "human");
  for (const seat of seats) {
    const wanted = seat.role ? humans.find(human => human.role === seat.role && !taken.has(human.id)) : undefined;
    if (wanted) { assigned[seat.id] = wanted.id; taken.add(wanted.id); }
  }
  for (const seat of seats) {
    if (assigned[seat.id]) continue;
    const free = humans.find(human => !taken.has(human.id));
    if (free) { assigned[seat.id] = free.id; taken.add(free.id); }
  }
  return assigned;
}

/** Host: the input of the hunter's player for the engine. The move is brought back inside the unit circle. */
export function reverseNetEngineInputV2(input: ReverseNetInputV2): ReverseHuntInputV1 {
  const length = Math.hypot(input.moveX, input.moveZ), scale = length > 1 ? 1 / length : 1;
  return {moveX: input.moveX * scale, moveZ: input.moveZ * scale, run: input.run, jump: input.jump, cloak: input.cloak, strike: input.strike, plasma: input.plasma,
    trophyHeld: input.trophyHeld, selfDestruct: input.selfDestruct, acceptDuel: input.acceptDuel, thermal: input.thermal};
}

/** Host: the snapshot of a match, numbers rounded to the centimetre. It passes the checks of reverseNetParseV2. */
export function reverseNetSnapshotV2(state: ReverseHuntStateV1, rules: ReverseNetRulesV2): ReverseNetSnapshotV2 {
  const a = state.yautja.actor, L = rules.limits;
  return {
    time: round(state.time), night: state.night, rain: state.rain, fog: state.fog,
    yautja: {x: round(a.x), y: round(a.y), z: round(a.z), facing: round(a.facing), cloaked: a.cloaked, revealed: a.revealSeconds > 0, health: round(Math.max(0, state.yautja.health)), honor: round(state.yautja.honor)},
    humans: state.humans.slice(0, L.humans).map(h => ({id: h.id, x: round(h.x), z: round(h.z), facing: round(h.facing), health: round(h.health), status: h.status, armed: h.armed, carrying: h.carrying})),
    pieces: state.pieces.slice(0, L.pieces).map(p => ({id: p.id, found: p.found, carrier: p.carrier})),
    beasts: state.wildlife.slice(0, L.beasts).map(b => ({id: b.id, x: round(b.x), z: round(b.z), alive: b.health > 0})),
    extraction: {phase: state.extraction.phase, eta: round(state.extraction.eta), progress: round(state.extraction.progress)},
  };
}

/** What a side may see of a snapshot. A human does not get the place of a cloaked hunter that nothing reveals: its
 * position is replaced by null. The channel is shared, so this hides on the screen, not on the wire (see the limits). */
export function reverseNetViewV2(snap: ReverseNetSnapshotV2, side: ReverseNetSideV2): ReverseNetSnapshotV2 & {hunterHidden: boolean} {
  const hidden = side === "human" && snap.yautja.cloaked && !snap.yautja.revealed;
  return {...snap, hunterHidden: hidden, yautja: hidden ? {...snap.yautja, x: 0, y: 0, z: 0, facing: 0} : snap.yautja};
}

/** Positions between two snapshots, `alpha` in 0..1; everything else is the later one. A body absent from the earlier one stays where the later one puts it. */
export function reverseNetInterpolateV2(from: ReverseNetSnapshotV2, to: ReverseNetSnapshotV2, alpha: number): ReverseNetSnapshotV2 {
  const t = Math.min(1, Math.max(0, alpha)), mix = (a: number, b: number) => a + (b - a) * t;
  return {...to,
    yautja: {...to.yautja, x: mix(from.yautja.x, to.yautja.x), y: mix(from.yautja.y, to.yautja.y), z: mix(from.yautja.z, to.yautja.z)},
    humans: to.humans.map(h => { const b = from.humans.find(o => o.id === h.id); return b ? {...h, x: mix(b.x, h.x), z: mix(b.z, h.z)} : h; }),
    beasts: to.beasts.map(h => { const b = from.beasts.find(o => o.id === h.id); return b ? {...h, x: mix(b.x, h.x), z: mix(b.z, h.z)} : h; })};
}
