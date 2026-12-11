import { forgeReinforcedFieldToolV1 } from "../../app/game/systems/fieldToolForgeV1";
import { actFieldToolServiceV1,fieldToolServiceRequestV1 } from "../../app/game/systems/fieldToolServiceV1";
import { prepareHomeworldFieldToolPostV2 } from "../helpers/field-tool-post-v2";
import { fieldToolPostPresenceV2 } from "../../app/game/systems/fieldToolPostAccessV2";
import React,{useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import HuntFieldGuideV112 from "../../app/game/HuntFieldGuideV112";
import ConservationPanelV112,{type ConservationPanelActionV112} from "../../app/game/ConservationPanelV112";
import {defaultSave,loadSaveWithStatus,writeSaveWithStatus,reconcileSaveWrite,SAVE_STORAGE_KEY} from "../../app/game/save";
import {commitHunterCustomizationV146} from "../../app/game/systems/hunterCustomizationPersistenceV146";
import {ownsFieldToolV111,fieldToolAvailableV111,quoteFieldToolV111} from "../../app/game/systems/fieldToolsV111";
// @ts-expect-error - the browser recipe resolves this virtual module with the actual GameClient callback.
import {makeConservationCallback} from "field-tool-host";
let failure:"normal"|"before"|"after"="normal";
const storage:Storage={
  getItem:key=>localStorage.getItem(key),removeItem:key=>localStorage.removeItem(key),clear:()=>localStorage.clear(),
  key:index=>localStorage.key(index),get length(){return localStorage.length;},
  setItem(key,value){
    if(key===SAVE_STORAGE_KEY&&failure==="before"){failure="normal";throw new Error("fixture refused write");}
    localStorage.setItem(key,value);
    if(key===SAVE_STORAGE_KEY&&failure==="after"){failure="normal";throw new Error("fixture lost acknowledgement");}
  },
};
function initial(){
  const loaded=loadSaveWithStatus(storage);if(loaded.loaded)return loaded.save;
  const save=prepareHomeworldFieldToolPostV2(defaultSave("2026-12-10T20:00:00.000Z"),"market-armory");
  save.inventory.fieldToolIds=["flaying-tool"];save.inventory.harvestV112!.toolCondition=60;
  save.inventory.harvestV112!.archive=[{speciesId:"echange-clan-v147",partId:"CL7",label:"Métal du clan",count:5,qualityTotal:377}];
  const written=writeSaveWithStatus(save,storage);if(!written.persisted)throw new Error(written.failure??"bootstrap");
  let current=written.save;
  // A historical unlocated command is prepared via its actual old API/writer.
  if(new URLSearchParams(location.search).has("legacy")) {
    const commit=(result:ReturnType<typeof forgeReinforcedFieldToolV1>)=>{
      if(!result.ok)throw new Error(result.message);
      const outcome=writeSaveWithStatus(result.save,storage);
      if(!outcome.persisted)throw new Error(outcome.failure??"legacy preparation");
      current=outcome.save;
    };
    commit(forgeReinforcedFieldToolV1(current,"CL7",{atForge:true}));
    for(const action of ["tool-service-work","tool-service-pause"])
      commit(actFieldToolServiceV1(current,action,fieldToolServiceRequestV1(current.inventory.harvestV112!.fieldToolServiceV1!),{atForge:true}));
  }
  return current;
}
function Fixture(){
  const [save,setSave]=useState(initial),saveRef=useRef(save),stale=useRef(save);
  const [screen,setScreen]=useState<"armory"|"trophies">("armory"),[status,setStatus]=useState("");
  const commit=(update:{profile:typeof save.profile;inventory:typeof save.inventory})=>{
    const result=commitHunterCustomizationV146({
      current:saveRef.current,expectedOwnerCreatedAt:save.createdAt,
      apply:current=>({...current,...update}),write:next=>writeSaveWithStatus(next,storage),
      reconcile:(attempt,owner)=>reconcileSaveWrite(attempt,owner,storage),
    });
    if(!result.ok)return false;
    saveRef.current=result.save;setSave(result.save);return true;
  };
  const callback=(action:ConservationPanelActionV112,id:string)=>makeConservationCallback({
    saveRef,entry:{ownerCreatedAt:save.createdAt},screen,settingsOpen:false,archiveTransferBusy:false,
    archiveRecoveryIssue:null,campaignSaveBusy:false,activeHuntSessionRef:{current:null},persistSocialProgress:commit,
    readFieldToolPostV2:(current:typeof save)=>fieldToolPostPresenceV2(current,{site:screen==="armory"?"homeworld":"remote",selectedShipId:"",observation:null}),
  })(action,id);
  const ledger=save.inventory.harvestV112!,order=ledger.fieldToolServiceV1;
  const post=fieldToolPostPresenceV2(save,{site:screen==="armory"?"homeworld":"remote",selectedShipId:"",observation:null});
  const relocate=(building:"market-armory"|"deep-forge")=>{
    const result=writeSaveWithStatus(prepareHomeworldFieldToolPostV2(saveRef.current,building),storage);
    if(!result.persisted){setStatus("Position de recette non enregistrée");return;}
    saveRef.current=result.save;setSave(result.save);
  };
  return <main style={{maxWidth:960,margin:"auto",fontFamily:"system-ui",padding:12,color:"#e6f1e9",background:"#101916"}}>
    <h1>Recette de composant · commande de forge</h1>
    <p>Partie temporaire préparée, panneau et callback de campagne réels ; position au comptoir préparée avec la géométrie native ; navigation de scène non montée.</p>
    <nav><button onClick={()=>setScreen("armory")}>Armurerie</button>{" "}
      <button onClick={()=>setScreen("trophies")}>Salle des trophées</button>{" "}
      <button onClick={()=>relocate("deep-forge")}>Préparer la présence aux Forges</button>{" "}
      <button onClick={()=>relocate("market-armory")}>Préparer le retour chez l’artisan</button></nav>
    <p data-service-summary data-ownership={String(ownsFieldToolV111(save.inventory,"flaying-tool"))}
      data-available={String(fieldToolAvailableV111(save.inventory,"flaying-tool"))}
      data-status={order?.status??"none"} data-work={order?.workDone??0}
      data-stock={ledger.archive.reduce((sum,row)=>sum+row.count,0)} data-condition={ledger.toolCondition}
      data-purchase={quoteFieldToolV111(save,"flaying-tool").failure}>
      Poste {screen} · original possédé {ownsFieldToolV111(save.inventory,"flaying-tool")?"oui":"non"}
      {" · "}disponible {fieldToolAvailableV111(save.inventory,"flaying-tool")?"oui":"non"}</p>
    {/* This HUD sample prepares corpse proximity; no hunt or corpse actor is mounted. */}
    <HuntFieldGuideV112 bindings={save.settings.controlBindings} phase="running" climbing={false} grounded
      stamina={100} corpseNearby toolOwned={fieldToolAvailableV111(save.inventory,"flaying-tool")}
      toolDeposited={!!order&&order.status!=="received"} toolCondition={ledger.toolCondition}/>
    <div><button onClick={()=>{failure="before";setStatus("Prochaine écriture refusée");}}>Refuser la prochaine écriture</button>{" "}
      <button onClick={()=>{failure="after";setStatus("Prochain accusé perdu");}}>Perdre le prochain accusé</button>{" "}
      <button onClick={()=>{
        loadSaveWithStatus(storage);
        const result=writeSaveWithStatus(stale.current,storage);
        setStatus(result.persisted?"Écriture ancienne acceptée":"Écriture ancienne refusée");
      }}>Tenter une ancienne écriture</button></div>
    <p role="status" data-fixture-status>{status}</p>
    <ConservationPanelV112 inventory={save.inventory} clanMarks={save.profile.clanMarks} atForge={!!post} fieldToolPost={post}
      reducedMotion onAction={(action:ConservationPanelActionV112,id:string)=>callback(action,id)}/>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
