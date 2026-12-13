import React from "react";
import {createRoot} from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave} from "../../app/game/save";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";
import {createModularHunterCanvasRenderer, type ModularHunterCanvasFrame} from "../../app/game/HuntCanvas";
import {createBiomaskLifecycleV1,type BiomaskLifecycleV1} from "../../app/game/systems/biomaskLifecycleV1";
import type {YautjaVocalReceipt} from "../../app/game/systems/yautjaVocalAudio";
import {GameAudio} from "../../app/game/sound";

/** Two explicitly selected native loadouts. Each page's JavaScript realm owns a separate
 * Isles store. The actual component, simulation and WebSocket client run here. */
const query=new URLSearchParams(location.search),second=query.get("hunter")==="b";
// Optional V4 evidence: observe real SceneAudio calls and native source starts.
// Every wrapper delegates unchanged to production/native methods. No replacement
// sound, context, transport or unlock path is installed by this fixture.
const audioPlaysV4:{accepted:boolean;nativeStarts:number;states:string[];tones:number;noises:number;offset:number;mix:ReturnType<GameAudio["getMix"]>}[]=[];
if(query.get("audioV4")==="1"){
  let current:typeof audioPlaysV4[number]|null=null;
  const bufferStart=AudioBufferSourceNode.prototype.start,oscillatorStart=OscillatorNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(this:AudioBufferSourceNode,...args:Parameters<AudioBufferSourceNode["start"]>){
    bufferStart.apply(this,args);if(current){current.nativeStarts++;current.states.push(this.context.state);}
  };
  OscillatorNode.prototype.start=function(this:OscillatorNode,...args:Parameters<OscillatorNode["start"]>){
    oscillatorStart.apply(this,args);if(current){current.nativeStarts++;current.states.push(this.context.state);}
  };
  const createSceneAudio=GameAudio.prototype.createSceneAudio;
  GameAudio.prototype.createSceneAudio=function(this:GameAudio){
    const channel=createSceneAudio.call(this),play=channel.play.bind(channel);
    channel.play=(sound,playback)=>{
      const record={accepted:false,nativeStarts:0,states:[] as string[],tones:sound.tones?.length??0,noises:sound.noises?.length??0,offset:playback?.offsetSeconds??0,mix:this.getMix()};
      current=record;try{record.accepted=play(sound,playback);return record.accepted;}
      finally{current=null;if(audioPlaysV4.length<256)audioPlaysV4.push(record);}
    };
    return channel;
  };
}
const campaign=defaultSave("2026-12-10T12:00:00Z");
campaign.appearance={...campaign.appearance,presetId:"custom",userVariant:undefined,bodyMorphId:second?"feral":"classic",
  headStyleId:"reference",biomaskId:second?"feral":"jungle"};
const hunter=islesHunterLoadoutV268(campaign),before=JSON.stringify(campaign),memory=new Map<string,string>();
const storage={getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>{memory.set(key,value);}};
const readStorage=()=>storage;
createRoot(document.getElementById("root")!).render(<IslesModeV1 embedded hunter={hunter} initialSeed={61330}
  localRoom={{url:query.get("room")??"",name:second?"Feral témoin":"Jungle propriétaire"}}
  readProfileStorage={readStorage} onExit={()=>{}}/>);

async function canvasHash(canvas:HTMLCanvasElement){
  const pixels=canvas.getContext("2d")!.getImageData(0,0,canvas.width,canvas.height).data;
  const hash=await crypto.subtle.digest("SHA-256",pixels);
  return [...new Uint8Array(hash)].map(value=>value.toString(16).padStart(2,"0")).join("");
}
const ownerProfile=()=>islesHunterLoadoutV268({...campaign,appearance:{...campaign.appearance,bodyMorphId:"classic",biomaskId:"jungle"}});
async function pureCopyProbe(expectedGround?:BiomaskLifecycleV1,profile= hunter){
  const [painter,control]=await Promise.all([createModularHunterCanvasRenderer({...profile,reducedMotion:true}),
    createModularHunterCanvasRenderer({...profile,reducedMotion:true})]);
  try{
    const receipt:YautjaVocalReceipt={cue:"growl",source:"synth",startedAt:1,duration:2,time:()=>.1};
    const body:ModularHunterCanvasFrame={seconds:1.1,pose:"idle",phase:.2,maskWorn:true,
      biomaskV1:createBiomaskLifecycleV1(profile.appearance.biomaskId),faceCue:{cue:"growl",at:1},vocalReceipt:receipt,
      maskFlashAt:1,maskFlashNow:1.1,visionMode:"normal"};
    painter.render(body);control.render(body);
    const bodyBefore=await canvasHash(painter.canvas),opticsBefore=await canvasHash(painter.maskOpticsCanvas),intensityBefore=painter.maskOpticsIntensity;
    // Equal readback counts keep Chromium's Canvas CPU/GPU heuristic identical
    // for the copied painter and its untouched control.
    const controlBodyBefore=await canvasHash(control.canvas),controlOpticsBefore=await canvasHash(control.maskOpticsCanvas);
    const target=document.createElement("canvas");
    const ground={...(expectedGround??body.biomaskV1!),location:"ground" as const,condition:expectedGround?.condition??38,ground:{x:192,y:436},operation:null};
    const copied=painter.renderBiomaskObjectV3({...body,seconds:900,biomaskV1:ground},target);
    const normalGround=target.toDataURL("image/png");
    painter.renderBiomaskObjectV3({...body,seconds:901,biomaskV1:ground,visionMode:"native-red"},target);
    const nativeGround=target.toDataURL("image/png");
    const bodyAfter=await canvasHash(painter.canvas),opticsAfter=await canvasHash(painter.maskOpticsCanvas),intensityAfter=painter.maskOpticsIntensity;
    const controlBodyAfter=await canvasHash(control.canvas),controlOpticsAfter=await canvasHash(control.maskOpticsCanvas);
    const data=target.getContext("2d")!.getImageData(0,0,target.width,target.height).data;
    let opaquePixels=0;for(let i=3;i<data.length;i+=4)if(data[i]>16)opaquePixels++;
    const later={...body,seconds:1.2,maskFlashNow:1.2};painter.render(later);control.render(later);
    const laterBody=await canvasHash(painter.canvas),controlBody=await canvasHash(control.canvas);
    const laterOptics=await canvasHash(painter.maskOpticsCanvas),controlOptics=await canvasHash(control.maskOpticsCanvas);
    const opticsPixels=painter.maskOpticsCanvas.getContext("2d")!.getImageData(0,0,384,512).data;
    const controlPixels=control.maskOpticsCanvas.getContext("2d")!.getImageData(0,0,384,512).data;
    let differingPixels=0,maxChannelDelta=0;for(let i=0;i<opticsPixels.length;i+=4){let different=false;
      for(let j=0;j<4;j++){const delta=Math.abs(opticsPixels[i+j]-controlPixels[i+j]);different||=delta>0;maxChannelDelta=Math.max(maxChannelDelta,delta);}if(different)differingPixels++;}
    return{copied,opaquePixels,normalGround,nativeGround,bodyBefore,bodyAfter,opticsBefore,opticsAfter,intensityBefore,intensityAfter,laterBody,controlBody,laterOptics,controlOptics,
      controlBodyBefore,controlOpticsBefore,controlBodyAfter,controlOpticsAfter,laterIntensity:painter.maskOpticsIntensity,controlIntensity:control.maskOpticsIntensity,
      opticsDifference:{differingPixels,maxChannelDelta},
      rejectsOwnerCanvas:painter.renderBiomaskObjectV3({...body,biomaskV1:ground},painter.canvas)===false,
      missing:[...painter.missingAssets,...control.missingAssets]};
  }finally{painter.dispose();control.dispose();}
}
declare global {interface Window{islesBiomaskPeerQaV3:{campaignUnchanged():boolean;stored():Record<string,string>;ownerProfile:typeof ownerProfile;pureCopyProbe(mask?:BiomaskLifecycleV1,profile?:ReturnType<typeof ownerProfile>):ReturnType<typeof pureCopyProbe>;audioProofV4():typeof audioPlaysV4}}}
window.islesBiomaskPeerQaV3={campaignUnchanged:()=>JSON.stringify(campaign)===before,stored:()=>Object.fromEntries(memory),ownerProfile,pureCopyProbe,audioProofV4:()=>structuredClone(audioPlaysV4)};
