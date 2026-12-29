import {depositAt} from './regionalRelief';
import data from './data/exoNaturalist.json';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import exoIdentityData from './data/exoIdentity.json';
import {ecologyOf, lineage, type Snare} from './exoLineages';
import {ruinsNear} from './exoRuins';
import {mul, seedOf} from './starCatalog';
import {rangeTo, spatialHash, surfaceFrame, surfacePoint, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';

const {stream:streamTuning}=exoIdentityData;

/** The plants that hunt, the settled peoples, and what a naturalist hunter keeps of them.
 * A plant is never a trophy and nobody of a settled people is ever a target: no honour comes from here. */
export const NATURALIST_KEY = 'spee.exo.naturalist';
export const naturalistTuning = data;
const {snares, attacks, creep, peoples, clock} = data;
export type Attack = keyof typeof attacks;
type Profile = {sense: number; reach: number; tell: number; strike: number; recover: number; damage: number; hp: number; every?: number; splash?: number};
export const attackOf = (l: Snare): Profile => attacks[l.attack as Attack];

export type SnareSite = ExoPoint & {id: string; lineage: string; heading: number; size: number; seed: number};
export type Hamlet = ExoPoint & {id: string; heading: number; homes: number; adults: number; seed: number};
export type Cut = {id: string; jd: number};
export type Specimen = ExoWorld & {lineage: string; count: number; jd: number};
export type Encounter = ExoWorld & {lineage: string; jd: number};
export type NaturalistRegister = {version: 1; cut: Cut[]; flora: Specimen[]; met: Encounter[]};
export const newNaturalist = (): NaturalistRegister => ({version: 1, cut: [], flora: [], met: []});

/** One place at most per cell of a cube grid: no pole or seam is special. */
export function cellSite(w: ExoWorld, x: number, y: number, z: number, cell: number, share: number, tag: string, radius: number) {
  const seed = seedOf(w.body) ^ seedOf(w.system) ^ seedOf(tag), roll = (n: number) => spatialHash(x, y, z, seed + n);
  if (roll(0) > share) return;
  const at = {x: cell * (x + .15 + .7 * roll(1)), y: cell * (y + .15 + .7 * roll(2)), z: cell * (z + .15 + .7 * roll(3))};
  const onto = mul(at, radius / Math.hypot(at.x, at.y, at.z));
  // The projection must stay in its own cell, or a neighbour could claim the same ground.
  if (Math.floor(onto.x / cell) !== x || Math.floor(onto.y / cell) !== y || Math.floor(onto.z / cell) !== z) return;
  return {p: surfacePoint(onto), roll};
}
export function slope(p: ExoPoint, terrain: ExoTerrain, reach: number) {
  const heights = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const q = i ? travel(p, i * Math.PI / 3, reach, terrain.radius) : p, v = mul(surfaceFrame(q).up, terrain.radius);
    return terrain.base(v.x, v.y, v.z);
  });
  return Math.max(...heights) - Math.min(...heights);
}
/** A river runs through here: nothing is built nor rooted in it. */
export const inStream = (p: ExoPoint, terrain: ExoTerrain, margin = streamTuning.clear) => { const v = mul(surfaceFrame(p).up, terrain.radius);
  if(terrain.country?.world.settled){
    const l=terrain.country.local(v.x,v.y,v.z);
    if(l.far<terrain.country.edge&&depositAt(l.x,l.z)?.surface==='water')return true;
  }
  return Math.abs(terrain.stream(v.x, v.y, v.z)) < margin;
};
export function around<S extends ExoPoint>(p: ExoPoint, reach: number, cell: number, radius: number, find: (x: number, y: number, z: number) => S | null) {
  const o = mul(surfaceFrame(p).up, radius), out: {site: S; distance: number; bearing: number}[] = [];
  const lo = (v: number) => Math.floor((v - reach) / cell), hi = (v: number) => Math.floor((v + reach) / cell);
  for (let x = lo(o.x); x <= hi(o.x); x++) for (let y = lo(o.y); y <= hi(o.y); y++) for (let z = lo(o.z); z <= hi(o.z); z++) {
    if (Math.abs(Math.hypot(x + .5, y + .5, z + .5) * cell - radius) > cell * .87) continue;
    const site = find(x, y, z);
    if (!site) continue;
    const range = rangeTo(p, site, radius);
    if (range.distance <= reach) out.push({site, ...range});
  }
  return out.sort((a, b) => a.distance - b.distance);
}

const snareMemory = new Map<string, SnareSite | null>(), hamletMemory = new Map<string, Hamlet | null>();
function snareIn(w: ExoWorld, x: number, y: number, z: number, terrain: ExoTerrain): SnareSite | null {
  const id = [w.system, w.body, x, y, z].join('/'), known = snareMemory.get(id);
  if (known !== undefined) return known;
  if (snareMemory.size > 8192) snareMemory.clear();
  const body = exoHuntBody(w), found = body && cellSite(w, x, y, z, snares.cell, snares.share, 'spee-snares-v1', terrain.radius);
  let site: SnareSite | null = null;
  if (found && !ruinsNear(w, found.p, snares.quietM, terrain).length && !terrain.taken(found.p, 12) && slope(found.p, terrain, 1.6) <= snares.slopeM && !inStream(found.p, terrain) &&
      !hamletsNear(w, found.p, peoples.clearM + 14, terrain).length) {
    const kinds = ecologyOf(w, body!.biome).snares, l = kinds[Math.floor(found.roll(4) * kinds.length)];
    if (l) site = {...found.p, id, lineage: l.id, heading: (2 * found.roll(5) - 1) * Math.PI, size: l.size * (.86 + .3 * found.roll(6)), seed: found.roll(7)};
  }
  snareMemory.set(id, site);
  return site;
}
export const regrown = (cut: Cut, jd: number) => Math.abs(jd - cut.jd) >= snares.regrowDays;
/** Plants that hunt within reach, nearest first. A cut one leaves its place empty for a while. */
export function snaresNear(r: NaturalistRegister, w: ExoWorld, p: ExoPoint, reach: number, terrain: ExoTerrain, jd: number) {
  const gone = new Set(r.cut.filter(c => !regrown(c, jd)).map(c => c.id));
  return around(p, reach, snares.cell, terrain.radius, (x, y, z) => snareIn(w, x, y, z, terrain)).filter(({site}) => {
    if (gone.has(site.id)) return false;
    const v = mul(surfaceFrame(site).up, terrain.radius);
    return !terrain.cut(v.x, v.y, v.z) && !terrain.opening(v.x, v.y, v.z);
  });
}

function hamletIn(w: ExoWorld, x: number, y: number, z: number, terrain: ExoTerrain): Hamlet | null {
  const id = [w.system, w.body, x, y, z].join('/'), known = hamletMemory.get(id);
  if (known !== undefined) return known;
  if (hamletMemory.size > 2048) hamletMemory.clear();
  const body = exoHuntBody(w), settled = body && ecologyOf(w, body.biome).people;
  const found = settled && cellSite(w, x, y, z, peoples.cell, peoples.share, 'spee-hamlets-v1', terrain.radius);
  const count = ([a, b]: number[], t: number) => a + Math.floor(t * (b - a + .999));
  const site = found && !ruinsNear(w, found.p, peoples.quietM, terrain).length && !terrain.taken(found.p, 120) && slope(found.p, terrain, 12) <= peoples.slopeM && !inStream(found.p, terrain, 4)
    ? {...found.p, id, heading: (2 * found.roll(4) - 1) * Math.PI, homes: count(peoples.homes, found.roll(5)), adults: count(peoples.adults, found.roll(6)), seed: found.roll(7)} : null;
  hamletMemory.set(id, site);
  return site;
}
export function hamletsNear(w: ExoWorld, p: ExoPoint, reach: number, terrain: ExoTerrain) {
  const body = exoHuntBody(w);
  if (!body || !ecologyOf(w, body.biome).people) return [];
  return around(p, reach, peoples.cell, terrain.radius, (x, y, z) => hamletIn(w, x, y, z, terrain));
}
/** Ground plan in metres: x to the right of the heading, z ahead. Doors look at the fire. */
export function hamletPlan(h: Hamlet) {
  return Array.from({length: h.homes}, (_, i) => {
    const a = (i + .5) / h.homes * 2 * Math.PI + .5 * h.seed, d = peoples.homeM * (.92 + .16 * ((h.seed * 7 + i * .618) % 1));
    return {x: Math.sin(a) * d, z: Math.cos(a) * d, yaw: wrap(a + Math.PI)};
  });
}
/** What an adult does on an ordinary day: from their door to the fire, to the edge, and back. */
export function adultRound(h: Hamlet, i: number) {
  const homes = hamletPlan(h), home = homes[i % homes.length], r = (n: number) => (h.seed * 97.3 + i * 7.13 + n * 3.77) % 1, a = r(1) * 2 * Math.PI, b = a + 2 + r(2) * 2;
  const door = {x: home.x * .74, z: home.z * .74};
  return {home, door, stops: [door, {x: Math.sin(a) * 2.5, z: Math.cos(a) * 2.5}, {x: Math.sin(b) * 6.4, z: Math.cos(b) * 6.4}, {x: Math.sin(a + 1) * 2.9, z: Math.cos(a + 1) * 2.9}],
    waits: [5 + 5 * r(3), 12 + 14 * r(4), 8 + 9 * r(5), 6 + 8 * r(6)]};
}

/** One plant awake near the hunter. Kept in memory only: it closes again when nobody walks by. */
export type SnareMode = 'still' | 'tell' | 'strike' | 'recover' | 'dead';
export type SnareState = {site: SnareSite; at: ExoPoint; heading: number; hp: number; mode: SnareMode; since: number; until: number; hit: number; goal: ExoPoint | null; hold: boolean; hurt: number};
export type Harm = {id: string; damage: number};
export type SnareCue = {type: 'tell' | 'strike' | 'calm' | 'caught' | 'freed' | 'fall' | 'wound' | 'reached'; id: string};
export type Wild = {tick: number; units: number; awake: Record<string, SnareState>; held: string | null; taking: {id: string; ticks: number} | null};
export const newWild = (): Wild => ({tick: 0, units: 0, awake: {}, held: null, taking: null});
export type Steps = {at: ExoPoint & {heading: number; pitch: number}; motion: number; dodging: boolean; quiet: number; sites: readonly SnareSite[]; radius: number;
  strike?: 'blade' | 'plasma'; reachM: number; arc: number; damage: number};

const lineOf = (s: SnareSite) => lineage(s.lineage) as Snare;
export const wakeSnare = (site: SnareSite): SnareState => ({site, at: {lat: site.lat, lon: site.lon}, heading: site.heading, hp: attackOf(lineOf(site)).hp, mode: 'still', since: 0, until: 0, hit: 0, goal: null, hold: false, hurt: -99});

/** The plant in the axis of a weapon, nearest first. */
export function snareInAxis(states: readonly SnareState[], at: Steps['at'], reach: number, arc: number, radius: number) {
  let best: {state: SnareState; distance: number} | undefined;
  for (const state of states) {
    if (state.mode === 'dead') continue;
    const {distance, bearing} = rangeTo(at, state.at, radius), wide = arc + Math.atan2(snares.aimM * state.site.size, Math.max(.5, distance));
    if (distance > reach + .5 * state.site.size || best && distance >= best.distance || Math.abs(wrap(bearing - at.heading)) > wide) continue;
    if (Math.abs(Math.atan2(-.8, distance) - at.pitch) > arc + Math.atan2(1.3 * state.site.size, distance)) continue;
    best = {state, distance};
  }
  return best;
}

/** Fixed-rate rules of every plant awake. It feels steps through the ground and never sees:
 * whoever stands still is forgotten, veiled or not. Inputs are not mutated. */
export function stepWild(old: Wild, seconds: number, now: Steps) {
  const wild: Wild = {...old, awake: {}}, cues: SnareCue[] = [], harm: Harm[] = [];
  wild.units += Math.round(Math.min(.5, Math.max(0, seconds)) * clock.unitsPerSecond);
  const per = clock.unitsPerSecond / clock.hz, steps = Math.floor(wild.units / per);
  wild.units %= per;
  for (const site of now.sites) if (rangeTo(now.at, site, now.radius).distance <= snares.wakeM || old.awake[site.id]?.mode === 'dead')
    wild.awake[site.id] = old.awake[site.id] ? {...old.awake[site.id]} : wakeSnare(site);
  if (wild.held && wild.awake[wild.held]?.mode !== 'strike') wild.held = null;
  const list = Object.values(wild.awake), say = (type: SnareCue['type'], s: SnareState) => cues.push({type, id: s.site.id});
  if (now.strike) {
    const hit = snareInAxis(list, now.at, now.reachM, now.arc, now.radius)?.state;
    if (hit) {
      hit.hp = Math.max(0, hit.hp - now.damage); hit.hurt = wild.tick;
      say('wound', hit);
      if (wild.held === hit.site.id) { wild.held = null; say('freed', hit); }
      if (!hit.hp) { Object.assign(hit, {mode: 'dead', since: wild.tick, goal: null}); say('fall', hit); }
      // A cut stem loses its gesture for a moment, never its anger.
      else if (hit.mode === 'tell' || hit.hold || hit.mode === 'still') Object.assign(hit, {mode: 'recover', since: wild.tick, until: wild.tick + snares.stunTicks, hold: false});
    }
  }
  for (let n = 0; n < steps; n++) {
    wild.tick++;
    for (const s of list) advance(wild, s, now, say, harm);
  }
  return {wild, cues, harm};
}
function advance(wild: Wild, s: SnareState, now: Steps, say: (type: SnareCue['type'], s: SnareState) => void, harm: Harm[]) {
  if (s.mode === 'dead') return;
  const l = lineOf(s.site), a = attackOf(l), {tick} = wild, size = Math.sqrt(s.site.size), {distance, bearing} = rangeTo(s.at, now.at, now.radius);
  const felt = distance <= a.sense * size * Math.min(1.35, now.motion / snares.walkMps) * now.quiet;
  const turn = (rate: number) => { const d = wrap(bearing - s.heading); s.heading = wrap(s.heading + Math.sign(d) * Math.min(Math.abs(d), rate)); };
  const go = (mode: SnareMode, ticks: number) => { s.mode = mode; s.since = tick; s.until = tick + ticks; };
  const hurt = (id: string) => { s.hit++; harm.push({id, damage: a.damage}); say('reached', s); };
  if (s.mode === 'still') {
    if (l.plan === 'marcheuse' && distance <= a.sense * 2 && distance > a.reach * .7 && now.motion > .5) {
      // The walker drags its roots towards a step, never far from where it sprouted.
      const p = travel(s.at, bearing, creep.mps / clock.hz, now.radius);
      if (rangeTo(p, s.site, now.radius).distance <= creep.leashM) { s.at = {lat: p.lat, lon: p.lon}; turn(.08); }
    }
    if (felt) { go('tell', a.tell); s.hit = 0; say('tell', s); }
  } else if (s.mode === 'tell') {
    turn(.11);
    if (tick < s.until) return;
    if (distance > a.reach * size * 1.5 || now.motion < .2 && l.attack !== 'spit') { go('still', 0); say('calm', s); return; }
    s.goal = {lat: now.at.lat, lon: now.at.lon}; go('strike', a.strike); say('strike', s);
    if (l.attack === 'grab' && distance <= a.reach * size && !now.dodging && !wild.held) { s.hold = true; wild.held = s.site.id; say('caught', s); }
  } else if (s.mode === 'strike') {
    const age = tick - s.since, reached = distance <= a.reach * size;
    if (l.attack === 'cloud') { if (reached && age % a.every! === 0) hurt(s.site.id); }
    else if (l.attack === 'grab') { if (s.hold && age % a.every! === 0) hurt(s.site.id); if (!s.hold) s.until = Math.min(s.until, tick); }
    else if (l.attack === 'spit') { if (tick >= s.until && rangeTo(s.goal!, now.at, now.radius).distance <= a.splash! && !now.dodging) hurt(s.site.id); }
    // Only whips go all around: teeth and quills keep to their front.
    else if (!s.hit && reached && !now.dodging && (l.attack === 'lash' || Math.abs(wrap(bearing - s.heading)) < 1)) hurt(s.site.id);
    if (tick < s.until) return;
    if (s.hold) { s.hold = false; if (wild.held === s.site.id) wild.held = null; say('freed', s); }
    go('recover', a.recover); s.goal = null;
  } else if (tick >= s.until) go('still', 0);
}

/** Holding the gesture near a fallen plant. Moving or being hurt starts it again. */
export function stepSpecimen(wild: Wild, near: SnareState | undefined, held: boolean, seconds: number): {wild: Wild; done: boolean} {
  if (!near || !held) return {wild: wild.taking ? {...wild, taking: null} : wild, done: false};
  const ticks = (wild.taking?.id === near.site.id ? wild.taking.ticks : 0) + seconds * clock.hz;
  return ticks >= snares.holdTicks ? {wild: {...wild, taking: null}, done: true} : {wild: {...wild, taking: {id: near.site.id, ticks}}, done: false};
}
export function cutSnare(r: NaturalistRegister, w: ExoWorld, site: SnareSite, jd: number): NaturalistRegister {
  if (!validHuntDate(jd) || r.cut.some(c => c.id === site.id && !regrown(c, jd))) return r;
  const old = r.flora.find(s => s.lineage === site.lineage);
  const flora = old ? r.flora.map(s => s === old ? {...s, count: Math.min(9999, s.count + 1)} : s) : [...r.flora, {system: w.system, body: w.body, lineage: site.lineage, count: 1, jd}];
  return {...r, flora, cut: [...r.cut.filter(c => !regrown(c, jd) && c.id !== site.id), {id: site.id, jd}].slice(-LIMIT.cut)};
}
export const knowsPeople = (r: NaturalistRegister, w: ExoWorld) => r.met.some(m => sameExoWorld(m, w));
export function meetPeople(r: NaturalistRegister, w: ExoWorld, id: string, jd: number): NaturalistRegister {
  return knowsPeople(r, w) || !validHuntDate(jd) || r.met.length >= LIMIT.met ? r : {...r, met: [...r.met, {system: w.system, body: w.body, lineage: id, jd}]};
}

const LIMIT = {cut: 256, flora: 512, met: 256};
const keys = (v: unknown, fields: string[]): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const once = (list: string[]) => new Set(list).size === list.length;
export function validNaturalist(v: unknown): v is NaturalistRegister {
  if (!keys(v, ['version', 'cut', 'flora', 'met']) || v.version !== 1) return false;
  const {cut, flora, met} = v as NaturalistRegister;
  if (![cut, flora, met].every(Array.isArray) || cut.length > LIMIT.cut || flora.length > LIMIT.flora || met.length > LIMIT.met) return false;
  const place = (o: ExoWorld) => typeof o.system === 'string' && typeof o.body === 'string' && !!exoHuntBody(o);
  return cut.every(c => {
    if (!keys(c, ['id', 'jd']) || typeof c.id !== 'string' || !validHuntDate(c.jd as number)) return false;
    const [system, body, ...cell] = c.id.split('/');
    return cell.length === 3 && cell.every(n => /^-?\d{1,7}$/.test(n)) && place({system, body});
  }) && flora.every(s => keys(s, ['system', 'body', 'lineage', 'count', 'jd']) && place(s as ExoWorld) && typeof s.lineage === 'string' && lineage(s.lineage)?.kingdom === 'snare' &&
    Number.isInteger(s.count) && (s.count as number) > 0 && (s.count as number) <= 9999 && validHuntDate(s.jd as number)) &&
    met.every(s => keys(s, ['system', 'body', 'lineage', 'jd']) && place(s as ExoWorld) && validHuntDate(s.jd as number) &&
      ecologyOf(s as ExoWorld, exoHuntBody(s as ExoWorld)!.biome).people?.id === s.lineage) &&
    once(cut.map(c => c.id)) && once(flora.map(s => s.lineage)) && once(met.map(s => s.system + '/' + s.body));
}
export function readNaturalist(raw: string | null): NaturalistRegister | null {
  if (raw === null) return newNaturalist();
  try { const v: unknown = JSON.parse(raw); return validNaturalist(v) ? v : null; } catch { return null; }
}
