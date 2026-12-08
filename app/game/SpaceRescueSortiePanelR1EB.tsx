"use client";

import {useId, useState} from "react";
import {
  inspectRescueSortieR1EB, RESCUE_CUTTER_R1EB, RESCUE_SORTIE_PRICE_R1EB,
  type RescueSortieOriginR1EB, type RescueSortieRecordR1EB,
} from "./systems/spaceRescueSortieR1EB";
import type {RescueCrewProofR1E} from "./systems/spaceRescueHomingR1E";
import type {SpaceRoutesActionV159, SpaceRoutesResultV159} from "./systems/spaceRoutesV159";
import styles from "./SpaceRescueSortiePanelR1EB.module.css";

export default function SpaceRescueSortiePanelR1EB({
  origin, ackProof, record, crewReady, clanMarks, disabled = false, onAction,
}: {
  origin:RescueSortieOriginR1EB;
  ackProof:RescueCrewProofR1E;
  record:RescueSortieRecordR1EB|null;
  crewReady:boolean;
  clanMarks:number|undefined;
  disabled?:boolean;
  onAction:(action:SpaceRoutesActionV159)=>SpaceRoutesResultV159;
}) {
  const titleId=useId();
  const [message,setMessage]=useState("");
  const info=record ? inspectRescueSortieR1EB(record,origin,ackProof).readout : null;
  const issue=(command:'reserve'|'launch'|'fly-leg'|'recall'|'home-leg')=>{
    if(disabled)return;
    const outcome=onAction({kind:'rescue-sortie',command});
    setMessage(outcome.message);
  };
  return <section className={styles.panel} data-rescue-sortie-r1eb
    data-sortie-phase={info?.phase??'unreserved'} aria-labelledby={titleId}>
    <p className={styles.eyebrow}>SYS-02 / URGENCE / SORTIE R1E-B</p>
    <h3 id={titleId}>Préparer un cotre de secours</h3>
    <p>La réponse radio est authentifiée. La sortie du clan mobilise un équipage et une enveloppe
      limitée de carburant. Le cotre est une création originale provisoire, sans sprites 1:1
      ni scène d'arrimage intégrée.</p>
    <dl className={styles.metrics}>
      <div><dt>Appareil</dt><dd>{RESCUE_CUTTER_R1EB.name}</dd></div>
      <div><dt>Équipage</dt><dd>Veille des Astres · Suture Noire · Garde du Seuil</dd></div>
      <div><dt>Capacité prévue</dt><dd>{RESCUE_CUTTER_R1EB.passengerPlaces} places,
        {" "}{RESCUE_CUTTER_R1EB.medicalBerths} place médicalisée,
        {" "}{RESCUE_CUTTER_R1EB.cargoSlots} unités cargo · remorquage non disponible</dd></div>
      <div><dt>Manifeste</dt><dd>{record?.craftInstanceId??'Aucune coque de sortie réservée'}</dd></div>
    </dl>
    {!info ? <>
      <p>Coût de mobilisation : <strong>{RESCUE_SORTIE_PRICE_R1EB} marques du clan</strong>.
        Ce montant est débité dans la même sauvegarde que le reçu de réservation, et jamais
        lors de la simple radio. Solde actuel : {clanMarks??'indisponible'}.</p>
      {!crewReady&&<p role="status">Les trois spécialistes doivent encore être disponibles
        à leurs postes réels pour réserver la sortie.</p>}
      <button type="button" className={styles.primary}
        disabled={disabled||!crewReady||clanMarks===undefined||clanMarks<RESCUE_SORTIE_PRICE_R1EB}
        onClick={()=>issue('reserve')}>Réserver l'équipage et le carburant</button>
    </> : <>
      <dl className={styles.metrics}>
        <div><dt>Mission</dt><dd>{record?.missionId}</dd></div>
        <div><dt>Phase</dt><dd>{info.phase==='prepared'?'Prête au lancement':
          info.phase==='outbound'?'En route vers le signal':
          info.phase==='on-station'?'Zone radio atteinte':
          info.phase==='inbound'?'Retour au clan':'Retour clos sans extraction'}</dd></div>
        <div><dt>Distance du point d'origine</dt><dd>{info.legsFromBase}/{info.legsRequired} segments</dd></div>
        <div><dt>Carburant restant</dt><dd>{info.fuelRemaining}/{info.fuelLoaded} unités</dd></div>
      </dl>
      <progress value={info.legsFromBase} max={info.legsRequired}
        aria-label="Progression du cotre depuis sa base" />
      {info.phase==='prepared'&&<div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={disabled}
          onClick={()=>issue('launch')}>Donner l'ordre de décollage</button>
        <button type="button" disabled={disabled}
          onClick={()=>issue('recall')}>Annuler le départ (sans remboursement)</button>
      </div>}
      {info.phase==='outbound'&&<div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={disabled}
          onClick={()=>issue('fly-leg')}>Piloter le segment suivant (−1 carburant)</button>
        <button type="button" disabled={disabled}
          onClick={()=>issue('recall')}>Ordonner le demi-tour</button>
      </div>}
      {info.phase==='on-station'&&<>
        <p role="status">Contact avec la <strong>zone</strong> du SOS. Pas encore d'arrimage,
          de transfert de personne, de soin ni de remorquage. Cette limite est volontaire
          tant que les scènes et manifestes ne sont pas raccordés.</p>
        <button type="button" disabled={disabled}
          onClick={()=>issue('recall')}>Rappeler le cotre sans extraction</button>
      </>}
      {info.phase==='inbound'&&<button type="button" className={styles.primary}
        disabled={disabled} onClick={()=>issue('home-leg')}>
        Parcourir un segment vers la base (−1 carburant)
      </button>}
      {info.phase==='closed-no-extraction'&&<p role="status">
        Le cotre est rentré. Les marques dépensées et les actions restent au journal.
        Aucun survivant, trophée ou vaisseau n'a été récupéré par cette sortie.
      </p>}
    </>}
    {message&&<p className={styles.feedback} role="status">{message}</p>}
    <p className={styles.note}>Le carburant est une réserve de gameplay consignée à cette mission.
      Les étapes de vol ne représentent pas encore une trajectoire 2D mesurée,
      et ne modifient pas artificiellement l'horloge de la campagne.</p>
  </section>;
}
