"use client";

import {useId} from "react";
import type {RescueSortieReadoutR1EB} from "./systems/spaceRescueSortieR1EB";
import type {SpaceRoutesActionV159} from "./systems/spaceRoutesV159";
import type {RescueSortieOrderR1EB} from "./systems/spaceRescueSortieR1EB";
import {RESCUE_DOCKING_MAX_STEPS_R1ED} from "./systems/spaceRescueDockingR1ED";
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
  const controlsDisabled=disabled||!!dock&&dock.steps>=RESCUE_DOCKING_MAX_STEPS_R1ED;
  const act=(command:Exclude<RescueSortieOrderR1EB['kind'],'pilot-steer'|'pilot-throttle'|'dock-align'>)=>
    {if(!controlsDisabled)send({kind:'rescue-sortie',command});};
  // Only the two discrete lateral corrections require a direction field.
  const align=(direction:-1|1)=>
    {if(!controlsDisabled)send({kind:'rescue-sortie',command:'dock-align',direction});};
  const canWithdraw=!!dock&&['approach','contact'].includes(dock.phase) &&
    !dock.portClamp&&!dock.starboardClamp&&readout.fuelRemaining>=1;
  return <section className={styles.panel} aria-labelledby={titleId}
    data-rescue-docking-r1ed data-docking-phase={dock?.phase??'unstarted'}>
    <p className={styles.eyebrow}>SYS-02 / R1E-D1 / Interconnexion de sas</p>
    <h4 id={titleId}>Approche et étanchéité</h4>
    <p>L&apos;immobilisation à la balise permet une rencontre tactique entre deux coques.
      L&apos;arrimage exige une analyse, un alignement, deux pinces et une mise en pression.
      Le sas ouvert n&apos;est pas encore une scène intérieure traversable.</p>
    {!dock ? <button type="button" className={styles.primary} disabled={controlsDisabled}
      onClick={()=>act('dock-start')}>Commencer la procédure d&apos;arrimage</button> : <>
      <div className={styles.radar} role="img"
        aria-label={`Séparation ${dock.range} crans. Axe ${dock.lateral}, cible ${dock.targetLateral}. Pinces : port ${dock.portClamp?'fixée':'libre'}, tribord ${dock.starboardClamp?'fixée':'libre'}. État ${dock.phase}.`}>
        <svg viewBox="0 0 480 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="0" y="0" width="480" height="150" rx="8" fill="#091e1d"/>
          <path d="M25 35H455 M25 75H455 M25 115H455" stroke="#3b665d" strokeDasharray="4 5"/>
          <path d="M38 52 L120 34 L146 75 L120 116 L38 98Z"
            stroke="#7ea2ae" strokeWidth="2" fill="#23414b"/>
          <rect x="144" y="59" width="14" height="32" fill="#a2c2d0" stroke="#dbedf0"/>
          <g transform={`translate(${-dock.range*45} ${-dock.lateral*13})`}>
            <path d="M450 50 L392 35 L363 60 L363 90 L392 115 L450 100Z"
              fill="#244c3a" stroke="#a8d7af" strokeWidth="2"/>
            <rect x="348" y="61" width="16" height="28" fill="#d2c193" stroke="#f4e3b1"/>
            {dock.portClamp&&<path d="M348 65 L165 62" stroke="#c6dfbe" strokeWidth="3"/>}
            {dock.starboardClamp&&<path d="M348 85 L165 88" stroke="#c6dfbe" strokeWidth="3"/>}
          </g>
          <text x="20" y="139" fill="#b5d3c8" fontSize="11">COQUE V161 / SOS</text>
          <text x="315" y="139" fill="#b5d3c8" fontSize="11">COTRE R1E-D1</text>
        </svg>
      </div>
      <dl className={styles.metrics}>
        <div><dt>Phase</dt><dd>{dock.phase}</dd></div>
        <div><dt>Distance</dt><dd>{dock.range}/2</dd></div>
        <div><dt>Correction</dt><dd>{dock.lateral} → {dock.targetLateral}</dd></div>
        <div><dt>Pinces</dt><dd>{dock.portClamp?'Port fixé':'Port libre'} · {dock.starboardClamp?'Tribord fixé':'Tribord libre'}</dd></div>
        <div><dt>Pression</dt><dd>{dock.phase==='equalized'||dock.phase==='open'?'Équilibrée':dock.phase==='sealed'?'Isolée':'Non confirmée'}</dd></div>
        <div><dt>Carburant</dt><dd>{readout.fuelRemaining} unités</dd></div>
      </dl>
      {!dock.scanned&&dock.phase==='survey'&&<button type="button" disabled={controlsDisabled}
        onClick={()=>act('dock-scan')}>Analyser le sas et sa signature</button>}
      {dock.scanned&&dock.sealUnstable&&dock.phase!=='clear'&&<p role="alert">
        Joint instable détecté. Impossible d&apos;égaliser sans une réparation spécialisée
        (non encore intégrée). Dégage les pinces puis abandonne cet arrimage.</p>}
      {dock.phase==='approach'&&<div className={styles.controls}>
        <button type="button" disabled={controlsDisabled||dock.lateral<=-2}
          onClick={()=>align(-1)}>Corriger axe −</button>
        <button type="button" disabled={controlsDisabled||dock.lateral>=2}
          onClick={()=>align(1)}>Corriger axe +</button>
        <button type="button" className={styles.primary} disabled={controlsDisabled||
          dock.lateral!==dock.targetLateral||(dock.range===2&&readout.fuelRemaining<1)}
          onClick={()=>act('dock-approach')}>Approcher d&apos;un cran</button>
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
          onClick={()=>act('dock-unseal')}>Défaire l&apos;isolation</button>
      </div>}
      {dock.phase==='equalized'&&<div className={styles.controls}>
        <button type="button" className={styles.primary} disabled={controlsDisabled}
          onClick={()=>act('dock-open')}>Ouvrir les trappes du sas simulé</button>
        <button type="button" disabled={controlsDisabled}
          onClick={()=>act('dock-depressurize')}>Ré-isoler la pression avant séparation</button>
      </div>}
      {dock.phase==='open'&&<>
        <p role="status">Sas ouverts dans la procédure. Aucune personne ni cargaison n&apos;a franchi
          une transition d&apos;intérieur. La sortie ne peut pas être conclue dans cet état.</p>
        <button type="button" disabled={controlsDisabled}
          onClick={()=>act('dock-close')}>Refermer les trappes du sas</button>
      </>}
      {dock.phase==='contact'&&dock.portClamp&&!dock.starboardClamp&&<button type="button"
        disabled={controlsDisabled} onClick={()=>act('dock-release-port')}>Libérer pince bâbord</button>}
      {canWithdraw&&<button type="button" className={styles.primary} disabled={controlsDisabled}
        onClick={()=>act('dock-withdraw')}>Reculer le cotre et dégager le couloir (−1 carburant)</button>}
      {dock.phase==='clear'&&<p role="status">Sas fermé, pinces libérées et séparation enregistrée.
        Le pilote peut rappeler le cotre. Aucune extraction n&apos;a encore été accomplie.</p>}
      {dock.steps>=RESCUE_DOCKING_MAX_STEPS_R1ED&&dock.phase!=='clear'&&<p role="status">
        Les manœuvres libres du sas sont épuisées. Poursuis le dégagement avec le retour guidé.
      </p>}
    </>}
    <p className={styles.note}>Phase procédurale originale. La position et la pression sont des
      paramètres tactiques bornés ; un niveau intérieur 2,5D, la dépressurisation
      physique, les modules réellement avariés et le manifeste de personnes restent à produire.</p>
  </section>;
}
