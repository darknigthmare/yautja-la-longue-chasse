import data from './data/exoTitans.json';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import {ecologyOf, lineage, type Titan} from './exoLineages';
import {identityOf} from './exoIdentity';
import {around, cellSite, hamletsNear, slope, type Harm} from './exoNaturalist';
import {ruinsNear} from './exoRuins';
import {titanBuild} from './exoTitans';
import {rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';

/** The colossi: where they roam, how they fight, what the hunter keeps of them.
 * A colossus falls by its nerve knots, never by a hail of blows. Its mark is not a skull: no honour comes from here. */
export const TITAN_KEY = 'spee.exo.colossi';
export const titanTuning = data;
const {clock, place, watch, temper, fight, attacks, ride} = data;
export type TitanAttack = keyof typeof attacks;
export type TitanMode = 'calm' | 'warn' | 'hunt' | 'tell' | 'strike' | 'recover' | 'down' | 'dead';
export type TitanSite = ExoPoint & {id: string; lineage: string; size: number; seed: number; roam: number; aloft: number};
export type TitanState = {
  site: TitanSite; at: ExoPoint; heading: number; stride: number; walk: number; mode: TitanMode; since: number; until: number;
  /** What is left in each nerve knot, then in the heart once it lies down. */
  knots: number[]; core: number;
  /** The master knot behind the neck: only a rider reaches it. */
  master: number; attack: TitanAttack; blows: number; goal: ExoPoint | null; landed: boolean;
  /** Ticks spent in its sight, and the last tick it knew where the hunter was. */
  patience: number; sensed: number; hurt: number; angry: boolean; marked: boolean;
};
export type TitanCue = {type: 'step' | 'warn' | 'rage' | 'tell' | 'impact' | 'knot' | 'glance' | 'wound' | 'down' | 'rise' | 'fall' | 'lost' | 'reached' | 'shake' | 'stab'; id: string};
export type Titans = {tick: number; units: number; awake: Record<string, TitanState>; watching: {id: string; ticks: number} | null; taking: {id: string; ticks: number} | null};
export const newTitans = (): Titans => ({tick: 0, units: 0, awake: {}, watching: null, taking: null});
export type Fallen = {id: string; lineage: string; jd: number; marked: boolean};
export type Sighted = ExoWorld & {lineage: string; jd: number};
export type TitanRegister = {version: 1; seen: Sighted[]; fallen: Fallen[]};
export const newTitanRegister = (): TitanRegister => ({version: 1, seen: [], fallen: []});
export const titanOf = (s: TitanSite) => lineage(s.lineage) as Titan;

const memory = new Map<string, TitanSite | null>();
function siteIn(w: ExoWorld, x: number, y: number, z: number, terrain: ExoTerrain): TitanSite | null {
  const id = [w.system, w.body, x, y, z].join('/'), old = memory.get(id);
  if (old !== undefined) return old;
  if (memory.size > 1024) memory.clear();
  const body = exoHuntBody(w), kinds = body ? ecologyOf(w, body.biome).titans : [], found = kinds.length ? cellSite(w, x, y, z, place.cell, place.share, 'spee-titans-v1', terrain.radius) : undefined;
  let site: TitanSite | null = null;
  if (found) {
    const {p, roll} = found, l = kinds[Math.floor(roll(4) * kinds.length)], flies = l.gait === 'fly', size = l.size * (.9 + .22 * roll(5)) * (identityOf(body!).titan?.scale ?? 1), roam = l.gait === 'still' ? 0 : place.roamM[0] + (place.roamM[1] - place.roamM[0]) * roll(6);
    // What walks keeps clear of old stones, of roofs and of cliffs.
    if (!terrain.builtOver(p, place.quietM + roam) && (flies || !ruinsNear(w, p, place.quietM + roam, terrain).length && !hamletsNear(w, p, place.quietM + roam, terrain).length && slope(p, terrain, place.slopeReachM) <= place.slopeM))
      site = {...p, id, lineage: l.id, size, seed: roll(7), roam, aloft: flies ? 34 + 34 * roll(8) : 0};
  }
  memory.set(id, site);
  return site;
}
export const settled = (f: Fallen, jd: number) => Math.abs(jd - f.jd) >= place.emptyDays;
/** Colossi whose land lies within reach. A fallen one leaves it empty for a season. */
export function titansNear(r: TitanRegister, w: ExoWorld, p: ExoPoint, reach: number, terrain: ExoTerrain, jd: number) {
  const body = exoHuntBody(w);
  if (!body || !ecologyOf(w, body.biome).titans.length) return [];
  const gone = new Set(r.fallen.filter(f => !settled(f, jd)).map(f => f.id));
  return around(p, reach, place.cell, terrain.radius, (x, y, z) => siteIn(w, x, y, z, terrain)).filter(n => !gone.has(n.site.id));
}

/** It walks round its land for ever; it starts somewhere on that round. */
export function wakeTitan(site: TitanSite, radius: number): TitanState {
  const l = titanOf(site), b = titanBuild(l), turn = site.seed * 2 * Math.PI - Math.PI, at = site.roam ? travel(site, turn, site.roam, radius) : site;
  return {site, at: {lat: at.lat, lon: at.lon}, heading: wrap(turn + Math.PI / 2), stride: site.seed * 9, walk: site.roam ? 1 : 0, mode: 'calm', since: 0, until: 0,
    knots: b.nodes.map(() => fight.nodeHp), core: fight.coreHp, master: ride.masterHp, attack: 'stomp', blows: 0, goal: null, landed: false, patience: 0, sensed: -1e6, hurt: -99, angry: false, marked: false};
}
/** A point of the body, in metres on the ground: x to its right, z behind it. */
export const onTitan = (s: TitanState, x: number, z: number, radius: number) => travel(s.at, wrap(s.heading + Math.atan2(x, -z)), Math.hypot(x, z) * s.site.size, radius);
/** A knot follows the swing of its leg, exactly as it is drawn. */
export function knotAt(s: TitanState, i: number, radius: number) {
  const b = titanBuild(titanOf(s.site)), n = b.nodes[i], m = b.limbs[n.limb], swing = m ? Math.sin(s.walk * m.power * Math.sin(s.stride + m.phase)) * (n.at[1] - m.at[1]) : 0;
  return {...onTitan(s, n.at[0], n.at[2] + swing, radius), high: n.at[1] * s.site.size};
}
/** Ground that its mass covers. */
export const girth = (s: TitanState) => titanBuild(titanOf(s.site)).radius * s.site.size;

export type TitanStep = {
  at: ExoPoint & {heading: number; pitch: number}; still: boolean; dodging: boolean; veiled: boolean; sight: number; sites: readonly TitanSite[]; radius: number;
  strike?: 'blade' | 'plasma'; reachM: number; arc: number; damage: number; holding: boolean;
  /** Who carries the hunter, and what the blade reaches from there. */
  rider?: {id: string; spot: boolean; knot: number};
};
type Blow = {type: TitanCue['type']; state: TitanState};
function struck(list: TitanState[], now: TitanStep, tick: number): Blow | undefined {
  const {at, radius} = now, aimed = (q: ExoPoint & {high: number}, wide: number) => {
    const r = rangeTo(at, q, radius), pitch = Math.atan2(q.high - 1.6, Math.max(1, r.distance));
    return r.distance <= now.reachM + wide && Math.abs(wrap(r.bearing - at.heading)) <= now.arc + Math.atan2(wide, Math.max(.6, r.distance)) &&
      // The ground rises and falls between them: height is judged loosely.
      (now.strike === 'blade' || Math.abs(pitch - at.pitch) <= now.arc + Math.atan2(wide + 2.4, Math.max(2, r.distance))) ? r.distance : Infinity;
  };
  if (now.rider) {
    // From its back the blade bites: the master knot first, the heart once it lies down.
    const state = list.find(s => s.site.id === now.rider!.id);
    if (!state || state.mode === 'dead') return;
    if (now.strike !== 'blade') return;
    state.hurt = tick; anger(state, tick);
    if (state.mode === 'down') { state.core = Math.max(0, state.core - now.damage * ride.coreFactor); return {type: 'wound', state}; }
    if (now.rider.knot >= 0) { const {knot} = now.rider; state.knots[knot] = Math.max(0, state.knots[knot] - now.damage); return {type: state.knots[knot] ? 'wound' : 'knot', state}; }
    if (!now.rider.spot) return {type: 'glance', state};
    state.master = Math.max(0, state.master - now.damage);
    return {type: 'stab', state};
  }
  let best: {state: TitanState; knot: number; distance: number} | undefined;
  for (const state of list) if (state.mode !== 'dead' && state.mode !== 'down') state.knots.forEach((hp, knot) => {
    const distance = hp > 0 ? aimed(knotAt(state, knot, radius), fight.nodeM) : Infinity;
    if (distance < (best?.distance ?? Infinity)) best = {state, knot, distance};
  });
  if (best) {
    const {state, knot} = best; state.knots[knot] = Math.max(0, state.knots[knot] - now.damage); state.hurt = tick; anger(state, tick);
    return {type: state.knots[knot] ? 'wound' : 'knot', state};
  }
  for (const state of list) {
    const r = rangeTo(at, state.at, radius), wide = girth(state);
    if (state.mode === 'dead' || state.site.aloft || r.distance > now.reachM + wide * .92 || Math.abs(wrap(r.bearing - at.heading)) > now.arc + Math.atan2(wide * .7, Math.max(1, r.distance))) continue;
    if (state.mode !== 'down') return {type: 'glance', state};
    state.core = Math.max(0, state.core - now.damage); state.hurt = tick;
    return {type: 'wound', state};
  }
}
function anger(s: TitanState, tick: number) { s.angry = true; s.sensed = tick; }

/** Fixed-rate rules of every colossus nearby. Inputs are not mutated. */
export function stepTitans(old: Titans, seconds: number, now: TitanStep) {
  const next: Titans = {...old, awake: {}}, cues: TitanCue[] = [], harm: Harm[] = [];
  next.units += Math.round(Math.min(.5, Math.max(0, seconds)) * clock.unitsPerSecond);
  const per = clock.unitsPerSecond / clock.hz, steps = Math.floor(next.units / per);
  next.units %= per;
  for (const s of Object.values(old.awake)) if (s.mode === 'dead' || now.sites.some(n => n.id === s.site.id)) next.awake[s.site.id] = {...s, knots: [...s.knots]};
  for (const site of now.sites) next.awake[site.id] ??= wakeTitan(site, now.radius);
  const list = Object.values(next.awake), say = (type: TitanCue['type'], s: TitanState) => cues.push({type, id: s.site.id});
  const blow = now.strike && struck(list, now, next.tick);
  if (blow) {
    const {state: s, type} = blow; say(type, s);
    const go = (mode: TitanMode, ticks: number) => { s.mode = mode; s.since = next.tick; s.until = next.tick + ticks; s.goal = null; };
    if (type === 'knot') { if (s.knots.every(k => !k)) { go('down', fight.downTicks); say('down', s); } else if (s.mode !== 'strike') go('recover', fight.flinchTicks); }
    else if (type === 'stab' && !s.master) { go('down', fight.downTicks); say('down', s); }
    else if (type === 'stab' || type === 'glance' && now.rider) { if (s.mode === 'calm' || s.mode === 'warn') { go('hunt', 0); say('rage', s); } }
    else if (type === 'wound') { if (s.mode === 'down' && !s.core) { go('dead', 0); say('fall', s); } else if (s.mode === 'calm' || s.mode === 'warn') { go('hunt', 0); say('rage', s); } }
  }
  for (let n = 0; n < steps; n++) { next.tick++; for (const s of list) advance(s, next.tick, now, say, harm); }
  observe(next, list, now, steps);
  return {titans: next, cues, harm};
}
function advance(s: TitanState, tick: number, now: TitanStep, say: (type: TitanCue['type'], s: TitanState) => void, harm: Harm[]) {
  const l = titanOf(s.site), {size} = s.site, b = titanBuild(l), {radius} = now, ease = (to: number) => { s.walk += (to - s.walk) * .035; };
  if (s.mode === 'dead') { ease(0); return; }
  const {distance, bearing} = rangeTo(s.at, now.at, radius), wide = girth(s), go = (mode: TitanMode, ticks: number) => { s.mode = mode; s.since = tick; s.until = tick + ticks; };
  const swing = b.limbs[0]?.power ?? .3, tall = (b.limbs[0]?.at[1] ?? b.hip) * size;
  const move = (toward: number, mps: number, rate: number) => {
    const d = wrap(toward - s.heading); s.heading = wrap(s.heading + Math.sign(d) * Math.min(Math.abs(d), rate));
    const pace = mps * Math.max(.25, Math.cos(Math.min(1.4, Math.abs(d)))), p = travel(s.at, s.heading, pace / clock.hz, radius);
    s.at = {lat: p.lat, lon: p.lon}; ease(1);
    // Soles hold the ground: the stride is as slow as the leg is long.
    const old = s.stride;
    s.stride += pace / clock.hz / Math.max(.6, l.gait === 'walk' ? swing * Math.max(.3, s.walk) * tall : 2.6 * size);
    if (distance < 170 && b.limbs.some(m => Math.floor((s.stride + m.phase - Math.PI / 2) / (2 * Math.PI)) !== Math.floor((old + m.phase - Math.PI / 2) / (2 * Math.PI)))) say('step', s);
  };
  const ridden = now.rider?.id === s.site.id;
  const seen = !ridden && !now.veiled && !s.site.aloft && distance - wide * .6 <= Math.max(temper[l.temper].noticeM, s.angry ? 90 : 0) * now.sight;
  if (seen && s.angry) s.sensed = tick;
  if (ridden && (s.mode === 'calm' || s.mode === 'warn')) {
    // A gentle one bears its rider like a bird. The others do not.
    if (l.temper !== 'doux' || s.angry) { anger(s, tick); go('hunt', 0); say('rage', s); }
    else s.patience = 0;
  }
  if (ridden && s.mode === 'hunt') {
    s.sensed = tick;
    if (tick - s.since >= ride.restTicks) { s.attack = 'shake'; s.blows++; s.landed = true; s.goal = null; go('tell', attacks.shake.tell); say('tell', s); return; }
    const home = rangeTo(s.at, s.site, radius);
    if (l.gait === 'still') ease(0); else move(home.distance > s.site.roam + fight.leashM * .5 ? home.bearing : s.heading + .5 * Math.sin(tick * .013 + s.site.seed * 9), fight.mps * .8, fight.turn);
    return;
  }
  if (s.mode === 'calm' || s.mode === 'warn') {
    s.patience = seen ? s.patience + 1 : Math.max(0, s.patience - 1);
    const {noticeM, patience} = temper[l.temper];
    if (seen && noticeM && s.mode === 'calm' && s.patience > 12) { go('warn', 0); say('warn', s); }
    if (s.mode === 'warn') {
      if (!s.patience) go('calm', 0);
      else if (s.patience > patience) { anger(s, tick); go('hunt', 0); say('rage', s); }
      else { s.heading = wrap(s.heading + Math.sign(wrap(bearing - s.heading)) * Math.min(fight.turn, Math.abs(wrap(bearing - s.heading)))); ease(0); }
      return;
    }
    if (!s.site.roam) { ease(0); return; }
    const home = rangeTo(s.site, s.at, radius), ahead = travel(s.site, home.bearing + .22, s.site.roam, radius);
    move(rangeTo(s.at, ahead, radius).bearing, place.calmMps, fight.turn * .5);
  } else if (s.mode === 'hunt') {
    if (tick - s.sensed > fight.forgetTicks || distance > fight.forgetM + wide) { s.angry = false; s.patience = 0; go('calm', 0); say('lost', s); return; }
    const near = distance < wide + 8, hurls = l.attacks.includes('hurl') && distance < attacks.hurl.rangeM + wide;
    if (near || hurls && (l.gait === 'still' || s.blows % 3 === 2 || distance > 34 + wide)) {
      const pick = !near ? 'hurl' : l.attacks.includes('sweep') && s.blows % 2 ? 'sweep' : 'stomp';
      s.attack = pick; s.blows++; s.landed = false; s.goal = {lat: now.at.lat, lon: now.at.lon}; go('tell', attacks[pick].tell); say('tell', s); return;
    }
    if (l.gait === 'still' || rangeTo(s.site, s.at, radius).distance > s.site.roam + fight.leashM) { s.heading = wrap(s.heading + Math.sign(wrap(bearing - s.heading)) * Math.min(fight.turn, Math.abs(wrap(bearing - s.heading)))); ease(0); }
    else move(bearing, fight.mps, fight.turn);
  } else if (s.mode === 'tell') {
    ease(0);
    if (s.attack !== 'shake') s.heading = wrap(s.heading + Math.sign(wrap(bearing - s.heading)) * Math.min(fight.turn * .8, Math.abs(wrap(bearing - s.heading))));
    // It aims while it rears, then commits: that is the moment to leave the ring.
    if (tick - s.since < attacks[s.attack].tell * .45 && !now.veiled && s.attack !== 'shake') s.goal = {lat: now.at.lat, lon: now.at.lon};
    if (tick >= s.until) { go('strike', attacks[s.attack].strike); if (s.attack === 'shake') say('shake', s); }
  } else if (s.mode === 'strike') {
    const a = attacks[s.attack], hit = s.attack === 'hurl' ? tick >= s.until : tick - s.since >= a.strike * .5;
    if (hit && !s.landed) {
      s.landed = true; say('impact', s);
      const caught = s.attack === 'sweep' ? distance <= sweepReach(s) : rangeTo(s.goal!, now.at, radius).distance <= a.splash;
      if (caught && !now.dodging && !ridden) { harm.push({id: s.site.id, damage: a.damage}); say('reached', s); }
    }
    if (tick >= s.until) { s.goal = null; go('recover', a.recover); }
  } else if (s.mode === 'recover') { ease(0); if (tick >= s.until) go(s.angry ? 'hunt' : 'calm', 0); }
  else if (tick >= s.until) {
    // Left alone on the ground, it rises again with half of its knots healed.
    s.knots = s.knots.map((_, i) => i % 2 ? 0 : fight.nodeHp * .6); s.core = Math.max(s.core, fight.coreHp * .6); s.master = ride.masterHp * .6; s.sensed = tick; go('hunt', 0); say('rise', s);
  } else ease(0);
}
export const sweepReach = (s: TitanState) => girth(s) + 6;

/** Watching a calm colossus without moving is worth as much as bringing it down. Then the gesture on a fallen one. */
function observe(t: Titans, list: TitanState[], now: TitanStep, steps: number) {
  const seen = now.still && list.find(s => (s.mode === 'calm' || s.mode === 'warn') && inAxis(s, now.at, now.radius));
  t.watching = seen ? {id: seen.site.id, ticks: t.watching?.id === seen.site.id ? Math.min(watch.ticks, t.watching.ticks + steps) : steps} : null;
  const body = fallenNear(list, now.at, now.radius);
  t.taking = body && now.holding && now.still ? {id: body.site.id, ticks: t.taking?.id === body.site.id ? Math.min(fight.holdTicks, t.taking.ticks + steps) : steps} : null;
}
export function inAxis(s: TitanState, at: TitanStep['at'], radius: number) {
  const r = rangeTo(at, s.at, radius);
  return r.distance <= watch.farM + girth(s) && Math.abs(wrap(r.bearing - at.heading)) <= watch.arc + Math.atan2(girth(s), Math.max(1, r.distance));
}
export const fallenNear = (list: readonly TitanState[], at: ExoPoint, radius: number) => list.find(s => s.mode === 'dead' && !s.marked && rangeTo(at, s.at, radius).distance <= girth(s) + 3.2);

const LIMIT = 256;
export function sightTitan(r: TitanRegister, w: ExoWorld, id: string, jd: number): TitanRegister {
  return r.seen.some(s => s.lineage === id) || r.seen.length >= LIMIT || !validHuntDate(jd) ? r : {...r, seen: [...r.seen, {system: w.system, body: w.body, lineage: id, jd}]};
}
export function fellTitan(r: TitanRegister, site: TitanSite, jd: number): TitanRegister {
  return !validHuntDate(jd) || r.fallen.some(f => f.id === site.id && !settled(f, jd)) ? r : {...r, fallen: [...r.fallen.filter(f => f.id !== site.id), {id: site.id, lineage: site.lineage, jd, marked: false}].slice(-LIMIT)};
}
export const markTitan = (r: TitanRegister, id: string): TitanRegister => r.fallen.some(f => f.id === id && !f.marked) ? {...r, fallen: r.fallen.map(f => f.id === id ? {...f, marked: true} : f)} : r;

const keys = (v: unknown, fields: string[]): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
export function validTitans(v: unknown): v is TitanRegister {
  if (!keys(v, ['version', 'seen', 'fallen']) || v.version !== 1) return false;
  const {seen, fallen} = v as TitanRegister;
  if (!Array.isArray(seen) || !Array.isArray(fallen) || seen.length > LIMIT || fallen.length > LIMIT) return false;
  const native = (w: ExoWorld, id: unknown) => { const b = typeof w.system === 'string' && typeof w.body === 'string' && exoHuntBody(w); return !!b && ecologyOf(w, b.biome).titans.some(l => l.id === id); };
  return seen.every(s => keys(s, ['system', 'body', 'lineage', 'jd']) && validHuntDate(s.jd as number) && native(s as ExoWorld, s.lineage)) &&
    fallen.every(f => {
      if (!keys(f, ['id', 'lineage', 'jd', 'marked']) || typeof f.id !== 'string' || typeof f.marked !== 'boolean' || !validHuntDate(f.jd as number)) return false;
      const [system, body, ...cell] = f.id.split('/');
      return cell.length === 3 && cell.every(n => /^-?\d{1,7}$/.test(n)) && native({system, body}, f.lineage);
    }) && new Set(seen.map(s => s.lineage)).size === seen.length && new Set(fallen.map(f => f.id)).size === fallen.length;
}
export function readTitans(raw: string | null): TitanRegister | null {
  if (raw === null) return newTitanRegister();
  try { const v: unknown = JSON.parse(raw); return validTitans(v) ? v : null; } catch { return null; }
}
export const titanHome = (r: TitanRegister, w: ExoWorld) => r.seen.filter(s => sameExoWorld(s, w));
