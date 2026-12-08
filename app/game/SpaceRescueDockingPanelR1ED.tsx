"use client";

import {useId} from "react";
import type {RescueSortieReadoutR1EB} from "./systems/spaceRescueSortieR1EB";
import type {SpaceRoutesActionV159} from "./systems/spaceRoutesV159";
import {RESCUE_DOCKING_MAX_STEPS_R1ED,type RescueDockingOrderR1ED} from "./systems/spaceRescueDockingR1ED";
import {rescueInterventionClearForDepartureR1EF} from "./systems/spaceRescueSortieR1EB";
import styles from "./SpaceRescueDockingPanelR1ED.module.css";

export default function SpaceRescueDockingPanelR1ED({
  readout, disabled, send,
}: {
  readout:RescueSortieReadoutR1EB;
  disabled:boolean;
  send:(action:SpaceRoutesActionV159)=>void;
}) {
  const titleId=useId();
  const dock=readout.docking;
  if (!readout.pilot||readout.phase!=='on-station')return null;
  const passageOccupied=readout.player?.stage==='transfer'&&readout.player.checkpoint>0&&readout.player.checkpoint<6;
  const playerAboard=readout.player?.stage==='transfer'&&readout.player.checkpoint===6;
  const actorsClear=rescueInterventionClearForDepartureR1EF(readout);
  const controlsDisabled=disabled||passageOccupied||!actorsClear||!!dock&&dock.steps>=RESCUE_DOCKING_MAX_STEPS_R1ED;
  const act=(command:Exclude<RescueDockingOrderR1ED['kind'],'dock-align'>)=>{
    if(!controlsDisabled)send({kind:'rescue-sortie',command});
  };
  const align=(direction:-1|1)=>{
    if(!controlsDisabled)send({kind:'rescue-sortie',command:'dock-align',direction});
  };
  const canWithdraw=!!dock&&['approach','contact'].includes(dock.phase) &&
    !dock.portClamp&&!dock.starboardClamp&&readout.fuelRemaining>=1;
  const phaseLabel=dock?{
    survey:'Analyse requise',approach:'Approche',contact:'Contact',clamped:'Pinces verrouillées',
    sealed:'Sas isolés',equalized:'Pression équilibrée',open:'Trappes ouvertes',clear:'Couloir dégagé',
  }[dock.phase]:'Arrimage à préparer';
  // Both collars meet at x=158 at contact. Clamp endpoints stay in the shared SVG frame.
  const cutterOffsetX=dock?-190+dock.range*85:0;
  const cutterOffsetY=dock?-dock.lateral*13:0;
  const targetOffsetY=dock?.scanned?-dock.targetLateral*13:0;
  return <section className={styles.panel} aria-labelledby={titleId}
    data-rescue-docking-r1ed data-docking-phase={dock?.phase??'unstarted'}>
    <p className={styles.eyebrow}>ARRIMAGE / CONTRÔLE DU SAS</p>
    <h4 id={titleId}>Approche et étanchéité</h4>
    <p>Analyse le sas de la coque en détresse, aligne le cotre et verrouille les deux pinces.
      Vérifie l’étanchéité avant d’équilibrer la pression et d’ouvrir les trappes.</p>
    {!dock ? <button type="button" className={styles.primary} disabled={controlsDisabled}
      onClick={()=>act('dock-start')}>Commencer la procédure d’arrimage</button> : <>
      <div className={styles.radar} role="img"
        aria-label={`Séparation ${dock.range} crans. Axe ${dock.lateral}, cible ${dock.scanned?dock.targetLateral:'inconnue avant analyse'}. Pinces : bâbord ${dock.portClamp?'fixée':'libre'}, tribord ${dock.starboardClamp?'fixée':'libre'}. ${phaseLabel}.`}>
        <svg viewBox="0 0 480 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="0" y="0" width="480" height="150" rx="8" fill="#091e1d"/>
          <path d="M25 35H455 M25 75H455 M25 115H455" stroke="#3b665d" strokeDasharray="4 5"/>
          <g transform={`translate(0 ${targetOffsetY})`}>
            <path d="M38 52 L120 34 L146 75 L120 116 L38 98Z"
              stroke="#7ea2ae" strokeWidth="2" fill="#23414b"/>
            <rect x="144" y="59" width="14" height="32" fill="#a2c2d0" stroke="#dbedf0"/>
          </g>
          <g data-docking-cutter transform={`translate(${cutterOffsetX} ${cutterOffsetY})`}>
            <path d="M450 50 L392 35 L363 60 L363 90 L392 115 L450 100Z"
              fill="#244c3a" stroke="#a8d7af" strokeWidth="2"/>
            <rect x="348" y="61" width="16" height="28" fill="#d2c193" stroke="#f4e3b1"/>
          </g>
          {dock.portClamp&&<path data-docking-clamp="port"
            d={`M150 ${62+targetOffsetY} L${358+cutterOffsetX} ${62+cutterOffsetY}`}
            stroke="#c6dfbe" strokeWidth="3"/>}
          {dock.starboardClamp&&<path data-docking-clamp="starboard"
            d={`M150 ${88+targetOffsetY} L${358+cutterOffsetX} ${88+cutterOffsetY}`}
            stroke="#c6dfbe" strokeWidth="3"/>}
          {dock.phase==='open'&&<rect x="151" y={68+targetOffsetY} width="18" height="14"
            fill="#79e2c3" stroke="#d5fff2"/>}
          <text x="20" y="139" fill="#b5d3c8" fontSize="11">COQUE EN DÉTRESSE</text>
          <text x="315" y="139" fill="#b5d3c8" fontSize="11">COTRE DE SECOURS</text>
        </svg>
      </div>
      <dl className={styles.metrics}>
        <div><dt>Phase</dt><dd>{phaseLabel}</dd></div>
        <div><dt>Distance</dt><dd>{dock.range} cran{dock.range>1?'s':''}</dd></div>
        <div><dt>Correction</dt><dd>{dock.lateral} → {dock.scanned?dock.targetLateral:'À analyser'}</dd></div>
        <div><dt>Pinces</dt><dd>{dock.portClamp?'Bâbord fixé':'Bâbord libre'} · {dock.starboardClamp?'Tribord fixé':'Tribord libre'}</dd></div>
        <div><dt>Pression</dt><dd>{dock.phase==='equalized'||dock.phase==='open'?'Équilibrée':dock.phase==='sealed'?'Isolée':'Non confirmée'}</dd></div>
        <div><dt>Carburant</dt><dd>{readout.fuelRemaining} unités</dd></div>
      </dl>
      {!dock.scanned&&dock.phase==='survey'&&<button type="button" disabled={controlsDisabled}
        onClick={()=>act('dock-scan')}>Analyser le sas et sa signature</button>}
      {dock.scanned&&dock.sealUnstable&&dock.phase!=='clear'&&<p role="alert">
        Joint instable détecté : l’équilibrage de pression est impossible.
        Défaire l’isolation puis libérer les pinces permet de dégager le cotre.</p>}
      {dock.phase==='approach'&&<div className={styles.controls}>
        <button type="button" disabled={controlsDisabled||dock.lateral<=-2}
          onClick={()=>align(-1)}>Corriger axe −</button>
        <button type="button" disabled={controlsDisabled||dock.lateral>=2}
          onClick={()=>align(1)}>Corriger axe +</button>
        <button type="button" className={styles.primary} disabled={controlsDisabled||
          dock.lateral!==dock.targetLateral||(dock.range===2&&readout.fuelRemaining<1)}
          onClick={()=>act('dock-approach')}>Approcher d’un cran{dock.range===2?' (−1 carburant)':''}</button>
      </div>}
      {dock.phase==='contact'&&!dock.portClamp&&<button type="button" disabled={controlsDisabled}
        onClick={()=>act('dock-clamp-port')}>Verrouiller pince bâbord</button>}
      {dock.phase==='contact'&&dock.portClamp&&!dock.starboardClamp&&<button type="button" disabled={controlsDisabled}
        onClick={()=>act('dock-clamp-starboard')}>Verrouiller pince tribord</button>}
      {dock.phase==='clamped'&&<div className={styles.controls}>
        <button type="button" className={styles.primary} disabled={controlsDisabled}
          onClick={()=>act('dock-seal')}>Isoler les deux sas</button>
        <button type="button" disabled={controlsDisabled}
          onClick={()=>act('dock-release-starboard')}>Libérer pince tribord</button>
      </div>}
      {dock.phase==='sealed'&&<div className={styles.controls}>
        <button type="button" className={styles.primary} disabled={controlsDisabled||dock.sealUnstable}
          onClick={()=>act('dock-equalize')}>Équilibrer la pression</button>
        <button type="button" disabled={controlsDisabled}
          onClick={()=>act('dock-unseal')}>Défaire l’isolation</button>
      </div>}
      {dock.phase==='equalized'&&<div className={styles.controls}>
        <button type="button" className={styles.primary} disabled={controlsDisabled}
          onClick={()=>act('dock-open')}>Ouvrir les trappes du sas</button>
        <button type="button" disabled={controlsDisabled}
          onClick={()=>act('dock-depressurize')}>Dépressuriser le raccord</button>
      </div>}
      {dock.phase==='open'&&<>
        <p role="status">{passageOccupied ? 'Le chasseur traverse la liaison. Les trappes restent ouvertes pendant son passage.'
          : playerAboard ? 'Le chasseur est dans la cabine du cotre. Referme les trappes avant de préparer la séparation.'
            : !actorsClear ? 'Refermeture suspendue : termine l’intervention de Suture Noire et regroupe les deux acteurs avant de fermer le sas.'
              : 'Trappes ouvertes. Rejoins à pied le poste du sas de départ de ta coque pour emprunter la liaison avec le cotre, ou engage l’intervention de Suture Noire.'}</p>
        <button type="button" disabled={controlsDisabled}
          onClick={()=>act('dock-close')}>Refermer les trappes du sas</button>
      </>}
      {dock.phase==='contact'&&dock.portClamp&&!dock.starboardClamp&&<button type="button"
        disabled={controlsDisabled} onClick={()=>act('dock-release-port')}>Libérer pince bâbord</button>}
      {canWithdraw&&<button type="button" className={styles.primary} disabled={controlsDisabled}
        onClick={()=>act('dock-withdraw')}>Reculer le cotre et dégager le couloir (−1 carburant)</button>}
      {dock.phase==='clear'&&<p role="status">Sas fermé, pinces libérées et séparation enregistrée.
        {playerAboard ? ' Le cotre peut repartir vers le clan avec le chasseur.'
          : ' Le pilote peut rappeler le cotre. Aucune extraction n’a encore été accomplie.'}</p>}
      {dock.steps>=RESCUE_DOCKING_MAX_STEPS_R1ED&&dock.phase!=='clear'&&<p role="status">
        Les manœuvres libres du sas sont épuisées. Poursuis le dégagement avec le retour guidé.
      </p>}
    </>}
    <p className={styles.note}>Schéma tactique provisoire. La traversée du chasseur se joue
      à pied depuis le sas de sa coque, après ouverture de la liaison et fin de l’intervention intérieure.</p>
  </section>;
}
