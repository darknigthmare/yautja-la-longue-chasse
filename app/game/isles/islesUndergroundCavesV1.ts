/**
 * The Isles V1 · lava tunnels and caves (kinds "lava" and "cave"): generator of the tiles of a place of
 * app/game/data/islesUndergroundCavesV1.json. Pure and deterministic. Design: ISLES_MONDE_VIVANT_20261128.md, section 13.
 *
 * A place is drawn from its `layout` (data, never code): rooms (ellipses with a rough, star-shaped outline, a floor
 * height and a terraced relief), tunnels between two rooms (polylines whose floor ramps between the heights of their ends
 * by steps of 0.5 m), rivers of lava or water (lava sunk 1 m under its floor, water at sea level with fords), props and
 * decors (glyph pillars, painted stones, timber props, stalagmites). Every tile outside a room or a tunnel is solid rock
 * (null): the high walls of the galleries. The seed only moves outlines, widths and decors; the plan is the one of the data.
 */
import type {IslesTileKindV1} from "./islesMapV1";
import type {IslesWorldTileV1} from "./islesArchipelagoFeaturesV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";

/** A room of a cave: centre and radii in tiles, floor height in metres. */
export interface IslesCaveRoomV1 {
  id: string; label: string; at: [number, number]; r: [number, number]; h: number;
  /** Ground of the floor (default: the layout's). */
  floor?: IslesTileKindV1;
  /** Amplitude of the terraced relief of the floor, metres (default 0). */
  relief?: number;
  /** Roughness of the outline, a fraction of the radius (default 0.1). */
  rough?: number;
  /** A great room: the tests require a way to it from the spawn without crossing lava. */
  big?: boolean;
  /** Decor drawn by the generator: glyph pillars and carved stones, stalagmites, painted stones. */
  decor?: "glyphs" | "stalagmites" | "paintings";
  /** A low guard-rail along the lava rivers inside the room (rooms open to tourists). */
  rail?: boolean;
}

/** A tunnel from one room to another, by optional waypoints [u, v] or [u, v, h]. */
export interface IslesCaveTunnelV1 {
  from: string; to: string; via?: number[][];
  /** Half-width in tiles. */
  w: number;
  floor?: IslesTileKindV1;
  /** Narrow passages: [t0, t1, halfWidth] with t a fraction of the length. */
  narrow?: [number, number, number][];
  /** Timber props of a mine along both walls. */
  timbers?: boolean;
  /** Mine rails along the axis. */
  rails?: boolean;
}

/** A river of lava or water along a polyline; crossings are capsules [u0, v0, u1, v1, r] left dry (bridge or ford). */
export interface IslesCaveRiverV1 { kind: "lava" | "water"; path: [number, number][]; w: number; crossings?: [number, number, number, number, number][] }

/** A prop: a box of tiles [u0, v0, u1, v1] (bounds included) of a structure kind, `h` metres above the floor. */
export interface IslesCavePropV1 { kind: IslesTileKindV1; box: [number, number, number, number]; h: number; label?: string }

/** The layout of a cave or lava-tunnel place. */
export interface IslesCaveLayoutV1 {
  floor: IslesTileKindV1;
  /** A second ground mixed in patches (cosmetic). */
  patch?: IslesTileKindV1;
  rooms: IslesCaveRoomV1[]; tunnels: IslesCaveTunnelV1[]; rivers?: IslesCaveRiverV1[]; props?: IslesCavePropV1[];
}

/** Lava lies `lavaDepth` under its floor; water and fords at the sea level of the swimming rule (waterLevel 0). */
export const ISLES_CAVE_TUNING_V1 = {lavaDepth: 1, waterHeight: -1.2, fordHeight: -0.35, railHeight: 1.1, pillarHeight: 4,
  timberHeight: 3.5, stalagmiteHeight: 3, stoneHeight: 1.5, heightStep: 0.5, tunnelWobble: 0.18, reliefCell: 14, timberSpacing: 8} as const;

const mod = (a: number, n: number) => ((a % n) + n) % n;
function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise in [0, 1]. */
function noise(x: number, z: number, seed: number): number {
  const x0 = Math.floor(x), z0 = Math.floor(z), fx = x - x0, fz = z - z0;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(x0, z0, seed), b = hash(x0 + 1, z0, seed), c = hash(x0, z0 + 1, seed), d = hash(x0 + 1, z0 + 1, seed);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
const quantize = (h: number) => Math.round(h / ISLES_CAVE_TUNING_V1.heightStep) * ISLES_CAVE_TUNING_V1.heightStep;
const tile = (kind: IslesTileKindV1, height: number): IslesWorldTileV1 => ({kind, height, base: height, ground: kind});

/** Closest point of a polyline: distance, arc position and total length. */
function nearest(points: number[][], u: number, v: number): {d: number; s: number; length: number} {
  let best = Infinity, at = 0, run = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1e-9;
    const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - az) * dz) / (len * len)));
    const d = Math.hypot(u - ax - dx * t, v - az - dz * t);
    if (d < best) { best = d; at = run + t * len; }
    run += len;
  }
  return {d: best, s: at, length: run};
}
const inCapsule = (c: readonly number[], u: number, v: number, margin = 0) => nearest([[c[0], c[1]], [c[2], c[3]]], u, v).d <= c[4] + margin;

interface PreparedTunnelV1 { spec: IslesCaveTunnelV1; points: number[][]; profile: [number, number][]; phase: number }
interface PreparedV1 { rooms: {spec: IslesCaveRoomV1; phase: [number, number]}[]; tunnels: PreparedTunnelV1[] }

/** Radius of an ellipse room along a direction, with its roughness margin. */
function reach(room: IslesCaveRoomV1, dx: number, dz: number): number {
  const len = Math.hypot(dx, dz) || 1, cx = dx / len, cz = dz / len;
  return (1 + (room.rough ?? 0.1)) / Math.hypot(cx / room.r[0], cz / room.r[1]);
}

/** Geometry derived from a layout and a seed: a pure function of both, memoised by layout object and seed. */
const preparedCache = new WeakMap<object, Map<number, PreparedV1>>();
function prepare(layout: IslesCaveLayoutV1, seed: number): PreparedV1 {
  let bySeed = preparedCache.get(layout);
  if (!bySeed) { bySeed = new Map(); preparedCache.set(layout, bySeed); }
  const cached = bySeed.get(seed);
  if (cached) return cached;
  const byId = new Map(layout.rooms.map(room => [room.id, room]));
  const rooms = layout.rooms.map((spec, i) => ({spec, phase: [hash(i, 11, seed) * Math.PI * 2, hash(i, 13, seed) * Math.PI * 2] as [number, number]}));
  const tunnels = layout.tunnels.map((spec, i): PreparedTunnelV1 => {
    const a = byId.get(spec.from), b = byId.get(spec.to);
    if (!a || !b) throw new Error("Tunnel vers une salle inconnue : " + spec.from + " → " + spec.to);
    const points: number[][] = [[a.at[0], a.at[1], a.h], ...(spec.via ?? []), [b.at[0], b.at[1], b.h]];
    // The floor is level inside both end rooms and ramps between their edges, through the heights the waypoints give.
    const arcs = [0];
    for (let k = 1; k < points.length; k++) arcs.push(arcs[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]));
    const last = points.length - 1, length = arcs[last];
    const start = Math.min(length * 0.45, reach(a, points[1][0] - a.at[0], points[1][1] - a.at[1]));
    const end = Math.max(length * 0.55, length - reach(b, points[last - 1][0] - b.at[0], points[last - 1][1] - b.at[1]));
    const profile: [number, number][] = [[0, a.h], [start, a.h]];
    for (let k = 1; k < last; k++) if (points[k].length > 2 && arcs[k] > start && arcs[k] < end) profile.push([arcs[k], points[k][2]]);
    profile.push([end, b.h], [length, b.h]);
    return {spec, points, profile, phase: hash(i, 17, seed) * Math.PI * 2};
  });
  const prepared = {rooms, tunnels};
  bySeed.set(seed, prepared);
  return prepared;
}
function along(profile: [number, number][], s: number): number {
  for (let k = 1; k < profile.length; k++) {
    if (s <= profile[k][0]) {
      const [s0, h0] = profile[k - 1], [s1, h1] = profile[k];
      return s1 - s0 < 1e-9 ? h1 : h0 + (h1 - h0) * (s - s0) / (s1 - s0);
    }
  }
  return profile[profile.length - 1][1];
}

/** Tile of a cave or a lava tunnel at (u, v), or null for solid rock. */
export function islesUndergroundCavesTileV1(place: IslesUndergroundPlaceV1, u: number, v: number, seed: number): IslesWorldTileV1 | null {
  const layout = place.layout as unknown as IslesCaveLayoutV1 | undefined;
  if (!layout || u < 0 || v < 0 || u >= place.size[0] || v >= place.size[1]) return null;
  const T = ISLES_CAVE_TUNING_V1, geo = prepare(layout, seed);
  const cu = u + 0.5, cv = v + 0.5;

  // Rooms: the highest floor of the rooms that hold the tile (a ledge over a hall, a gallery over a canyon).
  let height = -Infinity, ground: IslesTileKindV1 = layout.floor, room: IslesCaveRoomV1 | null = null, roomD = 0;
  for (let i = 0; i < geo.rooms.length; i++) {
    const {spec, phase} = geo.rooms[i];
    const nx = (cu - spec.at[0]) / spec.r[0], nz = (cv - spec.at[1]) / spec.r[1], d = Math.hypot(nx, nz), angle = Math.atan2(nz, nx);
    const edge = 1 + (spec.rough ?? 0.1) * (0.6 * Math.sin(3 * angle + phase[0]) + 0.4 * Math.sin(5 * angle + phase[1]));
    if (d > edge) continue;
    // Terraced relief, fading to the plain floor height towards the edge so that tunnels and ledges meet it level.
    const fade = Math.max(0, Math.min(1, (0.8 - d) / 0.35));
    const h = spec.h + (spec.relief ? quantize(spec.relief * (2 * noise(cu / T.reliefCell, cv / T.reliefCell, seed + 31 * i) - 1) * fade) : 0);
    if (h > height) { height = h; ground = spec.floor ?? layout.floor; room = spec; roomD = d / edge; }
  }
  // Tunnels, where no room holds the tile.
  let tunnel: PreparedTunnelV1 | null = null, tunnelD = 0, tunnelS = 0, tunnelW = 0;
  if (!room) {
    for (const prepared of geo.tunnels) {
      const near = nearest(prepared.points, cu, cv), t = near.s / (near.length || 1);
      const narrow = prepared.spec.narrow?.find(([t0, t1]) => t >= t0 && t <= t1);
      const w = narrow ? narrow[2] : prepared.spec.w * (1 + T.tunnelWobble * Math.sin(near.s / 9 + prepared.phase));
      if (near.d > w) continue;
      const h = quantize(along(prepared.profile, near.s));
      if (h > height) { height = h; ground = prepared.spec.floor ?? layout.floor; tunnel = prepared; tunnelD = near.d; tunnelS = near.s; tunnelW = w; }
    }
  }
  if (!room && !tunnel) return null;
  if (layout.patch && noise(cu / 9, cv / 9, seed + 7) > 0.68) ground = layout.patch;

  // Rivers: lava sunk under the floor, water at sea level; crossings stay dry (a basalt bridge, a ford).
  let nearRiver = false;
  for (const river of layout.rivers ?? []) {
    const d = nearest(river.path, cu, cv).d;
    if (d <= river.w + 2) nearRiver = true;
    if (d <= river.w) {
      if (river.crossings?.some(c => inCapsule(c, cu, cv))) return river.kind === "water" ? tile("ford", T.fordHeight) : tile("rock", height);
      return river.kind === "lava" ? tile("lava", height - T.lavaDepth) : tile("water", T.waterHeight);
    }
    if (river.kind === "lava" && room?.rail && d <= river.w + 1 && !river.crossings?.some(c => inCapsule(c, cu, cv, 1.5))) return tile("wall", height + T.railHeight);
  }

  // Props of the data, then the decors of the generator, away from the rivers.
  for (const prop of layout.props ?? []) {
    const [u0, v0, u1, v1] = prop.box;
    if (u >= u0 && u <= u1 && v >= v0 && v <= v1) return tile(prop.kind, height + prop.h);
  }
  if (room?.decor && !nearRiver) {
    const spec = room;
    if (spec.decor === "glyphs" || spec.decor === "paintings") {
      // Glyph pillars on a ring with carved stones between them; painted stones alone on the outer ring.
      const count = spec.decor === "glyphs" ? 12 : 9;
      for (let k = 0; k < count; k++) {
        const angle = (k / count) * Math.PI * 2, half = angle + Math.PI / count;
        if (spec.decor === "glyphs" && u === Math.floor(spec.at[0] + 0.6 * spec.r[0] * Math.cos(angle))
          && v === Math.floor(spec.at[1] + 0.6 * spec.r[1] * Math.sin(angle))) return tile("pillar", height + T.pillarHeight);
        if (u === Math.floor(spec.at[0] + 0.78 * spec.r[0] * Math.cos(half)) && v === Math.floor(spec.at[1] + 0.78 * spec.r[1] * Math.sin(half))) return tile("ruin", height + T.stoneHeight);
      }
    } else if (roomD > 0.25 && roomD < 0.75 && mod(u, 5) === 0 && mod(v, 5) === 0 && hash(u, v, seed + 3) < 0.35) {
      return tile("pillar", height + T.stalagmiteHeight);
    }
  }
  if (tunnel && !nearRiver) {
    if (tunnel.spec.timbers && tunnelW >= 2.4 && tunnelD >= tunnelW - 1.2 && mod(Math.round(tunnelS), T.timberSpacing) === 0) return tile("pillar", height + T.timberHeight);
    if (tunnel.spec.rails && tunnelD < 0.75) ground = "rail";
  }
  return tile(ground, height);
}
