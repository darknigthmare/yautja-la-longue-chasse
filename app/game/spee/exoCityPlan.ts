import data from './data/exoCities.json';
import {spatialHash} from './exoRelief';
import {V, add, clamp, cross, dot, mul, seedOf, unit, type StarNode} from './starCatalog';
import type {Vec3} from './solar';

/** Where the advanced peoples build. A city is part of its world like a mountain: derived from the seed,
 * never saved. The ground under it is levelled, and its walls are one height field, so a hunter climbs
 * them and runs along the roofs by the rules of any cliff. */
export const cityTuning = data;
export type CityStyle = keyof typeof data.styles;
/** A block of building: base centre, half sizes, height, and how far its walls lean in at the top. */
export type Part = {x: number; z: number; w: number; d: number; h: number; lean: number; round: boolean; from: number; seed: number};
export type LotKind = 'tour' | 'jumelles' | 'terrasses' | 'halle' | 'jardin' | 'quai';
export type Lot = {x: number; z: number; kind: LotKind; seed: number; parts: Part[]};
export type City = {
  id: string; name: string; style: CityStyle; seed: number; radius: number; level: number; ceiling: number; lat: number; lon: number; heading: number;
  up: Vec3; right: Vec3; ahead: Vec3; lots: Lot[]; grid: Map<string, Lot>;
  /** Public terminals, by the gates and on the plaza. */
  posts: {x: number; z: number}[];
};
const {pitchM: PITCH, blockM: BLOCK, blendM: BLEND} = data;
const styles = Object.keys(data.styles) as CityStyle[];

/** One world in three carries them, and never the home of the humans. */
export const hasCities = (b: Pick<StarNode, 'id' | 'kind'>) => b.id !== 'earth' && (b.kind === 'planet' || b.kind === 'moon') && spatialHash(seedOf(b.id), 7, 3, seedOf('spee-cities-v1')) < data.worlds;

function build(seed: number, radius: number, style: CityStyle) {
  const roll = (i: number, j: number, n: number) => spatialHash(i, j, n, seed), look = data.styles[style], lots: Lot[] = [], n = Math.ceil(radius / PITCH);
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const x = (i + .5) * PITCH, z = (j + .5) * PITCH, far = Math.hypot(x, z), k = far / radius;
    if (far > radius - data.edgeM - BLOCK * .72) continue;
    const r = (m: number) => roll(i, j, m), pick = r(0), heart = Math.max(0, 1 - k), parts: Part[] = [];
    // The four corners of the plaza carry the highest towers.
    const crown = far < PITCH, kind: LotKind = crown ? 'tour' : pick < .3 + .34 * heart ? 'tour' : pick < .46 + .32 * heart ? 'jumelles' : pick < .74 ? 'terrasses' : pick < .85 ? 'halle' : pick < .95 ? 'jardin' : 'quai';
    const put = (dx: number, dz: number, w: number, d: number, h: number, from = 0, round = false) =>
      parts.push({x: x + dx, z: z + dz, w: w / 2, d: d / 2, h, lean: Math.min(h / (h > 30 ? 15 : 10), .34 * Math.min(w, d)), round, from, seed: r(20 + parts.length)});
    const round = r(1) < look.round, high = look.tall * (crown ? 128 + 44 * r(2) : (34 + 104 * r(2)) * (.3 + .7 * heart));
    if (kind === 'tour') { const foot = 6 + 5 * r(3), w = 19 + 7 * r(4); put(0, 0, BLOCK, BLOCK, foot); put(3 * (r(5) - .5), 3 * (r(6) - .5), w, w, foot + high, foot, round); if (r(7) < .45) put(0, 0, w + 5, w * .5, foot + high * .55, foot); }
    if (kind === 'jumelles') { const foot = 7 + 4 * r(3), t = r(4) < .5; put(0, 0, BLOCK, BLOCK, foot); for (const e of [-1, 1]) put(t ? 8.2 * e : 0, t ? 0 : 8.2 * e, 12.5, 12.5, foot + high * (.72 + .3 * r(8 + e)), foot, round); }
    if (kind === 'terrasses') { const h = 5 + 2.5 * r(3), s = r(4) < .5 ? -1 : 1; put(0, 0, BLOCK, BLOCK, h); put(3.6 * s, 0, 22, 25, h * 2, h, round); put(5.2 * s, 2, 13, 14, h * 3.1, h * 2, round); }
    if (kind === 'halle') { put(0, 0, 30, 19, 7 + 3 * r(3)); put(0, 0, 16, 11, 12 + 3 * r(3), 7); }
    if (kind === 'quai') put(0, 0, 27, 27, 4.5, 0, true);
    lots.push({x, z, kind, seed: r(9), parts});
  }
  return lots;
}
const title = (seed: number) => {
  const at = (list: string[], n: number) => list[Math.floor(spatialHash(n, 1, 2, seed) * list.length)];
  return at(data.starts, 1) + at(data.links, 2) + at(data.ends, 3);
};
type Ground = (x: number, y: number, z: number) => number;
const memory = new Map<string, City | null>();
function survey(b: StarNode, i: number, j: number, k: number, raw: Ground, stream: Ground): City | null {
  const {cell} = data, seed = seedOf(b.id) ^ seedOf('spee-city-sites-v1'), roll = (n: number) => spatialHash(i, j, k, seed + n);
  if (roll(0) > data.share) return null;
  const at = V(cell * (i + .2 + .6 * roll(1)), cell * (j + .2 + .6 * roll(2)), cell * (k + .2 + .6 * roll(3))), up = unit(at), o = mul(up, b.radius);
  const radius = data.radiusM[0] + (data.radiusM[1] - data.radiusM[0]) * roll(4), room = radius + BLEND + 1;
  // Wholly inside its own cell: a single cell answers for any point of the ground.
  if ([[o.x, i], [o.y, j], [o.z, k]].some(([v, n]) => v - n * cell < room || (n + 1) * cell - v < room)) return null;
  const flat = Math.hypot(up.x, up.z);
  if (flat < .02) return null;
  const east = V(up.z / flat, 0, -up.x / flat), north = cross(up, east), heights = [raw(o.x, o.y, o.z)];
  for (let q = 0; q < 24; q++) {
    const a = q * Math.PI / 12, m = q % 2 ? radius * .6 : radius + BLEND * .5, p = add(add(o, east, Math.sin(a) * m), north, Math.cos(a) * m);
    // No river is built over.
    if (Math.abs(stream(p.x, p.y, p.z)) < 3) return null;
    heights.push(raw(p.x, p.y, p.z));
  }
  if (Math.max(...heights) - Math.min(...heights) > data.unevenM) return null;
  const level = heights.reduce((a, h) => a + h, 0) / heights.length, own = Math.floor(roll(5) * 0x7fffffff), heading = (2 * roll(6) - 1) * Math.PI;
  const style = styles[Math.floor(roll(7) * styles.length)], lots = build(own, radius, style), edge = radius - data.edgeM - 6;
  return {id: b.id + '/' + [i, j, k].join('/'), name: title(own), style, seed: own, radius, level, lat: Math.atan2(up.y, flat) * 180 / Math.PI, lon: Math.atan2(up.x, up.z) * 180 / Math.PI, heading,
    ceiling: Math.max(...lots.flatMap(l => l.parts.map(p => p.h))), up,
    right: add(mul(east, Math.cos(heading)), north, -Math.sin(heading)), ahead: add(mul(north, Math.cos(heading)), east, Math.sin(heading)),
    lots, grid: new Map(lots.map(l => [key(l.x, l.z), l])), posts: [[5, 5], [5, edge], [-5, -edge], [edge, -5], [-edge, 5]].map(([x, z]) => ({x, z}))};
}
const key = (x: number, z: number) => Math.floor(x / PITCH) + ',' + Math.floor(z / PITCH);

/** The city that owns a point of the ground, if any. Height and river are those of the untouched country. */
export function cityField(b: StarNode, raw: Ground, stream: Ground) {
  const {cell} = data, lived = hasCities(b);
  let i = NaN, j = NaN, k = NaN, last: City | null = null;
  const inCell = (x: number, y: number, z: number) => {
    const id = b.id + '/' + x + '/' + y + '/' + z;
    let c = memory.get(id);
    if (c === undefined) { if (memory.size > 4096) memory.clear(); memory.set(id, c = survey(b, x, y, z, raw, stream)); }
    return c;
  };
  return {
    lived, inCell,
    at(x: number, y: number, z: number) {
      if (!lived) return null;
      const u = Math.floor(x / cell), v = Math.floor(y / cell), w = Math.floor(z / cell);
      if (u !== i || v !== j || w !== k) { i = u; j = v; k = w; last = inCell(u, v, w); }
      return last;
    },
    /** Cities whose centre lies within reach of a point of the sphere, nearest first. */
    near(o: Vec3, reach: number) {
      const out: {city: City; distance: number}[] = [];
      if (!lived) return out;
      const lo = (v: number) => Math.floor((v - reach) / cell), hi = (v: number) => Math.floor((v + reach) / cell);
      for (let x = lo(o.x); x <= hi(o.x); x++) for (let y = lo(o.y); y <= hi(o.y); y++) for (let z = lo(o.z); z <= hi(o.z); z++) {
        if (Math.abs(Math.hypot(x + .5, y + .5, z + .5) * cell - b.radius) > cell * .87) continue;
        const city = inCell(x, y, z);
        if (!city) continue;
        const distance = Math.hypot(o.x - city.up.x * b.radius, o.y - city.up.y * b.radius, o.z - city.up.z * b.radius);
        if (distance <= reach) out.push({city, distance});
      }
      return out.sort((a, c) => a.distance - c.distance);
    },
  };
}
export type CityField = ReturnType<typeof cityField>;

/** Levelled ground: flat inside, back to the country over its skirts. */
export function levelled(c: City | null, b: number, x: number, y: number, z: number, natural: () => number) {
  if (!c) return natural();
  const d = Math.hypot(x - c.up.x * b, y - c.up.y * b, z - c.up.z * b), t = (d - c.radius) / BLEND;
  return t <= 0 ? c.level : t >= 1 ? natural() : c.level + (natural() - c.level) * t * t * (3 - 2 * t);
}
/** A point of the sphere in the plan of the city: x to its right, z ahead, in metres. */
export function cityLocal(c: City, v: Vec3) { return {x: dot(v, c.right), z: dot(v, c.ahead)}; }
/** The inverse, as a direction to be put back on the sphere. */
export const cityPoint = (c: City, x: number, z: number, radius: number) => add(add(mul(c.up, Math.sqrt(Math.max(0, radius * radius - x * x - z * z))), c.right, x), c.ahead, z);

/** Height of one block of building over the street. */
export function partHeight(p: Part, x: number, z: number) {
  const dx = Math.abs(x - p.x), dz = Math.abs(z - p.z), inside = p.round ? Math.min(p.w, p.d) - Math.hypot(dx, dz) : Math.min(p.w - dx, p.d - dz);
  if (inside <= 0) return 0;
  // Its lower part stands inside another block: only what rises above counts.
  return p.h * clamp(inside / p.lean, 0, 1);
}
/** Roofs and walls over the street, in metres. */
export function roofAt(c: City, x: number, z: number) {
  const lot = c.grid.get(key(x, z));
  return lot ? lot.parts.reduce((h, p) => Math.max(h, partHeight(p, x, z)), 0) : 0;
}
/** Is anything built between two points? Heights are over the street. */
export function cityBlocked(c: City, a: {x: number; y: number; z: number}, b: {x: number; y: number; z: number}) {
  const far = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(far / 1.2);
  for (let i = 1; i < n; i++) { const t = i / n; if (roofAt(c, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > a.y + (b.y - a.y) * t) return true; }
  return false;
}
/** Lowest height a ship keeps over the ground: above every roof, with a long ramp outside the walls. */
export function citySky(at: {city: City; distance: number} | null) {
  if (!at) return 0;
  const t = clamp(1 - (at.distance - at.city.radius) / data.liftM, 0, 1);
  return (at.city.ceiling + data.ceilingM) * t * t * (3 - 2 * t);
}
/** Heading on the ground, turned into the plan: 0 looks ahead, a quarter turn looks right. */
export function cityYaw(c: City, frame: {north: Vec3; east: Vec3}, heading: number) {
  const v = add(mul(frame.north, Math.cos(heading)), frame.east, Math.sin(heading));
  return Math.atan2(dot(v, c.right), dot(v, c.ahead));
}
