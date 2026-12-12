/** Public mechanical sounds only. HUD calibration and the wearer's failure
 * alarm stay private; these are original V1 synths, not film recordings. */
import {BIOMASK_SFX_SYNTH_V1, biomaskLifecycleSfxV1, type BiomaskSfxIdV1} from "../biomaskPresentationV1";
import {biomaskLifecycleProfileV1, type BiomaskEventV1, type BiomaskEventTypeV1} from "../systems/biomaskLifecycleV1";
import type {SceneAudioSound} from "../systems/sceneAudio";
import {ISLES_BIOMASK_PIXELS_PER_METRE_V1, type IslesBiomaskPointV1, type IslesBiomaskSessionV1} from "./islesBiomaskV1";
import {HUNTER_RIG_CANVAS,solveHunterRig,transformPoint} from "../hunterRig";
import {retargetUserHunterRigFrame} from "../userHunterVariants";
import type {HunterAppearance} from "../types";
import type {ModularHunterCanvasFrame} from "../HuntCanvas";

export const ISLES_BIOMASK_WORLD_EVENTS_V4 = Object.freeze([
  "seal-release", "air-release", "detach", "stow", "attach", "connect", "ground-impact", "pickup", "impact", "ground-damage", "ground-failure",
] as const);
export type IslesBiomaskWorldEventTypeV4 = typeof ISLES_BIOMASK_WORLD_EVENTS_V4[number];
export interface IslesBiomaskWorldSoundV4 {type:IslesBiomaskWorldEventTypeV4;position:IslesBiomaskPointV1}
export type IslesBiomaskSfxEventV4 =
  | {action:"events";maskId:string;world:string;events:IslesBiomaskWorldSoundV4[]}
  | {action:"stop"};

export function islesBiomaskWorldEventV4(type:unknown,maskId:string):type is IslesBiomaskWorldEventTypeV4 {
  return ISLES_BIOMASK_WORLD_EVENTS_V4.includes(type as IslesBiomaskWorldEventTypeV4) &&
    (type!=="air-release"||biomaskLifecycleProfileV1(maskId).hoses);
}
export function islesBiomaskWorldSfxV4(type:BiomaskEventTypeV1,maskId:string):BiomaskSfxIdV1|null {
  return islesBiomaskWorldEventV4(type,maskId)?biomaskLifecycleSfxV1({type}):null;
}

/** Use the existing synthesis parameters, leaving the owning effects bus in
 * charge of gain/mute/accessibility. No unlock promise or sample fetch here. */
export function islesBiomaskSoundV4(id:BiomaskSfxIdV1):SceneAudioSound {
  const tones:NonNullable<SceneAudioSound["tones"]>[number][]=[],noises:NonNullable<SceneAudioSound["noises"]>[number][]=[];
  for(const layer of BIOMASK_SFX_SYNTH_V1[id]) {
    if(layer.kind==="tone") {const {kind: _kind,...tone}=layer;void _kind;tones.push(tone);}
    else {const {kind: _kind,...noise}=layer;void _kind;noises.push(noise);}
  }
  return {tones,noises};
}
export function islesBiomaskSoundDurationV4(id:BiomaskSfxIdV1):number {
  return Math.max(...BIOMASK_SFX_SYNTH_V1[id].map(layer=>layer.delay+layer.duration));
}
const finitePoint=(point:IslesBiomaskPointV1)=>Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z)&&
  Math.abs(point.x)<=62500&&Math.abs(point.z)<=62500&&Math.abs(point.y)<=10000;
export interface IslesBiomaskSfxBuildOptionsV4 {
  paused?:boolean;hidden?:boolean;groundAt?:(x:number,z:number)=>number|null;appearance?:HunterAppearance;
  nativeFrame?:Pick<ModularHunterCanvasFrame,"rigFrame"|"pose"|"phase"|"facing"|"speed"|"verticalVelocity"|"aiming"|"aimAngle"|"seconds">;
}
/** Same canonical registration as the native Isles painter: its feet are
 * canvas y436 (rig ground366 + translation70). An explicit authored rig takes
 * priority. This is a billboard emitter, not a fictional canonical body size. */
export function islesBiomaskEmitterHeightV4(type:IslesBiomaskWorldEventTypeV4,options:IslesBiomaskSfxBuildOptionsV4={}):number {
  const native=options.nativeFrame,translation=native?70:0;
  let rig=native?.rigFrame??solveHunterRig({pose:native?.pose??"idle",phase:native?.phase??(native?.seconds??0)*(native?.pose==="run"?1.8:.25),
    facing:native?.facing??1,speed:native?.speed??0,verticalVelocity:native?.verticalVelocity??0,
    aimAngle:native?.aiming?native.aimAngle:undefined,worldX:native?64:0,worldY:translation});
  if(options.appearance?.userVariant)rig=retargetUserHunterRigFrame(options.appearance,rig);
  const anchor=type==="stow"?transformPoint(rig.bones.pelvis,{x:45,y:10}):rig.anchors.maskCenter;
  return Math.max(0,(HUNTER_RIG_CANVAS.groundY+translation-anchor.y)/ISLES_BIOMASK_PIXELS_PER_METRE_V1);
}

/** Call once with the events just returned by the real lifecycle reducer.
 * Snapshots, interpolation, saves and redraws must never call this helper.
 * World impacts/pickups retain their event's fixed x/z, even if the actor moved. */
export function islesBiomaskSfxEventV4(session:IslesBiomaskSessionV1,events:readonly BiomaskEventV1[],actor:IslesBiomaskPointV1,
  options:IslesBiomaskSfxBuildOptionsV4={}):IslesBiomaskSfxEventV4|null {
  if(options.paused||options.hidden||session.unavailable||!session.item||!finitePoint(actor))return null;
  const maskId=session.item.mask.maskId,sounds:IslesBiomaskWorldSoundV4[]=[];
  for(const event of events) {
    if(!islesBiomaskWorldEventV4(event.type,maskId))continue;
    let position={x:actor.x,y:actor.y+islesBiomaskEmitterHeightV4(event.type,options),z:actor.z};
    if(event.type==="ground-impact"||event.type==="pickup"||event.type==="ground-damage"||event.type==="ground-failure") {
      if(!Number.isFinite(event.x)||!Number.isFinite(event.y))continue;
      const x=event.x!/ISLES_BIOMASK_PIXELS_PER_METRE_V1,z=event.y!/ISLES_BIOMASK_PIXELS_PER_METRE_V1;
      const point=session.item.mask.ground??session.item.mask.operation?.ground;
      const elevation=session.item.world===session.world&&point&&point.x===event.x&&point.y===event.y?session.item.elevation:null;
      const y=elevation??options.groundAt?.(x,z);
      if(y===null||y===undefined)continue;
      position={x,y,z};
    }
    if(finitePoint(position))sounds.push({type:event.type,position});
  }
  if(sounds.length)return {action:"events",maskId,world:session.world,events:sounds.slice(0,4)};
  return events.some(event=>event.type==="interrupted")?{action:"stop"}:null;
}
