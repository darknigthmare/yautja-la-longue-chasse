'use client';

import {useEffect,useRef,useState} from 'react';
import {archiveLimit,fieldKit,limits,readArchive,total,type FieldAction,type Kit,type Receipt,type Station} from './fieldKit';
import {bayKeys,bays,doorway,localPoint,roomAt,type Bay} from './fieldHabitat';
import {inverseGeo} from './planetGeodesy';
import type {PlanetFlight} from './planetFlight';
import css from './FieldKitPanel.module.css';

type BaseProps={state:Kit;site:Station;flight:PlanetFlight;run:(a:FieldAction)=>void};
export function FieldBaseControls({state,site,flight,run}:BaseProps){
  const {base,id}=site;
  const room=roomAt(site,flight);
  const approach=inverseGeo(flight,localPoint(site,0,3.54));
  const [picked,select]=useState<Bay>();
  const bay=picked??(room??'hall');
  const spec=bays[bay];
  const installed=!!base?.rooms.includes(bay);
  const valid=state.bag.iron>=spec.iron&&state.bag.quartz>=spec.quartz&&state.bag.carbon>=spec.carbon;
  const possible=bay==='hall'||room==='hall'&&(bay!=='forge'||base?.rooms.includes('grid'));
  const location=approach.metres<.45?'Tu es devant l’entrée. Regarde au nord.':
    'Point d’accès au sud · '+approach.metres.toFixed(1)+' m · cap '+Math.round(approach.heading*180/Math.PI)%360+'°';
  return <section className={css.bayBox} data-testid="kit-base">
    <div className={css.row}><div>
      <small>POSTE {id}　/　{base?.rooms.length??0} SUR 4 MODULES</small>
      <h3>{room?bays[room].name:base?'Sas extérieur':'Établir une base'}</h3>
      <p>{!room?location:'Reviens au vestibule pour ajouter une aile.'}</p>
    </div>
    {base&&(!room||room==='hall')&&<button data-testid="kit-door" disabled={doorway(site,flight)}
      onClick={()=>run({type:'door',id})}>{base.open?'Fermer le sas':'Ouvrir le sas'}</button>}</div>
    {base&&doorway(site,flight)&&<p>Dégage le seuil pour manœuvrer le sas.</p>}
    <div className={css.blueprint}>
      <div className={css.plan} aria-label="Plan de la base, nord en haut">
        {bayKeys.map(k=><button key={k} onClick={()=>select(k)} data-bay={k} aria-pressed={k===bay}
          data-built={!!base?.rooms.includes(k)} aria-current={k===room?'location':undefined}
          style={{gridColumn:2+bays[k].x/5,gridRow:2+bays[k].z/5}}>
          {bays[k].name}<span>{room===k?'Tu es ici':base?.rooms.includes(k)?'Installé':'＋'}</span>
        </button>)}
        <small>↑　SUD　/　{base?base.open?'OUVERT':'FERMÉ':'ACCÈS'}</small>
      </div>
      <div><h3>{spec.name}</h3><p>{spec.role}</p>
        {!installed?<><small>{spec.iron} fer · {spec.quartz} quartz · {spec.carbon} carbone</small>
          <button data-testid={'kit-build-'+bay} disabled={!possible||!valid} className={css.primary}
            onClick={()=>run({type:'build',bay,id})}>Construire</button>
          <p>{!possible?bay==='forge'&&!base?.rooms.includes('grid')?'Construis le générateur.':'Rejoins le vestibule.':
            !valid?'Prends les matériaux dans ton paquetage.':bay==='hall'?'Place-toi entre 3,2 et 4 m au sud du poste.':
            'Prévois 5 m de terrain dégagé.'}</p></>:
          <details className={css.drop}><summary>Démonter ce module</summary>
            <p>{bay==='hall'?'Démonte les ailes puis place-toi à l’extérieur du sas.':'Commande depuis le vestibule.'} Récupère 1 fer.</p>
            <button data-testid={'kit-remove-'+bay} onClick={()=>run({type:'remove',bay,id})}>Confirmer le démontage</button>
          </details>}
      </div>
    </div>
    {base&&<div className={css.row}><div>
      <small>RÉSEAU　/　{base.power} SUR 9</small>
      <div className={css.gauge}>{Array.from({length:9},(_,i)=><i key={i} data-on={i<base.power}/>)}</div>
      <p>{room==='grid'?'Un carbone fournit trois unités d’énergie.':room==='forge'?'Une cellule coûte un fer, un quartz et une énergie.':
        'Entre dans les ailes pour utiliser leurs machines.'}</p></div>
      {room==='grid'&&<div><button disabled={base.power>6||!state.bag.carbon} data-testid="kit-fuel"
        onClick={()=>run({type:'fuel',id})}>Alimenter</button>
        {!!base.power&&<details className={css.drop}><summary>Couper le courant</summary>
          <button onClick={()=>run({type:'purge',id})}>Dissiper la réserve</button></details>}</div>}
      {room==='forge'&&<button data-testid="kit-press" disabled={!base.power||!state.bag.iron||!state.bag.quartz||state.cells===limits.cells}
        onClick={()=>run({type:'press',id})}>Forger une cellule</button>}
    </div>}
  </section>;
}

type Preview={record:Kit;text?:string;revision:number};
export function FieldArchives({state,notify}:{state:Kit;notify:(r:Receipt)=>void}){
  const [preview,setPreview]=useState<Preview>();
  const kit=fieldKit();
  const previous=kit.previous();
  const confirmBox=useRef<HTMLElement>(null);
  useEffect(()=>{if(preview)confirmBox.current?.scrollIntoView({block:'nearest'});},[preview]);
  const download=()=>{
    const url=URL.createObjectURL(new Blob([kit.exportArchive()],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;a.download='SPEE-terrain-'+state.revision+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  async function inspect(file:File){
    setPreview(undefined);
    try{
      if(file.size<=archiveLimit){
        const text=await file.text();
        const record=readArchive(text);
        if(record){
          setPreview({record,text,revision:state.revision});
          notify({ok:true,message:'Fichier vérifié. Confirme pour remplacer le matériel.'});
          return;
        }
      }
    }catch{/* rejected below */}
    notify({ok:false,message:'Archive illisible ou incompatible. Progression conservée.'});
  }
  function confirm(p:Preview){
    notify(p.text?kit.importArchive(p.text,p.revision):kit.restorePrevious(p.revision));
    setPreview(undefined);
  }
  return <section>
    <h3>Progression du terrain</h3>
    <p>Transfère les installations, leurs coffres, le matériel, le minerai, le comptoir et les contrats.
      Le vol, les missions et la campagne restent séparés.</p>
    <article className={css.row}><div><h3>Exporter</h3><small>Copie JSON · révision {state.revision}</small></div>
      <button onClick={download} data-testid="kit-export">Télécharger</button></article>
    <article className={css.row}><div><h3>Importer</h3><p>Vérification et aperçu avant remplacement.</p></div>
      <input type="file" accept=".json,application/json" aria-label="Importer la progression" data-testid="kit-import"
        onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void inspect(file);}}/></article>
    <article className={css.row}><div><h3>Secours local</h3>
      <small>{previous?'Avant la dernière opération · révision '+previous.revision:'Aucune copie disponible'}</small></div>
      <button disabled={!previous} data-testid="kit-backup" onClick={()=>previous&&setPreview({record:previous,revision:state.revision})}>
        Examiner</button></article>
    {preview&&<section ref={confirmBox} className={css.store}><h3>{preview.text?'Fichier importé':'Secours local'} · révision {preview.record.revision}</h3>
      <p>{preview.record.sites.length} sites · {preview.record.sites.filter(q=>q.base).length} bases · {total(preview.record.bag)} dans le paquetage · {preview.record.ore} minerais · {preview.record.completed.length} contrats livrés.</p>
      <p>Cette opération remplace la progression du terrain sans fusion.</p>
      <div className={css.choices}><button onClick={()=>setPreview(undefined)}>Annuler</button>
        <button data-testid="kit-confirm" onClick={()=>confirm(preview)}>Confirmer le remplacement</button></div>
    </section>}
  </section>;
}
