import data from './data/exoGear.json';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import {makeTerrain, rangeTo, type ExoPoint} from './exoTerrain';
import {
  GEAR_KEY, BAG, carried, forge, dropMaterial, gearEffects, materialCard, newGearRegister, readGearRegister, stow, takeVein, veinAt, veinsNear,
  type Bag, type Gear, type GearEffects, type GearRegister, type Material, type Vein,
} from './exoGear';
import {barter, type Cost} from './exoCamp';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export type GearAction = {type: 'forge'; gear: Gear} | {type: 'drop'; material: Material};
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

/** The bag and the tools of a hunter. An unreadable slot is kept as it is: digging
 * still works for the visit, and nothing is written over it. */
export class ExoGearSession {
  private host?:{gear:GearRegister};
  private standalone:GearRegister;
  private readonly legacyLocked:boolean;
  private derived?:{gear:GearRegister;effects:GearEffects};
  get locked(){return !this.host&&this.legacyLocked;}
  legacyCopy(){return this.legacyLocked?undefined:structuredClone(this.standalone);}
  get register(){return this.host?.gear??this.standalone;}
  set register(next:GearRegister){if(this.host)this.host.gear=next;else this.standalone=next;}
  get effects(){
    if(this.derived?.gear!==this.register)this.derived={gear:this.register,effects:gearEffects(this.register)};
    return this.derived.effects;
  }
  bind(p:{gear:GearRegister}){this.host=p;this.seen=undefined;this.failed=false;}
  private failed = false;
  private seen?: {world: string; at: ExoPoint; taken: readonly string[]; cuts: string; veins: Vein[]};

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(GEAR_KEY) ?? null; } catch { this.failed = true; }
    const known = readGearRegister(raw);
    this.legacyLocked = !known;
    this.standalone = known ?? newGearRegister();
  }
  get warning() {
    return this.locked ? 'Paquetage illisible par cette version. Il est conservé ; ces récoltes ne seront pas enregistrées.'
      : this.failed ? 'Paquetage non enregistré.' : '';
  }
  private adopt(next: GearRegister) {
    if (next === this.register) return false;
    this.register = next;
    return true;
  }
  private ground(log: SpaceLog, world: ExoWorld) {
    return makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries);
  }

  /** Outcrop at hand, on foot and under the open sky only. */
  target(log: SpaceLog): Vein | undefined {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e?.onFoot || e.underground) return;
    // The drawn list is refreshed every few metres: enough to rule out an empty place.
    if (!this.scene(log).some(v => rangeTo(e, v, exoHuntBody(world)!.radius).distance <= data.reachM)) return;
    return veinAt(this.register, world, e, this.ground(log, world));
  }
  /** Breaks the outcrop. The blow is heard as far as a drill. */
  dig(log: SpaceLog): {text: string; done: boolean} | null {
    const vein = this.target(log);
    if (!vein) return null;
    if (!this.adopt(takeVein(this.register, vein))) return {text: 'Paquetage plein · ' + carried(this.register.bag) + ' / ' + BAG, done: false};
    log.exo!.alert = data.alertS;
    return {text: materialCard(vein.material).name + ' +' + vein.amount + ' · Paquetage ' + carried(this.register.bag) + ' / ' + BAG, done: true};
  }
  /** Pays and receives in one gesture. False when the bag cannot do both. */
  trade(cost: Cost, gain: Cost) {
    const next = barter(this.register, cost, gain);
    if (typeof next === 'string') return false;
    this.adopt(next);
    return true;
  }
  /** Salvage of a wreck. Returns the number of units that found room. */
  salvage(found: Bag) {
    const before = carried(this.register.bag);
    this.adopt(stow(this.register, found));
    return carried(this.register.bag) - before;
  }
  /** Forging needs the deck; throwing away does not. */
  answer(action: GearAction, aboard: boolean) {
    if (action.type === 'forge') return aboard && this.adopt(forge(this.register, action.gear));
    return this.adopt(dropMaterial(this.register, action.material));
  }

  /** Everything the scene draws. Recomputed after a few metres, a blow or a drill hole. */
  scene(log: SpaceLog): Vein[] {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e || e.altitude > 160 || e.underground) return [];
    const place = world.system + '/' + world.body, {radius} = exoHuntBody(world)!;
    const cuts = (log.exoDigs?.length ?? 0) + '/' + (log.exoGalleries?.length ?? 0);
    const old = this.seen;
    if (old && old.world === place && old.cuts === cuts && old.taken === this.register.taken && rangeTo(old.at, e, radius).distance < 8) return old.veins;
    const veins = veinsNear(this.register, world, e, data.drawM, this.ground(log, world)).map(n => n.vein);
    this.seen = {world: place, at: {lat: e.lat, lon: e.lon}, taken: this.register.taken, cuts, veins};
    return veins;
  }
  readout(log: SpaceLog) {
    const vein = this.target(log), used = carried(this.register.bag);
    return {vein: vein ? {name: materialCard(vein.material).name, amount: vein.amount, room: used + vein.amount <= BAG} as {name: string; amount: number; room: boolean; /** Seconds before it can be held. */ hot?: number} : null, used, warning: this.warning};
  }

  persist() {
    if(this.host)return true;
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(GEAR_KEY);
      if (current === null && !this.register.taken.length && !carried(this.register.bag)) return true;
      // Another tab may have written a newer format since.
      if (current !== null && !readGearRegister(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(GEAR_KEY, text);
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type GearReadout = ReturnType<ExoGearSession['readout']>;
