/** The Isles V1 · natural relief (chantier 2, réponses 1 à 4 et 39).
 *
 * Each island is modelled on a real place (its relief, its coast, its street or field pattern), noted with its
 * measures in the data, and its relief is a composition of geological forms: volcano, mesa, ridge, canyon, karst
 * towers, dunes, delta, glacier dome… This module gives the generator pure functions:
 *  - where the land is (`islesTerrainLandsV1`, `islesTerrainShoreV1`: signed distance to the shore);
 *  - the unit relief of an island at a point (`islesTerrainReliefV1`, 0 at the sea … 1 at the summit);
 *  - what is vertical in a height field (`islesTerrainVerticalityV1`: cliffs, canyons, viewpoints) and whether one
 *    point sees another over it (`islesTerrainSightlineV1`);
 *  - how two biomes blend across a transition band (`islesTerrainTransitionV1`).
 *
 * World positions are metres (plan kilometres × 1000 × scale). Nothing is random: the caller passes its own noise.
 * Tuning: `references` and `geology` in app/game/data/islesTerrainNatureV1.json. */
import type {IslesArchipelagoSourceV1, IslesArchipelagoZoneV1} from "./islesArchipelagoGenV1";
import type {IslesTerrainFieldV1} from "./islesTerrainWaterV1";

type Point = [number, number];

/** A real place an island is modelled on. `measures` are real-world figures (metres, km, km²…) named by their key. */
export interface IslesTerrainReferenceV1 { place: string; country: string; measures: Record<string, number | number[]>; relief: string; coast: string; grid: string }

export type IslesTerrainFormKindV1 = "cone" | "dome" | "mesa" | "ridge" | "trench" | "karst" | "dunes" | "level" | "steps";
/** One geological form as written in the data (plan kilometres, shares of the summit of the island). */
export interface IslesTerrainFormSourceV1 {
  id: string; label: string; geology: string; form: IslesTerrainFormKindV1;
  /** Zone the form sits on, moved by `offsetKm`. */
  at: string; offsetKm?: Point; radiusKm: number;
  /** Ridges and trenches run `lengthKm` along `angle` (degrees, 0 = east, 90 = south). */
  lengthKm?: number; angle?: number;
  height?: number; level?: number; power?: number;
  /** Mesa: share of the radius that is flat. Cone: crater radius (share) and depth (share of the height). */
  edge?: number; crater?: number; craterDepth?: number;
  /** Trench: share of the half width that is flat floor. Karst and dunes: spacing in world metres. Steps: height of a step. */
  floor?: number; waveMeters?: number; step?: number;
}
/** The same form in world metres, ready for `islesTerrainReliefV1`. */
export interface IslesTerrainFormV1 extends IslesTerrainFormSourceV1 { x: number; z: number; radius: number; half: number; cos: number; sin: number }

export interface IslesTerrainGeologyRulesV1 {
  /** Height of the plain between the forms (share of the summit). */
  baseShare: number;
  /** Distance from the shore over which the land rises to its full relief (metres). */
  coastRampMeters: number;
  /** Strength of the caller's noise (share of the local height). */
  roughShare: number;
  forms: Record<string, IslesTerrainFormSourceV1[]>;
  verticality: {cliffMeters: number; canyonDepthMeters: number; canyonHalfWidthCells: number; viewpointProminenceMeters: number; viewpointRadiusCells: number; viewpointMax: number};
  transitions: {bandMeters: number; pairs: Record<string, number>; altitudeBandMeters: number};
}

/** A land of the archipelago in world metres: an island (polygons), the chain (circles) or an islet (one circle). */
export interface IslesTerrainLandV1 {
  id: string; name: string; biome: string; climate: string;
  polygons: Point[][]; circles: {x: number; z: number; r: number}[];
  /** Centre and radius of the bounding box of the land. */
  cx: number; cz: number; radius: number;
  minX: number; minZ: number; maxX: number; maxZ: number;
  zones: IslesArchipelagoZoneV1[];
}

/** Every land of the archipelago, from its data: the islands, the chain of the Shallows (one land) and the islets. */
export function islesTerrainLandsV1(source: IslesArchipelagoSourceV1): IslesTerrainLandV1[] {
  const k = source.scale * 1000, lands: IslesTerrainLandV1[] = [];
  const make = (id: string, name: string, biome: string, climate: string, polygons: Point[][], circles: {x: number; z: number; r: number}[], zones: IslesArchipelagoZoneV1[]) => {
    const xs = [...polygons.flat().map(p => p[0]), ...circles.flatMap(c => [c.x - c.r, c.x + c.r])];
    const zs = [...polygons.flat().map(p => p[1]), ...circles.flatMap(c => [c.z - c.r, c.z + c.r])];
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    lands.push({id, name, biome, climate, polygons, circles, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, radius: Math.hypot(maxX - minX, maxZ - minZ) / 2, minX, minZ, maxX, maxZ, zones});
  };
  const scaled = (points: Point[]): Point[] => points.map(p => [p[0] * k, p[1] * k]);
  for (const island of source.islands) make(island.id, island.name, island.biome, island.climate, [island.outline, ...(island.parts ?? [])].map(scaled), [], island.zones);
  make(source.chain.id, source.chain.name, source.chain.biome, "tropical humide", [], source.chain.islets.map(islet => ({x: islet.center[0] * k, z: islet.center[1] * k, r: islet.radiusKm * k})), source.chain.zones);
  for (const islet of source.islets) make(islet.id, islet.name, "îlot", "", [], [{x: islet.center[0] * k, z: islet.center[1] * k, r: islet.radiusKm * k}], islet.zones ?? []);
  return lands;
}

function insidePolygon(polygon: Point[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[i], [bx, bz] = polygon[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}
function edgeDistance(polygon: Point[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[i], [bx, bz] = polygon[j], ex = bx - ax, ez = bz - az, len = ex * ex + ez * ez;
    const t = len ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / len)) : 0;
    best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t));
  }
  return best;
}

export interface IslesTerrainShoreV1 {
  /** Distance to the nearest shore of the plan: positive at sea, negative on land (metres). */
  meters: number;
  /** Nearest land (the land itself when the point is on it). */
  land: IslesTerrainLandV1;
  /** Bearing of the point seen from the centre of that land (degrees, 0 = east, 90 = south). */
  bearing: number;
}

/** Signed distance from a world position to the shore drawn on the plan. The generator bends the real shore with
 * noise, so near the coast trust its tiles first; further out this is exact enough for sea beds and coast sectors. */
export function islesTerrainShoreV1(lands: IslesTerrainLandV1[], x: number, z: number): IslesTerrainShoreV1 {
  let best = Infinity, land = lands[0];
  for (const candidate of lands) {
    // A land whose bounding box is further than the best distance cannot be nearer.
    const boxGap = Math.max(candidate.minX - x, x - candidate.maxX, candidate.minZ - z, z - candidate.maxZ);
    if (boxGap > best) continue;
    let signed = Infinity;
    for (const polygon of candidate.polygons) { const d = edgeDistance(polygon, x, z); signed = Math.min(signed, insidePolygon(polygon, x, z) ? -d : d); }
    for (const circle of candidate.circles) signed = Math.min(signed, Math.hypot(x - circle.x, z - circle.z) - circle.r);
    if (signed < best) { best = signed; land = candidate; }
  }
  const bearing = ((Math.atan2(z - land.cz, x - land.cx) * 180 / Math.PI) % 360 + 360) % 360;
  return {meters: best, land, bearing};
}

/** The geological forms of an island in world metres. Forms whose zone does not exist are left out. */
export function islesTerrainLandformsV1(rules: IslesTerrainGeologyRulesV1, source: IslesArchipelagoSourceV1, islandId: string): IslesTerrainFormV1[] {
  const k = source.scale * 1000, land = islesTerrainLandsV1(source).find(item => item.id === islandId), forms: IslesTerrainFormV1[] = [];
  for (const form of rules.forms[islandId] ?? []) {
    const zone = land?.zones.find(item => item.id === form.at);
    if (!zone) continue;
    const angle = (form.angle ?? 0) * Math.PI / 180;
    forms.push({...form, x: (zone.at[0] + (form.offsetKm?.[0] ?? 0)) * k, z: (zone.at[1] + (form.offsetKm?.[1] ?? 0)) * k, radius: form.radiusKm * k,
      half: (form.lengthKm ?? 0) * k / 2, cos: Math.cos(angle), sin: Math.sin(angle)});
  }
  return forms;
}

const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Distance from a point to a form, as a share of its radius (0 at the centre or on the axis, 1 at its edge), with the
 * position of the point along and across its axis (metres). */
function reach(form: IslesTerrainFormV1, x: number, z: number): {d: number; along: number; across: number} {
  const dx = x - form.x, dz = z - form.z, along = dx * form.cos + dz * form.sin, across = dz * form.cos - dx * form.sin;
  const linear = form.form === "ridge" || form.form === "trench", over = linear ? Math.max(0, Math.abs(along) - form.half) : along;
  return {d: Math.hypot(over, across) / form.radius, along, across};
}

/** Unit relief of an island at a world position: 0 at sea level … 1 at the summit of the island (multiply by the
 * `peak` of the island in the living data). `inlandMeters` is the distance to the shore (the land rises from it over
 * `coastRampMeters`; `cliffShare` of the relief is kept right at the shore, for cliff coasts). `noise` (0–1) is the
 * caller's own noise at that position. */
export function islesTerrainReliefV1(rules: IslesTerrainGeologyRulesV1, forms: IslesTerrainFormV1[], x: number, z: number,
  options: {inlandMeters?: number; cliffShare?: number; noise?: number} = {}): number {
  let value = rules.baseShare, cut = 0, added = 0;
  // Plains, basins and deltas set the level of the low ground; the raised forms then stand on it.
  for (const form of forms) {
    if (form.form !== "level") continue;
    const {d} = reach(form, x, z);
    if (d < 1) value += ((form.level ?? 0) - value) * (1 - d) ** (form.power ?? 1);
  }
  for (const form of forms) {
    const {d} = reach(form, x, z), h = form.height ?? 1;
    if (d >= 1) continue;
    let v = 0;
    if (form.form === "cone") {
      const crater = form.crater ?? 0, power = form.power ?? 1;
      v = crater > 0 && d < crater ? h * (1 - (form.craterDepth ?? 0) * (1 - (d / crater) ** 2)) : h * ((1 - d) / (1 - crater)) ** power;
    } else if (form.form === "dome") v = h * (1 - d * d);
    else if (form.form === "mesa") { const edge = form.edge ?? 0.7; v = d <= edge ? h : h * (1 - smooth((d - edge) / (1 - edge))); }
    else if (form.form === "ridge") v = h * (1 - d) ** (form.power ?? 1);
    else if (form.form === "karst") {
      const wave = form.waveMeters ?? 200, t = Math.max(0, Math.cos(Math.PI * 2 * (x - form.x) / wave) * Math.cos(Math.PI * 2 * (z - form.z) / wave));
      v = h * smooth((t - 0.35) / 0.35) * Math.min(1, (1 - d) * 4);
    }
    value = Math.max(value, v);
  }
  for (const form of forms) {
    const {d, along, across} = reach(form, x, z), h = form.height ?? 0;
    if (d >= 1) continue;
    if (form.form === "trench") { const floor = form.floor ?? 0; cut = Math.max(cut, h * (d <= floor ? 1 : (1 - (d - floor) / (1 - floor)) ** (form.power ?? 1))); }
    else if (form.form === "dunes") {
      const wave = form.waveMeters ?? 100;
      added = Math.max(added, h * (0.5 + 0.5 * Math.sin(Math.PI * 2 * along / wave + 0.6 * Math.sin(Math.PI * 2 * across / (3 * wave)))) * Math.min(1, (1 - d) * 3));
    }
  }
  value = Math.max(Math.min(value, 0.01), value - cut);
  for (const form of forms) {
    if (form.form !== "steps" || !form.step) continue;
    const {d} = reach(form, x, z);
    if (d < 1) value += (Math.round(value / form.step) * form.step - value) * Math.min(1, (1 - d) * 4);
  }
  value += added;
  if (options.noise !== undefined) value *= 1 + (options.noise - 0.5) * 2 * rules.roughShare;
  if (options.inlandMeters !== undefined) {
    const kept = options.cliffShare ?? 0;
    value *= kept + (1 - kept) * smooth(Math.max(0, options.inlandMeters) / rules.coastRampMeters);
  }
  return Math.min(1, Math.max(0, value));
}

/** The geological form a world position stands on (the one it is deepest inside), or null on the plain. */
export function islesTerrainFormAtV1(forms: IslesTerrainFormV1[], x: number, z: number): IslesTerrainFormV1 | null {
  let best: IslesTerrainFormV1 | null = null, bestD = 1;
  for (const form of forms) { const {d} = reach(form, x, z); if (d < bestD) { bestD = d; best = form; } }
  return best;
}

// --- Verticality ----------------------------------------------------------------------------------------------------

export interface IslesTerrainCliffV1 { cell: number; dropMeters: number; /** Step toward the foot of the cliff (cells). */ dx: number; dz: number }
export interface IslesTerrainViewpointV1 { cell: number; height: number; /** Height above the lowest ground around it (metres). */ prominence: number; /** True when it stands at the top of a cliff. */ onCliff: boolean }
export interface IslesTerrainVerticalityV1 {
  /** Cells at the top of a sheer drop. */
  cliffs: IslesTerrainCliffV1[];
  /** Cells at the bottom of a canyon: walls rise on both sides within a few cells. */
  canyons: number[];
  /** Belvederes, the most prominent first, never two within the viewpoint radius of each other. */
  viewpoints: IslesTerrainViewpointV1[];
}

/** What is vertical in a height field: cliffs to climb or to leap from, canyons to stalk in, viewpoints to watch from. */
export function islesTerrainVerticalityV1(field: IslesTerrainFieldV1, rules: IslesTerrainGeologyRulesV1): IslesTerrainVerticalityV1 {
  const {width, depth, heights} = field, v = rules.verticality, at = (ix: number, iz: number) => heights[iz * width + ix];
  const cliffs: IslesTerrainCliffV1[] = [], canyons: number[] = [], viewpoints: IslesTerrainViewpointV1[] = [], cliffTop = new Uint8Array(width * depth);
  for (let iz = 0; iz < depth; iz++) for (let ix = 0; ix < width; ix++) {
    const h = at(ix, iz); let drop = 0, dx = 0, dz = 0;
    for (const [sx, sz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const x = ix + sx, z = iz + sz;
      if (x < 0 || z < 0 || x >= width || z >= depth) continue;
      if (h - at(x, z) > drop) { drop = h - at(x, z); dx = sx; dz = sz; }
    }
    if (drop >= v.cliffMeters) { cliffs.push({cell: iz * width + ix, dropMeters: drop, dx, dz}); cliffTop[iz * width + ix] = 1; }
    for (const [sx, sz] of [[1, 0], [0, 1]]) {
      let before = false, after = false;
      for (let step = 1; step <= v.canyonHalfWidthCells; step++) {
        const ax = ix - sx * step, az = iz - sz * step, bx = ix + sx * step, bz = iz + sz * step;
        if (ax >= 0 && az >= 0 && at(ax, az) - h >= v.canyonDepthMeters) before = true;
        if (bx < width && bz < depth && at(bx, bz) - h >= v.canyonDepthMeters) after = true;
      }
      if (before && after) { canyons.push(iz * width + ix); break; }
    }
  }
  // Candidates: cells with nothing higher around them and enough ground below. A flat top gives many: the most
  // prominent is kept first (the edge of a cliff before the middle of a plateau), then none within its radius.
  const r = v.viewpointRadiusCells, candidates: IslesTerrainViewpointV1[] = [];
  for (let iz = 0; iz < depth; iz++) for (let ix = 0; ix < width; ix++) {
    const h = at(ix, iz); let lowest = h, top = true, onCliff = false;
    for (let z = Math.max(0, iz - r); z <= Math.min(depth - 1, iz + r) && top; z++) for (let x = Math.max(0, ix - r); x <= Math.min(width - 1, ix + r); x++) {
      const other = at(x, z);
      if (other > h) { top = false; break; }
      lowest = Math.min(lowest, other);
      if (Math.abs(x - ix) <= 1 && Math.abs(z - iz) <= 1 && cliffTop[z * width + x]) onCliff = true;
    }
    if (top && h - lowest >= v.viewpointProminenceMeters) candidates.push({cell: iz * width + ix, height: h, prominence: h - lowest, onCliff});
  }
  candidates.sort((a, b) => b.prominence - a.prominence || Number(b.onCliff) - Number(a.onCliff) || a.cell - b.cell);
  const taken = new Uint8Array(width * depth);
  for (const candidate of candidates) {
    if (viewpoints.length >= v.viewpointMax) break;
    if (taken[candidate.cell]) continue;
    viewpoints.push(candidate);
    const ix = candidate.cell % width, iz = (candidate.cell - ix) / width;
    for (let z = Math.max(0, iz - r); z <= Math.min(depth - 1, iz + r); z++) for (let x = Math.max(0, ix - r); x <= Math.min(width - 1, ix + r); x++) taken[z * width + x] = 1;
  }
  return {cliffs, canyons, viewpoints};
}

/** True when an eye at one cell sees a target at another over the ground between them. Heights are metres above the
 * ground of each end (`eyeMeters`, `targetMeters`); positions are cell coordinates and may be fractional. */
export function islesTerrainSightlineV1(field: IslesTerrainFieldV1, ax: number, az: number, eyeMeters: number, bx: number, bz: number, targetMeters: number): boolean {
  const {width, depth, heights} = field;
  const ground = (x: number, z: number) => heights[Math.min(depth - 1, Math.max(0, Math.round(z))) * width + Math.min(width - 1, Math.max(0, Math.round(x)))];
  const from = ground(ax, az) + eyeMeters, to = ground(bx, bz) + targetMeters, steps = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (ground(ax + (bx - ax) * t, az + (bz - az) * t) > from + (to - from) * t) return false;
  }
  return true;
}

// --- Transition bands -----------------------------------------------------------------------------------------------

/** Width of the band where two biomes mix (metres); the order of the two names does not matter. */
export function islesTerrainBandMetersV1(rules: IslesTerrainGeologyRulesV1, biomeA: string, biomeB: string): number {
  return rules.transitions.pairs[biomeA + "|" + biomeB] ?? rules.transitions.pairs[biomeB + "|" + biomeA] ?? rules.transitions.bandMeters;
}

/** How two neighbouring biomes blend at a point. `metersIntoB` is the signed distance past their border (negative on
 * the side of A). Returns the share of B (0 deep in A … 1 deep in B, a smooth ramp across the band) and the biome to
 * use for that point when `roll` (0–1, the caller's own noise or hash) is given: patches of each reach into the other. */
export function islesTerrainTransitionV1(rules: IslesTerrainGeologyRulesV1, biomeA: string, biomeB: string, metersIntoB: number, roll = 0.5): {shareB: number; biome: string; inBand: boolean; bandMeters: number} {
  const bandMeters = islesTerrainBandMetersV1(rules, biomeA, biomeB), shareB = bandMeters > 0 ? smooth(metersIntoB / bandMeters + 0.5) : metersIntoB >= 0 ? 1 : 0;
  return {shareB, biome: roll < shareB ? biomeB : biomeA, inBand: shareB > 0 && shareB < 1, bandMeters};
}

/** The real place an island is modelled on, or null. */
export function islesTerrainReferenceV1(references: Record<string, IslesTerrainReferenceV1>, islandId: string): IslesTerrainReferenceV1 | null {
  return references[islandId] ?? null;
}
