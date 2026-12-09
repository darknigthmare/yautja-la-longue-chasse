import { YAUTJA_FACE_DURATIONS_V267, sampleYautjaFaceV267, type YautjaFaceCueV267 } from "./facialPerformanceV267.ts";
import { sampleYautjaCloakV267, type YautjaCloakRupture, type YautjaCloakStyleV267 } from "./biomaskStealthEffectsV267.ts";
import type { YautjaVocalReceipt } from "./systems/yautjaVocalAudio";
import { createYautjaFaceMixerV269, sampleYautjaFaceMixerV269, type YautjaFaceIntentV269, type YautjaFaceMixerV269, type YautjaFaceVoiceV269 } from "./facialMixerV269.ts";
import { createYautjaMaskOpticsV270, type YautjaMaskFlashCauseV270, type YautjaMaskOpticsV270 } from "./biomaskOpticsV270.ts";

interface FaceRuntime {
  faceCue?: {cue:YautjaFaceCueV267;at:number};
  vocalReceipt?:YautjaVocalReceipt;
  pendingPrevious?:{faceCue?:{cue:YautjaFaceCueV267;at:number};vocalReceipt?:YautjaVocalReceipt};
  observeAt?:number;blinkAt?:number;intent?:YautjaFaceIntentV269;mixer?:YautjaFaceMixerV269;
  receiptIdentity?:YautjaVocalReceipt;receiptAge?:number;invalidReceipts?:WeakSet<YautjaVocalReceipt>;
  /** Scene-time watermark consumes gestures observed before/during death. */
  inactiveFaceAt?:number;
  maskFlashAt?:number;
  maskOptics?:YautjaMaskOpticsV270;
  /** Optional observer monotonic time for remote optics; body/face time is unchanged. */
  maskOpticsNow?:number;
  cloakProfile?:YautjaCloakStyleV267;cloakAt?:number;cloakFrom?:number;cloakTarget?:boolean;cloakRupture?:YautjaCloakRupture;
}
/** Object identity isolates scenes, replays and new loads. None of this is serialized. */
const runtimes=new WeakMap<object,FaceRuntime>();
export function getHuntFacePerformance(owner:object):FaceRuntime {
  let runtime=runtimes.get(owner);if(!runtime){runtime={};runtimes.set(owner,runtime);}return runtime;
}
export function clearHuntFacePerformance(owner:object):void{runtimes.delete(owner);}
/** Observer and blinking are additive: they never stop or replace a received voice. */
export function triggerHuntFaceCue(owner:object,cue:YautjaFaceCueV267,at:number,receipt?:YautjaVocalReceipt|null):void{
  if(!Number.isFinite(at))return;
  const runtime=getHuntFacePerformance(owner);
  if(cue!=="idle"&&runtime.inactiveFaceAt!==undefined&&at<=runtime.inactiveFaceAt)return;
  if(cue==="observe"){runtime.observeAt=at;return;}
  if(cue==="blink"){runtime.blinkAt=at;return;}
  if(cue==="idle"){releaseHuntFaceVoice(owner);runtime.observeAt=undefined;runtime.blinkAt=undefined;return;}
  if(receipt===undefined&&!runtime.pendingPrevious)runtime.pendingPrevious={faceCue:runtime.faceCue,vocalReceipt:runtime.vocalReceipt};
  runtime.faceCue={cue,at};runtime.vocalReceipt=receipt??undefined;
}
export function attachHuntVocalReceipt(owner:object,receipt:YautjaVocalReceipt|null):void {
  const runtime=getHuntFacePerformance(owner);
  if(receipt&&!runtime.invalidReceipts?.has(receipt)){
    runtime.vocalReceipt=receipt;
    if(receipt.cue!=="breath")runtime.faceCue={cue:receipt.cue,at:runtime.faceCue?.at??0};
    else runtime.faceCue=undefined;
  }else if(runtime.pendingPrevious){
    runtime.faceCue=runtime.pendingPrevious.faceCue;runtime.vocalReceipt=runtime.pendingPrevious.vocalReceipt;
  }
  runtime.pendingPrevious=undefined;
}
/** Release the pose, not the audio channel. Its owning scene still stops the real voice. */
export function releaseHuntFaceVoice(owner:object):void {
  const runtime=getHuntFacePerformance(owner);
  for(const receipt of [runtime.vocalReceipt,runtime.pendingPrevious?.vocalReceipt])
    if(receipt){runtime.invalidReceipts??=new WeakSet();runtime.invalidReceipts.add(receipt);}
  runtime.faceCue=undefined;runtime.vocalReceipt=undefined;runtime.pendingPrevious=undefined;
}
/** Partial updates are permitted; pass gaze:null / exertion:0 to return naturally to rest. */
export function setHuntFaceIntent(owner:object,intent:YautjaFaceIntentV269):void {
  const runtime=getHuntFacePerformance(owner),previous=runtime.intent??{};
  runtime.intent={...previous,...intent,gaze:intent.gaze===undefined?previous.gaze:intent.gaze?{...intent.gaze}:null};
}
export function bindHunterMask(owner:object,input:{maskId:string|null|undefined;worn:boolean;now:number;opticsNow?:number}):void {
  const runtime=getHuntFacePerformance(owner);runtime.maskOptics??=createYautjaMaskOpticsV270();
  runtime.maskOpticsNow=input.opticsNow;
  runtime.maskOptics.bind({...input,now:runtime.maskOpticsNow??input.now});runtime.maskFlashAt=runtime.maskOptics.firedAt??undefined;
}
export function clearHunterMask(owner:object):void {
  const runtime=getHuntFacePerformance(owner);runtime.maskOptics?.clear();runtime.maskFlashAt=undefined;
}
export function sampleHunterMask(owner:object,input:Parameters<YautjaMaskOpticsV270["sample"]>[0]):number {
  const runtime=getHuntFacePerformance(owner),value=runtime.maskOptics?.sample({...input,now:runtime.maskOpticsNow??input.now})??0;
  if(runtime.maskOptics)runtime.maskFlashAt=runtime.maskOptics.firedAt??undefined;
  return value;
}
export function adoptHunterMaskFlash(owner:object,input:{token:string|number;at:number;now:number}):void {
  const runtime=getHuntFacePerformance(owner);runtime.maskOptics?.adopt({...input,now:runtime.maskOpticsNow??input.now});
  // The frame's absent/stale sentinel cancels the visible pulse but preserves
  // the source-event watermark; invalid adoption alone would leave it running.
  if(input.at<0)runtime.maskOptics?.clear();
  runtime.maskFlashAt=runtime.maskOptics?.firedAt??undefined;
}
export function pulseHunterMask(owner:object,now:number,cause:YautjaMaskFlashCauseV270="manual",automatic=true):boolean {
  if(!Number.isFinite(now))return false;
  const runtime=getHuntFacePerformance(owner);
  if(runtime.maskOptics){const accepted=runtime.maskOptics.flash({now,cause,automatic});runtime.maskFlashAt=runtime.maskOptics.firedAt??undefined;return accepted;}
  // Legacy low-level callers can still create an explicit pulse. Gameplay always binds its actual mask first.
  if(runtime.maskFlashAt!==undefined&&now>=runtime.maskFlashAt&&now-runtime.maskFlashAt<.18)return false;
  runtime.maskFlashAt=now;return true;
}
export function transitionHunterCloak(owner:object,cloaked:boolean,profile:YautjaCloakStyleV267,now:number,rupture:YautjaCloakRupture="manual"):void{
  if(!Number.isFinite(now)||now<0)return;
  const runtime=getHuntFacePerformance(owner);
  // Repeated gameplay notifications do not restart an owned transition or replace its cause.
  if(runtime.cloakTarget===cloaked&&runtime.cloakAt!==undefined&&now>=runtime.cloakAt)return;
  const amount=sampleYautjaCloakV267({profile:runtime.cloakProfile??profile,cloaked:runtime.cloakTarget??!cloaked,now,changedAt:runtime.cloakAt,fromAmount:runtime.cloakFrom,rupture:runtime.cloakRupture}).cloakAmount;
  runtime.cloakProfile=profile;runtime.cloakAt=now;runtime.cloakFrom=amount;runtime.cloakTarget=cloaked;runtime.cloakRupture=rupture;
}
/** Render and gameplay sample the transition's profile, never a newly selected menu preference. */
export function sampleHunterCloak(owner:object,input:{profile:YautjaCloakStyleV267;cloaked:boolean;now:number;reduceMotion?:boolean}){
  const runtime=getHuntFacePerformance(owner);
  // A restored, already-cloaked actor may not have a transition event yet. Its
  // first interruption still belongs to the appearance it resumed with.
  const profile=runtime.cloakProfile??=input.profile;
  return {profile,...sampleYautjaCloakV267({profile,cloaked:input.cloaked,now:input.now,
    changedAt:runtime.cloakAt,fromAmount:runtime.cloakFrom,rupture:runtime.cloakRupture,reduceMotion:input.reduceMotion})};
}
export function sampleHuntFace(owner:object,args:Parameters<typeof sampleYautjaFaceV267>[0]&{paused?:boolean;alive?:boolean}){
  const runtime=getHuntFacePerformance(owner);
  if(Number.isFinite(args.now)&&runtime.mixer?.lastInput!==undefined&&args.now<runtime.mixer.lastInput)
    runtime.inactiveFaceAt=undefined;
  if(args.alive===false){
    releaseHuntFaceVoice(owner);
    runtime.observeAt=undefined;runtime.blinkAt=undefined;runtime.intent={gaze:null,exertion:0};
    if(Number.isFinite(args.now))runtime.inactiveFaceAt=args.now;
  }
  const event=runtime.faceCue;
  let voice:YautjaFaceVoiceV269|undefined;
  // An asynchronous request may span renders. Keep its still-audible predecessor until acceptance.
  const receipt=runtime.vocalReceipt??runtime.pendingPrevious?.vocalReceipt;
  if(receipt){
    let age:number|null=null;
    try{age=receipt.time();}catch{/* Disposed/custom audio receipts cannot break the render loop. */}
    const validCue=receipt.cue==="breath"||receipt.cue==="click"||receipt.cue==="growl"||receipt.cue==="roar"||receipt.cue==="pain";
    const valid=validCue&&!runtime.invalidReceipts?.has(receipt)&&Number.isFinite(receipt.duration)&&receipt.duration>0&&age!==null&&Number.isFinite(age)&&age>=0&&age<receipt.duration&&
      (runtime.receiptIdentity!==receipt||runtime.receiptAge===undefined||age>=runtime.receiptAge);
    if(valid){voice={token:receipt,cue:receipt.cue,age:age!,duration:receipt.duration};runtime.receiptIdentity=receipt;runtime.receiptAge=age!;}
    else{runtime.invalidReceipts??=new WeakSet();runtime.invalidReceipts.add(receipt);runtime.vocalReceipt=undefined;runtime.faceCue=undefined;}
  }else if(event&&event.cue!=="idle"&&event.cue!=="observe"&&event.cue!=="blink"){
    // Deliberately silent preview/network event; never a fallback for an invalidated receipt.
    voice={token:event,cue:event.cue,age:args.now-event.at,duration:YAUTJA_FACE_DURATIONS_V267[event.cue]};
  }
  runtime.mixer??=createYautjaFaceMixerV269();
  return sampleYautjaFaceMixerV269(runtime.mixer,{...args,voice,observeAt:runtime.observeAt,blinkAt:runtime.blinkAt,intent:runtime.intent});
}
