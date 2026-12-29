import {
  actGarage,createMobilityLedger,inspectGarage,mobilitySandSkimmerProof,FORGE_DELIVERY_MODEL as BIKE,
  FORGE_DELIVERY_MARKS,TROPHY_HALL_REFIT_MARKS,
  type MobilityOrder,type MobilityLedger,type OwnedMobility,type MobilityRun,
} from '../systems/mobility/garageLedger';
import {
  COURSE_MAX_TICKS,courseCollision,mobilityCourseLayout,mobilityCoursePassed,validMobilityCourse,createMobilityCourse,
  type MobilityCourseState,
} from '../systems/mobility/course';
import {
  mobilityDefinition,MOBILITY_MODULES,TROPHY_CARRIER_MODEL as CARRIER,SAND_SKIMMER_MODEL as SKIMMER,
  type MobilityRank,
} from '../systems/mobility/catalogue';
import {VEHICLE_LIVERY_COST_V20} from '../systems/mobility/vehicleLiveryV20';
import {ownedChassisV21} from '../systems/mobility/chassisV21';
import type {SpeeState} from './simulation';
import type {Travels} from './regionalTravels';
import {padAt,apron} from './convoyPad';
import type {XZ} from './regionalLand';
import type {ExoTake} from './exoTrophies';

export const SLED='scout_grav_sled';
export {BIKE,CARRIER,SKIMMER};
export type Motorist={rankId:MobilityRank;exile:boolean;honor:number;hunterName:string;display?:ExoTake};
export type MotorPool={
  version:1;ledger:MobilityLedger;
  /** Paint, fuel, service and recovery are consumed. Permanent purchases
   * can be recomputed from the collection and signed awards alone. */
  serviceMarks:number;
  /** A reservation is one run at tick zero. It has not left the depot. */
  waiting?:true;guide?:'out'|'back';
  /** A permit won before Blooded must not manufacture a training gift. */
  initiation?:MobilityCourseState;
};
export type Delivery=Extract<MobilityOrder,{type:'start'}>;
export type ShopCommand=Exclude<MobilityOrder,{type:'drive'|'return'|'recover'|'open-travel'|'refit-trophy-hall'|
  'claim-canopy-v262'|'claim-serpent-bike'}>;
export function mountedRun(b?:Travels){
  return b?.motors&&!b.motors.waiting?b.motors.ledger.active??undefined:undefined;
}
export function netGarage(q:MotorPool){
  return (q.ledger.forgeDelivery?FORGE_DELIVERY_MARKS:0)-q.ledger.spentMarks;
}
export function runOwner(book:MobilityLedger,a:MobilityRun){
  return a.loaned?null:ownedChassisV21(book,a.modelId,a.chassisIdV21);
}
/** Lower bound independent of steering. Each touched gate can shorten
 * the broken line by at most twice its radius, once per adjacent leg. */
export function shortestRun(n:number,end:{x:number;y:number},route?:MobilityRun['route']){
  const {checkpoints,depot}=mobilityCourseLayout(route);
  let length=0,x:number=depot.x,y:number=depot.y;
  for(let i=0;i<n;i++){
    const g=checkpoints[i];
    length+=Math.hypot(x-g.x,y-g.y)-(i===0?55:110);x=g.x;y=g.y;
  }
  return length+Math.max(0,Math.hypot(x-end.x,y-end.y)-(n?55:0));
}
function plausible(p:MobilityCourseState,route?:MobilityRun['route']){
  // No legitimate 60 Hz input covers four course units between ticks.
  // An import cannot carry a machine through the depot wall.
  const radial=Math.hypot(p.x-140,p.y-490);
  return p.distance<=4*p.tick+.001&&radial<=p.distance+.001&&!courseCollision(p.x,p.y,route)&&
    shortestRun(p.checkpoint,p,route)<=p.distance+.001&&p.impacts<=Math.ceil(p.tick/42)&&
    (!p.cargoDelivered||p.checkpoint>=(route?3:2))&&p.npcTicks.every(n=>n<=p.tick)&&
    (p.tick<COURSE_MAX_TICKS||p.speed===0)&&
    (route!=='derelict-haul'||!!p.towV24===!!(p.cargoDelivered||p.cargoKg));
}
export function accountedMarks(l:MobilityLedger){
  const built=l.derelictV23?.commissioned,fit=l.wreckSalvageV22?.installation;
  let spent=(l.trophyHallRefit?TROPHY_HALL_REFIT_MARKS:0)+(built?.restorationMarks??0)+(fit?.paidMarks??0);
  let painted=0;
  const modules=(o:OwnedMobility,chassis:string|null)=>{
    if(o.liveryV20)painted++;
    for(const {id,price} of MOBILITY_MODULES){
      spent+=price*(2**o.upgrades[id]-1);
      // The gifted exchanger and the refitted plate each replace one
      // precise step. The other chassis of this model pay full price.
      if(id==='cooling'&&o.id===BIKE&&chassis===null&&l.forgeCoolingRewardV1)
        spent-=price*2**l.forgeCoolingRewardV1.priorLevel;
      if(id==='armor'&&fit?.modelId===o.id&&fit.chassisIdV21===chassis)
        spent-=price*2**fit.previousLevel;
    }
  };
  for(const o of l.owned){
    if(o.acquiredBy==='purchase')spent+=mobilityDefinition(o.id)!.purchasePrice!;
    modules(o,null);
  }
  for(const o of l.chassisV21?.entries??[]){
    spent+=o.purchaseCostV21;modules(o,o.chassisIdV21);
  }
  if(built)modules(built.vehicle,built.vehicle.chassisIdV21);
  return {spent,minimum:painted*VEHICLE_LIVERY_COST_V20+l.repairCount};
}
export function validMotors(s:SpeeState,b:Travels,p?:XZ){
  const q=b.motors;
  if(q===undefined)return true;
  if(!q||q.version!==1||Object.keys(q).some(k=>!['version','ledger','serviceMarks','guide','waiting','initiation'].includes(k))||
    q.guide!==undefined&&q.guide!=='out'&&q.guide!=='back'||q.waiting!==undefined&&q.waiting!==true)return false;
  const l=q.ledger;
  if(!l||typeof l.ownerCreatedAt!=='string'||!Number.isFinite(Date.parse(l.ownerCreatedAt))||
    new Date(l.ownerCreatedAt).toISOString()!==l.ownerCreatedAt||
    !Object.hasOwn(l,'trainingReward')||!Object.hasOwn(l,'recoveryDebt')||!Object.hasOwn(l,'recoveryCount')||
    inspectGarage(l,l.ownerCreatedAt).status!=='valid')return false;
  const a=l.active,earned=l.trainingReward?.course;
  if(q.initiation!==undefined&&(earned||!validMobilityCourse(q.initiation)||!mobilityCoursePassed(q.initiation)||
    !plausible(q.initiation)))return false;
  if(l.circulationPermit!==!!(earned||q.initiation)||earned&&!plausible(earned)||
    l.serpentHuntRewardV1||l.canopyTrainingV262)return false;
  if(l.sandSkimmer){
    const proof=mobilitySandSkimmerProof(mandibles(b),l.sandSkimmer.trophyId);
    if(!proof||proof.claimedAt!==l.sandSkimmer.claimedAt)return false;
  }
  const last=l.lastReport;
  if((last?.runId??0)!==l.nextRunId-(a?2:1)||last&&(
    last.distance>4*last.ticks+.001||last.impacts>Math.ceil(last.ticks/42)||
    last.result==='passed'&&(last.ticks<600||last.distance+50.001<shortestRun(3,{x:140,y:490},last.route))
  ))return false;
  if(l.nextRunId>l.revision+1||!!l.trophyHallRefit!==l.owned.some(o=>o.id===CARRIER)||
    !!l.sandSkimmer!==l.owned.some(o=>o.id===SKIMMER&&o.acquiredBy==='quest')||
    l.owned.some(o=>o.id===SKIMMER?o.acquiredBy!=='quest':![BIKE,CARRIER,SLED].includes(o.id)))return false;
  const {spent,minimum}=accountedMarks(l);
  if(!Number.isSafeInteger(q.serviceMarks)||q.serviceMarks<minimum||l.spentMarks!==spent+q.serviceMarks||
    l.owned.length&&!l.circulationPermit||l.repairCount>l.revision||l.recoveryCount>=l.nextRunId||
    l.recoveryDebt>120||l.recoveryDebt>0&&(!l.recoveryCount||l.recoveryDebt<20))return false;
  if(q.guide&&(b.mark||b.contractPin||s.civic?.way))return false;
  if(!a)return !q.waiting&&q.guide!=='out';
  if(l.revision+COURSE_MAX_TICKS-a.course.tick>=1e9-1||l.revision<a.course.tick+a.id||
    a.route==='badlands-coast'||!plausible(a.course,a.route)||a.id!==l.nextRunId-1||
    q.guide==='back'||!l.circulationPermit&&(!a.loaned||a.modelId!==SLED))return false;
  if(q.waiting){
    const owner=runOwner(l,a),start=createMobilityCourse(owner?.energy,owner?.condition);
    // Compare every scalar even after an import with reordered JSON keys.
    return Object.entries(start).every(([k,v])=>k==='npcTicks'?a.course.npcTicks.every(t=>t===0):
      a.course[k as keyof MobilityCourseState]===v);
  }
  if(!p||s.phase!=='space'||s.racing?.run||q.guide||s.civic?.inside||b.speeder?.mounted||b.inside||
    s.survivor?.mask.unit?.operation||!s.space?.exo?.ship)return false;
  const loc=padAt(a.course);
  return (p.x-loc.x)**2+(p.z-loc.z)**2<1e-8&&apron(p.x,p.z)<0;
}
const dateAt=(jd:number)=>new Date((jd-2440587.5)*86400000).toISOString();
/** The first set stays on the wall across replays, even when a later
 * hunt improves the score. Only a completed orbital return is evidence. */
function mandibles(b?:Travels){
  const hunts=b?.trails?.log.filter(t=>t.mission==='desert-sandmaw'),q=hunts?.[0];
  if(!q||!hunts||q.claim===null||q.aboard===null)return {};
  const claimedAt=dateAt(q.date);
  return {
    missionProgress:{'desert-sandmaw':{status:'completed' as const,completions:hunts.length}},
    trophies:[{id:'spee-desert-sandmaw-'+q.serial,claimedAt,missionId:q.mission,
      definitionId:'trophy-desert-sandmaw',targetKind:'beast' as const,partId:'skull' as const}],
  };
}
export const skimmerProof=(b?:Travels)=>mobilitySandSkimmerProof(mandibles(b));
function displayed(t?:ExoTake){
  if(!t||t.hungJd===null||t.takenJd===null||t.value<=0)return {};
  const claimedAt=dateAt(t.takenJd),since=dateAt(t.hungJd);
  return {
    trophies:[{id:t.id,claimedAt}],
    trophyUsagesV147:{version:1 as const,assignments:{[t.id]:{usage:'displayed' as const,site:'ship' as const,since}},studies:{},exchanges:[]},
  };
}
/** A single campaign reducer prices the desk and debits the same register.
 * Only actual exhibited trophies are projected, with no synthetic hunt ID. */
export function resolveMotor(s:SpeeState,q:MotorPool|undefined,marks:number,pilot:Motorist,order:MobilityOrder){
  const prior=q?.ledger??createMobilityLedger(new Date().toISOString());
  if(order.type==='start'&&prior.revision+COURSE_MAX_TICKS>=1e9-2)
    return {message:'Limite du registre des convois atteinte.'};
  const profile={hunterName:pilot.hunterName,rankId:pilot.rankId,honor:pilot.honor,clanMarks:marks,playTimeSeconds:s.time};
  const ship=order.type==='refit-trophy-hall';
  const evidence=order.type==='claim-sand-skimmer'?mandibles(s.provinces):displayed(pilot.display);
  const result=actGarage({createdAt:prior.ownerCreatedAt,profile,mobilityV1:prior,prologue:null,...evidence},
    {...order,ownerCreatedAt:prior.ownerCreatedAt,expectedRevision:prior.revision},{atPersonalTrophyHall:ship});
  if(!result.accepted||!result.state)return {message:result.message};
  const consumed=['paint','repair','recharge','maintenance-v266','settle-recovery'].includes(order.type);
  const serviceMarks=(q?.serviceMarks??0)+(consumed?result.state.spentMarks-prior.spentMarks:0);
  if(accountedMarks(result.state).spent+serviceMarks!==result.state.spentMarks)
    return {message:'La facture ne correspond pas au registre des machines.'};
  const next:MotorPool={version:1,ledger:result.state,serviceMarks};
  if(result.state.circulationPermit&&!result.state.trainingReward){
    const proof=q?.initiation??prior.active?.course;
    if(!proof||!mobilityCoursePassed(proof))return {message:'La feuille de départ ne confirme pas le permis.'};
    next.initiation=proof;
  }
  if(order.type==='start'){next.waiting=true;next.guide='out';}
  if((order.type==='return'||order.type==='recover')&&!q?.waiting)next.guide='back';
  if(marks+netGarage(next)-(q?netGarage(q):0)!==result.clanMarks)return {message:'Le débit ne correspond pas au solde du clan.'};
  return {next,message:result.message};
}
