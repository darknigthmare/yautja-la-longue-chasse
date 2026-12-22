import data from './data/exoCamp.json';
import {BAG, carried, materials, type Bag, type GearRegister} from './exoGear';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import {ruinsNear} from './exoRuins';
import {mul, seedOf} from './starCatalog';
import {rangeTo, spatialHash, surfaceFrame, surfacePoint, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';

/** A shelter that the hunter carries from world to world, and the fires of the few who
 * live out there. Both have a use. Neither ever brings honour. */
export const CAMP_KEY = 'spee.exo.camp';
export type Person = keyof typeof data.people;
export type Cost = Partial<Bag>;
export type Choice = {label: string; reply: string; again: string; cost?: Cost; gain?: Cost; heal?: boolean; kits?: number};
export type Someone = {name: string; role: string; tint: string; size: number; words: string; choices: Choice[]; trade?: boolean};
export type Camp = ExoWorld & ExoPoint & {heading: number; jd: number};
/** A fire seen from afar: one place, one person, for a few days. */
export type Fire = ExoPoint & {id: string; heading: number; who: Person; span: number};
/** What was said, and where that person was last seen. */
export type Meeting = {who: Person; choice: number; fire: string; jd: number};
export type CampRegister = {version: 1; camp: Camp | null; met: Meeting[]};

const {camp: kit, fires, layout} = data;
export const campTuning = data.camp, fireTuning = data.fires, campLayout = data.layout;
export const people = Object.keys(data.people) as Person[];
export const someone = (who: Person): Someone => data.people[who];
export const newCampRegister = (): CampRegister => ({version: 1, camp: null, met: []});
export const meeting = (r: CampRegister, who: Person) => r.met.find(m => m.who === who);
export const fireSpan = (jd: number) => Math.floor(jd / fires.days);

const unitsOf = (c: Cost = {}) => materials.reduce((n, m) => n + (c[m] ?? 0), 0);
/** What an exchange would do to the bag, or why it cannot happen. */
export function barter(r: GearRegister, cost: Cost = {}, gain: Cost = {}): GearRegister | 'poor' | 'full' {
  if (materials.some(m => r.bag[m] < (cost[m] ?? 0))) return 'poor';
  if (unitsOf(gain) && carried(r.bag) - unitsOf(cost) + unitsOf(gain) > BAG) return 'full';
  if (!unitsOf(cost) && !unitsOf(gain)) return r;
  const bag = {...r.bag};
  for (const m of materials) bag[m] += (gain[m] ?? 0) - (cost[m] ?? 0);
  return {...r, bag};
}

/** Height differences of the ground around a point, holes included. */
function roughness(p: ExoPoint, terrain: ExoTerrain, reach: number, natural = false) {
  const heights: number[] = [];
  for (let i = 0; i <= 8; i++) {
    const q = i ? travel(p, i * Math.PI / 4, reach, terrain.radius) : p, v = mul(surfaceFrame(q).up, terrain.radius);
    heights.push(natural ? terrain.base(v.x, v.y, v.z) : terrain.sample(q));
  }
  return Math.max(...heights) - Math.min(...heights);
}

export type Ground = {world: ExoWorld; terrain: ExoTerrain; at: ExoPoint & {heading: number}; ship: ExoPoint | null; digs: readonly ExoPoint[]};
/** Where the shelter would stand, or the reason that keeps it folded. */
export function campSite({world, terrain, at, ship, digs}: Ground): (ExoPoint & {heading: number}) | string {
  const p = travel(at, at.heading, kit.aheadM, terrain.radius), site = {lat: p.lat, lon: p.lon, heading: wrap(at.heading + p.turn)};
  const near = (q: ExoPoint, m: number) => rangeTo(site, q, terrain.radius).distance < m;
  if (ship && near(ship, kit.shipM)) return 'Trop près de la navette pour un camp';
  if (ruinsNear(world, site, kit.quietM, terrain).length) return 'Personne ne campe parmi les stèles';
  if (terrain.builtOver(site, 20)) return 'Une cité veille ici · Campez hors de ses murs';
  if (digs.some(d => near(d, kit.holeM)) || terrain.passages.some(g => g.distance(site) < kit.holeM)) return 'Sol creusé · Cherchez un terrain ferme';
  if (roughness(site, terrain, 3) > kit.slopeM) return 'Terrain trop pentu pour l’abri';
  return site;
}
export const raiseCamp = (r: CampRegister, w: ExoWorld, site: ExoPoint & {heading: number}, jd: number): CampRegister =>
  validHuntDate(jd) ? {...r, camp: {system: w.system, body: w.body, lat: site.lat, lon: site.lon, heading: site.heading, jd}} : r;
export const strikeCamp = (r: CampRegister): CampRegister => r.camp ? {...r, camp: null} : r;
export const campOn = (r: CampRegister, w: ExoWorld) => r.camp && sameExoWorld(r.camp, w) ? r.camp : null;

const CELL = fires.cell, memory = new Map<string, Fire | null>();
/** At most one fire per cell and per span of days, on natural ground away from the stones. */
export function fireIn(w: ExoWorld, x: number, y: number, z: number, span: number, terrain: ExoTerrain): Fire | null {
  const id = [w.system, w.body, x, y, z].join('/'), key = id + '@' + span, known = memory.get(key);
  if (known !== undefined) return known;
  if (memory.size > 4096) memory.clear();
  const seed = (seedOf(w.body) ^ seedOf('spee-fires-v1')) + Math.imul(span, 7919), roll = (n: number) => spatialHash(x, y, z, seed + n);
  let fire: Fire | null = null;
  if (exoHuntBody(w) && roll(0) < fires.share) {
    const at = {x: CELL * (x + .15 + .7 * roll(1)), y: CELL * (y + .15 + .7 * roll(2)), z: CELL * (z + .15 + .7 * roll(3))};
    const onto = mul(at, terrain.radius / Math.hypot(at.x, at.y, at.z)), p = surfacePoint(onto);
    // The projection must stay in its own cell, or a neighbour could claim the same ground.
    if (Math.floor(onto.x / CELL) === x && Math.floor(onto.y / CELL) === y && Math.floor(onto.z / CELL) === z &&
        !ruinsNear(w, p, fires.quietM, terrain).length && !terrain.builtOver(p, 60) && roughness(p, terrain, 3.5, true) <= fires.slopeM)
      fire = {...p, id, span, heading: (2 * roll(4) - 1) * Math.PI, who: people[Math.floor(roll(5) * people.length)]};
  }
  memory.set(key, fire);
  return fire;
}
/** Fires within reach. Someone met elsewhere these days cannot also be here. */
export function firesNear(r: CampRegister, w: ExoWorld, p: ExoPoint, reach: number, jd: number, terrain: ExoTerrain) {
  const o = mul(surfaceFrame(p).up, terrain.radius), span = fireSpan(jd), out: {fire: Fire; distance: number; bearing: number}[] = [];
  const lo = (v: number) => Math.floor((v - reach) / CELL), hi = (v: number) => Math.floor((v + reach) / CELL);
  for (let x = lo(o.x); x <= hi(o.x); x++) for (let y = lo(o.y); y <= hi(o.y); y++) for (let z = lo(o.z); z <= hi(o.z); z++) {
    if (Math.abs(Math.hypot(x + .5, y + .5, z + .5) * CELL - terrain.radius) > CELL * .87) continue;
    const fire = fireIn(w, x, y, z, span, terrain);
    if (!fire) continue;
    const met = meeting(r, fire.who);
    if (met && fireSpan(met.jd) === span && met.fire !== fire.id) continue;
    // A drill has opened the ground here: they moved on.
    if (terrain.passages.some(g => g.distance(fire) < 6)) continue;
    const range = rangeTo(p, fire, terrain.radius);
    if (range.distance <= reach) out.push({fire, ...range});
  }
  // Two cells may draw the same person. Only the nearest fire is theirs.
  return out.sort((a, b) => a.distance - b.distance).filter((n, i, all) => all.findIndex(o => o.fire.who === n.fire.who) === i);
}

/** An answer is given once. Only a trade can be repeated, one time per stay. */
export function mayAnswer(r: CampRegister, fire: Fire) {
  const met = meeting(r, fire.who);
  return !met || !!someone(fire.who).trade && fireSpan(met.jd) !== fire.span;
}
export function answerFire(r: CampRegister, fire: Fire, choice: number, jd: number): CampRegister {
  if (!mayAnswer(r, fire) || !someone(fire.who).choices[choice] || !validHuntDate(jd)) return r;
  return {...r, met: [...r.met.filter(m => m.who !== fire.who), {who: fire.who, choice, fire: fire.id, jd}]};
}
/** Seeing someone again fixes where they are for these days, and changes nothing else. */
export function greet(r: CampRegister, fire: Fire, jd: number): CampRegister {
  const met = meeting(r, fire.who);
  if (!met || someone(fire.who).trade || met.fire === fire.id && fireSpan(met.jd) === fire.span || !validHuntDate(jd)) return r;
  return {...r, met: r.met.map(m => m === met ? {...m, fire: fire.id, jd} : m)};
}

/** Plan of a halt: the fire in the middle, the shelter behind it, a seat on the left. */
export function campLocal(site: ExoPoint & {heading: number}, p: ExoPoint, radius: number) {
  const {distance, bearing} = rangeTo(site, p, radius), a = bearing - site.heading;
  return {x: distance * Math.sin(a), z: -distance * Math.cos(a)};
}
export function campPoint(site: ExoPoint & {heading: number}, x: number, z: number, radius: number) {
  const {lat, lon} = travel(site, site.heading + Math.atan2(x, -z), Math.hypot(x, z), radius);
  return {lat, lon};
}
const BODY = .4;
/** The fire, the shelter and the person stop a walker, who can always step back. */
export function campBlocks(site: ExoPoint & {heading: number}, seated: boolean, from: ExoPoint, to: ExoPoint, radius: number) {
  const b = campLocal(site, to, radius);
  if (Math.hypot(b.x, b.z) > 6) return false;
  const a = campLocal(site, from, radius), solid = (x: number, z: number, r: number) => {
    const next = Math.hypot(b.x - x, b.z - z);
    return next < r + BODY && next < Math.hypot(a.x - x, a.z - z);
  };
  return solid(0, 0, layout.fire) || solid(0, layout.shelterZ, layout.shelter) || seated && solid(layout.seatX, layout.seatZ, layout.seat);
}

const keys = (v: unknown, fields: readonly string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const within = (n: unknown, max: number) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= max;
const isPerson = (k: unknown): k is Person => typeof k === 'string' && Object.hasOwn(data.people, k);
function validFire(id: unknown) {
  if (typeof id !== 'string' || id.length > 160) return false;
  const [system, body, ...cell] = id.split('/');
  return cell.length === 3 && cell.every(n => /^(0|-?[1-9]\d{0,6})$/.test(n)) && !!exoHuntBody({system, body});
}
export function validCampRegister(value: unknown): value is CampRegister {
  const r = value as CampRegister;
  if (!keys(r, ['version', 'camp', 'met']) || r.version !== 1) return false;
  const c = r.camp;
  if (c !== null && !(keys(c, ['system', 'body', 'lat', 'lon', 'heading', 'jd']) && typeof c.system === 'string' && typeof c.body === 'string' &&
      !!exoHuntBody(c) && within(c.lat, 90) && within(c.lon, 180) && within(c.heading, Math.PI + 1e-9) && validHuntDate(c.jd))) return false;
  return Array.isArray(r.met) && r.met.length <= people.length && new Set(r.met.map(m => m?.who)).size === r.met.length &&
    r.met.every(m => keys(m, ['who', 'choice', 'fire', 'jd']) && isPerson(m.who) && Number.isInteger(m.choice) && m.choice >= 0 &&
      m.choice < someone(m.who).choices.length && validFire(m.fire) && validHuntDate(m.jd));
}
export function readCampRegister(raw: string | null): CampRegister | null {
  if (raw === null) return newCampRegister();
  try { const value = JSON.parse(raw); return validCampRegister(value) ? value : null; } catch { return null; }
}
