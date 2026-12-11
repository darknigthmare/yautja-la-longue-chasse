import {YAUTJA_VOCAL_PRESETS, type YautjaVocalCue, type YautjaVocalReceipt} from "../systems/yautjaVocalAudio.ts";
import type {IslesHunterPresentationViewV269} from "./islesHunterPresentationV269";
import {ISLES_VOCAL_LIMITS_V270, type IslesVocalViewV270, type IslesVocalVoiceV270} from "./islesVocalProtocolV270";
import type {IslesVocalOcclusionV281} from "./islesVocalOcclusionV281";
import {hunterBodyPartPath} from "../hunterVisuals";

/** Authored gameplay distances in metres, not measurements of film acoustics. */
export const ISLES_REMOTE_VOCAL_LIMITS_V270 = Object.freeze({peers:7, voices:4, freshMs:750, startAgeMs:250,
  nearMeters:2, maximumGain:.7, ranges:Object.freeze({click:20, growl:32, roar:80, pain:40, breath:10})});

export interface IslesRemoteVocalChannelV270 {
  cue(cue:YautjaVocalCue,options?:{maskClosed?:boolean;variant?:number;gain?:number;pan?:number;offsetSeconds?:number;lowpassHz?:number|null}):YautjaVocalReceipt|null;
  setSpatial(gain:number,pan:number,lowpassHz?:number|null):void;
  /** Optional for older channel providers; current native channels update in place. */
  setMaskClosed?(closed:boolean):void;
  stop():void;
  dispose():void;
}
export interface IslesAudioListenerV270 {x:number;y:number;z:number;yaw:number}
export interface IslesRemoteAudioPeerV270 {
  id:string;
  state:{x:number;y:number;z:number;health?:number};
  presentation:IslesHunterPresentationViewV269|null;
  vocal:IslesVocalViewV270|null;
}
export interface IslesRemoteAudioFrameV270 {
  nowMs:number; listener:IslesAudioListenerV270; peers:readonly IslesRemoteAudioPeerV270[];
  paused?:boolean; hidden?:boolean;
}
export interface IslesRemoteAudioOptionsV270 {
  /** One exclusively owned channel on the existing GameAudio effects bus per peer. */
  createChannel:(id:string,session:string)=>IslesRemoteVocalChannelV270|null|Promise<IslesRemoteVocalChannelV270|null>;
  /** Same observer-local monotonic clock as presentation.view(); never room time. */
  nowMs:()=>number;
  /** Observer-local map query. It never trusts a peer's claim of visibility. */
  occlusion?:(listener:IslesAudioListenerV270,source:{x:number;y:number;z:number})=>IslesVocalOcclusionV281;
  maxPeers?:number; maxVoices?:number;
}
type CueEvent = IslesVocalVoiceV270;
type Slot = {id:string;session:string;revision:number;sequence:number;ready:boolean;alive:boolean;epoch:number;
  channel:IslesRemoteVocalChannelV270|null;creating:boolean;request:CueEvent|null;receipt:YautjaVocalReceipt|null;
  activeSequence:number;activeDeadline:number;maskClosed:boolean;gain:number;pan:number;lowpassHz:number|null;peer:IslesRemoteAudioPeerV270};
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const boundedPoint=(v:{x:number;y:number;z:number})=>[v.x,v.y,v.z].every(n=>finite(n)&&Math.abs(n)<=1e9);
const sequence=(v:unknown):v is number=>Number.isSafeInteger(v)&&(v as number)>0&&(v as number)<=2147483647;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const count=(n:number|undefined,fallback:number,maximum:number)=>finite(n)?clamp(Math.floor(n),1,maximum):fallback;
const cueValid=(cue:unknown):cue is YautjaVocalCue=>typeof cue==="string"&&Object.hasOwn(YAUTJA_VOCAL_PRESETS,cue);
const viewValid=(view:IslesHunterPresentationViewV269|null):view is IslesHunterPresentationViewV269=>!!view&&
  typeof view.session==="string"&&/^[a-zA-Z0-9_-]{8,64}$/.test(view.session)&&sequence(view.revision);
const vocalValid=(v:IslesVocalViewV270|null,view:IslesHunterPresentationViewV269):v is IslesVocalViewV270=>!!v&&
  v.session===view.session&&v.revision===view.revision&&(v.seq===0||sequence(v.seq));
const eventValid=(event:IslesVocalVoiceV270|null,seq:number):event is IslesVocalVoiceV270=>!!event&&event.seq===seq&&
  cueValid(event.cue)&&Number.isInteger(event.variant)&&event.variant>=0&&event.variant<=2&&finite(event.duration)&&
  event.duration>=.025&&event.duration<=ISLES_VOCAL_LIMITS_V270.durationSeconds&&typeof event.maskClosed==="boolean"&&finite(event.startedAt);

/** The fresh visual frame owns current equipment; the onset bit is only the
 * fallback for legacy providers without an appearance. Feral/open masks remain open. */
function currentMaskClosed(slot:Slot):boolean {
  const view=slot.peer.presentation;
  if(view?.frame?.maskWorn===false)return false;
  const appearance=view?.profile?.appearance;
  if(!appearance)return slot.maskClosed;
  return !!view?.frame?.maskWorn&&!!appearance.biomaskId&&
    hunterBodyPartPath(appearance.bodyMorphId,"head",appearance.headStyleId,appearance.biomaskId)!==
    hunterBodyPartPath(appearance.bodyMorphId,"head",appearance.headStyleId);
}

/** Camera right is (cos(yaw), 0, -sin(yaw)), matching the Isles renderer. */
export function islesSpatialVocalV270(listener:IslesAudioListenerV270,source:{x:number;y:number;z:number},cue:YautjaVocalCue) {
  if(!boundedPoint(listener)||!finite(listener.yaw)||!boundedPoint(source)||!cueValid(cue))return{gain:0,pan:0,distance:Infinity};
  const dx=source.x-listener.x,dy=source.y-listener.y,dz=source.z-listener.z,distance=Math.hypot(dx,dy,dz);
  const range=ISLES_REMOTE_VOCAL_LIMITS_V270.ranges[cue],near=ISLES_REMOTE_VOCAL_LIMITS_V270.nearMeters;
  const falloff=clamp(1-(distance-near)/(range-near),0,1);
  return{distance,gain:ISLES_REMOTE_VOCAL_LIMITS_V270.maximumGain*falloff*falloff,
    pan:distance<.001?0:clamp((dx*Math.cos(listener.yaw)-dz*Math.sin(listener.yaw))/distance,-1,1)};
}

/** No network URLs, no private AudioContext, no queued unlock and no replay after
 * a join, pause or discontinuity. A late factory can only be used by a later update. */
export function createIslesRemoteAudioV270(options:IslesRemoteAudioOptionsV270) {
  const maxPeers=count(options.maxPeers,7,7),maxVoices=count(options.maxVoices,4,4),slots=new Map<string,Slot>();
  let closed=false,suspended=false,lastNow=-Infinity,listener:IslesAudioListenerV270={x:0,y:0,z:0,yaw:0};
  let creating=0,started=0,suppressed=0,expired=0,released=0,failures=0;
  const receiptTime=(slot:Slot):number|null=>{
    const receipt=slot.receipt;if(!receipt)return null;
    try {const now=options.nowMs(),age=receipt.time();
      if(finite(now)&&now<slot.activeDeadline&&finite(age)&&age>=0&&finite(receipt.duration)&&receipt.duration>0&&age<receipt.duration)return age;
    }catch{/* A broken clock must not hold an old pose. */}
    stop(slot);return null;
  };
  const stop=(slot:Slot)=>{
    const active=!!slot.receipt||slot.activeSequence>0;
    slot.request=null;slot.receipt=null;slot.activeSequence=0;slot.activeDeadline=0;slot.gain=0;slot.pan=0;slot.lowpassHz=null;
    if(active)try{slot.channel?.stop();}catch{failures++;}
  };
  const release=(slot:Slot)=>{
    stop(slot);slot.epoch++;
    const channel=slot.channel;slot.channel=null;
    if(channel){try{channel.dispose();}catch{failures++;}released++;}
  };
  const drop=(id:string)=>{const slot=slots.get(id);if(slot)release(slot);slots.delete(id);};
  const activeCount=()=>[...slots.values()].filter(slot=>receiptTime(slot)!==null).length;
  const safeDispose=(channel:IslesRemoteVocalChannelV270)=>{try{channel.dispose();}catch{failures++;}released++;};
  const ensureChannel=(slot:Slot)=>{
    const owned=[...slots.values()].filter(peer=>!!peer.channel).length;
    if(slot.channel||slot.creating||creating+owned>=maxPeers)return;
    const epoch=slot.epoch;slot.creating=true;creating++;
    const accept=(channel:IslesRemoteVocalChannelV270|null)=>{
      if(!channel){if(slots.get(slot.id)===slot&&slot.epoch===epoch)slot.request=null;return;}
      if(closed||slots.get(slot.id)!==slot||slot.epoch!==epoch){safeDispose(channel);return;}
      slot.channel=channel;
    };
    const finish=()=>{slot.creating=false;creating--;};
    try {
      const made=options.createChannel(slot.id,slot.session);
      if(made&&typeof (made as Promise<IslesRemoteVocalChannelV270|null>).then==="function"){
        void Promise.resolve(made).then(accept,()=>{failures++;if(slots.get(slot.id)===slot&&slot.epoch===epoch)slot.request=null;}).finally(finish);
      }else{accept(made as IslesRemoteVocalChannelV270|null);finish();}
    }catch{failures++;slot.request=null;finish();}
  };
  const currentAge=(event:CueEvent,now:number)=>now-event.startedAt*1000;
  const eventCurrent=(event:CueEvent,now:number)=>finite(event.startedAt)&&currentAge(event,now)>=-.5&&
    currentAge(event,now)<=ISLES_REMOTE_VOCAL_LIMITS_V270.startAgeMs&&currentAge(event,now)<event.duration*1000;
  const spatialFor=(slot:Slot,cue:YautjaVocalCue)=>{
    const spatial=islesSpatialVocalV270(listener,slot.peer.state,cue);
    if(spatial.gain<=0||!options.occlusion)return{...spatial,lowpassHz:null};
    try{
      const obstruction=options.occlusion(listener,slot.peer.state);
      const gain=finite(obstruction.gain)?clamp(obstruction.gain,.05,1):.32;
      const lowpassHz=obstruction.lowpassHz===null?null:finite(obstruction.lowpassHz)?clamp(obstruction.lowpassHz,40,14000):1100;
      return{...spatial,gain:spatial.gain*gain,lowpassHz};
    }catch{failures++;return{...spatial,gain:spatial.gain*.32,lowpassHz:1100};}
  };
  const requestStart=(slot:Slot,frameNow:number)=>{
    const event=slot.request;if(!event)return;
    let clock:number;
    try{clock=options.nowMs();}catch{clock=NaN;}
    const now=Math.max(frameNow,clock);
    if(!finite(now)||!eventCurrent(event,now)){slot.request=null;expired++;return;}
    const spatial=spatialFor(slot,event.cue);
    if(spatial.gain<=0){slot.request=null;suppressed++;return;}
    const active=receiptTime(slot)!==null;
    if(!active&&activeCount()>=maxVoices){slot.request=null;suppressed++;return;}
    ensureChannel(slot);if(!slot.channel)return;
    // The creation path may be synchronous and expensive. Check the actual clock again.
    try{clock=options.nowMs();}catch{clock=NaN;}
    const finalNow=Math.max(frameNow,clock);
    slot.request=null;
    if(!finite(finalNow)||!eventCurrent(event,finalNow)){expired++;return;}
    try {
      const receipt=slot.channel.cue(event.cue,{maskClosed:event.maskClosed,variant:event.variant,gain:spatial.gain,pan:spatial.pan,
        offsetSeconds:Math.max(0,currentAge(event,finalNow))/1000,...(options.occlusion?{lowpassHz:spatial.lowpassHz}:{})});
      if(receipt){slot.receipt=receipt;slot.activeSequence=event.seq;slot.activeDeadline=(event.startedAt+event.duration)*1000;slot.maskClosed=event.maskClosed;
        slot.channel.setMaskClosed?.(currentMaskClosed(slot));
        if(receiptTime(slot)!==null){slot.gain=spatial.gain;slot.pan=spatial.pan;slot.lowpassHz=spatial.lowpassHz;started++;return;}
        failures++;
      }else suppressed++;
    }catch{stop(slot);failures++;}
  };
  const refresh=(slot:Slot)=>{
    if(receiptTime(slot)===null)return;
    const spatial=spatialFor(slot,slot.receipt!.cue);
    if(spatial.gain<=0){stop(slot);return;}
    slot.gain=spatial.gain;slot.pan=spatial.pan;slot.lowpassHz=spatial.lowpassHz;
    try{
      slot.channel?.setMaskClosed?.(currentMaskClosed(slot));
      slot.channel?.setSpatial(spatial.gain,spatial.pan,options.occlusion?spatial.lowpassHz:undefined);
    }catch{stop(slot);failures++;}
  };
  const suspend=()=>{if(closed)return;suspended=true;for(const slot of slots.values()){stop(slot);slot.ready=false;}};
  return {
    update(frame:IslesRemoteAudioFrameV270) {
      if(closed)return;
      const validNow=finite(frame.nowMs)&&frame.nowMs>=0;
      const backwards=validNow&&frame.nowMs<lastNow;
      const blocked=!!frame.paused||!!frame.hidden||!validNow||!boundedPoint(frame.listener)||!finite(frame.listener.yaw);
      const resume=suspended&&!blocked;
      if(backwards)for(const slot of slots.values()){release(slot);slot.ready=false;}
      if(validNow)lastNow=frame.nowMs;
      if(!blocked)listener={...frame.listener};
      suspended=blocked;
      const admitted:typeof frame.peers[number][]=[],seen=new Set<string>();
      for(const peer of frame.peers){
        if(admitted.length>=maxPeers)break;
        if(typeof peer.id!=="string"||!peer.id.length||peer.id.length>64||seen.has(peer.id)||!viewValid(peer.presentation)||!boundedPoint(peer.state))continue;
        seen.add(peer.id);admitted.push(peer);
      }
      for(const id of slots.keys())if(!seen.has(id))drop(id);
      for(const peer of admitted){
        const view=peer.presentation!,vocal=vocalValid(peer.vocal,view)?peer.vocal:null,incoming=vocal?.seq??0,
          alive=peer.state.health===undefined||finite(peer.state.health)&&peer.state.health>0;
        let slot=slots.get(peer.id);
        if(!slot||slot.session!==view.session||slot.revision!==view.revision){
          if(slot)drop(peer.id);
          slot={id:peer.id,session:view.session,revision:view.revision,sequence:incoming,ready:false,alive,epoch:0,
            channel:null,creating:false,request:null,receipt:null,activeSequence:0,activeDeadline:0,maskClosed:false,gain:0,pan:0,lowpassHz:null,peer};slots.set(peer.id,slot);
        }
        slot.peer=peer;
        const revived=!slot.alive&&alive;
        if(slot.alive&&!alive)release(slot);
        slot.alive=alive;
        const fresh=view.fresh&&!!view.frame&&finite(view.ageMs)&&view.ageMs>=0&&view.ageMs<=ISLES_REMOTE_VOCAL_LIMITS_V270.freshMs;
        if(blocked||!fresh||!alive){stop(slot);slot.ready=false;slot.sequence=Math.max(slot.sequence,incoming);continue;}
        if(!slot.ready||resume||revived||backwards){slot.ready=true;slot.sequence=Math.max(slot.sequence,incoming);stop(slot);continue;}
        refresh(slot);
        // A stop/expiry is a tombstone in the separate stream. Old V269 visual
        // cues can neither start nor prolong an audible voice.
        if(!vocal){stop(slot);continue;}
        if(incoming<slot.sequence)continue;
        if(!vocal.voice){stop(slot);slot.sequence=Math.max(slot.sequence,incoming);continue;}
        if(incoming>slot.sequence){
          slot.sequence=incoming;const event=vocal.voice;
          // Source receipts already passed that hunter's priority/cooldown gate.
          // A replacement may stop only this peer's exclusively owned channel.
          stop(slot);
          if(eventValid(event,incoming)&&eventCurrent(event,frame.nowMs))slot.request={...event};
          else suppressed++;
        }
        requestStart(slot,frame.nowMs);
      }
    },
    /** Call on pause/visibility loss even when no scene frame is rendered. */
    suspend,
    receipt(id:string):YautjaVocalReceipt|null {const slot=slots.get(id);return slot&&receiptTime(slot)!==null?slot.receipt:null;},
    clear(){for(const id of slots.keys())drop(id);suspended=true;lastNow=-Infinity;},
    dispose(){if(closed)return;for(const id of slots.keys())drop(id);closed=true;suspended=true;},
    stats(){return{slots:slots.size,channels:[...slots.values()].filter(slot=>!!slot.channel).length,creating,active:activeCount(),
      maximumPeers:maxPeers,maximumVoices:maxVoices,started,suppressed,expired,released,failures,closed,lastUpdateMs:finite(lastNow)?lastNow:null,
      peers:[...slots.values()].map(slot=>{const age=receiptTime(slot);return{id:slot.id,session:slot.session,sequence:slot.sequence,ready:slot.ready,cue:slot.receipt?.cue??null,
      age,gain:slot.gain,pan:slot.pan,lowpassHz:slot.lowpassHz,pending:!!slot.request};})};},
  };
}
