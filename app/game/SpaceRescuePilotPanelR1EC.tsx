"use client";

import {useId,type KeyboardEvent} from "react";
import type {RescueSortieReadoutR1EB} from "./systems/spaceRescueSortieR1EB";
import type {SpaceRoutesActionV159} from "./systems/spaceRoutesV159";
import {RESCUE_PILOT_MAX_TICKS_R1EC} from "./systems/spaceRescuePilotR1EC";
import styles from "./SpaceRescuePilotPanelR1EC.module.css";

/**
 * Original 2D tactical vector view of a rescue sortie, NOT canon ship art,
 * a galactic coordinate map, an interi​​or nor a physical dock.
 * Controls are button accessible; keyboard shortcuts work when region focused.
 */
export default function SpaceRescuePilotPanelR1EC({
  readout, disabled, send,
}: {
  readout:RescueSortieReadoutR1EB;
  disabled:boolean;
  send:(action:SpaceRoutesActionV159)=>void;
}) {
  const titleId=useId();
  const pilot=readout.pilot;
  if(!pilot)return null;
  const controlsDisabled = disabled || pilot.tacticalTicks >= RESCUE_PILOT_MAX_TICKS_R1EC;
  const moving=readout.phase==='outbound'||readout.phase==='inbound';
  const position=readout.legsFromBase;
  const total=readout.legsRequired;
  const craftX=40+position/total*440;
  const hazardX=40+pilot.hazardLeg/total*440;
  const craftY=112-pilot.lateral*27;
  const canBurn=moving&&pilot.throttle>0&&pilot.throttle<=readout.fuelRemaining &&
    (readout.phase==='outbound' ? position+pilot.throttle<=total : position-pilot.throttle>=0);
  const canHold=readout.phase==='outbound' && position===total &&
    pilot.lateral===0 && pilot.throttle===0;
  const canDock=readout.phase==='inbound' && position===0 &&
    pilot.lateral===0 && pilot.throttle===0;
  const issue=(action:SpaceRoutesActionV159)=>{if(!controlsDisabled)send(action);};
  const key=(e:KeyboardEvent<HTMLElement>)=>{
    if(e.repeat||controlsDisabled||!moving||e.target!==e.currentTarget)return;
    const codes:Record<string,SpaceRoutesActionV159>={
      ArrowUp:{kind:'rescue-sortie',command:'pilot-steer',direction:1},
      ArrowDown:{kind:'rescue-sortie',command:'pilot-steer',direction:-1},
      ArrowRight:{kind:'rescue-sortie',command:'pilot-throttle',direction:1},
      ArrowLeft:{kind:'rescue-sortie',command:'pilot-throttle',direction:-1},
      Space:{kind:'rescue-sortie',command:'pilot-burn'},
    };
    const cmd=codes[e.code];
    if(!cmd)return;
    e.preventDefault();e.stopPropagation();
    issue(cmd);
  };
  return <section className={styles.panel} data-rescue-pilot-r1ec
    data-pilot-sector={position} data-pilot-lane={pilot.lateral}
    aria-labelledby={titleId} tabIndex={0} onKeyDown={key}>
    <p className={styles.eyebrow}>SYS-02 / R1E-C1 / Navigation tactique 2D</p>
    <h4 id={titleId}>Pilotage manuel du cotre</h4>
    <p>Maintiens le cotre dans son couloir, évite les débris, freine puis stabilise la position.
      La vue utilise des cases de gameplay, sans distance réelle ni mouvement de la chronologie.</p>
    <div role="img" className={styles.radar}
      aria-label={`Cotre secteur ${position} sur ${total}, voie latérale ${pilot.lateral}, poussée ${pilot.throttle}, coque ${pilot.integrityPercent} pour cent. ${pilot.scanned ? `Obstacle ${pilot.hazardKind} au secteur ${pilot.hazardLeg}.` : 'Obstacle pas encore repéré.'}`}>
      <svg viewBox="0 0 520 230" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="rescueC1ScanBackground" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#0d231f"/>
            <stop offset="1" stopColor="#183a32"/>
          </linearGradient>
        </defs>
        <rect width="520" height="230" rx="8" fill="url(#rescueC1ScanBackground)"/>
        {[-2,-1,0,1,2].map(lane=><line key={lane}
          x1="27" y1={112-lane*27} x2="493" y2={112-lane*27}
          stroke={lane===0?"#6ca98e":"#406c5d"} strokeWidth={lane===0?2:1}
          strokeDasharray={lane===0?"0":"3 6"}/>)}
        {Array.from({length:total+1},(_,n)=><g key={n}>
          <line x1={40+n/total*440} y1="46" x2={40+n/total*440} y2="175"
            stroke="#396659" strokeWidth="1"/>
          <text x={40+n/total*440} y="187" fill="#c0dacb" textAnchor="middle" fontSize="10">{n}</text>
        </g>)}
        <circle cx="40" cy="112" r="13" fill="#245043" stroke="#aadbbb" strokeWidth="2"/>
        <circle cx="480" cy="112" r="13" fill="#77633a" stroke="#edd6a0" strokeWidth="2"/>
        {pilot.scanned&&<>
          <circle cx={hazardX} cy="112" r="17" fill="#76412d" fillOpacity=".45"
            stroke="#f0a779" strokeDasharray="4 3" strokeWidth="2"/>
          <text x={hazardX} y="33" fill="#ffceb1" textAnchor="middle" fontSize="11">
            {pilot.hazardKind==='debris'?'DÉBRIS':pilot.hazardKind==='ion'?'ION':'ÉPAVE'}
          </text>
        </>}
        <g transform={`translate(${craftX} ${craftY})`}>
          <path d={readout.phase==='inbound'?"M-14 0 L12 -8 L7 0 L12 8 Z":"M14 0 L-12 -8 L-7 0 L-12 8 Z"}
            fill={pilot.integrityPercent<=50?"#e6a784":"#8cdbc0"} stroke="#f1ffe9" strokeWidth="1.5"/>
          <circle cx="0" cy="0" r="3" fill="#172d24"/>
        </g>
        <text x="12" y="214" fill="#a2cbb3" fontSize="11">
          CRFT-R1E-C1 · {readout.phase.toUpperCase()} · TACTICAL TICKS {pilot.tacticalTicks}
        </text>
      </svg>
    </div>
    <div className={styles.metrics}>
      <p><small>Secteur</small><strong>{position}/{total}</strong></p>
      <p><small>Voie</small><strong>{pilot.lateral>0?"+":""}{pilot.lateral}</strong></p>
      <p><small>Poussée</small><strong>{pilot.throttle}/2</strong></p>
      <p><small>Carburant</small><strong>{readout.fuelRemaining}/{readout.fuelLoaded}</strong></p>
      <p><small>Coque cotre</small><strong>{pilot.integrityPercent}%</strong></p>
      <p><small>Impacts</small><strong>{pilot.impacts}</strong></p>
    </div>
    {moving&&<div className={styles.controls}>
      <button type="button" disabled={controlsDisabled||pilot.lateral>=2}
        onClick={()=>issue({kind:'rescue-sortie',command:'pilot-steer',direction:1})}>Voie +</button>
      <button type="button" disabled={controlsDisabled||pilot.lateral<=-2}
        onClick={()=>issue({kind:'rescue-sortie',command:'pilot-steer',direction:-1})}>Voie −</button>
      <button type="button" disabled={controlsDisabled||pilot.throttle>=2}
        onClick={()=>issue({kind:'rescue-sortie',command:'pilot-throttle',direction:1})}>Poussée +</button>
      <button type="button" disabled={controlsDisabled||pilot.throttle<=0}
        onClick={()=>issue({kind:'rescue-sortie',command:'pilot-throttle',direction:-1})}>Freiner −</button>
      <button type="button" disabled={controlsDisabled||pilot.scanned}
        onClick={()=>issue({kind:'rescue-sortie',command:'pilot-scan'})}>Scanner obstacles</button>
      <button type="button" className={styles.primary} disabled={controlsDisabled||!canBurn}
        onClick={()=>issue({kind:'rescue-sortie',command:'pilot-burn'})}>
        Pousser de {pilot.throttle} secteur(s)
      </button>
    </div>}
    {canHold&&<button type="button" className={styles.primary} disabled={controlsDisabled}
      onClick={()=>issue({kind:'rescue-sortie',command:'pilot-hold'})}>
      Immobiliser au signal (sans ouvrir le sas)
    </button>}
    {canDock&&<button type="button" className={styles.primary} disabled={controlsDisabled}
      onClick={()=>issue({kind:'rescue-sortie',command:'pilot-dock'})}>
      Confirmer le retour au point de départ
    </button>}
    {moving&&<p className={styles.help}>Raccourcis quand le radar est sélectionné :
      ↑ ↓ changer de voie, ← → poussée/freinage, Espace avancer.
      Une poussée trop forte ou hors du corridor est refusée sans consommation.
      Traverser un obstacle sur la voie 0 endommage durablement le cotre, pas la coque du joueur.</p>}
    {pilot.tacticalTicks >= RESCUE_PILOT_MAX_TICKS_R1EC &&
      readout.phase !== 'closed-no-extraction' && <p role="status">
      Les manœuvres libres sont épuisées. Le retour guidé reste disponible au poste de secours.
    </p>}
    {readout.phase==='on-station'&&<p role="status">Cotre stabilisé dans la zone du signal.
      La procédure d&apos;arrimage est disponible. L&apos;ouverture du sas ne transfère encore aucun passager.</p>}
  </section>;
}
