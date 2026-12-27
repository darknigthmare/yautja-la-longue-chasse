import {newBanned, type BannedRegister} from './exoBanned';
import {exoHuntBody, sameExoWorld, type ExoWorld} from './exoBestiary';
import type {ExoGearSession} from './exoGearSession';
import {exoWorldOf} from './exoHuntSession';
import {
  MANDATE_KEY, acceptMandate, dropMandate, mandateTuning, newMandates, outlaw, readMandates, readTrace, reportMandate, settleMandate, traceWords, type MandateRegister,
} from './exoMandates';
import {missionBlocks, missionSite, type Mission} from './exoMissions';
import {kilometres, type MissionReadout, type MissionScene, type MissionTurn} from './exoMissionSession';
import {makeTerrain, rangeTo, wrap} from './exoTerrain';
import type {SpaceLog} from './space';
import {seedOf, starSystem} from './starCatalog';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export type MandateAction = {type: 'accept'; world: ExoWorld} | {type: 'drop' | 'report'};
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
const {readM, gain} = mandateTuning;

/** The mandate in hand: the pod to read, then the one to bring back. The duel itself belongs to the banished session. */
export class ExoMandateSession {
  register: MandateRegister;
  readonly locked: boolean;
  private failed = false;
  private wait = 0;
  private notice: MissionTurn | null = null;
  private dirty = false;
  /** Set by the expedition. */
  met: () => BannedRegister = newBanned;
  constructor(private readonly gear: Pick<ExoGearSession, 'salvage'>, private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(MANDATE_KEY) ?? null; } catch { this.failed = true; }
    const known = readMandates(raw); this.locked = !known; this.register = known ?? newMandates();
  }
  get warning() { return this.locked ? 'Registre des mandats illisible par cette version. Il est conservé.' : this.failed ? 'Registre des mandats non enregistré.' : ''; }
  takeNotice() { const {notice} = this; this.notice = null; return notice; }
  takeDirty() { const {dirty} = this; this.dirty = false; return dirty; }
  /** Whether the outlaw of this world must be brought back rather than unmasked. */
  readonly seeks = (w: ExoWorld) => !!this.register.active && this.register.active.step !== 'report' && sameExoWorld(this.register.active, w);
  settle(w: ExoWorld, alive: boolean) { const before = this.register; this.register = settleMandate(before, w, alive); if (this.register !== before) this.dirty = true; }

  answer(a: MandateAction, jd: number, aboard: boolean): MissionTurn | null {
    if (this.locked) return null;
    const before = this.register;
    if (a.type === 'report') {
      if (!aboard || !before.active) return null;
      this.register = reportMandate(before, jd); if (this.register === before) return null;
      const {alive} = before.active, got = this.gear.salvage(gain[alive ? 'alive' : 'dead']);
      return {text: (alive ? 'Prisonnier rendu' : 'Mandat clos') + ' · ' + (got ? 'Le bord vous remet ' + got + ' part' + (got > 1 ? 's' : '') : 'Paquetage plein, rien à prendre'), done: true};
    }
    this.register = a.type === 'accept' ? acceptMandate(before, this.met(), a.world, jd) : dropMandate(before);
    return this.register === before ? null : {text: '', done: true};
  }

  /** The pod, when the hunter is on its world. */
  private place(log: SpaceLog | null | undefined) {
    const m = this.register.active, world = log && exoWorldOf(log), e = log?.exo;
    if (!m || m.step !== 'trace' && m.step !== 'hunt' || !world || !e || world.system !== m.system || world.body !== m.trace) return null;
    return {m, world, e, radius: exoHuntBody(world)!.radius};
  }
  private pod(world: ExoWorld): Mission { return {...world, kind: 'kin', n: seedOf('capsule/' + world.system + '/' + this.register.active!.body) % 512, jd: 0, site: null, step: 'report', found: 0, takes: 0}; }
  step(log: SpaceLog) {
    const p = this.place(log); if (!p || p.m.site || p.e.altitude > 1400 || p.e.underground || this.wait-- > 0) return;
    this.wait = 60;
    const {lat, lon} = p.e, site = missionSite(this.pod(p.world), {lat, lon}, makeTerrain(exoHuntBody(p.world)!, log.exoDigs, p.world.system, log.exoGalleries));
    if (!site) { this.notice = {text: 'Signal brouillé · Changez de région', done: false}; return; }
    this.register = {...this.register, active: {...p.m, site}}; this.dirty = true;
    this.notice = {text: mandateTuning.signal + ' · ' + kilometres(rangeTo(p.e, site, p.radius).distance), done: true};
  }
  private near(log: SpaceLog | null | undefined) {
    const p = this.place(log); return !!p && p.m.step === 'trace' && !!p.m.site && p.e.onFoot && !p.e.underground && rangeTo(p.e, p.m.site, p.radius).distance <= readM;
  }
  act(log: SpaceLog, hunted: boolean): MissionTurn | null {
    if (this.locked || !this.near(log)) return null;
    if (hunted) return {text: 'Une bête vous suit · Pas maintenant', done: false};
    this.register = readTrace(this.register); const m = this.register.active!;
    return {text: '« ' + traceWords(m) + exoHuntBody(m)!.name + '. »', done: true};
  }
  /** The pod stops a walker. */
  hold(log: SpaceLog, before: {lat: number; lon: number; floor: number}) {
    const p = this.place(log);
    if (p?.m.site && p.e.onFoot && missionBlocks({...this.pod(p.world), site: p.m.site}, before, p.e, p.radius)) Object.assign(p.e, before, {motion: 0});
  }
  under(log: SpaceLog) { const p = this.place(log); return !!p?.m.site && rangeTo(p.e, p.m.site, p.radius).distance < 15; }
  scene(log: SpaceLog): MissionScene | null {
    const p = this.place(log); if (!p?.m.site || rangeTo(p.e, p.m.site, p.radius).distance > 1100 + p.e.altitude) return null;
    return {mission: this.pod(p.world), site: p.m.site, body: p.m.site, trail: [], erased: false, memory: null, fuse: null, walker: null, bowing: false};
  }
  /** In the shape of an errand: one line, one arrow, one gesture. */
  readout(log: SpaceLog | null | undefined): MissionReadout | null {
    const m = this.register.active; if (!m) return null;
    const world = {system: m.system, body: m.step === 'trace' ? m.trace : m.body}, here = !!log && !!exoWorldOf(log) && sameExoWorld(exoWorldOf(log)!, world), {name} = outlaw(m), place = exoHuntBody(world)!.name, system = starSystem(m.system)!.name;
    const p = this.place(log), way = p?.m.site && m.step === 'trace' ? rangeTo(p.e, p.m.site, p.radius) : null;
    const order = m.step === 'report' ? (m.alive ? 'Ramener ' + name + ' à bord' : 'Rentrer et rendre compte') : !here ? place + ' · ' + system :
      m.step === 'hunt' ? 'Trouver ' + name + ', le défier, le lier' : m.site ? 'Lire la capsule de ' + name : 'Survoler le sol à moins de 1 400 m pour capter la capsule';
    return {kind: 'kin', step: m.step === 'report' ? 'report' : 'find', name: 'Mandat · ' + name, signal: mandateTuning.signal, world: place, system, warning: this.warning, here: here && m.step === 'trace', order,
      bearing: way && way.distance > readM ? {distance: way.distance, turn: wrap(way.bearing - p!.e.heading)} : null, act: this.near(log) ? {label: 'Lire la mémoire de bord', blocked: ''} : null, fuse: null, memory: null, plea: null};
  }
  persist() {
    if (this.locked || !this.store) return;
    try {
      const text = JSON.stringify(this.register), current = this.store.getItem(MANDATE_KEY);
      if (current === null && !this.register.active && !this.register.done.length || text === current) return;
      if (!readMandates(text)) { this.failed = true; return; }
      this.store.setItem(MANDATE_KEY, text); this.failed = false;
    } catch { this.failed = true; }
  }
}
