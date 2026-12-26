import {
  CAMP_KEY, answerFire, barter, campBlocks, campOn, campPoint, campSite, campTuning, campLayout, fireSpan, fireTuning, firesNear, greet, mayAnswer, meeting,
  newCampRegister, raiseCamp, readCampRegister, someone, strikeCamp, type Camp, type CampRegister, type Cost, type Fire, type Person,
} from './exoCamp';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {materialCard, materials} from './exoGear';
import {exoWorldOf} from './exoHuntSession';
import {makeTerrain, rangeTo, wrap, type ExoPoint} from './exoTerrain';
import type {ExoGearSession} from './exoGearSession';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** One line for the mask, and what the hunter's body gets out of it. */
export type CampTurn = {text: string; done: boolean; rest?: {kits: number}};
export type CampScene = {camp: Camp | null; fires: {fire: Fire; talking: boolean}[]};
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
export const costText = (c: Cost = {}) => materials.filter(m => c[m]).map(m => materialCard(m).name + ' ' + c[m]).join(' · ');

/** The shelter, the people met around a fire, and the conversation in progress. */
export class ExoCampSession {
  register: CampRegister;
  readonly locked: boolean;
  private failed = false;
  private talk?: {fire: Fire; pick: number; reply: string | null; again: boolean};
  private seen?: {key: string; at: ExoPoint; met: unknown; list: Fire[]};

  constructor(private readonly gear: ExoGearSession, private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(CAMP_KEY) ?? null; } catch { this.failed = true; }
    const known = readCampRegister(raw);
    this.locked = !known;
    this.register = known ?? newCampRegister();
  }
  get warning() {
    return this.locked ? 'Carnet de camp illisible par cette version. Il est conservé ; ces haltes ne seront pas enregistrées.'
      : this.failed ? 'Carnet de camp non enregistré.' : '';
  }
  private ground(log: SpaceLog, world: ExoWorld) {
    return makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries);
  }
  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    return world && e && !e.underground ? {world, e, radius: exoHuntBody(world)!.radius} : null;
  }
  /** Listed again after a few metres only: the search reads the relief. */
  private around(log: SpaceLog, jd: number) {
    const p = this.place(log);
    if (!p || p.e.altitude > 1200) return [];
    const key = p.world.system + '/' + p.world.body + '/' + fireSpan(jd) + '/' + (log.exoGalleries?.length ?? 0), old = this.seen;
    if (!old || old.key !== key || old.met !== this.register.met || rangeTo(old.at, p.e, p.radius).distance > 25)
      this.seen = {key, at: {lat: p.e.lat, lon: p.e.lon}, met: this.register.met,
        list: firesNear(this.register, p.world, p.e, fireTuning.senseM + p.e.altitude + 25, jd, this.ground(log, p.world)).map(n => n.fire)};
    return this.seen!.list.map(fire => ({fire, ...rangeTo(p.e, fire, p.radius)})).sort((a, b) => a.distance - b.distance);
  }
  private own(log: SpaceLog) {
    const p = this.place(log), camp = p && campOn(this.register, p.world);
    return camp ? {camp, ...rangeTo(p.e, camp, p.radius)} : null;
  }

  /** The camp key: unfolds the shelter ahead, or folds the one at hand. */
  pitch(log: SpaceLog, jd: number, hunted: boolean): CampTurn | null {
    const p = this.place(log), {bag} = this.gear.register;
    if (!p?.e.onFoot || this.talk) return null;
    const own = this.own(log);
    if (own && own.distance <= campTuning.reachM + 1.6) {
      // A full bag keeps the shelter standing rather than losing its frame.
      if (!this.gear.trade({}, campTuning.back)) return {text: 'Paquetage plein · L’abri reste dressé', done: false};
      this.register = strikeCamp(this.register);
      return {text: 'Camp replié · ' + costText(campTuning.back) + ' repris', done: true};
    }
    if (hunted) return {text: 'Une bête vous suit · Pas de camp', done: false};
    if (typeof barter({...this.gear.register, bag}, campTuning.cost) === 'string') return {text: 'Il faut ' + costText(campTuning.cost), done: false};
    const terrain = this.ground(log, p.world), here = log.exoDigs?.filter(d => d.system === p.world.system && d.body === p.world.body) ?? [];
    const site = campSite({world: p.world, terrain, at: p.e, ship: p.e.ship, digs: here});
    if (typeof site === 'string') return {text: site, done: false};
    if (this.around(log, jd)[0]?.distance < 14) return {text: 'Quelqu’un tient déjà cette halte', done: false};
    const next = raiseCamp(this.register, p.world, site, jd), moved = !!campOn(this.register, p.world);
    if (next === this.register || !this.gear.trade(campTuning.cost, {})) return null;
    this.register = next;
    return {text: moved ? 'Camp dressé · L’ancien abri est abandonné' : 'Camp dressé', done: true};
  }
  /** The confirm key near a fire: rest at one's own, talk at another's. */
  tend(log: SpaceLog, jd: number, state: {hunted: boolean; veiled: boolean; whole: boolean}): CampTurn | null {
    if (this.talk) return this.choose(log, jd);
    const p = this.place(log);
    if (!p?.e.onFoot) return null;
    const host = this.around(log, jd)[0];
    if (host && host.distance <= fireTuning.reachM) {
      const {name} = someone(host.fire.who);
      if (state.veiled) return {text: name + ' s’est levé au bruit · Baissez le voile', done: false};
      if (state.hunted) return {text: 'Une bête vous suit · Éloignez-la du feu', done: false};
      const again = !mayAnswer(this.register, host.fire);
      this.register = greet(this.register, host.fire, jd);
      this.talk = {fire: host.fire, pick: 0, again, reply: again ? someone(host.fire.who).choices[meeting(this.register, host.fire.who)!.choice].again : null};
      return {text: '', done: true};
    }
    const own = this.own(log);
    if (!own || own.distance > campTuning.reachM) return null;
    if (state.hunted) return {text: 'Une bête vous suit · Pas de repos', done: false};
    if (state.whole) return {text: 'Vous êtes reposé', done: false};
    if (!this.gear.trade(campTuning.rest, {})) return {text: 'Il faut ' + costText(campTuning.rest) + ' pour le feu', done: false};
    return {text: 'Une veille près du feu · Forces rendues', done: true, rest: {kits: campTuning.kits}};
  }
  get talking() { return !!this.talk; }
  /** Pointer, digits or the pad: the same highlighted answer. */
  point(index: number) {
    if (!this.talk || this.talk.reply) return;
    const n = someone(this.talk.fire.who).choices.length;
    this.talk.pick = (index + n) % n;
  }
  move(step: number) { if (this.talk) this.point(this.talk.pick + step); }
  close() { this.talk = undefined; }
  private choose(log: SpaceLog, jd: number): CampTurn | null {
    const t = this.talk!;
    if (t.reply !== null) { this.close(); return {text: '', done: true}; }
    const c = someone(t.fire.who).choices[t.pick], next = answerFire(this.register, t.fire, t.pick, jd);
    if (next === this.register) return null;
    const bag = barter(this.gear.register, c.cost, c.gain);
    if (bag === 'poor') return {text: 'Il faut ' + costText(c.cost), done: false};
    if (bag === 'full') return {text: 'Paquetage plein', done: false};
    this.gear.trade(c.cost ?? {}, c.gain ?? {});
    this.register = next; t.reply = c.reply;
    return {text: '', done: true, ...(c.heal ? {rest: {kits: c.kits ?? 0}} : {})};
  }

  /** Puts a walker back where they stood when a halt is in the way. */
  hold(log: SpaceLog, before: {lat: number; lon: number; floor: number}, jd: number) {
    const p = this.place(log);
    if (!p?.e.onFoot || before.lat === p.e.lat && before.lon === p.e.lon) return;
    const own = this.own(log), host = this.around(log, jd)[0];
    if (own && own.distance < 6 && campBlocks(own.camp, false, before, p.e, p.radius) ||
        host && host.distance < 6 && campBlocks(host.fire, true, before, p.e, p.radius)) Object.assign(p.e, before, {motion: 0});
  }
  /** Every fire close enough to matter to a beast. */
  fires(log: SpaceLog, jd: number): ExoPoint[] {
    const own = this.own(log), host = this.around(log, jd)[0];
    return [...own && own.distance < 40 ? [own.camp] : [], ...host && host.distance < 40 ? [host.fire] : []];
  }
  /** The landing gear keeps off the shelter and off anyone's fire. */
  under(log: SpaceLog, jd: number) {
    const own = this.own(log), host = this.around(log, jd)[0];
    return !!own && own.distance < 10 || !!host && host.distance < 14;
  }

  scene(log: SpaceLog, jd: number): CampScene {
    const p = this.place(log);
    if (!p) { this.close(); return {camp: null, fires: []}; }
    if (this.talk && (!p.e.onFoot || rangeTo(p.e, this.talk.fire, p.radius).distance > fireTuning.leaveM)) this.close();
    const own = this.own(log);
    return {camp: own && own.distance < campTuning.senseM ? own.camp : null,
      fires: this.around(log, jd).slice(0, 2).map(({fire}) => ({fire, talking: this.talk?.fire.id === fire.id}))};
  }
  readout(log: SpaceLog, jd: number) {
    const p = this.place(log);
    if (!p) return null;
    const own = this.own(log), host = this.around(log, jd)[0], t = this.talk, foot = p.e.onFoot;
    const near = foot && host && host.distance <= fireTuning.reachM ? host.fire : null;
    let talk = null;
    if (t) {
      const who = someone(t.fire.who);
      talk = {who: t.fire.who as Person, name: who.name, role: who.role, words: t.reply ?? who.words, answered: t.reply !== null, again: t.again, pick: t.pick,
        choices: t.reply !== null ? [] : who.choices.map(c => {
          const bag = barter(this.gear.register, c.cost, c.gain);
          return {label: c.label, cost: costText(c.cost), blocked: bag === 'poor' ? 'Il manque ' + costText(c.cost) : bag === 'full' ? 'Paquetage plein' : ''};
        })};
    }
    return {
      talk, warning: this.warning,
      host: near ? {name: someone(near.who).name} : null,
      home: foot && !near && !!own && own.distance <= campTuning.reachM,
      fold: foot && !!own && own.distance <= campTuning.reachM + 1.6,
      afford: typeof barter(this.gear.register, campTuning.cost) !== 'string', cost: costText(campTuning.cost), rest: costText(campTuning.rest),
      smoke: host && host.distance <= fireTuning.senseM + p.e.altitude ? {distance: host.distance, turn: wrap(host.bearing - p.e.heading), known: !!meeting(this.register, host.fire.who)} : null,
      // The ship keeps the bearing of a shelter over the whole world: a return rarely comes down on the same spot.
      camp: own && (!foot || own.distance <= campTuning.senseM) ? {distance: own.distance, turn: wrap(own.bearing - p.e.heading)} : null,
    };
  }
  /** Where the host sits, for the scene and for the tests. */
  static seat(fire: Fire, radius: number) { return campPoint(fire, campLayout.seatX, campLayout.seatZ, radius); }

  /** The shelter of this world comes back into the book when the hunter does. One that already stands here stays. */
  recall(world: ExoWorld, camp: Camp | null) {
    if (!this.locked && !campOn(this.register, world)) this.register = {...this.register, camp};
  }

  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(CAMP_KEY);
      if (current === null && !this.register.camp && !this.register.met.length) return true;
      // Another tab may have written a newer format since.
      if (current !== null && !readCampRegister(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(CAMP_KEY, text);
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type CampReadout = NonNullable<ReturnType<ExoCampSession['readout']>>;
