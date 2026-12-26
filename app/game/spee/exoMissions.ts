import data from './data/exoMissions.json';
import tuning from './data/exoHuntTuning.json';
import {exoHuntBody, exoSpecies, sameExoWorld, validHuntDate, type ExoWorld, type Niche} from './exoBestiary';
import type {Bag} from './exoGear';
import type {ExoHuntState} from './exoHuntState';
import {ruinsNear} from './exoRuins';
import {STAR_SYSTEMS, mul, seedOf} from './starCatalog';
import {rangeTo, spatialHash, surfaceFrame, travel, type ExoPoint, type ExoTerrain} from './exoTerrain';

/** Errands with an address: a distress call names a world, and its beacon a place on it.
 * No honour here. What the hunter brings back is matter, care and a line in the ship's book. */
export const MISSION_KEY = 'spee.exo.missions';
export type MissionKind = keyof typeof data.missions;
export type Site = ExoPoint & {heading: number};
/** find the beacon · read the mask · follow the blood · set the charge · tend · bring the ship · settle with the beast · tell it aboard */
export type MissionStep = 'find' | 'read' | 'track' | 'charge' | 'tend' | 'ship' | 'avenge' | 'report';
export type Mission = ExoWorld & {
  kind: MissionKind; /** Rank in the book: with the kind, it fixes everything else. */ n: number; jd: number;
  site: Site | null; step: MissionStep; /** Traces found so far. */ found: number; /** Length of the hunt register when the killer was named. */ takes: number;
};
export type MissionRegister = {version: 1; active: Mission | null; done: {kind: MissionKind; n: number; jd: number}[]};
export type MissionCard = {name: string; signal: string; task: string; words: string; gain: Bag};

export const missionTuning = data;
export const missionKinds = Object.keys(data.missions) as MissionKind[];
export const missionCard = (kind: MissionKind): MissionCard => data.missions[kind];
export const newMissionRegister = (): MissionRegister => ({version: 1, active: null, done: []});
/** Every kind has its own order, and nothing outside this order is accepted. */
export const missionSteps: Record<MissionKind, readonly MissionStep[]> = {
  wreck: ['find', 'read', 'charge', 'report'], trail: ['find', 'track', 'read', 'avenge', 'report'], kin: ['find', 'tend', 'ship', 'report'],
};

const seedFor = (kind: MissionKind, n: number) => seedOf('spee-missions-v1/' + kind + '/' + n);
const roll = (m: Pick<Mission, 'kind' | 'n'>, k: number) => spatialHash(m.n, k, 0, seedFor(m.kind, m.n));
export const missionRoll = roll;
const worlds: ExoWorld[] = [];
function everyWorld() {
  if (!worlds.length) for (const s of STAR_SYSTEMS) for (const b of s.bodies) if (exoHuntBody({system: s.id, body: b.id})) worlds.push({system: s.id, body: b.id});
  return worlds;
}
/** One errand of each kind, on three different worlds. The same book always gives the same three. */
export function missionOffers(r: MissionRegister): (ExoWorld & {kind: MissionKind; n: number})[] {
  const n = r.done.length, taken: ExoWorld[] = [];
  return missionKinds.map(kind => {
    const free = everyWorld().filter(w => !taken.some(t => sameExoWorld(t, w))), w = free[Math.floor(roll({kind, n}, 0) * free.length)];
    taken.push(w);
    return {kind, n, ...w};
  });
}
export function acceptMission(r: MissionRegister, kind: MissionKind, jd: number): MissionRegister {
  const o = missionOffers(r).find(m => m.kind === kind);
  if (r.active || r.done.length >= data.done || !o || !validHuntDate(jd)) return r;
  return {...r, active: {...o, jd, site: null, step: 'find', found: 0, takes: 0}};
}
export const dropMission = (r: MissionRegister): MissionRegister => r.active ? {...r, active: null} : r;
/** Told aboard, once: the entry leaves the board in the same write that files it. */
export function reportMission(r: MissionRegister, jd: number): MissionRegister {
  if (r.active?.step !== 'report' || !validHuntDate(jd)) return r;
  return {version: 1, active: null, done: [...r.done, {kind: r.active.kind, n: r.active.n, jd}]};
}
/** The only way forward: to the next step of this kind. */
export function advance(r: MissionRegister, patch: Partial<Pick<Mission, 'takes'>> = {}): MissionRegister {
  const m = r.active; if (!m) return r;
  const order = missionSteps[m.kind], step = order[order.indexOf(m.step) + 1];
  return step ? {...r, active: {...m, ...patch, step}} : r;
}

/** Firm, level ground, away from stones, cities, water and drill holes. */
function sound(w: ExoWorld, p: ExoPoint, t: ExoTerrain, slope: number) {
  const heights: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const q = i ? travel(p, i * Math.PI / 6, i % 2 ? 13 : 6, t.radius) : p, v = mul(surfaceFrame(q).up, t.radius);
    if (Math.abs(t.stream(v.x, v.y, v.z)) < 1.6) return false;
    heights.push(t.base(v.x, v.y, v.z));
  }
  return Math.max(...heights) - Math.min(...heights) <= slope && !t.taken(p, data.cityM) && !ruinsNear(w, p, data.quietM, t).length && !t.passages.some(g => g.distance(p) < 20);
}
/** The beacon is caught in flight, at a walk or a short hop from there. Twenty tries, then none: never an impossible place. */
export function missionSite(m: Mission, from: ExoPoint, t: ExoTerrain): Site | null {
  for (let i = 0; i < data.tries; i++) {
    const p = travel(from, 2 * Math.PI * roll(m, 10 + i), data.nearM + (data.farM - data.nearM) * roll(m, 40 + i), t.radius), at = {lat: p.lat, lon: p.lon};
    if (sound(m, at, t, data.slopeM * (i < 12 ? 1 : 1.7))) return {...at, heading: (2 * roll(m, 5) - 1) * Math.PI};
  }
  return null;
}
/** Plan of a site: x to the right of its heading, z behind it. */
export function sitePoint(s: Site, [x, z]: readonly number[], radius: number): ExoPoint {
  const {lat, lon} = travel(s, s.heading + Math.atan2(x, -z), Math.hypot(x, z), radius);
  return {lat, lon};
}
/** Blood from the pod to the one who lost it: each trace, then the body. */
export function bloodTrail(m: Mission, radius: number): Site[] {
  const {traces, stepM: [lo, hi], turn} = data.trail, out: Site[] = [];
  let at: Site = m.site!;
  for (let i = 0; i <= traces; i++) {
    const p = travel(at, at.heading, lo + (hi - lo) * roll(m, 60 + i), radius);
    at = {lat: p.lat, lon: p.lon, heading: at.heading + p.turn + (2 * roll(m, 70 + i) - 1) * turn}; out.push(at);
  }
  return out;
}
/** Where the fallen or the wounded hunter lies. */
export function bodySite(m: Mission, radius: number): Site {
  if (m.kind === 'trail') return bloodTrail(m, radius).at(-1)!;
  return {...sitePoint(m.site!, data[m.kind].bodyAt, radius), heading: m.site!.heading + (m.kind === 'wreck' ? 2.1 : -.9)};
}
/** The killer: one species of this world, named by the recording. */
export const killerOf = (m: Pick<Mission, 'kind' | 'n'>): Niche => roll(m, 3) < .5 ? 'alpha' : 'stalker';
export const killerName = (m: Mission) => exoSpecies(m, killerOf(m))!.name;
/** Judged on the hunt register alone, from the line where the killer was named. */
export const avenged = (m: Mission, hunt: ExoHuntState) => hunt.takes.slice(m.takes).some(t => sameExoWorld(t, m) && t.niche === killerOf(m));
export const missionMemory = (m: Mission): readonly string[] => m.kind === 'kin' ? [] : data.memories[m.kind][Math.floor(roll(m, 4) * data.memories[m.kind].length)];
export const missionShip = (m: Pick<Mission, 'kind' | 'n'>) => data.ships[Math.floor(roll(m, 6) * data.ships.length)];
export const missionLook = (m: Pick<Mission, 'kind' | 'n'>, own?: string) => { const free = data.looks.filter(l => l !== own); return free[Math.floor(roll(m, 7) * free.length)]; };

const BODY = .4;
/** The wreck stops a walker, who can always step back. */
export function missionBlocks(m: Mission, from: ExoPoint, to: ExoPoint, radius: number) {
  const plan = (p: ExoPoint) => { const {distance, bearing} = rangeTo(m.site!, p, radius), a = bearing - m.site!.heading; return [distance * Math.sin(a), -distance * Math.cos(a)]; };
  const [bx, bz] = plan(to); if (Math.hypot(bx, bz) > 40) return false;
  const [ax, az] = plan(from);
  return data[m.kind].solid.some(([x, z, r]) => { const next = Math.hypot(bx - x, bz - z); return next < r + BODY && next < Math.hypot(ax - x, az - z); });
}

const keys = (v: unknown, fields: readonly string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const whole = (n: unknown, max: number) => Number.isSafeInteger(n) && (n as number) >= 0 && (n as number) <= max;
const isKind = (k: unknown): k is MissionKind => typeof k === 'string' && Object.hasOwn(data.missions, k);
const within = (n: unknown, max: number) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= max;
function validActive(m: Mission, n: number) {
  if (!keys(m, ['kind', 'n', 'system', 'body', 'jd', 'site', 'step', 'found', 'takes']) || !isKind(m.kind) || m.n !== n || !validHuntDate(m.jd) || !exoHuntBody(m) ||
      !missionSteps[m.kind].includes(m.step) || !whole(m.found, data.trail.traces) || !whole(m.takes, tuning.limits.takes)) return false;
  if (m.site === null) return m.step === 'find' && !m.found;
  return keys(m.site, ['lat', 'lon', 'heading']) && within(m.site.lat, 90) && within(m.site.lon, 180) && within(m.site.heading, Math.PI);
}
/** The place of an errand that is over: what fell there stays there. */
export const validEnded = (m: Mission) => !!m && whole(m.n, data.done) && validActive(m, m.n) && m.step === 'report' && m.site !== null;
export function validMissionRegister(value: unknown): value is MissionRegister {
  const r = value as MissionRegister;
  return keys(r, ['version', 'active', 'done']) && r.version === 1 && Array.isArray(r.done) && r.done.length <= data.done &&
    r.done.every((d, i) => keys(d, ['kind', 'n', 'jd']) && isKind(d.kind) && d.n === i && validHuntDate(d.jd)) && (r.active === null || validActive(r.active, r.done.length));
}
export function readMissionRegister(raw: string | null): MissionRegister | null {
  if (raw === null) return newMissionRegister();
  try { const value = JSON.parse(raw); return validMissionRegister(value) ? value : null; } catch { return null; }
}
