import React from "react";
import { createRoot } from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import { defaultSave } from "../../app/game/save";
import { islesHunterLoadoutV268 } from "../../app/game/isles/islesHunterLoadoutV268";

const campaign=defaultSave("2026-12-10T12:00:00Z");
campaign.appearance={...campaign.appearance,presetId:"custom",userVariant:undefined,bodyMorphId:"classic",headStyleId:"reference",biomaskId:"jungle"};
const hunter=islesHunterLoadoutV268(campaign), before=JSON.stringify(campaign), memory=new Map<string,string>();
const storage={getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>{memory.set(key,value);}};
const readStorage=()=>storage;
const root=createRoot(document.getElementById("root")!);
root.render(<IslesModeV1 embedded hunter={hunter} initialSeed={61330} readProfileStorage={readStorage} onExit={()=>{}}/>);
declare global { interface Window { islesBiomaskQaV1:{campaignUnchanged():boolean;stored():Record<string,string>;unmount():void} } }
window.islesBiomaskQaV1={campaignUnchanged:()=>JSON.stringify(campaign)===before,stored:()=>Object.fromEntries(memory),unmount:()=>root.unmount()};
