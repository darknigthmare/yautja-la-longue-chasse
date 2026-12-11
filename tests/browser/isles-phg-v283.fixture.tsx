import React from "react";
import {createRoot} from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave,SAVE_STORAGE_KEY} from "../../app/game/save";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";
import {equipProducedArsenal} from "../../app/game/producedArsenal";

/** An explicitly earned, valid campaign kit before entry. The recipe uses only
 * ordinary buttons and keyboard after entry; QA hooks are observation only. */
const campaign=defaultSave("2026-12-10T00:00:00.000Z");
campaign.appearance={...campaign.appearance,userVariant:undefined,bodyMorphId:"classic",headStyleId:"reference",biomaskId:"jungle"};
campaign.inventory.unlockedWeaponIds=[...new Set([...campaign.inventory.unlockedWeaponIds,"spear-gun" as const])];
const selected=equipProducedArsenal(campaign,"feral-crossbolt-gun-phg");
if(!selected.ok)throw Error("The prepared Crossbolt kit must pass the production equipment reducer: "+selected.failure);
const hunter=islesHunterLoadoutV268(selected.save);
localStorage.setItem(SAVE_STORAGE_KEY,JSON.stringify(selected.save));
Object.assign(window,{__islesPhgV283Fixture:{campaignKey:SAVE_STORAGE_KEY,before:localStorage.getItem(SAVE_STORAGE_KEY),
  appearance:hunter.appearance,loadout:hunter.loadout}});
createRoot(document.getElementById("root")!).render(<IslesModeV1 hunter={hunter} initialSeed={283} onExit={()=>{}}/>);
