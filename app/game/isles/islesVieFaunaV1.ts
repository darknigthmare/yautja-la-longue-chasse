/** The Isles V1 · wiring of the ecosystem into the play of the archipelago (story ISLES-VIE-B, tranche 1).
 * islesEcosystem*V1.ts are pure modules; this one binds them to the fauna of islesFaunaV1.ts as the game runs it:
 * - the 85 new species join the islands, the prey tables and the looks (dedicated box shapes);
 * - the populations of every island live by game day (births, hunger, migrations, overhunting) and decide which
 *   groups of a cell show up; a species whose reference population is below one animal still shows up;
 * - each animal of a group gets its part in its family (adult, mother with young, young drawn smaller);
 * - a kill of the hunter costs the population an animal, and honour when the code forbids it;
 * - tracks are laid behind the animals, and the hunter reads the nearest one;
 * - the populations are kept in the profile (`vieV1`), every field optional.
 * Pure and deterministic like the modules it binds: no clock of the machine, no Math.random. */
import {createIslesEcosystemRulesV1, islesEcosystemActivityV1, islesEcosystemFaunaRulesV1, islesEcosystemFormV1, islesEcosystemLookRulesV1,
  islesEcosystemMemberV1, type IslesEcosystemDataV1, type IslesEcosystemFormPartV1, type IslesEcosystemLivingV1, type IslesEcosystemMemberV1,
  type IslesEcosystemRulesV1} from "./islesEcosystemV1";
import {createIslesEcosystemPopulationV1, islesEcosystemGroupPresentV1, islesEcosystemRecordKillV1, islesEcosystemStatusV1, stepIslesEcosystemPopulationV1,
  type IslesEcosystemPopulationStateV1} from "./islesEcosystemPopulationV1";
import {createIslesEcosystemTracksV1, islesEcosystemReadTrackV1, islesEcosystemTracksKillV1, stepIslesEcosystemTracksV1,
  type IslesEcosystemTrackAnimalV1, type IslesEcosystemTracksStateV1} from "./islesEcosystemTracksV1";
import type {IslesFaunaGroupV1, IslesFaunaRulesV1, IslesFaunaSpeciesV1} from "./islesFaunaV1";
import type {IslesLivingLookRulesV1} from "./islesLivingLookV1";

/** Everything the game needs, built once from the three data files. */
export interface IslesVieRulesV1<T extends IslesEcosystemLivingV1 = IslesEcosystemLivingV1> {
  eco: IslesEcosystemRulesV1;
  /** The living-world rules with every species, longer island lists and the wider prey table (no presence filter yet). */
  fauna: T;
  look: IslesLivingLookRulesV1;
  /** Every species of the archipelago, old and new. */
  species: Record<string, IslesFaunaSpeciesV1>;
}

/** Builds the rules: the living data is not modified. */
export function createIslesVieRulesV1<T extends IslesEcosystemLivingV1>(living: T, data: IslesEcosystemDataV1, look: IslesLivingLookRulesV1): IslesVieRulesV1<T> {
  const eco = createIslesEcosystemRulesV1(living, data);
  return {eco, fauna: islesEcosystemFaunaRulesV1(living, eco), look: islesEcosystemLookRulesV1(look, eco), species: eco.species};
}

/** Label of a species, old or new; the id when unknown. */
export function islesVieLabelV1(rules: IslesVieRulesV1, species: string): string {
  return rules.species[species]?.label ?? species;
}

/** What the wired ecosystem remembers during a game. Plain data. */
export interface IslesVieFaunaStateV1 {
  pop: IslesEcosystemPopulationStateV1;
  tracks: IslesEcosystemTracksStateV1;
  /** Game hour of the last laying of tracks. */
  trackHours: number;
}

/** What the profile keeps of the ecosystem: the game day reached and the adults and young of every species of every
 * island (two decimals). The references are found again by the warm-up, so they are not kept. */
export interface IslesViePopulationSaveV1 { days: number; pops: Record<string, Record<string, [number, number]>> }

const round2 = (value: number) => Math.round(value * 100) / 100;
const finite = (value: unknown, low: number, high: number): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= low && value <= high ? value : null;

/** Reads a stored population; anything that is not one gives null. Unknown islands and species are dropped later. */
export function migrateIslesViePopulationV1(raw: unknown): IslesViePopulationSaveV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>, days = finite(value.days, 0, 1e7);
  if (days === null || !value.pops || typeof value.pops !== "object" || Array.isArray(value.pops)) return null;
  const pops: IslesViePopulationSaveV1["pops"] = {};
  let kept = 0;
  for (const [island, list] of Object.entries(value.pops as Record<string, unknown>).slice(0, 64)) {
    if (island.length > 40 || !list || typeof list !== "object" || Array.isArray(list)) continue;
    const out: Record<string, [number, number]> = {};
    for (const [species, pair] of Object.entries(list as Record<string, unknown>).slice(0, 400)) {
      if (species.length > 40 || !Array.isArray(pair)) continue;
      const adults = finite(pair[0], 0, 1e7), young = finite(pair[1], 0, 1e7);
      if (adults === null || young === null) continue;
      out[species] = [round2(adults), round2(young)]; kept++;
    }
    pops[island] = out;
  }
  return kept ? {days, pops} : null;
}

/** The populations as the profile keeps them. */
export function exportIslesViePopulationV1(state: IslesVieFaunaStateV1): IslesViePopulationSaveV1 {
  const pops: IslesViePopulationSaveV1["pops"] = {};
  for (const [island, data] of Object.entries(state.pop.islands)) {
    const out: Record<string, [number, number]> = {};
    for (const [species, pop] of Object.entries(data.pops)) out[species] = [round2(pop.adults), round2(pop.young)];
    pops[island] = out;
  }
  return {days: round2(state.pop.days), pops};
}

/** The warmed-up populations of the archipelago, shared by every game of the page (the warm-up takes about half a
 * second, the result depends on the data only). */
const warmCache = new WeakMap<IslesEcosystemRulesV1, IslesEcosystemPopulationStateV1>();

/** Starts the ecosystem of a game: the balance of every island, then the populations of the profile when it has some
 * (a species the profile does not know keeps its balance). `warmUpYears` overrides the data (the tests use 0). */
export function createIslesVieFaunaV1(rules: IslesVieRulesV1, saved?: IslesViePopulationSaveV1 | null, options: {warmUpYears?: number} = {}): IslesVieFaunaStateV1 {
  let pop = options.warmUpYears === undefined ? warmCache.get(rules.eco) : undefined;
  if (!pop) { pop = createIslesEcosystemPopulationV1(rules.eco, options); if (options.warmUpYears === undefined) warmCache.set(rules.eco, pop); }
  if (saved) {
    const islands = {...pop.islands};
    for (const [island, list] of Object.entries(saved.pops)) {
      const data = islands[island];
      if (!data) continue;
      const pops = {...data.pops};
      for (const [species, [adults, young]] of Object.entries(list)) if (pops[species]) pops[species] = {...pops[species], adults, young};
      islands[island] = {...data, pops};
    }
    pop = {days: saved.days, islands};
  }
  return {pop, tracks: createIslesEcosystemTracksV1(), trackHours: -1};
}

/** The fauna rules of this moment: the groups of a cell show up as the population of their island allows. A species
 * below one animal of reference, or one the population module does not follow, always shows up; one wiped out by the
 * hunter shows up seldom (`population.spawn.min`). Pass the result to stepIslesFaunaV1. */
export function islesVieFaunaRulesV1<T extends IslesEcosystemLivingV1>(rules: IslesVieRulesV1<T>, state: IslesVieFaunaStateV1, day: number): T & IslesFaunaRulesV1 {
  const present = (group: IslesFaunaGroupV1) => {
    const baseline = state.pop.islands[group.islandId]?.baseline[group.species];
    if (baseline !== undefined && baseline < 1 && islesEcosystemActivityV1(rules.eco, group.species, {islandId: group.islandId, hour: 12, day}).present) return true;
    return islesEcosystemGroupPresentV1(state.pop, rules.eco, group, day);
  };
  return {...rules.fauna, presentV1: present};
}

/** One step of the ecosystem: the populations reach the game day (whole steps, cheap), and every `tracks.stepHours`
 * game hours the animals near the hunter lay their tracks. `animals` are the animals of islesFaunaV1 (with `young`
 * set for the young). Returns a new state. */
export function stepIslesVieFaunaV1(state: IslesVieFaunaStateV1, rules: IslesVieRulesV1, at: {hours: number; weatherType?: string;
  animals: readonly IslesEcosystemTrackAnimalV1[]; preyKilled?: readonly {prey: string; x: number; z: number}[]; surfaceAt?: (x: number, z: number) => string}): IslesVieFaunaStateV1 {
  const day = at.hours / 24;
  let next = state;
  if (day - state.pop.days >= 1) next = {...next, pop: stepIslesEcosystemPopulationV1(state.pop, rules.eco, day).state};
  let tracks = next.tracks;
  for (const kill of at.preyKilled ?? []) tracks = islesEcosystemTracksKillV1(tracks, rules.eco, kill, at.hours);
  // A quarter of a game minute between two layings: the stride of the slowest animal is still caught.
  if (at.hours - next.trackHours >= 1 / 240 || at.hours < next.trackHours) {
    tracks = stepIslesEcosystemTracksV1(tracks, rules.eco, at.animals, {hours: at.hours, seconds: Math.max(0, (at.hours - Math.max(0, next.trackHours)) * 3600), weatherType: at.weatherType, surfaceAt: at.surfaceAt});
    next = {...next, trackHours: at.hours};
  }
  return tracks === next.tracks ? next : {...next, tracks};
}

/** The part of an animal of islesFaunaV1 in its family: `animalId` is `cellX:cellZ:slot:index`, `groupSize` the number
 * of members of its group. Legendaries and animals of no group are adults. */
export function islesVieMemberV1(rules: IslesVieRulesV1, animal: {id: string; group: string; species: string}, groupSize: number, day: number): IslesEcosystemMemberV1 {
  const index = Number(animal.id.slice(animal.group.length + 1));
  // ISLES-LOT-X: an animal that is its own group (a beast put for a mission step) has no member index: an adult too.
  if (!animal.group || animal.id === animal.group || !Number.isInteger(index) || animal.id.startsWith("leg:")) return {role: "adulte", scale: 1, atDen: false, label: islesVieLabelV1(rules, animal.species)};
  return islesEcosystemMemberV1(rules.eco, animal.species, animal.group, index, Math.max(1, groupSize), Math.floor(day));
}

/** A kill of the hunter on an island: the population loses the animal; the honour lost when the code forbids it and
 * its sentence (honour lost as a positive number, 0 and "" for a clean kill), and the state of the species in words after the kill. */
export function islesVieKillV1(state: IslesVieFaunaStateV1, rules: IslesVieRulesV1, kill: {islandId: string; species: string; role: IslesEcosystemMemberV1["role"]}):
  {state: IslesVieFaunaStateV1; honor: number; text: string; status: string} {
  const result = islesEcosystemRecordKillV1(state.pop, rules.eco, kill), status = islesEcosystemStatusV1(result.state, rules.eco, kill.islandId, kill.species);
  return {state: {...state, pop: result.state}, honor: Math.abs(result.honor), text: result.text, status: status.baseline >= 1 && status.level !== "commun" && status.level !== "abondant" ? status.text : ""};
}

/** The nearest track within `radius` metres of the hunter, read in words ("Empreinte : sabot (7 cm) · Cerf · fraîche"). */
export function islesVieNearestTrackV1(state: IslesVieFaunaStateV1, rules: IslesVieRulesV1, at: {x: number; z: number}, radius = 4): string | null {
  let best = null as IslesEcosystemTracksStateV1["tracks"][number] | null, bestD = radius;
  for (const track of state.tracks.tracks) { const d = Math.hypot(track.x - at.x, track.z - at.z); if (d <= bestD) { best = track; bestD = d; } }
  if (!best) return null;
  const reading = islesEcosystemReadTrackV1(rules.eco, best);
  return [reading.title, ...reading.lines].filter(Boolean).join(" · ");
}

const formCache = new WeakMap<IslesEcosystemRulesV1, Map<string, IslesEcosystemFormPartV1[] | null>>();

/** The dedicated box shape of a new species at its adult size (the scene scales it), or null for an older species. */
export function islesVieFormPartsV1(rules: IslesVieRulesV1, species: string): IslesEcosystemFormPartV1[] | null {
  let cache = formCache.get(rules.eco);
  if (!cache) { cache = new Map(); formCache.set(rules.eco, cache); }
  if (!cache.has(species)) cache.set(species, islesEcosystemFormV1(rules.eco, species, 1)?.parts ?? null);
  return cache.get(species) ?? null;
}
