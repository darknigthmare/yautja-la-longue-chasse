/** The Isles V1 · lot F: the four reactions of the adult civilians and the memory of the zones
 * (owner decisions of 15 December 2026, IA2 and IA3; data: app/game/data/islesCivilsMemoireV1.json).
 * - IA2: an adult civilian who perceives something (a body, a plasma shot, the shimmer of a cloak, the hunter in the open, a cry)
 *   flees, hides, alerts the authorities or freezes in panic. The pick reuses the reactions of the residents
 *   (islesResidentReactionV1: character of the trade, stimulus, distance, night, a child nearby) and folds them into these four
 *   modes; it is seeded by the person and the count of its reactions, so the same person reacts the same way to the same event.
 *   A child never picks a mode: it is never a target and never hurt; an adult who flees or hides takes the children near it along.
 * - IA3: every zone keeps a tension made of the incidents that took place there (reports, panic, shots, deaths, a frightened child).
 *   It falls linearly over `memory.decayDays` game days. Its tier reinforces the patrols, makes the civilians quicker to call and
 *   the alert slower to fall, and keeps people indoors (fewer by day, far fewer by night).
 * Pure and deterministic; the memory is plain data, kept in the profile (`civilsMemoireV1` of islesSaveV1). */
import civilsJson from "../data/islesCivilsMemoireV1.json";
import {islesResidentReactionV1, type IslesResidentsReactionRulesV1} from "./islesResidentsReactionsV1";
import {islesResidentsTextHashV1, islesResidentsUnitV1} from "./islesResidentsScheduleV1";

/** The four reactions of an adult civilian. */
export type IslesCivilModeV1 = "fuir" | "se-cacher" | "alerter" | "figer";
export const ISLES_CIVIL_MODES_V1: readonly IslesCivilModeV1[] = ["fuir", "se-cacher", "alerter", "figer"];

/** What a tier of tension changes in its zone. */
export interface IslesCivilsTierEffectsV1 {
  /** Factor on `perception.reportSeconds`, on `alert.decaySeconds` and on the delay of a call. */
  reportSecondsFactor: number; alertDecayFactor: number; callDelayFactor: number;
  /** Factor on the share of peopled cells of the zone, by day and by night (routines: people stay indoors). */
  civilianFactor: number; nightCivilianFactor: number;
  /** Extra members of the island's service on patrol in the zone, by day and by night. */
  patrols: number;
  /** Factor on the weight of every reaction of a mode. */
  modeBias: Partial<Record<IslesCivilModeV1, number>>;
}

export interface IslesCivilsTierV1 { id: string; label: string; from: number; effects: IslesCivilsTierEffectsV1 }

/** The data file (app/game/data/islesCivilsMemoireV1.json). */
export interface IslesCivilsMemoireDataV1 {
  modes: Record<IslesCivilModeV1, {label: string; reactions: string[]; escorts: boolean; coverMeters?: number; coverTries?: number}>;
  /** What a person does once its hiding, call or freeze is over. */
  after: IslesCivilModeV1;
  callDelaySeconds: [number, number];
  stimuli: {order: string[]};
  temperamentFallback: string;
  escort: {meters: number; keepMeters: number; speedFactor: number};
  memory: {
    max: number; decayDays: number; forgetBelow: number;
    incidents: Record<string, {gain: number; cooldownMinutes: number}>;
    tiers: IslesCivilsTierV1[];
    patrolTypeByService: Record<string, string>;
  };
}

export const ISLES_CIVILS_MEMOIRE_V1 = civilsJson as unknown as IslesCivilsMemoireDataV1;

/** What the residents data must give for the pick: its reactions, its children, its trades and their characters. */
export type IslesCivilsResidentsV1 = Pick<IslesResidentsReactionRulesV1, "reactions" | "children"> & {
  occupations?: Record<string, unknown>;
  temperaments?: {byFamily?: Record<string, Record<string, number>>; byOccupation?: Record<string, Record<string, number>>};
};

/** What `stepIslesPeopleV1` reads (`rules.civilsV1`), built by islesCivilsPeopleRulesV1. */
export interface IslesCivilsRuntimeV1 {
  data: IslesCivilsMemoireDataV1;
  residents: IslesCivilsResidentsV1;
  /** Effects of the tension of the zone the hunter stands in. */
  effects: IslesCivilsTierEffectsV1;
}

const span = (range: readonly [number, number], unit: number) => range[0] + (range[1] - range[0]) * unit;

/** Weights of the characters of a people type: those of the first trade of that type (`byOccupation`, else its family),
 * else those of the fallback family. */
export function islesCivilTemperamentsV1(residents: IslesCivilsResidentsV1, data: IslesCivilsMemoireDataV1, peopleType: string): Record<string, number> {
  const temperaments = residents.temperaments ?? {};
  for (const [id, raw] of Object.entries(residents.occupations ?? {})) {
    const trade = raw as {type?: string; famille?: string} | null;
    if (!trade || typeof trade !== "object" || trade.type !== peopleType) continue;
    const own = temperaments.byOccupation?.[id] ?? temperaments.byOccupation?.[peopleType] ?? (trade.famille ? temperaments.byFamily?.[trade.famille] : undefined);
    if (own) return own;
  }
  return temperaments.byOccupation?.[peopleType] ?? temperaments.byFamily?.[data.temperamentFallback] ?? {};
}

/** The seed of a person, from the seed of the people and its id. */
export function islesCivilSeedV1(peopleSeed: number, personId: string): number {
  return (islesResidentsTextHashV1(personId) ^ Math.imul(peopleSeed | 0, 2654435761)) >>> 0;
}

/** The character of a person: one weighted pick among those of its type, fixed by its seed. */
export function islesCivilTemperamentV1(residents: IslesCivilsResidentsV1, data: IslesCivilsMemoireDataV1, peopleType: string, seed: number): string {
  const weights = islesCivilTemperamentsV1(residents, data, peopleType), ids = Object.keys(weights).filter(id => weights[id] > 0).sort();
  if (!ids.length) return Object.keys(residents.reactions.temperaments)[0] ?? "";
  const total = ids.reduce((sum, id) => sum + weights[id], 0);
  let roll = islesResidentsUnitV1(seed, 977) * total, pick = 0;
  while (pick < ids.length - 1 && (roll -= weights[ids[pick]]) >= 0) pick++;
  return ids[pick];
}

/** What is perceived, as a stimulus of the residents data, in the priority order of the data; null when nothing is. */
export function islesCivilStimulusV1(data: IslesCivilsMemoireDataV1, seen: {body?: boolean; shot?: boolean; sees?: boolean; cloaked?: boolean; shout?: boolean}): string | null {
  const present: Record<string, boolean> = {corps: !!seen.body, tir: !!seen.shot, "chasseur-camoufle": !!seen.sees && !!seen.cloaked,
    "chasseur-vu": !!seen.sees && !seen.cloaked, cri: !!seen.shout};
  return data.stimuli.order.find(kind => present[kind]) ?? null;
}

/** The mode a reaction of the residents data belongs to; null for a reaction no adult civilian takes (taking up a weapon). */
export function islesCivilModeOfV1(data: IslesCivilsMemoireDataV1, reaction: string): IslesCivilModeV1 | null {
  return ISLES_CIVIL_MODES_V1.find(mode => data.modes[mode].reactions.includes(reaction)) ?? null;
}

/** The reaction of an adult civilian. `seconds`: how long the mode lasts; `callSeconds`: when the authorities are called,
 * null when they are not. */
export interface IslesCivilReactionV1 { mode: IslesCivilModeV1; reaction: string; label: string; seconds: number; callSeconds: number | null }

/** The pick of IA2. `minor`: a child never picks (null). `salt`: the count of the reactions of this person. */
export function islesCivilModeV1(runtime: Pick<IslesCivilsRuntimeV1, "data" | "residents"> & {effects?: Pick<IslesCivilsTierEffectsV1, "modeBias" | "callDelayFactor">},
  input: {personId: string; type: string; peopleSeed: number; minor?: boolean; stimulus: string; distance: number; night?: boolean; childNear?: boolean; armedNear?: boolean; salt: number}): IslesCivilReactionV1 | null {
  if (input.minor) return null;
  const {data, residents} = runtime, effects = runtime.effects;
  const seed = islesCivilSeedV1(input.peopleSeed, input.personId);
  // Only the reactions of the four modes are open to a civilian, each weighted by the tension of the zone.
  const bias: Record<string, number> = {};
  for (const id of Object.keys(residents.reactions.kinds)) {
    const mode = islesCivilModeOfV1(data, id);
    bias[id] = mode ? effects?.modeBias?.[mode] ?? 1 : 0;
  }
  const picked = islesResidentReactionV1(residents as IslesResidentsReactionRulesV1,
    {id: input.personId, seed, temperament: islesCivilTemperamentV1(residents, data, input.type, seed), minor: false, ageGroup: "adulte", canFight: false},
    {kind: input.stimulus, distance: input.distance, night: input.night, childNear: input.childNear, armedNear: input.armedNear, bias, salt: input.salt});
  const mode = islesCivilModeOfV1(data, picked.reaction) ?? "fuir", factor = effects?.callDelayFactor ?? 1;
  const call = mode === "alerter" ? span(data.callDelaySeconds, islesResidentsUnitV1(seed, input.salt * 8 + 5)) : picked.reportSeconds;
  return {mode, reaction: picked.reaction, label: data.modes[mode].label, seconds: picked.seconds, callSeconds: call === null ? null : call * factor};
}

// ---------------------------------------------------------------- IA3: the memory of the zones

/** One zone that remembers. `tension` as it stood at the game minute `minute`; `last`: game minute of the last incident by kind. */
export interface IslesZoneMemoryV1 { islandId: string; tension: number; minute: number; last: Record<string, number> }
/** The memory of the zones. Plain data: saved as it is in the profile. */
export interface IslesCivilsMemoireStateV1 { zones: Record<string, IslesZoneMemoryV1> }

export function createIslesCivilsMemoireV1(): IslesCivilsMemoireStateV1 { return {zones: {}}; }

/** Reads a stored memory; anything invalid is dropped, an absent or empty one gives null (older profiles stay valid). */
export function migrateIslesCivilsMemoireV1(raw: unknown): IslesCivilsMemoireStateV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const zones = (raw as {zones?: unknown}).zones;
  if (!zones || typeof zones !== "object" || Array.isArray(zones)) return null;
  const kept: Record<string, IslesZoneMemoryV1> = {};
  const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
  for (const [id, entry] of Object.entries(zones as Record<string, unknown>).slice(0, 400)) {
    if (id.length > 40 || !entry || typeof entry !== "object") continue;
    const zone = entry as Record<string, unknown>;
    if (typeof zone.islandId !== "string" || zone.islandId.length > 40 || !finite(zone.tension) || zone.tension <= 0 || !finite(zone.minute)) continue;
    const last: Record<string, number> = {};
    if (zone.last && typeof zone.last === "object") for (const [kind, at] of Object.entries(zone.last as Record<string, unknown>)) if (kind.length <= 40 && finite(at)) last[kind] = at;
    kept[id] = {islandId: zone.islandId, tension: Math.min(1000, zone.tension), minute: zone.minute, last};
  }
  return Object.keys(kept).length ? {zones: kept} : null;
}

/** The tension of a zone at a game minute: what was stored, less `max / decayDays` per game day since. */
export function islesZoneTensionV1(state: IslesCivilsMemoireStateV1, data: IslesCivilsMemoireDataV1, zoneId: string, minute: number): number {
  const zone = state.zones[zoneId];
  if (!zone) return 0;
  const days = Math.max(0, minute - zone.minute) / 1440, mem = data.memory;
  return Math.max(0, zone.tension - days * mem.max / Math.max(1e-6, mem.decayDays));
}

/** An incident in a zone: the tension decays to now, then gains the incident's share (at most `max`). The same kind of
 * incident within its cooldown adds nothing. Returns a new state. */
export function islesZoneIncidentV1(state: IslesCivilsMemoireStateV1, data: IslesCivilsMemoireDataV1, place: {islandId: string; zoneId: string}, kind: string, minute: number): IslesCivilsMemoireStateV1 {
  const rule = data.memory.incidents[kind];
  if (!rule) return state;
  const before = state.zones[place.zoneId];
  if (before && before.last[kind] !== undefined && minute - before.last[kind] < rule.cooldownMinutes) return state;
  const tension = Math.min(data.memory.max, islesZoneTensionV1(state, data, place.zoneId, minute) + rule.gain);
  return {zones: {...state.zones, [place.zoneId]: {islandId: place.islandId, tension, minute, last: {...before?.last, [kind]: minute}}}};
}

/** Forgets the zones that calmed down (under `forgetBelow`). Returns the same state when nothing changes. */
export function stepIslesCivilsMemoireV1(state: IslesCivilsMemoireStateV1, data: IslesCivilsMemoireDataV1, minute: number): IslesCivilsMemoireStateV1 {
  const gone = Object.keys(state.zones).filter(id => islesZoneTensionV1(state, data, id, minute) < data.memory.forgetBelow);
  if (!gone.length) return state;
  const zones = {...state.zones};
  for (const id of gone) delete zones[id];
  return {zones};
}

/** The tier of a tension. */
export function islesZoneTierV1(data: IslesCivilsMemoireDataV1, tension: number): IslesCivilsTierV1 {
  let tier = data.memory.tiers[0];
  for (const item of data.memory.tiers) if (tension >= item.from) tier = item;
  return tier;
}

/** The zone of a point, as the people module names it (`placeAt(...).zone` is "<id> <name>"). */
export function islesCivilsZoneAtV1(world: {placeAt(x: number, z: number): {islandId: string; zone: string | null} | null}, x: number, z: number): {islandId: string; zoneId: string} | null {
  const place = world.placeAt(x, z);
  if (!place || place.zone === null) return null;
  return {islandId: place.islandId, zoneId: place.zone.split(" ")[0]};
}

/** The people rules a zone memory bends, as a copy: the tense zones get patrols and fewer people outside, and the rules of the
 * zone the hunter stands in (`here`) get its quicker reports, its slower alert and `civilsV1` (the four modes). The original is
 * not changed. `sites` gives the stamp of every zone (the share of peopled cells of its stamp). */
export function islesCivilsPeopleRulesV1<T extends {perception: {reportSeconds: number}; alert: {decaySeconds: number};
  islands: Record<string, {responder: string; zones: Record<string, object>}>; stamps: Record<string, {perCell: number}>}>(rules: T, data: IslesCivilsMemoireDataV1,
  residents: IslesCivilsResidentsV1, state: IslesCivilsMemoireStateV1, here: {zoneId: string} | null, minute: number, night: boolean,
  sites: readonly {id: string; stamp: string}[]): T & {civilsV1: IslesCivilsRuntimeV1} {
  let islands = rules.islands;
  for (const [zoneId, zone] of Object.entries(state.zones)) {
    const island = islands[zone.islandId], effects = islesZoneTierV1(data, islesZoneTensionV1(state, data, zoneId, minute)).effects;
    const factor = night ? effects.nightCivilianFactor : effects.civilianFactor;
    if (!island || (effects.patrols <= 0 && factor === 1)) continue;
    const own = (island.zones[zoneId] ?? {}) as {day?: Record<string, number>; night?: Record<string, number>; perCell?: number};
    const stamp = sites.find(site => site.id === zoneId)?.stamp, base = own.perCell ?? (stamp ? rules.stamps[stamp]?.perCell : undefined);
    const patrol = data.memory.patrolTypeByService[island.responder];
    const add = (counts?: Record<string, number>) => patrol && effects.patrols > 0 ? {...counts, [patrol]: (counts?.[patrol] ?? 0) + effects.patrols} : counts;
    const bent = {...own, day: add(own.day), night: add(own.night), ...(base !== undefined ? {perCell: base * factor} : {})};
    islands = {...islands, [zone.islandId]: {...island, zones: {...island.zones, [zoneId]: bent}}};
  }
  const effects = islesZoneTierV1(data, here ? islesZoneTensionV1(state, data, here.zoneId, minute) : 0).effects;
  return {...rules, islands, perception: {...rules.perception, reportSeconds: rules.perception.reportSeconds * effects.reportSecondsFactor},
    alert: {...rules.alert, decaySeconds: rules.alert.decaySeconds * effects.alertDecayFactor}, civilsV1: {data, residents, effects}};
}

/** The zone in words for the HUD, or null when it is calm: « Le quartier est méfiant (encore 2 j) ». */
export function islesZoneMemoryTextV1(state: IslesCivilsMemoireStateV1, data: IslesCivilsMemoireDataV1, zoneId: string, minute: number): string | null {
  const tension = islesZoneTensionV1(state, data, zoneId, minute), tier = islesZoneTierV1(data, tension);
  if (tier.id === data.memory.tiers[0].id) return null;
  const days = Math.ceil(tension / (data.memory.max / Math.max(1e-6, data.memory.decayDays)) - 1e-9);
  return "La zone est " + tier.label + " (encore " + days + " j)";
}
