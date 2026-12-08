"use client";

import {useId, useState} from "react";
import SpaceRescuePilotPanelR1EC from "./SpaceRescuePilotPanelR1EC";
import SpaceRescueDockingPanelR1ED from "./SpaceRescueDockingPanelR1ED";
import SpaceRescueSafeReturnPanelR1E from "./SpaceRescueSafeReturnPanelR1E";
import SpaceRescueInterventionPanelR1EF from "./SpaceRescueInterventionPanelR1EF";
import {
  inspectRescueSortieR1EB, RESCUE_CUTTER_R1EB, RESCUE_SORTIE_PRICE_R1EB,
  rescueSortieReturnRequiredR1EB, rescueInterventionClearForDepartureR1EF,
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
  const returnRequired=!!info&&rescueSortieReturnRequiredR1EB(info);
  const controlsDisabled=disabled||returnRequired;
  const issue=(action:SpaceRoutesActionV159)=>{
    if(disabled)return;
    const outcome=onAction(action);
    setMessage(outcome.message);
  };
  const sortie=(command:'reserve'|'launch'|'fly-leg'|'recall'|'home-leg'|'configure-pilot')=>
    issue({kind:'rescue-sortie',command});
  return <section className={styles.panel} data-rescue-sortie-r1eb
    data-sortie-phase={info?.phase??'unreserved'} aria-labelledby={titleId}>
    <p className={styles.eyebrow}>URGENCE / SECOURS DU CLAN</p>
    <h3 id={titleId}>Préparer un cotre de secours</h3>
    <p>La réponse radio est authentifiée. Prépare le cotre, rejoins le signal de détresse
      et contrôle le sas. Garde assez de carburant pour le retour au clan.</p>
    <dl className={styles.metrics}>
      <div><dt>Appareil</dt><dd>{RESCUE_CUTTER_R1EB.name}</dd></div>
      <div><dt>Équipage</dt><dd>Veille des Astres · Suture Noire · Garde du Seuil</dd></div>
      <div><dt>Capacité · passage réversible du chasseur</dt><dd>{RESCUE_CUTTER_R1EB.passengerPlaces} places,
        {" "}{RESCUE_CUTTER_R1EB.medicalBerths} place médicalisée,
        {" "}{RESCUE_CUTTER_R1EB.cargoSlots} unités cargo · remorquage non disponible</dd></div>
    </dl>
    {!info ? <>
      <p>Coût de mobilisation : <strong>{RESCUE_SORTIE_PRICE_R1EB} marques du clan</strong>.
        Le paiement a lieu à la réservation ; un départ annulé n’est pas remboursé.
        Solde actuel : {clanMarks??'indisponible'}.</p>
      {!crewReady&&<p role="status">Les trois spécialistes doivent encore être disponibles
        à leurs postes réels pour réserver la sortie.</p>}
      <button type="button" className={styles.primary}
        disabled={controlsDisabled||!crewReady||clanMarks===undefined||clanMarks<RESCUE_SORTIE_PRICE_R1EB}
        onClick={()=>sortie('reserve')}>Réserver l’équipage et le carburant</button>
    </> : <>
      <dl className={styles.metrics}>
        <div><dt>Phase</dt><dd>{info.phase==='prepared'?'Prête au lancement':
          info.phase==='outbound'?'En route vers le signal':
          info.phase==='on-station'?'Position stabilisée au signal':
          info.phase==='inbound'?'Retour au clan':'Retour clos sans extraction'}</dd></div>
        <div><dt>Distance du point d’origine</dt><dd>{info.legsFromBase}/{info.legsRequired} segments</dd></div>
        <div><dt>Carburant restant</dt><dd>{info.fuelRemaining}/{info.fuelLoaded} unités</dd></div>
      </dl>
      <progress value={info.legsFromBase} max={info.legsRequired}
        aria-label="Progression du cotre depuis sa base" />
      <SpaceRescueSafeReturnPanelR1E readout={info} disabled={disabled} send={issue}/>
      {info.phase==='prepared'&&<div className={styles.actions}>
        {!info.pilot ? <button type="button" className={styles.primary} disabled={controlsDisabled}
          onClick={()=>sortie('configure-pilot')}>Préparer les commandes de vol</button>
          : <button type="button" className={styles.primary} disabled={controlsDisabled}
            onClick={()=>sortie('launch')}>Décoller avec pilotage manuel</button>}
        <button type="button" disabled={controlsDisabled}
          onClick={()=>sortie('recall')}>Annuler le départ (sans remboursement)</button>
      </div>}
      {info.phase==='outbound'&&!info.pilot&&<div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={controlsDisabled}
          onClick={()=>sortie('fly-leg')}>Piloter le segment suivant (−1 carburant)</button>
        <button type="button" disabled={controlsDisabled}
          onClick={()=>sortie('recall')}>Ordonner le demi-tour</button>
      </div>}
      {info.phase==='on-station'&&<>
        <p role="status">Contact avec la <strong>zone</strong> du SOS.
          La procédure du sas permet l&apos;approche et le désarrimage.
          Après ouverture, Suture Noire peut rejoindre le chasseur et l&apos;accompagner au cotre.
          Ce passage reste réversible ; le retour avec passager reste à intégrer.</p>
        <button type="button" disabled={controlsDisabled || !rescueInterventionClearForDepartureR1EF(info) || !!info.docking && info.docking.phase !== 'clear'}
          onClick={()=>sortie('recall')}>Rappeler le cotre sans extraction</button>
      </>}
      {info.pilot&&<SpaceRescuePilotPanelR1EC readout={info} disabled={controlsDisabled} send={issue} />}
      {info.pilot&&info.phase==='on-station'&&
        <SpaceRescueDockingPanelR1ED readout={info} disabled={controlsDisabled} send={issue} />}
      <SpaceRescueInterventionPanelR1EF readout={info}
        disabled={disabled || !info.intervention && returnRequired} send={issue} />
      {info.phase==='outbound'&&info.pilot&&<button type="button"
        disabled={controlsDisabled||info.pilot.throttle!==0} onClick={()=>sortie('recall')}>
        Ordonner le demi-tour à poussée nulle
      </button>}
      {info.phase==='inbound'&&!info.pilot&&<button type="button" className={styles.primary}
        disabled={controlsDisabled} onClick={()=>sortie('home-leg')}>
        Parcourir un segment vers la base (−1 carburant)
      </button>}
      {info.phase==='closed-no-extraction'&&<p role="status">
        Le cotre est rentré sans personne ni cargaison récupérée. Le SOS reste actif
        sur la coque en détresse.
      </p>}
      {record&&<details className={styles.receipt}>
        <summary>Journal de la sortie</summary>
        <dl className={styles.metrics}>
          <div><dt>Mission</dt><dd>{record.missionId}</dd></div>
          <div><dt>Appareil engagé</dt><dd>{record.craftInstanceId}</dd></div>
        </dl>
      </details>}
    </>}
    {message&&<p className={styles.feedback} role="status">{message}</p>}
    <p className={styles.note}>Cotre original et vue tactique provisoire. Le carburant est
      réservé à cette sortie. L’évacuation, les soins à bord et le remorquage sont indisponibles.</p>
  </section>;
}
