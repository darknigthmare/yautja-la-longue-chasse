"use client";

import { useEffect, useRef } from "react";
import type { TemporalDepartureWarningV1 } from "./systems/temporalDepartureWarningV1";

/** Mandatory, accessible two-step acknowledgement before a time-consuming
 * rank/mission or an interstellar route can retire any recruited historical
 * companion. The view never writes the campaign directly. */
export default function TemporalDepartureDialogV1({
  warning, trigger, disabled=false, onCancel, onConfirm,
}:{
  warning:TemporalDepartureWarningV1;
  trigger:"route"|"arrival"|"rank-or-mission";
  disabled?:boolean;
  onCancel:()=>void;
  onConfirm:()=>void;
}) {
  const cancel=useRef<HTMLButtonElement>(null);
  const confirm=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    cancel.current?.focus({preventScroll:true});
    return ()=>{if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[]);
  const next=warning.afterYear>warning.beforeYear
    ? `de ${warning.beforeYear} à ${warning.afterYear}`
    : `en ${warning.afterYear} (un ancien équipage n'a pas encore été réconcilié)`;
  return <div data-temporal-departure-warning-v1
    style={{position:"fixed",inset:0,zIndex:2147483600,display:"grid",placeItems:"center",
      padding:"min(5vw,24px)",background:"rgba(2,7,9,.96)",overflowY:"auto"}}>
    <section role="alertdialog" aria-modal="true"
      aria-labelledby="temporal-departure-title"
      aria-describedby="temporal-departure-description"
      onKeyDown={event=>{
        if(event.key==="Escape"){
          event.preventDefault();event.stopPropagation();if(!disabled)onCancel();
        }
        if(event.key==="Tab"&&!disabled){
          // The irreversible choice traps keyboard focus inside its dialog.
          event.preventDefault();event.stopPropagation();
          const target=event.shiftKey
            ? (document.activeElement===cancel.current?confirm.current:cancel.current)
            : (document.activeElement===confirm.current?cancel.current:confirm.current);
          target?.focus({preventScroll:true});
        }
      }}
      style={{width:"min(100%,760px)",maxHeight:"94vh",overflow:"auto",background:"#14242a",color:"#e6e6d5",
        border:"2px solid #b58954",borderRadius:12,padding:24,boxShadow:"0 15px 60px rgba(0,0,0,.65)"}}>
      <p style={{marginTop:0,color:"#d5b16e",fontWeight:700}}>ALERTE DE CONTINUITÉ · AVANT VALIDATION</p>
      <h2 id="temporal-departure-title" style={{margin:"6px 0 12px"}}>
        Ce choix peut faire quitter des compagnons historiques
      </h2>
      <p id="temporal-departure-description">
        {trigger==="route" ? "Engager ce voyage":
          trigger==="arrival" ? "Achever cette étape de voyage déjà engagée":
          "Valider ce rang ou cette mission"}
        {" "}fait passer la chronologie du jeu {next}.
        Les chasseurs nommés ci-dessous rejoindront leur mission de film et ne pourront plus combattre dans ton escouade.
        Ce sont des seuils de campagne proposés, non un changement de leur histoire officielle.
      </p>
      {!!warning.companions.length && <div data-temporal-lost-companions>
        <h3>Compagnons qui vont quitter l’escouade ({warning.companions.length})</h3>
        <ul>{warning.companions.map(person=><li key={person.id} data-temporal-lost-id={person.id}>
          <strong>{person.name}</strong> — {person.film} ({person.fateYear}).
          {person.expeditionLost?" Retiré de ta triade.":""}
          {person.cabinLost?" Son alcôve sera libérée.":""}
          {person.loyaltyArchived?" Ses preuves et décisions de loyauté resteront aux archives.":""}
          {person.farewellTotal>0 && <p data-temporal-farewell-progress={person.id}>
            Adieux aux archives : {person.farewellCompleted} / {person.farewellTotal} décisions enregistrées.
            {person.farewellCompleted<person.farewellTotal
              ?" Si tu pars maintenant, les conversations restantes ne seront plus accessibles avec ce chasseur."
              :" Ses derniers mots resteront conservés sans offrir son équipement."}
          </p>}
          {person.loyaltyTotal>0 && <p data-temporal-loyalty-progress={person.id}>
            Loyauté personnelle : {person.loyaltyCompleted} / {person.loyaltyTotal} chapitres conclus.
            {person.loyaltyCompleted<person.loyaltyTotal
              ? person.loyaltyPendingDebrief
                ? " Débrief déjà obtenu sur le terrain : retourne aux archives avant ce départ."
                : person.loyaltyNextMission
                  ? " Prochaine chasse personnelle : "+person.loyaltyNextMission+"."
                  : " Le prochain chapitre reste à préparer."
              : " Histoire de loyauté conclue."}
            {person.loyaltyCompleted<person.loyaltyTotal
              ? " Les chapitres restants ne pourront plus être joués avec cet acteur après son départ."
              : ""}
          </p>}
        </li>)}</ul>
      </div>}
      {!!warning.contacts.length && <div data-temporal-expiring-contacts>
        <h3>Reconnaissances non terminées ({warning.contacts.length})</h3>
        <ul>{warning.contacts.map(person=><li key={person.id} data-temporal-expiring-id={person.id}>
          <strong>{person.name}</strong> — l’appel personnel inachevé expirera lors de son départ pour {person.film}.
          Les autres contacts ne seront pas bloqués.
        </li>)}</ul>
      </div>}
      <p>Leurs anciens rapports, les décisions de loyauté et leurs identités seront conservés.
        Leurs masques, armes, équipements et véhicules ne deviennent pas ta propriété.
        Après l’événement historique, de nouveaux porteurs de mémoire originaux pourront être rencontrés sous conditions.</p>
      <p style={{color:"#f3cd88"}}><strong>Attention :</strong> tu peux encore terminer leurs missions personnelles
        et préparer leurs adieux avant de poursuivre. Cette confirmation ne se réutilisera pas
        pour une autre sauvegarde, une autre liste de compagnons ou un autre voyage.</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:12,justifyContent:"flex-end"}}>
        <button ref={cancel} type="button" disabled={disabled} data-temporal-cancel
          onClick={onCancel}>Annuler · garder mes compagnons</button>
        <button ref={confirm} type="button" disabled={disabled} data-temporal-confirm
          onClick={onConfirm} style={{background:"#8b5534",color:"#fff",fontWeight:700,borderRadius:6,padding:"8px 14px"}}>
          {trigger==="route"?"Confirmer le départ du vaisseau":
            trigger==="arrival"?"Confirmer cette arrivée historique":"Confirmer le saut et le rang"}
        </button>
      </div>
    </section>
  </div>;
}
