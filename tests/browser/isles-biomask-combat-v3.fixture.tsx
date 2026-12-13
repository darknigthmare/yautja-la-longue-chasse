import React from "react";
import { createRoot } from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import { defaultSave } from "../../app/game/save";
import { islesHunterLoadoutV268 } from "../../app/game/isles/islesHunterLoadoutV268";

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
