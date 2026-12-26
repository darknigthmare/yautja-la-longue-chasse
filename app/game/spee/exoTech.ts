import tuning from './data/exoTech.json';
import type {ExoSpecies} from './exoBestiary';
import {rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';

/** The devices of the wrist computer. They belong to a walk: boarding the shuttle refills them, and
 * nothing of them is saved. */
export const techTuning = tuning;
export type TechKind = keyof typeof tuning.devices;
/** The second page: pieces of the hunt rather than machines. */
export type RelicKind = 'snare' | 'noose' | 'shard' | 'sampler' | 'beacon' | 'mimic' | 'keel' | 'pearl' | 'flayer' | 'shrine';
type ExoNicheOf = ExoSpecies['niche'];
export const PAGE = 10;
export const TECHS = tuning.order as TechKind[];
export const techOf = (kind: TechKind): {name: string; short: string; note: string; source: string; charge: number; carry?: number} => tuning.devices[kind];
export type PlantedKind = 'mine' | 'laser' | 'shock' | 'sift' | 'destruct' | 'noose' | 'beacon' | 'shrine';
/** Something of the gauntlet that stands on the ground. `next`: when a body can be touched again. */
export type Planted = ExoPoint & {kind: PlantedKind; from: number; next: Record<string, number>};
export type FieldKind = 'pod'|'mist'|'cuffs'|'jammer'|'kit'|'ember'|'relay';
export type ScoutOrder = 'forward'|'follow'|'watch';
export type FieldDevice = ExoPoint & {from:number;until:number;id?:string;energy?:number};
export type Falcon = ExoPoint & {order?:ScoutOrder;goal?:ExoPoint;from: number; until: number; marks: Record<string, number>};
export type Line = {to: ExoPoint; /** Metres over the ground at that end. */ rise: number; prey: string | null; from: number; until: number};
export type TechState = {
  field: Partial<Record<FieldKind,FieldDevice>>;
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
  /** A body in the red chains, and one lifted by the wire. */
  bound: {id: string; from: number; until: number; next: number} | null;
  hung: {id: string; at: ExoPoint; from: number; until: number} | null;
  /** The species that the sample made plain to the mask. */
  trail: {niche: ExoNicheOf; until: number; marks: Record<string, number>} | null;
  dart: {to: ExoPoint; /** Metres over the feet of the hunter. */ rise: number; prey: string | null; from: number; until: number} | null;
  /** Last shot of the altar. */
  ray: {to: string; tick: number} | null;
  /** Veil of the sphere, voice at rest, flaying tool in hand. */
  veilUntil: number; voiceAt: number; flay: boolean;
  /** Last device used, for the hand that shows it. */
  shown: {kind: TechKind; tick: number} | null;
};
export type TechRefusal = 'tech' | 'young' | 'crowd' | 'ship' | 'anchor' | 'falcon' | 'spoils' | 'bracelet' | 'full' | 'sample' | 'voice' | 'healthy' | 'stamina' | 'target';
export const newTech = (): TechState => ({field:{}, out: [], used: {}, falcon: null, falconAt: 0, shield: null, line: null, map: false, lost: false, nextUse: 0, cleanUntil: 0, melted: [],
  bound: null, hung: null, trail: null, dart: null, ray: null, veilUntil: 0, voiceAt: 0, flay: false, shown: null});
export const cloneTech = (t: TechState): TechState => ({
  ...t, field:{...t.field}, used: {...t.used}, out: t.out.map(p => ({...p, next: {...p.next}})), melted: [...t.melted], falcon: t.falcon && {...t.falcon, marks: {...t.falcon.marks}},
  bound: t.bound && {...t.bound}, trail: t.trail && {...t.trail, marks: {...t.trail.marks}},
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
  return {out, turn, radius: (f.order==='watch'?5:orbitM) * out, high: 1.6 + (highM - 1.6) * out};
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
  const near = plantedNear(t, eye, radius), flag = t.out.filter(p => p.kind === 'beacon').map(p => rangeTo(eye, p, radius)).sort((a, b) => a.distance - b.distance)[0], bomb = t.out.find(p => p.kind === 'destruct'), to = bomb && rangeTo(eye, bomb, radius);
  return {
    scout:t.falcon?.order, marks:Object.keys(t.falcon?.marks??{}).length,
    field:Object.entries(t.field).map(([key,p])=>({name:techOf(key as FieldKind).short,kind:key,
      seconds:Math.max(0,(p.until-tick)/hz),energy:p.energy,distance:rangeTo(eye,p,radius).distance})),
    lost: t.lost, shield: t.shield !== null, map: t.map, falcon: t.falcon ? Math.max(0, (t.falcon.until - tick) / hz) : null,
    clean: Math.max(0, (t.cleanUntil - tick) / hz), near: near?.kind ?? null, sifting: t.out.some(p => p.kind === 'sift'),
    pearl: Math.max(0, (t.veilUntil - tick) / hz), trail: t.trail && {niche: t.trail.niche, seconds: Math.max(0, (t.trail.until - tick) / hz), count: Object.keys(t.trail.marks).length},
    bound: !!t.bound, hung: !!t.hung, flay: t.flay, shrine: t.out.some(p => p.kind === 'shrine'), beacon: flag ? {distance: flag.distance, turn: wrap(flag.bearing - eye.heading)} : null,
    bomb: to ? {seconds: countdown(t, tick, hz)!, distance: to.distance, turn: wrap(to.bearing - eye.heading), safe: to.distance > tuning.destruct.reachM} : null,
    devices: TECHS.map(kind => {
      const d = techOf(kind), left = techLeft(t, kind);
      const order=kind==='forward'||kind==='follow'||kind==='watch';
      const on = order?t.falcon?.order===kind:kind==='cuffs'||kind==='ember'||kind==='jammer'||kind==='relay'?!!t.field[kind]:kind === 'shield' ? t.shield !== null : kind === 'map' ? t.map : kind === 'drone' ? !!t.falcon : kind === 'sift' ? t.out.some(p => p.kind === 'sift') : kind === 'destruct' ? !!bomb : kind === 'shrine' ? t.out.some(p => p.kind === 'shrine') : kind === 'pearl' ? tick < t.veilUntil : kind === 'flayer' ? t.flay : kind === 'sampler' ? !!t.trail : near?.kind === kind;
      return {kind, ...d, left, on, ready: !t.lost && (!order||!!t.falcon) && (on || left !== 0 && charge >= d.charge && (kind !== 'drone' || tick >= t.falconAt) && (kind !== 'mimic' || tick >= t.voiceAt))};
    }),
  };
}
export type TechReadout = ReturnType<typeof readTech>;
