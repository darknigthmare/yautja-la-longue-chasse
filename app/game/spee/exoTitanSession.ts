import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import type {ExoHuntEvent} from './exoHunt';
import type {Harm} from './exoNaturalist';
import type {WildTurn} from './exoWildSession';
import {
  TITAN_KEY, fallenNear, fellTitan, girth, inAxis, markTitan, newTitanRegister, newTitans, onTitan, readTitans, sightTitan, stepTitans, titanOf, titanTuning, titansNear,
  type TitanCue, type TitanRegister, type TitanSite, type TitanState, type Titans,
} from './exoTitanRules';
import {titanBuild} from './exoTitans';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint} from './exoTerrain';
import tuning from './data/exoHuntTuning.json';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {place, watch, fight, clock} = titanTuning;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type TitanScene = {states: TitanState[]; tick: number};
const words: Partial<Record<TitanCue['type'], [string, boolean]>> = {
  warn: ['Le colosse vous a vu · Reculez ou voilez-vous', false], rage: ['Le colosse se retourne contre vous', false], glance: ['La peau tient · Visez les nœuds', false],
  knot: ['Nœud rompu', true], down: ['À terre · Frappez avant qu’il se relève', true], rise: ['Il se relève', false], lost: ['Le colosse vous a perdu', true],
};

/** The colossi of this world around the hunter, and their register. */
export class ExoTitanSession {
  register: TitanRegister;
  readonly locked: boolean;
  private failed = false;
  private titans: Titans = newTitans();
  private seen?: {key: string; at: ExoPoint; fallen: unknown; sites: TitanSite[]};
  private cues: TitanCue[] = [];
  private harm: Harm[] = [];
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

  step(log: SpaceLog, jd: number, seconds: number, hunt: {events: readonly ExoHuntEvent[]; dodging: boolean; veiled: boolean; sight: number; holding: boolean}): WildTurn | null {
    const p = this.place(log);
    if (!p) { this.titans = newTitans(); this.seen = undefined; return null; }
    const {world, e, radius} = p, sites = this.around(log, world, e, jd), aboard = !e.onFoot;
    const shot = hunt.events.some(v => v.type === 'plasma'), cut = hunt.events.some(v => v.type === 'blade' && v.phase === 'active'), weapon = aboard ? undefined : shot ? 'plasma' as const : cut ? 'blade' as const : undefined;
    const struck = weapon && hunt.events.some(v => v.type === 'wound' && v.weapon === weapon), arm = tuning[weapon ?? 'blade'];
    const next = stepTitans(this.titans, seconds, {at: e, still: !aboard && !e.motion, dodging: hunt.dodging, veiled: hunt.veiled || aboard, sight: hunt.sight, sites, radius,
      strike: struck ? undefined : weapon, reachM: arm.range, arc: arm.halfArcDeg * Math.PI / 180, damage: arm.damage, holding: hunt.holding});
    this.titans = next.titans; this.harm.push(...next.harm); this.cues.push(...next.cues);
    if (this.cues.length > 32) this.cues.splice(0, this.cues.length - 32);
    let turn: WildTurn | null = null;
    for (const {type, id} of next.cues) {
      const s = next.titans.awake[id], say = words[type];
      if (say) turn = {text: say[0], good: say[1]};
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
    if (!p?.e.onFoot || before.lat === p.e.lat && before.lon === p.e.lon) return;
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
  private near(log: SpaceLog, reach: number) {
    const p = this.place(log);
    if (!p) return [];
    const list = Object.values(this.titans.awake);
    return list.map(s => ({s, ...rangeTo(p.e, s.at, p.radius)})).filter(n => n.distance < reach).sort((a, b) => a.distance - b.distance);
  }
  scene(log: SpaceLog): TitanScene { return {states: this.near(log, place.drawM).map(n => n.s), tick: this.titans.tick + this.titans.units * clock.hz / clock.unitsPerSecond}; }
  readout(log: SpaceLog) {
    const p = this.place(log), {watching, taking, tick} = this.titans, [first] = this.near(log, place.senseM), live = this.near(log, place.senseM).find(n => n.s.mode !== 'dead') ?? first;
    if (!p?.e.onFoot || !live) return null;
    const {s, distance, bearing} = live, l = titanOf(s.site), body = fallenNear(Object.values(this.titans.awake), p.e, p.radius), known = this.register.seen.some(r => r.lineage === l.id), b = titanBuild(l);
    return {name: l.name, label: l.label, note: l.note, known, distance, turn: wrap(bearing - p.e.heading), tall: Math.round((b.tall * s.site.size + s.site.aloft) / 5) * 5, mode: s.mode,
      /** The card opens in front of it, or as soon as it fights. */
      near: s.mode !== 'dead' && (s.angry || s.mode === 'down' || inAxis(s, p.e, p.radius)), knots: s.knots.map(k => k / fight.nodeHp), core: s.core / fight.coreHp, left: s.mode === 'down' ? (s.until - tick) / clock.hz : 0,
      watch: watching && !this.register.seen.some(r => r.lineage === titanOf(this.titans.awake[watching.id].site).id) ? watching.ticks / watch.ticks : 0,
      gather: body ? {name: titanOf(body.site).name, progress: (taking?.ticks ?? 0) / fight.holdTicks} : null, warning: this.warning};
  }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.titans = newTitans(); this.seen = undefined; this.cues = []; this.harm = []; }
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
