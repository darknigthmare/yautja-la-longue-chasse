import {
  MISSION_KEY, acceptMission, advance, avenged, bloodTrail, bodySite, dropMission, killerName, missionBlocks, missionCard, missionMemory, missionSite, missionTuning, newMissionRegister,
  readMissionRegister, reportMission, sitePoint, validMissionRegister, type Mission, type MissionKind, type MissionRegister, type Site,
} from './exoMissions';
import {exoHuntBody, sameExoWorld, type ExoWorld} from './exoBestiary';
import {costText} from './exoCampSession';
import {barter} from './exoCamp';
import type {ExoGearSession} from './exoGearSession';
import type {ExoHuntState} from './exoHuntState';
import {exoWorldOf} from './exoHuntSession';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint} from './exoTerrain';
import type {SpaceLog} from './space';
import {starSystem} from './starCatalog';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const HZ = 60, {wreck, trail, kin, reachM, readTicks} = missionTuning;
export type MissionCue = {type: 'signal' | 'trace' | 'read' | 'armed' | 'tended' | 'aboard' | 'kept'; at?: ExoPoint} | {type: 'count'; left: number} | {type: 'burst'; at: ExoPoint};
export type MissionTurn = {text: string; done: boolean};
/** What the view needs. `memory` runs from 0 to 1 while the mask of the dead plays. */
export type MissionScene = {
  mission: Mission; site: Site; body: Site; trail: readonly Site[]; erased: boolean; memory: number | null; fuse: number | null;
  /** An errand told long ago: the fire is out, the blood is gone. */ old: boolean;
  /** The wounded: where he stands, and whether he walks. */ walker: {at: Site; moving: boolean; tended: boolean} | null; bowing: boolean;
};
export type MissionAction = {type: 'accept'; kind: MissionKind} | {type: 'drop' | 'report'};
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }

/** The errand in hand: its beacon, the gestures it asks for, and the word kept aboard. */
export class ExoMissionSession {
  register: MissionRegister;
  readonly locked: boolean;
  private failed = false;
  private reading: number | null = null;
  private fuse: number | null = null;
  private walk: {at: Site; moving: boolean} | null = null;
  private wait = 0;
  private notice: MissionTurn | null = null;
  private cues: MissionCue[] = [];
  private harm: {id: string; damage: number}[] = [];
  private dirty = false;
  private kept: readonly Mission[] = [];

  constructor(private readonly gear: ExoGearSession, private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(MISSION_KEY) ?? null; } catch { this.failed = true; }
    const known = readMissionRegister(raw);
    this.locked = !known; this.register = known ?? newMissionRegister();
  }
  get warning() { return this.locked ? 'Carnet des missions illisible par cette version. Il est conservé ; rien n’y sera ajouté.' : this.failed ? 'Carnet des missions non enregistré.' : ''; }
  /** Gestures do not survive a load; the step reached does. */
  reset() { this.reading = this.fuse = null; this.walk = null; this.wait = 0; this.notice = null; this.cues = []; this.harm = []; }
  drain() { const {cues} = this; this.cues = []; return cues; }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  /** A line for the mask, once. */
  takeNotice() { const {notice} = this; this.notice = null; return notice; }
  /** A step was passed since the last call: worth writing down at once. */
  takeDirty() { const {dirty} = this; this.dirty = false; return dirty; }

  /** The board on the deck. True when something changed. */
  answer(a: MissionAction, jd: number, aboard: boolean): MissionTurn | null {
    if (this.locked) return null;
    const before = this.register, m = before.active;
    if (a.type === 'report') {
      if (!aboard || !m) return null;
      this.register = reportMission(before, jd);
      if (this.register === before) return null;
      this.reset();
      const {gain, name} = missionCard(m.kind), got = this.gear.salvage(gain);
      return {text: name + ' · ' + (got ? 'Le bord vous remet ' + got + ' part' + (got > 1 ? 's' : '') : 'Paquetage plein, rien à prendre'), done: true};
    }
    this.register = a.type === 'accept' ? acceptMission(before, a.kind, jd) : dropMission(before);
    if (this.register === before) return null;
    this.reset();
    return {text: '', done: true};
  }

  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo, m = this.register.active;
    return world && e && m && sameExoWorld(m, world) ? {world, e, m, radius: exoHuntBody(world)!.radius} : null;
  }
  /** What the world remembers of errands that are over, and what it should. */
  recall(world: ExoWorld, kept: readonly Mission[]) { this.kept = kept.filter(m => sameExoWorld(m, world)); }
  ended(world: ExoWorld): Mission[] {
    const m = this.register.active, now = m?.site && m.step === 'report' && sameExoWorld(m, world) ? [m] : [];
    this.kept = [...now, ...this.kept.filter(k => sameExoWorld(k, world) && !now.some(n => n.n === k.n))];
    return [...this.kept];
  }
  /** The errand in hand, then the nearest place left by an older one. */
  private around(log: SpaceLog) {
    const p = this.place(log), world = exoWorldOf(log), {exo: e} = log;
    if (!world || !e) return null;
    const {radius} = exoHuntBody(world)!, seen = missionTuning.seenM + e.altitude;
    if (p?.m.site && rangeTo(e, p.m.site, radius).distance <= seen) return {...p, old: false};
    const m = this.kept.filter(k => sameExoWorld(k, world) && k.n !== p?.m.n).map(k => ({k, far: rangeTo(e, k.site!, radius).distance})).filter(k => k.far <= seen).sort((a, b) => a.far - b.far)[0]?.k;
    return m ? {world, e, m, radius, old: true} : null;
  }
  private say(text: string, done = true) { this.notice = {text, done}; }
  private pass(patch?: {takes: number}) { this.register = advance(this.register, patch); this.dirty = true; }
  /** The ship on the ground, whether the pilot stepped out of it or not. */
  private ship(e: NonNullable<SpaceLog['exo']>): ExoPoint | null { return e.onFoot ? e.ship : e.phase === 'landed' ? e : null; }

  step(log: SpaceLog, hunt: ExoHuntState) {
    if (this.fuse !== null && !this.place(log)) return this.blow(null, 1);
    const p = this.place(log); if (!p) { this.reading = null; this.walk = null; return; }
    const {e, m, radius} = p, {site} = m;
    if (!site) {
      if (e.altitude > missionTuning.acquireM || e.underground || this.wait-- > 0) return;
      this.wait = HZ;
      const found = missionSite(m, e, makeTerrain(exoHuntBody(m)!, log.exoDigs, m.system, log.exoGalleries));
      if (!found) return this.say('Signal brouillé · Changez de région', false);
      this.register = {...this.register, active: {...m, site: found}}; this.dirty = true; this.cues.push({type: 'signal'});
      return this.say(missionCard(m.kind).signal + ' · ' + kilometres(rangeTo(e, found, radius).distance));
    }
    const foot = e.onFoot && !e.underground, far = rangeTo(e, site, radius).distance;
    if (m.step === 'find' && foot && far < missionTuning.findM) {
      this.pass(); this.cues.push({type: 'signal', at: site});
      return this.say(m.kind === 'wreck' ? 'L’épave · Trouvez le pilote' : m.kind === 'trail' ? 'Capsule vide · Du sang part d’ici' : 'Il est vivant');
    }
    if (m.step === 'track' && foot) {
      const next = bloodTrail(m, radius)[m.found];
      if (rangeTo(e, next, radius).distance > trail.markM) return;
      const found = m.found + 1; this.register = {...this.register, active: {...m, found}}; this.dirty = true; this.cues.push({type: 'trace', at: next});
      if (found < trail.traces) return this.say('Sang · ' + found + ' sur ' + trail.traces);
      this.pass(); return this.say('Il est là');
    }
    if (this.reading !== null) {
      if (m.step !== 'read' || !foot || rangeTo(e, bodySite(m, radius), radius).distance > reachM + 1.5) { this.reading = null; return; }
      if (++this.reading >= readTicks) this.learn(m, hunt);
      return;
    }
    if (this.fuse !== null) {
      const left = Math.ceil(this.fuse / HZ); this.fuse--;
      if (this.fuse <= 0) { this.blow(site, far); return; }
      if (Math.ceil(this.fuse / HZ) !== left) this.cues.push({type: 'count', left: left - 1});
      return;
    }
    if (m.step === 'avenge' && avenged(m, hunt)) { this.pass(); return this.say('La dette est payée · Rentrez le dire'); }
    if (m.step === 'ship') this.lead(m, e, radius);
  }
  private learn(m: Mission, hunt: ExoHuntState) {
    this.reading = null; this.pass({takes: hunt.takes.length}); this.cues.push({type: 'kept'});
    this.say(m.kind === 'wreck' ? 'Le bracelet du mort tient encore · Posez la charge au cœur' : 'Le masque l’a vue · ' + killerName(m));
  }
  private blow(site: Site | null, far: number) {
    this.fuse = null;
    if (this.register.active?.step === 'charge') this.pass();
    if (!site) return;
    this.cues.push({type: 'burst', at: site});
    if (far < wreck.reachM) this.harm.push({id: 'blast', damage: Math.round(wreck.harm * (1 - .55 * far / wreck.reachM))});
    this.say('Il ne reste rien à trouver · Rentrez le dire');
  }
  /** He walks on his own legs to the ramp, and waits when the ship is gone. */
  private lead(m: Mission, e: NonNullable<SpaceLog['exo']>, radius: number) {
    const from = bodySite(m, radius), ship = this.ship(e), w = this.walk ??= {at: from, moving: false};
    if (!ship || rangeTo(from, ship, radius).distance > kin.shipM) { if (rangeTo(e, w.at, radius).distance > 90) w.at = from; w.moving = false; return; }
    if (!w.moving) { w.moving = true; this.say('« ' + missionTuning.kinWords.walk + ' »'); }
    const {distance, bearing} = rangeTo(w.at, ship, radius);
    if (distance <= kin.boardM) { this.walk = null; this.pass(); this.cues.push({type: 'aboard', at: ship}); return this.say('« ' + missionTuning.kinWords.aboard + ' »'); }
    const q = travel(w.at, bearing, kin.paceMps / HZ, radius); w.at = {lat: q.lat, lon: q.lon, heading: wrap(bearing + q.turn)};
  }

  /** What the confirm key would do here. */
  private near(log: SpaceLog) {
    const p = this.place(log); if (!p?.e.onFoot || p.e.underground || !p.m.site) return null;
    const {m, e, radius} = p, by = (q: ExoPoint, reach = reachM) => rangeTo(e, q, radius).distance <= reach;
    if (m.step === 'read' && by(bodySite(m, radius))) return {p, label: this.reading === null ? 'S’incliner et lire son masque' : 'Avancer la mémoire', blocked: ''};
    if (m.step === 'charge' && this.fuse === null && by(sitePoint(p.m.site!, wreck.coreAt, radius), reachM + 1)) return {p, label: 'Armer le bracelet du mort', blocked: ''};
    if (m.step === 'tend' && by(bodySite(m, radius))) return {p, label: 'Le soigner · ' + costText(kin.cost), blocked: barter(this.gear.register, kin.cost) === 'poor' ? 'Il faut ' + costText(kin.cost) : ''};
    return null;
  }
  act(log: SpaceLog, hunted: boolean): MissionTurn | null {
    const n = this.near(log); if (!n || this.locked) return null;
    const {m, e} = n.p;
    if (hunted) return {text: 'Une bête vous suit · Pas maintenant', done: false};
    if (n.blocked) return {text: n.blocked, done: false};
    if (m.step === 'read') {
      if (this.reading === null) { this.reading = 0; this.cues.push({type: 'read', at: e}); return {text: '', done: true}; }
      // Each press moves to the next part of the recording.
      const parts = missionMemory(m).length; this.reading = Math.min(readTicks - 1, Math.ceil((this.reading + 1) * parts / readTicks) * readTicks / parts);
      return {text: '', done: true};
    }
    if (m.step === 'charge') { this.fuse = wreck.fuseS * HZ; this.cues.push({type: 'armed', at: m.site!}); return {text: 'Charge armée · Éloignez-vous à ' + wreck.reachM + ' m', done: true}; }
    if (!this.gear.trade(kin.cost, {})) return null;
    this.pass(); this.cues.push({type: 'tended', at: e});
    return {text: '« ' + missionTuning.kinWords.after + ' »', done: true};
  }
  /** The recording fills the mask: nothing else answers the keys. */
  get busy() { return this.reading !== null; }
  close() { this.reading = null; }

  hold(log: SpaceLog, before: {lat: number; lon: number; floor: number}) {
    const p = this.around(log);
    if (!p?.e.onFoot || !p.m.site || this.erased(p.m) || before.lat === p.e.lat && before.lon === p.e.lon) return;
    if (missionBlocks(p.m, before, p.e, p.radius)) Object.assign(p.e, before, {motion: 0});
  }
  private erased(m: Mission) { return m.kind === 'wreck' && m.step === 'report'; }
  /** The landing gear keeps off the wreck, the pod and the wounded. */
  under(log: SpaceLog) { const p = this.around(log); return !!p?.m.site && !this.erased(p.m) && rangeTo(p.e, p.m.site, p.radius).distance < (p.m.kind === 'wreck' ? 38 : 15); }

  scene(log: SpaceLog): MissionScene | null {
    const p = this.around(log); if (!p?.m.site) return null;
    const {m, radius, old} = p, site = p.m.site;
    const body = bodySite(m, radius);
    return {mission: m, site, body, old, trail: m.kind === 'trail' && !old ? bloodTrail(m, radius) : [], erased: this.erased(m), memory: this.reading === null ? null : this.reading / readTicks,
      fuse: this.fuse === null ? null : this.fuse / HZ, bowing: this.reading !== null,
      walker: m.kind === 'kin' && m.step !== 'report' ? {at: this.walk?.at ?? body, moving: !!this.walk?.moving, tended: m.step === 'ship'} : null};
  }
  readout(log: SpaceLog | null | undefined) {
    const m = this.register.active; if (!m) return null;
    const card = missionCard(m.kind), body = exoHuntBody(m)!, where = {world: body.name, system: starSystem(m.system)!.name}, p = log ? this.place(log) : null;
    const base = {kind: m.kind, step: m.step, name: card.name, signal: card.signal, ...where, warning: this.warning, here: !!p, order: this.walk?.moving ? 'Il marche vers la navette' : order(m, where.world, where.system, !!p)};
    if (!p || !m.site) return {...base, bearing: null, act: null, fuse: null, memory: null, plea: null};
    const {e, radius} = p, goal = target(m, m.site, this.walk?.at, radius), {distance, bearing} = rangeTo(e, goal ?? m.site, radius), near = this.near(log!), lines = missionMemory(m);
    const at = this.reading === null ? 0 : Math.min(lines.length - 1, Math.floor(this.reading / readTicks * lines.length));
    return {...base,
      bearing: goal && distance > 5 ? {distance, turn: wrap(bearing - e.heading)} : null,
      act: near && {label: near.label, blocked: near.blocked},
      fuse: this.fuse === null ? null : {left: Math.ceil(this.fuse / HZ), safe: distance > wreck.reachM},
      memory: this.reading === null ? null : {line: lines[at], index: at, count: lines.length, share: this.reading / readTicks},
      plea: m.step === 'tend' && distance < 9 ? missionTuning.kinWords.plea : null};
  }

  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(MISSION_KEY);
      if (current === null && !this.register.active && !this.register.done.length) return true;
      if (current !== null && !readMissionRegister(current)) return false;
      if (!validMissionRegister(this.register)) { this.failed = true; return false; }
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(MISSION_KEY, text);
      this.failed = false; return true;
    } catch { this.failed = true; return false; }
  }
}
export type MissionReadout = NonNullable<ReturnType<ExoMissionSession['readout']>>;

export const kilometres = (n: number) => n < 1000 ? Math.round(n / 10) * 10 + ' m' : (n / 1000).toLocaleString('fr-FR', {maximumFractionDigits: 1}) + ' km';
/** The mask points at what is known. Blood is followed by eye: no arrow leads to the next trace. */
function target(m: Mission, site: Site, walker: Site | undefined, radius: number): ExoPoint | null {
  switch (m.step) {
    case 'find': return site;
    case 'read': case 'tend': return bodySite(m, radius);
    case 'charge': return sitePoint(site, wreck.coreAt, radius);
    case 'ship': return walker ?? bodySite(m, radius);
    default: return null;
  }
}
function order(m: Mission, world: string, system: string, here: boolean) {
  if (m.step === 'report') return 'Rentrer au vaisseau et rendre compte';
  if (!here) return world + ' · ' + system;
  switch (m.step) {
    case 'find': return m.site ? 'Rejoindre le signal' : 'Survoler le sol à moins de 1 400 m pour capter le signal';
    case 'read': return 'Lire le masque du mort';
    case 'track': return 'Suivre le sang · ' + m.found + ' sur ' + trail.traces;
    case 'charge': return 'Armer la charge au cœur de l’épave';
    case 'tend': return 'Soigner le blessé';
    case 'ship': return 'Poser la navette à moins de ' + kin.shipM + ' m de lui';
    case 'avenge': return 'Abattre la bête · ' + killerName(m);
  }
}
