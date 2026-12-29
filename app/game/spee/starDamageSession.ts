import {isFlagshipHullId} from '../systems/flagshipHulls';
import {
  DAMAGE_KEY, CLAN_SHIP, damageTuning, dockWork, isWhole, knockOf, materialFor, worn, newDamageRegister, partFacing, partName, partState, patchCost, patched, readDamageRegister, shipParts,
  strainOf, strained, struck, trimOf, wholeShip, worst, WHOLE, type DamageRegister, type ShipPart, type ShipParts, type ShipTrim,
} from './starDamage';
import {norm} from './starCatalog';
import {carried, materialCard, type Bag, type Material} from './exoGear';
import type {DuelCue} from './starDuel';
import type {Vec3} from './solar';
import type {StarFlight} from './starflight';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
export {CLAN_SHIP};
type Fleet={shipDamage?:DamageRegister};
const known = (id: string) => id === CLAN_SHIP || isFlagshipHullId(id);
const words = {marked: 'marqué', damaged: 'endommagé', out: 'hors service'};
type Say = (text: string, tone: 'good' | 'warn' | 'plain') => void;
/** Pays with the bag of the hunter. False when it cannot. */
export type Pay = (cost: Partial<Bag>) => boolean;

/** The condition of the ship in use, and the work that mends it. An unreadable slot is kept as it is. */
export class StarDamageSession {
  private readonly legacy:DamageRegister|null;
  private standalone:DamageRegister;
  private fleet?:Fleet;
  get locked(){return !this.fleet&&!this.legacy;}
  get register(){return this.fleet?.shipDamage??this.standalone;}
  set register(value:DamageRegister){
    if(this.fleet)this.fleet.shipDamage=value;
    else this.standalone=value;
  }
  /** The ship that flies now. */
  ship = CLAN_SHIP;
  work: {ship:string;part: ShipPart | null; left: number; whole: number} | null = null;
  say: Say = () => {};
  private failed = false;
  private cues: DuelCue[] = [];

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(DAMAGE_KEY) ?? null; } catch { this.failed = true; }
    const read = readDamageRegister(raw, known);
    this.legacy=read;
    this.standalone=read?structuredClone(read):newDamageRegister();
  }
  /** One slot owns both the materials and the repairs. Read an old
   * browser-wide register only when resuming an existing local voyage.
   * Imported copies and fresh voyages never inherit a different fleet. */
  bind(fleet:Fleet,localResume=false){
    this.reset();this.ship=CLAN_SHIP;
    this.fleet=fleet;
    fleet.shipDamage??=localResume&&this.legacy?structuredClone(this.legacy):newDamageRegister();
    this.failed=false;
  }
  get parts(): ShipParts { return this.register.ships[this.ship] ?? wholeShip(); }
  get trim(): ShipTrim { return this.register.ships[this.ship] ? trimOf(this.parts) : WHOLE; }
  get warning() {
    return !this.legacy ? 'Ancien carnet d’avaries illisible. Il est conservé tel quel.' : this.failed ? 'Avaries non enregistrées.' : '';
  }
  private keep(parts: ShipParts) {
    const ships = {...this.register.ships};
    if (isWhole(parts)) delete ships[this.ship]; else ships[this.ship] = parts;
    this.register = {version: 1, ships};
  }
  /** Says only what changed for the pilot. */
  private suffer(before: ShipParts, after: ShipParts) {
    this.keep(after);
    const worse = shipParts.filter(p => partState(after[p]) !== partState(before[p])).sort((a, b) => after[a] - after[b])[0];
    if (!worse) return;
    const state = partState(after[worse]) as keyof typeof words;
    this.say(partName(worse) + ' · ' + words[state], 'warn');
    this.cues.push({type: 'part', out: state === 'out'});
  }
  /** Hits of a duel that reached the hull. */
  hits(f: StarFlight, cues: readonly DuelCue[]) {
    for (const c of cues) if (c.type === 'hurt' && c.hull) {
      this.work = null;
      const before = this.parts;
      this.suffer(before, struck(before, partFacing(f, c.at), c.harm).parts);
    }
  }
  /** The safety guard has just stopped the ship. A star burns the eyes, anything else shakes the drive. */
  guard(speed: number, star: boolean) {
    if (!strainOf(speed)) return;
    const before = this.parts;
    this.work = null;
    this.suffer(before, strained(before, star ? 'eyes' : 'keel', speed));
  }
  /** A rock or a wreck met too fast: the part that touched it pays. */
  knock(f: StarFlight, at: Vec3, speed: number) {
    const n = knockOf(speed);
    if (!n) return;
    const before = this.parts;
    this.work = null;
    this.suffer(before, worn(before, partFacing(f, at), n));
  }
  get clanPart(){
    const parts=this.register.ships[CLAN_SHIP];
    return parts&&!this.locked&&!this.work?worst(parts)??undefined:undefined;
  }
  get clanFault() {
    const part=this.clanPart;
    return part?partName(part):undefined;
  }
  /** The workshop outside the inner seal uses its own reinforcement.
   * It never repairs the currently selected shuttle by mistake. */
  reinforceClan(socket?:ShipPart,external=false){
    const parts=this.register.ships[CLAN_SHIP],part=socket??(parts&&worst(parts));
    if(this.locked||this.work||!part||!parts||parts[part]===100)return;
    // Full repair needs the matching coupling on a wing or a hull panel.
    // The caisson and dorsal relays retain the field patch ceiling.
    if(socket&&!external&&!['port','starboard','gunPort','gunStarboard'].includes(socket))return;
    const before=this.register,ships={...before.ships};
    const fixed=socket?{...parts,[part]:100}:patched(parts,part);
    if(isWhole(fixed))delete ships[CLAN_SHIP];
    else ships[CLAN_SHIP]=fixed;
    this.register={...before,ships};
    if(!this.persist()){this.register=before;return;}
    return partName(part);
  }
  private resting(f: StarFlight) { return !f.leg && (f.mode === 'coast' || f.mode === 'brake') && norm(f.velocity) <= damageTuning.patch.restMps; }
  /** What can be done now, or why not. */
  offer(f: StarFlight, bag: Bag): {act: 'patch' | 'dock'; part: ShipPart | null; cost: Partial<Bag>} | {refused: string} | null {
    const s = this.parts;
    if (isWhole(s)) return null;
    if (f.mode === 'docked') return {act: 'dock', part: null, cost: dockWork(s, bag).cost};
    const part = worst(s);
    if (!part) return null;
    const cost = patchCost(part, bag);
    if (!cost) return {refused: 'Il faut du ' + materialCard(materialFor(part)).name.toLowerCase() + ' ou de la résine · Sinon, un quai'};
    return this.resting(f) ? {act: 'patch', part, cost} : {refused: 'Arrêtez le vaisseau pour réparer'};
  }
  start(f: StarFlight, bag: Bag) {
    if (this.work) return false;
    const o = this.offer(f, bag);
    if (!o) return false;
    if ('refused' in o) { this.say(o.refused, 'warn'); return false; }
    const whole = o.act === 'dock' ? damageTuning.dock.seconds : damageTuning.patch.seconds;
    this.work = {ship:this.ship,part: o.part, left: whole, whole};
    this.cues.push({type: 'mend', done: false});
    return true;
  }
  /** True when the register changed and must be saved. Leaving the quay or moving drops the work, and costs nothing. */
  step(f: StarFlight, dt: number, bag: Bag, pay: Pay) {
    const w = this.work;
    if (!w) return false;
    if (w.ship!==this.ship||(w.part ? !this.resting(f)||this.parts[w.part]>=damageTuning.patch.to : f.mode !== 'docked'||isWhole(this.parts))) { this.work = null; this.say('Réparation interrompue', 'warn'); return false; }
    if ((w.left -= dt) > 0) return false;
    this.work = null;
    const s = this.parts;
    if (w.part) {
      const cost = patchCost(w.part, bag);
      if (!cost || !pay(cost)) { this.say('Matériau manquant', 'warn'); return false; }
      this.keep(patched(s, w.part)); this.say(partName(w.part) + ' · Remis en marche', 'good');
    } else {
      const {parts, cost, left} = dockWork(s, bag);
      if (carried({metal: 0, crystal: 0, resin: 0, ...cost}) && !pay(cost)) { this.say('Matériau manquant', 'warn'); return false; }
      this.keep(parts); this.say(left.length ? 'Remis en marche · Il manque des matériaux pour finir' : 'Vaisseau réparé', 'good');
    }
    this.cues.push({type: 'mend', done: true});
    return true;
  }
  /** Legacy standalone workshop. Bound voyages spend their own supplies
   * at a service point. Entering a room can never repair another hull. */
  home() {
    if(this.fleet||!this.register.ships[this.ship])return false;
    this.keep(wholeShip());this.work=null;
    return true;
  }
  drain() { return this.cues.splice(0); }
  reset() { this.work = null; this.cues = []; }
  readout(f: StarFlight, bag: Bag) {
    const s = this.parts;
    if (isWhole(s)) return null;
    const o = this.offer(f, bag), cost = o && 'cost' in o ? (Object.entries(o.cost) as [Material, number][]).map(([m, n]) => n + ' ' + materialCard(m).name.toLowerCase()).join(', ') : '';
    return {
      parts: shipParts.map(id => ({id, name: partName(id), state: partState(s[id]), left: s[id]})), warning: this.warning,
      work: this.work && {part: this.work.part && partName(this.work.part), done: 1 - this.work.left / this.work.whole},
      offer: o && ('refused' in o ? {text: o.refused, ready: false} : {text: (o.part ? partName(o.part) : 'Réparer le vaisseau') + (cost ? ' · ' + cost : ''), ready: true}),
      thrust: this.trim.thrust,
    };
  }
  persist() {
    if(this.fleet)return true;
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(DAMAGE_KEY);
      if (current === null && !Object.keys(this.register.ships).length) return true;
      if (current !== null && !readDamageRegister(current, known)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(DAMAGE_KEY, text);
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type DamageReadout = NonNullable<ReturnType<StarDamageSession['readout']>>;
