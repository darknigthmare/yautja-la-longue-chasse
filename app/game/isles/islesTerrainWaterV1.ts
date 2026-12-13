/** The Isles V1 · fresh water as one network (chantier 2, réponse 36).
 *
 * Pure functions over a height field: every drop that falls on land is routed downhill to the sea. Hollows are filled
 * to their spill point first (they become lakes), so the routed surface never rises along a course: no river climbs.
 * Along the way the water is named: source, torrent (steep), river, lake, marsh (flat and wet), estuary (river within
 * reach of the tide), dry bed (arid climates) or frozen course (polar climate).
 *
 * The generator can call this on any window of its relief (one island, one zone) with heights in metres above mean sea.
 * Nothing here reads the clock or a random source. Tuning: `water` in app/game/data/islesTerrainNatureV1.json. */

/** A rectangular height field, row by row from the north-west corner: `heights[iz * width + ix]`, metres above mean sea. */
export interface IslesTerrainFieldV1 { width: number; depth: number; cellMeters: number; heights: ArrayLike<number> }

/** How much of the rain runs off under a climate; `seasonal` beds are dry most of the year, `frozen` ones are ice. */
export interface IslesTerrainClimateWaterV1 { runoff: number; seasonal: boolean; frozen: boolean }

export interface IslesTerrainWaterRulesV1 {
  /** Cells at or below this height are the sea (metres). */
  seaLevel: number;
  /** Smallest drop given to the filled surface from one cell to the next (metres): keeps flat water flowing. */
  epsilon: number;
  /** Drained area from which a course exists, and from which it is a river (m²). */
  streamAreaM2: number; riverAreaM2: number;
  /** Slope (rise over run) from which a course is a torrent. */
  torrentSlope: number;
  /** Land flatter than `marshSlope`, draining at least `marshAreaM2` and lower than `marshMaxAboveSea` is marsh. */
  marshSlope: number; marshAreaM2: number; marshMaxAboveSea: number;
  /** A filled hollow is a lake from this depth and this area. */
  lakeMinDepth: number; lakeMinAreaM2: number;
  /** A river lower than this above the sea is an estuary (metres). */
  estuaryAboveSea: number;
  width: {perSqrtKm2: number; min: number; max: number};
  depth: {perSqrtKm2: number; min: number; max: number};
  climates: Record<string, IslesTerrainClimateWaterV1>;
  labels: Record<IslesTerrainWaterKindV1, string>;
}

export type IslesTerrainWaterKindV1 = "none" | "sea" | "lake" | "source" | "torrent" | "river" | "marsh" | "estuary" | "wadi" | "ice";
/** Order of the codes stored in `IslesTerrainHydroV1.kind`. */
export const ISLES_TERRAIN_WATER_KINDS_V1: readonly IslesTerrainWaterKindV1[] = ["none", "sea", "lake", "source", "torrent", "river", "marsh", "estuary", "wadi", "ice"];
const CODE = Object.fromEntries(ISLES_TERRAIN_WATER_KINDS_V1.map((kind, i) => [kind, i])) as Record<IslesTerrainWaterKindV1, number>;
const COURSES = new Set<number>([CODE.source, CODE.torrent, CODE.river, CODE.estuary, CODE.wadi, CODE.ice]);

export interface IslesTerrainLakeV1 {
  id: number;
  cells: number[];
  /** Height of the water surface (metres). */
  level: number;
  maxDepth: number;
  /** Cell where the lake spills (the lowest cell of its rim on the way down), or -1 when it touches the edge. */
  outlet: number;
}
export interface IslesTerrainRiverV1 {
  id: number;
  /** Cells from the source down to the mouth, a confluence or the edge of the field. */
  cells: number[];
  source: number;
  /** Where it ends: in the sea, in another course (`into` is its id), or at the edge of the field. */
  end: "sea" | "confluence" | "edge";
  into: number | null;
  lengthMeters: number;
  /** Height lost from source to end (metres, never negative). */
  dropMeters: number;
}
export interface IslesTerrainHydroV1 {
  field: IslesTerrainFieldV1;
  /** Water or ground surface used for routing: the ground, raised to the spill level inside hollows. */
  filled: Float64Array;
  /** Index of the cell each cell drains to; -1 for the sea and for cells that leave the field. */
  to: Int32Array;
  /** Drained area upstream of each cell, itself included (m², already weighted by the runoff of the climate). */
  area: Float64Array;
  /** Code of the water of each cell: index in `ISLES_TERRAIN_WATER_KINDS_V1`. */
  kind: Uint8Array;
  /** Id of the river through each cell, or -1. */
  riverOf: Int32Array;
  sources: number[];
  lakes: IslesTerrainLakeV1[];
  rivers: IslesTerrainRiverV1[];
}

/** Builds a field by sampling `heightAt` at each cell (cell coordinates). */
export function islesTerrainFieldV1(width: number, depth: number, cellMeters: number, heightAt: (ix: number, iz: number) => number): IslesTerrainFieldV1 {
  const heights = new Float64Array(width * depth);
  for (let iz = 0; iz < depth; iz++) for (let ix = 0; ix < width; ix++) heights[iz * width + ix] = heightAt(ix, iz);
  return {width, depth, cellMeters, heights};
}

/** Runoff of a climate name of the archipelago (falls back to `default`). */
export function islesTerrainClimateWaterV1(rules: IslesTerrainWaterRulesV1, climate?: string): IslesTerrainClimateWaterV1 {
  return (climate && rules.climates[climate]) || rules.climates.default;
}

const DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1];

/** Min-heap of cell indices ordered by a key array (ties: lower index first, so the result does not depend on push order). */
function createHeap(keys: Float64Array) {
  const items: number[] = [];
  const less = (a: number, b: number) => keys[a] < keys[b] || (keys[a] === keys[b] && a < b);
  return {
    get size() { return items.length; },
    push(cell: number) {
      let i = items.length; items.push(cell);
      while (i > 0) { const parent = (i - 1) >> 1; if (!less(items[i], items[parent])) break; [items[i], items[parent]] = [items[parent], items[i]]; i = parent; }
    },
    pop(): number {
      const top = items[0], last = items.pop() as number;
      if (items.length) {
        items[0] = last;
        for (let i = 0; ;) {
          const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < items.length && less(items[l], items[m])) m = l;
          if (r < items.length && less(items[r], items[m])) m = r;
          if (m === i) break;
          [items[i], items[m]] = [items[m], items[i]]; i = m;
        }
      }
      return top;
    },
  };
}

/** Routes the water of a field. `climate` is the climate name of the island (data of the archipelago): it scales the
 * runoff and turns courses into dry beds or ice. Cost: O(n log n) in the number of cells. */
export function islesTerrainHydrologyV1(field: IslesTerrainFieldV1, rules: IslesTerrainWaterRulesV1, climate?: string): IslesTerrainHydroV1 {
  const {width, depth, cellMeters, heights} = field, n = width * depth, sea = rules.seaLevel;
  const filled = new Float64Array(n), to = new Int32Array(n).fill(-1), done = new Uint8Array(n), isSea = new Uint8Array(n);
  const heap = createHeap(filled), order: number[] = [];
  // 1. Fill hollows from the outlets inward (priority flood): the sea first, then the edge of the field.
  for (let i = 0; i < n; i++) {
    const ix = i % width, iz = (i - ix) / width, h = heights[i];
    filled[i] = h;
    if (h <= sea) isSea[i] = 1;
    if (isSea[i] || ix === 0 || iz === 0 || ix === width - 1 || iz === depth - 1) { done[i] = 1; heap.push(i); }
  }
  while (heap.size) {
    const c = heap.pop(), cx = c % width, cz = (c - cx) / width;
    order.push(c);
    for (let d = 0; d < 8; d++) {
      const x = cx + DX[d], z = cz + DZ[d];
      if (x < 0 || z < 0 || x >= width || z >= depth) continue;
      const m = z * width + x;
      if (done[m]) continue;
      done[m] = 1; filled[m] = Math.max(heights[m], filled[c] + rules.epsilon); heap.push(m);
    }
  }
  // 2. Each land cell drains to its steepest lower neighbour on the filled surface (one always exists inside the field).
  for (let i = 0; i < n; i++) {
    if (isSea[i]) continue;
    const ix = i % width, iz = (i - ix) / width; let best = -1, bestSlope = 0;
    for (let d = 0; d < 8; d++) {
      const x = ix + DX[d], z = iz + DZ[d];
      if (x < 0 || z < 0 || x >= width || z >= depth) continue;
      const m = z * width + x, slope = (filled[i] - filled[m]) / (d % 2 ? Math.SQRT2 : 1);
      if (slope > bestSlope) { bestSlope = slope; best = m; }
    }
    to[i] = best;
  }
  // 3. Drained area, from the highest cell down (the flood order is ascending on the filled surface).
  const runoff = islesTerrainClimateWaterV1(rules, climate), cellArea = cellMeters * cellMeters, area = new Float64Array(n);
  for (let k = order.length - 1; k >= 0; k--) {
    const c = order[k];
    if (isSea[c]) continue;
    area[c] += cellArea * runoff.runoff;
    if (to[c] >= 0 && !isSea[to[c]]) area[to[c]] += area[c];
  }
  // 4. Lakes: connected cells filled deeper than the threshold.
  const kind = new Uint8Array(n), lakeOf = new Int32Array(n).fill(-1), lakes: IslesTerrainLakeV1[] = [];
  for (let i = 0; i < n; i++) {
    if (isSea[i]) { kind[i] = CODE.sea; continue; }
    if (lakeOf[i] >= 0 || filled[i] - heights[i] < rules.lakeMinDepth) continue;
    const cells: number[] = [i], id = lakes.length; lakeOf[i] = id;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k], cx = c % width, cz = (c - cx) / width;
      for (let d = 0; d < 8; d++) {
        const x = cx + DX[d], z = cz + DZ[d];
        if (x < 0 || z < 0 || x >= width || z >= depth) continue;
        const m = z * width + x;
        if (lakeOf[m] < 0 && !isSea[m] && filled[m] - heights[m] >= rules.lakeMinDepth) { lakeOf[m] = id; cells.push(m); }
      }
    }
    if (cells.length * cellArea < rules.lakeMinAreaM2) { for (const c of cells) lakeOf[c] = -2; continue; }
    let level = Infinity, maxDepth = 0, lowest = cells[0];
    for (const c of cells) { level = Math.min(level, filled[c]); maxDepth = Math.max(maxDepth, filled[c] - heights[c]); if (filled[c] < filled[lowest]) lowest = c; }
    let outlet = lowest;
    while (outlet >= 0 && lakeOf[outlet] === id) outlet = to[outlet];
    for (const c of cells) kind[c] = CODE.lake;
    lakes.push({id, cells, level, maxDepth, outlet});
  }
  for (let i = 0; i < n; i++) if (lakeOf[i] === -2) lakeOf[i] = -1;
  // 5. Courses and marshes.
  const slopeOf = (i: number) => to[i] < 0 ? 0 : (filled[i] - filled[to[i]]) / (cellMeters * (Math.abs(to[i] - i) === 1 || Math.abs(to[i] - i) === width ? 1 : Math.SQRT2));
  const fed = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (!isSea[i] && area[i] >= rules.streamAreaM2 && to[i] >= 0) fed[to[i]] = 1;
  const sources: number[] = [];
  for (let i = 0; i < n; i++) {
    if (isSea[i] || kind[i] === CODE.lake) continue;
    const above = heights[i] - sea;
    if (area[i] >= rules.streamAreaM2) {
      if (!fed[i]) { kind[i] = CODE.source; sources.push(i); }
      else if (area[i] >= rules.riverAreaM2 && above <= rules.estuaryAboveSea) kind[i] = CODE.estuary;
      else if (runoff.frozen) kind[i] = CODE.ice;
      else if (runoff.seasonal) kind[i] = CODE.wadi;
      else if (slopeOf(i) >= rules.torrentSlope) kind[i] = CODE.torrent;
      else kind[i] = area[i] >= rules.riverAreaM2 ? CODE.river : slopeOf(i) >= rules.torrentSlope / 2 ? CODE.torrent : CODE.river;
    } else if (!runoff.seasonal && !runoff.frozen && area[i] >= rules.marshAreaM2 && above <= rules.marshMaxAboveSea && slopeOf(i) <= rules.marshSlope) kind[i] = CODE.marsh;
  }
  // 6. Rivers: one per source, followed down to the sea, to a course already traced, or to the edge.
  const riverOf = new Int32Array(n).fill(-1), rivers: IslesTerrainRiverV1[] = [];
  // The longest course is traced first, so it keeps its name down to the sea and the shorter ones join it.
  const steps = (start: number) => { let count = 0; for (let c = start; c >= 0 && !isSea[c] && count <= n; c = to[c]) count++; return count; };
  const reach = new Map(sources.map(source => [source, steps(source)]));
  const longestFirst = [...sources].sort((a, b) => (reach.get(b) as number) - (reach.get(a) as number) || a - b);
  for (const source of longestFirst) {
    const id = rivers.length, cells: number[] = []; let c = source, lengthMeters = 0, end: IslesTerrainRiverV1["end"] = "edge", into: number | null = null;
    for (let guard = 0; guard <= n; guard++) {
      cells.push(c); riverOf[c] = id;
      const next = to[c];
      if (next < 0) { end = "edge"; break; }
      lengthMeters += cellMeters * (Math.abs(next - c) === 1 || Math.abs(next - c) === width ? 1 : Math.SQRT2);
      if (isSea[next]) { end = "sea"; break; }
      if (riverOf[next] >= 0) { end = "confluence"; into = riverOf[next]; break; }
      c = next;
    }
    rivers.push({id, cells, source, end, into, lengthMeters, dropMeters: filled[source] - filled[cells[cells.length - 1]]});
  }
  return {field, filled, to, area, kind, riverOf, sources, lakes, rivers};
}

/** Cells from `start` down to the sea or the edge of the field, `start` included. */
export function islesTerrainFlowPathV1(hydro: IslesTerrainHydroV1, start: number): number[] {
  const path: number[] = [], limit = hydro.to.length;
  for (let c = start; c >= 0 && path.length <= limit; c = hydro.to[c]) path.push(c);
  return path;
}

/** True when the water of a cell reaches the sea inside the field (false when it leaves by the edge). */
export function islesTerrainReachesSeaV1(hydro: IslesTerrainHydroV1, start: number): boolean {
  const path = islesTerrainFlowPathV1(hydro, start);
  return hydro.kind[path[path.length - 1]] === CODE.sea;
}

export interface IslesTerrainWaterCellV1 {
  kind: IslesTerrainWaterKindV1; label: string;
  /** Width and depth of the water (metres); 0 on dry land. A dry bed keeps its width and has no depth. */
  widthMeters: number; depthMeters: number;
  /** Height of the water surface, or of the ground on dry land (metres). */
  surface: number;
  /** Unit direction of the flow in the field (x east, z south); zero in the sea and in still water at the edge. */
  flowX: number; flowZ: number;
  /** True when a body can cross on foot (shallow course, marsh, dry bed, ice). */
  fordable: boolean;
}

/** What the water is at a cell, for the generator (tile kind, ford) and for gameplay (crossing, drinking, tracks). */
export function islesTerrainWaterAtV1(hydro: IslesTerrainHydroV1, rules: IslesTerrainWaterRulesV1, ix: number, iz: number): IslesTerrainWaterCellV1 {
  const {width, cellMeters, heights} = hydro.field, i = iz * width + ix, code = hydro.kind[i], kind = ISLES_TERRAIN_WATER_KINDS_V1[code];
  const next = hydro.to[i], dx = next < 0 ? 0 : (next % width) - ix, dz = next < 0 ? 0 : Math.floor(next / width) - iz, norm = Math.hypot(dx, dz) || 1;
  const root = Math.sqrt(hydro.area[i] / 1e6), clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  let widthMeters = 0, depthMeters = 0;
  if (COURSES.has(code)) {
    widthMeters = clamp(rules.width.perSqrtKm2 * root, rules.width.min, rules.width.max);
    depthMeters = kind === "wadi" ? 0 : clamp(rules.depth.perSqrtKm2 * root, rules.depth.min, rules.depth.max);
  } else if (kind === "lake") { widthMeters = cellMeters; depthMeters = hydro.filled[i] - heights[i]; }
  else if (kind === "marsh") { widthMeters = cellMeters; depthMeters = rules.depth.min; }
  else if (kind === "sea") { widthMeters = cellMeters; depthMeters = rules.seaLevel - heights[i]; }
  const fordable = kind === "marsh" || kind === "wadi" || kind === "ice" || kind === "source" || (COURSES.has(code) && depthMeters <= 1);
  return {kind, label: rules.labels[kind], widthMeters, depthMeters, surface: kind === "sea" ? rules.seaLevel : hydro.filled[i], flowX: dx / norm, flowZ: dz / norm, fordable};
}

/** Share of each water kind over the land of a field (0–1) and the totals a review needs. */
export function islesTerrainWaterSummaryV1(hydro: IslesTerrainHydroV1): {land: number; counts: Record<IslesTerrainWaterKindV1, number>; riversToSea: number; longestMeters: number} {
  const counts = Object.fromEntries(ISLES_TERRAIN_WATER_KINDS_V1.map(kind => [kind, 0])) as Record<IslesTerrainWaterKindV1, number>;
  for (let i = 0; i < hydro.kind.length; i++) counts[ISLES_TERRAIN_WATER_KINDS_V1[hydro.kind[i]]]++;
  return {land: hydro.kind.length - counts.sea, counts, riversToSea: hydro.rivers.filter(river => river.end === "sea").length,
    longestMeters: hydro.rivers.reduce((max, river) => Math.max(max, river.lengthMeters), 0)};
}
