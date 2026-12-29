import {MATURITY, type Resident} from './biosphere';
import {exoHuntBody, exoNiche, exoProtection, sameExoWorld, type ExoWorld} from './exoBestiary';
import {blowIn, type ExoHunt, type ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {ecologyOf} from './exoLineages';
import {
  MOUNT_KEY, STEED, activeMount, adopt, amend, answerStable, bondWord, gaitOf, impetusOf, mountStats, mountTuning, newMountRegister, onWorld, readMounts, stableFull, startBuck, steedsNear, stepBuck, stepFollow, stepReins, stepSteed,
  strideOf, tended, turnTo, wakeSteed, whistleReach, type Buck, type Carry, type Gait, type Mount, type MountRegister, type StableAction, type SteedSite, type WildSteed,
} from './exoMounts';
import {exoResidentId} from './exoTrophies';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import type {Controls} from './simulation';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {wild, buck: rodeo, ride, follow, care, ram} = mountTuning, {PI} = Math;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type MountWord = {text: string; good: boolean};
export type MountCue = {type: 'hoof' | 'neigh' | 'snort' | 'whistle' | 'up' | 'off' | 'thrown' | 'tamed' | 'ram' | 'down'; at: ExoPoint; near: boolean; size: number};
/** One mount to draw, whoever it belongs to. */
export type MountPose = {id: string; kind: string; from: ExoWorld; seed: number; at: ExoPoint; heading: number; stride: number; pace: number; gait: Gait; ridden: boolean; tack: boolean; down: boolean; wild: boolean;
  /** It throws its rider: which way, and how far into the gesture, from 0 to 1. */ kick: Buck['kick'] | null; heave: number; /** Head turned towards the hunter, in radians. */ look: number; trust: number};
export type MountScene = {winners?:string[];/** The open hand held out to a wild horse. */ offering?: boolean; beasts: MountPose[]; rider: {id: string; kind: string; saddle: number; seatZ: number; heading: number; pace: number; gait: Gait; buck: boolean} | null};

type Origin = {type: 'steed'; site: SteedSite; trust: number} | {type: 'beast'; id: string; region: string; animal: Resident; kind: string; held: boolean};
type Rodeo = {buck: Buck; from: Origin; world: ExoWorld};
const fresh = (at: ExoPoint, heading: number): Carry => ({at: {lat: at.lat, lon: at.lon}, heading, pace: 0, stride: 0, breath: 100, winded: false});
const regionId = (h: ExoWorld & {x: number; y: number; z: number}) => [h.system, h.body, h.x, h.y, h.z].join('/');

/** The stable of the hunter, wild horses around, and whoever carries the hunter now. */
export class ExoMountSession {
  private readonly legacy:MountRegister|null;
  private standalone:MountRegister;
  private host?:{stable?:MountRegister;racing?:import('./mountedRace').Racing};
  get locked(){return !this.host&&!this.legacy;}
  get register(){return this.host?.stable??this.standalone;}
  set register(next:MountRegister){
    if(this.host)this.host.stable=next;
    else this.standalone=next;
  }
  /** Only a pre-slot game resumed locally can inherit the old profile.
   * Neither an imported voyage nor a fresh one writes over those bytes. */
  bind(state:{stable?:MountRegister;racing?:import('./mountedRace').Racing},local=false){
    this.reset();this.time=0;this.failed=false;
    this.host=state;
    state.stable??=local&&this.legacy?structuredClone(this.legacy):newMountRegister();
    this.swept=undefined;this.ramAt=0;this.hurtAt=-1e6;
    const run=state.racing?.run;
    if(run&&run.id===state.stable.active){
      this.carry=structuredClone(run.seat);this.carried=run.id;this.up=true;
    }
  }
  private failed = false;
  private time = 0;
  private wilds: Record<string, WildSteed> = {};
  private seen?: {key: string; at: ExoPoint; mounts: unknown; sites: SteedSite[]};
  private ground?: {key: unknown[]; terrain: ExoTerrain; world: ExoWorld};
  /** The active mount while it stands on this world, or the beast that the hunter is breaking in. */
  private carry: Carry | null = null;
  private carried: string | null = null;
  private up = false;
  private rodeo: Rodeo | null = null;
  private lean = {forward: 0, right: 0};
  private cues: MountCue[] = [];
  private ramAt = 0;
  private hurtAt = -1e6;
  private offering = false;
  private ashore = 0;
  private swept: unknown;

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(MOUNT_KEY) ?? null; } catch { this.failed = true; }
    const known = readMounts(raw);
    this.legacy=known;this.standalone=known?structuredClone(known):newMountRegister();
  }
  get warning() { return this.locked ? 'Registre des montures illisible par cette version. Il est conservé ; ces montures ne seront pas enregistrées.' : this.failed ? 'Registre des montures non enregistré.' : ''; }

  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e) { this.ground = undefined; return null; }
    const key = [world.system, world.body, log.exoDigs, log.exoDigs?.reduce((n, d) => n + d.depth, 0), log.exoGalleries, log.exoGalleries?.reduce((n, d) => n + d.sections, 0)];
    if (!this.ground || key.some((k, i) => k !== this.ground!.key[i])) this.ground = {key, world, terrain: makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries)};
    return {e, world, terrain: this.ground.terrain, radius: this.ground.terrain.radius};
  }
  private get own() { return activeMount(this.register); }
  private get stats() { const m = this.own; return m && mountStats(m.kind); }
  /** In the saddle of one's own mount. */
  get riding() { return this.up; }
  get racingSeat(){return this.up&&this.carry?this.carry:undefined;}
  /** Holding on to a beast that wants none of it. */
  get breaking() { return !!this.rodeo; }
  /** Off the ground: neither drill, nor camp, nor harvest from here. */
  get aloft() { return this.up || !!this.rodeo; }
  private cue(type: MountCue['type'], at: ExoPoint, near = this.aloft, size = 1) { if (this.cues.length < 32) this.cues.push({type, at: {lat: at.lat, lon: at.lon}, near, size}); }

  /** What the rules of the hunt need to know of the saddle. */
  get saddle() {
    const s = this.stats, c = this.carry;
    return this.up && s && c ? {high: s.saddle, share: care.share, impetus: impetusOf(c.pace)} : undefined;
  }
  /** The chest of a galloping beast is a weapon of its own. */
  get ram() {
    const c = this.carry;
    return this.up && c && c.pace >= ram.paceMps && this.time >= this.ramAt ? {damage: Math.round(c.pace * ram.damagePerMps), range: ram.reachM, halfArcDeg: ram.halfArcDeg, noise: ram.noise, staggerTicks: ram.staggerTicks} : undefined;
  }

  // ---- Gestures ----

  /** A beast at hand that may bear a rider. Those with young are left alone. */
  private quarry(log: SpaceLog, hunt: ExoHunt) {
    const p = this.place(log);
    if (!p || !p.e.onFoot || p.e.underground || this.aloft) return null;
    let best: {from: Origin; distance: number; bearing: number; at: ExoPoint; heading: number; seed: number} | null = null;
    const facing = (bearing: number) => Math.abs(wrap(bearing - p.e.heading)) < 1.25;
    for (const w of Object.values(this.wilds)) {
      const r = rangeTo(p.e, w.at, p.radius);
      if (facing(r.bearing) && r.distance <= wild.leapOnM && w.mood !== 'bolt' && r.distance < (best?.distance ?? Infinity)) best = {from: {type: 'steed', site: w.site, trust: w.trust}, ...r, at: w.at, heading: w.heading, seed: w.site.seed};
    }
    const life = exoHuntBody(p.world)!.biome;
    for (const h of log.biosphere?.regions ?? []) if (sameExoWorld(h, p.world)) for (const a of h.animals) {
      const r = rangeTo(p.e, a, p.radius);
      if (!facing(r.bearing) || r.distance > wild.leapOnM || r.distance >= (best?.distance ?? Infinity) || a.age < MATURITY) continue;
      const protection = exoProtection(p.world, a), id = exoResidentId(h, a.seed), actor = hunt.actors[id];
      if (protection === 'young' || protection === 'pregnant' || protection === 'nursing' || actor && actor.mode !== 'held' && actor.mode !== 'lost' || hunt.tech.hung?.id === id) continue;
      const kind = ecologyOf(p.world, life).beasts[exoNiche(p.world, a)].id;
      if (mountStats(kind)) best = {from: {type: 'beast', id, region: regionId(h), animal: a, kind, held: actor?.mode === 'held'}, ...r, at: a, heading: a.heading, seed: a.seed};
    }
    return best;
  }
  private beside(log: SpaceLog) {
    const p = this.place(log), m = this.own;
    if (!p?.e.onFoot || p.e.underground || !m || !this.carry || this.aloft) return null;
    const {distance, bearing} = rangeTo(p.e, this.carry.at, p.radius);
    // Turned away from it, the same key answers for the ship or the fire behind.
    return distance <= care.nearM && (distance < .4 || Math.abs(wrap(bearing - p.e.heading)) < 1.35) ? {m, distance} : null;
  }
  /** The confirm key: down from the saddle, up into it, or onto the back of a wild one. Null when nothing answers. */
  take(log: SpaceLog, hunt: ExoHunt): MountWord | null {
    if (this.rodeo) return {text: 'Tenez bon · Penchez-vous à l’opposé', good: true};
    if (this.up) { this.leave(log); return {text: 'Pied à terre', good: true}; }
    const side = this.beside(log);
    if (side && !side.m.down) { this.climb(log); return {text: side.m.name + ' · En selle', good: true}; }
    if (side) return {text: side.m.name + ' est blessée · Soignez-la', good: false};
    const q = this.quarry(log, hunt), p = this.place(log);
    if (!q || !p) return null;
    if (stableFull(this.register)) return {text: 'Écurie pleine · Rendez une monture à sa terre', good: false};
    if (q.from.type === 'steed' && q.from.trust < wild.leapTrust) return null;
    const trust = q.from.type === 'steed' ? q.from.trust : q.from.held ? wild.heldTrust : wild.stalkTrust;
    this.bench(p.world); this.withdraw(log, q.from);
    this.rodeo = {buck: startBuck(q.seed, trust), from: q.from, world: p.world}; this.carry = fresh(q.at, q.heading); this.carried = null;
    p.e.lat = q.at.lat; p.e.lon = q.at.lon; p.e.floor = p.terrain.footing(p.e);
    this.cue('up', p.e); this.cue('neigh', p.e);
    return {text: 'Tenez bon · Penchez-vous à l’opposé de ses écarts', good: true};
  }
  private climb(log: SpaceLog) {
    const p = this.place(log)!, c = this.carry!;
    p.e.lat = c.at.lat; p.e.lon = c.at.lon; p.e.floor = p.terrain.footing(p.e); p.e.motion = 0; p.e.heading = c.heading;
    this.up = true; c.pace = 0; this.cue('up', p.e);
  }
  /** Down on the left, or wherever the ground is free. */
  private leave(log: SpaceLog, far = ride.dismountM) {
    const p = this.place(log), c = this.carry;
    this.up = false;
    if (!p || !c) return;
    c.at = {lat: p.e.lat, lon: p.e.lon}; p.e.motion = 0;
    for (const side of [-PI / 2, PI / 2, PI]) {
      const q = travel(p.e, wrap(c.heading + side), far, p.radius), step = p.terrain.step(p.e, q, p.e.underground);
      if (!step.allowed || step.underground || p.e.ship && rangeTo(q, p.e.ship, p.radius).distance < 6.1) continue;
      p.e.lat = q.lat; p.e.lon = q.lon; p.e.floor = step.height; break;
    }
    this.cue('off', p.e, true);
  }
  /** A call through the mask: come, or once beside the hunter, wait here. */
  whistle(log: SpaceLog): MountWord {
    const p = this.place(log), m = this.own;
    if (this.up) { this.leave(log); return {text: 'Pied à terre', good: true}; }
    if (!p?.e.onFoot || this.rodeo) return {text: '', good: false};
    this.cue('whistle', p.e, true);
    if (!m) return {text: 'Aucune monture · Gagnez d’abord la confiance d’une bête', good: false};
    if (!m.at) { this.ashore = 9; this.register = amend(this.register, m.id, {order: 'follow'}); return {text: m.name + ' · Appelée hors de la navette', good: true}; }
    if (!onWorld(m, p.world) || !this.carry) return {text: m.name + ' est restée sur ' + (exoHuntBody(m.at)?.name ?? m.at.body), good: false};
    if (m.down) return {text: m.name + ' est à terre · Allez la soigner', good: false};
    const {distance} = rangeTo(p.e, this.carry.at, p.radius);
    if (distance > whistleReach(m.bond)) return {text: m.name + ' n’entend pas · ' + Math.round(distance) + ' m', good: false};
    const order = distance < 14 && m.order === 'follow' ? 'wait' as const : 'follow' as const;
    this.register = amend(this.register, m.id, {order});
    if (order === 'follow') this.cue('neigh', this.carry.at, distance < 30);
    return {text: m.name + (order === 'wait' ? ' attend ici' : ' vous rejoint'), good: true};
  }
  /** A wild horse is close enough to be won: the confirm key is an open hand. */
  courting(log: SpaceLog) {
    const p = this.place(log);
    return !!p?.e.onFoot && !this.aloft && Object.values(this.wilds).some(w => rangeTo(p.e, w.at, p.radius).distance < wild.nearM);
  }
  /** A dressing for the mount at hand. False when it needs none. */
  tend(log: SpaceLog) {
    const m = this.up ? this.own : this.beside(log)?.m, s = m && mountStats(m.kind);
    if (!m || !s || m.health >= s.health && !m.down) return false;
    this.register = amend(this.register, m.id, tended(m)); if (this.carry) this.cue('snort', this.carry.at, true);
    return true;
  }
  stable(a: StableAction) {
    if (this.aloft) return false;
    const before = this.register;
    if (this.own) this.sync();
    this.register = answerStable(this.register, a);
    if (this.register === before) return false;
    this.carry = null; this.carried = null;
    return true;
  }

  // ---- The clock ----

  /** The reins replace the legs: the same keys, answered by the weight of a beast. `raw`: what the player asks, before any gesture of the hunt. */
  controls(c: Controls, raw: Controls, log: SpaceLog, airborne: boolean, dt = 1 / 60): Controls {
    const {carry} = this, e = log.exo;
    this.lean = {forward: raw.forward, right: raw.right};
    if (!this.aloft || !carry || !e?.onFoot) return c;
    if(this.host?.racing?.run?.countdown){
      carry.pace=0;
      return {...c,forward:0,right:0,sprint:false,ride:{pace:0,heading:carry.heading,slope:this.stats!.slope}};
    }
    if (this.rodeo) {
      const {buck} = this.rodeo, s = mountStats(this.kind)!, pull = buck.phase === 'rest' ? .35 : 1, side = buck.kick === 'left' ? -1 : buck.kick === 'right' ? 1 : 0;
      carry.heading = turnTo(carry.heading, carry.heading + side * 2, 1.9 * pull * dt);
      carry.pace = Math.min(s.gallop, buck.phase === 'tug' && buck.kick === 'rear' ? .4 : rodeo.paceMps * pull); carry.stride += strideOf(carry.pace * dt);
      return {...c, forward: 0, right: 0, sprint: false, ride: {pace: carry.pace, heading: carry.heading, slope: s.slope}};
    }
    const s = this.stats!, m = this.own!;
    // In the air the legs push nothing: the heading and the pace of the take-off stay.
    if (!airborne) this.carry = stepReins(carry, {forward: raw.forward, right: raw.right, sprint: raw.sprint, heading: e.heading}, s, m.bond, dt);
    const n = this.carry!;
    return {...c, forward: 0, right: 0, sprint: false, ride: {pace: n.pace, heading: n.heading, slope: s.slope}};
  }
  private get kind() { return this.rodeo ? this.rodeo.from.type === 'steed' ? STEED : this.rodeo.from.kind : this.own?.kind ?? STEED; }
  /** A bound costs the beast its breath, never the hunter's. */
  readonly breath = {
    tied: false,
    spend: () => {
      const c = this.carry;
      if (!c || c.breath < ride.jumpBreath) return false;
      c.breath -= ride.jumpBreath; return true;
    },
  };
  /** Legs of the mount for the rules of the leap. */
  get legs() { const s = this.stats, c = this.carry; return this.up && s && c ? {pace: c.pace, heading: c.heading, power: s.legs} : undefined; }

  step(log: SpaceLog, jd: number, dt: number, hunt: {events: readonly ExoHuntEvent[]; veiled: boolean; holding: boolean; /** A leap has the body, or ends now. */ airborne: boolean}): MountWord | null {
    const p = this.place(log); this.time += dt;
    if (!p) { this.bench(); return null; }
    const {e, world} = p;
    let word = this.keep(p, log, dt);
    if (!e.onFoot) { this.up = false; if (this.rodeo) { this.giveBack(log); this.rodeo = null; this.carry = null; } this.wilds = {}; return word; }
    // The hunt brings a badly wounded hunter back to the shuttle, alone.
    if (hunt.events.some(v => v.type === 'defeat') && this.aloft) { this.up = false; if (this.rodeo) { this.giveBack(log); this.rodeo = null; this.carry = null; } }
    this.offering = hunt.holding && !this.aloft && this.courting(log);
    this.herd(p, dt, hunt);
    if (this.rodeo) word = this.breakIn(p, log, jd, dt, hunt.holding) ?? word;
    else if (this.up) word = this.carryOn(p, dt, hunt) ?? word;
    else word = this.alone(p, dt, hunt) ?? word;
    this.sweep(log, world);
    return word;
  }
  /** Where the active mount is when the hunter comes and goes. */
  private keep({e, world, terrain, radius}: NonNullable<ReturnType<ExoMountSession['place']>>, log: SpaceLog, dt: number): MountWord | null {
    const m = this.own;
    if (this.rodeo) return null;
    if (!m) { this.carry = null; this.carried = null; return null; }
    if (m.at && !onWorld(m, world)) { this.carry = null; this.carried = null; return null; }
    if (m.at && (!this.carry || this.carried !== m.id)) { this.carry = fresh(m.at, m.at.heading); this.carried = m.id; }
    if (!e.onFoot) {
      this.ashore = 0;
      // It climbs into the bay with the hunter when it stands close by.
      if (m.at && this.carry && m.order === 'follow' && !m.down && e.phase === 'landed' && rangeTo(e, this.carry.at, radius).distance < follow.shipM) {
        this.register = amend(this.register, m.id, {at: null}); this.carry = null; this.carried = null;
        return {text: m.name + ' · À bord', good: true};
      }
      return null;
    }
    if (m.at || m.order !== 'follow' || e.underground || !e.ship) return null;
    this.ashore += dt;
    if (this.ashore < follow.ashoreS) return null;
    for (const side of [PI / 2, -PI / 2, PI]) {
      const q = travel(e.ship, wrap(e.ship.heading + side), ride.shipM + 2.2, radius);
      if (terrain.builtOver(q)) continue;
      const at = {...world, lat: q.lat, lon: q.lon, heading: wrap(e.ship.heading + side)};
      this.register = amend(this.register, m.id, {at}); this.carry = fresh(at, at.heading); this.carried = m.id; this.ashore = 0;
      this.cue('snort', at, false);
      return {text: m.name + ' descend de la navette', good: true};
    }
    return null;
  }
  private herd({e, world, terrain, radius}: NonNullable<ReturnType<ExoMountSession['place']>>, dt: number, hunt: {events: readonly ExoHuntEvent[]; veiled: boolean; holding: boolean}) {
    const key = world.system + '/' + world.body, old = this.seen;
    if (old?.key !== key) this.wilds = {};
    if (!old || old.key !== key || old.mounts !== this.register.mounts || rangeTo(old.at, e, radius).distance > 60) this.seen = {key, at: {lat: e.lat, lon: e.lon}, mounts: this.register.mounts, sites: steedsNear(world, e, wild.senseM, terrain, this.register.mounts).map(n => n.site)};
    const riding = this.rodeo?.from.type === 'steed' ? this.rodeo.from.site.id : '', next: Record<string, WildSteed> = {}, blow = blowIn(hunt.events);
    const noise = !!blow && !blow.quiet || hunt.events.some(v => v.type === 'blast' || v.type === 'burst');
    // From the saddle of its own kind the hunter frightens it less, but offers nothing.
    const visitor = {at: e, motion: this.up ? e.motion * .5 : e.motion, veiled: hunt.veiled, offering: hunt.holding && !this.aloft, noise};
    for (const site of this.seen!.sites) if (site.id !== riding) {
      const was = this.wilds[site.id] ?? wakeSteed(site), now = stepSteed(was, visitor, terrain, this.time, dt);
      if (now.mood !== was.mood && now.mood !== 'graze') this.cue(now.mood === 'bolt' ? 'neigh' : 'snort', now.at, false);
      this.hooves(was.stride, now.stride, now.at, now.pace, rangeTo(e, now.at, radius).distance);
      next[site.id] = now;
    }
    this.wilds = next;
  }
  private hooves(from: number, to: number, at: ExoPoint, pace: number, far: number) {
    if (far > 60 || pace < .4) return;
    // Four feet to a turn.
    if (Math.floor(from * 2 / PI) !== Math.floor(to * 2 / PI)) this.cue('hoof', at, far < 3, Math.min(1.5, .6 + pace / 16));
  }
  private breakIn({e, world, radius}: NonNullable<ReturnType<ExoMountSession['place']>>, log: SpaceLog, jd: number, dt: number, clench: boolean): MountWord | null {
    const r = this.rodeo!, c = this.carry!, before = r.buck;
    c.at = {lat: e.lat, lon: e.lon};
    const {buck, end} = stepBuck(before, {...this.lean, clench}, dt);
    r.buck = buck;
    if (buck.phase === 'tug' && before.phase === 'warn') this.cue(buck.kick === 'rear' ? 'neigh' : 'snort', e);
    this.hooves(c.stride - strideOf(c.pace * dt), c.stride, e, c.pace, 0);
    if (!end) return null;
    if (end === 'tamed') {
      const from = r.from, born = from.type === 'steed' ? {id: from.site.id, kind: STEED, seed: from.site.seed} : {id: from.id, kind: from.kind, seed: from.animal.seed};
      this.register = adopt(this.register, {...born, from: r.world, at: {...world, lat: e.lat, lon: e.lon, heading: c.heading}}, jd);
      this.rodeo = null; this.carried = born.id; this.up = true; c.pace = 0; this.cue('tamed', e);
      return {text: this.own!.name + ' vous accepte · Monture apprivoisée', good: true};
    }
    const at = c.at; this.giveBack(log, c); this.rodeo = null; this.carry = null; this.fallen = rodeo.harm;
    const q = travel(e, wrap(c.heading + PI / 2), 2.2, radius), step = this.ground!.terrain.step(e, q, false);
    if (step.allowed && !step.underground && !(e.ship && rangeTo(q, e.ship, radius).distance < 6.1)) { e.lat = q.lat; e.lon = q.lon; e.floor = step.height; }
    e.motion = 0; this.cue('thrown', at, true);
    return {text: 'Jeté à terre · Laissez-lui le temps de se calmer', good: false};
  }
  private fallen = 0;
  /** Wounds of the hunter that come from a fall. Read once. */
  takeHarm() { const n = this.fallen; this.fallen = 0; return n ? [{id: 'monture', damage: n}] : []; }

  private carryOn({e, radius}: NonNullable<ReturnType<ExoMountSession['place']>>, dt: number, hunt: {events: readonly ExoHuntEvent[]; airborne: boolean}): MountWord | null {
    const c = this.carry!, m = this.own!, move=rangeTo(c.at,e,radius+e.floor);
    // Bond follows actual movement at the surface. Blocked feet, water
    // and steep slopes must not accrue the requested flat-ground pace.
    const far=Math.min(move.distance,ride.topMps*dt);
    if(far>1e-6&&move.distance<=ride.topMps*dt+.01){
      c.heading=wrap(c.heading+travel(c.at,move.bearing,move.distance,radius+e.floor).turn);
    }
    c.at = {lat: e.lat, lon: e.lon};
    if (!hunt.airborne) {
      if (c.pace > .3 && !e.motion) c.pace = 0;
      else this.hooves(c.stride - strideOf(far), c.stride, e, c.pace, 0);
    }
    const {word, mount} = this.wounds(m, hunt.events, dt);
    this.register = amend(this.register, m.id, {...mount, ridden: m.ridden + far, bond: Math.min(100, mount.bond + far / ride.bondM)});
    if (hunt.events.some(v => v.type === 'wound' && v.by === 'monture')) { this.ramAt = this.time + ram.everyS; c.pace *= .62; this.cue('ram', e); }
    const run=this.host?.racing?.run;
    if(run&&run.id===m.id)run.seat={...c,stride:c.stride%(2*PI)};
    if (!mount.down) return word;
    this.up = false; this.fallen = rodeo.harm; c.pace = 0; this.cue('down', e);
    return word;
  }
  /** What it suffers and what heals it, ridden or not. */
  private wounds(m: Mount, events: readonly ExoHuntEvent[], dt: number): {word: MountWord | null; mount: Pick<Mount, 'health' | 'bond' | 'down'>} {
    const s = mountStats(m.kind)!; let {health, bond, down} = m, word: MountWord | null = null;
    if (this.up) for (const v of events) if (v.type === 'hurt' && v.id !== 'monture' && v.id !== 'fall') { health = Math.max(0, health - v.damage * care.share / (1 - care.share)); this.hurtAt = this.time; }
    if (health <= 0 && !down) { down = true; this.hurtAt = this.time; bond = Math.max(0, bond - 6); word = {text: m.name + ' s’effondre · Soignez-la', good: false}; }
    else if (down && this.time - this.hurtAt > care.downS) { down = false; health = Math.max(health, care.riseHealth); word = {text: m.name + ' se relève', good: true}; }
    else if (!down && health < s.health && this.time - this.hurtAt > care.calmS) health = Math.min(s.health, health + care.regenS * dt);
    return {word, mount: {health, bond, down}};
  }
  private alone({e, terrain, radius}: NonNullable<ReturnType<ExoMountSession['place']>>, dt: number, hunt: {events: readonly ExoHuntEvent[]}): MountWord | null {
    const m = this.own, c = this.carry, s = this.stats;
    if (!m || !c || !s) return null;
    let {word, mount} = this.wounds(m, hunt.events, dt);
    const {distance} = rangeTo(e, c.at, radius), was = c.stride;
    if (!mount.down && m.order === 'follow' && !e.underground && distance < whistleReach(m.bond)) this.carry = stepFollow(c, e, follow.nearM, follow.startM, terrain, s, dt, e.ship);
    else { c.pace = 0; c.breath = Math.min(100, c.breath + 8 * dt); }
    const now = this.carry!; this.hooves(was, now.stride, now.at, now.pace, distance);
    // The share of a prey belongs to the one that carried the hunter to it.
    if (!mount.down && distance < care.feedM && hunt.events.some(v => v.type === 'trophy')) {
      mount = {...mount, bond: Math.min(100, mount.bond + care.feedBond), health: Math.min(s.health, mount.health + care.feedHealth)};
      word = {text: m.name + ' partage la prise', good: true}; this.cue('snort', now.at, false);
    }
    if (mount.health !== m.health || mount.bond !== m.bond || mount.down !== m.down) this.register = amend(this.register, m.id, mount);
    return word;
  }
  /** Nobody walks through the flank of a mount. */
  hold(log: SpaceLog, before: ExoPoint) {
    const p = this.place(log);
    if (this.aloft || !this.carry || !p?.e.onFoot || before.lat === p.e.lat && before.lon === p.e.lon) return;
    const {at} = this.carry, d = rangeTo(at, p.e, p.radius), was = rangeTo(at, before, p.radius).distance;
    if (d.distance >= .95 || d.distance >= was) return;
    const q = travel(at, d.bearing, Math.min(.95, was), p.radius); p.e.lat = q.lat; p.e.lon = q.lon;
  }

  // ---- The land that it leaves, and takes back ----

  private withdraw(log: SpaceLog, from: Origin) {
    if (from.type === 'steed') { delete this.wilds[from.site.id]; return; }
    const life = log.biosphere!;
    log.biosphere = {...life, regions: life.regions.map(h => regionId(h) === from.region ? {...h, animals: h.animals.filter(a => a.seed !== from.animal.seed)} : h)};
  }
  private giveBack(log: SpaceLog, c: Carry | null = this.carry) {
    const from = this.rodeo?.from;
    if (!from) return;
    if (from.type === 'steed') { const at = c?.at ?? from.site; this.wilds[from.site.id] = {...wakeSteed(from.site), at: {lat: at.lat, lon: at.lon}, heading: c?.heading ?? 0, mood: 'bolt', until: this.time + wild.boltS, trust: from.trust * .6, reason: 'thrown'}; return; }
    const life = log.biosphere;
    if (!life) return;
    log.biosphere = {...life, regions: life.regions.map(h => regionId(h) === from.region && !h.animals.some(a => a.seed === from.animal.seed) && h.animals.length < 48 ? {...h, animals: [...h.animals, {...from.animal}]} : h)};
  }
  /** A region that wakes again must not bring back a beast that lives in the stable. */
  private sweep(log: SpaceLog, w: ExoWorld) {
    const life = log.biosphere, taken = this.register.mounts.filter(m => m.kind !== STEED && sameExoWorld(m.from, w)).map(m => m.id);
    if (!life || !taken.length || this.swept === life.regions) return;
    const found = (h: typeof life.regions[number], seed: number) => taken.includes(exoResidentId(h, seed));
    if (life.regions.some(h => sameExoWorld(h, w) && h.animals.some(a => found(h, a.seed)))) log.biosphere = {...life, regions: life.regions.map(h => sameExoWorld(h, w) ? {...h, animals: h.animals.filter(a => !found(h, a.seed))} : h)};
    this.swept = log.biosphere!.regions;
  }
  private bench(world?: ExoWorld) { this.sync(world); this.carry = null; this.carried = null; this.up = false; this.rodeo = null; this.wilds = world ? this.wilds : {}; }
  /** The register follows the place of the live mount. */
  private sync(world: ExoWorld | undefined = this.ground?.world) {
    const m = this.own, c = this.carry;
    if (!m?.at || !c || this.carried !== m.id || !world || !sameExoWorld(m.at, world)) return;
    this.register = amend(this.register, m.id, {at: {...m.at, lat: c.at.lat, lon: c.at.lon, heading: wrap(c.heading)}});
  }

  // ---- For the eye and the ear ----

  scene(log: SpaceLog): MountScene {
    const p = this.place(log);
    if (!p) return {beasts: [], rider: null};
    const {e, world, radius} = p, beasts: MountPose[] = [], none = {kick: null, heave: 0, look: 0, trust: 0, down: false, wild: false, ridden: false, tack: true};
    const look = (at: ExoPoint, heading: number, far: number) => { const r = rangeTo(at, e, radius); return r.distance < far ? Math.max(-1, Math.min(1, wrap(r.bearing - heading))) : 0; };
    for (const w of Object.values(this.wilds)) if (rangeTo(e, w.at, radius).distance < 260) beasts.push({...none, id: w.site.id, kind: STEED, from: world, seed: w.site.seed, at: w.at, heading: w.heading, stride: w.stride, pace: w.pace, gait: gaitOf(w.pace, mountStats(STEED)!), tack: false, wild: true, look: w.mood === 'watch' ? look(w.at, w.heading, 40) : 0, trust: w.trust});
    if (this.rodeo && this.carry) {
      const {buck, from, world: home} = this.rodeo, c = this.carry, span = buck.phase === 'warn' ? 1 - buck.left / rodeo.warnS : buck.phase === 'tug' ? 1 : 0;
      beasts.push({...none, id: from.type === 'steed' ? from.site.id : from.id, kind: this.kind, from: home, seed: buck.seed, at: {lat: e.lat, lon: e.lon}, heading: c.heading, stride: c.stride, pace: c.pace, gait: gaitOf(c.pace, mountStats(this.kind)!), ridden: true, tack: false,
        kick: buck.phase === 'rest' ? null : buck.kick, heave: buck.phase === 'warn' ? .45 * span : span, wild: true, trust: buck.calm});
    }
    for (const m of this.register.mounts) {
      const live = m.id === this.carried && this.carry && !this.rodeo ? this.carry : null;
      if (!onWorld(m, world)) continue;
      const at = live ? this.up ? e : live.at : m.at!, heading = live?.heading ?? m.at!.heading, s = mountStats(m.kind)!;
      if (rangeTo(e, at, radius).distance > 260) continue;
      beasts.push({...none, id: m.id, kind: m.kind, from: m.from, seed: m.seed, at: {lat: at.lat, lon: at.lon}, heading, stride: live?.stride ?? 0, pace: live?.pace ?? 0, gait: gaitOf(live?.pace ?? 0, s), ridden: this.up && !!live, down: m.down, look: this.up ? 0 : look(at, heading, 16), trust: 1});
    }
    const s = this.aloft ? mountStats(this.kind) : null, c = this.carry;
    return {winners:this.host?.racing?.winners.map(t=>t.id),offering: this.offering, beasts, rider: s && c ? {id: beasts.find(b => b.ridden)!.id, kind: this.kind, saddle: s.saddle, seatZ: s.seatZ, heading: c.heading, pace: c.pace, gait: gaitOf(c.pace, s), buck: !!this.rodeo} : null};
  }
  readout(log: SpaceLog, hunt: ExoHunt) {
    const p = this.place(log);
    if (!p?.e.onFoot) return null;
    const {e, world, radius} = p, m = this.own, s = this.stats, c = this.carry, turn = (at: ExoPoint) => { const r = rangeTo(e, at, radius); return {distance: r.distance, turn: wrap(r.bearing - e.heading)}; };
    if (this.rodeo) {
      const {buck} = this.rodeo;
      return {wild: null, own: null, offer: null, ride: null, warning: this.warning, buck: {name: mountStats(this.kind)!.name, grip: buck.grip, calm: buck.calm, kick: buck.phase === 'rest' ? null : buck.kick, pull: buck.phase === 'tug', held: buck.held}};
    }
    const herd = Object.values(this.wilds).map(w => ({w, ...turn(w.at)})).sort((a, b) => a.distance - b.distance)[0];
    const quarry = this.up ? null : this.quarry(log, hunt), side = this.beside(log);
    const first = herd && herd.distance < wild.senseM ? {distance: herd.distance, turn: herd.turn, trust: herd.w.trust, mood: herd.w.mood, reason: herd.w.reason, near: herd.distance < wild.noticeM, ready: herd.w.trust >= wild.leapTrust, reach: herd.distance <= wild.offerM} : null;
    return {
      buck: null, warning: this.warning, wild: this.up ? null : first,
      /** What the confirm key would do. */
      offer: side ? side.m.down ? null : {type: 'ride' as const, name: side.m.name} : quarry && (quarry.from.type === 'beast' || quarry.from.trust >= wild.leapTrust) ? {type: 'leap' as const, name: mountStats(quarry.from.type === 'steed' ? STEED : quarry.from.kind)!.name} : null,
      own: !m || !s ? null : {name: m.name, kind: s.name, health: m.health / s.health, bond: m.bond, word: bondWord(m.bond), order: m.order, down: m.down, here: onWorld(m, world), aboard: !m.at, ...(onWorld(m, world) && c && !this.up ? turn(c.at) : {distance: 0, turn: 0})},
      ride: this.up && c && s ? {name: m!.name, pace: c.pace, gait: gaitOf(c.pace, s), breath: c.breath, winded: c.winded, health: m!.health / s.health, way: wrap(c.heading - e.heading)} : null,
    };
  }
  /** Every mount of the stable, for the book. */
  book() {
    this.sync();
    return this.register.mounts.map(m => { const s = mountStats(m.kind)!; return {id: m.id, name: m.name, kind: s.name, label: s.label, steed: m.kind === STEED, active: m.id === this.register.active, health: m.health / s.health, bond: m.bond, word: bondWord(m.bond), ridden: m.ridden, down: m.down, gallop: s.gallop, place: m.at ? exoHuntBody(m.at)?.name ?? m.at.body : 'Dans la soute de la navette', born: exoHuntBody(m.from)?.name ?? m.from.body}; });
  }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.bench(); this.seen = undefined; this.cues = []; this.fallen = 0; this.ashore = 0; this.ground = undefined; }
  persist() {
    this.sync();
    if (this.host) return true;
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(MOUNT_KEY);
      if (current === null && !this.register.mounts.length) return true;
      if (current !== null && !readMounts(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(MOUNT_KEY, text);
      this.failed = false; return true;
    } catch { this.failed = true; return false; }
  }
}
export type MountReadout = NonNullable<ReturnType<ExoMountSession['readout']>>;
export type StableEntry = ReturnType<ExoMountSession['book']>[number];
