/** The Isles V1 · farmland laid out like real field systems (chantier 2, réponse 40).
 *
 * A piece of countryside is cut into blocks by lanes, each block into strips, each strip into fields; fields are closed
 * by hedges, dry-stone walls or fences according to the pattern (square sections of the American survey, bocage,
 * crofting strips, terraces, ranch paddocks), each with one gate and one crop.
 *
 * Pure and deterministic: the same seed gives the same plan. Positions are metres from the north-west corner of the
 * piece of land. Tuning: `farmland` in app/game/data/islesTerrainNatureV1.json. */

export interface IslesTerrainFarmPatternV1 {
  label: string;
  /** The real field system it follows, with its measures. */
  reference: string;
  /** Short side of a field (metres, min and max) and its length as a multiple of that side (min and max). */
  fieldMeters: [number, number]; aspect: [number, number];
  /** What closes the fields (key of `boundaries`) and the share of field edges that carry it. */
  boundary: string; boundaryShare: number;
  /** Distance between two lanes and width of a lane (metres). */
  laneEvery: number; laneWidth: number;
  crops: Record<string, number>;
}
export interface IslesTerrainFarmRulesV1 {
  patterns: Record<string, IslesTerrainFarmPatternV1>;
  /** Pattern of a zone of the archipelago, then of a biome (`default` otherwise). */
  zones: Record<string, string>; byBiome: Record<string, string>;
  boundaries: Record<string, {label: string; plant: string | null; blocksSight: boolean; width: number}>;
  /** Gates per field. */
  gateEvery: number;
  /** Plant of the flora data that stands for a crop, when there is one. */
  cropPlants: Record<string, string>;
}
export interface IslesTerrainFieldPlotV1 { id: number; x: number; z: number; width: number; depth: number; crop: string; /** Plant of the flora data, or null. */ plant: string | null; areaM2: number }
export interface IslesTerrainSegmentV1 { x1: number; z1: number; x2: number; z2: number }
export interface IslesTerrainFarmPlanV1 {
  pattern: string; width: number; depth: number;
  fields: IslesTerrainFieldPlotV1[];
  /** Hedges, walls or fences between fields (`kind` is a key of `boundaries`). */
  boundaries: (IslesTerrainSegmentV1 & {kind: string; width: number})[];
  lanes: (IslesTerrainSegmentV1 & {width: number})[];
  gates: {x: number; z: number; field: number}[];
}

/** Small seeded generator (mulberry32): the same seed gives the same sequence. */
export function islesTerrainRandomV1(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Field pattern of a zone: the one written for the zone, else the one of its biome. */
export function islesTerrainFarmPatternV1(rules: IslesTerrainFarmRulesV1, zoneId: string, biome: string): string {
  return rules.zones[zoneId] ?? rules.byBiome[biome] ?? rules.byBiome.default;
}

function pick(weights: Record<string, number>, roll: number): string {
  const entries = Object.entries(weights), total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let left = roll * total;
  for (const [id, weight] of entries) { left -= weight; if (left < 0) return id; }
  return entries[entries.length - 1][0];
}
/** Cuts a length into `count` parts with seeded uneven shares (each within 30 % of the even share). */
function cuts(length: number, count: number, random: () => number, even: boolean): number[] {
  const shares = Array.from({length: count}, () => even ? 1 : 0.7 + 0.6 * random()), total = shares.reduce((sum, share) => sum + share, 0);
  const edges = [0]; let at = 0;
  for (const share of shares) { at += share / total * length; edges.push(at); }
  edges[count] = length;
  return edges;
}

/** Lays out the fields of a piece of land `width` × `depth` metres with a pattern. Lanes run along the edges of the
 * blocks; fields fill the blocks without overlapping. */
export function islesTerrainParcelsV1(rules: IslesTerrainFarmRulesV1, patternId: string, width: number, depth: number, seed: number): IslesTerrainFarmPlanV1 {
  const pattern = rules.patterns[patternId], random = islesTerrainRandomV1(seed), boundary = rules.boundaries[pattern.boundary];
  const plan: IslesTerrainFarmPlanV1 = {pattern: patternId, width, depth, fields: [], boundaries: [], lanes: [], gates: []};
  const exact = patternId === "sections", lane = pattern.laneWidth;
  const columns = cuts(width, Math.max(1, Math.round(width / pattern.laneEvery)), random, exact), rows = cuts(depth, Math.max(1, Math.round(depth / pattern.laneEvery)), random, exact);
  for (const x of columns) plan.lanes.push({x1: x, z1: 0, x2: x, z2: depth, width: lane});
  for (const z of rows) plan.lanes.push({x1: 0, z1: z, x2: width, z2: z, width: lane});
  const edges = new Set<string>();
  const addEdge = (x1: number, z1: number, x2: number, z2: number) => {
    const key = [x1, z1, x2, z2].map(v => v.toFixed(2)).join(",");
    if (edges.has(key)) return;
    edges.add(key);
    if (random() < pattern.boundaryShare) plan.boundaries.push({x1, z1, x2, z2, kind: pattern.boundary, width: boundary.width});
  };
  for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + 1 < columns.length; c++) {
    // The block between four lanes, inside their half widths.
    const bx = columns[c] + lane / 2, bz = rows[r] + lane / 2, bw = columns[c + 1] - columns[c] - lane, bd = rows[r + 1] - rows[r] - lane;
    if (bw <= 1 || bd <= 1) continue;
    // Strips run along the longer side of the block (terraces and crofts always west to east, along the contours).
    const alongX = patternId === "terrasses" || patternId === "lanieres" ? true : bw === bd ? random() < 0.5 : bw > bd;
    const across = alongX ? bd : bw, along = alongX ? bw : bd;
    const side = pattern.fieldMeters[0] + (pattern.fieldMeters[1] - pattern.fieldMeters[0]) * random();
    const strips = cuts(across, Math.max(1, Math.round(across / side)), random, exact);
    for (let s = 0; s + 1 < strips.length; s++) {
      const stripWidth = strips[s + 1] - strips[s], length = stripWidth * (pattern.aspect[0] + (pattern.aspect[1] - pattern.aspect[0]) * random());
      const pieces = cuts(along, Math.max(1, Math.round(along / length)), random, exact);
      for (let p = 0; p + 1 < pieces.length; p++) {
        const x = alongX ? bx + pieces[p] : bx + strips[s], z = alongX ? bz + strips[s] : bz + pieces[p];
        const w = alongX ? pieces[p + 1] - pieces[p] : stripWidth, d = alongX ? stripWidth : pieces[p + 1] - pieces[p];
        const crop = pick(pattern.crops, random()), id = plan.fields.length;
        plan.fields.push({id, x, z, width: w, depth: d, crop, plant: rules.cropPlants[crop] ?? null, areaM2: w * d});
        addEdge(x, z, x + w, z); addEdge(x, z + d, x + w, z + d); addEdge(x, z, x, z + d); addEdge(x + w, z, x + w, z + d);
        // The gate opens on the nearest lane of the block when the field touches one, else on its first short side.
        for (let g = 0; g < rules.gateEvery; g++) {
          const first = p === 0, last = p === pieces.length - 2, share = (g + 1) / (rules.gateEvery + 1);
          if (alongX) plan.gates.push({x: last && !first ? x + w : x, z: z + d * share, field: id});
          else plan.gates.push({x: x + w * share, z: last && !first ? z + d : z, field: id});
        }
      }
    }
  }
  return plan;
}

/** What stands at a point of a farm plan: a lane, a field boundary (hedge, wall, fence), a gate gap, or a field. */
export function islesTerrainParcelAtV1(plan: IslesTerrainFarmPlanV1, x: number, z: number, gateMeters = 3): {kind: "lane" | "boundary" | "gate" | "field" | "outside"; field: IslesTerrainFieldPlotV1 | null; boundary: string | null; alongX?: boolean} {
  if (x < 0 || z < 0 || x > plan.width || z > plan.depth) return {kind: "outside", field: null, boundary: null};
  const near = (s: IslesTerrainSegmentV1, half: number) => x >= Math.min(s.x1, s.x2) - half && x <= Math.max(s.x1, s.x2) + half && z >= Math.min(s.z1, s.z2) - half && z <= Math.max(s.z1, s.z2) + half;
  const field = plan.fields.find(item => x >= item.x && x <= item.x + item.width && z >= item.z && z <= item.z + item.depth) ?? null;
  if (plan.lanes.some(lane => near(lane, lane.width / 2))) return {kind: "lane", field: null, boundary: null};
  if (plan.gates.some(gate => Math.hypot(gate.x - x, gate.z - z) <= gateMeters / 2)) return {kind: "gate", field, boundary: null};
  const edge = plan.boundaries.find(item => near(item, item.width / 2));
  // `alongX`: the boundary runs east-west (a fence turns its rails that way).
  if (edge) return {kind: "boundary", field, boundary: edge.kind, alongX: Math.abs(edge.x2 - edge.x1) >= Math.abs(edge.z2 - edge.z1)};
  return {kind: field ? "field" : "lane", field, boundary: null};
}
