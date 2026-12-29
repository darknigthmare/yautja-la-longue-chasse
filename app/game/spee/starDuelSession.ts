import {cross, dot, norm, sub} from './starCatalog';
import {
  DUEL_KEY, banishedAt, beaten, canChallenge, duelRank, duelTuning, exposed, foeShip, holds, intercept, newDuelRegister, readDuelRegister, startDuel, stepDuel, wonLaunchers,
  type Banished, type DuelCue, type DuelInput, type DuelRegister, type StarDuel,
} from './starDuel';
import {WHOLE, type ShipTrim} from './starDamage';
import type {StarFlight} from './starflight';
import type {Vec3} from './solar';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
/** Light of a past event, kept only while it can be seen. */
export type DuelFlash = {kind: 'hit' | 'hurt' | 'wreck'; at: Vec3; time: number};
export type DuelScene = {duel: StarDuel; time: number; flashes: readonly DuelFlash[]};
type Notice = {text: string; tone: 'good' | 'warn' | 'plain'; until: number};
const AFTER = 5;

/** The duel around one flight: who may be challenged, what is said, what is kept. */
export class StarDuelSession {
  register: DuelRegister;
  readonly locked: boolean;
  duel: StarDuel | null = null;
  private failed = false;
  private time = 0;
  private closed = 0;
  private flashes: DuelFlash[] = [];
  private cues: DuelCue[] = [];
  private notice?: Notice;

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(DUEL_KEY) ?? null; } catch { this.failed = true; }
    const known = readDuelRegister(raw);
    this.locked = !known;
    this.register = known ?? newDuelRegister();
  }
  /** Fallen on the ground: their ship has no one left to fly it. */
  gone: (w: {system: string; body: string}) => boolean = () => false;
  get optics(){return this.duel&&!this.duel.over?this.duel.zoom:1;}
  cycleOptics(){
    if(!this.duel||this.duel.over)return;
    const d=this.duel;d.zoom=d.zoom===1?3:d.zoom===3?6:1;
  }
  get active() { return !!this.duel && !this.duel.over; }
  get warning() {
    return this.locked ? 'Registre des duels illisible par cette version. Il est conservé tel quel.' : this.failed ? 'Duel non enregistré.' : '';
  }
  /** The banished hunter who waits near the body that the ship circles. */
  waiting(f: StarFlight): Banished | null {
    if (this.active || !canChallenge(f)) return null;
    const foe = banishedAt(f.systemId, f.anchor);
    return foe && !beaten(this.register, foe) && !this.gone(foe) ? foe : null;
  }
  private say(text: string, tone: Notice['tone'], seconds = 3) { this.notice = {text, tone, until: this.time + seconds}; }

  /** A line of another system of the ship, on the same instrument. */
  tell = (text: string, tone: Notice['tone']) => this.say(text, tone, 3.2);

  /** The clock between two duels: without it a line of the ship would never leave the instrument. */
  rest(dt: number) { this.time += dt; }

  challenge(f: StarFlight, trim: ShipTrim = WHOLE, hull = '') {
    const foe = this.waiting(f), duel = foe && startDuel(f, foe, wonLaunchers(this.register), trim, hull);
    if (!duel) return false;
    this.duel = duel; this.flashes = []; this.cues.push({type: 'tell'});
    f.warning = '';
    this.say(foe.name + ' relève le défi', 'plain');
    return true;
  }
  /** What happened in the last step. */
  turn: readonly DuelCue[] = [];
  /** Returns the salvage of a victory, once. */
  step(f: StarFlight, input: DuelInput, dt: number, jd: number) {
    this.time += dt; this.turn = [];
    const d = this.duel;
    if (!d) return null;
    if (d.over) {
      if (this.time > this.closed) { this.duel = null; this.flashes = []; }
      return null;
    }
    const cues = stepDuel(d, f, input, dt);
    let won = null;
    const had = wonLaunchers(this.register);
    for (const c of cues) switch (c.type) {
      case 'hit': case 'hurt': this.flashes.push({kind: c.type, at: c.at, time: this.time}); break;
      case 'held':
        if (c.who === 'foe') this.say(c.kind === 'net' ? 'Filet refermé · Frappez' : 'Harpon planté · Il traîne le câble', 'good', 2);
        else this.say(c.kind === 'net' ? 'Moteurs pris dans le filet' : 'Harponné · Frappez-le pour rompre le câble', 'warn', 2.6);
        break;
      case 'freed': this.say('Câble rompu', 'good', 2); break;
      case 'broken': this.say('Attaque rompue · Frappez', 'good', 2); break;
      case 'hot': this.say('Canon en surchauffe', 'warn', 2); break;
      case 'shield': this.say('Bouclier tombé', 'warn'); break;
      case 'sweep': this.say(c.found ? 'Voile percé' : 'Aucun écho', c.found ? 'good' : 'warn', 2); break;
      case 'won':
        this.flashes.push({kind: 'wreck', at: c.at, time: this.time});
        if (!this.locked) this.register = {version: 1, wins: [...this.register.wins, {system: d.foe.system, body: d.foe.body, jd}]};
        this.say(d.foe.name + ' est tombé', 'good', AFTER); won = duelRank(d.foe).salvage;
        if (!had && wonLaunchers(this.register)) this.add('Harpon et filet montés sur votre vaisseau'); break;
      case 'lost': this.say(d.foe.name + ' vous laisse dériver. Revenez.', 'warn', AFTER); break;
      case 'fled': this.say('Duel rompu', 'warn'); break;
    }
    if (this.flashes.length > 24) this.flashes.splice(0, this.flashes.length - 24);
    this.cues.push(...cues); this.turn = cues;
    if (d.over) this.closed = this.time + AFTER;
    return won;
  }
  /** Another line on the same instrument, such as the salvage of a wreck. */
  add(text: string) { if (this.notice) this.notice.text += ' · ' + text; }
  drain() { return this.cues.splice(0); }
  /** Leaving the flight forgets the duel, never the register. */
  reset() { this.duel = null; this.flashes = []; this.cues = []; this.notice = undefined; }

  scene(): DuelScene | undefined { return this.duel ? {duel: this.duel, time: this.time, flashes: this.flashes} : undefined; }
  readout(f: StarFlight) {
    const d = this.duel, note = this.notice && this.time < this.notice.until ? {text: this.notice.text, tone: this.notice.tone} : null;
    const wait = this.waiting(f);
    if (!d || d.over) return {foe: wait && {name: wait.name, rank: wait.rank}, fight: null, note, warning: this.warning};
    const delta = sub(d.position, f.position), along = dot(delta, f.forward), across = dot(delta, cross(f.forward, f.up)), over = dot(delta, f.up);
    const p = d.pilot, seen = exposed(d), sight=seen?intercept(d,f):null;
    return {
      foe: null, note, warning: this.warning,
      fight: {
        sight:sight&&{rate:sight.rate,locked:sight.locked,seconds:sight.reachable?sight.seconds:null,assist:d.trim.assist},
        name: d.foe.name, zoom:d.zoom, ship: foeShip(d.foe), sends: d.sends, hull: d.hull / duelRank(d.foe).hull, mode: d.mode, seen, range: norm(delta),
        // Bearing on the glass: 0 is up. The ring shows where to turn, even behind.
        turn: Math.atan2(across, over), off: Math.acos(Math.max(-1, Math.min(1, along / (norm(delta) || 1)))),
        shield: p.shield / duelTuning.pilot.shield, own: p.hull / duelTuning.pilot.hull, heat: p.heat / 100, jammed: p.jammed,
        sweep: Math.max(0, p.nextSweep - d.time),
        specials: d.armed ? {harpoon: Math.max(0, d.ready.harpoon - d.time), net: Math.max(0, d.ready.net - d.time)} : null,
        caught: holds(d, 'pilot', 'net') ? 'net' as const : holds(d, 'pilot', 'harpoon') ? 'harpoon' as const : null,
      },
    };
  }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(DUEL_KEY);
      if (current === null && !this.register.wins.length) return true;
      if (current !== null && !readDuelRegister(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(DUEL_KEY, text);
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type DuelReadout = ReturnType<StarDuelSession['readout']>;
