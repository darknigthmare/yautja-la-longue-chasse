/** The Isles V1 · ecosystem of the archipelago: who eats what, when each species is awake, how it breeds, lives in
 * groups, hunts and answers people, through the seasons and the weather.
 * It extends the wildlife of islesFaunaV1.ts without changing it: the new species of app/game/data/islesEcosystemV1.json
 * are merged into the living-world rules (islesEcosystemFaunaRulesV1), and every species, old or new, gets an ecology.
 * Pure and deterministic: no engine, no clock of the machine, no Math.random. Same input, same result on every client.
 * Populations: islesEcosystemPopulationV1.ts. Senses and wind: islesEcosystemSensesV1.ts. Tracks: islesEcosystemTracksV1.ts. */
import {islesFaunaActiveV1, type IslesFaunaRulesV1, type IslesFaunaSpeciesV1} from "./islesFaunaV1";
import {islesLookHashV1, type IslesLivingLookRulesV1} from "./islesLivingLookV1";

/** Sight (metres), field of view (degrees), hearing (factor on the reach of a noise), smell (metres), and the share of the sight kept in the other light. */
export interface IslesEcosystemSensesSpecV1 { sight: number; fov: number; hearing: number; smell: number; dark: number }
/** How a species feeds: way of hunting or grazing, hours a meal lasts, food per kilo of body per day, share of the hunts that succeed. */
export interface IslesEcosystemHuntSpecV1 { mode: string; mealHours: number; intake: number; success: number }
/** Breeding, in fractions of a year: courtship, gestation or incubation, young at the den, young following the mother. */
export interface IslesEcosystemBreedSpecV1 { court: number; carry: number; care: number; growth: number; den: string; fertility: number }
/** Answer to people: `stance` is a key of `humans.stances`, `flee` the distance in metres at which it reacts. */
export interface IslesEcosystemHumansSpecV1 { stance: string; flee: number }
/** What a species leaves behind: kind of foot, size factor, droppings and bed as the hunter reads them. */
export interface IslesEcosystemTrackSpecV1 { foot: string; footScale: number; dropping: string; bed: string }

/** A way of life shared by several species: the defaults of everything a species does not write itself. */
export interface IslesEcosystemGuildV1 {
  trophic: string; hunt: IslesEcosystemHuntSpecV1; senses: IslesEcosystemSensesSpecV1; breed: IslesEcosystemBreedSpecV1;
  /** Share of the adults dying in a year. */
  death: number;
  social: string; territory: number; humans: IslesEcosystemHumansSpecV1; track: IslesEcosystemTrackSpecV1;
  /** Animals an island holds when the species is alone on its food. */
  capacity: number;
  /** Kinds of tracks the species leaves (`tracks.kinds`). */
  signs: string[];
  /** Keys of `weather.profiles` and `weather.winter`. */
  weather: string; winter: string;
}

/** Ecology of one species as written in the data: only `guild`, `mass`, `eats`, `breed` and `litter` are required. */
export interface IslesEcosystemEcologyV1 {
  guild: string;
  /** Adult weight in kilos. */
  mass: number;
  /** Species ids, and resources written `@name`; the first are preferred. */
  eats: string[];
  /** Season of the courtship, or "toute l’année". */
  breed: string;
  litter: number[];
  /** Factor on the capacity of the guild. */
  capacity?: number;
  social?: string; den?: string; foot?: string; winter?: string; trophic?: string; mode?: string; death?: number;
  senses?: Partial<IslesEcosystemSensesSpecV1>; humans?: Partial<IslesEcosystemHumansSpecV1>; breedOverride?: Partial<IslesEcosystemBreedSpecV1>;
  /** Protected species, poached, hunted or fished by the villagers, guard animal. */
  protected?: boolean; poached?: boolean; hunted?: boolean; fished?: boolean; guards?: boolean;
  /** `false`: no population is simulated (the big cat of the zoo). */
  sim?: boolean;
}

/** One box of a dedicated shape, in fractions of the length of the species. */
export interface IslesEcosystemFormPartSpecV1 { s: number[]; at: number[]; paint?: string; mirror?: boolean }
/** A silhouette: its boxes, the boxes a `detail` adds, and the closest silhouette of islesLivingLookV1. */
export interface IslesEcosystemFormKindV1 { fallback: string; swims?: boolean; flies?: boolean; parts: IslesEcosystemFormPartSpecV1[]; details?: Record<string, IslesEcosystemFormPartSpecV1[]> }
/** Shape of one species: silhouette, length in metres (wingspan for `oiseau`), colours. */
export interface IslesEcosystemFormSpecV1 { kind: string; length: number; color: string; mark?: string; detail?: string }

/** The whole ecosystem data (app/game/data/islesEcosystemV1.json). */
export interface IslesEcosystemDataV1 {
  calendar: {yearDays: number; seasons: string[]; families: Record<string, {cold: boolean; plants: number[]; label: string[]} | string>};
  resources: Record<string, {label: string; flora?: string[]; everywhere?: boolean; waste?: boolean; carrion?: boolean; regrow?: number; seasonal?: boolean} | string>;
  guilds: Record<string, IslesEcosystemGuildV1>;
  species: Record<string, IslesFaunaSpeciesV1>;
  ecology: Record<string, IslesEcosystemEcologyV1>;
  islands: Record<string, {family: string; waste: number; fauna: string[]}>;
  migrations: Record<string, {text: string; islands: Record<string, string[]>} | string>;
  weather: {profiles: Record<string, Record<string, [number, string]>>; winter: Record<string, [number, string] | string>};
  breeding: {femaleShare: number; birthSpan: number; youngScale: number; maxYoungShare: number; phases: Record<string, string>};
  honor: {young: number; mother: number; nursery: number; protected: number; classFactor: Record<string, number>; text: Record<string, string>};
  population: Record<string, unknown>;
  humans: {stances: Record<string, string>; poachPerYear: number; huntPerYear: number; fishPerYear: number; restockPerYear: number;
    raid: {livestockShare: number; cull: number; text: string}; guardRadius: number; youngDefenseFactor: number; hungryAttackFactor: number; armedFleeFactor: number};
  social: Record<string, {label: string; shape: string; spread: number; alarm: boolean; sentinel: boolean} | string>;
  hunt: {satedShare: number; hungryRange: number; sightedRange: number; starvingShare: number; phases: Record<string, string>};
  senses: Record<string, unknown>;
  tracks: Record<string, unknown>;
  forms: {dark: string; youngScale: number; kinds: Record<string, IslesEcosystemFormKindV1>; species: Record<string, IslesEcosystemFormSpecV1>};
}

/** The part of the living-world data the ecosystem reads (app/game/data/islesLivingWorldV1.json fits as it is). */
export interface IslesEcosystemLivingV1 extends IslesFaunaRulesV1 {
  islands: Record<string, {fauna: string[]; flora?: string[]}>;
}

/** One island as the ecosystem sees it: every species (old and new), its flora, its climate family, the waste of its people. */
export interface IslesEcosystemIslandV1 { id: string; family: string; waste: number; fauna: string[]; flora: string[]; resources: string[] }

/** Everything known about one species, the defaults of its guild filled in. */
export interface IslesEcosystemProfileV1 {
  id: string; label: string; class: string; temper: string; active: string; guild: string; trophic: string; mass: number;
  /** Species it eats, and resources it eats (without the `@`), in order of preference. */
  prey: string[]; resources: string[];
  hunt: IslesEcosystemHuntSpecV1; senses: IslesEcosystemSensesSpecV1;
  breed: IslesEcosystemBreedSpecV1 & {season: string; litter: number[]};
  death: number; social: string; territory: number; humans: IslesEcosystemHumansSpecV1; track: IslesEcosystemTrackSpecV1;
  capacity: number; signs: string[]; weather: string; winter: string;
  protected: boolean; poached: boolean; hunted: boolean; fished: boolean; guards: boolean; simulated: boolean;
  /** Lives in the water only, flies. */
  aquatic: boolean; flies: boolean;
}

/** The ecosystem rules: the data, every species of the archipelago, every island, and the resolved profiles. */
export interface IslesEcosystemRulesV1 {
  data: IslesEcosystemDataV1;
  species: Record<string, IslesFaunaSpeciesV1>;
  islands: Record<string, IslesEcosystemIslandV1>;
  profiles: Record<string, IslesEcosystemProfileV1>;
}

/** Game time of the ecosystem: `day` counts the game days since the start, `hour` is 0..24. */
export interface IslesEcosystemClockV1 { hour: number; day: number }

const YEAR_ROUND = "toute l’année";
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const isRecord = <T,>(value: T | string | undefined): value is T => typeof value === "object" && value !== null;

/** Fills the profile of a species from its guild. An unknown guild or a missing ecology gives no profile. */
function resolve(id: string, species: IslesFaunaSpeciesV1, data: IslesEcosystemDataV1): IslesEcosystemProfileV1 | null {
  const eco = data.ecology[id], guild = eco ? data.guilds[eco.guild] : undefined;
  if (!eco || !guild) return null;
  const prey: string[] = [], resources: string[] = [];
  for (const food of eco.eats) if (food.startsWith("@")) resources.push(food.slice(1)); else prey.push(food);
  return {
    id, label: species.label, class: species.class, temper: species.temper, active: species.active, guild: eco.guild, trophic: eco.trophic ?? guild.trophic, mass: eco.mass,
    prey, resources,
    hunt: {...guild.hunt, ...(eco.mode ? {mode: eco.mode} : {})},
    senses: {...guild.senses, ...eco.senses},
    breed: {...guild.breed, ...eco.breedOverride, ...(eco.den ? {den: eco.den} : {}), season: eco.breed, litter: eco.litter},
    death: eco.death ?? guild.death, social: eco.social ?? guild.social, territory: guild.territory,
    humans: {...guild.humans, ...eco.humans},
    track: {...guild.track, ...(eco.foot ? {foot: eco.foot} : {})},
    capacity: guild.capacity * (eco.capacity ?? 1), signs: guild.signs, weather: guild.weather, winter: eco.winter ?? guild.winter,
    protected: !!eco.protected, poached: !!eco.poached, hunted: !!eco.hunted, fished: !!eco.fished, guards: !!eco.guards, simulated: eco.sim !== false,
    aquatic: species.habitat === "sea", flies: species.class === "oiseau",
  };
}

/** Resources an island offers: by its flora, everywhere, or by the waste of its people. Carrion is everywhere. */
function resourcesOf(data: IslesEcosystemDataV1, flora: readonly string[], waste: number): string[] {
  const out: string[] = [];
  for (const [id, spec] of Object.entries(data.resources)) {
    if (!isRecord(spec)) continue;
    if (spec.everywhere || spec.carrion || (spec.waste && waste > 0) || spec.flora?.some(item => flora.includes(item))) out.push(id);
  }
  return out;
}

/** Builds the ecosystem rules from the living-world data and the ecosystem data. The living data is not modified:
 * its species come first, the new ones are added to the list of their islands. */
export function createIslesEcosystemRulesV1(living: IslesEcosystemLivingV1, data: IslesEcosystemDataV1): IslesEcosystemRulesV1 {
  const species: Record<string, IslesFaunaSpeciesV1> = {...data.species, ...living.species};
  const islands: Record<string, IslesEcosystemIslandV1> = {};
  for (const id of new Set([...Object.keys(living.islands), ...Object.keys(data.islands)])) {
    const old = living.islands[id], added = data.islands[id], flora = old?.flora ?? [], waste = added?.waste ?? 0;
    const fauna = [...(old?.fauna ?? [])];
    for (const item of added?.fauna ?? []) if (!fauna.includes(item) && species[item]) fauna.push(item);
    islands[id] = {id, family: added?.family ?? "tempéré", waste, fauna, flora, resources: resourcesOf(data, flora, waste)};
  }
  const profiles: Record<string, IslesEcosystemProfileV1> = {};
  for (const id of Object.keys(species)) { const profile = resolve(id, species[id], data); if (profile) profiles[id] = profile; }
  return {data, species, islands, profiles};
}

/** Tempers of the species that chase other animals in islesFaunaV1 (a bird of prey is not steered by that module). */
const CHASERS = new Set(["hunter", "pack", "ambush"]);

/** The living-world rules with the new species, the longer lists of the islands and the wider table of prey: pass the
 * result to islesFaunaCellV1 and stepIslesFaunaV1 in place of the living data. The entries of the living data are kept
 * as they are; a predator gets the prey of its ecology after its own. */
export function islesEcosystemFaunaRulesV1<T extends IslesEcosystemLivingV1>(living: T, rules: IslesEcosystemRulesV1): T {
  const islands: Record<string, {fauna: string[]; flora?: string[]}> = {};
  for (const id of Object.keys(living.islands)) islands[id] = {...living.islands[id], fauna: rules.islands[id]?.fauna ?? living.islands[id].fauna};
  const merged = {...living, species: rules.species, islands};
  if (living.predation) {
    const preys: Record<string, string[]> = {};
    for (const [id, list] of Object.entries(living.predation.preys)) preys[id] = [...list];
    for (const profile of Object.values(rules.profiles)) {
      if (!CHASERS.has(profile.temper) || profile.flies || !profile.prey.length) continue;
      const list = preys[profile.id] ?? (preys[profile.id] = []);
      for (const prey of profile.prey) if (rules.species[prey] && !list.includes(prey)) list.push(prey);
    }
    merged.predation = {...living.predation, preys};
  }
  return merged;
}

/** The look rules with a simple silhouette for every new species (the closest of islesLivingLookV1): the scene draws
 * them at once. Species already in the look data are left untouched. */
export function islesEcosystemLookRulesV1(look: IslesLivingLookRulesV1, rules: IslesEcosystemRulesV1): IslesLivingLookRulesV1 {
  const species = {...look.animals.species}, forms = rules.data.forms;
  for (const [id, form] of Object.entries(forms.species)) {
    const kind = forms.kinds[form.kind];
    if (species[id] || !kind) continue;
    species[id] = {shape: kind.fallback, length: form.length, color: form.color, ...(form.mark ? {mark: form.mark} : {}), ...(form.detail ? {detail: form.detail} : {})};
  }
  return {...look, animals: {...look.animals, species}};
}

/** One box of a dedicated shape, in metres: `size` is width, height, length; `at` the centre (x right, y up, z forward). */
export interface IslesEcosystemFormPartV1 { size: [number, number, number]; at: [number, number, number]; color: string }
/** The dedicated shape of a species, ready to draw with boxes. */
export interface IslesEcosystemFormV1 { kind: string; length: number; swims: boolean; flies: boolean; parts: IslesEcosystemFormPartV1[] }

/** Dedicated simple shape of a new species: its boxes in metres, at `scale` (a young is smaller). Null for a species
 * without a form in the data (the 77 older species keep their model or their silhouette). */
export function islesEcosystemFormV1(rules: IslesEcosystemRulesV1, species: string, scale = 1): IslesEcosystemFormV1 | null {
  const forms = rules.data.forms, form = forms.species[species], kind = form ? forms.kinds[form.kind] : undefined;
  if (!form || !kind) return null;
  const length = form.length * Math.max(0.05, scale), parts: IslesEcosystemFormPartV1[] = [];
  const paint = (name?: string) => name === "mark" ? form.mark ?? form.color : name === "dark" ? forms.dark : form.color;
  for (const part of [...kind.parts, ...(form.detail ? kind.details?.[form.detail] ?? [] : [])]) {
    const size: [number, number, number] = [part.s[0] * length, part.s[1] * length, part.s[2] * length], color = paint(part.paint);
    parts.push({size, at: [part.at[0] * length, part.at[1] * length, part.at[2] * length], color});
    if (part.mirror) parts.push({size, at: [-part.at[0] * length, part.at[1] * length, part.at[2] * length], color});
  }
  return {kind: form.kind, length, swims: !!kind.swims, flies: !!kind.flies, parts};
}

/** Profile of a species, or null when the data has no ecology for it. */
export function islesEcosystemProfileV1(rules: IslesEcosystemRulesV1, species: string): IslesEcosystemProfileV1 | null {
  return rules.profiles[species] ?? null;
}

/** Food web of one island: for every species living there, what it finds to eat there and who eats it there. */
export interface IslesEcosystemFoodWebV1 {
  resources: string[];
  /** Species → foods present on the island (resources written `@name`). */
  eats: Record<string, string[]>;
  /** Species or `@resource` → species of the island that eat it. */
  eatenBy: Record<string, string[]>;
}

/** Who eats what on an island. A species absent from the island is never a food there. */
export function islesEcosystemFoodWebV1(rules: IslesEcosystemRulesV1, islandId: string): IslesEcosystemFoodWebV1 {
  const island = rules.islands[islandId], web: IslesEcosystemFoodWebV1 = {resources: island?.resources ?? [], eats: {}, eatenBy: {}};
  if (!island) return web;
  for (const id of island.fauna) {
    const profile = rules.profiles[id];
    if (!profile) continue;
    const foods = [...profile.prey.filter(prey => island.fauna.includes(prey)), ...profile.resources.filter(item => island.resources.includes(item)).map(item => "@" + item)];
    web.eats[id] = foods;
    for (const food of foods) (web.eatenBy[food] ??= []).push(id);
  }
  return web;
}

/** Problems of the data, in French, empty when everything holds together: every species has an ecology with a known
 * guild, eats things that exist, finds food on each of its islands; every new species has an island and a shape. */
export function islesEcosystemValidateV1(rules: IslesEcosystemRulesV1): string[] {
  const problems: string[] = [], data = rules.data, placed = new Set<string>();
  for (const island of Object.values(rules.islands)) for (const id of island.fauna) placed.add(id);
  for (const id of Object.keys(rules.species)) {
    const profile = rules.profiles[id];
    if (!profile) { problems.push(id + " : pas d’écologie ou guilde inconnue"); continue; }
    if (!placed.has(id)) problems.push(id + " : sur aucune île");
    for (const prey of profile.prey) if (!rules.species[prey]) problems.push(id + " : mange une espèce inconnue (" + prey + ")");
    for (const item of profile.resources) if (!isRecord(data.resources[item])) problems.push(id + " : mange une ressource inconnue (" + item + ")");
    if (profile.breed.season !== YEAR_ROUND && !data.calendar.seasons.includes(profile.breed.season)) problems.push(id + " : saison de reproduction inconnue");
    if (!isRecord(data.social[profile.social])) problems.push(id + " : forme de groupe inconnue (" + profile.social + ")");
    if (!data.humans.stances[profile.humans.stance]) problems.push(id + " : rapport aux hommes inconnu (" + profile.humans.stance + ")");
    if (!data.weather.profiles[profile.weather] || !data.weather.winter[profile.winter]) problems.push(id + " : profil de météo ou d’hiver inconnu");
    if (data.species[id] && !islesEcosystemFormV1(rules, id)) problems.push(id + " : espèce nouvelle sans forme dédiée");
  }
  for (const island of Object.values(rules.islands)) {
    const web = islesEcosystemFoodWebV1(rules, island.id);
    for (const id of island.fauna) if (rules.profiles[id] && !web.eats[id]?.length) problems.push(id + " : rien à manger sur " + island.id);
  }
  for (const id of Object.keys(data.species)) if (id in (rules.species) && rules.species[id] !== data.species[id]) problems.push(id + " : déjà dans le monde vivant");
  for (const id of Object.keys(data.migrations)) if (id !== "note" && !rules.species[id]) problems.push("migration d’une espèce inconnue : " + id);
  return problems;
}

/** Where a day falls in the year. */
export interface IslesEcosystemSeasonV1 {
  /** Index and name of the season (`calendar.seasons`). */
  index: number; name: string;
  /** Year since the start, and position in the year (0 = first day of spring, 1 = the next one). */
  year: number; yearFraction: number;
  /** Position inside the season, 0..1. */
  progress: number;
}

/** Season of a game day. Day 0 is the first day of spring; a year lasts `calendar.yearDays` game days. */
export function islesEcosystemSeasonV1(rules: IslesEcosystemRulesV1, day: number): IslesEcosystemSeasonV1 {
  const calendar = rules.data.calendar, length = Math.max(1, calendar.yearDays), count = Math.max(1, calendar.seasons.length);
  const year = Math.floor(day / length), yearFraction = clamp(day / length - year, 0, 1 - 1e-9), scaled = yearFraction * count, index = Math.min(count - 1, Math.floor(scaled));
  return {index, name: calendar.seasons[index], year, yearFraction, progress: scaled - index};
}

/** Name of the season as the player reads it on an island ("nuit polaire", "saison sèche"…). */
export function islesEcosystemSeasonLabelV1(rules: IslesEcosystemRulesV1, islandId: string, day: number): string {
  const season = islesEcosystemSeasonV1(rules, day), family = rules.data.calendar.families[rules.islands[islandId]?.family ?? ""];
  return isRecord(family) ? family.label[season.index] ?? season.name : season.name;
}

/** Growth of the plants of an island on a day, 0..1, blended between the middles of two seasons. */
export function islesEcosystemPlantGrowthV1(rules: IslesEcosystemRulesV1, islandId: string, day: number): number {
  const family = rules.data.calendar.families[rules.islands[islandId]?.family ?? ""];
  if (!isRecord(family) || !family.plants.length) return 1;
  const season = islesEcosystemSeasonV1(rules, day), count = family.plants.length, shifted = season.progress - 0.5;
  const other = (season.index + (shifted < 0 ? count - 1 : 1)) % count, blend = Math.abs(shifted);
  return (family.plants[season.index] ?? 1) * (1 - blend) + (family.plants[other] ?? 1) * blend;
}

/** Whether a migratory species is on an island on a day: 1 when it is there (or never leaves), 0 when it is away. */
export function islesEcosystemPresenceV1(rules: IslesEcosystemRulesV1, species: string, islandId: string, day: number): number {
  const migration = rules.data.migrations[species];
  if (!isRecord(migration)) return 1;
  const seasons = migration.islands[islandId];
  return !seasons || seasons.includes(islesEcosystemSeasonV1(rules, day).name) ? 1 : 0;
}

/** What the player reads about the migration of a species, or null when it does not migrate. */
export function islesEcosystemMigrationTextV1(rules: IslesEcosystemRulesV1, species: string): string | null {
  const migration = rules.data.migrations[species];
  return isRecord(migration) ? migration.text : null;
}

/** Phase of the breeding cycle of a group. */
export type IslesEcosystemBreedingPhaseV1 = "repos" | "parade" | "gestation" | "petits" | "croissance";

/** Where a group is in its breeding cycle. */
export interface IslesEcosystemBreedingV1 {
  phase: IslesEcosystemBreedingPhaseV1;
  /** Position inside the phase, 0..1. */
  progress: number;
  /** What the player sees. */
  text: string;
  /** Size of the young against an adult (0 when there are none), and the shelter of the species. */
  youngScale: number; den: string;
  /** Young are alive (`petits` or `croissance`); they stay at the den (`petits` of a species with a shelter). */
  hasYoung: boolean; youngAtDen: boolean;
}

/** Shelters that are no place to stay: the young of these species follow from the first day. */
const NO_DEN = new Set(["aucun", "couche"]);

/** Breeding cycle of a species on a day: courtship in its season, then gestation or incubation, young at the den, young
 * following their mother, rest. A species that breeds all year gives each group its own date, drawn from `groupKey`;
 * a cycle longer than a year (elephant, whale) returns every two or three years, the group deciding which. */
export function islesEcosystemBreedingV1(rules: IslesEcosystemRulesV1, species: string, day: number, groupKey = ""): IslesEcosystemBreedingV1 {
  const profile = rules.profiles[species], breeding = rules.data.breeding, den = profile?.breed.den ?? "aucun";
  const rest: IslesEcosystemBreedingV1 = {phase: "repos", progress: 0, text: breeding.phases.repos ?? "", youngScale: 0, den, hasYoung: false, youngAtDen: false};
  if (!profile) return rest;
  const breed = profile.breed, calendar = rules.data.calendar, yearRound = breed.season === YEAR_ROUND;
  const fixed = breed.court + breed.carry + breed.care, years = Math.max(1, Math.ceil(fixed - 1e-9)), growth = Math.min(breed.growth, Math.max(0, years - fixed));
  const start = yearRound ? islesLookHashV1(species + "|" + groupKey, 11) * years
    : Math.max(0, calendar.seasons.indexOf(breed.season)) / Math.max(1, calendar.seasons.length) + (years > 1 ? Math.floor(islesLookHashV1(species + "|" + groupKey, 12) * years) : 0);
  const now = day / Math.max(1, calendar.yearDays), t = (((now - start) % years) + years) % years;
  const stage = (phase: IslesEcosystemBreedingPhaseV1, from: number, length: number): IslesEcosystemBreedingV1 => {
    const progress = length > 0 ? clamp((t - from) / length, 0, 1) : 0, hasYoung = phase === "petits" || phase === "croissance";
    const raised = breed.care + growth, grown = raised > 0 ? (phase === "petits" ? progress * breed.care : breed.care + progress * growth) / raised : 1;
    return {phase, progress, text: breeding.phases[phase] ?? "", den, hasYoung, youngAtDen: phase === "petits" && !NO_DEN.has(den),
      youngScale: hasYoung ? breeding.youngScale + (1 - breeding.youngScale) * grown * 0.8 : 0};
  };
  let from = 0;
  if (t < breed.court) return stage("parade", 0, breed.court);
  from += breed.court;
  if (t < from + breed.carry) return stage("gestation", from, breed.carry);
  from += breed.carry;
  if (t < from + breed.care) return stage("petits", from, breed.care);
  from += breed.care;
  if (t < from + growth) return stage("croissance", from, growth);
  return {...rest, progress: years - from - growth > 0 ? clamp((t - from - growth) / (years - from - growth), 0, 1) : 0};
}

/** Part a member plays in its group. */
export type IslesEcosystemRoleV1 = "adulte" | "mère" | "jeune";

/** One member of a group: its part, its size against an adult, and whether it keeps to the den. */
export interface IslesEcosystemMemberV1 { role: IslesEcosystemRoleV1; scale: number; atDen: boolean; label: string }

/** Part of the member `index` of a group of `size` on a day. While young are alive, the last members of the group are
 * the young and the ones before them their mothers; a lone animal is a mother with young at the den on the draw of its
 * group. Pure: the same group has the same family on every client, and the ids of islesFaunaV1 are untouched. */
export function islesEcosystemMemberV1(rules: IslesEcosystemRulesV1, species: string, groupKey: string, index: number, size: number, day: number): IslesEcosystemMemberV1 {
  const profile = rules.profiles[species], label = rules.species[species]?.label ?? species, adult: IslesEcosystemMemberV1 = {role: "adulte", scale: 1, atDen: false, label};
  if (!profile) return adult;
  const cycle = islesEcosystemBreedingV1(rules, species, day, groupKey);
  if (!cycle.hasYoung) return adult;
  const breeding = rules.data.breeding, breedingShare = breeding.femaleShare * profile.breed.fertility;
  const mother: IslesEcosystemMemberV1 = {role: "mère", scale: 1, atDen: cycle.youngAtDen, label: label + " (mère suitée)"};
  if (size <= 1) return islesLookHashV1(species + "|" + groupKey, 13) < breedingShare ? mother : adult;
  const litter = (profile.breed.litter[0] + (profile.breed.litter[1] ?? profile.breed.litter[0])) / 2;
  const mothers = Math.max(1, Math.round(size * breedingShare / (1 + Math.min(litter, 2))));
  const young = Math.min(Math.floor(size * breeding.maxYoungShare), Math.max(1, Math.round(mothers * Math.min(litter, 3))));
  if (index >= size - young) return {role: "jeune", scale: cycle.youngScale, atDen: cycle.youngAtDen, label: label + " (jeune)"};
  return index >= size - young - mothers ? mother : adult;
}

/** Honour lost for a kill the code of the hunt forbids: a young, a mother with young, a protected species.
 * Null when the kill is clean (the honour of the species is then the business of islesFaunaV1). */
export function islesEcosystemKillHonorV1(rules: IslesEcosystemRulesV1, species: string, role: IslesEcosystemRoleV1): {honor: number; reason: "young" | "mother" | "protected"; text: string} | null {
  const honor = rules.data.honor, profile = rules.profiles[species], reason = role === "jeune" ? "young" : role === "mère" ? "mother" : profile?.protected ? "protected" : null;
  if (!reason) return null;
  const factor = honor.classFactor[rules.species[species]?.class ?? ""] ?? honor.classFactor.default ?? 1;
  const base = honor[reason] + (reason !== "protected" && profile?.protected ? honor.protected : 0);
  return {honor: Math.round(base * factor), reason, text: honor.text[reason] ?? ""};
}

/** Where a predator is between two meals. */
export interface IslesEcosystemHuntCycleV1 {
  phase: "repu" | "quete" | "affame" | "famine";
  /** It looks for a prey now; out of its hours too (`anyHour`). */
  hunts: boolean; anyHour: boolean;
  /** Factor on the distance at which it picks a prey (`predation.meters` of islesFaunaV1). */
  rangeFactor: number;
  mode: string; text: string;
}

/** Hunting cycle of a species, `hoursSinceMeal` game hours after its last meal: sated, then looking for a prey, then
 * hungry (it hunts at any hour and from farther), then starving (it turns to livestock and camps). */
export function islesEcosystemHuntCycleV1(rules: IslesEcosystemRulesV1, species: string, hoursSinceMeal: number): IslesEcosystemHuntCycleV1 {
  const hunt = rules.data.hunt, profile = rules.profiles[species], meal = Math.max(0.1, profile?.hunt.mealHours ?? 1), mode = profile?.hunt.mode ?? "";
  const phase = hoursSinceMeal < meal * hunt.satedShare ? "repu" : hoursSinceMeal < meal ? "quete" : hoursSinceMeal < meal * hunt.starvingShare ? "affame" : "famine";
  return {phase, hunts: phase !== "repu", anyHour: phase === "affame" || phase === "famine", rangeFactor: phase === "repu" ? 0 : phase === "quete" ? hunt.sightedRange : hunt.hungryRange, mode, text: hunt.phases[phase] ?? ""};
}

/** What a species is doing at a place and a time. */
export interface IslesEcosystemActivityV1 {
  /** On the island in this season (a migrant may be away). */
  present: boolean;
  /** Out and about. */
  active: boolean;
  /** How much of the population is out, 0 (hidden) to 1 and beyond (the frogs under the rain). */
  level: number;
  behaviour: "migration" | "hibernation" | "abri" | "repos" | "parade" | "petits" | "quete" | "ordinaire";
  /** What the player reads. */
  text: string;
}

/** Rhythm of a species: its hours (day, night, dawn and dusk), the season (migration, winter sleep on a cold island),
 * the weather (shelter in a storm, frogs out in the rain) and its hunger (a hungry hunter goes out at any hour). */
export function islesEcosystemActivityV1(rules: IslesEcosystemRulesV1, species: string,
  at: {islandId: string; hour: number; day: number; weatherType?: string; hoursSinceMeal?: number; groupKey?: string}): IslesEcosystemActivityV1 {
  const profile = rules.profiles[species], data = rules.data;
  if (!profile) return {present: true, active: true, level: 1, behaviour: "ordinaire", text: ""};
  if (!islesEcosystemPresenceV1(rules, species, at.islandId, at.day)) return {present: false, active: false, level: 0, behaviour: "migration", text: islesEcosystemMigrationTextV1(rules, species) ?? ""};
  const season = islesEcosystemSeasonV1(rules, at.day), family = data.calendar.families[rules.islands[at.islandId]?.family ?? ""];
  const winter = isRecord(family) && family.cold && season.index === data.calendar.seasons.length - 1 ? data.weather.winter[profile.winter] : undefined;
  if (Array.isArray(winter) && winter[0] <= 0) return {present: true, active: false, level: 0, behaviour: "hibernation", text: winter[1]};
  const sky = at.weatherType ? data.weather.profiles[profile.weather]?.[at.weatherType] : undefined;
  const cycle = at.hoursSinceMeal === undefined ? null : islesEcosystemHuntCycleV1(rules, species, at.hoursSinceMeal);
  const inHours = islesFaunaActiveV1(profile.active, at.hour) || !!cycle?.anyHour;
  const level = (inHours ? 1 : 0) * (Array.isArray(winter) ? winter[0] : 1) * (sky ? sky[0] : 1) * (cycle?.phase === "repu" ? 0.3 : 1);
  if (sky && sky[0] <= 0.2) return {present: true, active: level > 0, level, behaviour: "abri", text: sky[1]};
  if (!inHours) return {present: true, active: false, level: 0, behaviour: "repos", text: "se repose : ce n’est pas son heure (" + profile.active + ")"};
  const breeding = islesEcosystemBreedingV1(rules, species, at.day, at.groupKey ?? "");
  if (breeding.phase === "parade" || breeding.phase === "petits") return {present: true, active: true, level, behaviour: breeding.phase, text: breeding.text};
  if (cycle && cycle.phase !== "repu" && profile.prey.length) return {present: true, active: true, level, behaviour: "quete", text: cycle.text};
  return {present: true, active: level > 0, level, behaviour: "ordinaire", text: sky ? sky[1] : Array.isArray(winter) ? winter[1] : profile.hunt.mode};
}

/** Answer of an animal to a person or to the hunter. */
export interface IslesEcosystemReactionV1 { reaction: "ignore" | "fuite" | "menace" | "attaque" | "alerte" | "ecart" | "pillage"; text: string }

/** How a species answers a person at `distance` metres: flight, threat, attack, a guard dog's alarm, a commensal that
 * barely steps aside, a raider at the bins. A mother defends from farther; a hungry or wounded hunter attacks; an armed
 * person is fled from farther. `stance` comes from the data, never from the code. */
export function islesEcosystemHumanReactionV1(rules: IslesEcosystemRulesV1, species: string,
  ctx: {distance: number; armed?: boolean; hasYoung?: boolean; hurt?: boolean; hunger?: IslesEcosystemHuntCycleV1["phase"]}): IslesEcosystemReactionV1 {
  const humans = rules.data.humans, profile = rules.profiles[species], stance = profile?.humans.stance ?? "fuite", text = humans.stances[stance] ?? "";
  const hungry = ctx.hunger === "affame" || ctx.hunger === "famine", flee = (profile?.humans.flee ?? 30) * (ctx.armed ? humans.armedFleeFactor : 1);
  const make = (reaction: IslesEcosystemReactionV1["reaction"]): IslesEcosystemReactionV1 => ({reaction, text});
  switch (stance) {
    case "attaque": {
      const reach = humans.guardRadius * (hungry ? humans.hungryAttackFactor : 1) * (ctx.hasYoung ? humans.youngDefenseFactor : 1);
      return ctx.distance > reach ? make("ignore") : make(hungry || ctx.hurt || ctx.hasYoung ? "attaque" : "menace");
    }
    case "défense": {
      const reach = flee * (ctx.hasYoung ? humans.youngDefenseFactor : 1);
      return ctx.distance > reach ? make("ignore") : make(ctx.hurt || (ctx.hasYoung && ctx.distance < reach / 2) ? "attaque" : "menace");
    }
    case "domestique": return make(ctx.distance <= humans.guardRadius && profile?.guards ? "alerte" : "ignore");
    case "commensal": return make(ctx.distance <= flee ? "ecart" : "ignore");
    case "indifférent": return make(ctx.hurt && ctx.distance <= humans.guardRadius ? "fuite" : "ignore");
    case "ravageur": return make(ctx.distance <= flee ? "fuite" : hungry ? "pillage" : "ignore");
    default: return make(ctx.distance <= flee ? "fuite" : "ignore");
  }
}

/** How a species lives together. */
export interface IslesEcosystemGroupV1 { kind: string; label: string; shape: string; spread: number; alarm: boolean; sentinel: boolean; territory: number }

/** Group life of a species: herd, pack, school, flock, pair or loner, its territory in metres, whether an alarm spreads
 * and whether a sentinel watches while the others feed. */
export function islesEcosystemGroupV1(rules: IslesEcosystemRulesV1, species: string): IslesEcosystemGroupV1 {
  const profile = rules.profiles[species], kind = profile?.social ?? "solitaire", spec = rules.data.social[kind];
  return isRecord(spec) ? {kind, ...spec, territory: profile?.territory ?? 0} : {kind, label: kind, shape: "point", spread: 0, alarm: false, sentinel: false, territory: profile?.territory ?? 0};
}

/** Places of the `count` members of a group around its centre, in metres (`y`: height in a school or a flock), for an
 * animal `bodyMeters` long: a sheet for a herd, a crescent for a pack, a ball for a school, a line for a covey.
 * The member 0 of a group with a sentinel stands apart. Deterministic from `groupKey`. */
export function islesEcosystemFormationV1(rules: IslesEcosystemRulesV1, species: string, count: number, groupKey: string, bodyMeters = 1): {x: number; y: number; z: number; sentinel: boolean}[] {
  const group = islesEcosystemGroupV1(rules, species), gap = Math.max(0.5, group.spread * bodyMeters), out: {x: number; y: number; z: number; sentinel: boolean}[] = [];
  const draw = (index: number, channel: number) => islesLookHashV1(groupKey + "|" + index, channel);
  for (let i = 0; i < count; i++) {
    let x = 0, y = 0, z = 0;
    if (group.shape === "paire") x = (i % 2 ? 1 : -1) * gap / 2 * (1 + Math.floor(i / 2));
    else if (group.shape === "file") z = -i * gap;
    else if (group.shape === "croissant") { const angle = count > 1 ? (i / (count - 1) - 0.5) * Math.PI * 0.9 : 0, radius = gap * Math.max(1, count / 3); x = Math.sin(angle) * radius; z = Math.cos(angle) * radius - radius; }
    else if (group.shape !== "point") {
      const radius = gap * Math.sqrt(count) * (group.shape === "boule" ? 0.45 : 0.6) * Math.sqrt(draw(i, 21)), angle = draw(i, 22) * Math.PI * 2;
      x = Math.cos(angle) * radius; z = Math.sin(angle) * radius;
      if (group.shape === "boule") y = (draw(i, 23) - 0.5) * gap * Math.sqrt(count) * 0.5;
    }
    const sentinel = group.sentinel && i === 0 && count > 2;
    if (sentinel) { x = gap * Math.sqrt(count) * 0.8; z = 0; y = 0; }
    out.push({x, y, z, sentinel});
  }
  return out;
}
