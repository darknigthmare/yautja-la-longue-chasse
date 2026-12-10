import { mobilityDefinition, type MobilityDefinition } from './catalogue';
import { normalizeVehicleLiveryV20 } from './vehicleLiveryV20';
import type { OwnedMobility } from './ledger';

/** V21 supplements the native mobility ledger: an additional, genuinely paid
 * chassis is a second physical OwnedMobility, not a second model unlock.
 * Legacy single-model ownership stays in ledger.owned without migration.
 */
export const CHASSIS_LIMIT_PER_MODEL_V21=3 as const;
export const CHASSIS_TOTAL_LIMIT_V21=50 as const;
export const CHASSIS_SERIAL_PREFIX_V21='chassis-v21-' as const;
export interface PurchasedChassisV21 extends OwnedMobility {
  chassisIdV21: string;
  purchaseCostV21: number;
  /** Native mobility revision written with the actual paid transaction. */
  purchaseRevisionV21: number;
}
export interface ChassisGarageV21 {
  version:1;
  nextSerial:number;
  entries:PurchasedChassisV21[];
}
export type MobilityChassisReaderV21 = {
  owned:readonly OwnedMobility[];
  chassisV21?:ChassisGarageV21;
  /** V23: one restored original game-specific derelict, not a shop purchase. */
  derelictV23?:{commissioned?:{vehicle:OwnedMobility&{chassisIdV21:string}}};
};
export const chassisSerialIdV21=(serial:number):string=>
  CHASSIS_SERIAL_PREFIX_V21+String(serial).padStart(4,'0');
const record=(v:unknown):v is Record<string,unknown>=>
  !!v&&typeof v==='object'&&!Array.isArray(v)&&
  (Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const exact=(v:Record<string,unknown>,keys:readonly string[])=>Object.keys(v).length===keys.length&&
  keys.every(key=>Object.hasOwn(v,key));
const int=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const range=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
export function paidChassisModelV21(id:string):MobilityDefinition|null {
  const d=mobilityDefinition(id);
  return d&&d.kind==='machine'&&d.shopEnabled&&d.acquisitionMode==='purchase'&&
    d.purchasePrice!==null&&Number.isSafeInteger(d.purchasePrice)&&d.purchasePrice>0
    ? d:null;
}
export function chassisCountV21(state:MobilityChassisReaderV21,modelId:string):number {
  return Number(state.owned.some(item=>item.id===modelId))+
    (state.chassisV21?.entries.filter(item=>item.id===modelId).length??0)+
    Number(state.derelictV23?.commissioned?.vehicle.id===modelId);
}
export function ownedChassisV21(
  state:MobilityChassisReaderV21,modelId:string,
  chassisIdV21?:string|null,
):OwnedMobility|null {
  if(chassisIdV21===null||chassisIdV21===undefined)
    return state.owned.find(item=>item.id===modelId)??null;
  if(typeof chassisIdV21!=='string')return null;
  const paid=state.chassisV21?.entries.find(item=>
    item.id===modelId&&item.chassisIdV21===chassisIdV21);
  const derelict=state.derelictV23?.commissioned?.vehicle;
  return paid??(derelict?.id===modelId&&derelict.chassisIdV21===chassisIdV21?derelict:null);
}
/** Strict structural validation of the paid, append-only receipt sequence.
 * A local save is not cryptographically signed; monetary authority remains
 * exclusively the native actMobility transaction and its campaign writer. */
export function inspectChassisGarageV21(
  raw:unknown,owned:readonly OwnedMobility[],spentMarks:number,revision:number,
):ChassisGarageV21|null {
  if(!record(raw)||!exact(raw,['version','nextSerial','entries'])||
     raw.version!==1||!Array.isArray(raw.entries)||
     raw.entries.length===0||owned.length+raw.entries.length>CHASSIS_TOTAL_LIMIT_V21||
     !int(raw.nextSerial,2,CHASSIS_TOTAL_LIMIT_V21+1)||
     raw.nextSerial!==raw.entries.length+1)return null;
  let previousRevision=0,totalCost=0;
  const counts=new Map<string,number>();
  for(let n=0;n<raw.entries.length;n++){
    const row=raw.entries[n];
    if(!record(row)||!exact(row,[
      'id','acquiredBy','condition','energy','bond','upgrades','distance',
      'chassisIdV21','purchaseCostV21','purchaseRevisionV21',
      ...(Object.hasOwn(row,'liveryV20')?['liveryV20']:[]),
    ])||typeof row.id!=='string')return null;
    const def=paidChassisModelV21(row.id);
    if(!def||!owned.some(item=>item.id===row.id)||
       row.acquiredBy!=='purchase'||row.chassisIdV21!==chassisSerialIdV21(n+1)||
       row.purchaseCostV21!==def.purchasePrice||
       !int(row.purchaseRevisionV21,1,1_000_000_000-1)||
       row.purchaseRevisionV21<=previousRevision||row.purchaseRevisionV21>revision||
       !range(row.condition,0,100)||!range(row.energy,0,100)||
       row.bond!==0||!range(row.distance,0,1e9)||
       !record(row.upgrades)||!exact(row.upgrades,['drive','armor','cargo','cooling'])||
       !Object.values(row.upgrades).every(level=>int(level,0,3))||
       (Object.hasOwn(row,'liveryV20')&&normalizeVehicleLiveryV20(row.liveryV20)===null))
      return null;
    previousRevision=row.purchaseRevisionV21;
    totalCost+=def.purchasePrice!;
    if(totalCost>spentMarks)return null;
    const count=(counts.get(row.id)??1)+1;
    if(count>CHASSIS_LIMIT_PER_MODEL_V21)return null;
    counts.set(row.id,count);
  }
  return raw as unknown as ChassisGarageV21;
}
