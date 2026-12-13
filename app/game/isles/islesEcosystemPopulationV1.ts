/** The Isles V1 · populations of the archipelago, simulated out of sight at a low cost.
 * One number of adults and of young per species and per island, moved by whole steps of `population.stepDays` game days:
 * plants and plankton grow back, every species eats what its ecology lists, predators take prey and leave carrion,
 * births come in their season, hunger kills. Nothing is drawn and no animal is an object here: the wildlife near the
 * hunter stays the business of islesFaunaV1.ts, which this module only thins out or fills (islesEcosystemGroupPresentV1).
 * Over-hunting a species makes it rare, and the species that eat it or are eaten by it follow.
 * Pure and deterministic: no engine, no clock of the machine, no Math.random. The state is plain data: it can be saved. */
import {islesLookHashV1} from "./islesLivingLookV1";
import {islesEcosystemKillHonorV1, islesEcosystemPlantGrowthV1, islesEcosystemPresenceV1, type IslesEcosystemRoleV1, type IslesEcosystemRulesV1} from "./islesEcosystemV1";

/** Every number of the simulation (`population` in app/game/data/islesEcosystemV1.json). */
export interface IslesEcosystemPopulationTuningV1 {
  stepDays: number; maxCatchUpSteps: number;
  /** Food offered at the reference state against the need: above 1, a species feels hunger only once its foods have dropped. */
  slack: number;
  /** Share of a population the predators never reach, and share of the reachable prey taken at most in one day. */
  refuge: number; maxTake: number;
  /** Share of a prey that is eaten; the rest is carrion. */
  edible: number;
  /** A population may pass its capacity by this factor before its births stop. */
  over: number;
  conditionYears: number; starve: number; maxRecruits: number; rankDecay: number; youngEats: number; youngDeath: number; youngVulnerable: number; youngMass: number;
  /** Share of its capacity every species stands at in the reference state; share of the surplus of a prey its eaters may take; share of the carrion the scavengers may take; passes of the capacity scaling. */
  refShare: number; predShare: number; scavShare: number; capacityPasses: number;
  /** Share of the cull threshold the predators may take of the livestock at the reference state. */
  livestockYield: number;
  immigration: number; carrionDecay: number; resourceStart: number; warmUpYears: number; daysPerYearFood: number;
  status: {minBaseline: number; swarm: number; abondant: number; commun: number; rare: number; "très rare": number; disparu: number; text: Record<string, string>};
  spawn: {min: number; max: number};
}

/** One population: adults, young of the year, and its condition (1: well fed, 0: starving). */
export interface IslesEcosystemPopV1 { adults: number; young: number; cond: number }

/** The populations of one island. */
export interface IslesEcosystemIslandStateV1 {
  pops: Record<string, IslesEcosystemPopV1>;
  /** Adults of each species at the reference balance, without a hunter (mean of a year). */
  baseline: Record<string, number>;
  /** Stock of each resource, as a share of its capacity. */
  resources: Record<string, number>;
  /** Carrion on the ground, in kilos. */
  carrion: number;
  /** Last status told of each species (`population.status`). */
  levels: Record<string, string>;
  /** Animals killed by the hunter since the start, by species. */
  kills: Record<string, number>;
  /** Year of the last cull by the stock breeders. */
  battueYear: number;
}

/** Everything the simulation remembers. */
export interface IslesEcosystemPopulationStateV1 {
  /** Game days simulated so far. */
  days: number;
  islands: Record<string, IslesEcosystemIslandStateV1>;
}

/** What a step tells the game. */
export type IslesEcosystemPopulationEventV1 =
  /** A species changed status on an island ("se fait rare", "pullule"…). */
  | {type: "status"; islandId: string; species: string; level: string; text: string}
  /** Too much livestock was taken: the breeders culled the predators named. */
  | {type: "battue"; islandId: string; species: string[]; text: string};

/** Status of a population: animals now (adults and young), adults at the reference balance, adults now against that reference, and the status in words. */
export interface IslesEcosystemStatusV1 { count: number; baseline: number; ratio: number; level: string; text: string }

const FOOD_RESOURCE = 0, FOOD_PREY = 1, FOOD_CARRION = 2;
interface Food { kind: number; index: number; weight: number }
interface Member {
  id: string; capacity: number; mass: number;
  /** Kilos eaten by one adult in a year. */
  need: number;
  foods: Food[]; weights: number;
  /** Young per adult and per year, start of the births in the year (−1: all year), years to grow up. */
  births: number; birthStart: number; grow: number;
  death: number; managed: boolean; harvest: number; simulated: boolean;
}
interface IslandModel { id: string; meanGrowth: number; members: Member[]; resources: string[]; capacity: number[]; regrow: number[]; seasonal: boolean[]; carrionRef: number; livestock: number }

const YEAR_ROUND = "toute l’année";
const models = new WeakMap<IslesEcosystemRulesV1, Record<string, IslandModel>>();
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Whether a species leaves some island for a part of the year. */
function migrant(rules: IslesEcosystemRulesV1, species: string): boolean {
  const migration = rules.data.migrations[species];
  return typeof migration === "object" && Object.keys(migration.islands).length > 0;
}

/** Mean over the year of the growth of the plants of a climate family. */
function meanGrowth(rules: IslesEcosystemRulesV1, family: string): number {
  const spec = rules.data.calendar.families[family];
  return typeof spec === "object" && spec.plants.length ? Math.max(0.05, spec.plants.reduce((sum, value) => sum + value, 0) / spec.plants.length) : 1;
}

/** Numbers of the simulation, read from the data. */
export function islesEcosystemPopulationTuningV1(rules: IslesEcosystemRulesV1): IslesEcosystemPopulationTuningV1 {
  return rules.data.population as unknown as IslesEcosystemPopulationTuningV1;
}

/** The model of every island, computed once per rules: who is there, what each one eats there, and the capacity of the
 * resources, set so that the island feeds its animals at their capacity with the margin `slack`. */
function modelsOf(rules: IslesEcosystemRulesV1): Record<string, IslandModel> {
  const known = models.get(rules);
  if (known) return known;
  const t = islesEcosystemPopulationTuningV1(rules), data = rules.data, out: Record<string, IslandModel> = {};
  for (const island of Object.values(rules.islands)) {
    const ids = island.fauna.filter(id => rules.profiles[id]), resources = island.resources.filter(id => !(data.resources[id] as {carrion?: boolean}).carrion);
    const members: Member[] = ids.map(id => {
      const p = rules.profiles[id], litter = (p.breed.litter[0] + (p.breed.litter[1] ?? p.breed.litter[0])) / 2;
      const years = Math.max(1, Math.ceil(p.breed.court + p.breed.carry + p.breed.care - 1e-9)), season = data.calendar.seasons.indexOf(p.breed.season);
      const foods: Food[] = [];
      let rank = 0;
      const add = (kind: number, index: number) => { if (index >= 0 || kind === FOOD_CARRION) foods.push({kind, index, weight: Math.pow(t.rankDecay, rank)}); };
      for (const prey of p.prey) { add(FOOD_PREY, ids.indexOf(prey)); rank++; }
      for (const item of p.resources) { if ((data.resources[item] as {carrion?: boolean} | undefined)?.carrion) add(FOOD_CARRION, -1); else add(FOOD_RESOURCE, resources.indexOf(item)); rank++; }
      const managed = p.humans.stance === "élevage" || p.humans.stance === "domestique";
      return {
        id, capacity: p.capacity, mass: p.mass, need: p.mass * p.hunt.intake * t.daysPerYearFood, foods, weights: foods.reduce((sum, food) => sum + food.weight, 0),
        births: data.breeding.femaleShare * p.breed.fertility * Math.min(litter, t.maxRecruits) / years,
        // A migrant comes back with its young: its births are spread over its stay.
        birthStart: p.breed.season === YEAR_ROUND || season < 0 || migrant(rules, id) ? -1 : (season / Math.max(1, data.calendar.seasons.length) + p.breed.court + p.breed.carry) % 1,
        grow: Math.max(0.05, p.breed.care + p.breed.growth), death: p.death, managed,
        harvest: (p.poached ? data.humans.poachPerYear : 0) + (p.hunted ? data.humans.huntPerYear : 0) + (p.fished ? data.humans.fishPerYear : 0),
        simulated: p.simulated,
      };
    });
    // What the island really offers to each eater. At the reference state (every species at `refShare` of its capacity)
    // a prey yields its surplus of births over deaths, of which its eaters share `predShare`. Where the eaters ask for
    // more, each one turns to its other foods in proportion (its preference for that prey drops on this island); an
    // eater that lives on prey and carrion alone is scaled down to what its foods yield. A few passes settle a chain.
    const surplus = (m: Member, p = rules.profiles[m.id]) => m.managed ? data.humans.raid.livestockShare * t.livestockYield
      : Math.max(0, m.births * (1 - t.refShare / t.over) / (1 + m.death * t.youngDeath * Math.min(1, p.breed.care + p.breed.growth)) - m.death - m.harvest);
    let carrionYield = 0;
    for (let pass = 0; pass < t.capacityPasses; pass++) {
      const load = members.map(() => 0), yielded = members.map(m => m.simulated ? m.capacity * t.refShare * m.mass * surplus(m) * t.predShare : 0);
      let carrionLoad = 0, dead = 0, leftovers = 0;
      for (const m of members) {
        if (!m.simulated || m.weights <= 0) continue;
        dead += m.death * m.capacity * t.refShare * m.mass;
        for (const food of m.foods) {
          const kilos = m.capacity * t.refShare * m.need * food.weight / m.weights;
          if (food.kind === FOOD_PREY) { load[food.index] += kilos / t.edible; leftovers += kilos * (1 - t.edible) / t.edible; } else if (food.kind === FOOD_CARRION) carrionLoad += kilos;
        }
      }
      carrionYield = dead + leftovers;
      const given = (food: Food) => food.kind === FOOD_PREY ? (load[food.index] > yielded[food.index] ? yielded[food.index] / load[food.index] : 1)
        : food.kind === FOOD_CARRION ? (carrionLoad > carrionYield * t.scavShare ? carrionYield * t.scavShare / carrionLoad : 1) : 1;
      for (const m of members) {
        if (!m.simulated || m.weights <= 0) continue;
        const before = m.weights;
        for (const food of m.foods) food.weight *= given(food);
        m.weights = m.foods.reduce((sum, food) => sum + food.weight, 0);
        if (!m.managed && !m.foods.some(food => food.kind === FOOD_RESOURCE)) m.capacity *= m.weights / before;
      }
    }
    // Capacity of each resource: at the reference state, with its stock at `resourceStart`, what grows back in a year
    // is what is eaten in a year.
    const demand = resources.map(() => 0);
    let livestock = 0, carrionEaten = 0;
    for (const m of members) {
      if (!m.simulated) continue;
      if (m.managed) livestock += m.capacity;
      for (const food of m.foods) if (m.weights > 0) {
        const kilos = m.capacity * t.refShare * m.need * food.weight / m.weights;
        if (food.kind === FOOD_RESOURCE) demand[food.index] += kilos; else if (food.kind === FOOD_CARRION) carrionEaten += kilos;
      }
    }
    const regrow = resources.map(id => Math.max(0.1, (data.resources[id] as {regrow?: number}).regrow ?? 1));
    out[island.id] = {
      id: island.id, meanGrowth: meanGrowth(rules, island.family), members, resources, regrow, seasonal: resources.map(id => !!(data.resources[id] as {seasonal?: boolean}).seasonal),
      capacity: demand.map((value, i) => value / (regrow[i] * (1 - t.resourceStart))),
      carrionRef: Math.max(1, (carrionYield - carrionEaten) / Math.max(0.1, t.carrionDecay)), livestock,
    };
  }
  models.set(rules, out);
  return out;
}

/** Animals of a species an island can hold once its foods are counted (a hunter of big game is held back by its prey),
 * and the share of its diet each food makes there. Null when the species does not live on the island. */
export function islesEcosystemCapacityV1(rules: IslesEcosystemRulesV1, islandId: string, species: string): {capacity: number; diet: Record<string, number>} | null {
  const model = modelsOf(rules)[islandId], m = model?.members.find(item => item.id === species);
  if (!model || !m) return null;
  const diet: Record<string, number> = {};
  for (const food of m.foods) if (m.weights > 0 && food.weight > 0) diet[food.kind === FOOD_PREY ? model.members[food.index].id : food.kind === FOOD_CARRION ? "@charogne" : "@" + model.resources[food.index]] = food.weight / m.weights;
  return {capacity: m.capacity, diet};
}

/** One step of one island, `dt` years long, on the day `day`. Returns the new state of the island and what happened. */
function stepIsland(rules: IslesEcosystemRulesV1, model: IslandModel, island: IslesEcosystemIslandStateV1, day: number, dt: number, stepDays: number, events: IslesEcosystemPopulationEventV1[] | null): IslesEcosystemIslandStateV1 {
  const t = islesEcosystemPopulationTuningV1(rules), data = rules.data, members = model.members, count = members.length;
  const calendar = data.calendar, yearFraction = ((day / Math.max(1, calendar.yearDays)) % 1 + 1) % 1, growth = islesEcosystemPlantGrowthV1(rules, model.id, day);
  const adults = new Float64Array(count), young = new Float64Array(count), cond = new Float64Array(count), here = new Float64Array(count), reach = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const pop = island.pops[members[i].id], m = members[i];
    adults[i] = pop?.adults ?? 0; young[i] = pop?.young ?? 0; cond[i] = pop?.cond ?? 1;
    here[i] = m.simulated ? islesEcosystemPresenceV1(rules, m.id, model.id, day) : 0;
    reach[i] = Math.max(0, (adults[i] + young[i]) * here[i] - t.refuge * m.capacity);
  }
  const stock = model.resources.map((id, i) => (island.resources[id] ?? t.resourceStart) * model.capacity[i]);
  // Availability of each food against the reference state (1 = as much as there).
  const offered = (food: Food): number => food.kind === FOOD_RESOURCE ? (model.capacity[food.index] > 0 ? stock[food.index] / (model.capacity[food.index] * t.resourceStart) : 0)
    : food.kind === FOOD_PREY ? reach[food.index] / Math.max(1e-9, (t.refShare - t.refuge) * members[food.index].capacity) : island.carrion / model.carrionRef;
  // What each species wants from each food, in kilos, then the share every food can really give.
  const wanted: number[][] = [], need = new Float64Array(count), fromResource = stock.map(() => 0), fromPrey = new Float64Array(count);
  let fromCarrion = 0;
  for (let i = 0; i < count; i++) {
    const m = members[i], row: number[] = [];
    need[i] = (adults[i] + young[i] * t.youngEats) * here[i] * m.need * dt;
    let sum = 0;
    for (const food of m.foods) { const value = food.weight * offered(food); row.push(value); sum += value; }
    const fed = m.weights > 0 ? Math.min(1, t.slack * sum / m.weights) : 0;
    for (let k = 0; k < row.length; k++) {
      row[k] = sum > 0 ? need[i] * fed * row[k] / sum : 0;
      const food = m.foods[k];
      if (food.kind === FOOD_RESOURCE) fromResource[food.index] += row[k]; else if (food.kind === FOOD_PREY) fromPrey[food.index] += row[k]; else fromCarrion += row[k];
    }
    wanted.push(row);
  }
  const takeShare = 1 - Math.pow(1 - t.maxTake, stepDays), preyKilos = new Float64Array(count), preyGive = new Float64Array(count);
  for (let j = 0; j < count; j++) {
    const m = members[j], total = adults[j] + young[j], vulnerable = young[j] * t.youngVulnerable, youngShare = total > 0 ? vulnerable / (vulnerable + adults[j]) : 0;
    preyKilos[j] = m.mass * (youngShare * t.youngMass + 1 - youngShare) * t.edible;
    const heads = fromPrey[j] / Math.max(1e-9, preyKilos[j]), limit = reach[j] * takeShare;
    preyGive[j] = heads > limit ? limit / heads : 1;
  }
  const resourceGive = stock.map((value, i) => fromResource[i] > value ? value / fromResource[i] : 1), carrionGive = fromCarrion > island.carrion ? island.carrion / fromCarrion : 1;
  // Meals, deaths by predation, carrion.
  let carrion = island.carrion, livestockTaken = 0;
  const killed = new Float64Array(count), raiders = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const m = members[i];
    let eaten = 0;
    for (let k = 0; k < m.foods.length; k++) {
      const food = m.foods[k], give = food.kind === FOOD_RESOURCE ? resourceGive[food.index] : food.kind === FOOD_PREY ? preyGive[food.index] : carrionGive, kilos = wanted[i][k] * give;
      eaten += kilos;
      if (food.kind === FOOD_RESOURCE) stock[food.index] -= kilos;
      else if (food.kind === FOOD_CARRION) carrion -= kilos;
      else { const heads = kilos / Math.max(1e-9, preyKilos[food.index]); killed[food.index] += heads; carrion += kilos * (1 - t.edible) / t.edible; if (members[food.index].managed) { livestockTaken += heads; raiders[i] += heads; } }
    }
    const fed = need[i] > 0 ? clamp(eaten / need[i], 0, 1) : cond[i];
    cond[i] += (fed - cond[i]) * Math.min(1, dt / Math.max(dt, t.conditionYears));
  }
  // A cull when the predators took too much livestock.
  const raidRate = model.livestock > 0 ? livestockTaken / dt / model.livestock : 0, raid = data.humans.raid, year = Math.floor(day / Math.max(1, calendar.yearDays));
  const cull = raidRate > raid.livestockShare ? raid.cull * Math.min(2, raidRate / raid.livestockShare - 1) : 0;
  let battueYear = island.battueYear;
  if (cull > 0 && events && year !== battueYear) { battueYear = year; events.push({type: "battue", islandId: model.id, species: members.filter((_, i) => raiders[i] > 0).map(m => m.id), text: raid.text}); }
  // Births, growth and deaths.
  const pops: Record<string, IslesEcosystemPopV1> = {}, baseline = island.baseline, levels: Record<string, string> = {...island.levels};
  for (let i = 0; i < count; i++) {
    const m = members[i];
    if (!m.simulated) { pops[m.id] = {adults: 0, young: 0, cond: 1}; continue; }
    // A migrant that is away is neither fed nor hunted here: its population waits for its return.
    if (here[i] <= 0) { pops[m.id] = {adults: adults[i], young: young[i], cond: cond[i]}; continue; }
    let a = adults[i], y = young[i];
    const total = a + y;
    if (total > 0 && killed[i] > 0) {
      const vulnerable = y * t.youngVulnerable, lostYoung = Math.min(y, killed[i] * vulnerable / (vulnerable + a)), lostAdults = Math.min(a, killed[i] - lostYoung);
      y -= lostYoung; a -= lostAdults;
    }
    const room = clamp(1 - (a + y) / (t.over * m.capacity), 0, 1), hunger = t.starve * (1 - cond[i]);
    const inSeason = m.birthStart < 0 ? 1 : ((yearFraction - m.birthStart + 1) % 1) < data.breeding.birthSpan ? 1 / data.breeding.birthSpan : 0;
    const born = m.births * inSeason * a * here[i] * cond[i] * room * dt, grown = y * Math.min(1, dt / m.grow);
    const deadAdults = a * Math.min(1, (m.death + hunger + m.harvest + (raiders[i] > 0 ? cull : 0)) * dt), deadYoung = y * Math.min(1, (m.death * t.youngDeath + hunger) * dt);
    carrion += (a * Math.min(1, (m.death + hunger) * dt) * m.mass + deadYoung * m.mass * t.youngMass);
    a += grown - deadAdults; y += born - grown - deadYoung;
    if (m.managed) a += Math.max(0, m.capacity - a - y) * Math.min(1, data.humans.restockPerYear * dt);
    else a += t.immigration * m.capacity * room * dt;
    const cap = t.over * m.capacity;
    if (a + y > cap) { const scale = cap / (a + y); a *= scale; y *= scale; }
    pops[m.id] = {adults: Math.max(0, a), young: Math.max(0, y), cond: clamp(cond[i], 0, 1)};
    if (events && baseline[m.id] >= t.status.minBaseline && here[i] > 0) {
      // A seasonal swell is not news: only a real swarm is told as one.
      const ratio = a / baseline[m.id], named = levelOf(t, ratio), level = named === "abondant" && ratio < t.status.abondant * t.status.swarm ? "commun" : named;
      if (levels[m.id] !== undefined && levels[m.id] !== level) events.push({type: "status", islandId: model.id, species: m.id, level, text: (rules.species[m.id]?.label ?? m.id) + " : " + (t.status.text[level] ?? level)});
      levels[m.id] = level;
    }
  }
  // Plants, plankton and waste grow back; carrion rots.
  const resources: Record<string, number> = {};
  model.resources.forEach((id, i) => {
    const capacity = model.capacity[i];
    if (capacity <= 0) { resources[id] = t.resourceStart; return; }
    const target = capacity * (model.seasonal[i] ? growth / model.meanGrowth : 1), next = stock[i] + (target - stock[i]) * Math.min(1, model.regrow[i] * dt);
    resources[id] = clamp(next / capacity, 0, 2);
  });
  return {pops, baseline, resources, carrion: Math.max(0, carrion * Math.max(0, 1 - t.carrionDecay * dt)), levels, kills: island.kills, battueYear};
}

/** Name of the status of a population at `ratio` of its reference balance. */
function levelOf(t: IslesEcosystemPopulationTuningV1, ratio: number): string {
  return ratio >= t.status.abondant ? "abondant" : ratio >= t.status.commun ? "commun" : ratio >= t.status.rare ? "rare" : ratio >= t.status.disparu ? "très rare" : "disparu";
}

/** Creates the populations of the archipelago: every species starts at its capacity, then `population.warmUpYears`
 * years are simulated without a hunter to find the balance of each island, kept as the reference (`baseline`).
 * `options.warmUpYears` overrides the data (0: no warm-up, the reference is then the capacity). */
export function createIslesEcosystemPopulationV1(rules: IslesEcosystemRulesV1, options: {warmUpYears?: number} = {}): IslesEcosystemPopulationStateV1 {
  const t = islesEcosystemPopulationTuningV1(rules), all = modelsOf(rules), yearDays = Math.max(1, rules.data.calendar.yearDays), stepDays = Math.max(0.01, t.stepDays);
  const islands: Record<string, IslesEcosystemIslandStateV1> = {}, years = options.warmUpYears ?? t.warmUpYears, steps = Math.round(years * yearDays / stepDays);
  for (const model of Object.values(all)) {
    let island: IslesEcosystemIslandStateV1 = {pops: {}, baseline: {}, resources: {}, carrion: model.carrionRef, levels: {}, kills: {}, battueYear: -1};
    for (const m of model.members) island.pops[m.id] = {adults: m.simulated ? m.capacity * t.refShare : 0, young: 0, cond: 1};
    for (const id of model.resources) island.resources[id] = t.resourceStart;
    // The warm-up ends on a day 0 of a year, so that the reference and the first day of play are the same season.
    for (let i = 0; i < steps; i++) island = stepIsland(rules, model, island, (i - steps) * stepDays, stepDays / yearDays, stepDays, null);
    // Reference: the mean of the last simulated year, so that it does not depend on the season the warm-up stopped in.
    const sums: Record<string, number> = {}, lastYear = Math.min(steps, Math.round(yearDays / stepDays));
    if (lastYear > 0) {
      let probe = island;
      for (let i = 0; i < lastYear; i++) { probe = stepIsland(rules, model, probe, i * stepDays, stepDays / yearDays, stepDays, null); for (const m of model.members) sums[m.id] = (sums[m.id] ?? 0) + probe.pops[m.id].adults; }
    }
    const baseline: Record<string, number> = {};
    for (const m of model.members) baseline[m.id] = lastYear > 0 ? sums[m.id] / lastYear : m.simulated ? m.capacity : 0;
    islands[model.id] = {...island, baseline};
  }
  return {days: 0, islands};
}

/** Advances the populations to the game day `nowDays`, by whole steps of `population.stepDays` (at most
 * `maxCatchUpSteps` per call: after a long absence the rest is done on the next calls). Cheap: a few hundred
 * populations and no animal object. Returns a new state; the one passed is not modified. */
export function stepIslesEcosystemPopulationV1(state: IslesEcosystemPopulationStateV1, rules: IslesEcosystemRulesV1, nowDays: number): {state: IslesEcosystemPopulationStateV1; events: IslesEcosystemPopulationEventV1[]} {
  const t = islesEcosystemPopulationTuningV1(rules), all = modelsOf(rules), yearDays = Math.max(1, rules.data.calendar.yearDays), stepDays = Math.max(0.01, t.stepDays);
  const events: IslesEcosystemPopulationEventV1[] = [], steps = Math.min(Math.max(0, t.maxCatchUpSteps), Math.floor((nowDays - state.days) / stepDays + 1e-9));
  if (steps <= 0) return {state, events};
  const islands: Record<string, IslesEcosystemIslandStateV1> = {...state.islands};
  let days = state.days;
  for (let i = 0; i < steps; i++) {
    for (const model of Object.values(all)) if (islands[model.id]) islands[model.id] = stepIsland(rules, model, islands[model.id], days, stepDays / yearDays, stepDays, events);
    days += stepDays;
  }
  return {state: {days, islands}, events};
}

/** Animals of a species on an island now (adults and young), its reference, and its status in words. */
export function islesEcosystemStatusV1(state: IslesEcosystemPopulationStateV1, rules: IslesEcosystemRulesV1, islandId: string, species: string): IslesEcosystemStatusV1 {
  const t = islesEcosystemPopulationTuningV1(rules), island = state.islands[islandId], pop = island?.pops[species], count = pop ? pop.adults + pop.young : 0, baseline = island?.baseline[species] ?? 0;
  const ratio = baseline > 0 ? (pop?.adults ?? 0) / baseline : 0, level = levelOf(t, ratio);
  return {count, baseline, ratio, level, text: t.status.text[level] ?? level};
}

/** A kill by the hunter. `role` is the part of the animal in its group (islesEcosystemMemberV1). */
export interface IslesEcosystemKillV1 { islandId: string; species: string; role?: IslesEcosystemRoleV1; count?: number }

/** Records a kill of the hunter: the population loses the animal; a mother takes her young of the year with her
 * (`orphans`). Returns the honour lost when the code forbids the kill (a young, a mother with young, a protected
 * species), with the sentence shown to the player; 0 for a clean kill. The state passed is not modified. */
export function islesEcosystemRecordKillV1(state: IslesEcosystemPopulationStateV1, rules: IslesEcosystemRulesV1, kill: IslesEcosystemKillV1): {state: IslesEcosystemPopulationStateV1; honor: number; text: string; orphans: number} {
  const island = state.islands[kill.islandId], pop = island?.pops[kill.species], role = kill.role ?? "adulte", count = Math.max(1, kill.count ?? 1);
  const fault = islesEcosystemKillHonorV1(rules, kill.species, role), honor = fault ? fault.honor * count : 0, text = fault?.text ?? "";
  if (!island || !pop) return {state, honor, text, orphans: 0};
  const profile = rules.profiles[kill.species], litter = profile ? (profile.breed.litter[0] + (profile.breed.litter[1] ?? profile.breed.litter[0])) / 2 : 0;
  let adults = pop.adults, young = pop.young, orphans = 0;
  if (role === "jeune") young = Math.max(0, young - count);
  else {
    adults = Math.max(0, adults - count);
    if (role === "mère") { orphans = Math.min(young, count * Math.min(litter, islesEcosystemPopulationTuningV1(rules).maxRecruits)); young -= orphans; }
  }
  const next: IslesEcosystemIslandStateV1 = {...island, pops: {...island.pops, [kill.species]: {...pop, adults, young}}, kills: {...island.kills, [kill.species]: (island.kills[kill.species] ?? 0) + count}};
  return {state: {...state, islands: {...state.islands, [kill.islandId]: next}}, honor, text, orphans};
}

/** Whether a group of a cell of islesFaunaV1 shows up, given the state of its population and the season: a migrant
 * away does not; a species at a third of its reference shows one group in three; a species that swarms shows them all.
 * The draw comes from the key of the group: the same groups are missing on every client, and stay missing. */
export function islesEcosystemGroupPresentV1(state: IslesEcosystemPopulationStateV1, rules: IslesEcosystemRulesV1, group: {key: string; species: string; islandId: string}, day: number): boolean {
  if (!rules.profiles[group.species]?.simulated) return true;
  if (!islesEcosystemPresenceV1(rules, group.species, group.islandId, day)) return false;
  const island = state.islands[group.islandId];
  if (!island || !(island.baseline[group.species] > 0)) return true;
  const spawn = islesEcosystemPopulationTuningV1(rules).spawn, ratio = clamp(islesEcosystemStatusV1(state, rules, group.islandId, group.species).ratio, spawn.min, spawn.max);
  return islesLookHashV1(group.key + "|" + group.species, 31) < ratio;
}

/** The populations of an island, the rarest against their reference first: what a tracker's notebook or a debug panel shows. */
export function islesEcosystemCensusV1(state: IslesEcosystemPopulationStateV1, rules: IslesEcosystemRulesV1, islandId: string): (IslesEcosystemStatusV1 & {species: string; label: string})[] {
  const island = state.islands[islandId];
  if (!island) return [];
  return Object.keys(island.pops).filter(id => island.baseline[id] > 0)
    .map(id => ({species: id, label: rules.species[id]?.label ?? id, ...islesEcosystemStatusV1(state, rules, islandId, id)}))
    .sort((a, b) => a.ratio - b.ratio || (a.species < b.species ? -1 : 1));
}
