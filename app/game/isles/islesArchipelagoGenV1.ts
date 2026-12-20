/** The Isles V1 · the whole archipelago at real scale (app/game/data/islesArchipelagoV1.json).
 * 48 × 49 km at 2 m per tile is about 590 million tiles: nothing is stored. Each 32 × 32 zone is
 * computed on demand from the island outlines, fractal coast noise, a rule set per biome and the
 * zone anchors, then kept in a bounded cache. Same data and seed, same world, tile for tile. */
import type {IslesMapV1, IslesTileKindV1} from "./islesMapV1";
import {valueNoiseV1, type IslesWorldSiteV1} from "./islesWorldGenV1";
import {ISLES_FEATURE_HOLD_V1, ISLES_FEATURE_OVER_WATER_V1, ISLES_FEATURE_RADIUS_V1, isIslesFeatureV1, islesFeatureTileV1,
  type IslesFeatureKindV1, type IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";
export type {IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";
import {islesUndergroundAtV1, islesUndergroundBiomeLabelV1, islesUndergroundBandTilesV1, islesUndergroundTileV1, type IslesUndergroundPlaceV1, type IslesUndergroundRegistryV1} from "./islesUndergroundV1";
import {islesTerrainStratumMixV1, type IslesTerrainBeltV1, type IslesTerrainFloraRulesV1} from "./islesTerrainFloraV1";
import {islesTerrainFarmPatternV1, islesTerrainParcelAtV1, islesTerrainParcelsV1, type IslesTerrainFarmPlanV1, type IslesTerrainFarmRulesV1} from "./islesTerrainFarmlandV1";
import {ISLES_PROP_GROUND_V1, ISLES_STORED_PROP_KINDS_V1, islesPropAtV1, islesPropIndexV1, type IslesLaneSpotV1, type IslesPaveV1, type IslesPropKindV1, type IslesPropRulesV1} from "./islesPropsV1";
import {islesLieuxLisierePropV1, type IslesLieuxParkPathsV1} from "./islesLieuxMobilierV1";
import {islesVerticaliteTileV1, type IslesVerticaliteV1} from "./islesVerticaliteV1";
import {ISLES_LIEUX_MONDE_PARKING_LEGACY_V1, islesLieuxMondeClasseV1, islesLieuxMondeLisiereV1, islesLieuxMondeParkingPlantV1, islesLieuxMondeParkingRowV1,
  islesLieuxMondePlaceTileV1, type IslesLieuxMondeRulesV1} from "./islesLieuxMondeV1";

/** Paint of a street tile, as the scene colours it: 1 pavement, 2 pedestrian crossing, 3 asphalt carriageway of a paved place, 4 carriageway left in the colour of the road (a village lane); the corner of a junction is pavement.
 * 5 is the marked car park of a town (props `carParkStamps`, ISLES-VIE-B). Any other road tile of a place without a mark is its paved yard: a fairground, a quay. */
export type IslesTileMarkV1 = 1 | 2 | 3 | 4 | 5;
const PAVE_MARK: Record<IslesPaveV1, IslesTileMarkV1> = {walk: 1, corner: 1, crossing: 2};

type Point = [number, number];
/** Generic settlements, or a named feature of islesArchipelagoFeaturesV1.ts. */
export type IslesStampV1 = "none" | "camp" | "village" | "town" | "industrial" | "ruins" | "city" | IslesFeatureKindV1;

/** `angle` (degrees, 0 = east, 90 = south) turns a feature: its length runs along the angle, its front faces 90° further. */
export interface IslesArchipelagoZoneV1 { id: string; name: string; at: Point; stamp: IslesStampV1; angle?: number }
export interface IslesArchipelagoSourceV1 {
  version: number; seed: number; scale: number; sizeKm: Point; tileMeters: number;
  islands: {number: string; id: string; name: string; biome: string; climate: string; outline: Point[]; zones: IslesArchipelagoZoneV1[];
    /** Other lands of the same island (barrier islands, twin islets). */
    parts?: Point[][];
    /** Outline taken from a detailed plan: the shore follows it closely. */
    fidelity?: boolean;
    /** Roads between two zones, added to the network that joins every zone of the island. */
    roads?: [string, string][]}[];
  chain: {number: string; id: string; name: string; biome: string; islets: {name: string; center: Point; radiusKm: number}[]; zones: IslesArchipelagoZoneV1[]};
  islets: {id: string; name: string; center: Point; radiusKm: number; note: string; zones?: IslesArchipelagoZoneV1[]}[];
  seaZone: {id: string; name: string; rigs: {id: string; name: string; center: Point; kind: string}[]};
  /** Two islands, the means, and optionally the two zones the bridge or causeway joins (else the nearest two). */
  links: ([string, string, string] | [string, string, string, string, string])[];
}

/** Part of app/game/data/islesLivingWorldV1.json the terrain needs: true-scale relief, road types and transport lines. */
export interface IslesLivingSourceV1 {
  relief: {terraceMeters: number; islands: Record<string, {peak: number; snowLine: number | null; treeLine: number}>};
  roadTypes: Record<string, {halfWidth: number; surface: string}>;
  islands: Record<string, {roads: string[]}>;
  transports: Record<string, {class: string}>;
  lines: {id: string; kind: string; loop: boolean; stops: string[]}[];
  /** Small props on open ground (islesPropsV1.ts). */
  props?: IslesPropRulesV1;
  /** Vegetation belts by altitude (`flora` of islesTerrainNatureV1.json, ISLES-VIE-B): which trees and shrubs grow at a height. */
  floraBelts?: IslesTerrainFloraRulesV1;
  /** Field systems of the farm zones (`farmland` of islesTerrainNatureV1.json, ISLES-VIE-B): lanes, hedges, walls, crops. */
  farmland?: IslesTerrainFarmRulesV1;
  /** Roads that end at a park become its allées inside it (islesLieuxMobilierV1.json `parcs`, ISLES-LIEUX-MOBILIER). */
  parkPaths?: IslesLieuxParkPathsV1;
  /** Perches of the places (islesVerticaliteV1.json, ISLES-VERTICALITE). */
  verticalite?: IslesVerticaliteV1;
  /** Shoulders of the rural roads, central squares, edges between zones and dunes (islesLieuxMondeV1.json, ISLES-LIEUX-MONDE). */
  monde?: IslesLieuxMondeRulesV1;
  /** ISLES-LOT-AQ (`roadEndsAt` of islesLivingWorldV1.json): stamps of the named places whose buildings stop the road that
   * serves them. A road ends at the anchor of its zone, where such a place stands its shaft (a lighthouse, a lookout): without
   * it the last tiles of the road are cut through the shaft. Absent: the observatory alone, as before the lot. */
  roadEndsAt?: {stamps: readonly string[]};
}

export interface IslesArchipelagoWorldV1 {
  /** Ground route of each rail or road transport line, in metres, stop after stop (islesTransportV1.ts follows it). */
  linePaths: Record<string, [number, number][]>;
  /** Altitude in metres of each zone anchor (its terrace). */
  siteAltitude(id: string): number;
  map: IslesMapV1;
  sites: (IslesWorldSiteV1 & {island: string; stamp: IslesStampV1})[];
  /** Island and nearest zone at a world position (metres), or null at sea. Below or inside (the band of places south of the
   * archipelago), the island and zone of the place, with `underground` set. */
  placeAt(x: number, z: number): {islandId: string; island: string; biome: string; zone: string | null; underground?: string} | null;
  /** Tiles of the archipelago north to south: the band of places below and inside starts there (`map.depth` includes it). */
  surfaceDepth: number;
  /** The places below and inside, with their slots (null when the world has none). */
  underground: IslesUndergroundRegistryV1 | null;
  /** One tile without touching the cache (maps, tests); `prop` names the small object standing on it, if any. */
  tileAt(tx: number, tz: number): IslesWorldTileV1 & {prop?: IslesPropKindV1};
  cachedZones(): number;
  /** The columns of the Bible generator (`IslesArchipelagoBibleV1.columns`), resolved on first use; empty without any. */
  columns(): readonly IslesWorldColumnV1[];
  /** The roads of the network (tests and recipes, ISLES-LIEUX-MONDE): type, half-width and course in tiles, end to end. */
  roads(): {type: string; half: number; from?: string; to?: string; points: [number, number][]}[];
}

interface Shape {
  id: string; name: string; biome: string; polygon: Point[] | null; cx: number; cz: number; radius: number;
  minX: number; minZ: number; maxX: number; maxZ: number; amp: number; warp: number; size: number; anchors: Anchor[];
  /** Highest value of the unit relief of the shape, measured once: the peak of the data is reached there. */
  rawMax?: number;
}
interface Anchor { x: number; z: number; r: number; hold: number; cos: number; sin: number; zone: IslesArchipelagoZoneV1; shape?: Shape; alt?: number }
interface RoadNode { x: number; z: number; zone?: string; anchor?: Anchor }
interface Road {
  a: RoadNode; b: RoadNode; len: number; amp: number; half: number; type: string;
  /** Tiles from each end that are an allée of a park, not a carriageway. */
  pathA: number; pathB: number; surface: IslesTileKindV1; ford: boolean; phase: number;
  minX: number; minZ: number; maxX: number; maxZ: number; ha?: number; hb?: number;
}

const ZONE = 32;
const ISLET_BIOME: Record<string, string> = {ironhook: "militaire", blackrock: "rocher", "twin-keys": "commercial", navigator: "rocher",
  breakwater: "rocher", "gull-rock": "rocher", "cinder-rocks": "volcan", "little-ember": "volcan"};
const STAMP_RADIUS: Record<IslesStampV1, number> = {none: 24, camp: 60, village: 120, town: 190, industrial: 170, ruins: 130, city: 0, ...ISLES_FEATURE_RADIUS_V1};
const ROAD_SHOULDER = 60, ZONE_BLEND = 260, CITY_REACH = 560;
/** Stamps that stand at sea level whatever the relief: shores and the city grid. */
const SEA_LEVEL_STAMPS = new Set<string>(["city", "marina", "pier", "beach", "port", "airport", "lighthouse"]);
const MAJOR_STAMPS = new Set<string>(["city", "mall", "port", "industrial", "airport", "refinery", "parking", "stadium"]);
const LEGACY_PEAK = 100;
/** Lots along the long side of a city block, and share of the blocks cut by a service alley between their two rows. */
const CITY_LOTS_ACROSS = 3, CITY_ALLEY_SHARE = 0.6;
const BUILT_KINDS = new Set<IslesTileKindV1>(["building", "pillar", "wall", "roof", "crate"]);
/** Named places whose buildings stop the road that serves them (it ends at their door): a dome cannot be crossed.
 * The default when the data lists none (`roadEndsAt` of `IslesLivingSourceV1`, ISLES-LOT-AQ). */
const ROAD_ENDS_AT = new Set<string>(["observatory"]);
const TREE_HEIGHT: Record<string, number> = {tree: 7, pine: 9, palm: 6, cactus: 4, deadtree: 7};
type TreeKind = "tree" | "pine" | "palm" | "cactus" | "deadtree";

/** What may stand parked in a bay: anything longer than a bay, or not a vehicle, is left out. */
const CAR_PARK_VEHICLES: ReadonlySet<string> = new Set(["car", "wreck-car", "taxi", "van", "motorbike"]);
/** Share of the bays of a car park with a vehicle in them. */
const CAR_PARK_TAKEN = 0.55;

function hash2(x: number, z: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function fbm(x: number, z: number, seed: number, octaves: number): number {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) { sum += valueNoiseV1(x * freq, z * freq, seed + i * 131) * amp; norm += amp; amp *= 0.5; freq *= 2.03; }
  return sum / norm;
}
const smooth = (value: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };

/** Signed distance to a polygon, positive inside (same unit as the points). */
function polygonDistance(x: number, z: number, polygon: Point[]): number {
  let inside = false, best = Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, az] = polygon[i], [bx, bz] = polygon[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
    const dx = bx - ax, dz = bz - az, len = dx * dx + dz * dz;
    const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len)) : 0;
    const ex = ax + dx * t - x, ez = az + dz * t - z;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return inside ? Math.sqrt(best) : -Math.sqrt(best);
}

/** The places of the Bible world, handed to the generator (islesBibleWorldZonesV1.ts builds it, the generator does not
 * import it): `reach` is the radius in tiles held as land around each zone anchor, `tile` the tile of a place at (u, v)
 * tiles from the anchor, relative to the terrace of the zone, or null. */
export interface IslesArchipelagoBibleV1 {
  /** ISLES-LOT-AN: tile the Bible world lays over a named place of the generator (the landings of a flight up a structure the
   * place built), at (u, v) tiles east and south of the anchor of the zone, or null. Absent: a named place is left as it is. */
  over?: (zoneId: string, u: number, v: number) => IslesWorldTileV1 | null;
  reach: Record<string, number>;
  tile(zoneId: string, u: number, v: number, onLand: boolean): IslesWorldTileV1 | null;
  /** Zones that stand at sea level because one of their places is built over the water (a quay, a pier). */
  seaLevel?: readonly string[];
  /** Radius in tiles around each zone anchor within which its places are looked for over the sea (its places at sea
   * included); `reach` when absent. Holds no land. */
  seaReach?: Record<string, number>;
  /** Zones without a named place (stamp `none`) whose ground is levelled to their terrace out to their `reach`, then joins
   * the natural relief over `blendTiles` tiles (ISLES-LOT-AH: the five islets, so that their places do not stand in a pit). */
  level?: {zones: readonly string[]; blendTiles: number};
  /** Columns stood on the natural ground anywhere in the world, away from any zone (the pylons of a cable car line,
   * islesStoryCableCarV2): asked once, lazily, with the bare terrain (`bare`, tiles without any column) and the zone sites in
   * metres. Their tops are absolute altitudes. */
  columns?: (bare: (x: number, z: number) => IslesWorldTileV1, zoneAt: (zoneId: string) => {x: number; z: number} | null) => readonly IslesWorldColumnV1[];
}

/** A column of the world on the natural ground: a rectangle centred at (`x`, `z`) metres, `halfAlong` × `halfAcross` metres
 * turned by `heading` (radians, 0 toward +x), standing up to the absolute altitude `top`. A tile belongs to it when its
 * centre is inside. */
export interface IslesWorldColumnV1 { id: string; x: number; z: number; halfAlong: number; halfAcross: number; heading: number; top: number; kind: "pillar" | "building" }

/** Builds the streamed world. `cacheZones` bounds the memory (a zone is 1 024 tiles). With `bible`, the zones of the
 * Bible keep their land out to their furthest place and draw their places (roads still run through them). */
export function createArchipelagoWorldV1(source: IslesArchipelagoSourceV1, cacheZones = 900, living?: IslesLivingSourceV1,
  places?: {list: IslesUndergroundPlaceV1[]; slotTiles: number; perRow: number; generators: IslesUndergroundRegistryV1["generators"]}, bible?: IslesArchipelagoBibleV1): IslesArchipelagoWorldV1 {
  const tile = source.tileMeters, perKm = source.scale * 1000 / tile, seed = source.seed;
  /** Rules of ISLES-LIEUX-MONDE (islesLieuxMondeV1.json): shoulders, central squares, edges between zones, dunes. */
  const monde = living?.monde;
  /** ISLES-LOT-AQ: named places whose buildings stop the road that serves them, from the data when it lists them. */
  const roadEndsAt: ReadonlySet<string> = living?.roadEndsAt ? new Set(living.roadEndsAt.stamps) : ROAD_ENDS_AT;
  const width = Math.round(source.sizeKm[0] * perKm), surfaceDepth = Math.round(source.sizeKm[1] * perKm);
  // The places below and inside take a band south of the archipelago (outside the player's map).
  const underground: IslesUndergroundRegistryV1 | null = places && places.list.length ? {startTz: surfaceDepth, slotTiles: places.slotTiles,
    perRow: Math.min(places.perRow, Math.max(1, Math.floor(width / places.slotTiles))), places: places.list, generators: places.generators} : null;
  const depth = surfaceDepth + (underground ? islesUndergroundBandTilesV1(underground.places.length, underground.slotTiles, underground.perRow) : 0);
  const toTile = ([x, y]: Point): Point => [x * perKm, y * perKm];

  const shapes: Shape[] = [];
  const addShape = (id: string, name: string, biome: string, polygon: Point[] | null, center: Point, radius: number, zones: IslesArchipelagoZoneV1[], fidelity = false) => {
    const xs = polygon ? polygon.map(p => p[0]) : [center[0] - radius, center[0] + radius];
    const zs = polygon ? polygon.map(p => p[1]) : [center[1] - radius, center[1] + radius];
    const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    // Real shores are not polygons: the outline is bent at the scale of the island, then cut into bays and capes.
    // An outline taken from a detailed plan is bent far less.
    const warp = Math.min(1500, size * (polygon ? 0.16 : 0.3)) * (fidelity ? 0.22 : 1), amp = Math.min(420, Math.max(40, size * 0.055)) * (fidelity ? 0.55 : 1);
    const margin = warp * 1.25 + amp * 1.6 + 330;
    const cx = polygon ? xs.reduce((a, b) => a + b, 0) / xs.length : center[0], cz = polygon ? zs.reduce((a, b) => a + b, 0) / zs.length : center[1];
    shapes.push({id, name, biome, polygon, cx, cz, radius: polygon ? size / 2 : radius, amp, warp, size,
      minX: Math.min(...xs) - margin, minZ: Math.min(...zs) - margin, maxX: Math.max(...xs) + margin, maxZ: Math.max(...zs) + margin,
      anchors: zones.map(zone => {
        const [x, z] = toTile(zone.at), r = STAMP_RADIUS[zone.stamp], angle = (zone.angle ?? 0) * Math.PI / 180;
        const hold = Math.max(18, r * (isIslesFeatureV1(zone.stamp) ? ISLES_FEATURE_HOLD_V1[zone.stamp] ?? 0.55 : 0.55), (bible?.reach[zone.id] ?? 0) + 6);
        return {x, z, r, hold, cos: Math.cos(angle), sin: Math.sin(angle), zone};
      })});
    const made = shapes[shapes.length - 1];
    for (const anchor of made.anchors) anchor.shape = made;
  };
  for (const island of source.islands) {
    // A zone belongs to the part of the island that contains it, or else to the main land.
    const parts = (island.parts ?? []).map(part => part.map(toTile));
    const partOf = (zone: IslesArchipelagoZoneV1) => { const [x, z] = toTile(zone.at); return parts.findIndex(part => polygonDistance(x, z, part) > 0); };
    addShape(island.id, island.name, island.biome, island.outline.map(toTile), [0, 0], 0, island.zones.filter(zone => partOf(zone) < 0), island.fidelity);
    parts.forEach((part, k) => addShape(island.id + "#" + k, island.name, island.biome, part, [0, 0], 0, island.zones.filter(zone => partOf(zone) === k), island.fidelity));
  }
  source.chain.islets.forEach((islet, i) => addShape(source.chain.id + ":" + i, source.chain.name, "mangroves", null, toTile(islet.center), islet.radiusKm * perKm,
    source.chain.zones.filter(zone => zone.at[0] === islet.center[0] && zone.at[1] === islet.center[1])));
  for (const islet of source.islets) addShape(islet.id, islet.name, ISLET_BIOME[islet.id] ?? "rocher", null, toTile(islet.center), islet.radiusKm * perKm, islet.zones ?? []);
  const baseId = (id: string) => id.split(/[:#]/)[0];

  // Road network: every zone of an island is joined to the others by the shortest tree, the plans add their own roads,
  // each bridge, causeway or ford of the links joins the two nearest places of its islands, and every rail or road
  // transport line gets its own way from stop to stop. The type of a road follows what the island allows.
  const roads: Road[] = [];
  const roadKeys = new Map<string, Road>();
  const typeOf = (name: string) => living?.roadTypes[name] ?? {halfWidth: name === "track" ? 2 : 3.5, surface: name === "track" ? "mud" : name === "ford" ? "ford" : "road"};
  const nodesOf = (id: string): RoadNode[] => {
    const list = shapes.filter(shape => baseId(shape.id) === id);
    const anchors = list.flatMap(shape => shape.anchors.map(anchor => ({x: anchor.x, z: anchor.z, zone: anchor.zone.id, anchor})));
    return anchors.length ? anchors : list.map(shape => ({x: shape.cx, z: shape.cz}));
  };
  /** Tiles of a road, from its end at this node, inside a park: an allée there (ISLES-LIEUX-MOBILIER). */
  const parkPathOf = (node: RoadNode): number => node.anchor && living?.parkPaths?.stamps.includes(node.anchor.zone.stamp) ? node.anchor.r * living.parkPaths.reachShare : 0;
  const addRoad = (a: RoadNode, b: RoadNode, type: string, straight = false): Road | null => {
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 8) return null;
    const key = [a.x, a.z, b.x, b.z, typeOf(type).surface === "rail"].join(","), back = [b.x, b.z, a.x, a.z, typeOf(type).surface === "rail"].join(",");
    const known = roadKeys.get(key) ?? roadKeys.get(back);
    if (known) return known;
    const {halfWidth, surface} = typeOf(type), amp = straight ? 0 : Math.min(90, len * 0.08), pad = amp + halfWidth + ROAD_SHOULDER + 2;
    const road: Road = {a, b, len, amp, half: halfWidth, type, pathA: parkPathOf(a), pathB: parkPathOf(b), surface: (surface === "rail" ? "rail" : surface === "mud" || surface === "ford" ? "mud" : "road"), ford: type === "ford",
      // The bend comes from the two ends alone: a zone added on one island does not move the roads of the others.
      phase: (hash2(Math.round(a.x) + Math.round(b.x), Math.round(a.z) + Math.round(b.z), seed + 263) * 1000 + Math.abs(Math.round(a.x - b.x)) * 0.013) % 1000,
      minX: Math.min(a.x, b.x) - pad, minZ: Math.min(a.z, b.z) - pad, maxX: Math.max(a.x, b.x) + pad, maxZ: Math.max(a.z, b.z) + pad};
    roads.push(road); roadKeys.set(key, road);
    return road;
  };
  const allNodes = new Map<string, RoadNode>();
  for (const island of [...source.islands, source.chain]) {
    const allowed = new Set(living?.islands[island.id]?.roads ?? ["road", "track"]);
    const nodes = nodesOf(island.id), linked = new Set([0]);
    for (const node of nodes) if (node.zone) allNodes.set(node.zone, node);
    if (island.id === source.chain.id) continue;
    const pick = (a: RoadNode, b: RoadNode) => {
      const sa = a.anchor?.zone.stamp ?? "none", sb = b.anchor?.zone.stamp ?? "none", wild = (stamp: string) => stamp === "none" || stamp === "camp" || stamp === "ruins";
      if (!wild(sa) && !wild(sb)) return allowed.has("highway") && MAJOR_STAMPS.has(sa) && MAJOR_STAMPS.has(sb) ? "highway" : allowed.has("road") ? "road" : "track";
      return allowed.has("track") ? "track" : allowed.has("road") ? "road" : "trail";
    };
    while (linked.size < nodes.length) {
      let best = Infinity, from = 0, to = 0;
      for (const i of linked) nodes.forEach((node, j) => { const d = linked.has(j) ? Infinity : Math.hypot(node.x - nodes[i].x, node.z - nodes[i].z); if (d < best) { best = d; from = i; to = j; } });
      linked.add(to); addRoad(nodes[from], nodes[to], pick(nodes[from], nodes[to]));
    }
    for (const [a, b] of (island as {roads?: [string, string][]}).roads ?? []) { const na = allNodes.get(a), nb = allNodes.get(b); if (na && nb) addRoad(na, nb, pick(na, nb)); }
  }
  for (const islet of source.islets) for (const node of nodesOf(islet.id)) if (node.zone) allNodes.set(node.zone, node);
  for (const [a, b, means, za, zb] of source.links) {
    if (!/pont|digue|poste|gué|rail/.test(means)) continue;
    let best = Infinity, pair: [RoadNode, RoadNode] | null = null;
    for (const na of nodesOf(a)) for (const nb of nodesOf(b)) {
      if ((za && na.zone !== za) || (zb && nb.zone !== zb)) continue;
      const d = Math.hypot(na.x - nb.x, na.z - nb.z); if (d < best) { best = d; pair = [na, nb]; }
    }
    if (pair) addRoad(pair[0], pair[1], /gué/.test(means) && !/pont/.test(means) ? "ford" : "bridge");
  }
  /** Sideways wander of a road at a share `t` of its length, in tiles. */
  const bendOf = (road: Road, t: number) => road.amp ? road.amp * Math.sin(Math.PI * t) * (fbm(t * road.len / 260 + road.phase, road.phase * 0.37, seed + 251, 2) - 0.5) * 2 : 0;
  // Ways of the transport lines: straight rails, and roads for buses, lorries and pick-ups; their course is kept for the vehicles.
  const linePaths: Record<string, [number, number][]> = {};
  for (const line of living?.lines ?? []) {
    const cls = living?.transports[line.kind]?.class;
    if (cls !== "rail" && cls !== "route") continue;
    const stops = line.stops.map(id => allNodes.get(id)).filter((node): node is RoadNode => !!node), points: [number, number][] = [];
    const legs = line.loop ? stops.length : stops.length - 1;
    for (let i = 0; i < legs; i++) {
      const from = stops[i], to = stops[(i + 1) % stops.length];
      const road = addRoad(from, to, cls === "rail" ? "rail" : line.kind === "pickup" || line.kind === "motoneige" ? "track" : "road", cls === "rail");
      if (!road) continue;
      const forward = road.a === from, steps = Math.max(1, Math.ceil(road.len / 8));
      for (let k = i ? 1 : 0; k <= steps; k++) {
        const t = forward ? k / steps : 1 - k / steps, dx = (road.b.x - road.a.x) / road.len, dz = (road.b.z - road.a.z) / road.len, bend = bendOf(road, t);
        points.push([(road.a.x + dx * road.len * t + dz * bend) * tile, (road.a.z + dz * road.len * t - dx * bend) * tile]);
      }
    }
    if (points.length > 1) linePaths[line.id] = points;
  }
  /** Nearest road at a tile: distance to its edge in tiles (0 or less on the road, 99 beyond the shoulder), with its
   * height there and its surface. */
  const near = {edge: 99, height: 0, surface: "road" as IslesTileKindV1, ford: false, along: 0, side: 1, type: "", lane: 99};
  /** Centres and reaches of the parks, where every road is an allée (ISLES-LIEUX-MOBILIER), built at the first call. */
  let parkReaches: [number, number, number][] | null = null;
  const inParkAt = (x: number, z: number): boolean => {
    if (!living?.parkPaths) return false;
    parkReaches ??= shapes.flatMap(shape => shape.anchors.filter(a => living.parkPaths!.stamps.includes(a.zone.stamp)).map(a => [a.x, a.z, a.r * living.parkPaths!.reachShare] as [number, number, number]));
    return parkReaches.some(([px, pz, r]) => Math.abs(x - px) < r && Math.abs(z - pz) < r && Math.hypot(x - px, z - pz) < r);
  };
  const roadNear = (x: number, z: number): number => {
    near.edge = 99;
    const inPark = inParkAt(x, z);
    for (const road of roads) {
      if (x < road.minX || x > road.maxX || z < road.minZ || z > road.maxZ) continue;
      const dx = (road.b.x - road.a.x) / road.len, dz = (road.b.z - road.a.z) / road.len, t = ((x - road.a.x) * dx + (z - road.a.z) * dz) / road.len;
      if (t < 0 || t > 1) continue;
      const fromA = t * road.len, allee = road.surface !== "rail" && (inPark || fromA < road.pathA || road.len - fromA < road.pathB);
      const across = (x - road.a.x) * dz - (z - road.a.z) * dx - bendOf(road, t), edge = Math.abs(across) - (allee ? living!.parkPaths!.halfTiles : road.half);
      // Rails keep their bed where a road runs over them: the train never leaves its track.
      if ((edge < near.edge || (edge <= 0 && road.surface === "rail" && near.surface !== "rail")) && edge <= ROAD_SHOULDER && !(near.edge <= 0 && near.surface === "rail")) {
        if (road.ha === undefined) { road.ha = road.a.anchor ? altitudeOf(road.a.anchor) : 0; road.hb = road.b.anchor ? altitudeOf(road.b.anchor) : 0; }
        // The carriageway of ISLES-LIEUX-MONDE inside the platform: distance to its edge (the platform's own elsewhere).
        const carriage = allee ? undefined : monde?.chaussees[road.type]?.demiLargeur;
        near.lane = carriage === undefined ? edge : Math.abs(across) - carriage;
        near.edge = edge; near.ford = road.ford; near.type = road.type; near.surface = allee ? living!.parkPaths!.surface as IslesTileKindV1 : road.surface;
        // Where the tile stands along the road and on which side: lamp posts keep one line and a steady step.
        near.along = t * road.len; near.side = across < 0 ? -1 : 1;
        // A road climbs at a steady grade between its two ends, in half-metre steps a walker takes without climbing.
        near.height = Math.round((road.ha + (road.hb! - road.ha) * t) * 2) / 2;
      }
    }
    return near.edge;
  };

  /** Land field of one shape: > 0 on land, about the distance to the shore in tiles. */
  const field = (shape: Shape, x: number, z: number): number => {
    const big = shape.size * 0.55, mid = shape.size * 0.16, w = shape.warp;
    const wx = x + (fbm(x / big + 3.7, z / big + 9.2, seed + 211, 2) - 0.5) * 2 * w + (fbm(x / mid + 1.3, z / mid + 4.4, seed + 223, 2) - 0.5) * 0.6 * w;
    const wz = z + (fbm(x / big + 8.1, z / big + 2.6, seed + 227, 2) - 0.5) * 2 * w + (fbm(x / mid + 6.9, z / mid + 0.8, seed + 229, 2) - 0.5) * 0.6 * w;
    const d = shape.polygon ? polygonDistance(wx, wz, shape.polygon) : shape.radius - Math.hypot(wx - shape.cx, wz - shape.cz);
    if (d < -shape.amp * 1.7) return d;
    const s = shape.amp;
    // Bays and headlands at three wavelengths, like a real shoreline.
    const n = (fbm(x / (s * 5) + 7.1, z / (s * 5) + 3.3, seed, 3) - 0.5) * 2.4 * s + (fbm(x / (s * 0.9), z / (s * 0.9), seed + 17, 3) - 0.5) * 0.55 * s +
      (valueNoiseV1(x / 9, z / 9, seed + 29) - 0.5) * 6;
    let f = d + n;
    for (const anchor of shape.anchors) {
      const hold = anchor.hold - Math.hypot(x - anchor.x, z - anchor.z);
      if (hold > f) f = hold;
    }
    return f;
  };
  const owner = (x: number, z: number): {shape: Shape; d: number; reef?: boolean} | null => {
    let best: Shape | null = null, bestF = -Infinity, second = -Infinity;
    for (const shape of shapes) {
      if (x < shape.minX || x > shape.maxX || z < shape.minZ || z > shape.maxZ) continue;
      const f = field(shape, x, z);
      if (f > bestF) { second = bestF; bestF = f; best = shape; } else if (f > second) second = f;
    }
    // Two lands never merge: a strait of about 120 m stays open between neighbours.
    if (!best || second > -60) return null;
    if (bestF > 0) return {shape: best, d: bestF};
    // Offshore: skerries off every coast, and a fringing reef around the tropical islands.
    if (bestF > -best.amp * 1.5 && bestF < -22 && valueNoiseV1(x / 46, z / 46, seed + 233) > 0.84 + Math.max(0, -bestF / (best.amp * 6))) return {shape: best, d: 3};
    if ((best.biome === "jungle" || best.biome === "tropical" || best.biome === "mangroves") && bestF > -150 && bestF < -70 &&
        fbm(x / 120, z / 120, seed + 239, 2) > 0.47) return {shape: best, d: 0, reef: true};
    return null;
  };

  const water: IslesWorldTileV1 = {kind: "water", height: -1.2, base: -1.2, ground: "water"};
  const ground = (kind: IslesTileKindV1, height = 0): IslesWorldTileV1 => ({kind, height, base: height, ground: kind});
  const tree = (kind: TreeKind, under: IslesTileKindV1, base: number, tall = TREE_HEIGHT[kind]): IslesWorldTileV1 => ({kind, height: base + tall, base, ground: under});
  const step = living?.relief.terraceMeters ?? 3;
  // Vegetation belts (ISLES-VIE-B): the species of a tree or a shrub slot follows the belt of its altitude.
  const TREE_TILES = new Set<string>(["tree", "pine", "palm", "cactus", "deadtree"]);
  const beltPick = (belt: IslesTerrainBeltV1, trees: boolean, roll: number): string | null => {
    const flora = living?.floraBelts;
    if (!flora) return null;
    const entries = Object.entries(belt.plants).filter(([id]) => { const tile = flora.plants[id]?.tile; return tile !== undefined && (trees ? TREE_TILES.has(tile) : tile === "bush"); });
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let left = roll * total;
    for (const [id, weight] of entries) { left -= weight; if (left < 0) return flora.plants[id].tile; }
    return entries.length ? flora.plants[entries[entries.length - 1][0]].tile : null;
  };
  // Farm zones (ISLES-VIE-B): a square of fields around the anchor, laid out once with the pattern of the zone.
  const FARM_HALF_TILES = 300;
  const farmPlans = new Map<string, IslesTerrainFarmPlanV1>();
  const farmAt = (shape: Shape, tx: number, tz: number): {plan: IslesTerrainFarmPlanV1; lx: number; lz: number} | null => {
    const rules = living?.farmland;
    if (!rules) return null;
    for (const anchor of shape.anchors) {
      if (!rules.zones[anchor.zone.id]) continue;
      const half = Math.min(FARM_HALF_TILES, Math.max(120, anchor.r));
      if (Math.abs(tx - anchor.x) > half || Math.abs(tz - anchor.z) > half) continue;
      let plan = farmPlans.get(anchor.zone.id);
      if (!plan) {
        plan = islesTerrainParcelsV1(rules, islesTerrainFarmPatternV1(rules, anchor.zone.id, shape.biome), 2 * half * tile, 2 * half * tile, Math.floor(hash2(anchor.x, anchor.z, seed + 151) * 1e9));
        // A fence half a metre wide still takes its tile: the boundaries are drawn one tile wide at least.
        plan = {...plan, boundaries: plan.boundaries.map(item => ({...item, width: Math.max(item.width, tile)}))};
        farmPlans.set(anchor.zone.id, plan);
      }
      return {plan, lx: (tx - Math.round(anchor.x) + half + 0.5) * tile, lz: (tz - Math.round(anchor.z) + half + 0.5) * tile};
    }
    return null;
  };
  /** While a wall of the fields looks at its neighbours: they answer without looking at theirs. */
  let farmProbe = false;
  /** Whether a tile has a neighbour lower by a terrace step (the probe keeps what the tile being computed has learnt). */
  const stepsDown = (tx: number, tz: number, height: number): boolean => {
    const saved = {...last}; farmProbe = true;
    try { return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dz]) => compute(tx + dx, tz + dz).base < height - 0.5); }
    finally { farmProbe = false; Object.assign(last, saved); }
  };
  const terrace = (metres: number) => metres < step ? 0 : Math.floor(metres / step) * step;
  const shallow = (base: number): IslesWorldTileV1 => ({kind: "ford", height: base - 0.35, base: base - 0.35, ground: "ford"});
  /** Lifts a built tile onto the terrace of its zone; open water does not exist in altitude, a mountain lake is waded. */
  const lift = (built: IslesWorldTileV1, alt: number): IslesWorldTileV1 => alt === 0 ? built
    : built.kind === "water" || built.kind === "ford" ? shallow(alt) : {...built, height: built.height + alt, base: built.base + alt};
  const reliefOf = (shape: Shape) => {
    const main = !/[#:]/.test(shape.id) || shape.id.startsWith(source.chain.id);
    return living?.relief.islands[baseId(shape.id)] && main ? living.relief.islands[baseId(shape.id)] : {peak: main && shape.polygon ? LEGACY_PEAK : 6, snowLine: null, treeLine: 0};
  };

  /** Unit relief of a biome at a tile: only its shape matters, the peak of the data scales it. */
  function rawRelief(shape: Shape, tx: number, tz: number, dM: number, ridge: number, detail: number, rr: number): number {
    switch (shape.biome) {
      case "forêt de pins": return (0.1 + 0.9 * smooth(shape.cz + shape.radius * 0.12 - tz, -300, 900)) * smooth(dM, 150, 3200) * Math.pow(ridge, 2.6);
      case "toundra": return smooth(dM, 60, 1500) * (0.35 + ridge) * Math.max(0.15, 1 - rr * 0.8);
      case "lande": return dM > 16 ? 0.3 + 0.7 * smooth(ridge, 0.45, 0.75) * smooth(dM, 100, 800) : 0;
      case "quarantaine": return smooth(shape.cz - shape.radius * 0.3 - tz + (detail - 0.5) * 700, -200, 500) * smooth(dM, 100, 1200) * ridge;
      case "désert": {
        if (dM < 200) return 0;
        // A plateau cut by canyons, with flat-topped mesas standing on it.
        if (Math.abs(fbm(tx / 340 + 5, tz / 340 + 9, seed + 97, 2) - 0.5) < 0.022) return 0;
        return ridge > 0.66 ? 1 : ridge > 0.6 ? 0.66 : 0.3 * smooth(dM, 200, 900);
      }
      case "savane": return ridge > 0.74 && detail > 0.55 ? 1 : 0.1 * ridge;
      case "marais": return ridge > 0.72 ? 1 : 0;
      case "volcan": return Math.pow(Math.max(0, 1 - rr * 1.15), 1.25) * (0.85 + 0.3 * detail);
      case "méditerranéen": return smooth(dM, 150, 1800) * Math.pow(ridge, 1.6);
      case "tropical": case "jungle": return smooth(dM, 200, 1500) * Math.pow(ridge, 2.4);
      case "mangroves": return detail > 0.7 ? 1 : 0;
      case "métropole": {
        // Plan « Big City »: a mountain in the north around the reservoir, a line of hills along the east shore.
        const north = smooth(shape.cz - shape.radius * 0.25 - tz, -400, 900), east = smooth(tx - shape.cx - shape.radius * 0.45, -200, 500);
        return (0.08 + north + 0.43 * east) * smooth(dM, 150, 1500) * Math.pow(ridge, 2.2);
      }
      // Plan « Comercial Zone »: « Mountain » on the north and east shores.
      case "commercial": return smooth(tx - shape.cx + (shape.cz - tz) * 0.8, shape.radius * 0.45, shape.radius * 0.95) * smooth(dM, 60, 500) * (0.5 + ridge);
      case "industriel": case "militaire": return 0;
      default: return dM > 20 ? 0.5 + (ridge > 0.55 ? 0.5 : 0) : 0;
    }
  }
  const noiseAt = (tx: number, tz: number) => ({ridge: fbm(tx / 620 + 11, tz / 620 + 5, seed + 3, 4), detail: fbm(tx / 90, tz / 90, seed + 5, 3)});
  /** Natural altitude in metres at a tile of a shape, before any terrace, zone or road. */
  function natural(shape: Shape, tx: number, tz: number, dM: number, ridge: number, detail: number): number {
    if (shape.rawMax === undefined) {
      // Measured once on a coarse grid of the shape, so that its highest point is the peak of the data.
      let max = 0;
      const cells = 72, sx = (shape.maxX - shape.minX) / cells, sz = (shape.maxZ - shape.minZ) / cells;
      for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) {
        const x = shape.minX + i * sx, z = shape.minZ + j * sz, f = field(shape, x, z);
        if (f <= 0) continue;
        const n = noiseAt(x, z);
        max = Math.max(max, rawRelief(shape, x, z, f * tile, n.ridge, n.detail, Math.hypot(x - shape.cx, z - shape.cz) / Math.max(1, shape.radius)));
      }
      shape.rawMax = max || 1;
    }
    const raw = rawRelief(shape, tx, tz, dM, ridge, detail, Math.hypot(tx - shape.cx, tz - shape.cz) / Math.max(1, shape.radius));
    return shape.polygon || shape.id.startsWith(source.chain.id) ? reliefOf(shape).peak * Math.min(1, raw / shape.rawMax) : 6 * raw;
  }
  /** Altitude of the terrace of a zone: the natural ground at its anchor, sea level for shores, city blocks and lowlands. */
  function altitudeOf(anchor: Anchor): number {
    if (anchor.alt !== undefined) return anchor.alt;
    anchor.alt = 0;
    const shape = anchor.shape;
    if (!shape || SEA_LEVEL_STAMPS.has(anchor.zone.stamp) || bible?.seaLevel?.includes(anchor.zone.id)) return 0;
    const n = noiseAt(anchor.x, anchor.z), height = terrace(natural(shape, anchor.x, anchor.z, Math.max(0, field(shape, anchor.x, anchor.z)) * tile, n.ridge, n.detail));
    return anchor.alt = height < 12 ? 0 : height;
  }

  /** Kind of the named place `feature` found last. */
  let featureKind = "";
  /** Named place of the plans (airport, stadium, marina…) at a tile, if any. */
  function feature(shape: Shape, x: number, z: number, onLand: boolean): IslesWorldTileV1 | null {
    for (const anchor of shape.anchors) {
      const kind = anchor.zone.stamp;
      if (!isIslesFeatureV1(kind) || (!onLand && !ISLES_FEATURE_OVER_WATER_V1.has(kind))) continue;
      const dx = x - anchor.x, dz = z - anchor.z;
      if (Math.abs(dx) > anchor.r || Math.abs(dz) > anchor.r) continue;
      const built = islesFeatureTileV1(kind, dx * anchor.cos + dz * anchor.sin, -dx * anchor.sin + dz * anchor.cos, seed + Math.round(anchor.x), onLand);
      if (built) { featureKind = kind; return lift(built, onLand ? altitudeOf(anchor) : 0); }
    }
    return null;
  }

  /** Place of the Bible world at a tile, if any (heights lifted to the terrace of its zone). */
  function biblePlace(shape: Shape, x: number, z: number, onLand: boolean): IslesWorldTileV1 | null {
    if (!bible) return null;
    for (const anchor of shape.anchors) {
      // Over the sea, out to the furthest place of the zone, a quay or a pier included.
      const reach = onLand ? bible.reach[anchor.zone.id] : bible.seaReach?.[anchor.zone.id] ?? bible.reach[anchor.zone.id];
      if (reach === undefined || Math.abs(x - anchor.x) > reach + 4 || Math.abs(z - anchor.z) > reach + 4) continue;
      const built = bible.tile(anchor.zone.id, Math.floor(x - anchor.x), Math.floor(z - anchor.z), onLand);
      if (built) return lift(built, onLand ? altitudeOf(anchor) : 0);
    }
    return null;
  }

  /** ISLES-LOT-AN: what the Bible world lays over a named place at a tile (`over`), heights lifted to the terrace of its zone. */
  function bibleOver(shape: Shape, x: number, z: number): IslesWorldTileV1 | null {
    if (!bible?.over) return null;
    for (const anchor of shape.anchors) {
      const reach = bible.reach[anchor.zone.id];
      if (reach === undefined || Math.abs(x - anchor.x) > reach + 4 || Math.abs(z - anchor.z) > reach + 4) continue;
      const laid = bible.over(anchor.zone.id, Math.floor(x - anchor.x), Math.floor(z - anchor.z));
      if (laid) return lift(laid, altitudeOf(anchor));
    }
    return null;
  }

  /** Grayhaven's quarantine wall beyond its stamp: the same section (wire to the west, 6 m of concrete, towers, patrol
   * road to the east) runs on along its line from shore to shore, on the natural ground at `base`. Roads cross it at a
   * checkpoint: the caller keeps them. */
  function wallBeyond(shape: Shape, x: number, z: number, base: number): IslesWorldTileV1 | null {
    for (const anchor of shape.anchors) {
      if (anchor.zone.stamp !== "quarantine-wall") continue;
      const dx = x - anchor.x, dz = z - anchor.z, u = dx * anchor.cos + dz * anchor.sin, v = -dx * anchor.sin + dz * anchor.cos;
      if (Math.abs(u) <= anchor.r || v < -10 || v > 5) continue;
      // The section repeats every 60 tiles (a tower each time): it is read inside the stamp, away from the gate.
      const section = Math.sign(u) * (300 + (((Math.round(Math.abs(u)) % 60) + 60) % 60));
      const built = islesFeatureTileV1("quarantine-wall", section, v, seed + Math.round(anchor.x), true);
      if (built) return lift(built, base);
    }
    return null;
  }

  /** Buildings on a local street grid around a zone anchor. */
  function stamp(shape: Shape, x: number, z: number, land: IslesTileKindV1): IslesWorldTileV1 | null {
    for (const anchor of shape.anchors) {
      const kind = anchor.zone.stamp;
      if (kind === "city" || isIslesFeatureV1(kind)) continue;
      const dx = x - anchor.x, dz = z - anchor.z, dist = Math.hypot(dx, dz), up = (built: IslesWorldTileV1) => lift(built, altitudeOf(anchor));
      if (dist > anchor.r) continue;
      if (kind === "none") return dist < 10 ? up(ground(land === "snow" ? "snow" : "mud")) : null;
      const cell = kind === "industrial" ? 30 : kind === "town" ? 18 : kind === "camp" ? 12 : 16;
      const lx = ((Math.round(dx) % cell) + cell) % cell, lz = ((Math.round(dz) % cell) + cell) % cell;
      const street: IslesTileKindV1 = kind === "camp" || kind === "ruins" ? "mud" : "road";
      // Yards and verges are the ground of the place: sand on a caye or a dune, grass elsewhere.
      const yard: IslesTileKindV1 = land === "sand" ? "sand" : "grass";
      const paved = kind === "town" || kind === "industrial";
      // The central square of a town (ISLES-LIEUX-MONDE): whole cells of the grid, the streets between them included.
      const square = monde?.places.zones[anchor.zone.id];
      const style = square && monde!.places.styles[square.style];
      if (square && style) {
        const across = square.cellules ?? monde!.places.cellules, side = across * cell - 2;
        const sx = Math.round(dx) - square.cellule[0] * cell - 2, sz = Math.round(dz) - square.cellule[1] * cell - 2;
        if (sx >= 0 && sz >= 0 && sx < side && sz < side) {
          const spot = islesLieuxMondePlaceTileV1(style, side, sx, sz, seed + Math.round(anchor.x));
          if (spot.pave) { last.pave = "walk"; last.kerbside = false; }
          const base = spot.kind === "tree" ? tree("tree", style.pelouse as IslesTileKindV1, 0) : spot.kind === "bush" ? {kind: "bush" as IslesTileKindV1, height: 0, base: 0, ground: style.pelouse as IslesTileKindV1}
            : ground(spot.kind as IslesTileKindV1);
          return up(spot.prop ? {...base, prop: spot.prop} as IslesWorldTileV1 : base);
        }
      }
      if (lx < 2 || lz < 2) {
        // A crossing on each side of a junction, in towns, in line with the pavements.
        if (kind === "town" && ((lx < 2 && (lz === 2 || lz === cell - 1)) || (lz < 2 && (lx === 2 || lx === cell - 1)))) last.pave = "crossing";
        last.lane = true; last.asphalt = paved;
        // A street two tiles wide: both are along a kerb; nothing is parked inside a junction.
        last.spot = lx < 2 && lz < 2 ? "junction" : "kerb";
        return up(ground(street));
      }
      const cx = Math.floor(Math.round(dx) / cell), cz = Math.floor(Math.round(dz) / cell);
      const pick = hash2(cx * 7 + 3, cz * 11 + 5, seed + anchor.zone.id.length * 97 + Math.round(anchor.x));
      const density = kind === "camp" ? 0.3 : kind === "ruins" ? 0.6 : kind === "village" ? 0.62 : 0.8;
      const edge = dist > anchor.r * 0.82;
      if (pick > density || edge) return up(ground(kind === "village" || kind === "camp" ? yard : street));
      const inset = kind === "industrial" ? 4 : 3, far = cell - (kind === "industrial" ? 3 : 2);
      if (lx < inset || lz < inset || lx >= far || lz >= far) {
        // The ring of street around a building is its pavement; the tile nearest a junction is its corner.
        if (paved) { last.pave = (lx === 2 || lx === cell - 1) && (lz === 2 || lz === cell - 1) ? "corner" : "walk"; last.kerbside = lx === 2 || lx === cell - 1 || lz === 2 || lz === cell - 1;
          // Where the tile stands along its kerb, counted from the corner of the block: lamp posts keep a steady step from it,
          // facing those of the other kerb (ISLES-VIE-B).
          if (last.kerbside && last.pave === "walk") { const alongX = lz === 2 || lz === cell - 1; last.kerbAlong = alongX ? lx - 2 : lz - 2; last.kerbSide = 1; } }
        return up(ground(kind === "village" ? yard : street));
      }
      if (kind === "camp") return up(pick < 0.08 ? ground("crate", 1) : ground("roof", 3.5));
      if (kind === "village") return up(ground("roof", 3.5));
      if (kind === "ruins") return up(hash2(x, z, seed + 41) < 0.25 ? ground("mud") : ground("ruin", pick < 0.2 ? 6.5 : pick < 0.4 ? 4 : 2));
      if (kind === "industrial") return up(ground("building", pick < 0.25 ? 15 : pick < 0.55 ? 12 : 9));
      return up(ground("building", pick < 0.3 ? 10.5 : 7));
    }
    return null;
  }

  /** Street grid, blocks and parks of the metropolis; taller toward Downtown. */
  function city(shape: Shape, x: number, z: number, dM: number): IslesWorldTileV1 | null {
    const anchors = shape.anchors.filter(a => a.zone.stamp === "city");
    if (!anchors.length || dM < 90) return null;
    // The grid covers the districts of the plan, not the whole island: hills, suburbs and shores keep their ground.
    const nearest = anchors.reduce((best, a) => Math.min(best, Math.hypot(x - a.x, z - a.z)), Infinity);
    if (nearest > 560 + (fbm(x / 300, z / 300, seed + 241, 2) - 0.5) * 260) return null;
    const block = 46, lx = ((x % block) + block) % block, lz = ((z % block) + block) % block;
    // An avenue is three tiles wider than a street; its pavements, crossings and corners move out with its kerb.
    const wideX = Math.floor(x / block) % 5 === 0, wideZ = Math.floor(z / block) % 6 === 0, kerbX = wideX ? 9 : 6, kerbZ = wideZ ? 8 : 5;
    if (lx < kerbX || lz < kerbZ) {
      // Pedestrian crossings on the four sides of a junction, one tile in two painted, in line with the pavements.
      const across = lx < kerbX && lz >= kerbZ && (lz === kerbZ + 1 || lz === block - 2) && lx % 2 === 0, along = lz < kerbZ && lx >= kerbX && (lx === kerbX + 1 || lx === block - 2) && lz % 2 === 0;
      if (across || along) last.pave = "crossing";
      last.lane = true; last.asphalt = true;
      // Vehicles park along the kerbs only: the lane against each pavement, never inside a junction or in the middle lanes.
      const junction = lx < kerbX && lz < kerbZ, kerb = lx < kerbX ? lx === 0 || lx === kerbX - 1 : lz === 0 || lz === kerbZ - 1;
      last.spot = junction ? "junction" : kerb ? "kerb" : "mid";
      return ground("road");
    }
    const bx = Math.floor(x / block), bz = Math.floor(z / block), pick = hash2(bx, bz, seed + 61);
    if (pick < 0.05) return hash2(x, z, seed + 53) < 0.06 ? tree("tree", "grass", 0) : ground("grass");
    if (lx < kerbX + 2 || lz < kerbZ + 2 || lx > block - 3 || lz > block - 3) {
      const cornerX = lx === kerbX || lx === block - 1, cornerZ = lz === kerbZ || lz === block - 1;
      last.pave = cornerX && cornerZ ? "corner" : "walk";
      last.kerbside = cornerX || cornerZ;
      // Along its kerb from the corner of the block; on an avenue the two kerbs are staggered (the near kerb of the block
      // that follows the avenue moves by half a step), on a street they face each other (ISLES-VIE-B).
      if (cornerX !== cornerZ) {
        const avenue = cornerX ? (lx === kerbX ? wideX : Math.floor(x / block + 1) % 5 === 0) : (lz === kerbZ ? wideZ : Math.floor(z / block + 1) % 6 === 0);
        last.kerbAlong = cornerX ? lz - kerbZ : lx - kerbX; last.kerbSide = avenue && (cornerX ? lx === kerbX : lz === kerbZ) ? -1 : 1;
      }
      return ground("road");
    }
    const downtown = anchors.reduce((best, a) => Math.min(best, a.zone.id === "4.1" || a.zone.id === "4.3" ? Math.hypot(x - a.x, z - a.z) : best), Infinity);
    // A block as in a real grid city (about 90 m between street axes): two rows of three lots back to back, each building
    // with its own height, and in most blocks a service alley of one tile between the rows, where the bins stand.
    const ix = lx - kerbX - 2, iz = lz - kerbZ - 2, wide = block - kerbX - 4, deep = block - kerbZ - 4, back = Math.floor(deep / 2);
    if (iz === back && hash2(bx, bz, seed + 71) < CITY_ALLEY_SHARE) return ground("road");
    const lot = hash2(bx * CITY_LOTS_ACROSS + Math.min(CITY_LOTS_ACROSS - 1, Math.floor(ix * CITY_LOTS_ACROSS / wide)), bz * 2 + (iz < back ? 0 : 1), seed + 67);
    // Towers up to about 310 m in the business district, far below the 920 m of mount Calder.
    const tall = Math.min(309, 12 + Math.round((280 * Math.exp(-downtown / 420) * (0.3 + 0.7 * lot) + 18 * lot) / 3) * 3);
    return ground("building", tall);
  }

  // What compute() learnt about the last tile, for the prop that stands on it.
  const last: {shape: Shape | null; edge: number; pave?: IslesPaveV1; asphalt?: boolean; lane?: boolean; spot?: IslesLaneSpotV1; kerbside?: boolean; along?: number; side?: number; kerbAlong?: number; kerbSide?: number} = {shape: null, edge: 99};
  /** Kind of zone a tile of a shape belongs to: the nearest anchor that reaches it, or null in the wild. */
  const zoneStampAt = (shape: Shape, tx: number, tz: number): string | null => {
    let best: string | null = null, nearest = Infinity;
    for (const anchor of shape.anchors) {
      const d = Math.hypot(tx - anchor.x, tz - anchor.z), reach = anchor.zone.stamp === "city" ? CITY_REACH : anchor.zone.stamp === "none" ? 0 : anchor.r;
      if (d <= reach && d < nearest) { nearest = d; best = anchor.zone.stamp; }
    }
    return best;
  };
  /** Kind of zone whose edge lies outside a wild tile, within `band` tiles of it (the nearest), or null (ISLES-LIEUX-MOBILIER). */
  const zoneFringeAt = (shape: Shape, tx: number, tz: number, band: number): string | null => {
    let best: string | null = null, nearest = Infinity;
    for (const anchor of shape.anchors) {
      if (anchor.zone.stamp === "none") continue;
      const beyond = Math.hypot(tx - anchor.x, tz - anchor.z) - (anchor.zone.stamp === "city" ? CITY_REACH : anchor.r);
      if (beyond > 0 && beyond <= band && beyond < nearest) { nearest = beyond; best = anchor.zone.stamp; }
    }
    return best;
  };
  /** Where a tile stands against the zones of its shape (ISLES-LIEUX-MONDE): inside one, or else the nearest zone whose
   * edge lies within the band of the edges, how far past it, the tangent of that edge, and the kind of another zone met
   * within `rencontreTuiles` (the zone in front). */
  const zoneEdge = {inside: false, stamp: null as string | null, beyond: 99, tangent: 0, front: null as string | null};
  const zoneEdgeAt = (shape: Shape, tx: number, tz: number): typeof zoneEdge => {
    const band = monde!.lisieres.bandeTuiles, meet = monde!.lisieres.rencontreTuiles;
    zoneEdge.inside = false; zoneEdge.stamp = null; zoneEdge.beyond = 99; zoneEdge.front = null;
    let frontBeyond = Infinity;
    for (const anchor of shape.anchors) {
      if (anchor.zone.stamp === "none") continue;
      const dx = tx - anchor.x, dz = tz - anchor.z, d = Math.hypot(dx, dz), beyond = d - (anchor.zone.stamp === "city" ? CITY_REACH : anchor.r);
      if (beyond <= 0) { zoneEdge.inside = true; return zoneEdge; }
      if (beyond <= band && beyond < zoneEdge.beyond) {
        if (zoneEdge.stamp && zoneEdge.beyond <= meet && zoneEdge.beyond < frontBeyond) { frontBeyond = zoneEdge.beyond; zoneEdge.front = zoneEdge.stamp; }
        zoneEdge.beyond = beyond; zoneEdge.stamp = anchor.zone.stamp; zoneEdge.tangent = Math.atan2(-dz / d, dx / d);
      } else if (beyond <= meet && beyond < frontBeyond) { frontBeyond = beyond; zoneEdge.front = anchor.zone.stamp; }
    }
    if (zoneEdge.front === zoneEdge.stamp) zoneEdge.front = null;
    return zoneEdge;
  };
  /** A tile and the prop on it. Props stand only on open, flat ground: never on a road, in water or on a building. */
  /** While a bay of a car park looks at its column and its neighbours: they answer with the island's own props. */
  let carParkProbe = false;
  function computeTile(tx: number, tz: number): IslesWorldTileV1 & {prop?: IslesPropKindV1; mark?: IslesTileMarkV1} {
    const bare = computeBareTile(tx, tz), list = columnsOf();
    if (!list.length || tz >= surfaceDepth) return bare;
    const x = (tx + 0.5) * tile, z = (tz + 0.5) * tile;
    if (x < columnBox[0] || x > columnBox[2] || z < columnBox[1] || z > columnBox[3]) return bare;
    for (let i = 0; i < list.length; i++) {
      const c = list[i], dx = x - c.x, dz = z - c.z, [cos, sin, reach] = columnTurns[i];
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      if (Math.abs(dx * cos + dz * sin) <= c.halfAlong && Math.abs(-dx * sin + dz * cos) <= c.halfAcross) return {kind: c.kind, height: c.top, base: c.top, ground: bare.ground};
    }
    return bare;
  }
  /** Columns of the Bible generator, asked once; while they are being placed the terrain answers bare. */
  let columnList: readonly IslesWorldColumnV1[] | null = null, columnsPlacing = false;
  const columnBox = [Infinity, Infinity, -Infinity, -Infinity];
  let columnTurns: [number, number, number][] = [];
  function columnsOf(): readonly IslesWorldColumnV1[] {
    if (columnList) return columnList;
    if (columnsPlacing || !bible?.columns) return [];
    columnsPlacing = true;
    try {
      columnList = bible.columns((x, z) => computeBareTile(Math.floor(x / tile), Math.floor(z / tile)), id => { const site = sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; });
    } finally { columnsPlacing = false; }
    columnTurns = columnList.map(c => [Math.cos(c.heading), Math.sin(c.heading), Math.hypot(c.halfAlong, c.halfAcross)]);
    for (const c of columnList) {
      const reach = Math.hypot(c.halfAlong, c.halfAcross);
      columnBox[0] = Math.min(columnBox[0], c.x - reach); columnBox[1] = Math.min(columnBox[1], c.z - reach);
      columnBox[2] = Math.max(columnBox[2], c.x + reach); columnBox[3] = Math.max(columnBox[3], c.z + reach);
    }
    return columnList;
  }
  function computeBareTile(tx: number, tz: number): IslesWorldTileV1 & {prop?: IslesPropKindV1; mark?: IslesTileMarkV1} {
    if (underground && tz >= surfaceDepth) return tx < 0 || tx >= width || tz >= depth ? water : islesUndergroundTileV1(underground, tx, tz, seed);
    last.shape = null; last.edge = 99; last.pave = undefined; last.asphalt = false; last.lane = false; last.spot = undefined; last.kerbside = undefined; last.kerbAlong = undefined; last.kerbSide = undefined;
    const t = compute(tx, tz);
    const shape = last.shape as Shape | null, pave = t.kind === "road" ? last.pave as IslesPaveV1 | undefined : undefined;
    // A perch of the place (ISLES-VERTICALITE): its footprint and its ring are read as generated, then `last` is put back.
    if (living?.verticalite && shape && !carParkProbe) {
      const kept = {...last};
      const perch = islesVerticaliteTileV1(living.verticalite, tx, tz, seed, (x, z) => zoneStampAt(shape, x, z), (x, z) => {
        last.shape = null; last.edge = 99; last.pave = undefined; last.lane = false;
        const g = compute(x, z), flat = g.height === g.base && !BUILT_KINDS.has(g.kind) && g.kind !== "water" && g.kind !== "ford";
        return {kind: g.kind, height: g.height, base: g.base, ground: g.ground, free: flat && last.shape === shape && !last.lane && !last.pave && last.edge > 0};
      });
      Object.assign(last, kept);
      if (perch) return perch as IslesWorldTileV1 & {prop?: IslesPropKindV1};
    }
    // A road of the network is a carriageway too (mark 4): what stands beside it turns to it.
    const marked = pave ? {...t, mark: PAVE_MARK[pave]} : t.kind === "road" && (last.lane || (last.edge <= 0 && !inParkAt(tx, tz))) ? {...t, mark: (last.lane && last.asphalt ? 3 : 4) as IslesTileMarkV1} : t;
    // A prop the ground itself carries (the fences of the fields) is kept as it is.
    if (!living?.props || !shape || !ISLES_PROP_GROUND_V1.has(t.kind) || t.height !== t.base || (t as {prop?: string}).prop) return marked;
    const stamp = zoneStampAt(shape, tx, tz);
    // The open yard of a town is its car park: painted bays (ISLES-VIE-B).
    const parked = marked === t && t.kind === "road" && stamp !== null && living.props.carParkStamps?.includes(stamp) ? {...t, mark: 5 as IslesTileMarkV1} : marked;
    const context = {tx, tz, seed, islandId: baseId(shape.id), stamp, roadEdge: last.edge, street: t.kind === "road" && (last.lane || !!pave), pave, spot: last.spot, kerbside: last.kerbside, roadAlong: last.along, roadSide: last.side, kerbAlong: last.kerbAlong, kerbSide: last.kerbSide, ground: t.kind};
    // The wild band around a zone carries some of its furniture: the edge of a town or a quay is not a cut (ISLES-LIEUX-MOBILIER).
    const prop = islesPropAtV1(living.props, context) ?? (stamp === null && t.kind !== "road" && !living.props.islands[context.islandId]?.ownOnly
      ? islesLieuxLisierePropV1(living.props.fringe, tx, tz, seed, band => zoneFringeAt(shape, tx, tz, band)) : null);
    if (parked !== marked) {
      if (carParkProbe) return prop ? {...parked, prop} : parked;
      // What the island parks: the vehicles of its own lists (wrecks at Grayhaven, cars elsewhere).
      const own = living.props.islands[context.islandId];
      return carParkTile(parked, tx, tz, prop, [...own?.zone ?? [], ...own?.road ?? []].filter(kind => CAR_PARK_VEHICLES.has(kind)));
    }
    return prop ? {...parked, prop} : parked;
  }
  /** A tile of a car park (mark 5, ISLES-VIE-B): bays two tiles deep across rows of four tiles (`ISLES_CAR_PARK_ROWS_V1`), the car on
   * row 1, nose or tail to the aisle; lamps stand in the aisle; nothing else is left lying on the bays. With the data of the
   * places (`monde.parkingPlan`, ISLES-FINITIONS-MONDE) the rows follow its plan: a wider aisle and a planted strip. A bay takes the first
   * vehicle the island's own rules leave in its column of four, else most often one of the island's `fleet`, and is left
   * empty where the yard does not run whole around it. */
  function carParkTile(tile: IslesWorldTileV1 & {mark?: IslesTileMarkV1}, tx: number, tz: number, prop: IslesPropKindV1 | null | undefined,
    fleet: IslesPropKindV1[]): IslesWorldTileV1 & {prop?: IslesPropKindV1; mark?: IslesTileMarkV1; facing?: number} {
    // The layout of the data of the places (ISLES-FINITIONS-MONDE: 28 m² a bay), else the rows of four tiles of ISLES-VIE-B.
    const plan = monde?.parkingPlan ?? ISLES_LIEUX_MONDE_PARKING_LEGACY_V1, {role} = islesLieuxMondeParkingRowV1(plan, tz);
    if (role === "lampe") return prop === "lamp" ? {...tile, prop} : tile;
    if (role === "plante") { const plant = islesLieuxMondeParkingPlantV1(plan, tx, tz); return plant ? {...tile, prop: plant} : tile; }
    if (role !== "voiture" || carParkProbe) return tile;
    carParkProbe = true;
    try {
      let vehicle = prop && CAR_PARK_VEHICLES.has(prop) ? prop : null;
      for (const dz of [-1, 1, 2]) {
        if (vehicle) break;
        const other = (computeTile(tx, tz + dz) as {prop?: IslesPropKindV1}).prop;
        if (other && CAR_PARK_VEHICLES.has(other)) vehicle = other;
      }
      // Most bays of a car park are taken, by one of the vehicles the island has (none on an island without any).
      const pick = hash2(tx, tz, seed ^ 0x5a17);
      const taken = monde?.parkingPlan ? plan.occupation : CAR_PARK_TAKEN;
      if (!vehicle && fleet.length && pick < taken) vehicle = fleet[Math.floor(pick / taken * fleet.length) % fleet.length];
      if (!vehicle) return tile;
      // The bay and the bays beside it are the same flat yard: a car never stands against a kerb, a cone or a wall.
      for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
        if (!dx && !dz) continue;
        const near = computeTile(tx + dx, tz + dz);
        if (near.kind !== "road" || near.height !== tile.height || near.mark !== 5) return tile;
      }
      return {...tile, prop: vehicle, facing: hash2(tz, tx, seed ^ 0x2b) < 0.5 ? 0 : Math.PI};
    } finally { carParkProbe = false; }
  }

  function compute(tx: number, tz: number): IslesWorldTileV1 {
    if (tx < 0 || tz < 0 || tx >= width || tz >= depth) return water;
    const own = owner(tx, tz);
    if (!own) {
      for (const rig of source.seaZone.rigs) {
        const [rx, rz] = toTile(rig.center), dx = Math.abs(tx - rx), dz = Math.abs(tz - rz);
        if (dx < 22 && dz < 22) return dx < 6 && dz < 6 ? ground("building", 30) : (dx % 16 < 2 && dz % 16 < 2) ? ground("pillar", 12) : ground("wall", 12);
      }
      for (const shape of shapes) {
        if (tx < shape.minX || tx > shape.maxX || tz < shape.minZ || tz > shape.maxZ) continue;
        const built = feature(shape, tx, tz, false) ?? biblePlace(shape, tx, tz, false);
        if (built) return built;
      }
      // Bridges, causeways and rail viaducts cross the straits above the water; a ford is waded.
      if (roadNear(tx, tz) <= 0) return near.ford ? shallow(0) : ground(near.surface, Math.max(0.5, near.height));
      return water;
    }
    if (own.reef) return shallow(0);
    const {shape, d} = own, dM = d * tile, biome = shape.biome;
    last.shape = shape;
    const {ridge, detail} = noiseAt(tx, tz), r = hash2(tx, tz, seed + 7);
    const rr = Math.hypot(tx - shape.cx, tz - shape.cz) / Math.max(1, shape.radius);
    const beach: IslesTileKindV1 = biome === "toundra" ? "snow" : biome === "lande" || biome === "volcan" || biome === "rocher" ? "rock" : "sand";

    const edge = roadNear(tx, tz), road = edge <= 0, roadHeight = near.height, roadSurface = near.surface;
    // Out of the places, a road of the network is its carriageway (ISLES-LIEUX-MONDE): the rest of its platform is shoulder and verge.
    // Not on an island the edges leave as it was (Grayhaven); a marsh keeps its causeways whole (`biomesSans`).
    const carriage = road && monde && !near.ford && !monde.lisieres.ilesSans?.[baseId(shape.id)] ? monde.chaussees[near.type] : undefined, lane = near.lane;
    const verge = carriage && lane > 0 && !carriage.biomesSans?.includes(biome) && !zoneEdgeAt(shape, tx, tz).inside ? carriage : undefined;
    last.edge = verge ? lane : edge; last.along = near.along; last.side = near.side;
    // A named place keeps its ground, but a road or a track that serves it runs through its buildings: the station is inside.
    const named = feature(shape, tx, tz, true);
    // ISLES-LOT-AN: inside a named place the Bible world lays only what it marks as laid over it (the landings of a flight).
    if (named && !road) { const laid = bibleOver(shape, tx, tz); if (laid) return laid; }
    if (named && !(road && BUILT_KINDS.has(named.kind) && !roadEndsAt.has(featureKind))) return named;
    if (!named && !road) { const placed = biblePlace(shape, tx, tz, true); if (placed) return placed; }
    // Roads and rails keep their way through the city: avenues cut the blocks, buses stay at street level.
    if (biome === "métropole" && !road) {
      const built = city(shape, tx, tz, dM);
      if (built) return built;
    }
    let relief = natural(shape, tx, tz, dM, ridge, detail);
    let land: IslesTileKindV1 = "grass", treeKind: TreeKind = "tree", trees = 0, bushes = 0, shrub: IslesTileKindV1 = "bush", giants = 0;
    switch (biome) {
      case "forêt de pins": {
        const north = smooth(shape.cz + shape.radius * 0.12 - tz, -300, 900);
        treeKind = "pine"; trees = 0.05 + 0.2 * north * detail * 1.6; bushes = 0.03;
        if (dM > 500 && fbm(tx / 520, tz / 520, seed + 71, 2) < 0.2 && relief < 6 && !road) return water;
        // Harvest Flats: fields in straight rows on the southern plain.
        const farm = shape.anchors.find(a => a.zone.id === "2.7");
        if (!living?.farmland && farm && relief < 6 && Math.hypot(tx - farm.x, tz - farm.z) < 620 && fbm(tx / 70, tz / 70, seed + 101, 2) > 0.42) { trees = 0; bushes = tx % 6 < 4 ? 0.85 : 0; shrub = "crop"; land = "mud"; }
        break;
      }
      case "toundra": land = "snow"; treeKind = "pine"; trees = 0.006; break;
      case "lande": bushes = 0.09; trees = 0.004; treeKind = "pine"; break;
      case "quarantaine": {
        const site = shape.anchors.find(a => a.zone.id === "1N.3");
        const burn = site ? Math.hypot(tx - site.x, tz - site.z) : Infinity;
        if (burn < 70 && !road) return ground("rock", (site ? altitudeOf(site) : 0) + (burn < 46 ? 0 : 3));
        if (burn < 800 + (ridge - 0.5) * 900) { land = "mud"; treeKind = "deadtree"; trees = 0.035; bushes = 0.01; } else { trees = 0.11 * detail * 1.7; bushes = 0.05; }
        break;
      }
      case "désert": land = "sand"; treeKind = "cactus"; trees = 0.006; bushes = 0.012; break;
      case "savane": land = "savanna"; trees = 0.012; bushes = 0.13; break;
      case "marais": {
        const w = Math.abs(fbm(tx / 230, tz / 230, seed + 73, 2) - 0.5);
        if (!road) {
          if (w < 0.035 && dM > 40) return water;
          if (w < 0.07) return r < 0.14 ? tree("tree", "ford", -0.35) : r < 0.42 ? {kind: "reed", height: -0.35, base: -0.35, ground: "ford"} : shallow(0);
        }
        land = "mud"; trees = 0.1; bushes = 0.1; shrub = w < 0.12 ? "reed" : "bush";
        break;
      }
      case "volcan": {
        land = "rock";
        if (rr < 0.075 && !road) return ground("lava", Math.max(0, terrace(relief) - 60));
        if (Math.abs(fbm(tx / 150 + rr * 3, tz / 150, seed + 79, 2) - 0.5) < 0.012 && rr < 0.6) land = "lava";
        treeKind = "palm"; trees = rr > 0.7 ? 0.04 : 0; bushes = rr > 0.55 ? 0.03 : 0;
        break;
      }
      case "méditerranéen": {
        land = "savanna"; treeKind = "tree"; trees = 0.028; bushes = 0.07;
        // Terraces of vines and olive trees around « Les terrasses ».
        const vines = shape.anchors.find(a => a.zone.id === "11.2");
        if (vines && Math.hypot(tx - vines.x, tz - vines.z) < 420) { trees = 0.02; bushes = tz % 4 < 2 ? 0.8 : 0; shrub = "crop"; }
        break;
      }
      case "tropical": case "jungle": land = "jungle"; trees = 0.17 * (0.6 + detail); bushes = 0.1; giants = biome === "jungle" ? 0.06 : 0; break;
      case "mangroves": {
        // A caye carries its place: the lagoon opens around a village, a camp or a lighthouse, never over it.
        const caye = shape.anchors.some(a => a.zone.stamp !== "none" && Math.hypot(tx - a.x, tz - a.z) < a.r + 18 + (detail - 0.5) * 22);
        if (!caye) {
          // The lagoon is not an empty sheet: mangrove clumps and reed beds stand in it, with open passes between them.
          // The water around an inhabited caye stays open for the boats (and for the sonar buoys of the cordon).
          const open = shape.anchors.some(a => a.zone.stamp !== "none" && Math.hypot(tx - a.x, tz - a.z) < a.r + 260);
          if (rr < 0.38 + (detail - 0.5) * 0.3) return open ? shallow(0) : ridge > 0.6 && r < 0.16 ? tree("tree", "ford", -0.35, 5)
            : ridge > 0.52 && r < 0.3 ? {kind: "reed", height: -0.35, base: -0.35, ground: "ford"} : shallow(0);
          if (dM < 46) return r < 0.2 ? tree("tree", "ford", -0.35, 5) : shallow(0);
        }
        land = "sand"; treeKind = "palm"; trees = 0.06; bushes = 0.05;
        break;
      }
      case "métropole": trees = 0.1; bushes = 0.04; if (relief > 300) treeKind = "pine"; break;
      case "commercial": {
        const cell = 84, lx = ((tx % cell) + cell) % cell, lz = ((tz % cell) + cell) % cell, pick = hash2(Math.floor(tx / cell), Math.floor(tz / cell), seed + 83);
        if (dM > 60 && edge > 0 && relief < 3) {
          if (lx < 6 || lz < 6) return ground("road");
          if (pick < 0.4) return lx > 18 && lz > 14 && lx < 66 && lz < 60 ? ground("building", pick < 0.12 ? 12 : 9) : ground("road");
          if (pick < 0.55) return ground("road");
        }
        trees = 0.03; break;
      }
      case "industriel": case "militaire": {
        const cell = 64, lx = ((tx % cell) + cell) % cell, lz = ((tz % cell) + cell) % cell, pick = hash2(Math.floor(tx / cell), Math.floor(tz / cell), seed + 89);
        land = "road";
        if (road) break;
        if (dM > 50 && pick < 0.55 && lx > 10 && lz > 10 && lx < 54 && lz < 50) return pick < 0.12 ? ground("pillar", 18) : ground("building", pick < 0.3 ? 15 : 9);
        if (dM > 50 && pick > 0.9 && r < 0.2) return ground("crate", 1);
        break;
      }
      default: land = "rock"; bushes = 0.02;
    }
    // Zones stand on a terrace at the altitude of their anchor; the ground joins it over about 500 m.
    let reach = Infinity, terraceAt = 0, levelReach = Infinity, levelAt = 0;
    for (const anchor of shape.anchors) {
      const stampKind = anchor.zone.stamp;
      if (stampKind === "none") {
        // ISLES-LOT-AH: a levelled zone of the Bible world (an islet) flattens its ground out to its furthest land place.
        if (bible?.level?.zones.includes(anchor.zone.id)) {
          const beyond = Math.hypot(tx - anchor.x, tz - anchor.z) - (bible.reach[anchor.zone.id] ?? 0);
          if (beyond < levelReach) { levelReach = beyond; levelAt = altitudeOf(anchor); }
        }
        continue;
      }
      const outside = Math.hypot(tx - anchor.x, tz - anchor.z) - (stampKind === "city" ? CITY_REACH : anchor.r);
      if (outside < reach) { reach = outside; terraceAt = altitudeOf(anchor); }
    }
    if (reach < ZONE_BLEND) relief = terraceAt + (relief - terraceAt) * smooth(reach, 0, ZONE_BLEND);
    if (bible?.level && levelReach < bible.level.blendTiles) relief = levelAt + (relief - levelAt) * smooth(levelReach, 0, bible.level.blendTiles);
    // Roads are graded: the ground is cut or filled down to them and joins the slope again over about 120 m.
    if (edge < ROAD_SHOULDER) relief = roadHeight + (relief - roadHeight) * smooth(edge, 1, ROAD_SHOULDER);
    // A track or a trail over snow land is packed snow, not mud: the snowmobile pistes of Frost Isle stay white (glacier 13.3).
    // A track that enters an industrial estate runs on its paved yards. In a town it keeps its own way: the town's streets,
    // pavements and crossings around it stay as the town paints them (the traffic and the walkers of islesTrafficMapV1 read
    // that painting, ISLES-VIE-B).
    if (road && roadSurface === "mud" && !near.ford && zoneStampAt(shape, tx, tz) === "industrial") return ground("road", roadHeight);
    if (verge) return ground((land === "snow" ? verge.surNeige ?? "snow" : land === "sand" ? verge.surSable ?? "sand" : lane <= verge.accotement ? verge.sol : verge.berme ?? land) as IslesTileKindV1, roadHeight);
    if (road) return ground(roadSurface === "mud" && land === "snow" ? "snow" : roadSurface, roadHeight);
    const wall = wallBeyond(shape, tx, tz, terrace(relief));
    if (wall) return wall;
    const built = stamp(shape, tx, tz, land);
    if (built) return built;
    // ISLES-LIEUX-MONDE: the dunes between a beach and a land of trees.
    const edgeInfo = monde ? zoneEdgeAt(shape, tx, tz) : null;
    const dunes = monde?.rivages[trees >= monde.lisieres.foretMin ? "foret" : "ouvert"];
    if (dunes && beach === "sand" && biome !== "lande" && dM >= dunes.plageTuiles && dM < dunes.plageTuiles + dunes.dunesTuiles && relief < dunes.reliefMax && edgeInfo && !edgeInfo.inside) {
      const h = relief < 3 ? 0 : terrace(relief);
      return r < dunes.buissons ? {kind: "bush", height: h, base: h, ground: dunes.sol as IslesTileKindV1} : ground(dunes.sol as IslesTileKindV1, h);
    }
    if (dM < 14 && relief < 3 && biome !== "lande") return ground(beach);
    const height = terrace(relief), lines = reliefOf(shape);
    const top: IslesTileKindV1 = lines.snowLine !== null && height >= Math.max(lines.snowLine, 0) && (lines.snowLine > 0 || biome === "toundra") ? "snow"
      : lines.treeLine > 0 && height >= lines.treeLine ? "rock"
      : (biome === "désert" && height >= lines.peak * 0.5) || (biome === "savane" && height >= 30) ? "rock" : height >= 300 && biome === "méditerranéen" ? "rock" : land;
    // Fields of a farm zone: lanes, hedges and walls between them, then the crop of each field.
    const farmSpot = top === land && land !== "rock" && land !== "snow" ? farmAt(shape, tx, tz) : null;
    if (farmSpot) {
      const spot = islesTerrainParcelAtV1(farmSpot.plan, farmSpot.lx, farmSpot.lz);
      if (spot.kind === "lane") return ground("mud", height);
      if (spot.kind === "boundary") {
        if (spot.boundary === "hedge") return {kind: "bush", height, base: height, ground: top};
        // A fence is posts and rails on open ground (prop `fence`, turned along its line), not a block of wall.
        if (spot.boundary !== "wall") return {...ground(top, height), prop: "fence", facing: spot.alongX ? Math.PI / 2 : 0} as IslesWorldTileV1;
        // A dry-stone wall stays knee-high: where the field below is a terrace lower, the step itself is the boundary
        // and the wall would read as a three-metre rampart from below (ISLES-VIE-B).
        if (!farmProbe && stepsDown(tx, tz, height)) return ground(top, height);
        return {kind: "wall", height: height + 0.9, base: height, ground: top};
      }
      if (spot.kind === "gate") return ground(top, height);
      if (spot.kind === "field" && spot.field) {
        const f = spot.field, rowsAlongX = f.width >= f.depth, row = rowsAlongX ? tz : tx;
        switch (f.crop) {
          case "prairie": case "pâture": return ground("grass", height);
          case "jachère": return ground("savanna", height);
          case "verger": case "olivier": return tx % 4 === 0 && tz % 4 === 0 ? tree("tree", "grass", height, 4.5) : ground("grass", height);
          case "vigne": return row % 3 === 0 ? {kind: "bush", height, base: height, ground: "mud"} : ground("mud", height);
          case "blé": case "avoine": return {kind: "crop", height, base: height, ground: "savanna"};
          default: return row % 2 === 0 ? {kind: "crop", height, base: height, ground: "mud"} : ground("mud", height);
        }
      }
    }
    // The edge of a zone (ISLES-LIEUX-MONDE): a verge, a hedge or a fence, a tree line, by pair of zone and what lies beyond.
    if (monde && edgeInfo && !edgeInfo.inside && edgeInfo.stamp && top !== "snow" && top !== "lava" && !monde.lisieres.ilesSans?.[baseId(shape.id)]) {
      const front = edgeInfo.front ? islesLieuxMondeClasseV1(monde.lisieres, edgeInfo.front) : dM < monde.lisieres.plageTuiles ? "plage" : trees >= monde.lisieres.foretMin ? "foret" : "ouvert";
      const spot = islesLieuxMondeLisiereV1(monde.lisieres, edgeInfo.stamp, front, edgeInfo.beyond, tx, tz, seed);
      if (spot?.arbre) return tree(treeKind === "cactus" || treeKind === "deadtree" ? treeKind : "tree", top, height);
      if (spot) {
        const sol = (spot.sol ?? top) as IslesTileKindV1;
        // A line of hedge or fence runs along the edge: turned along the tangent of the zone.
        return spot.prop ? {...ground(sol, height), prop: spot.prop, facing: edgeInfo.tangent} as IslesWorldTileV1 : ground(sol, height);
      }
    }
    if (biome === "tropical" || biome === "jungle") { if (dM < 90 && r < 0.07) return tree("palm", "sand", height); }
    const wooded = top !== "rock" && top !== "lava" && (top !== "snow" || biome === "toundra");
    // The belt of the altitude chooses the species of the slot; a belt without trees (alpine, heath) gives a shrub or bare ground.
    if (living?.floraBelts && wooded && r < trees + bushes) {
      const belt = islesTerrainStratumMixV1(living.floraBelts, biome, height, lines, 40, hash2(tx + 3, tz - 7, seed + 131));
      const species = beltPick(belt, r < trees, hash2(tz, tx, seed + 137));
      if (r < trees && species) {
        const vary = hash2(tz, tx, seed + 109), kind = species as TreeKind;
        return tree(kind, top, height, vary < giants ? 30 + Math.round(vary / giants * 5) * 3 : Math.round(TREE_HEIGHT[kind] * (0.8 + 0.7 * vary) * 2) / 2);
      }
      const shrubby = shrub === "bush" ? beltPick(belt, false, hash2(tz + 5, tx, seed + 139)) : shrub;
      return shrubby && top !== "snow" ? {kind: shrubby as IslesTileKindV1, height, base: height, ground: top} : ground(top, height);
    }
    if (wooded && r < trees) {
      // Trees differ in height; a few giants of the canopy stand far above the jungle.
      const vary = hash2(tz, tx, seed + 109);
      return tree(treeKind, top, height, vary < giants ? 30 + Math.round(vary / giants * 5) * 3 : Math.round(TREE_HEIGHT[treeKind] * (0.8 + 0.7 * vary) * 2) / 2);
    }
    if (top !== "lava" && top !== "snow" && r < trees + bushes) return {kind: shrub, height, base: height, ground: top};
    return ground(top, height);
  }

  // Bounded zone cache: the last zone used is checked first.
  const KIND_LIST: IslesTileKindV1[] = ["water", "ford", "sand", "grass", "jungle", "mud", "road", "bush", "crate", "rock", "tree", "wall", "roof", "pillar", "ruin",
    "snow", "lava", "savanna", "pine", "palm", "building", "rail", "cactus", "deadtree", "reed", "crop"];
  const KIND_INDEX = new Map(KIND_LIST.map((kind, i) => [kind, i]));
  interface Chunk { kinds: Uint8Array; grounds: Uint8Array; heights: Float32Array; bases: Float32Array; props: Uint8Array; marks: Uint8Array; facings: Uint8Array }
  const TAU = Math.PI * 2;
  const cache = new Map<number, Chunk>();
  let lastKey = -1, lastChunk: Chunk | null = null;
  const recentKeys = new Int32Array(16).fill(-1), recentChunks: (Chunk | null)[] = Array(16).fill(null);
  const zonesX = Math.ceil(width / ZONE);
  const chunkAt = (tx: number, tz: number): Chunk => {
    const key = Math.floor(tz / ZONE) * zonesX + Math.floor(tx / ZONE);
    if (key === lastKey && lastChunk) return lastChunk;
    // People and animals of a city sit in a few zones and are read in turn: a small direct-mapped table answers
    // them without reordering the bounded cache. A zone is deterministic, so a kept copy is always the right one.
    const slot = key & 15;
    if (recentKeys[slot] === key) { lastKey = key; lastChunk = recentChunks[slot]; return lastChunk!; }
    let chunk = cache.get(key);
    if (chunk) { cache.delete(key); cache.set(key, chunk); } else {
      chunk = {kinds: new Uint8Array(ZONE * ZONE), grounds: new Uint8Array(ZONE * ZONE), heights: new Float32Array(ZONE * ZONE), bases: new Float32Array(ZONE * ZONE),
        props: new Uint8Array(ZONE * ZONE), marks: new Uint8Array(ZONE * ZONE), facings: new Uint8Array(ZONE * ZONE)};
      const x0 = Math.floor(tx / ZONE) * ZONE, z0 = Math.floor(tz / ZONE) * ZONE;
      for (let z = 0; z < ZONE; z++) for (let x = 0; x < ZONE; x++) {
        const t = computeTile(x0 + x, z0 + z), i = z * ZONE + x;
        chunk.kinds[i] = KIND_INDEX.get(t.kind)!; chunk.grounds[i] = KIND_INDEX.get(t.ground)!; chunk.heights[i] = t.height; chunk.bases[i] = t.base;
        chunk.props[i] = islesPropIndexV1(t.prop ?? null); chunk.marks[i] = t.mark ?? 0;
        // A turn given by the tile itself (furniture of an inside), kept in 255 steps; 0 when the scene turns the prop.
        const facing = (t as {facing?: number}).facing;
        if (typeof facing === "number") chunk.facings[i] = 1 + Math.round((((facing % TAU) + TAU) % TAU) / TAU * 254);
      }
      cache.set(key, chunk);
      if (cache.size > cacheZones) cache.delete(cache.keys().next().value as number);
    }
    lastKey = key; lastChunk = chunk; recentKeys[slot] = key; recentChunks[slot] = chunk;
    return chunk;
  };
  const sample = (tx: number, tz: number): IslesWorldTileV1 => {
    if (tx < 0 || tz < 0 || tx >= width || tz >= depth) return water;
    const chunk = chunkAt(tx, tz), i = (tz % ZONE) * ZONE + (tx % ZONE);
    const tileOut: IslesWorldTileV1 & {prop?: IslesPropKindV1; mark?: IslesTileMarkV1} = {kind: KIND_LIST[chunk.kinds[i]], height: chunk.heights[i], base: chunk.bases[i], ground: KIND_LIST[chunk.grounds[i]]};
    if (chunk.props[i]) tileOut.prop = ISLES_STORED_PROP_KINDS_V1[chunk.props[i] - 1] as IslesPropKindV1;
    if (chunk.facings[i]) (tileOut as {facing?: number}).facing = (chunk.facings[i] - 1) / 254 * TAU;
    if (chunk.marks[i]) tileOut.mark = chunk.marks[i] as IslesTileMarkV1;
    return tileOut;
  };

  const sampleKind = (tx: number, tz: number): IslesTileKindV1 =>
    tx < 0 || tz < 0 || tx >= width || tz >= depth ? water.kind : KIND_LIST[chunkAt(tx, tz).kinds[(tz % ZONE) * ZONE + (tx % ZONE)]];
  const sampleHeight = (tx: number, tz: number): number =>
    tx < 0 || tz < 0 || tx >= width || tz >= depth ? water.height : chunkAt(tx, tz).heights[(tz % ZONE) * ZONE + (tx % ZONE)];

  const markers: Record<string, [number, number][]> = {};
  const sites: IslesArchipelagoWorldV1["sites"] = [];
  for (const shape of shapes) for (const anchor of shape.anchors) {
    const tx = Math.round(anchor.x), tz = Math.round(anchor.z);
    markers["site:" + anchor.zone.id] = [[tx, tz]];
    sites.push({id: anchor.zone.id, label: anchor.zone.name, x: (tx + 0.5) * tile, z: (tz + 0.5) * tile, island: shape.name, stamp: anchor.zone.stamp});
  }
  markers.spawn = markers["site:9.1"] ?? [[Math.round(width / 2), Math.round(depth / 2)]];
  const map: IslesMapV1 = {id: "isles-archipelago-v1", name: "Archipel des Îles", width, depth, tileMeters: tile, kinds: [], heights: new Float32Array(0), markers, sample, sampleKind, sampleHeight};

  const siteAnchors = new Map(shapes.flatMap(shape => shape.anchors.map(anchor => [anchor.zone.id, anchor] as const)));
  return {
    map, sites, linePaths,
    siteAltitude: id => { const anchor = siteAnchors.get(id); return anchor ? altitudeOf(anchor) : 0; },
    tileAt: computeTile,
    cachedZones: () => cache.size,
    columns: columnsOf,
    roads: () => roads.map(road => {
      const dx = (road.b.x - road.a.x) / road.len, dz = (road.b.z - road.a.z) / road.len, steps = Math.max(1, Math.ceil(road.len / 4));
      const points = Array.from({length: steps + 1}, (_, k) => { const t = k / steps, bend = bendOf(road, t);
        return [road.a.x + dx * road.len * t + dz * bend, road.a.z + dz * road.len * t - dx * bend] as [number, number]; });
      return {type: road.type, half: road.half, from: road.a.zone, to: road.b.zone, points};
    }),
    surfaceDepth, underground,
    placeAt(x, z) {
      if (underground && z / tile >= surfaceDepth) {
        const at = islesUndergroundAtV1(underground, Math.floor(x / tile), Math.floor(z / tile));
        if (!at) return null;
        const island = source.islands.find(item => item.id === at.place.island) ?? source.islets.find(item => item.id === at.place.island);
        const zone = [...(island?.zones ?? [])].find(item => item.id === at.place.zone);
        return {islandId: at.place.island, island: island?.name ?? at.place.island, biome: islesUndergroundBiomeLabelV1(at.place), zone: at.place.zone + " " + (zone?.name ?? at.place.label), underground: at.place.id};
      }
      const own = owner(x / tile, z / tile);
      if (!own) return null;
      let zone: string | null = null, best = Infinity;
      for (const anchor of own.shape.anchors) {
        const d = Math.hypot(x / tile - anchor.x, z / tile - anchor.z);
        if (d < best) { best = d; zone = anchor.zone.id + " " + anchor.zone.name; }
      }
      const island = source.islands.find(item => item.id === baseId(own.shape.id));
      return {islandId: baseId(own.shape.id), island: own.shape.name, biome: island?.biome ?? own.shape.biome, zone};
    },
  };
}
