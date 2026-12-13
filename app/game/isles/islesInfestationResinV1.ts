/**
 * The Isles V1 · mode Infestation · the resin and its filaments, on a grid (answers 27, 28 and 34 of the third brief;
 * tools of answer 44: fire drives the resin back). Data: app/game/data/islesInfestationHiveV1.json, section `resin`;
 * no value of play lives in this code.
 *
 * Pure and deterministic: no clock, no Math.random (the only chance is a hash of the cell and the seed).
 * - The grid is abstract: the integrator says what each cell is (tunnel, wall, street, open ground, or blocked).
 * - Each hive (an owner, a small integer) has sources (its heart and its nests) and a budget of cells that fills with
 *   time. A budget buys the cheapest free cell that touches the hive's resin: near a source first, and tunnels, walls
 *   and streets before open ground.
 * - A cell is thin when it is taken and thickens with time; fire thins it, removes it and leaves the ground scorched
 *   for a while. The resin of an owner that receives no rate (a dead hive) withers.
 * - The covered share of the island is kept up to date (it serves the defeat).
 */

/** What a cell of the grid is for the resin. `blocked` is the sea, deep water or solid rock: never covered. */
export type IslesInfestationTerrainV1 = "blocked" | "open" | "street" | "wall" | "tunnel";

/** The terrains in the order of their code in `grid.terrain`. */
export const ISLES_INFESTATION_TERRAINS_V1: readonly IslesInfestationTerrainV1[] = ["blocked", "open", "street", "wall", "tunnel"];

/** The walkable grid of the island, in cells of `cellMeters` side from (`originX`, `originZ`). */
export interface IslesInfestationGridV1 {
  originX: number; originZ: number; cellMeters: number; width: number; height: number;
  /** Code of the terrain of each cell (index in ISLES_INFESTATION_TERRAINS_V1), row by row. */
  terrain: Uint8Array;
  /** Cells that are not blocked: the island, for the covered share. */
  land: number;
}

export interface IslesInfestationResinRulesV1 {
  growth: {
    cellsPerMinute: number; perBuilder: number; hostBoost: number; hostBoostSeconds: number; maxCellsPerMinute: number;
    /** How easily the resin takes each terrain (0: never). */
    terrain: Record<IslesInfestationTerrainV1, number>;
    jitter: number; startDensity: number; thickenPerMinute: number; witherPerMinute: number;
  };
  fire: {densityPerSecond: number; scorchSeconds: number};
  coverage: {warn: number; defeat: number};
  effects: {minDensity: number; creatureSpeed: number; creatureStealth: number; senseRadiusMeters: number; hunterSpeed: number; cloakScramble: number; thermalScramble: number};
  places: {radiusMeters: number; noCivilians: number; lightsOut: number; doorsSealed: number};
}

/** The resin of an island. Typed arrays: use islesInfestationResinSaveV1 to keep it in a save. */
export interface IslesInfestationResinStateV1 {
  /** Thickness of each cell, 0 (none) to 1. */
  density: Float32Array;
  /** Owner (hive) of each cell, -1 when free. */
  owner: Int16Array;
  /** Seconds each cell stays scorched (no resin can come back). */
  scorch: Float32Array;
  /** Cells of each owner. */
  cells: Record<number, number>;
  covered: number;
  /** Source cells of each owner: its heart and its nests. */
  sources: Record<number, number[]>;
  /** Free cells each owner may take next. */
  frontier: Map<number, Set<number>>;
  /** Fraction of a cell each owner has saved. */
  budget: Record<number, number>;
  /** Cells that changed since the last drain (islesInfestationResinDrainV1). */
  changed: number[];
  seed: number;
}

/** What is kept of the resin in a save: only the covered and scorched cells. */
export interface IslesInfestationResinSaveV1 {
  width: number; height: number; seed: number;
  /** index, owner, thousandths of density, for each covered cell. */
  cells: number[];
  /** index, seconds, for each scorched cell. */
  scorch: number[];
  sources: Record<number, number[]>;
  budget: Record<number, number>;
}

/** What the resin does to whoever stands at a point. Every factor is 1 (or 0 for the scrambles) off the resin. */
export interface IslesInfestationResinEffectsV1 {
  cell: number; density: number; owner: number; onResin: boolean;
  /** Multiplier of the speed of a creature, and of how far it is noticed. */
  creatureSpeed: number; creatureStealth: number;
  /** Multiplier of the speed of the hunter. */
  hunterSpeed: number;
  /** 0 to 1: how much the cloak and the thermal vision are scrambled. */
  cloakScramble: number; thermalScramble: number;
  /** The hive feels what walks here, cloaked or not. */
  sensed: boolean;
}

/** What the resin made of a place (a street, a building, a station). */
export interface IslesInfestationResinPlaceV1 { share: number; civiliansGone: boolean; lightsOut: boolean; doorsSealed: boolean }

const SIDES: readonly [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function hash01(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Builds the grid: `terrainAt` is asked once for the centre of each cell (metres of the world). */
export function createIslesInfestationGridV1(spec: {originX: number; originZ: number; cellMeters: number; width: number; height: number},
  terrainAt: (x: number, z: number, cellX: number, cellZ: number) => IslesInfestationTerrainV1): IslesInfestationGridV1 {
  const terrain = new Uint8Array(spec.width * spec.height);
  let land = 0;
  for (let cz = 0; cz < spec.height; cz++) for (let cx = 0; cx < spec.width; cx++) {
    const code = Math.max(0, ISLES_INFESTATION_TERRAINS_V1.indexOf(terrainAt(spec.originX + (cx + 0.5) * spec.cellMeters, spec.originZ + (cz + 0.5) * spec.cellMeters, cx, cz)));
    terrain[cz * spec.width + cx] = code;
    if (code > 0) land++;
  }
  return {...spec, terrain, land};
}

/** Index of the cell under a point, -1 outside the grid. */
export function islesInfestationGridCellV1(grid: IslesInfestationGridV1, x: number, z: number): number {
  const cx = Math.floor((x - grid.originX) / grid.cellMeters), cz = Math.floor((z - grid.originZ) / grid.cellMeters);
  return cx < 0 || cz < 0 || cx >= grid.width || cz >= grid.height ? -1 : cz * grid.width + cx;
}

/** Centre of a cell, in metres of the world. */
export function islesInfestationGridPointV1(grid: IslesInfestationGridV1, index: number): {x: number; z: number} {
  return {x: grid.originX + ((index % grid.width) + 0.5) * grid.cellMeters, z: grid.originZ + (Math.floor(index / grid.width) + 0.5) * grid.cellMeters};
}

/** Terrain of a cell (`blocked` outside the grid). */
export function islesInfestationGridTerrainV1(grid: IslesInfestationGridV1, index: number): IslesInfestationTerrainV1 {
  return index < 0 ? "blocked" : ISLES_INFESTATION_TERRAINS_V1[grid.terrain[index]] ?? "blocked";
}

/** The nearest cell the resin can take around a point, within `reachCells`; -1 when there is none. */
export function islesInfestationGridNearestV1(grid: IslesInfestationGridV1, x: number, z: number, reachCells = 4): number {
  const cx = Math.min(grid.width - 1, Math.max(0, Math.floor((x - grid.originX) / grid.cellMeters)));
  const cz = Math.min(grid.height - 1, Math.max(0, Math.floor((z - grid.originZ) / grid.cellMeters)));
  let best = -1, bestFar = Infinity;
  for (let dz = -reachCells; dz <= reachCells; dz++) for (let dx = -reachCells; dx <= reachCells; dx++) {
    const ux = cx + dx, uz = cz + dz;
    if (ux < 0 || uz < 0 || ux >= grid.width || uz >= grid.height || grid.terrain[uz * grid.width + ux] === 0) continue;
    const far = dx * dx + dz * dz;
    if (far < bestFar) { bestFar = far; best = uz * grid.width + ux; }
  }
  return best;
}

/** Empty resin on a grid. */
export function createIslesInfestationResinV1(grid: IslesInfestationGridV1, seed: number): IslesInfestationResinStateV1 {
  const size = grid.width * grid.height;
  return {density: new Float32Array(size), owner: new Int16Array(size).fill(-1), scorch: new Float32Array(size), cells: {}, covered: 0,
    sources: {}, frontier: new Map(), budget: {}, changed: [], seed};
}

function frontierOf(state: IslesInfestationResinStateV1, owner: number): Set<number> {
  let set = state.frontier.get(owner);
  if (!set) { set = new Set(); state.frontier.set(owner, set); }
  return set;
}

/** Calls `visit` for each of the four neighbours of a cell inside the grid. */
function around(grid: IslesInfestationGridV1, index: number, visit: (neighbour: number) => void): void {
  const cx = index % grid.width, cz = Math.floor(index / grid.width);
  for (const [dx, dz] of SIDES) {
    const ux = cx + dx, uz = cz + dz;
    if (ux >= 0 && uz >= 0 && ux < grid.width && uz < grid.height) visit(uz * grid.width + ux);
  }
}

function take(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, index: number, owner: number, density = rules.growth.startDensity): void {
  const before = state.owner[index];
  if (before === owner) return;
  if (before >= 0) state.cells[before] = (state.cells[before] ?? 1) - 1; else state.covered++;
  state.owner[index] = owner;
  if (before < 0) state.density[index] = density;
  state.cells[owner] = (state.cells[owner] ?? 0) + 1;
  state.changed.push(index);
  const frontier = frontierOf(state, owner);
  around(grid, index, neighbour => { if (state.owner[neighbour] !== owner) frontier.add(neighbour); });
}

function release(state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, index: number, scorchSeconds: number): void {
  const before = state.owner[index];
  if (before < 0) return;
  state.cells[before] = (state.cells[before] ?? 1) - 1;
  state.covered--;
  state.owner[index] = -1;
  state.density[index] = 0;
  state.scorch[index] = Math.max(state.scorch[index], scorchSeconds);
  state.changed.push(index);
  // Whoever touches the freed cell, or has a source on it, may take it back.
  around(grid, index, neighbour => { if (state.owner[neighbour] >= 0) frontierOf(state, state.owner[neighbour]).add(index); });
  for (const owner of Object.keys(state.sources)) if (state.sources[Number(owner)].includes(index)) frontierOf(state, Number(owner)).add(index);
}

/**
 * Gives an owner a source (the heart of a hive, a nest) at a point, on the nearest cell the resin can take, and covers
 * that cell. Returns the cell, -1 when there is no ground around.
 */
export function islesInfestationResinAddSourceV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, owner: number, x: number, z: number): number {
  const index = islesInfestationGridNearestV1(grid, x, z);
  if (index < 0) return -1;
  const list = state.sources[owner] ?? (state.sources[owner] = []);
  if (!list.includes(index)) list.push(index);
  take(rules, state, grid, index, owner);
  state.scorch[index] = 0;
  return index;
}

/** Withdraws a source cell from an owner (a nest that seceded or was destroyed). The resin already there stays. */
export function islesInfestationResinDropSourceV1(state: IslesInfestationResinStateV1, owner: number, index: number): void {
  state.sources[owner] = (state.sources[owner] ?? []).filter(item => item !== index);
}

function touches(state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, index: number, owner: number): boolean {
  let found = false;
  around(grid, index, neighbour => { if (state.owner[neighbour] === owner) found = true; });
  return found;
}

/** Cells between a cell and the nearest source of an owner. */
function sourceDistance(state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, index: number, owner: number): number {
  const cx = index % grid.width, cz = Math.floor(index / grid.width);
  let best = Infinity;
  for (const source of state.sources[owner] ?? []) best = Math.min(best, Math.hypot(cx - source % grid.width, cz - Math.floor(source / grid.width)));
  return Number.isFinite(best) ? best : 0;
}

/**
 * Lets an owner take up to `count` free cells that touch its resin, the cheapest first. Returns how many it took (fewer
 * when it is hemmed in by the sea, by scorched ground or by another hive).
 */
export function islesInfestationResinGrowV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, owner: number, count: number): number {
  const frontier = frontierOf(state, owner), sources = state.sources[owner] ?? [];
  let taken = 0;
  while (taken < count) {
    let best = -1, bestScore = Infinity;
    for (const index of frontier) {
      const ease = rules.growth.terrain[ISLES_INFESTATION_TERRAINS_V1[grid.terrain[index]]] ?? 0;
      if (state.owner[index] >= 0 || ease <= 0 || (!touches(state, grid, index, owner) && !sources.includes(index))) { frontier.delete(index); continue; }
      if (state.scorch[index] > 0) continue;
      const score = (sourceDistance(state, grid, index, owner) + 1) / ease * (1 + rules.growth.jitter * hash01(index, owner, state.seed));
      if (score < bestScore || (score === bestScore && index < best)) { bestScore = score; best = index; }
    }
    if (best < 0) break;
    take(rules, state, grid, best, owner);
    taken++;
  }
  return taken;
}

/**
 * Advances the resin by `seconds`: scorched ground cools, living resin thickens, the resin of an owner absent from
 * `rates` withers, and each owner of `rates` (cells per minute) takes the cells its budget buys. Returns the cells taken.
 */
export function islesInfestationResinStepV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, seconds: number, rates: Readonly<Record<number, number>>): number {
  const thicken = rules.growth.thickenPerMinute * seconds / 60, wither = rules.growth.witherPerMinute * seconds / 60;
  for (let index = 0; index < state.owner.length; index++) {
    if (state.scorch[index] > 0) state.scorch[index] = Math.max(0, state.scorch[index] - seconds);
    const owner = state.owner[index];
    if (owner < 0) continue;
    if (rates[owner] !== undefined) { if (state.density[index] < 1) state.density[index] = Math.min(1, state.density[index] + thicken); }
    else if ((state.density[index] -= wither) <= 0) release(state, grid, index, 0);
  }
  let taken = 0;
  for (const owner of Object.keys(rates).map(Number).sort((a, b) => a - b)) {
    const budget = (state.budget[owner] ?? 0) + Math.max(0, Math.min(rules.growth.maxCellsPerMinute, rates[owner])) * seconds / 60, whole = Math.floor(budget);
    const got = whole > 0 ? islesInfestationResinGrowV1(rules, state, grid, owner, whole) : 0;
    // A hemmed-in hive does not hoard cells for later.
    state.budget[owner] = got < whole ? Math.min(1, budget - got) : budget - whole;
    taken += got;
  }
  return taken;
}

/**
 * Fire on a disc for `seconds`: it thins the resin, removes what is burnt through and scorches the ground (free ground
 * too: a firebreak). Returns the cells removed.
 */
export function islesInfestationResinBurnV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1,
  x: number, z: number, radius: number, seconds: number, intensity = 1): number {
  const loss = rules.fire.densityPerSecond * seconds * intensity, reach = Math.ceil(radius / grid.cellMeters) + 1;
  const cx = Math.floor((x - grid.originX) / grid.cellMeters), cz = Math.floor((z - grid.originZ) / grid.cellMeters);
  let removed = 0;
  for (let uz = Math.max(0, cz - reach); uz <= Math.min(grid.height - 1, cz + reach); uz++) for (let ux = Math.max(0, cx - reach); ux <= Math.min(grid.width - 1, cx + reach); ux++) {
    const index = uz * grid.width + ux, at = islesInfestationGridPointV1(grid, index);
    if (grid.terrain[index] === 0 || Math.hypot(at.x - x, at.z - z) > radius) continue;
    if (state.owner[index] < 0) { state.scorch[index] = Math.max(state.scorch[index], rules.fire.scorchSeconds); continue; }
    if ((state.density[index] -= loss) <= 0) { release(state, grid, index, rules.fire.scorchSeconds); removed++; }
    else state.changed.push(index);
  }
  return removed;
}

/** The cells of `loser` that touch the resin of `winner`: the front between two hives (empty when they do not touch). */
export function islesInfestationResinBorderV1(state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, winner: number, loser: number): number[] {
  const border: number[] = [];
  if (!state.cells[winner] || !state.cells[loser]) return border;
  for (let index = 0; index < state.owner.length; index++) if (state.owner[index] === loser && touches(state, grid, index, winner)) border.push(index);
  return border;
}

/**
 * Moves the front: `winner` takes up to `count` cells of `loser` that touch its resin, the nearest to its own sources
 * first. Returns the cells taken.
 */
export function islesInfestationResinPushV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, winner: number, loser: number, count: number): number {
  const border = islesInfestationResinBorderV1(state, grid, winner, loser)
    .map(index => ({index, far: sourceDistance(state, grid, index, winner)})).sort((a, b) => a.far - b.far || a.index - b.index).slice(0, Math.max(0, count));
  for (const item of border) take(rules, state, grid, item.index, winner);
  return border.length;
}

/** Gives `to` every cell of `from` (or only those `keep` accepts): a hive absorbed, a nest that secedes. Returns the cells moved. */
export function islesInfestationResinTransferV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, from: number, to: number, keep?: (index: number) => boolean): number {
  let moved = 0;
  for (let index = 0; index < state.owner.length; index++) if (state.owner[index] === from && (!keep || keep(index))) { take(rules, state, grid, index, to); moved++; }
  // The cells left to `from` that now touch `to` are a frontier again for neither; the free cells around stay candidates.
  return moved;
}

/** Share of the island covered by resin, 0 to 1 (answer 34: the island is lost at `coverage.defeat`). */
export function islesInfestationResinCoverageV1(state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1): number {
  return grid.land > 0 ? state.covered / grid.land : 0;
}

/** What the resin does to whoever stands at a point (answer 28). */
export function islesInfestationResinEffectsV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, x: number, z: number): IslesInfestationResinEffectsV1 {
  const cell = islesInfestationGridCellV1(grid, x, z), density = cell < 0 ? 0 : state.density[cell], owner = cell < 0 ? -1 : state.owner[cell];
  const e = rules.effects, onResin = owner >= 0 && density >= e.minDensity, k = onResin ? density : 0;
  return {cell, density, owner, onResin, sensed: onResin,
    creatureSpeed: 1 + (e.creatureSpeed - 1) * k, creatureStealth: 1 + (e.creatureStealth - 1) * k, hunterSpeed: 1 + (e.hunterSpeed - 1) * k,
    cloakScramble: e.cloakScramble * k, thermalScramble: e.thermalScramble * k};
}

/** Whether a hive feels the hunter: he stands on its resin, or within `senseRadiusMeters` of a thick cell of it. Returns the owner, -1 when nobody feels him. */
export function islesInfestationResinSensesV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, x: number, z: number): number {
  const reach = Math.ceil(rules.effects.senseRadiusMeters / grid.cellMeters);
  const cx = Math.floor((x - grid.originX) / grid.cellMeters), cz = Math.floor((z - grid.originZ) / grid.cellMeters);
  let best = -1, bestFar = Infinity;
  for (let uz = Math.max(0, cz - reach); uz <= Math.min(grid.height - 1, cz + reach); uz++) for (let ux = Math.max(0, cx - reach); ux <= Math.min(grid.width - 1, cx + reach); ux++) {
    const index = uz * grid.width + ux;
    if (state.owner[index] < 0 || state.density[index] < rules.effects.minDensity) continue;
    const at = islesInfestationGridPointV1(grid, index), far = Math.hypot(at.x - x, at.z - z);
    if (far <= Math.max(rules.effects.senseRadiusMeters, grid.cellMeters * 0.75) && far < bestFar) { bestFar = far; best = state.owner[index]; }
  }
  return best;
}

/** What the resin made of a place: share of its ground covered, and what follows (no civil life, lights out, doors sealed). */
export function islesInfestationResinPlaceV1(rules: IslesInfestationResinRulesV1, state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, x: number, z: number, radius = rules.places.radiusMeters): IslesInfestationResinPlaceV1 {
  const reach = Math.ceil(radius / grid.cellMeters);
  const cx = Math.floor((x - grid.originX) / grid.cellMeters), cz = Math.floor((z - grid.originZ) / grid.cellMeters);
  let ground = 0, covered = 0;
  for (let uz = Math.max(0, cz - reach); uz <= Math.min(grid.height - 1, cz + reach); uz++) for (let ux = Math.max(0, cx - reach); ux <= Math.min(grid.width - 1, cx + reach); ux++) {
    const index = uz * grid.width + ux, at = islesInfestationGridPointV1(grid, index);
    if (grid.terrain[index] === 0 || Math.hypot(at.x - x, at.z - z) > Math.max(radius, grid.cellMeters * 0.75)) continue;
    ground++;
    if (state.owner[index] >= 0) covered++;
  }
  const share = ground > 0 ? covered / ground : 0;
  return {share, civiliansGone: share >= rules.places.noCivilians, lightsOut: share >= rules.places.lightsOut, doorsSealed: share >= rules.places.doorsSealed};
}

/** The covered cells around a point, for the scene: only what is near the hunter is drawn. */
export function islesInfestationResinCellsV1(state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1, x: number, z: number, radius: number): {index: number; x: number; z: number; density: number; owner: number}[] {
  const reach = Math.ceil(radius / grid.cellMeters), list: {index: number; x: number; z: number; density: number; owner: number}[] = [];
  const cx = Math.floor((x - grid.originX) / grid.cellMeters), cz = Math.floor((z - grid.originZ) / grid.cellMeters);
  for (let uz = Math.max(0, cz - reach); uz <= Math.min(grid.height - 1, cz + reach); uz++) for (let ux = Math.max(0, cx - reach); ux <= Math.min(grid.width - 1, cx + reach); ux++) {
    const index = uz * grid.width + ux;
    if (state.owner[index] < 0) continue;
    const at = islesInfestationGridPointV1(grid, index);
    if (Math.hypot(at.x - x, at.z - z) <= radius) list.push({index, x: at.x, z: at.z, density: state.density[index], owner: state.owner[index]});
  }
  return list;
}

/** The cells that changed since the last call, each once, in ascending order; the list is emptied. */
export function islesInfestationResinDrainV1(state: IslesInfestationResinStateV1): number[] {
  const list = [...new Set(state.changed)].sort((a, b) => a - b);
  state.changed.length = 0;
  return list;
}

/** What a save keeps of the resin (plain numbers; densities to the thousandth). */
export function islesInfestationResinSaveV1(state: IslesInfestationResinStateV1, grid: IslesInfestationGridV1): IslesInfestationResinSaveV1 {
  const cells: number[] = [], scorch: number[] = [];
  for (let index = 0; index < state.owner.length; index++) {
    if (state.owner[index] >= 0) cells.push(index, state.owner[index], Math.max(1, Math.round(state.density[index] * 1000)));
    if (state.scorch[index] > 0) scorch.push(index, Math.ceil(state.scorch[index]));
  }
  return {width: grid.width, height: grid.height, seed: state.seed, cells, scorch,
    sources: Object.fromEntries(Object.entries(state.sources).map(([owner, list]) => [owner, [...list]])), budget: {...state.budget}};
}

/** Rebuilds the resin from a save; null when the save was made on a grid of another size. */
export function islesInfestationResinLoadV1(save: IslesInfestationResinSaveV1, grid: IslesInfestationGridV1): IslesInfestationResinStateV1 | null {
  if (save.width !== grid.width || save.height !== grid.height) return null;
  const state = createIslesInfestationResinV1(grid, save.seed);
  for (let i = 0; i + 2 < save.cells.length; i += 3) {
    const index = save.cells[i], owner = save.cells[i + 1];
    if (index < 0 || index >= state.owner.length || owner < 0 || state.owner[index] >= 0) continue;
    state.owner[index] = owner;
    state.density[index] = Math.min(1, save.cells[i + 2] / 1000);
    state.cells[owner] = (state.cells[owner] ?? 0) + 1;
    state.covered++;
  }
  for (let i = 0; i + 1 < save.scorch.length; i += 2) if (save.scorch[i] >= 0 && save.scorch[i] < state.scorch.length) state.scorch[save.scorch[i]] = save.scorch[i + 1];
  for (const [owner, list] of Object.entries(save.sources ?? {})) state.sources[Number(owner)] = [...list];
  state.budget = {...save.budget};
  for (let index = 0; index < state.owner.length; index++) {
    const owner = state.owner[index];
    if (owner >= 0) around(grid, index, neighbour => { if (state.owner[neighbour] !== owner) frontierOf(state, owner).add(neighbour); });
  }
  for (const [owner, list] of Object.entries(state.sources)) for (const index of list) if (state.owner[index] < 0) frontierOf(state, Number(owner)).add(index);
  return state;
}
