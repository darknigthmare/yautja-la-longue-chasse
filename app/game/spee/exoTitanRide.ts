import * as T from 'three';
import data from './data/exoTitans.json';
import {limbLine, titanBody, titanBuild, type TitanBuild} from './exoTitans';
import {RIG, type V} from './exoMorph';
import {girth, knotAt, onTitan, titanOf, type TitanState} from './exoTitanRules';
import {rangeTo, travel, wrap, type ExoPoint} from './exoTerrain';
import type {Titan} from './exoLineages';

/** Climbing a living mountain: up a limb, along its back, to the master knot behind the neck.
 * Everything is measured in the units of the body, so that the hunter moves with it. */
const {ride: tuning, clock, fight} = data;
export type Ride = {
  id: string; on: 'limb' | 'back'; limb: number; t: number; x: number; z: number;
  /** Strength left in the hands, 0 to 100, and what the climb shows: pace, clenched arms, way it faces on the back. */
  grip: number; pace: number; brace: boolean; facing: number; travelled: number;
  /** Side entry of a body without limbs, or one that lies down. */
  from: V | null;
};
export type Fall = {id: string; high: number; from: number; speed: number; leapt: boolean; bearing: number};
type Back = {at(x: number, z: number): number | undefined; nearest(x: number, z: number): V; spot: V; lines: V[][]};

const CELL = .11, known = new Map<string, Back>();
/** Heights of the back, read once from the very body that is drawn, without what grows on it. */
export function backOf(l: Titan): Back {
  const old = known.get(l.id);
  if (old) return old;
  const g = titanBody(l, .42, true), p = g.getAttribute('position'), rig = g.getAttribute('rig'), index = g.index!, solid = l.plan === 'abime' ? [RIG.still, RIG.sway] : [RIG.still, RIG.wave];
  const cells = new Map<string, number>(), key = (i: number, j: number) => i + ',' + j;
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => index.getX(i + k));
    if (![a, b, c].every(v => (solid as number[]).includes(rig.getX(v)))) continue;
    const ax = p.getX(a), az = p.getZ(a), bx = p.getX(b) - ax, bz = p.getZ(b) - az, cx = p.getX(c) - ax, cz = p.getZ(c) - az, area = bx * cz - bz * cx;
    if (Math.abs(area) < 1e-9) continue;
    const lo = (n: number[]) => Math.ceil(Math.min(...n) / CELL), hi = (n: number[]) => Math.floor(Math.max(...n) / CELL), xs = [ax, ax + bx, ax + cx], zs = [az, az + bz, az + cz];
    for (let u = lo(xs); u <= hi(xs); u++) for (let v = lo(zs); v <= hi(zs); v++) {
      const x = u * CELL - ax, z = v * CELL - az, s = (x * cz - z * cx) / area, t = (bx * z - bz * x) / area;
      if (s < 0 || t < 0 || s + t > 1) continue;
      const y = p.getY(a) + s * (p.getY(b) - p.getY(a)) + t * (p.getY(c) - p.getY(a)), k = key(u, v);
      if (y > (cells.get(k) ?? -9)) cells.set(k, y);
    }
  }
  g.dispose();
  // A crest or a thorn is a step, not a tower: one cell never stands far above its neighbours.
  const flat = new Map<string, number>();
  for (const [k, y] of cells) {
    const [u, v] = k.split(',').map(Number), round: number[] = [];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const n = cells.get(key(u + i, v + j)); if (n !== undefined) round.push(n); }
    // The rim of the hide is left out: hands need something on every side.
    if (round.length > 6) flat.set(k, Math.min(y, round.sort((a, b) => a - b)[round.length >> 1] + .05));
  }
  // One hide in one piece: what no hand can reach from the rest is not a back.
  const left = new Set(flat.keys()); let main: string[] = [];
  while (left.size) {
    const piece = [left.values().next().value!]; left.delete(piece[0]);
    for (const k of piece) { const [u, v] = k.split(',').map(Number); for (const n of [key(u + 1, v), key(u - 1, v), key(u, v + 1), key(u, v - 1)]) if (left.delete(n)) piece.push(n); }
    if (piece.length > main.length) main = piece;
  }
  const whole = new Set(main); for (const k of [...flat.keys()]) if (!whole.has(k)) flat.delete(k);
  const at = (x: number, z: number) => {
    const u = Math.floor(x / CELL), v = Math.floor(z / CELL), fx = x / CELL - u, fz = z / CELL - v;
    let sum = 0, weight = 0;
    for (const [i, j, w] of [[0, 0, (1 - fx) * (1 - fz)], [1, 0, fx * (1 - fz)], [0, 1, (1 - fx) * fz], [1, 1, fx * fz]]) { const y = flat.get(key(u + i, v + j)); if (y !== undefined) { sum += y * w; weight += w; } }
    return weight > .45 ? sum / weight : undefined;
  };
  const all = [...flat].map(([k, y]): V => { const [u, v] = k.split(',').map(Number); return [u * CELL, y, v * CELL]; });
  const nearest = (x: number, z: number) => all.reduce((a, b) => (b[0] - x) ** 2 + (b[2] - z) ** 2 < (a[0] - x) ** 2 + (a[2] - z) ** 2 ? b : a);
  const ridge = all.filter(q => Math.abs(q[0]) < .12), front = Math.min(...ridge.map(q => q[2])), rear = Math.max(...ridge.map(q => q[2]));
  const made: Back = {at, nearest, spot: nearest(0, front + (rear - front) * tuning.spotAt), lines: titanBuild(l).limbs.map(m => limbLine(l, m))};
  if (known.size > 60) known.clear();
  known.set(l.id, made);
  return made;
}

const outward = (b: TitanBuild, i: number): [number, number] => {
  const m = b.limbs[i], a = Math.abs(m.sole[0] - m.at[0]) > .3 ? Math.atan2(m.sole[0], m.sole[2]) : m.side * Math.PI / 2;
  return [Math.sin(a), Math.cos(a)];
};
/** Where the hands hold, in body units. The limb takes four fifths of the way, the shoulder the rest. */
export function gripAt(s: TitanState, r: Ride): V {
  const l = titanOf(s.site), b = titanBuild(l), back = backOf(l);
  if (r.on === 'back') return [r.x, back.at(r.x, r.z) ?? back.nearest(r.x, r.z)[1], r.z];
  const line: V[] = r.from ? [r.from, [r.from[0] * 1.02, back.nearest(r.from[0], r.from[2])[1] * .7, r.from[2] * 1.02]] : back.lines[r.limb], end = back.nearest(r.from ? r.from[0] : line[line.length - 1][0] * .8, r.from ? r.from[2] : line[line.length - 1][2]);
  const low = (u: number): V => { const f = Math.min(1, Math.max(0, u)) * (line.length - 1), i = Math.min(line.length - 2, Math.floor(f)), k = f - i; return [0, 1, 2].map(c => line[i][c] + (line[i + 1][c] - line[i][c]) * k) as V; };
  const q = low(r.t / .8);
  if (!r.from) {
    const m = b.limbs[r.limb], [ox, oz] = outward(b, r.limb), swing = Math.sin(s.walk * m.power * Math.sin(s.stride + m.phase)) * (q[1] - m.at[1]), wide = m.r * 1.05 + .25 / s.site.size;
    q[0] += ox * wide; q[2] += oz * wide + swing;
  }
  if (r.t <= .8) return q;
  const k = (r.t - .8) / .2, over = Math.sin(k * Math.PI) * .1;
  return [q[0] + (end[0] - q[0]) * k, q[1] + (end[1] - q[1]) * k + over, q[2] + (end[2] - q[2]) * k];
}
/** Outward direction of the hide under the hands, and the way up: both unit vectors of the body. */
export function gripFrame(s: TitanState, r: Ride): {out: V; up: V} {
  const l = titanOf(s.site), back = backOf(l);
  if (r.on === 'back') {
    const y = back.at(r.x, r.z) ?? 0, d = .16, dx = ((back.at(r.x + d, r.z) ?? y) - (back.at(r.x - d, r.z) ?? y)) / (2 * d), dz = ((back.at(r.x, r.z + d) ?? y) - (back.at(r.x, r.z - d) ?? y)) / (2 * d), n = Math.hypot(dx, 1, dz);
    const out: V = [-dx / n, 1 / n, -dz / n], f = new T.Vector3(Math.sin(r.facing), 0, -Math.cos(r.facing)); f.addScaledVector(new T.Vector3(...out), -f.dot(new T.Vector3(...out))).normalize();
    return {out, up: [f.x, f.y, f.z]};
  }
  const a = gripAt(s, {...r, t: Math.max(0, r.t - .03)}), c = gripAt(s, {...r, t: Math.min(1, r.t + .03)}), up = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
  const [ox, oz] = r.from ? [r.from[0], r.from[2]] : outward(titanBuild(l), r.limb), out = new T.Vector3(ox, 0, oz).normalize(); out.addScaledVector(up, -out.dot(up)).normalize();
  return {out: [out.x, out.y, out.z], up: [up.x, up.y, up.z]};
}
/** How far the trunk sinks while it kneels, in body units. The same curve as the drawing. */
export function sunk(s: TitanState, tick: number) {
  const {kneel} = titanBuild(titanOf(s.site)), smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); }, age = tick - s.since;
  return s.mode === 'dead' ? kneel : s.mode === 'down' ? kneel * smooth(age / fight.settleTicks) * (1 - smooth((age - fight.downTicks + 50) / 50)) : 0;
}
/** Ground point under the hands and their height above it. */
export function perch(s: TitanState, r: Ride, tick: number, radius: number) {
  const [x, y, z] = gripAt(s, r);
  return {...onTitan(s, x, z, radius), high: Math.max(0, y - sunk(s, tick) * (r.on === 'back' ? 1 : r.t)) * s.site.size};
}

/** The limb or the flank at hand. A flying one is out of reach, a dead one has nothing left to prove. */
export function holdNear(states: readonly TitanState[], at: ExoPoint, radius: number, tick: number): Ride | null {
  let best: {ride: Ride; distance: number} | null = null;
  const offer = (s: TitanState, distance: number, limb: number, from: V | null) => {
    if (distance < (best?.distance ?? Infinity)) best = {distance, ride: {id: s.site.id, on: 'limb', limb, t: tuning.startAt, x: 0, z: 0, grip: 100, pace: 0, brace: false, facing: 0, travelled: 0, from}};
  };
  for (const s of states) {
    if (s.site.aloft || s.mode === 'dead' || rangeTo(at, s.at, radius).distance > girth(s) + 8) continue;
    const l = titanOf(s.site), b = titanBuild(l), {size} = s.site, low = s.mode === 'down' && tick - s.since > fight.settleTicks;
    if (b.limbs.length && !low) b.limbs.forEach((m, i) => {
      const d = rangeTo(at, onTitan(s, m.sole[0], m.sole[2], radius), radius).distance - m.r * size;
      if (d < tuning.reachM) offer(s, d, i, null);
    });
    else {
      const r = rangeTo(s.at, at, radius), turn = r.bearing - s.heading, x = Math.sin(turn) * r.distance / size, z = -Math.cos(turn) * r.distance / size, q = backOf(l).nearest(x, z), d = Math.hypot(q[0] - x, q[2] - z) * size;
      if (d < tuning.reachM + (low ? 3 : 1)) offer(s, d, -1, [q[0], 0, q[2]]);
    }
  }
  return (best as {ride: Ride} | null)?.ride ?? null;
}

export type Climb = {forward: number; right: number; heading: number; brace: boolean};
/** One tick of climbing. Returns why the hands let go, if they do. */
export function stepRide(r: Ride, s: TitanState, input: Climb): 'ground' | 'thrown' | null {
  const dt = 1 / clock.hz, {size} = s.site, shaking = s.mode === 'strike' && s.attack === 'shake', push = Math.min(1, Math.hypot(input.forward, input.right));
  r.brace = input.brace; r.pace = 0;
  if (!input.brace && !shaking && push > .1) {
    if (r.on === 'limb') {
      const line = r.from ? 2 : titanBuild(titanOf(s.site)).limbs[r.limb].at[1] * 1.25, go = (Math.abs(input.forward) > .1 ? Math.sign(input.forward) : 0) * tuning.climbMps * dt / (Math.max(1, line) * size);
      r.t += go; r.pace = Math.sign(go);
      if (r.t < tuning.startAt * .5) return 'ground';
      if (r.t >= 1) {
        const q = gripAt(s, {...r, t: 1}); Object.assign(r, {on: 'back', x: q[0], z: q[2], t: 1, facing: Math.atan2(-q[0], .4)});
      }
    } else {
      const way = wrap(input.heading + Math.atan2(input.right, input.forward) - s.heading), back = backOf(titanOf(s.site)), y = back.at(r.x, r.z) ?? 0, far = tuning.walkMps * push * dt / size;
      r.facing += wrap(way - r.facing) * .2;
      // Straight on, or along the edge: a hand never reaches for the void.
      for (const turn of [0, .7, -.7, 1.3, -1.3]) {
        const x = r.x + Math.sin(way + turn) * far, z = r.z - Math.cos(way + turn) * far, next = back.at(x, z);
        if (next === undefined) continue;
        const k = 1 / Math.hypot(1, (next - y) / far); r.x += (x - r.x) * k; r.z += (z - r.z) * k; r.pace = push * k; break;
      }
    }
  }
  r.travelled += Math.abs(r.pace) * dt;
  const {drain} = tuning, spent = shaking ? r.brace ? drain.braced : drain.shaken : r.brace ? drain.hold : r.on === 'back' ? -drain.rest : r.pace ? drain.climb : -drain.rest * .4;
  r.grip = Math.min(100, r.grip - spent * dt);
  return r.grip <= 0 ? 'thrown' : null;
}
/** Metres between the hands and the master knot, or infinity from a limb. */
export function toSpot(s: TitanState, r: Ride) {
  const {spot} = backOf(titanOf(s.site));
  return r.on === 'back' ? Math.hypot(spot[0] - r.x, spot[2] - r.z) * s.site.size : Infinity;
}
/** Heading, on the map, from the hands to the master knot. */
export function spotWay(s: TitanState, r: Ride) {
  const {spot} = backOf(titanOf(s.site));
  return wrap(s.heading + Math.atan2(spot[0] - r.x, r.z - spot[2]));
}
/** Nerve knots of a limb come under the blade while the hands pass them. */
export function besideKnot(s: TitanState, r: Ride, radius: number, tick: number) {
  const p = perch(s, r, tick, radius);
  return s.knots.findIndex((hp, i) => { const k = knotAt(s, i, radius); return hp > 0 && Math.hypot(rangeTo(p, k, radius).distance, k.high - p.high) < tuning.stabM; });
}

export const letGo = (s: TitanState, r: Ride, tick: number, radius: number, leapt: boolean): Fall => {
  const p = perch(s, r, tick, radius), {distance, bearing} = rangeTo(s.at, p, radius);
  return {id: s.site.id, high: p.high, from: p.high, speed: leapt ? -tuning.leapMps : 0, leapt, bearing: distance > .5 ? bearing : wrap(s.heading + Math.PI / 2)};
};
/** Returns the ground point after this tick. The body drifts clear of the beast while it drops. */
export function stepFall(f: Fall, at: ExoPoint, radius: number): ExoPoint {
  const dt = 1 / clock.hz; f.speed += tuning.gravity * dt; f.high = Math.max(0, f.high - f.speed * dt);
  const p = travel(at, f.bearing, (f.leapt ? 7 : 4) * dt, radius);
  return {lat: p.lat, lon: p.lon};
}
export const fallHarm = (f: Fall) => Math.round(Math.min(tuning.harm.most, Math.max(0, f.from - (f.leapt ? tuning.harm.leapFreeM : tuning.harm.freeM)) * tuning.harm.perM));
