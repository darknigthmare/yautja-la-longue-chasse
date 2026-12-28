import {exoHuntBody, type ExoWorld} from './exoBestiary';
import type {ExoHunt, ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {quarryOf} from './exoHoundSession';
import {bayPost, houndTuning} from './exoHounds';
import {mountTuning, stepFollow, type Carry} from './exoMounts';
import {PARTNER_IDS, PARTY_KEY, askPartner, newParty, partyTuning, readParty, type PartnerId, type PartyOrder, type PartyPresence, type PartyRegister} from './exoParty';
import {makeTerrain, rangeTo, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {partners, follow, track, flank, guard, harm, blowS, care, cues} = partyTuning, {PI} = Math;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type PartyWord = {text: string; good: boolean};
export type PartyMood = 'stand' | 'guard' | 'point' | 'face' | 'blow' | 'down' | 'care';
export type PartnerPose = {id: PartnerId; at: ExoPoint; heading: number; pace: number; mood: PartyMood; /** Seconds since the last blow, and which hand gave it. */ blow: number; hand: number; veiled: boolean};
/** What the eye and the ear share with the hunt. */
export type PartyCue = {type: 'turned' | 'close'; at: ExoPoint; id: PartnerId};
type Mate = {id: PartnerId; c: Carry; down: boolean; hurtAt: number; breakAt: number; struck: number; until: number; hand: number; there: boolean};
type Turn = {events: readonly ExoHuntEvent[]; hunt: ExoHunt; /** The first outing is under way. */ novice: boolean; /** A place where nobody else sets foot: ring, reserve, home city. */ apart: boolean; /** A duel: it is fought alone. */ duel: boolean};
const names = (ids: readonly PartnerId[]) => ids.map(id => partners[id].name).join(' et ');

export class ExoPartySession {
  register: PartyRegister;
  readonly locked: boolean;
  private failed = false;
  private time = 0;
  private ground?: {key: unknown[]; terrain: ExoTerrain; world: ExoWorld};
  private mates: Mate[] = [];
  private health: Record<PartnerId, number> = {saar: partners.saar.health, vek: partners.vek.health};
  private order: PartyOrder = 'follow';
  private prey: string | null = null;
  private name = '';
  /** Metres to the trail when it was taken up, and how many of its three signs were read. */
  private from = 0;
  private read = 0;
  private pointing = false;
  private left = 0;
  private spent = 0;
  private ashore = 0;
  /** Sent back aboard: they come out again when called, or at the next landing. */
  private aboard = false;
  private duel = false;
  private veiled = false;
  private catalogue: ExoHunt['save']['catalogue'] = [];
  private cues: PartyCue[] = [];

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null; try { raw = store?.getItem(PARTY_KEY) ?? null; } catch { this.failed = true; }
    const known = readParty(raw);
    this.locked = !known; this.register = known ?? newParty();
  }
  get warning() { return this.locked ? 'Registre des compagnons illisible par cette version. Il est conservé tel quel.' : this.failed ? 'Choix des compagnons non enregistré.' : ''; }
  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e) { this.ground = undefined; return null; }
    const key = [world.system, world.body, log.exoDigs, log.exoDigs?.reduce((n, d) => n + d.depth, 0), log.exoGalleries, log.exoGalleries?.reduce((n, d) => n + d.sections, 0)];
    if (!this.ground || key.some((k, i) => k !== this.ground!.key[i])) this.ground = {key, world, terrain: makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries)};
    return {e, world, terrain: this.ground.terrain, radius: this.ground.terrain.radius};
  }
  /** Someone was asked to come. */
  get along() { return !!this.register.along?.length; }
  /** Those still on their feet here. */
  private get up() { return this.mates.filter(m => !m.down); }

  // ---- Orders ----

  give(log: SpaceLog, order: PartyOrder): PartyWord {
    const p = this.place(log), no = (text: string) => ({text, good: false}), along = this.register.along ?? [];
    if (!p?.e.onFoot) return no('');
    if (!along.length) return no('Personne ne chasse avec vous · Carnet, page Chasseurs');
    if (!this.mates.length) { if (order === 'extract') return no(names(along) + ' · Déjà à la navette'); this.aboard = false; this.ashore = 9; this.order = 'follow'; return {text: names(along) + ' · Appel par le masque', good: true}; }
    if (!this.up.length) return no(names(this.mates.map(m => m.id)) + ' à terre · Allez les soigner');
    const who = names(this.up.map(m => m.id));
    if (this.duel && (order === 'guard' || order === 'flank' || order === 'track')) return no(who + ' · Ce défi est à toi seul');
    if (order === 'track' || order === 'flank') {
      if (p.e.underground) return no('Pas de piste sous la terre');
      const near = quarryOf(log, p.world, p.e, track.rangeM, p.radius, this.catalogue), aimed = near.find(q => q.distance < 90 && Math.abs(wrap(q.bearing - p.e.heading)) < .3);
      const prey = order === 'flank' ? aimed ?? near.find(q => q.id === this.prey) ?? near[0] : near[0];
      if (!prey) return no('Aucune bête adulte à portée');
      if (order === 'flank' && this.time < this.spent) return no(who + ' · Reprennent leur souffle · ' + Math.ceil(this.spent - this.time) + ' s');
      const lead = this.lead()!;
      this.order = order; this.prey = prey.id; this.name = prey.name; this.pointing = false; this.read = 0; this.left = flank.holdS; for (const m of this.mates) m.there = false;
      this.from = rangeTo(lead.c.at, prey.at, p.radius).distance;
      return {text: order === 'track' ? partners[lead.id].name + ' · Je prends la piste' : who + ' · Contournent · ' + prey.name, good: true};
    }
    this.order = order; this.prey = null; this.pointing = false;
    return {text: who + ' · ' + {follow: 'Vous suivent', guard: 'Vous couvrent', hold: 'Tiennent ici', regroup: 'Se regroupent', extract: 'Rejoignent la navette'}[order], good: true};
  }
  /** One key for the hunt itself: the trail, then the way around, then back together. */
  signal(log: SpaceLog) { return this.give(log, this.order === 'flank' ? 'regroup' : this.order === 'track' ? this.pointing ? 'flank' : 'regroup' : 'track'); }
  /** The other key: with the hunter, covering, holding. */
  shift(log: SpaceLog) { return this.give(log, this.order === 'follow' || this.order === 'regroup' ? 'guard' : this.order === 'guard' ? 'hold' : 'follow'); }
  /** From the book, aboard or on the ground. */
  ask(id: PartnerId, comes: boolean) {
    const before = this.register; this.register = askPartner(before, id, comes);
    if (this.register === before) return false;
    if (!comes) this.mates = this.mates.filter(m => m.id !== id); else this.aboard = false;
    return true;
  }
  /** The best reader of tracks still standing. */
  private lead() { return this.up.find(m => m.id === 'vek') ?? this.up[0]; }

  // ---- Care ----

  private beside(log: SpaceLog) {
    const p = this.place(log);
    if (!p?.e.onFoot || p.e.underground) return undefined;
    return this.mates.filter(m => { const {distance, bearing} = rangeTo(p.e, m.c.at, p.radius); return distance <= care.nearM && (distance < .8 || Math.abs(wrap(bearing - p.e.heading)) < 1.35); })
      .sort((a, b) => Number(b.down) - Number(a.down) || this.health[a.id] - this.health[b.id])[0];
  }
  /** Down at the hunter's feet they come first; a lighter wound waits for the hunter's own. */
  hurt(log: SpaceLog, whole: boolean) { const m = this.beside(log); return !!m && (m.down || whole && this.health[m.id] < partners[m.id].health * .9); }
  tend(log: SpaceLog): PartnerId | null {
    const m = this.beside(log); if (!m || !m.down && this.health[m.id] >= partners[m.id].health) return null;
    this.health[m.id] = Math.min(partners[m.id].health, this.health[m.id] + care.kit); m.down = false; return m.id;
  }

  // ---- The clock ----

  /** What the rules of the hunt must know of them, before they turn. */
  presence(log: SpaceLog): PartyPresence[] | undefined {
    const p = this.place(log);
    if (!p?.e.onFoot || !this.up.length || this.duel) return undefined;
    return this.up.map(m => ({by: m.id, at: m.c.at, guards: (this.order === 'guard' || this.order === 'flank') && this.time >= m.breakAt, bays: this.order === 'flank' && m.there ? this.prey : null}));
  }
  step(log: SpaceLog, dt: number, turn: Turn): PartyWord | null {
    const p = this.place(log); this.time += dt; this.duel = turn.duel; this.veiled = turn.hunt.cloaked; this.catalogue = turn.hunt.save.catalogue;
    for (const id of PARTNER_IDS) if (!this.mates.some(m => m.id === id)) this.health[id] = Math.min(partners[id].health, this.health[id] + care.aboardS * dt);
    if (!p || turn.apart) { this.leave(); return null; }
    const {e} = p;
    if (!e.onFoot) {
      const many = this.mates.map(m => m.id); this.leave(); this.aboard = false;
      return many.length ? {text: names(many) + (many.length > 1 ? ' remontent à bord' : ' remonte à bord'), good: true} : null;
    }
    // Their hunter was carried back to the shuttle: they are there too.
    if (turn.events.some(v => v.type === 'defeat')) { this.leave(); return null; }
    if (turn.novice && !this.register.along) this.register = {...this.register, along: [...PARTNER_IDS]};
    if (e.underground) { for (const m of this.mates) m.c.pace = 0; return null; }
    let word = this.join(p, dt);
    for (const v of turn.events) word = this.hear(v) ?? word;
    for (const m of this.mates) word = this.mend(m, dt) ?? word;
    if (this.duel && this.order !== 'hold') this.order = 'follow';
    return this.act(p, log, turn.hunt, dt) ?? word;
  }
  private leave() { this.mates = []; this.order = 'follow'; this.prey = null; this.pointing = false; this.ashore = 0; }
  /** Out of the shuttle when it is near; otherwise they catch up from behind. */
  private join({e, terrain, radius}: NonNullable<ReturnType<ExoPartySession['place']>>, dt: number): PartyWord | null {
    this.mates = this.mates.filter(m => rangeTo(e, m.c.at, radius).distance < follow.loseM);
    const late = (this.register.along ?? []).filter(id => !this.mates.some(m => m.id === id));
    if (!late.length || this.aboard) { this.ashore = 0; return null; }
    const ship = e.ship && rangeTo(e, e.ship, radius).distance < follow.shipM ? e.ship : null;
    this.ashore += dt; if (this.ashore < (ship ? partyTuning.ashoreS : partyTuning.behindS)) return null;
    const come: PartnerId[] = [];
    for (const id of late) {
      const {side} = partners[id], tries = ship ? [side * PI / 2, side * 2.4, side * .8].map(a => travel(ship, wrap(ship.heading + a), mountTuning.ride.shipM + 1.6, radius)) : [.35, .7, 1.1].map(a => travel(e, wrap(e.heading + PI + side * a), follow.farM, radius));
      const q = tries.find(v => !terrain.builtOver(v) && terrain.step(travel(v, 0, .5, radius), v, false).allowed); if (!q) continue;
      this.mates.push({id, c: {at: {lat: q.lat, lon: q.lon}, heading: rangeTo(q, e, radius).bearing, pace: 0, stride: 0, breath: 100, winded: false}, down: false, hurtAt: -99, breakAt: 0, struck: -9, until: 0, hand: 0, there: false}); come.push(id);
    }
    this.ashore = 0;
    return come.length ? {text: names(come) + (come.length > 1 ? ' chassent avec vous' : ' chasse avec vous'), good: true} : null;
  }
  private hear(v: ExoHuntEvent): PartyWord | null {
    if (v.type === 'fall' && this.prey) { this.order = 'follow'; this.prey = null; this.pointing = false; return null; }
    if (v.type !== 'broken' && v.type !== 'snapped' && v.type !== 'bayed') return null;
    const m = this.mates.find(k => k.id === v.by); if (!m) return null;
    const {name} = partners[m.id];
    if (v.type === 'bayed') { this.cue('close', m); return {text: name + (m.id === 'saar' ? ' · Je tiens la charge. Va' : ' · Elle me regarde. Va'), good: true}; }
    this.health[m.id] = Math.max(0, this.health[m.id] - v.harm * harm[v.type]); m.hurtAt = this.time; m.struck = this.time; m.until = this.time + blowS[v.type]; m.hand ^= 1; this.cue('turned', m);
    if (v.type === 'broken') m.breakAt = this.time + partners[m.id].breakS;
    if (!this.health[m.id]) { m.down = true; m.until = 0; m.there = false; return {text: name + ' est à terre · Allez le soigner', good: false}; }
    return v.type === 'broken' ? {text: name + ' brise la charge', good: true} : null;
  }
  private mend(m: Mate, dt: number): PartyWord | null {
    const most = partners[m.id].health, calm = this.time - m.hurtAt;
    if (m.down && calm > care.riseS) { m.down = false; this.health[m.id] = Math.max(this.health[m.id], care.riseHealth); return {text: partners[m.id].name + ' s’est soigné et se relève', good: true}; }
    if (!m.down && calm > care.calmS) this.health[m.id] = Math.min(most, this.health[m.id] + care.regenS * dt);
    return null;
  }
  private act({e, world, terrain, radius}: NonNullable<ReturnType<ExoPartySession['place']>>, log: SpaceLog, hunt: ExoHunt, dt: number): PartyWord | null {
    let word: PartyWord | null = null;
    const hot = (id: string) => { const a = hunt.actors[id]; return !!a && a.mode !== 'lost' && a.mode !== 'flee'; };
    const near = this.order === 'guard' || this.prey ? quarryOf(log, world, e, this.prey ? track.giveUpM : guard.reachM, radius, this.catalogue) : [];
    const foe = this.order === 'guard' ? near.find(q => hot(q.id)) : undefined, prey = this.prey ? near.find(q => q.id === this.prey) : undefined;
    if (this.prey && !prey) { this.order = 'follow'; this.prey = null; this.pointing = false; word = {text: 'La piste est perdue · ' + names(this.up.map(m => m.id)) + ' vous rejoignent', good: false}; }
    const lead = this.lead();
    for (const m of this.mates) {
      const own = partners[m.id], weak = this.health[m.id] < own.health * .35 ? .65 : 1;
      if (m.down) { m.c.pace = 0; continue; }
      const go = (goal: ExoPoint, stop: number, start: number, most = own.runMps, ship: ExoPoint | null | undefined = e.ship) => { m.c = stepFollow(m.c, goal, stop, start, terrain, {gallop: most * weak / .92, slope: own.slope}, dt, ship); };
      const face = (at: ExoPoint) => { if (m.c.pace < .8) m.c.heading = turned(m.c.heading, rangeTo(m.c.at, at, radius).bearing, 5 * dt); };
      const beside = () => go(travel(e, wrap(e.heading + own.side * follow.abeam), own.gapM, radius), .8, follow.startM);
      if (this.time < m.until) { m.c.pace = 0; continue; }
      if (this.order === 'hold') { m.c.pace = 0; continue; }
      if (this.order === 'extract' && e.ship) { go(e.ship, mountTuning.ride.shipM + 1.8, mountTuning.ride.shipM + 2, own.runMps, null); continue; }
      if (foe) { go(travel(e, wrap(foe.bearing + own.side * guard.side), Math.min(foe.distance * .5, guard.aheadM), radius), .6, 1.4); face(foe.at); continue; }
      if (prey && this.order === 'flank') {
        const post = bayPost(m.c.at, prey.at, e, radius), far = wrap(rangeTo(prey.at, e, radius).bearing + PI);
        // One closes the way out; the other opens a flank.
        go(m === this.up[0] || !post.there && !m.there ? post.goal : travel(prey.at, wrap(far + own.side * flank.wideArc), flank.standM, radius), .5, .9); face(prey.at);
        m.there = rangeTo(m.c.at, prey.at, radius).distance <= houndTuning.bay.reachM && (post.there || m.there);
        continue;
      }
      if (prey && this.order === 'track' && m === lead) { word = this.trail(m, prey, e, radius, go) ?? word; if (this.pointing) face(prey.at); continue; }
      beside();
    }
    if (this.order === 'extract') { const {ship} = e; this.mates = this.mates.filter(m => m.down || !ship || rangeTo(ship, m.c.at, radius).distance > mountTuning.ride.shipM + 2.4); if (!this.mates.length) { this.aboard = true; this.order = 'follow'; return {text: 'À la navette · Ils vous attendent', good: true}; } }
    if (this.order === 'regroup' && this.up.every(m => rangeTo(e, m.c.at, radius).distance < follow.closeM)) this.order = 'follow';
    if (this.order === 'flank' && hunt.bayed?.id === this.prey && (this.left -= dt) <= 0) { this.order = 'regroup'; this.prey = null; this.spent = this.time + flank.breathS; return {text: names(this.up.map(m => m.id)) + ' lâchent la bête · Souffle court', good: false}; }
    return word;
  }
  /** They read the three signs of a trail, and never leave their hunter far behind. */
  private trail(m: Mate, prey: {at: ExoPoint; name: string}, e: ExoPoint, radius: number, go: (goal: ExoPoint, stop: number, start: number, most?: number) => void): PartyWord | null {
    const {name} = partners[m.id], away = rangeTo(m.c.at, prey.at, radius).distance;
    if (away <= track.pointM) { m.c.pace = 0; if (this.pointing) return null; this.pointing = true; this.read = 3; return {text: name + ' · ' + cues[2] + ' · ' + prey.name, good: true}; }
    if (this.pointing && away < track.pointM * 1.5) { m.c.pace = 0; return null; }
    this.pointing = false;
    if (rangeTo(m.c.at, e, radius).distance > track.leadM && away < rangeTo(e, prey.at, radius).distance) m.c.pace = 0; else go(prey.at, track.pointM * .9, track.pointM * .95, track.paceMps);
    const done = (this.from - away) / Math.max(1, this.from - track.pointM), sign = done > .66 ? 2 : done > .2 ? 1 : 0;
    if (sign <= this.read) return null;
    this.read = sign; return {text: name + ' · ' + cues[sign - 1], good: true};
  }
  /** Nobody walks through them: they step aside. */
  hold(log: SpaceLog, before: ExoPoint) {
    const p = this.place(log);
    if (!p?.e.onFoot || p.e.underground || before.lat === p.e.lat && before.lon === p.e.lon) return;
    for (const {c} of this.mates) {
      const d = rangeTo(c.at, p.e, p.radius); if (d.distance >= .8 || d.distance >= rangeTo(c.at, before, p.radius).distance) continue;
      const q = travel(p.e, wrap(d.bearing + PI), .82, p.radius); if (p.terrain.step(c.at, q, false).allowed) c.at = {lat: q.lat, lon: q.lon};
    }
  }

  // ---- For the eye, the ear and the page ----

  private cue(type: PartyCue['type'], m: Mate) { if (this.cues.length < 16) this.cues.push({type, id: m.id, at: {...m.c.at}}); }
  private mood(m: Mate): PartyMood {
    if (m.down) return this.time - m.hurtAt > care.riseS - care.ownS ? 'care' : 'down';
    if (this.time < m.until) return 'blow';
    if (this.order === 'flank' && m.there) return 'face';
    if (this.pointing && m === this.lead()) return 'point';
    return this.order === 'guard' && m.c.pace < .3 ? 'guard' : 'stand';
  }
  scene(log: SpaceLog): PartnerPose[] {
    const p = this.place(log); if (!p) return [];
    return this.mates.filter(m => rangeTo(p.e, m.c.at, p.radius).distance < 300).map(m => { const mood = this.mood(m); return {id: m.id, at: {...m.c.at}, heading: m.c.heading, pace: m.c.pace, mood, blow: this.time - m.struck, hand: m.hand, veiled: this.veiled && (mood === 'stand' || mood === 'point' || mood === 'guard')}; });
  }
  readout(log: SpaceLog) {
    const p = this.place(log); if (!p?.e.onFoot || !this.mates.length) return null;
    const {e, radius} = p, prey = this.prey ? quarryOf(log, p.world, e, track.giveUpM, radius, this.catalogue).find(q => q.id === this.prey) : undefined, hand = this.beside(log);
    return {
      order: this.order, pointing: this.pointing, holding: this.order === 'flank' && this.up.some(m => m.there), left: this.left / flank.holdS,
      list: this.mates.map(m => { const r = rangeTo(e, m.c.at, radius), own = partners[m.id]; return {id: m.id, name: own.name, post: own.post, color: own.color, health: this.health[m.id] / own.health, down: m.down, near: hand === m, distance: r.distance, turn: wrap(r.bearing - e.heading)}; }),
      prey: prey ? {name: prey.name, distance: prey.distance, turn: wrap(prey.bearing - e.heading)} : null,
    };
  }
  book() { return {warning: this.warning, list: PARTNER_IDS.map(id => ({id, ...partners[id], along: !!this.register.along?.includes(id)}))}; }
  drain() { const {cues: list} = this; this.cues = []; return list; }
  reset() { this.leave(); this.cues = []; this.spent = 0; this.aboard = false; this.ground = undefined; }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(PARTY_KEY);
      if (current === null && !this.register.along) return true;
      if (current !== null && !readParty(current)) return false;
      const text = JSON.stringify(this.register); if (text !== current) this.store.setItem(PARTY_KEY, text);
      this.failed = false; return true;
    } catch { this.failed = true; return false; }
  }
}
const turned = (from: number, to: number, most: number) => wrap(from + Math.max(-most, Math.min(most, wrap(to - from))));
export type PartyReadout = NonNullable<ReturnType<ExoPartySession['readout']>>;
export type PartyBook = ReturnType<ExoPartySession['book']>;
