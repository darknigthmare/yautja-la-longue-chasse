import { YAUTJA_FACE_DURATIONS_V267, sampleYautjaFaceV267, type YautjaFaceCueV267 } from "./facialPerformanceV267.ts";
import { sampleYautjaCloakV267, type YautjaCloakRupture, type YautjaCloakStyleV267 } from "./biomaskStealthEffectsV267.ts";
import type { YautjaVocalReceipt } from "./systems/yautjaVocalAudio";

interface FaceRuntime {
  faceCue?: {cue:YautjaFaceCueV267;at:number};
  vocalReceipt?:YautjaVocalReceipt;
  pendingPrevious?:{faceCue?:{cue:YautjaFaceCueV267;at:number};vocalReceipt?:YautjaVocalReceipt};
  maskFlashAt?:number;
  cloakProfile?:YautjaCloakStyleV267;cloakAt?:number;cloakFrom?:number;cloakTarget?:boolean;cloakRupture?:YautjaCloakRupture;
}
/** Object identity isolates scenes, replays and new loads. None of this is serialized. */
const runtimes=new WeakMap<object,FaceRuntime>();
export function getHuntFacePerformance(owner:object):FaceRuntime {
  let runtime=runtimes.get(owner);if(!runtime){runtime={};runtimes.set(owner,runtime);}return runtime;
}
export function clearHuntFacePerformance(owner:object):void{runtimes.delete(owner);}
export function triggerHuntFaceCue(owner:object,cue:YautjaFaceCueV267,at:number,receipt?:YautjaVocalReceipt|null):void{
  const runtime=getHuntFacePerformance(owner);
  if(receipt===undefined&&!runtime.pendingPrevious)runtime.pendingPrevious={faceCue:runtime.faceCue,vocalReceipt:runtime.vocalReceipt};
  runtime.faceCue={cue,at};runtime.vocalReceipt=receipt??undefined;
}
export function attachHuntVocalReceipt(owner:object,receipt:YautjaVocalReceipt|null):void {
  const runtime=getHuntFacePerformance(owner);
  if(receipt){
    runtime.vocalReceipt=receipt;
    if(receipt.cue!=="breath")runtime.faceCue={cue:receipt.cue,at:runtime.faceCue?.at??0};
  }else if(runtime.pendingPrevious){
    runtime.faceCue=runtime.pendingPrevious.faceCue;runtime.vocalReceipt=runtime.pendingPrevious.vocalReceipt;
  }
  runtime.pendingPrevious=undefined;
}
export function pulseHunterMask(owner:object,now:number):boolean {
  if(!Number.isFinite(now))return false;
  const runtime=getHuntFacePerformance(owner);
  if(runtime.maskFlashAt!==undefined&&now>=runtime.maskFlashAt&&now-runtime.maskFlashAt<.18)return false;
  runtime.maskFlashAt=now;return true;
}
export function transitionHunterCloak(owner:object,cloaked:boolean,profile:YautjaCloakStyleV267,now:number,rupture:YautjaCloakRupture="manual"):void{
  const runtime=getHuntFacePerformance(owner);
  const amount=sampleYautjaCloakV267({profile,cloaked:runtime.cloakTarget??!cloaked,now,changedAt:runtime.cloakAt,fromAmount:runtime.cloakFrom,rupture:runtime.cloakRupture}).cloakAmount;
  runtime.cloakProfile=profile;runtime.cloakAt=now;runtime.cloakFrom=amount;runtime.cloakTarget=cloaked;runtime.cloakRupture=rupture;
}
export function sampleHuntFace(owner:object,args:Parameters<typeof sampleYautjaFaceV267>[0]){
  const runtime=getHuntFacePerformance(owner),event=runtime.faceCue;
  runtime.pendingPrevious=undefined;
  const receipt=runtime.vocalReceipt;
  // Audio's monotonic clock prevents 50ms-clamped simulation frames from stretching the visible vocal.
  if(receipt&&receipt.cue===event?.cue) {
    const age=receipt.time();
    if(age!==null)return sampleYautjaFaceV267({...args,cue:event.cue,cueAt:0,now:age*YAUTJA_FACE_DURATIONS_V267[event.cue]/Math.max(.001,receipt.duration)});
    runtime.vocalReceipt=undefined;runtime.faceCue=undefined;
  }
  return sampleYautjaFaceV267({...args,cue:runtime.faceCue?.cue,cueAt:runtime.faceCue?.at});
}
