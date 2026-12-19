/** The Isles V1 · the three modes of a room of the archipelago (lot O, GD6; docs/campagne/ISLES_MULTIJOUEUR_20261129.md).
 *  - « Chasse en coopération »: 2 to 6 hunters of one clan; missions, trophies and honour shared (islesRealtimeV1, as before).
 *  - « Rivalité entre chasseurs »: trophies compared on a board, honour challenges between two hunters of the room, and no
 *    lethal blow between hunters outside a consented duel (islesHunterPvpV1 keeps the duel; this module keeps the floor).
 *  - « Humains contre yautja »: armed adult humans (an agent of ARGOS or a human hunter) against one to three yautja, with a
 *    lobby held by the eldest and clear victory conditions.
 * The mode is a setting of the room held by its eldest, as friendly fire is. Every message travels on the existing channel
 * of the room (`roomMode`, `honorChallenge`, `asymSeat`, `asymLobby`, and the `asym*` messages of a running match): a client
 * without this update ignores them. There is no server: in a running asymmetric match the eldest (`hunters[0]`) alone holds
 * the state (start, health, status, honour, blows, escapes, surrenders, knives, end) with these pure functions and sends a
 * snapshot `snapHz` times a second; each client stays master of its own position. A modified eldest could cheat.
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
    roles: Record<IslesAsymRoleIdV1, IslesAsymRoleV1>;
    /** The online match (Story ISLES-LOT-O-ASYM): victory, honour, hidden knife, eldest's snapshots and the checks of the blows. */
    match: {trophiesToWin: number; humanKillHonor: number; hiddenKnifeChance: number; hiddenKnifeKillBonus: number; spareHonor: number; snapHz: number;
      takeoverSnapSeconds: number; lagToleranceSeconds: number; maxSpeed: number; hitsPerSecond: number; revealSeconds: number; resultSeconds: number;
      minIntervalMs: Record<string, number>;
      /** Lot V: the mark of a surrendered human spared to the end (at most `returnMarkMax` kept by his profile); his next match
       * won as a human pays `returnWinHonor` per mark, and spends them all, won or lost. Absent: no mark. The reward goes to both
       * sides: a yautja who takes the trophy of an armed human coming back with marks gains `returnHuntHonor` per mark (absent: 0). */
      returnMarkMax?: number; returnWinHonor?: number; returnHuntHonor?: number};
    /** Range (m) and highest damage of each weapon, the hidden knife, the cones of the rifle and lamp, the reach of each means
     * of revealing a yautja, and the way out. */
    tools: {weapons: Record<string, {range: number; damage: number}>; knifeDrawSeconds: number; rifleSeconds: number; rifleCone: number;
      reveal: Record<IslesAsymRevealMeansV1, number>; lampCone: number; extractionRadius: number; extractionDistance: number}};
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

/** A seat of the lobby. `marks` (lot V, humans only, absent when none): the return marks the player declared, already capped by
 * the eldest at `returnMarkMax`. `verified` (lot Z, absent when not): the eldest read these marks from the server
 * (islesReturnMarksV1), not from the player's claim. */
export interface IslesAsymSeatV1 { id: string; side: IslesAsymSideV1; role: IslesAsymRoleIdV1; ready: boolean; marks?: number; verified?: true }
/** The lobby of the asymmetric mode as the eldest states it. `match` counts the matches of the room. */
export interface IslesAsymLobbyV1 { protocol: number; phase: "lobby" | "running" | "over"; match: number; seats: IslesAsymSeatV1[] }

/** An empty lobby. */
export function createIslesAsymLobbyV1(rules: IslesRoomModesRulesV1): IslesAsymLobbyV1 {
  return {protocol: rules.protocol, phase: "lobby", match: 0, seats: []};
}

/** Lot V: the return marks a player may carry into a match, from any declared or received value: an integer in
 * [0, `returnMarkMax`] (0 when the data has no marks). Never trusted beyond the cap. */
export function islesAsymMarksOfV1(raw: unknown, rules: IslesRoomModesRulesV1): number {
  const max = Math.max(0, Math.floor(rules.asymmetric.match.returnMarkMax ?? 0));
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, Math.min(max, Math.floor(raw))) : 0;
}

/** Eldest: answers a seat request. `role: "none"` leaves the seat. Refused (same lobby) outside the lobby phase, for a role not
 * of the data, beyond the yautja or human places, or beyond the players of the mode. A seat taken again keeps its place. `marks` (lot V): the return marks the player declares;
 * kept for a human seat only, capped by `islesAsymMarksOfV1`. */
export function islesAsymSeatV1(lobby: IslesAsymLobbyV1, rules: IslesRoomModesRulesV1, request: {from: string; role: unknown; ready: boolean; marks?: unknown; verified?: boolean}): IslesAsymLobbyV1 {
  if (lobby.phase !== "lobby" || !request.from) return lobby;
  const others = lobby.seats.filter(seat => seat.id !== request.from);
  if (request.role === "none") return others.length === lobby.seats.length ? lobby : {...lobby, seats: others};
  if (!has(rules.asymmetric.roles, request.role)) return lobby;
  const role = request.role, side = rules.asymmetric.roles[role].side, A = rules.asymmetric;
  if (others.filter(seat => seat.side === side).length >= (side === "yautja" ? A.yautja[1] : A.humans[1])) return lobby;
  if (others.length >= rules.modes.asymetrique.players[1]) return lobby;
  const marks = side === "human" ? islesAsymMarksOfV1(request.marks, rules) : 0;
  const seat: IslesAsymSeatV1 = {id: request.from, side, role, ready: request.ready, ...(marks ? {marks} : {}), ...(side === "human" && request.verified ? {verified: true as const} : {})};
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
/** The hidden knife of a human who surrendered: `hidden` is known to the eldest (and to that human) only, never sent in a
 * snapshot; `drawn` is public. */
export type IslesAsymKnifeV1 = "none" | "hidden" | "drawn";
/** A player of the match. `surrendered`: laid down his weapon (unarmed until he draws a hidden knife); `drawnAt`: match time
 * the knife was drawn; `revealedUntil`: match time until which a yautja stays marked for the humans; `marks` (lot V, humans only,
 * absent when none): the return marks he came back with, capped by the eldest. */
export interface IslesAsymPlayerV1 { id: string; side: IslesAsymSideV1; role: IslesAsymRoleIdV1; health: number; armed: boolean; status: IslesAsymStatusV1; honor: number;
  surrendered: boolean; knife: IslesAsymKnifeV1; drawnAt: number; revealedUntil: number; marks?: number }
/** A match as the eldest holds it. `trophies`: armed humans brought down by the yautja (their side); `hits`: match times of the
 * last blows accepted per attacker (rate limit, never sent). */
export interface IslesAsymMatchV1 { time: number; players: IslesAsymPlayerV1[]; trophies: number; hits: Record<string, number[]> }

export type IslesAsymOutcomeKindV1 = "chasse" | "fuite" | "tenir" | "yautja-abattus" | "deshonneur" | "abandon" | "reddition";
export interface IslesAsymOutcomeV1 { winner: IslesAsymSideV1; kind: IslesAsymOutcomeKindV1; text: string }

export type IslesAsymHitReasonV1 = "hit" | "invalid" | "out" | "same-side" | "weapon" | "unarmed" | "range" | "rate";
export type IslesAsymRevealMeansV1 = "lamp" | "thermal" | "dog";

const OUTCOME_TEXT: Record<IslesAsymOutcomeKindV1, string> = {
  "chasse": "Les yautja ont pris leurs trophées sur des humains armés : la chasse est gagnée.",
  "fuite": "Les humains encore debout ont fui par la sortie : les humains gagnent.",
  "tenir": "Les humains ont tenu jusqu’au bout du temps : les humains gagnent.",
  "yautja-abattus": "Tous les yautja sont tombés : les humains gagnent.",
  "deshonneur": "Les yautja ont rompu le code en tuant des humains désarmés : les humains gagnent.",
  "abandon": "Un camp a quitté la salle : l’autre gagne.",
  "reddition": "Tous les humains encore debout se sont rendus : les yautja gagnent.",
};

/** What the end of a match says. */
export function islesAsymOutcomeTextV1(kind: IslesAsymOutcomeKindV1): string { return OUTCOME_TEXT[kind]; }

/** The match of a lobby that may start, with the health of each role; null otherwise. */
export function createIslesAsymMatchV1(lobby: IslesAsymLobbyV1, rules: IslesRoomModesRulesV1): IslesAsymMatchV1 | null {
  if (!islesAsymCanStartV1(lobby, rules).ok) return null;
  return {time: 0, trophies: 0, hits: {}, players: lobby.seats.map(seat => {
    const role = rules.asymmetric.roles[seat.role];
    const marks = role.side === "human" ? islesAsymMarksOfV1(seat.marks, rules) : 0;
    return {id: seat.id, side: role.side, role: seat.role, health: role.health, armed: role.armed, status: "active", honor: 0, surrendered: false, knife: "none", drawnAt: 0, revealedUntil: 0,
      ...(marks ? {marks} : {})};
  })};
}

/** The reach the eldest grants a weapon or a means: its range plus what a player may have moved during the lag. */
export function islesAsymReachV1(rules: IslesRoomModesRulesV1, range: number): number {
  return range + rules.asymmetric.match.maxSpeed * rules.asymmetric.match.lagToleranceSeconds;
}

/** Resolves one blow between players of the match (the eldest does it for the room). Refused: within a side, by or on a player
 * out of play, more than `hitsPerSecond` blows of one attacker within a second, a weapon not of the attacker's role, a human
 * who surrendered (unarmed), a knife not drawn or still being drawn, and — when `distance` (last known positions) is given —
 * beyond the reach of the weapon. The damage is bounded by `maxDamage` and the weapon's damage.
 * A yautja who brings down an armed human takes a trophy (`yautjaKillHonor`); an unarmed one (surrendered, hidden knife not
 * drawn) is a fault: the yautja is disgraced, out of the match. A human who brings down a yautja gets `humanKillHonor`, plus
 * `hiddenKnifeKillBonus` with the hidden knife. Lot V: the trophy of an armed human coming back with marks also pays
 * `islesAsymReturnHuntHonorV1` to the yautja. */
export function islesAsymHitV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1, hit: {from: string; to: string; damage: number; weapon: string; distance?: number}):
  {state: IslesAsymMatchV1; damage: number; reason: IslesAsymHitReasonV1; downed: boolean; honor: number; fault: boolean; knifeKill: boolean} {
  const refuse = (reason: IslesAsymHitReasonV1) => ({state: match, damage: 0, reason, downed: false, honor: 0, fault: false, knifeKill: false});
  const A = rules.asymmetric, attacker = match.players.find(p => p.id === hit.from), target = match.players.find(p => p.id === hit.to);
  if (!attacker || !target || attacker === target || !Number.isFinite(hit.damage) || hit.damage <= 0) return refuse("invalid");
  if (attacker.status !== "active" || target.status !== "active") return refuse("out");
  if (attacker.side === target.side) return refuse("same-side");
  const recent = (match.hits[attacker.id] ?? []).filter(t => match.time - t < 1);
  if (recent.length >= A.match.hitsPerSecond) return refuse("rate");
  const tool = has(A.tools.weapons, hit.weapon) ? A.tools.weapons[hit.weapon] : null;
  if (!tool) return refuse("weapon");
  const knife = hit.weapon === "knife";
  if (knife) {
    if (attacker.side !== "human" || attacker.knife !== "drawn" || match.time - attacker.drawnAt < A.tools.knifeDrawSeconds) return refuse("weapon");
  } else {
    if (!A.roles[attacker.role].weapons.includes(hit.weapon)) return refuse("weapon");
    if (!attacker.armed || attacker.surrendered) return refuse("unarmed");
  }
  if (hit.distance !== undefined && !(Number.isFinite(hit.distance) && hit.distance >= 0 && hit.distance <= islesAsymReachV1(rules, tool.range))) return refuse("range");
  const damage = Math.min(A.maxDamage, tool.damage, hit.damage, target.health), downed = damage >= target.health;
  const byYautja = attacker.side === "yautja", fault = downed && byYautja && !target.armed;
  const knifeKill = downed && !byYautja && knife;
  const honor = !downed || fault ? 0 : byYautja ? A.yautjaKillHonor + islesAsymReturnHuntHonorV1(target, rules) : A.match.humanKillHonor + (knifeKill ? A.match.hiddenKnifeKillBonus : 0);
  const players = match.players.map(p => {
    if (p === target) return {...p, health: p.health - damage, status: downed ? "down" as const : p.status};
    if (p === attacker) return fault ? {...p, status: "disgraced" as const, honor: 0} : {...p, honor: p.honor + honor};
    return p;
  });
  const trophies = match.trophies + (downed && byYautja && !fault ? 1 : 0);
  return {state: {...match, players, trophies, hits: {...match.hits, [attacker.id]: [...recent, match.time]}}, damage, reason: "hit", downed, honor, fault, knifeKill};
}

/** Lot V: the extra honour a yautja gains for the trophy of `target`: `returnHuntHonor` per return mark the target carries
 * (capped by `returnMarkMax`), only for an armed human (honour code: no trophy on the unarmed, so a surrendered human with his
 * knife not drawn gives nothing). 0 for a yautja, without marks, or when the data has no `returnHuntHonor`. */
export function islesAsymReturnHuntHonorV1(target: Pick<IslesAsymPlayerV1, "side" | "armed" | "surrendered" | "marks">, rules: IslesRoomModesRulesV1): number {
  if (target.side !== "human" || !target.armed || target.surrendered) return 0;
  const per = rules.asymmetric.match.returnHuntHonor;
  return typeof per === "number" && Number.isFinite(per) && per > 0 ? islesAsymMarksOfV1(target.marks, rules) * per : 0;
}

/** A human at the way out escapes once it is open (after `extractionOpensSeconds` of the match); one who surrendered does not.
 * When `distance` to the way out is given, it must be within `extractionRadius` (and the lag). */
export function islesAsymEscapeV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1, input: {id: string; distance?: number}): {state: IslesAsymMatchV1; escaped: boolean} {
  const player = match.players.find(p => p.id === input.id);
  if (!player || player.side !== "human" || player.status !== "active" || player.surrendered || match.time < rules.asymmetric.extractionOpensSeconds) return {state: match, escaped: false};
  if (input.distance !== undefined && !(Number.isFinite(input.distance) && input.distance <= islesAsymReachV1(rules, rules.asymmetric.tools.extractionRadius))) return {state: match, escaped: false};
  return {state: {...match, players: match.players.map(p => p === player ? {...p, status: "escaped" as const} : p)}, escaped: true};
}

/** A number in [0, 1) from a seed and a text (FNV-1a), the same on every machine. */
export function islesAsymRollV1(seed: number, key: string): number {
  let h = 0x811c9dc5 ^ (seed >>> 0);
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  h ^= h >>> 16; h = Math.imul(h, 0x45d9f3b) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Eldest: a human lays down his weapon. He is unarmed from then on (striking him down is a fault); the eldest draws, from his
 * own secret `seed`, whether he keeps a hidden knife (`hiddenKnifeChance`) and tells that human alone (`asymSecret`). */
export function islesAsymSurrenderV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1, input: {id: string; seed: number}): {state: IslesAsymMatchV1; surrendered: boolean; knife: boolean} {
  const player = match.players.find(p => p.id === input.id);
  if (!player || player.side !== "human" || player.status !== "active" || player.surrendered || !player.armed) return {state: match, surrendered: false, knife: false};
  const knife = islesAsymRollV1(input.seed, "knife:" + player.id) < rules.asymmetric.match.hiddenKnifeChance;
  const next = {...player, armed: false, surrendered: true, knife: knife ? "hidden" as const : "none" as const};
  return {state: {...match, players: match.players.map(p => p === player ? next : p)}, surrendered: true, knife};
}

/** Eldest: a surrendered human with a hidden knife draws it: armed again (a yautja may then strike him down without fault); the
 * knife strikes after `knifeDrawSeconds`. Refused for anyone without a hidden knife. */
export function islesAsymKnifeDrawV1(match: IslesAsymMatchV1, _rules: IslesRoomModesRulesV1, input: {id: string}): {state: IslesAsymMatchV1; drawn: boolean} {
  const player = match.players.find(p => p.id === input.id);
  if (!player || player.status !== "active" || !player.surrendered || player.knife !== "hidden") return {state: match, drawn: false};
  const next = {...player, armed: true, surrendered: false, knife: "drawn" as const, drawnAt: match.time};
  return {state: {...match, players: match.players.map(p => p === player ? next : p)}, drawn: true};
}

/** Eldest: an armed human reveals a yautja in play with the lamp, the thermal sight (roles with `thermal` only) or a dog; within
 * the reach of the means. The yautja stays marked for the humans `revealSeconds`. */
export function islesAsymRevealV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1, input: {from: string; to: string; means: IslesAsymRevealMeansV1; distance: number}):
  {state: IslesAsymMatchV1; revealed: boolean} {
  const A = rules.asymmetric, from = match.players.find(p => p.id === input.from), to = match.players.find(p => p.id === input.to);
  const no = {state: match, revealed: false};
  if (!from || !to || from.side !== "human" || to.side !== "yautja" || from.status !== "active" || to.status !== "active" || !from.armed) return no;
  if (!has(A.tools.reveal, input.means) || (input.means === "thermal" && !A.roles[from.role].thermal)) return no;
  if (!(Number.isFinite(input.distance) && input.distance <= islesAsymReachV1(rules, A.tools.reveal[input.means]))) return no;
  const until = match.time + A.match.revealSeconds;
  return {state: {...match, players: match.players.map(p => p === to ? {...p, revealedUntil: Math.max(p.revealedUntil, until)} : p)}, revealed: true};
}

/** Advances the clock of the match; a player in play who left the room is out (`left`). */
export function stepIslesAsymMatchV1(match: IslesAsymMatchV1, _rules: IslesRoomModesRulesV1, input: {dt: number; present: readonly string[]}): IslesAsymMatchV1 {
  const dt = Number.isFinite(input.dt) ? Math.max(0, input.dt) : 0;
  return {...match, time: match.time + dt, players: match.players.map(p => p.status === "active" && !input.present.includes(p.id) ? {...p, status: "left" as const} : p)};
}

/** The end of the match, or null while it goes on. In order:
 *  1. no yautja in play: the humans win (`yautja-abattus` if one fell, else `deshonneur` if one was disgraced, else `abandon`);
 *  2. the yautja took `trophiesToWin` trophies on armed humans: the yautja win (`chasse`) — killing everyone gives nothing more;
 *  3. no human in play: the humans win by `fuite` when one escaped; else the yautja win (`chasse` if one fell, else `abandon`);
 *  4. the time is over: the humans win (`tenir`) if one in play still stands armed, else every one surrendered (`reddition`). */
export function islesAsymOutcomeV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1): IslesAsymOutcomeV1 | null {
  const end = (winner: IslesAsymSideV1, kind: IslesAsymOutcomeKindV1): IslesAsymOutcomeV1 => ({winner, kind, text: OUTCOME_TEXT[kind]});
  const yautja = match.players.filter(p => p.side === "yautja"), humans = match.players.filter(p => p.side === "human");
  if (!yautja.some(p => p.status === "active")) {
    return end("human", yautja.some(p => p.status === "down") ? "yautja-abattus" : yautja.some(p => p.status === "disgraced") ? "deshonneur" : "abandon");
  }
  if (match.trophies >= rules.asymmetric.match.trophiesToWin) return end("yautja", "chasse");
  if (!humans.some(p => p.status === "active")) {
    if (humans.some(p => p.status === "escaped")) return end("human", "fuite");
    return end("yautja", humans.some(p => p.status === "down") ? "chasse" : "abandon");
  }
  if (match.time < rules.asymmetric.limitSeconds) return null;
  return humans.some(p => p.status === "active" && !p.surrendered) ? end("human", "tenir") : end("yautja", "reddition");
}

/** Eldest, at the end: every human who surrendered and was spared (still in play, knife never drawn) gives `spareHonor` to each
 * yautja still in play. Nothing for an abandonment. */
export function islesAsymSettleV1(match: IslesAsymMatchV1, rules: IslesRoomModesRulesV1, outcome: IslesAsymOutcomeV1): IslesAsymMatchV1 {
  if (outcome.kind === "abandon") return match;
  const spared = match.players.filter(p => p.side === "human" && p.status === "active" && p.surrendered && p.knife !== "drawn").length;
  if (!spared) return match;
  const gain = spared * rules.asymmetric.match.spareHonor;
  return {...match, players: match.players.map(p => p.side === "yautja" && p.status === "active" ? {...p, honor: p.honor + gain} : p)};
}

/** Eldest (lot V, ISLES-LOT-V): a player of the match died in the world (fall, water, beast, army), not under a blow of the
 * other side. He is down: a human down lets the yautja win when no human is left standing (« le yautja gagne aussi si l'humain
 * meurt »), a yautja down lets the humans win when no yautja is left (« l'humain gagne si le yautja est tué »). No trophy, no
 * honour and never a fault: nobody struck him. Refused for a player out of play or unknown. */
export function islesAsymFallV1(match: IslesAsymMatchV1, _rules: IslesRoomModesRulesV1, input: {id: string}): {state: IslesAsymMatchV1; fallen: boolean} {
  const player = match.players.find(p => p.id === input.id);
  if (!player || player.status !== "active") return {state: match, fallen: false};
  return {state: {...match, players: match.players.map(p => p === player ? {...p, health: 0, status: "down" as const} : p)}, fallen: true};
}

/** Lot V: what the end of a match does to the return marks of the local player (kept by his profile). A human who surrendered
 * and was spared to the end (still in play, knife never drawn) gains one mark, up to `returnMarkMax`: he may come back later.
 * A human who comes back with marks and plays a match to its result spends them: won, each pays `returnWinHonor`; lost,
 * they are gone. An abandonment changes nothing; a yautja keeps his marks for a later match as a human. */
export function islesAsymReturnV1(marks: number, me: IslesAsymPlayerV1 | null, outcome: Pick<IslesAsymOutcomeV1, "winner" | "kind">, rules: IslesRoomModesRulesV1):
  {marks: number; bonus: number; spared: boolean} {
  const max = Math.max(0, Math.floor(rules.asymmetric.match.returnMarkMax ?? 0)), per = Math.max(0, rules.asymmetric.match.returnWinHonor ?? 0);
  const held = Number.isFinite(marks) ? Math.max(0, Math.min(max, Math.floor(marks))) : 0;
  if (!me || me.side !== "human" || outcome.kind === "abandon" || max === 0) return {marks: held, bonus: 0, spared: false};
  const spared = me.status === "active" && me.surrendered && me.knife !== "drawn";
  if (spared) return {marks: Math.min(max, held + 1), bonus: 0, spared: true};
  return {marks: 0, bonus: outcome.winner === "human" ? held * per : 0, spared: false};
}

/** What the next eldest does when the eldest leaves during a match: resume from the last snapshot when it is younger than
 * `takeoverSnapSeconds`; else the match is void (no result, no honour). */
export function islesAsymTakeoverV1(rules: IslesRoomModesRulesV1, input: {snapAgeSeconds: number}): "resume" | "void" {
  return Number.isFinite(input.snapAgeSeconds) && input.snapAgeSeconds >= 0 && input.snapAgeSeconds < rules.asymmetric.match.takeoverSnapSeconds ? "resume" : "void";
}

/** A point on the ground of the match (the way out). */
export interface IslesAsymPointV1 { x: number; z: number }
/** What a snapshot says of a match: the hidden knives are told as `none`, the blow times are not sent. */
export interface IslesAsymSnapV1 { time: number; trophies: number; players: IslesAsymPlayerV1[] }

/** The public snapshot of the match the eldest sends. */
export function islesAsymSnapOfV1(match: IslesAsymMatchV1): IslesAsymSnapV1 {
  return {time: match.time, trophies: match.trophies, players: match.players.map(p => ({...p, knife: p.knife === "hidden" ? "none" : p.knife}))};
}

/** The match a client (or the next eldest) rebuilds from a snapshot. */
export function islesAsymMatchOfSnapV1(snap: IslesAsymSnapV1): IslesAsymMatchV1 {
  return {time: snap.time, trophies: snap.trophies, players: snap.players.map(p => ({...p})), hits: {}};
}

/** Angles tried around the drawn one, and shares of the distance, before the way out gives up on finding land. */
const ISLES_ASYM_EXIT_TRIES_V1 = {angles: 24, shares: [1, 0.85, 0.7, 0.55, 0.4]};

/**
 * The way out of a match: `extractionDistance` from where the eldest stood, at an angle drawn from the seed. With `isLand`
 * (ISLES-LOT-Q), it stands on land: the angles around the drawn one are tried in turn (nearest first), then nearer
 * distances; the drawn point is kept only when no land is found at all. Every client draws the same point on the same map.
 */
export function islesAsymExitV1(rules: IslesRoomModesRulesV1, input: {x: number; z: number; seed: number}, isLand?: (x: number, z: number) => boolean): IslesAsymPointV1 {
  const angle = islesAsymRollV1(input.seed, "exit") * Math.PI * 2, d = rules.asymmetric.tools.extractionDistance;
  const at = (a: number, share: number): IslesAsymPointV1 => ({x: input.x + Math.cos(a) * d * share, z: input.z + Math.sin(a) * d * share});
  if (!isLand) return at(angle, 1);
  const step = Math.PI * 2 / ISLES_ASYM_EXIT_TRIES_V1.angles;
  for (const share of ISLES_ASYM_EXIT_TRIES_V1.shares) for (let i = 0; i < ISLES_ASYM_EXIT_TRIES_V1.angles; i++) {
    const offset = Math.ceil(i / 2) * step * (i % 2 ? 1 : -1), point = at(angle + offset, share);
    if (isLand(point.x, point.z)) return point;
  }
  return at(angle, 1);
}

/** Messages of the match the room lets through: at most one per `minIntervalMs` of its type per sender, and the snapshots of
 * a sender in increasing (`match`, `seq`) order only (same pattern as createReverseNetGateV2, not its protocol). */
export function createIslesAsymGateV1(rules: IslesRoomModesRulesV1) {
  const last = new Map<string, number>(), seen = new Map<string, {match: number; seq: number}>();
  return {
    /** True when the message passes; it is then counted. `nowMs`: a clock that only goes forward. */
    allow(message: {type: string; from: string; match: number; seq?: number}, nowMs: number): boolean {
      const key = message.from + "|" + message.type, wait = (rules.asymmetric.match.minIntervalMs as Record<string, number>)[message.type] ?? 0, before = last.get(key);
      if (before !== undefined && nowMs - before < wait) return false;
      if (message.seq !== undefined) {
        const was = seen.get(key);
        if (was && (message.match < was.match || (message.match === was.match && message.seq <= was.seq))) return false;
        seen.set(key, {match: message.match, seq: message.seq});
      }
      last.set(key, nowMs);
      return true;
    },
    /** Forgets a player who left the room. */
    forget(id: string) { for (const map of [last, seen]) for (const key of [...map.keys()]) if (key.startsWith(id + "|")) map.delete(key); },
  };
}

// ---------------------------------------------------------------- messages on the room channel

/** Messages this module adds to the channel of the room (checked by `islesRoomModesParseV1`). */
export type IslesRoomModesMessageV1 =
  /** Eldest: the mode of the room. */
  | {type: "roomMode"; from: string; mode: IslesRoomModeIdV1}
  /** Rivalry: an honour challenge proposed (with its kind), accepted, refused or given up. */
  | {type: "honorChallenge"; from: string; to: string; action: "propose" | "accept" | "refuse" | "withdraw"; kind?: IslesHonorChallengeKindV1}
  /** Asymmetric: a player asks for a role, or leaves its seat (`none`); `marks` (lot V, optional): the return marks he declares. */
  | {type: "asymSeat"; from: string; role: IslesAsymRoleIdV1 | "none"; ready: boolean; marks?: number}
  /** Asymmetric, eldest: the lobby. */
  | {type: "asymLobby"; from: string; lobby: IslesAsymLobbyV1}
  /** Asymmetric, eldest (lot Z): the verified match of the return marks (a UUID) and the seat of its host on the server
   * (islesReturnMarksV1). A client without lot Z ignores it. */
  | {type: "asymVerify"; from: string; verify: string; host: string}
  /** Asymmetric, eldest: the match `match` starts, with its way out and its first snapshot. */
  | {type: "asymStart"; from: string; match: number; exit: IslesAsymPointV1; state: IslesAsymSnapV1}
  /** Asymmetric, eldest: the state of the match, `snapHz` times a second, `seq` increasing. */
  | {type: "asymSnap"; from: string; match: number; seq: number; exit: IslesAsymPointV1; state: IslesAsymSnapV1}
  /** Asymmetric, a player: a blow on `to` (the eldest checks reach, rate, weapon and damage). */
  | {type: "asymHit"; from: string; match: number; to: string; weapon: string; damage: number}
  /** Asymmetric, a human: at the way out. */
  | {type: "asymEscape"; from: string; match: number}
  /** Asymmetric, a human: reveals the yautja `to` with a lamp, a thermal sight or a dog. */
  | {type: "asymReveal"; from: string; match: number; to: string; means: IslesAsymRevealMeansV1}
  /** Asymmetric, a human: lays down his weapon. */
  | {type: "asymSurrender"; from: string; match: number}
  /** Asymmetric, a player (lot V): he died in the world, not under a blow of the match. */
  | {type: "asymFall"; from: string; match: number}
  /** Asymmetric, a surrendered human: draws his hidden knife. */
  | {type: "asymKnife"; from: string; match: number}
  /** Asymmetric, eldest to the human `to` alone: he kept a hidden knife (the other clients ignore it). */
  | {type: "asymSecret"; from: string; match: number; to: string; knife: true}
  /** Asymmetric, eldest: the end of the match and its last state; the lobby follows. */
  | {type: "asymResult"; from: string; match: number; winner: IslesAsymSideV1; kind: IslesAsymOutcomeKindV1; state: IslesAsymSnapV1};

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 64;
const ACTIONS = ["propose", "accept", "refuse", "withdraw"] as const;
const PHASES = ["lobby", "running", "over"] as const;
const STATUSES: readonly IslesAsymStatusV1[] = ["active", "down", "escaped", "disgraced", "left"];
const MEANS: readonly IslesAsymRevealMeansV1[] = ["lamp", "thermal", "dog"];
const ASYM_MATCH_EVENTS = ["asymStart", "asymSnap", "asymHit", "asymEscape", "asymReveal", "asymSurrender", "asymKnife", "asymSecret", "asymResult", "asymFall"] as const;
/** The events of a running asymmetric match (each carries its `match`, 1..100000). */
export const ISLES_ASYM_MATCH_EVENTS_V1: readonly string[] = ASYM_MATCH_EVENTS;
const num = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const matchNumber = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 100000;

/** A point of the ground after checking it. */
function pointOf(value: unknown): IslesAsymPointV1 | null {
  return object(value) && num(value.x, -1e5, 1e5) && num(value.z, -1e5, 1e5) ? {x: value.x, z: value.z} : null;
}

/** A snapshot received after checking every player; a hidden knife is never accepted on the wire. */
function snapOf(value: unknown, rules: IslesRoomModesRulesV1): IslesAsymSnapV1 | null {
  if (!object(value) || !num(value.time, 0, 1e6) || !Number.isInteger(value.trophies) || !num(value.trophies, 0, 64)) return null;
  if (!Array.isArray(value.players) || value.players.length > rules.modes.asymetrique.players[1]) return null;
  const players: IslesAsymPlayerV1[] = [];
  for (const p of value.players) {
    if (!object(p) || !id(p.id) || players.some(item => item.id === p.id) || !has(rules.asymmetric.roles, p.role)) return null;
    const role = rules.asymmetric.roles[p.role];
    if (p.side !== role.side || !num(p.health, 0, role.health) || typeof p.armed !== "boolean" || !STATUSES.includes(p.status as IslesAsymStatusV1)) return null;
    if (!num(p.honor, -1e6, 1e6) || typeof p.surrendered !== "boolean" || (p.knife !== "none" && p.knife !== "drawn") || !num(p.drawnAt, 0, 1e6) || !num(p.revealedUntil, 0, 1e6)) return null;
    const marks = role.side === "human" ? islesAsymMarksOfV1(p.marks, rules) : 0;
    players.push({id: p.id, side: role.side, role: p.role, health: p.health, armed: p.armed, status: p.status as IslesAsymStatusV1, honor: p.honor,
      surrendered: p.surrendered, knife: p.knife, drawnAt: p.drawnAt, revealedUntil: p.revealedUntil, ...(marks ? {marks} : {})});
  }
  return {time: value.time, trophies: value.trophies as number, players};
}

/** A lobby received after checking every field; null when anything is wrong. */
function lobbyOf(value: unknown, rules: IslesRoomModesRulesV1): IslesAsymLobbyV1 | null {
  if (!object(value) || !Number.isInteger(value.protocol) || !PHASES.includes(value.phase as typeof PHASES[number])) return null;
  if (!Number.isInteger(value.match) || (value.match as number) < 0 || (value.match as number) > 100000) return null;
  if (!Array.isArray(value.seats) || value.seats.length > rules.modes.asymetrique.players[1]) return null;
  const seats: IslesAsymSeatV1[] = [];
  for (const seat of value.seats) {
    if (!object(seat) || !id(seat.id) || seats.some(item => item.id === seat.id) || !has(rules.asymmetric.roles, seat.role) || typeof seat.ready !== "boolean") return null;
    if (seat.side !== rules.asymmetric.roles[seat.role].side) return null;
    const side = rules.asymmetric.roles[seat.role].side, marks = side === "human" ? islesAsymMarksOfV1(seat.marks, rules) : 0;
    seats.push({id: seat.id, side, role: seat.role, ready: seat.ready, ...(marks ? {marks} : {}), ...(side === "human" && seat.verified === true ? {verified: true as const} : {})});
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
    const marks = islesAsymMarksOfV1(payload.marks, rules);
    return {type: "asymSeat", from, role: payload.role as IslesAsymRoleIdV1 | "none", ready: payload.ready, ...(marks ? {marks} : {})};
  }
  if (event === "asymVerify") {
    if (Object.keys(payload).some(key => key !== "from" && key !== "verify" && key !== "host")) return null;
    return typeof payload.verify === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.verify) && id(payload.host)
      ? {type: "asymVerify", from, verify: payload.verify, host: payload.host} : null;
  }
  if (event === "asymLobby") { const lobby = lobbyOf(payload.lobby, rules); return lobby ? {type: "asymLobby", from, lobby} : null; }
  if (!ASYM_MATCH_EVENTS.includes(event as typeof ASYM_MATCH_EVENTS[number]) || !matchNumber(payload.match)) return null;
  const match = payload.match;
  if (event === "asymStart" || event === "asymSnap") {
    const exit = pointOf(payload.exit), state = snapOf(payload.state, rules);
    if (!exit || !state) return null;
    if (event === "asymStart") return {type: "asymStart", from, match, exit, state};
    return Number.isInteger(payload.seq) && num(payload.seq, 0, 1e9) ? {type: "asymSnap", from, match, seq: payload.seq, exit, state} : null;
  }
  if (event === "asymHit") {
    if (!id(payload.to) || payload.to === from || !has(rules.asymmetric.tools.weapons, payload.weapon) || !num(payload.damage, 0, rules.asymmetric.maxDamage) || payload.damage <= 0) return null;
    return {type: "asymHit", from, match, to: payload.to, weapon: payload.weapon, damage: payload.damage};
  }
  if (event === "asymReveal") {
    return id(payload.to) && payload.to !== from && MEANS.includes(payload.means as IslesAsymRevealMeansV1) ? {type: "asymReveal", from, match, to: payload.to, means: payload.means as IslesAsymRevealMeansV1} : null;
  }
  if (event === "asymSecret") return id(payload.to) && payload.to !== from && payload.knife === true ? {type: "asymSecret", from, match, to: payload.to, knife: true} : null;
  if (event === "asymResult") {
    const state = snapOf(payload.state, rules);
    if (!state || (payload.winner !== "yautja" && payload.winner !== "human") || !has(OUTCOME_TEXT, payload.kind)) return null;
    return {type: "asymResult", from, match, winner: payload.winner, kind: payload.kind, state};
  }
  return {type: event as "asymEscape" | "asymSurrender" | "asymKnife" | "asymFall", from, match};
}
