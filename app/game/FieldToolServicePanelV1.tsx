"use client";
import type { PlayerInventory } from "./types";
import { normalizeHarvestInventoryV112 } from "./systems/harvestInventoryV112";
import { fieldToolServiceRequestV1, type FieldToolServiceActionV1 } from "./systems/fieldToolServiceV1";

export default function FieldToolServicePanelV1({inventory,atForge,disabled=false,onAction}:{
  inventory:PlayerInventory; atForge:boolean; disabled?:boolean;
  onAction:(action:FieldToolServiceActionV1,request:string)=>void;
}) {
  const ledger=normalizeHarvestInventoryV112(inventory.harvestV112),order=ledger?.fieldToolServiceV1;
  if(!order)return null;
  const received=order.status==="received";
  const request=fieldToolServiceRequestV1(order);
  return <fieldset data-field-tool-service-v1={order.status} data-field-tool-service-revision={order.revision}
    style={{minWidth:0,border:"1px solid #758778",borderRadius:8,padding:"1rem",marginBlock:"1rem"}}>
    <legend>Commande de forge · Flaying Tool</legend>
    <p>{received?"Outil remis ; renfort installé.":"Le même outil est déposé au poste : aucun prélèvement avec cet outil avant sa remise."}
      {" "}Le tranchant reste à {ledger.toolCondition}/100.</p>
    <p>Matières payées : {order.materials.map(row=>row.count+" × "+row.label).join(" · ")}.
      {" "}La reprise et la remise ne demandent aucun nouveau paiement.</p>
    <label>Travail du renfort : {order.workDone}/3 gestes confirmés
      <progress aria-label="Travail du renfort" max={3} value={order.workDone} style={{display:"block",width:"100%"}} />
    </label>
    {!received && !atForge && <p>Rejoins l’armurerie ou le poste des Forges pour poursuivre et reprendre l’outil.</p>}
    <div style={{display:"flex",flexWrap:"wrap",gap:".6rem",marginTop:".8rem"}}>
      {order.status==="working" && <>
        <button type="button" className="button" disabled={disabled||!atForge}
          onClick={()=>onAction("tool-service-work",request)}>Effectuer un geste de forge</button>
        <button type="button" className="ghost-button" disabled={disabled||!atForge}
          onClick={()=>onAction("tool-service-pause",request)}>Suspendre le travail sans perte</button>
      </>}
      {order.status==="paused" && <button type="button" className="button" disabled={disabled||!atForge}
        onClick={()=>onAction("tool-service-resume",request)}>Reprendre le travail sans frais</button>}
      {order.status==="ready" && <button type="button" className="button" disabled={disabled||!atForge}
        onClick={()=>onAction("tool-service-receive",request)}>Reprendre l’outil et poser le renfort</button>}
    </div>
    {!received && <p>Quitter ce poste conserve le travail. Aucun geste ne progresse pendant ton absence.</p>}
  </fieldset>;
}
