import data from './data/exoEvents.json';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {hamletsNear} from './exoNaturalist';
import {rangeTo, spatialHash, surfaceFrame, surfacePoint, travel, wrap, type ExoPoint, type makeTerrain} from './exoTerrain';
import {mul, seedOf} from './starCatalog';

/** What happens on a world whether a hunter stands there or not. The world, the place and the clock of the
 * voyage decide everything: the same visit meets the same sky, and nothing but the hunter's own part is saved. */
export const eventTuning = data;
export type EventKind = 'meteors' | 'migration';
export type Terrain = ReturnType<typeof makeTerrain>;
const {meteors, migration} = data, {floor, ceil, PI, abs, hypot, min, max} = Math;
const seedFor = (w: ExoWorld, tag: string) => seedOf('exo-event-' + tag + '-' + w.system + '/' + w.body);

/** One date of the calendar of a world. `id` never changes, whatever the moment it is read at. */
export type Occurrence = {id: string; n: number; start: number; end: number};
export function occurrence(w: ExoWorld, kind: EventKind, n: number): Occurrence {
  const {everyS, lastS} = data[kind], seed = seedFor(w, kind), period = everyS * (.8 + .4 * spatialHash(1, 2, 3, seed));
  const start = n * period + spatialHash(n, 5, 7, seed) * (period - lastS);
  return {id: w.system + '/' + w.body + '/' + kind + '/' + n, n, start, end: start + lastS};
}
const windowAt = (w: ExoWorld, kind: EventKind, time: number) => floor(time / (data[kind].everyS * (.8 + .4 * spatialHash(1, 2, 3, seedFor(w, kind)))));
/** The one that is on, or the next to come. */
export function eventAt(w: ExoWorld, kind: EventKind, time: number): Occurrence & {on: boolean} {
  const n = windowAt(w, kind, time), now = occurrence(w, kind, n), at = time < now.end ? now : occurrence(w, kind, n + 1);
  return {...at, on: time >= at.start};
}

// ---- Falling stones ----

export type Strike = ExoPoint & {id: string; time: number; size: number; seed: number};
/** Where the shower comes from: bearing and height above the ground, the same for every stone of one date. */
export function radiantOf(w: ExoWorld, n: number) {
  const seed = seedFor(w, 'radiant');
  return {bearing: wrap(2 * PI * spatialHash(n, 1, 1, seed)), high: .44 + .4 * spatialHash(n, 2, 1, seed)};
}
export const reachOf = (s: Pick<Strike, 'size'>) => meteors.reachBaseM + meteors.reachPerSizeM * s.size;
export const craterOf = (s: Pick<Strike, 'size'>) => meteors.crater.baseM + meteors.crater.perSizeM * s.size;
/** Units of sky iron left in the crater. Small stones burn away. */
export const ironOf = (s: Pick<Strike, 'size'>) => s.size < meteors.iron.fromSize ? 0 : 1 + min(meteors.iron.most - 1, floor((s.size - meteors.iron.fromSize) / (meteors.size[1] - meteors.iron.fromSize) * meteors.iron.most));
/** Every stone of one date around a place, fallen or not. Towns and halts of the peoples are spared. */
export function strikesNear(w: ExoWorld, o: Occurrence, p: ExoPoint, terrain: Terrain): Strike[] {
  const {cellM, slotS, chance, reachM, size, townM} = meteors, {radius} = terrain, seed = seedFor(w, 'stones/' + o.n), centre = mul(surfaceFrame(p).up, radius);
  const n = ceil(reachM / cellM) + 1, at = [centre.x, centre.y, centre.z].map(v => floor(v / cellM)), out: Strike[] = [], slots = floor((o.end - o.start) / slotS);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
    const [x, y, z] = [at[0] + i, at[1] + j, at[2] + k];
    // Cells that the ground does not cross hold nothing.
    if (abs(hypot((x + .5) * cellM, (y + .5) * cellM, (z + .5) * cellM) - radius) > cellM * 1.4) continue;
    for (let s = 0; s < slots; s++) {
      const h = (m: number) => spatialHash(x * 31 + m, y * 17 + s, z, seed + m * 101);
      if (h(0) >= chance) continue;
      const q = {x: (x + h(1)) * cellM, y: (y + h(2)) * cellM, z: (z + h(3)) * cellM};
      if (abs(hypot(q.x, q.y, q.z) - radius) >= cellM / 2) continue;
      const spot = surfacePoint(q);
      if (rangeTo(p, spot, radius).distance > reachM || terrain.builtOver(spot, townM)) continue;
      out.push({...spot, id: o.id + '/' + [x, y, z, s].join(','), time: o.start + (s + h(4)) * slotS, size: size[0] + (size[1] - size[0]) * h(5) ** 2.2, seed: h(6)});
    }
  }
  if (!out.length) return out;
  const homes = hamletsNear(w, p, reachM + townM, terrain).map(v => v.site);
  return out.filter(s => !homes.some(h => rangeTo(h, s, radius).distance < townM)).sort((a, b) => a.time - b.time);
}
/** Harm at a distance from the impact, 0 beyond its reach. */
export const strikeHarm = (s: Pick<Strike, 'size'>, distance: number) => { const k = 1 - distance / reachOf(s); return k <= 0 ? 0 : Math.round(meteors.harm * min(1, .35 + .65 * s.size) * k ** .7); };

// ---- The great migration ----

export type Herd = {id: string; site: ExoPoint; bearing: number; start: number; end: number; seed: number; count: number};
/** A point of the route: `along` metres from its middle, `aside` to the right. */
export function onRoute(h: Pick<Herd, 'site' | 'bearing'>, along: number, aside: number, radius: number): ExoPoint & {heading: number} {
  const p = travel(h.site, h.bearing, along, radius), heading = wrap(h.bearing + p.turn);
  if (!aside) return {lat: p.lat, lon: p.lon, heading};
  const q = travel(p, heading + PI / 2, aside, radius);
  return {lat: q.lat, lon: q.lon, heading: wrap(heading + q.turn)};
}
const span = migration.paceMps * migration.lastS / 2;
export const leadAt = (h: Pick<Herd, 'start' | 'end'>, time: number) => (time - (h.start + h.end) / 2) * migration.paceMps;
/** The easiest way across, or none when the land is too steep or built over. */
function pass(site: ExoPoint, seed: number, terrain: Terrain, avoid: readonly ExoPoint[]) {
  const {headings, probeM, slope, townM} = migration, {radius} = terrain, first = 2 * PI * spatialHash(3, 1, 4, seed);
  let best: {bearing: number; worst: number} | null = null;
  for (let i = 0; i < headings; i++) {
    const bearing = wrap(first + 2 * PI * i / headings);
    let worst = 0, last = NaN;
    for (let s = -span; s <= span && worst < (best?.worst ?? slope); s += probeM) {
      const p = travel(site, bearing, s, radius), y = terrain.sample(p);
      if (terrain.builtOver(p, townM) || avoid.some(a => rangeTo(a, p, radius).distance < townM)) worst = Infinity;
      else if (!Number.isNaN(last)) worst = max(worst, abs(y - last) / probeM);
      last = y;
    }
    if (worst < (best?.worst ?? slope)) best = {bearing, worst};
  }
  return best?.bearing;
}
/** The columns of one date whose route passes within reach of a place. */
export function herdsNear(w: ExoWorld, o: Occurrence, p: ExoPoint, terrain: Terrain): Herd[] {
  const {cellM, chance, count, senseM} = migration, {radius} = terrain, seed = seedFor(w, 'herds/' + o.n), centre = mul(surfaceFrame(p).up, radius);
  const at = [centre.x, centre.y, centre.z].map(v => floor(v / cellM)), out: Herd[] = [];
  let homes: ExoPoint[] | undefined;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
    const [x, y, z] = [at[0] + i, at[1] + j, at[2] + k], h = (m: number) => spatialHash(x * 13 + m, y, z, seed + m * 37);
    if (h(0) >= chance) continue;
    const q = {x: (x + h(1)) * cellM, y: (y + h(2)) * cellM, z: (z + h(3)) * cellM};
    if (abs(hypot(q.x, q.y, q.z) - radius) >= cellM / 2) continue;
    const site = surfacePoint(q);
    if (rangeTo(p, site, radius).distance > senseM + span) continue;
    homes ??= hamletsNear(w, p, senseM + span * 2, terrain).map(v => v.site);
    const own = floor(h(4) * 1e6), bearing = pass(site, own, terrain, homes);
    if (bearing === undefined) continue;
    out.push({id: o.id + '/' + [x, y, z].join(','), site, bearing, start: o.start, end: o.end, seed: own, count: count[0] + floor(h(5) * (count[1] - count[0] + .999))});
  }
  return out;
}
/** Place of each animal in the column: the leader alone in front, the young held in the middle. */
export function walkerPlace(h: Pick<Herd, 'seed'>, i: number) {
  const r = (n: number) => spatialHash(i, n, 11, h.seed) - .5, lane = i ? i % 3 - 1 : 0, young = i > 3 && i % migration.youngEvery === 4;
  return {back: i ? migration.stepM * (i + 1 + r(1) * 1.3) : 0, aside: young ? r(2) * .8 : migration.laneM * lane + r(2) * 1.7, young, seed: r(3) + .5};
}

// ---- The hunter's own part ----

export const EVENT_KEY = 'spee.exo.events';
export type EventRegister = {version: 1; taken: string[]; followed: string[]};
export const newEventRegister = (): EventRegister => ({version: 1, taken: [], followed: []});
const keyed = (v: unknown, kind: EventKind, most: number): v is string[] => Array.isArray(v) && v.length <= most && new Set(v).size === v.length &&
  v.every(id => {
    if (typeof id !== 'string' || id.length > 160) return false;
    const [system, body, what, n, cell, ...rest] = id.split('/');
    return !rest.length && what === kind && /^\d+$/.test(n ?? '') && (kind === 'meteors' ? /^-?\d+(,-?\d+){2},\d+$/ : /^-?\d+(,-?\d+){2}$/).test(cell ?? '') && !!exoHuntBody({system, body});
  });
/** Strict: anything else is kept as it is and never replaced. */
export function readEventRegister(raw: string | null): EventRegister | null {
  if (raw === null) return newEventRegister();
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && Object.keys(v).length === 3 && v.version === 1 && keyed(v.taken, 'meteors', data.register.taken) && keyed(v.followed, 'migration', data.register.followed) ? v : null;
  } catch { return null; }
}
/** Adds an identity once. The oldest leave: their craters have long gone cold. */
export function note(r: EventRegister, what: 'taken' | 'followed', id: string): EventRegister {
  return r[what].includes(id) ? r : {...r, [what]: [...r[what], id].slice(-data.register[what])};
}
