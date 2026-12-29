import data from './data/exoReserve.json' with {type: 'json'};
import {riverBed} from './exoRelief';
import {padLevel,apron} from './convoyPad';
import {flood} from './marshBanks';
import {aboveStation,stations} from './regionalStations';
import {aboveVillage,outerM} from './regionalLand';
import {regionalHeight,bridgeFloor} from './regionalRelief';
import {BLOCKS, HOME, ZIGGURAT, zigguratStep} from './exoHome';
import {Pyramid} from './exoPyramid';
import type {StarNode} from './starCatalog';

/** The reserves of the clans, as open countries laid on real planets: relief, water, trails and works are one
 * height field, so that every rule of the planets (walk, climb, leap, weather, beasts, mounts) holds there too.
 * Local plan: x to the east, z to the south, metres from the centre. */
export const RESERVE_ID = data.system.id;
export const reserveData = data;
type XZ = [x: number, z: number];
export type ReserveWorkKind = 'wall' | 'arch' | 'gantry' | 'shelf' | 'deck' | 'palisade' | 'trunk' | 'stone' | 'idol' | 'fallen' | 'relay' | 'beacon' | 'slab' | 'fin' | 'cargo' | 'ice' | 'wreck' | 'vent' | 'drill' | 'bones' | 'nest'
  | 'tier' | 'rampart' | 'tribune' | 'blade' | 'stele' | 'tilt' | 'kerb' | 'pods' | 'spire' | 'vault' | 'panel' | 'cradle' | 'coffin' | 'lid' | 'deck'
  | 'pyramid'
  | 'cage' | 'sail' | 'camp' | 'post' | 'digger' | 'track' | 'snag'
  | 'block' | 'hall' | 'ziggurat' | 'rim' | 'parapet' | 'stair' | 'bulwark' | 'guard' | 'banner' | 'brazier' | 'bust' | 'leg' | 'berth';
/** Along a path the third number is the height over the ground. */
export type ReserveWork = {kind: ReserveWorkKind; at?: XZ; path?: number[][]; ring?: number[]; from?: number; to?: number; r?: number; w?: number; d?: number; h?: number; turn?: number;
  /** Metres over the ground: it only dresses the place, nobody stands on it. `tilt`: degrees, for what hangs askew. */ air?: number; tilt?: number; /** Which stack of blocks; for a rack of pods, the sum of 1, 2, 4, 8 for the bays that hold a body of their own. */ form?: number; /** What crowns the roof of a hall. */ crest?: string};
type Stroke = {path?: number[][]; at?: number[]; r?: number[]; w?: number; h: number; soft: number};
export type ReserveHazard = {kind: 'sinkhole' | 'thorns' | 'shards' | 'steam'; at: XZ; r: number; dps: number};
export type ReservePlace = {id: string; name: string; at: XZ; r: number; note: string};
export type ReserveTrail = {name: string; high?: boolean; path: (number[] | [string])[]};
export type ReserveWorld = {
  id: string; body: string; name: string; biome: 'jungle' | 'desert' | 'ice'; signature: string; accent: string; palette: string[]; summary: string; temperatureK: number;
  radius: number; spin: number; lat: number; lon: number; level: number; reach: number; blend: number; rough: number;
  land: Stroke[]; /** Great stairs: the third number is the level, over that of the country. */ ramps?: {path: number[][]; w: number; /** Width of its shoulders, in metres. */ soft?: number}[];
  /** What runs in the rivers of this world is melted rock. */ molten?: {width: number; hues: [string, string]; glow: number}; water: {path?: number[][]; at?: number[]; r?: number[]}[]; places: ReservePlace[]; trails: ReserveTrail[];
  drops: {id: string; label: string; at: XZ}[]; ship: XZ; escape: XZ; works: ReserveWork[]; hazards: ReserveHazard[];
  /** A city stands here: the sky keeps this cover and this wind, the ground is paved, and nothing wild, dated or dug comes near. */ settled?: {cover: number; fog: number; wind: number};
  grove: {kind: 'trunk' | 'fin' | 'ice'; count: number; r: number[]; h: number[]; clear: number; /** Nothing wild grows nearer to the centre. */ from?: number}; plants: {kind: string; near: string; count: number}[];
  /** Worlds that turn close by, seen from the ground. */
  skies?: {id: string; name: string; kind: 'moon' | 'gas-giant'; biome: string; radius: number; axis: number; phase: number; inclination: number; summary: string; accent: string; /** Where the hunt waits to see it: degrees from the north, then above the horizon. */ stands: [number, number]}[];
};
export const RESERVES = data.worlds as unknown as readonly ReserveWorld[];
/** The arena of the clans: the same kind of open country, where nobody is hunted. `council`: where bouts are called. */
export const ARENA = data.arena as unknown as ReserveWorld & {council: XZ; moon: {id: string; name: string; radius: number; axis: number; summary: string; accent: string}};
/** In the order in which they were settled: a newcomer never moves the others. */
const SETTLED = [...RESERVES.slice(0, 4), ARENA, ...RESERVES.slice(4)];
export const reserveById = (id: string) => RESERVES.find(w => w.id === id);

const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = (t: number) => t * t * (3 - 2 * t);
const step = (v: number, a: number, b: number) => smooth(clamp((v - a) / (b - a)));
type Vec = {x: number; y: number; z: number};
/** One straight piece of anything long. `a` and `b`: height or half width at each end. */
type Seg = {x: number; z: number; dx: number; dz: number; l2: number; a: number; b: number; w: number; round: boolean};
const seg = (p: number[], q: number[], w = 0, round = false): Seg => ({x: p[0], z: p[1], dx: q[0] - p[0], dz: q[1] - p[1], l2: (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1e-9, a: p[2] ?? 0, b: q[2] ?? p[2] ?? 0, w, round});
const segs = (path: number[][], w = 0, round = false) => path.slice(1).map((q, i) => seg(path[i], q, w, round));
/** Of the last `far2`: the share along the piece, and how much of it lies past its end. */
let along = 0, past = 0;
const far2 = (s: Seg, x: number, z: number) => { const u = x - s.x, v = z - s.z, o = (u * s.dx + v * s.dz) / s.l2, t = along = clamp(o); past = Math.abs(o - t); return (u - t * s.dx) ** 2 + (v - t * s.dz) ** 2; };
/** One thing that stands: an oriented block or a round one. `low` is the share of the height left at its tail. */
type Solid = {x: number; z: number; c: number; s: number; w: number; d: number; h: number; low: number; round: boolean; lean: number};

/** Height profile of each round thing: how far its side leans in, and how wide its foot is. */
const LEAN: Partial<Record<ReserveWorkKind, number>> = {trunk: .5, stone: .5, idol: .5, fin: .8, ice: .6, relay: 1, beacon: .4, bones: 1.2, nest: .5, fallen: .7, blade: 1.6, stele: .35, tilt: 1.4, kerb: .3, cage: .3, post: .3, track: .6, snag: .3, block: .35, hall: .5, ziggurat: .3, guard: .5, bust: .5, leg: .5, banner: .1, brazier: .2};
const FLAT = new Set<ReserveWorkKind>(['parapet', 'bulwark', 'gantry', 'deck', 'arch', 'shelf', 'tier', 'rampart']);
const WIDE: Partial<Record<ReserveWorkKind, number>> = {palisade: .9};
/** The points of a long work, rings included: x, z, height over the ground. */
export function workPath(w: ReserveWork): number[][] {
  if (w.ring) {
    const [x, z, r] = w.ring, from = w.from!, to = w.to!, n = Math.max(2, Math.round((to - from) / 9));
    return Array.from({length: n + 1}, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + r * Math.sin(a), z - r * Math.cos(a), w.h!]; });
  }
  return w.path!.map(p => [p[0], p[1], p[2] ?? w.h ?? 3]);
}
export const workWidth = (w: ReserveWork) => w.w ?? WIDE[w.kind] ?? 3;
function solidOf(w: ReserveWork): Solid {
  const a = (w.turn ?? 0) * Math.PI / 180, box = w.w !== undefined, fallen = w.kind === 'fallen';
  return {x: w.at![0], z: w.at![1], c: Math.cos(a), s: Math.sin(a), w: box ? w.w! / 2 : fallen ? w.r! * 1.55 : w.r!, d: box ? w.d! / 2 : fallen ? w.r! * .62 : w.r!, h: w.h!, low: fallen ? .3 : w.kind === 'tilt' ? .06 : w.kind === 'relay' || w.kind === 'bones' ? .45 : 1, round: !box && !fallen, lean: LEAN[w.kind] ?? .4};
}

/** Where the dead trees of a camp stand, around its middle. */
export const campRing = (r: number) => Array.from({length: 11}, (_, i) => { const a = i / 11 * Math.PI * 2 * .86 + .5, d = r * (.8 + .2 * Math.sin(i * 2.7)); return {x: Math.sin(a) * d, z: Math.cos(a) * d}; });
/** Steady draws, the same in every session. */
export function reserveRoll(seed: number) { let h = seed >>> 0; return () => { h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0; let t = h; t = Math.imul(t ^ t >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; }; }

export class ReserveCountry {
  readonly up: Vec; readonly east: Vec; readonly north: Vec;
  readonly radius: number; readonly reach: number; readonly edge: number;
  /** Every trail with the coordinates of its places filled in. */
  readonly trails: {name: string; high: boolean; from: string; to: string; path: number[][]}[];
  /** Wild trunks, fins or blocks between the places. */
  readonly grove: ReserveWork[] = [];
  /** The old pyramid of this country: rooms under a hill, with walls that move. */
  tomb: Pyramid | null = null;
  private readonly land: {segs: Seg[]; at?: number[]; r: number[]; h: number; soft: number}[];
  private readonly water: {segs: Seg[]; at?: number[]; r?: number[]}[];
  private readonly stairs: {seg: Seg; w: number}[];
  private readonly ramps: {segs: Seg[]; w: number; soft: number}[];
  private readonly cells = new Map<number, {paths: Seg[]; long: Seg[]; solids: Solid[]}>();
  private static readonly none = {paths: [] as Seg[], long: [] as Seg[], solids: [] as Solid[]};
  private readonly foundation?:number[];
  constructor(readonly world: ReserveWorld) {
    const rad = Math.PI / 180, a = world.lat * rad, b = world.lon * rad;
    this.up = {x: Math.cos(a) * Math.sin(b), y: Math.sin(a), z: Math.cos(a) * Math.cos(b)};
    this.east = {x: Math.cos(b), y: 0, z: -Math.sin(b)};
    this.north = {x: this.up.y * this.east.z, y: this.up.z * this.east.x - this.up.x * this.east.z, z: -this.up.y * this.east.x};
    this.radius = world.radius; this.reach = world.reach;
    this.edge = (world===HOME?outerM:world.reach)+world.blend;
    const at = (p: number[] | [string]) => typeof p[0] === 'string' ? this.place(p[0]).at : p as number[];
    this.trails = world.trails.map(t => ({name: t.name, high: !!t.high, from: t.path[0][0] as string, to: t.path[t.path.length - 1][0] as string, path: t.path.map(at)}));
    this.land = world.land.map(s => ({segs: s.path ? segs(s.path) : [], at: s.at, r: s.r ?? [s.w!, s.w!], h: s.h, soft: s.soft}));
    this.water = world.water.map(s => ({segs: s.path ? segs(s.path) : [], at: s.at, r: s.r}));
    this.stairs = world.works.filter(w => w.kind === 'stair').flatMap(w => segs(workPath(w)).map(seg => ({seg, w: w.w!})));
    this.ramps = (world.ramps ?? []).map(r => ({segs: segs(r.path), w: r.w, soft: r.soft ?? .6}));
    for (const t of this.trails) for (const s of segs(t.path)) this.lay(s, data.country.trailM + 9, 'paths');
    for (const w of world.works) this.build(w);
    this.seedGrove();
    // Read the original planetary datum first. At the end of the river
    // the valley floor is 44 metres below the upper streets.
    if(world===HOME)this.foundation=stations.map(({at:p})=>this.height(p.x,p.z,0,0)-riverBed(this.stream(p.x,p.z)));
  }
  place(id: string) { return this.world.places.find(p => p.id === id)!; }
  private build(w: ReserveWork) {
    if (w.kind === 'camp') for (const {x, z} of campRing(w.r!)) this.build({kind: 'snag', at: [w.at![0] + x, w.at![1] + z], r: .5, h: 6});
    if (w.air !== undefined) return;
    if (w.kind === 'pyramid') { this.tomb = new Pyramid(w.at!); return; }
    if (w.kind === 'block' && w.form !== undefined || w.kind === 'ziggurat' && w.w! > w.h!) {
      const a = (w.turn ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), put = (x: number, z: number, hw: number, hd: number, h: number, turn = 0, low = 1) => { const at = solidOf({kind: w.kind, at: [w.at![0] + x * c - z * s, w.at![1] + x * s + z * c], w: hw * 2, d: hd * 2, h, turn: (w.turn ?? 0) + turn}); at.low = low; this.lay(at, Math.hypot(hw, hd), 'solids'); };
      if (w.kind === 'block') { for (const [hw, hd, h, x, z] of BLOCKS[w.form!]) put(x * w.r!, z * w.r!, hw * w.r!, hd * w.r!, h * w.r!); return; }
      for (let i = 0; i < ZIGGURAT.steps; i++) { const t = zigguratStep(w, i); put(0, 0, t.half, t.half, t.h); }
      const foot = w.w! * (.5 + ZIGGURAT.foot), head = zigguratStep(w, ZIGGURAT.steps - 1).half, run = (foot - head) / 2; put(0, head + run, run, w.w! * ZIGGURAT.stair / 2, w.h! + .15, -90, .01); return;
    }
    if (w.at) { const s = solidOf(w); this.lay(s, Math.hypot(s.w, s.d), 'solids'); return; }
    const width = workWidth(w) / 2; for (const s of segs(workPath(w), width, !FLAT.has(w.kind))) this.lay(s, width, 'long');
  }
  private cell(i: number, j: number) { return (i + 512) * 1024 + j + 512; }
  private lay(s: Seg | Solid, margin: number, kind: 'paths' | 'long' | 'solids') {
    const M = data.country.cellM, x1 = s.x + ('dx' in s ? s.dx : 0), z1 = s.z + ('dz' in s ? s.dz : 0);
    for (let i = Math.floor((Math.min(s.x, x1) - margin) / M); i <= Math.floor((Math.max(s.x, x1) + margin) / M); i++) for (let j = Math.floor((Math.min(s.z, z1) - margin) / M); j <= Math.floor((Math.max(s.z, z1) + margin) / M); j++) {
      const k = this.cell(i, j), c = this.cells.get(k) ?? this.cells.set(k, {paths: [], long: [], solids: []}).get(k)!; (c[kind] as (Seg | Solid)[]).push(s);
    }
  }
  private here(x: number, z: number) { const M = data.country.cellM; return this.cells.get(this.cell(Math.floor(x / M), Math.floor(z / M))) ?? ReserveCountry.none; }
  private seedGrove() {
    const {count, r, h, clear, kind, from = 0} = this.world.grove, roll = reserveRoll(this.world.radius), {reach} = this;
    for (let n = 0; n < count * 6 && this.grove.length < count; n++) {
      const a = roll() * Math.PI * 2, d = Math.sqrt(roll()) * (reach + 60), x = Math.sin(a) * d, z = Math.cos(a) * d, k = roll() ** 1.8, t = Math.round(roll() * 360), size = r[0] + (r[1] - r[0]) * k;
      if (d < from || this.tomb?.covers(x, z, size + clear) || this.calm(x, z) > .02 || Math.abs(this.stream(x, z)) < 1.7 || this.world.places.some(p => Math.hypot(x - p.at[0], z - p.at[1]) < p.r + clear) || this.world.works.some(w => w.at && Math.hypot(x - w.at[0], z - w.at[1]) < size + 12) || this.world.works.some(w => !w.at && segs(workPath(w)).some(s => far2(s, x, z) < (clear + size) ** 2)) ||
        this.grove.some(g => Math.hypot(x - g.at![0], z - g.at![1]) < g.r! + size + clear * .8)) continue;
      const g: ReserveWork = {kind, at: [Math.round(x * 10) / 10, Math.round(z * 10) / 10], r: Math.round(size * 100) / 100, h: Math.round((h[0] + (h[1] - h[0]) * (.55 * k + .45 * roll())) * 10) / 10, turn: t};
      this.grove.push(g);
    }
    for (const g of this.grove) this.build(g);
  }

  /** Coordinates in the plan of a point of the sphere, and how far it is from the centre. */
  local(x: number, y: number, z: number) {
    const {up, east, north, radius} = this, u = x - up.x * radius, v = y - up.y * radius, w = z - up.z * radius;
    return {x: u * east.x + v * east.y + w * east.z, z: -(u * north.x + v * north.y + w * north.z), far: Math.sqrt(u * u + v * v + w * w)};
  }
  /** The inverse: latitude and longitude of a point of the plan. */
  point(x: number, z: number) {
    const {up, east, north, radius} = this, k = Math.sqrt(radius * radius - x * x - z * z), rad = Math.PI / 180;
    const p = {x: up.x * k + east.x * x - north.x * z, y: up.y * k + east.y * x - north.y * z, z: up.z * k + east.z * x - north.z * z};
    return {lat: Math.atan2(p.y, Math.hypot(p.x, p.z)) / rad, lon: Math.atan2(p.x, p.z) / rad};
  }
  /** 1 in the country, 0 where the wild planet is untouched. */
  weight(far: number) { return 1 - step(far, this.world===HOME?outerM:this.reach, this.edge); }
  /** How trodden the ground is: 1 on trails and in the places. */
  calm(x: number, z: number) {
    if(this.world===HOME&&apron(x,z)<=2)return 1;
    const {trailM, placeSoftM} = data.country; let f = 0;
    for (const p of this.world.places) { const d = Math.hypot(x - p.at[0], z - p.at[1]); if (d < p.r + placeSoftM) f = Math.max(f, 1 - step(d, p.r * .7, p.r + placeSoftM)); }
    for (const s of this.here(x, z).paths) f = Math.max(f, 1 - step(Math.sqrt(far2(s, x, z)), trailM * .5, trailM + 8));
    return f;
  }
  /** Distance to the water, in half widths: under 1 one wades. */
  stream(x: number, z: number) {
    let best = this.world===HOME?flood(x,z):9;
    for (const w of this.water) {
      if (w.at) { const [rx, rz] = w.r!; best = Math.min(best, Math.hypot((x - w.at[0]) / rx, (z - w.at[1]) / rz) ** 3); }
      for (const s of w.segs) { const d = far2(s, x, z), half = s.a + (s.b - s.a) * along; if (d < (half * 9) ** 2) best = Math.min(best, Math.sqrt(d) / half); }
    }
    return best;
  }
  /** Height of the ground. `knoll` and `lump` are the rough of the planet itself, in metres. */
  height(x: number, z: number, knoll: number, lump: number) {
    let h = this.world.level;
    for (const s of this.land) {
      let d = 9;
      if (s.at) d = Math.hypot((x - s.at[0]) / s.r[0], (z - s.at[1]) / s.r[1]); else for (const g of s.segs) d = Math.min(d, Math.sqrt(far2(g, x, z)) / s.r[0]);
      if (d < 1) h += s.h * (1 - step(d, 1 - s.soft, 1));
    }
    let laid = 0;
    for (const r of this.ramps) for (const g of r.segs) {
      const d = Math.sqrt(far2(g, x, z)), y = g.a + (g.b - g.a) * along; if (d >= r.w) continue;
      // The landing melts into the ground beyond the last step.
      const k = smooth(clamp((r.w - d) / (r.soft + Math.min(r.w * .6, 3 * past * Math.sqrt(g.l2)))));
      laid = Math.max(laid, k); h += (this.world.level + y - h) * k;
    }
    const wild = (1 - .86 * this.calm(x, z)) * (1 - laid), water = Math.abs(this.stream(x, z));
    const raw=h + knoll * this.world.rough * wild + lump * wild * (water < 2 ? .1 + .45 * water : 1);
    if(!this.foundation)return raw;
    const road=padLevel(x,z,regionalHeight(x,z,raw,this.world.level,this.foundation,water),this.world.level);
    // Generic terrain subtracts the depth of a river bed. Here the
    // causeway was already built to the final grade of the submerged road.
    return water<2.1&&flood(x,z)<2.1?road+riverBed(water):road;
  }
  /** How far the drawn earth sinks here, so that it never shows through the steps laid over it. */
  under(x: number, z: number) { return this.stairs.some(s => Math.sqrt(far2(s.seg, x, z)) < s.w / 2 - .4 && !past) ? .34 : 0; }
  /** How far under a roof one stands: 0 in the open, 1 two metres inside. */
  roof(x: number, z: number) {
    let k = this.tomb?.roof(x, z) ?? 0;
    for (const w of this.world.works) if (w.kind === 'lid') { const a = (w.turn ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), u = x - w.at![0], v = z - w.at![1]; k = Math.max(k, clamp(Math.min(w.w! / 2 - Math.abs(u * c + v * s), w.d! / 2 - Math.abs(v * c - u * s)) / 2)); }
    return k;
  }
  /** Metres from the ground to the lowest stone overhead; the sky is Infinity. */
  ceiling(x: number, z: number) {
    let h = this.tomb?.ceiling(x, z) ?? Infinity;
    for (const w of this.world.works) if (w.kind === 'lid') { const a = (w.turn ?? 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), u = x - w.at![0], v = z - w.at![1]; if (Math.abs(u * c + v * s) < w.w! / 2 && Math.abs(v * c - u * s) < w.d! / 2) h = Math.min(h, w.air!); }
    return h;
  }
  /** Is anything built within `m` metres? */
  near(x: number, z: number, m: number) { return this.top(x, z) > 0 || this.top(x + m, z) > 0 || this.top(x - m, z) > 0 || this.top(x, z + m) > 0 || this.top(x, z - m) > 0; }
  /** Ground and works together, without the small lumps: what people see over and walk on. */
  floor(x: number, z: number) { return this.height(x, z, 0, 0) + this.top(x, z) - riverBed(this.stream(x, z)); }
  /** What stands on the ground here, in metres over it. */
  top(x: number, z: number) {
    const c = this.here(x, z);
    let h = this.world===HOME?Math.max(aboveStation(x,z),aboveVillage(x,z)+bridgeFloor(x,z)):this.tomb?.top(x,z)??0;
    for (const s of c.long) {
      const d = far2(s, x, z); if (d >= s.w * s.w) continue;
      const t = Math.sqrt(d) / s.w, high = s.a + (s.b - s.a) * along; h = Math.max(h, s.round ? high * Math.min(1, (1 - t * t) * 2.6) : high * clamp((1 - t) * s.w / .3));
    }
    for (const s of c.solids) {
      const u = x - s.x, v = z - s.z; let inside: number, k = 1;
      if (s.round) inside = s.w - Math.hypot(u, v); else { const a = u * s.c + v * s.s, b = -u * s.s + v * s.c; inside = Math.min(s.w - Math.abs(a), s.d - Math.abs(b)); k = s.low + (1 - s.low) * (a / s.w + 1) / 2; }
      if (inside > 0) h = Math.max(h, s.h * k * clamp(inside / Math.min(s.lean, s.w * .5)));
    }
    return h;
  }
}
const built = new Map<string, ReserveCountry>();
/** The country laid on this body, if any. Built once. */
export function countryOf(body: string): ReserveCountry | null {
  const had = built.get(body); if (had) return had;
  const w = body === HOME.body ? HOME : body.startsWith('reserve-') ? SETTLED.find(r => r.body === body) : undefined; if (!w) return null;
  const made = new ReserveCountry(w); built.set(body, made); return made;
}

/** The star and the four worlds, for the catalogue. Kept out of the public list: the draws of the other worlds never move. */
export function reserveSystem(G: number, AU: number, solarMass: number) {
  const {system: s} = data, sun = {id: s.id + '-star-0', name: s.starName, mass: solarMass * .78, radius: 695700000 * .76, color: 0xffa45f};
  const turn = Math.PI * 2, massOf = (r: number) => 4 * Math.PI * r ** 3 / 3 * 3760;
  const bodies: StarNode[] = SETTLED.map((w, i) => {
    const axis = AU * (.5 + .22 * i), mass = massOf(w.radius);
    return Object.freeze({id: w.body, name: w.name, kind: 'planet' as const, biome: w.biome as string, accent: w.accent, summary: w.summary, signal: 'Balise du clan', hazard: w === ARENA ? 'Duels à la lame' : 'Proies armées', environment: w === ARENA ? 'Arène des clans' : 'Réserve de chasse', temperatureK: w.temperatureK,
      parentId: null, radius: w.radius, mass, axis, period: turn * Math.sqrt(axis ** 3 / (G * (sun.mass + mass))), phase: turn * (.13 + .27 * i), inclination: .02 * i, eccentricity: .01, tilt: .12 + .05 * i, spin: w.spin});
  });
  // So near that it fills the sky of the arena.
  const {moon} = ARENA, mass = massOf(moon.radius);
  bodies.push(Object.freeze({id: moon.id, name: moon.name, kind: 'moon' as const, biome: 'desert', accent: moon.accent, summary: moon.summary, signal: 'Aucun', hazard: 'Sol instable', environment: 'Lune sans air', temperatureK: 214,
    parentId: ARENA.body, radius: moon.radius, mass, axis: moon.axis, period: turn * Math.sqrt(moon.axis ** 3 / (G * (massOf(ARENA.radius) + mass))), phase: .2, inclination: .06, eccentricity: .01, tilt: .05, spin: 160000}));
  for (const w of RESERVES) for (const m of w.skies ?? []) {
    const gas = m.kind === 'gas-giant', mass = 4 * Math.PI * m.radius ** 3 / 3 * (gas ? 1250 : 3760);
    bodies.push(Object.freeze({id: m.id, name: m.name, kind: m.kind, biome: m.biome, accent: m.accent, summary: m.summary, signal: 'Aucun', hazard: gas ? 'Pression' : 'Sol instable', environment: gas ? 'Géante gazeuse' : 'Lune sans air', temperatureK: 190,
      parentId: w.body, radius: m.radius, mass, axis: m.axis, period: turn * Math.sqrt(m.axis ** 3 / (G * (massOf(w.radius) + mass))), phase: turn * m.phase, inclination: m.inclination, eccentricity: .01, tilt: .1, spin: gas ? 38000 : 210000}));
  }
  return Object.freeze({id: s.id, name: s.name, starName: s.starName, starClass: s.starClass, summary: s.summary, sector: s.sector, accent: s.accent, bodies: Object.freeze(bodies), suns: Object.freeze([Object.freeze(sun)]), entry: bodies[0].id, pilots: Object.freeze([])});
}
