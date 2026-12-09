import React from "react";
import {createRoot} from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave, SAVE_STORAGE_KEY} from "../../app/game/save";
import {createDefaultShipProgression,SHIP_PROGRESSION_STORAGE_KEY} from "../../app/game/systems/progression";
import {DEFAULT_SHIP_ID} from "../../app/game/shipCatalogue";
import {islesHunterLoadoutV268,islesSelectedShipV268} from "../../app/game/isles/islesHunterLoadoutV268";

// This second fixture is an explicit, pre-existing earned campaign, not an in-session grant.
// Ownership and ship admissions still pass through the production snapshot adapters.
const campaign=defaultSave("2026-12-08T00:00:00Z"),owned=new URLSearchParams(location.search).get("owned")==="1";
if(owned){
  campaign.inventory.fieldToolIds=["flaying-tool"];
  campaign.expeditionRoster={version:2,ownerCreatedAt:campaign.createdAt,settledRunIds:[],members:[
    {id:"karhek",assignedShipId:DEFAULT_SHIP_ID,availability:"ready"},{id:"saketh",assignedShipId:DEFAULT_SHIP_ID,availability:"ready"}]};
  campaign.houndsV147={version:1,activeHoundId:"fixture-owned-hound",hounds:[{id:"fixture-owned-hound",name:"Pisteur éprouvé",catalogueId:"original-companion-01",bond:100,condition:"ready",sessionId:null,sessionGain:0,woundedAt:null,diedAt:null}]};
  localStorage.setItem(SHIP_PROGRESSION_STORAGE_KEY,JSON.stringify(createDefaultShipProgression(campaign,campaign.createdAt)));
}else localStorage.removeItem(SHIP_PROGRESSION_STORAGE_KEY);
const snapshot=islesHunterLoadoutV268(campaign,{shipId:islesSelectedShipV268(campaign,localStorage),storage:localStorage});
localStorage.setItem(SAVE_STORAGE_KEY,JSON.stringify(campaign));
Object.assign(window,{__islesFixtureOwned:owned,__islesCampaignBefore:localStorage.getItem(SAVE_STORAGE_KEY)});
createRoot(document.getElementById("root")!).render(<IslesModeV1 hunter={snapshot} initialSeed={268} onExit={()=>{}}/>);
