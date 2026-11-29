/**
 * The Isles V1 · the underground metro of Calder (kind "metro"): generator of the tiles of a place of
 * app/game/data/islesUndergroundMetroV1.json. Pure and deterministic. Design: ISLES_MONDE_VIVANT_20261128.md, section 13.
 *
 * Two layouts (`layout.type`):
 * - "station": a ticket hall at 0 m (turnstiles, ticket windows, two technical rooms), stairs in 0.5 m steps down to a
 *   mezzanine at −3 m, stairs again to a platform at −6 m, two tracks in a pit at −7 m along the platform, and the
 *   tunnel running out on both sides (walkable on the track, refuge niches, an end grille). `layout.platform` and
 *   `layout.hall` give the lengths in tiles of the platform and the hall.
 * - "service": a service tunnel at −8 m between two access rooms at 0 m (stairs in 0.5 m steps), a service track,
 *   grilles with a gate, safety niches, a pump room and three ventilation shafts whose ledge climbs around the wall.
 * Every open tile is ringed by a high wall; everything else is solid rock (null).
 */
import type {IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";
import type {IslesTileKindV1} from "./islesMapV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";

/** Height of the walls above the highest open tile they touch (metres). */
const WALL_RISE = 5;
/** Floors of a station (metres): hall, mezzanine, platform, track pit. */
const HALL = 0, MEZZANINE = -3, PLATFORM = -6, TRACK = -7;
/** Floor of the service tunnel (metres). */
const SERVICE = -8;
/** Rise of one stair step (metres): under the 0.6 m the hunter steps up without climbing. */
const STEP = 0.5;
/** Centres (u) of the ventilation shafts of the service tunnel. */
const SHAFTS = [120, 210, 300];

const g = (kind: IslesTileKindV1, height: number): IslesWorldTileV1 => ({kind, height, base: height, ground: kind});
const mod = (a: number, n: number) => ((a % n) + n) % n;
const within = (x: number, a: number, b: number) => x >= a && x <= b;
function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function layoutNumber(place: IslesUndergroundPlaceV1, key: string, fallback: number): number {
  const value = place.layout?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Open tile of a station (floor, pillar, turnstile, bench, cabinet), or null where the rock (or its wall) is. */
function stationOpenV1(place: IslesUndergroundPlaceV1, u: number, v: number, seed: number): IslesWorldTileV1 | null {
  const width = place.size[0], cx = width >> 1;
  const P = Math.max(20, Math.floor(layoutNumber(place, "platform", 80) / 2));
  const H = Math.max(12, Math.min(Math.floor(layoutNumber(place, "hall", 40) / 2), P - 12));
  const M = P - 10;
  // Ticket hall (rows 2–11) and its two technical rooms.
  if (within(v, 2, 11)) {
    if (within(u, cx - H, cx + H - 1)) {
      if (v === 8) { // the line of turnstiles: low posts with a gate between each pair
        if (u < cx - H + 4 || u > cx + H - 5) return g("wall", HALL + 1.2);
        return mod(u - cx, 2) === 0 ? g("pillar", HALL + 1) : g("road", HALL);
      }
      if (within(v, 3, 4) && within(u, cx - H + 2, cx - H + 6)) return g("crate", HALL + 1.2); // ticket windows
      if (v === 2 && within(u, cx + H - 8, cx + H - 3) && mod(u, 2) === 0) return g("crate", HALL + 1.6); // ticket machines
      return g("road", HALL);
    }
    const west = within(u, cx - H - 16, cx - H - 3), east = within(u, cx + H + 2, cx + H + 15);
    if (west || east) { // technical rooms: electrical cabinets along the north wall, a transformer in the middle
      if (v === 2 && mod(u, 2) === 0) return g("crate", HALL + 1.8);
      if (within(v, 8, 9) && within(u, west ? cx - H - 12 : cx + H + 9, west ? cx - H - 10 : cx + H + 11)) return g("pillar", HALL + 1.5);
      return g("road", HALL);
    }
    if ((within(u, cx - H - 2, cx - H - 1) || within(u, cx + H, cx + H + 1)) && within(v, 5, 6)) return g("road", HALL); // doors
    return null;
  }
  // Stairs from the hall down to the mezzanine (rows 12–17).
  if (within(v, 12, 17)) {
    if (within(u, cx - H + 8, cx - H + 13) || within(u, cx + H - 14, cx + H - 9)) return g("road", HALL - STEP * (v - 11));
    return null;
  }
  const stairA = within(u, cx - M + 4, cx - M + 9), stairB = within(u, cx + M - 10, cx + M - 5);
  // Mezzanine (rows 18–21) above the platform, with a parapet over the void except at the stairs.
  if (within(v, 18, 21)) {
    if (!within(u, cx - M, cx + M - 1)) return null;
    if (v === 21 && !stairA && !stairB) return g("wall", MEZZANINE + 1);
    if (v === 18 && mod(u - cx, 12) === 6) return g("crate", MEZZANINE + 1); // benches along the back wall
    return g("road", MEZZANINE);
  }
  // Platform (rows 22–33), with the stairs from the mezzanine and their side walls.
  if (within(v, 22, 33)) {
    if (!within(u, cx - P, cx + P - 1)) return null;
    if (v <= 27) {
      if (stairA || stairB) return g("road", MEZZANINE - STEP * (v - 21));
      if (u === cx - M + 3 || u === cx - M + 10 || u === cx + M - 11 || u === cx + M - 4) return g("wall", HALL);
    }
    if (v === 33 && (u <= cx - P + 1 || u >= cx + P - 2)) return g("road", PLATFORM - STEP); // service steps to the tracks
    if (within(v, 28, 29) && mod(u - cx, 10) === 5) return g("pillar", HALL); // columns up to the vault
    if (v === 24 && mod(u - cx, 10) === 0 && hash(u, v, seed) < 0.8) return g("crate", PLATFORM + 0.5); // benches
    return g("road", PLATFORM);
  }
  // Two tracks in the pit (rows 34–43) through the station and the tunnel on both sides.
  if (within(v, 34, 43)) {
    if (!within(u, 2, width - 3)) return null;
    if (u === 2 || u === width - 3) return within(v, 38, 39) ? g("road", TRACK) : g("pillar", TRACK + 4); // end grille, its gate
    if (v === 35 || v === 36 || v === 41 || v === 42) return g("rail", TRACK);
    if (within(v, 38, 39) && mod(u, 8) === 0 && within(u, 4, width - 5)) return g("pillar", HALL); // the row of columns between the tracks
    return g("road", TRACK);
  }
  // Refuge niches in the south wall of the tunnel (rows 44–45), every 40 m, outside the station.
  if (within(v, 44, 45) && within(u, 3, width - 4) && (u < cx - P || u > cx + P - 1) && within(mod(u, 20), 10, 11)) return g("road", TRACK);
  return null;
}

/** Open tile of the service tunnel, or null for rock. */
function serviceOpenV1(place: IslesUndergroundPlaceV1, u: number, v: number, seed: number): IslesWorldTileV1 | null {
  const width = place.size[0];
  const room1 = 13, gallery0 = 30, gallery1 = width - 31, east0 = width - 14;
  // Access rooms at both ends (rows 26–33), stairs down to the gallery (rows 28–31).
  if (within(v, 26, 33) && (within(u, 2, room1) || within(u, east0, width - 3))) {
    if (v === 26 && mod(u, 3) === 0) return g("crate", HALL + 1.5); // lockers and tool racks
    return g("road", HALL);
  }
  if (within(v, 28, 31) && within(u, room1 + 1, gallery0 - 1)) return g("road", HALL - STEP * (u - room1));
  if (within(v, 28, 31) && within(u, gallery1 + 1, east0 - 1)) return g("road", HALL - STEP * (east0 - u));
  // Ventilation shafts (rows 8–19, passage rows 20–25): a ledge climbs around the wall, 0.5 m every two tiles.
  for (const c of SHAFTS) {
    if (c + 6 > gallery1) continue;
    if (within(v, 20, 25) && within(u, c - 1, c)) return g("road", SERVICE);
    if (within(v, 8, 19) && within(u, c - 6, c + 5)) {
      const x = u - (c - 6), y = v - 8;
      if (x > 0 && x < 11 && y > 0 && y < 11) return within(x, 5, 6) && within(y, 5, 6) ? g("pillar", SERVICE + 3) : g("mud", SERVICE); // fan, wet floor
      const i = y === 11 && x >= 6 ? x - 6 : x === 11 ? 5 + (11 - y) : y === 0 ? 16 + (11 - x) : x === 0 ? 27 + y : 38 + x;
      return g("road", SERVICE + STEP * Math.floor(i / 2));
    }
  }
  // Pump room south of the gallery (rows 34–41), its door and its sump.
  if (within(v, 34, 41) && within(u, 160, 175)) {
    if (v <= 35 && !within(u, 166, 169)) return null;
    if (v === 41 && mod(u, 2) === 0) return g("crate", SERVICE + 1.8);
    if (within(v, 38, 39) && within(u, 170, 173)) return g("mud", SERVICE - STEP);
    return g("road", SERVICE);
  }
  // The gallery (rows 26–33): a service track, grilles with a gate on the track, safety niches on alternate sides.
  if (within(u, gallery0, gallery1)) {
    if (within(v, 26, 33)) {
      if (mod(u, 90) === 0) return within(v, 29, 30) ? g("rail", SERVICE) : g("pillar", SERVICE + 3);
      if (within(v, 29, 30)) return g("rail", SERVICE);
      if ((v === 26 || v === 33) && mod(u, 15) === 7 && hash(u, v, seed) < 0.6) return g("crate", SERVICE + 1); // cable drums
      return g("road", SERVICE);
    }
    const niche = mod(u - gallery0, 24), side = Math.floor((u - gallery0) / 24) % 2;
    if (within(niche, 12, 13) && ((side === 0 && within(v, 24, 25)) || (side === 1 && within(v, 34, 35)))) return g("road", SERVICE);
  }
  return null;
}

function openV1(place: IslesUndergroundPlaceV1, u: number, v: number, seed: number): IslesWorldTileV1 | null {
  if (u < 1 || v < 1 || u >= place.size[0] - 1 || v >= place.size[1] - 1) return null;
  return place.layout?.type === "service" ? serviceOpenV1(place, u, v, seed) : stationOpenV1(place, u, v, seed);
}

/** Tile of an underground station or tunnel at (u, v), or null for solid rock. */
export function islesUndergroundMetroTileV1(place: IslesUndergroundPlaceV1, u: number, v: number, seed: number): IslesWorldTileV1 | null {
  const open = openV1(place, u, v, seed);
  if (open) return open;
  let top = -Infinity;
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
    if (du === 0 && dv === 0) continue;
    const near = openV1(place, u + du, v + dv, seed);
    if (near) top = Math.max(top, near.height);
  }
  return top === -Infinity ? null : g("wall", top + WALL_RISE);
}
