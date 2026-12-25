import data from './data/exoSecond.json';
import tuning from './data/exoHuntTuning.json';
import type {ArmsKit, ArmSlot} from './exoArsenal';
import {flightTuning, stockLeft, type Launcher} from './exoLaunchers';
import type {ExoHunt, ExoHuntEvent, HandCue} from './exoHunt';

/** Taking a weapon out, putting it away, what the hands do with it when nothing happens, and the
 * care it needs after a shot. Follows the rules, never changes them, never saved. */
export const handling = data.handling;
export type HandSlot = Exclude<ArmSlot, 'wrist'>;
const slots: readonly HandSlot[] = ['main', 'caster', 'ranged'];
/** Where a hand goes to fetch it. */
export type Rest = 'back' | 'hip' | 'cross' | 'belt' | 'thigh';
export type Care = 'quiver' | 'breech' | 'cartridge' | 'cock';

/** Everything but what lives on a shoulder, a helmet or a forearm. */
export const handheld = (kit: ArmsKit, slot: HandSlot) => slot === 'main' ? !kit.main.arm : (w => w.mount === 'hand' || w.mount === 'hip' || w.mount === 'thigh' || w.mount === 'belt' || w.mount === 'back' || w.shot === 'star')(kit[slot]);
export function restOf(kit: ArmsKit, slot: HandSlot): Rest {
  if (slot === 'main') return kit.main.style === 'lash' || kit.main.style === 'stab' ? 'hip' : 'back';
  const {mount} = kit[slot];
  return mount === 'back' || mount === 'belt' || mount === 'thigh' ? mount : slot === 'caster' ? 'cross' : 'hip';
}
/** What the other hand does once the shot has left. A thrown weapon asks for nothing. */
export function careOf(w: Launcher): Care | undefined {
  if (w.shot === 'arrow') return 'quiver';
  if (w.shot === 'spear') return w.mount === 'wrist' ? undefined : 'breech';
  if (w.shot === 'net') return w.id === 'net-ball' || w.mount === 'wrist' ? undefined : 'cartridge';
  return w.mount === 'hand' ? 'cock' : undefined;
}

export type HandlingInput = {now: number; hunt: ExoHunt; kit: ArmsKit; events: readonly ExoHuntEvent[]; moving: boolean; /** Someone is after the hunter, or the hands are taken elsewhere. */ alert: boolean};
/** `out`: 0 at rest, 1 in guard. Past `swap` the weapon is in the fist. */
export class HandlingState {
  out: Record<HandSlot, number> = {main: 0, caster: 0, ranged: 0};
  /** The one that stays in the hand until it is put away. */
  kept: HandSlot | null = null;
  /** The gesture of a quiet moment: which one, and how far, 0 to 1. `slot` null: the wrist blades. */
  idle: {slot: HandSlot | null; turn: number; k: number} | null = null;
  /** Reloading: how far, 0 to 1. */
  care: {slot: 'caster' | 'ranged'; kind: Care; k: number} | null = null;
  /** A disc just came home, 1 to 0. */
  caught = 0;
  private wanted: Record<HandSlot, boolean> = {main: false, caster: false, ranged: false};
  private until: Record<HandSlot, number> = {main: 0, caster: 0, ranged: 0};
  private calm = 0;
  private turn = 0;
  private cared = -1;

  reset() {
    this.out = {main: 0, caster: 0, ranged: 0}; this.wanted = {main: false, caster: false, ranged: false}; this.until = {main: 0, caster: 0, ranged: 0};
    this.kept = this.idle = this.care = null; this.caught = this.calm = 0; this.cared = -1;
  }
  /** Everything goes back to its place. */
  free() { this.kept = this.idle = null; this.calm = 0; this.until = {main: 0, caster: 0, ranged: 0}; }
  /** Nothing, the main weapon, what is thrown, then a pistol: whatever a hand can hold. */
  cycle(kit: ArmsKit) {
    const order = [null, ...(['main', 'ranged', 'caster'] as const).filter(s => handheld(kit, s))];
    this.kept = order[(order.indexOf(this.kept) + 1) % order.length]; this.calm = 0; this.idle = null;
    if (!this.kept) this.free();
    return this.kept;
  }
  /** The one in the fist right now. */
  get hand(): HandSlot | null { return slots.find(s => this.out[s] > handling.swap) ?? null; }

  step(dt: number, {now, hunt, kit, events, moving, alert}: HandlingInput): HandCue[] {
    const cues: HandCue[] = [], swing = hunt.blade?.arm, hz = tuning.clock.hz;
    if (this.kept && !handheld(kit, this.kept)) this.kept = null;
    const mine = swing === 'lance' || swing === 'second' ? 'main' : swing === 'caster' || swing === 'ranged' ? swing : hunt.swell?.slot;
    // Wrist blades, guard, knife or needle: both hands are wanted elsewhere.
    const taken = swing === 'blade' || swing === 'heavy' || !!hunt.guard || !!hunt.taking || !!hunt.healUntil;
    if (mine) this.until[mine] = now + (mine === 'main' ? handling.keptTicks : flightTuning.drawnTicks);
    for (const e of events) {
      if (e.type === 'caught' && kit.ranged.id === e.by) { this.caught = 1; this.out.ranged = 1; this.until.ranged = now + 40; }
      if ((e.type === 'plasma' || e.type === 'launch') && e.by) { const slot = e.type === 'plasma' ? 'caster' : 'ranged'; this.until[slot] = now + flightTuning.drawnTicks; if (slot !== mine) this.until.main = Math.min(this.until.main, now); }
    }
    this.caught = Math.max(0, this.caught - dt / handling.catchS);
    const want = taken ? null : mine ?? (['ranged', 'caster'] as const).find(s => now < this.until[s]) ?? (now < this.until.main ? 'main' : this.kept);
    for (const slot of slots) {
      const on = slot === want && handheld(kit, slot) && !(slot === 'main' && hunt.spear);
      if (on !== this.wanted[slot]) { this.wanted[slot] = on; if (on || this.out[slot] > handling.swap) cues.push({type: 'hands', state: on ? 'draw' : 'stow', slot, tick: now}); }
      // One hand: what is in it goes back first, unless a blow is already on its way.
      const waits = on && !mine && slots.some(s => s !== slot && this.out[s] > handling.swap), fired = slot !== 'main' && !!hunt.fired && hunt.fired.slot === slot && now - hunt.fired.tick < 12;
      const pace = fired ? 60 : on ? waits ? 0 : (mine === slot ? handling.rush : 1) / handling.drawS : -(taken || mine ? handling.rush : 1) / handling.stowS;
      this.out[slot] = slot === 'main' && hunt.spear ? 0 : Math.min(1, Math.max(0, this.out[slot] + pace * dt));
    }
    this.tend(now, hz, hunt, kit, cues, taken);
    // A long quiet, then a gesture, then quiet again.
    const still = !alert && !moving && !mine && !taken && !this.care && !this.caught && !slots.some(s => this.out[s] > 0 && this.out[s] < 1);
    this.calm = still ? this.calm + dt : 0;
    const {calmS, gestureS, restS} = handling, since = this.calm - calmS, round = gestureS + restS;
    if (since < 0) this.idle = null;
    else { const at = since % round; this.idle = at < gestureS ? {slot: this.hand, turn: (this.turn + Math.floor(since / round)) % 2, k: at / gestureS} : null; }
    if (!still && since > 0) this.turn++;
    return cues;
  }
  private tend(now: number, hz: number, hunt: ExoHunt, kit: ArmsKit, cues: HandCue[], taken: boolean) {
    const f = hunt.fired, w = f?.id && kit[f.slot].id === f.id ? kit[f.slot] : undefined, kind = w && careOf(w);
    this.care = null;
    if (!f || !kind || taken || hunt.volley || hunt.swell || hunt.blade || !(stockLeft(hunt.stock, w!) > 0)) return;
    const k = ((now - f.tick) / hz - handling.reloadAt) / handling.reloadS;
    if (k <= 0 || k >= 1) return;
    this.care = {slot: f.slot, kind, k};
    if (this.cared !== f.tick) { this.cared = f.tick; cues.push({type: 'hands', state: 'care', slot: f.slot, tick: now}); }
  }
}
