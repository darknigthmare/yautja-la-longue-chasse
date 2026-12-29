import {approachClear} from './regionalStations';
import data from './data/exoHome.json' with {type: 'json'};
import type {ReserveWork, ReserveWorld} from './exoReserve';
import type {StarNode, StarSystem} from './starCatalog';

/** The city of the home world: the districts, the levels and the people of the 2D city, as an open country on a real planet.
 * The rules of the ground are those of the reserves. Nobody is hunted here. */
export const HOME_ID = data.system.id, homeData = data;
type Tier = readonly [w: number, d: number, h: number, x: number, z: number];
/** The dark stepped houses of the lower streets, for a half width of one metre: six stacks of blocks. */
export const BLOCKS: readonly (readonly Tier[])[] = [
  [[1, .8, .7, 0, 0], [.62, .5, 1.15, -.2, .1]],
  [[.9, 1, .5, 0, 0], [.7, .7, .95, .1, -.1], [.4, .4, 1.5, .2, -.2]],
  [[1, .6, .9, 0, 0], [.5, .45, 1.9, .35, 0]],
  [[.8, .8, .45, 0, 0], [.55, 1, .8, 0, 0]],
  [[1, 1, .4, 0, 0], [.8, .8, .75, 0, 0], [.55, .55, 1.1, 0, 0]],
  [[.9, .7, .8, .2, .1], [.55, .55, 2.2, 0, 0]],
];
/** The great pyramid: equal steps up to the platform of the shrine, and one straight stair on its front. */
/** `foot`: how far before the first step the stair begins, so that it clears the edge of every one. */
export const ZIGGURAT = {steps: 9, top: .2, stair: .12, foot: .052};
export const zigguratStep = (w: ReserveWork, i: number) => ({half: w.w! / 2 * (1 - (1 - ZIGGURAT.top) * i / (ZIGGURAT.steps - 1)), h: w.h! * (i + 1) / ZIGGURAT.steps});

type XZ = readonly [number, number];
const off = (path: readonly (readonly number[])[], x: number, z: number) => {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) { const [a, b] = path[i - 1], u = path[i][0] - a, v = path[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(x - a - u * t, z - b - v * t)); }
  return best;
};
/** Houses fill what the streets, the places and the great works leave free. Drawn once, always the same. */
function streets(w: ReserveWorld): ReserveWork[] {
  let h = 20260 >>> 0; const roll = () => { h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0; let t = h; t = Math.imul(t ^ t >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };
  const {cell, size, spread} = data.city, at = (p: number[] | [string]): XZ => typeof p[0] === 'string' ? w.places.find(q => q.id === p[0])!.at : p as unknown as XZ, ways = w.trails.map(t => t.path.map(at)), out: ReserveWork[] = [], n = Math.ceil(spread / cell);
  // V232 waystations, observatories and approaches need actual ground.
  // Reserve those lots, then use the nearest vacant peripheral parcels.
  const spare:ReserveWork[]=[],reserved:ReserveWork[]=[];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = (i + .7 * (roll() - .5)) * cell, z = (j + .7 * (roll() - .5)) * cell, d = Math.hypot(x, z), s = size[0] + (size[1] - size[0]) * roll() ** 1.4, form = Math.floor(roll() * BLOCKS.length), turn = Math.round(roll() * 3) * 90 + Math.round((roll() - .5) * 12), keep = roll();
    if (d > spread) continue;
    if (w.places.some(p => Math.hypot(x - p.at[0], z - p.at[1]) < p.r + s * 1.3 + 3) || ways.some(t => off(t, x, z) < s * 1.3 + 5)) continue;
    if (w.land.some(l => l.path ? off(l.path, x, z) < l.w! + s * 1.4 : l.h > 0 ? Math.abs(Math.hypot(x - l.at![0], z - l.at![1]) - l.r![0]) < s * 1.4 + 9 : Math.hypot((x - l.at![0]) / (l.r![0] + s * 1.4), (z - l.at![1]) / (l.r![1] + s * 1.4)) < 1)) continue;
    if (w.works.some(g => g.at ? Math.hypot(x - g.at[0], z - g.at[1]) < (g.w ? Math.hypot(g.w, g.d!) / 2 : g.r!) + s * 1.3 + (g.kind === 'hall' ? 5 : 2) : g.path && off(g.path, x, z) < (g.w ?? 3) / 2 + s * 1.3 + 2)) continue;
    const vacant=d>430&&keep>.55,clear=approachClear(x,z,s*1.35);
    if(vacant&&!clear)continue;
    (vacant?spare:clear?out:reserved).push({kind: 'block', form, at: [Math.round(x * 10) / 10, Math.round(z * 10) / 10], r: Math.round(s * 10) / 10, turn});
  }
  for(const old of reserved){
    let best=-1,score=Infinity;
    for(const [i,p] of spare.entries()){
      const [x,z]=p.at!,d=Math.hypot(x-old.at![0],z-old.at![1]);
      if(d<score&&out.every(q=>Math.hypot(q.at![0]-x,q.at![1]-z)>1.39*(q.r!+p.r!)+2)){best=i;score=d;}
    }
    if(best!==-1)out.push(...spare.splice(best,1));
  }
  return out;
}
const drawn = data.world as unknown as ReserveWorld;
export const HOME: ReserveWorld = {...drawn, works: [...drawn.works, ...streets(drawn)]};
export type HomeService = {at: string; do: 'leave' | 'gear' | 'arms' | 'records' | 'care' | 'arena' | 'word' | 'rank' | 'audience'; key: string; words?: string[]};
export const HOME_SERVICES = data.services as HomeService[];

/** Three stars of one mass hold a triangle and turn together. Its plane stands on the path of the world, so that twice a year the
 * three of them open wide in its sky. */
export function homeSystem(G: number, AU: number, solarMass: number): StarSystem {
  const {system: s} = data, turn = Math.PI * 2, mass = solarMass * .55, w = HOME, axis = AU * .92, own = 4 * Math.PI * w.radius ** 3 / 3 * 4300;
  const suns = [0xffd9a0, 0xffb468, 0xffa050].map((color, i) => Object.freeze({id: `${s.id}-star-${i}`, name: s.starName + ' ' + 'ABC'[i], mass, radius: 695700000 * [.84, .74, .7][i], color}));
  const body: StarNode = Object.freeze({id: w.body, name: w.name, kind: 'planet' as const, biome: w.biome as string, accent: w.accent, summary: w.summary, signal: 'Balises des clans', hazard: 'Rivières de roche fondue', environment: 'Cité des clans', temperatureK: w.temperatureK,
    parentId: null, radius: w.radius, mass: own, axis, period: turn * Math.sqrt(axis ** 3 / (G * (3 * mass + own))), phase: .1, inclination: .01, eccentricity: .01, tilt: .1, spin: w.spin});
  return Object.freeze({id: s.id, name: s.name, starName: s.starName, starClass: s.starClass, summary: s.summary, sector: s.sector, accent: s.accent, bodies: Object.freeze([body]), suns: Object.freeze(suns), entry: body.id, pilots: Object.freeze([])});
}

export type Resident = {id: string; role: string; home: string; look: string; path: XZ[]; length: number; side: number; pace: number; rest: number; shift: number; kind: 'garde' | 'aspirant' | 'ancien' | 'autre'};
export type ResidentNow = {x: number; z: number; /** Bearing, clockwise from the north. */ heading: number; pace: number};
const kinds: [RegExp, Resident['kind']][] = [[/^(Garde|Gardien|Guetteu)/, 'garde'], [/^(Aspirant|Apprenti|Élève)/, 'aspirant'], [/^Ancien/, 'ancien']];
const faces = {garde: ['war-warden', 'war-lancer', 'war-shield'], aspirant: ['war-youth'], ancien: ['varekh', 'ysra', 'oumak'],
  autre: ['tarno', 'drenn', 'campaign-sekh', 'campaign-nathi', 'campaign-hesh', 'campaign-yari', 'campaign-ressa', 'campaign-koro', 'campaign-mehra', 'campaign-tirra', 'campaign-lenh', 'campaign-shael']};
/** Everyone who lives in the 2D city keeps their work and their district. They walk the streets from their own door and back. */
export const RESIDENTS: readonly Resident[] = data.people.map(([role, home], i) => {
  const kind = kinds.find(([r]) => r.test(role))?.[1] ?? 'autre', list = faces[kind], ways = HOME.trails.filter(t => t.path[0][0] === home || t.path[t.path.length - 1][0] === home), way = ways[i % ways.length], at = (p: number[] | [string]): XZ => typeof p[0] === 'string' ? HOME.places.find(q => q.id === p[0])!.at : p as unknown as XZ;
  const whole = way.path.map(at); if (way.path[0][0] !== home) whole.reverse();
  // From somewhere on the place itself, then along the street.
  const a = i * 2.4, place = HOME.places.find(p => p.id === home)!, start: XZ = [place.at[0] + Math.sin(a) * place.r * .5, place.at[1] - Math.cos(a) * place.r * .5], full = whole.slice(1).reduce((n, q, k) => n + Math.hypot(q[0] - whole[k][0], q[1] - whole[k][1]), 0);
  let left = Math.min(full - 3, 18 + (i * 37 % 60)); const path: XZ[] = [start];
  for (let k = 0; k < whole.length - 1 && left > 0; k++) { const [x, z] = whole[k], [u, v] = whole[k + 1], l = Math.hypot(u - x, v - z), t = Math.min(1, left / l); if (k) path.push([x, z]); path.push([x + (u - x) * t, z + (v - z) * t]); left -= l; }
  return {id: 'habitant-' + i, role, home, look: list[i % list.length], path, length: path.slice(1).reduce((n, q, k) => n + Math.hypot(q[0] - path[k][0], q[1] - path[k][1]), 0), side: (i % 5 - 2) * .75, pace: kind === 'ancien' ? .8 : 1.15 + i % 4 * .12, rest: 6 + i * 13 % 15, shift: i * 17.3, kind};
});
/** Where one of them is at this second. Pure: the same second gives the same street. */
export function residentAt(r: Resident, time: number): ResidentNow {
  const walk = r.length / r.pace, turn = 2 * (walk + r.rest), t = ((time + r.shift) % turn + turn) % turn, back = t >= walk + r.rest, u = back ? t - walk - r.rest : t, going = u < walk;
  let s = Math.min(1, u / walk) * r.length; if (back) s = r.length - s;
  let k = 0; const long = (i: number) => Math.hypot(r.path[i + 1][0] - r.path[i][0], r.path[i + 1][1] - r.path[i][1]);
  while (k < r.path.length - 2 && s > long(k)) s -= long(k++);
  const [x, z] = r.path[k], [a, b] = r.path[k + 1], l = long(k) || 1, dx = (a - x) / l, dz = (b - z) / l, way = Math.atan2(dx, -dz) + (back ? Math.PI : 0);
  // They keep to their own side, and look around while they stand.
  return {x: x + dx * s - dz * r.side, z: z + dz * s + dx * r.side, heading: going ? way : way + 1.3 * Math.sin(r.shift + Math.floor((u - walk) / 4)), pace: going ? r.pace : 0};
}
/** What one of them says today. */
export function residentWords(r: Resident, time: number) { const l = data.words[r.kind]; return l[Math.floor(r.shift + time / 40) % l.length]; }
