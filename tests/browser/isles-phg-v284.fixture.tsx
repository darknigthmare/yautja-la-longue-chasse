import React from "react";
import {createRoot} from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave,SAVE_STORAGE_KEY} from "../../app/game/save";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";
import {equipProducedArsenal} from "../../app/game/producedArsenal";

/** Prepare an explicitly earned campaign kit before entry. Once mounted, the
 * browser recipe uses ordinary buttons, keyboard and mouse; QA is read-only. */
const cases={
  crossbolt:{modelId:"feral-crossbolt-gun-phg",weapon:"spear-gun",mode:"view"},
  jotun:{modelId:"jotun-shock-gauntlet-phg",weapon:"wrist-gauntlet",mode:"view"},
  shield:{modelId:"feral-wrist-shield",weapon:"wrist-shield",mode:"view"},
  drone:{modelId:"witch-scout-drone-phg",weapon:"recon-drone",mode:"view"},
  burn:{modelId:"city-wrist-launcher-phg",weapon:"wrist-cannon",mode:"reverse",reverseMap:"tallgrass"},
} as const;
const name=new URLSearchParams(location.search).get("case")??"crossbolt";
if(!(name in cases))throw Error("Unknown native Isles recipe: "+name);
const selection=cases[name as keyof typeof cases];
const campaign=defaultSave("2026-12-10T00:00:00.000Z");
campaign.appearance={...campaign.appearance,userVariant:undefined,bodyMorphId:"classic",headStyleId:"reference",biomaskId:"jungle"};
campaign.inventory.unlockedWeaponIds=[...new Set([...campaign.inventory.unlockedWeaponIds,selection.weapon])];
const selected=equipProducedArsenal(campaign,selection.modelId);
if(!selected.ok)throw Error("The prepared native model must pass the production equipment reducer: "+selected.failure);
const hunter=islesHunterLoadoutV268(selected.save);
localStorage.setItem(SAVE_STORAGE_KEY,JSON.stringify(selected.save));
Object.assign(window,{__islesPhgV284Fixture:Object.freeze({case:name,...selection,seed:283,
  campaignKey:SAVE_STORAGE_KEY,before:localStorage.getItem(SAVE_STORAGE_KEY),
  appearance:hunter.appearance,loadout:hunter.loadout})});
createRoot(document.getElementById("root")!).render(<IslesModeV1 hunter={hunter} initialSeed={283} onExit={()=>{}}/>);
