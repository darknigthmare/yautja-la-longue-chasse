import {exoHuntBody, exoNiche, exoProtection, sameExoWorld, type ExoWorld} from './exoBestiary';
import type {ExoHunt, ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {ecologyOf} from './exoLineages';
import {
  BREEDS, HOUND_KEY, activeHound, amendHound, answerKennel, bayPost, bayTime, houndHere, houndTuning, houndWord, newHoundRegister, packOf, readHounds, trot, whistleCarries,
  type Breed, type Hound, type HoundOrder, type HoundPresence, type HoundRegister, type KennelAction,
} from './exoHounds';
import type {HoundMood} from './ExoHoundModel';
import {mountTuning, type Carry} from './exoMounts';
import {exoResidentId} from './exoTrophies';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {breeds, heel, seek, bay, guard, care, clock, pack} = houndTuning, {PI} = Math;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type HoundWord = {text: string; good: boolean};
export type HoundCue = {type: 'step' | 'bark' | 'growl' | 'whine' | 'pant' | 'whistle' | 'bite'; at: ExoPoint; near: boolean; breed: Breed};
/** One hound to draw. */
export type HoundPose = {id: string; breed: Breed; seed: number; at: ExoPoint; heading: number; stride: number; pace: number; mood: HoundMood; snap: number; look: number; nose: boolean; health: number; /** The spear of the hunter across its jaws. */ carries: boolean};
export type HoundScene = {hounds: HoundPose[]};
type Prey = {id: string; at: ExoPoint; seen: ExoPoint; name: string; beast: boolean};
type Task = {order: HoundOrder; prey: string | null; name: string; /** Nose down, standing before it, or at its throat. */ state: 'go' | 'trail' | 'point' | 'bay' | 'fetch' | 'back'; left: number};
/** One of those that run behind the first. */
type Mate = {id: string; c: Carry; breakAt: number; hurtAt: number; snapped: number};
const idle = (order: HoundOrder): Task => ({order, prey: null, name: '', state: 'go', left: 0});
const fresh = (at: ExoPoint, heading: number): Carry => ({at: {lat: at.lat, lon: at.lon}, heading, pace: 0, stride: 0, breath: 100, winded: false});

/** Grown beasts worth a hunt. The young, the mothers and the peoples are never sought. Only a species already read by the mask is named. */
export function quarryOf(log: SpaceLog, w: ExoWorld, from: ExoPoint, reach: number, radius: number, catalogue: ExoHunt['save']['catalogue']): (Prey & {distance: number; bearing: number})[] {
  const life = exoHuntBody(w)!.biome, out: (Prey & {distance: number; bearing: number})[] = [];
  for (const h of log.biosphere?.regions ?? []) if (sameExoWorld(h, w)) for (const a of h.animals) {
    if (!(a.energy > 0) || exoProtection(w, a) !== 'worthy') continue;
    const r = rangeTo(from, a, radius); if (r.distance > reach) continue;
    const niche = exoNiche(w, a);
    out.push({id: exoResidentId(h, a.seed), at: a, seen: {lat: a.lat, lon: a.lon}, name: catalogue.some(s => sameExoWorld(s, w) && s.sightings.some(v => v.niche === niche)) ? ecologyOf(w, life).beasts[niche].name : 'Espèce inconnue', beast: niche === 'stalker' || niche === 'alpha', ...r});
  }
  return out.sort((a, b) => a.distance - b.distance);
}

/** The kennel of the hunter, and the hound that walks beside them. */
export class ExoHoundSession {
  private readonly legacy:HoundRegister|null;
  private standalone:HoundRegister;
  private host?:{kennel?:HoundRegister};
  get locked(){return !this.host&&!this.legacy;}
  get register(){return this.host?.kennel??this.standalone;}
  set register(next:HoundRegister){
    if(this.host)this.host.kennel=next;
    else this.standalone=next;
  }
  /** Only a pre-slot game resumed locally can inherit the old profile.
   * Neither an imported voyage nor a fresh one writes over those bytes. */
  bind(state:{kennel?:HoundRegister},local=false){
    this.reset();this.time=0;this.failed=false;
    this.host=state;
    state.kennel??=local&&this.legacy?structuredClone(this.legacy):newHoundRegister();
    this.task=idle(this.own?.order??'heel');
  }
  private failed = false;
  private time = 0;
  private ground?: {key: unknown[]; terrain: ExoTerrain; world: ExoWorld};
  private carry: Carry | null = null;
  private carried: string | null = null;
  private task: Task = idle('heel');
  private ashore = 0;
  private hurtAt = 0;
  /** What the hunter has read with the mask: the hound names no other beast. */
  private catalogue: ExoHunt['save']['catalogue'] = [];
  private breakAt = 0;
  /** Out of breath until then: it no longer corners anything. */
  private spent = 0;
  private snapped = 0;
  private barked = 0;
  private cues: HoundCue[] = [];
  private mates: Mate[] = [];
  /** The one that will break the next charge. */
  private shield = '';
  private hunted: ExoPoint | null = null;

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(HOUND_KEY) ?? null; } catch { this.failed = true; }
    const known = readHounds(raw);
    this.legacy=known;this.standalone=known?structuredClone(known):newHoundRegister();
  }
  get warning() { return this.locked ? 'Registre du chenil illisible par cette version. Il est conservé ; ces chiens ne seront pas enregistrés.' : this.failed ? 'Registre du chenil non enregistré.' : ''; }
  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e) { this.ground = undefined; return null; }
    const key = [world.system, world.body, log.exoDigs, log.exoDigs?.reduce((n, d) => n + d.depth, 0), log.exoGalleries, log.exoGalleries?.reduce((n, d) => n + d.sections, 0)];
    if (!this.ground || key.some((k, i) => k !== this.ground!.key[i])) this.ground = {key, world, terrain: makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries)};
    return {e, world, terrain: this.ground.terrain, radius: this.ground.terrain.radius};
  }
  /** One of them is ready to answer. */
  get led() { return !!this.own; }
  private get own() { return activeHound(this.register); }
  private cue(type: HoundCue['type'], at: ExoPoint, near = false) { const h = this.own; if (h && this.cues.length < 32) this.cues.push({type, at: {lat: at.lat, lon: at.lon}, near, breed: h.breed}); }
  private get out() { return new Set(this.mates.map(m => m.id)); }
  private known(id: string) { return this.register.hounds.find(h => h.id === id)!; }
  private set(change: Partial<Hound>) { const h = this.own; if (h) this.register = amendHound(this.register, h.id, change); }

  // ---- Orders ----

  private quarry(log: SpaceLog, w: ExoWorld, from: ExoPoint, reach: number, radius: number) { return quarryOf(log, w, from, reach, radius, this.catalogue); }
  private ready(log: SpaceLog): {word: HoundWord} | {p: NonNullable<ReturnType<ExoHoundSession['place']>>; h: Hound; c: Carry} {
    const p = this.place(log), h = this.own, no = (text: string) => ({word: {text, good: false}});
    if (!p?.e.onFoot) return no('');
    if (!h) return no(this.register.hounds.length ? 'Aucun chien avec vous · Carnet, page Chenil' : 'Chenil vide · Carnet, page Chenil');
    if (!h.at) { this.ashore = 9; return no(h.name + ' · Appelé hors de la navette'); }
    if (!houndHere(h, p.world) || !this.carry) return no(h.name + ' est resté sur ' + (exoHuntBody(h.at)?.name ?? h.at.body));
    if (h.down) return no(h.name + ' est à terre · Allez le soigner');
    this.cue('whistle', p.e, true);
    const {distance} = rangeTo(p.e, this.carry.at, p.radius);
    return distance > whistleCarries(h.bond) ? no(h.name + ' n’entend pas · ' + Math.round(distance) + ' m') : {p, h, c: this.carry};
  }
  order(log: SpaceLog, order: HoundOrder): HoundWord {
    const r = this.ready(log);
    if ('word' in r) return r.word;
    const {p, h, c} = r;
    if (order === 'heel' || order === 'stay' || order === 'guard') {
      this.task = idle(order); this.set({order});
      return {text: h.name + (order === 'heel' ? ' · Au pied' : order === 'stay' ? ' · Attend ici' : ' · Vous garde'), good: true};
    }
    if (p.e.underground) return {text: 'Pas de piste sous la terre', good: false};
    if (order === 'flush') {
      if (this.time < this.spent) return {text: h.name + ' reprend son souffle · ' + Math.ceil(this.spent - this.time) + ' s', good: false};
      const near = this.quarry(log, p.world, p.e, breeds[h.breed].trailM, p.radius), aimed = near.filter(q => q.distance < 90 && Math.abs(wrap(q.bearing - p.e.heading)) < .3)[0];
      const prey = aimed ?? near.find(q => q.id === this.task.prey) ?? near[0];
      if (!prey) return {text: 'Aucune bête adulte à portée', good: false};
      this.task = {order, prey: prey.id, name: prey.name, state: 'go', left: this.breath(h)}; this.cue('bark', c.at);
      return {text: h.name + ' · Débusque · ' + prey.name, good: true};
    }
    this.task = {...idle('seek'), state: 'trail'}; this.cue('growl', c.at);
    return {text: h.name + ' · Cherche', good: true};
  }
  /** One key for the usual talk: seek, then flush what was found, and the whistle that calls off the chase. */
  signal(log: SpaceLog): HoundWord {
    const {order, state} = this.task;
    return this.order(log, order === 'flush' ? 'heel' : order === 'seek' ? state === 'point' ? 'flush' : 'heel' : 'seek');
  }
  /** The other key: at heel, on guard, waiting here. */
  shift(log: SpaceLog): HoundWord { const {order} = this.task; return this.order(log, order === 'heel' ? 'guard' : order === 'guard' ? 'stay' : 'heel'); }
  /** Several share the work: the beast is held for longer. */
  private breath(h: Hound) { return bayTime(h) * (1 + pack.bayMore * this.mates.filter(m => !this.known(m.id).down).length); }
  /** The hound at hand: one that is down comes before one that only bleeds. */
  private beside(log: SpaceLog): {h: Hound; at: ExoPoint} | null {
    const p = this.place(log), lead = this.own;
    if (!p?.e.onFoot || !lead || !this.carry || p.e.underground) return null;
    const near = [{h: lead, at: this.carry.at}, ...this.mates.map(m => ({h: this.known(m.id), at: m.c.at}))].filter(v => {
      const {distance, bearing} = rangeTo(p.e, v.at, p.radius);
      return distance <= care.nearM && (distance < .6 || Math.abs(wrap(bearing - p.e.heading)) < 1.35);
    });
    return near.sort((a, b) => Number(b.h.down) - Number(a.h.down) || a.h.health - b.h.health)[0] ?? null;
  }
  /** Down at the hunter's feet it comes first; a lighter wound waits for the hunter's own. */
  hurt(log: SpaceLog, whole: boolean) { const h = this.beside(log)?.h; return !!h && (h.down || whole && h.health < breeds[h.breed].health * .92); }
  /** A dressing for the hound at hand. False when it needs none. */
  tend(log: SpaceLog) {
    const v = this.beside(log), h = v?.h, most = h ? breeds[h.breed].health : 0;
    if (!h || h.health >= most && !h.down) return false;
    this.register = amendHound(this.register, h.id, {health: Math.min(most, h.health + care.kit), down: false, bond: Math.min(100, h.bond + 2)}); this.cue('pant', v!.at, true);
    return true;
  }
  kennel(a: KennelAction, takes: number, jd: number) {
    const before = this.register; this.sync();
    this.register = answerKennel(this.register, a, {takes, jd});
    if (JSON.stringify(this.register) === JSON.stringify(before)) return false;
    const h = this.own;
    if (!h?.at || this.carried !== h.id) { this.carry = null; this.carried = null; this.task = idle(h?.order ?? 'heel'); }
    return true;
  }

  // ---- The clock ----

  /** What the rules of the hunt must know of it, before they turn. */
  presence(log: SpaceLog): HoundPresence | undefined {
    const h = this.own, c = this.carry, p = this.place(log);
    if (!h || !c || h.down || !p || !houndHere(h, p.world) || !p.e.onFoot) return undefined;
    // The first one with breath left stands in the way of the next charge.
    const fit = this.time >= this.breakAt ? {id: h.id, at: c.at} : this.mates.filter(m => this.time >= m.breakAt && !this.known(m.id).down).map(m => ({id: m.id, at: m.c.at}))[0], guards = this.task.order === 'guard' && !!fit;
    this.shield = guards ? fit.id : '';
    return {at: guards ? fit.at : c.at, bays: this.task.state === 'bay' ? this.task.prey : null, guards};
  }
  step(log: SpaceLog, dt: number, hunt: {events: readonly ExoHuntEvent[]; state: ExoHunt}): HoundWord | null {
    const p = this.place(log); this.time += dt; this.snapped = Math.max(0, this.snapped - dt * 2.4);
    this.catalogue = hunt.state.save.catalogue;
    this.rest(dt);
    if (!p) { this.bench(); return null; }
    const {e, world, radius} = p, h = this.own;
    if (!h) { this.carry = null; this.carried = null; return null; }
    if (h.at && !houndHere(h, world)) { this.carry = null; this.carried = null; return null; }
    if (h.at && (!this.carry || this.carried !== h.id)) { this.carry = fresh(h.at, h.at.heading); this.carried = h.id; this.task = idle(h.order); }
    if (!e.onFoot) {
      this.ashore = 0;
      if (h.at && this.carry && e.phase === 'landed' && rangeTo(e, this.carry.at, radius).distance < heel.shipM) {
        // Even a wounded one is carried aboard when it lies near the ramp.
        const many = this.mates.length;
        this.set({at: null}); this.carry = null; this.carried = null; this.mates = []; this.task = idle(h.order);
        return {text: many ? 'La meute remonte à bord' : h.name + (h.down ? ' · Porté à bord' : ' · À bord'), good: true};
      }
      return null;
    }
    if (!h.at) return this.disembark(p, h, dt);
    const c = this.carry!, most = breeds[h.breed].health; let word: HoundWord | null = null, {health, bond, down} = h;
    if (hunt.events.some(v => v.type === 'defeat')) { this.task = idle('heel'); }
    for (const v of hunt.events) {
      if ('by' in v && v.by && (v.type === 'snapped' || v.type === 'broken' || v.type === 'bayed')) continue; // a hunter of the party did it
      const mate = v.type === 'broken' ? this.mates.find(m => m.id === this.shield) : v.type === 'snapped' ? this.bitten() : undefined;
      if (mate && (v.type === 'snapped' || v.type === 'broken')) { word = this.wound(mate, v.harm, v.type === 'broken') ?? word; continue; }
      if (v.type === 'snapped' || v.type === 'broken') {
        health = Math.max(0, health - v.harm); this.hurtAt = this.time;
        if (v.type === 'broken') { this.snapped = 1; this.breakAt = this.time + breeds[h.breed].breakS; bond = Math.min(100, bond + .6); this.cue('bite', c.at); word = {text: h.name + ' brise la charge', good: true}; }
        else { this.snapped = .8; this.cue('bite', c.at); }
      }
      if (v.type === 'bayed' && v.id === this.task.prey) word = {text: h.name + ' tient la bête aux abois', good: true};
      // The share of a prey belongs to the one that found it.
      if (v.type === 'trophy' && !down && rangeTo(e, c.at, radius).distance < care.feedM) { bond = Math.min(100, bond + care.feedBond); health = Math.min(most, health + care.feedHealth); word = {text: h.name + ' reçoit sa part', good: true}; this.cue('pant', c.at); }
      if (v.type === 'fall' && this.task.prey) { this.task = idle('heel'); bond = Math.min(100, bond + 2); }
    }
    if (health <= 0 && !down) { down = true; bond = Math.max(0, bond - care.downBond); this.task = idle('heel'); this.cue('whine', c.at); word = {text: h.name + ' est à terre · Allez le soigner', good: false}; }
    else if (down && this.time - this.hurtAt > care.riseS) { down = false; health = Math.max(health, care.riseHealth); word = {text: h.name + ' se relève', good: true}; }
    else if (!down && health < most && this.time - this.hurtAt > care.calmS) health = Math.min(most, health + care.regenS * dt);
    if (health !== h.health || bond !== h.bond || down !== h.down) this.set({health, bond, down});
    if (down) { c.pace = 0; return this.follow(p, dt) ?? word; }
    const was = c.stride;
    word = this.act(p, log, this.own!, dt, hunt.state) ?? word;
    const now = this.carry!, far = rangeTo(e, now.at, radius).distance;
    if (far < 45 && Math.floor(was * 2 / PI) !== Math.floor(now.stride * 2 / PI)) this.cue('step', now.at, far < 3);
    if (this.time > this.barked && this.task.state === 'bay') { this.barked = this.time + 1.16 / (1 + .5 * this.mates.length); this.cue('bark', this.mates[Math.floor(this.time * 3) % (this.mates.length + 1)]?.c.at ?? now.at); }
    return this.follow(p, dt) ?? word;
  }

  // ---- The pack ----

  /** The beast answers whoever is nearest to its teeth, each in turn. */
  private bitten() { const n = this.mates.filter(m => !this.known(m.id).down), i = Math.floor(this.time / 1.7) % (n.length + 1); return i ? n[i - 1] : undefined; }
  private wound(m: Mate, harm: number, broke: boolean): HoundWord | null {
    const h = this.known(m.id), health = Math.max(0, h.health - harm), down = health <= 0;
    m.hurtAt = this.time; m.snapped = 1; if (broke) m.breakAt = this.time + breeds[h.breed].breakS;
    this.register = amendHound(this.register, m.id, {health, down, bond: Math.max(0, Math.min(100, h.bond + (broke ? .6 : 0) - (down ? care.downBond : 0)))});
    this.cue(down ? 'whine' : 'bite', m.c.at);
    return down ? {text: h.name + ' est à terre · Allez le soigner', good: false} : broke ? {text: h.name + ' brise la charge', good: true} : null;
  }
  /** Beside the first at heel, behind it on a trail, all around the beast at bay. */
  private follow({e, terrain, radius}: NonNullable<ReturnType<ExoHoundSession['place']>>, dt: number): HoundWord | null {
    const lead = this.own!, c = this.carry!, t = this.task, kin = packOf(this.register, this.out); let word: HoundWord | null = null;
    this.mates = this.mates.filter(m => kin.some(h => h.id === m.id));
    if (e.underground) { for (const m of this.mates) m.c.pace = 0; return null; }
    kin.forEach((h, i) => {
      const side = i % 2 ? 1 : -1; let m = this.mates.find(v => v.id === h.id);
      if (!m) {
        // They come out behind the first, on ground that holds them.
        const q = travel(c.at, wrap(c.heading + side * 2.3), pack.sideM, radius);
        if (terrain.builtOver(q) || !terrain.step(c.at, q, false).allowed) return;
        m = {id: h.id, c: fresh(q, c.heading), breakAt: 0, hurtAt: 0, snapped: 0}; this.mates.push(m);
        if (this.mates.length === kin.length) word = {text: 'La meute est au complet · ' + (kin.length + 1) + ' chiens', good: true};
      }
      m.snapped = Math.max(0, m.snapped - dt * 2.4);
      const b = breeds[h.breed], most = b.health, was = m.c.stride; let {health, down} = h;
      if (down && this.time - m.hurtAt > care.riseS) { down = false; health = Math.max(health, care.riseHealth); word = {text: h.name + ' se relève', good: true}; }
      else if (!down && health < most && this.time - m.hurtAt > care.calmS) health = Math.min(most, health + care.regenS * dt);
      if (health !== h.health || down !== h.down) this.register = amendHound(this.register, h.id, {health, down});
      if (down || t.order === 'stay') { m.c.pace = 0; return; }
      const run = b.runMps * (health < most * .35 ? .6 : 1), prey = t.order === 'flush' && !lead.down ? this.hunted : null;
      const from = prey ? rangeTo(prey, c.at, radius).bearing : 0, goal = prey ? travel(prey, wrap(from + side * pack.bayArc), bay.standM + .5, radius) :
        t.order === 'heel' || t.order === 'guard' ? travel(e, wrap(e.heading + PI + side * (t.order === 'guard' ? 1.9 : .8)), heel.nearM + .4, radius) : travel(c.at, wrap(c.heading + side * 2.3), pack.sideM * 1.3, radius);
      m.c = trot(m.c, goal, .7, prey ? 1 : 2.2, terrain, h.breed, dt, run, e.ship);
      if (prey && m.c.pace < .8) m.c.heading = turned(m.c.heading, rangeTo(m.c.at, prey, radius).bearing, 6 * dt);
      const far = rangeTo(e, m.c.at, radius).distance;
      if (far < 45 && Math.floor(was * 2 / PI) !== Math.floor(m.c.stride * 2 / PI)) this.cue('step', m.c.at, far < 3);
    });
    return word;
  }
  /** Boxes, dressings and warmth: every hound aboard mends, whether it goes out or not. */
  private rest(dt: number) {
    const {out} = this, home = (h: Hound) => !h.at && !out.has(h.id);
    if (this.register.hounds.some(h => home(h) && (h.down || h.health < breeds[h.breed].health)))
      this.register = {...this.register, hounds: this.register.hounds.map(h => { if (!home(h)) return h; const health = Math.min(breeds[h.breed].health, h.health + care.kennelS * dt); return {...h, health, down: h.down && health < care.riseHealth}; })};
  }
  private disembark({e, world, terrain, radius}: NonNullable<ReturnType<ExoHoundSession['place']>>, h: Hound, dt: number): HoundWord | null {
    if (e.underground || !e.ship || h.down) return null;
    this.ashore += dt;
    if (this.ashore < clock.ashoreS) return null;
    for (const side of [-PI / 2, PI / 2, PI]) {
      const q = travel(e.ship, wrap(e.ship.heading + side), mountTuning.ride.shipM + 1.4, radius);
      if (terrain.builtOver(q)) continue;
      const at = {...world, lat: q.lat, lon: q.lon, heading: wrap(e.ship.heading + side)};
      this.set({at, order: 'heel'}); this.carry = fresh(at, at.heading); this.carried = h.id; this.ashore = 0; this.task = idle('heel'); this.cue('pant', at);
      return {text: h.name + ' saute de la navette', good: true};
    }
    return null;
  }
  private act({e, world, terrain, radius}: NonNullable<ReturnType<ExoHoundSession['place']>>, log: SpaceLog, h: Hound, dt: number, hunt: ExoHunt): HoundWord | null {
    this.hunted = null;
    const c = this.carry!, t = this.task, b = breeds[h.breed], away = rangeTo(e, c.at, radius).distance, weak = h.health < b.health * .35 ? .6 : 1, run = b.runMps * weak;
    const go = (goal: ExoPoint, stop: number, start: number, most: number) => { this.carry = trot(c, goal, stop, start, terrain, h.breed, dt, most, e.ship); };
    if (t.order === 'stay') { c.pace = 0; return null; }
    if (t.order === 'heel' || t.order === 'guard') {
      if (away > heel.loseM || e.underground) { c.pace = 0; return null; }
      const near = t.order === 'guard' ? guard : heel;
      // On guard it walks ahead, on the side of whatever threatens.
      const foe = t.order === 'guard' ? this.quarry(log, world, e, 60, radius).find(q => hunt.actors[q.id] && hunt.actors[q.id].mode !== 'lost' && hunt.actors[q.id].mode !== 'flee') : undefined;
      const goal = foe ? travel(e, foe.bearing, Math.min(foe.distance * .5, 5), radius) : e;
      if (foe && this.time > this.barked) { this.barked = this.time + 2.6; this.cue('growl', c.at); }
      go(goal, foe ? .8 : near.nearM, foe ? 1.4 : near.startM, run);
      return null;
    }
    // A spear left in the ground comes back between the teeth.
    if (t.order === 'seek' && b.fetch && hunt.spear && hunt.spear.home === undefined && (t.state === 'fetch' || t.state === 'back' || rangeTo(e, hunt.spear, radius).distance > seek.spearM)) {
      if (t.state !== 'back') {
        this.task = {...t, state: 'fetch', name: 'La lance'}; go(hunt.spear, seek.fetchM * .6, seek.fetchM * .7, run);
        if (rangeTo(this.carry!.at, hunt.spear, radius).distance <= seek.fetchM) { this.task = {...t, state: 'back', name: 'La lance'}; this.snapped = .5; }
        return null;
      }
      go(e, 1, 1.4, run); hunt.spear = {...hunt.spear, ...this.carry!.at};
      return null;
    }
    if (t.state === 'fetch' || t.state === 'back') { this.task = idle('heel'); if (hunt.spear || t.state === 'fetch') return null; this.set({order: 'heel', bond: Math.min(100, h.bond + .5)}); return {text: h.name + ' rapporte la lance', good: true}; }
    if (away > seek.giveUpM) { this.task = idle('heel'); return {text: h.name + ' revient', good: true}; }
    const around = this.quarry(log, world, c.at, t.prey ? b.trailM * 1.4 : b.trailM, radius), prey = t.prey ? around.find(q => q.id === t.prey) : around[0];
    if (!prey) { this.task = idle('heel'); return {text: t.prey ? h.name + ' a perdu la piste' : h.name + ' ne sent rien ici', good: false}; }
    if (t.order === 'seek') {
      const there = prey.distance <= seek.pointM;
      if (!there) { this.task = {...t, prey: prey.id, name: prey.name, state: 'trail'}; go(prey.at, seek.pointM * .9, seek.pointM * .95, seek.noseMps); return null; }
      c.pace = 0; c.heading = turned(c.heading, prey.bearing, 3 * dt);
      if (t.state === 'point') return null;
      this.task = {...t, prey: prey.id, name: prey.name, state: 'point'}; this.cue('growl', c.at);
      return {text: h.name + ' marque · ' + prey.name + ' · Y pour débusquer', good: true};
    }
    // Cornering: wide around the beast, then close, between it and its way out.
    this.hunted = {lat: prey.at.lat, lon: prey.at.lon};
    const post = bayPost(c.at, prey.at, e, radius), left = t.left - (t.state === 'bay' ? dt : 0);
    if (left <= 0) {
      this.task = idle('heel'); this.spent = this.time + bay.breathS;
      return {text: h.name + ' n’en peut plus · Il lâche la bête', good: false};
    }
    go(post.goal, .5, .9, run);
    const close = rangeTo(this.carry!.at, prey.at, radius);
    if (this.carry!.pace < .8 && close.distance < bay.reachM) this.carry!.heading = turned(this.carry!.heading, close.bearing, 6 * dt);
    const holds = close.distance <= bay.reachM && (post.there || t.state === 'bay');
    if (holds && t.state !== 'bay') this.set({bond: Math.min(100, h.bond + bay.bondS)});
    this.task = {...t, left, state: holds ? 'bay' : 'go'};
    return null;
  }
  /** Nobody walks through a hound. */
  hold(log: SpaceLog, before: ExoPoint) {
    const p = this.place(log);
    if (!this.carry || !p?.e.onFoot || p.e.underground || before.lat === p.e.lat && before.lon === p.e.lon) return;
    for (const c of [this.carry, ...this.mates.map(m => m.c)]) {
      const d = rangeTo(c.at, p.e, p.radius), was = rangeTo(c.at, before, p.radius).distance;
      if (d.distance >= .6 || d.distance >= was) continue;
      // A light body gives way instead of blocking its hunter.
      const q = travel(p.e, wrap(d.bearing + PI), .62, p.radius); if (p.terrain.step(c.at, q, false).allowed) c.at = {lat: q.lat, lon: q.lon};
    }
  }
  private bench() { this.sync(); this.mates = []; this.carry = null; this.carried = null; this.task = idle(this.own?.order ?? 'heel'); }
  private sync() {
    const h = this.own, c = this.carry;
    if (!h?.at || !c || this.carried !== h.id) return;
    this.set({at: {...h.at, lat: c.at.lat, lon: c.at.lon, heading: wrap(c.heading)}});
  }

  // ---- For the eye and the ear ----

  private mood(h: Hound): HoundMood {
    const {order, state} = this.task;
    return h.down ? 'down' : state === 'bay' ? 'bay' : state === 'point' ? 'point' : order === 'stay' ? 'sit' : 'stand';
  }
  scene(log: SpaceLog): HoundScene {
    const p = this.place(log), h = this.own, c = this.carry;
    if (!p || !h || !c || !houndHere(h, p.world) || rangeTo(p.e, c.at, p.radius).distance > 420) return {hounds: []};
    const r = rangeTo(c.at, p.e, p.radius), {state} = this.task;
    return {hounds: [{id: h.id, breed: h.breed, seed: h.seed, at: {...c.at}, heading: c.heading, stride: c.stride, pace: c.pace, mood: this.mood(h), snap: this.snapped, look: state === 'go' && r.distance < 14 && c.pace < .3 ? Math.max(-1, Math.min(1, wrap(r.bearing - c.heading))) : 0,
      nose: state === 'trail', health: h.health / breeds[h.breed].health, carries: state === 'back'},
    ...this.mates.map(m => { const k = this.known(m.id), bays = state === 'bay' && !k.down, to = rangeTo(m.c.at, p.e, p.radius); return {id: k.id, breed: k.breed, seed: k.seed, at: {...m.c.at}, heading: m.c.heading, stride: m.c.stride, pace: m.c.pace, mood: k.down ? 'down' as const : bays ? 'bay' as const : this.task.order === 'stay' ? 'sit' as const : 'stand' as const, snap: m.snapped, look: !bays && to.distance < 14 && m.c.pace < .3 ? Math.max(-1, Math.min(1, wrap(to.bearing - m.c.heading))) : 0, nose: state === 'trail', health: k.health / breeds[k.breed].health, carries: false}; })]};
  }
  readout(log: SpaceLog) {
    const p = this.place(log), h = this.own;
    if (!p?.e.onFoot || !h) return null;
    const {e, world, radius} = p, c = this.carry, t = this.task, here = houndHere(h, world) && !!c;
    const r = here ? rangeTo(e, c.at, radius) : null, prey = here && t.prey ? this.quarry(log, world, c.at, breeds[h.breed].trailM * 1.4, radius).find(q => q.id === t.prey) : undefined, to = prey && rangeTo(e, prey.at, radius);
    return {
      name: h.name, breed: h.breed, kind: breeds[h.breed].name, health: h.health / breeds[h.breed].health, bond: h.bond, word: houndWord(h.bond), down: h.down, here, aboard: !h.at, order: t.order, state: t.state,
      distance: r?.distance ?? 0, turn: r ? wrap(r.bearing - e.heading) : 0, near: this.beside(log)?.h.id === h.id, /** The others of the pack. */ pack: here ? this.mates.map(m => { const k = this.known(m.id), v = rangeTo(e, m.c.at, radius); return {id: k.id, name: k.name, health: k.health / breeds[k.breed].health, down: k.down, near: this.beside(log)?.h.id === k.id, distance: v.distance, turn: wrap(v.bearing - e.heading)}; }) : [], /** Share of the time that it can still hold the beast. */ courage: t.order === 'flush' ? Math.max(0, t.left / this.breath(h)) : null, tired: Math.max(0, Math.ceil(this.spent - this.time)),
      prey: prey && to ? {name: prey.name, distance: to.distance, turn: wrap(to.bearing - e.heading)} : null, warning: this.warning,
    };
  }
  /** The kennel, for the book. */
  book(takes: number) {
    this.sync();
    return {
      warning: this.warning, takes, most: clock.kennelMax,
      breeds: BREEDS.map(id => ({id, name: breeds[id].name, label: breeds[id].label, blood: breeds[id].blood, needs: breeds[id].takes, open: takes >= breeds[id].takes && this.register.hounds.length < clock.kennelMax})),
      list: this.register.hounds.map(h => ({id: h.id, breed: h.breed, name: h.name, kind: breeds[h.breed].name, active: h.id === this.register.active, health: h.health / breeds[h.breed].health, bond: h.bond, word: houndWord(h.bond), down: h.down, away: h.at ? exoHuntBody(h.at)?.name ?? h.at.body : null})),
    };
  }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.bench(); this.cues = []; this.ashore = 0; this.spent = 0; this.snapped = 0; this.ground = undefined; }
  persist() {
    this.sync();
    if (this.host) return true;
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(HOUND_KEY);
      if (current === null && !this.register.hounds.length) return true;
      if (current !== null && !readHounds(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(HOUND_KEY, text);
      this.failed = false; return true;
    } catch { this.failed = true; return false; }
  }
}
const turned = (from: number, to: number, most: number) => wrap(from + Math.max(-most, Math.min(most, wrap(to - from))));
export type HoundReadout = NonNullable<ReturnType<ExoHoundSession['readout']>>;
export type KennelBook = ReturnType<ExoHoundSession['book']>;
