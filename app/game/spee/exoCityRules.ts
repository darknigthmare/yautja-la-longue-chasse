import {exoHuntBody, validHuntDate, type ExoWorld} from './exoBestiary';
import {cityBlocked, cityTuning, roofAt, type City} from './exoCityPlan';
import {spatialHash} from './exoRelief';
import {wrap} from './exoTerrain';

/** The law of an advanced city: who sees the hunter, who answers, and the wanted killer it cannot catch.
 * People of the street are never prey. A mark is not a skull: no honour comes from here. */
export const CITY_KEY = 'spee.exo.cities';
const {alarm, foes: kinds, strike, contract, pitchM: PITCH} = cityTuning;
const {hz} = cityTuning.clock;
export type FoeKind = keyof typeof kinds;
export const WANTED = ['lame', 'tireur', 'cuirasse'] as const;
export type Wanted = typeof WANTED[number];
export type FoeMode = 'calm' | 'move' | 'tell' | 'strike' | 'recover' | 'dead';
export type Spot = {x: number; y: number; z: number};
export type Foe = Spot & {
  id: string; kind: FoeKind; yaw: number; hp: number; mode: FoeMode; since: number; until: number; aim: Spot | null; stride: number; walk: number;
  hurt: number; goal: {x: number; z: number} | null; side: number; hit: boolean; marked: boolean; seed: number;
  /** Last tick at which it held the hunter in sight while calm. */
  watching: number;
};
export type Bolt = {from: Spot; to: Spot; since: number; until: number; damage: number; foe: string; heavy: boolean};
export type CityCue = {type: 'seen' | 'alert' | 'calm' | 'tell' | 'shot' | 'wound' | 'glance' | 'silent' | 'fall' | 'reached' | 'machine' | 'near'; id: string};
export type CityState = {
  city: City; period: number; tick: number; units: number; foes: Foe[]; bolts: Bolt[]; suspicion: number; level: number; last: Spot | null; seen: number; since: number; losses: number; called: number;
  taking: {id: string; ticks: number} | null; told: boolean;
};
export type CityMark = {city: string; period: number; kind: Wanted; name: string; jd: number; called: boolean};
export type CityVisit = ExoWorld & {id: string; jd: number};
export type CityRegister = {version: 1; visits: CityVisit[]; marks: CityMark[]; contract: {city: string; period: number} | null};
export const newCityRegister = (): CityRegister => ({version: 1, visits: [], marks: [], contract: null});
export const periodOf = (jd: number) => Math.floor(jd / contract.emptyDays);
export const kindOf = (f: Foe) => kinds[f.kind];
export const isWanted = (k: FoeKind): k is Wanted => (WANTED as readonly string[]).includes(k);

/** The killer that this city hunts for the season: who, and where they hide. */
export function wantedIn(c: City, period: number) {
  const roll = (n: number) => spatialHash(period & 0xffff, n, 11, c.seed), kind = WANTED[Math.floor(roll(0) * WANTED.length)];
  const fits = c.lots.filter(l => Math.hypot(l.x, l.z) > c.radius * .35 && l.kind === (kind === 'tireur' ? 'terrasses' : 'jardin')), lot = fits.length ? fits[Math.floor(roll(1) * fits.length)] : undefined;
  // The marksman holds a roof. The others keep to a garden, or to a crossing when the city has none.
  const high = kind === 'tireur' && lot?.parts.at(-1), at = lot ? high ? {x: high.x, z: high.z} : {x: lot.x, z: lot.z} : {x: 3 * PITCH, z: 2 * PITCH};
  const syllable = (n: number) => cityTuning.starts[Math.floor(roll(n) * cityTuning.starts.length)] + cityTuning.ends[Math.floor(roll(n + 1) * cityTuning.ends.length)];
  return {kind, name: syllable(4), x: at.x, z: at.z, y: roofAt(c, at.x, at.z)};
}
const born = (c: City, kind: FoeKind, id: string, x: number, z: number, y = roofAt(c, x, z)): Foe => {
  const seed = spatialHash(id.length, Math.round(x), Math.round(z), c.seed);
  return {id, kind, x, y, z, yaw: seed * 6.28 - 3.14, hp: kinds[kind].hp, mode: 'calm', since: 0, until: 0, aim: null, stride: seed * 9, walk: 0, hurt: -99, goal: null, side: seed < .5 ? -1 : 1, hit: false, marked: false, seed, watching: -1};
};
export function wakeCity(c: City, jd: number, r: CityRegister): CityState {
  const period = periodOf(jd), roll = (n: number, m: number) => spatialHash(n, m, 5, c.seed), n = Math.floor(c.radius / PITCH) - 1, foes: Foe[] = [];
  // Sentinels walk the streets; watch drones turn over the roofs.
  for (let i = 0; i < cityTuning.guards; i++) { const a = (i + roll(i, 1)) / cityTuning.guards * 6.28, m = (.25 + .6 * roll(i, 2)) * n; foes.push(born(c, 'garde', 'garde-' + i, Math.round(Math.sin(a) * m) * PITCH + 3, Math.round(Math.cos(a) * m) * PITCH + 3)); }
  for (let i = 0; i < cityTuning.drones; i++) { const a = i / cityTuning.drones * 6.28 + 1, m = (.3 + .4 * roll(i, 3)) * c.radius, x = Math.sin(a) * m, z = Math.cos(a) * m; foes.push(born(c, 'drone', 'drone-' + i, x, z, roofAt(c, x, z) + 9)); }
  if (!r.marks.some(m => m.city === c.id && m.period === period)) {
    const w = wantedIn(c, period); foes.push(born(c, w.kind, 'banni', w.x, w.z, w.y));
  }
  return {city: c, period, tick: 0, units: 0, foes, bolts: [], suspicion: 0, level: 0, last: null, seen: -1e6, since: 0, losses: 0, called: 0, taking: null, told: false};
}

const near = (v: number) => Math.round(v / PITCH) * PITCH;
const open = (c: City, x: number, z: number, y: number) => Math.abs(roofAt(c, x, z) - y) < .6;
function clearWay(c: City, a: Spot, x: number, z: number) {
  const far = Math.hypot(x - a.x, z - a.z), n = Math.ceil(far / 1.5);
  for (let i = 1; i <= n; i++) if (!open(c, a.x + (x - a.x) * i / n, a.z + (z - a.z) * i / n, a.y)) return false;
  return true;
}
/** The next corner on the way: every street runs straight through the city. */
export function cityWay(c: City, a: Spot, x: number, z: number): {x: number; z: number} {
  if (Math.hypot(x - a.x, z - a.z) < 60 && clearWay(c, a, x, z)) return {x, z};
  const sx = near(a.x), sz = near(a.z), onX = Math.abs(a.x - sx) < 6, onZ = Math.abs(a.z - sz) < 6, tx = near(x), tz = near(z);
  if (!onX && !onZ) return Math.abs(a.x - sx) < Math.abs(a.z - sz) ? {x: sx, z: a.z} : {x: a.x, z: sz};
  // Along one street to the corner that turns towards the goal.
  if (onX && onZ) return Math.abs(tx - sx) > 1 && (Math.abs(tx - sx) >= Math.abs(tz - sz) || Math.abs(tz - sz) < 1) ? {x: tx, z: sz} : Math.abs(tz - sz) > 1 ? {x: sx, z: tz}
    : Math.abs(x - tx) < Math.abs(z - tz) ? {x: sx, z} : {x, z: sz};
  if (onX) return Math.abs(tx - sx) < 1 && Math.abs(x - tx) < 6 ? {x: sx, z} : {x: sx, z: Math.abs(tz - a.z) > 1 ? tz : sz};
  return Math.abs(tz - sz) < 1 && Math.abs(z - tz) < 6 ? {x, z: sz} : {x: Math.abs(tx - a.x) > 1 ? tx : sx, z: sz};
}
function walk(c: City, f: Foe, x: number, z: number, speed: number, dt: number) {
  const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz), step = Math.min(d, speed * dt);
  if (d < .05) return false;
  const nx = f.x + dx / d * step, nz = f.z + dz / d * step;
  if (f.kind === 'drone') { f.x = nx; f.z = nz; }
  else if (open(c, nx, nz, f.y)) { f.x = nx; f.z = nz; }
  else if (open(c, nx, f.z, f.y) && Math.abs(dx) > .02) f.x = nx;
  else if (open(c, f.x, nz, f.y) && Math.abs(dz) > .02) f.z = nz;
  else return false;
  f.stride += step * 3.2; f.walk = Math.min(1, speed / 6);
  return true;
}
const turn = (f: Foe, x: number, z: number, k: number) => { f.yaw = wrap(f.yaw + wrap(Math.atan2(x - f.x, z - f.z) - f.yaw) * k); };
const chestOf = (f: Foe) => f.y + kindOf(f).tall * .62;

export type CityInput = {
  passage?:boolean;
  at: Spot & {yaw: number; pitch: number}; inside: boolean; veiled: boolean; dodging: boolean; weapon?: 'blade' | 'plasma'; /** Thrown, not fired. */ quiet?: boolean; reachM: number; arc: number; rangeM: number; damage: number; holding: boolean; still: boolean;
};
export type CityHarm = {id: string; damage: number};

/** The foe that a shot along the eyes would meet. */
export function cityAim(s: CityState, at: CityInput['at'], range: number) {
  const eye = {x: at.x, y: at.y + 1.8, z: at.z}, out: {foe: Foe; distance: number; off: number}[] = [];
  for (const f of s.foes) {
    if (f.mode === 'dead') continue;
    const dx = f.x - eye.x, dy = chestOf(f) - eye.y, dz = f.z - eye.z, flat = Math.hypot(dx, dz), d = Math.hypot(flat, dy);
    if (d > range) continue;
    const slack = Math.atan2(kindOf(f).body, Math.max(1, d)), side = Math.max(0, Math.abs(wrap(Math.atan2(dx, dz) - at.yaw)) - slack), lift = Math.max(0, Math.abs(Math.atan2(dy, flat) - at.pitch) - slack);
    if (side > strike.assistDeg * Math.PI / 180 || lift > strike.assistLiftDeg * Math.PI / 180 || cityBlocked(s.city, eye, {x: f.x, y: chestOf(f), z: f.z})) continue;
    out.push({foe: f, distance: d, off: side + lift * .4});
  }
  return out.sort((a, b) => a.off - b.off || a.distance - b.distance)[0];
}
const raise = (s: CityState, level: number, cues: CityCue[]) => {
  if (level <= s.level) return;
  s.level = Math.min(alarm.maxLevel, level); s.since = s.tick; s.suspicion = 1; cues.push({type: 'alert', id: 'cite'});
  if (s.level === 3 && !s.foes.some(f => f.kind === 'executeur')) { s.foes.push(born(s.city, 'executeur', 'executeur', 0, 12)); cues.push({type: 'machine', id: 'executeur'}); }
};
const rouse = (f: Foe, s: CityState) => { if (f.mode === 'calm') { f.mode = 'move'; f.since = s.tick; f.until = s.tick + 14; } };

function hurt(s: CityState, f: Foe, base: number, at: Spot, silent: boolean, cues: CityCue[]) {
  const k = kindOf(f), front = Math.cos(wrap(Math.atan2(at.x - f.x, at.z - f.z) - f.yaw)), factor = silent ? strike.silent : front > .25 ? k.front : front < -.35 ? k.back : 1;
  f.hp -= base * factor; f.hurt = s.tick; cues.push({type: factor < .6 ? 'glance' : 'wound', id: f.id});
  if (isWanted(f.kind)) s.told = true;
  if (f.hp > 0) { rouse(f, s); return; }
  f.hp = 0; f.mode = 'dead'; f.since = s.tick; f.aim = null; cues.push({type: silent ? 'silent' : 'fall', id: f.id});
  if (!isWanted(f.kind)) s.losses++;
}
function blow(s: CityState, o: CityInput, cues: CityCue[]) {
  const {at, weapon} = o, wild = s.level > 0;
  if (!weapon) return;
  if (weapon === 'plasma') { const hit = cityAim(s, at, o.rangeM); if (hit) hurt(s, hit.foe, o.damage, at, false, cues); }
  else for (const f of s.foes) {
    if (f.mode === 'dead' || Math.abs(f.y - at.y) > strike.liftM + (f.kind === 'executeur' ? 1 : 0)) continue;
    const d = Math.hypot(f.x - at.x, f.z - at.z);
    if (d > o.reachM + kindOf(f).body || d > .6 && Math.abs(wrap(Math.atan2(f.x - at.x, f.z - at.z) - at.yaw)) > o.arc) continue;
    hurt(s, f, o.damage, at, f.mode === 'calm' && !wild, cues);
  }
  // A shot rings through the streets; a blade is heard by those beside it.
  const loud = weapon === 'plasma' && !o.quiet, ear = loud ? alarm.hearShotM : alarm.hearBladeM;
  if (!s.foes.some(f => f.mode !== 'dead' && !isWanted(f.kind) && Math.hypot(f.x - at.x, f.z - at.z) < ear)) return;
  if (o.inside && (loud || s.losses)) { s.last = {x: at.x, y: at.y, z: at.z}; s.seen = s.tick; raise(s, Math.max(1, s.losses > 4 ? 3 : s.losses ? 2 : 1), cues); }
}

function sees(s: CityState, f: Foe, o: CityInput) {
  if (o.veiled || o.passage && !s.level && !o.weapon && !isWanted(f.kind)) return false;
  const {at} = o, d = Math.hypot(at.x - f.x, at.z - f.z), alert = s.level > 0 || f.mode !== 'calm', far = alert ? alarm.alertSeeM : alarm.seeM;
  if (d > far || !alert && d > alarm.nearM && Math.abs(wrap(Math.atan2(at.x - f.x, at.z - f.z) - f.yaw)) > alarm.halfArcDeg * Math.PI / 180) return false;
  // From the street, a calm sentinel does not look up at the roofs.
  if (!alert && f.kind === 'garde' && at.y - f.y > alarm.roofM) return false;
  return !cityBlocked(s.city, {x: f.x, y: f.y + kindOf(f).tall * .9, z: f.z}, {x: at.x, y: at.y + 1.5, z: at.z});
}

function act(s: CityState, f: Foe, o: CityInput, dt: number, harm: CityHarm[], cues: CityCue[]) {
  const k = kindOf(f), {at} = o, {city, tick} = s, banned = isWanted(f.kind);
  f.walk *= .86;
  if (f.mode === 'dead') { if (f.kind === 'drone') f.y = Math.max(roofAt(city, f.x, f.z), f.y - 9 * dt); return; }
  const dx = at.x - f.x, dz = at.z - f.z, d = Math.hypot(dx, dz), seen = o.inside && sees(s, f, o);
  if (seen && !banned) {
    if (s.level) { s.last = {x: at.x, y: at.y, z: at.z}; s.seen = tick; }
    else {
      const before = s.suspicion; s.suspicion = Math.min(1, before + alarm.perSecond * (1.25 - d / alarm.seeM) * dt);
      if (before < .35 && s.suspicion >= .35) cues.push({type: 'seen', id: f.id});
      turn(f, at.x, at.z, .12); f.watching = tick;
      if (s.suspicion >= 1) { s.last = {x: at.x, y: at.y, z: at.z}; s.seen = tick; raise(s, 1, cues); } else return;
    }
  }
  if (f.kind === 'drone') { const want = Math.max(roofAt(city, f.x, f.z) + 5, (s.level && s.last ? s.last.y : 0) + 8); f.y += Math.max(-6 * dt, Math.min(9 * dt, want - f.y)); }
  if (f.mode === 'tell') {
    // It follows its mark, then holds its line: the last instants are the ones to move in.
    if (f.until - tick > 8) { f.aim = {x: at.x, y: at.y + 1.1, z: at.z}; turn(f, at.x, at.z, .2); }
    if (tick < f.until) return;
    f.mode = 'strike'; f.since = tick; f.hit = false; cues.push({type: 'shot', id: f.id});
    if (k.bolt) {
      const from = {x: f.x, y: chestOf(f), z: f.z}, to = f.aim!, far = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      s.bolts.push({from, to, since: tick, until: tick + Math.max(1, Math.round(far / k.bolt * hz)), damage: k.damage, foe: f.id, heavy: k.damage > 15}); f.until = tick + 6;
    } else f.until = tick + (f.kind === 'lame' ? 15 : 6);
    return;
  }
  if (f.mode === 'strike') {
    if (f.kind === 'lame' && f.aim) walk(city, f, f.aim.x, f.aim.z, 15, dt);
    const reach = f.kind === 'lame' ? 1.9 : f.kind === 'cuirasse' ? k.range : 0;
    if (reach && !f.hit && !o.dodging && Math.hypot(at.x - f.x, at.z - f.z) < reach && Math.abs(at.y - f.y) < 2.4) { f.hit = true; harm.push({id: f.id, damage: k.damage}); cues.push({type: 'reached', id: f.id}); }
    if (tick >= f.until) { f.mode = 'recover'; f.since = tick; f.until = tick + k.recover; }
    return;
  }
  if (f.mode === 'recover') { if (tick < f.until) return; f.mode = 'move'; f.since = tick; f.until = tick + 10 + Math.floor(30 * f.seed); f.side *= -1; }
  if (banned && f.mode === 'calm') {
    if (o.inside && d < 26 && seen) { rouse(f, s); s.told = true; cues.push({type: 'near', id: f.id}); }
    return;
  }
  // The banned one fights alone and never calls the law.
  const after = banned ? d < 90 ? at : null : s.level && s.last && Math.hypot(s.last.x - f.x, s.last.z - f.z) < alarm.callM + (f.kind === 'executeur' ? 400 : 0) ? s.last : null;
  if (!after) { f.mode = 'calm'; if (!banned) patrol(s, f, dt); return; }
  rouse(f, s);
  if (seen && d < k.range && tick >= f.until && (k.bolt || Math.abs(at.y - f.y) < 2.4)) { f.mode = 'tell'; f.since = tick; f.until = tick + k.tell; f.aim = {x: at.x, y: at.y + 1.1, z: at.z}; cues.push({type: 'tell', id: f.id}); return; }
  if (seen && d < k.far && d > k.near) {
    // It never stands still in front of the hunter.
    const a = Math.atan2(dx, dz) + f.side * 1.45; turn(f, at.x, at.z, .2);
    if (!walk(city, f, f.x + Math.sin(a) * 2, f.z + Math.cos(a) * 2, k.speed * .55, dt)) f.side *= -1;
  } else if (seen && d <= k.near) { turn(f, at.x, at.z, .2); walk(city, f, f.x - dx / Math.max(.1, d) * 2, f.z - dz / Math.max(.1, d) * 2, k.speed * .7, dt); }
  else if (f.kind === 'tireur') turn(f, after.x, after.z, .1);
  else { const g = f.kind === 'drone' ? after : cityWay(city, f, after.x, after.z); turn(f, g.x, g.z, .2); walk(city, f, g.x, g.z, k.speed, dt); }
}
function patrol(s: CityState, f: Foe, dt: number) {
  const {city} = s, k = kindOf(f);
  if (!k.calm) return;
  if (f.kind === 'drone') { const a = Math.atan2(f.x, f.z) + .3 * f.side, m = (.3 + .4 * f.seed) * city.radius, x = Math.sin(a) * m, z = Math.cos(a) * m; turn(f, x, z, .06); walk(city, f, x, z, k.calm, dt); return; }
  if (!f.goal || Math.hypot(f.goal.x - f.x, f.goal.z - f.z) < 1.2) {
    // To one of the next corners, never back at once.
    const x = near(f.x), z = near(f.z), pick = Math.floor(spatialHash(Math.round(f.x), Math.round(f.z), s.tick >> 6, city.seed) * 4), [u, v] = [[1, 0], [0, 1], [-1, 0], [0, -1]][pick], gx = x + u * PITCH, gz = z + v * PITCH;
    f.goal = Math.hypot(gx, gz) < city.radius - 30 ? {x: gx + 3, z: gz + 3} : {x: near(f.x * .6) + 3, z: near(f.z * .6) + 3};
  }
  const g = cityWay(city, f, f.goal.x, f.goal.z); turn(f, g.x, g.z, .08);
  if (!walk(city, f, g.x, g.z, k.calm, dt)) f.goal = null;
}

/** Changes `s` in place: a city awake lives in memory only. */
export function stepCity(s: CityState, seconds: number, o: CityInput) {
  const harm: CityHarm[] = [], cues: CityCue[] = [], dt = 1 / hz;
  blow(s, o, cues);
  s.units += seconds * hz;
  while (s.units >= 1 - 1e-9) {
    s.units -= 1; s.tick++;
    const {tick, at} = {...s, at: o.at};
    for (const f of s.foes) act(s, f, o, dt, harm, cues);
    s.bolts = s.bolts.filter(b => {
      if (tick < b.until) return true;
      if (!o.dodging && Math.hypot(at.x - b.to.x, at.z - b.to.z) < strike.missM && Math.abs(at.y + 1.1 - b.to.y) < 1.6 && !cityBlocked(s.city, b.from, b.to)) { harm.push({id: b.foe, damage: b.damage}); cues.push({type: 'reached', id: b.foe}); }
      return tick < b.until + 5;
    }).filter(b => tick <= b.until);
    if (s.level) {
      const lost = tick - s.seen;
      if (lost < 20 && s.level < 3 && tick - s.since > alarm.raiseS * hz) raise(s, s.level + 1, cues);
      if (lost > alarm.forgetS * hz && tick - s.since > alarm.stepDownS * hz) { s.level--; s.since = tick; if (!s.level) { s.last = null; s.suspicion = 0; s.losses = 0; cues.push({type: 'calm', id: 'cite'}); } }
      // Reinforcements leave the plaza one by one.
      if (s.level > 1 && s.called < 10 && tick % (hz * 11) === 0 && s.foes.filter(f => f.kind === 'garde' && f.mode !== 'dead').length < 7) s.foes.push(born(s.city, 'garde', 'renfort-' + s.called++, 3, s.called % 2 ? 6 : -6));
    } else if (!s.foes.some(f => f.watching === tick)) s.suspicion = Math.max(0, s.suspicion - alarm.calmPerSecond * dt * (o.veiled ? 3 : 1));
    const body = o.holding && o.still && fallenHere(s, at);
    s.taking = body ? {id: body.id, ticks: s.taking?.id === body.id ? s.taking.ticks + 1 : 1} : null;
  }
  return {harm, cues};
}
/** The banned one, down and not yet marked, within arm's reach. */
export const fallenHere = (s: CityState, at: Spot) => s.foes.find(f => isWanted(f.kind) && f.mode === 'dead' && !f.marked && Math.hypot(f.x - at.x, f.z - at.z) <= contract.markM && Math.abs(f.y - at.y) < 2.5);

export function visitCity(r: CityRegister, w: ExoWorld, id: string, jd: number): CityRegister {
  return r.visits.some(v => v.id === id) ? r : {...r, visits: [...r.visits.slice(-(contract.register - 1)), {system: w.system, body: w.body, id, jd}]};
}
export function takeContract(r: CityRegister, city: string, period: number): CityRegister {
  return r.contract?.city === city && r.contract.period === period || r.marks.some(m => m.city === city && m.period === period) ? r : {...r, contract: {city, period}};
}
export function markWanted(r: CityRegister, s: CityState, jd: number): CityRegister {
  const {city, period} = s;
  if (r.marks.some(m => m.city === city.id && m.period === period)) return r;
  const w = wantedIn(city, period), called = r.contract?.city === city.id && r.contract.period === period;
  return {...r, contract: called ? null : r.contract, marks: [...r.marks.slice(-(contract.register - 1)), {city: city.id, period, kind: w.kind, name: w.name, jd, called}]};
}
const keys = (v: unknown, names: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const text = (v: unknown) => typeof v === 'string' && v.length > 0 && v.length < 120;
export function validCities(value: unknown): value is CityRegister {
  const r = value as CityRegister;
  if (!keys(r, ['version', 'visits', 'marks', 'contract']) || r.version !== 1 || !Array.isArray(r.visits) || !Array.isArray(r.marks) || r.visits.length > contract.register || r.marks.length > contract.register) return false;
  if (r.contract !== null && !(keys(r.contract, ['city', 'period']) && text(r.contract.city) && Number.isSafeInteger(r.contract.period))) return false;
  return new Set(r.visits.map(v => v?.id)).size === r.visits.length && new Set(r.marks.map(m => m?.city + '#' + m?.period)).size === r.marks.length &&
    r.visits.every(v => keys(v, ['system', 'body', 'id', 'jd']) && !!exoHuntBody(v) && text(v.id) && v.id.startsWith(v.body + '/') && validHuntDate(v.jd)) &&
    r.marks.every(m => keys(m, ['city', 'period', 'kind', 'name', 'jd', 'called']) && text(m.city) && text(m.name) && Number.isSafeInteger(m.period) && WANTED.includes(m.kind) && validHuntDate(m.jd) && typeof m.called === 'boolean');
}
/** Nothing is ever written over a register that this version cannot read. */
export function readCities(raw: string | null): CityRegister | null {
  if (raw === null) return newCityRegister();
  try { const v = JSON.parse(raw); return validCities(v) ? v : null; } catch { return null; }
}
