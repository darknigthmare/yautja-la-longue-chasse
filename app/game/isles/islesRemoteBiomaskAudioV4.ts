import type {SceneAudioPlayback, SceneAudioSound} from "../systems/sceneAudio";
import {hunterBiomaskIdentityV2} from "../systems/biomaskIdentityV2";
import type {IslesHunterPresentationViewV269} from "./islesHunterPresentationV269";
import type {IslesAudioListenerV270} from "./islesRemoteAudioV270";
import {islesAudioLoopGainV1,islesAudioPanV1} from "./islesAudioV1";
import {ISLES_BIOMASK_SFX_LIMITS_V4,type IslesBiomaskSfxViewV4} from "./islesBiomaskSfxProtocolV4";
import {islesBiomaskSoundDurationV4,islesBiomaskSoundV4,islesBiomaskWorldSfxV4,type IslesBiomaskWorldEventTypeV4} from "./islesBiomaskSfxV4";

/** Authored gameplay distances in metres; not measurements of film acoustics.
 * A maximum of four independent, owned one-shots may sound at once. */
export const ISLES_REMOTE_BIOMASK_AUDIO_LIMITS_V4=Object.freeze({peers:7,sounds:4,nearMeters:2,maximumGain:.7,freshMs:750,
  ranges:Object.freeze({"seal-release":10,"air-release":12,detach:8,stow:8,attach:10,connect:10,"ground-impact":14,pickup:8,impact:20,"ground-damage":20,"ground-failure":14})});
export interface IslesBiomaskAudioChannelV4 {
  play(sound:SceneAudioSound,playback?:SceneAudioPlayback):boolean;
  setSpatial(gain:number,pan:number):void;
  stop():void;
  dispose():void;
}
export interface IslesRemoteBiomaskPeerV4 {
  id:string;state:{x:number;y:number;z:number};presentation:IslesHunterPresentationViewV269|null;biomaskSfx:IslesBiomaskSfxViewV4|null;
}
export interface IslesRemoteBiomaskAudioFrameV4 {
  nowMs:number;world:string;listener:IslesAudioListenerV270;peers:readonly IslesRemoteBiomaskPeerV4[];paused?:boolean;hidden?:boolean;
}
export interface IslesRemoteBiomaskAudioOptionsV4 {
  /** Synchronous shared-engine factory. Pending unlocks never retain a cue. */
  createChannel:(id:string,session:string)=>IslesBiomaskAudioChannelV4|null;
  nowMs:()=>number;maxPeers?:number;maxSounds?:number;
}
const finitePoint=(v:{x:number;y:number;z:number})=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z)&&
  Math.abs(v.x)<=1e9&&Math.abs(v.y)<=1e9&&Math.abs(v.z)<=1e9;
export function islesSpatialBiomaskV4(listener:IslesAudioListenerV270,position:{x:number;y:number;z:number},type:IslesBiomaskWorldEventTypeV4) {
  if(!finitePoint(listener)||!finitePoint(position)||!Number.isFinite(listener.yaw))return {distance:Infinity,gain:0,pan:0};
  const dx=position.x-listener.x,dy=position.y-listener.y,dz=position.z-listener.z,distance=Math.hypot(dx,dy,dz);
  const falloff=islesAudioLoopGainV1({near:ISLES_REMOTE_BIOMASK_AUDIO_LIMITS_V4.nearMeters,far:ISLES_REMOTE_BIOMASK_AUDIO_LIMITS_V4.ranges[type],gain:1},distance);
  return {distance,gain:ISLES_REMOTE_BIOMASK_AUDIO_LIMITS_V4.maximumGain*falloff*falloff,pan:islesAudioPanV1(dx,dz,listener.yaw)};
}
type Active={channel:IslesBiomaskAudioChannelV4;until:number;position:{x:number;y:number;z:number};type:IslesBiomaskWorldEventTypeV4};
type Slot={session:string;revision:number;seq:number;world:string|null;ready:boolean;active:Active[]};
const bound=(value:number|undefined,fallback:number)=>Number.isFinite(value)?Math.min(fallback,Math.max(1,Math.floor(value!))):fallback;

/** Audio follows explicit, fresh event receipts only. Visual snapshots and the
 * V3 interpolated gesture cursor cannot start a sound. Each short sound keeps
 * its emission point (at most 340ms), including ground sounds whose owner moves. */
export function createIslesRemoteBiomaskAudioV4(options:IslesRemoteBiomaskAudioOptionsV4) {
  const slots=new Map<string,Slot>(),maximumPeers=bound(options.maxPeers,ISLES_REMOTE_BIOMASK_AUDIO_LIMITS_V4.peers),
    maximumSounds=bound(options.maxSounds,ISLES_REMOTE_BIOMASK_AUDIO_LIMITS_V4.sounds);
  let disposed=false,lastUpdateMs:number|null=null,scheduled=0,dropped=0;
  const release=(voice:Active)=>{voice.channel.stop();voice.channel.dispose();};
  const stop=(slot:Slot)=>{for(const voice of slot.active)release(voice);slot.active=[];};
  const activeCount=()=>[...slots.values()].reduce((sum,slot)=>sum+slot.active.length,0);
  const clear=()=>{for(const slot of slots.values())stop(slot);slots.clear();};
  return {
    update(frame:IslesRemoteBiomaskAudioFrameV4) {
      if(disposed)return;
      const {nowMs,listener}=frame,timeValid=Number.isFinite(nowMs)&&nowMs>=0;
      const backwards=!timeValid||lastUpdateMs!==null&&nowMs<lastUpdateMs;
      if(backwards)clear();
      lastUpdateMs=timeValid?nowMs:null;
      const globallyBlocked=backwards||frame.paused||frame.hidden||!finitePoint(listener)||!Number.isFinite(listener.yaw)||!frame.world;
      const peers=frame.peers.slice(0,maximumPeers),present=new Set(peers.map(peer=>peer.id));
      for(const [id,slot] of slots)if(!present.has(id)){stop(slot);slots.delete(id);}
      for(const peer of peers) {
        const view=peer.biomaskSfx,presentation=peer.presentation;
        if(!view||!presentation||!finitePoint(peer.state)) {const slot=slots.get(peer.id);if(slot){stop(slot);slot.ready=false;}continue;}
        let slot=slots.get(peer.id);
        const replaced=!slot||slot.session!==view.session||slot.revision!==view.revision||slot.world!==view.world;
        if(replaced) {
          if(slot)stop(slot);
          slot={session:view.session,revision:view.revision,seq:view.seq,world:view.world,ready:false,active:[]};slots.set(peer.id,slot);
        }
        const own=slot!,blocked=globallyBlocked||view.blocked||view.world!==frame.world||!presentation.fresh||!presentation.frame||
          presentation.ageMs>ISLES_REMOTE_BIOMASK_AUDIO_LIMITS_V4.freshMs||presentation.session!==view.session||presentation.revision!==view.revision;
        if(blocked) {own.seq=Math.max(own.seq,view.seq);own.ready=false;stop(own);continue;}
        for(let i=own.active.length-1;i>=0;i--) {
          const voice=own.active[i],spatial=islesSpatialBiomaskV4(listener,voice.position,voice.type);
          if(nowMs>=voice.until||spatial.gain<=0){release(voice);own.active.splice(i,1);}
          else voice.channel.setSpatial(spatial.gain,spatial.pan);
        }
        // Joining, coming back into view, changing appearance or resuming only
        // establishes a baseline. No existing batch can become a new action.
        if(replaced||!own.ready){own.seq=Math.max(own.seq,view.seq);own.ready=true;continue;}
        if(view.seq<=own.seq)continue;
        own.seq=view.seq;
        const batch=view.batch,maskId=hunterBiomaskIdentityV2(presentation.profile.appearance);
        if(!batch||batch.seq!==view.seq||batch.world!==frame.world||batch.maskId!==maskId){stop(own);continue;}
        const age=nowMs/1000-batch.startedAt;
        if(age<0||age*1000>ISLES_BIOMASK_SFX_LIMITS_V4.startAgeMs)continue;
        for(const event of batch.events.slice(0,ISLES_BIOMASK_SFX_LIMITS_V4.events)) {
          const cue=islesBiomaskWorldSfxV4(event.type,batch.maskId);
          if(!cue)continue;
          const duration=islesBiomaskSoundDurationV4(cue),spatial=islesSpatialBiomaskV4(listener,event.position,event.type);
          if(age>=duration||spatial.gain<=0||activeCount()>=maximumSounds){dropped++;continue;}
          const channel=options.createChannel(peer.id,view.session);
          if(!channel){dropped++;continue;}
          // A slow factory must not extend or restart a nearly expired click.
          const at=options.nowMs(),offset=at/1000-batch.startedAt;
          if(!Number.isFinite(at)||at<nowMs||offset<0||offset>=duration||offset*1000>ISLES_BIOMASK_SFX_LIMITS_V4.startAgeMs){channel.dispose();dropped++;continue;}
          channel.setSpatial(spatial.gain,spatial.pan);
          if(!channel.play(islesBiomaskSoundV4(cue),{offsetSeconds:offset})){channel.dispose();dropped++;continue;}
          own.active.push({channel,until:(batch.startedAt+duration)*1000,position:{...event.position},type:event.type});scheduled++;
        }
      }
    },
    /** Call on pause/visibility transitions even when scene drawing is stopped. */
    suspend(){for(const slot of slots.values()){stop(slot);slot.ready=false;}},
    clear,
    dispose(){if(disposed)return;disposed=true;clear();},
    stats(){return {slots:slots.size,active:activeCount(),scheduled,dropped,maximumPeers,maximumSounds,lastUpdateMs,
      peers:[...slots].map(([id,slot])=>({id,session:slot.session,revision:slot.revision,seq:slot.seq,ready:slot.ready,active:slot.active.length}))};},
  };
}
