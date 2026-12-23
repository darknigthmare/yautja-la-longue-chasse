import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import {blowIn, type ExoHuntEvent} from './exoHunt';
import type {Harm} from './exoNaturalist';
import type {WildTurn} from './exoWildSession';
import {
  TITAN_KEY, fallenNear, fellTitan, girth, inAxis, markTitan, newTitanRegister, newTitans, onTitan, readTitans, sightTitan, stepTitans, titanOf, titanTuning, titansNear,
  type TitanCue, type TitanRegister, type TitanSite, type TitanState, type Titans,
} from './exoTitanRules';
import {titanBuild} from './exoTitans';
import {besideKnot, fallHarm, gripFrame, gripAt, holdNear, letGo, spotWay, perch, stepFall, stepRide, toSpot, type Fall, type Ride} from './exoTitanRide';
import type {Controls} from './simulation';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint} from './exoTerrain';
import tuning from './data/exoHuntTuning.json';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {place, watch, fight, clock, ride: climbing} = titanTuning;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
/** Where the hunter holds, for the drawing: a point and two directions of the body, or a drop beside it. */
export type TitanSeat = {id: string; at: [number, number, number]; out: [number, number, number]; up: [number, number, number]; high: number; limb: boolean; brace: boolean; shaken: boolean; pace: number; travelled: number; drop: boolean};
const idle = {reachM: tuning.blade.range, arc: tuning.blade.halfArcDeg * Math.PI / 180, damage: tuning.blade.damage};
export type TitanScene = {states: TitanState[]; tick: number; seat: TitanSeat | null};
const words: Partial<Record<TitanCue['type'], [string, boolean]>> = {
  warn: ['Le colosse vous a vu · Reculez ou voilez-vous', false], rage: ['Le colosse se retourne contre vous', false], glance: ['La peau tient · Visez les nœuds', false],
  knot: ['Nœud rompu', true], down: ['À terre · Frappez avant qu’il se relève', true], rise: ['Il se relève', false], lost: ['Le colosse vous a perdu', true],
};

/** The same news, heard from its back. */
const ridden: typeof words = {tell: ['Il va se débattre · Agrippez-vous', false], glance: ['La lame glisse · Gagnez le nœud de la nuque', false], stab: ['Nœud de la nuque entamé', true], down: ['Il s’effondre · Frappez encore', true], rage: ['Il vous sent sur lui', false], lost: ['', true]};

/** The colossi of this world around the hunter, and their register. */
export class ExoTitanSession {
  register: TitanRegister;
  readonly locked: boolean;
  private failed = false;
  private titans: Titans = newTitans();
  private seen?: {key: string; at: ExoPoint; fallen: unknown; sites: TitanSite[]};
  private cues: TitanCue[] = [];
  private harm: Harm[] = [];
  private ride: Ride | null = null;
  private drop: Fall | null = null;
  private drive = {forward: 0, right: 0};
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(TITAN_KEY) ?? null; } catch { this.failed = true; }
    const known = readTitans(raw);
    this.locked = !known; this.register = known ?? newTitanRegister();
  }
  get warning() { return this.locked ? 'Registre des colosses illisible par cette version. Il est conservé ; ces relevés ne seront pas enregistrés.' : this.failed ? 'Registre des colosses non enregistré.' : ''; }
  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    return world && e && !e.underground && e.altitude < 1200 ? {world, e, radius: exoHuntBody(world)!.radius} : null;
  }
  private around(log: SpaceLog, world: ExoWorld, e: ExoPoint, jd: number) {
    const body = exoHuntBody(world)!, key = [world.system, world.body, Math.floor(jd)].join('/'), old = this.seen;
    if (old?.key === key && old.fallen === this.register.fallen && rangeTo(old.at, e, body.radius).distance < 60) return old.sites;
    if (!old || old.key.slice(0, old.key.lastIndexOf('/')) !== key.slice(0, key.lastIndexOf('/'))) this.titans = newTitans();
    const terrain = makeTerrain(body, log.exoDigs, world.system, log.exoGalleries);
    const sites = titansNear(this.register, world, e, place.senseM + place.roamM[1] + 60, terrain, jd).map(n => n.site);
    this.seen = {key, at: {lat: e.lat, lon: e.lon}, fallen: this.register.fallen, sites};
    return sites;
  }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  /** A fallen colossus at hand: the confirm key belongs to it. */
  target(log: SpaceLog) { const p = this.place(log); return !!p?.e.onFoot && !!fallenNear(Object.values(this.titans.awake), p.e, p.radius); }

  /** Off the ground: neither beasts nor roots reach the hunter there. */
  get aloft() { return !!this.ride || !!this.drop; }
  get riding() { return !!this.ride; }
  private get mounted() { return this.ride ? this.titans.awake[this.ride.id] : undefined; }
  private offer(log: SpaceLog) {
    const p = this.place(log);
    return p?.e.onFoot && !this.aloft ? holdNear(Object.values(this.titans.awake), p.e, p.radius, this.titans.tick) : null;
  }
  /** Hands on the hide. False when no colossus is within reach. */
  mount(log: SpaceLog) {
    const ride = this.offer(log);
    if (!ride) return false;
    this.ride = ride;
    const p = this.place(log)!; p.e.heading = rangeTo(p.e, this.mounted!.at, p.radius).bearing;
    return true;
  }
  /** The dodge key leaves the back in one leap. */
  leap(log: SpaceLog) {
    const p = this.place(log), s = this.mounted;
    if (!p || !s || !this.ride) return false;
    this.drop = letGo(s, this.ride, this.titans.tick, p.radius, true); this.ride = null;
    return true;
  }
  /** Legs no longer walk the ground: the same keys move along the body. */
  controls(c: Controls): Controls {
    if (!this.aloft) return c;
    this.drive = {forward: c.forward, right: c.right};
    return {...c, forward: 0, right: 0, sprint: false};
  }
  private climb(p: NonNullable<ReturnType<ExoTitanSession['place']>>, log: SpaceLog, ticks: number, brace: boolean): WildTurn | null {
    const {e, radius} = p; let turn: WildTurn | null = null;
    const settle = (at: ExoPoint) => {
      const ship = e.ship, d = ship && rangeTo(ship, at, radius), q = d && d.distance < climbing.shipM ? travel(ship, d.bearing, climbing.shipM, radius) : at;
      e.lat = q.lat; e.lon = q.lon; e.motion = 0;
      e.floor = makeTerrain(exoHuntBody(p.world)!, log.exoDigs, p.world.system, log.exoGalleries).footing(e);
    };
    for (let i = 0; i < ticks && this.aloft; i++) {
      if (this.drop) {
        const {drop} = this; settle(stepFall(drop, e, radius));
        if (drop.high > 0) continue;
        const damage = fallHarm(drop); this.drop = null; this.cues.push({type: 'step', id: drop.id});
        if (damage) { this.harm.push({id: drop.id, damage}); turn = {text: 'Chute de ' + Math.round(drop.from) + ' m', good: false}; }
        continue;
      }
      const r = this.ride!, s = this.mounted;
      if (!s || s.mode === 'dead') { if (s) this.drop = letGo(s, r, this.titans.tick, radius, true); this.ride = null; continue; }
      const end = stepRide(r, s, {...this.drive, heading: e.heading, brace});
      if (end) { this.drop = letGo(s, r, this.titans.tick, radius, end === 'ground'); this.ride = null; if (end === 'thrown') turn = {text: 'Prise lâchée', good: false}; continue; }
    }
    const s = this.mounted;
    if (this.ride && s) settle(perch(s, this.ride, this.titans.tick, radius));
    return turn;
  }
  private seat(log: SpaceLog): TitanSeat | null {
    const p = this.place(log), s = this.mounted, r = this.ride;
    if (this.drop) return {id: this.drop.id, at: [0, 0, 0], out: [0, 0, 1], up: [0, 1, 0], high: this.drop.high, limb: false, brace: false, shaken: false, pace: 0, travelled: 0, drop: true};
    return !p || !s || !r ? null : {id: r.id, at: gripAt(s, r), ...gripFrame(s, r), high: perch(s, r, this.titans.tick, p.radius).high, limb: r.on === 'limb', brace: r.brace, shaken: s.mode === 'strike' && s.attack === 'shake', pace: r.pace, travelled: r.travelled, drop: false};
  }

  step(log: SpaceLog, jd: number, seconds: number, hunt: {events: readonly ExoHuntEvent[]; dodging: boolean; veiled: boolean; sight: number; holding: boolean}): WildTurn | null {
    const p = this.place(log);
    if (!p || !p.e.onFoot) { this.ride = null; this.drop = null; }
    if (!p) { this.titans = newTitans(); this.seen = undefined; return null; }
    const {world, e, radius} = p, sites = this.around(log, world, e, jd), aboard = !e.onFoot;
    const blow = blowIn(hunt.events), weapon = aboard ? undefined : blow?.weapon, struck = blow?.struck, cut = blow?.weapon === 'blade', arm = blow ?? idle;
    const mounted = this.mounted, r = this.ride, turned = mounted?.heading;
    if (r && !mounted) this.ride = null;
    const rider = r && mounted ? {id: r.id, spot: toSpot(mounted, r) <= climbing.spotM, knot: besideKnot(mounted, r, radius, this.titans.tick)} : undefined;
    if (rider && cut) r!.grip -= climbing.drain.stab * arm.damage / idle.damage;
    const next = stepTitans(this.titans, seconds, {rider, at: e, still: !aboard && !e.motion, dodging: hunt.dodging, veiled: hunt.veiled || aboard, sight: hunt.sight, sites, radius,
      strike: struck && !rider ? undefined : weapon, reachM: arm.reachM, arc: arm.arc, damage: arm.damage, holding: hunt.holding});
    const ticks = next.titans.tick - this.titans.tick;
    this.titans = next.titans;
    // The eyes turn with the beast.
    if (rider && turned !== undefined) e.heading = wrap(e.heading + wrap(next.titans.awake[rider.id].heading - turned));
    const fell = this.aloft ? this.climb(p, log, ticks, hunt.holding) : null;
    this.harm.push(...next.harm); this.cues.push(...next.cues);
    if (this.cues.length > 32) this.cues.splice(0, this.cues.length - 32);
    let turn = fell;
    for (const {type, id} of next.cues) {
      const s = next.titans.awake[id], say = rider && ridden[type] || words[type];
      if (say?.[0]) turn = {text: say[0], good: say[1]};
      if (type === 'fall') { this.register = fellTitan(this.register, s.site, jd); turn = {text: titanOf(s.site).name + ' · Colosse abattu', good: true}; }
    }
    const {watching, taking} = next.titans;
    if (watching && watching.ticks >= watch.ticks) {
      const {site} = next.titans.awake[watching.id], after = sightTitan(this.register, world, site.lineage, jd);
      if (after !== this.register) { this.register = after; turn = {text: titanOf(site).name + ' · Colosse observé, inscrit au registre', good: true}; }
    }
    if (taking && taking.ticks >= fight.holdTicks) {
      const s = next.titans.awake[taking.id]; s.marked = true; next.titans.taking = null; this.register = markTitan(this.register, s.site.id);
      turn = {text: 'Marque prélevée · ' + titanOf(s.site).name, good: true, kits: fight.kits, charge: fight.charge};
    }
    return turn;
  }
  /** Nobody walks through a leg. */
  hold(log: SpaceLog, before: ExoPoint) {
    const p = this.place(log);
    if (this.aloft || !p?.e.onFoot || before.lat === p.e.lat && before.lon === p.e.lon) return;
    const {e, radius} = p, keep = (q: ExoPoint, m: number) => {
      const d = rangeTo(q, e, radius), was = rangeTo(q, before, radius).distance;
      if (d.distance >= m || d.distance >= was) return;
      const edge = travel(q, d.bearing, Math.min(m, was), radius); e.lat = edge.lat; e.lon = edge.lon;
    };
    for (const s of Object.values(this.titans.awake)) {
      if (s.site.aloft || rangeTo(e, s.at, radius).distance > girth(s) + 6) continue;
      const b = titanBuild(titanOf(s.site)), {size} = s.site;
      if (s.mode === 'dead' || s.mode === 'down') keep(s.at, b.radius * size * .55 + fight.bodyM);
      else if (!b.limbs.length) keep(s.at, (s.site.roam ? .9 : 1.05) * size + fight.bodyM);
      else for (const m of b.limbs) keep(onTitan(s, m.sole[0], m.sole[2], radius), m.r * size * 1.05 + fight.bodyM);
    }
  }
  /** The landing gear never comes down on a colossus. */
  under(log: SpaceLog) {
    const p = this.place(log);
    return !!p && Object.values(this.titans.awake).some(s => rangeTo(p.e, s.at, p.radius).distance < girth(s) + 14);
  }
  /** Distance to the flank of a colossus in the axis, for a spear. */
  ahead(log: SpaceLog, far = 0) {
    const p = this.place(log), reach = Math.max(far, tuning.throw.range);
    if (!p?.e.onFoot || this.aloft) return;
    const n = this.near(log, reach + 40).find(({s}) => s.mode !== 'dead' && inAxis(s, p.e, p.radius));
    return n && Math.max(0, n.distance - girth(n.s));
  }
  private near(log: SpaceLog, reach: number) {
    const p = this.place(log);
    if (!p) return [];
    const list = Object.values(this.titans.awake);
    return list.map(s => ({s, ...rangeTo(p.e, s.at, p.radius)})).filter(n => n.distance < reach).sort((a, b) => a.distance - b.distance);
  }
  scene(log: SpaceLog): TitanScene { return {states: this.near(log, place.drawM).map(n => n.s), tick: this.titans.tick + this.titans.units * clock.hz / clock.unitsPerSecond, seat: this.seat(log)}; }
  readout(log: SpaceLog) {
    const p = this.place(log), {watching, taking, tick} = this.titans, [first] = this.near(log, place.senseM), live = this.near(log, place.senseM).find(n => this.ride ? n.s.site.id === this.ride.id : n.s.mode !== 'dead') ?? first;
    if (!p?.e.onFoot || !live) return null;
    const {s, distance, bearing} = live, l = titanOf(s.site), body = fallenNear(Object.values(this.titans.awake), p.e, p.radius), known = this.register.seen.some(r => r.lineage === l.id), b = titanBuild(l);
    return {name: l.name, label: l.label, note: l.note, known, distance, turn: wrap(bearing - p.e.heading), tall: Math.round((b.tall * s.site.size + s.site.aloft) / 5) * 5, mode: s.mode,
      /** The card opens in front of it, or as soon as it fights. */
      near: s.mode !== 'dead' && (s.angry || s.mode === 'down' || inAxis(s, p.e, p.radius)), knots: s.knots.map(k => k / fight.nodeHp), core: s.core / fight.coreHp, left: s.mode === 'down' ? (s.until - tick) / clock.hz : 0,
      watch: watching && !this.register.seen.some(r => r.lineage === titanOf(this.titans.awake[watching.id].site).id) ? watching.ticks / watch.ticks : 0,
      grab: !body && !!this.offer(log),
      ride: this.ride ? {grip: this.ride.grip / 100, brace: this.ride.brace, warn: s.attack === 'shake' && (s.mode === 'tell' || s.mode === 'strike'), limb: this.ride.on === 'limb', spot: toSpot(s, this.ride), master: s.master / climbing.masterHp, reach: toSpot(s, this.ride) <= climbing.spotM,
        turn: wrap(spotWay(s, this.ride) - p.e.heading)} : null,
      gather: body ? {name: titanOf(body.site).name, progress: (taking?.ticks ?? 0) / fight.holdTicks} : null, warning: this.warning};
  }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.ride = null; this.drop = null; this.titans = newTitans(); this.seen = undefined; this.cues = []; this.harm = []; }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(TITAN_KEY);
      if (current === null && !this.register.seen.length && !this.register.fallen.length) return true;
      if (current !== null && !readTitans(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(TITAN_KEY, text);
      this.failed = false; return true;
    } catch { this.failed = true; return false; }
  }
}
export type TitanReadout = NonNullable<ReturnType<ExoTitanSession['readout']>>;
