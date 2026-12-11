import { canopyPassiveTravelV263 } from '../homeworldCanopyGroundV263';
import { mobilityDefinition, mobilityRankIndex, MOBILITY_MODULES, SAND_SKIMMER_MODEL, TROPHY_CARRIER_MODEL, emptyMobilityLevels, type MobilityLevels, type MobilityModule } from './catalogue.ts';
import { createMobilityCourse, isMobilityRoute, validMobilityCourse, validMobilityInput, stepMobilityCourse, mobilityCoursePassed, parkedAtDepot, type MobilityCourseState, type MobilityInput, type MobilityRoute } from './course.ts';
import type { SaveGame } from '../../types';
import { evaluateClanShipAccess } from '../clanShipOperations';
import { inspectCompanionResidence } from '../companionResidence';
import { DEFAULT_VEHICLE_LIVERY_V20, VEHICLE_LIVERY_COST_V20,
  normalizeVehicleLiveryV20, vehicleLiveryForV20, vehicleLiveryMatchesV20,
  type VehicleLiveryV20 } from './vehicleLiveryV20';
import { CHASSIS_LIMIT_PER_MODEL_V21, CHASSIS_TOTAL_LIMIT_V21,
  chassisCountV21, chassisSerialIdV21, inspectChassisGarageV21,
  ownedChassisV21, paidChassisModelV21, type ChassisGarageV21 } from './chassisV21';
import { WRECK_SALVAGE_V22, inspectWreckSalvageV22,
  type WreckSalvageV22 } from './wreckSalvageV22';
import { DERELICT_RECOVERY_V23, inspectDerelictRecoveryV23,
  type DerelictRecoveryV23 } from './derelictRecoveryV23';
import { tribunalAccessV147 } from '../honorTribunalV147';
import { BADLANDS_COASTAL_SKIFF_V1, badlandsCoastalSkiffRefusalV1 } from './badlandsCoastalSkiffV1';
import { replayOpenTravelV227, traversalTransportResourcesV238, validTravelSegmentsV227, validTravelSetupV227, type OpenTravelSegmentV227, type OpenTravelSetupV227 } from '../homeworldOpenWorldV225';
import { CANOPY_TRAINING_V262, canopyTrainingOfferV262, reviewCanopyTrainingV262,
  validCanopyTrainingReceiptV262, type CanopyTrainingReceiptV262 } from './canopyTrainingV262';
export interface OwnedMobility {
  id: string; acquiredBy: 'purchase'|'quest'; condition: number; energy: number; bond: number;
  upgrades: MobilityLevels; distance: number;
  /** Optional V20 paint of THIS uniquely owned row, never a catalogue grant. */
  liveryV20?: VehicleLiveryV20;
}
export interface MobilityRun { id: number; modelId: string; loaned: boolean; course: MobilityCourseState; route?: MobilityRoute;
  /** Absent on all historical primary/loan records. */
  chassisIdV21?:string;
}
export const FORGE_DELIVERY_MODEL = 'clan_hoverbike';
export const FORGE_DELIVERY_MARKS = 30;
export const TROPHY_HALL_REFIT_MARKS = 120;
interface TrophyHallRefitReceipt { trophyId: string; marks: typeof TROPHY_HALL_REFIT_MARKS }
interface ForgeDeliveryReceipt { runId: number; marks: typeof FORGE_DELIVERY_MARKS }
interface SandSkimmerReceipt { trophyId: string; claimedAt: string }
/** One authenticated transfer of an ordinary clan hoverbike, never Viper's
 * unique NECA Blade Fighter. A bike bought earlier remains the same bike. */
/** One original-game workshop salvage grant, not an official film module. */
export interface ForgeCoolingRewardV1 {
  runId:number; modelId:typeof FORGE_DELIVERY_MODEL; module:'cooling';
  priorLevel:number; newLevel:number;
}
export interface SerpentHuntRewardReceiptV1 {
  allyId: 'serpent-vanguard'; questId: string; claimedAt: string;
  fulfillment: 'granted-bike' | 'acknowledged-existing-bike';
}
export const SERPENT_HUNT_BIKE_V1 = FORGE_DELIVERY_MODEL;
export const SERPENT_HUNT_QUEST_V1 = 'LOYPLAY-SERPENT-VANGUARD-6';
export interface MobilityReport { runId: number; modelId: string; result: 'passed'|'returned'|'recovered'; distance: number; impacts: number; ticks: number;
  chassisIdV21?:string;
  /** Optional for compatibility with reports created before coastal patrols. */
  route?:MobilityRoute;
}
/** An earned, owner-bound receipt. Never inferred from a legacy permit or report. */
export interface MobilityTrainingReward {
  version: 1; runId: number; status: 'available'|'claimed'; course: MobilityCourseState;
}
export interface MobilityLedger {
  version: 1; ownerCreatedAt: string; revision: number; circulationPermit: boolean;
  owned: OwnedMobility[]; active: MobilityRun | null; nextRunId: number; lastReport: MobilityReport | null;
  spentMarks: number; repairCount: number; recoveryDebt: number; recoveryCount: number;
  trainingReward: MobilityTrainingReward | null;
  forgeDelivery?: ForgeDeliveryReceipt;
  sandSkimmer?: SandSkimmerReceipt;
  trophyHallRefit?: TrophyHallRefitReceipt;
  serpentHuntRewardV1?: SerpentHuntRewardReceiptV1;
  forgeCoolingRewardV1?: ForgeCoolingRewardV1;
  /** One explicit hand-over after the existing regional hunt and replayed flight lesson. */
  canopyTrainingV262?: CanopyTrainingReceiptV262;
  /** Optional V21 secondary physically purchased hulls in this SAME ledger. */
  chassisV21?: ChassisGarageV21;
  /** A real, one-time physical recovered component on the wilderness track. */
  wreckSalvageV22?:WreckSalvageV22;
  /** Clan-verified original salvage of ONE full worn-out ordinary vehicle. */
  derelictV23?:DerelictRecoveryV23;
}
export const mobilityTrophyHallSlots = (ledger?: MobilityLedger | null): 4|6 => ledger?.trophyHallRefit ? 6 : 4;
export type MobilityOrder =
  | { type:'claim-training'; rewardRunId:number }
  | { type:'claim-canopy-v262'; courseId:string; expectedCost:number; segments:OpenTravelSegmentV227[] }
  | { type:'claim-sand-skimmer'; trophyId:string }
  | { type:'claim-serpent-bike'; questId:typeof SERPENT_HUNT_QUEST_V1 }
  | { type:'claim-forge-cooling'; runId:number }
  | { type:'install-wreck-armor-v22'; runId:number; modelId:string; expectedCost:number; chassisIdV21?:string }
  | { type:'authorize-derelict-v23' }
  | { type:'commission-derelict-v23'; runId:number; expectedCost:number }
  | { type:'return-derelict-to-clan-v23'; runId:number }
  | { type:'refit-trophy-hall'; trophyId:string; expectedCost:number }
  | { type:'settle-recovery'; expectedCost:number }
  | { type:'buy'; modelId:string; expectedCost:number }
  | { type:'buy-chassis-v21'; modelId:string; expectedCost:number }
  | { type:'paint'; modelId:string; expectedCost:number; paint:VehicleLiveryV20; chassisIdV21?:string }
  | { type:'upgrade'; modelId:string; module:MobilityModule; expectedCost:number; chassisIdV21?:string }
  | { type:'repair'|'recharge'|'care'; modelId:string; expectedCost:number; chassisIdV21?:string }
  | { type:'maintenance-v266'; modelId:string; expectedCost:number; expectedRepairCost:number;
      expectedRechargeCost:number; chassisIdV21?:string }
  | { type:'start'; modelId:string; loaned:boolean; route?:MobilityRoute; chassisIdV21?:string }
  | { type:'drive'; runId:number; inputs:MobilityInput[] }
  | { type:'return'; runId:number }
  | { type:'recover'; runId:number }
  /** V227 : traversée du monde natal rejouée ; usure, énergie et distance inscrites sur l’engin. */
  | { type:'open-travel'; modelId:string; setup:OpenTravelSetupV227; segments:OpenTravelSegmentV227[] };
export type MobilityCommand = MobilityOrder & { ownerCreatedAt:string; expectedRevision:number };
export interface MobilityResult { accepted:boolean; message:string; state:MobilityLedger|null; clanMarks:number }
const record=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const finite=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
const integer=(v:unknown,lo=0,hi=1_000_000_000):v is number=>Number.isSafeInteger(v)&&finite(v,lo,hi);
const keys=(v:object,allowed:readonly string[])=>Object.keys(v).length===allowed.length&&allowed.every(k=>Object.hasOwn(v,k));
export const createMobilityLedger=(ownerCreatedAt:string):MobilityLedger=>({version:1,ownerCreatedAt,revision:0,circulationPermit:false,owned:[],active:null,nextRunId:1,lastReport:null,spentMarks:0,repairCount:0,recoveryDebt:0,recoveryCount:0,trainingReward:null});
export function inspectMobilityLedger(raw:unknown,owner:string): {status:'absent'|'valid'|'future-version'|'invalid-save';state:MobilityLedger|null} {
  const bad={status:'invalid-save' as const,state:null};
  if(raw===undefined||raw===null)return {status:'absent',state:null};
  if(!record(raw))return bad;
  if(typeof raw.version==='number'&&raw.version>1)return {status:'future-version',state:null};
  // The earlier, unpublished V1 draft had no recovery ledger. Preserve its data.
  if(raw.version===1&&!Object.hasOwn(raw,'recoveryDebt')&&!Object.hasOwn(raw,'recoveryCount'))raw={...raw,recoveryDebt:0,recoveryCount:0};
  if(!record(raw))return bad;
  // Additive V1 migration: old successful reports never create a reward retroactively.
  if(raw.version===1&&!Object.hasOwn(raw,'trainingReward'))raw={...raw,trainingReward:null};
  if(!record(raw))return bad;
  if(record(raw.trainingReward)&&typeof raw.trainingReward.version==='number'&&raw.trainingReward.version>1)return {status:'future-version',state:null};
  if(record(raw.chassisV21)&&typeof raw.chassisV21.version==='number'&&raw.chassisV21.version>1)
    return {status:'future-version',state:null};
  if(record(raw.wreckSalvageV22)&&typeof raw.wreckSalvageV22.version==='number'&&raw.wreckSalvageV22.version>1)
    return {status:'future-version',state:null};
  if(record(raw.derelictV23)&&typeof raw.derelictV23.version==='number'&&raw.derelictV23.version>1)
    return {status:'future-version',state:null};
  if(record(raw.canopyTrainingV262)&&typeof raw.canopyTrainingV262.version==='number'&&raw.canopyTrainingV262.version>262)
    return {status:'future-version',state:null};
  if(raw.version!==1||raw.ownerCreatedAt!==owner||!Number.isFinite(Date.parse(owner))||!keys(raw,['version','ownerCreatedAt','revision','circulationPermit','owned','active','nextRunId','lastReport','spentMarks','repairCount','recoveryDebt','recoveryCount','trainingReward',
       ...(Object.hasOwn(raw,'forgeDelivery')?['forgeDelivery']:[]),...(Object.hasOwn(raw,'sandSkimmer')?['sandSkimmer']:[]),
       ...(Object.hasOwn(raw,'trophyHallRefit')?['trophyHallRefit']:[]),
       ...(Object.hasOwn(raw,'serpentHuntRewardV1')?['serpentHuntRewardV1']:[]),
       ...(Object.hasOwn(raw,'forgeCoolingRewardV1')?['forgeCoolingRewardV1']:[]),
       ...(Object.hasOwn(raw,'canopyTrainingV262')?['canopyTrainingV262']:[]),
       ...(Object.hasOwn(raw,'chassisV21')?['chassisV21']:[]),
       ...(Object.hasOwn(raw,'wreckSalvageV22')?['wreckSalvageV22']:[]),
       ...(Object.hasOwn(raw,'derelictV23')?['derelictV23']:[])])||
     !integer(raw.revision)||typeof raw.circulationPermit!=='boolean'||!Array.isArray(raw.owned)||raw.owned.length>50||!integer(raw.nextRunId,1)||!integer(raw.spentMarks)||!integer(raw.repairCount)||!integer(raw.recoveryDebt)||!integer(raw.recoveryCount))return bad;
  const reward=raw.trainingReward;
  if(reward!==null&&(!record(reward)||!keys(reward,['version','runId','status','course'])||reward.version!==1||
    !integer(reward.runId,1)||reward.runId>=raw.nextRunId||!['available','claimed'].includes(String(reward.status))||
    !raw.circulationPermit||!validMobilityCourse(reward.course)||!mobilityCoursePassed(reward.course)))return bad;
  const ids=new Set<string>();
  for(const item of raw.owned){
    if(!record(item)||!keys(item,['id','acquiredBy','condition','energy','bond','upgrades','distance',
      ...(Object.hasOwn(item,'liveryV20')?['liveryV20']:[])])||
      typeof item.id!=='string'||ids.has(item.id))return bad;
    const d=mobilityDefinition(item.id);if(!d||['faction','narrative','insertion','non-pilotable','clan-service'].includes(d.acquisitionMode))return bad;
    if(d.acquisitionMode==='training-loan'&&(item.id!=='scout_grav_sled'||!record(reward)||reward.status!=='claimed'||item.acquiredBy!=='quest'))return bad;
    if(item.acquiredBy!=='purchase'&&item.acquiredBy!=='quest'||item.acquiredBy==='purchase'&&d.acquisitionMode!=='purchase')return bad;
    if(item.id===FORGE_DELIVERY_MODEL && item.acquiredBy==='quest' &&
      (!record(raw.serpentHuntRewardV1)||raw.serpentHuntRewardV1.fulfillment!=='granted-bike'))
      return bad; // A quest-marked commercial hoverbike requires its original gift receipt.
    if(!finite(item.condition,0,100)||!finite(item.energy,0,100)||!finite(item.bond,0,100)||!finite(item.distance,0,1e9)||!record(item.upgrades)||
       !keys(item.upgrades,['drive','armor','cargo','cooling'])||!Object.values(item.upgrades).every(n=>integer(n,0,3)))return bad;
    if(d.kind==='mount'&&Object.values(item.upgrades).some(n=>n!==0)||d.kind==='machine'&&item.bond!==0)return bad;
    if(Object.hasOwn(item,'liveryV20') && (d.kind!=='machine'||
       normalizeVehicleLiveryV20(item.liveryV20)===null))return bad;
    ids.add(item.id);
  }
  if(record(reward)&&((reward.status==='claimed')!==ids.has('scout_grav_sled')))return bad;
  if(Object.hasOwn(raw,'canopyTrainingV262')&&!validCanopyTrainingReceiptV262(raw.canopyTrainingV262,
      raw as unknown as MobilityLedger))return bad;
  if(Object.hasOwn(raw,'chassisV21')&&!inspectChassisGarageV21(
      raw.chassisV21,raw.owned as OwnedMobility[],raw.spentMarks,raw.revision))return bad;
  if(Object.hasOwn(raw,'derelictV23')){
    const hall=raw.trophyHallRefit, receipt=inspectDerelictRecoveryV23(
      raw.derelictV23,record(hall)&&typeof hall.trophyId==='string'?hall.trophyId:'',
      raw.nextRunId,raw.revision,raw.spentMarks);
    if(!receipt||!ids.has(DERELICT_RECOVERY_V23.carrierModelId)||
       !ids.has(DERELICT_RECOVERY_V23.lostModelId)||!raw.circulationPermit)return bad;
    if(receipt.recovered){
      const report=raw.lastReport;
      if(!record(report)||!integer(report.runId,receipt.recovered.runId)||report.runId>=raw.nextRunId)
        return bad;
      if(report.runId===receipt.recovered.runId&&
         (report.modelId!==DERELICT_RECOVERY_V23.carrierModelId||
          report.result!=='passed'||report.ticks!==receipt.recovered.ticks||
          report.distance!==receipt.recovered.distance||
          report.impacts!==receipt.recovered.impacts))return bad;
    }
    if(receipt.commissioned){
      if(raw.owned.length+(record(raw.chassisV21)&&Array.isArray(raw.chassisV21.entries)?
           raw.chassisV21.entries.length:0)+1>CHASSIS_TOTAL_LIMIT_V21||
         chassisCountV21(raw as unknown as MobilityLedger,DERELICT_RECOVERY_V23.lostModelId)>
           CHASSIS_LIMIT_PER_MODEL_V21)return bad;
    }
  }
  if(Object.hasOwn(raw,'wreckSalvageV22')){
    const receipt=inspectWreckSalvageV22(raw.wreckSalvageV22,raw.nextRunId,raw.revision);
    if(!receipt||!ids.has(WRECK_SALVAGE_V22.carrierModelId)||!raw.circulationPermit)return bad;
    // The returned cargo must have been confirmed by the SAME native ledger
    // and may later be followed by other trips, but never by an older report.
    const last=raw.lastReport;
    if(!record(last)||!integer(last.runId,receipt.runId)||last.runId>=raw.nextRunId)return bad;
    if(last.runId===receipt.runId&&(last.modelId!==WRECK_SALVAGE_V22.carrierModelId||
       last.result!=='passed'||last.ticks!==receipt.ticks||
       last.impacts!==receipt.impacts||last.distance!==receipt.distance))return bad;
    if(receipt.installation){
      const target=ownedChassisV21(raw as unknown as MobilityLedger,
        receipt.installation.modelId,receipt.installation.chassisIdV21);
      const model=mobilityDefinition(receipt.installation.modelId);
      if(!target||!model||model.kind!=='machine'||
         target.upgrades.armor<receipt.installation.newLevel||
         raw.spentMarks<WRECK_SALVAGE_V22.installMarks)return bad;
    }
  }

  const eligibleForgeBike=raw.owned.some(v=>v.id===FORGE_DELIVERY_MODEL &&
    (v.acquiredBy==='purchase' || v.acquiredBy==='quest' &&
      record(raw.serpentHuntRewardV1) && raw.serpentHuntRewardV1.fulfillment==='granted-bike'));
  const delivery=raw.forgeDelivery;
  if(Object.hasOwn(raw,'forgeDelivery')&&(!record(delivery)||!keys(delivery,['runId','marks'])||
     !integer(delivery.runId,1)||delivery.runId>=raw.nextRunId||delivery.marks!==FORGE_DELIVERY_MARKS||
     !eligibleForgeBike||!raw.circulationPermit))return bad;
  const skimmer=raw.sandSkimmer;
  if(Object.hasOwn(raw,'sandSkimmer')&&(!record(skimmer)||!keys(skimmer,['trophyId','claimedAt'])||
     typeof skimmer.trophyId!=='string'||skimmer.trophyId.length===0||skimmer.trophyId.length>300||
     typeof skimmer.claimedAt!=='string'||!Number.isFinite(Date.parse(skimmer.claimedAt))||
     !ids.has(SAND_SKIMMER_MODEL)||!raw.circulationPermit))return bad;
  const hall=raw.trophyHallRefit;
  if(Object.hasOwn(raw,'trophyHallRefit')&&(!record(hall)||!keys(hall,['trophyId','marks'])||
     typeof hall.trophyId!=='string'||hall.trophyId.length===0||hall.trophyId.length>300||
     hall.marks!==TROPHY_HALL_REFIT_MARKS||raw.spentMarks<TROPHY_HALL_REFIT_MARKS||
     !raw.circulationPermit||!ids.has(TROPHY_CARRIER_MODEL)))return bad;
  if (Object.hasOwn(raw,'serpentHuntRewardV1')) {
    const reward=raw.serpentHuntRewardV1;
    const bike=raw.owned.find(item=>item.id===SERPENT_HUNT_BIKE_V1);
    if(!record(reward)||!keys(reward,['allyId','questId','claimedAt','fulfillment'])||
       reward.allyId!=='serpent-vanguard'||reward.questId!==SERPENT_HUNT_QUEST_V1||
       typeof reward.claimedAt!=='string'||!Number.isFinite(Date.parse(reward.claimedAt))||
       !['granted-bike','acknowledged-existing-bike'].includes(String(reward.fulfillment))||
       !bike||!raw.circulationPermit||
       (reward.fulfillment==='granted-bike'&&bike.acquiredBy!=='quest')||
       (reward.fulfillment==='acknowledged-existing-bike'&&bike.acquiredBy!=='purchase'))
      return bad;
  }
  if(Object.hasOwn(raw,'forgeCoolingRewardV1')) {
    const gift=raw.forgeCoolingRewardV1, delivery=raw.forgeDelivery;
    const bike=raw.owned.find(v=>v.id===FORGE_DELIVERY_MODEL);
    if(!record(gift)||!keys(gift,['runId','modelId','module','priorLevel','newLevel'])||
       !record(delivery)||!integer(gift.runId,1)||gift.runId!==delivery.runId||
       gift.modelId!==FORGE_DELIVERY_MODEL||gift.module!=='cooling'||
       !integer(gift.priorLevel,0,2)||!integer(gift.newLevel,1,3)||
       gift.newLevel!==gift.priorLevel+1||!bike||bike.upgrades.cooling<gift.newLevel)return bad;
  }
  if(raw.active!==null){
    const a=raw.active;
    if(!record(a)||!keys(a,['id','modelId','loaned','course',...(Object.hasOwn(a,'route')?['route']:[]),
      ...(Object.hasOwn(a,'chassisIdV21')?['chassisIdV21']:[])])||
       !integer(a.id,1)||a.id>=raw.nextRunId||typeof a.modelId!=='string'||
       typeof a.loaned!=='boolean'||!mobilityDefinition(a.modelId)?.trialEnabled)return bad;
    const route=a.route;
    if(route!==undefined&&!isMobilityRoute(route))return bad;
    if(route===undefined&&Object.hasOwn(a,'route'))return bad;
    if(Object.hasOwn(a,'chassisIdV21')&&
       (typeof a.chassisIdV21!=='string'||a.loaned||route!==undefined||
        !ownedChassisV21(raw as unknown as MobilityLedger,a.modelId,a.chassisIdV21)))return bad;
    if(!validMobilityCourse(a.course,route))return bad;
    if(a.loaned ? !(a.modelId==='scout_grav_sled'&&route===undefined||a.modelId===TROPHY_CARRIER_MODEL&&route==='trophy-convoy')
      : !ids.has(a.modelId))return bad;
    if(a.modelId===SAND_SKIMMER_MODEL&&route!=='dunes-crossing')return bad;
    if(route&&(!raw.circulationPermit||a.course.cargoDelivered&&a.course.checkpoint!==3))return bad;
    if(route==='forge-delivery'&&(a.loaned||a.modelId!==FORGE_DELIVERY_MODEL||!eligibleForgeBike||delivery!==undefined))return bad;
    if(route===BADLANDS_COASTAL_SKIFF_V1.route&&
       (a.loaned||a.modelId!==BADLANDS_COASTAL_SKIFF_V1.modelId))return bad;
    if(route===DERELICT_RECOVERY_V23.route&&(a.loaned||
       a.modelId!==DERELICT_RECOVERY_V23.carrierModelId||
       !record(raw.derelictV23)||!record(raw.trophyHallRefit)||
       Object.hasOwn(raw.derelictV23,'recovered')))return bad;
    if(route===WRECK_SALVAGE_V22.route&&(a.loaned||a.modelId!==WRECK_SALVAGE_V22.carrierModelId||
      !eligibleForgeBike||Object.hasOwn(a,'chassisIdV21')||Object.hasOwn(raw,'wreckSalvageV22')))return bad;
    if(route==='dunes-crossing'&&(a.loaned||a.modelId!==SAND_SKIMMER_MODEL||!skimmer))return bad;
    if(route==='trophy-convoy'&&(a.modelId!==TROPHY_CARRIER_MODEL||!a.loaned&&!hall))return bad;
    if(a.modelId===TROPHY_CARRIER_MODEL&&route!=='trophy-convoy'&&
       route!==DERELICT_RECOVERY_V23.route)return bad;
    if(!a.loaned){
      const owned=ownedChassisV21(raw as unknown as MobilityLedger,a.modelId,
        typeof a.chassisIdV21==='string'?a.chassisIdV21:null);
      if(!owned||owned.condition!==a.course.condition||owned.energy!==a.course.energy)return bad;
    }
  }
  if(raw.lastReport!==null){
    const r=raw.lastReport;
    if(!record(r)||!keys(r,['runId','modelId','result','distance','impacts','ticks',
      ...(Object.hasOwn(r,'chassisIdV21')?['chassisIdV21']:[]),
      ...(Object.hasOwn(r,'route')?['route']:[])])||
      (Object.hasOwn(r,'route')&&!isMobilityRoute(r.route))||
      (r.route===BADLANDS_COASTAL_SKIFF_V1.route&&r.modelId!==BADLANDS_COASTAL_SKIFF_V1.modelId)||
      (Object.hasOwn(r,'chassisIdV21')&&(typeof r.chassisIdV21!=='string'||
         !ownedChassisV21(raw as unknown as MobilityLedger,r.modelId as string,r.chassisIdV21)))||
      !integer(r.runId,1)||r.runId>=raw.nextRunId||
      !mobilityDefinition(r.modelId)||!['passed','returned','recovered'].includes(String(r.result))||!finite(r.distance,0,300000)||!integer(r.impacts,0,72000)||!integer(r.ticks,0,72000))return bad;
  }
  return {status:'valid',state:structuredClone(raw) as unknown as MobilityLedger};
}
export function mobilityServiceQuote(state:MobilityLedger,id:string,type:'repair'|'recharge'|'care'|'upgrade',
  module?:MobilityModule,chassisIdV21?:string):number|null {
  const d=mobilityDefinition(id),v=ownedChassisV21(state,id,chassisIdV21);
  if(!d||!v||state.active)return null;
  if(type==='repair')return d.kind==='machine'&&v.condition<100?Math.max(1,Math.ceil((100-v.condition)*(1+d.tier*.25))):null;
  if(type==='recharge')return d.kind==='machine'&&v.energy<100?Math.max(1,Math.ceil((100-v.energy)*.4)):null;
  if(type==='care')return d.kind==='mount'&&(v.condition<100||v.energy<100)?Math.max(1,Math.ceil((100-v.condition)*1.2+(100-v.energy)*.2)):null;
  const m=MOBILITY_MODULES.find(o=>o.id===module);
  return d.kind==='machine'&&m&&v.upgrades[m.id]<3?m.price*(2**v.upgrades[m.id]):null;
}
export interface MobilityMaintenanceQuoteV266 {
  repairCost:number; rechargeCost:number; total:number;
}
/** A complete counter service combines the two existing prices. Zero means
 * that resource already needs no work; no discount or new ownership is implied.
 * This remains a read-only quotation, never two successive paid commands. */
export function mobilityMaintenanceQuoteV266(state:MobilityLedger,id:string,
  chassisIdV21?:string):MobilityMaintenanceQuoteV266|null {
  const repair=mobilityServiceQuote(state,id,'repair',undefined,chassisIdV21);
  const recharge=mobilityServiceQuote(state,id,'recharge',undefined,chassisIdV21);
  if(repair===null&&recharge===null)return null;
  const repairCost=repair??0,rechargeCost=recharge??0;
  return {repairCost,rechargeCost,total:repairCost+rechargeCost};
}
export function mobilityCampaignEligible(campaign:Pick<SaveGame,'prologue'>):boolean {return evaluateClanShipAccess(campaign).allowed;}

type MobilityCampaignEvidence = Partial<Pick<SaveGame,
  'missionProgress'|'trophies'|'trophyUsagesV147'|'companionResidence'|'justice'|'tribunalV147'|'homeworld'>>;
const derelictClanAccessV23=(campaign:MobilityCampaignEvidence):boolean=>
  !['exiled','bad-blood'].includes(campaign.justice?.declaration??'recognized')&&
  tribunalAccessV147(campaign.tribunalV147).city;
const SANDMAW_MISSION = 'desert-sandmaw';
export function mobilitySandSkimmerProof(campaign:MobilityCampaignEvidence, trophyId?:string):SandSkimmerReceipt|null {
  const hunt=campaign.missionProgress?.[SANDMAW_MISSION];
  if(hunt?.status!=='completed'||hunt.completions<1)return null;
  const trophy=campaign.trophies?.find(entry=>
    (trophyId===undefined||entry.id===trophyId)&&entry.missionId===SANDMAW_MISSION&&entry.definitionId==='trophy-desert-sandmaw'&&
    entry.targetKind==='beast'&&entry.partId==='skull'&&!entry.sourceEnemyId&&Number.isFinite(Date.parse(entry.claimedAt)));
  return trophy?{trophyId:trophy.id,claimedAt:trophy.claimedAt}:null;
}

function exhibitedTrophyId(campaign:MobilityCampaignEvidence, expectedId?:string):string|null {
  const assignments=campaign.trophyUsagesV147?.assignments;
  return campaign.trophies?.find(trophy=>{
    if(expectedId!==undefined&&trophy.id!==expectedId)return false;
    const entry=assignments?.[trophy.id];
    return entry?.usage==='displayed'&&entry.site==='ship';
  })?.id??null;
}

/** Read-only offer. Only a six-chapter *pledged* arc is a reward, and the
 * physical garage remains the sole place to claim it. */
export function mobilitySerpentHuntOffer(campaign:MobilityCampaignEvidence & Pick<SaveGame,'createdAt'|'profile'>,
  state:MobilityLedger|null): { eligible:boolean; reason:string; alreadyOwned:boolean } {
  const bike=state?.owned.some(item=>item.id===SERPENT_HUNT_BIKE_V1)??false;
  const fail=(reason:string)=>({eligible:false,reason,alreadyOwned:bike});
  if(!state?.circulationPermit)return fail('Le permis de conduite des Forges doit être reconnu avant une remise.');
  if(state.active||state.recoveryDebt>0)return fail('Remise l’engin et règle toute récupération avant la gratification.');
  if(state.serpentHuntRewardV1)return fail('Le don du Serpent a déjà été reconnu une fois, sans duplication.');
  if(mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex('elite'))
    return fail('Un champion du Serpent exige le rang Elite confirmé.');
  const inspected=inspectCompanionResidence(campaign.companionResidence,campaign.createdAt);
  if(inspected.status!=='valid')return fail('Registre des compagnons invalide ou non établi.');
  const arc=inspected.state?.loyalty?.find(item=>item.id==='serpent-vanguard');
  if(!arc||arc.status!=='pledged'||arc.chapterIndex!==6||
     arc.receipts.length!==6||arc.receipts[5]?.questId!==SERPENT_HUNT_QUEST_V1)
    return fail('Termine les six chasses et le serment de Sevrak : une alliance indépendante ne confère pas cette remise.');
  return {eligible:true,reason:bike
    ? 'Moto déjà possédée : le clan peut reconnaître le serment sans créer un second exemplaire.'
    : 'Sevrak peut confier une moto ordinaire de son groupe ; le Blade Fighter unique de Viper n’est pas offert.',
    alreadyOwned:bike};
}
/** Quote of a single salvaged cooling component earned after the physical
 * Forge delivery. It installs on the SAME registered bike, no new chassis,
 * no extra marks, and no automatic delivery on save load. */
export function mobilityForgeCoolingOfferV1(state:MobilityLedger|null|undefined):{eligible:boolean;reason:string;runId:number|null} {
  if(!state?.forgeDelivery)return {eligible:false,reason:'Termine la véritable livraison des Forges et reviens au comptoir.',runId:null};
  const runId=state.forgeDelivery.runId;
  if(state.forgeCoolingRewardV1)return {eligible:false,reason:'Ce composant récupéré a déjà été installé, sans duplication.',runId};
  if(state.active||state.recoveryDebt>0)return {eligible:false,reason:'Remise le véhicule et règle le remorquage avant une installation.',runId};
  if(!state.circulationPermit)return {eligible:false,reason:'Permis de circulation non confirmé.',runId};
  const bike=state.owned.find(v=>v.id===FORGE_DELIVERY_MODEL);
  if(!bike)return {eligible:false,reason:'Moto de la livraison absente du garage.',runId};
  if(bike.upgrades.cooling>=3)return {eligible:false,reason:'Refroidissement déjà au maximum : aucun niveau gratuit au-delà du plafond.',runId};
  return {eligible:true,reason:'Une pièce de refroidissement réparée après livraison est prête. Installation unique dans la moto existante.',runId};
}
/** The recovered assembly stays a proof, NOT a new vehicle or free armor.
 * Refit needs a second physical action and a precisely costed garage receipt. */
export function wreckArmorOfferV22(
  state:MobilityLedger|null|undefined,modelId:string,chassisIdV21?:string,
):{eligible:boolean;reason:string;runId:number|null;cost:number} {
  const receipt=state?.wreckSalvageV22;
  const fail=(reason:string)=>({eligible:false,reason,runId:receipt?.runId??null,cost:WRECK_SALVAGE_V22.installMarks});
  if(!receipt)return fail('Ramène physiquement le composant depuis le ravin des épaves.');
  if(receipt.installation)return fail('Le composant de l’épave a déjà été installé une seule fois.');
  if(!state||state.active||state.recoveryDebt>0)return fail('Remise la machine et règle tout remorquage avant la forge.');
  const target=ownedChassisV21(state,modelId,chassisIdV21);
  const model=mobilityDefinition(modelId);
  if(!target||model?.kind!=='machine')return fail('Choisis un véhicule personnel réellement détenu.');
  if(target.upgrades.armor>=3)return fail('Le blindage de ce châssis est déjà au maximum.');
  return {eligible:true,reason:'Assemblage récupéré au ravin : refonte unique de blindage au comptoir.',
    runId:receipt.runId,cost:WRECK_SALVAGE_V22.installMarks};
}
export function mobilityTrophyConvoyAvailable(campaign:MobilityCampaignEvidence):boolean {
  return exhibitedTrophyId(campaign)!==null;
}

type MobilityCampaign = Pick<SaveGame,'createdAt'|'profile'|'prologue'|'mobilityV1'> & MobilityCampaignEvidence & Partial<Pick<SaveGame,'spaceRoutesV159'>>;
export function mobilityTrophyHallOffer(campaign:MobilityCampaign, state=campaign.mobilityV1, expectedId?:string):
  {trophyId:string; reason:null}|{trophyId:null; reason:string} {
  const denied=(reason:string)=>({trophyId:null,reason});
  if(state?.trophyHallRefit)return denied('Les deux alcôves supplémentaires sont déjà installées.');
  if(state?.active||state?.recoveryDebt)return denied('Remise l’engin et règle la récupération avant l’agrandissement.');
  if(!state?.circulationPermit||!mobilityCampaignEligible(campaign)||
    mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex('blooded'))
    return denied('Fais reconnaître le rang Blooded et obtiens la marque de pilote aux Forges.');
  const trophyId=exhibitedTrophyId(campaign,expectedId);
  if(!trophyId)return denied('Expose d’abord un trophée préparé dans cette salle.');
  if(campaign.profile.clanMarks<TROPHY_HALL_REFIT_MARKS)return denied('Il manque des Marques pour l’agrandissement.');
  return {trophyId,reason:null};
}

export function actMobility(campaign:MobilityCampaign, command:MobilityCommand, station?:{atPersonalTrophyHall:boolean}):MobilityResult {
  const refuse=(message:string):MobilityResult=>({accepted:false,message,state:null,clanMarks:campaign.profile.clanMarks});
  if(!record(command)||command.ownerCreatedAt!==campaign.createdAt)return refuse('Le propriétaire de la campagne a changé.');
  const inspected=inspectMobilityLedger(campaign.mobilityV1,campaign.createdAt);
  if(!['absent','valid'].includes(inspected.status))return refuse('Archive de mobilité incompatible ; elle reste protégée.');
  const old=inspected.state??createMobilityLedger(campaign.createdAt);
  if(command.expectedRevision!==old.revision)return refuse('Le registre a changé. Actualise l’estimation avant de confirmer.');
  if(!mobilityCampaignEligible(campaign))return refuse('Le rite Blooded doit être reconnu avant cette activité autonome.');
  if(!integer(campaign.profile.clanMarks)||old.revision>=1e9-1)return refuse('Registre ou solde hors limites.');
  const state=structuredClone(old);let marks=campaign.profile.clanMarks;
  const pay=(cost:number)=>{if(!integer(cost)||cost>marks||state.spentMarks+cost>1e9)return false;marks-=cost;state.spentMarks+=cost;return true;};
  let message='Registre confirmé.';
  if(command.type==='authorize-derelict-v23'){
    const hall=state.trophyHallRefit;
    const validHonor=integer(campaign.profile.honor,DERELICT_RECOVERY_V23.requiredHonor);
    if(state.derelictV23||state.active||state.recoveryDebt>0||
       chassisCountV21(state,DERELICT_RECOVERY_V23.lostModelId)>=CHASSIS_LIMIT_PER_MODEL_V21||
       state.owned.length+(state.chassisV21?.entries.length??0)>=CHASSIS_TOTAL_LIMIT_V21||
       !state.circulationPermit||!hall||!validHonor||!derelictClanAccessV23(campaign)||
       mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex('blooded')||
       !state.owned.some(v=>v.id===DERELICT_RECOVERY_V23.carrierModelId)||
       !state.owned.some(v=>v.id===DERELICT_RECOVERY_V23.lostModelId))
      return refuse('Autorisation refusée : mérite de chasse, propriété du porteur, reconnaissance du clan et casier régulier requis.');
    state.derelictV23={
      version:1,siteId:DERELICT_RECOVERY_V23.siteId,
      ownerFinding:DERELICT_RECOVERY_V23.ownerFinding,
      quartermaster:DERELICT_RECOVERY_V23.quartermaster,
      proofTrophyId:hall.trophyId,honorAtClearance:campaign.profile.honor,
      clearanceRevision:state.revision+1,
    };
    message='Le maître des Forges reconnaît un transport ordinaire sans ayant droit connu. Escorte autorisée, sans trophée ni véhicule accordé.';
  }else if(command.type==='return-derelict-to-clan-v23'){
    const permit=state.derelictV23,recovered=permit?.recovered;
    if(state.active||state.recoveryDebt>0||!derelictClanAccessV23(campaign)||
       !permit||!recovered||!!permit.commissioned||!!permit.returnedToClan||
       command.runId!==recovered.runId)
      return refuse('Restitution impossible : aucune carcasse récupérée, casier suspendu ou choix déjà définitif.');
    permit.returnedToClan={runId:recovered.runId,restitutionRevision:state.revision+1};
    message='Le maître des Forges reprend cette carcasse au nom du clan. Aucun châssis, honneur ou Marques gratuits : restitution archivée.';
  }else if(command.type==='commission-derelict-v23'){
    const permit=state.derelictV23,recovered=permit?.recovered;
    if(state.active||state.recoveryDebt>0||!derelictClanAccessV23(campaign)||
       !permit||!recovered||!!permit.commissioned||!!permit.returnedToClan||
       command.runId!==recovered.runId||
       !state.circulationPermit||
       mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex('blooded'))
      return refuse('Réception impossible : carcasse non rapportée, mandat suspendu ou remise déjà faite.');
    if(state.owned.length+(state.chassisV21?.entries.length??0)+1>CHASSIS_TOTAL_LIMIT_V21||
       chassisCountV21(state,DERELICT_RECOVERY_V23.lostModelId)>=CHASSIS_LIMIT_PER_MODEL_V21)
      return refuse('Atelier complet : aucun emplacement libre pour une autre moto ordinaire.');
    if(command.expectedCost!==DERELICT_RECOVERY_V23.restorationMarks||
       !pay(DERELICT_RECOVERY_V23.restorationMarks))
      return refuse('Devis de réimmatriculation périmé ou Marques insuffisantes.');
    permit.commissioned={
      runId:recovered.runId,
      restorationMarks:DERELICT_RECOVERY_V23.restorationMarks,
      commissionRevision:state.revision+1,
      vehicle:{
        id:DERELICT_RECOVERY_V23.lostModelId,acquiredBy:'quest',
        condition:DERELICT_RECOVERY_V23.commissionedCondition,
        energy:DERELICT_RECOVERY_V23.commissionedEnergy,
        bond:0,upgrades:emptyMobilityLevels(),distance:0,
        chassisIdV21:DERELICT_RECOVERY_V23.chassisIdV21,
      },
    };
    message='Carcasse complète identifiée et réimmatriculée après paiement ; châssis gravement endommagé, à réparer et recharger avant conduite.';
  }else if(command.type==='claim-canopy-v262'){
    const offer=canopyTrainingOfferV262(campaign,state);
    if(!offer.eligible||!offer.hunt)return refuse(offer.reason);
    if(command.courseId!==CANOPY_TRAINING_V262.courseId||command.expectedCost!==CANOPY_TRAINING_V262.marks)
      return refuse('Leçon ou devis non reconnus : la remise pédagogique coûte zéro marque.');
    if(state.owned.length+(state.chassisV21?.entries.length??0)+Number(!!state.derelictV23?.commissioned)>=CHASSIS_TOTAL_LIMIT_V21)
      return refuse('Le hangar est complet ; aucun exemplaire supplémentaire ne peut être confié.');
    const reviewed=reviewCanopyTrainingV262(command.segments);
    if(!reviewed.passed)return refuse(reviewed.reason);
    const flight=reviewed.summary;
    state.owned.push({id:CANOPY_TRAINING_V262.modelId,acquiredBy:'quest',condition:flight.condition,
      energy:flight.energy,bond:0,upgrades:emptyMobilityLevels(),distance:flight.distance});
    state.canopyTrainingV262={version:262,courseId:CANOPY_TRAINING_V262.courseId,claimRevision:state.revision+1,
      hunt:offer.hunt,segments:command.segments.map(segment=>[...segment] as OpenTravelSegmentV227),summary:{...flight}};
    message='Apprentissage confirmé. Un Canopy est remis au hangar, avec son usure et sa réserve de retour ; aucune marque, aucun rang et aucun autre engin accordés.';
  }else if(command.type==='claim-training'){
    const reward=state.trainingReward;
    if(state.active||state.recoveryDebt>0)return refuse('Reviens au comptoir et règle les récupérations avant la remise.');
    if(!reward||reward.status!=='available'||command.rewardRunId!==reward.runId||!state.circulationPermit||
       mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex('blooded')||state.owned.some(v=>v.id==='scout_grav_sled'))return refuse('Remise indisponible : parcours réussi, rang Blooded et preuve actuelle requise.');
    // Transfer the inspected hull: no repair/refill, currency, rank or ship berth is granted.
    state.owned.push({id:'scout_grav_sled',acquiredBy:'quest',condition:reward.course.condition,energy:reward.course.energy,
      bond:0,upgrades:emptyMobilityLevels(),distance:reward.course.distance});
    reward.status='claimed';message='Le clan te confie ce Grav-Sled. Son usure et sa réserve restent celles du retour ; aucune place à bord n’est créée.';
  }else if(command.type==='install-wreck-armor-v22'){
    const offer=wreckArmorOfferV22(state,command.modelId,command.chassisIdV21);
    if(!offer.eligible||offer.runId!==command.runId||!state.circulationPermit)
      return refuse(offer.reason);
    const target=ownedChassisV21(state,command.modelId,command.chassisIdV21);
    const model=mobilityDefinition(command.modelId);
    if(!target||!model||mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex(model.minimumRank))
      return refuse('Le rang du châssis et sa possession doivent être confirmés.');
    if(command.expectedCost!==WRECK_SALVAGE_V22.installMarks||
       !pay(WRECK_SALVAGE_V22.installMarks))
      return refuse('Le devis de refonte a changé ou les Marques sont insuffisantes.');
    const previousLevel=target.upgrades.armor;
    target.upgrades.armor++;
    state.wreckSalvageV22!.installation={
      modelId:command.modelId,chassisIdV21:command.chassisIdV21??null,
      module:'armor',previousLevel,newLevel:previousLevel+1,
      paidMarks:WRECK_SALVAGE_V22.installMarks,installedRevision:state.revision+1,
    };
    message='Blindage de récupération reforgé pour le châssis choisi. Un seul composant, aucune réparation ni seconde coque gratuite.';
  }else if(command.type==='claim-forge-cooling'){
    const offer=mobilityForgeCoolingOfferV1(state);
    if(!offer.eligible||command.runId!==offer.runId)return refuse(offer.reason);
    const bike=state.owned.find(v=>v.id===FORGE_DELIVERY_MODEL);
    if(!bike)return refuse('Moto introuvable : aucune pièce ne peut être remise.');
    const priorLevel=bike.upgrades.cooling;
    bike.upgrades.cooling++;
    state.forgeCoolingRewardV1={runId:command.runId,modelId:FORGE_DELIVERY_MODEL,
      module:'cooling',priorLevel,newLevel:priorLevel+1};
    message='Pièce de refroidissement récupérée à la livraison : installation confirmée sur la moto existante, sans nouvel engin ni marques débitées.';
  }else if(command.type==='claim-serpent-bike'){
    if(command.questId!==SERPENT_HUNT_QUEST_V1)
      return refuse('Ce rite n’est pas la conclusion de la chasse personnelle de Sevrak.');
    const offer=mobilitySerpentHuntOffer(campaign,state);
    if(!offer.eligible)return refuse(offer.reason);
    const loyalty=inspectCompanionResidence(campaign.companionResidence,campaign.createdAt)
      .state?.loyalty?.find(entry=>entry.id==='serpent-vanguard');
    if(!loyalty?.receipts[5]?.completedAt)return refuse('Dernier résultat de chasse introuvable.');
    if(!offer.alreadyOwned)
      state.owned.push({id:SERPENT_HUNT_BIKE_V1,acquiredBy:'quest',
        condition:100,energy:100,bond:0,upgrades:emptyMobilityLevels(),distance:0});
    state.serpentHuntRewardV1={allyId:'serpent-vanguard',questId:command.questId,
      claimedAt:loyalty.receipts[5].completedAt,fulfillment:offer.alreadyOwned?'acknowledged-existing-bike':'granted-bike'};
    message=offer.alreadyOwned
      ? 'Serment du Serpent consigné. Ton engin existant reste unique, avec son usure et ses modules inchangés.'
      : 'Sevrak confie une moto de clan ordinaire. Le véhicule rejoint le garage sans pièces de Viper ni réparations gratuites.';
  }else if(command.type==='claim-sand-skimmer'){
    if(state.active||state.recoveryDebt>0||state.sandSkimmer)return refuse('Remise déjà inscrite, sortie en cours ou récupération à régler.');
    const rank=mobilityRankIndex(campaign.profile.rankId);
    if(!state.circulationPermit||rank<mobilityRankIndex('blooded'))return refuse('Marque de pilote et rang Blooded requis.');
    const proof=typeof command.trophyId==='string'&&command.trophyId.length>0?mobilitySandSkimmerProof(campaign,command.trophyId):null;
    if(!proof)return refuse('Rapporte les mandibules de la Matriarche et consigne la chasse de Serekh-9 pour recevoir le Skimmer.');
    // An older ledger may already carry the model identity. Keep its condition, modules and odometer.
    if(!state.owned.some(v=>v.id===SAND_SKIMMER_MODEL))
      state.owned.push({id:SAND_SKIMMER_MODEL,acquiredBy:'quest',condition:100,energy:100,bond:0,upgrades:emptyMobilityLevels(),distance:0});
    state.sandSkimmer=proof;
    message='Le Skimmer des dunes est inscrit. Les mandibules restent dans ta collection.';
  }else if(command.type==='refit-trophy-hall'){
    if(!station?.atPersonalTrophyHall)return refuse('Rejoins le poste de la Salle des trophées du vaisseau personnel.');
    if(typeof command.trophyId!=='string'||!command.trophyId||command.trophyId.length>300)
      return refuse('La preuve d’exposition est manquante.');
    const offer=mobilityTrophyHallOffer(campaign,state,command.trophyId);
    if(offer.trophyId===null)return refuse(offer.reason);
    if(command.expectedCost!==TROPHY_HALL_REFIT_MARKS||!pay(TROPHY_HALL_REFIT_MARKS))
      return refuse('L’estimation de la salle a changé ou le solde est insuffisant.');
    // Preserve an imported chassis until its service has been completed.
    if(!state.owned.some(v=>v.id===TROPHY_CARRIER_MODEL))
      state.owned.push({id:TROPHY_CARRIER_MODEL,acquiredBy:'quest',condition:100,energy:100,bond:0,upgrades:emptyMobilityLevels(),distance:0});
    state.trophyHallRefit={trophyId:offer.trophyId,marks:TROPHY_HALL_REFIT_MARKS};
    message='Salle agrandie. Le porteur personnel est inscrit au hangar des Forges.';
  }else if(command.type==='settle-recovery'){
    if(state.active||state.recoveryDebt===0||command.expectedCost!==state.recoveryDebt||!pay(state.recoveryDebt))return refuse('Aucun dû, estimation périmée ou marques insuffisantes.');
    state.recoveryDebt=0;message='Remorquage réglé ; le registre de sortie est de nouveau disponible.';
  }else if(command.type==='start'){
    const route=command.route;
    if(typeof command.loaned!=='boolean'||route!==undefined&&!isMobilityRoute(route))return refuse('Type de sortie invalide.');
    const model=mobilityDefinition(command.modelId);
    if(state.active||!model?.trialEnabled)return refuse('Aire occupée ou modèle non admis sur cette piste.');
    const training=route===undefined&&command.loaned&&model.id==='scout_grav_sled';
    if(!training&&(state.recoveryDebt>0||!state.circulationPermit||
      mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex(model.minimumRank)))
      return refuse('Permis, rang du modèle et récupérations réglées sont requis pour cette sortie.');
    const owned=ownedChassisV21(state,model.id,command.chassisIdV21);
    if(command.chassisIdV21!==undefined&&(command.loaned||route!==undefined||!owned))
      return refuse('Ce châssis n’est pas disponible pour ce trajet ni pour un prêt.');
    if(route==='trophy-convoy'){
      if(model.id!==TROPHY_CARRIER_MODEL)return refuse('Le convoi de trophées demande un porteur.');
      if(command.loaned&&!mobilityTrophyConvoyAvailable(campaign))
        return refuse('Expose une prise dans la Salle des trophées de ton vaisseau pour emprunter le porteur du clan.');
      if(!command.loaned&&(!owned||!state.trophyHallRefit))
        return refuse('L’agrandissement de la Salle des trophées remet le porteur personnel.');
    }else if(route===DERELICT_RECOVERY_V23.route){
      if(command.loaned||model.id!==DERELICT_RECOVERY_V23.carrierModelId||
         !owned||!state.trophyHallRefit||!state.derelictV23||
         state.derelictV23.recovered||!derelictClanAccessV23(campaign))
        return refuse('Le rapatriement est réservé au porteur personnel et à une autorisation de clan encore valable.');
      if(owned.condition<DERELICT_RECOVERY_V23.requiredCondition||
         owned.energy<DERELICT_RECOVERY_V23.requiredEnergy)
        return refuse('Répare le porteur à 70 % et recharge-le à 80 % avant le ravin.');
    }else if(!training&&(command.loaned||!owned||model.id===TROPHY_CARRIER_MODEL))
      return refuse('Modèle non possédé ou prêt incompatible.');
    if(route===WRECK_SALVAGE_V22.route&&
       (model.id!==WRECK_SALVAGE_V22.carrierModelId||command.loaned||
        !!state.wreckSalvageV22||!owned||!state.circulationPermit))
      return refuse('La récupération du ravin exige ta moto personnelle et un composant non déjà ramené.');
    if(route===WRECK_SALVAGE_V22.route && owned &&
       (owned.condition<65||owned.energy<70))
      return refuse('Prépare ta moto pour le ravin : au moins 65 % de châssis et 70 % de réserve avant l’expédition.');
    if(route==='forge-delivery'&&(model.id!==FORGE_DELIVERY_MODEL||
      !(owned?.acquiredBy==='purchase' || owned?.acquiredBy==='quest' &&
        state.serpentHuntRewardV1?.fulfillment==='granted-bike')||state.forgeDelivery))
      return refuse('Le contrat exige une moto de clan réellement acquise par achat ou récompense de Sevrak, et une livraison encore ouverte.');
    if(route===BADLANDS_COASTAL_SKIFF_V1.route){
      if(model.id!==BADLANDS_COASTAL_SKIFF_V1.modelId||command.loaned||!owned)
        return refuse('La patrouille du littoral exige ta propre moto de clan et son permis.');
      const refusal=badlandsCoastalSkiffRefusalV1(campaign);
      if(refusal)return refuse(refusal);
    }
    if((route==='dunes-crossing'||model.id===SAND_SKIMMER_MODEL)&&
      (model.id!==SAND_SKIMMER_MODEL||route!=='dunes-crossing'||!state.sandSkimmer))
      return refuse('Le Skimmer remis par le clan est requis sur la piste des dunes.');
    if(route==='forge-delivery'&&!integer(marks+FORGE_DELIVERY_MARKS))return refuse('Le solde doit accepter la gratification avant le départ.');
    if(owned&&!command.loaned&&(owned.condition<25||owned.energy<10))return refuse('Répare et recharge cet engin avant de repartir.');
    if(state.nextRunId>=1e9)return refuse('Limite du registre atteinte.');
    state.active={id:state.nextRunId++,modelId:command.modelId,loaned:command.loaned,
      course:createMobilityCourse(command.loaned?100:owned!.energy,command.loaned?100:owned!.condition),
      ...(route?{route}:{}),...(command.chassisIdV21?{chassisIdV21:command.chassisIdV21}:{})};
    message=route==='trophy-convoy'?(command.loaned?'Porteur prêté par le clan.':'Porteur personnel sorti.')+' Rapporte le coffre de 75 kg au sas.':
      route==='dunes-crossing'?'Piste des dunes ouverte. Surveille la dérive latérale et les portions rocheuses.':
      route===WRECK_SALVAGE_V22.route?'Piste du ravin ouverte. Trouve la pièce après les balises, attache la charge, reviens au sas et remise la moto.':
      route===DERELICT_RECOVERY_V23.route?'Le porteur suit la route des Anciens : charge les 150 kg, rapporte la carcasse complète et demande son inspection aux Forges.':
      route==='forge-delivery'?'Contrat ouvert. Rejoins le quai nord-ouest et rapporte la caisse au sas.':
      route===BADLANDS_COASTAL_SKIFF_V1.route?'Skiff de clan engagé sur le Littoral des Strates. Passe les balises, charge les relevés de 25 kg, puis rapporte-les au relais côtier.':
      training?'Engin d’apprentissage confié, sans propriété ni récompense de rang.':'Engin sorti sur l’aire des convois.';
  }else if(command.type==='open-travel'){
    if(state.active)return refuse('Remise au hangar requise avant de partir en traversée.');
    if(state.recoveryDebt>0)return refuse('Règle le remorquage avant une nouvelle sortie.');
    const owned=state.owned.find(v=>v.id===command.modelId);
    if(!owned||!mobilityDefinition(command.modelId))return refuse('Engin non possédé.');
    if(owned.condition<25||(owned.energy<10&&!canopyPassiveTravelV263({...command.setup,modelId:command.modelId,isMount:false})))return refuse('Répare et recharge cet engin avant de repartir.');
    if(!validTravelSetupV227(command.setup)||!validTravelSegmentsV227(command.segments,command.setup))return refuse('Relevé de traversée invalide.');
    const end=replayOpenTravelV227(command.modelId,{energy:owned.energy,condition:owned.condition},command.setup,command.segments,owned.upgrades);
    const transport=traversalTransportResourcesV238(end);
    owned.condition=Math.max(0,Math.min(100,transport.condition));owned.energy=Math.max(0,Math.min(100,transport.energy));owned.distance+=transport.distance;
    message='Traversée consignée : '+Math.round(transport.distance)+' u, état '+Math.round(owned.condition)+' %, réserve '+Math.round(owned.energy)+' %.';
  }else if(command.type==='drive'){
    if(!state.active||state.active.id!==command.runId||!Array.isArray(command.inputs)||command.inputs.length<1||command.inputs.length>60||!command.inputs.every(validMobilityInput))return refuse('Séquence de conduite invalide ou périmée.');
    const owned=ownedChassisV21(state,state.active.modelId,state.active.chassisIdV21);
    const previousDistance=state.active.course.distance;
    for(const input of command.inputs)state.active.course=stepMobilityCourse(state.active.course,input,state.active.modelId,state.active.loaned?emptyMobilityLevels():owned?.upgrades??emptyMobilityLevels(),state.active.route);
    if(!state.active.loaned&&owned){owned.condition=state.active.course.condition;owned.energy=state.active.course.energy;owned.distance+=state.active.course.distance-previousDistance;}
    message='Conduite sauvegardée.';
  }else if(command.type==='return'||command.type==='recover'){
    const active=state.active;
    if(!active||active.id!==command.runId)return refuse('Cette sortie est déjà terminée ou appartient à une autre session.');
    if(command.type==='return'&&!parkedAtDepot(active.course))return refuse('Reviens au sas du hangar et immobilise le véhicule.');
    // Recovery never grants the permit, even when a forged/misplaced stop reaches the button.
    const passed=command.type==='return'&&mobilityCoursePassed(active.course);
    if(passed&&active.loaned&&active.modelId==='scout_grav_sled'){
      state.circulationPermit=true;
      // The juvenile supervised initiation never transfers ownership. Adults confirm separately.
      if(!state.trainingReward&&mobilityRankIndex(campaign.profile.rankId)>=mobilityRankIndex('blooded'))
        state.trainingReward={version:1,runId:active.id,status:'available',course:structuredClone(active.course)};
    }
    state.lastReport={runId:active.id,modelId:active.modelId,result:command.type==='recover'?'recovered':passed?'passed':'returned',distance:active.course.distance,impacts:active.course.impacts,ticks:active.course.tick,
      ...(active.chassisIdV21?{chassisIdV21:active.chassisIdV21}:{}),
      ...(active.route?{route:active.route}:{})};
    if(command.type==='recover'&&!active.loaned){
      const fee=Math.min(120,20+Math.ceil(active.course.distance/50)+2*active.course.impacts);
      if(state.recoveryDebt+fee>1e9||state.recoveryCount>=1e9)return refuse('Limite du registre de récupération atteinte.');
      state.recoveryDebt+=fee;state.recoveryCount++;
    }
    state.active=null;
    if(passed&&active.route===DERELICT_RECOVERY_V23.route&&command.type==='return'){
      const permit=state.derelictV23;
      if(!permit||permit.recovered)return refuse('Récupération déjà inscrite ou mandat absent.');
      permit.recovered={
        runId:active.id,ticks:active.course.tick,
        distance:active.course.distance,impacts:active.course.impacts,
        finalCondition:active.course.condition,
        cargoKg:DERELICT_RECOVERY_V23.originalCargoKg,
        recoveredRevision:state.revision+1,
        ...(active.course.towV24?{towIntegrityV24:active.course.towV24.integrity}:{}),
      };
      message='Carcasse complète ramenée sous mandat de clan. Inspection et frais de réimmatriculation requis.';
    }else if(active.route===DERELICT_RECOVERY_V23.route&&command.type==='return'){
      message='Le porteur est revenu sans carcasse complète : aucun châssis ajouté.';
    }else if(passed&&active.route===WRECK_SALVAGE_V22.route&&command.type==='return'){
      // Exact native cargo and true finish/ticks are verified by the shared
      // physical course before issuing the ONE non-transferable receipt.
      state.wreckSalvageV22={
        version:1,siteId:WRECK_SALVAGE_V22.siteId,runId:active.id,
        carrierModelId:WRECK_SALVAGE_V22.carrierModelId,
        cargoKg:WRECK_SALVAGE_V22.cargoKg,ticks:active.course.tick,
        distance:active.course.distance,impacts:active.course.impacts,
        finalCondition:active.course.condition,
        recoveredRevision:state.revision+1,
      };
      message='Assemblage trouvé au ravin et réellement rapporté. La refonte du blindage attend aux Forges, sans nouveau véhicule.';
    }else if(active.route===WRECK_SALVAGE_V22.route&&command.type==='return'){
      message='Ravin parcouru sans récupération complète. Rien n’est inscrit comme butin.';
    }else if(passed&&active.route==='forge-delivery'){
      if(!integer(marks+FORGE_DELIVERY_MARKS))return refuse('Le solde a atteint sa limite. La sortie reste enregistrée.');
      state.forgeDelivery={runId:active.id,marks:FORGE_DELIVERY_MARKS};
      marks+=FORGE_DELIVERY_MARKS;
      message=`Livraison des Forges consignée. ${FORGE_DELIVERY_MARKS} marques versées au registre.`;
    }else if(active.route==='forge-delivery'&&command.type==='return'){
      message='Glisseur remisé. Livraison incomplète, contrat à reprendre au comptoir.';
    }else if(active.route==='trophy-convoy'&&command.type==='return'){
      message=active.loaned
        ? passed?'Convoi consigné. Le porteur revient au clan.':'Porteur remis au clan. Itinéraire incomplet.'
        : passed?'Convoi consigné. Ton porteur est remisé.':'Porteur personnel remisé. Itinéraire incomplet.';
    }else message=passed&&active.loaned?'Marque de pilote gravée. La remise éventuelle du Grav-Sled se confirme séparément aux Forges ; aucun rang ni honneur accordé.':command.type==='recover'?'Retour de sécurité du clan. Usure et énergie consommée conservées.':'Engin remisé ; état conservé.';
  }else{
    if(state.active)return refuse('Remise au hangar requise avant tout échange.');
    if(state.recoveryDebt>0)return refuse('Règle le remorquage avant toute nouvelle transaction d’atelier.');
    const d=mobilityDefinition(command.modelId);if(!d)return refuse('Modèle inconnu.');
    if(command.type==='buy-chassis-v21'){
      const model=paidChassisModelV21(command.modelId);
      if(!model||!state.owned.some(v=>v.id===model.id)||
         !state.circulationPermit||
         mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex(model.minimumRank))
        return refuse('Ce second châssis exige une première acquisition, un modèle vendu aux Forges, le permis et son rang.');
      if(state.owned.length+(state.chassisV21?.entries.length??0)>=CHASSIS_TOTAL_LIMIT_V21||
         chassisCountV21(state,model.id)>=CHASSIS_LIMIT_PER_MODEL_V21)
        return refuse('Les emplacements de garage ou le plafond de ce modèle sont atteints.');
      if(command.expectedCost!==model.purchasePrice||!pay(model.purchasePrice!))
        return refuse('Devis de châssis périmé ou Marques insuffisantes.');
      const garage:ChassisGarageV21=state.chassisV21??{version:1,nextSerial:1,entries:[]};
      const serial=garage.nextSerial;
      garage.entries.push({id:model.id,acquiredBy:'purchase',condition:100,energy:100,
        bond:0,upgrades:emptyMobilityLevels(),distance:0,
        chassisIdV21:chassisSerialIdV21(serial),
        purchaseCostV21:model.purchasePrice!,purchaseRevisionV21:state.revision+1});
      garage.nextSerial++;
      state.chassisV21=garage;
      message='Nouveau châssis acheté et immatriculé ; la moto historique et tous ses modules restent intacts.';
    }else if(command.type==='buy'){
      if(!d.shopEnabled||d.acquisitionMode!=='purchase'||d.purchasePrice===null)return refuse('Ce modèle relève d’une quête, d’un service ou d’une faction ; il n’est pas vendu ici.');
      if(!state.circulationPermit||mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex(d.minimumRank))return refuse('Permis et rang Blooded requis pour cette commande.');
      if(state.owned.some(v=>v.id===d.id))return refuse('Ce modèle est déjà inscrit au registre.');
      if(command.expectedCost!==d.purchasePrice||!pay(d.purchasePrice))return refuse('Estimation périmée ou marques insuffisantes.');
      state.owned.push({id:d.id,acquiredBy:'purchase',condition:100,energy:100,bond:0,upgrades:emptyMobilityLevels(),distance:0});
      message='Glisseur inscrit au hangar des Forges. Aucun embarquement orbital automatique.';
    }else{
      const vehicle=ownedChassisV21(state,d.id,command.chassisIdV21);
      if(!vehicle)return refuse('Châssis non possédé : aucune transaction de garage autorisée.');
      if(command.type==='paint'){
        // Paint is a real paid garage service; its only owner is the existing
        // physical row. Never issue a model, mark, repair or gameplay stat.
        if(d.kind!=='machine'||!state.circulationPermit||
           mobilityRankIndex(campaign.profile.rankId)<mobilityRankIndex(d.minimumRank))
          return refuse('La peinture demande un véhicule possédé, un permis et le rang de cet engin.');
        const paint=normalizeVehicleLiveryV20(command.paint);
        if(!paint)return refuse('Livrée non valide : trois couleurs hexadécimales ou origine sont requises.');
        if(vehicleLiveryMatchesV20(paint,vehicleLiveryForV20(vehicle)))
          return refuse('Cette livrée est déjà appliquée : aucun débit.');
        if(command.expectedCost!==VEHICLE_LIVERY_COST_V20||!pay(VEHICLE_LIVERY_COST_V20))
          return refuse('Devis de peinture périmé ou Marques insuffisantes.');
        if(vehicleLiveryMatchesV20(paint,DEFAULT_VEHICLE_LIVERY_V20))delete vehicle.liveryV20;
        else vehicle.liveryV20=paint;
        message='Livrée appliquée au véhicule réellement possédé. Les modules, dégâts et performances sont conservés.';
      }else if(command.type==='maintenance-v266'){
        const quote=mobilityMaintenanceQuoteV266(state,d.id,command.chassisIdV21);
        if(!quote||command.expectedCost!==quote.total||
           command.expectedRepairCost!==quote.repairCost||
           command.expectedRechargeCost!==quote.rechargeCost||!pay(quote.total))
          return refuse('Remise en état non applicable, devis périmé ou marques insuffisantes.');
        // The native reducer commits one complete ledger with one debit and
        // revision. Repairs, recharge and their fee can never be split on save.
        if(quote.repairCost>0){vehicle.condition=100;state.repairCount++;}
        if(quote.rechargeCost>0)vehicle.energy=100;
        message='Remise en état complète confirmée : châssis réparé et réserve rechargée. Un seul paiement enregistré.';
      }else{
      const upgradeModule=command.type==='upgrade'?command.module:undefined;
      const cost=mobilityServiceQuote(state,d.id,command.type,upgradeModule,command.chassisIdV21);
      if(cost===null||cost!==command.expectedCost||!pay(cost))return refuse('Intervention non applicable, devis périmé ou marques insuffisantes.');
      if(command.type==='upgrade'){vehicle.upgrades[command.module]++;message='Module installé. Masse, consommation et performances recalculées.';}
      if(command.type==='repair'){vehicle.condition=100;state.repairCount++;message='Réparation confirmée ; la recharge reste une opération distincte.';}
      if(command.type==='recharge'){vehicle.energy=100;message='Noyau rechargé ; les dommages sont inchangés.';}
      if(command.type==='care'){vehicle.condition=100;vehicle.energy=100;message='Soins et repos confirmés ; aucun lien BOND gratuit.';}
      }
    }
  }
  state.revision++;
  if(inspectMobilityLedger(state,campaign.createdAt).status!=='valid')return refuse('Résultat incompatible ; aucune transaction appliquée.');
  return {accepted:true,message,state,clanMarks:marks};
}
