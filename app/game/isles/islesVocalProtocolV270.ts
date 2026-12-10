import {islesPresentationSessionValidV269, islesRecordV269, ISLES_PRESENTATION_LIMITS_V269,
  type IslesPresentationClockV269} from "./islesHunterPresentationV269";
import type {YautjaVocalCue} from "../systems/yautjaVocalAudio";

/** Separate, optional one-shot stream. Existing V269 pose packets stay unchanged. */
export const ISLES_VOCAL_LIMITS_V270 = Object.freeze({packetBytes:384, peers:8, startAgeMs:250,
  futureToleranceMs:50, durationSeconds:8, startsPerSecond:8, startBurst:4});
export type IslesVocalEventV270 =
  | {action:"start";cue:YautjaVocalCue;variant:number;duration:number;maskClosed:boolean}
  | {action:"stop"};
export type IslesVocalPacketV270 = IslesVocalEventV270 & {v:1;session:string;revision:number;seq:number;t:number};
export interface IslesVocalVoiceV270 {
  seq:number;cue:YautjaVocalCue;variant:number;duration:number;maskClosed:boolean;
  /** Source start mapped once to observer-local monotonic seconds, not room/simulation time. */
  startedAt:number;
}
export interface IslesVocalViewV270 {
  session:string;revision:number;seq:number;receivedAt:number;voice:IslesVocalVoiceV270|null;
}
const finite=(value:unknown,min:number,max:number):value is number=>typeof value==="number"&&Number.isFinite(value)&&value>=min&&value<=max;
const sequence=(value:unknown):value is number=>Number.isSafeInteger(value)&&finite(value,1,2147483647);
const cues:readonly YautjaVocalCue[]=["click","growl","roar","pain","breath"];

/** No URL, sample ID, blob, arbitrary duration, nested extension or history flag can cross this boundary. */
export function parseIslesVocalPacketV270(raw:unknown):IslesVocalPacketV270|null {
  if(!islesRecordV269(raw)||raw.v!==1||!islesPresentationSessionValidV269(raw.session)||!sequence(raw.revision)||
    !sequence(raw.seq)||!finite(raw.t,0,1e9)||(raw.action!=="start"&&raw.action!=="stop"))return null;
  const keys=raw.action==="start"?["v","session","revision","seq","t","action","cue","variant","duration","maskClosed"]:
    ["v","session","revision","seq","t","action"];
  if(Object.keys(raw).some(key=>!keys.includes(key))||keys.some(key=>!Object.hasOwn(raw,key)))return null;
  if(raw.action==="start"&&(!cues.includes(raw.cue as YautjaVocalCue)||!Number.isInteger(raw.variant)||!finite(raw.variant,0,2)||
    !finite(raw.duration,.025,ISLES_VOCAL_LIMITS_V270.durationSeconds)||typeof raw.maskClosed!=="boolean"))return null;
  try{if(JSON.stringify(raw).length>ISLES_VOCAL_LIMITS_V270.packetBytes)return null;}catch{return null;}
  const base={v:1 as const,session:raw.session,revision:raw.revision,seq:raw.seq,t:raw.t};
  return raw.action==="stop"?{...base,action:"stop"}:{...base,action:"start",cue:raw.cue as YautjaVocalCue,
    variant:raw.variant as number,duration:raw.duration as number,maskClosed:raw.maskClosed as boolean};
}

type Budget={tokens:number;at:number};
const budget=():Budget=>({tokens:ISLES_VOCAL_LIMITS_V270.startBurst,at:-Infinity});
function allowStart(value:Budget,now:number) {
  value.tokens=Math.min(ISLES_VOCAL_LIMITS_V270.startBurst,value.tokens+Math.max(0,now-value.at)*ISLES_VOCAL_LIMITS_V270.startsPerSecond/1000);
  value.at=now;
  if(value.tokens<1)return false;
  value.tokens--;return true;
}

/** Only immediate sends: unlock, reconnect and a later frame cannot flush old calls. */
export function createIslesVocalSenderV270(session:string,nowMs:()=>number,send:(packet:IslesVocalPacketV270)=>boolean) {
  let seq=0,active=false,activeRevision=0,lastTime=-Infinity;
  const quota=budget();
  return {
    send(event:IslesVocalEventV270,revision:number):boolean {
      const now=nowMs();
      if(!Number.isFinite(now)||now<0||now<lastTime||seq>=2147483647)return false;
      // Appearance may have changed locally while its paced send is still pending.
      // Stop always cancels the revision that actually started this voice.
      const packet=parseIslesVocalPacketV270({...event,v:1,session,revision:event.action==="stop"?activeRevision:revision,seq:seq+1,t:now/1000});
      if(!packet||packet.action==="stop"&&!active)return false;
      if(packet.action==="start"&&!allowStart(quota,now))return false;
      if(!send(packet))return false;
      seq=packet.seq;lastTime=now;active=packet.action==="start";activeRevision=active?packet.revision:0;return true;
    },
    /** Preserve sequence high-water marks even when transport membership disappears. */
    clear(){active=false;activeRevision=0;},
  };
}

type Peer={session:string;seq:number;t:number;revision:number;receivedAt:number;voice:IslesVocalVoiceV270|null;
  quota:Budget;canStop:boolean};
/** Membership and the established V269 clock own every transient. Nothing is replayable on join. */
export function createIslesVocalStoreV270(clock:(id:string)=>IslesPresentationClockV269|null,maxPeers:number=ISLES_VOCAL_LIMITS_V270.peers) {
  const peers=new Map<string,Peer>(),limit=Math.min(ISLES_VOCAL_LIMITS_V270.peers,Math.max(1,Math.floor(maxPeers)));
  const fresh=(value:IslesPresentationClockV269,now:number)=>Number.isFinite(now)&&now>=value.receivedAt&&
    now-value.receivedAt<=ISLES_PRESENTATION_LIMITS_V269.freshMs;
  return {
    sync(members:readonly {id:string;presentationSession?:string}[]) {
      const admitted=members.slice(0,limit).filter(member=>typeof member.id==="string"&&member.id.length>0&&member.id.length<=64&&islesPresentationSessionValidV269(member.presentationSession));
      const ids=new Set(admitted.map(member=>member.id));
      for(const id of peers.keys())if(!ids.has(id))peers.delete(id);
      for(const member of admitted)if(peers.get(member.id)?.session!==member.presentationSession)peers.set(member.id,{
        session:member.presentationSession!,seq:0,t:-Infinity,revision:0,receivedAt:-Infinity,voice:null,quota:budget(),canStop:false});
    },
    receive(id:string,raw:unknown,now:number):boolean {
      const peer=peers.get(id),packet=parseIslesVocalPacketV270(raw);
      if(!peer||!packet||packet.session!==peer.session||!Number.isFinite(now)||now<0||packet.seq<=peer.seq)return false;
      // Rejected events are consumed, including stale, future, not-yet-equipped and throttled ones.
      peer.seq=packet.seq;peer.receivedAt=now;
      const mapping=clock(id);peer.voice=null;
      if(!mapping||mapping.session!==peer.session||packet.revision!==mapping.revision||packet.t<peer.t)return false;
      peer.revision=mapping.revision;
      const mappedAt=packet.t*1000+mapping.offsetMs,age=now-mappedAt;
      if(!Number.isFinite(mappedAt)||age < -ISLES_VOCAL_LIMITS_V270.futureToleranceMs)return false;
      peer.t=packet.t;
      if(packet.action==="stop") {
        // A stop has its own reserved capacity: at most one per accepted start, even at full quota.
        const accepted=peer.canStop;peer.canStop=false;return accepted;
      }
      if(!fresh(mapping,now)||age>ISLES_VOCAL_LIMITS_V270.startAgeMs||age>=packet.duration*1000||!allowStart(peer.quota,now))return false;
      peer.voice={seq:packet.seq,cue:packet.cue,variant:packet.variant,duration:packet.duration,maskClosed:packet.maskClosed,
        startedAt:Math.min(now,mappedAt)/1000};
      peer.canStop=true;
      return true;
    },
    view(id:string,now:number):IslesVocalViewV270|null {
      const peer=peers.get(id),mapping=clock(id);
      if(!peer||!mapping||mapping.session!==peer.session){if(peer)peer.voice=null;return null;}
      if(peer.revision!==mapping.revision||!fresh(mapping,now)||peer.voice&&
        (now/1000<peer.voice.startedAt||now/1000-peer.voice.startedAt>=peer.voice.duration))peer.voice=null;
      return {session:peer.session,revision:mapping.revision,seq:peer.seq,receivedAt:peer.receivedAt,
        voice:peer.voice?{...peer.voice}:null};
    },
    clear(){peers.clear();},size:()=>peers.size,
  };
}
