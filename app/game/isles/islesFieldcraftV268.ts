/** The existing hunt's field reducers adapted to Isles metres (x/z ground,
 * y height). This module never writes campaign data or manufactures equipment.
 * The scene supplies actual actors, deaths, contacts, terrain and safe lairs. */
import type {ArmorId, FieldToolId, SaveGame} from "../types";
import {effectiveArmorStats} from "../systems/arsenal";
import {normalizeFieldToolIdsV111} from "../systems/fieldToolsV111";
import {anatomyPartsV112, anatomyPartEligibleV112, anatomyIntegrityV112, applyAnatomyDamageV112, ANATOMY_ACTION_LABELS_V112} from "../systems/anatomyHarvestV112";
import {anatomyPartialMeasuresV282,anatomyItemsConflictV282} from "../systems/anatomyProfilesV282";
import {createRitesOfHuntV77, registerRitePreyV77, startHuntRiteV77, stepHuntRiteV77,
  discoverHuntRiteV77, riteOperationSecondsV77, HUNT_RITE_ACTIONS_V77,
  type RitesOfHuntV77, type HuntRiteActionV77, type RiteLiveContextV77, type RitePreyProofV77} from "../systems/ritesOfHuntV77";
import {carriedFieldSpecimensV112, FIELD_STASH_REACH_V112} from "../systems/fieldStashV112";
import {harvestInventoryForV112, fieldLoadV112, tryCarrySpecimenV112, normalizeFieldSpecimenV112,
  flayingToolWorkMultiplierV112, toolConditionAfterUsesV112, HARVEST_DEPOT_LIMIT_V112,
  type FieldSpecimenV112} from "../systems/harvestInventoryV112";
import {EMPTY_WRISTCOMP, WRISTCOMP_SCAN, recordWristcompReading, surveyWristcompTrack, changeWristcompPin,
  type WristcompState, type WristcompEntry} from "../systems/huntWristcomp";
import {createTrackMark, ageTracks, stepMudState, type TrackMark, type MudState} from "../systems/huntSystems";
import {surfaceBehavior, type SurfaceMaterial, type TrackSurface} from "../systems/worldBlueprints";
import {CARCASS_HANG_DROP_V112} from "../systems/carcassSupportsV112";

export const ISLES_FIELD_PIXELS_PER_METRE_V268 = 40;
const PX=ISLES_FIELD_PIXELS_PER_METRE_V268;
const maxTracks=512;
export interface IslesFieldPointV268 {x:number;y:number;z:number}
export interface IslesFieldcraftSnapshotV268 {
  armorId:ArmorId;carryingCapacity:number;fieldToolIds:FieldToolId[];
  toolCondition:number;reinforcedTool:boolean;
}
export function createIslesFieldcraftSnapshot(save:SaveGame):IslesFieldcraftSnapshotV268 {
  const tool=harvestInventoryForV112(save.inventory);
  return {armorId:save.loadout.armorId,carryingCapacity:effectiveArmorStats(save.loadout.armorId,save.inventory.armorUpgrades[save.loadout.armorId]).carryingCapacity,
    fieldToolIds:normalizeFieldToolIdsV111(save.inventory.fieldToolIds),toolCondition:tool.toolCondition,reinforcedTool:tool.reinforcedTool===true};
}
/** Durable local-mode stock only. Live corpses and unfinished operations cannot
 * be resurrected on a world that respawns its population when it is loaded. */
export interface IslesFieldcraftPersistentV268 {version:1;nextRun:number;toolCondition:number;depot:FieldSpecimenV112[]}
export interface IslesFieldSubjectV268 extends IslesFieldPointV268 {
  id:string;speciesId:string;label:string;kind:"human"|"beast"|"yautja";
  health:number;maxHealth:number;defeated:boolean;active:boolean;worthy:boolean;protectedPrey:boolean;
  moving?:boolean;facing?:number;massKg?:number;
}
export interface IslesFieldSupportV268 extends IslesFieldPointV268 {id:string;suitable:boolean;maximumMass:number}
export interface IslesFieldcraftInputV268 {
  actor:IslesFieldPointV268&{health:number;grounded:boolean;climbing:boolean;swimming?:boolean;wading?:boolean;busy?:boolean;speed?:number};
  subjects:readonly IslesFieldSubjectV268[];seconds:number;dt:number;energy:number;maskWorn:boolean;
  jammed?:boolean;paused?:boolean;atLair?:boolean;heatIntensity?:number;
  clear:(from:IslesFieldPointV268,to:IslesFieldPointV268)=>boolean;
  groundHeight:(x:number,z:number)=>number;
  surfaceAt?:(x:number,z:number)=>string;
  supports?:readonly IslesFieldSupportV268[];
}
interface BodyRecordV268 {bodyId:string;actorId:string;position:IslesFieldPointV268;proof:RitePreyProofV77}
interface IslesTrackV268 extends TrackMark {ownerId:string;ownerLabel:string;height:number}
export interface IslesFieldcraftV268 {
  kit:IslesFieldcraftSnapshotV268;persistent:IslesFieldcraftPersistentV268;rites:RitesOfHuntV77;
  wristcomp:WristcompState;tracks:IslesTrackV268[];mud:MudState;scanReadyAt:number;trackReadyAt:number;
  bodies:Map<string,BodyRecordV268>;currentBodies:Map<string,string>;lastSeen:Map<string,{point:IslesFieldPointV268;at:number}>;
  anatomyLoss:Map<string,number>;groundStashes:Map<string,IslesFieldPointV268&{fallSpeed:number}>;
  delivered:Set<string>;sequence:number;seconds:number;message:string;revision:number;
}
export type IslesFieldcraftCommandV268 =
  | {type:"scan"|"tracks"}
  | {type:"pin";id:string|null}
  | {type:"rite";corpseId:string;action:HuntRiteActionV77;supportId?:string;confirmDishonor?:boolean}
  | {type:"cancel"}
  | {type:"drop"|"take";specimenId:string}
  | {type:"deliver"|"repair"};
export interface IslesFieldWitnessV268 {id:string;corpseId:string;position:IslesFieldPointV268;until:number;fear:number;awareness:number}
export interface IslesFieldcraftResultV268 {accepted:boolean;message:string;energyCost:number;honorDelta:number;changed:boolean;revealing:boolean;witnesses:IslesFieldWitnessV268[]}

const validId=(x:unknown):x is string=>typeof x==="string"&&x.length>0&&x.length<=192&&!/[\u0000-\u001f]/.test(x);
const finite=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
const validPoint=(p:IslesFieldPointV268)=>[p.x,p.y,p.z].every(finite);
const point=(p:IslesFieldPointV268)=>({x:p.x,y:p.y,z:p.z});
const plane=(p:IslesFieldPointV268)=>({x:p.x*PX,y:p.z*PX});
const distance=(a:IslesFieldPointV268,b:IslesFieldPointV268)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const emptyMud=():MudState=>({coating:0,wetness:0,thermalVisibility:1,cloakShimmer:.08,footprintMultiplier:.15,scentMultiplier:1});
export function normalizeIslesFieldcraftV268(raw:unknown):IslesFieldcraftPersistentV268|null {
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  const v=raw as Record<string,unknown>;
  if(v.version!==1||!Number.isSafeInteger(v.nextRun)||(v.nextRun as number)<0||(v.nextRun as number)>1e9||
    !finite(v.toolCondition)||!Number.isInteger(v.toolCondition)||v.toolCondition<0||v.toolCondition>100||
    !Array.isArray(v.depot)||v.depot.length>HARVEST_DEPOT_LIMIT_V112)return null;
  const depot:FieldSpecimenV112[]=[];
  for(const rawItem of v.depot){const item=normalizeFieldSpecimenV112(rawItem);
    const part=item&&anatomyPartsV112(item.speciesId).find(p=>p.partId===item.partId);
    const measures=item&&part?anatomyPartialMeasuresV282(item.speciesId,item.partId,part,item.anatomyV282):null;
    if(!item||!part||item.stage!=="raw"||!item.sourceId.startsWith("isles:")||item.id!==item.sourceId+":"+item.partId||
      item.label!==part.label||item.massKg!==measures?.massKg||item.volumeUnits!==measures?.volumeUnits||
      depot.some(d=>d.id===item.id||d.sourceId===item.sourceId&&anatomyItemsConflictV282(d,item)))return null;
    depot.push(item);
  }
  return {version:1,nextRun:v.nextRun as number,toolCondition:v.toolCondition,depot};
}
export function createIslesFieldcraftV268(options:{runId:string;modeId:string;kit:IslesFieldcraftSnapshotV268;persisted?:unknown}):IslesFieldcraftV268 {
  if(!validId(options.runId)||!validId(options.modeId))throw new Error("Identité de sortie des Îles invalide.");
  const saved=normalizeIslesFieldcraftV268(options.persisted);
  const persistent:IslesFieldcraftPersistentV268=saved??{version:1,nextRun:0,toolCondition:Math.round(Math.max(0,Math.min(100,options.kit.toolCondition))),depot:[]};
  const runId=`isles:${options.modeId}:${options.runId}:${persistent.nextRun}`;
  if(runId.length>128)throw new Error("Identité de sortie des Îles trop longue.");
  persistent.nextRun++;
  return {kit:structuredClone(options.kit),persistent,rites:createRitesOfHuntV77(runId,options.modeId),wristcomp:{...EMPTY_WRISTCOMP,journal:[]},
    tracks:[],mud:emptyMud(),scanReadyAt:0,trackReadyAt:0,bodies:new Map(),currentBodies:new Map(),lastSeen:new Map(),anatomyLoss:new Map(),groundStashes:new Map(),
    delivered:new Set(),sequence:0,seconds:0,message:"",revision:0};
}
export function exportIslesFieldcraftV268(state:IslesFieldcraftV268):IslesFieldcraftPersistentV268 {
  return {version:1,nextRun:state.persistent.nextRun,toolCondition:state.persistent.toolCondition,depot:state.persistent.depot.map(p=>({...p,
    ...(p.anatomyV282?{anatomyV282:{...p.anatomyV282,resourceIds:[...p.anatomyV282.resourceIds],excludedPartIds:[...p.anatomyV282.excludedPartIds]}}:{})}))};
}
export function recordIslesFieldcraftDamageV268(state:IslesFieldcraftV268,hit:{targetId:string;damage:number;remainingHealth:number;maxHealth:number;source:"melee"|"weapon"}):void {
  if(!validId(hit.targetId))return;
  state.anatomyLoss.set(hit.targetId,applyAnatomyDamageV112(state.anatomyLoss.get(hit.targetId),hit.damage,hit.remainingHealth,hit.maxHealth,hit.source));
}
const anatomySpecies=(id:string)=>anatomyPartsV112("isles:"+id).length?"isles:"+id:id;
function materialAt(input:IslesFieldcraftInputV268,p:IslesFieldPointV268):SurfaceMaterial {
  const kind=input.surfaceAt?.(p.x,p.z)??"soil";
  const map:Record<string,SurfaceMaterial>={grass:"soil",jungle:"soil",tree:"root",bush:"soil",reed:"mud",crop:"soil",road:"stone",rail:"metal",wall:"stone",rock:"stone",roof:"stone",ford:"water",lava:"basalt",savanna:"soil",deadtree:"root"};
  if(map[kind])return map[kind];
  return ["soil","root","mud","water","sand","coral","mycelium","obsidian","stone","snow","ice","metal","basalt","ash","ruin"].includes(kind)?kind as SurfaceMaterial:"soil";
}
function liveSubjects(input:IslesFieldcraftInputV268){return input.subjects.filter(s=>s.active&&validId(s.id)&&validPoint(s)&&finite(s.health)&&finite(s.maxHealth));}
function bodyFor(state:IslesFieldcraftV268,bodyId:string){return state.bodies.get(bodyId);}
function heldSpecimens(state:IslesFieldcraftV268){return carriedFieldSpecimensV112(state.rites).filter(item=>!state.delivered.has(item.id));}
function canWork(input:IslesFieldcraftInputV268){return !input.paused&&input.actor.health>0&&input.actor.grounded&&!input.actor.climbing&&!input.actor.swimming&&!input.actor.busy;}
function contextFor(state:IslesFieldcraftV268,input:IslesFieldcraftInputV268):RiteLiveContextV77 {
  const subjects=new Map(liveSubjects(input).map(s=>[s.id,s]));
  const prey=[...state.bodies.values()].flatMap(body=>{
    const actual=subjects.get(body.actorId);
    if(!actual?.defeated||actual.health>0||state.currentBodies.get(body.actorId)!==body.bodyId)return [];
    return [{...body.proof,...plane(body.position),defeated:true,active:true,health:0}];
  });
  return {runId:state.rites.runId,missionId:state.rites.missionId,actor:plane(input.actor),health:input.actor.health,
    suspended:!!input.paused,flayingToolOwned:state.kit.fieldToolIds.includes("flaying-tool"),prey,
    supports:(input.supports??[]).map(s=>({...s,...plane(s)})),grounded:input.actor.grounded&&!input.actor.swimming&&!input.actor.busy,climbing:input.actor.climbing,
    toolWorkMultiplier:flayingToolWorkMultiplierV112(state.persistent.toolCondition),
    acceptSpecimen:item=>state.persistent.depot.length+heldSpecimens(state).length<HARVEST_DEPOT_LIMIT_V112&&tryCarrySpecimenV112(heldSpecimens(state),item,state.kit.armorId).ok,
    worksiteBlocked:p=>{const b=[...state.bodies.values()].find(b=>Math.abs(b.position.x*PX-p.x)<.01&&Math.abs(b.position.z*PX-p.y)<.01);return !b||distance(input.actor,b.position)>88/PX||!input.clear(input.actor,b.position);},
    worksiteReachable:p=>{const b=bodyFor(state,p.id);return !!b&&distance(input.actor,b.position)<=88/PX&&input.clear(input.actor,b.position);}};
}
function result(state:IslesFieldcraftV268,accepted:boolean,message:string,changed=false,energyCost=0,honorDelta=0):IslesFieldcraftResultV268 {
  if(message)state.message=message;if(changed)state.revision++;
  return {accepted,message,changed,energyCost,honorDelta,revealing:!!state.rites.operation,witnesses:[]};
}
/** Hanging uses a local vertical section of a real 3D anchor. z is never
 * mistaken for height by the side-view reducer. The scene keeps world points. */
function hangingProjection(state:IslesFieldcraftV268,input:IslesFieldcraftInputV268,corpseId:string,supportId:string|undefined){
  const body=bodyFor(state,corpseId),support=input.supports?.find(s=>s.id===supportId),context=contextFor(state,input);
  if(!body||!support)return {rites:state.rites,context,restore:(r:RitesOfHuntV77)=>r};
  const projectedBody={x:Math.hypot(body.position.x-input.actor.x,body.position.z-input.actor.z)*PX,y:(input.actor.y-body.position.y)*PX};
  const projectedSupport={x:Math.hypot(support.x-input.actor.x,support.z-input.actor.z)*PX,y:(input.actor.y-support.y)*PX};
  const rites={...state.rites,corpses:state.rites.corpses.map(c=>c.id===corpseId?{...c,...projectedBody}:c)};
  const projected:RiteLiveContextV77={...context,actor:{x:0,y:0},prey:context.prey.map(p=>p.id===corpseId?{...p,...projectedBody}:p),
    supports:[{...support,...projectedSupport,suitable:support.suitable&&support.y-body.position.y>=90/PX&&input.clear(input.actor,support)}],worksiteBlocked:()=>!input.clear(input.actor,body.position),worksiteReachable:()=>distance(input.actor,body.position)<=88/PX};
  const restore=(r:RitesOfHuntV77)=>({...r,corpses:r.corpses.map(c=>c.id===corpseId?{...c,...plane(body.position),...(c.hangingAt?{hangingAt:plane(support)}:{})}:c)});
  return {rites,context:projected,restore};
}

export function commandIslesFieldcraftV268(state:IslesFieldcraftV268,command:IslesFieldcraftCommandV268,input:IslesFieldcraftInputV268):IslesFieldcraftResultV268 {
  if(input.paused||!validPoint(input.actor)||!finite(input.seconds)||input.seconds<state.seconds||input.actor.health<=0)return result(state,false,"Le terrain est indisponible pendant cette interruption.");
  if(command.type==="scan"||command.type==="tracks"){
    const scan=command.type==="scan",rule=scan?WRISTCOMP_SCAN.signatures:WRISTCOMP_SCAN.tracks,ready=scan?state.scanReadyAt:state.trackReadyAt;
    if(!input.maskWorn||input.jammed||input.actor.busy||input.seconds<ready||!finite(input.energy)||input.energy<rule.cost)return result(state,false,"Biomask, énergie et récupération sont nécessaires au relevé.");
    let entries:WristcompEntry[]=[];
    if(scan){entries=liveSubjects(input).filter(s=>!s.defeated&&s.health>0&&distance(s,input.actor)<=WRISTCOMP_SCAN.signatures.contactRange/PX&&input.clear(input.actor,s))
      .sort((a,b)=>distance(a,input.actor)-distance(b,input.actor)).map(s=>({id:"contact:"+s.id,kind:"contact" as const,label:s.label,...plane(s),observedAt:input.seconds}));state.scanReadyAt=input.seconds+rule.recoverySeconds;}
    else{const hit=surveyWristcompTrack(state.tracks,plane(input.actor),input.seconds,p=>{const track=state.tracks.find(t=>t.x===p.x&&t.y===p.y);return !track||!input.clear(input.actor,{x:p.x/PX,y:track.height,z:p.y/PX})||Math.abs(input.actor.y-track.height)>2.5;});
      if(hit)entries=[hit];state.trackReadyAt=input.seconds+rule.recoverySeconds;}
    state.wristcomp=recordWristcompReading(state.wristcomp,scan?"signatures":"tracks",entries);
    return result(state,true,entries.length?`${entries.length} relevé(s) conservé(s) au Wristcomp.`:"Aucune trace exploitable à portée.",true,rule.cost);
  }
  if(command.type==="pin"){const before=state.wristcomp;state.wristcomp=changeWristcompPin(before,command.id);return result(state,before!==state.wristcomp,"Repère du Wristcomp actualisé.",before!==state.wristcomp);}
  if(command.type==="cancel"){const had=!!state.rites.operation;state.rites={...state.rites,operation:null};return result(state,had,"Geste interrompu sans prélèvement ni usure.",had);}
  if(!canWork(input))return result(state,false,"Rejoins un appui stable avec les mains libres.");
  if(command.type==="repair"){
    if(!input.atLair||!state.kit.fieldToolIds.includes("flaying-tool")||state.rites.operation||state.persistent.toolCondition===100)return result(state,false,"Un outil acquis et le repaire sont nécessaires à l’affûtage.");
    state.persistent.toolCondition=100;return result(state,true,"Outil affûté au repaire. Aucun outil ni monnaie créés.",true);
  }
  if(command.type==="deliver"){
    const items=heldSpecimens(state);
    if(!input.atLair||state.rites.operation||!items.length||state.persistent.depot.length+items.length>HARVEST_DEPOT_LIMIT_V112)return result(state,false,"Rejoins le repaire avec des prises et un dépôt libre.");
    for(const item of items){if(!state.persistent.depot.some(p=>p.id===item.id))state.persistent.depot.push({...item});state.delivered.add(item.id);}
    return result(state,true,`${items.length} prise(s) rangée(s) au dépôt des Îles. Aucun transfert vers la campagne.`,true);
  }
  if(command.type==="drop"||command.type==="take"){
    if(state.rites.operation||state.delivered.has(command.specimenId))return result(state,false,"Cette prise est indisponible.");
    const item=state.rites.specimensV112?.find(i=>i.id===command.specimenId),stored=state.groundStashes.get(command.specimenId);
    if(!item)return result(state,false,"Cette prise n’appartient pas à cette sortie.");
    if(command.type==="drop"){
      const floor=input.groundHeight(input.actor.x,input.actor.z);
      if(stored||!finite(floor)||Math.abs(floor-input.actor.y)>.25)return result(state,false,"Aucun appui libre pour déposer la prise.");
      state.groundStashes.set(item.id,{...point(input.actor),fallSpeed:0});
      state.rites={...state.rites,stashedSpecimensV112:[...(state.rites.stashedSpecimensV112??[]),{specimenId:item.id,...plane(input.actor),fallSpeed:0}]};
      return result(state,true,"Prise déposée sur cet appui. Elle reste unique et demeure sur le terrain.",true);
    }
    if(!stored||stored.fallSpeed>.01||distance(stored,input.actor)>FIELD_STASH_REACH_V112/PX||!input.clear(input.actor,stored)||!tryCarrySpecimenV112(heldSpecimens(state),item,state.kit.armorId).ok)return result(state,false,"Approche la prise sur un appui libre avec un sac assez disponible.");
    state.groundStashes.delete(item.id);state.rites={...state.rites,stashedSpecimensV112:state.rites.stashedSpecimensV112?.filter(s=>s.specimenId!==item.id)};
    return result(state,true,"Prise reprise sans second prélèvement ni usure.",true);
  }
  if(command.type==="rite"){
    const body=bodyFor(state,command.corpseId);
    if(!body||distance(input.actor,body.position)>88/PX||!input.clear(input.actor,body.position))return result(state,false,"Approche la proie réelle sans obstacle entre vous.");
    const projected=command.action==="hang"?hangingProjection(state,input,command.corpseId,command.supportId):{rites:state.rites,context:contextFor(state,input),restore:(r:RitesOfHuntV77)=>r};
    const started=startHuntRiteV77(projected.rites,command.corpseId,command.action,projected.context,{supportId:command.supportId,confirmDishonor:command.confirmDishonor});
    state.rites=projected.restore(started.state);return result(state,started.accepted,started.message,started.accepted);
  }
  return result(state,false,"Commande de terrain inconnue.");
}

export function stepIslesFieldcraftV268(state:IslesFieldcraftV268,input:IslesFieldcraftInputV268):IslesFieldcraftResultV268 {
  if(input.paused)return result(state,false,"",false);
  if(!finite(input.dt)||input.dt<0||input.dt>.1||!finite(input.seconds)||input.seconds<state.seconds||!validPoint(input.actor))return result(state,false,"Temps de terrain invalide.");
  state.seconds=input.seconds;const beforeHonor=state.rites.honorDelta,completed=state.rites.completedEventIds.length;
  const subjects=liveSubjects(input);
  for(const subject of subjects){
    if(!subject.defeated&&subject.health>0){if(state.currentBodies.has(subject.id)){state.currentBodies.delete(subject.id);state.anatomyLoss.delete(subject.id);}continue;}
    if(!subject.defeated||subject.health>0||state.currentBodies.has(subject.id)||state.rites.corpses.length>=128)continue;
    const bodyId=`${subject.id}:${++state.sequence}`,proof:RitePreyProofV77={id:bodyId,sourceEnemyId:anatomySpecies(subject.speciesId),label:subject.label,...plane(subject),
      defeated:true,active:true,health:0,kind:subject.kind,worthy:subject.worthy,protectedPrey:subject.protectedPrey,defeatedAt:input.seconds,
      integrity:anatomyIntegrityV112(state.anatomyLoss.get(subject.id)),massKg:Math.max(12,Math.min(300,subject.massKg??70))};
    const context={...contextFor(state,input),prey:[proof]};
    const registered=registerRitePreyV77(state.rites,proof,context);
    if(registered.accepted){state.rites=registered.state;state.bodies.set(bodyId,{bodyId,actorId:subject.id,position:point(subject),proof});state.currentBodies.set(subject.id,bodyId);}
  }
  const actorMaterial=materialAt(input,input.actor),surface=surfaceBehavior(actorMaterial);
  state.mud=stepMudState(state.mud,{deltaSeconds:input.dt,mudDepth:input.actor.grounded?surface.mudDepth:0,inWater:!!input.actor.swimming||!!input.actor.wading,heatIntensity:input.heatIntensity??0,speedRatio:Math.min(1,(input.actor.speed??0)/8)});
  state.tracks=ageTracks(state.tracks,input.seconds) as IslesTrackV268[];
  for(const subject of subjects){
    if(subject.defeated||subject.health<=0)continue;const last=state.lastSeen.get(subject.id),at=point(subject);
    if(!last){state.lastSeen.set(subject.id,{point:at,at:input.seconds});continue;}
    const moved=distance(at,last.point),age=input.seconds-last.at;
    if(age<.4||moved<.4)continue;state.lastSeen.set(subject.id,{point:at,at:input.seconds});
    const material=materialAt(input,at),behavior=surfaceBehavior(material);if(behavior.footprintPersistenceSeconds<=0||Math.abs(at.y-input.groundHeight(at.x,at.z))>.4)continue;
    const trackSurface:TrackSurface={id:"isles-surface",x:at.x*PX,y:at.z*PX,width:1,height:1,material,...behavior};
    const mark=createTrackMark({id:`track-${++state.sequence}`,sourceId:subject.id,position:plane(at),facing:at.x>=last.point.x?1:-1,velocityX:(at.x-last.point.x)*PX/Math.max(.01,age),elapsedSeconds:input.seconds,surface:trackSurface,mud:emptyMud()});
    state.tracks.push({...mark,ownerId:subject.id,ownerLabel:subject.label,height:at.y});
  }
  if(state.tracks.length>maxTracks)state.tracks.splice(0,state.tracks.length-maxTracks);
  if(state.lastSeen.size>512){const live=new Set(subjects.map(s=>s.id));for(const id of state.lastSeen.keys())if(!live.has(id))state.lastSeen.delete(id);}
  let dropped=false;
  const carry=state.rites.carryingCorpseId&&bodyFor(state,state.rites.carryingCorpseId);
  if(carry){if(!canWork(input)||!input.clear(carry.position,input.actor)){state.rites={...state.rites,carryingCorpseId:null};dropped=true;}
    else{carry.position=point(input.actor);state.rites={...state.rites,corpses:state.rites.corpses.map(c=>c.id===carry.bodyId?{...c,...plane(carry.position)}:c)};}}
  const op=state.rites.operation;
  if(input.actor.health<=0){const items=heldSpecimens(state),changed=items.length>0||!!op;state.rites={...state.rites,operation:null,carryingCorpseId:null};
    for(const item of items){const at={...point(input.actor),fallSpeed:0};state.groundStashes.set(item.id,at);state.rites.stashedSpecimensV112??=[];state.rites.stashedSpecimensV112.push({specimenId:item.id,...plane(at),fallSpeed:0});}
    return result(state,false,changed?"Les prises sont restées sur le lieu de chute.":"",changed);
  }
  if(input.actor.busy&&op){state.rites={...state.rites,operation:null};return result(state,false,"Geste interrompu par une autre action, sans prélèvement ni usure.",true);}
  const projected=op?.action==="hang"?hangingProjection(state,input,op.corpseId,op.supportId??undefined):{rites:state.rites,context:contextFor(state,input),restore:(r:RitesOfHuntV77)=>r};
  const stepped=stepHuntRiteV77(projected.rites,input.dt,projected.context);state.rites=projected.restore(stepped.state);
  if(stepped.accepted&&op?.action==="hang"){
    const body=bodyFor(state,op.corpseId),support=input.supports?.find(s=>s.id===op.supportId);
    if(body&&support){body.position={x:support.x,y:support.y-CARCASS_HANG_DROP_V112/PX,z:support.z};state.rites={...state.rites,corpses:state.rites.corpses.map(c=>c.id===body.bodyId?{...c,...plane(body.position),hangingAt:plane(support)}:c)};}
  }
  const uses=state.rites.completedEventIds.slice(completed).filter(id=>id.startsWith("flay:")||id.startsWith("harvest-"));
  if(uses.length)state.persistent.toolCondition=toolConditionAfterUsesV112(state.persistent.toolCondition,uses.length,state.kit.reinforcedTool);
  for(const [id,stash] of state.groundStashes){const floor=input.groundHeight(stash.x,stash.z);if(!finite(floor)||stash.y<=floor+.01){stash.y=finite(floor)?Math.max(stash.y,floor):stash.y;stash.fallSpeed=0;continue;}
    stash.fallSpeed=Math.min(30,stash.fallSpeed+18.5*input.dt);stash.y=Math.max(floor,stash.y-stash.fallSpeed*input.dt);if(stash.y===floor)stash.fallSpeed=0;
    const record=state.rites.stashedSpecimensV112?.find(s=>s.specimenId===id);if(record)record.fallSpeed=stash.fallSpeed*PX;
  }
  const context=contextFor(state,input),witnesses:IslesFieldWitnessV268[]=[];
  for(const corpse of state.rites.corpses){const body=bodyFor(state,corpse.id);if(!body||corpse.erased||!corpse.marked&&!corpse.flayed&&!corpse.supportId)continue;
    for(const witness of subjects){if(witness.defeated||witness.health<=0||witness.kind==="beast"||corpse.witnesses.includes(witness.id)||distance(witness,body.position)>12)continue;
      const dx=body.position.x-witness.x,dz=body.position.z-witness.z;
      if(Math.hypot(dx,dz)>90/PX&&(!finite(witness.facing)||dx*Math.sin(witness.facing)+dz*Math.cos(witness.facing)<0))continue;
      const discovered=discoverHuntRiteV77(state.rites,corpse.id,{id:witness.id,kind:witness.kind,position:plane(witness),alive:true,lineOfSight:input.clear(witness,body.position)},context);
      if(discovered.accepted)witnesses.push({id:witness.id,corpseId:body.actorId,position:point(body.position),until:input.seconds+6,
        fear:discovered.state.fear-state.rites.fear,awareness:discovered.state.awareness-state.rites.awareness});
      state.rites=discovered.state;
    }
  }
  const changed=uses.length>0||stepped.accepted||dropped||witnesses.length>0||state.rites.honorDelta!==beforeHonor;
  return {...result(state,stepped.accepted,op?stepped.message:dropped?"Carcasse déposée avant déplacement ou combat.":"",changed,0,state.rites.honorDelta-beforeHonor),witnesses};
}

const labels:Record<HuntRiteActionV77,string>={analyze:"Analyser",mark:"Marquer",flay:"Dépecer",hang:"Suspendre",carry:"Porter la carcasse",drop:"Déposer la carcasse",leave:"Laisser",erase:"Effacer la trace",...ANATOMY_ACTION_LABELS_V112};
export function islesFieldcraftViewV268(state:IslesFieldcraftV268,input:IslesFieldcraftInputV268){
  const context=contextFor(state,input),activeBodies=new Set(context.prey.map(p=>p.id));
  const nearest=state.rites.corpses.filter(c=>activeBodies.has(c.id)&&!c.erased&&bodyFor(state,c.id)&&distance(bodyFor(state,c.id)!.position,input.actor)<=88/PX)
    .sort((a,b)=>distance(bodyFor(state,a.id)!.position,input.actor)-distance(bodyFor(state,b.id)!.position,input.actor))[0];
  const actions=nearest?HUNT_RITE_ACTIONS_V77.filter(action=>!action.startsWith('harvest-')||
    anatomyPartsV112(nearest.sourceEnemyId).some(part=>part.action===action&&anatomyPartEligibleV112(part,nearest))).map(action=>{
    const support=input.supports?.filter(s=>s.suitable&&distance(s,input.actor)<=180/PX).sort((a,b)=>distance(a,input.actor)-distance(b,input.actor))[0];
    const projected=action==="hang"?hangingProjection(state,input,nearest.id,support?.id):{rites:state.rites,context,restore:(r:RitesOfHuntV77)=>r};
    const dishonor=(action==="flay"||action==="hang")&&(nearest.protectedPrey||!nearest.worthy);
    const preview=startHuntRiteV77(projected.rites,nearest.id,action,projected.context,{supportId:support?.id,confirmDishonor:dishonor});
    return {action,label:labels[action],enabled:preview.accepted,reason:preview.accepted?(dishonor?"Confirmation explicite du déshonneur nécessaire.":null):preview.message,needsDishonorConfirmation:dishonor,supportId:action==="hang"?support?.id:undefined};
  }):[];
  const carrying=state.rites.corpses.find(c=>c.id===state.rites.carryingCorpseId);
  const items=heldSpecimens(state),load=fieldLoadV112(items,state.kit.armorId,carrying?.massKg??0),op=state.rites.operation;
  const body=op?state.rites.corpses.find(c=>c.id===op.corpseId):undefined;
  return {message:state.message,revision:state.revision,toolOwned:state.kit.fieldToolIds.includes("flaying-tool"),toolCondition:state.persistent.toolCondition,
    carryingCorpseId:state.rites.carryingCorpseId??null,trophyCapacity:state.kit.carryingCapacity,load,items:items.map(i=>({...i})),depot:state.persistent.depot.map(i=>({...i})),
    stashes:[...state.groundStashes].map(([specimenId,p])=>({specimenId,...p,label:state.rites.specimensV112?.find(i=>i.id===specimenId)?.label??"Prise"})),
    nearest:nearest?{id:nearest.id,label:nearest.label,integrity:nearest.integrity??100,worthy:nearest.worthy,protectedPrey:nearest.protectedPrey}:null,actions,
    operation:op?{action:op.action,label:labels[op.action],progress:Math.min(1,op.elapsed/riteOperationSecondsV77(op.action,body?.sourceEnemyId??""))}:null,
    wristcomp:{...state.wristcomp,journal:state.wristcomp.journal.map(e=>({...e,x:e.x/PX,z:e.y/PX})),pin:state.wristcomp.pin?{...state.wristcomp.pin,x:state.wristcomp.pin.x/PX,z:state.wristcomp.pin.y/PX}:null},
    tracks:state.tracks.map(t=>({id:t.id,x:t.x/PX,y:t.height,z:t.y/PX,label:t.ownerLabel,intensity:t.intensity*Math.max(0,1-(input.seconds-t.createdAtSeconds)/t.lifetimeSeconds)})),
    bodies:state.rites.corpses.flatMap(c=>{const b=bodyFor(state,c.id);return b&&activeBodies.has(c.id)?[{id:b.actorId,...b.position,erased:c.erased,flayed:c.flayed,hung:!!c.supportId}]:[]}),
    mud:{...state.mud},fear:state.rites.fear,awareness:state.rites.awareness,
    canDeliver:!!input.atLair&&items.length>0&&!op,canRepair:!!input.atLair&&state.kit.fieldToolIds.includes("flaying-tool")&&state.persistent.toolCondition<100&&!op,
    persistence:"Seuls le dépôt livré et l’usure sont gardés. Les prises au sol, les pistes et les gestes en cours restent liés à cette sortie."};
}
