import tuning from './data/exoMounts.json';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import {beastBuild} from './exoBeasts';
import {around, cellSite, hamletsNear, inStream, slope} from './exoNaturalist';
import {ecologyOf, lineage, type Beast} from './exoLineages';
import {ruinsNear} from './exoRuins';
import {rangeTo, spatialHash, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {clamp, seedOf} from './starCatalog';

/** Mounts of a distant world: wild war horses, beasts of the catalogue, what binds them to the hunter and how
 * they carry them. Pure rules on fixed data; the session joins them to the expedition. */
export const mountTuning = tuning;
export const MOUNT_KEY = 'spee.exo.montures';
/** The battle mount of the clans. Every other kind is the identifier of a lineage. */
export const STEED = 'destrier';
/** Fastest pace that a saved step may hold. */
const {clock, wild, buck, ride, follow, care, steed, plans, names} = tuning, {PI} = Math;
export const MOUNT_TOP = ride.topMps;

export type MountOrder = 'follow' | 'wait';
export type MountPlace = ExoWorld & ExoPoint & {heading: number};
export type Mount = {
  id: string; kind: string; seed: number; name: string; from: ExoWorld; tamedJd: number;
  health: number; bond: number; /** Metres covered together. */ ridden: number; order: MountOrder; /** Lies wounded until it is tended or rested. */ down: boolean;
  /** Where it stands. Absent, it waits in the bay of the shuttle. */ at: MountPlace | null;
};
export type MountRegister = {version: 1; active: string | null; mounts: Mount[]};
export const newMountRegister = (): MountRegister => ({version: 1, active: null, mounts: []});

export type MountStats = {name: string; label: string; gallop: number; health: number; slope: number; legs: number; /** Height of the saddle, then its place behind the shoulders. */ saddle: number; seatZ: number; half: number};
const known = new Map<string, MountStats | null>();
/** What this kind can do under a rider. Nothing for a kind that cannot carry one. */
export function mountStats(kind: string): MountStats | null {
  const old = known.get(kind);
  if (old !== undefined) return old;
  let out: MountStats | null = null;
  if (kind === STEED) out = {name: steed.name, label: steed.label, gallop: steed.gallopMps, health: steed.health, slope: steed.slope, legs: steed.legs, saddle: steed.saddleM, seatZ: steed.seatZ, half: steed.halfM};
  else {
    const l = lineage(kind) as Beast | undefined, p = l?.kingdom === 'beast' ? plans[l.plan as keyof typeof plans] : undefined;
    if (l && p) { const b = beastBuild(l); out = {name: l.name, label: l.label, gallop: p.gallopMps, health: p.health, slope: p.slope, legs: p.legs, saddle: (b.hip + b.tall * .92) * l.size, seatZ: .08 * b.long * l.size, half: b.long * l.size + .3}; }
  }
  known.set(kind, out);
  return out;
}
/** The coat that this kind wears on the world where it was born. */
export function mountLineage(m: Pick<Mount, 'kind' | 'from'>): Beast | undefined {
  const body = exoHuntBody(m.from), home = body && Object.values(ecologyOf(m.from, body.biome).beasts).find(l => l.id === m.kind);
  return home ?? lineage(m.kind) as Beast | undefined;
}
export const givenName = (seed: number, taken: readonly string[]) => {
  const n = Math.floor(spatialHash(Math.floor(seed * 1e6), 3, 5, seedOf('spee-mount-name')) * names.length);
  for (let i = 0; i < names.length; i++) { const name = names[(n + i) % names.length]; if (!taken.includes(name)) return name; }
  return names[n];
};

// ---- Wild war horses ----

export type SteedSite = ExoPoint & {id: string; seed: number};
const memory = new Map<string, SteedSite | null>();
/** Half of the living worlds keep a few of them, one to a land. */
export const steedWorld = (w: ExoWorld) => !!exoHuntBody(w) && spatialHash(seedOf(w.system), seedOf(w.body), 0, seedOf('spee-steeds-v1')) < wild.worlds;
function siteIn(w: ExoWorld, x: number, y: number, z: number, terrain: ExoTerrain): SteedSite | null {
  const id = ['destrier', w.system, w.body, x, y, z].join('/'), old = memory.get(id);
  if (old !== undefined) return old;
  if (memory.size > 1024) memory.clear();
  const found = cellSite(w, x, y, z, wild.cellM, wild.share, 'spee-steeds-v1', terrain.radius);
  let site: SteedSite | null = null;
  if (found) {
    const {p, roll} = found;
    if (!terrain.taken(p, wild.quietM) && !inStream(p, terrain, 3) && slope(p, terrain, 9) <= wild.slopeM && !ruinsNear(w, p, wild.quietM, terrain).length && !hamletsNear(w, p, wild.quietM, terrain).length) site = {lat: p.lat, lon: p.lon, id, seed: roll(5)};
  }
  memory.set(id, site);
  return site;
}
export function steedsNear(w: ExoWorld, p: ExoPoint, reach: number, terrain: ExoTerrain, owned: readonly Mount[] = []) {
  if (!steedWorld(w)) return [];
  const taken = new Set(owned.map(m => m.id));
  return around(p, reach, wild.cellM, terrain.radius, (x, y, z) => siteIn(w, x, y, z, terrain)).filter(n => !taken.has(n.site.id));
}

export type WildMood = 'graze' | 'watch' | 'bolt';
export type WildSteed = {site: SteedSite; at: ExoPoint; heading: number; pace: number; stride: number; mood: WildMood; trust: number; until: number; reason: WildReason | null};
export type WildReason = 'run' | 'noise' | 'veil' | 'thrown';
export const wakeSteed = (site: SteedSite): WildSteed => ({site, at: {lat: site.lat, lon: site.lon}, heading: wrap(site.seed * 40), pace: 0, stride: site.seed * 6, mood: 'graze', trust: 0, until: 0, reason: null});

const near = (from: number, to: number, most: number) => from + clamp(to - from, -most, most);
export const turnTo = (heading: number, to: number, most: number) => wrap(heading + clamp(wrap(to - heading), -most, most));
/** One walker on open ground. A wall, a river bank too steep or a roof stops it. */
export function pace(at: ExoPoint, heading: number, metres: number, terrain: ExoTerrain, most: number) {
  const to = travel(at, heading, metres, terrain.radius), rise = terrain.footing(to) - terrain.footing(at);
  return terrain.builtOver(to) || rise > most * metres + .02 || rise < -2.6 * metres - .05 ? null : {lat: to.lat, lon: to.lon, turn: to.turn};
}
/** Goes round what stands in the way by the nearest open side. */
export function roam(o: {at: ExoPoint; heading: number}, metres: number, terrain: ExoTerrain, most: number) {
  for (const bend of [0, .5, -.5, 1.1, -1.1]) { const q = pace(o.at, wrap(o.heading + bend), metres, terrain, most); if (q) { o.at = {lat: q.lat, lon: q.lon}; o.heading = wrap(o.heading + bend * .2 + q.turn); return true; } }
  return false;
}
export const strideOf = (metres: number, size = 1) => metres * 1.55 / size;

export type Visitor = {at: ExoPoint; motion: number; veiled: boolean; offering: boolean; noise: boolean};
/** A wild horse judges whoever comes: slow steps, a bare face and an open hand win it, haste loses it. */
export function stepSteed(old: WildSteed, v: Visitor, terrain: ExoTerrain, time: number, dt: number): WildSteed {
  const s = {...old, at: old.at}, {distance, bearing} = rangeTo(s.at, v.at, terrain.radius), {slope: most} = mountStats(STEED)!;
  const bolt = (reason: WildReason, loss: number) => { s.mood = 'bolt'; s.until = time + wild.boltS; s.trust = Math.max(0, s.trust - loss); s.reason = reason; };
  if (s.mood !== 'bolt') {
    if (v.noise && distance < wild.noiseM) bolt('noise', 1);
    else if (v.motion > wild.runMps && distance < wild.runM * (1 - .45 * s.trust)) bolt('run', .3);
    else if (distance < wild.noticeM) {
      s.mood = 'watch';
      if (v.veiled) { if (distance < wild.veilM) { s.trust = Math.max(0, s.trust - dt / 12); s.reason = 'veil'; } }
      else {
        s.reason = null;
        if (v.offering && v.motion < .1 && distance < wild.offerM) s.trust = Math.min(1, s.trust + dt / wild.offerS);
        else if (v.motion < 1 && distance < wild.nearM) s.trust = Math.min(1, s.trust + dt / wild.stayS);
      }
    } else { s.mood = 'graze'; s.trust = Math.max(0, s.trust - dt / wild.loseS); }
  }
  let to = 0;
  if (s.mood === 'bolt') {
    if (time >= s.until) { s.mood = 'graze'; s.reason = null; }
    else { const away = rangeTo(v.at, s.at, terrain.radius).bearing; s.heading = turnTo(s.heading, distance > 90 ? s.heading : away + .5 * Math.sin(time * .7 + s.site.seed * 9), 3 * dt); to = distance > 120 ? 2 : wild.boltMps; }
  } else if (s.mood === 'watch') {
    s.heading = turnTo(s.heading, bearing, 1.4 * dt);
    // An offered hand is met half way.
    if (v.offering && s.trust > .45 && distance > wild.leapOnM * .8) to = 1.3;
  } else {
    const home = rangeTo(s.at, s.site, terrain.radius), idle = Math.sin(time * .11 + s.site.seed * 30) < .1;
    if (home.distance > wild.roamM * 2) { s.heading = turnTo(s.heading, home.bearing, 1.2 * dt); to = 3; }
    else if (!idle) { s.heading = turnTo(s.heading, home.distance > wild.roamM ? home.bearing : s.heading + .5 * Math.sin(time * .23 + s.site.seed * 20), .7 * dt); to = wild.calmMps; }
  }
  s.pace = near(s.pace, to, (to > s.pace ? 9 : 14) * dt);
  if (s.pace > .02) { if (!roam(s, s.pace * dt, terrain, most)) s.pace = 0; s.stride += strideOf(s.pace * dt); }
  return s;
}

// ---- On its back for the first time ----

export type Kick = 'left' | 'right' | 'rear';
export type Buck = {seed: number; count: number; kick: Kick; phase: 'rest' | 'warn' | 'tug'; left: number; grip: number; calm: number; trust: number; /** The last answer of the rider. */ held: boolean | null};
const draw = (seed: number, n: number, k: number) => spatialHash(Math.floor(seed * 1e6), n, k, seedOf('spee-buck-v1'));
const kickOf = (seed: number, n: number): Kick => (['left', 'right', 'rear'] as const)[Math.floor(draw(seed, n, 1) * 3)];
export const startBuck = (seed: number, trust: number): Buck => ({seed, count: 0, kick: kickOf(seed, 0), phase: 'rest', left: .8, grip: 100, calm: 0, trust, held: null});
/** The weight goes against the pull: to the other side, or forward when it rears. */
export const answers = (kick: Kick, i: {forward: number; right: number}) => kick === 'rear' ? i.forward > .4 && Math.abs(i.right) < .7 : kick === 'left' ? i.right > .4 : i.right < -.4;
export function stepBuck(old: Buck, i: {forward: number; right: number; clench: boolean}, dt: number): {buck: Buck; end?: 'tamed' | 'thrown'} {
  const b = {...old}, slow = i.clench ? buck.clenchCalm : 1;
  b.left -= dt;
  b.calm = Math.min(1, b.calm + dt / buck.calmS * (1 + buck.trustGain * b.trust) * slow);
  b.grip = Math.max(0, b.grip - buck.drainS * dt * (i.clench ? 1.5 : 1));
  if (b.left <= 0) {
    if (b.phase === 'rest') { b.phase = 'warn'; b.left = buck.warnS; b.held = null; }
    else if (b.phase === 'warn') { b.phase = 'tug'; b.left = buck.tugS; b.held = false; }
    else {
      // Judged once, at the end of the pull.
      if (b.held) b.calm = Math.min(1, b.calm + buck.good * (1 + b.trust) * slow);
      b.grip = Math.max(0, b.grip - (b.held ? buck.hit : buck.miss * (1.15 - .4 * b.trust) * (i.clench ? buck.clench : 1)));
      b.count++; b.kick = kickOf(b.seed, b.count); b.phase = 'rest';
      b.left = buck.restS[0] + (buck.restS[1] - buck.restS[0]) * draw(b.seed, b.count, 2);
    }
  }
  if (b.phase === 'tug' && answers(b.kick, i)) b.held = true;
  return {buck: b, end: b.grip <= 0 ? 'thrown' : b.calm >= 1 ? 'tamed' : undefined};
}

// ---- Under a rider ----

export type Gait = 'stand' | 'walk' | 'trot' | 'gallop';
export type Carry = {at: ExoPoint; heading: number; pace: number; stride: number; breath: number; winded: boolean};
export const gaitOf = (mps: number, s: MountStats): Gait => mps < .3 ? 'stand' : mps < ride.walkMps * 1.15 ? 'walk' : mps < s.gallop * (ride.trotShare + .14) ? 'trot' : 'gallop';
/** The reins ask for a side and a pace; the weight of the beast decides how soon it obeys. */
export function stepReins(old: Carry, i: {forward: number; right: number; sprint: boolean; heading: number}, s: MountStats, bond: number, dt: number): Carry {
  const c = {...old}, ask = Math.min(1, Math.hypot(i.forward, i.right));
  if (c.breath <= 0) c.winded = true; else if (c.breath >= ride.winded) c.winded = false;
  const running = i.sprint && !c.winded;
  let to = !ask ? 0 : running ? s.gallop : ask < .6 ? ride.walkMps : s.gallop * ride.trotShare;
  if (ask) {
    const way = wrap(i.heading + Math.atan2(i.right, i.forward)), off = Math.abs(wrap(way - c.heading)), k = clamp(c.pace / s.gallop, 0, 1);
    c.heading = turnTo(c.heading, way, (ride.turnSlow + (ride.turnFast - ride.turnSlow) * k) * dt);
    if (off > ride.sharp) to = Math.min(to, ride.sharpMps);
  }
  c.pace = near(c.pace, to, (to > c.pace ? ride.accel : ride.brake) * dt);
  c.breath = clamp(c.breath + (gaitOf(c.pace, s) === 'gallop' ? -100 / (ride.breathS + ride.breathBondS * bond / 100) : 100 / ride.backS * (c.pace < ride.walkMps * 1.2 ? 1 : .4)) * dt, 0, 100);
  c.stride += strideOf(c.pace * dt);
  return c;
}
/** A blade or a point carried by the run strikes harder. */
export const impetusOf = (mps: number) => Math.min(tuning.impetus.most, 1 + Math.max(0, mps - tuning.impetus.fromMps) * tuning.impetus.perMps);

/** On its own beside the hunter. `goal`: where it has to be, and how close is close enough. */
export function stepFollow(old: Carry, goal: ExoPoint, stop: number, start: number, terrain: ExoTerrain, s: Pick<MountStats, 'gallop' | 'slope'>, dt: number, ship?: ExoPoint | null): Carry {
  const c = {...old, at: old.at}, {distance, bearing} = rangeTo(c.at, goal, terrain.radius), going = c.pace > .1 ? distance > stop : distance > start;
  const to = !going ? 0 : clamp((distance - stop) * 1.1 + 1.6, 1.6, s.gallop * .92);
  if (distance > .5) c.heading = turnTo(c.heading, bearing, (going ? 3.2 : .7) * dt);
  c.pace = near(c.pace, to, (to > c.pace ? ride.accel : ride.brake) * dt);
  c.breath = Math.min(100, c.breath + 100 / ride.backS * dt); c.winded = c.breath < ride.winded && c.winded;
  if (c.pace > .02) {
    const o = {at: c.at, heading: c.heading};
    // Around the landing gear, never under it.
    if (ship) { const d = rangeTo(ship, c.at, terrain.radius); if (d.distance < ride.shipM + 1.5 && Math.cos(wrap(d.bearing + PI - c.heading)) > .2) o.heading = wrap(d.bearing + PI / 2 * (wrap(c.heading - d.bearing) > 0 ? 1 : -1)); }
    if (roam(o, c.pace * dt, terrain, s.slope * 1.25)) c.at = o.at; else c.pace = 0;
    c.stride += strideOf(c.pace * dt);
  }
  return c;
}
export const whistleReach = (bond: number) => follow.whistleM + follow.whistleBondM * bond;

// ---- The stable ----

const amount = (n: unknown, lo: number, hi: number) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
const fields = (o: unknown, n: number) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === n;
const text = (s: unknown, max: number): s is string => typeof s === 'string' && s.length > 0 && s.length <= max;
function validPlace(p: MountPlace) { return fields(p, 5) && text(p.system, 80) && text(p.body, 80) && !!exoHuntBody(p) && amount(p.lat, -90, 90) && amount(p.lon, -180, 180) && amount(p.heading, -PI, PI); }
function validMount(m: Mount) {
  const s = fields(m, 12) && text(m.kind, 60) ? mountStats(m.kind) : null;
  return !!s && text(m.id, clock.idMax) && text(m.name, 24) && amount(m.seed, 0, 1) && fields(m.from, 2) && !!exoHuntBody(m.from) && validHuntDate(m.tamedJd) &&
    amount(m.health, 0, s.health) && amount(m.bond, 0, 100) && amount(m.ridden, 0, 1e9) && (m.order === 'follow' || m.order === 'wait') && typeof m.down === 'boolean' && (m.at === null || validPlace(m.at));
}
/** Null when these bytes come from another version: they are then left alone. */
export function validMounts(r:MountRegister){
  return fields(r,3)&&r.version===1&&Array.isArray(r.mounts)&&r.mounts.length<=clock.stableMax&&r.mounts.every(validMount)&&
    new Set(r.mounts.map(m=>m.id)).size===r.mounts.length&&(r.active===null||r.mounts.some(m=>m.id===r.active));
}
export function readMounts(raw: string | null): MountRegister | null {
  if (raw === null) return newMountRegister();
  try {
    const r = JSON.parse(raw) as MountRegister;
    return validMounts(r)?r:null;
  } catch { return null; }
}
export const stableFull = (r: MountRegister) => r.mounts.length >= clock.stableMax;
export const activeMount = (r: MountRegister) => r.mounts.find(m => m.id === r.active) ?? null;
export function adopt(r: MountRegister, born: {id: string; kind: string; seed: number; from: ExoWorld; at: MountPlace}, jd: number): MountRegister {
  const s = mountStats(born.kind);
  if (!s || stableFull(r) || r.mounts.some(m => m.id === born.id)) return r;
  const m: Mount = {...born, from: {system: born.from.system, body: born.from.body}, name: givenName(born.seed, r.mounts.map(n => n.name)), tamedJd: jd, health: Math.round(s.health * .8), bond: buck.bond, ridden: 0, order: 'follow', down: false};
  return {...r, active: m.id, mounts: [...r.mounts, m]};
}
export const amend = (r: MountRegister, id: string, change: Partial<Mount>): MountRegister => ({...r, mounts: r.mounts.map(m => m.id === id ? {...m, ...change} : m)});
export type StableAction = {type: 'ride' | 'free'; id: string};
/** One mount at a time follows the hunter. A freed one goes back to its land for good. */
export function answerStable(r: MountRegister, a: StableAction): MountRegister {
  if (!r.mounts.some(m => m.id === a.id)) return r;
  if (a.type === 'ride') return r.active === a.id ? r : {...r, active: a.id};
  const mounts = r.mounts.filter(m => m.id !== a.id);
  return {...r, mounts, active: r.active === a.id ? null : r.active};
}
export const bondWord = (bond: number) => bond >= 85 ? 'Inséparable' : bond >= 55 ? 'Dévouée' : bond >= 28 ? 'Confiante' : 'Farouche';
export const onWorld = (m: Mount, w: ExoWorld) => !!m.at && sameExoWorld(m.at, w);
export const tended = (m: Mount) => { const s = mountStats(m.kind)!; return {health: Math.min(s.health, m.health + care.kit), down: false}; };
