import React from "react";
import {createRoot} from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave,SAVE_STORAGE_KEY} from "../../app/game/save";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";
import type {IslesSocketV1} from "../../app/game/isles/islesRealtimeV1";

/** Two explicitly earned, distinct campaign snapshots before play starts. No hook
 * grants a resource or forces an outcome after joining. Each page has own storage. */
const query=new URLSearchParams(location.search),hunterId=query.get("hunter")==="b"?"b":"a";
const campaign=defaultSave("2026-12-08T00:00:00Z"),second=hunterId==="b";
campaign.appearance={...campaign.appearance,userVariant:undefined,bodyMorphId:second?"feral":"classic",headStyleId:"reference",biomaskId:second?"feral":"jungle",
  piecesV146:{...campaign.appearance.piecesV146,
    skin:{primary:second?"#a6bd6d":"#b88d55",secondary:null,accent:null,light:null},
    chest:{primary:second?"#277e87":"#9b3d2c",secondary:null,accent:null,light:null}}};
campaign.loadout={...campaign.loadout,weaponIds:second?["combistick","wristblades"]:["plasma-caster","wristblades"]};
campaign.inventory.unlockedWeaponIds=[...new Set([...campaign.inventory.unlockedWeaponIds,...campaign.loadout.weaponIds])];
const hunter=islesHunterLoadoutV268(campaign),name=second?"Feral turquoise":"Classique cuivre";
localStorage.setItem(SAVE_STORAGE_KEY,JSON.stringify(campaign));
Object.assign(window,{__islesCampaignBefore:localStorage.getItem(SAVE_STORAGE_KEY),__islesMulticlientFixture:{hunterId,name,appearance:hunter.appearance,loadout:hunter.loadout}});
const roomSocket=(_url:string)=>new WebSocket(location.origin.replace(/^http/,"ws")+"/realtime/v1/websocket") as unknown as IslesSocketV1;
const localRoom=query.get("transport")==="local"?{url:query.get("localUrl")??"",name}:undefined;
createRoot(document.getElementById("root")!).render(<IslesModeV1 hunter={hunter} initialSeed={269} roomSocket={roomSocket} localRoom={localRoom} onExit={()=>{}}/>);
