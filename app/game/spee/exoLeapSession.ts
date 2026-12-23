import {chargeOf, crouch, foresee, gravityOf, leapCost, leapTuning, roomToLeap, stepLeap, EARTH_G, type Landing, type Leap, type LeapInput} from './exoLeap';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {ruinBlocks, ruinHere} from './exoRuins';
import {starLanding} from './starflight';
import type {Controls} from './simulation';
import type {SpaceLog} from './space';

/** What the ear and the eye receive, once each. */
export type LeapCue = {type: 'leap'; charge: number} | ({type: 'land'} & Landing) | {type: 'dive'};
export type LeapScene = {phase: Leap['phase']; high: number; speed: number; charge: number; ticks: number; pace: number; bearing: number; dive: boolean; blade: boolean; /** Where the feet would land. */ aim: ExoPoint | null};
/** A line pulls the body to a point. */
type Cable = {to: ExoPoint; y: number; mps: number; left: number};
type Breath = {tied: boolean; spend(cost: number, restTicks: number): boolean} | null;

/** Joins the rules of the leap to the running expedition. Never draws, never saves: the log keeps the
 * ground point under the feet, so that every record made in the air is a valid one. */
export class ExoLeapSession {
  /** Share of the gravity of the world that a tide leaves here. */
  pull = 1;
  private leap: Leap | null = null;
  private cable?: Cable;
  private height = 0;
  private drive: LeapInput = {forward: 0, right: 0, sprint: false, heading: 0, held: false};
  private way?: number;
  private cues: LeapCue[] = [];
  private done?: Landing;
  private ground?: {key: unknown[]; terrain: ExoTerrain; g: number};

  private place(log: SpaceLog) {
    const f = log.interstellar, b = f && starLanding(f), e = log.exo;
    if (!f || !b || !e?.onFoot || e.body !== b.id || log.interior) { this.ground = undefined; return null; }
    // Drills change the ground: the parts that make it are compared, not copied.
    const key = [f.systemId, b.id, log.exoDigs, log.exoDigs?.reduce((n, d) => n + d.depth, 0), log.exoGalleries, log.exoGalleries?.reduce((n, d) => n + d.sections, 0)];
    if (!this.ground || key.some((k, i) => k !== this.ground!.key[i])) this.ground = {key, terrain: makeTerrain(b, log.exoDigs, f.systemId, log.exoGalleries), g: gravityOf(b)};
    return {e, b, world: {system: f.systemId, body: b.id}, ...this.ground, g: this.ground.g * this.pull};
  }
  /** Gravity of this world over that of the Earth, while on foot. */
  weight(log: SpaceLog) { const p = this.place(log); return p && p.g / EARTH_G; }

  get busy() { return !!this.leap; }
  get airborne() { return this.leap?.phase === 'air'; }
  get high() { return this.height; }
  /** Above the reach of what strikes along the ground. */
  get clear() { return this.airborne && this.height > leapTuning.clearM; }

  /** The key went down: the legs bend, or the body dives when it is already up. False when the place or the body does not allow it. */
  begin(log: SpaceLog, breath: Breath) {
    // A tap can fall between two steps: the press itself decides, not the key read later.
    if (this.leap?.phase === 'air') {
      // On the line, the same key lets go: the body keeps what speed it had.
      if (this.cable) { this.cable = undefined; this.leap = {...this.leap, free: false}; return true; }
      if (this.leap.dive) return false;
      this.leap = {...this.leap, dive: true}; this.cues.push({type: 'dive'});
      return true;
    }
    const p = this.place(log);
    if (!p || this.leap || p.e.underground || p.terrain.passage(p.e, p.e.underground) || !roomToLeap(p.e, p.e.ship, p.b.radius) || breath?.tied) return false;
    this.leap = crouch();
    return true;
  }
  /** A taut line takes the hunter off the ground, or catches them in the air. */
  reel(log: SpaceLog, to: ExoPoint, height: number, mps: number) {
    const p = this.place(log);
    if (!p || p.e.underground) return false;
    const air = this.leap?.phase === 'air' ? this.leap : null, y = air?.y ?? p.terrain.footing(p.e) + .1;
    this.leap = {phase: 'air', ticks: 0, y, top: y, speed: 0, bearing: rangeTo(p.e, to, p.b.radius).bearing, pace: 0, charge: 0, blade: !!air?.blade, dive: false, free: false};
    this.cable = {to: {lat: to.lat, lon: to.lon}, y: height, mps, left: leapTuning.hz * 5};
    return true;
  }
  get reeled() { return !!this.cable; }
  /** One tick on the line. The body slides up a face that stands in its way; it never passes through it. */
  private haul(e: ExoPoint & {heading: number; floor: number; motion: number}, terrain: ExoTerrain, radius: number, blocked: (a: ExoPoint, b: ExoPoint) => boolean) {
    const c = this.cable!, l = {...this.leap!} as Extract<Leap, {phase: 'air'}>, {distance, bearing} = rangeTo(e, c.to, radius), rise = c.y + .12 - l.y, far = Math.hypot(distance, rise), step = c.mps / leapTuning.hz;
    if (far <= Math.max(.7, step) || --c.left <= 0) {
      this.cable = undefined;
      if (far > 1.6 || Math.abs(terrain.footing(c.to) - c.y) > 1) { this.leap = {...l, speed: 0, pace: 0}; return; }
      e.lat = c.to.lat; e.lon = c.to.lon; e.floor = terrain.footing(e); this.leap = null; this.height = 0;
      this.done = {kind: 'ledge', speed: 0, fallen: 0, harm: 0, thud: 0, blade: l.blade}; this.cues.push({type: 'land', ...this.done});
      return;
    }
    const next = travel(e, bearing, step * distance / far, radius), ground = terrain.footing(next);
    l.ticks++; l.bearing = bearing; l.speed = c.mps * rise / far; l.pace = c.mps * distance / far;
    if (blocked(e, next)) { this.cable = undefined; l.pace = 0; }
    else if (ground > l.y + leapTuning.stepUpM) { l.y += step; l.speed = c.mps; l.pace = 0; }
    else { l.y = Math.max(ground + .02, l.y + step * rise / far); e.lat = next.lat; e.lon = next.lon; e.heading = wrap(e.heading + next.turn); }
    l.top = l.y; e.floor = terrain.footing(e); e.motion = 0; this.leap = l; this.height = Math.max(0, l.y - e.floor);
  }
  /** Any blade called in the air waits for the landing. */
  ready() { if (this.leap?.phase !== 'air' || this.leap.blade) return false; this.leap = {...this.leap, blade: true}; return true; }

  /** The ground no longer answers the feet; the head still turns. */
  controls(c: Controls, legs?: {pace: number; heading: number; power: number}): Controls {
    // A mount leaps along its own heading, whatever the rider looks at.
    this.drive = {...this.drive, forward: legs ? 1 : c.forward, right: legs ? 0 : c.right, sprint: c.sprint, mount: legs && {pace: legs.pace, power: legs.power}};
    this.way = legs?.heading;
    if (!this.leap || legs && this.leap.phase === 'crouch') return c;
    return {...c, forward: 0, right: 0, sprint: false, ...c.ride && {ride: {...c.ride, pace: 0}}};
  }

  step(log: SpaceLog, seconds: number, held: boolean, breath: Breath) {
    this.done = undefined;
    if (!this.leap) return;
    const p = this.place(log);
    if (!p || p.e.underground) return this.reset();
    const {e, terrain, g, b, world} = p, ticks = Math.max(1, Math.round(seconds * leapTuning.hz)), near = ruinHere(world, e, terrain);
    const blocked = (from: ExoPoint, to: ExoPoint) => !!e.ship && rangeTo(to, e.ship, b.radius).distance < leapTuning.shipM || !!near && ruinBlocks(near, from, to, b.radius) || !!terrain.passages.length && !!terrain.passage(to, false);
    for (let n = 0; n < ticks && this.leap; n++) {
      if (this.cable) { this.haul(e, terrain, b.radius, blocked); continue; }
      const dived: boolean = this.leap.phase === 'air' && this.leap.dive;
      const next = stepLeap(this.leap, e, terrain, g, {...this.drive, heading: this.way ?? e.heading, held}, blocked);
      if (next.left) {
        if (breath && !breath.spend(leapCost(next.left.charge), leapTuning.restTicks)) return this.reset();
        this.cues.push({type: 'leap', charge: next.left.charge});
      }
      this.leap = next.leap; this.height = next.high;
      if (next.leap?.phase === 'air' && next.leap.dive && !dived) this.cues.push({type: 'dive'});
      e.lat = next.at.lat; e.lon = next.at.lon; e.heading = wrap(e.heading + next.turn); e.floor = terrain.footing(e); e.motion = 0;
      if (next.landing) { this.done = next.landing; this.cues.push({type: 'land', ...next.landing}); }
    }
  }
  /** Another rule moved the body back during this step: walls of a camp, the foot of a colossus. */
  halt() { this.cable = undefined; if (this.leap?.phase === 'air') this.leap = {...this.leap, pace: 0}; }
  /** What the last step ended with. */
  get landing() { return this.done; }
  /** What the rules of the hunt need to know of it. */
  get body() { return {high: this.height, thud: this.done?.thud, fallen: this.done?.blade ? this.done.fallen : undefined}; }

  scene(log: SpaceLog): LeapScene | null {
    const l = this.leap, p = l && this.place(log);
    if (!l || !p) return null;
    const charge = chargeOf(l), air = l.phase === 'air' ? l : null;
    return {phase: l.phase, high: this.height, charge, ticks: l.ticks, speed: air?.speed ?? 0, pace: air?.pace ?? 0, bearing: air?.bearing ?? p.e.heading, dive: !!air?.dive, blade: !!air?.blade,
      aim: air ? null : foresee(p.e, p.terrain, p.g, charge, {...this.drive, heading: this.way ?? p.e.heading})};
  }
  readout(log: SpaceLog) {
    const weight = this.weight(log);
    return weight === null ? null : {weight, phase: this.leap?.phase ?? null, charge: chargeOf(this.leap), high: this.height, blade: this.leap?.phase === 'air' && this.leap.blade,
      dive: this.leap?.phase === 'air' && this.leap.dive};
  }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.leap = null; this.cable = undefined; this.height = 0; this.done = undefined; this.cues = []; }
}
export type LeapReadout = NonNullable<ReturnType<ExoLeapSession['readout']>>;
