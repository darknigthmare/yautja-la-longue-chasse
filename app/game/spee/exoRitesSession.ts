import {awe, benchStep, carcassAt, doneOn, layDown, newRitesRegister, omensOn, performRite, placeOf, readRites, respect, RITES_KEY, ritesFor, ritesTuning as data, studyPiece, tradePiece, validRites, wearPiece, workPiece, wornPieces, type Omen, type Piece, type Quality, type Rite, type RitesRegister} from './exoRites';
import {exoHuntBody, exoSpecies} from './exoBestiary';
import type {ExoHunt, ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {beastHorns} from './exoLineages';
import tuning from './data/exoHuntTuning.json';
import type {SpaceLog} from './space';
import type {ExoTake} from './exoTrophies';
import type {WildTurn} from './exoWildSession';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type BenchAction = {type: 'worked'; id: string; grade: Quality} | {type: 'wear' | 'study' | 'trade'; id: string} | {type: 'leave'};
export type RitesReadout = {rite: {id: Rite; name: string; progress: number; index: number; count: number} | null; offered: number; fear: number; staged: number; carried?: true};
export type BenchReadout = {pieces: (Piece & {species: string; step: 'clean' | 'prepare' | null; known: boolean})[]; respect: number; worn: number; notice: string; warning: string};

/** A body stays on the ground as long as it is drawn. */
export const BODY_TICKS = tuning.clock.hz * 600;

/** The rites on the ground and the bench aboard, on one register. */
export class ExoRitesSession {
  register: RitesRegister;
  /** The rite chosen for the body at hand. Null: the confirm key keeps its usual meaning. */
  pick: Rite | null = null;
  /** Fear left among those that found a staged body, 0 to 100. It fades. */
  fear = 0;
  open = false;
  /** The body on the shoulder. A blow, given or taken, lets it fall. */
  carried: string | null = null;
  private body: string | null = null;
  private time = 0;
  private notice = '';
  private failed = false;
  private readonly locked: boolean;
  private seen?: {key: unknown; takes: unknown; world: string; slot: number; list: Omen[]};
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null; try { raw = store?.getItem(RITES_KEY) ?? null; } catch { this.failed = true; }
    const read = readRites(raw); this.locked = !read; this.register = read ?? newRitesRegister();
  }
  get warning() { return this.locked ? 'Registre des rites illisible par cette version ; il est conservé.' : this.failed ? 'Registre des rites non enregistré.' : ''; }
  /** What the beasts make of the hunter: worn trophies, and the bodies they found. */
  get awe() { return Math.min(data.worn.fleeCeiling, awe(this.register) + this.fear * data.found.fearFlee); }
  get insight() { return this.register.known; }

  private at(log: SpaceLog, hunt: ExoHunt) {
    const e = log.exo, world = e?.onFoot && !e.underground && exoWorldOf(log); if (!world) return;
    return carcassAt(this.register, hunt.save.takes.filter(t => hunt.save.tick - t.tick < BODY_TICKS), {...world, lat: e.lat, lon: e.lon});
  }
  private anatomy(t: NonNullable<ReturnType<ExoRitesSession['at']>>) { return {horns: beastHorns(t, exoHuntBody(t)!.biome, t.niche)}; }
  private drop(log: SpaceLog, hunt: ExoHunt) {
    const t = hunt.save.takes.find(v => v.id === this.carried); if (t && log.exo) this.register = layDown(this.register, t, log.exo);
    this.carried = null; this.pick = null; this.time = 0;
  }
  /** Next rite of this body, then none. */
  cycle(log: SpaceLog, hunt: ExoHunt) {
    if (this.carried) { this.drop(log, hunt); return true; }
    const t = this.at(log, hunt), all = t ? ritesFor(this.register, t, this.anatomy(t)) : []; this.time = 0;
    if (!t || !all.length) { this.pick = null; return false; }
    this.pick = this.pick && this.body === t.id ? all[all.indexOf(this.pick) + 1] ?? null : all[0]; this.body = t.id; return true;
  }
  /** On the clock of the hunt. A wound, a step away or an open hand loses the gesture. */
  step(log: SpaceLog, hunt: ExoHunt, now: {jd: number; seconds: number; holding: boolean; events: readonly ExoHuntEvent[]}): WildTurn | null {
    this.fear = Math.max(0, this.fear - data.found.calmPerS * now.seconds);
    for (const e of now.events) if (e.type === 'found') this.fear = Math.min(data.found.fearMax, this.fear + e.fear);
    if (this.carried) { if (!log.exo?.onFoot || log.exo.underground || now.events.some(e => e.type === 'hurt' || e.type === 'blade')) this.drop(log, hunt); return null; }
    if (!this.pick) return null;
    const t = this.at(log, hunt); if (!t || t.id !== this.body) { this.pick = null; this.time = 0; return null; }
    if (!now.holding || now.events.some(e => e.type === 'hurt')) { this.time = 0; return null; }
    this.time += now.seconds * (hunt.tech.flay ? 2 : 1);
    const rule = data.rites[this.pick]; if (this.time < rule.seconds) return null;
    if (this.pick === 'carry') { this.carried = t.id; this.pick = null; this.time = 0; return {text: rule.done, good: true}; }
    const a = this.anatomy(t), next = performRite(this.register, t, this.pick, a, now.jd), done = next !== this.register; this.register = next; this.time = 0;
    this.pick = ritesFor(next, t, a)[0] ?? null; if (this.pick === 'erase' || this.pick === 'carry') this.pick = null;
    return done ? {text: rule.done, good: true} : null;
  }
  placeOf(t: ExoTake) { return placeOf(this.register, t); }
  doneOn(id: string) { return doneOn(this.register, id); }
  get busy() { return this.time > 0; }
  omens(log: SpaceLog, hunt: ExoHunt): readonly Omen[] {
    const world = exoWorldOf(log); if (!world || this.carried) return [];
    const key = world.system + '/' + world.body, slot = Math.floor(hunt.save.tick / 200), s = this.seen;
    if (s?.key === this.register && s.takes === hunt.save.takes && s.world === key && s.slot === slot) return s.list;
    return (this.seen = {key: this.register, takes: hunt.save.takes, world: key, slot, list: omensOn(this.register, hunt.save.takes, world, hunt.save.tick, BODY_TICKS)}).list;
  }
  readout(log: SpaceLog, hunt: ExoHunt): RitesReadout | null {
    if (this.carried) return {offered: 0, fear: Math.round(this.fear), staged: 0, rite: null, carried: true};
    const t = this.at(log, hunt); if (!t && this.fear < 1) return null;
    const all = t ? ritesFor(this.register, t, this.anatomy(t)) : [];
    return {offered: all.length, fear: Math.round(this.fear), staged: this.omens(log, hunt).filter(o => o.fear > 4).length,
      rite: this.pick && t ? {id: this.pick, name: data.rites[this.pick].name, progress: this.time / data.rites[this.pick].seconds, index: all.indexOf(this.pick) + 1, count: all.length} : null};
  }

  /** Aboard. Materials gained are paid by the caller; null when nothing changed. */
  answer(a: BenchAction): {metal: number; crystal: number} | null {
    if (a.type === 'leave') { this.open = false; this.notice = ''; return null; }
    if (a.type === 'worked') { const next = workPiece(this.register, a.id, a.grade); if (next === this.register) return null; this.register = next; this.notice = next.pieces.find(p => p.id === a.id)!.state === 'ready' ? 'Pièce achevée · Elle rejoint l’étagère' : 'Pièce nettoyée'; return {metal: 0, crystal: 0}; }
    if (a.type === 'trade') { const r = tradePiece(this.register, a.id); if (typeof r === 'string') { this.notice = r; return null; } this.register = r.register; this.notice = 'Pièce offerte à un autre clan'; return r; }
    const r = a.type === 'wear' ? wearPiece(this.register, a.id) : studyPiece(this.register, a.id); if (typeof r === 'string') { this.notice = r; return null; }
    this.register = r; this.notice = a.type === 'wear' ? 'Trophées portés · ' + wornPieces(r).length + ' / ' + data.worn.most : 'Point faible appris · Vos coups portent mieux sur cette espèce'; return {metal: 0, crystal: 0};
  }
  bench(): BenchReadout {
    const {register: r} = this;
    return {pieces: r.pieces.map(p => ({...p, species: exoSpecies(p, p.niche)?.name ?? '', step: benchStep(p), known: r.known.includes(p.system + '/' + p.body + '/' + p.niche)})), respect: respect(r), worn: wornPieces(r).length, notice: this.notice, warning: this.warning};
  }
  reset() { this.carried = null; this.pick = null; this.body = null; this.time = 0; this.fear = 0; this.open = false; this.notice = ''; }
  persist() {
    if (this.locked || !this.store || !validRites(this.register)) return;
    try {
      const old = this.store.getItem(RITES_KEY); if (old === null && !this.register.bodies.length && !this.register.pieces.length) return;
      const text = JSON.stringify(this.register); if (text !== old) this.store.setItem(RITES_KEY, text); this.failed = false;
    } catch { this.failed = true; }
  }
}
