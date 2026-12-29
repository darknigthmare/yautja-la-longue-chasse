import {
  CLIMATE_KEY, behindRock, breathIn, climateOf, climateTuning, readGuard, shelterName, strain, wearGuard, type Climate, type Shelter,
} from './exoClimate';
import {exoHuntBody} from './exoBestiary';
import {exoWind, exoWorldOf} from './exoHuntSession';
import {makeTerrain, rangeTo, surfaceFrame, travel} from './exoTerrain';
import {countryOf} from './exoReserve';
import {exoStorm, exoWeather} from './exoWeather';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export type ClimateCue = 'warn' | 'low' | 'gone' | 'safe';
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
const {guard: rules, shelter: near, storm} = climateTuning;
const clock = (s: number) => s >= 60 ? Math.floor(s / 60) + ' min ' + String(Math.round(s % 60 / 5) * 5 % 60).padStart(2, '0') : Math.max(5, Math.round(s / 5) * 5) + ' s';

/** The mesh and the mask against the air of a world, where the hunter hides from it, and what comes. */
export class ExoClimateSession {
  guard: number;
  readonly locked: boolean;
  say: (text: string, good: boolean) => void = () => {};
  private failed = false;
  private cues: ClimateCue[] = [];
  private owed = 0;
  private since = 0;
  private wait = 0;
  private place = '';
  private told = '';
  private shelter: Shelter = null;
  private coming: {in: number; for: number | null} | null = null;
  private now?: {climate: Climate; fury: number; load: number; biome: string; id: string};

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(CLIMATE_KEY) ?? null; } catch { this.failed = true; }
    const known = readGuard(raw);
    this.locked = known === null;
    this.guard = known ?? 100;
  }
  get warning() { return this.locked ? 'Réserve de la résille illisible. Elle est conservée telle quelle.' : this.failed ? 'Réserve de la résille non enregistrée.' : ''; }
  /** What still arrives at the hunter, and how hard the storm blows, for the scene and the ear. */
  get fury() { return this.now?.fury ?? 0; }
  get cover() { return this.shelter?.share ?? 1; }
  get breath() { return this.now ? breathIn({id: this.now.id, biome: this.now.biome}, this.now.climate, this.guard, this.now.fury) : 1; }

  private find(log: SpaceLog, climate: Climate, jd: number, fires: readonly {lat: number; lon: number}[]): Shelter {
    const world = exoWorldOf(log)!, e = log.exo!, body = exoHuntBody(world)!, {radius} = body;
    if (e.underground) return {kind: 'cave', share: 0};
    if (e.ship && rangeTo(e, e.ship, radius).distance <= near.shipM) return {kind: 'ship', share: 0};
    if (fires.some(f => rangeTo(e, f, radius).distance <= near.fireM)) return {kind: 'camp', share: 0};
    const country = countryOf(body.id); if (country) { const up = surfaceFrame(e).up, l = country.local(up.x * radius, up.y * radius, up.z * radius); if (l.far < country.reach && country.roof(l.x, l.z) >= 1) return {kind: 'roof', share: 0}; }
    const terrain = makeTerrain(body, log.exoDigs, world.system, log.exoGalleries);
    const q=terrain.fields?.locate(e);
    if(q?.site.under(q.x,q.z))return {kind:'roof',share:0};
    if (terrain.builtOver(e, 2)) return {kind: 'street', share: near.street};
    const rock = behindRock(climate);
    if (!rock) return null;
    // The wall must stand between the hunter and where the wind comes from.
    const from = exoWind(world, jd) + Math.PI, floor = terrain.sample(e);
    for (let m = near.leeFromM; m <= near.leeToM; m += 2.5) if (terrain.sample(travel(e, from, m, radius)) - floor > near.leeRiseM + m * .12) return rock;
    return null;
  }
  /** Returns the harm owed to the body, in whole blows. */
  step(log: SpaceLog, jd: number, dt: number, fires: readonly {lat: number; lon: number}[] = []): {id: string; damage: number}[] {
    const world = exoWorldOf(log), e = log.exo, body = world && exoHuntBody(world);
    if (!world || !e || !body || !e.onFoot) { this.reset(); this.guard = Math.min(100, this.guard + 100 * dt / rules.backS); return []; }
    const key = world.system + '/' + world.body, time = log.interstellar!.time, climate = this.now?.id === body.id ? this.now.climate : climateOf(body);
    this.wait -= dt;
    if (this.wait <= 0 || key !== this.place) {
      this.place = key; this.wait = near.readS;
      const before = this.shelter?.kind;
      this.shelter = this.find(log, climate, jd, fires);
      const {fury} = exoWeather(body, e, time);
      this.now = {climate, fury, biome: body.biome, id: body.id, load: strain(climate, fury, this.shelter)};
      this.coming = exoStorm(body, e, time);
      if (this.shelter && this.shelter.kind !== before && (fury > .3 || this.guard < 60)) { this.say('À l’abri · ' + shelterName[this.shelter.kind], true); this.cues.push('safe'); }
      this.forecast(climate, fury);
    }
    const {load} = this.now!, was = this.guard, turn = wearGuard(was, load, dt, this.shelter?.share === 0);
    this.guard = turn.guard;
    for (const [i, level] of rules.warn.entries()) if (was > level && this.guard <= level) { this.say(climate.guard + ' · ' + level + ' %', false); this.cues.push(i ? 'low' : 'warn'); }
    if (was > 0 && !this.guard) { this.say(climate.guard + ' épuisé' + (climate.guard.startsWith('R') ? 'e' : '') + ' · Trouvez un abri', false); this.cues.push('gone'); }
    this.owed += turn.harm; this.since += dt;
    if (!turn.harm) { this.owed = this.since = 0; return []; }
    if (this.since < rules.everyS) return [];
    const damage = Math.max(1, Math.round(this.owed)); this.owed = this.since = 0;
    return [{id: 'climate', damage}];
  }
  private forecast(c: Climate, fury: number) {
    const next = this.coming, stage = !next ? '' : next.in > 0 ? next.in <= storm.warnS ? 'soon' : '' : 'here';
    if (stage === this.told) return;
    if (stage === 'soon' && this.told !== 'here') { this.say(c.stormName + ' dans ' + clock(next!.in) + ' · Cherchez un abri', false); this.cues.push('warn'); }
    if (stage === 'here') { this.say(c.stormName, false); this.cues.push('low'); }
    if (!stage && this.told === 'here' && fury < .5) this.say('Le ciel se calme', true);
    this.told = stage;
  }
  readout() {
    const n = this.now;
    if (!n) return null;
    const next = this.coming;
    return {kind: n.climate.kind, guard: this.guard, name: n.climate.short, fury: n.fury, load: n.load, tint: n.climate.tint,
      label: n.climate.calm > 0 ? n.climate.label : '', shelter: this.shelter ? shelterName[this.shelter.kind] : '', warning: this.warning,
      storm: next ? {name: n.climate.stormName, here: next.in <= 0, text: next.in > 0 ? 'dans ' + clock(next.in) : next.for === null ? 'plus tard' : 'dans ' + clock(next.for)} : null};
  }
  drain() { return this.cues.splice(0); }
  reset() { this.now = undefined; this.coming = null; this.shelter = null; this.place = this.told = ''; this.owed = this.since = this.wait = 0; }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const raw = this.store.getItem(CLIMATE_KEY);
      if (readGuard(raw) === null) return false;
      if (raw !== null || this.guard < 100) this.store.setItem(CLIMATE_KEY, JSON.stringify({version: 1, guard: Math.round(this.guard * 10) / 10}));
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type ClimateReadout = NonNullable<ReturnType<ExoClimateSession['readout']>>;
