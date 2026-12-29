import {kitPrice,validKit,type FlayingKit} from './flayingKit';
import {validTrails} from './trailChecks';
import {trailTotals} from './trailRewards';
import {
  createHomeworldRegionV68,normalizeHomeworldRegionV68,homeworldRegionInteractionV68,
  stepHomeworldRegionV68,regionInteractionDialogueV68,acknowledgeHomeworldRegionEventV68,
  normalizeRegionFieldEventV68,isHomeworldRegionWalkableV68,
  type HomeworldRegionStateV68 as Run,type RegionFieldActionV68 as Field,
} from '../systems/homeworldRegionsV68';
import {
  HOMEWORLD_ALL_CONTRACTS_V69,bindContractsVillageRunV68,recordContractsFieldEventV68,
  normalizeHomeworldContractsV68,isHomeworldContractsV68,contractMarksV68,type HomeworldContractsV68,
} from '../systems/homeworldContractsV68';
import {mountedRun,netGarage,resolveMotor,validMotors,type MotorPool} from './motorLedger';
import {MARSH,checkMachine,leaveMachine} from './marshPassage';
import type {HunterSpeeder} from '../systems/hunterSpeeder';
import {byStation} from './regionalStations';
import {archiveSurvey,validSurvey,type Survey} from './regionalSurvey';
import {visitRoster,updateEnvoy,validVisitors,type Envoy} from './regionalVisitors';
import {emptyPathObjectsV158,normalizePathObjectsV158,MATERIAL_PRICE_V158,sceneMaterialNeedsV158,type PathObjectsV158} from '../systems/pathObjectsV158';
import {HOMEWORLD_ACTOR} from '../systems/homeworldCity';
import {
  emptyResidenceV149,normalizeResidenceV149,recordResidenceFieldEventV149,
  RESIDENCE_SLOT_IDS_V149,RESIDENCE_SLOTS_V149,CM07_LAMP_ID_V149,TRAVEL_CONTAINER_ID_V149,
  houseMissionActionsV149,houseV149,type ResidenceStateV149,
} from '../systems/residenceV149';
import {
  emptyResidenceLifeV150,normalizeResidenceLifeV150,settleResidenceLifeV150,
  type ResidenceLifeV150,
} from '../systems/residenceLifeV150';
import {emptyResidenceScenesV154,normalizeResidenceScenesV154,type ResidenceScenesV154} from '../systems/residenceScenesV154';
import {U,towns,byRegion,onEstate,nearRoads,outerM,type RegionId,type XZ,type Town} from './regionalLand';
import {countryOf} from './exoReserve';
import {HOME,HOME_ID} from './exoHome';
import {surfaceFrame} from './exoTerrain';
import {walkPlan,civicRecord,type Chamber} from './civicWalk';
import type {SpeeState,Controls} from './simulation';
import type {VillageScene} from './VillageView';
import type {SpaceLog} from './space';

export type Journey={serial:number;run:Run};
export type LocalRoom={id:RegionId;yaw:number;pitch:number};
export type Destination={region:RegionId;goal:string};
export type Travels={
  trails?:import('./trailState').TrailBook;
  version:1;
  trips:Partial<Record<RegionId,Journey>>;
  routes:Partial<Record<RegionId,number>>;
  house:ResidenceStateV149;life:ResidenceLifeV150;scenes:ResidenceScenesV154;
  motors?:MotorPool;
  tool?:FlayingKit;
  contracts?:HomeworldContractsV68;contractPin?:string;
  inside?:LocalRoom;speeder?:HunterSpeeder;survey?:Survey;mark?:Destination;envoy?:Envoy;stock?:PathObjectsV158;
};
export function blankTravel():Travels{
  return {version:1,trips:{},routes:{},house:emptyResidenceV149(),life:emptyResidenceLifeV150(),scenes:emptyResidenceScenesV154()};
}
export const travelBook=(s:SpeeState)=>s.provinces??=blankTravel();
export const offers=new Map(HOMEWORLD_ALL_CONTRACTS_V69.map(d=>[d.id,d]));
const serialKey=(id:RegionId,n:number)=>'spee:'+id+':'+n;
export const guided=(r:Run)=>r.greeted.includes('guide');
export const reports=(b:Travels|undefined,id:RegionId)=>{
  const t=b?.trips[id];return t?t.serial-1+Number(t.run.reported):0;
};
export const allowedIn=(b:Travels|undefined,id:RegionId)=>id!=='forbidden-reserve'||reports(b,'glass-desert')>0;
const allowed=(o:object,keys:string[])=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));

/** Camera and map use the same local chart as the boots. */
export function homeGround(log?:SpaceLog){
  const e=log?.exo;
  if(!e||!e.onFoot||e.phase!=='foot'||e.underground||e.body!==HOME.body||log?.interstellar?.systemId!==HOME_ID)return;
  const k=countryOf(HOME.body)!,at=surfaceFrame(e).up;
  const p=k.local(at.x*k.radius,at.y*k.radius,at.z*k.radius);
  if(p.far<=outerM+90)return {...p,heading:e.heading};
}
export function localJourney(s:SpeeState){
  const p=s.phase==='space'&&homeGround(s.space);
  if(!p||s.civic?.inside)return;
  const t=onEstate(p.x,p.z);if(!t||!allowedIn(s.provinces,t.id))return;
  const trip=s.provinces?.trips[t.id];
  const walk=t.village(p.x,p.z);
  return {p,t,trip,walk};
}
type Local=NonNullable<ReturnType<typeof localJourney>>;
export function guestList(b:Travels,r:Run){
  return visitRoster(b,r);
}
export function visiting(s:SpeeState){
  const b=s.provinces;
  if(!b||!(b.life.visits.length||b.envoy)||b.inside)return;
  const r=localJourney(s)?.trip?.run;
  if(r)return guestList(b,r);
}
export function villageScene(s:SpeeState,speaker?:string):VillageScene|undefined{
  const c=localJourney(s),b=s.provinces;
  if(!c||!c.trip||!b)return;
  return {region:c.t.id,run:c.trip.run,guests:guestList(b,c.trip.run),speaker};
}
const onGround=(c:Local)=>isHomeworldRegionWalkableV68(c.t.id,'village',c.walk);
function sync(c:Local,r:Run){
  // A camera, a UI click or a jump to another world cannot earn a stride.
  // Never count the distance between loading sites as walking.
  const a=r.actor;
  return {...r,actor:{...a,x:c.walk.x,y:c.walk.y,vx:0,vy:0}};
}
function runFor(t:Town,n=1,old?:Run){
  const r=createHomeworldRegionV68(t.id,serialKey(t.id,n),true,undefined,old?.speeder);
  // A village update must never clone the vehicle left on the road.
  if(t.id===MARSH&&!old?.speeder){delete r.speeder;delete r.speederStartDistance;}
  return r;
}
export function validDestination(q:Destination){
  if(!allowed(q,['region','goal']))return false;
  const t=byRegion.get(q.region);
  return !!t&&(q.region===MARSH&&q.goal==='speeder'||byStation.get(q.goal)?.site.region===q.region||['gate','place','trail','field','return'].includes(q.goal)||
    t.r.buildings.some(d=>d.id===q.goal)||t.r.residents.some(n=>n.id===q.goal));
}

/** The campaign normalisers can repair old incomplete records. A SPEE
 * file is either complete or rejected. Never validate the repaired copy
 * and then continue playing the damaged original. Ignore JSON key order. */
function unchanged(x:unknown,y:unknown):boolean{
  if(x===y)return true;
  if(!x||!y||typeof x!=='object'||typeof y!=='object'||Array.isArray(x)!==Array.isArray(y))return false;
  const keys=Object.keys(x);
  return keys.length===Object.keys(y).length&&keys.every(k=>Object.hasOwn(y,k)&&
    unchanged((x as Record<string,unknown>)[k],(y as Record<string,unknown>)[k]));
}
export function validTravels(s:SpeeState,b:Travels){
  if(!allowed(b,['version','trips','routes','house','life','scenes','inside','mark','envoy','stock','survey','speeder','contracts','contractPin','motors','trails','tool'])||b.version!==1||
    !allowed(b.trips,towns.map(t=>t.id))||!allowed(b.routes,towns.map(t=>t.id))||
    !b.house||!unchanged(b.house,normalizeResidenceV149(b.house))||
    !b.life||!unchanged(b.life,normalizeResidenceLifeV150(b.life))||
    !b.scenes||!unchanged(b.scenes,normalizeResidenceScenesV154(b.scenes))||
    b.survey!==undefined&&!validSurvey(b.survey)||b.mark!==undefined&&!validDestination(b.mark))return false;
  if(b.tool!==undefined&&!validKit(s,b.tool,unchanged))return false;
  if(b.trails!==undefined&&!validTrails(s,b.trails))return false;
  const mounted=b.speeder?.mounted;
  if(mounted&&(s.phase!=='space'||s.civic?.inside||b.inside||s.racing?.run||s.survivor?.mask.unit?.operation)||
    !checkMachine(b,mounted?homeGround(s.space):undefined))return false;
  let indoor:Run|undefined;
  for(const t of towns){
    const road=b.routes[t.id];
    if(road!==undefined&&(!Number.isInteger(road)||road<1||road>t.route.length))return false;
    const trip=b.trips[t.id];
    if(trip===undefined)continue;
    if(!allowed(trip,['serial','run'])||!Number.isSafeInteger(trip.serial)||trip.serial<1||trip.serial>1e8)return false;
    const r=normalizeHomeworldRegionV68(trip.run);
    if(!r||r.status!=='walking'||r.zone==='passage'||r.regionId!==t.id||r.runId!==serialKey(t.id,trip.serial)||
      r.pendingFieldEvent||r.direction!=='outbound'||r.reported!==r.eventReceipts.includes('report')||
      r.speeder?.mounted||r.walked>r.tick*HOMEWORLD_ACTOR.walkSpeed/60+.1)return false;
    if(r.zone==='interior'){
      if(indoor)return false;
      indoor=r;
    }
  }
  if((b.trips['forbidden-reserve']||b.mark?.region==='forbidden-reserve')&&!allowedIn(b,'forbidden-reserve'))return false;
  if(b.survey&&!allowedIn(b,'forbidden-reserve')&&[...b.survey.filed,...b.survey.current].some(k=>
    byStation.get(k)?.site.region==='forbidden-reserve'))return false;
  if(!validMotors(s,b,b.motors?homeGround(s.space):undefined)||!validCommissions(s,b)||!validHouse(b)||!validVisitors(b)||!validStock(b))return false;
  if(!indoor)return b.inside===undefined;
  const q=b.inside,at=localJourney(s);
  if(!q||!allowed(q,['id','yaw','pitch'])||q.id!==indoor.regionId||!Number.isFinite(q.yaw)||!Number.isFinite(q.pitch)||
     Math.abs(q.yaw)>Math.PI||Math.abs(q.pitch)>1.24||!at||at.t.id!==q.id||!onGround(at))return false;
  // Validate the actual exterior threshold as well as the interior floor.
  const door=homeworldRegionInteractionV68({...sync(at,indoor),zone:'village',buildingId:null});
  return door?.kind==='door'&&door.id===indoor.buildingId;
}
/** An original belongs to a single register. A gift or a key can only
 * be as old as the mission that yielded it, even after the active run
 * has been replaced and the short list of receipts has rolled over. */
function validHouse(b:Travels){
  const h=b.house;
  const names=new Set<string>();
  if(h.missions['HOME-CM07']?.status==='completed')names.add(CM07_LAMP_ID_V149);
  if(h.activeResidenceId)names.add(TRAVEL_CONTAINER_ID_V149);
  const used=new Set<string>();
  for(const item of h.objects){
    if(!names.delete(item.id))return false;
    const loc=item.location;
    if(loc.kind==='carried')continue;
    const spot=loc.kind==='room'?loc:loc.returnTo;
    if(!RESIDENCE_SLOT_IDS_V149.includes(spot.slotId)||!h.rights.includes(spot.houseId))return false;
    if(loc.kind!=='room'||RESIDENCE_SLOTS_V149[spot.slotId].capacity!==1)continue;
    const key=spot.houseId+'/'+spot.slotId;
    if(used.has(key))return false;
    used.add(key);
  }
  if(names.size)return false;
  for(const [id,q] of Object.entries(h.missions)){
    const home=houseV149(id)!,t=b.trips[home.regionId as RegionId];
    if(!t||h.rights.includes(id)!==(q.choice!==null))return false;
    if(q.status==='completed'&&!houseMissionActionsV149(home).every(a=>q.done.includes(a)))return false;
    if(q.runId===null){
      if(q.done.length)return false;
      continue;
    }
    const n=Number(q.runId.split(':').at(-1));
    if(!Number.isSafeInteger(n)||n<1||n>t.serial||q.runId!==serialKey(t.run.regionId,n))return false;
    if(n===t.serial&&!q.done.every(a=>t.run.eventReceipts.includes(a)))return false;
  }
  return true;
}
/** Only a new departure can bind a contract. Reopening a saved visit or
 * accepting a request in the middle of an old patrol must not backdate it. */
function depart(b:Travels,r:Run){
  if(!b.contracts)return;
  const change=bindContractsVillageRunV68(b.contracts,r.regionId,r.runId);
  if(change.changed)b.contracts=change.state;
}
export function contractLeg(b:Travels|undefined,id=b?.contractPin){
  if(!id)return;
  const entry=b?.contracts?.entries.find(v=>v.id===id&&v.status==='active');
  const definition=entry&&offers.get(id);
  if(!entry||!definition)return;
  const i=entry.stages.findIndex(v=>v.reportTick===null),step=entry.stages[i];
  if(!step)return {definition};
  const locked=!allowedIn(b,step.regionId);
  return {definition,step,action:definition.objectives[i].action,locked,
    target:{region:locked?'glass-desert' as const:step.regionId,goal:'trail'}};
}
export function followContract(s:SpeeState,id:string){
  const b=s.provinces,leg=contractLeg(b,id);
  if(!b||!leg)return false;
  if(b.motors)delete b.motors.guide;
  if(leg.target){
    b.mark=leg.target;b.contractPin=id;
    if(s.civic)delete s.civic.way;
  }else{
    delete b.mark;delete b.contractPin;
    civicRecord(s).way=leg.definition.buildingId;
  }
  return true;
}
function validCommissions(s:SpeeState,b:Travels){
  if(b.contractPin!==undefined){
    if(typeof b.contractPin!=='string'||s.civic?.way||!b.mark)return false;
    const dest=isHomeworldContractsV68(b.contracts)&&contractLeg(b)?.target;
    if(!dest||!unchanged(b.mark,dest))return false;
  }
  const q=b.contracts;
  if(q===undefined)return true;
  if(!isHomeworldContractsV68(q)||!unchanged(q,normalizeHomeworldContractsV68(q)))return false;
  for(const entry of q.entries)for(const stage of entry.stages){
    if(!stage.runId)continue;
    const trip=b.trips[stage.regionId],n=Number(stage.runId.split(':').at(-1));
    if(!trip||!Number.isSafeInteger(n)||n<1||n>trip.serial||stage.runId!==serialKey(stage.regionId,n))return false;
    if(n<trip.serial){
      if(entry.status==='active'&&stage.reportTick===null)return false;
      continue;
    }
    const r=trip.run,p=stage.proof;
    if(p&&(!r.eventReceipts.includes(p.action)||p.tick>r.tick||p.walked>r.walked))return false;
    if(stage.reportTick!==null&&(!r.reported||stage.reportTick>r.tick))return false;
  }
  return true;
}
/** The amount available is derived, never saved separately. A verified
 * patrol finances one purchase at a local V158 atelier, even if the
 * player goes back to the same guide several times. */
export function clanMarks(b:Travels){
  const issued=towns.reduce((n,t)=>n+reports(b,t.id),0);
  const items=Object.values(b.stock?.materials??{}).reduce((a,b)=>a+b,0);
  let spent=0;
  for(const [id,q] of Object.entries(b.scenes.scenes))if(q.choice!==null)
    spent+=sceneMaterialNeedsV158(id,q.choice).reduce((n,item)=>n+item.quantity,0);
  return trailTotals(b.trails).marks+MATERIAL_PRICE_V158*(issued-items-spent)+(b.contracts?contractMarksV68(b.contracts):0)+(b.motors?netGarage(b.motors):0)-kitPrice(b.tool);
}
function validStock(b:Travels){
  const p=b.stock===undefined?emptyPathObjectsV158():b.stock;
  if(!p||!unchanged(p,normalizePathObjectsV158(p))||Object.keys(p.originals).length||Object.keys(p.missions).length)return false;
  const receipts=Object.entries(b.scenes.scenes).filter(([id,a])=>a.choice!==null&&sceneMaterialNeedsV158(id,a.choice).length);
  return p.receipts.length===receipts.length&&receipts.every(([id])=>p.receipts.includes(id+':materials'))&&clanMarks(b)>=0;
}
function record(b:Travels,next:Run){
  const event=next.pendingFieldEvent;
  if(!event)return next;
  const guide=guestList(b,next).find(v=>v.residentId==='guide');
  if(!normalizeRegionFieldEventV68(event,guide?.inside?null:guide))return;
  // A hunter may report an observation, finish the rest of the same
  // patrol and return to the guide. V149 deduplicates respect by receipt
  // while a newly satisfied house mission still needs its witnesses.
  if(event.action==='report'||!next.eventReceipts.includes(event.action)){
    b.house=recordResidenceFieldEventV149(b.house,event).state;
  }
  if(b.contracts){
    const change=recordContractsFieldEventV68(b.contracts,event,{
      regionId:next.regionId,runId:next.runId,reportAt:guide?.inside?null:guide,
    });
    if(change.changed)b.contracts=change.state;
  }
  return acknowledgeHomeworldRegionEventV68(next);
}
export function settle(b:Travels,r:Run){
  updateEnvoy(b,r);
  if(!b.house.activeResidenceId&&!b.life.visits.length)return;
  b.life=settleResidenceLifeV150(b.life,b.house,r).state;
}
export function approachOf(s:SpeeState){
  const at=localJourney(s);
  if(!at||!at.trip||!s.provinces)return;
  const r=at.trip.run;
  if(r.zone!=='interior'&&!onGround(at))return;
  const run=r.zone==='interior'?r:sync(at,r);
  const a=homeworldRegionInteractionV68(run,guestList(s.provinces,run));
  return a&&a.kind!=='departure'?{at,run,a}:undefined;
}
export function newPatrol(s:SpeeState){
  const q=approachOf(s),b=s.provinces;
  if(!q||!b||q.a.kind!=='resident'||q.a.id!=='guide'||!q.run.reported||!q.at.trip||
    q.at.trip.serial>=1e8)return false;
  const trip=q.at.trip,serial=++trip.serial;
  const r=sync(q.at,runFor(q.at.t,serial,q.run));
  r.greeted=['guide'];trip.run=r;depart(b,r);
  settle(b,r);return true;
}
export function clearRoom(s:SpeeState){
  leaveMachine(s.provinces);
  const book=s.provinces,a=mountedRun(book);
  if(book&&a){
    // Emergency extraction can only tow a vehicle. No rank or trophy
    // evidence is available on that path, so it cannot issue rewards.
    const rescued=resolveMotor(s,book.motors,clanMarks(book),{
      rankId:'young-blood',exile:false,honor:0,hunterName:'',
    },{type:'recover',runId:a.id});
    if(rescued.next){delete rescued.next.guide;book.motors=rescued.next;}
  }
  archiveSurvey(s.provinces);
  const b=s.provinces,p=b?.inside;
  if(!p||!b)return;
  const trip=b.trips[p.id]!;
  trip.run={...trip.run,zone:'village',buildingId:null,actor:runFor(byRegion.get(p.id)!).actor};
  delete b.inside;
}
export function lodgePose(s:SpeeState):Chamber|undefined{
  const b=s.provinces,q=b?.inside;
  if(!q||!b)return;
  const r=b.trips[q.id]!.run;
  return {room:q.id+'/'+r.buildingId,x:r.actor.x*U,z:r.actor.y*U,yaw:q.yaw,pitch:q.pitch};
}
/** A region and the capital use the same metre, turning and contact
 * resolver. Only the source of the floor plan changes. The exterior
 * thresholds stay on the planet throughout a visit. */
export function lodgeStep(s:SpeeState,c:Controls,look:{yaw:number;pitch:number},seconds:number){
  const b=s.provinces!,q=b.inside!,p=lodgePose(s)!,r=b.trips[q.id]!.run;
  const oldX=p.x,oldZ=p.z;
  walkPlan(p,c,look,seconds,(x,z)=>isHomeworldRegionWalkableV68(
    q.id,'interior',{x:x/U,y:z/U},r.tick,r.buildingId));
  q.yaw=p.yaw;q.pitch=p.pitch;
  if(seconds<=0)return;
  if(oldX!==p.x)r.actor.x=p.x/U;
  if(oldZ!==p.z)r.actor.y=p.z/U;
  // Indoor distance never counts as a survey of the field.
  r.tick++;
  if(r.tick%30===0)settle(b,r);
}
export function atRegionalService(s:SpeeState){
  const q=s.provinces?.inside&&approachOf(s);
  if(q?.a.kind==='service')return q.a.id;
}
export function greetLocal(s:SpeeState){
  const q=approachOf(s),b=s.provinces;
  if(!q||!b||!q.at.trip)return;
  const {at,run,a}=q,trip=at.trip!,k=at.t;
  if(a.kind==='service')return {a,k,message:regionInteractionDialogueV68(run,a).replaceAll(' ; ','. ')};
  const next=stepHomeworldRegionV68(run,{interact:true},false,r=>guestList(b,r));
  if(a.kind==='door'&&(next.zone!=='interior'||next.buildingId!==a.id)||
     a.kind==='exit-interior'&&next.zone!=='village')return;
  const event=next.pendingFieldEvent;
  const confirmed=record(b,next);
  if(!confirmed)return {a,k,message:'Le relevé exige une approche à pied sur le sol du territoire. Marche encore quelques mètres.'};
  const action=event?.action;
  if(a.kind==='door')b.inside={id:k.id,yaw:0,pitch:-.116};
  if(a.kind==='exit-interior'){
    delete b.inside;
    const e=s.space!.exo!;
    e.heading=Math.atan2(-k.b,-k.a);e.pitch=-.073;
  }
  trip.run=confirmed;
  if(b.contractPin&&action==='report')followContract(s,b.contractPin);
  settle(b,confirmed);
  const message=regionInteractionDialogueV68(confirmed,a).replaceAll(' ; ','. ');
  return {a,k,message,action};
}
type Actual={x:number;z:number;far:number;heading:number};
const sq=(a:XZ,b:XZ)=>(a.x-b.x)**2+(a.z-b.z)**2;
function stamp(s:SpeeState,p:Actual){
  for(const t of nearRoads(p.x,p.z)){
    const index=s.provinces?.routes[t.id]??0;
    const post=t.route[index];
    if(post&&sq(post.at,p)<(175*U)**2)travelBook(s).routes[t.id]=index+1;
  }
}
/** Advance exactly one regional tick per tick of the live game. Visits,
 * measurements, avoidance and wildlife are computed by the same campaign
 * reducer. The player position is measured on the planet, never guessed
 * from local input. */
export function stepVillage(s:SpeeState){
  if(s.civic?.inside||s.provinces?.inside||mountedRun(s.provinces))return;
  const p=homeGround(s.space);
  if(!p)return;
  stamp(s,p);
  if(s.provinces?.speeder?.mounted)return;
  const t=onEstate(p.x,p.z);if(!t||!allowedIn(s.provinces,t.id))return;
  const walk=t.village(p.x,p.z);
  if(!isHomeworldRegionWalkableV68(t.id,'village',walk))return;
  const b=travelBook(s);
  let entry=b.trips[t.id];
  if(!entry){
    entry=b.trips[t.id]={serial:1,run:runFor(t)};
    depart(b,entry.run);
  }
  const r=sync({t,p,walk,trip:entry},entry.run);
  const distance=Math.hypot(walk.x-entry.run.actor.x,walk.y-entry.run.actor.y);
  if(distance<=HOMEWORLD_ACTOR.walkSpeed/60+.001&&s.space!.exo!.motion>0)r.walked+=distance;
  const next=stepHomeworldRegionV68(r);
  entry.run=record(b,next)??r;
  if(next.tick%30===0)settle(b,entry.run);
}
export const fieldTitle:Record<Field,string>={
  survey:'Relever les trois traces',recover:'Reprendre le coffret',track:'Observer la faune',
  challenge:'Achever l’épreuve',ward:'Protéger les deux balises',report:'Remettre le rapport',
};
