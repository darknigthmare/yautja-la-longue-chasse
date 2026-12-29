import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {
  BANNED_KEY, bannedAim, bannedFights, bannedInLine, bannedMark, bannedTuning, callBanned, markBanned, mayCall, meetBanned, newBanned, readBanned, stepBanned,
  type BannedCue, type BannedFoe, type BannedInput, type BannedRegister,
} from './exoBanned';
import {blowIn, type ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {makeTerrain, rangeTo, surfaceFrame, travel, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {banishedAt, type Banished} from './starDuel';
import {mul, seedOf} from './starCatalog';
import tuning from './data/exoHuntTuning.json';
import {HOME_ID} from './exoHome';
import {RESERVE_ID} from './exoReserve';
import type {WildTurn} from './exoWildSession';
import type {SpaceLog} from './space';
import {mandateTuning} from './exoMandates';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {meet, end} = bannedTuning;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type BannedScene = {foe: BannedFoe; tick: number};
const EYE = 1.7, {law} = mandateTuning, LAW_LOOK = 'war-warden';
/** No one is hunted in a reserve, at home, nor in the arena. */
const banishable = (w: ExoWorld) => w.system !== RESERVE_ID && w.system !== HOME_ID;
/** Reading, healing or marking the ground is not a trick. */
const FAIR = new Set<string>(['map', 'shard', 'beacon', 'flayer', 'sampler']);

/** The banished hunter of this world, on foot. */
export class ExoBannedSession {
  register: BannedRegister;
  private locked = false;
  private failed = false;
  foe: BannedFoe | null = null;
  private place = '';
  private afoot = 0;
  private wait = meet.firstS;
  private warned = false;
  private harm: {id: string; damage: number}[] = [];
  private cues: BannedCue[] = [];
  /** Set by the expedition: the body that the player wears, and whether the ship of this one was brought down. */
  own?: string;
  wrecked: (w: ExoWorld) => boolean = () => false;
  /** Set by the expedition: the hunter walks without a clan, an enforcer is on their trail, this outlaw must be brought back alive. */
  outcast = () => false;
  chased = () => false;
  sought: (w: ExoWorld) => boolean = () => false;
  /** What came of it, for the registers of the clan. */
  verdict: (what: 'law' | 'bound' | 'lost', w: ExoWorld) => void = () => {};
  private lawDone = false;
  private met = false;
  private hidden = 0;
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(BANNED_KEY) ?? null; } catch { this.failed = true; }
    const read = readBanned(raw);
    this.locked = !read; this.register = read ?? newBanned();
  }
  get warning() { return this.locked ? 'Registre des bannis illisible par cette version ; il est conservé.' : this.failed ? 'Registre des bannis non enregistré.' : ''; }
  reset() { this.foe = null; this.place = ''; this.afoot = 0; this.wait = meet.firstS; this.warned = false; this.lawDone = this.met = false; this.hidden = 0; this.harm = []; this.cues = []; }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  drain() { const {cues} = this; this.cues = []; return cues; }
  /** Whether this one already fell: their ship no longer waits in orbit. */
  readonly fell = (w: ExoWorld) => !!bannedMark(this.register, w);

  /** Who walks after the hunter here: the enforcer first, then the banished of the world, who leave an outcast alone unless challenged by a mandate. */
  private follower(w: ExoWorld): Banished | null {
    if (this.chased() && !this.lawDone && banishable(w)) { const n = seedOf('justicier/' + w.system + '/' + w.body); return {system: w.system, body: w.body, name: law.names[n % law.names.length], rank: law.rank}; }
    return this.fell(w) || this.outcast() && !this.sought(w) ? null : banishedAt(w.system, w.body);
  }
  private around(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e?.onFoot || e.underground || e.altitude) return null;
    const body = exoHuntBody(world)!, terrain = makeTerrain(body, log.exoDigs, world.system, log.exoGalleries);
    return {world, e, terrain, radius: body.radius};
  }
  private reads(p: {e: ExoPoint & {heading: number; pitch: number}; terrain: ExoTerrain; radius: number}): Pick<BannedInput, 'at' | 'heading' | 'pitch' | 'radius' | 'open' | 'clear'> {
    const {terrain, radius, e} = p;
    return {
      at: {lat: e.lat, lon: e.lon}, heading: e.heading, pitch: e.pitch, radius,
      open: q => { const {x, y, z} = mul(surfaceFrame(q).up, radius); return terrain.cut(x, y, z) <= 0 && !terrain.opening(x, y, z) && !terrain.builtOver(q); },
      clear: (a, b) => {
        const {distance, bearing} = rangeTo(a, b, radius), n = Math.min(28, Math.ceil(distance / 2.5)), from = terrain.sample(a) + EYE, to = terrain.sample(b) + EYE - .5;
        // Down a cliff at one's feet, no one sees the other.
        if (Math.abs(to - from) > distance * .32 + 1.5) return false;
        for (let i = 1; i < n; i++) if (terrain.sample(travel(a, bearing, distance * i / n, radius)) > from + (to - from) * i / n - .2) return false;
        return true;
      },
    };
  }
  /** Distance to them in the axis, for a shot. */
  ahead(log: SpaceLog, far = 0) {
    const p = this.foe && this.around(log);
    return p ? bannedInLine(this.foe!, this.reads(p), Math.max(far, tuning.throw.range))?.distance : undefined;
  }
  /** The fallen one lies at hand: the confirm key belongs to them. */
  target(log: SpaceLog) { const p = this.foe?.mode === 'down' ? this.around(log) : null; return !!p && rangeTo(p.e, this.foe!.at, p.radius).distance < end.handM; }
  /** The call to a duel. False when there is no one to hear it. */
  call(log: SpaceLog,lower?:()=>{ok:boolean;text:string}): WildTurn | null {
    const p = this.foe && this.around(log);
    if(!p)return null;
    const reads=this.reads(p);
    if(!mayCall(this.foe!,reads))return null;
    const order=lower?.();
    if(order&&!order.ok)return {text:order.text,good:false};
    if(!callBanned(this.foe!,reads))return null;
    this.cues.push({type: 'sworn', at: this.foe!.at});
    return {text: this.foe!.who.name + ' relève le défi · Masques bas, lames seules', good: true};
  }

  step(log: SpaceLog, jd: number, seconds: number, now: {events: readonly ExoHuntEvent[]; dodging: boolean; veiled: boolean; holding: boolean; busy: boolean; raised?:boolean}): WildTurn | null {
    const world = exoWorldOf(log), key = world ? world.system + '/' + world.body : '';
    if (key !== this.place) { this.reset(); this.place = key; }
    const p = this.around(log), who = world && (this.foe?.who ?? this.follower(world));
    if (!world) return null;
    if (!who) {
      // Among those who have no clan either: a look, and the gun goes down.
      if (!p || this.met || !this.outcast() || this.fell(world) || !banishedAt(world.system, world.body) || (this.afoot += seconds) < meet.firstS) return null;
      this.met = true; return {text: mandateTuning.outcastWord, good: true};
    }
    if (now.events.some(v => v.type === 'defeat')) {
      const won = this.foe && bannedFights(this.foe), byLaw = won && !!this.foe!.lawful; if (byLaw) { this.lawDone = true; this.verdict('law', world); } this.foe = null; this.afoot = 0; this.wait = meet.againS; this.warned = false;
      return won ? {text: byLaw ? who.name + ' vous ramène à votre vaisseau · Il dira ce qu’il a vu' : who.name + ' vous laisse au sol et disparaît', good: false} : null;
    }
    if (!p) { if (this.foe && !log.exo?.onFoot) { this.foe = null; this.afoot = 0; this.wait = meet.firstS; this.warned = false; } return null; }
    const {e, radius} = p, reads = this.reads(p);
    if (!this.foe) return this.gather(who, world, e, reads, seconds, now.busy);
    const s = this.foe, blow = blowIn(now.events);
    if (rangeTo(e, s.at, radius).distance > meet.leaveM) { this.foe = null; this.afoot = 0; this.warned = false; if (s.lawful) this.lawDone = true; return s.freed || this.fell(world) && !s.lawful ? null : {text: who.name + ' a perdu votre piste', good: true}; }
    if (s.lawful) {
      // A veil held far enough, long enough, and the trail is cold.
      this.hidden = now.veiled && !s.freed && s.oath !== 'sworn' && rangeTo(e, s.at, radius).distance > law.veilM ? this.hidden + seconds : 0;
      if (s.freed ? s.mode !== 'care' : this.hidden > law.veilS) { this.foe = null; this.afoot = 0; this.warned = false; this.lawDone = true; return s.freed ? null : {text: who.name + ' a perdu votre piste', good: true}; }
    }
    const near = now.events.some(v => v.type === 'burst' && v.kind === 'shock' && rangeTo(v.at, s.at, radius).distance < 14);
    const {harm, cues} = stepBanned(s, seconds, {...reads, dodging: now.dodging, veiled: now.veiled, still: e.motion < .05, holding: now.holding, weapon: blow?.struck ? undefined : blow?.weapon, reachM: blow?.reachM ?? 0, arc: blow?.arc ?? 0, damage: blow?.damage ?? 0,
      parried: now.events.some(v => v.type === 'parried' && v.id === 'banni'), stunned: near,
      unfair: !!now.raised || blow?.weapon === 'plasma' || now.events.some(v => v.type === 'cloak' && v.on || v.type === 'tech' && v.state === 'used' && !FAIR.has(v.kind) || v.type === 'gadget' && v.state === 'thrown')});
    this.harm.push(...harm); this.cues.push(...cues); if (this.cues.length > 48) this.cues.splice(0, this.cues.length - 48);
    let turn: WildTurn | null = null; const {name} = who;
    for (const c of cues) switch (c.type) {
      case 'laser': turn = {text: 'Trois points rouges sur vous · Bougez au dernier moment', good: false}; break;
      case 'turned': turn = {text: 'Lame détournée · Frappez lourd ou attendez son coup', good: false}; break;
      case 'care': turn = {text: name + ' se retire pour refermer ses plaies', good: false}; break;
      case 'stained': turn = {text: 'Vous avez rompu le serment du duel', good: false}; break;
      case 'broken': turn = {text: name + ' rompt son serment · Son voile revient', good: false}; break;
      case 'beaten': turn = {text: name + ' plie le genou' + (s.lawful ? '' : this.sought(world) ? ' · Liez-le' : ' · Son masque est à vous'), good: true}; break;
      case 'down': turn = {text: name + ' ouvre son bracelet et rit · Arrachez-le ou fuyez', good: false}; break;
      case 'torn': turn = {text: 'Bracelet arraché · Le compte s’arrête', good: true}; break;
      case 'taken': if (s.lawful) { this.lawDone = true; this.verdict('law', world); turn = {text: name + ' reprend son arme · « Je dirai comment tu t’es battu »', good: true}; break; }
        turn = this.close(world, jd, true); break;
      case 'burst': turn = this.close(world, jd, false); break;
    }
    if (s.mode === 'spent' && s.tick >= s.until) this.foe = null;
    return turn;
  }
  private close(world: ExoWorld, jd: number, mask: boolean): WildTurn {
    const {name} = this.foe!.who, fair = this.foe!.oath === 'sworn';
    if (this.sought(world)) {
      const bound = fair && mask; this.verdict(bound ? 'bound' : 'lost', world);
      if (bound) { this.register = markBanned(this.register, {system: world.system, body: world.body, jd, duel: true, mask: false}); this.foe!.freed = true; return {text: name + ' est lié · Le bord vient le prendre', good: true}; }
    }
    this.register = markBanned(this.register, {system: world.system, body: world.body, jd, duel: fair, mask});
    // The body stays where it fell until the hunter leaves.
    return {text: mask ? (fair ? 'Duel gagné · Masque de ' : 'Masque arraché à ') + name : name + ' est parti dans son propre souffle', good: true, ...mask ? bannedTuning.reward : {}};
  }
  private gather(who: NonNullable<ReturnType<typeof banishedAt>>, world: ExoWorld, e: ExoPoint & {heading: number; ship?: ExoPoint | null}, reads: ReturnType<ExoBannedSession['reads']>, seconds: number, busy: boolean): WildTurn | null {
    if (busy || e.ship && rangeTo(e, e.ship, reads.radius).distance < meet.shipM) return null;
    this.afoot += seconds;
    if (!this.warned && this.afoot > this.wait - meet.signS) { this.warned = true; this.cues.push({type: 'follow', at: travel(e, e.heading + Math.PI, 40, reads.radius)}); return {text: this.chased() && !this.lawDone ? 'Trois notes brèves derrière vous · Un justicier suit vos pas' : 'Un cliquetis derrière vous · Quelqu’un suit vos pas', good: false}; }
    if (this.afoot < this.wait) return null;
    for (let i = 0; i < meet.tries; i++) {
      const at = travel(e, e.heading + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .35, meet.farM - i, reads.radius);
      if (!reads.open(at)) continue;
      const lawful = this.chased() && !this.lawDone; this.foe = meetBanned(who, at, rangeTo(at, e, reads.radius).bearing, this.own, !lawful && this.wrecked(world));
      if (lawful) Object.assign(this.foe, {lawful, faithless: false, look: LAW_LOOK}); this.hidden = 0; this.afoot = 0; return null;
    }
    this.afoot = this.wait - 5; return null;
  }
  scene(log: SpaceLog): BannedScene | null { return this.foe && this.around(log) ? {foe: this.foe, tick: this.foe.tick + this.foe.units} : null; }
  readout(log: SpaceLog, vision: string) {
    const s = this.foe, p = s && this.around(log);
    if (!s || !p || s.freed || s.mode === 'dead' || s.mode === 'spent') return null;
    const reads = this.reads(p), a = bannedAim(s, reads), known = !s.veiled || vision === 'current', left = s.mode === 'down' && s.oath !== 'sworn' && !s.lawful && !s.torn ? Math.max(0, Math.ceil((s.until - s.tick) / tuning.clock.hz)) : null;
    return {name: s.who.name, rank: s.who.rank, hp: s.hp / s.full, mode: s.mode, oath: s.oath, distance: a.distance, turn: a.turn, known, fights: bannedFights(s), laser: s.mode === 'aim', call: mayCall(s, reads), left,
      gather: s.mode === 'down' && a.distance < end.handM ? {name: s.who.name, label: s.lawful ? 'Lui rendre son arme' : s.oath !== 'sworn' && !s.torn ? 'Arracher le bracelet' : s.oath === 'sworn' && this.sought(s.who) ? 'Passer les liens' : 'Prendre le masque', progress: s.hold / (s.lawful || s.oath === 'sworn' || s.torn ? end.takeTicks : end.tearTicks)} : null};
  }
  persist() {
    if (this.locked || !this.store) return;
    try {
      const current = this.store.getItem(BANNED_KEY);
      if (current === null && !this.register.marks.length || current !== null && !readBanned(current)) return;
      this.store.setItem(BANNED_KEY, JSON.stringify(this.register)); this.failed = false;
    } catch { this.failed = true; }
  }
}
export type BannedReadout = NonNullable<ReturnType<ExoBannedSession['readout']>>;
