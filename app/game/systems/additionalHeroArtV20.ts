import { ADDITIONAL_HISTORICAL_HEROES_V20, ADDITIONAL_MEMORIAL_HEIRS_V20 } from "./additionalCanonicalHeroesV20";

/** V20 modular production specifications, NOT generated sprites or camera
 * alignments. Every piece remains unverified until real 1:1 visual review.
 * Inherited characters never auto-own their historical predecessor's gear.
 */
const bodyMorphs = {
  classic:"needs-per-actor-overlay",elder:"needs-per-actor-overlay",
  super:"needs-per-actor-overlay",feral:"needs-per-actor-overlay",
  huntress:"needs-per-actor-overlay",young:"needs-per-actor-overlay",
} as const;
const sourcePart=(actorId:string,id:string,attachment:string,purpose:string,rig=true)=>({
  id:actorId+"-"+id,attachment,purpose,requiresRig:rig,
  sourceAssetPath:null,sourceScale:null,sourcePerspective:null,
  pivotX:null,pivotY:null,frameCount:0,status:"unreviewed" as const,certified1to1:false as const,
});
const parts=(id:string,person:string,heir:boolean)=>{
  const basic=[
    sourcePart(id,"head-base","head","True Yautja head and anatomy, not a human face"),
    sourcePart(id,"upper-face-eyes","head-base","Independent pupil/eyelid eye VFX and blink"),
    sourcePart(id,"mandible-pair-left","head-base","Left mandible opening and closing"),
    sourcePart(id,"mandible-pair-right","head-base","Right mandible opening and closing"),
    sourcePart(id,"biomask-shell","head","Film-linked mask only for source actor; distinct original mask for heir"),
    sourcePart(id,"dreadlock-rear","head-base","Rigid and flexible dreads; face and rear layering"),
    sourcePart(id,"torso-armor","torso","Chest and shoulder plates with source-consistent proportions"),
    sourcePart(id,"forearm-gauntlet-left","forearm-left","Left gauntlet sprite and hinge"),
    sourcePart(id,"wristblade-retractable","forearm-gauntlet-left","Blade separately articulated and retractable"),
    sourcePart(id,"forearm-gauntlet-right","forearm-right","Right wrist and gauntlet independent from left"),
    sourcePart(id,"backpack-shoulder-mount","torso-back","Rear support/caster hinge and line of sight"),
    sourcePart(id,"signature-item","hand-front",heir?"Heir-owned original weapon, never cloned film prop":
      "Film character's actual signature tool; requires own sprite, handle and pivot")
  ];
  return basic;
};
const sourceNotes:Record<string,string>={
 "avpr-wolf-pre2004":"Two separate plasma-casters, acid cleansing container and segmented razor-whip; NO duplicated one-piece cannon.",
 "pred-crucified-pre2010":"Historic captive armor states must not appear before his eventual 2010 imprisonment; prisoner ropes not inventory gear.",
 "pred-berserker-pre2010":"Accurate Super Predator morph, exposed mandibular armor, plasma geometry; pact only on alternate Bad Blood path.",
 "pred-falconer-pre2010":"Drone-falcon requires independently animated flying drone with its own entity, not an auto-free pet.",
 "pred-tracker-pre2010":"Separate Hell-Hound entities, kennel slots and leash; never gratuitously summon a full pack.",
 "pred-fugitive-pre2018":"Modern 2018 armor and vision; Predator Killer cargo is story cargo, not automatically a personal gun.",
 "pred-upgrade-pre2018":"Mutated biological skin and morph are not a free player DNA upgrade or ordinary armor clipping.",
};
const animationNames=[
 "idle","walk","sprint","crouch","jump","fall","wall-climb","wrist-extend",
 "wrist-retract","melee-first","melee-followup","aim-plasma","plasma-shot",
 "cloak-on","cloak-off","mask-vision","mandible-growl","injury","stagger","retreat","departure"
] as const;
const mk=(id:string,source:string,style:string,preset:string,heir:boolean)=>({
 id:id+"-v20-art",actorId:id,source,
 primary:"source-props-and-actual-work-screenshots-required",
 style, fallback:["wristblades","combistick"],
 compatibleBodyMorphs:bodyMorphs,requiredViews:[
  "left-profile","right-profile","back","front","maskless"
 ],
 recommendedFrameLimits:{clipsPerAtlas:4,maxFramesPerClip:16,minFramesPerClip:6,allowPerClipSeparateImages:true},
 parts:parts(id,source,heir),
 actions:[...animationNames],
 sourceNeeds:[
  "Use the existing actor rig as a TEMPLATE only; validate every overlay against movie or original design source.",
  "Every part has independent pivot, side/back perspective and correct 1:1 scale.",
  "Weapons with detachable or retractable elements need multiple pieces and a full moveset.",
  heir?"Unique heir appearance; no identity theft, automatic biomask transfer or canonical family claim.":
   (sourceNotes[id]??"Preserve historic equipment ownership and timeline."),
  "Run sprite silhouette, retina overlay, animation stability and weapon hitbox tests before 1:1 certification."
 ],
 sourceStatus:"source-reference-only" as const,
 status:"unimplemented-art-and-hitboxes" as const,
 assetProductionStatus:"NOT_GENERATED" as const,
 rigValidationStatus:"UNVERIFIED" as const,
 gameplayUpgradeStatus:"PLANNED" as const,
 note:"A structured asset production plan, not actual sprite files or art fidelity certification."
});
export const ADDITIONAL_MODULAR_HERO_ART_V20 = [
 ...ADDITIONAL_HISTORICAL_HEROES_V20.map(hero=>
   mk(hero.id,hero.sourceContinuity,hero.discipline,hero.sourcePresetId,false)),
 ...ADDITIONAL_MEMORIAL_HEIRS_V20.map(heir=>
   mk(heir.id,"Original homage · "+heir.sourceContinuity,heir.discipline,heir.sourcePresetId,true)),
] as const;
export const ADDITIONAL_MODULAR_HERO_ART_COUNTS_V20=Object.freeze({
  actors:ADDITIONAL_MODULAR_HERO_ART_V20.length,
  pieces:ADDITIONAL_MODULAR_HERO_ART_V20.reduce((sum,entry)=>sum+entry.parts.length,0),
  verified1to1:0,generatedSprites:0,
});
