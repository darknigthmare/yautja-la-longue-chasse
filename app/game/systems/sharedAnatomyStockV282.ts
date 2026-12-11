import {anatomyPartDescriptorV282,type AnatomyClaimItemV282} from './anatomyProfilesV282.ts';

export interface SharedAnatomySourceV282 {id:string;sourceEnemyId:string}
export interface SharedAnatomyTrophyDropV282 {
  enemyRuntimeId:string;sourceEnemyId:string;collected:boolean;
  claim:{definitionId:string;sourceEnemyId?:string};
}
export interface SharedAnatomyOverlapV282 {
  speciesId:string;definitionId:string;resourceIds:readonly string[];
}
export interface SharedAnatomyCollisionV282 {
  sourceId:string;speciesId:string;definitionId:string;partId:string;resourceIds:string[];
}

const overlap=(speciesId:string,definitionId:string,...resourceIds:string[]):SharedAnatomyOverlapV282=>
  Object.freeze({speciesId,definitionId,resourceIds:Object.freeze(resourceIds.sort())});

/** These exact V18 objects overlap the selected V282 slots. Historical V18
 * partId/objectKind are deliberately not classification evidence: equipment
 * can be labelled skull, while a real anatomical piece can be insignia.
 *
 * Xenomorph head shells include the crown/dome. Their internal jaw and its
 * selected tooth remain separate: the inspected V18 face only establishes
 * external dentition. The Hell-Hound and Reed-Cat assets show the lower jaw.
 * The chosen macaque canine, alar claw and left horn fragment are local stock
 * selections within the corresponding authored V18 trophy, not lore claims.
 * Upper cranial/teeth assets of Dust-Jackal, Mist-Pouncer and Razor-Shark do
 * not consume their V282 lower mandibular segment or its selected tooth. */
export const SHARED_ANATOMY_TROPHIES_V282:readonly SharedAnatomyOverlapV282[]=Object.freeze([
  overlap('xeno-drone','enemy-trophy-dome-cranien','xeno-head-shell'),
  overlap('xeno-praetorian','enemy-trophy-couronne-chitineuse','xeno-head-shell'),
  overlap('oseris-iv--jungle-xeno-scout','enemy-trophy-dome-cranien-mouchete','xeno-head-shell'),
  overlap('nivalis-k--frost-xeno','enemy-trophy-dome-cranien-givre','xeno-head-shell'),
  overlap('cinder-12--scorch-xeno','enemy-trophy-dome-cranien-carbonise','xeno-head-shell'),
  overlap('pelagos-m--swimmer-xeno','enemy-trophy-dome-hydrodynamique','xeno-head-shell'),
  overlap('mycora-v--fungal-xeno','enemy-trophy-dome-a-fructifications','xeno-head-shell'),
  overlap('acheron-sigma--temple-xeno','enemy-trophy-dome-incruste','xeno-head-shell'),
  overlap('common--wandering-xeno-drone','enemy-trophy-dome-cranien-intact','xeno-head-shell'),
  overlap('hell-hound-stalker','enemy-trophy-crane-canin-a-crete','jaw-core','selected-tooth'),
  overlap('cinder-12--hell-hound-stalker','enemy-trophy-crane-canin-a-crete','jaw-core','selected-tooth'),
  overlap('naraka-delta--reed-cat','enemy-trophy-crocs-rainures','jaw-core','selected-tooth'),
  overlap('oseris-iv--thunder-macaque','enemy-trophy-canines-du-dominant','selected-tooth'),
  overlap('canopy-razorwing','enemy-trophy-serre-membraneuse','left-selected-claw'),
  overlap('oseris-iv--canopy-razorwing','enemy-trophy-serre-membraneuse','left-selected-claw'),
  overlap('nivalis-k--glacier-ram','enemy-trophy-corne-stratifiee','left-horn-fragment'),
  overlap('cinder-12--basalt-ram','enemy-trophy-corne-de-basalte','left-horn-fragment'),
  overlap('serekh-9--salt-ram','enemy-trophy-cornes-de-sel-noir','left-horn-fragment'),
]);

export function sharedAnatomyOverlapV282(speciesId:string,definitionId:string):SharedAnatomyOverlapV282|null {
  return SHARED_ANATOMY_TROPHIES_V282.find(entry=>entry.speciesId===speciesId&&entry.definitionId===definitionId)??null;
}
function dropOverlap(drop:SharedAnatomyTrophyDropV282):SharedAnatomyOverlapV282|null {
  if(!drop.enemyRuntimeId||drop.claim.sourceEnemyId!==undefined&&drop.claim.sourceEnemyId!==drop.sourceEnemyId)return null;
  // Early checkpoints may omit claim.sourceEnemyId. Their exact definition
  // and explicit drop source still identify the same authored physical part.
  return sharedAnatomyOverlapV282(drop.sourceEnemyId,drop.claim.definitionId);
}
function specimenOverlap(entry:SharedAnatomyOverlapV282,item:AnatomyClaimItemV282):string[] {
  const resources=item.anatomyV282?.resourceIds??anatomyPartDescriptorV282(item.speciesId,item.partId)?.resourceIds??[];
  return entry.resourceIds.filter(id=>resources.includes(id));
}

/** Live callback for preview, admission and every tick. A spawned but unclaimed
 * V18 drop consumes nothing. No item or reward is created by this guard. */
export function sharedAnatomyFieldLockedReasonV282(runId:string,corpse:SharedAnatomySourceV282,action:string,
  drops:readonly SharedAnatomyTrophyDropV282[]):string|null {
  if(!runId||!action.startsWith('harvest-'))return null;
  const part=anatomyPartDescriptorV282(corpse.sourceEnemyId,action.slice('harvest-'.length));
  if(!part)return null;
  const conflict=drops.some(drop=>{
    if(drop.collected!==true||drop.enemyRuntimeId!==corpse.id||drop.sourceEnemyId!==corpse.sourceEnemyId)return false;
    const entry=dropOverlap(drop);
    return !!entry&&entry.resourceIds.some(id=>part.resourceIds.includes(id));
  });
  return conflict?'Cette partie a déjà été emportée avec le trophée secondaire de cette proie.':null;
}

/** The source ledger retains items left on the ground or delivered to the
 * workshop. Callers must pass that ledger, never only the carried bag. */
export function sharedAnatomyTrophyLockedReasonV282(runId:string,drop:SharedAnatomyTrophyDropV282,
  specimens:readonly AnatomyClaimItemV282[]):string|null {
  const entry=dropOverlap(drop);
  if(!runId||!entry)return null;
  const sourceId=runId+':'+drop.enemyRuntimeId;
  return specimens.some(item=>item.sourceId===sourceId&&item.speciesId===drop.sourceEnemyId&&specimenOverlap(entry,item).length>0)
    ?'Cette partie a déjà été emportée par un prélèvement anatomique sur cette proie.':null;
}

/** Diagnostic only. Do not reject an old checkpoint or erase historical
 * rewards on this result: load it, then use the two guards for future access.
 * New V282 captures can assert this invariant before committing a snapshot. */
export function sharedAnatomyCollisionsV282(runId:string,drops:readonly SharedAnatomyTrophyDropV282[],
  specimens:readonly AnatomyClaimItemV282[]):SharedAnatomyCollisionV282[] {
  if(!runId)return [];
  return drops.flatMap(drop=>{
    const entry=drop.collected===true?dropOverlap(drop):null;if(!entry)return [];
    const sourceId=runId+':'+drop.enemyRuntimeId;
    return specimens.flatMap(item=>{
      if(item.sourceId!==sourceId||item.speciesId!==drop.sourceEnemyId)return [];
      const resourceIds=specimenOverlap(entry,item);
      return resourceIds.length?[{sourceId,speciesId:drop.sourceEnemyId,definitionId:entry.definitionId,partId:item.partId,resourceIds}]:[];
    });
  });
}
export function sharedAnatomyStockValidV282(runId:string,drops:readonly SharedAnatomyTrophyDropV282[],
  specimens:readonly AnatomyClaimItemV282[]):boolean {
  return sharedAnatomyCollisionsV282(runId,drops,specimens).length===0;
}
