/** The Isles V1 · the three modes of a room of the archipelago (lot O, GD6; docs/campagne/ISLES_MULTIJOUEUR_20261129.md).
 *  - « Chasse en coopération »: 2 to 6 hunters of one clan; missions, trophies and honour shared (islesRealtimeV1, as before).
 *  - « Rivalité entre chasseurs »: trophies compared on a board, honour challenges between two hunters of the room, and no
 *    lethal blow between hunters outside a consented duel (islesHunterPvpV1 keeps the duel; this module keeps the floor).
 *  - « Humains contre yautja »: armed adult humans (an agent of ARGOS or a human hunter) against one to three yautja, with a
 *    lobby held by the eldest and clear victory conditions.
 * The mode is a setting of the room held by its eldest, as friendly fire is. Every message travels on the existing channel
 * of the room (`roomMode`, `honorChallenge`, `asymSeat`, `asymLobby`): a client without this update ignores them.
 * There is no server authority (section 4 of the design): each client runs these same pure functions on the same messages.
 * Children are never a role and never a target (owner's limit). Pure and deterministic: time comes from the caller.
 * Data: app/game/data/islesRoomModesV1.json. */
import type {IslesHunterHitResultV1} from "./islesHunterPvpV1";

export type IslesRoomModeIdV1 = "cooperation" | "rivalite" | "asymetrique";
export type IslesAsymSideV1 = "yautja" | "human";
export type IslesAsymRoleIdV1 = "yautja" | "argos" | "chasseur-humain";
export type IslesHonorChallengeKindV1 = "premier-trophee" | "trois-trophees" | "plus-d-honneur";

/** One honour challenge of the data: `first` is won by the first at `count` clean animal trophies; `honor` by the most
 * honour at the end of `seconds`. `stake` is the honour of the winner. */
export interface IslesHonorChallengeDefV1 { label: string; text: string; measure: "first" | "honor"; count: number; seconds: number; stake: number }

/** A role of the asymmetric mode. Every role is an armed adult. */
export interface IslesAsymRoleV1 { side: IslesAsymSideV1; label: string; health: number; adult: true; armed: true; weapons: string[]; thermal: boolean }

/** The data file. */
export interface IslesRoomModesRulesV1 {
  protocol: number;
  defaultMode: IslesRoomModeIdV1;
  modes: Record<IslesRoomModeIdV1, {label: string; players: [number, number]; rule: string}>;
  rivalry: {nonLethalFloor: number; maxTrophies: number; challengeAnswerSeconds: number; cooldownSeconds: number; challenges: Record<IslesHonorChallengeKindV1, IslesHonorChallengeDefV1>};
  asymmetric: {yautja: [number, number]; humans: [number, number]; limitSeconds: number; extractionOpensSeconds: number; yautjaKillHonor: number; maxDamage: number;
    roles: Record<IslesAsymRoleIdV1, IslesAsymRoleV1>};
}

const has = <T extends string>(record: Record<T, unknown>, key: unknown): key is T => typeof key === "string" && Object.prototype.hasOwnProperty.call(record, key);

// ---------------------------------------------------------------- mode of the room

/** The mode of a room from any stored or received value; anything else gives the default of the data. */
export function normalizeIslesRoomModeV1(raw: unknown, rules: IslesRoomModesRulesV1): IslesRoomModeIdV1 {
  return has(rules.modes, raw) ? raw : rules.defaultMode;
}

/** Only the eldest of the room may change its mode, and only to a mode of the data. */
export function setIslesRoomModeV1(current: IslesRoomModeIdV1, change: {from: string; eldest: string | null; mode: unknown}, rules: IslesRoomModesRulesV1): IslesRoomModeIdV1 {
  return change.eldest !== null && change.from === change.eldest && has(rules.modes, change.mode) ? change.mode : current;
}

/** Whether `count` hunters in the room may play the mode; `reason` is shown when they may not. */
export function islesRoomModeCanStartV1(mode: IslesRoomModeIdV1, rules: IslesRoomModesRulesV1, count: number): {ok: boolean; reason: string} {
  const [min, max] = rules.modes[mode].players;
  if (count < min) return {ok: false, reason: rules.modes[mode].label + " : il faut " + min + " joueurs au moins."};
  if (count > max) return {ok: false, reason: rules.modes[mode].label + " : " + max + " joueurs au plus."};
  return {ok: true, reason: ""};
}

// ---------------------------------------------------------------- rivalry: compared trophies

/** A trophy as the room tells it (the `trophy` message of islesRealtimeV1, or this hunter's own kill). */
export interface IslesRivalTrophyV1 { by: string; target: string; kind: "person" | "animal"; honor: number; fault: boolean }

/** A line of the board. `honor` is the base honour of the clean trophies; `best` the heaviest one. */
export interface IslesRivalryRowV1 { id: string; name: string; rank: number; trophies: number; honor: number; best: number; faults: number }

/** Adds a trophy to the log of the room: a target counts once (the first who told it), the log keeps its last `maxTrophies`. */
export function islesRivalryRecordV1(log: readonly IslesRivalTrophyV1[], trophy: IslesRivalTrophyV1, rules: IslesRoomModesRulesV1): IslesRivalTrophyV1[] {
  if (log.some(item => item.target === trophy.target)) return [...log];
  const next = [...log, {by: trophy.by, target: trophy.target, kind: trophy.kind, honor: Math.max(0, trophy.honor), fault: trophy.fault}];
  return next.length > rules.rivalry.maxTrophies ? next.slice(next.length - rules.rivalry.maxTrophies) : next;
}

/** The board of the hunters present, best first: most honour, then most trophies, then fewest faults; equal lines share a rank.
 * A fault gives no trophy and no honour; it is counted apart. */
export function islesRivalryBoardV1(log: readonly IslesRivalTrophyV1[], hunters: readonly {id: string; name: string}[]): IslesRivalryRowV1[] {
  const rows = hunters.map(hunter => {
    const own = log.filter(item => item.by === hunter.id), clean = own.filter(item => !item.fault);
    return {id: hunter.id, name: hunter.name, rank: 0, trophies: clean.length, honor: clean.reduce((sum, item) => sum + item.honor, 0),
      best: clean.reduce((max, item) => Math.max(max, item.honor), 0), faults: own.length - clean.length};
  });
  const order = (x: IslesRivalryRowV1, y: IslesRivalryRowV1) => y.honor - x.honor || y.trophies - x.trophies || x.faults - y.faults;
  rows.sort((x, y) => order(x, y) || x.name.localeCompare(y.name));
  rows.forEach((row, index) => { row.rank = index > 0 && order(rows[index - 1], row) === 0 ? rows[index - 1].rank : index + 1; });
  return rows;
}

// ---------------------------------------------------------------- rivalry: no lethal friendly fire

/** The blow between hunters as the mode of the room lets it pass. In rivalry, a blow of friendly fire (outside a consented duel
 * and outside the hunt of a Bad Blood) leaves the target at `nonLethalFloor`: it never kills and writes no fault. A duel keeps
 * its result. The other modes keep the rule of the room unchanged (the same object is returned). */
export function islesRoomModeHitV1(mode: IslesRoomModeIdV1, out: IslesHunterHitResultV1, targetHealth: number, rules: IslesRoomModesRulesV1): IslesHunterHitResultV1 {
  if (mode !== "rivalite" || out.reason !== "friendly-fire") return out;
  const room = Math.max(0, targetHealth - rules.rivalry.nonLethalFloor);
  return {...out, damage: Math.max(0, Math.min(out.damage, room)), killed: false, fault: null, bounty: false, honor: 0};
}

// ---------------------------------------------------------------- rivalry: honour challenges

/** A challenge between `a` (who proposed it) and `b`. `progress`: clean animal trophies and their honour since it started. */
export interface IslesHonorChallengeV1 {
  a: string; b: string; kind: IslesHonorChallengeKindV1; phase: "proposed" | "running"; sinceSeconds: number;
  progress: Record<string, {count: number; honor: number}>;
}
export interface IslesHonorChallengesStateV1 { challenges: IslesHonorChallengeV1[]; readyAt: Record<string, number> }

export type IslesHonorChallengeEventV1 =
  | {type: "won"; kind: IslesHonorChallengeKindV1; winner: string; loser: string; stake: number; why: "count" | "time" | "fault" | "withdrawn"}
  | {type: "draw"; kind: IslesHonorChallengeKindV1; a: string; b: string}
  | {type: "expired"; kind: IslesHonorChallengeKindV1; a: string; b: string}
  | {type: "cancelled"; kind: IslesHonorChallengeKindV1; a: string; b: string};

/** A room where nobody has challenged anybody. */
export function createIslesHonorChallengesV1(): IslesHonorChallengesStateV1 { return {challenges: [], readyAt: {}}; }

const challengeOf = (state: IslesHonorChallengesStateV1, id: string) => state.challenges.find(item => item.a === id || item.b === id);
const withoutChallenge = (state: IslesHonorChallengesStateV1, challenge: IslesHonorChallengeV1, rest: number | null): IslesHonorChallengesStateV1 => ({
  challenges: state.challenges.filter(item => item !== challenge),
  readyAt: rest === null ? state.readyAt : {...state.readyAt, [challenge.a]: rest, [challenge.b]: rest}});
const won = (challenge: IslesHonorChallengeV1, winner: string, why: "count" | "time" | "fault" | "withdrawn", rules: IslesRoomModesRulesV1): IslesHonorChallengeEventV1 =>
  ({type: "won", kind: challenge.kind, winner, loser: winner === challenge.a ? challenge.b : challenge.a, stake: rules.rivalry.challenges[challenge.kind].stake, why});

/** `from` proposes a challenge of the data to `to`, a hunter present. Refused against oneself, for an unknown kind, when either
 * is already in a challenge, or still resting from the last one. */
export function proposeIslesHonorChallengeV1(state: IslesHonorChallengesStateV1, rules: IslesRoomModesRulesV1,
  input: {from: string; to: string; kind: unknown; timeSeconds: number; present: readonly string[]}): {state: IslesHonorChallengesStateV1; accepted: boolean; message: string} {
  const refuse = (message: string) => ({state, accepted: false, message});
  if (!input.from || !input.to || input.from === input.to || !input.present.includes(input.to)) return refuse("Il faut un autre chasseur de la salle.");
  if (!has(rules.rivalry.challenges, input.kind)) return refuse("Défi inconnu.");
  if (challengeOf(state, input.from) || challengeOf(state, input.to)) return refuse("Un défi est déjà proposé ou en cours.");
  if (input.timeSeconds < Math.max(state.readyAt[input.from] ?? 0, state.readyAt[input.to] ?? 0)) return refuse("Trop tôt après le dernier défi.");
  const challenge: IslesHonorChallengeV1 = {a: input.from, b: input.to, kind: input.kind, phase: "proposed", sinceSeconds: input.timeSeconds,
    progress: {[input.from]: {count: 0, honor: 0}, [input.to]: {count: 0, honor: 0}}};
  return {state: {...state, challenges: [...state.challenges, challenge]}, accepted: true,
    message: rules.rivalry.challenges[input.kind].label + " proposé. L’autre chasseur a " + rules.rivalry.challengeAnswerSeconds + " s pour répondre."};
}

/** `from` answers the challenge `to` proposed him. Accepting starts it now; refusing removes it without cost. */
export function answerIslesHonorChallengeV1(state: IslesHonorChallengesStateV1, rules: IslesRoomModesRulesV1,
  input: {from: string; to: string; accept: boolean; timeSeconds: number}): {state: IslesHonorChallengesStateV1; started: boolean} {
  const challenge = state.challenges.find(item => item.phase === "proposed" && item.a === input.to && item.b === input.from);
  if (!challenge) return {state, started: false};
  if (!input.accept || input.timeSeconds > challenge.sinceSeconds + rules.rivalry.challengeAnswerSeconds) return {state: withoutChallenge(state, challenge, null), started: false};
  const running: IslesHonorChallengeV1 = {...challenge, phase: "running", sinceSeconds: input.timeSeconds};
  return {state: {...state, challenges: state.challenges.map(item => item === challenge ? running : item)}, started: true};
}

/** `id` gives up: a proposal is withdrawn without cost; a running challenge is won by the other. */
export function withdrawIslesHonorChallengeV1(state: IslesHonorChallengesStateV1, rules: IslesRoomModesRulesV1, input: {id: string; timeSeconds: number}):
  {state: IslesHonorChallengesStateV1; events: IslesHonorChallengeEventV1[]} {
  const challenge = challengeOf(state, input.id);
  if (!challenge) return {state, events: []};
  if (challenge.phase === "proposed") return {state: withoutChallenge(state, challenge, null), events: []};
  return {state: withoutChallenge(state, challenge, input.timeSeconds + rules.rivalry.cooldownSeconds),
    events: [won(challenge, input.id === challenge.a ? challenge.b : challenge.a, "withdrawn", rules)]};
}

/** A trophy of the room reaches the running challenges of its hunter. Only clean animal trophies count: a person is never the
 * game of a challenge. A fault loses the challenge. */
export function recordIslesHonorChallengesV1(state: IslesHonorChallengesStateV1, rules: IslesRoomModesRulesV1, trophy: IslesRivalTrophyV1, timeSeconds: number):
  {state: IslesHonorChallengesStateV1; events: IslesHonorChallengeEventV1[]} {
  const events: IslesHonorChallengeEventV1[] = [];
  let next = state;
  for (const challenge of state.challenges) {
    if (challenge.phase !== "running" || (challenge.a !== trophy.by && challenge.b !== trophy.by)) continue;
    const rest = timeSeconds + rules.rivalry.cooldownSeconds;
    if (trophy.fault) { next = withoutChallenge(next, challenge, rest); events.push(won(challenge, trophy.by === challenge.a ? challenge.b : challenge.a, "fault", rules)); continue; }
    if (trophy.kind !== "animal") continue;
    const mine = challenge.progress[trophy.by] ?? {count: 0, honor: 0};
    const updated: IslesHonorChallengeV1 = {...challenge, progress: {...challenge.progress, [trophy.by]: {count: mine.count + 1, honor: mine.honor + Math.max(0, trophy.honor)}}};
    const def = rules.rivalry.challenges[challenge.kind];
    if (def.measure === "first" && updated.progress[trophy.by].count >= def.count) { next = withoutChallenge(next, challenge, rest); events.push(won(challenge, trophy.by, "count", rules)); }
    else next = {...next, challenges: next.challenges.map(item => item === challenge ? updated : item)};
  }
  return {state: next, events};
}

/** Advances the challenges: an unanswered proposal expires (or when either left); a running one is cancelled when either left;
 * at the end of its time, an honour challenge goes to the most honour (equal: a draw), a race ends in a draw. */
export function stepIslesHonorChallengesV1(state: IslesHonorChallengesStateV1, rules: IslesRoomModesRulesV1, input: {timeSeconds: number; present: readonly string[]}):
  {state: IslesHonorChallengesStateV1; events: IslesHonorChallengeEventV1[]} {
  const events: IslesHonorChallengeEventV1[] = [], now = input.timeSeconds, rest = now + rules.rivalry.cooldownSeconds;
  let next = state;
  for (const challenge of state.challenges) {
    const gone = !input.present.includes(challenge.a) || !input.present.includes(challenge.b), pair = {kind: challenge.kind, a: challenge.a, b: challenge.b};
    if (challenge.phase === "proposed") {
      if (gone || now > challenge.sinceSeconds + rules.rivalry.challengeAnswerSeconds) { next = withoutChallenge(next, challenge, null); events.push({type: "expired", ...pair}); }
      continue;
    }
    if (gone) { next = withoutChallenge(next, challenge, rest); events.push({type: "cancelled", ...pair}); continue; }
    const def = rules.rivalry.challenges[challenge.kind];
    if (now <= challenge.sinceSeconds + def.seconds) continue;
    next = withoutChallenge(next, challenge, rest);
    const ha = challenge.progress[challenge.a]?.honor ?? 0, hb = challenge.progress[challenge.b]?.honor ?? 0;
    if (def.measure === "honor" && ha !== hb) events.push(won(challenge, ha > hb ? challenge.a : challenge.b, "time", rules));
    else events.push({type: "draw", ...pair});
  }
  return {state: next, events};
}

// ---------------------------------------------------------------- asymmetric: roles and targets

/** Whether a person of the world may be struck in the asymmetric mode: a child or a minor never; an unarmed adult may be,
 * but striking him down is a fault of the code of honour. */
export function islesAsymWorldTargetV1(person: {child: boolean; minor: boolean; armed: boolean}): {allowed: boolean; fault: boolean} {
  if (person.child || person.minor) return {allowed: false, fault: false};
  return {allowed: true, fault: !person.armed};
}

// ---------------------------------------------------------------- asymmetric: lobby

export interface IslesAsymSeatV1 { id: string; side: IslesAsymSideV1; role: IslesAsymRoleIdV1; ready: boolean }
/** The lobby of the asymmetric mode as the eldest states it. `match` counts the matches of the room. */
export interface IslesAsymLobbyV1 { protocol: number; phase: "lobby" | "running" | "over"; match: number; seats: IslesAsymSeatV1[] }

/** An empty lobby. */
export function createIslesAsymLobbyV1(rules: IslesRoomModesRulesV1): IslesAsymLobbyV1 {
  return {protocol: rules.protocol, phase: "lobby", match: 0, seats: []};
}

/** Eldest: answers a seat request. `role: "none"` leaves the seat. Refused (same lobby) outside the lobby phase, for a role not
 * of the data, beyond the yautja or human places, or beyond the players of the mode. A seat taken again keeps its place. */
export function islesAsymSeatV1(lobby: IslesAsymLobbyV1, rules: IslesRoomModesRulesV1, request: {from: string; role: unknown; ready: boolean}): IslesAsymLobbyV1 {
  if (lobby.phase !== "lobby" || !request.from) return lobby;
  const others = lobby.seats.filter(seat => seat.id !== request.from);
  if (request.role === "none") return others.length === lobby.seats.length ? lobby : {...lobby, seats: others};
  if (!has(rules.asymmetric.roles, request.role)) return lobby;
  const role = request.role, side = rules.asymmetric.roles[role].side, A = rules.asymmetric;
  if (others.filter(seat => seat.side === side).length >= (side === "yautja" ? A.yautja[1] : A.humans[1])) return lobby;
  if (others.length >= rules.modes.asymetrique.players[1]) return lobby;
  const seat: IslesAsymSeatV1 = {id: request.from, side, role, ready: request.ready};
  const index = lobby.seats.findIndex(item => item.id === request.from);
  return {...lobby, seats: index < 0 ? [...lobby.seats, seat] : lobby.seats.map(item => item.id === request.from ? seat : item)};
}

/** Eldest: the players still in the room keep their seat, the others lose it. */
export function islesAsymLobbyPresenceV1(lobby: IslesAsymLobbyV1, present: readonly string[]): IslesAsymLobbyV1 {
  const seats = lobby.seats.filter(seat => present.includes(seat.id));
  return seats.length === lobby.seats.length ? lobby : {...lobby, seats};
}

/** Whether the eldest may start: one to three yautja, at least as many humans as yautja, the players of the mode, all ready. */
export function islesAsymCanStartV1(lobby: IslesAsymLobbyV1, rules: IslesRoomModesRulesV1): {ok: boolean; reason: string} {
  const A = rules.asymmetric, yautja = lobby.seats.filter(seat => seat.side === "yautja").length, humans = lobby.seats.length - yautja;
  if (lobby.phase !== "lobby") return {ok: false, reason: "Une partie est déjà en cours."};
  if (yautja < A.yautja[0]) return {ok: false, reason: "Il faut au moins " + A.yautja[0] + " yautja."};
  if (humans < A.humans[0]) return {ok: false, reason: "Il faut au moins " + A.humans[0] + " humain armé."};
  if (yautja > humans) return {ok: false, reason: "Pas plus de yautja que d’humains."};
  const can = islesRoomModeCanStartV1("asymetrique", rules, lobby.seats.length);
  if (!can.ok) return can;
  if (lobby.seats.some(seat => !seat.ready)) return {ok: false, reason: "Tous les joueurs ne sont pas prêts."};
  return {ok: true, reason: ""};
}

/** A lobby received from the room is followed only when it comes from the eldest. */
export function islesAsymLobbyFollowV1(current: IslesAsymLobbyV1, message: {from: string; lobby: IslesAsymLobbyV1}, eldest: string | null): IslesAsymLobbyV1 {
  return eldest !== null && message.from === eldest ? message.lobby : current;
}

// ---------------------------------------------------------------- asymmetric: match and victory

export type IslesAsymStatusV1 = "active" | "down" | "escaped" | "disgraced" | "left";
export interface IslesAsymPlayerV1 { id: string; side: IslesAsymSideV1; role: IslesAsymRoleIdV1; health: number; armed: boolean; status: IslesAsymStatusV1; honor: number }
export interface IslesAsymMatchV1 { time: number; players: IslesAsymPlayerV1[] }

export type IslesAsymOutcomeKindV1 = "chasse" | "fuite" | "tenir" | "yautja-abattus" | "deshonneur" | "abandon";
export interface IslesAsymOutcomeV1 { winner: IslesAsymSideV1; kind: IslesAsymOutcomeKindV1; text: string }

export type IslesAsymHitReasonV1 = "hit" | "invalid" | "out" | "same-side" | "weapon";

const OUTCOME_TEXT: Record<IslesAsymOutcomeKindV1, string> = {
  "chasse": "Les yautja ont abattu tous les humains : la chasse est gagnée.",
  "fuite": "Les humains encore debout ont fui par la sortie : les humains gagnent.",
  "tenir": "Les humains ont tenu jusqu’au bout du temps : les humains gagnent.",
  "yautja-abattus": "Tous les yautja sont tombés : les humains gagnent.",
  "deshonneur": "Les yautja ont rompu le code en tuant des humains désarmés : les humains gagnent.",
  "abandon": "Un camp a quitté la salle : l’autre gagne.",
};

/** What the end of a match says. */
export function islesAsymOutcomeTextV1(kind: IslesAsymOutcomeKindV1): string { return OUTCOME_TEXT[kind]; }

/** The match of a lobby that may start, with the health of each role; null otherwise. */
export function createIslesAsymMatchV1(lobby: IslesAsymLobbyV1, rules: IslesRoomModesRulesV1): IslesAsymMatchV1 | null {
  if (!islesAsymCanStartV1(lobby, rules).ok) return null;
  return {time: 0, players: lobby.seats.map(seat => {
    const role = rules.asymmetric.roles[seat.role];
    return {id: seat.id, side: role.side, role: seat.role, health: role.health, armed: role.armed, status: "active", honor: 0};
  })};
}

/** Resolves one blow between players of the match (the eldest does it for the room). No blow within a side, none by or on a
 * player out of play, none with a weapon that is not of the attacker's role; the damage is bounded. A human brought down by a
 * yautja gives `yautjaKillHonor`, unless he was unarmed: then it is a fault and the yautja is disgraced, out of the match. */
export function islesAsymHitV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1, hit: {from: string; to: string; damage: number; weapon: string}):
  {state: IslesAsymMatchV1; damage: number; reason: IslesAsymHitReasonV1; downed: boolean; honor: number; fault: boolean} {
  const refuse = (reason: IslesAsymHitReasonV1) => ({state: match, damage: 0, reason, downed: false, honor: 0, fault: false});
  const attacker = match.players.find(p => p.id === hit.from), target = match.players.find(p => p.id === hit.to);
  if (!attacker || !target || attacker === target || !Number.isFinite(hit.damage) || hit.damage <= 0) return refuse("invalid");
  if (attacker.status !== "active" || target.status !== "active") return refuse("out");
  if (attacker.side === target.side) return refuse("same-side");
  if (!rules.asymmetric.roles[attacker.role].weapons.includes(hit.weapon)) return refuse("weapon");
  const damage = Math.min(rules.asymmetric.maxDamage, hit.damage, target.health), downed = damage >= target.health;
  const fault = downed && attacker.side === "yautja" && !target.armed;
  const honor = downed && attacker.side === "yautja" && !fault ? rules.asymmetric.yautjaKillHonor : 0;
  const players = match.players.map(p => {
    if (p === target) return {...p, health: p.health - damage, status: downed ? "down" as const : p.status};
    if (p === attacker) return fault ? {...p, status: "disgraced" as const, honor: 0} : {...p, honor: p.honor + honor};
    return p;
  });
  return {state: {...match, players}, damage, reason: "hit", downed, honor, fault};
}

/** A human at the way out escapes once it is open (after `extractionOpensSeconds` of the match). */
export function islesAsymEscapeV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1, input: {id: string}): {state: IslesAsymMatchV1; escaped: boolean} {
  const player = match.players.find(p => p.id === input.id);
  if (!player || player.side !== "human" || player.status !== "active" || match.time < rules.asymmetric.extractionOpensSeconds) return {state: match, escaped: false};
  return {state: {...match, players: match.players.map(p => p === player ? {...p, status: "escaped" as const} : p)}, escaped: true};
}

/** Advances the clock of the match; a player in play who left the room is out (`left`). */
export function stepIslesAsymMatchV1(match: IslesAsymMatchV1, _rules: IslesRoomModesRulesV1, input: {dt: number; present: readonly string[]}): IslesAsymMatchV1 {
  const dt = Number.isFinite(input.dt) ? Math.max(0, input.dt) : 0;
  return {time: match.time + dt, players: match.players.map(p => p.status === "active" && !input.present.includes(p.id) ? {...p, status: "left" as const} : p)};
}

/** The end of the match, or null while it goes on. In order:
 *  1. no yautja in play: the humans win (`yautja-abattus` if one fell, else `deshonneur` if one was disgraced, else `abandon`);
 *  2. no human in play: the humans win by `fuite` when one escaped; else the yautja win (`chasse` if one fell, else `abandon`);
 *  3. the time is over with a human in play: the humans win (`tenir`). */
export function islesAsymOutcomeV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1): IslesAsymOutcomeV1 | null {
  const end = (winner: IslesAsymSideV1, kind: IslesAsymOutcomeKindV1): IslesAsymOutcomeV1 => ({winner, kind, text: OUTCOME_TEXT[kind]});
  const yautja = match.players.filter(p => p.side === "yautja"), humans = match.players.filter(p => p.side === "human");
  if (!yautja.some(p => p.status === "active")) {
    return end("human", yautja.some(p => p.status === "down") ? "yautja-abattus" : yautja.some(p => p.status === "disgraced") ? "deshonneur" : "abandon");
  }
  if (!humans.some(p => p.status === "active")) {
    if (humans.some(p => p.status === "escaped")) return end("human", "fuite");
    return end("yautja", humans.some(p => p.status === "down") ? "chasse" : "abandon");
  }
  return match.time >= rules.asymmetric.limitSeconds ? end("human", "tenir") : null;
}

// ---------------------------------------------------------------- messages on the room channel

/** Messages this module adds to the channel of the room (checked by `islesRoomModesParseV1`). */
export type IslesRoomModesMessageV1 =
  /** Eldest: the mode of the room. */
  | {type: "roomMode"; from: string; mode: IslesRoomModeIdV1}
  /** Rivalry: an honour challenge proposed (with its kind), accepted, refused or given up. */
  | {type: "honorChallenge"; from: string; to: string; action: "propose" | "accept" | "refuse" | "withdraw"; kind?: IslesHonorChallengeKindV1}
  /** Asymmetric: a player asks for a role, or leaves its seat (`none`). */
  | {type: "asymSeat"; from: string; role: IslesAsymRoleIdV1 | "none"; ready: boolean}
  /** Asymmetric, eldest: the lobby. */
  | {type: "asymLobby"; from: string; lobby: IslesAsymLobbyV1};

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 64;
const ACTIONS = ["propose", "accept", "refuse", "withdraw"] as const;
const PHASES = ["lobby", "running", "over"] as const;

/** A lobby received after checking every field; null when anything is wrong. */
function lobbyOf(value: unknown, rules: IslesRoomModesRulesV1): IslesAsymLobbyV1 | null {
  if (!object(value) || !Number.isInteger(value.protocol) || !PHASES.includes(value.phase as typeof PHASES[number])) return null;
  if (!Number.isInteger(value.match) || (value.match as number) < 0 || (value.match as number) > 100000) return null;
  if (!Array.isArray(value.seats) || value.seats.length > rules.modes.asymetrique.players[1]) return null;
  const seats: IslesAsymSeatV1[] = [];
  for (const seat of value.seats) {
    if (!object(seat) || !id(seat.id) || seats.some(item => item.id === seat.id) || !has(rules.asymmetric.roles, seat.role) || typeof seat.ready !== "boolean") return null;
    if (seat.side !== rules.asymmetric.roles[seat.role].side) return null;
    seats.push({id: seat.id, side: rules.asymmetric.roles[seat.role].side, role: seat.role, ready: seat.ready});
  }
  return {protocol: value.protocol as number, phase: value.phase as IslesAsymLobbyV1["phase"], match: value.match as number, seats};
}

/** A message of the modes after checking its type, its ids and its values; null when anything is wrong or when the event is not
 * one of this module. */
export function islesRoomModesParseV1(event: unknown, payload: unknown, rules: IslesRoomModesRulesV1): IslesRoomModesMessageV1 | null {
  if (!object(payload) || !id(payload.from)) return null;
  const from = payload.from;
  if (event === "roomMode") return has(rules.modes, payload.mode) ? {type: "roomMode", from, mode: payload.mode} : null;
  if (event === "honorChallenge") {
    if (!id(payload.to) || payload.to === from || !ACTIONS.includes(payload.action as typeof ACTIONS[number])) return null;
    const action = payload.action as typeof ACTIONS[number];
    if (action === "propose") return has(rules.rivalry.challenges, payload.kind) ? {type: "honorChallenge", from, to: payload.to, action, kind: payload.kind} : null;
    return payload.kind === undefined ? {type: "honorChallenge", from, to: payload.to, action} : null;
  }
  if (event === "asymSeat") {
    if (typeof payload.ready !== "boolean" || (payload.role !== "none" && !has(rules.asymmetric.roles, payload.role))) return null;
    return {type: "asymSeat", from, role: payload.role as IslesAsymRoleIdV1 | "none", ready: payload.ready};
  }
  if (event === "asymLobby") { const lobby = lobbyOf(payload.lobby, rules); return lobby ? {type: "asymLobby", from, lobby} : null; }
  return null;
}
