import {countryOf} from './exoReserve';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {
  EVENT_KEY, eventAt, eventTuning, herdsNear, ironOf, leadAt, newEventRegister, note, occurrence, onRoute, radiantOf, walkerPlace, reachOf, readEventRegister, strikeHarm, strikesNear,
  type EventRegister, type Herd, type Occurrence, type Strike, type Terrain,
} from './exoEvents';
import {blowIn, type ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {ecologyOf, individual, type Beast} from './exoLineages';
import {strideOf} from './exoMounts';
import type {SenseAir} from './exoSenses';
import {makeTerrain, rangeTo, wrap, type ExoPoint} from './exoTerrain';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
const {meteors, migration} = eventTuning, {max, min, abs, exp} = Math;
export type EventCue = {type: 'whistle' | 'boom' | 'low' | 'hoof' | 'rush'; at: ExoPoint; size: number; lineage?: string};
export type EventWord = {text: string; good: boolean};
/** One animal of the column. `push` is how far it stepped aside, `out` that it may be drawn. */
export type Walker = ExoPoint & {heading: number; young: boolean; seed: number; size: number; stride: number; pace: number; push: number; health: number; hurt: number; out: boolean; down: number | null; back: number; aside: number};
type Column = {herd: Herd; walkers: Walker[]; rush: number; panic: number; lead: number; beast: Beast; since: number; lows: number};
export type EventScene = {
  time: number; radiant: {bearing: number; high: number} | null;
  /** Falling or fallen stones, each with its age: negative while it is in the air. */
  strikes: (Strike & {age: number; iron: boolean})[];
  herd: {beast: Beast; walkers: Walker[]; panic: number} | null;
};
type Around = {events: readonly ExoHuntEvent[]; veiled: boolean; safe: boolean};
const clock = (s: number) => s >= 90 ? Math.round(s / 60) + ' min' : max(5, Math.round(s / 5) * 5) + ' s';

/** Falling stones and great migrations around the hunter. The dates belong to the world, only what the hunter
 * took and followed is kept. */
export class ExoEventSession {
  register: EventRegister;
  readonly locked: boolean;
  private failed = false;
  private time = 0;
  private cues: EventCue[] = [];
  private harm: {id: string; damage: number}[] = [];
  private words: EventWord[] = [];
  private dirty = false;
  private ground?: {key: unknown[]; terrain: Terrain};
  private stones?: {key: string; at: ExoPoint; list: Strike[]};
  private routes?: {key: string; at: ExoPoint; list: Herd[]};
  private column: Column | null = null;
  private place = '';
  private told = new Set<string>();
  private trampled = 0;
  private amid = 0;
  private follow = 0;

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(EVENT_KEY) ?? null; } catch { this.failed = true; }
    const known = readEventRegister(raw);
    this.locked = !known;
    this.register = known ?? newEventRegister();
  }
  get warning() { return this.locked ? 'Journal des événements illisible. Il est conservé tel quel.' : this.failed ? 'Journal des événements non enregistré.' : ''; }

  private at(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e || !log.interstellar || countryOf(world.body)?.world.settled) return null;
    const key = [world.system, world.body, log.exoDigs, log.exoDigs?.reduce((n, d) => n + d.depth, 0), log.exoGalleries, log.exoGalleries?.reduce((n, d) => n + d.sections, 0)];
    if (!this.ground || key.some((k, i) => k !== this.ground!.key[i])) this.ground = {key, terrain: makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries)};
    return {world, e, terrain: this.ground.terrain, radius: this.ground.terrain.radius, time: log.interstellar.time};
  }
  /** Stones of the shower that is on, and of the last one while its craters are fresh. */
  private fall(world: ExoWorld, e: ExoPoint, terrain: Terrain, time: number) {
    const next = eventAt(world, 'meteors', time), dates: Occurrence[] = next.on ? [next] : [], last = occurrence(world, 'meteors', next.n - 1);
    if (time < last.end + meteors.crater.lastS) dates.unshift(last);
    const key = dates.map(o => o.id).join() || '-';
    if (!this.stones || this.stones.key !== key || rangeTo(this.stones.at, e, terrain.radius).distance > 90)
      this.stones = {key, at: {lat: e.lat, lon: e.lon}, list: dates.flatMap(o => strikesNear(world, o, e, terrain))};
    return {next, list: this.stones.list};
  }

  step(log: SpaceLog, dt: number, hunt: Around): void {
    const p = this.at(log);
    if (!p || p.e.altitude > 400) { this.reset(); return; }
    const {world, e, terrain, radius, time} = p, key = world.system + '/' + world.body, was = this.time;
    const fresh = key !== this.place || time < was || time - was > 5;
    if (fresh) { this.reset(); this.place = key; }
    this.time = time;
    const {next, list} = this.fall(world, e, terrain, time), {ship} = e, open = e.onFoot && !e.underground;
    if (open) this.announce(next, time, 'Pluie de météores', 'Pluie de météores · Gardez le ciel à l’œil');
    let crash: Strike | undefined;
    if (!fresh) for (const s of list) {
      if (s.time > time + 3 || s.time < was - 4) continue;
      const {distance} = rangeTo(e, s, radius), late = distance / 340;
      const passed = (t: number) => was < t && time >= t;
      if (passed(s.time - 2.1) && distance < 220) this.cue('whistle', s, s.size);
      if (passed(s.time + late)) this.cue('boom', s, s.size);
      if (!passed(s.time)) continue;
      crash = s;
      if (!open || hunt.safe || ship && rangeTo(ship, s, radius).distance < meteors.shipM) continue;
      const damage = strikeHarm(s, distance);
      if (damage) this.harm.push({id: 'meteor', damage});
      // The din scares what lives around, as a drill does.
      if (distance < meteors.scareM) e.alert = 6;
    }
    this.herd(world, e, terrain, time, dt, hunt, crash);
  }
  private announce(o: Occurrence & {on: boolean}, time: number, soon: string, here: string) {
    const text = o.on ? here : o.start - time <= 60 ? soon + ' dans ' + clock(o.start - time) : '';
    const tag = o.id + (o.on ? '/on' : '/soon');
    if (!text || this.told.has(tag)) return;
    this.told.add(tag); this.words.push({text, good: true});
  }
  private cue(type: EventCue['type'], at: ExoPoint, size: number, lineage?: string) { if (this.cues.length < 40) this.cues.push({type, at: {lat: at.lat, lon: at.lon}, size, lineage}); }

  // ---- The column ----

  private herd(world: ExoWorld, e: NonNullable<SpaceLog['exo']>, terrain: Terrain, time: number, dt: number, hunt: Around, crash?: Strike) {
    const {radius} = terrain, date = eventAt(world, 'migration', time);
    let c = this.column;
    // A column under the eyes of the hunter walks on past its date.
    if (c && time > c.herd.end && !c.walkers.some(w => rangeTo(e, w, radius).distance < 200)) c = null;
    if (!c && date.on) {
      if (!this.routes || this.routes.key !== date.id || rangeTo(this.routes.at, e, radius).distance > 300)
        this.routes = {key: date.id, at: {lat: e.lat, lon: e.lon}, list: herdsNear(world, date, e, terrain)};
      let best = migration.senseM, herd: Herd | undefined;
      for (const h of this.routes.list) { const d = rangeTo(e, onRoute(h, leadAt(h, time), 0, radius), radius).distance; if (d < best) { best = d; herd = h; } }
      if (herd) c = this.wake(world, herd, time, e, radius);
    } else if (c && date.on && c.herd.start === date.start) {
      // Another column may be nearer now, once this one is out of sight.
      const lead = rangeTo(e, onRoute(c.herd, c.lead, 0, radius), radius).distance;
      if (lead > migration.senseM * 1.2) c = null;
    }
    this.column = c;
    if (!c) { this.amid = 0; this.follow = 0; return; }
    c.lead = leadAt(c.herd, time) + c.rush;
    const near = rangeTo(e, onRoute(c.herd, c.lead - c.walkers.length * migration.stepM / 2, 0, radius), radius).distance < migration.wakeM + 60;
    if (!near) { this.amid = 0; for (const w of c.walkers) w.out = w.out || w.down === null; return; }
    if (e.onFoot && !e.underground && !this.told.has(c.herd.id)) { this.told.add(c.herd.id); this.words.push({text: 'Grande migration · ' + c.beast.name, good: true}); }
    this.walk(c, e, radius, dt, time, hunt, crash);
  }
  private wake(world: ExoWorld, herd: Herd, time: number, e: ExoPoint, radius: number): Column {
    const beast = ecologyOf(world, exoHuntBody(world)!.biome).beasts.grazer, lead = leadAt(herd, time);
    const walkers = Array.from({length: herd.count}, (_, i): Walker => {
      const r = walkerPlace(herd, i), at = onRoute(herd, lead - r.back, r.aside, radius), size = beast.size * (individual(r.seed).size ?? 1) * (r.young ? migration.youngSize : 1.06);
      return {...at, ...r, size, stride: r.seed * 6.28, pace: migration.paceMps, push: 0, health: migration.health, hurt: 0, down: null,
        // Nobody appears in front of the hunter: a column that has just set out comes from afar.
        out: time - herd.start > 8 || rangeTo(e, at, radius).distance > migration.appearM};
    });
    return {herd, walkers, rush: 0, panic: 0, lead, beast, since: time, lows: 0};
  }
  private walk(c: Column, e: NonNullable<SpaceLog['exo']>, radius: number, dt: number, time: number, hunt: Around, crash?: Strike) {
    const blow = e.onFoot ? blowIn(hunt.events) : undefined, loud = !!blow && !blow.quiet || hunt.events.some(v => v.type === 'blast' || v.type === 'burst'), before = c.panic, on = e.onFoot && !e.underground;
    let closest = Infinity, target: {w: Walker; distance: number} | null = null, adults = 0, step = 0;
    const pace = migration.paceMps * (1 + migration.rush * c.panic);
    c.rush += (pace - migration.paceMps) * dt;
    this.trampled = max(0, this.trampled - dt);
    c.walkers.forEach((w, i) => {
      if (w.down !== null) return;
      w.hurt = max(0, w.hurt - dt);
      // In fear the ranks open.
      const spread = 1 + .7 * c.panic, at = onRoute(c.herd, c.lead - w.back, w.aside * spread + w.push, radius), r = rangeTo(e, at, radius);
      const side = Math.sin(wrap(r.bearing - at.heading)) * r.distance, room = on && !hunt.veiled && r.distance < migration.dodgeM ? (side < 0 ? -1 : 1) * (migration.dodgeM - r.distance) : 0;
      w.push += ((room ? w.push + room : 0) - w.push) * (1 - exp(-dt * (room ? 1.6 : .5)));
      w.push = max(-6, min(6, w.push));
      w.lat = at.lat; w.lon = at.lon; w.heading = at.heading; w.pace = pace;
      const old = w.stride; w.stride += strideOf(pace * dt, w.size);
      w.out ||= r.distance > migration.appearM;
      if (!w.out) return;
      if (Math.floor(old / Math.PI) !== Math.floor(w.stride / Math.PI) && r.distance < 55 && step < 3) { step++; this.cue('hoof', at, w.size * (1 + c.panic)); }
      closest = min(closest, r.distance);
      if (!w.young && r.distance <= migration.cover.withinM) adults++;
      if (!on) return;
      // The young are never a target.
      if (blow && !blow.struck && !w.young && r.distance <= blow.reachM + .7 && abs(wrap(r.bearing - e.heading)) <= blow.arc && r.distance < (target?.distance ?? Infinity)) target = {w, distance: r.distance};
      if (!hunt.safe && !w.young && w.pace >= migration.trample.mps && r.distance < migration.trample.reachM && !this.trampled) {
        this.trampled = migration.trample.everyS; this.harm.push({id: 'trample', damage: migration.trample.damage});
      }
      if (i === 0 && time - c.lows > 11 + 7 * w.seed) { c.lows = time; this.cue('low', at, w.size, c.beast.id); }
    });
    const hit = target as {w: Walker; distance: number} | null;
    if (hit && blow) {
      hit.w.health -= blow.damage; hit.w.hurt = .5;
      if (hit.w.health <= 0) { hit.w.down = time; this.words.push({text: 'Bête paisible · Aucun honneur', good: false}); }
    }
    const afraid = hit || loud && closest < migration.noiseM || crash && rangeTo(crash, onRoute(c.herd, c.lead, 0, radius), radius).distance < migration.strikeM || on && !hunt.veiled && closest < migration.startleM && e.motion > migration.startleMps;
    c.panic = afraid ? 1 : max(0, c.panic - dt / migration.calmS);
    if (afraid && before < .5) { this.cue('rush', c.walkers[0], 1, c.beast.id); if (closest < 60) this.words.push({text: 'La colonne s’emballe · Écartez-vous', good: false}); }
    this.amid = on && c.panic < .3 && adults >= migration.cover.least ? 1 : 0;
    if (on && closest < migration.follow.withinM && c.panic < .3 && !this.register.followed.includes(c.herd.id)) {
      this.follow += dt;
      if (this.follow >= migration.follow.seconds) {
        this.follow = 0; this.register = note(this.register, 'followed', c.herd.id); this.dirty = true;
        this.words.push({text: 'Migration suivie · Inscrite au journal', good: true});
      }
    }
  }
  /** Among the animals the steps and the scent of the hunter are lost. */
  shade(air: SenseAir): SenseAir { return this.amid ? {...air, sound: air.sound * migration.cover.sound, scent: air.scent * migration.cover.scent} : air; }

  // ---- Sky iron ----

  private lump(log: SpaceLog) {
    const p = this.at(log);
    if (!p || !p.e.onFoot || p.e.underground || !this.stones) return null;
    let best: {s: Strike; distance: number} | null = null;
    for (const s of this.stones.list) {
      if (s.time > p.time || !ironOf(s) || this.register.taken.includes(s.id) || p.time - s.time > meteors.crater.lastS) continue;
      const {distance} = rangeTo(p.e, s, p.radius);
      if (distance <= meteors.iron.takeM && distance < (best?.distance ?? Infinity)) best = {s, distance};
    }
    return best && {strike: best.s, amount: ironOf(best.s), hot: max(0, best.s.time + meteors.iron.coolS - p.time)};
  }
  /** Lifts the iron at hand. `stow` answers how many units found room. */
  take(log: SpaceLog, stow: (units: number) => number): EventWord | null {
    const l = this.lump(log);
    if (!l) return null;
    if (l.hot > 0) return {text: 'Encore brûlant · ' + Math.ceil(l.hot) + ' s', good: false};
    const n = stow(l.amount);
    if (!n) return {text: 'Paquetage plein', good: false};
    this.register = note(this.register, 'taken', l.strike.id); this.dirty = true;
    return {text: 'Fer céleste · Métal +' + n, good: true};
  }

  // ---- What the others read ----

  scene(log: SpaceLog): EventScene | null {
    const p = this.at(log);
    if (!p || !this.stones || p.e.altitude > 400) return null;
    const {world, time} = p, next = eventAt(world, 'meteors', time), c = this.column;
    return {
      time, radiant: next.on ? radiantOf(world, next.n) : null,
      strikes: this.stones.list.filter(s => time > s.time - meteors.flightS && time < s.time + meteors.crater.lastS).map(s => ({...s, age: time - s.time, iron: ironOf(s) > 0 && !this.register.taken.includes(s.id)})),
      herd: c && {beast: c.beast, walkers: c.walkers.filter(w => w.out), panic: c.panic},
    };
  }
  readout(log: SpaceLog) {
    const p = this.at(log);
    if (!p || !this.place || p.e.underground) return null;
    const {world, e, radius, time} = p, sky = eventAt(world, 'meteors', time), path = eventAt(world, 'migration', time), c = this.column, l = this.lump(log);
    let threat: {distance: number; turn: number; left: number} | null = null;
    for (const s of this.stones?.list ?? []) {
      const left = s.time - time;
      if (left <= 0 || left > meteors.warnS) continue;
      const r = rangeTo(e, s, radius);
      if (r.distance < min(meteors.warnM, reachOf(s) * 3) && (!threat || r.distance < threat.distance)) threat = {distance: r.distance, turn: wrap(r.bearing - e.heading), left};
    }
    let herd: {name: string; distance: number; turn: number; amid: boolean; panic: boolean; count: number} | null = null;
    if (c) {
      let r = rangeTo(e, onRoute(c.herd, c.lead, 0, radius), radius);
      for (const w of c.walkers) if (w.down === null) { const q = rangeTo(e, w, radius); if (q.distance < r.distance && w.out) r = q; }
      herd = {name: c.beast.name, distance: r.distance, turn: wrap(r.bearing - e.heading), amid: !!this.amid, panic: c.panic > .3, count: c.walkers.filter(w => w.down === null).length};
    }
    return {
      shower: sky.on ? {on: true, text: 'encore ' + clock(sky.end - time)} : sky.start - time <= meteors.forecastS ? {on: false, text: 'dans ' + clock(sky.start - time)} : null,
      migration: !herd && !path.on && path.start - time <= migration.forecastS ? 'dans ' + clock(path.start - time) : null,
      threat, herd, iron: l && {amount: l.amount, hot: Math.ceil(l.hot)}, warning: this.warning,
    };
  }
  drain() { return this.cues.splice(0); }
  takeHarm() { return this.harm.splice(0); }
  takeWord() { return this.words.shift() ?? null; }
  takeDirty() { const {dirty} = this; this.dirty = false; return dirty; }
  /** Leaves the world. The hunter's own part stays. */
  reset() {
    this.column = null; this.stones = undefined; this.routes = undefined; this.place = ''; this.cues = []; this.harm = []; this.words = [];
    this.amid = this.follow = this.trampled = this.time = 0;
    if (this.told.size > 60) this.told.clear();
  }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const raw = this.store.getItem(EVENT_KEY);
      if (!readEventRegister(raw)) return false;
      if (raw !== null || this.register.taken.length || this.register.followed.length) this.store.setItem(EVENT_KEY, JSON.stringify(this.register));
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type EventReadout = NonNullable<ReturnType<ExoEventSession['readout']>>;
