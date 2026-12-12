import React from "react";
import { createRoot } from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import { defaultSave } from "../../app/game/save";
import { islesHunterLoadoutV268 } from "../../app/game/isles/islesHunterLoadoutV268";

import { GameAudio } from "../../app/game/sound";
import { islesBiomaskSoundV4 } from "../../app/game/isles/islesBiomaskSfxV4";

// Observe actual native sound starts; production playback and unlock are unchanged.
const maskSoundsV5 = new Map(["mask-damage", "mask-ground"].map(id => [JSON.stringify(islesBiomaskSoundV4(id as "mask-damage" | "mask-ground")), id]));
const audioV5: {id:string;accepted:boolean;starts:number;states:string[]}[] = [];
let activeV5: typeof audioV5[number] | null = null;
const bufferStartV5 = AudioBufferSourceNode.prototype.start, toneStartV5 = OscillatorNode.prototype.start;
AudioBufferSourceNode.prototype.start = function(...args) { bufferStartV5.apply(this,args); if(activeV5){activeV5.starts++;activeV5.states.push(this.context.state);} };
OscillatorNode.prototype.start = function(...args) { toneStartV5.apply(this,args); if(activeV5){activeV5.starts++;activeV5.states.push(this.context.state);} };
const sceneAudioV5 = GameAudio.prototype.createSceneAudio;
GameAudio.prototype.createSceneAudio = function() {
  const channel=sceneAudioV5.call(this), play=channel.play.bind(channel);
  channel.play=(sound,playback)=>{
    const id=maskSoundsV5.get(JSON.stringify(sound)); if(!id)return play(sound,playback);
    const record={id,accepted:false,starts:0,states:[] as string[]}; activeV5=record;
    try { record.accepted=play(sound,playback); return record.accepted; }
    finally { activeV5=null; if(audioV5.length<128)audioV5.push(record); }
  }; return channel;
};
declare global {interface Window {islesBiomaskGroundQaV5:{audio():typeof audioV5}}}
window.islesBiomaskGroundQaV5={audio:()=>structuredClone(audioV5)};

const campaign=defaultSave("2026-12-10T12:00:00Z");
campaign.appearance={...campaign.appearance,presetId:"custom",userVariant:undefined,bodyMorphId:"classic",headStyleId:"reference",biomaskId:"jungle"};
const hunter=islesHunterLoadoutV268(campaign),before=JSON.stringify(campaign),prefix="biomask-combat-v3-qa:";
let fault:"none"|"quota"|"drop"|"read"="none",writes=0,reads=0;
// Device faults belong to this test-only adapter. The game uses its real
// save/readback/exit code and the browser's real storage survives reload.
const storage={
  getItem(key:string){reads++;if(fault==="read")throw new Error("QA readback unavailable");return localStorage.getItem(prefix+key);},
  setItem(key:string,value:string){writes++;if(fault==="quota")throw new DOMException("QA storage full","QuotaExceededError");
    if(fault!=="drop")localStorage.setItem(prefix+key,value);},
};
const readStorage=()=>storage;
const root=createRoot(document.getElementById("root")!);
root.render(<IslesModeV1 embedded hunter={hunter} initialSeed={61330} readProfileStorage={readStorage} onExit={()=>{}}/>);
declare global { interface Window { islesBiomaskQaV3:{
  campaignUnchanged():boolean;stored():Record<string,string>;fault(value:typeof fault):void;
  device():{fault:typeof fault;writes:number;reads:number};unmount():void;
} } }
window.islesBiomaskQaV3={campaignUnchanged:()=>JSON.stringify(campaign)===before,
  stored:()=>Object.fromEntries(Object.keys(localStorage).filter(key=>key.startsWith(prefix)).map(key=>[key.slice(prefix.length),localStorage.getItem(key)!])),
  fault:value=>{fault=value;},device:()=>({fault,writes,reads}),unmount:()=>root.unmount()};
