import data from './data/starDuel.json';
import {V, add, clamp, cross, dot, mul, norm, seedOf, starSystem, sub, unit} from './starCatalog';
import {spatialHash} from './exoTerrain';
import type {StarFlight} from './starflight';
import type {Vec3} from './solar';

/** A duel between two ships, in the metres of the current anchor. Nothing here is saved:
 * only a victory is, by the session. The banished hunter never attacks first. */
export type DuelMode = 'stalk' | 'tell' | 'volley' | 'recover';
export type Banished = {system: string; body: string; name: string; rank: number};
export type Bolt = {from: 'pilot' | 'foe'; position: Vec3; velocity: Vec3; left: number};
export type DuelCue =
  | {type: 'shot'; from: 'pilot' | 'foe'}
  | {type: 'tell' | 'veil' | 'broken' | 'hot' | 'shield'}
  | {type: 'sweep'; found: boolean}
  | {type: 'hit'; weak: boolean; at: Vec3}
  | {type: 'hurt'; hull: boolean; at: Vec3}
  | {type: 'won' | 'lost' | 'fled'; at: Vec3};
export type StarDuel = {
  foe: Banished; anchor: string; time: number; roll: number;
  mode: DuelMode; until: number; shots: number; nextShot: number; struck: number;
  position: Vec3; velocity: Vec3; hull: number; revealed: number;
  pilot: {shield: number; hull: number; heat: number; jammed: boolean; hurtAt: number; nextShot: number; nextSweep: number};
  bolts: Bolt[]; over: 'won' | 'lost' | 'fled' | null;
};
export type DuelInput = {fire: boolean; sweep?: boolean};
const {pilot, gun, sweep, foe: craft} = data;
export const duelRank = (f: Banished) => data.ranks[f.rank];
export const duelTuning = data;

const roost = (kind: string) => kind !== 'station';
/** Fixed by the catalogue: each system hides at least one, and never at a station. */
export function banishedAt(system: string, body: string): Banished | null {
  const s = starSystem(system), places = s?.bodies.filter(b => roost(b.kind)) ?? [];
  const at = places.findIndex(b => b.id === body);
  if (at < 0) return null;
  const seed = seedOf(system + '/' + body + '/banni');
  if (at !== seedOf(system + '/banni') % places.length && seed % 1000 >= data.share * 1000) return null;
  return {system, body, name: data.names[(seed >>> 10) % data.names.length], rank: (seed >>> 4) % data.ranks.length};
}
export const banishedIn = (system: string) => (starSystem(system)?.bodies ?? []).flatMap(b => banishedAt(system, b.id) ?? []);
/** A challenge is thrown in free flight only, never from a crossing or a berth. */
export const canChallenge = (f: StarFlight) => !f.leg && (f.mode === 'coast' || f.mode === 'brake');

function chance(d: StarDuel) { return spatialHash(++d.roll, d.foe.rank, 7, seedOf(d.foe.system + d.foe.body)); }
const side = (axis: Vec3) => unit(cross(Math.abs(axis.y) > .9 ? V(1) : V(0, 1), axis));

export function startDuel(f: StarFlight, foe: Banished): StarDuel | null {
  if (!canChallenge(f) || f.anchor !== foe.body || f.systemId !== foe.system) return null;
  // Ahead and to the side, so that the first look finds it without a chase.
  const right = cross(f.forward, f.up);
  const d: StarDuel = {
    foe, anchor: f.anchor, time: 0, roll: 0, mode: 'stalk', until: 3.2, shots: 0, nextShot: 0, struck: 0,
    position: add(add(f.position, f.forward, craft.spawnM), right, 210), velocity: f.velocity, hull: duelRank(foe).hull, revealed: 2.6,
    pilot: {shield: pilot.shield, hull: pilot.hull, heat: 0, jammed: false, hurtAt: -9, nextShot: 0, nextSweep: 0}, bolts: [], over: null,
  };
  if (f.mode === 'brake') f.mode = 'coast';
  clear(d, f);
  return d;
}
/** Keeps the foe out of the body that both ships circle. */
function clear(d: StarDuel, f: StarFlight) {
  const body = starSystem(f.systemId)!.bodies.find(b => b.id === d.anchor)!;
  if (body.kind === 'anomaly' || body.kind === 'asteroid-belt') return;
  const least = body.radius + craft.clearM, r = norm(d.position);
  if (r >= least) return;
  const out = r > 1 ? unit(d.position) : f.gate;
  d.position = mul(out, least);
  d.velocity = add(d.velocity, out, -Math.min(0, dot(d.velocity, out)));
}

export const exposed = (d: StarDuel) => d.mode !== 'stalk' || d.time < d.revealed;
/** Direction that meets a target moving at a steady speed. */
export function lead(from: Vec3, to: Vec3, relative: Vec3, speed: number) {
  const p = sub(to, from), a = dot(relative, relative) - speed * speed, b = 2 * dot(p, relative), c = dot(p, p);
  const root = b * b - 4 * a * c;
  if (a >= 0 || root < 0) return unit(p);
  return unit(add(p, relative, (-b - Math.sqrt(root)) / (2 * a)));
}

function hunt(d: StarDuel, f: StarFlight, dt: number, cues: DuelCue[]) {
  const r = duelRank(d.foe), away = sub(d.position, f.position), range = norm(away), out = range > 1 ? unit(away) : f.forward;
  // Circle in a plane that leans a little more at each pass. The tangent never dies.
  const tangent = side(out), lift = cross(out, tangent), turn = d.roll * 1.9;
  const flow = add(mul(tangent, Math.cos(turn)), lift, Math.sin(turn));
  const inward = clamp((range - r.orbitM) / 160, -1, 1);
  const pace = d.mode === 'recover' ? .5 : d.mode === 'stalk' ? 1 : .72;
  const chase = 1 + Math.max(0, range - r.orbitM * 1.6) / 300;
  const goal = add(f.velocity, unit(add(flow, out, -inward * 1.5)), r.speed * pace * chase);
  d.velocity = add(d.velocity, sub(goal, d.velocity), 1 - Math.exp(-dt / craft.settle));
  d.position = add(d.position, d.velocity, dt);
  if (d.mode === 'volley' && d.time >= d.nextShot) {
    // Fires where the pilot will be if nothing changes: a hard burn aside is enough.
    const aim = lead(d.position, f.position, sub(f.velocity, d.velocity), craft.bolt);
    d.bolts.push({from: 'foe', position: add(d.position, aim, 40), velocity: add(d.velocity, aim, craft.bolt), left: craft.life});
    cues.push({type: 'shot', from: 'foe'});
    d.nextShot += r.gap;
    if (!--d.shots) { d.mode = 'recover'; d.until = d.time + r.recover; }
  }
  if (d.time < d.until || d.mode === 'volley') return;
  if (d.mode === 'stalk') {
    d.mode = 'tell'; d.until = d.time + r.tell; d.struck = 0; cues.push({type: 'tell'});
  } else if (d.mode === 'tell') {
    d.mode = 'volley'; d.shots = r.shots; d.nextShot = d.time;
  } else {
    d.mode = 'stalk'; d.until = d.time + r.stalk[0] + (r.stalk[1] - r.stalk[0]) * chance(d); cues.push({type: 'veil'});
  }
}

function shoot(d: StarDuel, f: StarFlight, cues: DuelCue[]) {
  const p = d.pilot;
  if (p.jammed || d.time < p.nextShot) return;
  p.nextShot = d.time + gun.cooldown;
  p.heat += gun.heat;
  if (p.heat >= 100) { p.heat = 100; p.jammed = true; cues.push({type: 'hot'}); }
  let aim = f.forward;
  if (exposed(d)) {
    const best = lead(f.position, d.position, sub(d.velocity, f.velocity), gun.speed);
    if (dot(best, aim) >= Math.cos(gun.assistDeg * Math.PI / 180)) aim = best;
  }
  d.bolts.push({from: 'pilot', position: add(add(f.position, aim, 34), f.up, -4), velocity: add(f.velocity, aim, gun.speed), left: gun.life});
  cues.push({type: 'shot', from: 'pilot'});
}

/** Closest approach inside the step, in the frame of the target. */
function touches(b: Bolt, at: Vec3, velocity: Vec3, radius: number, dt: number) {
  const p = sub(b.position, at), v = sub(b.velocity, velocity);
  const t = clamp(-dot(p, v) / (dot(v, v) || 1), 0, dt);
  return norm(add(p, v, t)) <= radius;
}

function fly(d: StarDuel, f: StarFlight, dt: number, cues: DuelCue[]) {
  const r = duelRank(d.foe), p = d.pilot, kept: Bolt[] = [];
  for (const b of d.bolts) {
    const ours = b.from === 'pilot';
    if (ours && d.hull > 0 && touches(b, d.position, d.velocity, gun.radius, dt)) {
      // Its plates are up while it hunts. They drop to cool the engines after a volley.
      const weak = d.mode === 'recover';
      d.hull = Math.max(0, d.hull - gun.damage * (weak ? craft.recoverFactor : craft.guardFactor));
      d.revealed = Math.max(d.revealed, d.time + 1.4);
      cues.push({type: 'hit', weak, at: d.position});
      if (d.mode === 'tell' && ++d.struck >= craft.break) {
        d.mode = 'recover'; d.until = d.time + r.recover; cues.push({type: 'broken'});
      }
      continue;
    }
    if (!ours && p.hull > 0 && touches(b, f.position, f.velocity, f.skiff ? pilot.radius : pilot.carrierRadius, dt)) {
      const harm = r.damage * (f.skiff ? 1 : pilot.carrierHarm), taken = Math.min(p.shield, harm), had = p.shield > 0;
      p.shield -= taken; p.hull = Math.max(0, p.hull - (harm - taken)); p.hurtAt = d.time;
      cues.push({type: 'hurt', hull: harm > taken, at: b.position});
      if (had && !p.shield) cues.push({type: 'shield'});
      continue;
    }
    b.position = add(b.position, b.velocity, dt); b.left -= dt;
    if (b.left > 0) kept.push(b);
  }
  d.bolts = kept;
}

/** One fixed step, after the flight. It may only settle the velocity of the flight and,
 * on a defeat, stop it and drain its energy: the expedition itself is never lost. */
export function stepDuel(d: StarDuel, f: StarFlight, input: DuelInput, dt: number): DuelCue[] {
  const cues: DuelCue[] = [];
  if (d.over || !Number.isFinite(dt) || dt <= 0) return cues;
  if (f.leg || f.mode === 'boost' || f.mode === 'docked' || f.anchor !== d.anchor || norm(sub(d.position, f.position)) > craft.maxM) {
    d.over = 'fled'; return [{type: 'fled', at: d.position}];
  }
  const p = d.pilot;
  d.time += dt;
  // Assisted flight: without thrust the ship comes to rest near the anchor.
  f.velocity = mul(f.velocity, Math.exp(-dt * pilot.settle));
  if (norm(f.velocity) > pilot.speed) f.velocity = mul(unit(f.velocity), pilot.speed);
  p.heat = Math.max(0, p.heat - gun.cool * dt);
  if (p.jammed && p.heat <= gun.resume) p.jammed = false;
  if (d.time - p.hurtAt > pilot.regenDelay) p.shield = Math.min(pilot.shield, p.shield + pilot.regen * dt);
  if (input.sweep && d.time >= p.nextSweep) {
    p.nextSweep = d.time + sweep.cooldown;
    const found = norm(sub(d.position, f.position)) <= sweep.rangeM;
    if (found) d.revealed = d.time + sweep.reveal;
    cues.push({type: 'sweep', found});
  }
  hunt(d, f, dt, cues);
  clear(d, f);
  if (input.fire) shoot(d, f, cues);
  fly(d, f, dt, cues);
  if (!d.hull) { d.over = 'won'; cues.push({type: 'won', at: d.position}); }
  else if (!p.hull) {
    d.over = 'lost'; f.velocity = V(); f.charge = Math.min(f.charge, pilot.lossCharge);
    cues.push({type: 'lost', at: f.position});
  }
  return cues;
}

export type DuelWin = {system: string; body: string; jd: number};
export type DuelRegister = {version: 1; wins: DuelWin[]};
export const DUEL_KEY = 'spee.star.duels';
export const newDuelRegister = (): DuelRegister => ({version: 1, wins: []});
export const beaten = (r: DuelRegister, f: {system: string; body: string}) => r.wins.some(w => w.system === f.system && w.body === f.body);
const fields = (v: unknown, names: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === names.length && names.every(n => Object.hasOwn(v, n));
export function readDuelRegister(raw: string | null): DuelRegister | null {
  if (raw === null) return newDuelRegister();
  try {
    const r = JSON.parse(raw) as DuelRegister, seen = new Set<string>();
    if (!fields(r, ['version', 'wins']) || r.version !== 1 || !Array.isArray(r.wins) || r.wins.length > 4096) return null;
    return r.wins.every(w => fields(w, ['system', 'body', 'jd']) && typeof w.system === 'string' && typeof w.body === 'string' &&
      Number.isFinite(w.jd) && Math.abs(w.jd) < 1e8 && !!banishedAt(w.system, w.body) && seen.size < seen.add(w.system + '/' + w.body).size) ? r : null;
  } catch { return null; }
}
