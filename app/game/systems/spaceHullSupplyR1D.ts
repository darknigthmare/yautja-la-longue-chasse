import { isShipId, type ShipId } from '../shipCatalogue';
import type { SpaceRouteHullR1C } from './spaceRouteHullR1C';

/**
 * SYS-02 R1D: original (non-canonical) emergency hull patch carried in a
 * dedicated, two-slot ship locker. Purchased only from the actual Clan Ship
 * hangar with the campaign's real clan marks. All receipts live INSIDE the
 * V159 route ledger: no duplicate inventory or new SaveGame authority.
 *
 * The 25-point patch is a gameplay temporary field refit; it is not a
 * certified franchise component, a restored propulsion module or a rescue.
 */
export const SPACE_HULL_KIT_PRICE_R1D = 90 as const;
export const SPACE_HULL_KIT_GAIN_R1D = 25 as const;
export const SPACE_HULL_KIT_SLOTS_R1D = 2 as const;
export const SPACE_HULL_KIT_HISTORY_R1D = 64 as const;

export interface SpaceHullKitPurchaseR1D {
  id: string;
  costMarks: typeof SPACE_HULL_KIT_PRICE_R1D;
  source: 'clan-ship-hangar';
}
export interface SpaceHullKitUseR1D {
  purchaseId: string;
  before: number;
  after: number;
  /** Null = installed while at the Clan Ship hangar; ID = used during a trip. */
  tripId: string | null;
}
export interface SpaceHullSupplyR1D {
  version: 1;
  ownerCreatedAt: string;
  hullInstanceId: string;
  shipId: ShipId;
  /** Monotone even when old, already-consumed receipts leave the bounded journal. */
  purchaseSerial: number;
  purchases: SpaceHullKitPurchaseR1D[];
  uses: SpaceHullKitUseR1D[];
}
export interface SpaceHullKitShipR1D { shipId: ShipId; instanceId: string }

const obj = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(x));
const ident = (x: unknown): x is string =>
  typeof x === 'string' && x.length > 0 && x.length <= 160 &&
  x.trim() === x && !/[\x00-\x1f\x7f]/.test(x);
const whole = (x: unknown, limit = 1_000_000_000): x is number =>
  Number.isSafeInteger(x) && Number(x) >= 0 && Number(x) <= limit;
const exact = (x: Record<string, unknown>, fields: readonly string[]) =>
  Object.keys(x).length === fields.length && fields.every(field => Object.hasOwn(x, field));
const ticket = (instanceId: string, n: number) => `hull-kit-r1d:${instanceId}:${n}`;
const tripId = (x: unknown): x is string =>
  typeof x === 'string' && /^voyage-v159-[1-9][0-9]*$/.test(x);
const max = (n: number) => Math.min(100, n + SPACE_HULL_KIT_GAIN_R1D);

export function inspectSpaceHullSupplyR1D(raw: unknown, ownerCreatedAt: string): SpaceHullSupplyR1D | null {
  if (!obj(raw) || !exact(raw, ['version','ownerCreatedAt','hullInstanceId','shipId','purchaseSerial','purchases','uses']) ||
    raw.version !== 1 || !ident(ownerCreatedAt) || raw.ownerCreatedAt !== ownerCreatedAt ||
    !ident(raw.hullInstanceId) || !isShipId(raw.shipId) ||
    !whole(raw.purchaseSerial) ||
    !Array.isArray(raw.purchases) || raw.purchases.length > SPACE_HULL_KIT_HISTORY_R1D ||
    (raw.purchaseSerial === 0) !== (raw.purchases.length === 0) ||
    raw.purchaseSerial < raw.purchases.length ||
    !Array.isArray(raw.uses) || raw.uses.length > raw.purchases.length) return null;
  const firstSerial=Number(raw.purchaseSerial) - raw.purchases.length + 1;
  const purchases: SpaceHullKitPurchaseR1D[] = [];
  for (const [index, item] of raw.purchases.entries()) {
    if (!obj(item) || !exact(item, ['id','costMarks','source']) ||
      item.id !== ticket(raw.hullInstanceId, firstSerial + index) ||
      item.costMarks !== SPACE_HULL_KIT_PRICE_R1D || item.source !== 'clan-ship-hangar') return null;
    purchases.push({id:item.id as string,costMarks:SPACE_HULL_KIT_PRICE_R1D,source:'clan-ship-hangar'});
  }
  const uses: SpaceHullKitUseR1D[] = [];
  for (const item of raw.uses) {
    if (!obj(item) || !exact(item, ['purchaseId','before','after','tripId']) ||
      !purchases.some(p => p.id === item.purchaseId) ||
      uses.some(u => u.purchaseId === item.purchaseId) ||
      !whole(item.before,99) || item.before === 0 || !whole(item.after,100) ||
      item.after !== max(item.before) ||
      !(item.tripId === null || tripId(item.tripId))) return null;
    uses.push({purchaseId:item.purchaseId as string,before:Number(item.before),
      after:Number(item.after),tripId:item.tripId as string|null});
  }
  if (purchases.length - uses.length > SPACE_HULL_KIT_SLOTS_R1D) return null;
  return {version:1,ownerCreatedAt,hullInstanceId:raw.hullInstanceId,
    shipId:raw.shipId,purchaseSerial:Number(raw.purchaseSerial),purchases,uses};
}

export function hullKitStockR1D(supply: SpaceHullSupplyR1D | null | undefined): number {
  return supply ? supply.purchases.length - supply.uses.length : 0;
}

export function purchaseSpaceHullKitR1D(
  raw: unknown, ownerCreatedAt: string, ship: SpaceHullKitShipR1D, clanMarks: number,
): {supply:SpaceHullSupplyR1D; clanMarks:number; purchaseId:string} | null {
  if (!ident(ownerCreatedAt) || !ident(ship.instanceId) || !isShipId(ship.shipId) ||
      !whole(clanMarks) || clanMarks < SPACE_HULL_KIT_PRICE_R1D) return null;
  const supply = raw === undefined
    ? {version:1 as const,ownerCreatedAt,hullInstanceId:ship.instanceId,shipId:ship.shipId,
      purchaseSerial:0,purchases:[] as SpaceHullKitPurchaseR1D[],uses:[] as SpaceHullKitUseR1D[]}
    : inspectSpaceHullSupplyR1D(raw,ownerCreatedAt);
  if (!supply || supply.hullInstanceId !== ship.instanceId || supply.shipId !== ship.shipId ||
      hullKitStockR1D(supply) >= SPACE_HULL_KIT_SLOTS_R1D ||
      supply.purchaseSerial >= 1_000_000_000) return null;
  // Bounded log: retire only a proven USED receipt when reaching 64 entries.
  // Never discard an unused kit, and never recycle an identity.
  const oldest=supply.purchases.at(0);
  if (supply.purchases.length >= SPACE_HULL_KIT_HISTORY_R1D &&
      (!oldest || !supply.uses.some(u => u.purchaseId===oldest.id))) return null;
  const compact=supply.purchases.length >= SPACE_HULL_KIT_HISTORY_R1D && oldest
    ? {purchases:supply.purchases.slice(1),uses:supply.uses.filter(u=>u.purchaseId!==oldest.id)}
    : {purchases:supply.purchases,uses:supply.uses};
  const purchaseSerial=supply.purchaseSerial+1;
  const purchaseId=ticket(ship.instanceId,purchaseSerial);
  return {supply:{...supply,purchaseSerial,
    purchases:[...compact.purchases,{id:purchaseId,costMarks:SPACE_HULL_KIT_PRICE_R1D,source:'clan-ship-hangar'}],
    uses:compact.uses},
    clanMarks:clanMarks-SPACE_HULL_KIT_PRICE_R1D,purchaseId};
}

export function installSpaceHullKitR1D(
  raw: unknown, ownerCreatedAt: string, ship: SpaceHullKitShipR1D,
  condition: SpaceRouteHullR1C | null, atTripId: string | null,
): {supply: SpaceHullSupplyR1D; hull: SpaceRouteHullR1C; purchaseId:string} | null {
  const supply = inspectSpaceHullSupplyR1D(raw,ownerCreatedAt);
  if (!supply || supply.shipId !== ship.shipId || supply.hullInstanceId !== ship.instanceId ||
      !condition || condition.ownerCreatedAt !== ownerCreatedAt ||
      condition.shipId !== ship.shipId || condition.hullInstanceId !== ship.instanceId ||
      !condition.diagnosed || !whole(condition.integrityPercent,99) ||
      condition.integrityPercent === 0 || !(atTripId === null || tripId(atTripId))) return null;
  const firstUnused=supply.purchases.find(p => !supply.uses.some(u => u.purchaseId === p.id));
  if (!firstUnused) return null;
  const integrityPercent=max(condition.integrityPercent);
  return {purchaseId:firstUnused.id,
    supply:{...supply,uses:[...supply.uses,{purchaseId:firstUnused.id,
      before:condition.integrityPercent,after:integrityPercent,tripId:atTripId}]},
    hull:{...condition,integrityPercent,diagnosed:false,stabilized:false},
  };
}
