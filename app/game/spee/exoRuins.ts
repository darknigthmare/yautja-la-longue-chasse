import data from './data/exoRuins.json';
import {rangeTo, spatialHash, surfaceFrame, surfacePoint, travel, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {mul, seedOf} from './starCatalog';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';

/** Remains of an unknown people on distant worlds. Their builders stay unnamed: the
 * mask reads signs, never an origin. Everything here derives from the world itself;
 * only the readings are saved. */
export const RUIN_KEY = 'spee.exo.ruins';
export const STELAE = 4;
export const RUIN_RADIUS = data.radius;
export type RuinKind = 'circle' | 'sanctuary' | 'gate';
export type RuinCell = {x: number; y: number; z: number};
export type RuinSite = ExoPoint & RuinCell & {kind: RuinKind; heading: number; seed: number};
/** Local metres in the site's tangent frame: x east, z south, before its heading. */
export type RuinPart = {x: number; z: number; r: number; yaw: number; height: number; tilt: number;
  part: 'menhir' | 'obelisk' | 'pyramid' | 'pylon' | 'pillar' | 'jamb' | 'stela' | 'rubble'; index: number};
export type RuinVisit = ExoWorld & RuinCell & {read: number[]; jd: number};
export type RuinRegister = {version: 1; visits: RuinVisit[]};

const CELL = data.cell, MEMORY = 4096;
const memory = new Map<string, RuinSite | null>();
const cellKey = (c: RuinCell) => c.x + ',' + c.y + ',' + c.z;
export const sameRuin = (a: RuinCell, b: RuinCell) => a.x === b.x && a.y === b.y && a.z === b.z;

/** At most one site per cell of a cube grid, so that no pole or seam is special. */
export function ruinIn(w: ExoWorld, c: RuinCell, terrain: ExoTerrain): RuinSite | null {
  const key = w.system + '/' + w.body + '/' + cellKey(c), known = memory.get(key);
  if (known !== undefined) return known;
  if (memory.size > MEMORY) memory.clear();
  const site = survey(w, c, terrain);
  memory.set(key, site);
  return site;
}
function survey(w: ExoWorld, c: RuinCell, terrain: ExoTerrain): RuinSite | null {
  const body = exoHuntBody(w);
  if (!body) return null;
  const seed = seedOf(w.body) ^ seedOf('spee-ruins-v1'), roll = (n: number) => spatialHash(c.x, c.y, c.z, seed + n);
  if (roll(0) > (body.biome === 'ruins' ? data.ruinShare : data.share)) return null;
  const at = {x: CELL * (c.x + .15 + .7 * roll(1)), y: CELL * (c.y + .15 + .7 * roll(2)), z: CELL * (c.z + .15 + .7 * roll(3))};
  const length = Math.hypot(at.x, at.y, at.z), onto = mul(at, terrain.radius / length);
  // The projection must stay in its own cell, or a neighbour could claim the same ground.
  if (Math.floor(onto.x / CELL) !== c.x || Math.floor(onto.y / CELL) !== c.y || Math.floor(onto.z / CELL) !== c.z) return null;
  // Natural relief only: a drill hole must never move or erase a site.
  const relief = (q: ExoPoint) => { const v = mul(surfaceFrame(q).up, terrain.radius); return terrain.base(v.x, v.y, v.z); };
  const p = surfacePoint(onto), heights = [relief(p)];
  for (let i = 0; i < 12; i++) heights.push(relief(travel(p, i * Math.PI / 6, i % 2 ? RUIN_RADIUS : 7, terrain.radius)));
  if (Math.max(...heights) - Math.min(...heights) > data.slope || terrain.builtOver(p, data.quiet)) return null;
  return {...p, ...c, kind: (['circle', 'sanctuary', 'gate'] as const)[Math.floor(roll(4) * 3)], heading: (2 * roll(5) - 1) * Math.PI, seed: roll(6)};
}

/** Sites whose centre lies within reach, nearest first. */
export function ruinsNear(w: ExoWorld, p: ExoPoint, reach: number, terrain: ExoTerrain) {
  const o = mul(surfaceFrame(p).up, terrain.radius), out: {site: RuinSite; distance: number; bearing: number}[] = [];
  const lo = (v: number) => Math.floor((v - reach) / CELL), hi = (v: number) => Math.floor((v + reach) / CELL);
  const r = terrain.radius;
  for (let x = lo(o.x); x <= hi(o.x); x++) for (let y = lo(o.y); y <= hi(o.y); y++) for (let z = lo(o.z); z <= hi(o.z); z++) {
    // Skip the many cells that the sphere never crosses.
    if (Math.abs(Math.hypot(x + .5, y + .5, z + .5) * CELL - r) > CELL * .87) continue;
    const site = ruinIn(w, {x, y, z}, terrain);
    if (!site) continue;
    const range = rangeTo(p, site, r);
    if (range.distance <= reach) out.push({site, ...range});
  }
  return out.sort((a, b) => a.distance - b.distance);
}

/** One plan for the walls that stop a hunter and for the stones that are drawn. */
export function ruinPlan(site: RuinSite): RuinPart[] {
  const roll = (n: number) => spatialHash(site.x, site.y, site.z, seedOf('spee-plan-v1') + n);
  const list: RuinPart[] = [];
  const put = (part: RuinPart['part'], x: number, z: number, r: number, height: number, yaw = 0) =>
    list.push({part, x, z, r, height, yaw, tilt: (roll(40 + list.length) - .5) * .12, index: list.length});
  const stelae = (places: [number, number][]) => places.forEach(([x, z]) => put('stela', x, z, .62, 2.35, Math.atan2(x, -z)));
  if (site.kind === 'circle') {
    put('obelisk', 0, 0, 1.7, 12.5);
    for (let i = 0; i < 9; i++) {
      const a = i * 2 * Math.PI / 9 + .2, fallen = roll(i + 10) < .26;
      put(fallen ? 'rubble' : 'menhir', 12 * Math.sin(a), 12 * Math.cos(a), fallen ? 1.3 : 1.15, fallen ? 1 : 4.4 + 2.2 * roll(i + 20), a);
    }
    stelae([[5.4, 5.4], [-5.4, 5.4], [-5.4, -5.4], [5.4, -5.4]]);
  } else if (site.kind === 'sanctuary') {
    put('pyramid', 0, 0, 6.1, 9.5);
    [[9.4, 9.4], [-9.4, 9.4], [-9.4, -9.4], [9.4, -9.4]].forEach(([x, z], i) => {
      const fallen = roll(i + 10) < .22;
      put(fallen ? 'rubble' : 'pylon', x, z, 1.3, fallen ? 1.1 : 7 + 1.6 * roll(i + 20), Math.atan2(x, z));
    });
    stelae([[0, 9.6], [-9.6, 0], [0, -9.6], [9.6, 0]]);
  } else {
    put('jamb', -4.1, -10, 1.7, 10.5); put('jamb', 4.1, -10, 1.7, 10.5);
    for (let i = 0; i < 8; i++) {
      const x = i % 2 ? 6.2 : -6.2, z = -4.4 + Math.floor(i / 2) * 5, fallen = roll(i + 10) < .3;
      put(fallen ? 'rubble' : 'pillar', x, z, fallen ? 1.1 : .85, fallen ? .9 : 3.6 + 3 * roll(i + 20));
    }
    stelae([[2.7, -2], [-2.7, 2.6], [2.7, 7.2], [-2.7, 11.6]]);
  }
  return list;
}

/** Position of a point of the globe in the plan of a site. */
export function ruinLocal(site: RuinSite, p: ExoPoint, radius: number) {
  const {distance, bearing} = rangeTo(site, p, radius), a = bearing - site.heading;
  return {x: distance * Math.sin(a), z: -distance * Math.cos(a)};
}
/** The inverse: a point of the plan on the globe. */
export function ruinPoint(site: RuinSite, x: number, z: number, radius: number) {
  const {lat, lon} = travel(site, site.heading + Math.atan2(x, -z), Math.hypot(x, z), radius);
  return {lat, lon};
}

const BODY = .42;
/** Stones stop a walker, but someone already inside one can always step out. */
export function ruinBlocks(site: RuinSite, from: ExoPoint, to: ExoPoint, radius: number) {
  const b = ruinLocal(site, to, radius);
  if (Math.hypot(b.x, b.z) > RUIN_RADIUS + 3) return false;
  const a = ruinLocal(site, from, radius);
  return ruinPlan(site).some(s => {
    const next = Math.hypot(b.x - s.x, b.z - s.z);
    return next < s.r + BODY && next < Math.hypot(a.x - s.x, a.z - s.z);
  });
}
/** Drills, galleries and landing gear keep away from the whole site. */
export const ruinHere = (w: ExoWorld, p: ExoPoint, terrain: ExoTerrain) => ruinsNear(w, p, data.quiet, terrain)[0]?.site;

/** Nearest stela within reading distance, by its rank in the plan. */
export function stelaAt(site: RuinSite, p: ExoPoint, radius: number, reach: number = data.readRange) {
  const at = ruinLocal(site, p, radius);
  let best: number | undefined, gap = reach;
  ruinPlan(site).filter(s => s.part === 'stela').forEach((s, i) => {
    const d = Math.hypot(at.x - s.x, at.z - s.z);
    if (d < gap) { gap = d; best = i; }
  });
  return best;
}

export const newRuinRegister = (): RuinRegister => ({version: 1, visits: []});
export const ruinVisit = (r: RuinRegister, w: ExoWorld, c: RuinCell) => r.visits.find(v => sameExoWorld(v, w) && sameRuin(v, c));
export const readings = (r: RuinRegister) => r.visits.reduce((n, v) => n + v.read.length, 0);
/** A few signs are shared by every site. Each new inscription teaches more, whatever the world. */
export const learnedSigns = (r: RuinRegister) => Math.min(data.signs, data.known + readings(r) * data.teach);
export const SIGNS = data.signs;

/** Chronicles follow the order of discovery: nobody misses the beginning. */
export function chronicleOf(r: RuinRegister, visit?: RuinVisit) {
  const index = visit ? r.visits.indexOf(visit) : r.visits.length;
  return data.chronicles[(index < 0 ? r.visits.length : index) % data.chronicles.length];
}

export function readStela(r: RuinRegister, w: ExoWorld, site: RuinCell, stela: number, jd: number) {
  const visit = ruinVisit(r, w, site), same = {register: r, status: 'known' as const, completed: false};
  if (!Number.isInteger(stela) || stela < 0 || stela >= STELAE || !validHuntDate(jd) || visit?.read.includes(stela)) return same;
  if (!visit && r.visits.length >= data.visits) return {...same, status: 'full' as const};
  const next: RuinVisit = visit ? {...visit, read: [...visit.read, stela]} :
    {system: w.system, body: w.body, x: site.x, y: site.y, z: site.z, read: [stela], jd};
  return {register: {...r, visits: visit ? r.visits.map(v => v === visit ? next : v) : [...r.visits, next]},
    status: 'new' as const, completed: next.read.length === STELAE};
}

// The order in which signs are understood. A fixed shuffle: no two neighbours at once.
const rank = (sign: number) => sign * 7 % data.signs;
export type RuinWord = {text: string; sign: number; known: boolean};
/** Words whose sign is still unknown stay signs. */
export function decipher(line: string, learned: number): RuinWord[] {
  return line.split(' ').map(text => {
    const sign = seedOf('sign/' + text.toLowerCase().replace(/[.,?!]/g, '')) % data.signs;
    return {text, sign, known: rank(sign) < learned};
  });
}

/** Angular strokes of one sign, on a 4 × 6 grid. Shared by the stone and the mask. */
export function signStrokes(sign: number): [number, number, number, number][] {
  const roll = (n: number) => spatialHash(sign, n, 0, seedOf('spee-sign-v1'));
  const node = (n: number): [number, number] => [Math.floor(roll(n) * 3) * 2, Math.floor(roll(n + 50) * 4) * 2];
  const out: [number, number, number, number][] = [[sign % 2 ? 0 : 4, 0, sign % 2 ? 0 : 4, 6]];
  for (let i = 0, tries = 0; i < 3 && tries < 20; tries++) {
    const [a, b] = node(tries * 2), [c, d] = node(tries * 2 + 1);
    if (a === c && b === d || a === c && a === out[0][0]) continue;
    out.push([a, b, c, d]); i++;
  }
  return out;
}

/** Nearest site still to read. The mask feels one close by, more from the air; a site
 * read to the end points much further. */
export function nextRuin(r: RuinRegister, w: ExoWorld, p: ExoPoint, terrain: ExoTerrain, altitude = 0) {
  const complete = (s: RuinSite) => ruinVisit(r, w, s)?.read.length === STELAE;
  const guided = r.visits.some(v => sameExoWorld(v, w) && v.read.length === STELAE);
  return ruinsNear(w, p, guided ? data.chain : data.sense + Math.min(data.overfly, 2 * altitude), terrain).find(n => !complete(n.site));
}

const keys = (v: unknown, fields: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
function validVisit(v: RuinVisit) {
  return keys(v, ['system', 'body', 'x', 'y', 'z', 'read', 'jd']) && !!exoHuntBody(v) && [v.x, v.y, v.z].every(Number.isSafeInteger) &&
    validHuntDate(v.jd) && Array.isArray(v.read) && v.read.length > 0 && v.read.length <= STELAE &&
    new Set(v.read).size === v.read.length && v.read.every(n => Number.isInteger(n) && n >= 0 && n < STELAE);
}
export function validRuinRegister(value: unknown): value is RuinRegister {
  const r = value as RuinRegister;
  if (!keys(r, ['version', 'visits']) || r.version !== 1 || !Array.isArray(r.visits) || r.visits.length > data.visits) return false;
  const seen = new Set<string>();
  return r.visits.every(v => {
    if (!validVisit(v)) return false;
    const key = v.system + '/' + v.body + '/' + cellKey(v), fresh = !seen.has(key);
    seen.add(key);
    return fresh;
  });
}
/** Nothing is ever written over a register that this version cannot read. */
export function readRuinRegister(raw: string | null): RuinRegister | null {
  if (raw === null) return newRuinRegister();
  try { const value = JSON.parse(raw); return validRuinRegister(value) ? value : null; } catch { return null; }
}
