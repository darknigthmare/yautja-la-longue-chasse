/**
 * The Isles · Bible world, zones: the hand-written content of every zone the generator still draws from a generic
 * template, of the six sub-zones the Bible left empty, of the islets, and the detailed plans of Solana, Highland Isle
 * and the new island of Nihon. Data: app/game/data/islesBibleWorldV1.json and islesBibleWorldNihonV1.json.
 * Design: docs/campagne/ISLES_ARCHIPEL_ZONES_20261128.md (sections 3 to 18), owner's answers 35, 42, 44 and 45.
 *
 * A zone holds `places`: each one is a footprint (a turned rectangle, in metres from the anchor of its zone, x east and
 * z south) drawn by a `shape`. Everything here is pure and deterministic: the same data and seed give the same tiles.
 * The module reads islesArchipelagoV1.json without changing it; the generator can call `islesBibleWorldZoneTileV1`
 * exactly as it calls `islesFeatureTileV1` (heights are relative to the terrace of the zone).
 */
import type {IslesTileKindV1} from "./islesMapV1";
import type {IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";
import type {IslesArchipelagoBibleV1, IslesArchipelagoSourceV1, IslesArchipelagoZoneV1} from "./islesArchipelagoGenV1";

type Point = [number, number];

/** How a place is drawn. See `shapes` in the data for the meaning of each one. */
export type IslesBibleShapeV1 = "block" | "mast" | "wheel" | "ruin" | "court" | "pad" | "pool" | "deep" | "grove" | "field" | "deck"
  | "rows" | "mound" | "stack" | "scatter" | "terrace" | "marker" | "hull";

/** How the shape `hull` draws a moored boat (ISLES-LOT-AH), `rules.hull` of islesBibleWorldV1.json. Lengths are measured from
 * the stern (the −u end of the footprint) as shares of the length; the bow is the +u end. */
export interface IslesBibleHullRulesV1 {
  /** Height in metres of the gunwale (the sheer side of the hull) and of the deck inside it. */
  freeboard: number; deck: number;
  /** Tile kind of the gunwale: it gives the hull its sheer faces and its tint. */
  side: IslesTileKindV1;
  /** Curve of the bow (ISLES-LOT-AN): the half beam at the share `s` of the bow (0 where it starts, 1 at the stem) is
   * 1 − s^`bowCurve`. 1 or absent: the straight taper the hull always had (a triangle, in steps of equal length); above 1 the
   * hull keeps its beam longer and closes in a rounded stem. */
  bowCurve?: number;
  /** Share of the length over which the hull narrows to its stem. */
  bowShare: number;
  /** The wheelhouse: from and to (shares of the length from the stern), and its height in metres. */
  cabinFrom: number; cabinTo: number; cabinHeight: number;
  /** Width in metres of the gap left in the gunwale amidships, on the +v side: where one comes aboard. */
  gangwayMeters: number;
  /** A place `hull` marked `wreck` (ISLES-LOT-AJ); `ISLES_BIBLE_WRECK_DEFAULT_V1` when absent. */
  wreck?: IslesBibleWreckRulesV1;
}

/** How the shape `hull` draws a wreck (ISLES-LOT-AJ), `rules.hull.wreck` of islesBibleWorldV1.json: the hull is broken in two
 * between `breakFrom` and `breakTo` (shares of the length from the stern), its two halves `shiftMeters` apart across, the bow
 * half sunk to `bowFreeboard` metres with its deck gone (the sea shows inside). The stern half stands `sternFreeboard` metres
 * out of the water around what is left of its deck (`deckHeight`), with a stub of wheelhouse at the height `h` of the place.
 * `side`: tile kind of what is left of the hull. */
export interface IslesBibleWreckRulesV1 {
  breakFrom: number; breakTo: number; shiftMeters: number; bowFreeboard: number; sternFreeboard: number; deckHeight: number; side: IslesTileKindV1;
}

/** How the shape `mound` draws a butte that reads on the rock around it (ISLES-LOT-AJ), `rules.mound` of islesBibleWorldV1.json:
 * half-angle in degrees of the ramp left in its flank (`ramp` of the place), and the floor of a crater as a share of `h`. */
export interface IslesBibleMoundRulesV1 { rampHalfDegrees: number; craterFloorShare: number }

/** How the option `stair` of a place draws a flight of landings one climbs (ISLES-LOT-AL), `rules.stair` of islesBibleWorldV1.json:
 * `riseMeters` is the height between two landings (it must stay within what the hunter climbs in one go, `climbMaxHeight` of
 * islesTuningV1.json), `kind` the tile kind of a landing (a kind the hunter climbs). */
export interface IslesBibleStairRulesV1 {
  riseMeters: number; kind: IslesTileKindV1;
  /** What a flight is made of (ISLES-LOT-AN), by name: see `IslesBibleStairLookV1`. Absent: every landing is a plain `kind`. */
  looks?: Record<string, IslesBibleStairLookV1>;
  /** Name of the look of `looks` a flight takes by the shape of its place, when the place names none (`stairLook`). */
  byShape?: Partial<Record<IslesBibleShapeV1, string>>;
}

/** The look of a flight of landings (ISLES-LOT-AN), one entry of `rules.stair.looks`: so that a flight says what it is (a metal
 * catwalk on a derrick, stone steps on a monument) with what the engine already draws. `kind`: tile kind of a landing (a kind
 * the hunter climbs); `prop`: a prop of the scene drawn on each landing, turned along the side of the ring it is on (`fence`:
 * a guard rail; a prop never blocks a tile); `label`: what it is, for the documents (French). */
export interface IslesBibleStairLookV1 { kind: IslesTileKindV1; prop?: string; label?: string }

/** One place of a zone. */
export interface IslesBiblePlaceV1 {
  id: string; name: string;
  /** Sub-zone of the Bible the place belongs to. */
  sub?: string;
  shape: IslesBibleShapeV1;
  /** Centre, metres from the anchor of the zone: [east, south]. */
  at: Point;
  /** Footprint in metres: [along the angle, across]. */
  size: Point;
  /** Height in metres of what the shape builds (walls, tower, mound, deck). */
  h?: number;
  /** Degrees, 0 = east, 90 = south (the convention of the generator). */
  angle?: number;
  /** Ground inside or under the shape. */
  ground?: IslesTileKindV1;
  /** Tree kind of a grove, and the flora form it should be drawn with (islesBibleWorldLifeV1). */
  tree?: IslesTileKindV1; flora?: string;
  /** Share of the tiles a grove or a scatter fills (0 to 1). */
  density?: number;
  /** Rows: size of one small building and width of the lane between two, metres. */
  cell?: Point; lane?: number;
  /** Terraces: depth of one terrace in metres and height of its step. */
  band?: number; step?: number;
  /** Built over the sea (a pontoon, a wreck, a reef): it must only stay near the shore. */
  sea?: boolean;
  /** Shape `hull` (ISLES-LOT-AJ): a wreck, drawn by `rules.hull.wreck`; `h` is then the height of its wheelhouse stub, not a mast. */
  wreck?: boolean;
  /** Shape `mound` (ISLES-LOT-AJ), all optional; without any of them the butte is the plain dome it always was.
   * `stone`: tile kind of the butte (rock, or snow on snow, when absent); `crown`: tile kind of its summit.
   * `plateau`: share of the radius (0 to 1) that is the flat summit at `h` metres; the flank falls from there to the foot.
   * `tiers`: the flank falls in that many sheer steps instead of a slope (1: a mesa with one cliff of `h` metres).
   * `crater`: share of the radius, inside the plateau, sunk to `rules.mound.craterFloorShare` of `h` (a vent).
   * `ramp`: direction in degrees (0 = along the footprint, toward +u) of a ramp left in the flank: an even slope one climbs. */
  stone?: IslesTileKindV1; crown?: IslesTileKindV1; plateau?: number; tiers?: number; crater?: number; ramp?: number;
  /** Any shape with a height (ISLES-LOT-AL): a flight of landings that winds down around the core of the place, so that its top
   * is reached by climbing. `stair` is the side the flight starts from, at the top, in degrees (0 = +u, 90 = +v, 180, 270); from
   * there each tile of the ring is one landing lower, clockwise, down to the foot. The core is the shaft of a `mast`, of a
   * `wheel` (its top nacelle) or of a `stack`; for any other shape the flight is cut in the outer ring of the footprint.
   * `rise`: metres between two landings of this place, `rules.stair.riseMeters` when absent. */
  stair?: number; rise?: number;
  /** Name of the look of the flight (ISLES-LOT-AN), an entry of `rules.stair.looks`; `rules.stair.byShape` when absent, and the
   * plain `rules.stair.kind` when neither names one. */
  stairLook?: string;
  /** Already drawn by the named place of the zone: a point of interest only, no tile. With `stair` and `h` (ISLES-LOT-AN) it
   * lays the landings of a flight, and nothing else, in the outer ring of its footprint: the way up a structure the generator
   * built (the footprint is then that structure plus one tile all around). */
  existing?: boolean;
  /** Light it shows at night (islesBibleWorldInfraV1, `lights.kinds`). */
  light?: string;
  /** What the hunter does there, and who is there (player-facing French). */
  play?: string; who?: string;
  /** Interaction offered by the place: lair, altar fragment, viewpoint, sabotage, cache, entrance, exchange. */
  point?: string;
}

/** People table of a zone, in the format of `people.islands.*.zones` of islesLivingWorldV1.json. */
export interface IslesBiblePeopleV1 { day?: Record<string, number>; night?: Record<string, number>; perCell?: number; replace?: boolean }

/** One zone of the Bible world. */
export interface IslesBibleZoneV1 {
  island: string;
  /** Name and anchor (plan kilometres) of a zone the archipelago data does not hold yet (islets, Nihon). */
  name?: string; at?: Point;
  /** `generic`: replaces a template; `empty`: one of the six empty sub-zones; `plan`: detailed plan; `islet`. */
  role: "generic" | "empty" | "plan" | "islet";
  summary: string;
  /** Remark for the integrator (an anchor to move, a template to drop). */
  note?: string;
  places: IslesBiblePlaceV1[];
  people?: IslesBiblePeopleV1;
  /** Props of the zone, kinds of `props` in islesLivingWorldV1.json or free labels. */
  props?: string[];
}

/** Island-level sheet of a detailed plan. */
export interface IslesBiblePlanV1 {
  landmark: string; lair: string; viewpoint: string; apex: string; faction: string;
  /** Paths between two places of the island: [from place, to place, road type]. */
  paths: [string, string, string][];
  /** Proposal for the mission of the island (written by the mission agents). */
  mission: {title: string; steps: string[]};
}

/** The whole file islesBibleWorldV1.json (the Nihon file carries the same `zones` and `plans` keys). */
export interface IslesBibleWorldV1 {
  version: number;
  rules: {seaReachMeters: number; shoreMarginMeters: number; gapMeters: number; maxOffsetMeters: number; gateMeters: number;
    ruinGapShare: number; mastPadMeters: number; stackBaseMeters: number; stackShaftMeters: number; deckHeight: number;
    /** Shape `hull` (ISLES-LOT-AH); `ISLES_BIBLE_HULL_DEFAULT_V1` when absent. */
    hull?: IslesBibleHullRulesV1;
    /** Metres over which the levelled ground of an islet joins its natural relief (ISLES-LOT-AH); 0 or absent: no levelling. */
    isletBlendMeters?: number;
    /** Shape `mound` with a plateau, tiers, a crater or a ramp (ISLES-LOT-AJ); `ISLES_BIBLE_MOUND_DEFAULT_V1` when absent. */
    mound?: IslesBibleMoundRulesV1;
    /** Option `stair` of a place (ISLES-LOT-AL); `ISLES_BIBLE_STAIR_DEFAULT_V1` when absent. */
    stair?: IslesBibleStairRulesV1};
  shapes: Record<string, {label: string}>;
  zones: Record<string, IslesBibleZoneV1>;
  plans: Record<string, IslesBiblePlanV1>;
}

/** The Nihon file: the island in the format of islesArchipelagoV1.json, its living sheet, its zones and its plan. */
export interface IslesBibleNihonV1 {
  island: IslesArchipelagoSourceV1["islands"][number] & {planLabel: string};
  links: [string, string, string][];
  living: {relief: {peak: number; name: string; snowLine: number | null; treeLine: number; forms: string};
    island: {roads: string[]; transports: string[]; buildings: string[]; props: string[]; fauna: string[]; flora: string[]; weatherNote: string}};
  zones: Record<string, IslesBibleZoneV1>;
  plans: Record<string, IslesBiblePlanV1>;
}

const SHAPES: readonly IslesBibleShapeV1[] = ["block", "mast", "wheel", "ruin", "court", "pad", "pool", "deep", "grove", "field", "deck",
  "rows", "mound", "stack", "scatter", "terrace", "marker", "hull"];
/** Values of a wreck when the data gives none (those of islesBibleWorldV1.json `rules.hull.wreck`). */
export const ISLES_BIBLE_WRECK_DEFAULT_V1: IslesBibleWreckRulesV1 = {breakFrom: 0.56, breakTo: 0.67, shiftMeters: 2, bowFreeboard: 0.5, sternFreeboard: 1.5, deckHeight: 1, side: "ruin"};
/** Values of the shape `hull` when the data gives none (those of islesBibleWorldV1.json `rules.hull`). The gunwale is a `wall`
 * since ISLES-LOT-AJ: sheer faces without the row of windows of a `building`. */
export const ISLES_BIBLE_HULL_DEFAULT_V1: IslesBibleHullRulesV1 = {freeboard: 2.5, deck: 1.5, side: "wall", bowShare: 0.3, bowCurve: 2, cabinFrom: 0.08, cabinTo: 0.32,
  cabinHeight: 6, gangwayMeters: 2, wreck: ISLES_BIBLE_WRECK_DEFAULT_V1};
/** Values of a drawn butte when the data gives none (those of islesBibleWorldV1.json `rules.mound`). */
export const ISLES_BIBLE_MOUND_DEFAULT_V1: IslesBibleMoundRulesV1 = {rampHalfDegrees: 25, craterFloorShare: 0.4};
/** Values of a flight of landings when the data gives none (those of islesBibleWorldV1.json `rules.stair`). */
export const ISLES_BIBLE_STAIR_DEFAULT_V1: IslesBibleStairRulesV1 = {riseMeters: 6, kind: "wall"};
/** Curve of the bow of a hull whose rules (`rules.hull`) carry no `bowCurve`: the straight taper of ISLES-LOT-AH. */
export const ISLES_BIBLE_HULL_BOW_CURVE_DEFAULT_V1 = 1;
const TREES: readonly string[] = ["tree", "pine", "palm", "cactus", "deadtree"];
const TREE_HEIGHT: Record<string, number> = {tree: 7, pine: 9, palm: 6, cactus: 4, deadtree: 7};

function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const mod = (a: number, n: number) => ((a % n) + n) % n;
const flat = (kind: IslesTileKindV1, height = 0): IslesWorldTileV1 => ({kind, height, base: height, ground: kind});

/** Signed distance to a polygon, positive inside (same unit as the points). */
export function islesBiblePolygonDistanceV1(x: number, z: number, polygon: Point[]): number {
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

/** A land of the archipelago data: a polygon or a disc, in metres. */
export interface IslesBibleLandV1 { island: string; polygon?: Point[]; center?: Point; radius?: number }

/** Every land of the data, in metres: outlines and parts of the islands, cays of the chain, islets. */
export function islesBibleLandsV1(source: IslesArchipelagoSourceV1): IslesBibleLandV1[] {
  const m = source.scale * 1000, toM = (p: Point): Point => [p[0] * m, p[1] * m], lands: IslesBibleLandV1[] = [];
  for (const island of source.islands) for (const outline of [island.outline, ...(island.parts ?? [])]) lands.push({island: island.id, polygon: outline.map(toM)});
  for (const cay of source.chain.islets) lands.push({island: source.chain.id, center: toM(cay.center), radius: cay.radiusKm * m});
  for (const islet of source.islets) lands.push({island: islet.id, center: toM(islet.center), radius: islet.radiusKm * m});
  return lands;
}

/** Signed distance in metres from a point to the lands of an island (positive inside); −Infinity for an unknown island. */
export function islesBibleLandDistanceV1(lands: IslesBibleLandV1[], island: string, x: number, z: number): number {
  let best = -Infinity;
  for (const land of lands) {
    if (land.island !== island) continue;
    const d = land.polygon ? islesBiblePolygonDistanceV1(x, z, land.polygon) : (land.radius ?? 0) - Math.hypot(x - land.center![0], z - land.center![1]);
    if (d > best) best = d;
  }
  return best;
}

/** Zones of the archipelago data by id, with the id of their island. */
function sourceZones(source: IslesArchipelagoSourceV1): Map<string, {zone: IslesArchipelagoZoneV1; island: string}> {
  const map = new Map<string, {zone: IslesArchipelagoZoneV1; island: string}>();
  for (const island of source.islands) for (const zone of island.zones) map.set(zone.id, {zone, island: island.id});
  for (const zone of source.chain.zones) map.set(zone.id, {zone, island: source.chain.id});
  for (const islet of source.islets) for (const zone of islet.zones ?? []) map.set(zone.id, {zone, island: islet.id});
  return map;
}

/** Anchor of a zone in metres: the one of the archipelago data, or the `at` the Bible world gives to a new zone. */
export function islesBibleAnchorV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">, zoneId: string): {x: number; z: number; island: string} | null {
  const m = source.scale * 1000, known = sourceZones(source).get(zoneId), own = world.zones[zoneId];
  if (known) return {x: known.zone.at[0] * m, z: known.zone.at[1] * m, island: known.island};
  return own?.at ? {x: own.at[0] * m, z: own.at[1] * m, island: own.island} : null;
}

/** The four corners of a place in metres, from the anchor of its zone. */
export function islesBibleFootprintV1(place: IslesBiblePlaceV1, anchor: {x: number; z: number}): Point[] {
  const a = (place.angle ?? 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), hx = place.size[0] / 2, hz = place.size[1] / 2;
  const cx = anchor.x + place.at[0], cz = anchor.z + place.at[1];
  return ([[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]] as Point[]).map(([u, v]) => [cx + u * cos - v * sin, cz + u * sin + v * cos]);
}

/** Gap in metres between two convex footprints (separating axes): negative when they overlap. */
export function islesBibleFootprintGapV1(a: Point[], b: Point[]): number {
  let best = -Infinity;
  for (const poly of [a, b]) for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i], [x1, z1] = poly[(i + 1) % poly.length], len = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / len, nz = -(x1 - x0) / len;
    let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
    for (const [x, z] of a) { const p = x * nx + z * nz; minA = Math.min(minA, p); maxA = Math.max(maxA, p); }
    for (const [x, z] of b) { const p = x * nx + z * nz; minB = Math.min(minB, p); maxB = Math.max(maxB, p); }
    best = Math.max(best, Math.max(minB - maxA, minA - maxB));
  }
  return best;
}

/** Height in metres of the landing of the flight `stair` of a place at local metres (u, v), or null where the place has no
 * landing (ISLES-LOT-AL). The flight is a ring one tile wide around the core of the place (see `stair` of `IslesBiblePlaceV1`):
 * its first landing, on the side `stair`, is one `rise` under the top `h`; each next tile of the ring, clockwise, is one `rise`
 * lower, until the foot of the place (the base of a `stack`, the ground otherwise). Two landings in a row are side by side. */
export function islesBibleStairTopV1(place: IslesBiblePlaceV1, u: number, v: number, rules: IslesBibleWorldV1["rules"], tileMeters = 2): number | null {
  const S = rules.stair ?? ISLES_BIBLE_STAIR_DEFAULT_V1, T = tileMeters, h = place.h ?? 0, rise = place.rise ?? S.riseMeters;
  if (place.stair === undefined || !(h > 0) || !(rise > 0)) return null;
  const shaft = place.shape === "mast" || place.shape === "wheel" ? T : place.shape === "stack" ? rules.stackShaftMeters / 2 : -1;
  // The top nacelle of a wheel is one tile wide along u, on the +u side of the hub: the ring is drawn around that column.
  const wheel = place.shape === "wheel", cu = wheel ? T / 2 : shaft >= 0 ? shaft : Math.max(0, place.size[0] / 2 - T), cv = shaft >= 0 ? shaft : Math.max(0, place.size[1] / 2 - T);
  // The ring in tiles: `a` along u, `b` along v, its tile (i, j) counted from the corner −u, −v.
  const a = Math.max(1, Math.round(2 * (cu + T) / T)), b = Math.max(1, Math.round(2 * (cv + T) / T));
  // In the outer ring of a footprint, a footprint that is not a whole number of tiles keeps its last row in the ring.
  const last = (index: number, count: number) => shaft < 0 ? Math.min(count - 1, index) : index;
  const i = last(Math.floor((u - (wheel ? T / 2 : 0) + cu + T) / T), a), j = last(Math.floor((v + cv + T) / T), b);
  if (i < 0 || j < 0 || i >= a || j >= b || (i > 0 && j > 0 && i < a - 1 && j < b - 1)) return null;
  const n = a === 1 || b === 1 ? a * b : 2 * (a - 1) + 2 * (b - 1);
  const along = (x: number, z: number) => b === 1 ? x : a === 1 ? z : z === 0 ? x : x === a - 1 ? a - 1 + z : z === b - 1 ? a - 1 + b - 1 + (a - 1 - x) : 2 * (a - 1) + (b - 1) + (b - 1 - z);
  const side = mod(Math.round(place.stair / 90), 4);
  const start = side === 0 ? along(a - 1, b >> 1) : side === 1 ? along(a >> 1, b - 1) : side === 2 ? along(0, (b - 1) >> 1) : along((a - 1) >> 1, 0);
  const foot = place.shape === "stack" ? Math.min(h, 12) : 0, top = Math.round((h - (mod(along(i, j) - start, n) + 1) * rise) * 2) / 2;
  return top > foot ? top : null;
}

/** The look of the flight of a place (ISLES-LOT-AN): the one it names (`stairLook`), else the one of its shape
 * (`rules.stair.byShape`), else a plain landing of `rules.stair.kind`. An unknown name gives the plain landing too. */
export function islesBibleStairLookV1(place: Pick<IslesBiblePlaceV1, "shape" | "stairLook">, rules: IslesBibleWorldV1["rules"]): IslesBibleStairLookV1 {
  const S = rules.stair ?? ISLES_BIBLE_STAIR_DEFAULT_V1, name = place.stairLook ?? S.byShape?.[place.shape];
  return (name !== undefined ? S.looks?.[name] : undefined) ?? {kind: S.kind};
}

/** The tile of a landing at `top` metres (ISLES-LOT-AN): the kind of the look, and its prop turned along the side of the ring
 * the landing is on (the side is read from the centre of the footprint; the angle of the place is added). */
function stairTile(place: IslesBiblePlaceV1, u: number, v: number, top: number, rules: IslesBibleWorldV1["rules"]): IslesWorldTileV1 {
  const look = islesBibleStairLookV1(place, rules), tile = flat(look.kind, top);
  if (!look.prop) return tile;
  const facing = (Math.abs(u) * place.size[1] >= Math.abs(v) * place.size[0] ? 0 : Math.PI / 2) + (place.angle ?? 0) * Math.PI / 180;
  return {...tile, prop: look.prop, facing} as IslesWorldTileV1;
}

/** Half beam of a hull at the share `t` of its length, as a share of its full half beam (ISLES-LOT-AN): 1 aft of the bow, then
 * the taper of `rules.hull.bowCurve` down to 0 at the stem. Without a curve it is the straight taper of ISLES-LOT-AH. */
function hullBeam(H: IslesBibleHullRulesV1, t: number): number {
  if (t <= 1 - H.bowShare) return 1;
  const curve = H.bowCurve ?? ISLES_BIBLE_HULL_BOW_CURVE_DEFAULT_V1;
  return curve === 1 ? (1 - t) / H.bowShare : 1 - Math.min(1, Math.max(0, (t - (1 - H.bowShare)) / H.bowShare)) ** curve;
}

/** Tile of one place at local metres (u along its angle, v across, from its centre), or null outside its footprint. */
export function islesBiblePlaceTileV1(place: IslesBiblePlaceV1, u: number, v: number, seed: number, rules: IslesBibleWorldV1["rules"], tileMeters = 2): IslesWorldTileV1 | null {
  const hx = place.size[0] / 2, hz = place.size[1] / 2;
  if (Math.abs(u) > hx || Math.abs(v) > hz) return null;
  if (place.existing || place.shape === "marker") {
    // ISLES-LOT-AN: a place the generator already drew lays only the landings of its flight, when it has one.
    const step = place.existing && place.stair !== undefined ? islesBibleStairTopV1(place, u, v, rules, tileMeters) : null;
    return step === null ? null : stairTile(place, u, v, step, rules);
  }
  const T = tileMeters, h = place.h ?? 0, ground = place.ground ?? "grass";
  // Tile indices from the north-west corner of the footprint, and the edge test in tiles.
  const iu = Math.floor((u + hx) / T), iv = Math.floor((v + hz) / T), nu = Math.max(1, Math.round(place.size[0] / T)), nv = Math.max(1, Math.round(place.size[1] / T));
  const edge = iu <= 0 || iv <= 0 || iu >= nu - 1 || iv >= nv - 1, r = hash(iu, iv, seed);
  // A flight of landings (ISLES-LOT-AL) wins over the shape: it is how one climbs it.
  const landing = place.stair === undefined ? null : islesBibleStairTopV1(place, u, v, rules, T);
  if (landing !== null) return stairTile(place, u, v, landing, rules);
  switch (place.shape) {
    case "block": return flat("building", h);
    case "wheel": {
      // A stopped Ferris wheel in the plane of `u` (ISLES-BIBLE-SUITE-2): the columns of its upper nacelles, every 30° from one
      // side to the top and down the other (hub at `h` − radius, radius = size[0] / 2 − 4), on a paved pad. The rim and the
      // spokes are drawn as decor (islesBibleSuiteSetsV1); in a world of columns the lower nacelles are under the upper ones.
      const radius = place.size[0] / 2 - 4, hub = h - radius;
      if (Math.abs(v) <= T / 2) for (let a = 0; a <= 180; a += 30) {
        const nu = radius * Math.cos(a * Math.PI / 180);
        if (Math.abs(u - nu) <= T / 2) return flat("pillar", Math.round((hub + radius * Math.sin(a * Math.PI / 180)) * 2) / 2);
      }
      return flat(ground === "grass" ? "road" : ground);
    }
    case "mast": return Math.hypot(u, v) < T ? flat("pillar", h) : Math.hypot(u, v) < rules.mastPadMeters ? flat(ground === "grass" ? "road" : ground) : flat(ground);
    case "ruin":
      if (!edge) return flat(ground);
      return iv >= nv - 1 && Math.abs(u) < rules.gateMeters / 2 ? flat(ground) : hash(iu >> 1, iv >> 1, seed) < rules.ruinGapShare ? flat(ground) : flat("ruin", h);
    case "court":
      if (!edge) return flat(ground === "grass" ? "mud" : ground);
      return iv >= nv - 1 && Math.abs(u) < rules.gateMeters / 2 ? flat("mud") : flat("wall", h);
    case "pad": return ground === "bush" || ground === "reed" || ground === "crop"
      ? {kind: ground, height: h, base: h, ground: ground === "bush" ? "grass" : "mud"} : flat(ground, h);
    case "pool": return {kind: "ford", height: -0.35, base: -0.35, ground: "ford"};
    case "deep": return {kind: "water", height: -1.2, base: -1.2, ground: "water"};
    case "grove": {
      const kind = (place.tree ?? "tree") as IslesTileKindV1;
      if (r >= (place.density ?? 0.3) || (mod(iu, 2) === 1 && mod(iv, 2) === 1)) return flat(ground);
      return {kind, height: TREE_HEIGHT[kind] ?? 7, base: 0, ground};
    }
    case "field": return mod(iv, 3) === 0 ? flat("mud") : {kind: "crop", height: 0, base: 0, ground: "mud"};
    // A deck keeps its paved tint unless the place names another ground (ISLES-LOT-AH: the dark planks of a floating pontoon).
    case "deck": return flat(place.ground ?? "road", h || rules.deckHeight);
    case "hull": {
      // A moored boat (ISLES-LOT-AH): a hull that narrows to its stem at the +u end, a sheer gunwale around a deck, a wheelhouse
      // aft and, when the place has a height, a mast of `h` metres amidships. One gap in the gunwale lets one come aboard.
      const H = rules.hull ?? ISLES_BIBLE_HULL_DEFAULT_V1, t = (u + hx) / place.size[0];
      if (place.wreck) {
        // A wreck (ISLES-LOT-AJ): two halves of a hull apart, the bow one awash, no deck, no mast, a stub of wheelhouse aft.
        const W = H.wreck ?? ISLES_BIBLE_WRECK_DEFAULT_V1, bow = t >= W.breakTo, beam = Math.max(T / 2, hz - W.shiftMeters / 2);
        if (t >= W.breakFrom && !bow) return null;
        const across = Math.abs(v + (bow ? -1 : 1) * W.shiftMeters / 2), wide = beam * hullBeam(H, t);
        if (across > wide) return null;
        if (!bow && t >= H.cabinFrom && t < H.cabinTo && across <= wide - T) return flat(W.side, h || H.freeboard);
        if (across > wide - T || u + hx < T) return flat(W.side, bow ? W.bowFreeboard : W.sternFreeboard);
        return bow ? null : flat(place.ground ?? "road", W.deckHeight);
      }
      const half = hz * hullBeam(H, t), side = Math.abs(v);
      if (side > half) return null;
      if (h > 0 && Math.hypot(u, v) < T) return flat("pillar", h);
      if (t >= H.cabinFrom && t < H.cabinTo && side <= half - T) return flat("building", H.cabinHeight);
      const rim = side > half - T || u + hx < T;
      if (rim && !(v > 0 && Math.abs(u) < H.gangwayMeters / 2 && t <= 1 - H.bowShare)) return flat(H.side, H.freeboard);
      return flat(place.ground ?? "road", H.deck);
    }
    case "rows": {
      const [cw, cd] = place.cell ?? [10, 8], lane = place.lane ?? 6;
      const pu = mod(u + hx, cw + lane), pv = mod(v + hz, cd + lane);
      return pu < cw && pv < cd && u + hx - pu + cw <= place.size[0] && v + hz - pv + cd <= place.size[1] ? flat("building", h) : flat(ground === "grass" ? "road" : ground);
    }
    case "mound": {
      const d = Math.hypot(u / hx, v / hz);
      if (d >= 1) return flat(ground);
      const stone = place.stone ?? (ground === "snow" ? "snow" : "rock"), half = (value: number) => Math.round(value * 2) / 2;
      const drawn = place.plateau !== undefined || place.tiers !== undefined || place.crater !== undefined || place.ramp !== undefined;
      // The plain dome (every butte before ISLES-LOT-AJ): rock in a gentle slope.
      if (!drawn) { const top = half(h * (1 - d * d)); return flat(top >= h && place.crown ? place.crown : stone, top); }
      // A drawn butte: a flat summit, a flank that falls steeply (in sheer tiers when asked), a vent, and one ramp to climb it.
      const M = rules.mound ?? ISLES_BIBLE_MOUND_DEFAULT_V1, plateau = Math.min(0.95, Math.max(0, place.plateau ?? 0)), crater = Math.min(plateau, place.crater ?? 0);
      const s = d <= plateau ? 0 : (d - plateau) / (1 - plateau);
      let top: number;
      if (d < crater) top = h * M.craterFloorShare;
      else if (s <= 0) top = h;
      else {
        const turn = place.ramp === undefined ? 180 : Math.abs(mod(Math.atan2(v / hz, u / hx) * 180 / Math.PI - place.ramp + 180, 360) - 180);
        top = turn <= M.rampHalfDegrees ? h * (1 - s) : place.tiers ? h * Math.floor((1 - s) * place.tiers) / place.tiers : h * (1 - s * s);
      }
      top = half(top);
      return top <= 0 ? flat(ground) : flat(top >= h && d >= crater && place.crown ? place.crown : stone, top);
    }
    case "stack": {
      const d = Math.hypot(u, v);
      if (d < rules.stackShaftMeters / 2) return flat("pillar", h);
      return Math.max(Math.abs(u), Math.abs(v)) < rules.stackBaseMeters / 2 ? flat("building", Math.min(h, 12)) : flat("road");
    }
    case "scatter": return r < (place.density ?? 0.15) && mod(iu + iv, 2) === 0 ? flat("crate", h || 1.5) : flat(ground);
    case "terrace": {
      const band = place.band ?? 12, step = place.step ?? 1.5, level = Math.floor((v + hz) / band), inBand = mod(v + hz, band);
      if (inBand < T) return flat("wall", level * step + 1);
      return ground === "ford" ? {kind: "ford", height: level * step - 0.35, base: level * step - 0.35, ground: "ford"}
        : {kind: "crop", height: level * step, base: level * step, ground: "mud"};
    }
    default: return null;
  }
}

interface Compiled { place: IslesBiblePlaceV1; cx: number; cz: number; cos: number; sin: number; reach: number }
const COMPILED = new WeakMap<IslesBibleZoneV1, Compiled[]>();
function compiled(zone: IslesBibleZoneV1): Compiled[] {
  let list = COMPILED.get(zone);
  if (!list) {
    // ISLES-LOT-AN: a place the generator drew is kept when it lays a flight of landings; those come last, so that the
    // other places keep their rank in the list (their rank seeds their scatter) and a flight wins where it touches one.
    const drawn = zone.places.filter(place => !place.existing && place.shape !== "marker"), over = zone.places.filter(place => place.existing && place.stair !== undefined);
    list = [...drawn, ...over].map(place => {
      const a = (place.angle ?? 0) * Math.PI / 180;
      return {place, cx: place.at[0], cz: place.at[1], cos: Math.cos(a), sin: Math.sin(a), reach: Math.hypot(place.size[0], place.size[1]) / 2};
    });
    COMPILED.set(zone, list);
  }
  return list;
}

/** Tile of a zone of the Bible world at (u, v) tiles east and south of its anchor, or null where the natural ground (or
 * the template of the generator) stays. `onLand` is false over the sea: only the places marked `sea` build there.
 * The last place of the list wins where two touch. Heights are relative to the terrace of the zone. */
export function islesBibleWorldZoneTileV1(world: Pick<IslesBibleWorldV1, "zones" | "rules">, zoneId: string, u: number, v: number, seed: number, onLand: boolean, tileMeters = 2): IslesWorldTileV1 | null {
  const zone = world.zones[zoneId];
  if (!zone) return null;
  const x = (u + 0.5) * tileMeters, z = (v + 0.5) * tileMeters, list = compiled(zone);
  for (let i = list.length - 1; i >= 0; i--) {
    const item = list[i], dx = x - item.cx, dz = z - item.cz;
    if (Math.abs(dx) > item.reach || Math.abs(dz) > item.reach || (!onLand && !item.place.sea)) continue;
    const tile = islesBiblePlaceTileV1(item.place, dx * item.cos + dz * item.sin, -dx * item.sin + dz * item.cos, seed + i * 977, world.rules, tileMeters);
    if (tile) return tile;
  }
  return null;
}

/** Whether a place lays its flight over a structure the generator built (ISLES-LOT-AN): `existing`, with `stair`. */
export function islesBiblePlaceIsOverV1(place: IslesBiblePlaceV1): boolean { return !!place.existing && place.stair !== undefined; }

/** Tile the zone lays over a named place of the generator at (u, v) tiles east and south of its anchor (ISLES-LOT-AN), or
 * null: only the landings of the places of `islesBiblePlaceIsOverV1`. The generator asks it inside a named place, where it
 * asks nothing else of the Bible world. */
export function islesBibleWorldZoneOverTileV1(world: Pick<IslesBibleWorldV1, "zones" | "rules">, zoneId: string, u: number, v: number, seed: number, tileMeters = 2): IslesWorldTileV1 | null {
  const zone = world.zones[zoneId];
  if (!zone) return null;
  const x = (u + 0.5) * tileMeters, z = (v + 0.5) * tileMeters, list = compiled(zone);
  for (let i = list.length - 1; i >= 0; i--) {
    const item = list[i], dx = x - item.cx, dz = z - item.cz;
    if (!islesBiblePlaceIsOverV1(item.place) || Math.abs(dx) > item.reach || Math.abs(dz) > item.reach) continue;
    const tile = islesBiblePlaceTileV1(item.place, dx * item.cos + dz * item.sin, -dx * item.sin + dz * item.cos, seed + i * 977, world.rules, tileMeters);
    if (tile) return tile;
  }
  return null;
}

/** Radius in tiles the generator must keep as land (and hand to the zone) around the anchor: the furthest land place. */
export function islesBibleZoneReachV1(zone: IslesBibleZoneV1, tileMeters = 2): number {
  let reach = 0;
  for (const place of zone.places) if (!place.sea) reach = Math.max(reach, Math.hypot(place.at[0], place.at[1]) + Math.hypot(place.size[0], place.size[1]) / 2);
  return Math.ceil(reach / tileMeters);
}

/** Radius in tiles around the anchor out to the furthest place of the zone, its places at sea included: where the generator
 * looks for them over the water. */
export function islesBibleZoneSeaReachV1(zone: IslesBibleZoneV1, tileMeters = 2): number {
  let reach = 0;
  for (const place of zone.places) reach = Math.max(reach, Math.hypot(place.at[0], place.at[1]) + Math.hypot(place.size[0], place.size[1]) / 2);
  return Math.ceil(reach / tileMeters);
}

/** What the generator needs to build the Bible world (see `createArchipelagoWorldV1`): the land reach of each zone
 * and its tiles. Zones without a land place hold no land of their own. */
export function islesBibleGeneratorV1(world: Pick<IslesBibleWorldV1, "zones" | "rules">, seed: number, tileMeters = 2): IslesArchipelagoBibleV1 {
  const reach: Record<string, number> = {}, seaReach: Record<string, number> = {};
  for (const [id, zone] of Object.entries(world.zones)) { reach[id] = islesBibleZoneReachV1(zone, tileMeters); seaReach[id] = islesBibleZoneSeaReachV1(zone, tileMeters); }
  const seaLevel = Object.entries(world.zones).filter(([, zone]) => zone.places.some(place => place.sea)).map(([id]) => id);
  // ISLES-LOT-AH: the ground of an islet is levelled under its places (the generator only does it for a zone without a named place).
  const blend = world.rules.isletBlendMeters ?? 0;
  const level = blend > 0 ? {zones: Object.entries(world.zones).filter(([, zone]) => zone.role === "islet").map(([id]) => id), blendTiles: Math.ceil(blend / tileMeters)} : undefined;
  // ISLES-LOT-AN: flights laid over a structure of a named place; the hook is only given when the data has one.
  const over = Object.values(world.zones).some(zone => zone.places.some(islesBiblePlaceIsOverV1));
  return {reach, seaReach, seaLevel, ...(level ? {level} : {}), tile: (zoneId, u, v, onLand) => islesBibleWorldZoneTileV1(world, zoneId, u, v, seed, onLand, tileMeters),
    ...(over ? {over: (zoneId: string, u: number, v: number) => islesBibleWorldZoneOverTileV1(world, zoneId, u, v, seed, tileMeters)} : {})};
}

/** The place of the Bible world under a world position in metres (for the HUD: its name and sub-zone), or null. */
export function islesBiblePlaceAtV1(source: IslesArchipelagoSourceV1, world: Pick<IslesBibleWorldV1, "zones">, x: number, z: number): {zone: string; place: IslesBiblePlaceV1} | null {
  for (const [id, zone] of Object.entries(world.zones)) {
    const anchor = islesBibleAnchorV1(source, world, id);
    if (!anchor) continue;
    for (let i = zone.places.length - 1; i >= 0; i--) {
      const place = zone.places[i], a = (place.angle ?? 0) * Math.PI / 180, dx = x - anchor.x - place.at[0], dz = z - anchor.z - place.at[1];
      if (Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) <= place.size[0] / 2 && Math.abs(-dx * Math.sin(a) + dz * Math.cos(a)) <= place.size[1] / 2) return {zone: id, place};
    }
  }
  return null;
}

/** People tables of the Bible world by island and zone, ready to be merged into `people.islands.*.zones`. */
export function islesBiblePeopleTablesV1(world: Pick<IslesBibleWorldV1, "zones">): Record<string, Record<string, IslesBiblePeopleV1>> {
  const tables: Record<string, Record<string, IslesBiblePeopleV1>> = {};
  for (const [id, zone] of Object.entries(world.zones)) if (zone.people) (tables[zone.island] ??= {})[id] = zone.people;
  return tables;
}

/** Checks the Bible world against the archipelago data. Returns the list of problems, in French; empty when all holds:
 * known zones and islands, valid shapes and sizes, unique ids, every place inside the lands of its island (or near its
 * shore for a place at sea), no two places of an island overlapping, every path of a plan between known places. */
export function islesBibleWorldValidateV1(source: IslesArchipelagoSourceV1, world: IslesBibleWorldV1, extraLands: IslesBibleLandV1[] = []): string[] {
  const problems: string[] = [], lands = [...islesBibleLandsV1(source), ...extraLands], rules = world.rules, ids = new Set<string>();
  const byIsland = new Map<string, {id: string; corners: Point[]}[]>();
  for (const [zoneId, zone] of Object.entries(world.zones)) {
    const anchor = islesBibleAnchorV1(source, world, zoneId);
    if (!anchor) { problems.push(`${zoneId} : zone inconnue et sans ancre`); continue; }
    if (anchor.island !== zone.island) problems.push(`${zoneId} : île ${zone.island} au lieu de ${anchor.island}`);
    if (!lands.some(land => land.island === zone.island)) { problems.push(`${zoneId} : île ${zone.island} sans emprise`); continue; }
    if (!zone.places.length) problems.push(`${zoneId} : aucun lieu`);
    for (const place of zone.places) {
      const tag = `${zoneId} ${place.id}`;
      if (ids.has(place.id)) problems.push(`${tag} : identifiant en double`);
      ids.add(place.id);
      if (!SHAPES.includes(place.shape)) problems.push(`${tag} : forme inconnue ${place.shape}`);
      if (!(place.size?.[0] > 0 && place.size?.[1] > 0)) { problems.push(`${tag} : taille invalide`); continue; }
      if (place.tree && !TREES.includes(place.tree)) problems.push(`${tag} : arbre inconnu ${place.tree}`);
      if (Math.hypot(place.at[0], place.at[1]) > rules.maxOffsetMeters) problems.push(`${tag} : à plus de ${rules.maxOffsetMeters} m de son ancre`);
      const corners = islesBibleFootprintV1(place, anchor);
      for (const [x, z] of corners) {
        const d = islesBibleLandDistanceV1(lands, zone.island, x, z);
        if (place.sea ? d < -rules.seaReachMeters : d < rules.shoreMarginMeters) { problems.push(`${tag} : hors de l’emprise de ${zone.island} (${Math.round(d)} m)`); break; }
      }
      if (!place.existing && place.shape !== "marker") { if (!byIsland.has(zone.island)) byIsland.set(zone.island, []); byIsland.get(zone.island)!.push({id: tag, corners}); }
    }
  }
  for (const list of byIsland.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const gap = islesBibleFootprintGapV1(list[i].corners, list[j].corners);
    if (gap < rules.gapMeters) problems.push(`${list[i].id} et ${list[j].id} se chevauchent (${Math.round(gap)} m)`);
  }
  for (const [island, plan] of Object.entries(world.plans)) for (const [from, to, type] of plan.paths)
    if (!ids.has(from) || !ids.has(to)) problems.push(`plan ${island} : chemin ${from} → ${to} (${type}) vers un lieu inconnu`);
  return problems;
}

/** The archipelago data with Nihon added as island 15 (a copy: the JSON file is not touched). The `bonus` entry of the
 * same id is dropped and the links of Nihon are appended. */
export function islesBibleSourceWithNihonV1<S extends IslesArchipelagoSourceV1>(source: S, nihon: IslesBibleNihonV1): S {
  const bonus = (source as unknown as {bonus?: {id: string}[]}).bonus;
  return {...source, islands: [...source.islands.filter(island => island.id !== nihon.island.id), nihon.island],
    links: [...source.links, ...nihon.links], ...(bonus ? {bonus: bonus.filter(item => item.id !== nihon.island.id)} : {})};
}

/** The living-world data with the relief and the island sheet of Nihon added (a copy). */
export function islesBibleLivingWithNihonV1<L extends {relief: {islands: Record<string, unknown>}; islands: Record<string, unknown>}>(living: L, nihon: IslesBibleNihonV1): L {
  return {...living, relief: {...living.relief, islands: {...living.relief.islands, [nihon.island.id]: nihon.living.relief}},
    islands: {...living.islands, [nihon.island.id]: nihon.living.island}};
}

/** The Bible world and the zones of Nihon as one set of zones and plans. */
export function islesBibleWorldWithNihonV1(world: IslesBibleWorldV1, nihon: IslesBibleNihonV1): IslesBibleWorldV1 {
  return {...world, zones: {...world.zones, ...nihon.zones}, plans: {...world.plans, ...nihon.plans}};
}
