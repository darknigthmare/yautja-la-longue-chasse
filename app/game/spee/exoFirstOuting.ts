import data from './data/exoFirstOuting.json';
import type {ExoHunt, ExoHuntEvent} from './exoHunt';

/** The first outing of the campaign, walked on an open world: check the tool, read the beast before striking,
 * strike or withdraw, come back, say what happened. It gives nothing and takes nothing. */
export const OUTING_KEY = 'spee.exo.first-outing';
export type OutingPhase = 'tool' | 'read' | 'strike' | 'back' | 'report' | 'done';
export type OutingResult = keyof typeof data.reports;
export type Outing = {version: 1; phase: OutingPhase; /** Charges read to the end without a blow. */ read: number; hurt: number; result: OutingResult | null};
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const phases: OutingPhase[] = ['tool', 'read', 'strike', 'back', 'report', 'done'];
const whole = (v: unknown, most: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= most;

/** A hunter who already carries a trophy has nothing to learn here. */
export const newOuting = (seasoned = false): Outing => ({version: 1, phase: seasoned ? 'done' : 'tool', read: 0, hurt: 0, result: null});
/** Strict: an unknown content is kept and never overwritten. */
export function readOuting(raw: string): Outing | null {
  try {
    const v = JSON.parse(raw) as Outing, keys = ['version', 'phase', 'read', 'hurt', 'result'];
    if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).length !== keys.length || !keys.every(k => Object.hasOwn(v, k)) || v.version !== 1) return null;
    const told = v.result === null || Object.hasOwn(data.reports, v.result);
    return phases.includes(v.phase) && whole(v.read, data.readings) && whole(v.hurt, 9999) && told && (v.phase !== 'report' || v.result !== null) ? v : null;
  } catch { return null; }
}

export type OutingFacts = {onFoot: boolean; /** A weapon kept in hand, or used. */ armed: boolean; actors: ExoHunt['actors']; events: readonly ExoHuntEvent[]};

export class FirstOuting {
  state: Outing;
  private readonly locked: boolean;
  private failed = false;
  /** Beasts whose charge is being read, and those already struck during it. */
  /** The report was heard aboard: the next step outside turns the page. */
  private heard = false;
  private readonly watched = new Map<string, boolean>();
  constructor(private readonly store: Store | null, seasoned: boolean) {
    let raw: string | null = null; try { raw = store?.getItem(OUTING_KEY) ?? null; } catch { this.failed = true; }
    const read = raw === null ? newOuting(seasoned) : readOuting(raw);
    this.locked = !read; this.state = read ?? newOuting(true);
  }
  private set(next: Partial<Outing>) {
    this.state = {...this.state, ...next};
    if (this.locked) return;
    try { this.store?.setItem(OUTING_KEY, JSON.stringify(this.state)); this.failed = false; } catch { this.failed = true; }
  }
  /** The hunter knows the trade already. */
  skip() { if (this.state.phase !== 'done') this.set({phase: 'done'}); }
  step({onFoot, armed, actors, events}: OutingFacts) {
    const s = this.state;
    if (s.phase === 'done') return;
    if (s.phase === 'report') {
      // The next time a foot touches the ground, the page turns: over, or from the start.
      if (!onFoot) this.heard = true;
      else if (this.heard) { this.heard = false; this.set(s.result === 'won' ? {phase: 'done'} : {phase: 'tool', read: 0, hurt: 0, result: null}); }
      return;
    }
    if (!onFoot) {
      this.watched.clear();
      if (s.phase === 'back') this.set({phase: 'report'}); else if (s.phase !== 'tool') this.set({phase: 'report', result: 'withdrawn'});
      return;
    }
    const hits = events.filter(e => e.type === 'hurt').length;
    if (hits && s.phase !== 'tool') this.set({hurt: Math.min(9999, s.hurt + hits)});
    if (events.some(e => e.type === 'defeat') && s.phase !== 'back') { this.watched.clear(); this.set({phase: 'report', result: 'fallen'}); return; }
    if (events.some(e => e.type === 'trophy')) { this.watched.clear(); this.set({phase: 'back', result: 'won'}); return; }
    if (s.phase === 'tool') { if (armed) this.set({phase: 'read'}); return; }
    if (s.phase !== 'read') return;
    for (const e of events) if (e.type === 'wound' && this.watched.has(e.id)) this.watched.set(e.id, true);
    // A charge that a partner or a hound broke was not read to its end.
    else if (e.type === 'broken') this.watched.delete(e.id);
    let read = s.read;
    for (const [id, a] of Object.entries(actors)) {
      if (a.mode === 'tell' || a.mode === 'charge') { if (!this.watched.has(id)) this.watched.set(id, false); }
      else if (this.watched.has(id)) { if (a.mode === 'recover' && !this.watched.get(id)) read++; this.watched.delete(id); }
    }
    for (const id of this.watched.keys()) if (!actors[id]) this.watched.delete(id);
    if (read !== s.read) this.set({read: Math.min(read, data.readings), phase: read >= data.readings ? 'strike' : 'read'});
  }
  /** What the mask shows, or null when there is nothing to teach. */
  get readout() {
    const {phase, read, hurt, result} = this.state;
    if (phase === 'done') return null;
    if (phase === 'report') return {phase, who: 'Rapport', words: data.reports[result!], key: undefined, read, goal: data.readings, hurt, warning: this.failed};
    const v = data.voices[phase];
    return {phase, who: v.who, words: v.words, key: 'key' in v ? v.key : undefined, read, goal: data.readings, hurt, warning: this.failed};
  }
}
export type OutingReadout = NonNullable<FirstOuting['readout']>;
