/** Original Homeworld wilderness salvage route: no canonical Predator vehicle,
 * no loot from the catalogue, and no new chassis granted by a checkpoint.
 * The physical cargo is brought back by the actual mobility course V1.
 */
export const WRECK_SALVAGE_V22={
  route:'wreck-recovery' as const,
  siteId:'ravin-des-epaves-v22' as const,
  carrierModelId:'clan_hoverbike' as const,
  cargoKg:25 as const,
  component:'armor' as const,
  installMarks:35 as const,
  minimumTicks:600 as const,
  recommendedLevel:11 as const,
  rarity:'inhabituel' as const,
};
export interface WreckSalvageInstallationV22 {
  modelId:string;
  chassisIdV21:string|null;
  module:typeof WRECK_SALVAGE_V22.component;
  previousLevel:number;
  newLevel:number;
  paidMarks:typeof WRECK_SALVAGE_V22.installMarks;
  installedRevision:number;
}
export interface WreckSalvageV22 {
  version:1;
  siteId:typeof WRECK_SALVAGE_V22.siteId;
  runId:number;
  carrierModelId:typeof WRECK_SALVAGE_V22.carrierModelId;
  cargoKg:typeof WRECK_SALVAGE_V22.cargoKg;
  ticks:number;
  distance:number;
  impacts:number;
  finalCondition:number;
  /** Checkpoint revision when the cargo was physically returned to the Forge. */
  recoveredRevision:number;
  installation?:WreckSalvageInstallationV22;
}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Record<string,unknown>,want:readonly string[])=>Object.keys(v).length===want.length&&
  want.every(k=>Object.hasOwn(v,k));
const integer=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const finite=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;

/** Bound the receipt to the native run, not to an art/codex entry.
 * A local untrusted save is not cryptographically signed; this guards schema
 * corruption while the campaign reducer owns all actual writes and costs.
 */
export function inspectWreckSalvageV22(raw:unknown, nextRunId:number,revision:number):WreckSalvageV22|null {
  if(!record(raw)||!keys(raw,['version','siteId','runId','carrierModelId','cargoKg','ticks',
      'distance','impacts','finalCondition','recoveredRevision',
      ...(Object.hasOwn(raw,'installation')?['installation']:[])]))return null;
  if(raw.version!==1||raw.siteId!==WRECK_SALVAGE_V22.siteId||
     raw.carrierModelId!==WRECK_SALVAGE_V22.carrierModelId||
     raw.cargoKg!==WRECK_SALVAGE_V22.cargoKg||
     !integer(raw.runId,1,nextRunId-1)||
     !integer(raw.recoveredRevision,1,revision)||
     !integer(raw.ticks,WRECK_SALVAGE_V22.minimumTicks,72_000)||
     !integer(raw.impacts,0,raw.ticks as number)||
     !finite(raw.distance,0,300000)||!finite(raw.finalCondition,50,100))return null;
  if(Object.hasOwn(raw,'installation')){
    const i=raw.installation;
    if(!record(i)||!keys(i,['modelId','chassisIdV21','module','previousLevel','newLevel',
        'paidMarks','installedRevision'])||
       typeof i.modelId!=='string'||i.modelId.length>100||
       !(i.chassisIdV21===null||typeof i.chassisIdV21==='string'&&
         /^(?:chassis-v21-[0-9]{4}|chassis-v23-derelict-0001)$/.test(i.chassisIdV21))||
       i.module!==WRECK_SALVAGE_V22.component||
       !integer(i.previousLevel,0,2)||i.newLevel!==Number(i.previousLevel)+1||
       i.paidMarks!==WRECK_SALVAGE_V22.installMarks||
       !integer(i.installedRevision,1,revision)||
       Number(i.installedRevision)<=Number(raw.recoveredRevision))return null;
  }
  return raw as unknown as WreckSalvageV22;
}
