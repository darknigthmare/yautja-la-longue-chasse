"use client";

import { useEffect, useId, useMemo, useState } from 'react';
import { modularWeaponKit, solveModularWeapon, type ModularWeaponKit } from './modularWeapons';
import { modularWeaponInspectionBounds } from './modularWeaponInspection';
import { producedArsenalById } from './producedArsenal';
import {
  createModularWeaponActionPreview,
  sampleModularWeaponActionPreview,
  type ModularWeaponPreviewAction,
} from './systems/modularWeaponActionPreview';
import type { UpgradeLevel } from './types';
import WeaponModelGameplayDetails from './WeaponModelGameplayDetails';
import styles from './ProducedArsenalSection.module.css';

export function WeaponKitView({kit,deployment=1,recoil=0,attack=0,phase=0,explode=0,selectedPart,showPivots=false,chainCycle=false}: {
  kit:ModularWeaponKit; deployment?:number; recoil?:number; attack?:number; phase?:number; explode?:number; selectedPart?:string;showPivots?:boolean;chainCycle?:boolean;
}) {
  const boundsPhase=chainCycle?0:phase;
  const boundsAttack=chainCycle?1:attack;
  const bounds=useMemo(()=>modularWeaponInspectionBounds(kit,{deployment,recoil,attack:boundsAttack,phase:boundsPhase,explode},chainCycle),
    [kit,deployment,recoil,boundsAttack,boundsPhase,explode,chainCycle]);
  return <svg role="img" aria-label="Assemblage des pièces à leur échelle d’origine"
    data-modular-weapon={kit.id} data-source-scale="1" data-chain-cycle={chainCycle}
    data-modular-attack={attack} data-modular-phase={phase}
    viewBox={`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`}
    className={styles.kitCanvas}>
    {solveModularWeapon(kit,{deployment,recoil,attack,phase,explode}).map(({part,matrix:m})=><g key={part.id}
      data-weapon-part={part.id} transform={`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`}
      opacity={selectedPart&&selectedPart!==part.id?0.25:1}>
      <image href={part.src} width={part.sourceRect.width} height={part.sourceRect.height}/>
      {showPivots&&<circle cx={part.pivot.x-part.sourceRect.x} cy={part.pivot.y-part.sourceRect.y}
        r={Math.min(kit.width,kit.height)*.008} fill="#ffda74" stroke="#15241d" strokeWidth={2}/>}
    </g>)}
  </svg>;
}

function KitInspector({kit,upgradeLevel}: {kit:ModularWeaponKit;upgradeLevel:UpgradeLevel}) {
  const [explode,setExplode]=useState(false),[deployment,setDeployment]=useState(1),[recoil,setRecoil]=useState(0);
  const [playing,setPlaying]=useState(false),[phase,setPhase]=useState(0),[selected,setSelected]=useState('');
  const [pivots,setPivots]=useState(false),[chainPreview,setChainPreview]=useState(false),[reducedMotion,setReducedMotion]=useState(false);
  const [actionMode,setActionMode]=useState(false),[actionKind,setActionKind]=useState<ModularWeaponPreviewAction>('light');
  const [actionPlayback,setActionPlayback]=useState({elapsedSeconds:0,playing:false});
  const labelId=useId();
  const hasDeployment=kit.parts.some(p=>p.joint.type==='hinge'||p.joint.type==='slide');
  const hasChain=kit.parts.some(p=>p.joint.type==='chain');
  const hasRecoil=kit.parts.some(p=>p.joint.type==='recoil');
  const actionPreview=useMemo(()=>createModularWeaponActionPreview(kit,upgradeLevel,actionKind),[kit,upgradeLevel,actionKind]);
  const actionSample=useMemo(()=>actionPreview?sampleModularWeaponActionPreview(actionPreview,actionPlayback.elapsedSeconds):null,
    [actionPreview,actionPlayback.elapsedSeconds]);
  const actionDuration=actionPreview?.durationSeconds??0;
  const showingAction=actionMode&&actionPreview!==null&&actionSample!==null;
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>{setReducedMotion(preference.matches);if(preference.matches){
      setPlaying(false);setActionPlayback(value=>({...value,playing:false}));
    }};
    update();preference.addEventListener('change',update);
    return()=>preference.removeEventListener('change',update);
  },[]);
  useEffect(()=>{
    const pauseWhenHidden=()=>{if(document.hidden){
      setPlaying(false);setActionPlayback(value=>({...value,playing:false}));
    }};
    document.addEventListener('visibilitychange',pauseWhenHidden);
    return()=>document.removeEventListener('visibilitychange',pauseWhenHidden);
  },[]);
  useEffect(()=>{
    if((!playing&&!actionPlayback.playing)||reducedMotion)return;
    let request=0,last=0;
    const tick=(time:number)=>{
      if(document.hidden){setPlaying(false);setActionPlayback(value=>({...value,playing:false}));return;}
      if(last){
        const delta=Math.min((time-last)/1000,.05);
        if(playing)setPhase(p=>(p+delta*.55)%1);
        if(actionPlayback.playing)setActionPlayback(value=>{
          if(!value.playing)return value;
          const elapsedSeconds=Math.min(actionDuration,value.elapsedSeconds+delta);
          return {elapsedSeconds,playing:elapsedSeconds<actionDuration};
        });
      }
      last=time;request=requestAnimationFrame(tick);
    };
    request=requestAnimationFrame(tick);return()=>cancelAnimationFrame(request);
  },[playing,actionPlayback.playing,actionDuration,reducedMotion]);
  const reset=()=>{setPlaying(false);setPhase(0);setChainPreview(false);setExplode(false);setDeployment(1);setRecoil(0);setSelected('');setPivots(false);
    setActionMode(false);setActionKind('light');setActionPlayback({elapsedSeconds:0,playing:false});};
  const leaveActionPreview=()=>{setActionMode(false);setActionPlayback(value=>({...value,playing:false}));};
  const phaseLabel=actionSample?({idle:'Repos',startup:'Préparation',active:'Frappe',recovery:'Retour'}[actionSample.state.phase]):'Repos';
  const seconds=(value:number)=>value.toFixed(2).replace('.',',');
  const part=kit.parts.find(p=>p.id===selected);
  const entry=producedArsenalById(kit.modelId);
  return <div className={styles.kitInspector} aria-labelledby={labelId}>
    <h4 id={labelId}>{kit.parts.length} pièces à la même échelle</h4>
    <WeaponKitView kit={kit} deployment={deployment} recoil={recoil} attack={showingAction?actionSample.pose.attack:chainPreview?1:0}
      phase={showingAction?actionSample.pose.phase:phase} explode={explode?1:0} selectedPart={selected} showPivots={pivots}
      chainCycle={playing||showingAction}/>
    <div className={styles.views}>
      <button type="button" aria-pressed={!explode} onClick={()=>setExplode(false)}>Assemblage</button>
      <button type="button" aria-pressed={explode} onClick={()=>setExplode(true)}>Pièces écartées</button>
      <button type="button" aria-pressed={pivots} onClick={()=>setPivots(value=>!value)}>Afficher les pivots</button>
      {hasChain&&<button type="button" aria-pressed={playing} disabled={reducedMotion}
        onClick={()=>{leaveActionPreview();setChainPreview(true);setPlaying(p=>!p);}}>{playing?'Arrêter':'Animer la chaîne'}</button>}
      {actionPreview&&<button type="button" aria-pressed={actionMode} onClick={()=>{
        setPlaying(false);setActionMode(value=>!value);setActionPlayback(value=>({...value,playing:false}));
      }}>Aperçu du coup</button>}
      <button type="button" onClick={reset}>Vue d’origine</button>
    </div>
    {hasDeployment&&<label className={styles.kitControl}>Déploiement
      <input type="range" min="0" max="1" step="0.01" value={deployment} onChange={e=>setDeployment(Number(e.target.value))}/>
    </label>}
    {hasRecoil&&<label className={styles.kitControl}>Recul
      <input type="range" min="0" max="1" step="0.01" value={recoil} onChange={e=>setRecoil(Number(e.target.value))}/>
    </label>}
    {hasChain&&<label className={styles.kitControl}>Phase de la chaîne
      <input type="range" min="0" max="1" step="0.01" value={phase}
        onChange={e=>{leaveActionPreview();setPlaying(false);setChainPreview(true);setPhase(Number(e.target.value));}}/>
    </label>}
    {showingAction&&<div role="group" aria-labelledby={`${labelId}-action`}>
      <h5 id={`${labelId}-action`}>Aperçu du coup</h5>
      <label className={styles.kitControl}>Type de coup
        <select value={actionKind} onChange={e=>{
          setActionKind(e.target.value as ModularWeaponPreviewAction);setActionPlayback({elapsedSeconds:0,playing:false});
        }}>
          <option value="light">Coup simple</option>
          <option value="heavy">Coup lourd</option>
        </select>
      </label>
      <div className={styles.views}>
        <button type="button" disabled={reducedMotion} aria-pressed={actionPlayback.playing} onClick={()=>setActionPlayback(value=>({
          elapsedSeconds:value.elapsedSeconds>=actionDuration?0:value.elapsedSeconds,playing:!value.playing,
        }))}>{actionPlayback.playing?'Mettre en pause':'Lire le coup'}</button>
      </div>
      <label className={styles.kitControl}>Progression du coup
        <input type="range" min="0" max="1" step="0.001" value={actionSample.elapsedSeconds/actionDuration}
          onChange={e=>setActionPlayback({elapsedSeconds:Number(e.target.value)*actionDuration,playing:false})}/>
      </label>
      <output aria-label="Phase du coup" data-melee-phase={actionSample.state.phase}>
        {phaseLabel} · {seconds(actionSample.elapsedSeconds)} / {seconds(actionDuration)} s
      </output>
      <p className={styles.description}>Préparation {seconds(actionPreview.attack.startupSeconds)} s · Frappe {seconds(actionPreview.attack.activeSeconds)} s · Retour {seconds(actionPreview.attack.recoverySeconds)} s.</p>
      <p className={styles.description}>Mouvement de l’arme aux durées de combat du niveau sélectionné. La lecture s’arrête à la fin du coup.</p>
    </div>}
    {hasChain&&reducedMotion&&<p className={styles.description}>Animation automatique désactivée selon votre préférence de mouvement. Le curseur permet d’examiner chaque pose.</p>}
    {!hasDeployment&&!hasChain&&!hasRecoil&&<p className={styles.description}>Pièces fixes : aucun mouvement interne documenté pour cette vue.</p>}
    <label className={styles.kitControl}>Examiner une pièce
      <select value={selected} onChange={e=>setSelected(e.target.value)}>
        <option value="">Toutes les pièces</option>
        {kit.parts.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
    </label>
    {part&&<p>{part.label} · {part.sourceRect.width} × {part.sourceRect.height} px · pivot ({part.pivot.x}, {part.pivot.y})
      <br/><a href={part.src} download={`${kit.id}-${part.id}.png`}>Télécharger cette pièce</a></p>}
    <p className={styles.description}>Les pièces proviennent du même dessin, sans changement de taille ni de perspective.
      Les articulations peuvent révéler des surfaces encore absentes du dessin.</p>
    <a href={kit.masterSrc} download={`${kit.id}.png`}>Télécharger la vue complète</a>
    {entry&&<WeaponModelGameplayDetails entry={entry} level={upgradeLevel}/>}
  </div>;
}

export default function ModularWeaponInspector({visualId,upgradeLevel=0}: {visualId:string;upgradeLevel?:UpgradeLevel}) {
  const kit=modularWeaponKit(visualId);
  return kit?<KitInspector key={`${kit.id}:${upgradeLevel}`} kit={kit} upgradeLevel={upgradeLevel}/>:null;
}
