import {blowIn, type ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {countryOf, reserveById, type ReserveCountry} from './exoReserve';
import {surfaceFrame, type ExoPoint} from './exoTerrain';
import {mul} from './starCatalog';
import {HZ, huntReward, huntTally, inPlay, newReserveRegister, noteHunt, openHunt, preyData, preyOf, readReserve, RESERVE_KEY, stepHunt, toward, type PreyCue, type PreyInput, type ReserveHunt, type ReserveOrder, type ReserveRegister} from './reservePrey';
import type {WildTurn} from './exoWildSession';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
export type ReserveScene = {hunt: ReserveHunt; country: ReserveCountry; /** Those that the mask shows through leaves. */ known: ReadonlySet<string>; /** The captive of the camp, and for how many seconds they have been free. */ kin: {freed: number | null} | null};
/** Where the captive stands: with their back to the carved post. */
export function kinAt(k: ReserveCountry) { const p = k.world.works.find(w => w.kind === 'post'); if (!p) return null; const a = (p.turn ?? 0) * Math.PI / 180, d = p.r! + .3; return {x: p.at![0] + Math.sin(a) * d, z: p.at![1] - Math.cos(a) * d, heading: a}; }
const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

/** The hunt of a reserve, played on the ground of the planet. */
export class ExoReserveSession {
  register: ReserveRegister;
  hunt: ReserveHunt | null = null;
  private locked = false;
  private failed = false;
  private harm: {id: string; damage: number}[] = [];
  private cues: PreyCue[] = [];
  private known = new Set<string>();
  private burned = 0;
  /** The hunter whom the owners of the camp tied to their post. `since`: when the bonds fell. */
  private kin: {hold: number; since: number | null} = {hold: 0, since: null};
  /** Set when the hunt closes: the hall takes over. */
  over = false;
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null; try { raw = store?.getItem(RESERVE_KEY) ?? null; } catch { this.failed = true; }
    const read = readReserve(raw, id => !!reserveById(id)); this.locked = !read; this.register = read ?? newReserveRegister();
  }
  get warning() { return this.locked ? 'Registre des réserves illisible par cette version ; il est conservé.' : this.failed ? 'Registre des réserves non enregistré.' : ''; }
  open(order: ReserveOrder) { this.reset(); this.hunt = openHunt(countryOf(reserveById(order.world)!.body)!, order); }
  reset() { this.hunt = null; this.harm = []; this.cues = []; this.known = new Set(); this.over = false; this.burned = 0; this.kin = {hold: 0, since: null}; }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  drain() { const {cues} = this; this.cues = []; return cues; }

  private ground(log: SpaceLog) {
    const e = log.exo, world = exoWorldOf(log), k = world && countryOf(world.body); if (!e || !world || !k) return null;
    const {x, y, z} = mul(surfaceFrame(e).up, k.radius), at = k.local(x, y, z); return {e, k, at: {x: at.x, z: at.z}};
  }
  private place(k: ReserveCountry, p: ExoPoint) { const {x, y, z} = mul(surfaceFrame(p).up, k.radius); return k.local(x, y, z); }
  /** Distance to the first of them in the axis, for a shot. */
  ahead(log: SpaceLog, far = 0) {
    const g = this.hunt && this.ground(log); if (!g) return;
    let best: number | undefined; for (const p of this.hunt!.prey) { if (!inPlay(p)) continue; const d = Math.hypot(p.x - g.at.x, p.z - g.at.z), off = Math.abs(wrap(toward(g.at, p) - g.e.heading)); if (d < Math.max(far, 20) && off < .06 + Math.atan2(.45, Math.max(1, d)) && d < (best ?? Infinity)) best = d; }
    return best;
  }
  /** Someone lies at hand: the confirm key belongs to them. */
  target(log: SpaceLog) { const g = this.hunt && this.ground(log); return !!g && this.beside(g.k, g.at) || !!g && this.hunt!.prey.some(p => p.mode === 'stunned' && Math.hypot(p.x - g.at.x, p.z - g.at.z) < preyData.capture.rangeM); }

  /** Before the post, while its captive still hangs there. */
  private beside(k: ReserveCountry, at: {x: number; z: number}) { const p = kinAt(k); return !!p && this.kin.since === null && Math.hypot(p.x - at.x, p.z - at.z) < preyData.kin.rangeM; }

  step(log: SpaceLog, seconds: number, now: {events: readonly ExoHuntEvent[]; dodging: boolean; veiled: boolean; holding: boolean; heat: boolean; high: number}): WildTurn | null {
    const g = this.ground(log); this.burn(g, seconds, now.high);
    const h = this.hunt; if (!h || this.over) return null;
    if (!g || g.k.world.id !== h.order.world) { h.phase = 'lost'; this.over = true; return {text: 'Réserve quittée · La chasse est close', good: false}; }
    const {e, k, at} = g, blow = blowIn(now.events), input: PreyInput = {
      at, heading: e.heading, motion: e.onFoot ? e.motion : 0, veiled: now.veiled || !e.onFoot, dodging: now.dodging || now.high > 2.2 || !e.onFoot, holding: now.holding && e.onFoot, fallen: now.events.some(v => v.type === 'defeat'),
      blow: blow && e.onFoot ? {reachM: blow.reachM, arc: blow.arc, damage: blow.damage, far: blow.weapon === 'plasma'} : undefined,
      shocks: now.events.flatMap(v => v.type === 'burst' && v.kind !== 'destruct' ? [{...this.place(k, v.at), r: 11}] : []),
    };
    const {harm, cues} = stepHunt(k, h, seconds, input); this.harm.push(...harm); this.cues.push(...cues); if (this.cues.length > 64) this.cues.splice(0, this.cues.length - 64);
    if (h.tick % 6 === 0) { this.known = new Set(h.prey.filter(p => { if (!inPlay(p)) return false; const d = Math.hypot(p.x - at.x, p.z - at.z); return p.mode === 'stunned' || p.mode === 'aim' || p.mode === 'board' || d < (now.heat ? 130 : 42) || !!p.shaken && h.tick - p.shaken < HZ * 6; }).map(p => p.id)); }
    let turn: WildTurn | null = null;
    if (now.holding && e.onFoot && this.beside(k, at)) { if ((this.kin.hold += seconds) >= preyData.kin.seconds) { this.kin = {hold: 0, since: h.tick}; turn = {text: 'Les liens tombent · Le captif vous désigne les proies', good: true}; } } else this.kin.hold = 0;
    if (this.kin.since !== null && h.tick - this.kin.since < HZ * preyData.kin.showS) this.known = new Set(h.prey.filter(inPlay).map(p => p.id));
    const name = (id?: string) => id ? preyOf(id).name : '';
    for (const c of cues) switch (c.type) {
      case 'start': turn = {text: 'L’avance est écoulée · La chasse est ouverte', good: true}; break;
      case 'aim': turn = {text: name(c.id) + ' vous met en joue · Esquivez', good: false}; break;
      case 'stunned': turn = {text: name(c.id) + ' est à terre · Maintenez pour capturer', good: true}; break;
      case 'risen': turn = {text: name(c.id) + ' se relève et fuit', good: false}; break;
      case 'taken': turn = {text: name(c.id) + ' est captive de la réserve · ' + left(h), good: true}; break;
      case 'dead': turn = {text: name(c.id) + ' ne se relèvera pas · ' + left(h), good: h.order.doctrine !== 'clan'}; break;
      case 'fault': turn = {text: 'Vous avez frappé une proie sans défense · Faute devant le clan', good: false}; break;
      case 'window': turn = {text: 'La balise des fugitifs s’éveille · Coupez-leur la route', good: false}; break;
      case 'boarding': turn = {text: name(c.id) + ' appelle la balise', good: false}; break;
      case 'gone': turn = {text: name(c.id) + ' a quitté la réserve', good: false}; break;
      case 'done': turn = {text: 'La chasse est finie · Rejoignez le vaisseau', good: true}; break;
      case 'home': this.over = true; turn = {text: 'Le vaisseau vous reprend', good: true, ...huntReward(h)}; break;
    }
    if (h.phase === 'lost') this.over = true;
    return turn;
  }
  /** Sinkholes, thorns, glass and steam bite whoever stands in them. */
  private burn(g: ReturnType<ExoReserveSession['ground']>, seconds: number, high: number) {
    if (!g?.e.onFoot || g.e.underground || high > .6) return;
    const z = g.k.world.hazards.find(z => Math.hypot(g.at.x - z.at[0], g.at.z - z.at[1]) < z.r); if (!z) { this.burned = 0; return; }
    this.burned += seconds; if (this.burned >= .5) { this.burned -= .5; this.harm.push({id: 'terrain', damage: Math.max(1, Math.round(z.dps * .5))}); }
  }
  /** The hunt closes: written once, and given back for the report. */
  close(jd: number) {
    const h = this.hunt; if (!h) return null; this.register = noteHunt(this.register, h, jd); const report = {...huntTally(h), faults: h.faults, order: h.order, lost: h.phase === 'lost', seconds: Math.round(h.tick / HZ), reward: h.phase === 'home' ? huntReward(h) : {kits: 0, charge: 0}, prey: h.prey.map(p => ({id: p.id, name: preyOf(p.id).name, mode: p.mode}))};
    this.persist(); this.reset(); return report;
  }
  scene(log: SpaceLog): ReserveScene | null { const g = this.hunt && this.ground(log); return g ? {hunt: this.hunt!, country: g.k, known: this.known, kin: g.k.world.works.some(w => w.kind === 'post') ? {freed: this.kin.since === null ? null : (this.hunt!.tick - this.kin.since) / HZ} : null} : null; }
  readout(log: SpaceLog) {
    const h = this.hunt, g = h && this.ground(log); if (!h || !g) return null;
    const {at, e, k} = g, way = (p: {x: number; z: number}) => ({distance: Math.hypot(p.x - at.x, p.z - at.z), turn: wrap(toward(at, p) - e.heading)}), here = k.world.places.find(p => Math.hypot(p.at[0] - at.x, p.at[1] - at.z) < p.r + 14);
    const fresh = [...h.tracks].reverse().find(t => Math.hypot(t.x - at.x, t.z - at.z) < preyData.tracks.readM + 1.5), take = h.prey.find(p => p.mode === 'stunned' && way(p).distance < preyData.capture.rangeM);
    return {
      phase: h.phase, world: k.world.name, place: here?.name ?? null, faults: h.faults, doctrine: h.order.doctrine, left: Math.max(0, preyData.windowS - h.tick / HZ), start: h.phase === 'start' ? Math.ceil(h.order.headStart - h.tick / HZ) : 0,
      prey: h.prey.map(p => ({id: p.id, name: preyOf(p.id).name, role: preyOf(p.id).role, mode: p.mode, hp: p.hp / preyOf(p.id).hp, stun: Math.min(1, p.stun / preyData.stun.full), known: this.known.has(p.id), ...way(p)})),
      track: fresh && h.phase !== 'extract' ? {name: preyOf(fresh.id).name, age: Math.round((h.tick - fresh.tick) / HZ), turn: wrap(fresh.heading - e.heading)} : null,
      goal: h.phase === 'extract' ? {label: 'Vaisseau', ...way({x: k.world.ship[0], z: k.world.ship[1]}), hold: h.hold / (preyData.extractS * HZ)} : h.tick >= preyData.windowS * HZ ? {label: 'Balise', ...way({x: k.world.escape[0], z: k.world.escape[1]}), hold: 0} : null,
      kin: this.beside(k, at) ? {progress: this.kin.hold / preyData.kin.seconds} : null,
      take: take ? {name: preyOf(take.id).name, progress: take.hold / (preyData.capture.seconds * HZ), left: Math.ceil((take.until - h.tick) / HZ)} : null,
    };
  }
  persist() {
    if (this.locked || !this.store) return;
    try {
      const now = this.store.getItem(RESERVE_KEY); if (now === null && !this.register.hunts.length || now !== null && !readReserve(now, id => !!reserveById(id))) return;
      this.store.setItem(RESERVE_KEY, JSON.stringify(this.register)); this.failed = false;
    } catch { this.failed = true; }
  }
}
const left = (h: ReserveHunt) => { const n = h.prey.filter(inPlay).length; return n ? 'Reste ' + n : 'Plus aucune en fuite'; };
export type ReserveReadout = NonNullable<ReturnType<ExoReserveSession['readout']>>;
export type ReserveReport = NonNullable<ReturnType<ExoReserveSession['close']>>;
