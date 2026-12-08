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
  const passageOccupied=info?.player?.stage==='transfer'&&info.player.checkpoint>0&&info.player.checkpoint<6;
  const controlsDisabled=disabled||returnRequired||passageOccupied;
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
      <div><dt>Capacité prévue du cotre</dt><dd>{RESCUE_CUTTER_R1EB.passengerPlaces} places,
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
          info.phase==='inbound'?'Retour au clan':
          info.phase==='at-clan-with-player'?'Au clan · débarquement à pied':
          info.phase==='closed-player-rescued'?'Chasseur reçu au Clan Ship':'Retour clos sans extraction'}</dd></div>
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
        <p>Signal atteint. {info.pilot?"Le poste de sas permet de préparer l'arrimage.":
          "Le cotre attend l'ordre de retour."} {info.player?.stage==='transfer'
            ? info.player.checkpoint===6?'Tu as rejoint la cabine du cotre. Le retour peut commencer.':'Le passage du chasseur est en cours ; rejoins la scène du sas.'
            : !rescueInterventionClearForDepartureR1EF(info)
              ? 'Suture Noire intervient dans ta coque. Termine cette intervention avant de rejoindre le sas pour partir avec le cotre.'
              : 'Lorsque les trappes sont ouvertes, rejoins à pied le sas de départ de ta coque pour embarquer. Suture Noire peut aussi mener une intervention locale réversible.'}</p>
        <button type="button" disabled={controlsDisabled||!rescueInterventionClearForDepartureR1EF(info)||!!info.docking&&info.docking.phase!=='clear'}
          onClick={()=>sortie('recall')}>{info.player?.stage==='transfer'&&info.player.checkpoint===6?'Repartir vers le clan':'Rappeler le cotre sans extraction'}</button>
      </>}
      {info.pilot&&<SpaceRescuePilotPanelR1EC readout={info} disabled={controlsDisabled} send={issue} />}
      {info.pilot&&info.phase==='on-station'&&
        <SpaceRescueDockingPanelR1ED readout={info} disabled={controlsDisabled} send={issue} />}
      {!info.player && <SpaceRescueInterventionPanelR1EF readout={info}
        disabled={disabled || !info.intervention && returnRequired} send={issue} />}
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
      {info.phase==='at-clan-with-player'&&<p role="status">Le cotre a atteint le hangar.
        Termine la traversée de la passerelle à pied pour être reçu au Clan Ship.</p>}
      {info.phase==='closed-player-rescued'&&<p role="status">Tu as été reçu au Clan Ship.
        Ta coque personnelle et ses avaries restent au point de détresse ; elle n’a pas été remorquée.</p>}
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
      réservé à cette sortie. Le chasseur peut traverser le sas à pied ; le transfert d’autres
      occupants, de cargaison, les soins à bord et le remorquage restent indisponibles.</p>
  </section>;
}
