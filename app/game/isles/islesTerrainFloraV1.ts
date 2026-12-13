/** The Isles V1 · flora by vegetation belts, and what plants are for (chantier 2, réponses 34 et 35).
 *
 * Each biome stacks belts of vegetation from the shore to the summit (littoral, lowland, slope, cloud forest, alpine
 * lawn, snow…). `islesTerrainStratumV1(biome, altitude)` names the belt; each belt lists its plants with weights.
 * A plant is useful in four ways: it hides a body (cover), it feeds animals (diets), it can be gathered (forage, by
 * season), and it burns or hurts (fire, thorns, stings).
 *
 * Pure functions: rolls (0–1) and the random source of the fire are passed in. Tuning: `flora` in
 * app/game/data/islesTerrainNatureV1.json. */

export interface IslesTerrainPlantV1 {
  label: string;
  /** Layer of the vegetation it belongs to: émergents, canopée, arbustes, herbacées, sol. */
  layer: string;
  /** Id in `flora` of islesLivingWorldV1.json when the plant already has a model there, and tile kind that draws it. */
  flora?: string; tile: string;
  height: number;
  /** Concealment of a body fully behind or inside it (0–1). */
  cover: number;
  /** Diets it feeds (keys of `diets`). */
  food: string[];
  forage?: {item: string; label: string; seasons: string[]; amount: [number, number]; toxicShare?: number};
  fire: {flammability: number; burnSeconds: number; regrowDays: number};
  harm?: {kind: string; damagePerSecond: number; slow: number};
}
export interface IslesTerrainBeltSourceV1 { id: string; label: string; upTo?: number; plants: Record<string, number> }
export interface IslesTerrainFloraRulesV1 {
  seasons: string[];
  /** Height of a standing body (metres) and share of it that shows in each posture. */
  bodyMeters?: number; postures: Record<string, number>;
  biomes: Record<string, {alpine: string | null; nival: string | null; belts: IslesTerrainBeltSourceV1[]}>;
  upperBelts: Record<string, IslesTerrainBeltSourceV1>;
  /** Share of the ground of a belt that carries no plant of note. */
  emptyShare: number;
  plants: Record<string, IslesTerrainPlantV1>;
  diets: Record<string, string>;
  fire: {spreadPerSecond: number; windBoost: number; slopeBoost: number; wetnessStops: number; damagePerSecond: number; smokeMeters: number; scorchedTile: string; fireproofTiles: string[]};
}
/** Relief of an island as the living data gives it (metres). */
export interface IslesTerrainReliefLinesV1 { peak: number; treeLine: number; snowLine: number | null }
/** A belt of an island with its limits in metres above the sea. */
export interface IslesTerrainBeltV1 { id: string; label: string; biome: string; from: number; to: number; plants: Record<string, number> }

const DEFAULT_BODY_METERS = 2.2;
const biomeOf = (rules: IslesTerrainFloraRulesV1, biome: string) => rules.biomes[biome] ?? rules.biomes.default;

/** Every belt of a biome on an island, from the shore up, with its limits in metres. The belts of the data share the
 * height up to the tree line (or up to the summit when the island has no trees); above come the alpine belt, then the
 * snow belt, when the biome has them and the island is high enough. */
export function islesTerrainStrataV1(rules: IslesTerrainFloraRulesV1, biome: string, relief: IslesTerrainReliefLinesV1): IslesTerrainBeltV1[] {
  const data = biomeOf(rules, biome), name = rules.biomes[biome] ? biome : "default";
  const hasAlpine = data.alpine !== null && relief.treeLine > 0 && relief.treeLine < relief.peak;
  const top = hasAlpine ? relief.treeLine : Math.max(relief.peak, 1), belts: IslesTerrainBeltV1[] = [];
  let from = 0;
  for (const belt of data.belts) { const to = top * (belt.upTo ?? 1); belts.push({id: belt.id, label: belt.label, biome: name, from, to, plants: belt.plants}); from = to; }
  const snow = data.nival !== null && relief.snowLine !== null && relief.snowLine > top && relief.snowLine < relief.peak ? relief.snowLine : null;
  if (hasAlpine && data.alpine) { const belt = rules.upperBelts[data.alpine]; belts.push({id: belt.id, label: belt.label, biome: name, from: top, to: snow ?? relief.peak, plants: belt.plants}); }
  if (snow !== null && data.nival) { const belt = rules.upperBelts[data.nival]; belts.push({id: belt.id, label: belt.label, biome: name, from: snow, to: relief.peak, plants: belt.plants}); }
  return belts;
}

/** The vegetation belt of a biome at an altitude (metres above the sea) on an island. Below the sea: the first belt;
 * above the summit: the last. */
export function islesTerrainStratumV1(rules: IslesTerrainFloraRulesV1, biome: string, altitude: number, relief: IslesTerrainReliefLinesV1): IslesTerrainBeltV1 {
  const belts = islesTerrainStrataV1(rules, biome, relief);
  return belts.find(belt => altitude < belt.to) ?? belts[belts.length - 1];
}

/** The belt to use at an altitude when belts blend into each other: within `bandMeters` of a limit, `roll` (0–1, the
 * caller's noise) lets patches of the neighbouring belt reach across it. */
export function islesTerrainStratumMixV1(rules: IslesTerrainFloraRulesV1, biome: string, altitude: number, relief: IslesTerrainReliefLinesV1, bandMeters: number, roll: number): IslesTerrainBeltV1 {
  return islesTerrainStratumV1(rules, biome, altitude + (roll - 0.5) * bandMeters, relief);
}

/** The plant growing at a spot of a belt: `roll` picks among the plants by weight; the first `emptyShare` of the
 * rolls is bare ground (null). The same roll always gives the same plant. */
export function islesTerrainPlantAtV1(rules: IslesTerrainFloraRulesV1, belt: IslesTerrainBeltV1, roll: number): string | null {
  const entries = Object.entries(belt.plants).filter(([id]) => rules.plants[id]), total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  if (roll < rules.emptyShare || total <= 0) return null;
  let left = (roll - rules.emptyShare) / (1 - rules.emptyShare) * total;
  for (const [id, weight] of entries) { left -= weight; if (left < 0) return id; }
  return entries[entries.length - 1][0];
}

/** Concealment a plant gives to a body in a posture (0–1): its cover, scaled down when the plant is lower than what
 * shows of the body (a fern hides a prone hunter, not a standing one). */
export function islesTerrainCoverV1(rules: IslesTerrainFloraRulesV1, plantId: string | null, posture = "standing"): number {
  const plant = plantId ? rules.plants[plantId] : undefined;
  if (!plant) return 0;
  const shown = (rules.bodyMeters ?? DEFAULT_BODY_METERS) * (rules.postures[posture] ?? 1);
  return plant.cover * Math.min(1, plant.height / shown);
}

/** True when a plant feeds animals of a diet (key of `diets`: herbe, feuilles, fruits, graines…). */
export function islesTerrainFeedsV1(rules: IslesTerrainFloraRulesV1, plantId: string | null, diet: string): boolean {
  return !!plantId && !!rules.plants[plantId]?.food.includes(diet);
}

/** Food a belt offers to a diet: share of its planted ground that feeds it (0–1). Fauna uses it to choose pastures. */
export function islesTerrainPastureV1(rules: IslesTerrainFloraRulesV1, belt: IslesTerrainBeltV1, diet: string): number {
  let total = 0, good = 0;
  for (const [id, weight] of Object.entries(belt.plants)) { if (!rules.plants[id]) continue; total += weight; if (rules.plants[id].food.includes(diet)) good += weight; }
  return total > 0 ? good / total * (1 - rules.emptyShare) : 0;
}

export interface IslesTerrainHarvestV1 { item: string; label: string; amount: number; /** The gathered food is poisonous (some mushrooms). */ toxic: boolean }

/** What gathering a plant yields in a season, or null (nothing to gather, or not in that season). `roll` sets the
 * amount; `toxicRoll` decides whether the harvest is one of the poisonous ones. */
export function islesTerrainForageV1(rules: IslesTerrainFloraRulesV1, plantId: string | null, season: string, roll: number, toxicRoll = 1): IslesTerrainHarvestV1 | null {
  const forage = plantId ? rules.plants[plantId]?.forage : undefined;
  if (!forage || !forage.seasons.includes(season)) return null;
  const [min, max] = forage.amount, amount = Math.min(max, min + Math.floor(Math.min(0.999999, Math.max(0, roll)) * (max - min + 1)));
  return {item: forage.item, label: forage.label, amount, toxic: toxicRoll < (forage.toxicShare ?? 0)};
}

/** Hurt and slowing of a body pushing through a plant for `seconds` (thorns, stings), or null when it is harmless. */
export function islesTerrainHarmV1(rules: IslesTerrainFloraRulesV1, plantId: string | null, seconds: number): {kind: string; damage: number; slow: number} | null {
  const harm = plantId ? rules.plants[plantId]?.harm : undefined;
  return harm ? {kind: harm.kind, damage: harm.damagePerSecond * Math.max(0, seconds), slow: harm.slow} : null;
}

// --- Fire -----------------------------------------------------------------------------------------------------------

/** Conditions of a fire front reaching a plant. */
export interface IslesTerrainFireAirV1 {
  /** Wetness of the vegetation (0 bone dry … 1 soaked): rain, marsh, season. */
  wetness: number;
  /** How much the wind blows from the fire toward the plant (-1 against … 1 straight at it). */
  windAlong?: number;
  /** Slope from the fire up to the plant (rise over run; fire climbs faster than it descends). */
  slope?: number;
}

/** Chance that a plant next to a burning one catches fire during `seconds` (0–1). */
export function islesTerrainIgniteChanceV1(rules: IslesTerrainFloraRulesV1, plantId: string | null, air: IslesTerrainFireAirV1, seconds: number): number {
  const plant = plantId ? rules.plants[plantId] : undefined, fire = rules.fire;
  if (!plant || plant.fire.flammability <= 0 || air.wetness >= fire.wetnessStops || seconds <= 0) return 0;
  const rate = fire.spreadPerSecond * plant.fire.flammability * (1 - air.wetness) * (1 + fire.windBoost * Math.max(0, air.windAlong ?? 0)) * (1 + fire.slopeBoost * Math.max(0, air.slope ?? 0));
  return 1 - Math.exp(-rate * seconds);
}

/** What a burning plant does and leaves: how long it burns, the hurt next to it, the smoke, the ground it leaves and
 * the days before it grows back (0: never). */
export function islesTerrainBurnV1(rules: IslesTerrainFloraRulesV1, plantId: string): {seconds: number; damagePerSecond: number; smokeMeters: number; leavesTile: string; regrowDays: number} | null {
  const plant = rules.plants[plantId];
  if (!plant || plant.fire.flammability <= 0) return null;
  return {seconds: plant.fire.burnSeconds, damagePerSecond: rules.fire.damagePerSecond, smokeMeters: rules.fire.smokeMeters * Math.min(1, plant.height / 4 + 0.25), leavesTile: rules.fire.scorchedTile, regrowDays: plant.fire.regrowDays};
}

/** A patch of vegetation for the fire: one plant (or null) and one ground tile per cell, row by row, and the state of
 * each cell: 0 untouched, above 0 the seconds it will still burn, -1 burnt. */
export interface IslesTerrainFireGridV1 { width: number; depth: number; plants: (string | null)[]; tiles?: string[]; heights?: ArrayLike<number>; cellMeters?: number; state: Float32Array }

/** Lights a cell (if it carries a plant that burns and stands on ground that is not fireproof). Returns a new grid. */
export function islesTerrainLightV1(rules: IslesTerrainFloraRulesV1, grid: IslesTerrainFireGridV1, cell: number): IslesTerrainFireGridV1 {
  const state = Float32Array.from(grid.state), plant = grid.plants[cell], burn = plant ? islesTerrainBurnV1(rules, plant) : null;
  if (burn && state[cell] === 0 && !(grid.tiles && rules.fire.fireproofTiles.includes(grid.tiles[cell]))) state[cell] = burn.seconds;
  return {...grid, state};
}

/** Advances a fire by `seconds`: burning cells burn down, and each may light its four neighbours according to their
 * plant, the wetness, the wind (`windX`, `windZ`: unit direction the wind blows to) and the slope. `random` is the
 * caller's seeded source. Returns a new grid and the cells lit and burnt out during the step. */
export function islesTerrainFireStepV1(rules: IslesTerrainFloraRulesV1, grid: IslesTerrainFireGridV1, air: {wetness: number; windX?: number; windZ?: number}, seconds: number,
  random: () => number): {grid: IslesTerrainFireGridV1; lit: number[]; burnt: number[]} {
  const {width, depth} = grid, state = Float32Array.from(grid.state), lit: number[] = [], burnt: number[] = [];
  for (let cell = 0; cell < state.length; cell++) {
    if (grid.state[cell] <= 0) continue;
    const ix = cell % width, iz = (cell - ix) / width;
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const x = ix + dx, z = iz + dz, next = z * width + x;
      if (x < 0 || z < 0 || x >= width || z >= depth || grid.state[next] !== 0 || state[next] !== 0) continue;
      const plant = grid.plants[next];
      if (!plant || (grid.tiles && rules.fire.fireproofTiles.includes(grid.tiles[next]))) continue;
      const slope = grid.heights ? (grid.heights[next] - grid.heights[cell]) / (grid.cellMeters ?? 1) : 0;
      const chance = islesTerrainIgniteChanceV1(rules, plant, {wetness: air.wetness, windAlong: dx * (air.windX ?? 0) + dz * (air.windZ ?? 0), slope}, seconds);
      if (chance > 0 && random() < chance) { state[next] = rules.plants[plant].fire.burnSeconds; lit.push(next); }
    }
    state[cell] = grid.state[cell] - seconds;
    if (state[cell] <= 0) { state[cell] = -1; burnt.push(cell); }
  }
  return {grid: {...grid, state}, lit, burnt};
}
