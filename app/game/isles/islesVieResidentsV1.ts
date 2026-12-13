/** The Isles V1 · wiring of the residents into the play of the archipelago (story ISLES-VIE-B, tranche 2).
 * islesResidents*V1.ts are pure modules; this one binds them to the people of islesPeopleV1.ts as the game runs them:
 * - the anonymous people near the hunter get a resident's identity (name, age, trade, household) and that resident's clothes;
 *   the mask scan reads the card of the nearest one;
 * - every island keeps what it knows of the hunter (notoriety): sightings, reports, kills; its tier bends the alarms and
 *   the alert of its people, and rumours run;
 * - children (types marked `child`) are never hurt nor aimed at (islesPeopleV1, islesSessionSubjectsV268); a child who sees
 *   the hunter, or an adult killed before a child, costs honour and brings panic and the highest alert;
 * - the shops, rounds and night life of the zone the hunter stands in are read in words;
 * - the notoriety and the dead residents are kept in the profile (`residentsV1`), every field optional.
 * Pure and deterministic like the modules it binds. */
import {islesNotorietyEffectsV1, islesNotorietyPeopleRulesV1, islesNotorietyRumorsV1, islesNotorietyWitnessV1, stepIslesNotorietyV1, createIslesNotorietyV1,
  type IslesNotorietyOutcomeV1, type IslesNotorietyRulesV1, type IslesNotorietyStateV1, type IslesIslandNotorietyV1} from "./islesResidentsNotorietyV1";
import {islesResidentsChildWitnessV1, type IslesResidentsReactionRulesV1} from "./islesResidentsReactionsV1";
import {islesResidentByIdV1, islesResidentCardV1, islesResidentOutfitV1, islesResidentsBindV1, islesResidentsRosterV1, islesResidentsSitesV1, islesResidentActivityV1,
  type IslesResidentOutfitV1, type IslesResidentsRosterV1, type IslesResidentsRulesV1, type IslesResidentsSiteV1} from "./islesResidentsScheduleV1";
import {islesNightlifeV1, islesShopsV1, type IslesServicesRulesV1} from "./islesResidentsServicesV1";

/** The residents data (app/game/data/islesResidentsV1.json) as the modules read it. */
export type IslesVieResidentsDataV1 = IslesResidentsRulesV1 & IslesNotorietyRulesV1 & IslesServicesRulesV1 & Pick<IslesResidentsReactionRulesV1, "children">;

/** What the wiring remembers during a game. Plain data apart from the roster cache. */
export interface IslesVieResidentsStateV1 {
  notoriety: IslesNotorietyStateV1;
  /** Resident id → game day of the death: the dead do not come back. */
  deceased: Record<string, number>;
  /** Person id of islesPeopleV1 → resident id, for the people near the hunter (rebound every few seconds). */
  bound: Record<string, string>;
  /** Rosters of the zones met so far, by zone id (recomputed from the seed when missing). */
  rosters: Record<string, IslesResidentsRosterV1>;
}

/** What the profile keeps: the notoriety of every island and the dead residents. */
export interface IslesVieResidentsSaveV1 { notoriety: IslesNotorietyStateV1; deceased: Record<string, number> }

/** A fresh state, or the one of the profile. */
export function createIslesVieResidentsV1(saved?: IslesVieResidentsSaveV1 | null): IslesVieResidentsStateV1 {
  return {notoriety: saved?.notoriety ?? createIslesNotorietyV1(), deceased: {...saved?.deceased}, bound: {}, rosters: {}};
}

const num = (value: unknown, low: number, high: number, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback;
const strings = (value: unknown, limit: number) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.length <= 40).slice(0, limit) : [];

/** Reads the stored copy; anything that is not one gives null. */
export function migrateIslesVieResidentsV1(raw: unknown): IslesVieResidentsSaveV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>, notoriety = value.notoriety as Record<string, unknown> | undefined;
  const islands: Record<string, IslesIslandNotorietyV1> = {};
  if (notoriety && typeof notoriety === "object" && notoriety.islands && typeof notoriety.islands === "object") {
    for (const [id, item] of Object.entries(notoriety.islands as Record<string, unknown>).slice(0, 64)) {
      if (id.length > 40 || !item || typeof item !== "object") continue;
      const v = item as Record<string, unknown>;
      islands[id] = {score: num(v.score, 0, 1e6), peak: num(v.peak, 0, 1e6), evidence: num(v.evidence, 0, 1e6), events: Math.round(num(v.events, 0, 1e9)),
        civilKills: Math.round(num(v.civilKills, 0, 1e9)), armedKills: Math.round(num(v.armedKills, 0, 1e9)), facts: strings(v.facts, 40),
        lastChildMinute: typeof v.lastChildMinute === "number" && Number.isFinite(v.lastChildMinute) ? v.lastChildMinute : null};
    }
  }
  const deceased: Record<string, number> = {};
  if (value.deceased && typeof value.deceased === "object") for (const [id, day] of Object.entries(value.deceased as Record<string, unknown>).slice(0, 5000)) {
    if (id.length <= 80 && typeof day === "number" && Number.isFinite(day) && day >= 0) deceased[id] = day;
  }
  if (!Object.keys(islands).length && !Object.keys(deceased).length) return null;
  return {notoriety: {islands, day: Math.round(num(notoriety?.day, 0, 1e7))}, deceased};
}

/** The copy the profile keeps. */
export function exportIslesVieResidentsV1(state: IslesVieResidentsStateV1): IslesVieResidentsSaveV1 {
  return {notoriety: state.notoriety, deceased: state.deceased};
}

/** The notoriety forgets with the days. */
export function stepIslesVieResidentsV1(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, day: number): IslesVieResidentsStateV1 {
  const notoriety = stepIslesNotorietyV1(state.notoriety, data, Math.floor(day));
  return notoriety === state.notoriety ? state : {...state, notoriety};
}

/** Something the island saw (`apercu`, `appel`, `civil-tue`, `arme-tue`, `enfant-effraye`…): the island learns, and the
 * outcome says the honour to add (negative) and the alert to reach. */
export function islesVieWitnessV1(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, islandId: string, kind: string, minute: number, alertMax: number):
  {state: IslesVieResidentsStateV1; outcome: IslesNotorietyOutcomeV1} {
  const result = islesNotorietyWitnessV1(state.notoriety, data, islandId, {kind, minute}, {alertMax});
  return {state: {...state, notoriety: result.state}, outcome: result.outcome};
}

/** The rules of the people as the notoriety of the island bends them (faster alarms, slower alert). */
export function islesViePeopleRulesV1<T extends {perception: {reportSeconds: number}; alert: {decaySeconds: number}}>(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, islandId: string, peopleRules: T): T {
  return islesNotorietyPeopleRulesV1(peopleRules, islesNotorietyEffectsV1(state.notoriety, data, islandId));
}

/** What the island thinks of the hunter in a line: its tier and one rumour heard today. */
export function islesVieNotorietyTextV1(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, islandId: string, islandName: string, day: number): string {
  const effects = islesNotorietyEffectsV1(state.notoriety, data, islandId), rumor = islesNotorietyRumorsV1(state.notoriety, data, islandId, islandName, 1, Math.floor(day))[0];
  return effects.label + (rumor ? " · « " + rumor.text + " »" : "");
}

/** Children near an event the code forbids them to see (`chasseur-vu` when the hunter is seen unmasked of its cloak,
 * `tue-devant` for a kill): the consequence, or null. `people` are the people of islesPeopleV1 with their type. */
export function islesVieChildWitnessV1(data: IslesVieResidentsDataV1, people: readonly {type: string; x: number; z: number; dead: boolean; seeing?: boolean}[],
  types: Record<string, {child?: boolean} | undefined>, event: {kind: string; x: number; z: number}, alertMax: number) {
  const witnesses = people.filter(person => !person.dead && types[person.type]?.child && (event.kind !== "chasseur-vu" || person.seeing))
    .map(person => ({minor: true, x: person.x, z: person.z}));
  return islesResidentsChildWitnessV1(data, witnesses, event, alertMax);
}

/** The roster of a zone, kept in the state once drawn. */
function rosterOf(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, sites: readonly IslesResidentsSiteV1[], zoneId: string, seed: number): IslesResidentsRosterV1 {
  return state.rosters[zoneId] ?? (state.rosters[zoneId] = islesResidentsRosterV1(data, sites, zoneId, seed));
}

/** The zone anchors of the world with their islands, cached by world. */
const sitesCache = new WeakMap<object, IslesResidentsSiteV1[]>();
export function islesVieSitesV1(world: Parameters<typeof islesResidentsSitesV1>[0]): IslesResidentsSiteV1[] {
  let sites = sitesCache.get(world);
  if (!sites) { sites = islesResidentsSitesV1(world); sitesCache.set(world, sites); }
  return sites;
}

/** Gives the people of a zone their residents (the rosters of the zone and of the zones within `radius` metres). */
export function islesVieBindV1(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, sites: readonly IslesResidentsSiteV1[], zoneId: string, seed: number,
  clock: {hour: number; day: number}, persons: readonly {id: string; type: string}[], context: {alertLevel?: number; rain?: boolean} = {}, radius = 600): IslesVieResidentsStateV1 {
  const here = sites.find(site => site.id === zoneId);
  if (!here) return state.bound && Object.keys(state.bound).length ? {...state, bound: {}} : state;
  const near = sites.filter(site => site.islandId === here.islandId && Math.hypot(site.x - here.x, site.z - here.z) <= radius);
  const rosters = near.map(site => rosterOf(state, data, sites, site.id, seed));
  const bound = islesResidentsBindV1(data, rosters, zoneId, {hour: clock.hour, day: Math.floor(clock.day)}, persons, {...context, deceased: state.deceased});
  return {...state, bound};
}

/** The resident bound to a person, with its roster. */
function residentOf(state: IslesVieResidentsStateV1, personId: string) {
  const id = state.bound[personId];
  if (!id) return null;
  for (const roster of Object.values(state.rosters)) { const resident = islesResidentByIdV1(roster, id); if (resident) return {roster, resident}; }
  return null;
}

/** The clothes of the resident a person is, for the moment of the day; null for an anonymous person. */
export function islesVieOutfitV1(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, personId: string, clock: {hour: number; day: number}, weather: {rain?: boolean; cold?: boolean} = {}): IslesResidentOutfitV1 | null {
  const found = residentOf(state, personId);
  if (!found) return null;
  const activity = islesResidentActivityV1(data, found.roster, found.resident, {hour: clock.hour, day: Math.floor(clock.day)}, {deceased: state.deceased});
  return islesResidentOutfitV1(data, found.resident, activity?.tenue ?? "ville", {...weather, interior: activity?.interior});
}

/** The card of the resident a person is (mask scan): name, age, trade, household; null for an anonymous person. */
export function islesVieCardV1(state: IslesVieResidentsStateV1, data: IslesVieResidentsDataV1, personId: string): string | null {
  const found = residentOf(state, personId);
  return found ? islesResidentCardV1(data, found.roster, found.resident) : null;
}

/** A bound resident was killed: it stays dead in the profile. */
export function islesVieResidentDiedV1(state: IslesVieResidentsStateV1, personId: string, day: number): IslesVieResidentsStateV1 {
  const id = state.bound[personId];
  return id && state.deceased[id] === undefined ? {...state, deceased: {...state.deceased, [id]: Math.floor(day)}} : state;
}

/** The shops and night life of a zone, in one line ("Ouverts : boulangerie, café · Fermés : banque"). */
export function islesVieServicesTextV1(data: IslesVieResidentsDataV1, stamp: string, clock: {hour: number; day: number}, alertLevel = 0): string | null {
  const at = {hour: clock.hour, day: Math.floor(clock.day)}, shops = islesShopsV1(data, stamp, at, {alertLevel});
  const open = shops.filter(shop => shop.open).map(shop => shop.label), closed = shops.filter(shop => !shop.open).map(shop => shop.label);
  const night = islesNightlifeV1(data, stamp, at, {alertLevel}).filter(item => item.onDuty).map(item => item.label);
  const parts = [open.length ? "Ouverts : " + open.join(", ") : "", closed.length ? "Fermés : " + closed.join(", ") : "", night.length ? "Nuit : " + night.join(", ") : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
