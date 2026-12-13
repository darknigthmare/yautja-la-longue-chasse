import type { FieldSpecimenV112 } from "./harvestInventoryV112";
import { defaultHuntRiteMethodV281, selectHuntRiteTechniqueV281, type HuntRiteMethodV281 } from "./huntRiteMethodsV281.ts";

import {LEGACY_ANATOMY_CATALOGUE_V112, type AnatomyActionV112, type AnatomyPartV112} from "./anatomyCatalogueDataV282.ts";
import {ANATOMY_PROFILES_V282, ANATOMY_ADDED_PART_IDS_V282, anatomyProfileForSpeciesV282, anatomyPartDescriptorV282,
  anatomyFootprintV282, anatomyPartialMeasuresV282} from "./anatomyProfilesV282.ts";
export {HUMAN_SKULL_PREY_IDS_V270} from "./anatomyCatalogueDataV282.ts";
export type {AnatomyActionV112, AnatomyPartV112} from "./anatomyCatalogueDataV282.ts";
/** Existing definitions retain their values. New parts come only from an exact
 * reviewed profile and retain its actor-kind and worthy-prey requirements. */
export const ANATOMY_CATALOGUE_V112:Readonly<Record<string,readonly AnatomyPartV112[]>>=Object.freeze(Object.fromEntries(
  [...new Set([...Object.keys(LEGACY_ANATOMY_CATALOGUE_V112),...ANATOMY_PROFILES_V282.flatMap(p=>p.speciesIds)])].map(speciesId=>{
    const old=LEGACY_ANATOMY_CATALOGUE_V112[speciesId]??[],profile=anatomyProfileForSpeciesV282(speciesId);
    const added=(profile?.parts??[]).filter(p=>p.harvest&&!old.some(existing=>existing.partId===p.partId)).map(p=>Object.freeze({
      action:p.action as AnatomyActionV112,partId:p.partId,...p.harvest!,requiresWorthy:true as const,requiredKind:profile!.kind,requiresAnatomyV282:true as const,
    }));
    return [speciesId,Object.freeze([...old,...added])];
  })
));
export function anatomyPartsV112(speciesId:string):readonly AnatomyPartV112[] {
  return Object.prototype.hasOwnProperty.call(ANATOMY_CATALOGUE_V112, speciesId) ? ANATOMY_CATALOGUE_V112[speciesId] : [];
}
export function anatomyPartV112(speciesId:string, action:string):AnatomyPartV112|null {
  return anatomyPartsV112(speciesId).find(part=>part.action===action) ?? null;
}
/** All historical fauna parts keep their existing contract. Human trophy
 * anatomy also requires the real, worthy and unprotected combatant proof. */
export function anatomyPartEligibleV112(part:AnatomyPartV112,
  prey:{kind:string;worthy:boolean;protectedPrey:boolean;companionV282?:boolean}):boolean {
  return prey.companionV282!==true&&(!part.requiresWorthyHuman || prey.kind==="human"&&prey.worthy===true&&prey.protectedPrey===false)
    &&(!part.requiresWorthy||prey.worthy===true&&prey.protectedPrey===false)&&(!part.requiredKind||part.requiredKind===prey.kind);
}
export function isStrictAnatomyPartV281(partId:string):boolean {
  return ['skull','head','spine','limb',...ANATOMY_ADDED_PART_IDS_V282].includes(partId);
}
/** The historical "skull" receipt already represents head AND spine. Separate
 * head and spine remain possible, but neither can coexist with that combined
 * take. This resource relation survives deposits, delivery and save reloads. */
export function anatomyPartsConflictV281(firstPartId:string,secondPartId:string):boolean {
  return firstPartId===secondPartId || firstPartId==='skull'&&['head','spine'].includes(secondPartId)
    || secondPartId==='skull'&&['head','spine'].includes(firstPartId);
}
export function anatomyIntegrityV112(loss:unknown):number {
  return typeof loss==="number" && Number.isFinite(loss) ? Math.round(Math.max(0,Math.min(100,100-loss))) : 100;
}
/** Every real hit contributes: ranged damage is less precise, and excessive
 * finishing damage destroys tissue. No random roll or last-hit-only rule. */
export function applyAnatomyDamageV112(loss:number|undefined,damage:number,remainingHealth:number,maxHealth:number,source:"melee"|"weapon"):number {
  if(!Number.isFinite(damage)||damage<=0||!Number.isFinite(maxHealth)||maxHealth<=0)return loss ?? 0;
  const ratio=damage/maxHealth,overkill=Math.max(0,damage-Math.max(0,remainingHealth))/maxHealth;
  return Math.min(100,Math.max(0,loss??0)+ratio*(source==="weapon"?28:9)+overkill*45);
}
export function specimenQualityV112(integrity:number,part:AnatomyPartV112,analyzed:boolean,
  methodV281?:HuntRiteMethodV281,flayMethodV281?:HuntRiteMethodV281):number {
  const intact=Number.isFinite(integrity)?Math.max(0,Math.min(100,integrity)):0;
  const ceiling=Math.max(0,Math.min(100,100-(100-intact)*part.fragility-(part.requiresFlay&&flayMethodV281==='quick'?10:0)));
  const baseline=ceiling-(analyzed?0:12);
  // Extra care reduces avoidable handling loss. It never restores damage from
  // the fight or from a prior quick flay; later conservation preserves quality.
  const quality=methodV281==='quick'?baseline-16:methodV281==='careful'?Math.min(ceiling,baseline+8):baseline;
  return Math.round(Math.max(0,Math.min(100,quality)));
}
export function makeAnatomySpecimenV112(runId:string,corpseId:string,speciesId:string,action:string,integrity:number,analyzed:boolean,
  methodV281?:HuntRiteMethodV281,flayMethodV281?:HuntRiteMethodV281,previous:readonly FieldSpecimenV112[]=[],includeAnatomyV282=true):FieldSpecimenV112|null {
  const part=anatomyPartV112(speciesId,action); if(!part)return null;
  const sourceId=runId+":"+corpseId,method=methodV281??defaultHuntRiteMethodV281(action);
  const technique=method?selectHuntRiteTechniqueV281(sourceId,action,method):null;
  const descriptor=anatomyPartDescriptorV282(speciesId,part.partId);
  const footprint=includeAnatomyV282&&descriptor?anatomyFootprintV282(speciesId,part.partId,previous.filter(item=>item.sourceId===sourceId)):null;
  if(part.requiresAnatomyV282&&!footprint||includeAnatomyV282&&descriptor&&!footprint)return null;
  // Historical calls without a selected method keep their original item shape.
  // Any new part, explicit method or missing child records the new footprint.
  const anatomyV282=footprint&&(part.requiresAnatomyV282||method||footprint.excludedPartIds.length)?footprint:null;
  const measures=anatomyPartialMeasuresV282(speciesId,part.partId,part,anatomyV282??undefined);
  const quality=Math.max(0,specimenQualityV112(integrity,part,analyzed,method,flayMethodV281)-Math.min(30,(anatomyV282?.excludedPartIds.length??0)*4));
  return {id:sourceId+":"+part.partId,sourceId,speciesId,partId:part.partId,label:part.label,
    quality,...measures,stage:"raw",
    ...(method&&technique?{methodV281:method,techniqueV281:technique}:{}),
    ...(part.requiresFlay&&flayMethodV281?{flayMethodV281}:{}),
    ...(anatomyV282?{anatomyV282}:{}),
  };
}
export function anatomyBodyMassV112(_speciesId:string,width:number,height:number):number {
  return Math.round(Math.max(12,Math.min(300,width*height/60)));
}
export const ANATOMY_ACTION_LABELS_V112 = Object.freeze({
  "harvest-hide":"Prélever la peau","harvest-tissue":"Prélever le tissu","harvest-bone":"Prélever l'os secondaire",
  "harvest-skull":"Prélever le crâne et la colonne",
  "harvest-head":"Séparer la tête pour préparation ultérieure",
  "harvest-spine":"Prélever la colonne seule",
  "harvest-limb":"Prélever un avant-bras de trophée",
  "harvest-finger":"Prélever le doigt sélectionné","harvest-ear":"Prélever l’oreille gauche","harvest-eye":"Prélever l’œil ou l’optique gauche",
  "harvest-tooth":"Prélever la dent sélectionnée","harvest-hand":"Prélever la main gauche","harvest-mandible":"Prélever la mandibule sélectionnée",
  "harvest-claw":"Prélever la griffe sélectionnée","harvest-horn":"Prélever l’éclat de corne","harvest-jaw":"Prélever la mâchoire sélectionnée",
  "harvest-component":"Récupérer le composant secondaire",
});
