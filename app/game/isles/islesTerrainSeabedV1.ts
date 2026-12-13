/** The Isles V1 · the sea bed of the whole archipelago (chantier 2, réponses 3 et 5).
 *
 * Every point of the sea has a depth: the bed falls from the shore at the slope of that coast, runs over a shelf, then
 * drops to the basin between the islands; named regions (lagoon, pass, bank, trench) set their own limits. The floor
 * is sand, rock, mud, coral reef, seagrass, kelp or deep ooze according to depth and water climate, and wrecks lie on
 * it. `islesTerrainDiveV1` gives what a diver gets at a depth: light, visibility, pressure.
 *
 * Pure functions: the caller passes the distance to the shore (islesTerrainShoreV1 of islesTerrainGeologyV1.ts, or its
 * own tiles) and its own noise. Depths are metres below mean sea. Tuning: `seabed` in
 * app/game/data/islesTerrainNatureV1.json. */

type Point = [number, number];

export interface IslesTerrainSeaRegionV1 {
  id: string; label: string;
  /** Deepest the bed goes there (metres). */
  maxDepth: number;
  /** Added to the basin depth (trenches). */
  extraDepth?: number;
  /** Water climate: decides reef, seagrass or kelp. */
  climate: string;
  shape?: "box" | "circle"; min?: Point; max?: Point; center?: Point; radiusKm?: number;
}
export interface IslesTerrainWreckV1 { id: string; label: string; kind: string; /** Plan kilometres. */ at: Point; depth: number; lengthMeters: number; zone?: string }
export interface IslesTerrainSeabedRulesV1 {
  minDepth: number;
  /** Width of the shelf from the shore and its depth at its outer edge; width of the slope beyond; depth of the basin. */
  shelfMeters: number; shelfDepth: number; slopeMeters: number; basinDepth: number;
  /** Strength of the caller's noise on the depth (share). */
  roughShare: number;
  regions: IslesTerrainSeaRegionV1[]; defaultRegion: IslesTerrainSeaRegionV1;
  /** Depth zones from the shallowest; `to` is the deepest metre of the zone (null: no limit). The first is the foreshore. */
  zones: {id: string; label: string; to: number | null}[];
  floors: Record<string, {label: string; cover: number; harm?: number; food?: string[]}>;
  /** Living floors: where the climate, the depth and the bare floor fit, `share` of the bed is covered by it. */
  floorRules: {floor: string; climates: string[]; depth: Point; base: string[]; share: number}[];
  wrecks: IslesTerrainWreckV1[];
  dive: {lightDepthMeters: number; minLight: number; clarity: Record<string, number>; barPerMeter: number; coldBelowMeters: number; thermalContrastPerMeter: number};
}

/** What the sea bed module needs to know about a point. */
export interface IslesTerrainSeaPointV1 {
  /** Plan kilometres (world metres / 1000 / scale). */
  xKm: number; zKm: number;
  /** Distance to the nearest shore (metres, 0 or more). */
  shoreMeters: number;
  /** Coast of that shore, when known: its slope and its floor carry on under water. */
  coast?: {shelfSlope: number; floor: string};
  /** Spring tidal range of the nearest island (metres): the bed shallower than half of it is foreshore. */
  rangeMeters?: number;
  /** The caller's noise at the point (0–1): `noise` for the depth, `roll` for the choice of the floor. */
  noise?: number; roll?: number;
}
export interface IslesTerrainSeaCellV1 {
  depth: number;
  zone: string; zoneLabel: string;
  region: IslesTerrainSeaRegionV1;
  floor: string; floorLabel: string;
  /** Concealment a body gets on that floor (0–1). */
  cover: number;
  /** Wreck lying there, if any. */
  wreck: IslesTerrainWreckV1 | null;
}

const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Named region of the sea at a plan position (the first that contains it), or the default one. */
export function islesTerrainSeaRegionV1(rules: IslesTerrainSeabedRulesV1, xKm: number, zKm: number): IslesTerrainSeaRegionV1 {
  for (const region of rules.regions) {
    if (region.shape === "circle" && region.center && Math.hypot(xKm - region.center[0], zKm - region.center[1]) <= (region.radiusKm ?? 0)) return region;
    if (region.shape === "box" && region.min && region.max && xKm >= region.min[0] && xKm <= region.max[0] && zKm >= region.min[1] && zKm <= region.max[1]) return region;
  }
  return rules.defaultRegion;
}

/** Depth of the sea bed at a point (metres below mean sea, never less than `minDepth`). Without noise it never gets
 * shallower when moving away from the shore. */
export function islesTerrainSeabedDepthV1(rules: IslesTerrainSeabedRulesV1, point: IslesTerrainSeaPointV1): number {
  const region = islesTerrainSeaRegionV1(rules, point.xKm, point.zKm), s = Math.max(0, point.shoreMeters);
  const slope = point.coast?.shelfSlope ?? rules.shelfDepth / rules.shelfMeters;
  const shelf = Math.min(rules.shelfDepth, Math.min(s, rules.shelfMeters) * slope);
  const basin = Math.max(rules.shelfDepth, rules.basinDepth + (region.extraDepth ?? 0));
  let depth = rules.minDepth + shelf + (basin - shelf) * smooth((s - rules.shelfMeters) / rules.slopeMeters);
  if (point.noise !== undefined) depth *= 1 + (point.noise - 0.5) * 2 * rules.roughShare;
  return Math.min(region.maxDepth, Math.max(rules.minDepth, depth));
}

/** Depth zone of a depth: the foreshore down to half the tidal range, then the zones of the data. */
export function islesTerrainSeaZoneV1(rules: IslesTerrainSeabedRulesV1, depth: number, rangeMeters = 0): {id: string; label: string} {
  const [foreshore, ...deeper] = rules.zones;
  if (depth <= rangeMeters / 2) return foreshore;
  return deeper.find(zone => zone.to === null || depth <= zone.to) ?? deeper[deeper.length - 1];
}

/** Wrecks in world metres (`scale` of the archipelago data). */
export function islesTerrainWrecksV1(rules: IslesTerrainSeabedRulesV1, scale: number): (IslesTerrainWreckV1 & {x: number; z: number})[] {
  return rules.wrecks.map(wreck => ({...wreck, x: wreck.at[0] * 1000 * scale, z: wreck.at[1] * 1000 * scale}));
}

/** Everything about the sea bed at a point: depth, zone, region, floor and wreck. Around a wreck the bed is drawn to
 * the depth the wreck lies at, so the hull sits on the bottom. */
export function islesTerrainSeabedAtV1(rules: IslesTerrainSeabedRulesV1, point: IslesTerrainSeaPointV1, scale = 1): IslesTerrainSeaCellV1 {
  const region = islesTerrainSeaRegionV1(rules, point.xKm, point.zKm); let depth = islesTerrainSeabedDepthV1(rules, point), wreck: IslesTerrainWreckV1 | null = null;
  for (const candidate of rules.wrecks) {
    const metres = Math.hypot(point.xKm - candidate.at[0], point.zKm - candidate.at[1]) * 1000 * scale;
    if (metres > candidate.lengthMeters * 2) continue;
    depth += (candidate.depth - depth) * smooth(2 - metres / candidate.lengthMeters);
    if (metres <= candidate.lengthMeters / 2) wreck = candidate;
  }
  const noise = point.noise ?? 0.5, roll = point.roll ?? 0.5;
  // Bare floor: the floor of the coast near the shore, then sand broken by rock, mud where the coast is mud.
  const shoreFloor = point.coast && rules.floors[point.coast.floor] ? point.coast.floor : "sand";
  const bare = point.shoreMeters <= rules.shelfMeters / 2 ? (shoreFloor === "reef" ? "sand" : shoreFloor) : noise > 0.62 ? "rock" : shoreFloor === "mud" ? "mud" : "sand";
  let floor = bare;
  for (const rule of rules.floorRules) {
    if (!rule.climates.includes(region.climate) || depth < rule.depth[0] || depth > rule.depth[1] || !rule.base.includes(bare)) continue;
    if (roll < rule.share) { floor = rule.floor; break; }
  }
  const zone = islesTerrainSeaZoneV1(rules, depth, point.rangeMeters);
  return {depth, zone: zone.id, zoneLabel: zone.label, region, floor, floorLabel: rules.floors[floor].label, cover: rules.floors[floor].cover, wreck};
}

export interface IslesTerrainDiveV1 {
  /** Daylight left at that depth (1 at the surface). */
  light: number;
  /** How far a body is seen under water (metres). */
  visibilityMeters: number;
  /** Absolute pressure (bar): 1 at the surface, one more every ten metres. */
  pressureBar: number;
  /** True below the depth where the water is cold enough to slow an unprotected body. */
  cold: boolean;
  /** Multiplier of the thermal contrast of a warm body against the water (1 at the surface). */
  thermalContrast: number;
}

/** What a diver gets at `depthMeters` under the surface, in water of a climate, over a floor (mud clouds the water).
 * `daylight` is the light at the surface (0 night … 1 noon). */
export function islesTerrainDiveV1(rules: IslesTerrainSeabedRulesV1, depthMeters: number, climate: string, floor = "sand", daylight = 1): IslesTerrainDiveV1 {
  const depth = Math.max(0, depthMeters), dive = rules.dive, light = Math.max(dive.minLight, Math.exp(-depth / dive.lightDepthMeters)) * Math.min(1, Math.max(0, daylight));
  const clarity = floor === "mud" ? dive.clarity.vase : dive.clarity[climate] ?? dive.clarity["tempéré"];
  return {light, visibilityMeters: clarity * (0.3 + 0.7 * light), pressureBar: 1 + depth * dive.barPerMeter, cold: depth >= dive.coldBelowMeters,
    thermalContrast: 1 + depth * dive.thermalContrastPerMeter};
}
