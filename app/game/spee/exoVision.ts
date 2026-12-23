import tuning from './data/exoVisionTuning.json';

/** What the mask shows on a distant world. Every channel stops at the first obstacle. */
export type ExoVision = 'bare' | 'heat' | 'trace' | 'relief' | 'current' | 'living';
export type Lens = typeof tuning.heat;
const order = tuning.order as ExoVision[];

export function nextVision(v: ExoVision): ExoVision { return order[(order.indexOf(v) + 1) % order.length]; }
export function lensOf(v: ExoVision): Lens | undefined { return v === 'bare' ? undefined : tuning[v]; }
export const visionName = (v: ExoVision) => lensOf(v)?.label ?? 'Vision nue';

/** The lenses that show bodies in a colour of their own, whatever the light does. */
export const readsBodies = (v: ExoVision) => v === 'heat' || v === 'current' || v === 'living';
/** What a body shows through the lens of the living: anger is hot, fear is cold, and whoever must be spared is pale. */
export function livingTone(mode: string | undefined, spared: boolean) {
  const {tones} = tuning;
  return Number.parseInt((spared ? tones.spared : mode === 'flee' || mode === 'held' ? tones.fear : mode && mode !== 'lost' ? tones.anger : tones.calm).slice(1), 16);
}

/** Share of a body's heat that the mask still separates from its background, 0 to 1.
 * Rain cools a coat down to the temperature of the ground. */
export function heatContrast(deltaK: number, fall: number) {
  const {fullK, least, rain} = tuning.contrast;
  const raw = Math.min(1, Math.abs(deltaK) / fullK) * (1 - rain * Math.min(1, Math.max(0, fall)));
  return least + (1 - least) * raw;
}

/** 0 on a cold ground, 1 where the soil burns hotter than the animals. */
export function groundWarmth(contrastK: number) {
  return Math.min(1, Math.max(0, -contrastK / tuning.warmGroundK));
}

/** The channel that serves best against a species, for the register. */
export function adviseVision(deltaK: number): ExoVision {
  return Math.abs(deltaK) < tuning.contrast.weakK ? 'trace' : 'heat';
}

/** A footprint from 1 (fresh) to 0 (gone). Wet ground washes it away sooner. */
export function printLeft(ageTicks: number, wet: number, keep = 1) {
  const {fadeTicks, wash} = tuning.prints;
  return Math.max(0, 1 - ageTicks / (fadeTicks * keep * (1 - wash * Math.min(1, Math.max(0, wet)))));
}

export type Print = {lat: number; lon: number; heading: number; tick: number; hunter: boolean; id?: string};
type Walker = {lat: number; lon: number; heading: number; hunter: boolean};

/** Remembers where the animals around the hunter have really walked. Never invents a
 * passage from before the hunter's arrival, never saved. */
export class PrintBook {
  readonly prints: Print[] = [];
  private readonly last = new Map<string, {lat: number; lon: number}>();
  private due = 0;

  get waiting() { return this.due; }
  /** Longer memory of a better lens. */
  keep = 1;
  /** `range` measures metres between two points of the world. */
  note(tick: number, viewer: {lat: number; lon: number}, walkers: Iterable<readonly [string, Walker]>,
    range: (a: {lat: number; lon: number}, b: {lat: number; lon: number}) => number) {
    const t = tuning.prints;
    if (tick < this.due) return;
    this.due = tick + t.everyTicks;
    const near = new Set<string>();
    for (const [id, w] of walkers) {
      if (range(viewer, w) > t.range) continue;
      near.add(id);
      const before = this.last.get(id);
      if (before && range(before, w) < t.strideM) continue;
      this.last.set(id, {lat: w.lat, lon: w.lon});
      // The first sighting is a position, not yet a step.
      if (before) this.prints.push({lat: w.lat, lon: w.lon, heading: w.heading, tick, hunter: w.hunter, id});
    }
    for (const id of this.last.keys()) if (!near.has(id)) this.last.delete(id);
    if (this.prints.length > t.limit) this.prints.splice(0, this.prints.length - t.limit);
    while (this.prints.length && tick - this.prints[0].tick > t.fadeTicks * this.keep) this.prints.shift();
  }
  clear() { this.prints.length = 0; this.last.clear(); this.due = 0; }
}
