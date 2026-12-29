import data from './data/exoPrey.json' with {type: 'json'};
import {reserveRoll, type ReserveCountry, type ReserveWorld} from './exoReserve';

/** The hunt of a reserve, on the open country: armed people set loose who know the ground, shoot, run, hide and
 * head for their beacon once its window opens. Same clocks and same verdicts as the 2D reserve. No honour comes from here. */
export const preyData = data;
export type Doctrine = 'clan' | 'war' | 'rogue';
export type ReserveOrder = {transport?: import('../systems/reserveHuntCatalogueV1').ReserveTransportV1; world: string; prey: string[]; armed: boolean; doctrine: Doctrine; headStart: number; drop: string};
export type PreyMode = 'run' | 'hold' | 'aim' | 'fire' | 'stunned' | 'taken' | 'dead' | 'board' | 'gone';
type P = {x: number; z: number};
export type Prey = P & {
  id: string; n: number; hp: number; stun: number; mode: PreyMode; since: number; until: number; heading: number; pace: number;
  /** Next places on the way, last one first. */ way: string[]; leg: number[][]; place: string; side: number; stuck: number;
  salvo: number; round: number; lock?: P; seen: number; spotted: P | null; hold: number; walked: number; shaken: number;
};
export type PreyShot = {id: string; from: P & {y: number}; to: P & {y: number}; since: number; until: number};
export type PreyTrack = P & {id: string; heading: number; tick: number; wet: boolean};
export type PreyCue = {type: 'start' | 'spotted' | 'aim' | 'shot' | 'reached' | 'hurt' | 'stunned' | 'risen' | 'taken' | 'dead' | 'fault' | 'window' | 'boarding' | 'gone' | 'done' | 'home' | 'splash'; at: P; id?: string};
export type ReserveHunt = {
  order: ReserveOrder; tick: number; units: number; phase: 'start' | 'hunt' | 'extract' | 'home' | 'lost'; prey: Prey[]; shots: PreyShot[]; tracks: PreyTrack[]; faults: number; faulted: string[]; hold: number;
};
export type PreyInput = {
  /** Before the hunter is in play the ground projection must not give them away. */
  deploying?: boolean;
  at: P; heading: number; motion: number; veiled: boolean; dodging: boolean; holding: boolean; fallen: boolean;
  /** A blow of the hunter that lands now: its reach, half arc in radians and damage. */ blow?: {reachM: number; arc: number; damage: number; far: boolean};
  /** Shocks: bursts that stun. */ shocks: (P & {r: number})[];
};
export const HZ = 40;
const {stun, capture, sight, aim, move, tracks} = data, rad = Math.PI / 180, ticks = (s: number) => Math.round(s * HZ);
const away = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);
/** Compass bearing in the plan: 0 to the north (−z), a quarter turn to the east. */
export const toward = (a: P, b: P) => Math.atan2(b.x - a.x, a.z - b.z);
const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
export const preyOf = (id: string) => data.prey.find(p => p.id === id)!;
export const inPlay = (p: Prey) => p.mode !== 'taken' && p.mode !== 'dead' && p.mode !== 'gone';

export function validOrder(o: ReserveOrder, world?: ReserveWorld) {
  return !!o && (o.transport === undefined || ['parachute', 'pod', 'heavy'].includes(o.transport)) && !!world && o.world === world.id && Array.isArray(o.prey) && o.prey.length > 0 && o.prey.length <= data.most && new Set(o.prey).size === o.prey.length && o.prey.every(id => data.prey.some(p => p.id === id)) &&
    typeof o.armed === 'boolean' && data.doctrines.some(d => d.id === o.doctrine) && data.headStarts.includes(o.headStart) && world.drops.some(d => d.id === o.drop);
}
/** Only the low trails: people do not climb root walls. The graph of the places they can reach. */
export function lowWays(k: ReserveCountry) {
  const g = new Map<string, {to: string; path: number[][]}[]>(), add = (a: string, b: string, path: number[][]) => g.set(a, [...g.get(a) ?? [], {to: b, path}]);
  for (const t of k.trails) if (!t.high) { add(t.from, t.to, t.path); add(t.to, t.from, [...t.path].reverse()); }
  return g;
}
const ways = new WeakMap<ReserveCountry, ReturnType<typeof lowWays>>();
const waysOf = (k: ReserveCountry) => ways.get(k) ?? (ways.set(k, lowWays(k)), ways.get(k)!);
/** Shortest way between two places, away from someone when asked. */
export function wayTo(k: ReserveCountry, from: string, to: string, shun?: P): string[] {
  const g = waysOf(k), cost = new Map([[from, 0]]), prev = new Map<string, string>(), open = new Set([from]);
  while (open.size) {
    const a = [...open].reduce((p, q) => cost.get(q)! < cost.get(p)! ? q : p); open.delete(a); if (a === to) break;
    for (const {to: b, path} of g.get(a) ?? []) {
      let c = cost.get(a)!; for (let i = 1; i < path.length; i++) { const p = {x: (path[i][0] + path[i - 1][0]) / 2, z: (path[i][1] + path[i - 1][1]) / 2}, d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); c += d * (shun && away(p, shun) < 90 ? 4 : 1); }
      if (c < (cost.get(b) ?? Infinity)) { cost.set(b, c); prev.set(b, a); open.add(b); }
    }
  }
  const out: string[] = []; for (let a: string | undefined = to; a && a !== from; a = prev.get(a)) out.push(a);
  return prev.has(to) || from === to ? out : [];
}
/** Clear ground near a point: never inside a stone. */
export function clearAt(k: ReserveCountry, x: number, z: number): P {
  for (let r = 0; r < 30; r += 1.5) for (let i = 0; i < (r ? 12 : 1); i++) { const q = {x: x + Math.sin(i * .524) * r, z: z + Math.cos(i * .524) * r}; if (!k.near(q.x, q.z, 1)) return q; }
  return {x, z};
}
export function openHunt(k: ReserveCountry, order: ReserveOrder): ReserveHunt {
  const spots = k.world.places.filter(p => waysOf(k).has(p.id)), drop = k.world.drops.find(d => d.id === order.drop)!.at, roll = reserveRoll(order.prey.join().length * 97 + k.world.id.length * 13 + order.headStart), d0 = {x: drop[0], z: drop[1]};
  // They start scattered, never in the sight of the hunter.
  const far = spots.filter(p => away({x: p.at[0], z: p.at[1]}, d0) > 150);
  return {order, tick: 0, units: 0, phase: order.headStart ? 'start' : 'hunt', shots: [], tracks: [], faults: 0, faulted: [], hold: 0, prey: order.prey.map((id, n) => {
    const p = far[(n + Math.floor(roll() * far.length)) % far.length], a = roll() * 6.283, q = clearAt(k, p.at[0] + Math.sin(a) * p.r * .4, p.at[1] + Math.cos(a) * p.r * .4);
    return {id, n, ...q, hp: preyOf(id).hp, stun: 0, mode: 'hold', since: 0, until: ticks(2 + 6 * roll()), heading: a, pace: 0, way: [], leg: [], place: p.id, side: n % 2 ? 1 : -1, stuck: 0, salvo: 0, round: 0, seen: -1e6, spotted: null, hold: 0, walked: 0, shaken: 0};
  })};
}
/** Does a line of sight pass over the ground and the works? `up`: heights of both ends over their feet. */
export function sees(k: ReserveCountry, a: P, b: P, up = [1.6, 1.4]) {
  const d = away(a, b), n = Math.min(26, Math.ceil(d / 1.8)), floor = (p: P) => k.floor(p.x, p.z), y0 = floor(a) + up[0], y1 = floor(b) + up[1];
  for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (k.floor(x, z) > y0 + (y1 - y0) * t) return false; }
  return true;
}
const go = (p: Prey, h: ReserveHunt, mode: PreyMode, s: number) => { p.mode = mode; p.since = h.tick; p.until = h.tick + ticks(s); };
const canStand = (k: ReserveCountry, from: P, x: number, z: number) => !k.near(x, z, .55) || k.near(from.x, from.z, .55) && k.top(x, z) <= k.top(from.x, from.z) + .05;

/** One stride towards a bearing, around what stands in the way. */
function stride(k: ReserveCountry, p: Prey, bearing: number, step: number) {
  for (const bend of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) {
    const a = bearing + bend * p.side, s = Math.sin(a), c = -Math.cos(a), x = p.x + s * step, z = p.z + c * step;
    if (!canStand(k, p, x, z)) continue;
    if (bend * p.side < 0 && Math.abs(bend) > 1.2) p.side *= -1;
    p.x = x; p.z = z; p.heading = wrap(p.heading + wrap(a - p.heading) * .22); return true;
  }
  p.side *= -1; return false;
}
/** Chooses where to go next. */
function decide(k: ReserveCountry, h: ReserveHunt, p: Prey, hunter: P, roll: () => number) {
  const open = h.tick >= ticks(data.windowS), end = k.world.places.reduce((a, b) => Math.hypot(b.at[0] - k.world.escape[0], b.at[1] - k.world.escape[1]) < Math.hypot(a.at[0] - k.world.escape[0], a.at[1] - k.world.escape[1]) ? b : a).id, danger = h.tick - p.seen < ticks(sight.memoryS * 2) && p.spotted || undefined;
  if (open) { p.way = wayTo(k, p.place, end, danger); return; }
  const here = waysOf(k).get(p.place) ?? [], score = (id: string) => { const at = k.place(id).at, d = danger ? away({x: at[0], z: at[1]}, danger) : 200; return Math.min(d, 420) + roll() * 260; };
  const next = here.reduce<{id: string; s: number} | null>((b, w) => { const s = score(w.to); return !b || s > b.s ? {id: w.to, s} : b; }, null);
  p.way = next ? [next.id] : [];
}
const free = (k: ReserveCountry, x: number, z: number) => !k.near(x, z, .9);
/** Around the works between two points: straight when it is clear, else through a grid of 2 m. */
export function around(k: ReserveCountry, a: P, b: P): number[][] {
  const straight = (p: P, q: P) => { const n = Math.ceil(away(p, q)); for (let i = 1; i < n; i++) if (!free(k, p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n)) return false; return true; };
  if (straight(a, b)) return [[b.x, b.z]];
  const M = 2, d = away(a, b), W = Math.ceil((d + 130) / M), x0 = (a.x + b.x) / 2 - W * M / 2, z0 = (a.z + b.z) / 2 - W * M / 2, at = (i: number) => ({x: x0 + i % W * M, z: z0 + Math.floor(i / W) * M}), cell = (p: P) => Math.round((p.z - z0) / M) * W + Math.round((p.x - x0) / M);
  const from = cell(a), to = cell(b), cost = new Map([[from, 0]]), prev = new Map<number, number>(), rows: number[][] = [[from]], shut = new Set<number>();
  // Buckets of one metre: a heap without a heap.
  for (let f = 0; f < rows.length && f < 4000; f++) for (const i of rows[f] ?? []) {
    if (shut.has(i)) continue; shut.add(i); if (i === to) { f = 1e9; break; }
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c = i % W + u, e = Math.floor(i / W) + v, j = e * W + c; if (c < 0 || e < 0 || c >= W || e >= W || shut.has(j)) continue;
      const p = at(j); if (j !== to && !free(k, p.x, p.z) || !free(k, p.x - u * M / 2, p.z - v * M / 2) && i !== from && j !== to) continue;
      const g = cost.get(i)! + Math.hypot(u, v) * M; if (g >= (cost.get(j) ?? Infinity)) continue;
      cost.set(j, g); prev.set(j, i); const key = Math.max(f, Math.round(g + away(p, b))); (rows[key] ??= []).push(j);
    }
  }
  if (!prev.has(to)) return [[b.x, b.z]];
  const line: P[] = [{...b}]; for (let i = prev.get(to); i !== undefined && i !== from; i = prev.get(i)) line.unshift(at(i));
  // Keep only the corners.
  const out: number[][] = []; let p: P = a; for (let i = 0; i < line.length;) { let j = i; while (j + 1 < line.length && straight(p, line[j + 1])) j++; p = line[j]; out.push([p.x, p.z]); i = j + 1; }
  return out;
}
function setOut(k: ReserveCountry, p: Prey) {
  const to = p.way.pop(); if (!to) return false;
  const w = waysOf(k).get(p.place)!.find(e => e.to === to)!, end = k.place(to), a = p.n * 2.1, q = clearAt(k, end.at[0] + Math.sin(a) * end.r * .35, end.at[1] + Math.cos(a) * end.r * .35);
  const line = [...w.path.slice(1, -1).map(([x, z]) => { const c = clearAt(k, x + 2.2 * Math.sin(a), z + 2.2 * Math.cos(a)); return [c.x, c.z]; }), [q.x, q.z]]; p.leg = []; let from: P = p; for (const [x, z] of line) { p.leg.push(...around(k, from, {x, z})); from = {x, z}; } p.place = to; return true;
}

/** Advances the hunt in place. `harm`: what reached the hunter. */
export function stepHunt(k: ReserveCountry, h: ReserveHunt, seconds: number, o: PreyInput) {
  const harm: {id: string; damage: number}[] = [], cues: PreyCue[] = [], cue = (type: PreyCue['type'], at: P, id?: string) => { cues.push({type, at: {x: at.x, z: at.z}, id}); };
  if (h.phase === 'home' || h.phase === 'lost') return {harm, cues};
  if (o.fallen) { h.phase = 'lost'; h.shots = []; return {harm, cues}; }
  strike(k, h, o, cue);
  h.units += seconds * HZ;
  while (h.units >= 1 - 1e-9) {
    h.units -= 1; h.tick++;
    if (h.phase === 'start' && h.tick >= ticks(h.order.headStart)) { h.phase = 'hunt'; cue('start', o.at); }
    if (h.tick === ticks(data.windowS) && h.prey.some(inPlay)) cue('window', {x: k.world.escape[0], z: k.world.escape[1]});
    h.shots = h.shots.filter(b => {
      if (h.tick < b.until) return true;
      if (!o.dodging && away(o.at, b.to) < aim.missM && b.from) { const id = b.id; harm.push({id: 'proie', damage: preyOf(id).damage}); cue('reached', o.at, id); }
      return false;
    });
    for (const p of h.prey) if (inPlay(p)) live(k, h, p, o, cue);
    while (h.tracks.length && (h.tracks.length > tracks.most * h.prey.length || h.tick - h.tracks[0].tick > ticks(tracks.lastS))) h.tracks.shift();
    if (h.phase !== 'extract' && !h.prey.some(inPlay)) { h.phase = 'extract'; cue('done', o.at); }
    // Games begun before the playable drop retain the timed pickup. On
    // a piloted sortie the mission ends at the physical orbital handoff.
    if (h.phase === 'extract' && !h.order.transport) { const near = away(o.at, {x: k.world.ship[0], z: k.world.ship[1]}) < data.extractM; h.hold = near ? h.hold + 1 : 0; if (h.hold >= ticks(data.extractS)) { h.phase = 'home'; cue('home', o.at); break; } }
  }
  return {harm, cues};
}
function live(k: ReserveCountry, h: ReserveHunt, p: Prey, o: PreyInput, cue: (t: PreyCue['type'], at: P, id?: string) => void) {
  const who = preyOf(p.id), d = away(p, o.at), over = h.tick >= p.until, roll = reserveRoll(h.tick * 31 + p.n * 977 + 5), bearing = toward(p, o.at); p.pace *= .82;
  const near = d < capture.rangeM;
  if (p.mode === 'stunned') {
    p.hold = near && o.holding && o.motion < .05 ? p.hold + 1 : Math.max(0, p.hold - 2);
    if (p.hold >= ticks(capture.seconds)) { go(p, h, 'taken', 1e6); cue('taken', p, p.id); }
    else if (over) { p.stun = 0; p.hold = 0; p.seen = h.tick; p.spotted = {...o.at}; go(p, h, 'hold', .2); cue('risen', p, p.id); }
    return;
  }
  p.stun = Math.max(0, p.stun - stun.fade / HZ);
  // What they notice: a shape in front, a step close by, a blade that hit them.
  if (!o.deploying && h.phase !== 'start' && (h.tick + p.n * 3) % 8 === 0) {
    const front = Math.abs(wrap(bearing - p.heading)) < sight.halfArcDeg * rad || h.tick - p.seen < ticks(3), reach = o.veiled ? o.motion < .1 ? sight.stillM : sight.veiledM : sight.farM, heard = d < sight.hearM && o.motion > 4.4 && !o.veiled;
    if (heard || front && d < reach && sees(k, p, o.at)) { if (h.tick - p.seen > ticks(sight.memoryS)) cue('spotted', p, p.id); p.seen = h.tick; p.spotted = {...o.at}; }
  }
  const alert = h.tick - p.seen < ticks(sight.memoryS), sure = h.tick - p.seen < 12;
  const step = (bearing: number, k2: number) => {
    const wet = Math.abs(k.stream(p.x, p.z)) < 1, len = who.speed * k2 * (wet ? move.wade : 1) / HZ, x = p.x, z = p.z;
    if (!stride(k, p, bearing, len)) return false;
    p.pace = Math.hypot(p.x - x, p.z - z) * HZ; const was = Math.floor(p.walked / tracks.everyM); p.walked += len;
    if (Math.floor(p.walked / tracks.everyM) !== was) { if (!wet) h.tracks.push({x: p.x, z: p.z, id: p.id, heading: p.heading, tick: h.tick, wet: Math.abs(k.stream(p.x, p.z)) < 2}); else cue('splash', p, p.id); }
    return true;
  };
  switch (p.mode) {
    case 'hold': {
      if (alert && p.spotted) {
        p.heading = wrap(p.heading + wrap(toward(p, p.spotted) - p.heading) * .16);
        const close = d < move.keepM * (who.id === 'ilya-rhen' ? 1.4 : .7);
        if (h.order.armed && sure && d < who.range && !close && p.salvo < aim.salvos && h.tick - p.since > ticks(aim.restS * (p.salvo ? 1 : .25)) && sees(k, p, o.at)) { p.round = 0; go(p, h, 'aim', aim.tellS); cue('aim', p, p.id); break; }
        // Seen, out of shots or too close: they break away.
        if (!h.order.armed || close || p.salvo >= aim.salvos || h.tick - p.since > ticks(5)) { p.salvo = 0; decide(k, h, p, o.at, roll); if (setOut(k, p)) go(p, h, 'run', 240); break; }
        break;
      }
      p.salvo = 0; if (h.tick % 90 === p.n * 11) p.side *= -1; p.heading = wrap(p.heading + .011 * p.side);
      const end = k.world.escape, gone = away(p, {x: end[0], z: end[1]});
      if (h.tick >= ticks(data.windowS) && gone < 55) {
        if (gone > 5) step(toward(p, {x: end[0], z: end[1]}), 1); else { go(p, h, 'board', data.boardS); cue('boarding', p, p.id); }
        break;
      }
      if (over || h.tick >= ticks(data.windowS) && h.tick - p.since > ticks(3)) { decide(k, h, p, o.at, roll); if (h.tick >= ticks(data.windowS) && !p.way.length) { p.leg = around(k, p, {x: end[0], z: end[1]}); go(p, h, 'run', 240); break; } if (setOut(k, p)) go(p, h, 'run', 240); else go(p, h, 'hold', 4); }
      break;
    }
    case 'run': {
      const q = p.leg[0], fast = alert || h.tick >= ticks(data.windowS) || h.phase === 'start'; if (!q) { go(p, h, 'hold', move.holdS[0] + (move.holdS[1] - move.holdS[0]) * roll()); break; }
      const to = {x: q[0], z: q[1]}, left = away(p, to);
      if (left < 1.6) { p.leg.shift(); p.stuck = 0; break; }
      // No headway for two seconds: look for the way again.
      if (h.tick % ticks(2) === p.n) { if (left > p.stuck - 1 && p.stuck) { const [x, z] = p.leg.pop()!; const c = clearAt(k, p.x, p.z); if (away(c, p) < 4) Object.assign(p, c); p.leg = around(k, c, {x, z}); p.stuck = 0; break; } p.stuck = left; }
      step(toward(p, to), fast ? 1 : move.walk);
      // From time to time the clever ones turn to look behind, or fire to win a few metres.
      if (h.order.armed && sure && d < who.range * .9 && d > move.keepM && h.tick - p.since > ticks(3.5) && h.tick % 120 === p.n * 17 && roll() < who.wit && sees(k, p, o.at)) { p.round = 0; go(p, h, 'aim', aim.tellS); cue('aim', p, p.id); }
      if (over) { p.leg = []; }
      break;
    }
    case 'aim': {
      p.heading = wrap(p.heading + wrap(bearing - p.heading) * .24);
      if (p.until - h.tick === ticks(aim.lockS)) { const e = aim.wanderM * (1 - who.wit) * (o.veiled ? 2.6 : 1), a = roll() * 6.283; p.lock = {x: o.at.x + Math.sin(a) * e, z: o.at.z + Math.cos(a) * e}; }
      if (!over) break;
      const to = p.lock ?? o.at, clear = sees(k, p, to);
      if (clear) { h.shots.push({from: {x: p.x + Math.sin(p.heading) * .5, z: p.z - Math.cos(p.heading) * .5, y: k.floor(p.x, p.z) + 1.42}, to: {...to, y: k.floor(to.x, to.z) + 1.2}, since: h.tick, until: h.tick + Math.max(2, Math.round(away(p, to) / aim.mps * HZ)), id: p.id}); cue('shot', p, p.id); }
      if (++p.round < who.burst && clear) { p.since = h.tick; p.until = h.tick + ticks(aim.gapS); const e = aim.wanderM * .8; p.lock = {x: o.at.x + (roll() - .5) * e, z: o.at.z + (roll() - .5) * e}; }
      else { p.salvo++; p.lock = undefined; if (p.leg.length) go(p, h, 'run', 240); else go(p, h, 'hold', 3); }
      break;
    }
    case 'board':
      if (alert && d < 16 && h.order.armed && p.salvo < 1) { go(p, h, 'hold', 1); break; }
      if (over) { go(p, h, 'gone', 1e6); cue('gone', p, p.id); }
      break;
  }
}
/** What the arms of the hunter do to them. */
function strike(k: ReserveCountry, h: ReserveHunt, o: PreyInput, cue: (t: PreyCue['type'], at: P, id?: string) => void) {
  for (const p of h.prey) {
    if (!inPlay(p)) continue;
    const d = away(p, o.at), off = Math.abs(wrap(toward(o.at, p) - o.heading)); let damage = 0, shaken = 0;
    for (const s of o.shocks) if (away(p, s) < s.r) shaken += stun.shock * (1 - .6 * away(p, s) / s.r);
    if (o.blow && d <= o.blow.reachM + move.bodyM && (d < .9 && !o.blow.far || off <= o.blow.arc + Math.atan2(.45, Math.max(1, d))) && (!o.blow.far || sees(k, o.at, p))) damage = o.blow.damage;
    if (!damage && !shaken) continue;
    const helpless = p.mode === 'stunned' || !h.order.armed;
    // Striking who can no longer answer: the clan counts it once for each prey.
    if (damage && helpless && h.order.doctrine !== 'rogue' && !h.faulted.includes(p.id)) { h.faulted.push(p.id); h.faults++; cue('fault', p, p.id); }
    const floor = p.mode === 'stunned' ? 0 : 1; p.hp = Math.max(p.hp - damage, damage >= preyOf(p.id).hp * 1.4 ? 0 : floor); p.stun += damage * stun.perDamage + shaken; p.seen = h.tick; p.spotted = {...o.at}; p.shaken = h.tick; p.hold = 0;
    if (p.hp <= 0) { go(p, h, 'dead', 1e6); cue('dead', p, p.id); continue; }
    if (damage) cue('hurt', p, p.id);
    if (p.mode !== 'stunned' && (p.stun >= stun.full || p.hp <= preyOf(p.id).hp * stun.downAt)) { p.leg = []; p.salvo = 0; go(p, h, 'stunned', stun.seconds); cue('stunned', p, p.id); }
  }
}
export const huntTally = (h: ReserveHunt) => ({captured: h.prey.filter(p => p.mode === 'taken').length, killed: h.prey.filter(p => p.mode === 'dead').length, escaped: h.prey.filter(p => p.mode === 'gone').length, left: h.prey.filter(inPlay).length});
export function huntReward(h: ReserveHunt) {
  return award(huntTally(h), h.faults, h.order.doctrine);
}
export function award(t: {captured: number; killed: number}, faults: number, doctrine: Doctrine) {
  if (doctrine === 'rogue' || faults > 1) return {kits: 0, charge: 0};
  const kits = Math.max(0, t.captured * data.reward.captured + t.killed * data.reward.killed - faults); return {kits, charge: kits ? data.reward.charge : 0};
}

export const RESERVE_KEY = 'yautja-spee-reserve-v1';
export type ReserveEntry = {world: string; jd: number; captured: number; killed: number; escaped: number; faults: number; doctrine: Doctrine; lost: boolean};
export type ReserveRegister = {version: 1; hunts: ReserveEntry[]};
export const newReserveRegister = (): ReserveRegister => ({version: 1, hunts: []});
const exact = (v: unknown, names: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === names.length && names.every(n => Object.hasOwn(v, n));
/** Null when this version cannot read it: nothing is then written over it. */
export function readReserve(raw: string | null, known: (id: string) => boolean): ReserveRegister | null {
  if (raw === null) return newReserveRegister();
  try {
    const v = JSON.parse(raw) as ReserveRegister, n = (x: unknown) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 99;
    return exact(v, ['version', 'hunts']) && v.version === 1 && Array.isArray(v.hunts) && v.hunts.length <= 64 && v.hunts.every(e => exact(e, ['world', 'jd', 'captured', 'killed', 'escaped', 'faults', 'doctrine', 'lost']) && known(e.world) && Number.isFinite(e.jd) && n(e.captured) && n(e.killed) && n(e.escaped) && n(e.faults) && typeof e.lost === 'boolean' && data.doctrines.some(d => d.id === e.doctrine)) ? v : null;
  } catch { return null; }
}
export const noteHunt = (r: ReserveRegister, h: ReserveHunt, jd: number): ReserveRegister => { const {captured, killed, escaped} = huntTally(h); return {version: 1, hunts: [...r.hunts, {world: h.order.world, jd, captured, killed, escaped, faults: h.faults, doctrine: h.order.doctrine, lost: h.phase === 'lost'}].slice(-64)}; };
