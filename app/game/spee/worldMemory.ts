import tuning from './data/worldMemory.json';
import {MATURITY, foundHabitat, validHabitat, type Habitat, type Resident} from './biosphere';
import {validCampRegister, type Camp} from './exoCamp';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import {validGalleries} from './exoGalleries';
import {validEnded, type Mission} from './exoMissions';
import {validRites, type Carcass} from './exoRites';
import {DIG_LIMIT, validDig} from './exoSurface';
import {spatialHash, type ExoDig, type ExoGallery, type ExoTerrain} from './exoTerrain';
import {regionKey} from './habitatCells';
import {starSystem} from './starCatalog';

/** What one world keeps of the hunter once he has left it. The generator gives back everything else,
 * so an untouched world weighs nothing and the number of worlds has no bound. */
export const memoryTuning = tuning;
export type KeptHabitat = {jd: number; habitat: Habitat};
export type WorldRecord = ExoWorld & {
  version: 1; first: number; last: number; stays: number;
  camp: Camp | null; digs: ExoDig[]; galleries: ExoGallery[]; bodies: Carcass[]; habitats: KeptHabitat[];
  /** Wrecks, pods and craters of errands that are over. */ sites: Mission[];
};
/** The line of a world in the log of the hunter: enough to name it and to go back. */
export type WorldHead = ExoWorld & {name: string; place: string; first: number; last: number; stays: number; camp: boolean; digs: number; prey: number};

export const worldId = (w: ExoWorld) => w.system + '/' + w.body;
export const newWorldRecord = (w: ExoWorld, jd: number): WorldRecord =>
  ({version: 1, system: w.system, body: w.body, first: jd, last: jd, stays: 0, camp: null, digs: [], galleries: [], bodies: [], habitats: [], sites: []});
export const headOf = (r: WorldRecord, prey: number): WorldHead => ({system: r.system, body: r.body, name: exoHuntBody(r)?.name ?? r.body, place: starSystem(r.system)?.name ?? '',
  first: r.first, last: r.last, stays: r.stays, camp: !!r.camp, digs: r.digs.length + r.galleries.length, prey});

const samePlace = (a: {lat: number; lon: number}, b: {lat: number; lon: number}) => a.lat === b.lat && a.lon === b.lon;
/** Holes are never filled again: the deeper of two traces of one place is the later one. */
export function joinDigs(now: readonly ExoDig[], kept: readonly ExoDig[]) {
  const out = now.map(d => ({...d}));
  for (const d of kept) {
    const same = out.find(o => sameExoWorld(o, d) && samePlace(o, d));
    if (same) same.depth = Math.max(same.depth, d.depth); else out.push({...d});
  }
  return out;
}
/** The gallery bored further wins, then the one that was cleared. */
export function joinGalleries(now: readonly ExoGallery[], kept: readonly ExoGallery[]) {
  const out = now.map(g => ({...g}));
  for (const g of kept) {
    const i = out.findIndex(o => sameExoWorld(o, g) && samePlace(o, g)), old = out[i];
    if (!old) out.push({...g});
    else if (g.sections > old.sections || g.sections === old.sections && old.blocked && !g.blocked) out[i] = {...g};
  }
  return out;
}
/** Newest first, one per region. */
export function joinHabitats(now: readonly KeptHabitat[], kept: readonly KeptHabitat[]) {
  const seen = new Set<string>();
  return [...now, ...kept].sort((a, b) => b.jd - a.jd || b.habitat.ticks - a.habitat.ticks)
    .filter(k => { const key = regionKey(k.habitat); return !seen.has(key) && !!seen.add(key); }).slice(0, tuning.habitats);
}

/** Life went on without a witness. No step is replayed: plants grow back, the old die and leave heirs on
 * their ground, and a hunted range fills up again as slowly as its survivors allow. Same record, same date: same herd. */
export function passTime(h: Habitat, days: number, terrain: ExoTerrain): Habitat {
  const seconds = days * 86400, body = exoHuntBody(h);
  if (!(seconds > 0) || !body) return h;
  const founders = foundHabitat(h, body, h.system, terrain), taken = new Set(h.animals.map(a => a.seed));
  const out: Habitat = {...h, ticks: Math.min(1e12, h.ticks + Math.round(seconds * 8)), plots: h.plots.map((p, i) => {
    if (!p) return null;
    const rest = founders.plots[i]?.food ?? p.food, stress = Math.max(0, p.stress - seconds / 100);
    return {...p, stress, litter: p.litter * Math.exp(-seconds * .016), food: rest + (p.food - rest) * Math.exp(-seconds * .02)};
  }), animals: []};
  const fresh = (n: number) => { let seed = 0, k = 0; do seed = spatialHash(out.ticks + k++, n * 7 + h.x, h.y * 5 + h.z, terrain.seed + 173); while (taken.has(seed)); return seed; };
  const add = (from: Resident, n: number, age: number) => {
    const seed = fresh(n); taken.add(seed); out.births++;
    out.animals.push({...from, ...from.home, seed, age, energy: .7, rest: 20, stride: 0, activity: 'rest'});
  };
  const span = (seed: number) => 540 + 340 * (seed * 315 % 1);
  for (const [n, a] of h.animals.entries()) {
    const age = a.age + seconds, life = span(a.seed);
    // An heir is grown up, or the whole range would be full of young for each return.
    if (age > life) { out.losses++; add(a, n, MATURITY + (age - life) % (540 - MATURITY)); }
    else out.animals.push({...a, ...(seconds > 60 ? a.home : null), age, rest: Math.max(0, a.rest - seconds), energy: Math.max(.5, a.energy), activity: 'rest'});
  }
  for (const hunter of [false, true]) {
    const born = founders.animals.filter(a => a.hunter === hunter && out.plots[a.plot]), alive = out.animals.filter(a => a.hunter === hunter).length;
    const pace = alive > 1 ? tuning.growBackSeconds : tuning.settleSeconds;
    const back = Math.floor((born.length - alive) * (1 - Math.exp(-seconds / pace)) + 1e-9);
    for (let i = 0; i < back; i++) add(born[(alive + i) % born.length], 100 + i + (hunter ? 50 : 0), MATURITY + 30 + 90 * spatialHash(i, h.x, h.y, terrain.seed));
  }
  return out;
}

const count = (n: unknown) => Number.isSafeInteger(n) && (n as number) >= 0 && (n as number) < 1e9;
/** Same strictness as the registers it came from: a record that cannot be trusted is set aside, never repaired. */
export function validWorldRecord(v: unknown, w: ExoWorld): v is WorldRecord {
  const r = v as WorldRecord;
  if (!r || typeof r !== 'object' || Object.keys(r).length !== 12 || r.version !== 1 || !sameExoWorld(r, w) || !exoHuntBody(w) ||
      !validHuntDate(r.first) || !validHuntDate(r.last) || r.last < r.first || !count(r.stays) ||
      ![r.digs, r.galleries, r.bodies, r.habitats, r.sites].every(Array.isArray) || r.digs.length > DIG_LIMIT || r.habitats.length > tuning.habitats || r.sites.length > tuning.sites) return false;
  const here = (x: ExoWorld) => sameExoWorld(x, w);
  return validCampRegister({version: 1, camp: r.camp, met: []}) && (!r.camp || here(r.camp)) && r.digs.every(d => validDig(d) && here(d)) &&
    validGalleries(r.galleries) && r.galleries.every(here) && validRites({version: 1, bodies: r.bodies, pieces: [], known: []}) && r.bodies.every(here) &&
    r.sites.every(m => validEnded(m) && here(m)) && new Set(r.sites.map(m => m.n)).size === r.sites.length &&
    r.habitats.every(k => k && Object.keys(k).length === 2 && validHuntDate(k.jd) && here(k.habitat) && validHabitat(k.habitat)) &&
    new Set(r.habitats.map(k => regionKey(k.habitat))).size === r.habitats.length;
}
