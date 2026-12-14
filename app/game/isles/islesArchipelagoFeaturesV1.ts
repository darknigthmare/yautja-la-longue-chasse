/** The Isles V1 · named places of the archipelago, drawn from the owner's plans
 * (docs/campagne/ISLES_ARCHIPEL_ZONES_20261128.md, sections 7 to 9).
 * Each feature is a pure function of local tile coordinates: `u` runs along the place, `v` toward its front
 * (the sea for a beach, a pier or a marina). A tile is 2 m; nothing here is stored. */
import type {IslesLegendEntryV1, IslesTileKindV1} from "./islesMapV1";

/** Tile of the streamed world: `base` is the ground under a tree, `ground` its kind. */
export interface IslesWorldTileV1 extends IslesLegendEntryV1 { base: number; ground: IslesTileKindV1 }

export type IslesFeatureKindV1 = "airport" | "airfield" | "stadium" | "racetrack" | "lake" | "park" | "suburb" | "marina" | "pier" | "port"
  | "refinery" | "zoo" | "fair" | "waterpark" | "parking" | "mall" | "lighthouse" | "prison" | "beach" | "construction"
  // Places of the other islands (sections 3 to 18 of the plan).
  | "quarantine-wall" | "argos-camp" | "motel" | "mine" | "military-base" | "school" | "fire-tower" | "farm" | "sawmill" | "observatory"
  | "geothermal" | "harbor" | "church" | "croft" | "manor" | "dig" | "pyramid" | "amphitheatre" | "stilt-village" | "polar-station"
  | "lodge" | "ranch" | "wreck";

/** Radius of each feature, in tiles. */
export const ISLES_FEATURE_RADIUS_V1: Record<IslesFeatureKindV1, number> = {airport: 400, airfield: 190, stadium: 260, racetrack: 300, lake: 370, park: 220,
  suburb: 330, marina: 170, pier: 320, port: 260, refinery: 300, zoo: 210, fair: 200, waterpark: 170, parking: 150, mall: 280, lighthouse: 60, prison: 120,
  beach: 320, construction: 200,
  "quarantine-wall": 420, "argos-camp": 180, motel: 140, mine: 260, "military-base": 300, school: 220, "fire-tower": 120, farm: 260, sawmill: 160,
  observatory: 90, geothermal: 220, harbor: 220, church: 120, croft: 140, manor: 260, dig: 160, pyramid: 120, amphitheatre: 200, "stilt-village": 200,
  "polar-station": 200, lodge: 160, ranch: 220, wreck: 140};
/** Share of the radius kept as land around the anchor (a beach or a pier must stay on the shore). */
export const ISLES_FEATURE_HOLD_V1: Partial<Record<IslesFeatureKindV1, number>> = {airport: 0.95, airfield: 0.95, marina: 0.2, pier: 0.08, beach: 0.1, port: 0.4, lighthouse: 0.5,
  "quarantine-wall": 0.6, "argos-camp": 0.8, motel: 0.7, mine: 0.8, "military-base": 0.85, school: 0.8, "fire-tower": 0.7, farm: 0.8, sawmill: 0.7,
  observatory: 0.7, geothermal: 0.7, harbor: 0.3, church: 0.7, croft: 0.6, manor: 0.8, dig: 0.7, pyramid: 0.8, amphitheatre: 0.8, "stilt-village": 0.3,
  "polar-station": 0.8, lodge: 0.7, ranch: 0.8, wreck: 0.2};
/** Features that also build over the sea. */
export const ISLES_FEATURE_OVER_WATER_V1 = new Set<IslesFeatureKindV1>(["marina", "pier", "harbor", "stilt-village", "wreck"]);

/** True when a stamp name is a named feature rather than a generic settlement. */
export function isIslesFeatureV1(kind: string): kind is IslesFeatureKindV1 { return kind in ISLES_FEATURE_RADIUS_V1; }

const g = (kind: IslesTileKindV1, height = 0): IslesWorldTileV1 => ({kind, height, base: height, ground: kind});
const tree = (kind: "tree" | "palm", under: IslesTileKindV1): IslesWorldTileV1 => ({kind, height: kind === "palm" ? 6 : 7, base: 0, ground: under});
const mod = (a: number, n: number) => ((a % n) + n) % n;
const step3 = (metres: number) => Math.max(3, Math.round(metres / 3) * 3);
function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Car park: lanes, and parked cars as low obstacles. */
function lot(u: number, v: number, seed: number): IslesWorldTileV1 {
  if (mod(v, 9) < 4 || mod(u, 40) < 4) return g("road");
  return mod(u, 3) === 0 && hash(u, v, seed) < 0.35 ? g("crate", 1.5) : g("road");
}
/** True inside the rectangle [u0, u1] × [v0, v1], bounds included. */
const box = (u: number, v: number, u0: number, u1: number, v0: number, v1: number) => u >= u0 && u <= u1 && v >= v0 && v <= v1;
/** Shallow water: a pool, a trough, the marsh under the stilts. */
const wet = (): IslesWorldTileV1 => ({kind: "ford", height: -0.35, base: -0.35, ground: "ford"});
/** Corral of dry-stone or rail fence with a gate in the middle of its east side, a trough inside. */
function corral(u: number, v: number, u0: number, u1: number, v0: number, v1: number): IslesWorldTileV1 | null {
  if (!box(u, v, u0, u1, v0, v1)) return null;
  if (u === u0 || u === u1 || v === v0 || v === v1) return u === u1 && Math.abs(v - (v0 + v1) / 2) < 3 ? g("mud") : g("wall", 1.5);
  return box(u, v, u0 + 20, u0 + 26, v0 + 20, v0 + 22) ? wet() : g("mud");
}
/** Bungalows of the lodge, in an arc in front of it. */
const LODGE_BUNGALOWS: [number, number][] = Array.from({length: 8}, (_, i) => {
  const a = (20 + i * 20) * Math.PI / 180;
  return [Math.round(95 * Math.cos(a)), Math.round(95 * Math.sin(a))];
});
/** Centres (along `u`) of the modules of the polar station. */
const POLAR_MODULES = [-60, 0, 60];
/** The wreck lies askew, 25° off the axis of its place. */
const WRECK_COS = Math.cos(25 * Math.PI / 180), WRECK_SIN = Math.sin(25 * Math.PI / 180);

/** Roof band of the stadium bowl (bowl ratio from which the roof starts, its height) and height of its floodlight masts. */
const STADIUM_ROOF = {from: 0.9, height: 33, mast: 48};
/** Floodlight masts of the stadium, in tiles, at the diagonals of the bowl (centre −95, 0; half-axes 78 × 60) × 1.1. */
const STADIUM_MASTS: readonly [number, number][] = [[-34, -47], [-156, -47], [-34, 47], [-156, 47]];
/** Upper line of the cable car of Mount Hollow, on the plateau of the lookout (2.2), in tiles: lower station, four pylons,
 * upper station. Its own short line (K1 itself is left as it is); heights above the terrace of the zone (ISLES-BIBLE-SUITE-2). */
const SUMMIT_CABLE = {lower: {u: -70, v: 80, half: [5, 4] as const, height: 6}, pylons: [[-64, 60, 12], [-58, 40, 18], [-52, 20, 24], [-46, 0, 30]] as const,
  upper: {u: -40, v: -20, half: [5, 4] as const, height: 36}};

/** Tile of a feature at local coordinates, or null where the natural ground stays. `onLand` is false over the sea. */
export function islesFeatureTileV1(kind: IslesFeatureKindV1, uf: number, vf: number, seed: number, onLand: boolean): IslesWorldTileV1 | null {
  const u = Math.round(uf), v = Math.round(vf), d = Math.hypot(u, v), R = ISLES_FEATURE_RADIUS_V1[kind];
  if (d > R) return null;
  if (!onLand && !ISLES_FEATURE_OVER_WATER_V1.has(kind)) return null;
  switch (kind) {
    case "airport": {
      if (Math.abs(v) < 12 && Math.abs(u) < 360) return g("road");
      if (v >= 36 && v < 44 && Math.abs(u) < 320) return g("road");
      if (v >= 0 && v < 44 && Math.abs(Math.abs(u) - 304) < 4) return g("road");
      if (v >= 44 && v < 70 && Math.abs(u) < 200) return g("road");
      if (Math.abs(u + 150) < 3 && Math.abs(v - 84) < 3) return g("pillar", 36);
      if (v >= 70 && v < 96 && Math.abs(u) < 110) return g("building", 12);
      if (v >= 70 && v < 100 && u > 130 && u < 330) return mod(u - 130, 50) < 40 ? g("building", 15) : g("road");
      if (v >= 104 && v < 140 && Math.abs(u) < 110) return lot(u, v, seed);
      return g("grass");
    }
    case "airfield": {
      if (Math.abs(v) < 7 && Math.abs(u) < 170) return g("road");
      if (v >= 7 && v < 24 && Math.abs(u) < 70) return g("road");
      if (v >= 24 && v < 44 && Math.abs(u) < 60) return mod(u + 60, 30) < 22 ? g("building", 9) : g("road");
      if (Math.abs(u - 80) < 2 && Math.abs(v - 34) < 2) return g("pillar", 18);
      return g("grass");
    }
    case "stadium": {
      // An American-football bowl, a baseball park with its diamond, and their car parks.
      const bowl = Math.hypot((u + 95) / 78, v / 60), park = Math.hypot((u - 110) / 56, (v + 30) / 56);
      if (bowl < 0.52) return mod(u + 95, 12) === 0 ? g("road") : g("grass");
      // The roof of the stands (« le toit du stade », I-AN-44): a flat band over the outer tier, and four floodlight masts at
      // its diagonals, outside the bowl (ISLES-BIBLE-SUITE-2).
      if (bowl >= STADIUM_ROOF.from && bowl < 1) return g("building", STADIUM_ROOF.height);
      if (bowl < 1) return g("building", step3(6 + (bowl - 0.52) / 0.48 * 24));
      if (STADIUM_MASTS.some(([mu, mv]) => Math.abs(u - mu) <= 1 && Math.abs(v - mv) <= 1)) return g("pillar", STADIUM_ROOF.mast);
      if (park < 0.6) return Math.abs(u - 110) + Math.abs(v + 30) < 14 ? g("sand") : g("grass");
      if (park < 1) return u - 110 + v + 30 > 20 ? g("grass") : g("building", step3(6 + (park - 0.6) / 0.4 * 15));
      // A small ground beside the big ones (« petit terrain de base ball »).
      if (Math.abs(u - 100) < 26 && Math.abs(v - 80) < 20) return Math.abs(u - 100) > 23 || Math.abs(v - 80) > 17 ? g("wall", 3) : g("grass");
      return lot(u, v, seed);
    }
    case "racetrack": {
      // The « Big Ball » arena inside a racing circuit.
      const angle = Math.atan2(v, u), e = Math.hypot(u / 225, v / 125) / (1 + 0.17 * Math.sin(3 * angle) + 0.08 * Math.cos(5 * angle));
      if (d < 56) return g("building", step3(12 + 27 * (1 - (d / 56) ** 2)));
      if (d < 72) return g("road");
      if (Math.abs(e - 1) < 0.045) return g("road");
      if (e < 1 && v < -60 && v > -78 && Math.abs(u) < 120) return g("building", 9);
      if (e > 1.06 && e < 1.3 && u > 40) return lot(u, v, seed);
      return e < 1.32 ? g("grass") : null;
    }
    case "lake": {
      // A reservoir closed by a dam; the dam town stands below it.
      // The anchor is on the north bank; the water lies in front of it.
      const w = v - 100, e = Math.hypot(u / 250, w / 82);
      if (u >= 244 && u < 252 && Math.abs(w) < 72) return g("wall", 18);
      if (e < 1 && u < 244) return {kind: "water", height: -1.2, base: -1.2, ground: "water"};
      if (u >= 262 && u < 326 && Math.abs(w) < 64) {
        const lu = mod(u - 262, 16), lv = mod(w, 16);
        return lu < 2 || lv < 2 ? g("road") : lu > 4 && lv > 4 && lu < 14 && lv < 13 ? g("roof", 3.5) : g("grass");
      }
      return null;
    }
    case "park": {
      // A city park laid out like a real one: a ring promenade and an inner loop, two allées lined with trees crossing at a
      // bandstand, a pond off the axes with reeds on its banks and its own path, a hedged garden, a sand playground,
      // open lawns between groves, and a belt of woodland outside the promenade that blends the park into its surroundings.
      const pond = Math.hypot((u - 78) / 58, (v - 76) / 30);
      if (pond < 1) return {kind: "water", height: -1.2, base: -1.2, ground: "water"};
      if (pond < 1.09) return hash(u, v, seed + 3) < 0.45 ? g("reed") : g("sand");
      if (pond >= 1.16 && pond < 1.24) return g("road");
      if (d < 5) return g("roof", 3.5);
      if (d < 13) return g("road");
      // Allées of about 5 m in stabilised sand, not asphalt carriageways (ISLES-LIEUX-MOBILIER: real park paths are 3 to 5 m).
      if (Math.abs(u) < 1.25 || Math.abs(v) < 1.25 || Math.abs(d - R * 0.8) < 1.25 || Math.abs(d - R * 0.42) < 1) return g("sand");
      if ((Math.abs(u) === 5 && mod(v, 5) === 0) || (Math.abs(v) === 5 && mod(u, 5) === 0)) return d < R * 0.8 ? tree("tree", "grass") : g("grass");
      if (box(u, v, -98, -70, 48, 68)) return g("sand");
      if (box(u, v, -120, -60, -110, -60)) {
        const lu = mod(u + 120, 12), lv = mod(v + 110, 12);
        return (lu === 0 || lv === 0) && !(lu > 4 && lu < 8) && !(lv > 4 && lv < 8) ? g("bush") : lu === 6 || lv === 6 ? g("road") : g("grass");
      }
      if (d > R * 0.8 + 2) return hash(u, v, seed) < 0.16 ? tree("tree", "grass") : g("grass");
      // Groves: one cell in two of a coarse grid holds a clump of trees; the rest stays lawn.
      const cu = Math.floor(u / 44), cv = Math.floor(v / 44), pick = hash(cu, cv, seed + 5);
      const grove = Math.hypot(u - (cu + 0.3 + 0.4 * hash(cu, cv, seed + 6)) * 44, v - (cv + 0.3 + 0.4 * hash(cu, cv, seed + 7)) * 44);
      if (pick < 0.5 && grove < 11 + 7 * pick) return hash(u, v, seed) < 0.3 ? tree("tree", "grass") : g("grass");
      return hash(u, v, seed) < 0.006 ? tree("tree", "grass") : g("grass");
    }
    case "suburb": {
      // Rich houses with a garden and, often, a pool.
      const lu = mod(u, 30), lv = mod(v, 28), pick = hash(Math.floor(u / 30), Math.floor(v / 28), seed);
      if (lu < 3 || lv < 3) return g("road");
      if (pick < 0.82 && lu >= 8 && lu < 19 && lv >= 8 && lv < 18) return g("roof", pick < 0.3 ? 6.5 : 3.5);
      if (pick < 0.35 && lu >= 21 && lu < 27 && lv >= 10 && lv < 15) return {kind: "ford", height: -0.35, base: -0.35, ground: "ford"};
      return hash(u, v, seed + 1) < 0.05 ? tree("tree", "grass") : g("grass");
    }
    case "marina": {
      if (onLand) {
        const lu = mod(u, 22), lv = mod(v, 22), pick = hash(Math.floor(u / 22), Math.floor(v / 22), seed);
        return lu < 3 || lv < 3 || pick > 0.55 ? g("road") : lu > 5 && lv > 5 && lu < 19 && lv < 18 ? g("roof", pick < 0.2 ? 6.5 : 3.5) : g("road");
      }
      // Pontoons across the basin, boats moored on both sides.
      const lu = mod(u, 26);
      if (lu < 2 || Math.abs(v) < 2) return g("road", 0.5);
      const berth = (lu >= 4 && lu < 8) || (lu >= 20 && lu < 24);
      return berth && mod(v, 12) < 8 && hash(Math.floor(u / 13), Math.floor(v / 12), seed) < 0.6 ? g("crate", 1.2) : null;
    }
    case "pier": {
      if (v < -30 || v > 300) return null;
      if (Math.abs(u) < 1 && Math.abs(v - 285) < 14) return g("pillar", 30);
      if (v >= 268 && Math.abs(u) < 18) return g("road", onLand ? 0 : 0.5);
      if (Math.abs(u) < 5) return g("road", onLand ? 0 : 0.5);
      if (Math.abs(u) < 10 && v > 20 && v < 256 && mod(v, 22) < 12) return g("roof", 3.5);
      return null;
    }
    case "port": {
      const lu = mod(u, 20), lv = mod(v, 9), pick = hash(Math.floor(u / 20), Math.floor(v / 9), seed);
      if (mod(u, 80) < 3 && mod(v, 110) < 3) return g("pillar", 33);
      if (mod(v, 54) < 9 || mod(u, 100) < 8) return g("road");
      if (lu < 15 && lv < 6 && pick < 0.72) return g("crate", 2.6 * (1 + Math.floor(pick * 4.1)));
      return g("road");
    }
    case "refinery": {
      if (d < 3) return g("pillar", 48);
      const lu = mod(u, 44), lv = mod(v, 44), pick = hash(Math.floor(u / 44), Math.floor(v / 44), seed), c = Math.hypot(lu - 24, lv - 24);
      if (pick < 0.45 && c < 13) return g("building", 12);
      if (pick >= 0.45 && pick < 0.72 && Math.abs(lu - 24) < 4 && Math.abs(lv - 24) < 4) return g("pillar", 24 + Math.floor(pick * 100) % 7 * 3);
      if ((lu === 3 && mod(lv, 11) > 3) || (lv === 3 && mod(lu, 11) > 3)) return g("wall", 3);
      return g("road");
    }
    case "zoo": {
      const lu = mod(u, 52), lv = mod(v, 52), pick = hash(Math.floor(u / 52), Math.floor(v / 52), seed);
      if (lu < 5 || lv < 5) return g("road");
      const edge = lu === 7 || lu === 49 || lv === 7 || lv === 49;
      if (edge) return Math.abs(lu - 28) < 3 && lv === 7 ? g("road") : g("wall", 3);
      const c = Math.hypot(lu - 28, lv - 28);
      if (pick < 0.3) return c < 9 ? {kind: "ford", height: -0.35, base: -0.35, ground: "ford"} : g("sand");
      if (pick < 0.55) return c < 8 ? g("rock", 3) : g("grass");
      return hash(u, v, seed + 2) < 0.12 ? tree("tree", "grass") : g("grass");
    }
    case "fair": {
      const angle = Math.atan2(v, u), e = Math.hypot(u / 140, v / 92) / (1 + 0.14 * Math.sin(4 * angle));
      // The roller coaster rides on pylons: one every few metres, so that visitors walk under its track.
      if (Math.abs(e - 1) < 0.03) return mod(u + v, 5) < 2 ? g("pillar", step3(9 + (1 + Math.sin(5 * angle)) * 7.5)) : g("road");
      if (Math.hypot(u + 40, v - 10) < 12) return g("roof", 3.5);
      if (Math.abs(u - 50) < 1 && Math.abs(v + 20) < 16) return g("pillar", 33);
      if (e < 0.8 && mod(u, 16) > 4 && mod(v, 20) > 12 && hash(Math.floor(u / 16), Math.floor(v / 20), seed) < 0.6) return g("roof", 3.5);
      return e < 1.25 ? g("road") : lot(u, v, seed);
    }
    case "waterpark": {
      const ford: IslesWorldTileV1 = {kind: "ford", height: -0.35, base: -0.35, ground: "ford"};
      if (Math.abs(u - 60) < 4 && Math.abs(v + 20) < 4) return g("pillar", 18);
      if (Math.abs(v + 20) < 2 && u > 64 && u < 110) return g("wall", step3(18 - (u - 64) * 0.36));
      if (Math.hypot((u + 50) / 44, v / 30) < 1 || Math.abs(Math.hypot(u / 120, v / 80) - 1) < 0.07) return ford;
      if (Math.hypot(u, v) > R * 0.86) return lot(u, v, seed);
      return hash(u, v, seed) < 0.02 ? tree("palm", "sand") : g("sand");
    }
    case "parking":
      if (Math.abs(u) < 75 && Math.abs(v) < 48) return g("building", 15);
      if (Math.abs(u) < 130 && v > 60 && v < 110) { const lu = mod(u, 18); return lu > 3 && lu < 15 && v > 66 && v < 104 ? g("building", 7) : g("road"); }
      return lot(u, v, seed);
    case "mall":
      if (Math.abs(u) < 150 && Math.abs(v) < 66) return Math.abs(u) < 130 && Math.abs(v) < 6 ? g("building", 15) : g("building", 12);
      if (Math.abs(Math.abs(u) - 185) < 35 && Math.abs(v) < 52) return g("building", 15);
      if (Math.abs(d - R * 0.92) < 4) return g("road");
      return lot(u, v, seed);
    case "lighthouse":
      if (d < 3) return g("pillar", 33);
      if (u >= 8 && u < 17 && Math.abs(v) < 5) return g("roof", 3.5);
      return d < 22 ? g("rock") : null;
    case "prison": {
      if (Math.abs(u) > 90 || Math.abs(v) > 70) return null;
      if (Math.abs(u) > 86 && Math.abs(v) > 66) return g("pillar", 12);
      if (Math.abs(u) > 87 || Math.abs(v) > 67) return Math.abs(u) < 5 && v > 0 ? g("road") : g("wall", 6);
      if (Math.abs(Math.abs(u) - 42) < 22 && Math.abs(v) < 42) return g("building", 9);
      return g("road");
    }
    case "beach": {
      if (Math.abs(u) > 300) return null;
      if (v > -30) return hash(u, v, seed) < 0.015 ? tree("palm", "sand") : g("sand");
      if (v > -37) return g("road");
      if (v > -84 && v <= -42) { const lu = mod(u, 36); return lu < 27 ? g("building", 18 + 3 * Math.floor(hash(Math.floor(u / 36), 0, seed) * 10)) : g("road"); }
      return v > -90 ? g("road") : null;
    }
    case "construction": {
      if (d < 2) return g("pillar", 45);
      const lu = mod(u, 40), lv = mod(v, 40), pick = hash(Math.floor(u / 40), Math.floor(v / 40), seed);
      if (lu < 5 || lv < 5) return g("mud");
      if (pick < 0.5) {
        if (lu >= 8 && lv >= 8 && lu <= 36 && lv <= 36 && mod(lu, 7) === 1 && mod(lv, 7) === 1) return g("pillar", 6 + Math.floor(pick * 32) * 3);
        return (lu === 7 || lu === 37 || lv === 7 || lv === 37) && mod(lu + lv, 9) > 2 ? g("wall", 3) : g("mud");
      }
      if (pick < 0.78 && lu > 8 && lv > 8 && lu < 34 && lv < 32) return hash(u, v, seed + 3) < 0.2 ? g("mud") : g("ruin", pick < 0.6 ? 6.5 : 4);
      return g("mud");
    }
    case "quarantine-wall": {
      // Grayhaven's quarantine wall (1N.2): 6 m of concrete along `u`, watchtowers, one guarded gate, wire in front (v > 0), patrol road behind.
      const gate = u >= -3 && u < 3;
      if ((u === -5 || u === -4 || u === 3 || u === 4) && v >= -3 && v <= 2) return g("pillar", 9);
      if (mod(u + 30, 60) < 3 && v >= -2 && v <= 1) return g("pillar", 15);
      if (v === -1 || v === 0) return gate ? g("road") : g("wall", 6);
      if (gate && Math.abs(v) <= 60) return g("road");
      if (v >= 2 && v <= 5) return g("bush");
      if (v >= -10 && v <= -3) return g("road");
      // Guard booths and the decontamination lock behind the gate.
      if (box(u, v, 7, 14, -18, -12) || box(u, v, -22, -8, -20, -12)) return g("building", 3);
      return null;
    }
    case "argos-camp": {
      // ARGOS research camp at the incident site (1N.3): tents and containers ringing the burnt crater, a fence with one entrance, antennas.
      if (d < 34) return g("rock");
      if (Math.abs(d - 150) < 1) return Math.abs(u) < 4 && v > 0 ? g("road") : g("wall", 3);
      if (d > 151) return null;
      if (Math.abs(u) < 3 && v > 30) return g("road");
      if ((Math.abs(u - 100) < 2 || Math.abs(u + 90) < 2) && Math.abs(v + 60) < 2) return g("pillar", 12);
      const s = (Math.atan2(v, u) + Math.PI) / (Math.PI * 2) * 24, f = s - Math.floor(s);
      if (d >= 56 && d < 72 && f > 0.15 && f < 0.85) return hash(Math.floor(s), 7, seed) < 0.5 ? g("roof", 3.5) : g("building", 3);
      if (d > 90 && hash(u, v, seed) < 0.02) return {kind: "deadtree", height: 6, base: 0, ground: "mud"};
      return g("mud");
    }
    case "motel": {
      // Route 9 motel (1S.2): an L of rooms facing its car park, a diner, a gas station under its canopy, a tall sign by the highway.
      if (v >= 40 && v <= 52) return g("road");
      if (box(u, v, -60, 20, -42, -30) || box(u, v, -60, -48, -30, 10)) return g("roof", 3.5);
      if (box(u, v, -46, 20, -28, 12)) return lot(u, v, seed);
      if (box(u, v, 30, 54, -32, -14)) return g("building", 6);
      if (box(u, v, 0, 1, 56, 57)) return g("pillar", 9);
      if ((u === 32 || u === 33 || u === 52 || u === 53) && (v === 20 || v === 21 || v === 34 || v === 35)) return g("pillar", 6);
      if (box(u, v, 38, 46, 26, 27) || box(u, v, 38, 46, 30, 31)) return g("crate", 1.2);
      if (box(u, v, 60, 72, 18, 34)) return g("building", 3);
      if (box(u, v, 24, 78, 12, 39) || box(u, v, -46, 20, 13, 39) || box(u, v, 24, 60, -12, 11)) return g("road");
      return null;
    }
    case "mine": {
      // Redmesa mine (1S.4): headframe, surface buildings, an open pit in 3 m terraces (an amphitheatre open to the front), spoil heaps, a wagon line.
      const pd = Math.hypot(u, v + 40), heapA = Math.hypot(u + 150, v - 40), heapB = Math.hypot(u + 120, v - 120);
      if ((v === 8 || v === 9) && u > -170 && u < 90) return g("rail");
      if (pd < 75) return pd < 30 || v + 40 >= 0 ? g("mud") : g("rock", 3 * Math.min(3, 1 + Math.floor((pd - 30) / 15)));
      if (box(u, v, 80, 83, 20, 23)) return g("pillar", 30);
      if (box(u, v, 90, 130, 30, 60)) return g("building", 9);
      if (box(u, v, 56, 84, 40, 70)) return g("building", 12);
      if (heapA < 26) return g("rock", step3(12 * (1 - heapA / 26)));
      if (heapB < 20) return g("rock", step3(9 * (1 - heapB / 20)));
      if (box(u, v, 50, 140, 10, 80)) return g("mud");
      return null;
    }
    case "military-base": {
      // Hidden military base (1S.5, Ironhook): a 6 m enclosure with one guarded gate, hangars, bunkers, a radar, a short strip, parked vehicles.
      const au = Math.abs(u), av = Math.abs(v), gate = u >= -3 && u < 3;
      if (au > 240 || av > 160) return gate && v > 0 ? g("road") : null;
      if (au >= 236 && av >= 156) return g("pillar", 12);
      if (au >= 238 || av >= 158) {
        if (gate && v > 0) return g("road");
        return (u === -5 || u === -4 || u === 3 || u === 4) && v > 0 ? g("pillar", 9) : g("wall", 6);
      }
      if (box(u, v, 6, 12, 146, 154)) return g("building", 3);
      if (gate && v > -20) return g("road");
      if (box(u, v, -220, 220, -40, -20)) return g("road");
      if (v >= 60 && v <= 120 && (box(u, v, -210, -160, 60, 120) || box(u, v, -140, -90, 60, 120) || box(u, v, -70, -20, 60, 120))) return g("building", 12);
      if (box(u, v, 30, 220, -150, -60) && mod(u - 30, 48) < 20 && mod(v + 150, 45) < 16) return g("building", 6);
      if (box(u, v, -151, -149, -101, -99)) return g("pillar", 21);
      if (box(u, v, 30, 210, 40, 130)) return mod(u, 9) < 5 && mod(v, 8) < 3 ? g("crate", 2.6) : g("road");
      return null;
    }
    case "school": {
      // Maple Hollow high school (2.5): a U of classrooms round a courtyard, the gym, a sports field inside its track, the bus park.
      if (box(u, v, -80, 80, -70, -50) || box(u, v, -80, -60, -50, 10) || box(u, v, 60, 80, -50, 10)) return g("building", 9);
      if (box(u, v, 100, 160, -70, -20)) return g("building", 12);
      if (box(u, v, -59, 59, -49, 10)) return mod(u, 20) < 2 || mod(v, 20) < 2 ? g("road") : g("grass");
      const e = Math.hypot(u / 90, (v - 95) / 45);
      if (Math.abs(e - 1) < 0.1) return g("road");
      if (e < 1) return g("grass");
      if (box(u, v, -180, -110, -60, 40)) return lot(u, v, seed);
      if (Math.abs(u) < 4 && v > 10) return g("road");
      return null;
    }
    case "fire-tower": {
      // Mountain fire lookout (2.2): the watchtower, a refuge hut, a bivouac clearing with its tents, the trail up.
      // North of it, the mountain lake and its arch dam (decision of 6 December 2026, ISLES_ARCHIPEL_ZONES §2.2 « Lac et
      // barrage »): the reservoir waded at altitude like every mountain lake, a curved wall bowed against the water, the
      // turbine hall below it, and the cordon's relay on a paved pad by the east abutment, joined to the lookout by a trail.
      {
        const arch = Math.hypot(u - 130, v + 75);
        if (Math.abs(arch - 80) < 1.6 && Math.abs(v + 75) < 38) return g("wall", 12);
        if (((u + 10) / 60) ** 2 + ((v + 75) / 35) ** 2 < 1 && arch > 81.6) return {kind: "ford", height: -0.35, base: -0.35, ground: "ford"};
        if (box(u, v, 60, 76, -86, -70)) return g("roof", 6);
        if (box(u, v, 58, 78, -66, -46)) return g("road");
        // The trail from the pad down to the lookout clearing.
        if (u > 0 && u < 60 && v > -48 && v < -6 && Math.abs(v + 6 - (u / 60) * -42) < 1.5) return g("mud");
      }
      if (Math.abs(u) < 2 && Math.abs(v) < 2) return g("pillar", 21);
      // The upper line of the cable car: stations and pylons a hunter climbs (trial « Le téléphérique »).
      for (const station of [SUMMIT_CABLE.lower, SUMMIT_CABLE.upper])
        if (Math.abs(u - station.u) <= station.half[0] && Math.abs(v - station.v) <= station.half[1]) return g("building", station.height);
      for (const [pu, pv, ph] of SUMMIT_CABLE.pylons) if (Math.abs(u - pu) <= 1 && Math.abs(v - pv) <= 1) return g("pillar", ph);
      if (box(u, v, 6, 20, -10, 3)) return g("roof", 6);
      if (box(u, v, -30, -24, 14, 18) || box(u, v, -16, -10, 22, 26) || box(u, v, -30, -24, 28, 32)) return g("roof", 3.5);
      if (Math.hypot(u + 20, v - 24) < 3) return g("rock", 0.5);
      if (d < 8 || Math.hypot(u + 20, v - 24) < 16) return g("mud");
      if (v > 4 && Math.abs(u - Math.round(8 * Math.sin(v / 12))) < 2) return g("mud");
      return null;
    }
    case "farm": {
      // Harvest Flats farm (2.7): farmhouse, barn, two silos, a walled pen, and fields in rows all around.
      if (box(u, v, -34, -12, -16, 4)) return g("roof", 6);
      if (box(u, v, 10, 40, -34, -4)) return g("roof", 9);
      if (Math.hypot(u - 54, v + 28) < 5 || Math.hypot(u - 54, v + 12) < 5) return g("pillar", 15);
      if (box(u, v, -30, 10, 20, 50)) {
        const edge = u === -30 || u === 10 || v === 20 || v === 50;
        return edge && !(v === 20 && u >= -13 && u <= -9) ? g("wall", 3) : g("mud");
      }
      if (box(u, v, -70, 80, -60, 60) || mod(u, 80) < 3 || mod(v, 120) < 3) return g("mud");
      return mod(v, 4) < 3 ? g("crop") : g("grass");
    }
    case "sawmill": {
      // Hollowpine sawmill (2.1): the mill shed and its office, stacks of logs in a muddy yard, the loading line.
      if (box(u, v, -50, 30, -44, -12)) return g("building", 9);
      if (box(u, v, 46, 66, -40, -26)) return g("roof", 3.5);
      if (v === 62 || v === 63) return Math.abs(u) <= 140 ? g("rail") : null;
      if (box(u, v, -90, 90, -70, 61)) {
        if (box(u, v, -70, 70, 2, 50) && mod(u, 14) < 10 && mod(v, 12) < 5 && hash(Math.floor(u / 14), Math.floor(v / 12), seed) < 0.75) return g("crate", 2.6);
        return g("mud");
      }
      return null;
    }
    case "observatory": {
      // Ember volcano observatory (3.1): the round dome, the seismic mast, a small annex on a stone platform, the path up.
      if (d < 14) return g("building", 9);
      if (Math.hypot(u - 24, v + 4) < 2) return g("pillar", 15);
      if (box(u, v, -32, -20, -6, 6)) return g("building", 3);
      if (d < 34) return g("rock", 0.5);
      if (v > 0 && Math.abs(u - Math.round(6 * Math.sin(v / 10))) < 2) return g("mud");
      return null;
    }
    case "geothermal": {
      // Sulfur Springs (3.2): the geothermal plant, round cooling towers, pipe runs with crossings, bath pools and the spa village.
      if (box(u, v, -60, 0, -84, -44)) return g("building", 15);
      if (Math.hypot(u - 40, v + 70) < 10 || Math.hypot(u - 70, v + 70) < 10) return g("pillar", 24);
      if (box(u, v, -80, 90, -100, -36)) return g("road");
      if (v === -30 && Math.abs(u) <= 140 && mod(u, 30) >= 4) return g("wall", 3);
      if (u === -100 && v >= -130 && v <= 40 && mod(v, 30) >= 4) return g("wall", 3);
      if (Math.hypot(u + 70, v - 70) < 18 || Math.hypot(u + 30, v - 96) < 11) return wet();
      if (Math.hypot(u + 70, v - 70) < 22 || Math.hypot(u + 30, v - 96) < 14) return g("road");
      if (box(u, v, 20, 140, 20, 130)) {
        const lu = mod(u - 20, 18), lv = mod(v - 20, 18);
        return lu < 3 || lv < 3 ? g("road") : lu >= 5 && lu < 15 && lv >= 5 && lv < 15 ? g("roof", 3.5) : null;
      }
      return null;
    }
    case "harbor": {
      // A working harbour (3.3, 13.1): quay and finger docks over the water, cranes, warehouses, boats at the berths, the harbour street behind.
      if (v >= 0) {
        if (Math.abs(u) > 180 || v > 130) return null;
        if (v < 10 || (mod(u, 60) < 5 && v < 120)) return g("road", onLand ? 0 : 0.5);
        const berth = mod(u, 60) >= 9 && mod(u, 60) < 19 && v >= 14 && v < 112 && mod(v, 32) < 24;
        return !onLand && berth && hash(Math.floor(u / 60), Math.floor(v / 32), seed) < 0.7 ? g("crate", 1.2) : null;
      }
      if (!onLand) return null;
      if (mod(u, 50) < 3 && v >= -8 && v <= -5 && Math.abs(u) <= 180) return g("pillar", 18);
      if (v > -20) return Math.abs(u) <= 200 ? g("road") : null;
      if (v >= -64 && Math.abs(u) <= 180) return mod(u, 48) < 38 ? g("building", 9) : g("road");
      if (v >= -72) return Math.abs(u) <= 180 ? g("road") : null;
      if (v >= -150 && Math.abs(u) <= 150) {
        const lu = mod(u, 24), lv = mod(v, 20);
        if (lu < 3 || lv < 3) return g("road");
        return lu >= 5 && lu < 21 && lv >= 5 && lv < 18 && hash(Math.floor(u / 24), Math.floor(v / 20), seed) < 0.85 ? g("roof", 3.5) : null;
      }
      return null;
    }
    case "church": {
      // Highland church (7.3): the nave and its bell tower, a walled graveyard with a gate and rows of graves, the ruined presbytery.
      if (box(u, v, -3, 3, -12, -6)) return g("pillar", 24);
      if (box(u, v, -9, 9, -52, -13)) return g("building", 12);
      if (box(u, v, 22, 80, -52, 20)) {
        if (u === 22 || u === 80 || v === -52 || v === 20) return u === 22 && v >= -18 && v <= -14 ? g("mud") : g("wall", 3);
        return mod(u - 22, 6) === 3 && mod(v, 5) < 2 ? g("crate", 1) : g("grass");
      }
      if (box(u, v, -72, -40, -44, -16)) return hash(u, v, seed) < 0.3 ? g("mud") : g("ruin", 4);
      if ((Math.abs(u) < 3 && v > -6) || box(u, v, -30, 21, -24, -8)) return g("mud");
      return null;
    }
    case "croft": {
      // Highland croft (7.1): a stone cottage, the sheepfold, broken dry-stone walls between the fields, the lane.
      if (box(u, v, -12, 8, -8, 4)) return g("roof", 3.5);
      if (box(u, v, 18, 36, -18, -6)) return g("roof", 3.5);
      if (d < 26 || (Math.abs(u - 3) < 2 && v > 0)) return g("mud");
      if ((mod(u, 50) === 0 && mod(v, 25) >= 5) || (mod(v, 44) === 0 && mod(u, 25) >= 5)) return g("wall", 1.5);
      return null;
    }
    case "manor": {
      // Halcyon Cay manor (8.1): the H-shaped house and its wings, the pool, the helipad, formal gardens, the walled park and its gate.
      const gate = u >= -3 && u < 3, park = box(u, v, -160, 160, -130, 195);
      if (!park) return gate && v > 0 ? g("road") : null;
      if (Math.abs(u) >= 159 || v <= -129 || v >= 194) {
        if (gate && v > 0) return g("road");
        return (u === -5 || u === -4 || u === 3 || u === 4) && v > 0 ? g("pillar", 6) : g("wall", 3);
      }
      if (box(u, v, -50, -30, -40, 40) || box(u, v, 30, 50, -40, 40) || box(u, v, -29, 29, -8, 8)) return g("building", 12);
      if (box(u, v, -90, -51, -40, -20) || box(u, v, 51, 90, -40, -20)) return g("building", 9);
      if (box(u, v, -20, 20, 18, 36)) return wet();
      if (box(u, v, -24, 24, 14, 40)) return g("sand");
      if (box(u, v, 100, 140, -110, -70)) return g("road");
      if (gate && v > 40) return g("road");
      if (box(u, v, -150, 150, 60, 185)) return mod(u, 24) < 4 || mod(v - 60, 24) < 4 ? g("sand") : g("bush");
      return null;
    }
    case "dig": {
      // Verdant dig (9.5): excavation squares inside rope cordons, the team's tents, scaffolding round a temple fragment.
      if (box(u, v, 90, 120, 40, 80)) return hash(u, v, seed) < 0.15 ? g("mud") : g("ruin", 6);
      if (((u === 87 || u === 123) && v >= 37 && v <= 83 && mod(v, 4) === 1) || ((v === 37 || v === 83) && u >= 87 && u <= 123 && mod(u, 4) === 1)) return g("pillar", 6);
      if (box(u, v, -100, 80, -40, 62)) {
        const lu = mod(u, 24), lv = mod(v, 24);
        if (lu < 2 || lv < 2) return g("sand");
        if (hash(Math.floor(u / 24), Math.floor(v / 24), seed) > 0.75) return g("sand");
        if ((lu === 2 || lu === 23 || lv === 2 || lv === 23) && !(lv === 23 && lu >= 10 && lu <= 13)) return g("wall", 1);
        return g("mud");
      }
      if (box(u, v, -100, 100, -84, -64) && mod(u, 30) < 18) return g("roof", 3.5);
      if (box(u, v, -110, 130, -95, 90)) return g("sand");
      return null;
    }
    case "pyramid": {
      // Verdant step pyramid (9.1): six 3 m tiers up to 18 m, a central stair on its front, the stone forecourt.
      const m = Math.max(Math.abs(u), Math.abs(v));
      if (m < 60) {
        const h = 3 * (6 - Math.floor(m / 10));
        return Math.abs(u) < 4 && v > 0 ? g("rock", h) : g("ruin", h);
      }
      return m < 80 ? g("rock") : null;
    }
    case "amphitheatre": {
      // Solana ancient theatre (11.4): a half-circle of stone tiers from 1.5 to 9 m facing the stage, lone columns, a ruined temple, the paved way.
      if (v <= 0 && d >= 30 && d < 102) {
        if (Math.abs(u) < 3 || Math.abs(u + v) < 3 || Math.abs(u - v) < 3) return g("mud");
        return g("ruin", 1.5 * (1 + Math.floor((d - 30) / 12)));
      }
      if (d < 30 && v <= 11) return g("sand");
      if (box(u, v, -40, 40, 12, 20)) return Math.abs(u) < 4 || Math.abs(Math.abs(u) - 24) < 3 ? g("mud") : g("ruin", 3);
      if (Math.abs(u) <= 150 && mod(u, 30) < 2 && (v === 58 || v === 59)) return g("pillar", 9);
      if (box(u, v, -150, -110, 80, 120)) return hash(u, v, seed) < 0.2 ? g("rock") : g("ruin", 6);
      if (box(u, v, -170, 170, 40, 44)) return g("mud");
      return null;
    }
    case "stilt-village": {
      // Bayou Cross on stilts (12.2): houses on piles linked by walkways above the shallow water, a few skiffs.
      if (d > R * 0.8) return null;
      const lu = mod(u, 30), lv = mod(v, 30), pick = hash(Math.floor(u / 30), Math.floor(v / 30), seed);
      if (pick < 0.72 && lu >= 6 && lu < 18 && lv >= 6 && lv < 18) return g("roof", 3.5);
      if (lu < 2 || lv < 2 || (pick < 0.72 && lu >= 10 && lu < 13 && lv >= 18)) return g("road", onLand ? 0 : 0.5);
      if (!onLand) return pick > 0.85 && lu >= 20 && lu < 26 && lv >= 4 && lv < 9 ? g("crate", 1.2) : null;
      return wet();
    }
    case "polar-station": {
      // Frost Isle polar station (13.2): modules linked by corridors, the radar dome, the mast, the garage, the snowmobile track.
      if (POLAR_MODULES.some(c => box(u, v, c - 12, c + 12, -48, -32))) return g("building", 6);
      if (box(u, v, -48, 48, -42, -38)) return g("building", 3);
      if (Math.hypot(u, v - 60) < 16) return g("building", 12);
      if (box(u, v, 89, 91, 39, 41)) return g("pillar", 30);
      if (box(u, v, -112, -72, 20, 50)) return g("building", 6);
      if (Math.abs(Math.hypot(u / 150, v / 110) - 1) < 0.035 || box(u, v, -96, -88, 51, 90)) return g("road");
      return null;
    }
    case "lodge": {
      // Halcyon lodge (14.2): the great lodge and its veranda, bungalows in an arc, the empty pool, a watchtower.
      if (box(u, v, -40, 40, -40, -10)) return g("roof", 9);
      if (box(u, v, -44, 44, -44, -6)) return g("road", 0.5);
      if (box(u, v, -20, 20, 6, 26)) return u === -20 || u === 20 || v === 6 || v === 26 ? g("rock", 0.5) : g("mud");
      for (const [cu, cv] of LODGE_BUNGALOWS) if (Math.abs(u - cu) < 7 && Math.abs(v - cv) < 6) return g("roof", 3.5);
      if (box(u, v, 109, 111, -81, -79)) return g("pillar", 12);
      if (v > 0 && Math.abs(d - 82) < 2) return g("sand");
      return null;
    }
    case "ranch": {
      // Tallgrass ranch and safari camp (14.3): ranch house, barn, corrals with troughs, the wind pump, the safari tents.
      if (box(u, v, -30, 0, -24, -2)) return g("roof", 6);
      if (box(u, v, 20, 56, -44, -12)) return g("roof", 9);
      const pen = corral(u, v, -100, -50, -60, -10) ?? corral(u, v, -100, -50, 0, 50);
      if (pen) return pen;
      if (box(u, v, 69, 70, 29, 30)) return g("pillar", 12);
      if (box(u, v, 73, 78, 28, 31)) return wet();
      if (box(u, v, 60, 160, 60, 140)) return mod(u - 60, 24) < 10 && mod(v - 60, 24) < 8 ? g("roof", 3.5) : g("sand");
      if (box(u, v, -50, 90, -60, 58) || (Math.abs(u) < 3 && v > 58)) return g("mud");
      return null;
    }
    case "wreck": {
      // Wreck of the Meridian (10.3): a cargo hull 140 tiles long lying askew on the reef, its stern castle standing higher.
      const p = u * WRECK_COS + v * WRECK_SIN, q = -u * WRECK_SIN + v * WRECK_COS, half = p > 40 ? 11 * (70 - p) / 30 : 11;
      if (p > -70 && p < 70 && Math.abs(q) < half) return p < -44 && Math.abs(q) < 9 ? g("building", 15) : g("building", 9);
      if (d < 60 && hash(u, v, seed + 5) < 0.01) return g("crate", 1.2);
      if (Math.hypot(p / 90, q / 26) < 1) return hash(u, v, seed) < 0.7 ? g("rock", 0.5) : onLand ? g("sand") : null;
      return null;
    }
  }
}
