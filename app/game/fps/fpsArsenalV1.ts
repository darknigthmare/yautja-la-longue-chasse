import {GEAR_BY_ID,WEAPON_BY_ID} from "../data";
import type {GearId,HunterAppearance,WeaponId} from "../types";
import {producedArsenalById,producedArsenalEntryVisual,selectedProducedArsenal,
  type ProducedArsenalRegistration,type ProducedArsenalVisual,type ProducedArsenalVisualState} from "../producedArsenal";
import {modularWeaponKit,type ModularWeaponKit} from "../modularWeapons";

/** Host-owned active equipment and authored visual state. This is not an inventory grant. */
export type FpsActiveItemV1 =
  | {readonly kind:"weapon";readonly id:WeaponId;readonly modelId?:string|null;readonly state?:ProducedArsenalVisualState}
  | {readonly kind:"gear";readonly id:GearId;readonly modelId?:string|null;readonly state?:ProducedArsenalVisualState};
export interface FpsArsenalVisualV1 {
  readonly id:string;readonly src:string;readonly width:number;readonly height:number;
  readonly bounds:Readonly<{x:number;y:number;width:number;height:number}>;
  readonly pivot:Readonly<{x:number;y:number}>;readonly muzzle?:Readonly<{x:number;y:number}>;
  readonly registration:ProducedArsenalRegistration;
  readonly role:"main"|"paired";readonly state:ProducedArsenalVisualState;
  /** Parts stay in this visual's original master-pixel space. No separate part fitting. */
  readonly kit:ModularWeaponKit|null;
}
export interface FpsArsenalItemV1 {
  readonly kind:"weapon"|"gear";readonly id:WeaponId|GearId;readonly label:string;
  readonly modelId:string|null;readonly source:"produced"|"legacy";
  readonly requestedState:ProducedArsenalVisualState;readonly resolvedState:ProducedArsenalVisualState;
  readonly availableStates:readonly ProducedArsenalVisualState[];readonly usedStateFallback:boolean;
  /** Exact primary artwork across states of this model, excluding paired parts and sheaths. */
  readonly mainVisualIds:readonly string[];
  readonly visuals:readonly FpsArsenalVisualV1[];
  /** Closed master and kit-part paths. Presence/loading is the renderer's responsibility. */
  readonly assetPaths:readonly string[];
}
// Only the mask uses the short in-world names. The armoury and save keep
// the catalogue names, licences and model IDs, including the two R2 sprites.
const maskLabels = new Map([
  ["broken-tusk-rifle-neca", "Burner · Broken Tusk"],
  ["ahab-engineer-gun", "Fusil d’Engineer · Ahab"],
  ["wolf-plasma-pistol-avpr", "Pistolet plasma · Wolf"],
  ["scarface-spear-gun", "Lance-harpons · Scarface"],
  ["feral-spear-gun-neca", "Lance-projectiles · Feral"],
  ["net-gun-phg", "Lance-filet · PHG"],
  ["golden-angel-sword", "Épée · Golden Angel"],
  ["wolf-shuriken-avpr", "Shuriken · Wolf"],
  ["alpha-bone-shuriken", "Shuriken d’os · Alpha"],
  ["assassin-wrist-cannon-neca", "Canon de poignet · Assassin"],
  ["city-wrist-launcher-phg", "Lanceur de poignet · City"],
  ["city-net-launcher", "Lance-filet · City"],
  ["feral-wrist-shield", "Bouclier · Feral"],
  ["jungle-wrist-gauntlet", "Gantelet · Jungle"],
  ["ahab-spear", "Lance · Ahab"],
]);
export function fpsEquipmentLabelV1(modelId: string | null | undefined, fallback: string): string {
  return modelId ? maskLabels.get(modelId) ?? fallback : fallback;
}

type Appearance=Pick<HunterAppearance,"producedArsenalSelections">;
const states=new Set<ProducedArsenalVisualState>(["default","extended","folded","deployed","coiled","alternate"]);
const registered="/game/assets/v3/actors/yautja/hunter/";
function native(id:string,src:string,width:number,height:number,b:readonly[number,number,number,number],
  pivot:readonly[number,number],anchor:ProducedArsenalRegistration["anchor"],state:ProducedArsenalVisualState="default",muzzle?:readonly[number,number]):FpsArsenalVisualV1 {
  return Object.freeze({id,src,width,height,bounds:Object.freeze({x:b[0],y:b[1],width:b[2],height:b[3]}),pivot:Object.freeze({x:pivot[0],y:pivot[1]}),
    ...(muzzle?{muzzle:Object.freeze({x:muzzle[0],y:muzzle[1]})}:{}),role:"main" as const,state,kit:null,
    registration:Object.freeze({anchor,rigPivot:Object.freeze({x:0,y:0}),longSideRigPx:130,rotationDegrees:0,status:"working-placement" as const})});
}
/** Existing native source-space measurements; no named produced variant is borrowed as a legacy item. */
const legacy=Object.freeze({
  wristblades:[
    native("legacy-blades","/game/assets/v2/actors/yautja/hunter/equipment/wristblades-extended.webp",357,290,[8,8,341,274],[180,130],"wrist-blades","extended",[325,240]),
    native("legacy-blades-folded","/game/assets/v2/actors/yautja/hunter/equipment/wristblades-retracted.webp",250,194,[8,8,234,178],[180,130],"wrist-blades","folded")],
  combistick:[native("legacy-combi",registered+"weapons/registered/combistick.webp",256,384,[47,220,205,19],[211,229.5],"hand-grip","extended"),
    native("legacy-combi-folded",registered+"weapons/registered/combistick-folded.webp",256,384,[177,215,74,28],[211,229.5],"hand-grip","folded")],
  "smart-disc":[native("legacy-disc",registered+"weapons/registered/smart-disc.webp",256,384,[201,192,35,76],[216,247],"hand-grip")],
  "yautja-bow":[native("legacy-bow",registered+"weapons/registered/yautja-bow.webp",256,384,[184,153,58,154],[220,231],"hand-grip")],
  "plasma-caster":[native("legacy-caster","/game/assets/v2/actors/yautja/hunter/equipment/plasma-caster.webp",263,394,[8,0,247,386],[126,330],"shoulder-cannon","default",[234,138])],
  netgun:[native("legacy-netgun",registered+"gear/registered/netgun.webp",256,384,[93,182,78,50],[103,218],"hand-grip","default",[167,198])],
  "motion-sensor":[native("legacy-motion-sensor",registered+"gear/registered/motion-sensor.webp",256,384,[113,186,36,48],[130,223],"hand-grip")],
  "audio-decoy":[native("legacy-audio-decoy",registered+"gear/registered/audio-decoy.webp",256,384,[109,188,46,45],[128,216],"hand-grip")],
  snare:[native("legacy-snare",registered+"gear/registered/snare.webp",256,384,[91,181,82,63],[101,218],"hand-grip")],
} satisfies Partial<Record<WeaponId|GearId,readonly FpsArsenalVisualV1[]>>);
const producedVisuals=new WeakMap<ProducedArsenalVisual,FpsArsenalVisualV1>();
function visualFor(visual:ProducedArsenalVisual):FpsArsenalVisualV1 {
  const cached=producedVisuals.get(visual);if(cached)return cached;
  const result:FpsArsenalVisualV1=Object.freeze({id:visual.id,src:visual.src,width:visual.width,height:visual.height,
    bounds:Object.freeze({...visual.bounds}),pivot:Object.freeze({...visual.pivot}),...(visual.muzzle?{muzzle:Object.freeze({...visual.muzzle})}:{}),
    registration:Object.freeze({...visual.registration,rigPivot:Object.freeze({...visual.registration.rigPivot})}),
    role:visual.role==="paired"?"paired":"main",state:visual.state,kit:modularWeaponKit(visual.id)});
  producedVisuals.set(visual,result);return result;
}
function pathsFor(visuals:readonly FpsArsenalVisualV1[]):readonly string[]{
  return Object.freeze([...new Set(visuals.flatMap(v=>[v.src,...(v.kit?.parts.map(p=>p.src)??[])]))]);
}
/** Pure, closed visual lookup. Unknown IDs, foreign model bindings and arbitrary URLs fail closed.
 * It never reads ownership, selects a loadout, mutates appearance, or creates gameplay state.
 */
export function resolveFpsArsenalItemV1(item:FpsActiveItemV1,appearance:Appearance={}):FpsArsenalItemV1|null {
  if(!item||!((item.kind==="weapon"&&Object.hasOwn(WEAPON_BY_ID,item.id))||(item.kind==="gear"&&Object.hasOwn(GEAR_BY_ID,item.id)))||
    item.state!==undefined&&!states.has(item.state)||item.modelId!==undefined&&item.modelId!==null&&typeof item.modelId!=="string")return null;
  const explicit=item.modelId!==undefined&&item.modelId!==null;
  const entry=explicit?producedArsenalById(item.modelId):selectedProducedArsenal(appearance,item.id);
  if(explicit&&(!entry||entry.binding.kind!==item.kind||entry.binding.id!==item.id))return null;
  const requestedState=item.state??"default";
  let visuals:readonly FpsArsenalVisualV1[],availableStates:readonly ProducedArsenalVisualState[],mainVisualIds:readonly string[];
  if(entry){
    if(entry.binding.kind!==item.kind||entry.binding.id!==item.id)return null;
    const main=producedArsenalEntryVisual(entry,requestedState);
    const primary=entry.visuals.filter(v=>v.role==="main");
    mainVisualIds=Object.freeze(primary.map(v=>v.id));
    visuals=Object.freeze([visualFor(main),...entry.visuals.filter(v=>v.role==="paired"&&(v.state===main.state||v.state==="default")).map(visualFor)]);
    availableStates=Object.freeze([...new Set<ProducedArsenalVisualState>(["default",...primary.map(v=>v.state)])]);
  }else{
    const choices=legacy[item.id as keyof typeof legacy];if(!choices)return null;
    const main=choices.find(v=>v.state===requestedState)??choices[0];
    mainVisualIds=Object.freeze(choices.map(v=>v.id));
    visuals=Object.freeze([main]);availableStates=Object.freeze([...new Set<ProducedArsenalVisualState>(["default",...choices.map(v=>v.state)])]);
  }
  const resolvedState=visuals[0].state;
  return Object.freeze({kind:item.kind,id:item.id,label:fpsEquipmentLabelV1(entry?.id,
    entry?.label??(item.kind==="weapon"?WEAPON_BY_ID[item.id].name:GEAR_BY_ID[item.id].name)),
    modelId:entry?.id??null,source:entry?"produced":"legacy",requestedState,resolvedState,availableStates,mainVisualIds,
    usedStateFallback:requestedState!=="default"&&resolvedState!==requestedState,visuals,assetPaths:pathsFor(visuals)});
}
/** Preload exactly the held/mounted catalogue views, never sheaths, projectiles or effect illustrations. */
export function fpsArsenalAssetPathsV1(item:FpsActiveItemV1,appearance:Appearance={},options:{readonly allStates?:boolean}={}):readonly string[]{
  const resolved=resolveFpsArsenalItemV1(item,appearance);if(!resolved)return [];
  if(!options.allStates)return resolved.assetPaths;
  return Object.freeze([...new Set(resolved.availableStates.flatMap(state=>resolveFpsArsenalItemV1({...item,state},appearance)?.assetPaths??[]))]);
}
