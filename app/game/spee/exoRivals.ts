import data from './data/exoRivals.json';
import tuning from './data/exoHuntTuning.json';
import {MATURITY, ANIMAL_LIMIT, type Biosphere, type Habitat, type Resident} from './biosphere';
import {plotIndex, regionKey, regionOf} from './habitatCells';
import {exoHuntBody, exoNiche, exoProtection, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import {exoResidentId, type ExoWeapon} from './exoTrophies';
import {rangeTo, spatialHash, surfaceFrame, travel, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {mul, seedOf} from './starCatalog';

export const RIVAL_KEY = 'spee.exo.rivals';
export const rivalTuning = data;
/** What made a name of it: a wound it survived, or the day it left the hunter on the ground. */
export type RivalOrigin = ExoWeapon | 'victor';
type RivalNiche = 'alpha' | 'stalker';
/** One beast that lived through the hunter. Counters only: its name, its scars and what it learnt derive from them. */
export type Rival = ExoWorld & ExoPoint & {
  niche: RivalNiche; seed: number; origin: RivalOrigin; born: number; seen: number;
  /** Encounters and defeats of the hunter. */
  meets: number; wins: number;
  scars: Record<ExoWeapon, number>;
  /** What it saw the hunter do. */
  known: {dodge: number; parry: number; veil: number};
  felled: number | null;
};
export type RivalRegister = {version: 1; beasts: Rival[]};
/** What the rules of the hunt need to know about it. */
export type RivalEdge = {id: string; bulk: number; bite: number; feint: boolean; weave: boolean; nose: boolean; stout: boolean};
export type Lesson = 'feint' | 'weave' | 'nose' | 'stout';
export const newRivals = (): RivalRegister => ({version: 1, beasts: []});

const {limits, growth, traits, back} = data, MOST = 1e6;
/** At most one living rival per world. */
export const rivalOf = (r: RivalRegister, w: ExoWorld) => r.beasts.find(b => b.felled === null && sameExoWorld(b, w));

const sample = (b: ExoWorld & {seed: number}, key: string) => spatialHash(seedOf(b.system), seedOf(b.body), seedOf(key + b.seed), seedOf('spee-rival-v1'));
/** Its own name, then what the hunter calls it. */
export function rivalName(b: ExoWorld & {seed: number; origin: RivalOrigin}) {
  const {starts, links} = tuning.bestiary, pick = <T,>(list: readonly T[], key: string) => list[Math.floor(sample(b, key) * list.length)];
  const title = pick(data.names[b.origin], 'title');
  return pick(starts, 'start') + pick(links, 'link') + pick(links, 'end') + (/^l[a’]/.test(title) ? ' ' : ', ') + title;
}
/** Learnt from the hunter, never drawn at random. */
export function lessons(b: Rival): Lesson[] {
  const {known: k, scars: s} = b, all: [Lesson, boolean][] = [
    ['feint', k.dodge + k.parry >= traits.feint], ['weave', s.plasma >= traits.weave],
    ['nose', k.veil >= traits.nose], ['stout', s.blade + s.lance >= traits.stout]];
  return all.filter(([, known]) => known).map(([lesson]) => lesson);
}
const age = (b: Rival) => Math.min(growth.most, b.wins + Math.floor(b.meets / 2));
export const rivalSize = (b: Rival) => 1 + growth.size * age(b);
export function edgeOf(b: Rival, id: string): RivalEdge {
  const l = lessons(b), n = age(b);
  return {id, bulk: 1 + growth.bulk * n, bite: 1 + growth.bite * n, feint: l.includes('feint'), weave: l.includes('weave'), nose: l.includes('nose'), stout: l.includes('stout')};
}
/** Three wounds of each kind can be read on the hide: blades, burns, punctures. */
export const scarCode = ({scars: {blade, plasma, lance}}: Pick<Rival, 'scars'>) => Math.min(3, blade) + 4 * Math.min(3, plasma) + 16 * Math.min(3, lance);

/** The resident of an identifier among the loaded habitats. */
export function residentOf(life: Biosphere | undefined, id: string) {
  for (const h of life?.regions ?? []) for (const a of h.animals) if (exoResidentId(h, a.seed) === id) return {h, a};
}
/** The rival among the residents, wherever it settled on this world. */
export function rivalHere(life: Biosphere | undefined, b: Rival) {
  for (const h of life?.regions ?? []) if (sameExoWorld(h, b)) {
    const a = h.animals.find(n => n.seed === b.seed && n.hunter);
    if (a) return {h, a, id: exoResidentId(h, a.seed)};
  }
}

/** What one encounter left behind. */
export type Encounter = {wounds: Record<ExoWeapon, number>; dodge: number; parry: number; veil: number; hurt: number};
export const newEncounter = (): Encounter => ({wounds: {blade: 0, plasma: 0, lance: 0}, dodge: 0, parry: 0, veil: 0, hurt: 0});
/** Two wounds survived, or a hunter left on the ground. A graze makes no enemy. */
export const memorable = (n: Encounter, won: boolean) => won || n.wounds.blade + n.wounds.plasma + n.wounds.lance >= data.naming.wounds;

const add = (a: number, b: number) => Math.min(MOST, a + b);
/** Writes an encounter that both survived. Unknown beasts are named only when they earned it. */
export function remember(r: RivalRegister, w: ExoWorld, a: Pick<Resident, 'seed' | 'hunter' | 'lat' | 'lon'>, n: Encounter, won: boolean, jd: number): RivalRegister {
  const niche = exoNiche(w, a), old = rivalOf(r, w), {wounds} = n;
  if (niche !== 'alpha' && niche !== 'stalker' || !exoHuntBody(w) || !validHuntDate(jd)) return r;
  const at = {lat: a.lat, lon: a.lon};
  if (old?.seed === a.seed) {
    const next: Rival = {...old, ...at, seen: Math.max(old.seen, jd), meets: add(old.meets, 1), wins: add(old.wins, Number(won)),
      scars: {blade: add(old.scars.blade, wounds.blade), plasma: add(old.scars.plasma, wounds.plasma), lance: add(old.scars.lance, wounds.lance)},
      known: {dodge: add(old.known.dodge, n.dodge), parry: add(old.known.parry, n.parry), veil: add(old.known.veil, n.veil)}};
    return {...r, beasts: r.beasts.map(b => b === old ? next : b)};
  }
  // One enemy per world is enough: another survivor stays an animal.
  if (old || !memorable(n, won) || r.beasts.some(b => sameExoWorld(b, w) && b.seed === a.seed) ||
      r.beasts.filter(b => b.felled === null).length >= limits.living || r.beasts.length >= limits.kept) return r;
  const [deepest] = (Object.keys(wounds) as ExoWeapon[]).sort((x, y) => wounds[y] - wounds[x]);
  return {...r, beasts: [...r.beasts, {system: w.system, body: w.body, ...at, niche, seed: a.seed, origin: won ? 'victor' : deepest, born: jd, seen: jd,
    meets: 1, wins: Number(won), scars: {...wounds}, known: {dodge: n.dodge, parry: n.parry, veil: n.veil}, felled: null}]};
}
export function fellRival(r: RivalRegister, w: ExoWorld, seed: number, jd: number): RivalRegister {
  const old = rivalOf(r, w);
  if (old?.seed !== seed || !validHuntDate(jd)) return r;
  return {...r, beasts: r.beasts.map(b => b === old ? {...old, felled: Math.max(jd, old.seen), seen: Math.max(jd, old.seen)} : b)};
}

/** Puts it back into the living world, behind the hunter and out of reach, on ground a beast can cross.
 * Returns the same biosphere when no place suits it. */
export function comeBack(life: Biosphere, b: Rival, at: ExoPoint & {heading: number; ship?: ExoPoint | null}, terrain: ExoTerrain, turn: number): Biosphere {
  const blocked = (p: ExoPoint) => { const {x, y, z} = mul(surfaceFrame(p).up, terrain.radius); return terrain.cut(x, y, z) > 0 || terrain.opening(x, y, z); };
  const here = terrain.sample(at);
  for (let i = 0; i < 24; i++) {
    const roll = sample(b, 'return/' + turn + '/' + i), side = (i % 2 ? 1 : -1) * Math.floor(i % 12 / 2) * .26;
    const p = travel(at, at.heading + Math.PI + side, back.nearM + roll * (back.farM - back.nearM), terrain.radius);
    if (blocked(p) || terrain.builtOver(p, 30) || Math.abs(terrain.sample(p) - here) > back.liftM || at.ship && rangeTo(p, at.ship, terrain.radius).distance < 20) continue;
    const pos = mul(surfaceFrame(p).up, terrain.radius), key = regionKey(regionOf(pos)), plot = plotIndex(pos);
    const h = life.regions.find(n => sameExoWorld(n, b) && regionKey(n) === key);
    if (!h || h.animals.length >= ANIMAL_LIMIT || h.animals.some(a => a.seed === b.seed)) continue;
    const home = {lat: p.lat, lon: p.lon}, a: Resident = {...home, home, seed: b.seed, hunter: true, age: MATURITY * 2, rest: 0, energy: .9, stride: 0,
      plot: h.plots[plot] ? plot : h.plots.findIndex(Boolean), heading: rangeTo(p, at, terrain.radius).bearing, activity: 'hunt'};
    if (a.plot < 0 || exoNiche(b, a) !== b.niche || exoProtection(b, a) !== 'worthy') continue;
    // It exists once: the copy left in its old territory goes.
    const regions = life.regions.map((n): Habitat => n === h ? {...n, animals: [...n.animals, a]}
      : sameExoWorld(n, b) && n.animals.some(o => o.seed === b.seed && o.hunter) ? {...n, animals: n.animals.filter(o => o.seed !== b.seed || !o.hunter)} : n);
    return {...life, regions};
  }
  return life;
}

const keys = (v: unknown, fields: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const count = (n: unknown) => Number.isSafeInteger(n) && (n as number) >= 0 && (n as number) <= MOST;
function validRival(b: Rival) {
  return keys(b, ['system', 'body', 'lat', 'lon', 'niche', 'seed', 'origin', 'born', 'seen', 'meets', 'wins', 'scars', 'known', 'felled']) && !!exoHuntBody(b) &&
    Math.abs(b.lat) <= 90 && Math.abs(b.lon) <= 180 && b.seed >= 0 && b.seed < 1 && ['alpha', 'stalker'].includes(b.niche) && exoNiche(b, {hunter: true, seed: b.seed}) === b.niche &&
    Object.hasOwn(data.names, b.origin) && validHuntDate(b.born) && validHuntDate(b.seen) && b.seen >= b.born && count(b.meets) && b.meets > 0 && count(b.wins) && b.wins <= b.meets &&
    keys(b.scars, ['blade', 'plasma', 'lance']) && Object.values(b.scars).every(count) && keys(b.known, ['dodge', 'parry', 'veil']) && Object.values(b.known).every(count) &&
    (b.origin === 'victor' ? b.wins > 0 : b.scars[b.origin] > 0) && (b.felled === null || validHuntDate(b.felled) && b.felled >= b.born);
}
export function validRivals(v: unknown): v is RivalRegister {
  const r = v as RivalRegister;
  if (!keys(v, ['version', 'beasts']) || r.version !== 1 || !Array.isArray(r.beasts) || r.beasts.length > limits.kept || !r.beasts.every(validRival)) return false;
  const alive = r.beasts.filter(b => b.felled === null), place = (b: Rival) => b.system + '/' + b.body;
  return alive.length <= limits.living && new Set(alive.map(place)).size === alive.length && new Set(r.beasts.map(b => place(b) + '/' + b.seed)).size === r.beasts.length;
}
export function readRivals(raw: string | null): RivalRegister | null {
  if (raw === null) return newRivals();
  try { const v: unknown = JSON.parse(raw); return validRivals(v) ? v : null; } catch { return null; }
}
