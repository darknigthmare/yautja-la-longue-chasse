import tuning from './data/exoTech.json';
import {rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';

/** The devices of the wrist computer. They belong to a walk: boarding the shuttle refills them, and
 * nothing of them is saved. */
export const techTuning = tuning;
export type TechKind = keyof typeof tuning.devices;
export const TECHS = tuning.order as TechKind[];
export const techOf = (kind: TechKind): {name: string; short: string; note: string; source: string; charge: number; carry?: number} => tuning.devices[kind];
export type PlantedKind = 'mine' | 'laser' | 'shock' | 'sift' | 'destruct';
/** Something of the gauntlet that stands on the ground. `next`: when a body can be touched again. */
export type Planted = ExoPoint & {kind: PlantedKind; from: number; next: Record<string, number>};
export type Falcon = ExoPoint & {from: number; until: number; marks: Record<string, number>};
export type Line = {to: ExoPoint; /** Metres over the ground at that end. */ rise: number; prey: string | null; from: number; until: number};
export type TechState = {
  out: Planted[];
  /** Thrown or poured since the hunter set foot here. */
  used: Partial<Record<TechKind, number>>;
  falcon: Falcon | null; falconAt: number;
  /** Tick at which the shield opened. */
  shield: number | null;
  line: Line | null;
  map: boolean;
  /** The bracelet blew up: another one waits in the shuttle. */
  lost: boolean;
  nextUse: number;
  /** No scent until this tick, and where bodies were dissolved. */
  cleanUntil: number; melted: (ExoPoint & {tick: number})[];
};
export type TechRefusal = 'tech' | 'young' | 'crowd' | 'ship' | 'anchor' | 'falcon' | 'spoils' | 'bracelet' | 'full';
export const newTech = (): TechState => ({out: [], used: {}, falcon: null, falconAt: 0, shield: null, line: null, map: false, lost: false, nextUse: 0, cleanUntil: 0, melted: []});
export const cloneTech = (t: TechState): TechState => ({
  ...t, used: {...t.used}, out: t.out.map(p => ({...p, next: {...p.next}})), melted: [...t.melted], falcon: t.falcon && {...t.falcon, marks: {...t.falcon.marks}},
});
export const techLeft = (t: TechState, kind: TechKind) => { const {carry} = techOf(kind); return carry === undefined ? undefined : carry - (t.used[kind] ?? 0); };
export const plantedReady = (p: Planted, tick: number) => tick >= p.from + (p.kind === 'sift' ? tuning.sift.warmTicks : p.kind === 'destruct' ? 0 : tuning[p.kind].armTicks);
/** The device of this kind that the hunter can bend down to. */
export function plantedNear(t: TechState, at: ExoPoint, radius: number, kind?: TechKind) {
  let best: Planted | undefined, least = tuning.pickM;
  for (const p of t.out) {
    if (kind && p.kind !== kind) continue;
    const {distance} = rangeTo(at, p, radius);
    if (distance <= least) { best = p; least = distance; }
  }
  return best;
}
/** Seconds before the bracelet blows, or null. */
export const countdown = (t: TechState, tick: number, hz: number) => { const p = t.out.find(o => o.kind === 'destruct'); return p ? Math.max(0, (p.from + tuning.destruct.countTicks - tick) / hz) : null; };

/** Where the falcon flies: it climbs from the shoulder, then circles over a point ahead of the hunter. */
export function falconPath(f: Falcon, tick: number) {
  const {riseTicks, orbitM, highM, turnTicks} = tuning.drone, age = Math.max(0, tick - f.from), home = Math.min(1, Math.max(0, (f.until - tick) / riseTicks));
  const k = Math.min(1, age / riseTicks, home), out = k * k * (3 - 2 * k), turn = age / turnTicks * Math.PI * 2;
  return {out, turn, radius: orbitM * out, high: 1.6 + (highM - 1.6) * out};
}

/** Where the gaze meets rock within the length of the line. A rim just above the point is preferred: the
 * hunter wants to stand on it, not to hang under it. Null in the open sky. */
export function anchorOf(terrain: ExoTerrain, at: ExoPoint & {heading: number; pitch: number; floor: number}, eyeM: number): {to: ExoPoint; rise: number; distance: number; height: number} | null {
  const {rangeM, leastM, lipM} = tuning.hook, cos = Math.cos(at.pitch), sin = Math.sin(at.pitch);
  const from = at.floor + eyeM;
  for (let d = .5; d <= rangeM; d += .5) {
    const p = travel(at, at.heading, d * cos, terrain.radius), ground = terrain.footing(p), y = from + d * sin;
    if (ground < y) continue;
    if (d < leastM) return null;
    for (let more = .4; more <= 3.2; more += .4) {
      const q = travel(at, at.heading, d * cos + more, terrain.radius), top = terrain.footing(q), next = terrain.footing(travel(at, at.heading, d * cos + more + .6, terrain.radius));
      if (top - y > lipM) break;
      if (Math.abs(next - top) < .5 && top >= y - .4) return {to: {lat: q.lat, lon: q.lon}, rise: 0, distance: d, height: top};
    }
    return {to: {lat: p.lat, lon: p.lon}, rise: Math.max(0, y - ground), distance: d, height: Math.min(ground, y)};
  }
  return null;
}

/** What the gauntlet shows on the mask. */
export function readTech(t: TechState, tick: number, hz: number, eye: ExoPoint & {heading: number}, radius: number, charge: number) {
  const near = plantedNear(t, eye, radius), bomb = t.out.find(p => p.kind === 'destruct'), to = bomb && rangeTo(eye, bomb, radius);
  return {
    lost: t.lost, shield: t.shield !== null, map: t.map, falcon: t.falcon ? Math.max(0, (t.falcon.until - tick) / hz) : null,
    clean: Math.max(0, (t.cleanUntil - tick) / hz), near: near?.kind ?? null, sifting: t.out.some(p => p.kind === 'sift'),
    bomb: to ? {seconds: countdown(t, tick, hz)!, distance: to.distance, turn: wrap(to.bearing - eye.heading), safe: to.distance > tuning.destruct.reachM} : null,
    devices: TECHS.map(kind => {
      const d = techOf(kind), left = techLeft(t, kind);
      const on = kind === 'shield' ? t.shield !== null : kind === 'map' ? t.map : kind === 'drone' ? !!t.falcon : kind === 'sift' ? t.out.some(p => p.kind === 'sift') : kind === 'destruct' ? !!bomb : near?.kind === kind;
      return {kind, ...d, left, on, ready: !t.lost && (on || left !== 0 && charge >= d.charge && (kind !== 'drone' || tick >= t.falconAt))};
    }),
  };
}
export type TechReadout = ReturnType<typeof readTech>;
