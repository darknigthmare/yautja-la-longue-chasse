import {carriedFieldSpecimensV112} from "./fieldStashV112.ts";
import type { WorldBlueprint } from "./worldBlueprints";
import { anatomyPartsV112, anatomyPartEligibleV112, anatomyIntegrityV112, anatomyBodyMassV112, specimenQualityV112, makeAnatomySpecimenV112 } from "./anatomyHarvestV112.ts";
import { CARCASS_HANG_DROP_V112, carcassFitsSocketV112 } from "./carcassSupportsV112.ts";
import type { FieldSpecimenV112 } from "./harvestInventoryV112";
import type {AnatomyClaimV282} from "./anatomyProfilesV282.ts";
import {fieldLoadV112,fieldToolWearPerUseV112} from "./harvestInventoryV112.ts";
import type { ArmorId } from "../types";
import { expeditionMember } from "./planetInsertion.ts";
import type { RiteSupportV77 } from "./ritesOfHuntV77";
import { HUNT_RITE_METHODS_V281, HUNT_RITE_METHOD_LABELS_V281, defaultHuntRiteMethodV281, selectHuntRiteTechniqueV281,
  type HuntRiteMethodV281, type HuntRiteTechniqueV281 } from "./huntRiteMethodsV281.ts";
import {createRitesOfHuntV77,normalizeRitesOfHuntV77,nearbyRiteCorpsesV77,riteAnalysisLockedReasonV77,ritePhysicalActionLockedReasonV77,riteWorksiteLockedReasonV77,riteOperationSecondsV77,riteClaimLockedReasonV18,ritePartLockedReasonV281,
  type RitesOfHuntV77,type RitePreyProofV77,type RiteLiveContextV77,type HuntRiteActionV77,type RiteWorksiteTargetV77} from './ritesOfHuntV77.ts';

/** Physical runtime adapters only. No quest, honor, trophy, inventory or rank
 * is granted. Legacy dead actors without the new death proof are not backfilled. */
export interface RiteRuntimeActorV77 {
  id:string;archetype:string;kind:'human'|'beast'|'yautja';x:number;y:number;width:number;height:number;
  health:number;maxHealth:number;alive:boolean;active:boolean;boss:boolean;
  riteDefeatedAt?:number;riteFallVelocity?:number;riteIntegrityLossV112?:number;
  riteClaimantV18?:string;
  riteWorthyV282?:boolean;riteProtectedPreyV282?:boolean;riteCompanionV282?:boolean;
  riteInvestigate?:{x:number;y:number;until:number};
}
export interface RiteRuntimeOptionsV111 {
  readonly flayingToolOwned:boolean; readonly world?:WorldBlueprint; readonly supports?:readonly RiteSupportV77[];
  readonly maximumSpecimens?:number; readonly harvestArmorId?:ArmorId; readonly toolWorkMultiplier?:number; readonly acceptSpecimen?:(item:FieldSpecimenV112)=>boolean;
  readonly fieldLoad?:()=>HuntRiteFieldLoadV112;
  readonly specimenPreview?:(item:FieldSpecimenV112)=>{accepted:boolean;reason:string;projectedLoad:HuntRiteFieldLoadV112};
  readonly grounded?:boolean; readonly climbing?:boolean; readonly toolCondition?:number; readonly reinforcedTool?:boolean;
  readonly worksiteBlocked?:(corpse:{x:number;y:number})=>boolean;
  readonly worksiteReachable?:(corpse:RiteWorksiteTargetV77)=>boolean;
  readonly worksiteMethodReachableV281?:(corpse:RiteWorksiteTargetV77,action:HuntRiteActionV77,
    method:HuntRiteMethodV281,technique:HuntRiteTechniqueV281)=>boolean;
  readonly sharedAnatomyLockedReasonV282?:(corpse:{id:string;sourceEnemyId:string},action:HuntRiteActionV77)=>string|null;
}
/** Read-only bag facts from the same runtime adapter that accepts the pickup. */
export interface HuntRiteFieldLoadV112 {
  massKg:number;volumeUnits:number;capacityMassKg:number;capacityVolumeUnits:number;
}
const DEFAULT_RITE_RUNTIME_OPTIONS_V111:RiteRuntimeOptionsV111={flayingToolOwned:false};
export const huntRitesRunIdV77=(missionId:string,encounterRun:string|number)=>`${missionId}:${encounterRun}`;
export function ritePreyProofsV77(actors:readonly RiteRuntimeActorV77[],label:(id:string)=>string):RitePreyProofV77[]{
  return actors.filter(a=>!a.boss&&!a.alive&&a.active&&a.health===0&&Number.isFinite(a.riteDefeatedAt)&&a.riteDefeatedAt!>=0)
    .map(a=>({id:a.id,sourceEnemyId:a.archetype,
      label:a.riteClaimantV18?`${label(a.archetype)} · prise de ${expeditionMember(a.riteClaimantV18)?.name??a.riteClaimantV18}`:label(a.archetype),kind:a.kind,
      ...(a.riteClaimantV18?{claimedBy:a.riteClaimantV18}:{}),
      ...(a.riteCompanionV282!==undefined?{companionV282:a.riteCompanionV282}:{}),
      x:a.x+a.width/2,y:a.y+a.height,health:0,defeated:true,active:true,
      worthy:a.riteWorthyV282??a.maxHealth>0,protectedPrey:a.riteProtectedPreyV282??false,defeatedAt:a.riteDefeatedAt!,integrity:anatomyIntegrityV112(a.riteIntegrityLossV112),massKg:anatomyBodyMassV112(a.archetype,a.width,a.height)}));
}
export function riteRuntimeContextV77(state:RitesOfHuntV77,player:{x:number;y:number;width:number;height:number;health:number;grounded?:boolean;climbing?:boolean},
  actors:readonly RiteRuntimeActorV77[],label:(id:string)=>string,suspended:boolean,
  options:RiteRuntimeOptionsV111=DEFAULT_RITE_RUNTIME_OPTIONS_V111):RiteLiveContextV77{
  return {runId:state.runId,missionId:state.missionId,actor:{x:player.x+player.width/2,y:player.y+player.height},
    health:player.health,suspended,flayingToolOwned:options.flayingToolOwned===true,grounded:player.grounded,climbing:player.climbing,worksiteBlocked:options.worksiteBlocked,worksiteReachable:options.worksiteReachable,
    worksiteMethodReachableV281:options.worksiteMethodReachableV281,
    sharedAnatomyLockedReasonV282:options.sharedAnatomyLockedReasonV282,
    toolWorkMultiplier:options.toolWorkMultiplier,acceptSpecimen:options.acceptSpecimen,supports:options.supports??[],prey:ritePreyProofsV77(actors,label)};
}
/** A resumed body must be the exact real defeated actor in this checkpoint.
 * Foreign owners, invented corpses/tool actions/witnesses, altered source or
 * coordinates fail the hunt restore. No corpse is inferred from an old save. */
export function restoreRitesRuntimeV77(raw:unknown,runId:string,missionId:string,
  actors:readonly RiteRuntimeActorV77[],elapsed:number,label:(id:string)=>string,
  options:RiteRuntimeOptionsV111=DEFAULT_RITE_RUNTIME_OPTIONS_V111):RitesOfHuntV77|null{
  if(!Number.isFinite(elapsed)||elapsed<0)return null;
  const state=normalizeRitesOfHuntV77(raw,runId,missionId);if(!state)return null;
  if(raw===undefined)return state;
  if(state.elapsed>elapsed+1e-6||state.honorDelta!==0)return null;
  const proofs=ritePreyProofsV77(actors,label),seenActors=new Set<string>();
  for(const actor of actors){
    if(seenActors.has(actor.id))return null;seenActors.add(actor.id);
    if(['riteWorthyV282','riteProtectedPreyV282','riteCompanionV282'].some(key=>actor[key as keyof RiteRuntimeActorV77]!==undefined&&typeof actor[key as keyof RiteRuntimeActorV77]!=='boolean'))return null;
    if(actor.riteClaimantV18!==undefined&&(!expeditionMember(actor.riteClaimantV18)||actor.alive||actor.health!==0||actor.boss||actor.riteDefeatedAt===undefined))return null;
    if(actor.riteDefeatedAt!==undefined&&(!Number.isFinite(actor.riteDefeatedAt)||actor.riteDefeatedAt<0||actor.riteDefeatedAt>elapsed))return null;
    if(actor.riteIntegrityLossV112!==undefined&&(!Number.isFinite(actor.riteIntegrityLossV112)||actor.riteIntegrityLossV112<0||actor.riteIntegrityLossV112>100))return null;
    if(actor.riteFallVelocity!==undefined&&(!Number.isFinite(actor.riteFallVelocity)||actor.riteFallVelocity<0||actor.riteFallVelocity>2000))return null;
    const point=actor.riteInvestigate;if(point&&(![point.x,point.y,point.until].every(Number.isFinite)||point.until<0||point.until>elapsed+6.01))return null;
  }
  for(const corpse of state.corpses){const proof=proofs.find(p=>p.id===corpse.id);
    if(!proof||corpse.sourceEnemyId!==proof.sourceEnemyId||corpse.kind!==proof.kind||corpse.label!==proof.label||corpse.claimedBy!==proof.claimedBy||(corpse.companionV282===true)!==(proof.companionV282===true)
      ||Math.abs(corpse.x-proof.x)>1e-6||Math.abs(corpse.y-proof.y)>1e-6||corpse.defeatedAt!==proof.defeatedAt
      ||corpse.worthy!==proof.worthy||corpse.protectedPrey!==proof.protectedPrey||corpse.flayed&&options.flayingToolOwned!==true||corpse.integrity!==undefined&&corpse.integrity!==proof.integrity||corpse.massKg!==undefined&&corpse.massKg!==proof.massKg)return null;
    if(corpse.integrity===undefined||corpse.massKg===undefined){
      if((state.specimensV112??[]).some(item=>item.sourceId===state.runId+':'+corpse.id))return null;
      // V111 traces did not record anatomy. Derive physical facts from the
      // actual saved actor rather than assuming every old body weighs 70 kg.
      corpse.integrity=proof.integrity;corpse.massKg=proof.massKg;
    }
    if(corpse.supportId){
      const support=options.supports?.find(s=>s.id===corpse.supportId);
      if(!support?.suitable||support.maximumMass<(corpse.massKg??70)||!corpse.hangingAt||options.world&&!carcassFitsSocketV112(actors.find(a=>a.id===corpse.id)!,support,options.world)||
        corpse.hangingAt.x!==support.x||corpse.hangingAt.y!==support.y||
        corpse.x!==support.x||corpse.y!==support.y+CARCASS_HANG_DROP_V112||
        state.corpses.some(c=>!c.erased&&c.id!==corpse.id&&c.supportId===support.id))return null;
    }
    if(corpse.witnesses.length&&!corpse.marked&&!corpse.flayed&&!corpse.hung)return null;
    for(const id of corpse.witnesses){const actor=actors.find(a=>a.id===id);if(!actor||!actor.active||actor.boss||actor.kind==='beast'||id===corpse.id)return null;}
  }
  const witnessedFear=state.corpses.reduce((total,c)=>total+(c.witnessFear??c.witnesses.map(()=>8)).reduce((sum,value)=>sum+value,0),0);
  if(state.fear!==Math.min(100,witnessedFear)||state.awareness!==Math.min(100,state.corpses.reduce((sum,c)=>sum+(c.witnessFear??c.witnesses.map(()=>8)).reduce((n,f)=>n+(f===35?20:8),0),0)))return null;
  if(state.operation&&((state.operation.action==='flay'||state.operation.action.startsWith('harvest-'))&&options.flayingToolOwned!==true||
    state.operation.action==='hang'&&(!options.supports?.some(s=>s.id===state.operation?.supportId&&s.suitable)||state.carryingCorpseId!==state.operation.corpseId)))return null;
  if((state.specimensV112??[]).length&&options.flayingToolOwned!==true)return null;
  const carried=carriedFieldSpecimensV112(state);
  if((state.specimensV112??[]).length>64||carried.length>Math.min(64,options.maximumSpecimens??64))return null;
  if(options.harvestArmorId!==undefined&&fieldLoadV112(carried,options.harvestArmorId).overloaded)return null;
  if(state.operation?.action.startsWith('harvest-')){
    const corpse=state.corpses.find(c=>c.id===state.operation?.corpseId);
    // Historical claims remain intact. Only the unfinished conflicting gesture
    // is cancelled; the checkpoint, reward receipts and elapsed clock survive.
    if(corpse&&options.sharedAnatomyLockedReasonV282?.(corpse,state.operation.action))return {...state,operation:null};
  }
  return state;
}
/** Landing moves the real dead actor first. The ledger follows this same anchor,
 * so visual persistence never manufactures a second position/collision body. */
export function followRiteCorpseAnchorsV77(state:RitesOfHuntV77,actors:readonly RiteRuntimeActorV77[]):RitesOfHuntV77{
  let changed=false;const corpses=state.corpses.map(c=>{const a=actors.find(a=>a.id===c.id);
    if(!a||a.alive||!a.active||a.health!==0||a.archetype!==c.sourceEnemyId)return c;
    const x=a.x+a.width/2,y=a.y+a.height;if(x===c.x&&y===c.y)return c;changed=true;return {...c,x,y};});
  return changed?{...state,corpses}:state;
}
/** Full occluder intersection. One-way walkable ledges are not sight walls. */
export function riteLineOfSightV77(a:{x:number;y:number},b:{x:number;y:number},
  walls:readonly {x:number;y:number;width:number;height:number;collision?:string}[]):boolean{
  for(const wall of walls){if(wall.collision&&wall.collision!=='solid')continue;
    let start=0,end=1;const dx=b.x-a.x,dy=b.y-a.y;
    const clips=[[-dx,a.x-wall.x],[dx,wall.x+wall.width-a.x],[-dy,a.y-wall.y],[dy,wall.y+wall.height-a.y]];
    let blocked=true;for(const [p,q] of clips){if(p===0){if(q<0){blocked=false;break;}}
      else{const t=q/p;if(p<0)start=Math.max(start,t);else end=Math.min(end,t);if(start>end){blocked=false;break;}}}
    if(blocked&&end>1e-6&&start<1-1e-6)return false;
  }return true;
}
export function riteWitnessCanSeeV77(witness:RiteRuntimeActorV77&{facing:-1|1},corpse:{x:number;y:number},
  walls:Parameters<typeof riteLineOfSightV77>[2],coverOcclusion:number):boolean{
  const at={x:witness.x+witness.width/2,y:witness.y+witness.height/2},distance=Math.hypot(at.x-corpse.x,at.y-corpse.y);
  return witness.alive&&witness.active&&!witness.boss&&witness.kind!=='beast'&&distance<=480
    &&(distance<=90||(corpse.x>=at.x?1:-1)===witness.facing)&&coverOcclusion<=.15&&riteLineOfSightV77(at,corpse,walls);
}
export function reactToRiteWitnessV77<T extends {mode:string;suspicion:number;morale:number;timeInMode:number}>(brain:T):T{
  return {...brain,suspicion:Math.min(1,brain.suspicion+.16),morale:Math.max(0,brain.morale-.08),
    mode:brain.mode==='patrol'?'suspicion':brain.mode,timeInMode:brain.mode==='patrol'?0:brain.timeInMode};
}
export interface HuntRiteMethodPreviewV281 {
  method:HuntRiteMethodV281;label:string;seconds:number;quality?:number;
  available:boolean;reason:string;technique:HuntRiteTechniqueV281;projectedLoad?:HuntRiteFieldLoadV112;
  anatomyV282?:AnatomyClaimV282;
}
export interface HuntRiteMenuSnapshotV77 {
  sourceEnemyId?:string;
  corpseId:string;label:string;analyzed:boolean;marked:boolean;flayed:boolean;canFlay:boolean;flayLockedReason:string|null;open:boolean;
  canAnalyze:boolean;analysisLockedReason:string|null;fieldLoad?:HuntRiteFieldLoadV112;
  claimLockedReason?:string|null;
  markLockedReason?:string|null;eraseLockedReason?:string|null;
  nextCorpseId?:string;
  operation:{action:HuntRiteActionV77;progress:number;label?:string;secondsTotal?:number;secondsRemaining?:number;toolWear?:number;
    methodV281?:HuntRiteMethodV281;techniqueV281?:HuntRiteTechniqueV281;quality?:number;anatomyV282?:AnatomyClaimV282}|null;witnessCount:number;
  /** Effective real-world duration, including the current field-tool wear. */
  flaySeconds?:number;
  flayMethodsV281?:HuntRiteMethodPreviewV281[];
  integrity:number;massKg:number;carrying:boolean;canCarry:boolean;canHang:boolean;hangSupportId:string|null;hangReason:string;
  carryLockedReason?:string|null;worksiteLockedReason?:string|null;
  tool?:{owned:boolean;condition:number|null;wearPerCompletion:number;conditionAfterCompletion:number|null};
  stock?:{total:number;remaining:number};
  parts:{action:HuntRiteActionV77;partId?:string;label:string;quality:number;seconds:number;massKg:number;volumeUnits:number;anatomyV282?:AnatomyClaimV282;
    available:boolean;reason:string;harvested?:boolean;projectedLoad?:HuntRiteFieldLoadV112;methodsV281?:HuntRiteMethodPreviewV281[]}[];
}
export function huntRiteMenuSnapshotV77(state:RitesOfHuntV77,actor:{x:number;y:number},selectedId:string|null,available:boolean,
  options:RiteRuntimeOptionsV111=DEFAULT_RITE_RUNTIME_OPTIONS_V111):HuntRiteMenuSnapshotV77|null{
  if(!available)return null;
  // Keep the body in the hunter's hands actionable when another corpse is
  // nearer. Reuse the normal reach check; carrying never grants remote access.
  const carried=state.carryingCorpseId?state.corpses.find(c=>c.id===state.carryingCorpseId&&
    c.erased===false&&c.supportId===null&&c.hangingAt===null&&
    Number.isFinite(c.x)&&Number.isFinite(c.y)&&
    (c.massKg===undefined||typeof c.massKg==="number"&&Number.isFinite(c.massKg)&&c.massKg>=12&&c.massKg<=170)):null;
  // A falling neighbour must not steal an open menu or its interrupt button.
  // Each preferred identity still passes the normal erased-body/reach check.
  const nearby=nearbyRiteCorpsesV77(state,actor);
  const inReach=(id:string|null|undefined)=>nearby.find(candidate=>candidate.id===id);
  const corpse=inReach(carried?.id)??inReach(state.operation?.corpseId)??inReach(selectedId)??nearby[0];
  if(!corpse)return null;
  const open=selectedId===corpse.id;
  const selectable=open&&!state.operation&&!state.carryingCorpseId
    ?nearby.filter(candidate=>options.worksiteBlocked?.(candidate)!==true):[];
  const currentIndex=selectable.indexOf(corpse);
  const nextCorpse=selectable.length?selectable[(currentIndex+1)%selectable.length]:undefined;
  const analysisLockedReason=riteAnalysisLockedReasonV77(state,corpse)??ritePhysicalActionLockedReasonV77(state,corpse,'analyze',options);
  const claimLockedReason=riteClaimLockedReasonV18(corpse,'mark');
  const markLockedReason=claimLockedReason??(corpse.marked?'Ce geste est déjà inscrit pour cette proie.':ritePhysicalActionLockedReasonV77(state,corpse,'mark',options));
  const eraseLockedReason=claimLockedReason??ritePhysicalActionLockedReasonV77(state,corpse,'erase',options);
  const flayPrerequisite=claimLockedReason??(corpse.flayed?'Dépeçage déjà terminé.':options.flayingToolOwned!==true?'Obtenir le Flaying Tool à l’armurerie.':
    corpse.protectedPrey||!corpse.worthy?'Le Code protège cette proie.':null);
  const flayLockedReason=flayPrerequisite??ritePhysicalActionLockedReasonV77(state,corpse,'flay',options);
  const carrying=state.carryingCorpseId===corpse.id;
  const worksiteLockedReason=riteWorksiteLockedReasonV77(corpse,options);
  const carryLockedReason=claimLockedReason??(state.carryingCorpseId?'Une carcasse est déjà portée.':
    corpse.supportId?'La carcasse est déjà suspendue.':(corpse.massKg??70)>170?'Ce corps dépasse la limite de portage de 170 kg.':
      ritePhysicalActionLockedReasonV77(state,corpse,'carry',options));
  const support=(options.supports??[]).filter(s=>s.suitable&&s.maximumMass>=(corpse.massKg??70)&&
    Math.hypot(s.x-actor.x,s.y-actor.y)<=180&&corpse.y-s.y>=90&&!state.corpses.some(c=>!c.erased&&c.id!==corpse.id&&c.supportId===s.id))
    .sort((a,b)=>Math.hypot(a.x-actor.x,a.y-actor.y)-Math.hypot(b.x-actor.x,b.y-actor.y))[0];
  const canHang=!claimLockedReason&&!corpse.protectedPrey&&corpse.worthy&&carrying&&!corpse.supportId&&!!support&&!worksiteLockedReason;
  const hidePart=anatomyPartsV112(corpse.sourceEnemyId).find(part=>part.action==='harvest-hide');
  const flayMethodsV281=HUNT_RITE_METHODS_V281.map(method=>{
    const technique=selectHuntRiteTechniqueV281(state.runId+':'+corpse.id,'flay',method)!;
    const reason=flayPrerequisite??ritePhysicalActionLockedReasonV77(state,corpse,'flay',options,method,technique);
    return {method,label:HUNT_RITE_METHOD_LABELS_V281[method],
      seconds:riteOperationSecondsV77('flay',corpse.sourceEnemyId,options.toolWorkMultiplier,method),
      // This is the preserved skin's ceiling, before its later extraction choice.
      ...(hidePart?{quality:specimenQualityV112(corpse.integrity??100,hidePart,corpse.analyzed,undefined,method)}:{}),
      available:reason===null,reason:reason??'',technique,
    };
  });
  const parts=anatomyPartsV112(corpse.sourceEnemyId).filter(part=>anatomyPartEligibleV112(part,corpse)).map(part=>{
    const make=(method?:HuntRiteMethodV281)=>makeAnatomySpecimenV112(state.runId,corpse.id,corpse.sourceEnemyId,part.action,corpse.integrity??100,corpse.analyzed,method,corpse.flayMethodV281,state.specimensV112)
      ??makeAnatomySpecimenV112(state.runId,corpse.id,corpse.sourceEnemyId,part.action,corpse.integrity??100,corpse.analyzed,method,corpse.flayMethodV281)!;
    const item=(state.specimensV112??[]).find(item=>item.sourceId===state.runId+':'+corpse.id&&item.partId===part.partId)??make();
    const harvested=state.completedEventIds.includes(part.action+':'+corpse.id);
    const preview=harvested?undefined:options.specimenPreview?.(item);
    const prerequisite=claimLockedReason??ritePartLockedReasonV281(state,corpse,part.action)??options.sharedAnatomyLockedReasonV282?.(corpse,part.action)??(!options.flayingToolOwned?'Flaying Tool requis.':
      part.requiresFlay&&!corpse.flayed?'Dépecer d’abord.':'');
    const reason=prerequisite||ritePhysicalActionLockedReasonV77(state,corpse,part.action,options,item.methodV281,item.techniqueV281)||(options.acceptSpecimen?.(item)===true?'':
      preview?.accepted===false&&preview.reason?preview.reason:'Emport ou dépôt plein.');
    const methodsV281=HUNT_RITE_METHODS_V281.map(method=>{
      const methodItem=make(method);
      const methodPreview=harvested?undefined:options.specimenPreview?.(methodItem);
      const methodReason=prerequisite||ritePhysicalActionLockedReasonV77(state,corpse,part.action,options,method,methodItem.techniqueV281)||(options.acceptSpecimen?.(methodItem)===true?'':
        methodPreview?.accepted===false&&methodPreview.reason?methodPreview.reason:'Emport ou dépôt plein.');
      return {method,label:HUNT_RITE_METHOD_LABELS_V281[method],quality:methodItem.quality,
        seconds:riteOperationSecondsV77(part.action,corpse.sourceEnemyId,options.toolWorkMultiplier,method),
        available:methodReason==='',reason:methodReason,technique:methodItem.techniqueV281!,projectedLoad:methodPreview?.projectedLoad,anatomyV282:methodItem.anatomyV282};
    });
    return {action:part.action,partId:part.partId,label:part.label,quality:item.quality,anatomyV282:item.anatomyV282,
      seconds:riteOperationSecondsV77(part.action,corpse.sourceEnemyId,options.toolWorkMultiplier,defaultHuntRiteMethodV281(part.action)),massKg:item.massKg,volumeUnits:item.volumeUnits,
      available:reason==='',reason,harvested,projectedLoad:preview?.projectedLoad,methodsV281};
  });
  const condition=typeof options.toolCondition==='number'&&Number.isFinite(options.toolCondition)?Math.max(0,Math.min(100,options.toolCondition)):null;
  const toolWear=fieldToolWearPerUseV112(options.reinforcedTool===true);
  const operation=state.operation?.corpseId===corpse.id?state.operation:null;
  const operationUsesTool=!!operation&&(operation.action==='flay'||operation.action.startsWith('harvest-'));
  const operationDuration=operation?riteOperationSecondsV77(operation.action,corpse.sourceEnemyId):0;
  const actualDuration=operation?riteOperationSecondsV77(operation.action,corpse.sourceEnemyId,options.toolWorkMultiplier,operation.methodV281):0;
  const operationMultiplier=operationDuration>0?actualDuration/operationDuration:1;
  const operationLabel=operation?parts.find(part=>part.action===operation.action)?.label??
    ({analyze:'Analyser la proie',mark:'Marquer la proie',flay:'Dépecer la carcasse',hang:'Suspendre la carcasse',erase:'Effacer la trace'} as Partial<Record<HuntRiteActionV77,string>>)[operation.action]??'Geste rituel':'';
  const operationItem=operation?makeAnatomySpecimenV112(state.runId,corpse.id,corpse.sourceEnemyId,operation.action,corpse.integrity??100,corpse.analyzed,operation.methodV281,corpse.flayMethodV281,state.specimensV112,operation.anatomyV282!==undefined):null;
  return {sourceEnemyId:corpse.sourceEnemyId,flaySeconds:riteOperationSecondsV77('flay',corpse.sourceEnemyId,options.toolWorkMultiplier),flayMethodsV281,integrity:corpse.integrity??100,massKg:corpse.massKg??70,carrying,canCarry:carryLockedReason===null,
    carryLockedReason,worksiteLockedReason,tool:{owned:options.flayingToolOwned===true,condition,wearPerCompletion:toolWear,
      conditionAfterCompletion:condition===null?null:Math.max(0,condition-toolWear)},stock:{total:parts.length,remaining:parts.filter(part=>
        !ritePartLockedReasonV281(state,corpse,part.action)&&!options.sharedAnatomyLockedReasonV282?.(corpse,part.action)).length},
    canHang,hangSupportId:canHang?support!.id:null,hangReason:claimLockedReason??(corpse.protectedPrey||!corpse.worthy?'Le Code protège cette proie.':corpse.supportId?'Corps déjà suspendu.':!carrying?'Porter la carcasse jusqu’au crochet ; le dépeçage peut suivre la suspension.':worksiteLockedReason??(!support?'Pas de crochet libre et assez solide à portée.':'')),
    parts,corpseId:corpse.id,label:corpse.label,analyzed:corpse.analyzed,canAnalyze:analysisLockedReason===null,analysisLockedReason,claimLockedReason,markLockedReason,eraseLockedReason,
    fieldLoad:options.fieldLoad?.(),marked:corpse.marked,flayed:corpse.flayed,canFlay:flayLockedReason===null,flayLockedReason,open,
    ...(nextCorpse&&nextCorpse.id!==corpse.id?{nextCorpseId:nextCorpse.id}:{}),
    operation:operation?{action:operation.action,progress:Math.min(1,operation.elapsed/operationDuration),label:operationLabel,
      ...(operation.methodV281&&operation.techniqueV281?{methodV281:operation.methodV281,techniqueV281:operation.techniqueV281}:{}),
      ...(operationItem?{quality:operationItem.quality,anatomyV282:operationItem.anatomyV282}:{}),
      secondsTotal:actualDuration,secondsRemaining:Math.max(0,operationDuration-operation.elapsed)*operationMultiplier,
      toolWear:operationUsesTool?toolWear:0}:null,
    witnessCount:corpse.witnesses.length};
}
export {createRitesOfHuntV77};
