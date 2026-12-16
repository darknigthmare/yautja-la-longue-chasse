/** The Isles V1 · IA2 « filmer et partager » (after lot F; data: app/game/data/islesRumeursV1.json).
 * - An adult civilian whose lot F reaction films (`films` in the `reactions` of islesResidentsV1.json) and who sees the hunter
 *   holds its phone on it; once the video is a proof (islesResidentFilmIsEvidenceV1: held `evidenceSeconds`, then kept
 *   `uploadSeconds`), it feeds the rumour of the island where it was filmed. A filmer killed before the upload shares nothing;
 *   one who walked out of reach still does. Each person shares at most one video.
 * - The rumour of an island has a strength (at most `rumor.max`) that falls by `rumor.decayPerDay` per game day, and a focus:
 *   the place of the last video. Its tier draws visitors there while the hunter is near: curious people and journalists
 *   (unarmed, so forbidden prey) and bounty hunters (armed, worthy prey).
 * - Children never film, are never visitors and are never drawn toward the danger: the filmer must be an unarmed adult, and a
 *   visitor type is refused when its base is a child, a minor or a dog.
 * - The hunter knows nothing of human networks: the Bio-mask only picks up that the transmissions of the island thicken.
 * Pure and deterministic (seeded hashes, no Math.random); the rumours are plain data, kept in the profile (`rumeursV1` of
 * islesSaveV1, without the films under way). */
import rumeursJson from "../data/islesRumeursV1.json";
import type {IslesPeopleTypeV1} from "./islesPeopleV1";
import {islesResidentFilmIsEvidenceV1, type IslesResidentsReactionRulesV1} from "./islesResidentsReactionsV1";
import {islesResidentsTextHashV1, islesResidentsUnitV1} from "./islesResidentsScheduleV1";

/** The three kinds of visitors a rumour draws. */
export type IslesRumeurVisitorKindV1 = "curieux" | "journaliste" | "chasseur-de-primes";

/** A tier of the rumour: from which strength, the word the Bio-mask uses, and the visitors it draws (rate per game hour, cap). */
export interface IslesRumeurTierV1 { id: string; from: number; force: string; visitors: Partial<Record<IslesRumeurVisitorKindV1, {perHour: number; max: number}>> }

/** One kind of visitor: made from the people type `base`. `videoFactor` weighs the videos it films; `health` and `honor`
 * only apply to an armed kind. */
export interface IslesRumeurVisitorRuleV1 { label: string; base: string; armed: boolean; videoFactor?: number; health?: number; honor?: number }

/** The data file (app/game/data/islesRumeursV1.json). */
export interface IslesRumeursDataV1 {
  rumor: {max: number; gainPerVideo: number; decayPerDay: number; forgetBelow: number; maxFilming: number; maxSent: number};
  tiers: IslesRumeurTierV1[];
  visitors: {arriveMeters: number; spawnMeters: [number, number]; minHunterMeters: number; kinds: Record<IslesRumeurVisitorKindV1, IslesRumeurVisitorRuleV1>};
  hint: {text: string};
}

export const ISLES_RUMEURS_V1 = rumeursJson as unknown as IslesRumeursDataV1;

/** The rumour of one island: its strength at the game minute `minute`, the minute of its last video, how many videos fed it,
 * its focus (zone and point of the last video), how many visitors it sent and the minute of the last one of each kind. */
export interface IslesIslandRumeurV1 {
  strength: number; minute: number; videoMinute: number; videos: number;
  zoneId: string; x: number; z: number; sent: number; last: Partial<Record<IslesRumeurVisitorKindV1, number>>;
}

/** A film under way: seconds held on the hunter, seconds kept since it became a proof, where it was filmed, its weight. */
export interface IslesRumeurFilmV1 { filmed: number; kept: number; islandId: string; zoneId: string; x: number; z: number; factor: number }

/** Everything the module remembers. `filming` and `sent` (the people who already shared) are not saved. */
export interface IslesRumeursStateV1 { islands: Record<string, IslesIslandRumeurV1>; filming: Record<string, IslesRumeurFilmV1>; sent: string[] }

/** What the profile keeps: the rumours of the islands only. */
export interface IslesRumeursSaveV1 { islands: Record<string, IslesIslandRumeurV1> }

/** No rumour yet. */
export function createIslesRumeursV1(): IslesRumeursStateV1 { return {islands: {}, filming: {}, sent: []}; }

const VISITOR_PREFIX = "rumeur-";

/** People type of a kind of visitor (`rumeur-<kind>`), added to the people rules by islesRumeursPeopleRulesV1. */
export function islesRumeurTypeV1(kind: IslesRumeurVisitorKindV1): string { return VISITOR_PREFIX + kind; }

/** The kind of visitor a people type is, or null. */
export function islesRumeurKindOfTypeV1(type: string): IslesRumeurVisitorKindV1 | null {
  if (!type.startsWith(VISITOR_PREFIX)) return null;
  const kind = type.slice(VISITOR_PREFIX.length);
  return kind === "curieux" || kind === "journaliste" || kind === "chasseur-de-primes" ? kind : null;
}

/** The people rules with one type per kind of visitor, made from its base type. An unarmed visitor keeps no weapon, no
 * honour and no provocation (a civilian the code protects); an armed one needs an armed base. A base that is a child, a
 * minor or a dog, or that does not exist, gives no type. Pure: the rules given are not modified. */
export function islesRumeursPeopleRulesV1<T extends {types: Record<string, IslesPeopleTypeV1>}>(people: T, data: IslesRumeursDataV1): T {
  const types = {...people.types};
  for (const [kind, rule] of Object.entries(data.visitors.kinds) as [IslesRumeurVisitorKindV1, IslesRumeurVisitorRuleV1][]) {
    const base = people.types[rule.base];
    if (!base || base.child || base.minor || base.dog || (rule.armed && !base.armed)) continue;
    const model = base.model ?? rule.base;
    if (rule.armed) {
      types[islesRumeurTypeV1(kind)] = {...base, label: rule.label, model, health: rule.health ?? base.health, honor: rule.honor ?? base.honor, child: false, minor: false};
    } else {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const {damage, range, fireSeconds, accuracy, honor, provoked, melee, calls, ...calm} = base;
      types[islesRumeurTypeV1(kind)] = {...calm, label: rule.label, model, armed: false, child: false, minor: false};
    }
  }
  return {...people, types};
}

/** The strength of the rumour of an island at a game minute: what was stored, less `decayPerDay` per game day since. */
export function islesRumeurStrengthV1(state: Pick<IslesRumeursStateV1, "islands">, data: IslesRumeursDataV1, islandId: string, minute: number): number {
  const island = state.islands[islandId];
  if (!island) return 0;
  return Math.max(0, island.strength - Math.max(0, minute - island.minute) / 1440 * data.rumor.decayPerDay);
}

/** The tier of a strength: the highest whose `from` is reached. */
export function islesRumeurTierV1(data: IslesRumeursDataV1, strength: number): IslesRumeurTierV1 {
  let tier = data.tiers[0];
  for (const item of data.tiers) if (strength >= item.from && item.from >= tier.from) tier = item;
  return tier;
}

/** One person as the step reads it (a person of islesPeopleV1 fits as it is). */
export interface IslesRumeurPersonV1 { id: string; type: string; x: number; z: number; dead: boolean; armed: boolean; seeing: boolean; civilMode?: string; civilReaction?: string }

/** What a step tells: a video was shared (`gain` added to the rumour, `strength` after it). */
export interface IslesRumeurEventV1 { type: "video"; by: string; islandId: string; zoneId: string; gain: number; strength: number }

/** A step of the rumours. `people`: the people near the hunter; `types`: the people types (with the visitors); `placeAt`: the
 * island and zone of a point; `minute`: the game minute. Films go on, proofs are shared, faded rumours are forgotten. Pure. */
export function stepIslesRumeursV1(state: IslesRumeursStateV1, data: IslesRumeursDataV1, residents: Pick<IslesResidentsReactionRulesV1, "reactions">,
  input: {dt: number; minute: number; people: readonly IslesRumeurPersonV1[]; types: Record<string, Pick<IslesPeopleTypeV1, "armed" | "minor" | "child" | "dog"> | undefined>;
    placeAt(x: number, z: number): {islandId: string; zoneId: string} | null}): {state: IslesRumeursStateV1; events: IslesRumeurEventV1[]} {
  const filming: Record<string, IslesRumeurFilmV1> = {}, events: IslesRumeurEventV1[] = [];
  let islands = state.islands, sent = state.sent;
  const byId = new Map(input.people.map(person => [person.id, person]));
  const films = (person: IslesRumeurPersonV1) => {
    const type = input.types[person.type];
    // Only an unarmed adult civilian films: never a child, a minor, a dog or anyone armed.
    if (!type || type.child || type.minor || type.dog || type.armed || person.armed || person.dead) return false;
    return person.civilMode === "alerter" && !!person.civilReaction && !!residents.reactions.kinds[person.civilReaction]?.films && person.seeing;
  };
  const proofAt = residents.reactions.filming.evidenceSeconds;
  // Films under way: held on, kept, shared or lost.
  for (const [id, film] of Object.entries(state.filming)) {
    const person = byId.get(id);
    if (person?.dead) continue;
    if (film.filmed < proofAt) {
      if (!person || !films(person)) continue;
      filming[id] = {...film, filmed: film.filmed + input.dt};
      continue;
    }
    // A proof: the phone is kept, whatever the person does now and wherever it went.
    const next = {...film, kept: film.kept + input.dt};
    // The rule of a proof is the one of the residents (it reads `reactions.filming` only).
    if (!islesResidentFilmIsEvidenceV1(residents as IslesResidentsReactionRulesV1, next.filmed, next.kept)) { filming[id] = next; continue; }
    const before = islesRumeurStrengthV1({islands}, data, film.islandId, input.minute), gain = data.rumor.gainPerVideo * film.factor;
    const strength = Math.min(data.rumor.max, before + gain), old = islands[film.islandId];
    islands = {...islands, [film.islandId]: {strength, minute: input.minute, videoMinute: input.minute, videos: (old?.videos ?? 0) + 1,
      zoneId: film.zoneId, x: film.x, z: film.z, sent: old?.sent ?? 0, last: {...old?.last}}};
    sent = [...sent, id].slice(-data.rumor.maxSent);
    events.push({type: "video", by: id, islandId: film.islandId, zoneId: film.zoneId, gain: strength - before, strength});
  }
  // New films.
  for (const person of input.people) {
    if (filming[person.id] || state.filming[person.id] || sent.includes(person.id) || !films(person)) continue;
    if (Object.keys(filming).length >= data.rumor.maxFilming) break;
    const place = input.placeAt(person.x, person.z);
    if (!place) continue;
    const kind = islesRumeurKindOfTypeV1(person.type), factor = kind ? data.visitors.kinds[kind]?.videoFactor ?? 1 : 1;
    filming[person.id] = {filmed: input.dt, kept: 0, islandId: place.islandId, zoneId: place.zoneId, x: person.x, z: person.z, factor};
  }
  // Rumours that faded away are forgotten.
  const gone = Object.keys(islands).filter(id => islesRumeurStrengthV1({islands}, data, id, input.minute) < data.rumor.forgetBelow);
  if (gone.length) { islands = {...islands}; for (const id of gone) delete islands[id]; }
  return {state: {islands, filming, sent}, events};
}

/** A visitor to place (islesPeopleSpawnNamedV1 of islesPeopleV1 takes it as it is). */
export interface IslesRumeurSpawnV1 { id: string; type: string; kind: IslesRumeurVisitorKindV1; x: number; z: number }

/** The visitors the rumour of an island sends now: none unless the hunter stands within `arriveMeters` of its focus; at most
 * one of each kind of the tier per call, one every `60 / perHour` game minutes after the last video or the last of its kind,
 * while fewer than `max` of that kind are `present`. Each appears around the focus, between `spawnMeters`, on the far side
 * from the hunter when the drawn side is too close to it. Deterministic (the seed, the island and the count sent). */
export function islesRumeurVisitorsDueV1(state: IslesRumeursStateV1, data: IslesRumeursDataV1,
  input: {islandId: string; minute: number; hunter: {x: number; z: number}; present: Partial<Record<IslesRumeurVisitorKindV1, number>>; seed: number}):
  {state: IslesRumeursStateV1; spawns: IslesRumeurSpawnV1[]} {
  const island = state.islands[input.islandId];
  if (!island) return {state, spawns: []};
  const v = data.visitors, tier = islesRumeurTierV1(data, islesRumeurStrengthV1(state, data, input.islandId, input.minute));
  if (Math.hypot(input.hunter.x - island.x, input.hunter.z - island.z) > v.arriveMeters) return {state, spawns: []};
  const spawns: IslesRumeurSpawnV1[] = [], last = {...island.last};
  let sent = island.sent;
  for (const kind of Object.keys(v.kinds) as IslesRumeurVisitorKindV1[]) {
    const rule = tier.visitors[kind];
    if (!rule || !(rule.perHour > 0) || (input.present[kind] ?? 0) >= rule.max) continue;
    if (input.minute - (last[kind] ?? island.videoMinute) < 60 / rule.perHour) continue;
    const salt = islesResidentsTextHashV1(input.islandId + ":" + sent), angle = islesResidentsUnitV1(input.seed, salt) * Math.PI * 2;
    const far = v.spawnMeters[0] + (v.spawnMeters[1] - v.spawnMeters[0]) * islesResidentsUnitV1(input.seed, salt + 1);
    let x = island.x + Math.cos(angle) * far, z = island.z + Math.sin(angle) * far;
    if (Math.hypot(x - input.hunter.x, z - input.hunter.z) < v.minHunterMeters) {
      // The other side of the focus, as far out as allowed.
      x = island.x - Math.cos(angle) * v.spawnMeters[1]; z = island.z - Math.sin(angle) * v.spawnMeters[1];
      if (Math.hypot(x - input.hunter.x, z - input.hunter.z) < v.minHunterMeters) continue;
    }
    spawns.push({id: "rumeur:" + input.islandId + ":" + kind + ":" + sent, type: islesRumeurTypeV1(kind), kind, x, z});
    last[kind] = input.minute; sent++;
  }
  if (!spawns.length) return {state, spawns};
  return {state: {...state, islands: {...state.islands, [input.islandId]: {...island, sent, last}}}, spawns};
}

/** The discreet line of the Bio-mask, or null when the island is silent: « Bio-masque · signal capté sur Verdant : … ». */
export function islesRumeurSignalTextV1(state: Pick<IslesRumeursStateV1, "islands">, data: IslesRumeursDataV1, islandId: string, islandName: string, minute: number): string | null {
  const tier = islesRumeurTierV1(data, islesRumeurStrengthV1(state, data, islandId, minute));
  if (tier.id === data.tiers[0].id || !tier.force) return null;
  return data.hint.text.split("{ile}").join(islandName).split("{force}").join(tier.force);
}

/** What the profile keeps (the rumours of the islands, as plain data). */
export function islesRumeursSaveV1(state: IslesRumeursStateV1): IslesRumeursSaveV1 {
  return {islands: JSON.parse(JSON.stringify(state.islands)) as Record<string, IslesIslandRumeurV1>};
}

/** The state a saved profile starts from. */
export function islesRumeursFromSaveV1(saved: IslesRumeursSaveV1 | null | undefined): IslesRumeursStateV1 {
  return {...createIslesRumeursV1(), islands: saved ? {...saved.islands} : {}};
}

/** Reads a stored value; anything invalid is dropped, an absent or empty one gives null (older profiles stay valid). */
export function migrateIslesRumeursV1(raw: unknown): IslesRumeursSaveV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const islands = (raw as {islands?: unknown}).islands;
  if (!islands || typeof islands !== "object" || Array.isArray(islands)) return null;
  const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
  const kept: Record<string, IslesIslandRumeurV1> = {};
  for (const [id, entry] of Object.entries(islands as Record<string, unknown>).slice(0, 64)) {
    if (id.length > 40 || !entry || typeof entry !== "object") continue;
    const r = entry as Record<string, unknown>;
    if (!finite(r.strength) || r.strength <= 0 || !finite(r.minute) || !finite(r.x) || !finite(r.z) || typeof r.zoneId !== "string" || r.zoneId.length > 40) continue;
    const last: Partial<Record<IslesRumeurVisitorKindV1, number>> = {};
    if (r.last && typeof r.last === "object") for (const [kind, at] of Object.entries(r.last as Record<string, unknown>)) {
      const known = islesRumeurKindOfTypeV1(VISITOR_PREFIX + kind);
      if (known && finite(at)) last[known] = at;
    }
    kept[id] = {strength: Math.min(1000, r.strength), minute: r.minute, videoMinute: finite(r.videoMinute) ? r.videoMinute : r.minute,
      videos: finite(r.videos) ? Math.max(0, Math.floor(r.videos)) : 1, zoneId: r.zoneId, x: r.x, z: r.z,
      sent: finite(r.sent) ? Math.max(0, Math.floor(r.sent)) : 0, last};
  }
  return Object.keys(kept).length ? {islands: kept} : null;
}
