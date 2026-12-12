/** Prepared rights/materials; production UI/reducers and renderer. Not a natural campaign traversal. */
import React, {useState} from "react";
import type {SaveGame,TrophyRecord} from "../../app/game/types";
import {createRoot} from "react-dom/client";
import Scene from "../../app/game/HomeworldResidenceForgeV1";
import Panel from "../../app/game/ResidencePanelV149";
import {defaultSave, normalizeSave} from "../../app/game/save";
import {craftResidenceSconceV1} from "../../app/game/systems/residenceForgeV1";
import {applyTrophyUsageV147} from "../../app/game/systems/trophyUsagesV147";
import {RESIDENCE_HOUSES_V149,emptyResidenceV149,houseBuildingIdV149,applyResidenceActionV149,type ResidenceActionV149} from "../../app/game/systems/residenceV149";
import {homeworldProjectGroundV64} from "../../app/game/systems/homeworldGeometryV64";
const [first,second]=RESIDENCE_HOUSES_V149, now="2026-12-10T12:00:00.000Z";
function initial():SaveGame{
 const s=defaultSave(now),r=emptyResidenceV149();
 for(const h of [first,second]){r.respect[h.communityId]=100;r.missions[h.id]={status:"completed",runId:"qa-"+h.id,done:[],choice:0};r.rights.push(h.id);}
 r.activeResidenceId=first.id;
 const trophy:TrophyRecord={id:"visual-source",definitionId:"def-visual-source",targetName:"Proie de recette",targetKind:"beast",partId:"skull",condition:"intact",quality:"blooded",missionId:"jungle-vey",difficultyId:"hunter",score:60,claimedAt:now,workshop:{completedActions:["clean","prepare"],bestScore:10,lastCompletedAt:now}};
 return applyTrophyUsageV147({...s,residenceV149:r,trophies:[trophy]},{kind:"exchange",trophyId:trophy.id,clanId:"CL7",receive:"materials"},now)!;
}
function App(){
 const [s,setS]=useState<SaveGame>(initial),[destination,setDestination]=useState(false),[threshold,setThreshold]=useState(false),[message,setMessage]=useState("");
 const h=destination?second:first,scale=Math.min(1,(window.innerWidth-32)/760);
 const context={rankId:"elite",atHouseId:h.id,atThreshold:threshold,regionAllowed:()=>true};
 const act=(action:ResidenceActionV149)=>{const a=applyResidenceActionV149(s.residenceV149!,h.id,action,context);if(a.ok)setS({...s,residenceV149:a.state});return {ok:a.ok,message:a.ok?a.message:a.reason};};
 return <main><h1>Recette de composant · forge du foyer</h1><p>Droits et matières préparés ; interactions et objets de production.</p>
 <div id="stage" style={{width:760*scale,height:430*scale,overflow:"hidden",background:"#27332d",border:"1px solid #8a795b"}}>
 <div style={{position:"relative",width:760,height:430,transform:"scale("+scale+")",transformOrigin:"top left"}}>
 <div style={{position:"absolute",left:25,right:25,top:15,height:58,background:"#3d4940",borderBottom:"2px solid #9a8b6a"}}/>
 <div style={{position:"absolute",left:110,top:190,width:80,height:25,background:"#5c5945"}}/>
 <div style={{position:"absolute",left:330,top:85,width:100,height:43,background:"#5c5945"}}/>
 <Scene residence={s.residenceV149} regionId={h.regionId} buildingId={houseBuildingIdV149(h)} project={homeworldProjectGroundV64}/>
 <span style={{position:"absolute",left:260,top:360,color:"#e5dfce"}}>{destination?"Destination":"Départ"} · {h.title}</span>
 </div></div>
 <div className="qa-controls"><button id="reload" onClick={()=>{setS(normalizeSave(JSON.parse(JSON.stringify(s)))!);setMessage("Archive relue");}}>Recharger l’archive</button>
 <button id="threshold" onClick={()=>setThreshold(!threshold)}>Changer seuil/intérieur</button>
 <button id="destination" onClick={()=>setDestination(!destination)}>Changer maison affichée</button><span>{message}</span></div>
 <Panel house={h} residence={s.residenceV149} rankId="elite" disabled={false} threshold={threshold}
 regionAllowed={()=>true} forgingSave={s} onAction={act}
 onForge={clan=>{const made=craftResidenceSconceV1(s,h.id,clan,context);if(made.ok)setS(made.save);return made;}}/>
 </main>;
}
createRoot(document.getElementById("root")!).render(<App/>);