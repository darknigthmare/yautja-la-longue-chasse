"use client";
/* eslint-disable @next/next/no-img-element -- preserve the original source ratio and identity */
import {useId,useState} from 'react';
import {mobilitySourceArtRecord,mobilitySourceDimensionsMatch} from './systems/mobility/sourceArt';
import styles from './MobilityGarage.module.css';
import CanopyDeploymentPreviewV257 from './CanopyDeploymentPreviewV257';

export default function MobilitySourcePreview({modelId,name,silhouette}:{
 modelId:string;name:string;silhouette:string;
}){
 const art=mobilitySourceArtRecord(modelId),descriptionId=useId();
 const [status,setStatus]=useState<'loading'|'ready'|'failed'>('loading'),[attempt,setAttempt]=useState(0);
 const failed=status==='failed';
 if(!art?.eligible||!art.src)return <div className={styles.preview} data-mobility-source-model={modelId}
  data-mobility-source-state={art?.excludedReason?'correction-required':'unavailable'}>
  <div><strong>Référence de la bible</strong><p>{silhouette}</p>
   {art?.excludedReason&&<p>{art.excludedReason}</p>}</div>
  <span>Source de revue · fidélité artistique non certifiée</span>
 </div>;
 return <>
  <div className={styles.preview} data-mobility-source-model={modelId}
   data-mobility-source-state={status} data-mobility-source-blob={art.sourceBlob}>
   {!failed&&<img key={attempt} src={art.src} width={art.width} height={art.height}
    alt={name+' — source statique en cours de revue'} draggable={false} decoding="async"
    aria-describedby={descriptionId} onError={()=>setStatus('failed')}
    onLoad={event=>setStatus(mobilitySourceDimensionsMatch(art,event.currentTarget.naturalWidth,event.currentTarget.naturalHeight)?'ready':'failed')}/>}
   {failed&&<div role="status"><p>La vue de {name} est indisponible. Le modèle sélectionné reste inchangé.</p>
    <button type="button" onClick={()=>{setStatus('loading');setAttempt(value=>value+1);}}>Recharger cette vue</button></div>}
   <span>Source de revue · fidélité artistique non certifiée</span>
  </div>
  <details id={descriptionId} data-mobility-source-note={modelId}>
   <summary>Vue et limites de conception</summary>
   <p>{art.sourceNotes}</p>
   <p>Cette vue fixe de catalogue ne remplace pas le véhicule ni ses conditions d’obtention.</p>
  </details>
  {modelId==='canopy_glider'&&<CanopyDeploymentPreviewV257/>}
 </>;
}
