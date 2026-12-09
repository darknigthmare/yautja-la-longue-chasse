"use client";

import {useId,useState,type KeyboardEvent} from "react";
import {
  rescueHomingReadoutR1E,type RescueHomingRecordR1E,type RescueHomingOriginR1E,
} from "./systems/spaceRescueHomingR1E";
import type {SpaceRoutesActionV159,SpaceRoutesResultV159} from "./systems/spaceRoutesV159";
import styles from "./SpaceRescueHomingPanelR1E.module.css";

/**
 * First playable part of a rescue, NOT the rescue itself: match and retransmit
 * the damaged hull's encrypted beacon. Native SVG is a vector diagnostic, not
 * approved 1:1 film sprite art; all orders are stored by the V159 owner.
 */
export default function SpaceRescueHomingPanelR1E({origin,record,crewReady,disabled=false,onAction}:{
  origin:RescueHomingOriginR1E;
  record:RescueHomingRecordR1E|null;
  crewReady:boolean;
  disabled?:boolean;
  onAction:(action:SpaceRoutesActionV159)=>SpaceRoutesResultV159;
}) {
  const titleId=useId();
  const sweepId=useId();
  const [message,setMessage]=useState("");
  const r=rescueHomingReadoutR1E(record,origin);
  const canAct=!disabled&&r.ordersUsed<24;
  const searching=r.phase==='search';
  const transmitReady=r.phase==='locked';
  const askReady=r.phase==='transmitted'&&crewReady;
  const aim=Math.PI*(r.bearing+3)/6;
  const beamX=160+Math.cos(aim)*87;
  const beamY=116-Math.sin(aim)*87;
  const issue=(action:SpaceRoutesActionV159)=>{
    if(disabled||(!canAct&&!(action.kind==='rescue-homing'&&action.command==='reset')))return;
    const outcome=onAction(action);
    setMessage(outcome.message);
  };
  const key=(e:KeyboardEvent<HTMLElement>)=>{
    if(e.target!==e.currentTarget||!canAct)return;
    const codes:Record<string,SpaceRoutesActionV159>={
      ArrowLeft:{kind:'rescue-homing',command:'turn',direction:-1},
      ArrowRight:{kind:'rescue-homing',command:'turn',direction:1},
      ArrowUp:{kind:'rescue-homing',command:'band',direction:1},
      ArrowDown:{kind:'rescue-homing',command:'band',direction:-1},
      Space:{kind:'rescue-homing',command:'scan'},
    };
    const cmd=codes[e.code];
    if(!cmd)return;
    e.preventDefault();e.stopPropagation();
    if(e.repeat||!searching)return;
    issue(cmd);
  };
  return <section className={styles.panel} data-rescue-homing-r1e data-radio-phase={r.phase}
    aria-labelledby={titleId} tabIndex={0} onKeyDown={key}>
    <header>
      <p className={styles.eyebrow}>SYS-02 / URGENCE / BALISE DE COQUE</p>
      <h3 id={titleId}>Console de triangulation</h3>
      <p>Les capteurs reconstituent le cap et la fréquence du signal.
        Verrouille les deux, puis transmets-le. Une réponse radio ne signifie pas qu&apos;un secours est arrivé.</p>
    </header>
    <div className={styles.display} role="img"
      aria-label={`Signal direction ${r.bearing}, fréquence ${r.band}, qualité ${r.quality} %, statut ${r.phase}`}>
      <svg viewBox="0 0 320 144" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id={sweepId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#284f47" stopOpacity=".4"/>
            <stop offset="1" stopColor="#91d3b1" stopOpacity=".04"/>
          </linearGradient>
        </defs>
        <rect width="320" height="144" rx="8" fill="#061512"/>
        <path d="M10 116H310 M160 12V138 M45 45H275" fill="none" stroke="#286451" strokeWidth="1"/>
        <path d="M25 117 A135 135 0 0 1 295 117 M67 117 A93 93 0 0 1 253 117 M110 117 A50 50 0 0 1 210 117"
          fill="none" stroke="#417b65" strokeWidth="1" strokeDasharray="3 4"/>
        <path d={`M160 116 L${beamX.toFixed(2)} ${beamY.toFixed(2)} L160 116`}
          fill={`url(#${sweepId})`} stroke="#a9e3ad" strokeWidth="2"/>
        <circle cx="160" cy="116" r="6" fill="#ade7c4" />
        <path d="M153 124 L167 124" stroke="#d7f0dc" strokeWidth="1.5"/>
        {r.phase!=='search'&&<>
          <circle cx={beamX} cy={beamY} r="7" stroke="#eac982" strokeWidth="2" fill="#8b6a36"/>
          <path d={`M${beamX-11} ${beamY} H${beamX+11} M${beamX} ${beamY-11} V${beamY+11}`} stroke="#ffe8b1"/>
        </>}
        <text x="12" y="16" fill="#a0d4b8" fontSize="10" fontFamily="monospace">
          CH/RESCUE-R1E {r.phase==='acknowledged'?'RX-CONFIRM':'TX-UNCONFIRMED'}
        </text>
        <text x="11" y="136" fill="#7fac9b" fontSize="9" fontFamily="monospace">
          {r.echoes} ECHOS / {r.ordersUsed} ORDRES
        </text>
      </svg>
    </div>
    <div className={styles.metrics}>
      <p><span>Azimut</span><strong>{r.bearing>0?'+':''}{r.bearing}</strong></p>
      <p><span>Bande</span><strong>{r.band+1}/3</strong></p>
      <p><span>Qualité</span><strong>{r.quality}%</strong></p>
      <p><span>État</span><strong>{r.phase==='search'?'Recherche':r.phase==='locked'?'Verrouillée':
        r.phase==='transmitted'?'Émise':'Accusé radio'}</strong></p>
    </div>
    {searching && <>
      <div className={styles.controls}>
        <button type="button" disabled={!canAct||r.bearing<=-3}
          onClick={()=>issue({kind:'rescue-homing',command:'turn',direction:-1})}>◀ Cap gauche</button>
        <button type="button" disabled={!canAct||r.bearing>=3}
          onClick={()=>issue({kind:'rescue-homing',command:'turn',direction:1})}>Cap droit ▶</button>
        <button type="button" disabled={!canAct||r.band===0}
          onClick={()=>issue({kind:'rescue-homing',command:'band',direction:-1})}>Bande −</button>
        <button type="button" disabled={!canAct||r.band===2}
          onClick={()=>issue({kind:'rescue-homing',command:'band',direction:1})}>Bande +</button>
        <button type="button" className={styles.primary} disabled={!canAct}
          onClick={()=>issue({kind:'rescue-homing',command:'scan'})}>Balayer / mesurer l&apos;écho</button>
      </div>
      <p className={styles.help}>Flèches : cap et bande · Espace : balayage.
        Corrige les paramètres puis relance un écho. Le signal est dérivé de cette route, sans tirage aléatoire après sauvegarde.</p>
    </>}
    {transmitReady&&<button type="button" className={styles.primary} disabled={!canAct}
      onClick={()=>issue({kind:'rescue-homing',command:'transmit'})}>
      Retransmettre la balise verrouillée
    </button>}
    {r.phase==='transmitted'&&<>
      <p role="status">Signal directionnel transmis. Aucune intervention ou navette n&apos;est encore confirmée.</p>
      <button type="button" className={styles.primary} disabled={!askReady||!canAct}
        onClick={()=>issue({kind:'rescue-homing',command:'request-clan'})}>
        Demander confirmation aux trois postes du clan
      </button>
      {!crewReady&&<p className={styles.help}>Le contact clanique exige les vrais accords de
        Veille des Astres, Suture Noire et Garde du Seuil, disponibles à leurs postes.
        Le journal conserve la balise en attendant ; il ne crée pas un équipage de secours.</p>}
    </>}
    {r.ordersUsed>0&&r.phase!=='acknowledged'&&
      <button type="button" className={styles.restart} disabled={disabled}
        onClick={()=>issue({kind:'rescue-homing',command:'reset'})}>
        Recommencer le réglage sans effacer le SOS
      </button>}
    {r.phase==='acknowledged'&&<p role="status">
      <strong>Réponse RADIO confirmée.</strong> Le personnel du clan a reconnu le signal.
      La navette, l&apos;arrimage, l&apos;évacuation et le remorquage restent des opérations distinctes
      et ne sont pas déclarés accomplis par cet accusé.</p>}
    {message&&<p className={styles.feedback} role="status">{message}</p>}
    <p className={styles.help}>Épreuve de transmission originale du jeu. Rendu de diagnostic vectoriel temporaire,
      non certifié comme cockpit Predator fidèle à une source 1:1.</p>
  </section>;
}
