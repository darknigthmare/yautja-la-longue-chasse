/** Lightweight protocol participant: no Three renderer and no gameplay simulation.
 * It uses the real client and equipped-profile sanitizer. Commands author test
 * input events; the receiving game owns all audio, native rendering and cleanup. */
import {createIslesRealtimeClientV1,type IslesSocketV1,type IslesHunterStateV1} from '../../app/game/isles/islesRealtimeV1';
import {buildIslesHunterAppearanceV269,type IslesHunterPresentationFrameV269} from '../../app/game/isles/islesHunterPresentationV269';
import {defaultSave} from '../../app/game/save';
import type {YautjaVocalCue} from '../../app/game/systems/yautjaVocalAudio';
import {YAUTJA_VOCAL_PRESETS} from '../../app/game/systems/yautjaVocalAudio';

const campaign=defaultSave('2026-12-08T00:00:00Z');
campaign.appearance={...campaign.appearance,userVariant:undefined,bodyMorphId:'feral',headStyleId:'reference',biomaskId:'feral',
  piecesV146:{...campaign.appearance.piecesV146,skin:{primary:'#a6bd6d',secondary:null,accent:null,light:null},chest:{primary:'#277e87',secondary:null,accent:null,light:null}}};
// Match the earlier Feral observer fixture: keep its facial silhouette readable
// without an equipped shoulder cannon crossing the face in this side view.
campaign.loadout={...campaign.loadout,weaponIds:['combistick','wristblades']};
const profile=buildIslesHunterAppearanceV269({...campaign,gauntletVariantId:'jungle-hunter'})!;
let state:IslesHunterStateV1={x:0,y:0,z:0,facing:1,cloaked:false,health:100,riding:null,inside:null};
let frame:IslesHunterPresentationFrameV269={pose:'idle',phase:0,speed:0,verticalVelocity:0,maskWorn:false,weaponSlot:0,aiming:false,aimAngle:0,bladeExtension:0,cloakAmount:0,cloakProfile:'feral-2022'};
let active=true,appearanceSent=false;
const connect=()=>createIslesRealtimeClientV1({projectUrl:location.origin,publishableKey:'local-test-only',code:'K7M2QX',id:'v270-audio-peer',name:'Feral témoin',
  open:()=>new WebSocket(location.origin.replace(/^http/,'ws')+'/realtime/v1/websocket') as unknown as IslesSocketV1,clock:()=>performance.now()});
let client=connect();
const tick=()=>{if(!active||client.status!=='open')return;if(!appearanceSent)appearanceSent=client.sendAppearance(profile);
  client.sendPresentation(frame);client.send({type:'state',t:performance.now()/1000,state});};
const interval=window.setInterval(tick,60);
const qa={
  state:()=>({status:client.status,members:client.hunters(),remotes:client.remotes(performance.now()).map(peer=>({id:peer.id,vocal:client.vocal(peer.id),presentation:client.presentation(peer.id)})),state,frame}),
  place(next:Partial<IslesHunterStateV1>){state={...state,...next};tick();},
  pose(next:Partial<IslesHunterPresentationFrameV269>){frame={...frame,...next};tick();},
  start(cue:YautjaVocalCue='growl'){return client.sendVocal({action:'start',cue,variant:1,duration:YAUTJA_VOCAL_PRESETS[cue].duration,maskClosed:false});},
  stop:()=>client.sendVocal({action:'stop'}),
  stream(value:boolean){active=value;if(value)tick();},
  leave(){active=false;client.close();},
  rejoin(){client.close();client=connect();active=true;appearanceSent=false;},
  dispose(){window.clearInterval(interval);client.close();},
};
(window as unknown as {islesVocalPeerQA:typeof qa}).islesVocalPeerQA=qa;
