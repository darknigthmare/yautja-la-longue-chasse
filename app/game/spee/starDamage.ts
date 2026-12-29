import data from './data/starDamage.json';
import {dorsalHeight} from './hullRail';
import {panels} from './hullPanels';
import {shipLocal} from './shipBasis';
import {cross, dot, norm, sub, unit} from './starCatalog';
import type {Bag, Material} from './exoGear';
import type {StarFlight} from './starflight';
import type {Vec3} from './solar';

/** What a fight leaves on a ship: seven parts, each with its own loss. A ship always flies and always
 * fires a little: nothing here can strand a hunter or cost a trophy. */
export type ShipPart = keyof typeof data.parts;
export type PartState = 'whole' | 'marked' | 'damaged' | 'out';
/** Condition of each part, a whole number from 0 to 100. */
export type ShipParts = Record<ShipPart, number>;
export const damageTuning = data;
export const shipParts = Object.keys(data.parts) as ShipPart[];
const steps: PartState[] = ['whole', 'marked', 'damaged', 'out'];
export const partName = (p: ShipPart) => data.parts[p].name;
export const wholeShip = () => Object.fromEntries(shipParts.map(p => [p, 100])) as ShipParts;
export const partState = (n: number): PartState => n < data.states.out ? 'out' : n < data.states.damaged ? 'damaged' : n < data.states.marked ? 'marked' : 'whole';
const kindOf = (p: ShipPart) => data.kinds[data.parts[p].kind as keyof typeof data.kinds];
const effect = (s: ShipParts, p: ShipPart) => kindOf(p).effect[steps.indexOf(partState(s[p]))];
export const materialFor = (p: ShipPart) => kindOf(p).material as Material;

/** What the ship can still do. */
export type ShipTrim = {
  /** Share of every speed. */ thrust: number;
  /** Turn of the nose under thrust, in rad/s, towards the weaker side. */ pull: number;
  /** Time between two shots, against a whole ship. */ cadence: number;
  /** Cannons that still fire: port, then starboard. */ guns: readonly [boolean, boolean];
  shield: number;
  /** Wait before the next scan, against a whole ship. */ scan: number;
  /** The sensors lead the aim. */ assist: boolean;
};
export const WHOLE: ShipTrim = Object.freeze({thrust: 1, pull: 0, cadence: 1, guns: Object.freeze([true, true] as const), shield: 1, scan: 1, assist: true});
export function trimOf(s: ShipParts): ShipTrim {
  const port = effect(s, 'port'), starboard = effect(s, 'starboard'), a = effect(s, 'gunPort'), b = effect(s, 'gunStarboard');
  const live = [a, b].filter(Boolean), {emergency} = data;
  return {
    thrust: Math.max(emergency.thrust, (port + starboard + effect(s, 'keel')) / 3), pull: (port - starboard) * data.pull,
    // One cannon left keeps its own pace: the pair fires half as often. With none, a last coil still charges.
    cadence: live.length ? live.reduce((n, v) => n + v, 0) / live.length * 2 / live.length : emergency.gun * 2,
    guns: live.length ? [!!a, !!b] : [true, true],
    shield: effect(s, 'shield'), scan: effect(s, 'eyes'), assist: partState(s.eyes) !== 'out',
  };
}

const hurt = (s: ShipParts, p: ShipPart, n: number): ShipParts => ({...s, [p]: Math.max(0, Math.round(s[p] - Math.max(0, n)))});
/** The part that faces a hit: the axes are right, up and forward of the ship. */
export function partFacing(f: Pick<StarFlight, 'position' | 'forward' | 'up'> & {skiff?:boolean}, at: Vec3): ShipPart {
  // The carrier's reference sits in the bay, far from its centre. Project
  // a direct hit into the same service frame as the seven EVA panels.
  if(f.skiff===false){
    const p=shipLocal(f,at);
    let winner:ShipPart='keel',distance=Infinity;
    for(const {part,site:[x,y,z]} of panels){
      const d=(p.x-x)**2+(p.y-dorsalHeight-y)**2+(p.z-120-z)**2;
      if(d<distance){winner=part;distance=d;}
    }
    return winner;
  }
  const d = sub(at, f.position), n = norm(d) > .001 ? unit(d) : f.forward, right = cross(f.forward, f.up);
  const local = [dot(n, right), dot(n, f.up), dot(n, f.forward)];
  let best: ShipPart = 'keel', score = -Infinity;
  for (const p of shipParts) {
    const v = data.parts[p].from, k = v.reduce((sum, x, i) => sum + x * local[i], 0) / Math.hypot(...v);
    if (k > score) { score = k; best = p; }
  }
  return best;
}
/** A hit that went through the shield. A part already out lets the blow pass to the next one inside. */
export function struck(s: ShipParts, first: ShipPart, harm: number): {parts: ShipParts; part: ShipPart} {
  const order = shipParts.indexOf(first), kin = shipParts.filter(p => p !== first && s[p] > 0).sort((a, b) => near(b, first) - near(a, first) || shipParts.indexOf(a) - order);
  const part = s[first] > 0 ? first : kin[0] ?? first, n = harm * data.hit.scale, other = kin.find(p => p !== part);
  const parts = hurt(s, part, n);
  return {part, parts: other ? hurt(parts, other, n * data.hit.spread) : parts};
}
const near = (a: ShipPart, b: ShipPart) => data.parts[a].from.reduce((n, x, i) => n + x * data.parts[b].from[i], 0) / Math.hypot(...data.parts[a].from) / Math.hypot(...data.parts[b].from);
/** The safety guard stopped a ship thrown at a world, a star or a hull. Cruise speed leaves no mark. */
export const strainOf = (speed: number) => Math.min(data.strain.most, Math.max(0, speed - data.strain.fromMps) * data.strain.perMps);
/** A hull thrown against stone. A slow touch leaves nothing. */
export const knockOf = (speed: number) => Math.min(data.knock.most, Math.max(0, speed - data.knock.fromMps) * data.knock.perMps);
export const worn = (s: ShipParts, part: ShipPart, n: number) => hurt(s, part, n);
export const strained = (s: ShipParts, part: ShipPart, speed: number) => hurt(s, part, strainOf(speed));

/** The worst part that a field patch can still help. */
export const worst = (s: ShipParts): ShipPart | null =>
  shipParts.filter(p => s[p] < data.patch.to).sort((a, b) => s[a] - s[b])[0] ?? null;
/** Its own material first; resin closes anything. */
export function patchCost(p: ShipPart, bag: Bag): Partial<Bag> | null {
  const own = materialFor(p), other = data.patch.substitute as Material;
  return bag[own] ? {[own]: 1} : bag[other] ? {[other]: 1} : null;
}
export const patched = (s: ShipParts, p: ShipPart): ShipParts => ({...s, [p]: Math.max(s[p], data.patch.to)});
/** At a quay: marks are polished for nothing, a broken part costs one material. Without it, the workshop
 * still brings the part back to working order. */
export function dockWork(s: ShipParts, bag: Bag): {parts: ShipParts; cost: Partial<Bag>; left: ShipPart[]} {
  const cost: Partial<Bag> = {}, left: ShipPart[] = [], parts = {...s}, stock = {...bag};
  for (const p of [...shipParts].sort((a, b) => s[a] - s[b])) {
    if (s[p] >= data.states.damaged) { parts[p] = 100; continue; }
    const c = patchCost(p, stock), m = c && Object.keys(c)[0] as Material;
    if (m) { stock[m]--; cost[m] = (cost[m] ?? 0) + 1; parts[p] = 100; }
    else { parts[p] = Math.max(s[p], data.dock.free); if (s[p] < data.dock.free) left.push(p); }
  }
  return {parts, cost, left};
}
export const isWhole = (s: ShipParts) => shipParts.every(p => s[p] === 100);

export const CLAN_SHIP = 'vaisseau-clan';
export const DAMAGE_KEY = 'spee.star.damage';
/** Only ships that carry a mark are written down, each under its own name. */
export type DamageRegister = {version: 1; ships: Record<string, ShipParts>};
export const newDamageRegister = (): DamageRegister => ({version: 1, ships: {}});
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export function validDamageRegister(r:unknown,known:(ship:string)=>boolean):r is DamageRegister{
  return plain(r)&&Object.keys(r).length===2&&r.version===1&&plain(r.ships)&&
    Object.entries(r.ships).every(([id,s])=>known(id)&&plain(s)&&Object.keys(s).length===shipParts.length&&
      shipParts.every(p=>Object.hasOwn(s,p)&&Number.isInteger(s[p])&&(s[p] as number)>=0&&(s[p] as number)<=100)&&!isWhole(s as ShipParts));
}
export function readDamageRegister(raw: string | null, known: (ship: string) => boolean): DamageRegister | null {
  if (raw === null) return newDamageRegister();
  try {
    const r: unknown = JSON.parse(raw);
    return validDamageRegister(r,known)?r:null;
  } catch { return null; }
}
