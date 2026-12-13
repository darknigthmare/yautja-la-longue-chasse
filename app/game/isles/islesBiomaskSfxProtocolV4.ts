import {islesPresentationSessionValidV269, ISLES_PRESENTATION_LIMITS_V269,
  type IslesPresentationClockV269} from "./islesHunterPresentationV269";
import {parseIslesBiomaskPacketV3, type IslesBiomaskPacketV3} from "./islesBiomaskNetworkV3";
import {islesBiomaskWorldEventV4, type IslesBiomaskSfxEventV4, type IslesBiomaskWorldSoundV4} from "./islesBiomaskSfxV4";

/** An optional, non-replayable stream. The V3 physical packet is unchanged. */
export const ISLES_BIOMASK_SFX_LIMITS_V4=Object.freeze({packetBytes:1536,peers:8,events:4,startAgeMs:250,
  futureToleranceMs:50,lifetimeMs:400,packetsPerSecond:12,burst:6});
export type IslesBiomaskSfxPacketV4=IslesBiomaskSfxEventV4&{v:1;session:string;revision:number;seq:number;t:number};
export interface IslesBiomaskSfxBatchV4 {seq:number;maskId:string;world:string;events:IslesBiomaskWorldSoundV4[];startedAt:number}
export interface IslesBiomaskSfxViewV4 {session:string;revision:number;seq:number;receivedAt:number;world:string|null;blocked:boolean;batch:IslesBiomaskSfxBatchV4|null}
export interface IslesBiomaskSfxSourceV4 {clock:IslesPresentationClockV269;maskId:string|null}
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const sequence=(v:unknown):v is number=>Number.isSafeInteger(v)&&finite(v,1,2147483647);
const identifier=(v:unknown,max:number):v is string=>typeof v==="string"&&v.length>0&&v.length<=max&&v.trim()===v&&
  !/[\u0000-\u001f\u007f]/.test(v)&&!/(?:https?:|data:|blob:|file:|\/\/|\\|\.\.\/|^\/)/i.test(v);
function record(v:unknown,keys:readonly string[]):v is Record<string,unknown> {
  if(!v||typeof v!=="object"||Array.isArray(v))return false;
  const prototype=Object.getPrototypeOf(v),descriptors=Object.getOwnPropertyDescriptors(v);
  return (prototype===Object.prototype||prototype===null)&&Reflect.ownKeys(v).length===keys.length&&
    keys.every(key=>Object.hasOwn(descriptors,key)&&descriptors[key].enumerable&&"value" in descriptors[key]);
}
function event(raw:unknown,maskId:string):IslesBiomaskWorldSoundV4|null {
  if(!record(raw,["type","position"])||!islesBiomaskWorldEventV4(raw.type,maskId)||!record(raw.position,["x","y","z"])||
    !finite(raw.position.x,-62500,62500)||!finite(raw.position.y,-10000,10000)||!finite(raw.position.z,-62500,62500))return null;
  return {type:raw.type,position:{x:raw.position.x,y:raw.position.y,z:raw.position.z}};
}
export function parseIslesBiomaskSfxPacketV4(raw:unknown):IslesBiomaskSfxPacketV4|null {
  // Read only data properties, including action; hostile accessors are not evaluated.
  if(!raw||typeof raw!=="object")return null;
  const action=Object.getOwnPropertyDescriptor(raw,"action")?.value;
  const keys=action==="events"?["v","session","revision","seq","t","action","maskId","world","events"]:
    ["v","session","revision","seq","t","action"];
  if(!record(raw,keys)||raw.v!==1||!islesPresentationSessionValidV269(raw.session)||!sequence(raw.revision)||
    !sequence(raw.seq)||!finite(raw.t,0,1e9)||(action!=="events"&&action!=="stop"))return null;
  const base={v:1 as const,session:raw.session,revision:raw.revision,seq:raw.seq,t:raw.t};
  if(action==="stop")return {...base,action:"stop"};
  if(!identifier(raw.maskId,256)||!identifier(raw.world,160)||!Array.isArray(raw.events)||raw.events.length<1||
    raw.events.length>ISLES_BIOMASK_SFX_LIMITS_V4.events)return null;
  const events:IslesBiomaskWorldSoundV4[]=[];
  for(let i=0;i<raw.events.length;i++) {
    const descriptor=Object.getOwnPropertyDescriptor(raw.events,String(i));
    if(!descriptor||!("value" in descriptor))return null;
    const clean=event(descriptor.value,raw.maskId);
    if(!clean||events.some(value=>value.type===clean.type))return null;
    events.push(clean);
  }
  const packet={...base,action:"events" as const,maskId:raw.maskId,world:raw.world,events};
  return new TextEncoder().encode(JSON.stringify(packet)).byteLength<=ISLES_BIOMASK_SFX_LIMITS_V4.packetBytes?packet:null;
}
type Budget={tokens:number;at:number};
const budget=():Budget=>({tokens:ISLES_BIOMASK_SFX_LIMITS_V4.burst,at:-Infinity});
function allow(value:Budget,now:number) {
  value.tokens=Math.min(ISLES_BIOMASK_SFX_LIMITS_V4.burst,value.tokens+Math.max(0,now-value.at)*ISLES_BIOMASK_SFX_LIMITS_V4.packetsPerSecond/1000);
  value.at=now;if(value.tokens<1)return false;value.tokens--;return true;
}
/** No deferred queue: transport/autoplay recovery cannot flush prior actions. */
export function createIslesBiomaskSfxSenderV4(session:string,nowMs:()=>number,send:(packet:IslesBiomaskSfxPacketV4)=>boolean) {
  let seq=0,active=false,activeRevision=0,lastTime=-Infinity;
  const quota=budget();
  return {
    send(value:IslesBiomaskSfxEventV4,revision:number):boolean {
      const now=nowMs();if(!finite(now,0,1e12)||now<lastTime||seq>=2147483647)return false;
      const packet=parseIslesBiomaskSfxPacketV4({...value,v:1,session,revision:value.action==="stop"?activeRevision:revision,seq:seq+1,t:now/1000});
      if(!packet||packet.action==="stop"&&!active||packet.action==="events"&&!allow(quota,now))return false;
      if(!send(packet))return false;
      seq=packet.seq;lastTime=now;active=packet.action==="events";activeRevision=active?packet.revision:0;return true;
    },
    clear(){active=false;activeRevision=0;},
  };
}
type Peer={session:string;seq:number;t:number;revision:number;receivedAt:number;admittedAt:number;batch:IslesBiomaskSfxBatchV4|null;
  quota:Budget;canStop:boolean;physical:{world:string;maskId:string|null;paused:boolean;t:number;receivedAt:number;revision:number}|null;barrier:number};

/** Only an admitted peer's confirmed physical packets feed observeBiomask.
 * Delayed/interpolated views never determine an onset or a pause boundary. */
export function createIslesBiomaskSfxStoreV4(source:(id:string,now:number)=>IslesBiomaskSfxSourceV4|null,
  maxPeers:number=ISLES_BIOMASK_SFX_LIMITS_V4.peers) {
  const peers=new Map<string,Peer>(),limit=Math.min(ISLES_BIOMASK_SFX_LIMITS_V4.peers,Math.max(1,Math.floor(maxPeers)));
  const fresh=(clock:IslesPresentationClockV269,now:number)=>Number.isFinite(now)&&now>=clock.receivedAt&&now-clock.receivedAt<=ISLES_PRESENTATION_LIMITS_V269.freshMs;
  const blocked=(peer:Peer,ref:IslesBiomaskSfxSourceV4|null,now:number)=>!ref||ref.clock.session!==peer.session||!fresh(ref.clock,now)||
    !peer.physical||peer.physical.paused||peer.physical.revision!==ref.clock.revision||peer.physical.maskId!==ref.maskId||ref.maskId===null||
    now<peer.physical.receivedAt||now-peer.physical.receivedAt>ISLES_PRESENTATION_LIMITS_V269.freshMs;
  return {
    sync(members:readonly {id:string;presentationSession?:string}[],now:number) {
      if(!finite(now,0,1e12))return;
      const admitted=members.slice(0,limit).filter(member=>identifier(member.id,64)&&islesPresentationSessionValidV269(member.presentationSession));
      const ids=new Set(admitted.map(member=>member.id));for(const id of peers.keys())if(!ids.has(id))peers.delete(id);
      for(const member of admitted)if(peers.get(member.id)?.session!==member.presentationSession)peers.set(member.id,{
        session:member.presentationSession!,seq:0,t:-Infinity,revision:0,receivedAt:-Infinity,admittedAt:now,batch:null,
        quota:budget(),canStop:false,physical:null,barrier:-Infinity});
    },
    observeBiomask(id:string,raw:IslesBiomaskPacketV3,now:number) {
      const peer=peers.get(id),packet=parseIslesBiomaskPacketV3(raw),ref=source(id,now);
      if(!peer||!packet||!ref||!finite(now,0,1e12)||packet.session!==peer.session||packet.revision!==ref.clock.revision||
        packet.snapshot.item?.mask.maskId!==ref.maskId&&packet.snapshot.item!==null||packet.t<(peer.physical?.t??-Infinity))return;
      if(peer.revision!==packet.revision){peer.batch=null;peer.canStop=false;peer.physical=null;peer.barrier=-Infinity;}
      peer.revision=packet.revision;
      const snapshot=packet.snapshot;
      peer.physical={world:snapshot.world,maskId:snapshot.item?.mask.maskId??null,paused:snapshot.paused,t:packet.t,revision:packet.revision,
        receivedAt:now-(packet.baseline?packet.ageMs??0:0)};
      if(snapshot.paused||!snapshot.item){peer.barrier=Math.max(peer.barrier,packet.t);peer.batch=null;peer.canStop=false;}
    },
    receive(id:string,raw:unknown,now:number):boolean {
      const peer=peers.get(id),packet=parseIslesBiomaskSfxPacketV4(raw);
      if(!peer||!packet||packet.session!==peer.session||!finite(now,0,1e12)||packet.seq<=peer.seq)return false;
      // Consume rejected new sequences too: later unlock/state cannot repair them.
      peer.seq=packet.seq;peer.receivedAt=now;peer.batch=null;
      const ref=source(id,now);
      if(!ref||ref.clock.session!==peer.session||packet.revision!==ref.clock.revision||packet.t<peer.t)return false;
      const mappedAt=packet.t*1000+ref.clock.offsetMs,age=now-mappedAt;
      if(!Number.isFinite(mappedAt)||age < -ISLES_BIOMASK_SFX_LIMITS_V4.futureToleranceMs)return false;
      peer.t=packet.t;peer.revision=packet.revision;
      if(packet.action==="stop") {
        peer.barrier=Math.max(peer.barrier,packet.t);const accepted=peer.canStop;peer.canStop=false;return accepted;
      }
      if(blocked(peer,ref,now)||packet.maskId!==ref.maskId||packet.world!==peer.physical!.world||packet.t<=peer.barrier||
        mappedAt<peer.admittedAt||age>ISLES_BIOMASK_SFX_LIMITS_V4.startAgeMs||!allow(peer.quota,now))return false;
      peer.batch={seq:packet.seq,maskId:packet.maskId,world:packet.world,events:packet.events,startedAt:Math.min(now,mappedAt)/1000};
      peer.canStop=true;return true;
    },
    view(id:string,now:number):IslesBiomaskSfxViewV4|null {
      const peer=peers.get(id),ref=source(id,now);
      if(!peer||!ref||ref.clock.session!==peer.session){if(peer)peer.batch=null;return null;}
      const unavailable=blocked(peer,ref,now)||peer.revision!==ref.clock.revision;
      if(unavailable||peer.batch&&(now/1000<peer.batch.startedAt||(now/1000-peer.batch.startedAt)*1000>=ISLES_BIOMASK_SFX_LIMITS_V4.lifetimeMs))peer.batch=null;
      return {session:peer.session,revision:ref.clock.revision,seq:peer.seq,receivedAt:peer.receivedAt,world:peer.physical?.world??null,blocked:unavailable,
        batch:peer.batch?{...peer.batch,events:peer.batch.events.map(value=>({...value,position:{...value.position}}))}:null};
    },
    clear(){peers.clear();},size:()=>peers.size,
  };
}
