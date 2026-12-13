/** The Isles V1 · the residents of the archipelago: who lives where, with whom, and what each one does hour by hour
 * (app/game/data/islesResidentsV1.json; owner decisions of 13 December 2026, answers 10, 11, 12, 26 and 28).
 * islesPeopleV1 peoples the cells around the hunter with anonymous types; this module gives the islands a memory:
 * every residential zone has households drawn from the seed, every resident a stable identity (name, age, home, job,
 * family links) and a full timetable (home, work or school, meals, leisure, sleep, days off).
 * Children live here like everybody else and no function of this module can target or hurt them.
 * Pure and deterministic: no engine, no machine clock, no Math.random. Same seed, same zone, same people. */

/** The age under which a resident is a minor the code protects, whatever the data says: a safety floor, not a tuning value. */
export const ISLES_RESIDENTS_MINOR_AGE_V1 = 18;

/** A zone anchor as the residents need it. `islesResidentsSitesV1` builds the list from the streamed world. */
export interface IslesResidentsSiteV1 { id: string; x: number; z: number; islandId: string; stamp: string }

export type IslesResidentAgeGroupV1 = "enfant" | "adolescent" | "adulte" | "ancien";
/** The families of humans of answer 11: trades, ages of life, outcasts, armed forces, rescue. */
export type IslesResidentFamilyV1 = "metier" | "famille" | "marginal" | "force" | "secours";
export type IslesResidentRoleV1 = "chef" | "conjoint" | "enfant" | "aieul" | "colocataire";

/** One block of a timetable: [from, to, activity, place, "ensemble"?], decimal hours of the schedule's own day. */
export type IslesScheduleBlockV1 = [number, number, string, string, string?];

/** One timetable of the data. `decalage`: real hour at which its day starts (night workers); `repos` may name another schedule. */
export interface IslesScheduleV1 {
  label: string; decalage?: number;
  rythme: {type: "semaine" | "rotation" | "continu"; on?: number; off?: number};
  travail: IslesScheduleBlockV1[]; repos?: IslesScheduleBlockV1[] | string;
}

/** One occupation of the data. `type` is a type of the `people` section (or the children's type). */
export interface IslesOccupationV1 {
  label: string; famille: IslesResidentFamilyV1; type: string; horaire: string | Record<string, number>; lieux: string[]; ages: [number, number];
  dehors?: boolean; mobile?: boolean; sansToit?: boolean; tenue: string; modele?: string;
}

/** Where residents of a stamp live: households, radius of the neighbourhood (m), weights of compositions and of adult occupations. */
export interface IslesHousingV1 { households: number; radius: number; compositions: Record<string, number>; occupations: Record<string, number> }

/** A kind of destination: stamps looked for on the island, radius around the anchor (m), how many of the nearest are considered. */
export interface IslesPlaceRuleV1 { stamps?: string[]; radius: number; nearest: number }

/** One set of clothes: colours and headgear put on an existing model (fields of IslesPersonLookV1). */
export interface IslesOutfitSetV1 { label: string; description?: string; coats: string[]; legs?: string[]; hat?: string }

/** The protection of children, read by every module of the residents. */
export interface IslesResidentsChildrenV1 {
  protectedBelowAge: number; accompaniedBelowAge: number; shelterAlertLevel: number; peopleType: string;
  proposedType: {label: string; armed: boolean; health: number; speed: number};
  heightByAge: [number, number][]; reactions: Record<string, number>; frightStimuli: string[]; sightMeters: number;
  consequences: Record<string, {label: string; honor: number; alert: "max" | number; panic: boolean; panicMeters: number}>;
}

/** The sections of app/game/data/islesResidentsV1.json this module reads (pass the whole file). Records may carry a `note` string. */
export interface IslesResidentsRulesV1 {
  calendar: {daysPerWeek: number; weekendDays: number[]; jitterMinutes: number; mourningDays: number};
  children: IslesResidentsChildrenV1;
  ageGroups: Record<IslesResidentAgeGroupV1, {label: string; from: number; to: number}>;
  names: {given: string[]; family: string[]; reserved: string[]; sharedNameShare: number};
  compositions: Record<string, {label: string; homogene?: boolean; members: {role: IslesResidentRoleV1; count: [number, number]}[]}>;
  kinship: {partnerGap: number; parentGap: [number, number]; elderGap: [number, number]; elderOccupation: string; childOccupation: string; teenOccupation: string};
  housing: Record<string, IslesHousingV1 | string>;
  places: Record<string, IslesPlaceRuleV1 | string | number>;
  hobbies: Record<string, {label: string; weight: number; peopleType?: string; tenue?: string; stamps?: string[]} | string>;
  activities: Record<string, {label: string; interieur?: boolean; dehors?: boolean; eveille: boolean; tenue: string} | string>;
  shelter: {alertLevel: number; replace: string[]; rainReplace: string[]; childReplace: string[]};
  schedules: Record<string, IslesScheduleV1 | string>;
  occupations: Record<string, IslesOccupationV1 | string>;
  temperaments: {byFamily: Record<string, Record<string, number>>; byOccupation: Record<string, Record<string, number>>; parent: Record<string, number>};
  outfits: {defaults: Record<string, string>; meteo: Record<string, {label: string; coats: string[]; hat?: string}>; sets: Record<string, IslesOutfitSetV1>};
}

/** A place a resident goes to: the zone it stands in and its point, in metres. */
export interface IslesResidentPlaceV1 { siteId: string; x: number; z: number }

/** A persistent resident. Plain data, a pure function of the seed and the zone: it need not be saved. */
export interface IslesResidentV1 {
  /** `<zone>#<household>.<member>`. */
  id: string;
  householdId: string; householdIndex: number;
  zoneId: string; islandId: string;
  /** Position in `roster.residents`, and in the household. */
  index: number; member: number;
  givenName: string; familyName: string;
  /** Given name then family name. */
  name: string;
  age: number; ageGroup: IslesResidentAgeGroupV1;
  /** Under 18: never targetable, never hurt, never a host. */
  minor: boolean;
  role: IslesResidentRoleV1;
  occupation: string; family: IslesResidentFamilyV1;
  /** Type of the `people` section the resident is drawn and behaves as. */
  peopleType: string;
  schedule: string;
  hobby: string | null;
  /** Character read by islesResidentsReactionsV1. */
  temperament: string;
  /** Own seed: every later draw about this resident derives from it. */
  seed: number;
  partnerId: string | null; parentIds: string[]; childIds: string[]; housemateIds: string[];
  /** `logement`, `travail`, `ecole`, `loisir`, `courses`, `sortie`, `culte`. */
  places: Record<string, IslesResidentPlaceV1>;
}

/** People who share a home. */
export interface IslesHouseholdV1 {
  id: string; index: number; zoneId: string; islandId: string;
  composition: string; familyName: string;
  home: IslesResidentPlaceV1;
  /** Where the household goes out together. */
  outing: IslesResidentPlaceV1;
  /** Hours added to the clock for the whole household: nobody leaves at the very same minute as the neighbours. */
  jitterHours: number;
  /** Positions of its members in `roster.residents`. */
  members: number[];
}

/** Everybody who lives in one zone. */
export interface IslesResidentsRosterV1 { zoneId: string; islandId: string; stamp: string; seed: number; households: IslesHouseholdV1[]; residents: IslesResidentV1[] }

/** Game time. `day` counts whole days since the start; day 0 is a Monday unless `weekday` (0 = Monday) says what `day` is. */
export interface IslesResidentsClockV1 { hour: number; day?: number; weekday?: number }

/** What changes a timetable from outside: the alert of the island, a curfew, rain, and the dead (resident id → day of the death). */
export interface IslesResidentsContextV1 { alertLevel?: number; curfew?: boolean; rain?: boolean; deceased?: Record<string, number> }

/** What a resident is doing at a given time. */
export interface IslesResidentActivityV1 {
  residentId: string;
  activity: string;
  /** French text for the player ("dort", "est en classe"…). */
  label: string;
  /** Kind of place of the block, and the zone and point where the resident is. */
  place: string; siteId: string; x: number; z: number;
  /** Under a roof: only visible to who enters the building. */
  interior: boolean;
  awake: boolean;
  /** Moment of the wardrobe (`nuit`, `travail`, `ville`…): pass it to islesResidentOutfitV1. */
  tenue: string;
  /** Type of the `people` section the resident looks like right now (a jogger while jogging). */
  peopleType: string;
  /** 0..1 through the current block (the share of the way on a `trajet`). */
  progress: number;
  /** A working day of the resident's rhythm (false on days off). */
  workDay: boolean;
  /** At work on a round or aboard a vehicle rather than at a fixed post. */
  mobile: boolean;
  /** Out with the household. */
  together: boolean;
  /** Who watches over a child outside: an adult of the household, or the school pick-up; null when alone or indoors. */
  accompaniedBy: string | null; escort: "famille" | "ramassage" | null;
  /** Kept indoors by the alert, the curfew, the rain or a mourning. */
  sheltered: boolean;
}

/** The clothes of a resident at a given moment: colours for an existing model. `scale` shrinks a child. */
export interface IslesResidentOutfitV1 { set: string; label: string; description: string; coat: string; legs: string | null; hat: string | null;
  model: string | null; scale: number; weather: string | null }

/** What the residents module remembers between sessions (answer 45): the dead do not come back. Plain data. */
export interface IslesResidentsStateV1 { deceased: Record<string, number> }

/** Deterministic 32-bit hash of four integers. */
export function islesResidentsHashV1(a: number, b: number, c: number, d: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519) ^ Math.imul(d | 0, 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Deterministic hash of a string (zone and resident ids). */
export function islesResidentsTextHashV1(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A value in [0, 1) drawn from a seed and a salt, without any state. */
export function islesResidentsUnitV1(seed: number, salt: number): number {
  return islesResidentsHashV1(seed, salt, 7919, 104729) / 4294967296;
}

/** Entries of a data record that are objects: the `note` strings and loose numbers are skipped. */
export function islesResidentsEntriesV1<T>(record: Record<string, T | string | number | null> | undefined): [string, T][] {
  return Object.entries(record ?? {}).filter(([, value]) => typeof value === "object" && value !== null && !Array.isArray(value)) as [string, T][];
}

/** One weighted pick: `unit` in [0, 1). Null when nothing has a positive weight. */
export function islesResidentsPickV1(weights: Record<string, number>, unit: number): string | null {
  const keys = Object.keys(weights).filter(key => weights[key] > 0);
  if (!keys.length) return null;
  let roll = unit * keys.reduce((sum, key) => sum + weights[key], 0), pick = 0;
  while (pick < keys.length - 1 && (roll -= weights[keys[pick]]) >= 0) pick++;
  return keys[pick];
}

function draw(holder: {rng: number}): number {
  holder.rng = (holder.rng + 0x6D2B79F5) | 0;
  let v = Math.imul(holder.rng ^ (holder.rng >>> 15), 1 | holder.rng);
  v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
  return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
}

const objectOf = <T>(value: T | string | number | undefined): T | undefined => typeof value === "object" && value !== null ? value : undefined;
const mod = (value: number, by: number): number => ((value % by) + by) % by;
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** The age under which the data and the code protect a resident: never below 18. */
export function islesResidentsMinorAgeV1(rules: Pick<IslesResidentsRulesV1, "children">): number {
  return Math.max(ISLES_RESIDENTS_MINOR_AGE_V1, rules.children.protectedBelowAge || 0);
}

function ageGroupOf(rules: IslesResidentsRulesV1, age: number): IslesResidentAgeGroupV1 {
  if (age <= rules.ageGroups.enfant.to) return "enfant";
  if (age <= rules.ageGroups.adolescent.to) return "adolescent";
  return age >= rules.ageGroups.ancien.from ? "ancien" : "adulte";
}

/** Zone anchors of the streamed world with the id of their island (the world of createArchipelagoWorldV1 fits as it is). */
export function islesResidentsSitesV1(world: {sites: {id: string; x: number; z: number; stamp: string}[];
  placeAt(x: number, z: number): {islandId: string} | null}): IslesResidentsSiteV1[] {
  const sites: IslesResidentsSiteV1[] = [];
  for (const site of world.sites) {
    const place = world.placeAt(site.x, site.z);
    if (place) sites.push({id: site.id, x: site.x, z: site.z, islandId: place.islandId, stamp: site.stamp});
  }
  return sites;
}

/** Everybody who lives in a zone: households drawn from the seed and the zone alone, in the numbers and proportions the data
 * gives to the stamp of the zone. A zone whose stamp has no housing has an empty roster: people only come there to work.
 * Each resident gets a name, an age, an occupation, family links, and the places of a whole life on the same island
 * (work, school, leisure, shops, evenings out, worship). Deterministic and without memory: call it again, get the same people. */
export function islesResidentsRosterV1(rules: IslesResidentsRulesV1, sites: readonly IslesResidentsSiteV1[], zoneId: string, seed: number): IslesResidentsRosterV1 {
  const site = sites.find(item => item.id === zoneId);
  const roster: IslesResidentsRosterV1 = {zoneId, islandId: site?.islandId ?? "", stamp: site?.stamp ?? "", seed, households: [], residents: []};
  const housing = site ? objectOf<IslesHousingV1>(rules.housing[site.stamp]) : undefined;
  if (!site || !housing) return roster;
  const island = sites.filter(item => item.islandId === site.islandId), zoneHash = islesResidentsTextHashV1(zoneId);
  const family = rules.names.family.filter(name => !rules.names.reserved.includes(name)), minorAge = islesResidentsMinorAgeV1(rules);
  const groups = rules.ageGroups, kin = rules.kinship;
  for (let h = 0; h < housing.households; h++) {
    const holder = {rng: islesResidentsHashV1(seed, zoneHash, h, 9173)}, random = () => draw(holder);
    const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
    const around = (center: {x: number; z: number}, radius: number) => {
      const angle = random() * Math.PI * 2, far = Math.sqrt(random()) * radius;
      return {x: center.x + Math.cos(angle) * far, z: center.z + Math.sin(angle) * far};
    };
    const home: IslesResidentPlaceV1 = {siteId: zoneId, ...around(site, housing.radius)};
    /** A destination of this kind for someone of this home: one of the nearest zones of the island with a wanted stamp, else the home zone. */
    const resolve = (rule: IslesPlaceRuleV1 | undefined, stamps: readonly string[] | undefined): IslesResidentPlaceV1 => {
      const wanted = stamps ?? rule?.stamps ?? [], radius = rule?.radius ?? 0;
      const found = island.filter(item => wanted.includes(item.stamp))
        .sort((a, b) => Math.hypot(a.x - home.x, a.z - home.z) - Math.hypot(b.x - home.x, b.z - home.z) || (a.id < b.id ? -1 : 1))
        .slice(0, Math.max(1, rule?.nearest ?? 1));
      const target = found.length ? found[Math.floor(random() * found.length)] : site;
      return {siteId: target.id, ...around(target, radius)};
    };
    const place = (id: string) => objectOf<IslesPlaceRuleV1>(rules.places[id]);
    const familyName = family[Math.floor(random() * family.length)] ?? "";
    const compositionId = islesResidentsPickV1(housing.compositions, random()) ?? Object.keys(rules.compositions)[0];
    const composition = rules.compositions[compositionId];
    const household: IslesHouseholdV1 = {id: zoneId + "#" + h, index: h, zoneId, islandId: site.islandId, composition: compositionId, familyName, home,
      outing: resolve(place("loisir"), undefined), jitterHours: (random() * 2 - 1) * rules.calendar.jitterMinutes / 60, members: []};
    const shared = composition?.homogene ? islesResidentsPickV1(housing.occupations, random()) : null;
    const adults: IslesResidentV1[] = [];
    const add = (role: IslesResidentRoleV1, occupationId: string, age: number, name: string): IslesResidentV1 | null => {
      const occupation = objectOf<IslesOccupationV1>(rules.occupations[occupationId]);
      if (!occupation) return null;
      const member = household.members.length, index = roster.residents.length, id = household.id + "." + member;
      const minor = age < minorAge, ageGroup = ageGroupOf(rules, age), own = islesResidentsHashV1(seed, zoneHash, h * 31 + member, 5417);
      const givenName = rules.names.given[Math.floor(random() * rules.names.given.length)] ?? "";
      const schedule = typeof occupation.horaire === "string" ? occupation.horaire : islesResidentsPickV1(occupation.horaire, random()) ?? "bureau";
      const hobbies: Record<string, number> = {};
      for (const [key, hobby] of islesResidentsEntriesV1<{weight: number}>(rules.hobbies)) hobbies[key] = hobby.weight;
      const hobby = ageGroup === "enfant" ? null : islesResidentsPickV1(hobbies, random());
      const hobbyStamps = hobby ? objectOf<{stamps?: string[]}>(rules.hobbies[hobby])?.stamps : undefined;
      const liked = hobbyStamps && island.some(item => hobbyStamps.includes(item.stamp)) ? hobbyStamps : undefined;
      const resident: IslesResidentV1 = {id, householdId: household.id, householdIndex: h, zoneId, islandId: site.islandId, index, member,
        givenName, familyName: name, name: givenName + " " + name, age, ageGroup, minor, role, occupation: occupationId, family: occupation.famille,
        peopleType: ageGroup === "enfant" ? rules.children.peopleType : occupation.type, schedule, hobby,
        temperament: "", seed: own, partnerId: null, parentIds: [], childIds: [], housemateIds: [],
        places: {logement: home, travail: resolve(place("travail"), occupation.lieux.length ? occupation.lieux : [site.stamp]), ecole: resolve(place("ecole"), undefined),
          loisir: resolve(place("loisir"), liked), courses: resolve(place("courses"), undefined), sortie: resolve(place("sortie"), undefined),
          culte: resolve(place("culte"), undefined)}};
      household.members.push(index); roster.residents.push(resident);
      return resident;
    };
    const adult = (role: IslesResidentRoleV1, near?: IslesResidentV1): IslesResidentV1 | null => {
      const occupationId = shared ?? islesResidentsPickV1(housing.occupations, random());
      const occupation = occupationId ? objectOf<IslesOccupationV1>(rules.occupations[occupationId]) : undefined;
      if (!occupationId || !occupation) return null;
      const low = Math.max(minorAge, occupation.ages[0]), high = Math.max(low, occupation.ages[1]);
      const age = near ? clamp(near.age + Math.round((random() * 2 - 1) * kin.partnerGap), low, high) : between(low, high);
      const name = role === "colocataire" || (role === "conjoint" && random() >= rules.names.sharedNameShare)
        ? family[Math.floor(random() * family.length)] ?? familyName : familyName;
      return add(role, occupationId, age, name);
    };
    const couple = (a: IslesResidentV1 | null, b: IslesResidentV1 | null) => { if (a && b) { a.partnerId = b.id; b.partnerId = a.id; } };
    let chef: IslesResidentV1 | null = null, elder: IslesResidentV1 | null = null;
    for (const spec of composition?.members ?? []) {
      const count = between(spec.count[0], spec.count[1]);
      for (let n = 0; n < count; n++) {
        if (spec.role === "chef") { chef = adult("chef"); if (chef) adults.push(chef); }
        else if (spec.role === "conjoint") { const partner = adult("conjoint", chef ?? undefined); couple(chef, partner); if (partner) adults.push(partner); }
        else if (spec.role === "colocataire") { const mate = adult("colocataire"); if (mate) adults.push(mate); }
        else if (spec.role === "aieul") {
          const base = elder ? clamp(elder.age + Math.round((random() * 2 - 1) * kin.partnerGap), groups.ancien.from, groups.ancien.to)
            : chef ? clamp(chef.age + between(kin.elderGap[0], kin.elderGap[1]), groups.ancien.from, groups.ancien.to) : between(groups.ancien.from, groups.ancien.to);
          const made = add("aieul", kin.elderOccupation, base, familyName);
          if (made && elder) couple(elder, made);
          if (made && chef) { made.childIds.push(chef.id); chef.parentIds.push(made.id); }
          if (made) { elder = elder ?? made; adults.push(made); }
        } else if (spec.role === "enfant") {
          const parents = adults.filter(item => item.role === "chef" || item.role === "conjoint");
          if (!parents.length) continue;
          const youngest = Math.min(...parents.map(item => item.age));
          const low = Math.max(groups.enfant.from, youngest - kin.parentGap[1]), high = Math.min(minorAge - 1, youngest - kin.parentGap[0]);
          if (low > high) continue;
          const age = between(low, high);
          const child = add("enfant", age <= groups.enfant.to ? kin.childOccupation : kin.teenOccupation, age, familyName);
          if (child) for (const parent of parents) { child.parentIds.push(parent.id); parent.childIds.push(child.id); }
        }
      }
    }
    const members = household.members.map(index => roster.residents[index]);
    const hasChild = members.some(item => item.minor);
    for (const item of members) {
      item.housemateIds = members.filter(other => other !== item).map(other => other.id);
      if (item.ageGroup === "enfant") { item.temperament = "enfant"; continue; }
      const weights = {...(rules.temperaments.byOccupation[item.occupation] ?? rules.temperaments.byFamily[item.family] ?? {})};
      if (hasChild && !item.minor) for (const [key, weight] of Object.entries(rules.temperaments.parent)) weights[key] = (weights[key] ?? 0) + weight;
      item.temperament = islesResidentsPickV1(weights, islesResidentsUnitV1(item.seed, 11)) ?? "craintif";
    }
    if (household.members.length) roster.households.push(household);
  }
  // Households that stayed empty are dropped: renumber the index each resident keeps of its household.
  roster.households.forEach((household, index) => { household.index = index; for (const member of household.members) roster.residents[member].householdIndex = index; });
  return roster;
}

/** The resident of this id in a roster, or undefined. */
export function islesResidentByIdV1(roster: IslesResidentsRosterV1, id: string): IslesResidentV1 | undefined {
  return roster.residents.find(resident => resident.id === id);
}

/** Whether a resident may ever be aimed at, locked on or struck: never a minor. The integrator asks before every targeting. */
export function islesResidentTargetableV1(rules: Pick<IslesResidentsRulesV1, "children">, resident: Pick<IslesResidentV1, "age" | "minor">): boolean {
  return !resident.minor && resident.age >= islesResidentsMinorAgeV1(rules);
}

/** Damage a resident may receive: the amount for an adult, always 0 for a minor. */
export function islesResidentDamageV1(rules: Pick<IslesResidentsRulesV1, "children">, resident: Pick<IslesResidentV1, "age" | "minor">, amount: number): number {
  return islesResidentTargetableV1(rules, resident) && Number.isFinite(amount) ? Math.max(0, amount) : 0;
}

/** Nothing remembered yet. */
export function createIslesResidentsStateV1(): IslesResidentsStateV1 { return {deceased: {}}; }

/** Remembers the death of a resident on a given day: it will not be met again and its relatives mourn. A minor is never
 * recorded: the state is returned unchanged. Pure. */
export function islesResidentsRecordDeathV1(state: IslesResidentsStateV1, rules: Pick<IslesResidentsRulesV1, "children">, resident: IslesResidentV1, day: number): IslesResidentsStateV1 {
  if (!islesResidentTargetableV1(rules, resident) || state.deceased[resident.id] !== undefined) return state;
  return {...state, deceased: {...state.deceased, [resident.id]: Math.floor(day)}};
}

function listsOf(rules: IslesResidentsRulesV1, schedule: IslesScheduleV1): {work: IslesScheduleBlockV1[]; rest: IslesScheduleBlockV1[]} {
  const rest = typeof schedule.repos === "string" ? objectOf<IslesScheduleV1>(rules.schedules[schedule.repos])?.repos : schedule.repos;
  return {work: schedule.travail, rest: Array.isArray(rest) ? rest : schedule.travail};
}

/** What a resident does at a given time, where, in which clothes and with whom. Null for a resident the state knows dead
 * or whose data is missing. The household's own offset shifts the whole day; a night worker's day starts at noon; days off
 * follow the rhythm of the schedule (week-end, rotation, none). On a `trajet` the position goes from the previous place to
 * the next. The alert, a curfew and the rain send people home; a child is brought indoors as soon as the alert rises, and
 * a young child only goes out with an adult of the household. Pure. */
export function islesResidentActivityV1(rules: IslesResidentsRulesV1, roster: IslesResidentsRosterV1, resident: IslesResidentV1,
  clock: IslesResidentsClockV1, context: IslesResidentsContextV1 = {}): IslesResidentActivityV1 | null {
  const schedule = objectOf<IslesScheduleV1>(rules.schedules[resident.schedule]), occupation = objectOf<IslesOccupationV1>(rules.occupations[resident.occupation]);
  const household = roster.households[resident.householdIndex];
  if (!schedule || !occupation || !household || context.deceased?.[resident.id] !== undefined) return null;
  const day = clock.day ?? 0, absolute = day * 24 + clock.hour + household.jitterHours - (schedule.decalage ?? 0);
  const dayIndex = Math.floor(absolute / 24), hour = absolute - dayIndex * 24, week = Math.max(1, rules.calendar.daysPerWeek);
  const weekday = mod((clock.weekday ?? day) + dayIndex - day, week);
  const rhythm = schedule.rythme, cycle = (rhythm.on ?? 0) + (rhythm.off ?? 0);
  const rest = rhythm.type === "semaine" ? rules.calendar.weekendDays.includes(weekday)
    : rhythm.type === "rotation" && cycle > 0 ? mod(dayIndex + resident.seed % cycle, cycle) >= (rhythm.on ?? 0) : false;
  const lists = listsOf(rules, schedule), list = rest ? lists.rest : lists.work;
  let at = list.findIndex(block => hour >= block[0] && hour < block[1]);
  if (at < 0) at = list.length - 1;
  const block = list[at];
  if (!block) return null;
  const home = resident.places.logement, spread = typeof rules.places.ensembleSpread === "number" ? rules.places.ensembleSpread : 0;
  const spot = (placeId: string, together: boolean): IslesResidentPlaceV1 => {
    if (together && placeId === "loisir") {
      const angle = resident.member * 2.399963;
      return {siteId: household.outing.siteId, x: household.outing.x + Math.cos(angle) * spread, z: household.outing.z + Math.sin(angle) * spread};
    }
    return resident.places[placeId] ?? home;
  };
  let activity = block[2], placeId = block[3], together = block[4] === "ensemble", sheltered = false;
  const progress = clamp((hour - block[0]) / Math.max(1e-6, block[1] - block[0]), 0, 1);
  const origin = at > 0 ? list[at - 1][3] : "logement";
  let from = spot(activity === "trajet" ? origin : placeId, together), to = spot(placeId, together);
  let accompaniedBy: string | null = null, escort: IslesResidentActivityV1["escort"] = null;
  const stayHome = (as: string) => { activity = as; placeId = "logement"; from = home; to = home; together = false; };
  // A young child only goes out with the household when an adult of the household is out with it.
  const young = resident.age < rules.children.accompaniedBelowAge;
  if (resident.minor && together) {
    const guardians = [...resident.parentIds, ...resident.housemateIds].map(id => islesResidentByIdV1(roster, id)).filter((item): item is IslesResidentV1 => !!item && !item.minor);
    const guardian = guardians.find(item => islesResidentActivityV1(rules, roster, item, clock, context)?.together);
    if (guardian) { accompaniedBy = guardian.id; escort = "famille"; }
    else if (young) stayHome("loisir");
    else { together = false; from = spot(activity === "trajet" ? origin : placeId, false); to = spot(placeId, false); }
  } else if (young && activity === "trajet") escort = "ramassage";
  // The mourning of a relative, then the alert, the curfew and the rain.
  const today = Math.floor((day * 24 + clock.hour) / 24), deceased = context.deceased ?? {};
  const kin = [resident.partnerId, ...resident.parentIds, ...resident.childIds, ...resident.housemateIds];
  const mourning = kin.some(id => id !== null && deceased[id] !== undefined && today - deceased[id] >= 0 && today - deceased[id] < rules.calendar.mourningDays);
  const level = context.alertLevel ?? 0;
  if (mourning && rules.shelter.replace.includes(activity)) { stayHome("deuil"); sheltered = true; }
  else if (resident.minor && (level >= rules.children.shelterAlertLevel || context.curfew) && rules.shelter.childReplace.includes(activity)) {
    // Brought under the nearest roof: the school during a break, otherwise the nearer end of the way, otherwise home.
    if (placeId === "ecole" && activity !== "trajet") { activity = "abri"; from = to; }
    else if (activity === "trajet" && (progress < 0.5 ? origin : placeId) === "ecole") { activity = "abri"; placeId = "ecole"; from = to = resident.places.ecole ?? home; }
    else stayHome("abri");
    sheltered = true; accompaniedBy = null; escort = null;
  } else if (!occupation.sansToit && (level >= rules.shelter.alertLevel || context.curfew) && rules.shelter.replace.includes(activity)) { stayHome("abri"); sheltered = true; }
  else if (!occupation.sansToit && context.rain && placeId !== "logement" && rules.shelter.rainReplace.includes(activity)) { stayHome("abri"); sheltered = true; }
  const spec = objectOf<{label: string; interieur?: boolean; dehors?: boolean; eveille: boolean; tenue: string}>(rules.activities[activity]);
  const moving = activity === "trajet", x = moving ? from.x + (to.x - from.x) * progress : to.x, z = moving ? from.z + (to.z - from.z) * progress : to.z;
  const interior = occupation.sansToit || spec?.dehors ? false : spec?.interieur ? true : placeId === "logement" ? true : activity === "travail" ? !occupation.dehors : false;
  const hobby = resident.hobby ? objectOf<{peopleType?: string; tenue?: string}>(rules.hobbies[resident.hobby]) : undefined;
  const persona = activity === "loisir" && placeId !== "logement" && !resident.minor && !together ? hobby : undefined;
  return {residentId: resident.id, activity, label: spec?.label ?? activity, place: placeId, siteId: moving && progress < 0.5 ? from.siteId : to.siteId, x, z,
    interior, awake: spec?.eveille ?? true, tenue: persona?.tenue ?? spec?.tenue ?? "ville", peopleType: persona?.peopleType ?? resident.peopleType,
    progress, workDay: !rest, mobile: activity === "travail" && !!occupation.mobile, together, accompaniedBy, escort, sheltered};
}

/** What every living resident of a roster is doing at a given time, in the order of the roster. */
export function islesResidentsPresentV1(rules: IslesResidentsRulesV1, roster: IslesResidentsRosterV1, clock: IslesResidentsClockV1,
  context: IslesResidentsContextV1 = {}): IslesResidentActivityV1[] {
  const present: IslesResidentActivityV1[] = [];
  for (const resident of roster.residents) {
    const activity = islesResidentActivityV1(rules, roster, resident, clock, context);
    if (activity) present.push(activity);
  }
  return present;
}

/** The clothes of a resident for a moment of the wardrobe (`activity.tenue`): the work clothes of the occupation, or the
 * default set of the moment; outdoors, rain or cold put a coat and a hood over it. Colours are picked from the resident's
 * own seed, so the same person keeps the same clothes. `model` is the existing 3D model of the occupation when it has one;
 * `scale` is the height of a child relative to an adult. */
export function islesResidentOutfitV1(rules: IslesResidentsRulesV1, resident: IslesResidentV1, tenue: string,
  weather: {rain?: boolean; cold?: boolean; interior?: boolean} = {}): IslesResidentOutfitV1 {
  const occupation = objectOf<IslesOccupationV1>(rules.occupations[resident.occupation]), sets = rules.outfits.sets;
  const setId = tenue === "travail" && occupation && sets[occupation.tenue] ? occupation.tenue : sets[rules.outfits.defaults[tenue]] ? rules.outfits.defaults[tenue] : rules.outfits.defaults.ville;
  const set = sets[setId] ?? {label: "", coats: []};
  const pick = (list: readonly string[] | undefined, salt: number): string | null => list?.length ? list[islesResidentsHashV1(resident.seed, salt, 17, 3) % list.length] : null;
  const over = weather.interior || tenue === "nuit" ? null : weather.rain ? "pluie" : weather.cold ? "froid" : null, cover = over ? rules.outfits.meteo[over] : undefined;
  const curve = rules.children.heightByAge;
  let scale = 1;
  if (resident.minor && curve.length) {
    scale = curve[curve.length - 1][1];
    for (let i = 0; i < curve.length; i++) {
      if (resident.age <= curve[i][0]) {
        const before = curve[i - 1];
        scale = before ? before[1] + (curve[i][1] - before[1]) * (resident.age - before[0]) / Math.max(1, curve[i][0] - before[0]) : curve[i][1];
        break;
      }
    }
  }
  return {set: setId, label: cover ? set.label + ", " + cover.label : set.label, description: set.description ?? "",
    coat: pick(cover?.coats, 5) ?? pick(set.coats, 1) ?? "#9fb0bd", legs: pick(set.legs, 2), hat: cover?.hat ?? set.hat ?? null,
    model: occupation?.modele ?? null, scale, weather: over};
}

/** Gives the anonymous people of islesPeopleV1 an identity: for each person (its id and type) standing in `zoneId`, a
 * resident of the given rosters who looks like that type right now and is outdoors in that zone; failing that, one who
 * has that type by trade. A resident is given once; a person without a match stays anonymous. Deterministic. */
export function islesResidentsBindV1(rules: IslesResidentsRulesV1, rosters: readonly IslesResidentsRosterV1[], zoneId: string, clock: IslesResidentsClockV1,
  persons: readonly {id: string; type: string}[], context: IslesResidentsContextV1 = {}): Record<string, string> {
  const here: {id: string; type: string; rank: number}[] = [];
  for (const roster of rosters) for (const resident of roster.residents) {
    if (resident.minor) continue;
    const activity = islesResidentActivityV1(rules, roster, resident, clock, context);
    if (!activity || !activity.awake) continue;
    const out = !activity.interior && activity.siteId === zoneId;
    if (out) here.push({id: resident.id, type: activity.peopleType, rank: 0});
    else if (resident.zoneId === zoneId || resident.places.travail?.siteId === zoneId) here.push({id: resident.id, type: resident.peopleType, rank: 1});
  }
  const bound: Record<string, string> = {}, taken = new Set<string>();
  for (const rank of [0, 1]) for (const person of [...persons].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
    if (bound[person.id]) continue;
    const match = here.find(item => item.rank === rank && item.type === person.type && !taken.has(item.id));
    if (match) { bound[person.id] = match.id; taken.add(match.id); }
  }
  return bound;
}

/** A short French card of a resident for the player (mask scan, journal): name, age, trade, household and kin. */
export function islesResidentCardV1(rules: IslesResidentsRulesV1, roster: IslesResidentsRosterV1, resident: IslesResidentV1): string {
  const occupation = objectOf<IslesOccupationV1>(rules.occupations[resident.occupation]), household = roster.households[resident.householdIndex];
  const named = (ids: readonly string[]) => ids.map(id => islesResidentByIdV1(roster, id)?.givenName).filter(Boolean).join(", ");
  const lines = [resident.name + ", " + resident.age + " ans, " + (occupation?.label ?? resident.occupation),
    "Foyer : " + (rules.compositions[household?.composition ?? ""]?.label ?? "inconnu")];
  const partner = resident.partnerId ? islesResidentByIdV1(roster, resident.partnerId) : undefined;
  if (partner) lines.push("Vit avec " + partner.givenName);
  if (resident.childIds.length) lines.push("Enfants : " + named(resident.childIds));
  if (resident.parentIds.length) lines.push("Parents : " + named(resident.parentIds));
  return lines.join("\n");
}
