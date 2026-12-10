"use client";

import {useId,useState} from "react";
import {
  DEFAULT_VEHICLE_LIVERY_V20, VEHICLE_LIVERY_COST_V20,
  VEHICLE_LIVERY_PRESETS_V20, vehicleLiveryMatchesV20,
  type VehicleLiveryV20,
} from "./systems/mobility/vehicleLiveryV20";
import styles from "./MobilityGarage.module.css";

const FIELDS = [
  {id:"body",label:"Carrosserie",fallback:"#667679"},
  {id:"trim",label:"Liserés / carénage",fallback:"#B49A70"},
  {id:"signal",label:"Feux de position",fallback:"#9CCFE2"},
] as const;

/** This is a real garage transaction for the owned row, not a fictional
 * sprite-part editor. The three coloured sample shapes are a design preview. */
export default function MobilityLiveryPanelV20({
  name,saved=DEFAULT_VEHICLE_LIVERY_V20,disabled,balance,onApply,
}:{
  name:string;
  saved?:VehicleLiveryV20;
  disabled:boolean;
  balance:number;
  onApply:(expected:VehicleLiveryV20,next:VehicleLiveryV20)=>boolean;
}){
  const key=useId();
  const [changes,setChanges]=useState<VehicleLiveryV20|null>(null);
  const draft=changes??saved;
  const changed=!vehicleLiveryMatchesV20(draft,saved);
  const canPay=balance>=VEHICLE_LIVERY_COST_V20;
  return <section className={styles.notice} data-vehicle-livery-editor-v20
    aria-label={"Personnalisation du véhicule possédé : "+name}>
    <h4>Peintures de carrosserie · atelier réel</h4>
    <p>Cette livrée suit le véhicule présent au garage. Les véhicules prêtés,
      les modèles du catalogue et les montures ne peuvent pas être peints ici.
      Les couleurs ne modifient ni vitesse, ni blindage, ni furtivité.</p>
    <svg viewBox="0 0 280 88" width="280" height="88" role="img"
      aria-label="Échantillon original de carrosserie, de liseré et de feu de position">
      <rect x="14" y="21" width="232" height="47" rx="19" fill={draft.body??"#667679"}/>
      <rect x="28" y="37" width="202" height="13" rx="6" fill={draft.trim??"#B49A70"}/>
      <circle cx="238" cy="43" r="13" fill={draft.signal??"#9CCFE2"}/>
    </svg>
    <div className={styles.actions} role="group" aria-label="Livrées prédéfinies">
      {VEHICLE_LIVERY_PRESETS_V20.map(preset=><button type="button" key={preset.id}
        data-vehicle-preset={preset.id} disabled={disabled}
        aria-pressed={vehicleLiveryMatchesV20(draft,preset.paint)}
        onClick={()=>setChanges({...preset.paint})}>{preset.label}</button>)}
    </div>
    {FIELDS.map(field=><div key={field.id}>
      <label htmlFor={key+"-"+field.id}>{field.label}</label>
      <input id={key+"-"+field.id} aria-label={"Couleur "+field.label}
        type="color" value={draft[field.id]??field.fallback}
        disabled={disabled} onChange={event=>setChanges({...draft,[field.id]:event.target.value})}/>
      <button type="button" disabled={disabled||draft[field.id]===null}
        onClick={()=>setChanges({...draft,[field.id]:null})}>
        Origine · {field.label}
      </button>
    </div>)}
    <p>Service de peinture : <strong>{VEHICLE_LIVERY_COST_V20} Marques</strong>.
      Chaque enregistrement débite uniquement un changement effectif de cette coque.
      Une remise aux couleurs d’origine est également un service d’atelier.</p>
    <div className={styles.actions}>
      <button type="button" disabled={disabled||!changes}
        onClick={()=>setChanges(null)}>Annuler l’aperçu</button>
      <button type="button" disabled={disabled||!changed||!canPay}
        data-vehicle-paint-commit-v20
        onClick={()=>{if(onApply(saved,draft))setChanges(null);}}>
        Appliquer sur ce véhicule · {VEHICLE_LIVERY_COST_V20} Marques
      </button>
    </div>
    {!canPay&&<p role="status">Marques insuffisantes pour une nouvelle peinture.</p>}
    <small>Échantillon graphique original, sans sprite supplémentaire ni fidélité filmique 1:1 certifiée.</small>
  </section>;
}
