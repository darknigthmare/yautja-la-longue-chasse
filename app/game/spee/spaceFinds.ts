import data from './data/spaceFinds.json';
import {spatialHash} from './exoTerrain';
import {V, add, cross, dot, mul, norm, seedOf, sub, unit} from './starCatalog';
import {starScene, type StarFlight} from './starflight';
import type {Vec3} from './solar';
import type {Bag} from './exoGear';

/** What drifts between the worlds: rocks to break, signals to follow. Positions are metres in the frame of the
 * anchor, like the ship. The same place always holds the same rocks, so none of them needs a save. */
export const findTuning = data;
export type FindKind = keyof typeof data.kinds;
export type Rock = {id: string; at: Vec3; radius: number; seed: number; material: 0 | 1 | 2; hull: number};
export type Find = {kind: FindKind; key: string; at: Vec3; seed: number; ship: number; done: boolean; erased: boolean; hull: number; work: number};
export const FINDS_KEY = 'spee.star.finds', FINDS_KEPT = 1024;
export type FindRegister = {version: 1; taken: string[]; counts: Record<FindKind, number>; erased: number};
export const findKinds = Object.keys(data.kinds) as FindKind[];

export const newFindRegister = (): FindRegister => ({version: 1, taken: [], counts: {wreck: 0, capsule: 0, kin: 0, lode: 0}, erased: 0});
const whole = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1e9;
/** Null when another version wrote it: it is then kept as it is. */
export function readFindRegister(raw: string | null): FindRegister | null {
  if (raw === null) return newFindRegister();
  try {
    const r = JSON.parse(raw) as FindRegister;
    const ok = r && Object.keys(r).length === 4 && r.version === 1 && whole(r.erased) && r.counts && Object.keys(r.counts).length === findKinds.length && findKinds.every(k => whole(r.counts[k])) &&
      Array.isArray(r.taken) && r.taken.length <= FINDS_KEPT && r.taken.every(t => typeof t === 'string' && t.length > 0 && t.length < 120) && new Set(r.taken).size === r.taken.length;
    return ok ? r : null;
  } catch { return null; }
}

const {rocks: field, signal, kinds} = data;
function makeRock(id: string, at: Vec3, a: number, b: number, seed: number, crystal = false): Rock {
  const [least, most] = field.radiusM, radius = least + (most - least) * a * a * a, [m, c] = field.materials;
  return {id, at, radius, seed, material: crystal || b >= m && b < m + c ? 1 : b < m ? 0 : 2, hull: Math.max(1, Math.round(radius * field.hullPerM))};
}
/** Name of the cell that a ship crosses. The rocks around it are read again only when it changes. */
export const rockCell = (f: StarFlight) => [f.anchor, ...[f.position.x, f.position.y, f.position.z].map(n => Math.floor(n / field.cellM))].join(':');
export function rocksAround(f: StarFlight): Rock[] {
  const body = starScene(f).system.bodies.find(b => b.id === f.anchor);
  if (!body || f.leg || f.mode === 'docked' || f.mode === 'boost' || norm(f.velocity) > field.maxSpeed) return [];
  const size = field.cellM, seed = seedOf(f.anchor), base = [f.position.x, f.position.y, f.position.z].map(n => Math.floor(n / size));
  const density = field.density[body.kind as keyof typeof field.density] ?? field.density.planet, solid = body.kind !== 'asteroid-belt' && body.kind !== 'anomaly';
  const clear = body.kind === 'station' ? field.clearStationM : solid ? body.radius * field.clearGround : 0, found: Rock[] = [];
  for (let i = -field.reach; i <= field.reach; i++) for (let j = -field.reach; j <= field.reach; j++) for (let k = -field.reach; k <= field.reach; k++) {
    const x = base[0] + i, y = base[1] + j, z = base[2] + k, at = (n: number) => Math.floor(n / field.patch);
    // Whole regions are thick or empty: a swarm is a place, not a fog of stones.
    const swarm = spatialHash(at(x), at(y), at(z), seed ^ 0x51f1), h = (n: number) => spatialHash(x, y, z, seed + n * 7919);
    if (h(1) >= density * 2.6 * swarm * swarm) continue;
    const p = V((x + .15 + .7 * h(2)) * size, (y + .15 + .7 * h(3)) * size, (z + .15 + .7 * h(4)) * size);
    if (norm(p) < clear) continue;
    found.push(makeRock([f.anchor, x, y, z].join(':'), p, h(5), h(6), Math.floor(h(7) * 1e6)));
  }
  return found.slice(0, field.most);
}
/** A vein broken loose: many small rocks, all of them crystal. */
export function lodeRocks(find: Find): Rock[] {
  if (find.kind !== 'lode') return [];
  return Array.from({length: 18}, (_, i) => {
    const h = (n: number) => spatialHash(i, n, 3, find.seed), y = 1 - 2 * h(1), a = h(2) * 2 * Math.PI, r = kinds.lode.radiusM * (.35 + 1.1 * h(3)), w = Math.sqrt(1 - y * y);
    return makeRock(find.key + ':' + i, add(find.at, V(r * w * Math.cos(a), r * y * .55, r * w * Math.sin(a))), .3 + .62 * h(4), 0, Math.floor(h(5) * 1e6), true);
  });
}
export const rockMaterial = (r: Rock) => (['metal', 'crystal', 'resin'] as const)[r.material];
export const rockYield = (r: Rock): {charge: number; bag: Bag} => {
  const bag: Bag = {metal: 0, crystal: 0, resin: 0};
  if (r.radius >= field.materialM) bag[rockMaterial(r)] = r.radius > field.richM ? 2 : 1;
  return {charge: r.radius * field.chargePerM * (r.material === 1 ? 1.5 : 1), bag};
};

function pick(seed: number, h: number): FindKind {
  let left = h * findKinds.reduce((n, k) => n + kinds[k].weight, 0);
  return findKinds.find(k => (left -= kinds[k].weight) < 0) ?? 'wreck';
}
function makeFind(key: string, at: Vec3): Find {
  const seed = seedOf(key), kind = pick(seed, spatialHash(1, 2, 3, seed));
  return {kind, key, at, seed, ship: Math.floor(spatialHash(4, 5, 6, seed) * 1e6), done: false, erased: false, hull: data.erase.hull, work: 0};
}
/** The signal of this place today, or null. Found by the wide scan, a few seconds of flight away. */
export function signalHere(f: StarFlight, jd: number, taken: readonly string[]): Find | null {
  const key = [f.systemId, f.anchor, Math.floor(jd)].join('/'), seed = seedOf(key + '#');
  if (spatialHash(7, 8, 9, seed) >= signal.chance || taken.includes(key)) return null;
  const body = starScene(f).system.bodies.find(b => b.id === f.anchor)!, h = (n: number) => spatialHash(n, 1, 1, seed);
  const y = 1 - 2 * h(1), a = h(2) * 2 * Math.PI, w = Math.sqrt(1 - y * y), way = V(w * Math.cos(a), y, w * Math.sin(a)), out = norm(f.position) > 1 ? unit(f.position) : f.gate;
  // Never behind the world, nor under its clouds: the pilot can fly straight to it.
  const flat = add(way, out, -dot(way, out)), course = unit(add(norm(flat) > .01 ? unit(flat) : unit(cross(out, Math.abs(out.y) > .9 ? V(1) : V(0, 1))), out, .1 + .5 * h(3)));
  const at = add(f.position, course, signal.nearM + (signal.farM - signal.nearM) * h(4)), least = body.kind === 'station' ? field.clearStationM : 0;
  return makeFind(key, norm(at) < least ? mul(unit(at), least) : at);
}
/** A signal crossed at great speed. `count` tells the chances of one crossing apart. */
export const pulseSignal = (f: StarFlight, count: number): Find | null =>
  spatialHash(count, Math.floor(f.time), 5, seedOf(f.systemId)) < signal.pulse.chance ? makeFind(['pulse', f.systemId, Math.floor(f.time), count].join('/'), V()) : null;

/** The rock or the wreck that the gun meets, with a little help for the hand.
 * `eye` is where the pilot looks from: outside, the camera rides above the hull, and what lies under the ring is what must be hit. */
export function aimedAt<T extends {at: Vec3; radius: number}>(f: StarFlight, targets: readonly T[], eye: Vec3 = {x: 0, y: 0, z: 0}): {target: T; range: number} | null {
  let best: {target: T; range: number} | null = null;
  for (const target of targets) {
    const p = sub(target.at, f.position), range = norm(p) - target.radius, seen = sub(p, eye), far = norm(seen), along = dot(seen, f.forward);
    if (along <= 0 || dot(p, f.forward) <= 0 || range > data.gun.rangeM || best && range >= best.range) continue;
    if (Math.acos(Math.min(1, along / far)) > Math.atan(target.radius / far) + data.gun.assistDeg * Math.PI / 180) continue;
    best = {target, range: Math.max(0, range)};
  }
  return best;
}
