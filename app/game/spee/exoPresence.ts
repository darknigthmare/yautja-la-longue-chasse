import data from './data/exoPresence.json';

/** What a hunter shows of themselves: a posture held a moment, a face without its mask. Rules only. */
export type PostureId = 'roar' | 'raise' | 'blades' | 'tilt' | 'laugh' | 'salute' | 'perch';
export type Posture = {id: PostureId; name: string; text: string; /** 0: held until the first step. */ seconds: number; /** How far it is heard. */ heardM: number; /** How far a worthy beast takes it as a challenge. */ dareM: number; /** It gives the hunter away. */ shows: boolean; source: string};
export const presenceTuning = data;
export const POSTURES = data.postures as readonly Posture[];
export type PresenceSignal = {id: PostureId; /** Heard from afar, in metres. */ noise: number; dare: number; shows: boolean};
import {isOnline,maskGesture,type MaskKit} from './visor';
/** Postures end with the outing. The shell follows its owner across worlds. */
export class PresenceSession {
  private index = 0; private t = -1; private spoken = false; private off = 0; private bare = false;
  kit?:MaskKit;
  get chosen() { return POSTURES[this.index]; }
  get posture() { return this.t < 0 ? undefined : {id: this.chosen.id, t: this.t}; }
  /** 0 on the face, 1 at the belt. */
  get mask() { return this.kit?maskGesture(this.kit).off:this.off; }
  get leaving() { return this.kit?maskGesture(this.kit).leaving:this.bare; }
  /** The mask no longer serves. */
  get faceless() { return this.kit?!isOnline(this.kit):this.bare || this.off > .5; }
  next() { this.t = -1; this.index = (this.index + 1) % POSTURES.length; return this.chosen; }
  strike() { this.t = this.t < 0 ? 0 : -1; this.spoken = false; return this.t === 0; }
  toggleMask() { this.t = -1; this.bare = !this.bare; return this.bare; }
  /** `broken`: a step, a blow, anything that asks for the body. */
  step(dt: number, now: {broken: boolean; onFoot: boolean}): PresenceSignal | null {
    if (!now.onFoot) { this.reset(); return null; }
    const pace = dt / data.maskSeconds; this.off = this.bare ? Math.min(1, this.off + pace) : Math.max(0, this.off - pace);
    if (this.t < 0) return null;
    if (now.broken) { this.t = -1; return null; }
    const p = this.chosen; this.t += dt;
    if (p.seconds && this.t >= p.seconds) { this.t = -1; return null; }
    if (this.spoken || this.t < .7) return null;
    this.spoken = true; const voice = this.faceless ? data.bareVoice : 1; return p.heardM || p.dareM ? {id: p.id, noise: p.heardM * voice, dare: p.dareM * voice, shows: p.shows} : null;
  }
  reset() { this.t = -1; this.off = 0; this.bare = false; }
  readout() { return {name: this.chosen.name, text: this.chosen.text, held: this.t >= 0, bare: this.kit?this.faceless:this.bare}; }
}
