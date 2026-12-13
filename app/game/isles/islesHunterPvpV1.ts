/** The Isles V1 · blows between hunters of a room (app/game/data/islesHunterPvpV1.json).
 * The rule of the archipelago (MODE_THE_ISLES_20261121.md, section 13.1; ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md, section 7):
 * hunters do not fight each other on the common ground, except
 *  - in a sanctioned duel, asked and accepted by the two of them;
 *  - against a Bad Blood of the Isles, whom every hunter of the clan may bring down (he may strike back those who struck him);
 *  - when the room has opened friendly fire, a setting the eldest of the room holds.
 * Honour follows BIBLE_DE_CAMPAGNE.md, « Honneur, Bad Blood et Enforcer »: killing a Yautja outside a sanctioned duel or the
 * hunt of a Bad Blood is a fault (`friendlyFire.killFault`, to be given to islesHunterBadBloodStatusV1).
 * There is no server authority (ISLES_MULTIJOUEUR_20261129.md, section 4): each client resolves the blows it receives with
 * this same pure function, and the target's own result is the one that counts for its health.
 * Pure and deterministic: the time is given by the caller. */

/** The data file. */
export interface IslesHunterPvpRulesV1 {
  settings: {friendlyFire: boolean};
  friendlyFire: {damageFactor: number; killFault: string | null};
  badBloodHunt: {damageFactor: number; engageSeconds: number};
  duel: {challengeSeconds: number; startMeters: number; leashMeters: number; limitSeconds: number; damageFactor: number; winnerHonor: number; cooldownSeconds: number};
  protection: {respawnSeconds: number};
  hit: {maxDamage: number; minIntervalSeconds: number; weapons: string[]};
}

/** What the room allows between hunters of the clan. */
export interface IslesHunterRoomCombatV1 { friendlyFire: boolean }

/** A duel: asked by `a` of `b`, then fought. */
export interface IslesHunterDuelV1 { a: string; b: string; phase: "challenged" | "fighting"; sinceSeconds: number }

export interface IslesHunterPvpStateV1 {
  duels: IslesHunterDuelV1[];
  /** `attacker|target` → game second until which the target may strike that attacker back. */
  engaged: Record<string, number>;
  /** Hunter → second until which no blow reaches him (he has just come back). */
  protectedUntil: Record<string, number>;
  /** Hunter → second from which he may duel again. */
  duelReadyAt: Record<string, number>;
  /** Attacker → second of his last blow that passed. */
  lastHitAt: Record<string, number>;
}

/** A hunter in a blow: `sanctuary` is true at a lair, at the altar or aboard a ship. */
export interface IslesHunterPvpPartyV1 { id: string; badBlood: boolean; sanctuary: boolean; health: number }

/** Why a blow passed, or did not. */
export type IslesHunterHitReasonV1 = "duel" | "bad-blood-hunt" | "retaliation" | "friendly-fire"
  | "invalid" | "rate" | "sanctuary" | "protected" | "duel-closed" | "not-engaged" | "common-ground";

/** The outcome of one blow. `damage` is what the target loses (0 when refused). */
export interface IslesHunterHitResultV1 {
  state: IslesHunterPvpStateV1; damage: number; reason: IslesHunterHitReasonV1; killed: boolean;
  /** Fault to write to the attacker (a kind of islesHunterBadBloodStatusV1), or null. */
  fault: string | null;
  /** The target was a Bad Blood felled by a hunter of the clan: the bounty may be due. */
  bounty: boolean;
  /** Honour the attacker wins (a duel won). */
  honor: number;
}

export type IslesHunterPvpEventV1 =
  | {type: "duel-expired"; a: string; b: string}
  | {type: "duel-broken"; a: string; b: string; why: "leash" | "limit" | "left"};

/** Messages of the channel this module adds (see `islesHunterPvpParseV1`). */
export type IslesHunterPvpMessageV1 =
  | {type: "hunterHit"; from: string; to: string; damage: number; weapon: string}
  | {type: "duel"; from: string; to: string; action: "challenge" | "accept" | "refuse" | "yield"}
  | {type: "roomCombat"; from: string; friendlyFire: boolean}
  | {type: "standing"; from: string; badBlood: boolean};

const key = (attacker: string, target: string) => attacker + "|" + target;
const duelOf = (state: IslesHunterPvpStateV1, id: string) => state.duels.find(duel => duel.a === id || duel.b === id);
const between = (duel: IslesHunterDuelV1, x: string, y: string) => (duel.a === x && duel.b === y) || (duel.a === y && duel.b === x);
const without = (state: IslesHunterPvpStateV1, duel: IslesHunterDuelV1) => state.duels.filter(item => item !== duel);

/** A room where nobody has struck anybody. */
export function createIslesHunterPvpV1(): IslesHunterPvpStateV1 {
  return {duels: [], engaged: {}, protectedUntil: {}, duelReadyAt: {}, lastHitAt: {}};
}

/** The combat setting of a room from any stored or received value; anything else gives the default of the data. */
export function normalizeIslesHunterRoomCombatV1(raw: unknown, rules: IslesHunterPvpRulesV1): IslesHunterRoomCombatV1 {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>).friendlyFire : undefined;
  return {friendlyFire: typeof value === "boolean" ? value : rules.settings.friendlyFire};
}

/** Only the eldest of the room (the first entered, who already gives the hour) may change its combat setting. */
export function setIslesHunterRoomCombatV1(current: IslesHunterRoomCombatV1, change: {from: string; eldest: string | null; friendlyFire: boolean}): IslesHunterRoomCombatV1 {
  return change.eldest !== null && change.from === change.eldest ? {friendlyFire: change.friendlyFire} : current;
}

/** What the room says of its rule, for the menu and the chat line. */
export function islesHunterRoomCombatLabelV1(settings: IslesHunterRoomCombatV1): string {
  return settings.friendlyFire ? "Tir ami ouvert : les lames et le plasma touchent les autres chasseurs. Tuer un chasseur hors duel reste une faute."
    : "Terrain commun : les chasseurs ne se blessent pas, sauf en duel et contre un Bad Blood.";
}

/** A hunter has just come back at a lair: no blow reaches him for `respawnSeconds`. */
export function noteIslesHunterRespawnV1(state: IslesHunterPvpStateV1, rules: IslesHunterPvpRulesV1, id: string, timeSeconds: number): IslesHunterPvpStateV1 {
  return {...state, protectedUntil: {...state.protectedUntil, [id]: timeSeconds + rules.protection.respawnSeconds}};
}

/** `from` asks `to` for a duel. Refused when it is himself, when either is a Bad Blood (the clan sanctions no duel with an
 * exile: he is hunted), already asked or fighting, too far, or still resting from a duel. */
export function challengeIslesHunterDuelV1(state: IslesHunterPvpStateV1, rules: IslesHunterPvpRulesV1,
  input: {from: string; to: string; fromBadBlood: boolean; toBadBlood: boolean; distance: number; timeSeconds: number}): {state: IslesHunterPvpStateV1; accepted: boolean; message: string} {
  const refuse = (message: string) => ({state, accepted: false, message});
  if (!input.from || !input.to || input.from === input.to) return refuse("Il faut un autre chasseur pour un duel.");
  if (input.fromBadBlood || input.toBadBlood) return refuse("Le clan ne sanctionne aucun duel avec un Bad Blood.");
  if (duelOf(state, input.from) || duelOf(state, input.to)) return refuse("Un duel est déjà demandé ou en cours.");
  if (!(input.distance <= rules.duel.startMeters)) return refuse("Approche-toi : le défi se lance à " + rules.duel.startMeters + " m au plus.");
  if (input.timeSeconds < Math.max(state.duelReadyAt[input.from] ?? 0, state.duelReadyAt[input.to] ?? 0)) return refuse("Trop tôt après le dernier duel.");
  return {state: {...state, duels: [...state.duels, {a: input.from, b: input.to, phase: "challenged", sinceSeconds: input.timeSeconds}]}, accepted: true,
    message: "Défi lancé. L’autre chasseur a " + rules.duel.challengeSeconds + " s pour répondre."};
}

/** `from` answers the challenge `to` sent him. Accepting starts the duel (still within `startMeters`); refusing removes it,
 * without shame nor cost. */
export function answerIslesHunterDuelV1(state: IslesHunterPvpStateV1, rules: IslesHunterPvpRulesV1,
  input: {from: string; to: string; accept: boolean; distance: number; timeSeconds: number}): {state: IslesHunterPvpStateV1; started: boolean} {
  const duel = state.duels.find(item => item.phase === "challenged" && item.a === input.to && item.b === input.from);
  if (!duel) return {state, started: false};
  const expired = input.timeSeconds > duel.sinceSeconds + rules.duel.challengeSeconds;
  if (!input.accept || expired || !(input.distance <= rules.duel.startMeters)) return {state: {...state, duels: without(state, duel)}, started: false};
  return {state: {...state, duels: state.duels.map(item => item === duel ? {...duel, phase: "fighting" as const, sinceSeconds: input.timeSeconds} : item)}, started: true};
}

/** Ends a fought duel: both rest `cooldownSeconds`. */
function closeDuel(state: IslesHunterPvpStateV1, rules: IslesHunterPvpRulesV1, duel: IslesHunterDuelV1, timeSeconds: number): IslesHunterPvpStateV1 {
  const ready = timeSeconds + rules.duel.cooldownSeconds;
  return {...state, duels: without(state, duel), duelReadyAt: {...state.duelReadyAt, [duel.a]: ready, [duel.b]: ready}};
}

/** A duellist kneels: the duel is over, the other wins its honour and may not strike him any more. */
export function yieldIslesHunterDuelV1(state: IslesHunterPvpStateV1, rules: IslesHunterPvpRulesV1, input: {id: string; timeSeconds: number}):
  {state: IslesHunterPvpStateV1; winner: string | null; honor: number} {
  const duel = state.duels.find(item => item.phase === "fighting" && (item.a === input.id || item.b === input.id));
  if (!duel) return {state, winner: null, honor: 0};
  return {state: closeDuel(state, rules, duel, input.timeSeconds), winner: duel.a === input.id ? duel.b : duel.a, honor: rules.duel.winnerHonor};
}

/** Advances the room: challenges left unanswered expire; a duel is broken, without winner, when the two are further apart than
 * `leashMeters`, when it lasts longer than `limitSeconds`, or when one of them has left the room. Old marks are forgotten.
 * `present`: ids in the room; `positions`: where each stands (a missing one is not measured). */
export function stepIslesHunterPvpV1(state: IslesHunterPvpStateV1, rules: IslesHunterPvpRulesV1,
  input: {timeSeconds: number; present: readonly string[]; positions: Record<string, {x: number; z: number}>}): {state: IslesHunterPvpStateV1; events: IslesHunterPvpEventV1[]} {
  const events: IslesHunterPvpEventV1[] = [], now = input.timeSeconds;
  let next = state;
  for (const duel of state.duels) {
    const gone = !input.present.includes(duel.a) || !input.present.includes(duel.b);
    if (duel.phase === "challenged") {
      if (gone || now > duel.sinceSeconds + rules.duel.challengeSeconds) { next = {...next, duels: without(next, duel)}; events.push({type: "duel-expired", a: duel.a, b: duel.b}); }
      continue;
    }
    const a = input.positions[duel.a], b = input.positions[duel.b];
    const why = gone ? "left" : now > duel.sinceSeconds + rules.duel.limitSeconds ? "limit" : a && b && Math.hypot(a.x - b.x, a.z - b.z) > rules.duel.leashMeters ? "leash" : null;
    if (why) { next = closeDuel(next, rules, duel, now); events.push({type: "duel-broken", a: duel.a, b: duel.b, why}); }
  }
  const live = (marks: Record<string, number>) => Object.fromEntries(Object.entries(marks).filter(([, until]) => until > now));
  const engaged = live(next.engaged), protectedUntil = live(next.protectedUntil), duelReadyAt = live(next.duelReadyAt);
  if (Object.keys(engaged).length !== Object.keys(next.engaged).length || Object.keys(protectedUntil).length !== Object.keys(next.protectedUntil).length
    || Object.keys(duelReadyAt).length !== Object.keys(next.duelReadyAt).length) next = {...next, engaged, protectedUntil, duelReadyAt};
  return {state: next, events};
}

/** Resolves one blow of a hunter on another. In order: a wrong blow, a blow too soon after the last, a sanctuary and a hunter
 * just come back let nothing pass; a duel passes whole between its two hunters and is closed to all others; a hunter of the
 * clan strikes a Bad Blood freely; a Bad Blood strikes back those who struck him; otherwise the room's friendly fire decides. */
export function resolveIslesHunterHitV1(state: IslesHunterPvpStateV1, rules: IslesHunterPvpRulesV1, settings: IslesHunterRoomCombatV1,
  hit: {attacker: IslesHunterPvpPartyV1; target: IslesHunterPvpPartyV1; damage: number; timeSeconds: number}): IslesHunterHitResultV1 {
  const {attacker, target, timeSeconds: now} = hit;
  const refuse = (reason: IslesHunterHitReasonV1): IslesHunterHitResultV1 => ({state, damage: 0, reason, killed: false, fault: null, bounty: false, honor: 0});
  if (!attacker.id || !target.id || attacker.id === target.id || !Number.isFinite(hit.damage) || hit.damage <= 0 || !(target.health > 0) || !(attacker.health > 0)) return refuse("invalid");
  if (now - (state.lastHitAt[attacker.id] ?? -Infinity) < rules.hit.minIntervalSeconds) return refuse("rate");
  if (attacker.sanctuary || target.sanctuary) return refuse("sanctuary");
  if ((state.protectedUntil[target.id] ?? 0) > now) return refuse("protected");
  const raw = Math.min(rules.hit.maxDamage, hit.damage);
  const duel = duelOf(state, attacker.id), targetDuel = duelOf(state, target.id);
  const fighting = duel && duel.phase === "fighting" && between(duel, attacker.id, target.id) ? duel : null;
  let reason: IslesHunterHitReasonV1, factor: number;
  if (fighting) { reason = "duel"; factor = rules.duel.damageFactor; }
  else if (duel?.phase === "fighting" || targetDuel?.phase === "fighting") return refuse("duel-closed");
  else if (target.badBlood && !attacker.badBlood) { reason = "bad-blood-hunt"; factor = rules.badBloodHunt.damageFactor; }
  else if (attacker.badBlood && !target.badBlood && (state.engaged[key(target.id, attacker.id)] ?? 0) > now) { reason = "retaliation"; factor = rules.badBloodHunt.damageFactor; }
  else if (settings.friendlyFire) { reason = "friendly-fire"; factor = rules.friendlyFire.damageFactor; }
  else return refuse(attacker.badBlood && !target.badBlood ? "not-engaged" : "common-ground");
  const damage = Math.min(target.health, raw * factor);
  if (!(damage > 0)) return refuse("invalid");
  const killed = damage >= target.health;
  let next: IslesHunterPvpStateV1 = {...state, lastHitAt: {...state.lastHitAt, [attacker.id]: now}};
  // The one who strikes a Bad Blood has engaged him: he may be struck back for a while.
  if (reason === "bad-blood-hunt") next = {...next, engaged: {...next.engaged, [key(attacker.id, target.id)]: now + rules.badBloodHunt.engageSeconds}};
  if (killed && fighting) next = closeDuel(next, rules, fighting, now);
  return {state: next, damage, reason, killed,
    fault: killed && reason === "friendly-fire" && !target.badBlood ? rules.friendlyFire.killFault : null,
    bounty: killed && reason === "bad-blood-hunt", honor: killed && fighting ? rules.duel.winnerHonor : 0};
}

/** A message of the channel (`hunterHit`, `duel`, `roomCombat`, `standing`) after checking its type, its numbers and the length
 * of its texts; null when anything is wrong or when the event is not one of this module. */
export function islesHunterPvpParseV1(event: unknown, payload: unknown, rules: IslesHunterPvpRulesV1): IslesHunterPvpMessageV1 | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const p = payload as Record<string, unknown>;
  const id = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 64;
  if (!id(p.from)) return null;
  if (event === "hunterHit") {
    if (!id(p.to) || p.to === p.from || typeof p.damage !== "number" || !Number.isFinite(p.damage) || p.damage <= 0 || p.damage > rules.hit.maxDamage) return null;
    if (typeof p.weapon !== "string" || !rules.hit.weapons.includes(p.weapon)) return null;
    return {type: "hunterHit", from: p.from, to: p.to, damage: p.damage, weapon: p.weapon};
  }
  if (event === "duel") {
    if (!id(p.to) || p.to === p.from) return null;
    if (p.action !== "challenge" && p.action !== "accept" && p.action !== "refuse" && p.action !== "yield") return null;
    return {type: "duel", from: p.from, to: p.to, action: p.action};
  }
  if (event === "roomCombat") return typeof p.friendlyFire === "boolean" ? {type: "roomCombat", from: p.from, friendlyFire: p.friendlyFire} : null;
  if (event === "standing") return typeof p.badBlood === "boolean" ? {type: "standing", from: p.from, badBlood: p.badBlood} : null;
  return null;
}
