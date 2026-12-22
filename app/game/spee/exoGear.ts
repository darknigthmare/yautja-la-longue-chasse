import data from './data/exoGear.json';
import {mul, seedOf, starSystem} from './starCatalog';
import {rangeTo, spatialHash, surfaceFrame, surfacePoint, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {ruinsNear} from './exoRuins';

/** What the hunter digs out of distant worlds, and what the ship's forge makes of it.
 * Tools only: no piece of gear ever brings honour. */
export const GEAR_KEY = 'spee.exo.gear';
export type Material = keyof typeof data.materials;
export type Gear = keyof typeof data.gear;
export type Bag = Record<Material, number>;
export type VeinCell = {x: number; y: number; z: number};
export type Vein = ExoPoint & VeinCell & {id: string; material: Material; amount: number; seed: number};
export type GearRegister = {version: 1; bag: Bag; gear: Gear[]; taken: string[]};
/** Factors handed to the rules of the hunt. 1 changes nothing. */
export type GearEffects = {plasmaCharge: number; harm: number; steps: number; recharge: number; prints: number};

export const materials = Object.keys(data.materials) as Material[];
export const gears = Object.keys(data.gear) as Gear[];
export const materialCard = (m: Material) => data.materials[m];
export const gearCard = (g: Gear) => data.gear[g];
export const BAG = data.bag;
export const gearCost = (g: Gear): Bag => {
  const [metal, crystal, resin] = data.gear[g].cost;
  return {metal, crystal, resin};
};
export const carried = (b: Bag) => materials.reduce((n, m) => n + b[m], 0);
export const newGearRegister = (): GearRegister => ({version: 1, bag: {metal: 0, crystal: 0, resin: 0}, gear: [], taken: []});

const CELL = data.cell, memory = new Map<string, Vein | null>();
const veinId = (w: ExoWorld, c: VeinCell) => [w.system, w.body, c.x, c.y, c.z].join('/');

/** At most one outcrop per cell of a cube grid: no pole or seam is special. */
export function veinIn(w: ExoWorld, c: VeinCell, terrain: ExoTerrain): Vein | null {
  const id = veinId(w, c), known = memory.get(id);
  if (known !== undefined) return known;
  if (memory.size > 8192) memory.clear();
  const vein = survey(w, c, terrain, id);
  memory.set(id, vein);
  return vein;
}
function survey(w: ExoWorld, c: VeinCell, terrain: ExoTerrain, id: string): Vein | null {
  const body = exoHuntBody(w);
  if (!body) return null;
  const seed = seedOf(w.body) ^ seedOf('spee-veins-v1'), roll = (n: number) => spatialHash(c.x, c.y, c.z, seed + n);
  if (roll(0) > data.share) return null;
  const at = {x: CELL * (c.x + .15 + .7 * roll(1)), y: CELL * (c.y + .15 + .7 * roll(2)), z: CELL * (c.z + .15 + .7 * roll(3))};
  const onto = mul(at, terrain.radius / Math.hypot(at.x, at.y, at.z));
  // The projection must stay in its own cell, or a neighbour could claim the same ground.
  if (Math.floor(onto.x / CELL) !== c.x || Math.floor(onto.y / CELL) !== c.y || Math.floor(onto.z / CELL) !== c.z) return null;
  const p = surfacePoint(onto);
  // Nothing is quarried among the stones of the builders.
  if (ruinsNear(w, p, data.quietM, terrain).length || terrain.builtOver(p, 10)) return null;
  const share = Object.hasOwn(data.biomes, body.biome) ? data.biomes[body.biome as keyof typeof data.biomes] : data.biomes.other;
  let left = roll(4) * share.reduce((n, v) => n + v, 0);
  const index = share.findIndex(v => (left -= v) < 0);
  return {...p, ...c, id, material: materials[Math.max(0, index)], amount: 1 + Math.floor(roll(5) * 3), seed: roll(6)};
}

/** Outcrops within reach that this hunter has not emptied, nearest first. */
export function veinsNear(r: GearRegister, w: ExoWorld, p: ExoPoint, reach: number, terrain: ExoTerrain) {
  const o = mul(surfaceFrame(p).up, terrain.radius), out: {vein: Vein; distance: number; bearing: number}[] = [];
  const lo = (v: number) => Math.floor((v - reach) / CELL), hi = (v: number) => Math.floor((v + reach) / CELL);
  const gone = new Set(r.taken);
  for (let x = lo(o.x); x <= hi(o.x); x++) for (let y = lo(o.y); y <= hi(o.y); y++) for (let z = lo(o.z); z <= hi(o.z); z++) {
    if (Math.abs(Math.hypot(x + .5, y + .5, z + .5) * CELL - terrain.radius) > CELL * .87) continue;
    const vein = veinIn(w, {x, y, z}, terrain);
    if (!vein || gone.has(vein.id)) continue;
    const v = mul(surfaceFrame(vein).up, terrain.radius);
    // A drill hole or a gallery mouth has carried this one away.
    if (terrain.cut(v.x, v.y, v.z) || terrain.opening(v.x, v.y, v.z)) continue;
    const range = rangeTo(p, vein, terrain.radius);
    if (range.distance <= reach) out.push({vein, ...range});
  }
  return out.sort((a, b) => a.distance - b.distance);
}

/** The outcrop at hand: close, and in front of the hunter. */
export function veinAt(r: GearRegister, w: ExoWorld, at: ExoPoint & {heading: number}, terrain: ExoTerrain) {
  return veinsNear(r, w, at, data.reachM, terrain)
    .find(n => n.distance < .9 || Math.abs(wrap(n.bearing - at.heading)) <= data.faceDeg * Math.PI / 180)?.vein;
}

/** Empties an outcrop into the bag. A full bag takes nothing and leaves the vein whole. */
export function takeVein(r: GearRegister, vein: Vein): GearRegister {
  if (r.taken.includes(vein.id) || carried(r.bag) + vein.amount > data.bag) return r;
  return {...r, bag: {...r.bag, [vein.material]: r.bag[vein.material] + vein.amount}, taken: [...r.taken, vein.id].slice(-data.taken)};
}

export const canForge = (r: GearRegister, g: Gear) => !r.gear.includes(g) && materials.every(m => r.bag[m] >= gearCost(g)[m]);
/** The forge is on the deck of the ship. The caller makes sure that the hunter is aboard. */
export function forge(r: GearRegister, g: Gear): GearRegister {
  if (!canForge(r, g)) return r;
  const cost = gearCost(g), bag = {...r.bag};
  for (const m of materials) bag[m] -= cost[m];
  return {...r, bag, gear: [...r.gear, g]};
}
/** What fits of a windfall, in the order of the list. */
export function stow(r: GearRegister, found: Bag): GearRegister {
  const bag = {...r.bag};
  for (const m of materials) bag[m] += Math.min(found[m], data.bag - carried(bag));
  return materials.some(m => bag[m] !== r.bag[m]) ? {...r, bag} : r;
}
/** Throws one unit away, to make room. */
export function dropMaterial(r: GearRegister, m: Material): GearRegister {
  return r.bag[m] ? {...r, bag: {...r.bag, [m]: r.bag[m] - 1}} : r;
}

export function gearEffects(r: GearRegister): GearEffects {
  const all: GearEffects = {plasmaCharge: 1, harm: 1, steps: 1, recharge: 1, prints: 1};
  for (const g of r.gear) Object.assign(all, data.gear[g].effect);
  return all;
}

const keys = (v: unknown, fields: readonly string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
function validTaken(id: unknown) {
  if (typeof id !== 'string' || id.length > 160) return false;
  const [system, body, ...cell] = id.split('/');
  return cell.length === 3 && cell.every(n => /^(0|-?[1-9]\d{0,7})$/.test(n)) && !!starSystem(system) && !!exoHuntBody({system, body});
}
export function validGearRegister(value: unknown): value is GearRegister {
  const r = value as GearRegister;
  return keys(r, ['version', 'bag', 'gear', 'taken']) && r.version === 1 && keys(r.bag, materials) &&
    materials.every(m => Number.isSafeInteger(r.bag[m]) && r.bag[m] >= 0) && carried(r.bag) <= data.bag &&
    Array.isArray(r.gear) && r.gear.length <= gears.length && new Set(r.gear).size === r.gear.length && r.gear.every(g => gears.includes(g)) &&
    Array.isArray(r.taken) && r.taken.length <= data.taken && new Set(r.taken).size === r.taken.length && r.taken.every(validTaken);
}
export function readGearRegister(raw: string | null): GearRegister | null {
  if (raw === null) return newGearRegister();
  try { const value = JSON.parse(raw); return validGearRegister(value) ? value : null; } catch { return null; }
}
