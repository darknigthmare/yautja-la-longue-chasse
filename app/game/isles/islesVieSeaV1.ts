/** The Isles V1 · the sea bed under the archipelago as the game draws and dives it (ISLES-VIE-B, point 4).
 *
 * Binds islesTerrainSeabedV1 (depth, floor, dive) to the streamed world: the distance to the shore is read from the
 * tiles, the noise is a hash of the position. The scene draws the bed from it (capped to `drawnDepth`), the hunter dives
 * down to it (Space held while swimming), and the HUD reads what the dive gives: depth, zone, floor, light, visibility.
 * Pure and deterministic. */
import {islesTerrainDiveV1, islesTerrainSeabedAtV1, type IslesTerrainDiveV1, type IslesTerrainSeaCellV1, type IslesTerrainSeabedRulesV1} from "./islesTerrainSeabedV1";

/** A tile of the world as this module needs it. */
export type IslesVieSeaSampleV1 = (tx: number, tz: number) => {kind: string};

/** Furthest the shore is looked for tile by tile, then by fours (tiles): 192 m, the foreshore and the shallows. */
export const ISLES_VIE_SHORE_REACH_V1 = 96;
/** Furthest the shore is looked for at all, by steps of 16 tiles beyond the fine reach (tiles): 960 m, out over the edge of
 * the shelf, so the bed read by a diver keeps descending past 192 m. Only the cell under the hunter looks that far; the
 * scene stops at `ISLES_VIE_SCENE_REACH_V1`, where the drawn bed has reached its deepest. Beyond it the bed is that of the reach. */
export const ISLES_VIE_FAR_REACH_V1 = 480;
/** How far the scene looks for the shore (tiles): far enough for the drawn bed to reach `ISLES_VIE_DRAWN_DEPTH_V1`. */
export const ISLES_VIE_SCENE_REACH_V1 = 128;
/** Deepest bed the scene draws (metres), and the deepest a hunter dives holding his breath: the bed below it is read
 * (depth, floor) but not reached, and the water is opaque beyond it. */
export const ISLES_VIE_DRAWN_DEPTH_V1 = 14;
/** Room left between the hunter's feet and the bed at the bottom of a dive (metres). */
export const ISLES_VIE_DIVE_CLEARANCE_V1 = 0.6;

const WET = new Set(["water", "ford"]);
const DIRECTIONS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2]];

function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise (0–1) over cells of `cell` tiles: patches of floor instead of a checkerboard. */
function smoothNoise(tx: number, tz: number, cell: number, seed: number): number {
  const x = tx / cell, z = tz / cell, x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(x0, z0, seed), b = hash(x0 + 1, z0, seed), c = hash(x0, z0 + 1, seed), d = hash(x0 + 1, z0 + 1, seed);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/** Distance from a water tile to the nearest land along eight directions (metres), at most the reach. One tile at a
 * time over the first 16, then every fourth tile up to the fine reach (192 m), then every sixteenth. */
export function islesVieShoreMetersV1(sample: IslesVieSeaSampleV1, tx: number, tz: number, tileMeters: number, reach = ISLES_VIE_SHORE_REACH_V1): number {
  if (!WET.has(sample(tx, tz).kind)) return 0;
  let best = reach;
  for (const [dx, dz] of DIRECTIONS) {
    for (let k = 1; k < best; k += k < 16 ? 1 : k < ISLES_VIE_SHORE_REACH_V1 ? 4 : 16) {
      if (!WET.has(sample(Math.round(tx + dx * k), Math.round(tz + dz * k)).kind)) { best = k; break; }
    }
  }
  return best * tileMeters;
}

/** The sea bed at a tile: depth, zone, floor, wreck. `scale` is the archipelago's (world metres per plan metre). */
export function islesVieSeaCellV1(rules: IslesTerrainSeabedRulesV1, sample: IslesVieSeaSampleV1, tx: number, tz: number, tileMeters: number, scale: number, reach = ISLES_VIE_SHORE_REACH_V1): IslesTerrainSeaCellV1 {
  const shoreMeters = islesVieShoreMetersV1(sample, tx, tz, tileMeters, reach);
  const xKm = (tx + 0.5) * tileMeters / 1000 / scale, zKm = (tz + 0.5) * tileMeters / 1000 / scale;
  return islesTerrainSeabedAtV1(rules, {xKm, zKm, shoreMeters, noise: smoothNoise(tx, tz, 40, 401), roll: smoothNoise(tx, tz, 24, 409)}, scale);
}

/** Tile kind that draws a floor of the sea bed (the scene's palette). */
export const ISLES_VIE_FLOOR_TILE_V1: Record<string, string> = {sand: "sand", rock: "rock", mud: "mud", ooze: "mud", seagrass: "grass", kelp: "jungle", reef: "savanna"};

/** What the hunter reads at the bottom of a dive. `hour` is the hour of the world (0–24). */
export interface IslesVieDiveReadingV1 extends IslesTerrainDiveV1 { depth: number; bed: number; zone: string; floor: string; region: string; wreck: string | null }

/** The reading of a dive `depth` metres under the surface over a cell of the bed. */
export function islesVieDiveReadingV1(rules: IslesTerrainSeabedRulesV1, cell: IslesTerrainSeaCellV1, depth: number, hour: number): IslesVieDiveReadingV1 {
  const daylight = Math.max(0, Math.min(1, Math.sin((hour - 6) / 12 * Math.PI) * 1.4));
  return {...islesTerrainDiveV1(rules, depth, cell.region.climate, cell.floor, daylight), depth, bed: cell.depth, zone: cell.zoneLabel, floor: cell.floorLabel, region: cell.region.label, wreck: cell.wreck?.label ?? null};
}
