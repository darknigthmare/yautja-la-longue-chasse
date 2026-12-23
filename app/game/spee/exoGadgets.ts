import tuning from './data/exoGadgets.json';
import {exoResidentId} from './exoTrophies';
import {exoNiche, exoSpecies, sameExoWorld, type ExoWorld} from './exoBestiary';
import {MATURITY} from './biosphere';
import {rangeTo, wrap, type ExoPoint} from './exoTerrain';
import type {SpaceLog} from './space';

export const gadgetTuning = tuning;
export type GadgetKind = 'trap' | 'sensor';
/** A device thrown on the ground. It belongs to this walk: nothing of it is saved. */
export type Gadget = ExoPoint & {
  kind: GadgetKind; from: number;
  /** Trap: the beast it holds, then `spent` until it is taken back. */
  held: string | null; spent: boolean;
  /** Sensor: animals that moved in its field, and until when they stay marked. */
  marks: Record<string, number>;
};
type Marked = {marks: Record<string, number>};
/** What the mask shows of a marked animal. */
export type GadgetMark = ExoPoint & {id: string; name: string; hunter: boolean};

export const cloneGadgets = (all: readonly Gadget[]): Gadget[] => all.map(g => ({...g, marks: {...g.marks}}));
export const gadgetsLeft = (all: readonly Gadget[], kind: GadgetKind) => tuning[kind].carry - all.filter(g => g.kind === kind).length;
export const gadgetReady = (g: Gadget, tick: number) => tick >= g.from + tuning[g.kind].armTicks;
/** The one at the hunter's feet, nearest first. A trap that holds a beast stays where it is. */
export function gadgetNear(all: readonly Gadget[], at: ExoPoint, radius: number, kind?: GadgetKind) {
  let best: Gadget | undefined, least = tuning.pickM;
  for (const g of all) {
    const {distance} = rangeTo(at, g, radius);
    if (!g.held && (!kind || g.kind === kind) && distance <= least) { best = g; least = distance; }
  }
  return best;
}
/** Looking down shortens the throw: the device lands where the eye rests. */
export const gadgetThrow = (farM: number, pitch: number, eyeM: number) =>
  Math.max(tuning.leastM, Math.min(farM, pitch < -.03 ? eyeM / Math.tan(-pitch) : Infinity));

/** Grown animals of this world that move within a field. The ones that lie still are not seen. */
export function sweepField(log: Pick<SpaceLog, 'biosphere'>, world: ExoWorld, g: ExoPoint & Marked, radius: number, tick: number,
  {reachM: reach, markTicks, still}: {reachM: number; markTicks: number; /** Seen from above, even what lies down is found. */ still?: boolean} = tuning.sensor) {
  const fresh: {id: string; hunter: boolean}[] = [];
  const near = reach / radius * 180 / Math.PI;
  for (const h of log.biosphere?.regions ?? []) {
    if (!sameExoWorld(h, world)) continue;
    for (const a of h.animals) {
      if (!(a.energy > 0) || !(a.age >= MATURITY) || !still && a.activity === 'rest' || Math.abs(a.lat - g.lat) > near || rangeTo(g, a, radius).distance > reach) continue;
      const id = exoResidentId(h, a.seed);
      if (!(g.marks[id] > tick)) fresh.push({id, hunter: a.hunter});
      g.marks[id] = tick + markTicks;
    }
  }
  return fresh;
}
/** Every animal still marked, where it stands now. */
export function gadgetMarks(all: readonly Marked[], log: Pick<SpaceLog, 'biosphere'>, world: ExoWorld, tick: number): GadgetMark[] {
  const live = new Set(all.flatMap(g => Object.keys(g.marks).filter(id => g.marks[id] > tick)));
  if (!live.size) return [];
  return (log.biosphere?.regions ?? []).filter(h => sameExoWorld(h, world)).flatMap(h => h.animals.flatMap(a => {
    const id = exoResidentId(h, a.seed);
    return live.has(id) ? [{id, lat: a.lat, lon: a.lon, hunter: a.hunter, name: exoSpecies(world, exoNiche(world, a))?.name ?? ''}] : [];
  }));
}
/** What the gauntlet lists: the closest mark, then how many more. */
export function readGadgets(all: readonly Gadget[], log: Pick<SpaceLog, 'biosphere'>, world: ExoWorld, eye: ExoPoint & {heading: number}, radius: number, tick: number, sky?: Marked | null, trail?: Marked | null) {
  const marks = gadgetMarks([...all, ...sky ? [sky] : [], ...trail ? [trail] : []], log, world, tick).map(m => ({...m, ...rangeTo(eye, m, radius)})).sort((a, b) => a.distance - b.distance);
  const holding = all.find(g => g.held), near = gadgetNear(all, eye, radius), at = holding && rangeTo(eye, holding, radius);
  return {
    traps: gadgetsLeft(all, 'trap'), sensors: gadgetsLeft(all, 'sensor'), out: all.length, near: near?.kind ?? null, count: marks.length,
    mark: marks[0] ? {by: sky && sky.marks[marks[0].id] > tick ? 'Faucon' : trail && trail.marks[marks[0].id] > tick ? 'Piste' : 'Capteur', name: marks[0].name, hunter: marks[0].hunter, distance: marks[0].distance, turn: wrap(marks[0].bearing - eye.heading)} : null,
    holding: at ? {distance: at.distance, turn: wrap(at.bearing - eye.heading)} : null,
  };
}
