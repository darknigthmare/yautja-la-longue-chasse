import {
  NATURALIST_KEY, adultRound, attackOf, cutSnare, hamletPlan, hamletsNear, knowsPeople, meetPeople, naturalistTuning, newNaturalist, newWild,
  readNaturalist, snareInAxis, snaresNear, stepSpecimen, stepWild, wakeSnare, type Hamlet, type Harm, type NaturalistRegister, type SnareCue, type SnareSite, type SnareState, type Wild,
} from './exoNaturalist';
import tuning from './data/exoHuntTuning.json';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {ecologyOf, lineage, type People, type Snare} from './exoLineages';
import {exoWorldOf} from './exoHuntSession';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint} from './exoTerrain';
import type {ExoHuntEvent} from './exoHunt';
import type {SpaceLog} from './space';
import type {Controls} from './simulation';
import type {TitanReadout, TitanScene} from './exoTitanSession';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {snares, peoples} = naturalistTuning;
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
/** An adult of a settled people, in metres of their hamlet. */
export type Folk = {x: number; z: number; yaw: number; stride: number; walk: number; stop: number; wait: number; inside: number; watch: number};
export type WildScene = {snares: SnareState[]; hamlets: {site: Hamlet; people: People; folk: Folk[]}[]; tick: number; titans?: TitanScene; city?: CityScene | null};
import type {CityReadout, CityScene} from './exoCitySession';
export type WildTurn = {text: string; good: boolean; kits?: number; charge?: number};
export const localPoint = (h: Hamlet, x: number, z: number, radius: number) => travel(h, h.heading + Math.atan2(x, z), Math.hypot(x, z), radius);

/** The plants that hunt and the peoples of this world, awake around the hunter. */
export class ExoWildSession {
  register: NaturalistRegister;
  readonly locked: boolean;
  private failed = false;
  private wild: Wild = newWild();
  private folk = new Map<string, Folk[]>();
  private fear = new Map<string, number>();
  private seen?: {key: string; at: ExoPoint; cut: unknown; sites: SnareSite[]; hamlets: Hamlet[]};
  private cues: SnareCue[] = [];
  /** Wounds given since the last tick of the hunt, which alone knows the hunter's health. */
  private harm: Harm[] = [];

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(NATURALIST_KEY) ?? null; } catch { this.failed = true; }
    const known = readNaturalist(raw);
    this.locked = !known;
    this.register = known ?? newNaturalist();
  }
  get warning() {
    return this.locked ? 'Herbier illisible par cette version. Il est conservé ; ces relevés ne seront pas enregistrés.' : this.failed ? 'Herbier non enregistré.' : '';
  }
  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    return world && e && !e.underground ? {world, e, body: exoHuntBody(world)!} : null;
  }
  private around(log: SpaceLog, world: ExoWorld, e: ExoPoint, jd: number) {
    const key = [world.system, world.body, log.exoDigs?.length ?? 0, log.exoGalleries?.length ?? 0, Math.floor(jd)].join('/'), old = this.seen, {radius} = exoHuntBody(world)!;
    if (old?.key === key && old.cut === this.register.cut && rangeTo(old.at, e, radius).distance < 9) return old;
    const terrain = makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries);
    if (!old || old.key.split('/').slice(0, 2).join() !== world.system + ',' + world.body) { this.wild = newWild(); this.folk.clear(); this.fear.clear(); }
    return this.seen = {key, at: {lat: e.lat, lon: e.lon}, cut: this.register.cut,
      sites: snaresNear(this.register, world, e, snares.drawM + 9, terrain, jd).map(n => n.site),
      hamlets: hamletsNear(world, e, peoples.senseM + 9, terrain).map(n => n.site)};
  }
  /** A root around the legs holds the hunter; the blade frees them. */
  controls(c: Controls): Controls { return this.wild.held ? {...c, forward: 0, right: 0, sprint: false} : c; }
  get held() { return !!this.wild.held; }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  private fallen(log: SpaceLog) {
    const p = this.place(log);
    if (!p?.e.onFoot) return;
    return Object.values(this.wild.awake).filter(s => s.mode === 'dead' && rangeTo(p.e, s.at, p.body.radius).distance <= snares.reachM)[0];
  }
  /** Something to gather at hand: the confirm key belongs to it. */
  target(log: SpaceLog) { return !!this.fallen(log); }

  step(log: SpaceLog, jd: number, seconds: number, hunt: {events: readonly ExoHuntEvent[]; dodging: boolean; quiet: number; veiled: boolean; hunted: boolean; holding: boolean}): WildTurn | null {
    const p = this.place(log);
    if (!p || p.e.altitude > 400) { this.wild = newWild(); return null; }
    const {world, e, body} = p, {sites, hamlets} = this.around(log, world, e, jd), {radius} = body;
    let turn: WildTurn | null = null;
    if (e.onFoot) {
      const shot = hunt.events.some(v => v.type === 'plasma'), cut = hunt.events.some(v => v.type === 'blade' && v.phase === 'active');
      const weapon = shot ? 'plasma' : cut ? 'blade' : undefined, struck = weapon && hunt.events.some(v => v.type === 'wound' && v.weapon === weapon), arm = tuning[weapon ?? 'blade'];
      const near = e.ship ? sites.filter(s => rangeTo(s, e.ship!, radius).distance > snares.shipM) : sites;
      const next = stepWild(this.wild, seconds, {at: e, motion: e.motion, dodging: hunt.dodging, quiet: hunt.quiet, sites: near, radius,
        strike: struck ? undefined : weapon, reachM: arm.range, arc: arm.halfArcDeg * Math.PI / 180, damage: arm.damage});
      this.wild = next.wild; this.cues.push(...next.cues); this.harm.push(...next.harm);
      if (this.cues.length > 32) this.cues.splice(0, this.cues.length - 32);
      const gathering = stepSpecimen(this.wild, this.fallen(log), hunt.holding && !e.motion && !next.harm.length, seconds), of = gathering.done && this.fallen(log);
      this.wild = gathering.wild;
      if (of) turn = this.gather(world, of, jd);
      if (shot || cut) for (const h of hamlets) if (rangeTo(e, h, radius).distance < peoples.scareM) this.fear.set(h.id, peoples.scareS);
      if (next.cues.some(c => c.type === 'caught')) turn ??= {text: 'Prise par les jambes · F pour trancher', good: false};
      turn ??= this.greet(world, p.e, hamlets, radius, jd, hunt);
    }
    this.live(hamlets, e, radius, seconds, hunt.veiled);
    return turn;
  }
  private gather(world: ExoWorld, s: SnareState, jd: number): WildTurn | null {
    const first = !this.register.flora.some(f => f.lineage === s.site.lineage), next = cutSnare(this.register, world, s.site, jd);
    if (next === this.register) return null;
    this.register = next; delete this.wild.awake[s.site.id];
    const {name} = lineage(s.site.lineage)!;
    return first ? {text: name + ' · Premier spécimen, un soin composé', good: true, kits: snares.firstKits} : {text: name + ' · Sève vive, charge du masque rendue', good: true, charge: snares.charge};
  }
  private greet(world: ExoWorld, e: ExoPoint, hamlets: Hamlet[], radius: number, jd: number, hunt: {veiled: boolean; hunted: boolean}): WildTurn | null {
    const {people} = ecologyOf(world, exoHuntBody(world)!.biome);
    if (!people || hunt.veiled || hunt.hunted || knowsPeople(this.register, world)) return null;
    for (const h of hamlets) {
      if (this.fear.get(h.id) || rangeTo(e, h, radius).distance > 26) continue;
      const near = this.folk.get(h.id)?.some(f => f.inside < .5 && rangeTo(e, localPoint(h, f.x, f.z, radius), radius).distance <= peoples.greetM);
      if (!near) continue;
      this.register = meetPeople(this.register, world, people.id, jd);
      return {text: people.name + ' · Première rencontre, inscrite au registre', good: true};
    }
    return null;
  }
  /** Daily life. They face a visible stranger, and shut their doors on a shot. */
  private live(hamlets: Hamlet[], e: ExoPoint & {onFoot: boolean}, radius: number, dt: number, veiled: boolean) {
    for (const h of hamlets) {
      const range = rangeTo(h, e, radius);
      if (range.distance > peoples.drawM) continue;
      const fear = Math.max(0, (this.fear.get(h.id) ?? 0) - dt); this.fear.set(h.id, fear);
      let all = this.folk.get(h.id);
      if (!all) {
        all = Array.from({length: h.adults}, (_, i) => { const {stops} = adultRound(h, i), k = i % stops.length; return {...stops[k], yaw: i * 2.4, stride: i, walk: 0, stop: k, wait: i * 1.7, inside: 0, watch: 0}; });
        this.folk.set(h.id, all);
      }
      const away = range.bearing - h.heading, hx = Math.sin(away) * range.distance, hz = Math.cos(away) * range.distance;
      all.forEach((f, i) => {
        const round = adultRound(h, i), near = Math.hypot(hx - f.x, hz - f.z), watching = !veiled && e.onFoot && near < peoples.faceM && !fear;
        f.watch += ((watching ? 1 : 0) - f.watch) * Math.min(1, dt * 3);
        const hide = fear > 0, goal = hide ? round.door : round.stops[f.stop], dx = goal.x - f.x, dz = goal.z - f.z, d = Math.hypot(dx, dz);
        const arrived = d < .15, speed = watching && !hide || arrived || near < 1.3 ? 0 : hide ? peoples.runMps : peoples.walkMps;
        f.inside = Math.min(1, Math.max(0, f.inside + (hide && arrived ? 2 : -1) * dt));
        const face = watching ? Math.atan2(hx - f.x, hz - f.z) : speed ? Math.atan2(dx, dz) : Math.atan2(-f.x, -f.z);
        f.yaw = wrap(f.yaw + wrap(face - f.yaw) * Math.min(1, dt * 4.5));
        const step = Math.min(d, speed * dt); if (step) { f.x += dx / d * step; f.z += dz / d * step; f.stride += step * 3.4; }
        f.walk += ((speed ? hide ? .62 : .34 : 0) - f.walk) * Math.min(1, dt * 7);
        if (arrived && !hide && (f.wait -= dt) <= 0) { f.stop = (f.stop + 1) % round.stops.length; f.wait = round.waits[f.stop]; }
      });
    }
  }
  /** Nobody walks through a wall, a stem or someone standing. */
  hold(log: SpaceLog, before: ExoPoint) {
    const p = this.place(log);
    if (!p?.e.onFoot || !this.seen || before.lat === p.e.lat && before.lon === p.e.lon) return;
    const {radius} = p.body, {e} = p;
    // Pushed back to the edge of what stands there: the hunter slides along it instead of stopping dead.
    const keep = (q: ExoPoint, m: number) => {
      const d = rangeTo(q, e, radius);
      if (d.distance >= m || d.distance >= rangeTo(q, before, radius).distance) return;
      const edge = travel(q, d.bearing, Math.min(m, rangeTo(q, before, radius).distance), radius);
      e.lat = edge.lat; e.lon = edge.lon;
    };
    for (const s of Object.values(this.wild.awake)) if (s.mode !== 'dead') keep(s.at, snares.bodyM * Math.sqrt(s.site.size));
    for (const h of this.seen.hamlets) {
      if (rangeTo(e, h, radius).distance > 20) continue;
      for (const o of hamletPlan(h)) keep(localPoint(h, o.x, o.z, radius), peoples.homeBlockM);
      keep(h, .9);
      for (const f of this.folk.get(h.id) ?? []) if (f.inside < .5) keep(localPoint(h, f.x, f.z, radius), peoples.bodyM);
    }
  }
  /** The landing gear never comes down on a hamlet. */
  under(log: SpaceLog, jd: number) {
    const p = this.place(log);
    return !!p && this.around(log, p.world, p.e, jd).hamlets.some(h => rangeTo(p.e, h, p.body.radius).distance < peoples.clearM + 6);
  }
  scene(log: SpaceLog, jd: number): WildScene {
    const p = this.place(log);
    if (!p || p.e.altitude > 400) return {snares: [], hamlets: [], tick: 0};
    const {sites, hamlets} = this.around(log, p.world, p.e, jd), {people} = ecologyOf(p.world, p.body.biome), {radius} = p.body;
    return {tick: this.wild.tick + this.wild.units * naturalistTuning.clock.hz / naturalistTuning.clock.unitsPerSecond,
      snares: sites.filter(s => !p.e.ship || rangeTo(s, p.e.ship, radius).distance > snares.shipM).map(s => this.wild.awake[s.id] ?? wakeSnare(s)),
      hamlets: people ? hamlets.filter(h => rangeTo(h, p.e, radius).distance < peoples.drawM).map(site => ({site, people, folk: this.folk.get(site.id) ?? []})) : []};
  }
  readout(log: SpaceLog, jd: number) {
    const p = this.place(log);
    if (!p?.e.onFoot) return null;
    const {hamlets} = this.around(log, p.world, p.e, jd), {people} = ecologyOf(p.world, p.body.biome), fallen = this.fallen(log), {radius} = p.body;
    const aim = snareInAxis(Object.values(this.wild.awake), p.e, 13, .2, radius), l = aim && lineage(aim.state.site.lineage) as Snare, h = hamlets[0];
    const range = h && rangeTo(p.e, h, radius);
    return {
      snare: aim && l ? {name: l.name, label: l.label, habit: l.note, distance: aim.distance, hp: aim.state.hp / attackOf(l).hp, mode: aim.state.mode,
        known: this.register.flora.some(f => f.lineage === l.id)} : null,
      held: this.held, gather: fallen ? {name: lineage(fallen.site.lineage)!.name, progress: (this.wild.taking?.ticks ?? 0) / snares.holdTicks} : null,
      hamlet: people && range && range.distance > 20 ? {name: people.name, known: knowsPeople(this.register, p.world), distance: range.distance, turn: wrap(range.bearing - p.e.heading)} : null,
      warning: this.warning,
    };
  }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.wild = newWild(); this.folk.clear(); this.fear.clear(); this.harm = []; this.cues = []; this.seen = undefined; }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(NATURALIST_KEY), {cut, flora, met} = this.register;
      if (current === null && !cut.length && !flora.length && !met.length) return true;
      // Another tab may have written a newer format since.
      if (current !== null && !readNaturalist(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(NATURALIST_KEY, text);
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type WildReadout = NonNullable<ReturnType<ExoWildSession['readout']>> & {titan?: TitanReadout | null; city?: CityReadout | null; gather: {name: string; progress: number; label?: string} | null};
