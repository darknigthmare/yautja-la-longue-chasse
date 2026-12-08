"use client";

import { useEffect, useId, useState } from 'react';
import { modularWeaponKit, solveModularWeapon, type ModularWeaponKit } from './modularWeapons';
import { producedArsenalById } from './producedArsenal';
import type { UpgradeLevel } from './types';
import WeaponModelGameplayDetails from './WeaponModelGameplayDetails';
import styles from './ProducedArsenalSection.module.css';

export function WeaponKitView({kit,deployment=1,recoil=0,attack=0,phase=0,explode=0,selectedPart,showPivots=false}: {
  kit:ModularWeaponKit; deployment?:number; recoil?:number; attack?:number; phase?:number; explode?:number; selectedPart?:string;showPivots?:boolean;
}) {
  const padding=Math.min(kit.width,kit.height)*.32;
  return <svg role="img" aria-label="Assemblage des pièces à leur échelle d’origine"
    data-modular-weapon={kit.id} data-source-scale="1"
    viewBox={`${-padding} ${-padding} ${kit.width+padding*2} ${kit.height+padding*2}`}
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

export default function ModularWeaponInspector({visualId,upgradeLevel=0}: {visualId:string;upgradeLevel?:UpgradeLevel}) {
  const kit=modularWeaponKit(visualId);
  const [explode,setExplode]=useState(false),[deployment,setDeployment]=useState(1),[recoil,setRecoil]=useState(0);
  const [playing,setPlaying]=useState(false),[phase,setPhase]=useState(0),[selected,setSelected]=useState('');
  const [pivots,setPivots]=useState(false);
  const labelId=useId();
  useEffect(()=>{
    if(!playing||typeof window==='undefined'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    let request=0,last=0;
    const tick=(time:number)=>{if(last)setPhase(p=>(p+Math.min((time-last)/1000,.05)*.55)%1);last=time;request=requestAnimationFrame(tick);};
    request=requestAnimationFrame(tick);return()=>cancelAnimationFrame(request);
  },[playing]);
  if(!kit)return null;
  const part=kit.parts.find(p=>p.id===selected);
  const entry=producedArsenalById(kit.modelId);
  return <div className={styles.kitInspector} aria-labelledby={labelId}>
    <h4 id={labelId}>{kit.parts.length} pièces à la même échelle</h4>
    <WeaponKitView kit={kit} deployment={deployment} recoil={recoil} attack={playing?1:0}
      phase={phase} explode={explode?1:0} selectedPart={selected} showPivots={pivots}/>
    <div className={styles.views}>
      <button type="button" aria-pressed={!explode} onClick={()=>setExplode(false)}>Assemblage</button>
      <button type="button" aria-pressed={explode} onClick={()=>setExplode(true)}>Pièces écartées</button>
      <button type="button" aria-pressed={pivots} onClick={()=>setPivots(value=>!value)}>Afficher les pivots</button>
      {kit.parts.some(p=>p.joint.type==='chain')&&<button type="button" aria-pressed={playing}
        onClick={()=>setPlaying(p=>!p)}>{playing?'Arrêter':'Animer la chaîne'}</button>}
    </div>
    <label className={styles.kitControl}>Déploiement
      <input type="range" min="0" max="1" step="0.01" value={deployment} onChange={e=>setDeployment(Number(e.target.value))}/>
    </label>
    {kit.parts.some(p=>p.joint.type==='recoil')&&<label className={styles.kitControl}>Recul
      <input type="range" min="0" max="1" step="0.01" value={recoil} onChange={e=>setRecoil(Number(e.target.value))}/>
    </label>}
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
