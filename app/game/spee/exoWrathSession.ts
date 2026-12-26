import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import {
  WRATH_KEY, across, crestOf, dreadOf, eyeOf, gemsOf, jetOf, newWrathRegister, pulseOf, readWrathRegister, recall, shakeOf, strikesOf, tollAt, wrathAt, wrathDate, wrathTuning, wrathsNear,
  type Dread, type Wrath, type WrathDate, type WrathRegister,
} from './exoWrath';
import {ARENA} from './exoReserve';
import {HOME} from './exoHome';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import type {Controls} from './simulation';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
const {forms} = wrathTuning, {max, min, PI} = Math;
export type WrathCue = {type: 'rumble' | 'roar' | 'wave' | 'crack' | 'bomb' | 'bolt' | 'jet' | 'chime' | 'pulse' | 'erupt' | 'fizz'; at: ExoPoint; size: number};
export type WrathWord = {text: string; good: boolean};
/** The hunter as the ground sees them. `cover` is what a roof lets through, 0 to 1. */
export type WrathBody = {high: number; safe: boolean; cover: number};
export type WrathScene = {time: number; wraths: Wrath[]; cut: readonly string[]};
const clock = (s: number) => s >= 90 ? Math.round(s / 60) + ' min' : max(5, Math.round(s / 5) * 5) + ' s';
/** How far each form still matters to a hunter. */
const reach = (d: Wrath) => { const {form} = d.nature; return form === 'vortex' ? 420 : form === 'surge' ? 380 : form === 'quake' ? forms.quake.ringM : forms[form].ringM + 160; };
const lasting = ['quake', 'vent', 'bloom'];
const spoken: Record<string, string> = {vortex: 'Pris dans la colonne', surge: 'Emporté · Sortez du courant', flood: 'Sous la surface · Remontez', crack: 'La faille s’ouvre sous vous', stumble: 'Le sol se dérobe · Ne courez pas', lava: 'La roche fond autour de vous', jet: 'Pris dans le jet', rain: 'À découvert sous la pluie'};

/** Lives the disasters of a world around the hunter: the warnings, the harm, what they push, and the beasts that flee. */
export class ExoWrathSession {
  register: WrathRegister;
  readonly locked: boolean;
  /** What the disaster leaves of the hunter's legs, of the gravity, and of the instruments. */
  slow = 1;
  gravity = 1;
  jam = 0;
  drain = 0;
  private failed = false;
  private time = 0;
  private place = '';
  private list?: {key: string; at: ExoPoint; wraths: Wrath[]};
  private ground?: {key: unknown[]; terrain: ExoTerrain};
  private harm: {id: string; damage: number}[] = [];
  private words: WrathWord[] = [];
  private cues: WrathCue[] = [];
  private wait: Record<string, number> = {};
  private told = new Set<string>();
  private amid = new Set<string>();
  private voice = 0;
  private dirty = false;

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(WRATH_KEY) ?? null; } catch { this.failed = true; }
    const known = readWrathRegister(raw);
    this.locked = !known;
    this.register = known ?? newWrathRegister();
  }
  get warning() { return this.locked ? 'Journal des catastrophes illisible. Il est conservé tel quel.' : this.failed ? 'Journal des catastrophes non enregistré.' : ''; }

  private at(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    // The clans raised the arena and their first city where the ground and the sky keep still.
    if (!world || !e || !log.interstellar || world.body === ARENA.body || world.body === HOME.body) return null;
    const key = [world.system, world.body, log.exoDigs, log.exoDigs?.reduce((n, d) => n + d.depth, 0), log.exoGalleries, log.exoGalleries?.reduce((n, d) => n + d.sections, 0)];
    if (!this.ground || key.some((k, i) => k !== this.ground!.key[i])) this.ground = {key, terrain: makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries)};
    return {world, e, terrain: this.ground.terrain, radius: this.ground.terrain.radius, time: log.interstellar.time};
  }
  /** What is coming or on, and the scars that the last one left. */
  private around(world: ExoWorld, e: ExoPoint, terrain: ExoTerrain, time: number) {
    const next = wrathAt(world, time), dates: WrathDate[] = next.start - time < wrathTuning.forecastS ? [next] : [], last = wrathDate(world, next.n - 1);
    if (last.end + wrathTuning.crystal.lastS > time && lasting.includes(wrathTuning.kinds[last.kind].form)) dates.push(last);
    const key = world.system + '/' + world.body + dates.map(d => '/' + d.n).join('');
    if (!this.list || this.list.key !== key || rangeTo(this.list.at, e, terrain.radius).distance > 140)
      this.list = {key, at: {lat: e.lat, lon: e.lon}, wraths: dates.flatMap(d => wrathsNear(world, d, e, terrain))};
    return next;
  }

  step(log: SpaceLog, dt: number, body: WrathBody): void {
    this.slow = this.gravity = 1; this.jam = this.drain = 0;
    const p = this.at(log);
    if (!p || p.e.altitude > 600) { this.reset(); return; }
    const {world, e, terrain, radius, time} = p, key = world.system + '/' + world.body, was = this.time, fresh = key !== this.place || time < was || time - was > 5;
    if (fresh) { this.reset(); this.place = key; }
    this.time = time; this.around(world, e, terrain, time);
    for (const k of Object.keys(this.wait)) this.wait[k] -= dt;
    this.voice -= dt;
    const open = e.onFoot && !e.underground, passed = (t: number) => !fresh && was < t && time >= t;
    for (const d of this.list!.wraths) {
      if (time > d.end + 60) continue;
      const far = rangeTo(e, d.site, radius).distance, {nature} = d, {form} = nature;
      if (open) this.tell(d, far, time);
      if (time >= d.start) this.sing(d, e, time, radius, passed);
      if (!open) continue;
      const toll = tollAt(d, e, e.floor, time, terrain, {high: body.high, motion: e.motion, cover: body.cover});
      if (time <= d.end && (toll.near < 60 || far < reach(d) * .5)) this.amid.add(d.id);
      if (form === 'ebb' && time >= d.start && time <= d.end && far < forms.ebb.ringM) this.gravity = forms.ebb.gravity;
      if (form === 'pulse' && far < forms.pulse.ringM) { const k = pulseOf(d, time); if (k > .3) { this.jam = max(this.jam, k); this.drain = forms.pulse.drain * dt; } }
      if (form === 'quake' && shakeOf(d, time, far) > .3) e.alert = max(e.alert, 1);
      if (body.safe) continue;
      this.slow = min(this.slow, toll.slow ?? 1);
      if (toll.push && toll.push.mps > .2 && body.high < .3) this.shove(e, toll.push.bearing, toll.push.mps * dt, terrain);
      if (toll.blow && !(this.wait[toll.blow.id] > 0)) { this.wait[toll.blow.id] = toll.blow.every; this.hit(toll.blow.id, toll.blow.damage); }
      for (const s of strikesOf(d)) if (passed(s.time)) {
        const {distance} = rangeTo(e, s.at, radius);
        if (distance < s.reach && body.high < s.reach) this.hit(s.id, Math.round(s.harm * (1 - .5 * distance / s.reach)));
      }
    }
    for (const id of this.amid) {
      const d = this.list!.wraths.find(v => v.id === id);
      if (d && time <= d.end) continue;
      this.amid.delete(id);
      if (!open || this.register.lived.includes(id)) continue;
      this.register = recall(this.register, 'lived', id); this.dirty = true;
      this.words.push({text: 'Catastrophe traversée · Inscrite au journal', good: true});
    }
  }
  private hit(id: string, damage: number) {
    this.harm.push({id, damage});
    if (spoken[id] && !(this.wait['say/' + id] > 0)) { this.wait['say/' + id] = 9; this.words.push({text: spoken[id], good: false}); }
  }
  private tell(d: Wrath, far: number, time: number) {
    if (far > reach(d) + 260) return;
    const on = time >= d.start, tag = d.kind + '/' + d.start + (on ? '/on' : '/soon');
    if (this.told.has(tag) || time > d.end || !on && d.start - time > wrathTuning.warnS) return;
    this.told.add(tag);
    // Close by, the alert already says it.
    if (on && far < 90) return;
    this.words.push({text: on ? d.nature.name + ' · ' + d.nature.advice : 'Les bêtes s’agitent · ' + d.nature.name + ' dans ' + clock(d.start - time), good: d.nature.harm === 0});
  }
  private cue(type: WrathCue['type'], at: ExoPoint, size: number) { if (this.cues.length < 24) this.cues.push({type, at: {lat: at.lat, lon: at.lon}, size}); }
  private sing(d: Wrath, e: ExoPoint, time: number, radius: number, passed: (t: number) => boolean) {
    const {form, stuff} = d.nature;
    if (form === 'quake') { for (const s of forms.quake.shocks) if (passed(d.start + s)) this.cue('rumble', e, 1.5); for (const c of d.cracks) if (passed(c.time)) this.cue('crack', c.at[0], 1); }
    if (form === 'vent') { if (passed(d.start + .5)) this.cue('erupt', d.site, 1.7); for (const b of d.bombs) if (passed(b.time)) this.cue('bomb', b, b.size); }
    if (form === 'bolts') for (const b of d.bombs) if (passed(b.time + rangeTo(e, b, radius).distance / 340)) this.cue('bolt', b, b.size);
    if (form === 'bloom') for (const s of d.spikes) if (s.high > 1.6 && passed(s.time)) this.cue('chime', s, s.high / 3);
    if (form === 'pulse') for (let t = d.start; t < d.end; t += forms.pulse.cycleS) if (passed(t)) this.cue('pulse', e, 1);
    if (form === 'geysers') for (const j of d.jets) { const k = jetOf(j, d, time), tag = 'jet/' + j.seed; if (k > 0 && !(this.wait[tag] > 0)) { this.wait[tag] = 6; this.cue('jet', j, j.size); } }
    if (this.voice > 0 || time > d.end) return;
    // What moves keeps its voice: the hunter hears where it stands.
    if (form === 'vortex') { this.voice = 1.1; this.cue('roar', eyeOf(d, time, radius), 1.6); }
    if (form === 'surge') { const {aside} = across(d, e, radius), half = d.nature.half!, front = travel(d.site, d.bearing, crestOf(d, time), radius), q = travel(front, d.bearing + PI / 2, max(-half, min(half, aside)), radius); this.voice = 1.2; this.cue(stuff === 'sand' || stuff === 'spore' ? 'fizz' : 'wave', q, 1.6); }
    if (form === 'flood') { this.voice = 1.8; this.cue(d.nature.bites ? 'fizz' : 'wave', d.site, .7); }
    if (form === 'vent') { this.voice = 2.2; this.cue('rumble', d.site, 1); }
  }
  /** Moves the body over ground that it could walk on, and stops at walls, ramps and hulls. */
  private shove(e: NonNullable<SpaceLog['exo']>, bearing: number, metres: number, terrain: ExoTerrain) {
    const to = travel(e, bearing, metres, terrain.radius), step = terrain.step(e, to, e.underground);
    if (!step.allowed || step.underground || step.height - e.floor > metres * 1.6 || e.ship && rangeTo(to, e.ship, terrain.radius).distance < 6) return;
    e.lat = to.lat; e.lon = to.lon; e.heading = wrap(e.heading + to.turn); e.floor = step.height;
  }
  /** Legs held by water, mud or a moving ground. */
  controls(c: Controls): Controls { return this.slow < 1 ? {...c, forward: c.forward * this.slow, right: c.right * this.slow, sprint: c.sprint && this.slow > .75} : c; }
  /** The way out for an animal, or nothing when it has no reason to run. */
  dread(p: ExoPoint, seed: number): Dread | null {
    const g = this.ground, l = this.list;
    if (!g || !l) return null;
    for (const d of l.wraths) if (this.time < d.end && this.time > d.start - wrathTuning.omenS && rangeTo(d.site, p, g.terrain.radius).distance < 620) {
      const v = dreadOf(d, p, g.terrain.sample(p), seed, this.time, g.terrain);
      if (v) return v;
    }
    return null;
  }

  private spike(log: SpaceLog) {
    const p = this.at(log);
    if (!p || !p.e.onFoot || p.e.underground || !this.list) return null;
    let best: {id: string; amount: number} | null = null, near: number = forms.bloom.takeM;
    for (const d of this.list.wraths) if (d.nature.form === 'bloom' && p.time < d.end + wrathTuning.crystal.lastS) for (const s of d.spikes) {
      if (s.time > p.time || !gemsOf(s) || this.register.cut.includes(s.id)) continue;
      const {distance} = rangeTo(p.e, s, p.radius);
      if (distance < near) { near = distance; best = {id: s.id, amount: gemsOf(s)}; }
    }
    return best;
  }
  /** Breaks the crystal at hand. `stow` answers how many units found room. */
  take(log: SpaceLog, stow: (units: number) => number): WrathWord | null {
    const s = this.spike(log);
    if (!s) return null;
    const n = stow(s.amount);
    if (!n) return {text: 'Paquetage plein', good: false};
    this.register = recall(this.register, 'cut', s.id); this.dirty = true;
    return {text: 'Cristal vif · Cristal +' + n, good: true};
  }

  /** What kills, where it is now: the eye of a column, the nearest point of a front, the middle of the rest. */
  private focus(d: Wrath, e: ExoPoint, radius: number, time: number): ExoPoint {
    const {form} = d.nature, t = max(time, d.start), half = d.nature.half!;
    return form === 'vortex' ? eyeOf(d, t, radius) : form === 'surge' ? travel(travel(d.site, d.bearing, crestOf(d, t), radius), d.bearing + PI / 2, max(-half, min(half, across(d, e, radius).aside)), radius) : d.site;
  }
  /** The nearest first: the eye and the instrument speak of the same one. */
  private nearest(e: ExoPoint, radius: number, time: number) {
    return (this.list?.wraths ?? []).map(d => ({d, r: rangeTo(e, this.focus(d, e, radius, time), radius)})).sort((a, b) => a.r.distance - b.r.distance);
  }
  scene(log: SpaceLog): WrathScene | null {
    const p = this.at(log);
    return p && this.list && p.e.altitude <= 600 ? {time: p.time, wraths: this.nearest(p.e, p.radius, p.time).map(v => v.d), cut: this.register.cut} : null;
  }
  readout(log: SpaceLog) {
    const p = this.at(log), next = p ? this.nearest(p.e, p.radius, p.time).find(v => p.time < v.d.end) : undefined;
    if (!p || !this.place || p.e.underground) return null;
    const s = this.spike(log), rest = {crystal: s && {amount: s.amount}, warning: this.warning, jam: this.jam > .3, light: this.gravity < 1};
    if (!next) return {...rest, now: null};
    const {d, r} = next, {e, time} = p, on = time >= d.start, {form} = d.nature;
    const toll = tollAt(d, e, e.floor, time, p.terrain, {high: 0, motion: 0, cover: 1});
    return {...rest, now: {kind: d.kind, form, name: d.nature.name, advice: d.nature.advice, on, text: on ? 'encore ' + clock(d.end - time) : 'dans ' + clock(d.start - time), soon: !on && d.start - time <= wrathTuning.warnS,
      distance: r.distance, turn: wrap(r.bearing - e.heading), close: on && (r.distance < 90 || toll.near < 40), depth: toll.depth ?? 0, harmless: !d.nature.harm}};
  }
  drainCues() { return this.cues.splice(0); }
  takeHarm() { return this.harm.splice(0); }
  takeWord() { return this.words.shift() ?? null; }
  takeDirty() { const {dirty} = this; this.dirty = false; return dirty; }
  reset() {
    this.list = undefined; this.place = ''; this.harm = []; this.words = []; this.cues = []; this.wait = {}; this.amid.clear(); this.time = this.voice = 0; this.slow = this.gravity = 1; this.jam = this.drain = 0;
    if (this.told.size > 60) this.told.clear();
  }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const raw = this.store.getItem(WRATH_KEY);
      if (!readWrathRegister(raw)) return false;
      if (raw !== null || this.register.lived.length || this.register.cut.length) this.store.setItem(WRATH_KEY, JSON.stringify(this.register));
      this.failed = false; return true;
    } catch { this.failed = true; return false; }
  }
}
export type WrathReadout = NonNullable<ReturnType<ExoWrathSession['readout']>>;
