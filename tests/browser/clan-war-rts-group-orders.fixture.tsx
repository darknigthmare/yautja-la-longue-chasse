import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import ClanWarRtsGroupOrders from "../../app/game/ClanWarRtsGroupOrders";
import {DEFAULT_WAR_RULES_V6} from "../../app/game/systems/clanWarBibleV6";
import {
 createWarOperationsV115,beginWarOperationV115,toggleWarRtsRealtimeV115,
 stepWarRtsRealtimeV115,readWarOperationsV115,warMissionEligibleV115,
 type WarOperationsStateV115,
} from "../../app/game/systems/clanWarOperationsV115";
import {issueWarRtsGroupOrder,type WarRtsGroupPoint,type WarRtsGroupOrderKind,type WarRtsGroupFormation} from "../../app/game/systems/clanWarRtsGroupOrders";
const rules=DEFAULT_WAR_RULES_V6;
function initial():WarOperationsStateV115{
 const origin=createWarOperationsV115(rules),ids=origin.teams.slice(0,4).map(team=>team.id);
 const target=rules.territories.find(site=>site.id!==origin.baseId&&warMissionEligibleV115(origin,rules,site.id,ids)===null);
 if(!target)throw new Error("No native source-budgeted four-team front");
 const launched=beginWarOperationV115(origin,"rts",target.id,ids,rules,1000);
 if(!launched.accepted)throw new Error(launched.message);
 return toggleWarRtsRealtimeV115(launched.state,true).state;
}
function Fixture(){
 const [world,setWorld]=useState(initial),[blocked,setBlocked]=useState(false),[message,setMessage]=useState("");
 const issue=(ids:readonly string[],target:WarRtsGroupPoint,kind:WarRtsGroupOrderKind,formation:WarRtsGroupFormation)=>{
  const result=issueWarRtsGroupOrder(world,ids,target,kind,rules,formation);
  setMessage(result.message);if(result.accepted)setWorld(result.state);
 };
 return <main>
  <h1>Ordres groupés : composant et simulation RTS V115</h1>
  <p>Fixture en mémoire : moteur et sérialiseur réels. Le parcours de campagne et son verrou de stockage sont vérifiés séparément.</p>
  <div className="fixture-controls">
   <button type="button" onClick={()=>{const result=stepWarRtsRealtimeV115(world,rules);setMessage(result.message);if(result.accepted)setWorld(result.state);}}>Avancer un vrai tick RTS</button>
   <button type="button" onClick={()=>{const restored=readWarOperationsV115(JSON.stringify(world),rules);if(!restored)throw new Error("Native serializer rejected group orders");setWorld(restored);setMessage("État relu par le sérialiseur V115.");}}>Relire l’état sérialisé</button>
   <button type="button" onClick={()=>setBlocked(value=>!value)}>{blocked?"Déverrouiller la préparation":"Verrouiller la préparation"}</button>
  </div>
  <ClanWarRtsGroupOrders world={world} rules={rules} blocked={blocked} onIssue={issue}/>
  <p role="status" data-testid="fixture-feedback">{message}</p>
  <pre hidden data-testid="rts-native-state">{JSON.stringify(world)}</pre>
 </main>;
}
const mount=document.getElementById("root");if(!mount)throw new Error("Missing browser fixture mount");
createRoot(mount).render(<Fixture/>);
