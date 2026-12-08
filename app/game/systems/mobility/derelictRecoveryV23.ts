import type { OwnedMobility } from '../mobility/ledger';
import { normalizeVehicleLiveryV20 } from './vehicleLiveryV20';

/** Original game-specific clan recovery custom. NOT a newly revealed entry of
 * the Yautja Codex and NEVER property of a cinematic or living clan hunter. */
export const DERELICT_RECOVERY_V23={
  siteId:'ravin-des-anciens-v23' as const,
  route:'derelict-haul' as const,
  lostModelId:'clan_hoverbike' as const,
  carrierModelId:'trophy_carrier' as const,
  originalCargoKg:150 as const,
  ownerFinding:'clan-record-unclaimed-ordinary-transport' as const,
  quartermaster:'forge-quartermaster-v23' as const,
  requiredHonor:100 as const,
  requiredCondition:70 as const,
  requiredEnergy:80 as const,
  restorationMarks:210 as const,
  commissionedCondition:20 as const,
  commissionedEnergy:5 as const,
  chassisIdV21:'chassis-v23-derelict-0001' as const,
  recommendedLevel:21 as const,
  rarity:'rare' as const,
} as const;
export type DerelictRecoveredVehicleV23=OwnedMobility & {
  chassisIdV21:typeof DERELICT_RECOVERY_V23.chassisIdV21;
};
export interface DerelictRecoveryV23 {
  version:1;
  siteId:typeof DERELICT_RECOVERY_V23.siteId;
  ownerFinding:typeof DERELICT_RECOVERY_V23.ownerFinding;
  quartermaster:typeof DERELICT_RECOVERY_V23.quartermaster;
  proofTrophyId:string;
  honorAtClearance:number;
  clearanceRevision:number;
  recovered?:{
    runId:number;
    ticks:number;
    distance:number;
    impacts:number;
    finalCondition:number;
    cargoKg:typeof DERELICT_RECOVERY_V23.originalCargoKg;
    recoveredRevision:number;
    /** Optional V24 measured trailer integrity; old V23 runs omit it. */
    towIntegrityV24?:number;
  };
  /** Alternative honorable outcome: the derelict remains collective property. */
  returnedToClan?:{
    runId:number;
    restitutionRevision:number;
  };
  commissioned?:{
    runId:number;
    restorationMarks:typeof DERELICT_RECOVERY_V23.restorationMarks;
    commissionRevision:number;
    vehicle:DerelictRecoveredVehicleV23;
  };
}
const record=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exact=(x:Record<string,unknown>,fields:readonly string[])=>Object.keys(x).length===fields.length&&fields.every(f=>Object.hasOwn(x,f));
const integer=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
const number=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;

/** One authorized derelict, one physical haul, one paid recommissioning.
 * Legacy native mobility saves without this optional receipt remain valid.
 * This is structural anti-tamper, NOT cryptographic proof of a player's save. */
export function inspectDerelictRecoveryV23(
  raw:unknown,ownerProofTrophy:string,nextRunId:number,revision:number,spentMarks:number,
):DerelictRecoveryV23|null {
  if(!record(raw)||!exact(raw,['version','siteId','ownerFinding','quartermaster',
    'proofTrophyId','honorAtClearance','clearanceRevision',
    ...(Object.hasOwn(raw,'recovered')?['recovered']:[]),
    ...(Object.hasOwn(raw,'commissioned')?['commissioned']:[]),
    ...(Object.hasOwn(raw,'returnedToClan')?['returnedToClan']:[])]))return null;
  if(raw.version!==1||raw.siteId!==DERELICT_RECOVERY_V23.siteId||
     raw.ownerFinding!==DERELICT_RECOVERY_V23.ownerFinding||
     raw.quartermaster!==DERELICT_RECOVERY_V23.quartermaster||
     raw.proofTrophyId!==ownerProofTrophy||
     !integer(raw.honorAtClearance,DERELICT_RECOVERY_V23.requiredHonor,1e9)||
     !integer(raw.clearanceRevision,1,revision))return null;
  if(Object.hasOwn(raw,'recovered')){
    const r=raw.recovered;
    if(!record(r)||!exact(r,['runId','ticks','distance','impacts','finalCondition','cargoKg','recoveredRevision',
       ...(Object.hasOwn(r,'towIntegrityV24')?['towIntegrityV24']:[])])||
       !integer(r.runId,1,nextRunId-1)||
       !integer(r.ticks,600,72000)||!number(r.distance,0,300000)||
       !integer(r.impacts,0,r.ticks as number)||!number(r.finalCondition,50,100)||
       r.cargoKg!==DERELICT_RECOVERY_V23.originalCargoKg||
       (Object.hasOwn(r,'towIntegrityV24')&&!number(r.towIntegrityV24,35,100))||
       !integer(r.recoveredRevision,(raw.clearanceRevision as number)+1,revision))return null;
  }
  if(Object.hasOwn(raw,'returnedToClan')){
    const r=raw.returnedToClan,hauling=raw.recovered;
    if(!record(r)||!record(hauling)||Object.hasOwn(raw,'commissioned')||
       !exact(r,['runId','restitutionRevision'])||r.runId!==hauling.runId||
       !integer(r.restitutionRevision,(hauling.recoveredRevision as number)+1,revision))
      return null;
  }
  if(Object.hasOwn(raw,'commissioned')){
    const c=raw.commissioned,hauling=raw.recovered;
    if(!record(c)||!record(hauling)||
       !exact(c,['runId','restorationMarks','commissionRevision','vehicle'])||
       c.runId!==hauling.runId||
       c.restorationMarks!==DERELICT_RECOVERY_V23.restorationMarks||
       !integer(c.commissionRevision,(hauling.recoveredRevision as number)+1,revision)||
       spentMarks<DERELICT_RECOVERY_V23.restorationMarks)return null;
    const v=c.vehicle;
    if(!record(v)||!exact(v,['id','acquiredBy','condition','energy','bond',
       'upgrades','distance','chassisIdV21',
       ...(Object.hasOwn(v,'liveryV20')?['liveryV20']:[])])||
       v.id!==DERELICT_RECOVERY_V23.lostModelId||
       v.acquiredBy!=='quest'||v.chassisIdV21!==DERELICT_RECOVERY_V23.chassisIdV21||
       !number(v.condition,0,100)||!number(v.energy,0,100)||v.bond!==0||
       !number(v.distance,0,1e9)||!record(v.upgrades)||
       !exact(v.upgrades,['drive','armor','cargo','cooling'])||
       !Object.values(v.upgrades).every(level=>integer(level,0,3))||
       (Object.hasOwn(v,'liveryV20')&&normalizeVehicleLiveryV20(v.liveryV20)===null))
      return null;
  }
  return raw as unknown as DerelictRecoveryV23;
}
