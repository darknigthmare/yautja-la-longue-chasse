import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import {seedOf} from './starCatalog';
import {stepFollow, type Carry, type MountPlace} from './exoMounts';
import {rangeTo, spatialHash, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import data from './data/exoHounds.json' with {type: 'json'};

/** The hounds of a hunter: they find, corner and warn. They never take the life, nor the honour. */
export const houndTuning = data;
export const HOUND_KEY = 'spee.exo.hounds';
export type Breed = keyof typeof data.breeds;
export const BREEDS = Object.keys(data.breeds) as Breed[];
const {clock, breeds, care, names, bay} = data, {PI} = Math;
export type HoundOrder = 'heel' | 'stay' | 'guard' | 'seek' | 'flush';
/** The orders that survive a rest: a chase is never resumed cold. */
export type Hound = {id: string; breed: Breed; seed: number; name: string; joinedJd: number; health: number; bond: number; order: 'heel' | 'stay' | 'guard'; down: boolean; /** Null: in its box, aboard. */ at: MountPlace | null};
export type HoundRegister = {version: 1; active: string | null; hounds: Hound[]};
export const newHoundRegister = (): HoundRegister => ({version: 1, active: null, hounds: []});
/** What the rules of the hunt know of the hound: where it stands and what it does there. */
export type HoundPresence = {at: ExoPoint; /** The beast that it corners. */ bays: string | null; /** Ready to throw itself in the way of a charge. */ guards: boolean};

const amount = (n: unknown, lo: number, hi: number) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
const fields = (o: unknown, n: number) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === n;
const text = (s: unknown, max: number): s is string => typeof s === 'string' && s.length > 0 && s.length <= max;
const place = (p: MountPlace) => fields(p, 5) && text(p.system, 80) && text(p.body, 80) && !!exoHuntBody(p) && amount(p.lat, -90, 90) && amount(p.lon, -180, 180) && amount(p.heading, -PI, PI);
const valid = (h: Hound) => fields(h, 10) && BREEDS.includes(h.breed) && text(h.id, clock.idMax) && text(h.name, 24) && amount(h.seed, 0, 1) && validHuntDate(h.joinedJd) && amount(h.health, 0, breeds[h.breed].health) && amount(h.bond, 0, 100) &&
  ['heel', 'stay', 'guard'].includes(h.order) && typeof h.down === 'boolean' && (h.at === null || place(h.at));
/** Null when these bytes come from another version: they are then left alone. */
export function validHounds(r:HoundRegister){
  return fields(r,3)&&r.version===1&&Array.isArray(r.hounds)&&r.hounds.length<=clock.kennelMax&&r.hounds.every(valid)&&
    new Set(r.hounds.map(h=>h.id)).size===r.hounds.length&&(r.active===null||r.hounds.some(h=>h.id===r.active));
}
export function readHounds(raw: string | null): HoundRegister | null {
  if (raw === null) return newHoundRegister();
  try {
    const r = JSON.parse(raw) as HoundRegister;
    return validHounds(r)?r:null;
  } catch { return null; }
}
export const activeHound = (r: HoundRegister) => r.hounds.find(h => h.id === r.active) ?? null;
/** Horned hounds hunt together: those of the kennel that walk behind the active one. `out`: already on the ground, even wounded. */
export function packOf(r: HoundRegister, out: ReadonlySet<string> = new Set()) {
  const lead = activeHound(r);
  return lead?.breed === data.pack.breed ? r.hounds.filter(h => h.id !== lead.id && h.breed === lead.breed && !h.at && (!h.down || out.has(h.id))).slice(0, data.pack.most - 1) : [];
}
export const amendHound = (r: HoundRegister, id: string, change: Partial<Hound>): HoundRegister => ({...r, hounds: r.hounds.map(h => h.id === id ? {...h, ...change} : h)});
export const houndWord = (bond: number) => bond >= 85 ? 'Inséparable' : bond >= 55 ? 'Loyal' : bond >= 30 ? 'Attentif' : 'Méfiant';
/** `call` brings it back to its box from wherever it was left: nothing is lost for good. */
export type KennelAction = {type: 'adopt'; breed: Breed} | {type: 'lead' | 'call' | 'release'; id: string};
export type KennelContext = {/** Worthy prey taken so far: the clan lends its hounds to those who hunt. */ takes: number; jd: number};
export function answerKennel(r: HoundRegister, a: KennelAction, c: KennelContext): HoundRegister {
  if (a.type === 'adopt') {
    if (!BREEDS.includes(a.breed) || c.takes < breeds[a.breed].takes || r.hounds.length >= clock.kennelMax) return r;
    let n = r.hounds.length; while (r.hounds.some(h => h.id === a.breed + '-' + n)) n++;
    const id = a.breed + '-' + n, seed = spatialHash(Math.floor(c.jd * 1440) % 1e6, n, 3, seedOf('spee-hound-' + a.breed)), taken = r.hounds.map(h => h.name), from = Math.floor(seed * names.length);
    const name = names.map((_, i) => names[(from + i) % names.length]).find(v => !taken.includes(v)) ?? names[from];
    return {...r, active: id, hounds: [...r.hounds, {id, breed: a.breed, seed, name, joinedJd: c.jd, health: breeds[a.breed].health, bond: care.bond, order: 'heel', down: false, at: null}]};
  }
  const h = r.hounds.find(v => v.id === a.id);
  if (!h) return r;
  if (a.type === 'lead') return r.active === h.id ? r : {...r, active: h.id};
  if (a.type === 'call') return h.at ? amendHound(r, h.id, {at: null, order: 'heel'}) : r;
  const hounds = r.hounds.filter(v => v.id !== h.id);
  return {...r, hounds, active: r.active === h.id ? null : r.active};
}
export const houndHere = (h: Hound, w: ExoWorld) => !!h.at && sameExoWorld(h.at, w);
export const whistleCarries = (bond: number) => data.heel.whistleM + data.heel.whistleBondM * bond;
export const bayTime = (h: Pick<Hound, 'breed' | 'bond' | 'health'>) => breeds[h.breed].bayS * (.7 + .6 * h.bond / 100) * (h.health < breeds[h.breed].health * .4 ? .5 : 1);

/** To a point on its own legs, at most this fast. Around the landing gear, never through a cliff. */
export const trot = (c: Carry, goal: ExoPoint, stop: number, start: number, terrain: ExoTerrain, breed: Breed, dt: number, most: number, ship?: ExoPoint | null) =>
  stepFollow(c, goal, stop, start, terrain, {gallop: most / .92, slope: breeds[breed].slope}, dt, ship);
/** Where it stands to corner a beast: on the far side from the hunter, reached by going wide around it. */
export function bayPost(hound: ExoPoint, prey: ExoPoint, hunter: ExoPoint, radius: number): {goal: ExoPoint; there: boolean} {
  const mine = rangeTo(prey, hound, radius), far = wrap(rangeTo(prey, hunter, radius).bearing + PI), gap = wrap(far - mine.bearing), there = Math.abs(gap) < .7;
  if (there || mine.distance > bay.wideM * 3) return {goal: travel(prey, there ? mine.bearing + gap * .3 : mine.bearing + Math.sign(gap) * .5, there ? bay.standM : bay.wideM, radius), there};
  return {goal: travel(prey, wrap(mine.bearing + Math.sign(gap) * Math.min(.8, Math.abs(gap))), bay.wideM, radius), there: false};
}
