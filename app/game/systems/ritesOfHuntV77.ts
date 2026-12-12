import {normalizeFieldStashesV112,type FieldStashEntryV112} from "./fieldStashV112.ts";
import { anatomyPartV112, anatomyPartEligibleV112, anatomyPartsConflictV281, makeAnatomySpecimenV112 } from "./anatomyHarvestV112.ts";
import {anatomyFootprintV282,anatomyPartDescriptorV282,anatomyItemsConflictV282,normalizeAnatomyClaimV282,type AnatomyClaimV282} from "./anatomyProfilesV282.ts";
import type { FieldSpecimenV112 } from "./harvestInventoryV112";
import { CARCASS_HANG_DROP_V112 } from "./carcassSupportsV112.ts";
import { defaultHuntRiteMethodV281, HUNT_RITE_METHOD_TIME_V281, huntRiteWorkFamilyV281, isHuntRiteMethodV281,
  selectHuntRiteTechniqueV281, validHuntRiteMethodRecordV281, type HuntRiteMethodV281, type HuntRiteTechniqueV281 } from "./huntRiteMethodsV281.ts";
/** Original gameplay rules based on the user's Rites of the Hunt brief.
 * Numeric durations, fear, honor and eligibility are game adaptation, not canon.
 * The caller supplies real defeated actors, supports, line of sight and clock.
 * No inventory, rank, trophy or account state is granted by this module. */
export const HUNT_RITE_ACTIONS_V77 = ['analyze','mark','flay','hang','carry','drop','harvest-hide','harvest-tissue','harvest-bone','harvest-skull','harvest-head','harvest-spine','harvest-limb',
  'harvest-finger','harvest-ear','harvest-eye','harvest-tooth','harvest-hand','harvest-mandible','harvest-claw','harvest-horn','harvest-jaw','harvest-component','leave','erase'] as const;
export type HuntRiteActionV77 = typeof HUNT_RITE_ACTIONS_V77[number];
export interface RitePointV77 { readonly x:number; readonly y:number }
export interface RitePreyProofV77 extends RitePointV77 {
  readonly id:string; readonly sourceEnemyId:string; readonly label:string;
  readonly defeated:boolean; readonly active:boolean; readonly health:number;
  readonly kind:'human'|'beast'|'yautja'; readonly worthy:boolean;
  readonly protectedPrey:boolean; readonly defeatedAt:number;
  readonly integrity?:number; readonly massKg?:number;
  /** Another hunter's recorded take; an analysis does not transfer ownership. */
  readonly claimedBy?:string;
  readonly companionV282?:boolean;
}
export interface RiteSupportV77 extends RitePointV77 {
  readonly id:string; readonly suitable:boolean; readonly maximumMass:number;
}
/** Mutable physical anchor follows its one real dead actor. Proofs remain readonly. */
export interface RiteCorpseV77 {
  x:number; y:number;
  id:string; sourceEnemyId:string; label:string; kind:RitePreyProofV77['kind'];
  worthy:boolean; protectedPrey:boolean; defeatedAt:number;
  analyzed:boolean; marked:boolean; flayed:boolean; erased:boolean;
  supportId:string|null; hangingAt:RitePointV77|null;
  witnesses:string[];
  /** Fear at the actual discovery time; older runtime traces only caused eight. */
  witnessFear?:number[];
  integrity?:number; massKg?:number; hung?:boolean;
  claimedBy?:string;
  companionV282?:boolean;
  /** Completed preparation, never inferred for a historical flay receipt. */
  flayMethodV281?:HuntRiteMethodV281; flayTechniqueV281?:HuntRiteTechniqueV281;
  /** Cosmetic simulation timestamp; absent in legacy checkpoints. No reward authority. */
  suspendedAtV270?:number;
}
export interface RiteOperationV77 {
  corpseId:string; action:HuntRiteActionV77; elapsed:number;
  startHealth:number; supportId:string|null; confirmedDishonor:boolean;
  methodV281?:HuntRiteMethodV281; techniqueV281?:HuntRiteTechniqueV281;
  anatomyV282?:AnatomyClaimV282;
}
export type RiteWorksiteTargetV77 = Pick<RiteCorpseV77,'id'|'sourceEnemyId'|'x'|'y'>;
export interface RitesOfHuntV77 {
  version:1; runId:string; missionId:string; elapsed:number;
  corpses:RiteCorpseV77[]; operation:RiteOperationV77|null;
  honorDelta:number; awareness:number; fear:number;
  completedEventIds:string[];
  carryingCorpseId?:string|null; specimensV112?:FieldSpecimenV112[];
  stashedSpecimensV112?:FieldStashEntryV112[];
}
export interface RiteLiveContextV77 {
  readonly runId:string; readonly missionId:string; readonly actor:RitePointV77;
  readonly health:number; readonly suspended:boolean; readonly flayingToolOwned:boolean;
  readonly prey:readonly RitePreyProofV77[]; readonly supports:readonly RiteSupportV77[];
  readonly grounded?:boolean; readonly climbing?:boolean; readonly toolWorkMultiplier?:number;
  readonly acceptSpecimen?:(item:FieldSpecimenV112)=>boolean;
  /** Live collision result supplied by the world owner, never serialized. */
  readonly worksiteBlocked?:(corpse:RitePointV77)=>boolean;
  /** Tool contact comes from the same authored anatomy/rig as the renderer. */
  readonly worksiteReachable?:(corpse:RiteWorksiteTargetV77)=>boolean;
  /** Explicit gestures may target a different real part on a suspended body.
   * Legacy callers keep their original contact callback and timing. */
  readonly worksiteMethodReachableV281?:(corpse:RiteWorksiteTargetV77,action:HuntRiteActionV77,
    method:HuntRiteMethodV281,technique:HuntRiteTechniqueV281)=>boolean;
  /** Existing principal trophies share the same real anatomical stock. The
   * world owner derives this guard from its already serialized collected drops. */
  readonly sharedAnatomyLockedReasonV282?:(corpse:{id:string;sourceEnemyId:string},action:HuntRiteActionV77)=>string|null;
}
export interface RiteResultV77 { state:RitesOfHuntV77; accepted:boolean; message:string }
export const RITE_DURATIONS_V77:Readonly<Record<HuntRiteActionV77,number>>={analyze:1.4,mark:1,flay:3.2,hang:2.5,carry:0,drop:0,'harvest-hide':3.8,'harvest-tissue':2.6,'harvest-bone':3.4,'harvest-skull':4.2,'harvest-head':3.2,'harvest-spine':4.6,'harvest-limb':3.8,
  'harvest-finger':2.1,'harvest-ear':2.1,'harvest-eye':2.4,'harvest-tooth':1.9,'harvest-hand':3.3,'harvest-mandible':3.7,'harvest-claw':2.3,'harvest-horn':3.2,'harvest-jaw':3.4,'harvest-component':3.1,leave:0,erase:1.8};
/** One clock contract for rules, UI and visual work motion. Anatomy owns its
 * species-specific duration; only actual tool work is slowed by tool wear. */
export function riteOperationSecondsV77(action:HuntRiteActionV77,sourceEnemyId:string,toolWorkMultiplier=1,methodV281?:HuntRiteMethodV281):number {
  const duration=anatomyPartV112(sourceEnemyId,action)?.seconds??RITE_DURATIONS_V77[action];
  const usesTool=action==='flay'||action.startsWith('harvest-');
  const multiplier=usesTool&&Number.isFinite(toolWorkMultiplier)?Math.max(1,Math.min(1.65,toolWorkMultiplier)):1;
  return duration*multiplier*(usesTool&&isHuntRiteMethodV281(methodV281)?HUNT_RITE_METHOD_TIME_V281[methodV281]:1);
}
const idValid=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&!/[\u0000-\u001f]/.test(v);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e8;
const point=(v:unknown):v is RitePointV77=>!!v&&typeof v==='object'&&finite((v as RitePointV77).x)&&finite((v as RitePointV77).y);
const distance=(a:RitePointV77,b:RitePointV77)=>Math.hypot(a.x-b.x,a.y-b.y);
const result=(state:RitesOfHuntV77,accepted:boolean,message:string):RiteResultV77=>({state,accepted,message});
export function createRitesOfHuntV77(runId:string,missionId:string):RitesOfHuntV77 {
  if(!idValid(runId)||!idValid(missionId))throw new Error('Identité de chasse rituellement invalide.');
  return {version:1,runId,missionId,elapsed:0,corpses:[],operation:null,honorDelta:0,awareness:0,fear:0,completedEventIds:[],carryingCorpseId:null,specimensV112:[],stashedSpecimensV112:[]};
}
function owned(state:RitesOfHuntV77,context:RiteLiveContextV77){
  return state.runId===context.runId&&state.missionId===context.missionId&&point(context.actor)&&finite(context.health)&&context.health>0&&!context.suspended;
}
/** Materialise a corpse only from the actual defeated actor. Repeat callbacks
 * preserve all work and witnesses, rather than creating another reward source. */
export function registerRitePreyV77(state:RitesOfHuntV77,proof:RitePreyProofV77,context:RiteLiveContextV77):RiteResultV77 {
  if(!owned(state,context)||!proof.defeated||!proof.active||proof.health!==0||!point(proof)||!idValid(proof.id)||!idValid(proof.sourceEnemyId)
    ||!idValid(proof.label)||proof.claimedBy!==undefined&&!idValid(proof.claimedBy)||proof.companionV282!==undefined&&typeof proof.companionV282!=='boolean'||!finite(proof.defeatedAt)||proof.defeatedAt<0||!context.prey.some(p=>p===proof))
    return result(state,false,'Seule une proie réellement vaincue dans cette chasse laisse une trace.');
  if(state.corpses.some(c=>c.id===proof.id))return result(state,false,'Cette proie est déjà conservée.');
  if(state.corpses.length>=128)return result(state,false,'Le registre de cette chasse est plein ; aucune prise n’est effacée.');
  const corpse:RiteCorpseV77={id:proof.id,sourceEnemyId:proof.sourceEnemyId,label:proof.label,kind:proof.kind,x:proof.x,y:proof.y,
    worthy:proof.worthy,protectedPrey:proof.protectedPrey,defeatedAt:proof.defeatedAt,analyzed:false,marked:false,flayed:false,erased:false,supportId:null,hangingAt:null,witnesses:[],witnessFear:[],integrity:proof.integrity??100,massKg:proof.massKg??70,hung:false,
    ...(proof.claimedBy?{claimedBy:proof.claimedBy}:{}),...(proof.companionV282!==undefined?{companionV282:proof.companionV282}:{})};
  return result({...state,elapsed:Math.max(state.elapsed,proof.defeatedAt),corpses:[...state.corpses,corpse]},true,'Trace de chasse conservée ; aucun trophée encore prélevé.');
}
export function nearbyRiteCorpsesV77(state:RitesOfHuntV77,actor:RitePointV77):RiteCorpseV77[] {
  if(!point(actor))return [];
  return state.corpses.filter(c=>!c.erased&&distance(c,actor)<=88).sort((a,b)=>distance(a,actor)-distance(b,actor));
}
export function nearestRiteCorpseV77(state:RitesOfHuntV77,actor:RitePointV77):RiteCorpseV77|null {
  return nearbyRiteCorpsesV77(state,actor)[0]??null;
}
/** One prerequisite for the command and its preview. Depositing a specimen does
 * not undo its irreversible extraction or permit a later quality upgrade. */
export function riteAnalysisLockedReasonV77(state:RitesOfHuntV77,corpse:Pick<RiteCorpseV77,'id'|'analyzed'>):string|null {
  if((state.specimensV112??[]).some(item=>item.sourceId===state.runId+':'+corpse.id))
    return 'Analyse à effectuer avant tout prélèvement irréversible.';
  return corpse.analyzed?'Ce geste est déjà inscrit pour cette proie.':null;
}
/** Physical preparation, transport and extraction share the same live contract
 * in the menu, at admission, and on every work tick. Dropping remains possible. */
export function riteWorksiteLockedReasonV77(corpse:RitePointV77,
  context:Pick<RiteLiveContextV77,'grounded'|'climbing'|'worksiteBlocked'>):string|null {
  if(context.climbing===true)return 'Termine l’escalade et rejoins la proie sur un appui stable.';
  if(context.grounded===false)return 'Rejoins la proie sur un appui stable avant le geste.';
  if(context.worksiteBlocked?.(corpse)===true)return 'Un obstacle sépare la proie : rejoins son côté du passage.';
  return null;
}
export function ritePhysicalActionLockedReasonV77(state:Pick<RitesOfHuntV77,'carryingCorpseId'>,
  corpse:RiteWorksiteTargetV77,action:HuntRiteActionV77,
  context:Pick<RiteLiveContextV77,'grounded'|'climbing'|'worksiteBlocked'|'worksiteReachable'|'worksiteMethodReachableV281'>,
  methodV281?:HuntRiteMethodV281,techniqueV281?:HuntRiteTechniqueV281):string|null {
  // Observation needs a clear view; marking and removing a trace need the same
  // physical access as the other work. Releasing a carried body stays possible.
  if(action==='leave'||action==='drop')return null;
  if(action==='analyze')return context.worksiteBlocked?.(corpse)===true
    ? 'Un obstacle masque la proie : rejoins son côté du passage pour l’analyser.' : null;
  const worksite=riteWorksiteLockedReasonV77(corpse,context);
  if(worksite)return worksite;
  if((action==='flay'||action.startsWith('harvest-'))&&state.carryingCorpseId)
    return 'Dépose la carcasse pour libérer tes mains avant le geste.';
  if(action==='flay'||action.startsWith('harvest-')){
    if(methodV281&&techniqueV281&&context.worksiteMethodReachableV281){
      if(context.worksiteMethodReachableV281(corpse,action,methodV281,techniqueV281)===false)
        return 'Rapproche-toi de la prise : le geste doit atteindre la partie réelle.';
    }else if(context.worksiteReachable?.(corpse)===false)
      return 'Approche davantage la proie pour travailler à portée de l’outil.';
  }
  return null;
}
export function riteClaimLockedReasonV18(corpse:Pick<RiteCorpseV77,'claimedBy'|'companionV282'>,action:HuntRiteActionV77):string|null {
  if(corpse.companionV282&&!['analyze','leave','carry','drop'].includes(action))return 'Un compagnon ne peut pas devenir une prise.';
  return corpse.claimedBy&&action!=='analyze'&&action!=='leave'
    ? 'Cette prise revient à un compagnon. Aucun partage n’a été convenu.' : null;
}
/** A deposited trophy still consumes its real anatomical resources. The
 * combined skull/spine take is an alternative to head plus spine, not extra
 * stock to collect from the same body. Shared by preview, command and tick. */
export function ritePartLockedReasonV281(state:Pick<RitesOfHuntV77,'runId'|'specimensV112'|'completedEventIds'>,
  corpse:Pick<RiteCorpseV77,'id'|'sourceEnemyId'>,action:HuntRiteActionV77):string|null {
  const part=anatomyPartV112(corpse.sourceEnemyId,action);
  if(!part)return action.startsWith('harvest-')?'Cette anatomie ne permet pas ce prélèvement.':null;
  if(state.completedEventIds.includes(action+':'+corpse.id))return 'Déjà prélevé.';
  const previous=(state.specimensV112??[]).filter(item=>item.sourceId===state.runId+':'+corpse.id);
  const descriptor=anatomyPartDescriptorV282(corpse.sourceEnemyId,part.partId);
  if(descriptor){
    const footprint=anatomyFootprintV282(corpse.sourceEnemyId,part.partId,previous);
    if(footprint)return null;
    return 'Partie déjà emportée avec un prélèvement antérieur ; aucune ressource ne peut être prélevée deux fois.';
  }
  const conflict=previous.find(item=>anatomyPartsConflictV281(item.partId,part.partId));
  return conflict?'Partie déjà utilisée par « '+conflict.label+' » ; aucun second trophée identique.':null;
}
export function startHuntRiteV77(state:RitesOfHuntV77,corpseId:string,action:HuntRiteActionV77,context:RiteLiveContextV77,
  options:{supportId?:string;confirmDishonor?:boolean;methodV281?:HuntRiteMethodV281}={}):RiteResultV77 {
  const corpse=state.corpses.find(c=>c.id===corpseId),proof=context.prey.find(p=>p.id===corpseId);
  if(!owned(state,context)||state.operation||!HUNT_RITE_ACTIONS_V77.includes(action)||!corpse||corpse.erased||!proof?.defeated||proof.health!==0
    ||corpse.claimedBy!==proof.claimedBy||(corpse.companionV282===true)!==(proof.companionV282===true)
    ||distance(corpse,context.actor)>88)return result(state,false,'Approche la proie vaincue et termine le geste précédent.');
  if(options.methodV281!==undefined&&(!isHuntRiteMethodV281(options.methodV281)||!huntRiteWorkFamilyV281(action)))
    return result(state,false,'Méthode de prélèvement incompatible avec ce geste.');
  const methodV281=options.methodV281??defaultHuntRiteMethodV281(action);
  const techniqueV281=methodV281?selectHuntRiteTechniqueV281(state.runId+':'+corpse.id,action,methodV281):null;
  const physicalReason=riteClaimLockedReasonV18(corpse,action)??ritePhysicalActionLockedReasonV77(state,corpse,action,context,methodV281,techniqueV281??undefined);
  if(physicalReason)return result(state,false,physicalReason);
  if(corpse.supportId&&['hang','carry'].includes(action))return result(state,false,'La proie est suspendue ; aucun second corps ne peut être créé.');
  if(action==='drop'){
    if(state.carryingCorpseId!==corpse.id)return result(state,false,'Aucune carcasse portée.');
    return result({...state,carryingCorpseId:null},true,'Carcasse déposée ; elle reprend sa chute sur le terrain réel.');
  }
  if(action==='carry'){
    if(state.carryingCorpseId||context.grounded===false||context.climbing===true||(corpse.massKg??70)>170)
      return result(state,false,'Garde les mains libres et un appui : un corps de 170 kg au maximum.');
    return result({...state,carryingCorpseId:corpse.id},true,'Carcasse saisie. Marche au sol jusqu’au crochet ; dépose-la avant combat ou escalade.');
  }
  if(action==='leave')return result(state.carryingCorpseId===corpse.id?{...state,carryingCorpseId:null}:state,true,'La proie reste sur place ; aucune récompense ajoutée.');
  const analysisLockedReason=action==='analyze'?riteAnalysisLockedReasonV77(state,corpse):null;
  if(analysisLockedReason)return result(state,false,analysisLockedReason);
  if(action==='mark'&&corpse.marked||action==='flay'&&corpse.flayed)
    return result(state,false,'Ce geste est déjà inscrit pour cette proie.');
  if(action==='flay'&&!context.flayingToolOwned)return result(state,false,'Le Flaying Tool acquis est nécessaire ; les lames de poignet ne le remplacent pas.');
  if((action==='flay'||action==='hang')&&(corpse.protectedPrey||!corpse.worthy)&&!options.confirmDishonor)
    return result(state,false,'Proie indigne ou protégée : confirme explicitement la violation du Code.');
  const part=anatomyPartV112(corpse.sourceEnemyId,action);
  if(part&&!anatomyPartEligibleV112(part,corpse)||action.startsWith('harvest-')&&
    (!part||!proof.active||proof.sourceEnemyId!==corpse.sourceEnemyId||!anatomyPartEligibleV112(part,proof)))
    return result(state,false,'Ce prélèvement ne respecte pas l’anatomie ou le statut de cette proie.');
  if(action.startsWith('harvest-')&&(!part||!context.flayingToolOwned||part.requiresFlay&&!corpse.flayed||
    state.carryingCorpseId||context.grounded===false||context.climbing===true||state.completedEventIds.includes(action+':'+corpse.id)))
    return result(state,false,'Partie absente, déjà prélevée ou geste indisponible : outil, appui et préparation nécessaires.');
  const partLockedReason=ritePartLockedReasonV281(state,corpse,action)??
    (part?context.sharedAnatomyLockedReasonV282?.(corpse,action):null);
  if(partLockedReason)return result(state,false,partLockedReason);
  const specimen=part?makeAnatomySpecimenV112(state.runId,corpse.id,corpse.sourceEnemyId,action,corpse.integrity??100,corpse.analyzed,methodV281,corpse.flayMethodV281,state.specimensV112):null;
  if(part&&!specimen)return result(state,false,'Les parties nécessaires ne sont plus présentes sur ce corps.');
  if(specimen&&context.acceptSpecimen?.(specimen)!==true)return result(state,false,'Emport plein ; la partie reste sur le corps. Dépose une prise avant de recommencer.');
  const support=options.supportId?context.supports.find(s=>s.id===options.supportId):null;
  if(action==='hang'&&(state.carryingCorpseId!==corpse.id||!support?.suitable||support.maximumMass<(corpse.massKg??70)||state.corpses.some(c=>!c.erased&&c.id!==corpse.id&&c.supportId===support.id)||distance(support,context.actor)>180||corpse.y-support.y<90||context.grounded===false||context.climbing===true))
    return result(state,false,'La suspension exige le corps porté et un véritable appui élevé à portée.');
  return result({...state,operation:{corpseId,action,elapsed:0,startHealth:context.health,supportId:action==='hang'?support!.id:null,
    confirmedDishonor:options.confirmDishonor===true,
    ...(specimen?.anatomyV282?{anatomyV282:specimen.anatomyV282}:{}),
    ...(methodV281&&techniqueV281?{methodV281,techniqueV281}:{})}},true,'Le geste prend du temps ; la chasse continue autour de toi.');
}
/** Pausing preserves exact identity and elapsed time. Damage, lost owner,
 * departure or altered support abort the operation without its completion. */
export function stepHuntRiteV77(state:RitesOfHuntV77,delta:number,context:RiteLiveContextV77):RiteResultV77 {
  if(context.suspended)return result(state,false,'Chasse suspendue.');
  if(!finite(delta)||delta<0||delta>0.1||!owned(state,context))return result(state,false,'Temps ou propriétaire de chasse invalide.');
  const next={...state,elapsed:state.elapsed+delta};
  if(!state.operation)return result(next,false,'Aucun geste en cours.');
  const operation=state.operation,corpse=state.corpses.find(c=>c.id===operation.corpseId),proof=context.prey.find(p=>p.id===operation.corpseId);
  const support=operation.supportId?context.supports.find(s=>s.id===operation.supportId):null;
  const physicalReason=corpse?riteClaimLockedReasonV18(corpse,operation.action)??ritePartLockedReasonV281(state,corpse,operation.action)??
    (operation.action.startsWith('harvest-')?context.sharedAnatomyLockedReasonV282?.(corpse,operation.action):null)??
    ritePhysicalActionLockedReasonV77(state,corpse,operation.action,context,operation.methodV281,operation.techniqueV281):null;
  if(physicalReason)return result({...next,operation:null},false,'Rite interrompu : '+physicalReason+' Aucun prélèvement ni usure.');
  if(!corpse||corpse.erased||!proof?.defeated||proof.health!==0||context.health<operation.startHealth||distance(corpse,context.actor)>88
    ||corpse.claimedBy!==proof.claimedBy||(corpse.companionV282===true)!==(proof.companionV282===true)
    ||['flay','hang'].includes(operation.action)&&(corpse.protectedPrey||!corpse.worthy)&&!operation.confirmedDishonor
    ||(['flay','hang'].includes(operation.action)||operation.action.startsWith('harvest-'))&&(context.grounded===false||context.climbing===true)
    ||(operation.action==='flay'||operation.action.startsWith('harvest-'))&&!context.flayingToolOwned
    ||operation.action==='hang'&&(!support?.suitable||support.maximumMass<(corpse.massKg??70)||state.carryingCorpseId!==corpse.id||
      distance(support,context.actor)>180||state.corpses.some(c=>!c.erased&&c.id!==corpse.id&&c.supportId===support.id)))
    return result({...next,operation:null},false,'Rite interrompu : aucune completion, aucune récompense.');
  const livePart=anatomyPartV112(corpse.sourceEnemyId,operation.action);
  if(operation.action.startsWith('harvest-')&&(!livePart||!proof.active||proof.sourceEnemyId!==corpse.sourceEnemyId||
    !anatomyPartEligibleV112(livePart,corpse)||!anatomyPartEligibleV112(livePart,proof)))
    return result({...next,operation:null},false,'Rite interrompu : cette proie ne permet pas ce prélèvement. Aucun prélèvement ni usure.');
  if(operation.anatomyV282&&(!livePart||JSON.stringify(operation.anatomyV282)!==JSON.stringify(anatomyFootprintV282(corpse.sourceEnemyId,livePart.partId,
    (state.specimensV112??[]).filter(item=>item.sourceId===state.runId+':'+corpse.id)))))
    return result({...next,operation:null},false,'Rite interrompu : les parties disponibles ont changé. Aucun prélèvement ni usure.');
  const duration=riteOperationSecondsV77(operation.action,corpse.sourceEnemyId);
  const actualDuration=riteOperationSecondsV77(operation.action,corpse.sourceEnemyId,context.toolWorkMultiplier,operation.methodV281);
  const elapsed=operation.elapsed+delta/(actualDuration/duration);
  if(elapsed+1e-9<duration)return result({...next,operation:{...operation,elapsed}},false,'Geste en cours.');
  const eventId=operation.action+':'+corpse.id;
  const alreadyCompleted=state.completedEventIds.includes(eventId);
  // A vanished support can release an already staged body. Hauling that same
  // body onto a valid socket is physical work again, not a second ritual claim.
  // Admission and every work tick above still require the carried real corpse.
  if(alreadyCompleted&&operation.action!=='hang')return result({...next,operation:null},false,'Geste déjà confirmé.');
  const changed={...corpse,witnesses:[...corpse.witnesses],witnessFear:[...(corpse.witnessFear??corpse.witnesses.map(()=>8))]};
  if(operation.action==='analyze')changed.analyzed=true;
  if(operation.action==='mark')changed.marked=true;
  if(operation.action==='flay'){
    changed.flayed=true;
    if(operation.methodV281&&operation.techniqueV281){changed.flayMethodV281=operation.methodV281;changed.flayTechniqueV281=operation.techniqueV281;}
  }
  if(operation.action==='erase'){
    changed.erased=true;
    // The historical hang keeps its receipt and witnesses. Removing the body
    // releases the present socket instead of leaving an invisible occupant.
    if(changed.supportId)changed.hung=true;
    changed.supportId=null;changed.hangingAt=null;
  }
  if(operation.action==='hang'){changed.supportId=support!.id;changed.hangingAt={x:support!.x,y:support!.y};changed.x=support!.x;changed.y=support!.y+CARCASS_HANG_DROP_V112;changed.hung=true;changed.suspendedAtV270=next.elapsed;}
  const part=anatomyPartV112(corpse.sourceEnemyId,operation.action);
  const specimen=part?makeAnatomySpecimenV112(state.runId,corpse.id,corpse.sourceEnemyId,operation.action,corpse.integrity??100,corpse.analyzed,operation.methodV281,corpse.flayMethodV281,state.specimensV112,
    operation.anatomyV282!==undefined):null;
  if(operation.action.startsWith('harvest-')&&(!specimen||context.acceptSpecimen?.(specimen)!==true))
    return result({...next,operation:null},false,'Emport changé : partie conservée sur la carcasse, aucun coût ni prélèvement.');
  const specimensV112=specimen?[...(state.specimensV112??[]),specimen]:(state.specimensV112??[]);
  const violation=!alreadyCompleted&&(operation.action==='flay'||operation.action==='hang')&&(corpse.protectedPrey||!corpse.worthy);
  const honorDelta=state.honorDelta+(violation?-15:0);
  return result({...next,operation:null,honorDelta,specimensV112,carryingCorpseId:operation.action==='hang'||operation.action==='erase'&&state.carryingCorpseId===corpse.id?null:state.carryingCorpseId??null,corpses:state.corpses.map(c=>c.id===changed.id?changed:c),completedEventIds:alreadyCompleted?state.completedEventIds:[...state.completedEventIds,eventId]},true,
    alreadyCompleted?'Carcasse raccrochée ; la trace du rite reste conservée.':violation?'Violation du Code enregistrée ; aucun rang ou butin accordé.':'Geste inscrit dans la trace de cette chasse.');
}
export function discoverHuntRiteV77(state:RitesOfHuntV77,corpseId:string,witness:{id:string;kind:RitePreyProofV77['kind'];position:RitePointV77;alive:boolean;lineOfSight:boolean},
  context:RiteLiveContextV77):RiteResultV77 {
  const corpse=state.corpses.find(c=>c.id===corpseId),at=corpse?.hangingAt??corpse;
  if(!owned(state,context)||!corpse||corpse.erased||!at||!idValid(witness.id)||!witness.alive||witness.kind==='beast'||!witness.lineOfSight
    ||!point(witness.position)||distance(at,witness.position)>480||corpse.witnesses.includes(witness.id)||corpse.witnesses.length>=64
    ||(!corpse.marked&&!corpse.flayed&&!corpse.supportId))return result(state,false,'Aucune découverte nouvelle de mise en scène.');
  const fear=corpse.supportId?35:corpse.flayed?20:8;
  return result({...state,fear:Math.min(100,state.fear+fear),awareness:Math.min(100,state.awareness+(corpse.supportId?20:8)),
    corpses:state.corpses.map(c=>c.id===corpseId?{...c,witnesses:[...c.witnesses,witness.id],witnessFear:[...(c.witnessFear??c.witnesses.map(()=>8)),fear]}:c)},true,
    'La mise en scène a été découverte : terreur et vigilance augmentent ensemble.');
}
/** Legacy absence creates no historic corpses. Malformed/future payloads fail
 * closed; cross-check against real saved defeated actors belongs to the caller. */
export function normalizeRitesOfHuntV77(raw:unknown,runId:string,missionId:string):RitesOfHuntV77|null {
  if(raw===undefined)return createRitesOfHuntV77(runId,missionId);
  if(!raw||typeof raw!=='object')return null;
  const s=raw as RitesOfHuntV77;
  if(s.version!==1||s.runId!==runId||s.missionId!==missionId||!finite(s.elapsed)||s.elapsed<0||!finite(s.honorDelta)||s.honorDelta>0
    ||!finite(s.awareness)||s.awareness<0||s.awareness>100||!finite(s.fear)||s.fear<0||s.fear>100||!Array.isArray(s.corpses)||s.corpses.length>128
    ||!Array.isArray(s.completedEventIds)||s.completedEventIds.length>1024||s.completedEventIds.some(id=>typeof id!=='string'||id.length>256)
    ||new Set(s.completedEventIds).size!==s.completedEventIds.length)return null;
  for(const c of s.corpses){if(!c||!point(c)||!idValid(c.id)||!idValid(c.sourceEnemyId)||!idValid(c.label)||!['human','beast','yautja'].includes(c.kind)
    ||c.companionV282!==undefined&&(typeof c.companionV282!=='boolean'||c.companionV282&&(c.marked||c.flayed||c.erased||c.hung||!!c.supportId))
    ||c.claimedBy!==undefined&&(!idValid(c.claimedBy)||c.marked||c.flayed||c.erased||c.hung||!!c.supportId||s.carryingCorpseId===c.id)
    ||!finite(c.defeatedAt)||c.defeatedAt<0||c.defeatedAt>s.elapsed||['worthy','protectedPrey','analyzed','marked','flayed','erased'].some(k=>typeof c[k as keyof RiteCorpseV77]!=='boolean')
    ||!Array.isArray(c.witnesses)||c.witnesses.length>64||c.witnesses.some(id=>!idValid(id))||new Set(c.witnesses).size!==c.witnesses.length
    ||c.witnessFear!==undefined&&(!Array.isArray(c.witnessFear)||c.witnessFear.length!==c.witnesses.length||c.witnessFear.some(value=>value!==8&&value!==20&&value!==35||value===20&&!c.flayed||value===35&&!c.supportId&&!c.hung))
    ||c.integrity!==undefined&&(!finite(c.integrity)||c.integrity<0||c.integrity>100)||c.massKg!==undefined&&(!finite(c.massKg)||c.massKg<12||c.massKg>300)||c.hung!==undefined&&typeof c.hung!=='boolean'
    ||!validHuntRiteMethodRecordV281(s.runId+':'+c.id,'flay',c.flayMethodV281,c.flayTechniqueV281)
    ||c.flayMethodV281!==undefined&&!c.flayed
    ||c.suspendedAtV270!==undefined&&(!finite(c.suspendedAtV270)||c.suspendedAtV270<0||c.suspendedAtV270>s.elapsed||!c.hung)
    ||c.supportId!==null&&!idValid(c.supportId)||c.hangingAt!==null&&!point(c.hangingAt)||!!c.supportId!==!!c.hangingAt)return null;}
  if(new Set(s.corpses.map(c=>c.id)).size!==s.corpses.length)return null;
  if(s.specimensV112!==undefined&&(!Array.isArray(s.specimensV112)||s.specimensV112.length>384||s.specimensV112.some(i=>!i||typeof i!=='object'||!idValid(i.id))||new Set(s.specimensV112.map(i=>i.id)).size!==s.specimensV112.length))return null;
  if(!normalizeFieldStashesV112(s.stashedSpecimensV112,s.specimensV112??[]))return null;
  const expectedEvents=s.corpses.flatMap(c=>[
    ...(c.analyzed?['analyze:'+c.id]:[]),...(c.marked?['mark:'+c.id]:[]),
    ...(c.flayed?['flay:'+c.id]:[]),...(c.hung||c.supportId?['hang:'+c.id]:[]),...(c.erased?['erase:'+c.id]:[]),
    ...(s.specimensV112??[]).filter(item=>item.sourceId===s.runId+':'+c.id).map(item=>'harvest-'+item.partId+':'+c.id),
  ]).sort();
  if(expectedEvents.length!==s.completedEventIds.length||expectedEvents.some((id,index)=>id!==[...s.completedEventIds].sort()[index]))return null;
  if(s.carryingCorpseId!==undefined&&s.carryingCorpseId!==null&&(!idValid(s.carryingCorpseId)||!s.corpses.some(c=>c.id===s.carryingCorpseId&&!c.erased&&!c.supportId&&(c.massKg??70)<=170)))return null;
  for(const [index,item] of (s.specimensV112??[]).entries()){
    const corpse=s.corpses.find(c=>s.runId+':'+c.id===item.sourceId);
    const part=corpse?anatomyPartV112(corpse.sourceEnemyId,'harvest-'+item.partId):null;
    const expected=corpse&&part?makeAnatomySpecimenV112(s.runId,corpse.id,corpse.sourceEnemyId,part.action,corpse.integrity??100,corpse.analyzed,item.methodV281,corpse.flayMethodV281,
      (s.specimensV112??[]).slice(0,index),item.anatomyV282!==undefined):null;
    const claim=item.anatomyV282===undefined?undefined:normalizeAnatomyClaimV282(item.speciesId,item.partId,item.anatomyV282);
    if(!expected||!part||!corpse||corpse.claimedBy||!anatomyPartEligibleV112(part,corpse)||
      !validHuntRiteMethodRecordV281(item.sourceId,part.action,item.methodV281,item.techniqueV281)||
      item.flayMethodV281!==expected.flayMethodV281||
      item.anatomyV282!==undefined&&!claim||JSON.stringify(claim)!==JSON.stringify(expected.anatomyV282)||
      Object.keys(expected).some(key=>key!=='anatomyV282'&&item[key as keyof FieldSpecimenV112]!==expected[key as keyof FieldSpecimenV112])||part.requiresFlay&&!corpse.flayed||
      (s.specimensV112??[]).slice(0,index).some(other=>other.sourceId===item.sourceId&&anatomyItemsConflictV282(other,item)))return null;
  }
  if(s.operation!==null){const o=s.operation;if(!o||!idValid(o.corpseId)||!s.corpses.some(c=>c.id===o.corpseId)||!HUNT_RITE_ACTIONS_V77.includes(o.action)
    ||riteClaimLockedReasonV18(s.corpses.find(c=>c.id===o.corpseId)!,o.action)!==null
    ||['flay','hang'].includes(o.action)&&s.corpses.some(c=>c.id===o.corpseId&&(c.protectedPrey||!c.worthy))&&!o.confirmedDishonor
    ||!validHuntRiteMethodRecordV281(s.runId+':'+o.corpseId,o.action,o.methodV281,o.techniqueV281)
    ||['leave','carry','drop'].includes(o.action)||!finite(o.elapsed)||o.elapsed<0||o.elapsed>=riteOperationSecondsV77(o.action,s.corpses.find(c=>c.id===o.corpseId)!.sourceEnemyId)||!finite(o.startHealth)||o.startHealth<=0
    ||typeof o.confirmedDishonor!=='boolean'||o.supportId!==null&&!idValid(o.supportId)||o.action==='hang'&&!o.supportId||o.action!=='hang'&&o.supportId!==null)return null;
    if(o.action.startsWith('harvest-')){
      const corpse=s.corpses.find(c=>c.id===o.corpseId)!,part=anatomyPartV112(corpse.sourceEnemyId,o.action);
      if(!part||!anatomyPartEligibleV112(part,corpse)||part.requiresFlay&&!corpse.flayed||corpse.erased||s.carryingCorpseId||ritePartLockedReasonV281(s,corpse,o.action))return null;
      const expected=anatomyFootprintV282(corpse.sourceEnemyId,part.partId,(s.specimensV112??[]).filter(item=>item.sourceId===s.runId+':'+corpse.id));
      const claim=o.anatomyV282===undefined?undefined:normalizeAnatomyClaimV282(corpse.sourceEnemyId,part.partId,o.anatomyV282);
      if(part.requiresAnatomyV282&&!claim||o.anatomyV282!==undefined&&(!claim||JSON.stringify(claim)!==JSON.stringify(expected)))return null;
    }else if(o.anatomyV282!==undefined){return null;
    }
  }
  const restored=JSON.parse(JSON.stringify(s)) as RitesOfHuntV77;
  for(const item of restored.specimensV112??[])if(item.anatomyV282)
    item.anatomyV282=normalizeAnatomyClaimV282(item.speciesId,item.partId,item.anatomyV282)!;
  if(restored.operation?.anatomyV282){const corpse=restored.corpses.find(c=>c.id===restored.operation!.corpseId)!;
    restored.operation.anatomyV282=normalizeAnatomyClaimV282(corpse.sourceEnemyId,restored.operation.action.slice(8),restored.operation.anatomyV282)!;}
  // Only after every identity/receipt/shape check above: an admitted older
  // attachment proves the historic hang even when its optional flag is absent.
  // Preserve that fact before the real socket can disappear, without inferring
  // fresh motion/blood timestamps or manufacturing a receipt from the flag.
  for(const corpse of restored.corpses)if(corpse.supportId){
    corpse.hung=true;
    // Older valid saves could also retain their physical attachment after erase.
    if(corpse.erased){corpse.supportId=null;corpse.hangingAt=null;}
  }
  return restored;
}
