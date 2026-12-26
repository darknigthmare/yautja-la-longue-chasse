import {localHabitats, type Habitat} from './biosphere';
import type {ExoCampSession} from './exoCampSession';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import {validGalleries} from './exoGalleries';
import {exoWorldOf} from './exoHuntSession';
import type {ExoMissionSession} from './exoMissionSession';
import type {ExoRitesSession} from './exoRitesSession';
import {DIG_LIMIT} from './exoSurface';
import {makeTerrain} from './exoTerrain';
import type {ExoTake} from './exoTrophies';
import {GALLERY_LIMIT} from './gallery';
import {nearbyRegions, regionKey, REGION_LIMIT} from './habitatCells';
import type {SpaceLog} from './space';
import {
  headOf, joinDigs, joinGalleries, joinHabitats, memoryTuning as tuning, newWorldRecord, passTime, validWorldRecord, worldId, type WorldHead, type WorldRecord,
} from './worldMemory';
import {browserShelf, type WorldShelf} from './worldShelf';

export type KeeperWord = {text: string; good: boolean};
type Here = {id: string; world: ExoWorld; record: WorldRecord | null; answer?: {raw: unknown} | {failed: true}; locked: boolean; resumed: boolean};
type Hunt = {takes: readonly ExoTake[]};
const plural = (n: number, one: string, many: string) => n + ' ' + (n > 1 ? many : one);
export const since = (days: number) => days >= 730 ? Math.floor(days / 365.25) + ' ans' : days >= 60 ? Math.floor(days / 30.4) + ' mois' :
  days >= 1 ? plural(Math.floor(days), 'jour', 'jours') : days * 24 >= 1 ? Math.floor(days * 24) + ' h' : Math.max(1, Math.floor(days * 1440)) + ' min';

/** Joins what every world remembers to the running expedition. The registers in play stay as they are: they hold
 * the world under the feet of the hunter. This one puts away the others, and gives them back on arrival. */
export class WorldKeeper {
  heads: readonly WorldHead[] = [];
  private here?: Here;
  private started = false;
  private failed = false;
  private wroteAt = -Infinity;
  private mark?: unknown[];
  private regions: readonly Habitat[] = [];
  private readonly words: KeeperWord[] = [];
  /** One request at a time: a world left and found again at once reads what was just written. */
  private queue: Promise<unknown>;

  constructor(private readonly camps: ExoCampSession, private readonly missions: ExoMissionSession, private readonly shelf: WorldShelf | null = browserShelf()) {
    this.queue = shelf ? shelf.heads().then(rows => { this.heads = [...this.heads, ...rows.filter(r => r && !this.heads.some(h => worldId(h) === worldId(r)))]; }).catch(() => { this.failed = true; }) : Promise.resolve();
  }
  get warning() {
    return this.failed ? 'Mémoire des mondes non enregistrée.' : this.here?.locked ? 'Mémoire de ce monde illisible par cette version. Elle est conservée ; ce passage n’y sera pas ajouté.' : '';
  }
  /** Everything asked so far is on the shelf. */
  settled() { return this.queue; }
  takeWord() { return this.words.shift() ?? null; }
  reset() { this.here = undefined; this.started = false; this.regions = []; this.mark = undefined; this.wroteAt = -Infinity; }

  private ask(work: (shelf: WorldShelf) => Promise<void>) {
    const {shelf} = this;
    if (!shelf) return;
    this.queue = this.queue.then(() => work(shelf)).then(() => { this.failed = false; }, () => { this.failed = true; });
  }
  private async put(shelf: WorldShelf, record: WorldRecord, prey: number) {
    const head = headOf(record, prey), id = worldId(record);
    await shelf.write(id, record, head);
    this.heads = [head, ...this.heads.filter(h => worldId(h) !== id)];
  }

  /** Before each step of the world: nothing may be generated where something is remembered. */
  step(log: SpaceLog, jd: number, hunt: Hunt, rites: ExoRitesSession) {
    const world = exoWorldOf(log), id = world && worldId(world);
    if (id !== this.here?.id) {
      if (this.here) this.persist(log, jd, hunt, rites, true);
      this.here = undefined; this.regions = [];
      if (world && id && validHuntDate(jd)) this.arrive(world, id);
    }
    this.started = true;
    const {here} = this;
    if (!here || !log.exo) return;
    // The simulation runs right after this: what comes back must be there before it generates anything.
    if (!here.record && here.answer && !here.locked) this.open(log, jd, here, rites);
    if (!here.record) return;
    this.watch(log, jd, here.record);
    this.restore(log, jd, here.record);
    this.regions = log.biosphere?.regions ?? [];
  }
  private arrive(world: ExoWorld, id: string) {
    const here: Here = this.here = {id, world, record: null, locked: false, resumed: !this.started};
    if (!this.shelf) { here.answer = {raw: undefined}; return; }
    this.ask(async shelf => { try { here.answer = {raw: await shelf.read(id)}; } catch (error) { here.answer = {failed: true}; throw error; } });
  }
  private open(log: SpaceLog, jd: number, here: Here, rites: ExoRitesSession) {
    const {answer, world} = here;
    // An unreadable shelf must never be overwritten by a world that looks new.
    if (!answer || 'failed' in answer || answer.raw !== undefined && !validWorldRecord(answer.raw, world)) { here.locked = true; return; }
    const known = answer.raw as WorldRecord | undefined, kept = known ?? newWorldRecord(world, jd);
    this.relieve(log, jd, world);
    // The book of camps holds one shelter: the one of another world is put away before this world takes its place.
    const camp = this.camps.register.camp;
    if (camp && !sameExoWorld(camp, world)) this.file(camp, jd, r => ({...r, camp}));
    if (known) {
      this.camps.recall(world, kept.camp);
      rites.recall(world, kept.bodies);
      this.dig(log, kept);
      this.revive(log, jd, kept);
      if (!here.resumed) {
        const digs = kept.digs.length + kept.galleries.length;
        this.words.push({good: true, text: ['Monde connu · Dernier passage il y a ' + since(Math.max(0, jd - kept.last)), kept.camp && 'Abri debout',
          digs && plural(digs, 'forage', 'forages')].filter(Boolean).join(' · ')});
      }
    }
    this.missions.recall(world, kept.sites);
    here.record = {...kept, last: Math.max(kept.last, jd), stays: kept.stays + (here.resumed && known ? 0 : 1)};
    this.wroteAt = -Infinity;
  }
  /** Traces of the ground go back into the log, unless they would no longer fit with what is there. */
  private dig(log: SpaceLog, kept: WorldRecord) {
    if (kept.digs.length) log.exoDigs = joinDigs(log.exoDigs ?? [], kept.digs).slice(0, DIG_LIMIT);
    if (!kept.galleries.length) return;
    const galleries = joinGalleries(log.exoGalleries ?? [], kept.galleries);
    if (validGalleries(galleries)) log.exoGalleries = galleries;
  }
  /** A herd generated while the shelf was read gives way to the one that was known. */
  private revive(log: SpaceLog, jd: number, kept: WorldRecord) {
    if (!log.biosphere) return;
    const old = new Map(kept.habitats.map(k => [regionKey(k.habitat), k])), terrain = this.terrain(log, kept);
    log.biosphere = {...log.biosphere, regions: log.biosphere.regions.map(h => {
      const k = sameExoWorld(h, kept) ? old.get(regionKey(h)) : undefined;
      return k && k.habitat.ticks > h.ticks ? passTime(k.habitat, jd - k.jd, terrain) : h;
    })};
  }
  private terrain(log: SpaceLog, world: ExoWorld) { return makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries); }

  /** A region that leaves the window of the simulation is put away with the date. */
  private watch(log: SpaceLog, jd: number, record: WorldRecord) {
    const now = log.biosphere?.regions ?? [];
    if (now === this.regions) return;
    const gone = this.regions.filter(h => sameExoWorld(h, record) && !now.some(n => n.x === h.x && n.y === h.y && n.z === h.z && sameExoWorld(n, h)));
    if (gone.length) record.habitats = joinHabitats(gone.map(habitat => ({jd, habitat})), record.habitats);
  }
  /** A region about to be entered comes back as time left it. */
  private restore(log: SpaceLog, jd: number, record: WorldRecord) {
    const e = log.exo!, body = exoHuntBody(record)!;
    if (!record.habitats.length || e.altitude > 215) return;
    const live = new Set(log.biosphere?.regions.filter(h => sameExoWorld(h, record)).map(regionKey));
    const wanted = nearbyRegions(e, body).map(regionKey).filter(key => !live.has(key));
    const back = wanted.flatMap(key => record.habitats.find(k => regionKey(k.habitat) === key) ?? []);
    if (!back.length) return;
    const terrain = this.terrain(log, record), life = log.biosphere ?? {regions: [], fraction: 0};
    const near = localHabitats(log.biosphere, e, body), rest = life.regions.filter(h => !near.includes(h));
    const all = [...near, ...back.map(k => passTime(k.habitat, jd - k.jd, terrain)), ...rest], out = all.slice(REGION_LIMIT).filter(h => sameExoWorld(h, record));
    if (out.length) record.habitats = joinHabitats(out.map(habitat => ({jd, habitat})), record.habitats);
    log.biosphere = {...life, regions: all.slice(0, REGION_LIMIT)};
  }

  /** Other worlds leave the log once they weigh on it, and only after the shelf took them. */
  private relieve(log: SpaceLog, jd: number, world: ExoWorld) {
    const heavy = (log.exoDigs?.length ?? 0) > tuning.relieve.digs || (log.exoGalleries?.length ?? 0) > tuning.relieve.galleries;
    if (!heavy || !this.shelf) return;
    const others = new Map([...log.exoDigs ?? [], ...log.exoGalleries ?? []].filter(d => !sameExoWorld(d, world)).map(d => [worldId(d), {system: d.system, body: d.body}]));
    for (const w of others.values()) {
      const digs = (log.exoDigs ?? []).filter(d => sameExoWorld(d, w)).map(d => ({...d})), galleries = (log.exoGalleries ?? []).filter(g => sameExoWorld(g, w)).map(g => ({...g}));
      this.file(w, jd, r => ({...r, digs: joinDigs(digs, r.digs).slice(0, DIG_LIMIT), galleries: joinGalleries(galleries, r.galleries)}), () => {
        // The hunter may have come back while the shelf was writing.
        if (this.here?.id === worldId(w)) return;
        if (log.exoDigs) log.exoDigs = log.exoDigs.filter(d => !sameExoWorld(d, w));
        if (log.exoGalleries) log.exoGalleries = log.exoGalleries.filter(g => !sameExoWorld(g, w));
      });
    }
  }
  private file(w: ExoWorld, jd: number, change: (r: WorldRecord) => WorldRecord, done?: () => void) {
    this.ask(async shelf => {
      const world = {system: w.system, body: w.body}, id = worldId(world), raw = await shelf.read(id);
      if (raw !== undefined && !validWorldRecord(raw, world)) return;
      await this.put(shelf, change(raw as WorldRecord | undefined ?? newWorldRecord(world, jd)), this.heads.find(h => worldId(h) === id)?.prey ?? 0);
      done?.();
    });
  }

  /** Called with every save of the expedition. The living part is written now and then, a deed at once. */
  persist(log: SpaceLog | null | undefined, jd: number, hunt: Hunt, rites: ExoRitesSession, leaving = false) {
    const {here} = this, record = here?.record;
    if (!log || !here || !record || here.locked || !validHuntDate(jd)) return;
    const camp = this.camps.register.camp, mine = <T extends ExoWorld>(rows: readonly T[] | undefined) => (rows ?? []).filter(r => sameExoWorld(r, here.world));
    const digs = mine(log.exoDigs), galleries = mine(log.exoGalleries), bodies = mine(rites.register.bodies);
    const mark = [camp, digs.length, digs.reduce((n, d) => n + d.depth, 0), galleries.length, galleries.reduce((n, g) => n + g.sections + (g.blocked ? .5 : 0), 0), rites.register.bodies, this.missions.register.active];
    const seconds = (jd - this.wroteAt) * 86400;
    if (!leaving && seconds >= 0 && seconds < tuning.writeSeconds && this.mark?.every((v, i) => v === mark[i])) return;
    this.mark = mark; this.wroteAt = jd;
    const ids = new Set(bodies.map(b => b.id));
    Object.assign(record, {
      last: Math.max(record.last, jd), camp: camp && sameExoWorld(camp, here.world) ? camp : null,
      digs: joinDigs(digs, record.digs).slice(0, DIG_LIMIT), galleries: joinGalleries(galleries, record.galleries).slice(0, GALLERY_LIMIT),
      bodies: [...record.bodies.filter(b => !ids.has(b.id)), ...bodies].slice(-tuning.bodies),
      habitats: joinHabitats(mine(log.biosphere?.regions).map(habitat => ({jd, habitat})), record.habitats),
      sites: this.missions.ended(here.world).slice(0, tuning.sites),
    } satisfies Partial<WorldRecord>);
    // The simulation goes on with these very objects: the shelf gets its own copy now.
    const copy = structuredClone(record), prey = hunt.takes.filter(t => sameExoWorld(t, here.world)).length;
    this.ask(shelf => this.put(shelf, copy, prey));
  }
}
