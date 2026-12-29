import {clinging,landingDeck,restOnDeck,releaseVelocity} from './fieldTraversal';
import {chargeOf, crouch, foresee, gravityOf, launch, leapCost, leapTuning, roomToLeap, stepLeap, EARTH_G, type Landing, type Leap, type LeapInput} from './exoLeap';
import {begin as setOff, canopyTuning, caught, facingBark, nextLimb, placeOf, road, steer, treeAhead, type Canopy, type CanopyMove, type Limb} from './exoCanopy';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {ruinBlocks, ruinHere} from './exoRuins';
import {starLanding} from './starflight';
import type {Controls} from './simulation';
import type {SpaceLog} from './space';

/** What the ear and the eye receive, once each. */
export type LeapCue = {type: 'leap'; charge: number} | ({type: 'land'} & Landing) | {type: 'dive'} | {type: 'limb'; move: CanopyMove};
export type LeapScene = {phase: Leap['phase']; high: number; speed: number; charge: number; ticks: number; pace: number; bearing: number; dive: boolean; blade: boolean; /** Where the feet would land. */ aim: ExoPoint | null;
  /** Up in a tree. `road`: the limbs ahead. */ canopy?: {kind: CanopyMove; k: number; limb: Limb; foot: boolean; road: readonly Limb[]}};
/** A line pulls the body to a point. */
type Cable = {to: ExoPoint; y: number; mps: number; left: number};
type Breath = {tied: boolean; spend(cost: number, restTicks: number): boolean} | null;

/** Joins the rules of the leap to the running expedition. Never draws, never saves: the log keeps the
 * ground point under the feet, so that every record made in the air is a valid one. */
export class ExoLeapSession {
  /** Share of the gravity of the world that a tide leaves here. */
  pull = 1;
  private ascent=1;
  private leap: Leap | null = null;
  private cable?: Cable;
  /** Limbs that carry a body, as the trees around are drawn. */
  limbs: readonly Limb[] = [];
  private canopy?: Canopy;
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
    if (this.canopy) {
      // Off the limb: a leap like any other, from where the feet are.
      const p = this.place(log); if (!p || this.canopy.kind !== 'stand' || breath && !breath.spend(leapCost(canopyTuning.offCharge), leapTuning.restTicks)) return false;
      const {y} = this.canopy.limb; this.canopy = undefined;
      this.leap = {...launch(p.e, p.terrain, p.g, canopyTuning.offCharge, {...this.drive, heading: p.e.heading}), y, top: y}; this.cues.push({type: 'leap', charge: canopyTuning.offCharge});
      return true;
    }
    // A tap can fall between two steps: the press itself decides, not the key read later.
    if (this.leap?.phase === 'air') {
      // On the line, the same key lets go: the body keeps what speed it had.
      if (this.cable) { this.cable = undefined; this.leap = {...this.leap, free: false}; return true; }
      if (this.leap.dive) return false;
      this.leap = {...this.leap, dive: true}; this.cues.push({type: 'dive'});
      return true;
    }
    const p = this.place(log);
    const entry=p?.terrain.fields?.locate(p.e);
    if(entry?.site.under(entry.x,entry.z,1.4))return false;
    if (!p || this.leap || p.e.underground || p.terrain.passage(p.e, p.e.underground) || !roomToLeap(p.e, p.e.ship, p.b.radius) || breath?.tied) return false;
    if(p.e.perch?.mode==='drop'||p.e.perch?.mode==='swim')return false;
    if(clinging(p.e)){
      const charge=canopyTuning.offCharge;
      if(breath&&!breath.spend(leapCost(charge),leapTuning.restTicks))return false;
      const v=releaseVelocity(p.e);
      const leg=launch(p.e,p.terrain,p.g,charge,{...this.drive,heading:p.e.heading,lift:p.e.perch!.lift});
      if(v&&entry){
        const angle=leg.bearing-entry.site.origin.heading,x=Math.cos(angle)*leg.pace+v.x,z=Math.sin(angle)*leg.pace;
        leg.bearing=wrap(entry.site.origin.heading+Math.atan2(z,x));
        leg.pace=Math.min(19,Math.hypot(x,z));leg.speed+=v.y;
      }
      this.leap=leg;this.height=p.e.perch!.lift;delete p.e.perch;
      this.cues.push({type:'leap',charge});return true;
    }
    const tree = this.way === undefined && !entry?.site.lanes && treeAhead(this.limbs, p.e, p.b.radius);
    if (tree) {
      if (breath && !breath.spend(Math.ceil(canopyTuning.cost.climb*this.ascent), canopyTuning.restTicks)) return false;
      this.enter(setOff('climb', facingBark(tree, p.e, p.b.radius), {lat: p.e.lat, lon: p.e.lon, y: p.terrain.footing(p.e)}, p.b.radius, false));
      return true;
    }
    this.leap = crouch();
    return true;
  }
  private enter(c: Canopy) {
    this.canopy = c; this.cues.push({type: 'limb', move: c.kind});
    this.leap = {phase: 'air', ticks: 0, y: c.from.y, top: c.from.y, speed: 0, bearing: 0, pace: 0, charge: 0, blade: false, dive: false, free: false};
  }
  get perched() { return !!this.canopy; }
  /** The tree the leap key would climb. */
  tree(log: SpaceLog) { const p = !this.leap && this.limbs.length ? this.place(log) : null; return p && !p.e.underground ? treeAhead(this.limbs, p.e, p.b.radius) : undefined; }
  /** A heavy blow throws the body off its limb. */
  knock() { if (this.canopy) { this.canopy = undefined; this.leap = {...this.leap, phase: 'air', ticks: -40, speed: 0, pace: 1} as Leap; } }
  /** One tick among the branches. */
  private crown(e: ExoPoint & {heading: number; floor: number; motion: number}, terrain: ExoTerrain, radius: number, breath: Breath) {
    const c = this.canopy!, l = this.leap as Extract<Leap, {phase: 'air'}>, {forward, right, sprint} = this.drive;
    // A blade called up here means the drop: it falls with the body.
    if (l.blade) { this.canopy = undefined; this.leap = {...l, speed: 2.2, pace: 2.4, bearing: e.heading, top: l.y}; return; }
    c.ticks++;
    if (c.kind === 'stand') {
      if (c.wait) c.wait--;
      if (forward < -.4 && c.ticks > 12 && c.limb.rim) { this.canopy = undefined; this.leap = {...l, ticks: -40, speed: 3.4, pace: 2.2 + c.limb.rim * 1.15, bearing: wrap(e.heading + Math.PI), top: l.y}; return; }
      if (forward < -.4 && c.ticks > 12) return this.enter({...setOff('down', c.limb, c.limb, radius, false), seconds: .2 + (c.limb.y - terrain.footing(c.limb.root)) / canopyTuning.slideMps});
      if (c.ticks < canopyTuning.settleTicks || c.wait || Math.hypot(forward, right) < .4 || forward < -.4) return;
      const to = nextLimb(this.limbs, c.limb, e.heading + Math.atan2(right, forward), radius, [c.limb, c.last]) ?? nextLimb(this.limbs, c.limb, e.heading + Math.atan2(right, forward), radius, [c.limb]);
      if (!to || breath && !breath.spend(Math.ceil(canopyTuning.cost.hop*this.ascent), canopyTuning.restTicks)) { c.wait = canopyTuning.retryTicks; return; }
      return this.enter(setOff('hop', to, c.limb, radius, sprint, c.limb, !c.foot));
    }
    c.k = Math.min(1, c.ticks / (c.seconds * leapTuning.hz));
    const p = placeOf(c, q => terrain.footing(q), radius), way = rangeTo(c.from, c.limb, radius);
    if (c.kind === 'climb') e.heading = steer(e.heading, rangeTo(c.from, c.limb.rim ? c.limb : c.limb.root, radius).bearing, 1.6 / leapTuning.hz);
    if (c.kind === 'hop') { if (Math.abs(right) < .4) e.heading = steer(e.heading, way.bearing, 1 / leapTuning.hz); }
    e.lat = p.lat; e.lon = p.lon; e.floor = terrain.footing(e); e.motion = 0;
    const speed = (p.y - l.y) * leapTuning.hz; this.leap = {...l, ticks: l.ticks + 1, y: p.y, top: p.y, speed, bearing: way.bearing, pace: c.kind === 'hop' ? way.distance / c.seconds : 0};
    this.height = Math.max(0, p.y - e.floor);
    if (c.k < 1) return;
    if (c.kind === 'down') { this.canopy = undefined; this.leap = null; this.height = 0; this.done = {kind: 'ground', speed: 2, fallen: 0, harm: 0, thud: 4, blade: false}; this.cues.push({type: 'land', ...this.done}); return; }
    this.canopy = {...setOff('stand', c.limb, c.limb, radius, false, c.last, c.foot)}; this.cues.push({type: 'limb', move: 'stand'});
  }
  /** A taut line takes the hunter off the ground, or catches them in the air. */
  reel(log: SpaceLog, to: ExoPoint, height: number, mps: number) {
    const p = this.place(log);
    if (!p || p.e.underground) return false;
    const air = this.leap?.phase === 'air' ? this.leap : null, y = air?.y ?? p.terrain.footing(p.e) + .1;
    this.leap = {phase: 'air', ticks: 0, y, top: y, speed: 0, bearing: rangeTo(p.e, to, p.b.radius).bearing, pace: 0, charge: 0, blade: !!air?.blade, dive: false, free: false};
    this.canopy = undefined;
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
  controls(c: Controls, legs?: {pace: number; heading: number; power: number},
    load?:{jumpMultiplier:number;climbStaminaMultiplier:number}): Controls {
    this.ascent=legs?1:load?.climbStaminaMultiplier??1;
    // A mount leaps along its own heading, whatever the rider looks at.
    this.drive = {...this.drive,jumpMultiplier:legs?1:load?.jumpMultiplier, forward: legs ? 1 : c.forward, right: legs ? 0 : c.right, sprint: c.sprint, mount: legs && {pace: legs.pace, power: legs.power}};
    this.way = legs?.heading;
    if (!this.leap || legs && this.leap.phase === 'crouch') return c;
    return {...c, forward: 0, right: 0, sprint: false, ...this.airborne&&{airborne:true}, ...c.ride && {ride: {...c.ride, pace: 0}}};
  }

  step(log: SpaceLog, seconds: number, held: boolean, breath: Breath) {
    this.done = undefined;
    if (!this.leap) return;
    const p = this.place(log);
    if (!p || p.e.underground) return this.reset();
    const {e, terrain, g, b, world} = p, ticks = Math.max(1, Math.round(seconds * leapTuning.hz)), near = ruinHere(world, e, terrain);
    const fieldBlocked=(from:ExoPoint,to:ExoPoint)=>{
      const q=terrain.fields?.locate(to,1);
      return !!q&&(q.site.blocked(q.site.local(from),q,.46,this.leap?.phase==='air'?this.leap.y:-Infinity)||!!q.site.under(q.x,q.z,.65));
    };
    const blocked = (from: ExoPoint, to: ExoPoint) => fieldBlocked(from,to) || !!e.ship && rangeTo(to, e.ship, b.radius).distance < leapTuning.shipM || !!near && ruinBlocks(near, from, to, b.radius) || !!terrain.passages.length && !!terrain.passage(to, false);
    for (let n = 0; n < ticks && this.leap; n++) {
      if (this.cable) { this.haul(e, terrain, b.radius, blocked); continue; }
      if (this.canopy) { this.crown(e, terrain, b.radius, breath); continue; }
      const dived: boolean = this.leap.phase === 'air' && this.leap.dive;
      const top=this.leap.phase==='air'?this.leap.y:undefined;
      const next = stepLeap(this.leap, e, terrain, g, {...this.drive, heading: this.way ?? e.heading, held,
        lift:e.perch?.lift,support:this.way===undefined?(point,y)=>landingDeck(b,point,y)?.height:undefined}, blocked);
      if (next.left) {
        if (breath && !breath.spend(leapCost(next.left.charge), leapTuning.restTicks)) return this.reset();
        if(e.perch){next.high=e.perch.lift;delete e.perch;}
        this.cues.push({type: 'leap', charge: next.left.charge});
      }
      this.leap = next.leap; this.height = next.high;
      if (next.leap?.phase === 'air' && next.leap.dive && !dived) this.cues.push({type: 'dive'});
      e.lat = next.at.lat; e.lon = next.at.lon; e.heading = wrap(e.heading + next.turn); e.floor = terrain.footing(e); e.motion = 0;
      const l = next.leap;
      if (l?.phase === 'air' && l.speed < 1 && !l.dive && !l.blade && l.ticks > 14 && this.way === undefined && this.limbs.length) {
        const limb = caught(this.limbs, e, l.y, b.radius); if (limb) { this.enter({...setOff('hop', limb, {lat: e.lat, lon: e.lon, y: l.y}, b.radius, false), seconds: .16}); continue; }
      }
      if(next.landing&&this.way===undefined&&top!==undefined&&next.landing.kind==='ground')restOnDeck(b,e,top);
      if (next.landing) { this.done = next.landing; this.cues.push({type: 'land', ...next.landing}); }
    }
  }
  /** Another rule moved the body back during this step: walls of a camp, the foot of a colossus. */
  halt() { this.cable = undefined; if (!this.canopy && this.leap?.phase === 'air') this.leap = {...this.leap, pace: 0}; }
  /** What the last step ended with. */
  get landing() { return this.done; }
  /** What the rules of the hunt need to know of it. */
  get body() { return {high: this.height, thud: this.done?.thud, fallen: this.done?.blade ? this.done.fallen : undefined}; }

  scene(log: SpaceLog): LeapScene | null {
    const l = this.leap, p = l && this.place(log);
    if (!l || !p) return null;
    const charge = chargeOf(l), air = l.phase === 'air' ? l : null;
    return {phase: l.phase, high: this.height, charge, ticks: l.ticks, speed: air?.speed ?? 0, pace: air?.pace ?? 0, bearing: air?.bearing ?? p.e.heading, dive: !!air?.dive, blade: !!air?.blade,
      aim: air ? null : foresee(p.e, p.terrain, p.g, charge, {...this.drive, heading: this.way ?? p.e.heading,
        lift:p.e.perch?.lift,support:this.way===undefined?(point,y)=>landingDeck(p.b,point,y)?.height:undefined}),
      ...this.canopy && {canopy: {kind: this.canopy.kind, k: this.canopy.k, limb: this.canopy.limb, foot: this.canopy.foot, road: road(this.limbs, this.canopy.limb, p.e.heading, p.b.radius, this.canopy.last)}}};
  }
  readout(log: SpaceLog) {
    const weight = this.weight(log);
    return weight === null ? null : {weight, phase: this.leap?.phase ?? null, charge: chargeOf(this.leap), high: this.height, blade: this.leap?.phase === 'air' && this.leap.blade,
      dive: this.leap?.phase === 'air' && this.leap.dive, limb: this.canopy?.kind ?? null, tree: !!this.tree(log), ahead: this.canopy?.kind === 'stand' ? road(this.limbs, this.canopy.limb, log.exo!.heading, this.place(log)!.b.radius, this.canopy.last).length : 0};
  }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.leap = null; this.canopy = undefined; this.cable = undefined; this.height = 0; this.done = undefined; this.cues = []; }
}
export type LeapReadout = NonNullable<ReturnType<ExoLeapSession['readout']>>;
