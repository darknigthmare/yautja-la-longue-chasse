import {cutGesture,cutsWithTool,edgeBlock,edgeTime,kitLoad,prepareCut,recordCut,unloadKit,type FlayingKit,type Method} from './flayingKit';
import {hangHeight, awe, benchStep, carcassAt, doneOn, layDown, newRitesRegister, omensOn, performRite, placeOf, readRites, respect, RITES_KEY, ritesFor, ritesTuning as data, studyPiece, tradePiece, validRites, wearPiece, workPiece, wornPieces, type Omen, type Piece, type Quality, type Rite, type RitesRegister} from './exoRites';
import {exoHuntBody, exoSpecies} from './exoBestiary';
import type {ExoHunt, ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {beastHorns, ecologyOf} from './exoLineages';
import {beastBuild} from './exoBeasts';
import {rangeTo, wrap, type ExoPoint} from './exoTerrain';
import {holdTuning, type Support} from './exoAnchors';
import tuning from './data/exoHuntTuning.json';
import type {SpaceLog} from './space';
import type {ExoTake} from './exoTrophies';
import type {WildTurn} from './exoWildSession';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type BenchAction = {type: 'worked'; id: string; grade: Quality} | {type: 'wear' | 'study' | 'trade'; id: string} | {type: 'leave'};
export type RitesReadout = {tool?:{method:Method;edge:number;mass:number;volume:number;seconds:number}|string;rite: {id: Rite; name: string; progress: number; index: number; count: number} | null; offered: number; fear: number; staged: number; carried?: true; /** Nearest thing that can hold the rope, bearing from the heading. */ anchor?: {name: string; distance: number; turn: number; ready: boolean}};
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
  /** What can hold a rope around the hunter, read by the view from the trees and rocks it draws. */
  around: readonly Support[] = [];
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
  private field?:()=>FlayingKit|undefined;
  private loaded?:{kit:FlayingKit;uses:number;load:ReturnType<typeof kitLoad>};
  bind(get:()=>FlayingKit|undefined){this.field=get;this.loaded=undefined;}
  get missing(){return this.field?edgeBlock(this.field()):null;}
  load(takes:readonly ExoTake[]){
    const kit=this.field?.();
    if(!kit)return;
    if(this.loaded?.kit!==kit||this.loaded.uses!==kit.cuts.length){
      this.loaded={kit,uses:kit.cuts.length,load:kitLoad(kit,takes)};
    }
    return this.loaded.load;
  }
  unload(){
    const kit=this.field?.();
    if(kit)unloadKit(kit);
    this.loaded=undefined;
  }
  method(){
    const k=this.field?.();
    if(!k||this.missing||this.busy||this.carried)return false;
    k.method=k.method==='quick'?'careful':'quick';
    return true;
  }
  private offer(t:ExoTake,hunt:ExoHunt){
    const choices=ritesFor(this.register,t,this.anatomy(t),this.holdFor(t));
    const k=this.field?.();
    if(!k)return choices;
    const take=hunt.save.takes.indexOf(t);
    return choices.filter(r=>!cutsWithTool(r)||!k.cuts.some(c=>c.take===take&&c.part===r));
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
  private half(t: ExoTake) { return beastBuild(ecologyOf(t, exoHuntBody(t)!.biome).beasts[t.niche]).long * (t.niche === 'alpha' ? 1.24 : 1) * ecologyOf(t, exoHuntBody(t)!.biome).beasts[t.niche].size * 1.06; }
  /** Nearest hold high enough for this body. */
  private nearest(t: ExoTake, from: ExoPoint) {
    const need = hangHeight(this.half(t)), {radius} = exoHuntBody(t)!; let best: {hold: Support; distance: number; bearing: number} | null = null;
    for (const hold of this.around) if (hold.high >= need) { const r = rangeTo(from, hold, radius); if (!best || r.distance < best.distance) best = {hold, ...r}; }
    return best;
  }
  private holdFor(t: ExoTake) { const n = this.nearest(t, this.placeOf(t)); return n && n.distance <= holdTuning.reachM ? n.hold : null; }
  /** Only then are the holds around worth looking for. */
  seeking(hunt: ExoHunt, e: ExoPoint) { return !!this.carried || !!hunt.world && !!carcassAt(this.register, hunt.save.takes.filter(t => hunt.save.tick - t.tick < BODY_TICKS), {...hunt.world, lat: e.lat, lon: e.lon}); }
  private rope: Support | null = null;
  get wantsRope() { return !!this.carried || this.pick === 'hang'; }
  /** The gesture under way on this body, from 0 to 1. */
  gesture(id?: string) {
    if(!this.pick||this.time<=0||!this.body||id!==undefined&&id!==this.body)return;
    const method=cutsWithTool(this.pick)?this.field?.()?.method:undefined;
    return {rite:this.pick,body:this.body,hold:this.pick==='hang'?this.rope:null,
      technique:method&&cutsWithTool(this.pick)?cutGesture(this.body,this.pick,method):undefined,
      k:Math.min(1,this.time/data.rites[this.pick].seconds)};
  }
  private drop(log: SpaceLog, hunt: ExoHunt) {
    const t = hunt.save.takes.find(v => v.id === this.carried); if (t && log.exo) this.register = layDown(this.register, t, log.exo);
    this.carried = null; this.pick = null; this.time = 0;
  }
  /** Next rite of this body, then none. */
  cycle(log: SpaceLog, hunt: ExoHunt) {
    if (this.carried) {
      // Laid down under a limb, the body is meant to go up.
      const t = hunt.save.takes.find(v => v.id === this.carried); this.drop(log, hunt);
      if (t && ritesFor(this.register, t, this.anatomy(t), this.holdFor(t)).includes('hang')) { this.pick = 'hang'; this.body = t.id; }
      return true;
    }
    const t = this.at(log, hunt), all = t ? this.offer(t,hunt) : []; this.time = 0;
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
    if (this.pick === 'hang') { this.rope = this.holdFor(t); if (!this.rope) { this.pick = null; this.time = 0; return null; } }
    const kit=this.field?.(),cut=!!this.field&&cutsWithTool(this.pick);
    if(cut&&(!kit||edgeBlock(kit)||this.locked)){
      this.time=0;this.pick=null;
      return {text:this.warning||edgeBlock(kit)!,good:false};
    }
    this.time+=now.seconds*(hunt.tech.flay?2:1)/(cut?edgeTime(kit!):1);
    const rule = data.rites[this.pick]; if (this.time < rule.seconds) return null;
    if (this.pick === 'carry') { this.carried = t.id; this.pick = null; this.time = 0; return {text: rule.done, good: true}; }
    const paid=cut&&cutsWithTool(this.pick)?prepareCut(kit,hunt.save.takes,t,this.pick):null;
    if(typeof paid==='string'){this.time=0;this.pick=null;return {text:paid,good:false};}
    const a = this.anatomy(t), hold = this.pick === 'hang' ? this.rope : this.holdFor(t), next = performRite(this.register, t, this.pick, a, now.jd, hold), done = next !== this.register; this.register = next; this.time = 0;
    if(done&&kit&&paid)recordCut(kit,paid);
    this.pick = this.offer(t,hunt)[0] ?? null; if (this.pick === 'erase' || this.pick === 'carry') this.pick = null;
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
  private pointed(log: SpaceLog, t: ExoTake | undefined): RitesReadout['anchor'] {
    const n = t && log.exo && this.nearest(t, log.exo); return n ? {name: n.hold.name, distance: n.distance, turn: wrap(n.bearing - log.exo!.heading), ready: n.distance <= holdTuning.reachM} : undefined;
  }
  readout(log: SpaceLog, hunt: ExoHunt): RitesReadout | null {
    if (this.carried) return {offered: 0, fear: Math.round(this.fear), staged: 0, rite: null, carried: true, anchor: this.pointed(log, hunt.save.takes.find(v => v.id === this.carried))};
    const t = this.at(log, hunt); if (!t && this.fear < 1) return null;
    const all=t?this.offer(t,hunt):[],k=this.field?.();
    const load=k&&this.pick&&cutsWithTool(this.pick)?this.load(hunt.save.takes):undefined;
    const tool=this.pick&&cutsWithTool(this.pick)?this.missing??(k&&load?{method:k.method,edge:k.harvest.toolCondition,
      mass:load.massKg,volume:load.volumeUnits,seconds:data.rites[this.pick].seconds*edgeTime(k)/(hunt.tech.flay?2:1)}:undefined):undefined;
    return {tool,offered: all.length, fear: Math.round(this.fear), staged: this.omens(log, hunt).filter(o => o.fear > 4).length,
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
  reset() { this.carried = null; this.pick = null; this.body = null; this.time = 0; this.fear = 0; this.around = []; this.open = false; this.notice = ''; }
  persist() {
    if (this.locked || !this.store || !validRites(this.register)) return;
    try {
      const old = this.store.getItem(RITES_KEY); if (old === null && !this.register.bodies.length && !this.register.pieces.length) return;
      const text = JSON.stringify(this.register); if (text !== old) this.store.setItem(RITES_KEY, text); this.failed = false;
    } catch { this.failed = true; }
  }
}
