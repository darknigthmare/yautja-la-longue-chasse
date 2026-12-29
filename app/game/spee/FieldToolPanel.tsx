import {useState} from 'react';
import {CONSERVATION_STEPS_V112,SPECIMEN_STAGE_LABELS_V112,fieldToolWearPerUseV112} from '../systems/harvestInventoryV112';
import {fieldToolServiceRequestV1,FIELD_TOOL_SERVICE_WORK_V1,type FieldToolServiceActionV1} from '../systems/fieldToolServiceV1';
import {fieldToolPostLabelV2,sameFieldToolPostV2} from '../systems/fieldToolPostV2';
import {HUNT_RITE_METHOD_LABELS_V281,HUNT_RITE_METHODS_V281} from '../systems/huntRiteMethodsV281';
import {edgeBlock,fieldTool} from './flayingKit';
import type {ToolDesk} from './fieldBench';
import css from './FieldBench.module.css';

function Forge({k,proposals,site,call}:ToolDesk){
  const job=k?.harvest.fieldToolServiceV1;
  if(!k||job?.status==='received')return null;
  if(!job)return <div className={css.order} data-reinforcement="new">
    <strong>Renforcer le tranchant</strong>
    <p>Deux os montés et rangés en réserve. L’outil reste chez l’artisan jusqu’à la remise en main propre.</p>
    {site==='wall'?<p>Rejoignez les forges ou l’armurerie du marché de la cité.</p>:
      proposals.length?proposals.map(({key,quote,lots},i)=><button key={key} data-tool-deposit={i}
        onClick={()=>call({op:'deposit',key,quote})}>{i?'Choisir ce lot':'Déposer l’outil'} · {lots}</button>):
        <p>Il vous faut encore {2-k.harvest.archive.filter(r=>r.partId==='bone').reduce((n,a)=>n+a.count,0)} os.</p>}
  </div>;
  const post=job.postV2!.post;
  const act=(action:FieldToolServiceActionV1)=>call({op:'service',action,request:fieldToolServiceRequestV1(job)});
  return <div className={css.order} data-reinforcement={job.status}>
    <strong>Renfort en forge · {job.workDone}/{FIELD_TOOL_SERVICE_WORK_V1}</strong>
    <p>{fieldToolPostLabelV2(post)} · {job.materials.map(m=>m.count+' × '+m.label).join(' · ')}</p>
    {site==='wall'||!sameFieldToolPostV2(post,site)?<p>Retournez à ce poste pour poursuivre.</p>:
      job.status==='ready'?<button onClick={()=>act('tool-service-receive')}>Reprendre l’outil renforcé</button>:
      job.status==='paused'?<button onClick={()=>act('tool-service-resume')}>Reprendre la forge</button>:
      <div className={css.row}><button onClick={()=>act('tool-service-work')}>{['Ajuster les deux os','Sertir le renfort','Tremper le tranchant'][job.workDone]}</button>
        <button onClick={()=>act('tool-service-pause')}>Suspendre la forge</button></div>}
  </div>;
}
function Treatment({k,transfers,marks,call}:ToolDesk){
  const [picked,select]=useState('');
  if(!k)return null;
  const {jobs,specimens,archive}=k.harvest;
  const item=specimens.find(v=>v.id===picked)??specimens[0];
  const job=jobs.find(j=>j.specimenId===item?.id&&j.status!=='completed');
  const step=item&&CONSERVATION_STEPS_V112.find(s=>s.from===item.stage);
  function work(op:'start'|'work'|'pause'|'resume'){
    call({op,id:item.id,stage:item.stage,done:job?.unitsDone??-1});
  }
  return <section className={css.store} aria-label="Conservation">
    <strong>Conservation · {specimens.length} au dépôt</strong>
    {transfers.length?<><p>Confier une pièce brute la retire de l’atelier des trophées.</p>
      <div className={css.list}>{transfers.map(t=><button key={t.id} data-transfer={t.sample.partId}
        onClick={()=>{call({op:'transfer',id:t.id});select(t.sample.id);}}>Confier · {t.sample.label} · {t.sample.quality}/100</button>)}</div></>:
      !item&&<p>Après une chasse sur une exoplanète, rapportez un os ou une peau à bord. Laissez cette pièce brute pour la conserver ici.</p>}
    {item&&<div data-tool-item={item.stage}>
      <label className={css.choice}>Pièce
        <select value={item.id} onChange={e=>select(e.currentTarget.value)}>
          {specimens.map((v,i)=><option key={v.id} value={v.id}>{i+1} · {v.label} · {SPECIMEN_STAGE_LABELS_V112[v.stage]}</option>)}
        </select>
      </label>
      <span>{item.massKg.toLocaleString('fr')} kg · {item.volumeUnits} unités · Qualité {item.quality}/100</span>
      <div className={css.row}>
        {job?<><span>{step!.label} · {job.unitsDone}/{job.unitsRequired} · payé</span>
          {job.status==='paused'?<button onClick={()=>work('resume')}>Reprendre sans frais</button>:
            <><button data-tool-work onClick={()=>work('work')}>Faire le geste</button>
              <button onClick={()=>work('pause')}>Suspendre</button></>}</>:
          step?<button data-tool-start disabled={marks<step.cost} onClick={()=>work('start')}>{step.label} · {step.cost} marques · {step.units} gestes</button>:
            <button data-tool-archive onClick={()=>call({op:'archive',id:item.id})}>Ranger en réserve</button>}
      </div>
    </div>}
    {archive.length>0&&<details><summary>Réserve · {archive.reduce((n,a)=>n+a.count,0)} pièces</summary>
      <div className={css.list}>{archive.map(r=><span key={r.speciesId+'/'+r.partId}>{r.count} × {r.label} · {Math.round(r.qualityTotal/r.count)}/100</span>)}</div>
    </details>}
  </section>;
}
export function ToolPanel(props:ToolDesk){
  const {k,marks,notice,call}=props,h=k?.harvest,missing=edgeBlock(k);
  return <section className={css.tool} data-tool-edge={h?.toolCondition??'none'} aria-label="Outil de dépouille">
    <div className={css.head}><strong>Outil de dépouille{h?.reinforcedTool?' renforcé':''}</strong><b>{marks} marques</b></div>
    {notice&&<p className={css.note} role="status">{notice}</p>}
    {k&&h?<><div className={css.row}>
      <span>Tranchant {h.toolCondition}%</span><meter min={0} max={100} value={h.toolCondition} aria-label="Tranchant"/>
      <span>−{fieldToolWearPerUseV112(h.reinforcedTool)} par geste terminé</span>
      {!missing&&<button disabled={h.toolCondition===100} onClick={()=>call({op:'sharpen'})}>Affûter sans frais</button>}
    </div>
    {!missing&&<div className={css.row}>
      {HUNT_RITE_METHODS_V281.map(method=><button key={method} aria-pressed={k.method===method} onClick={()=>call({op:'method',method})}>
        {HUNT_RITE_METHOD_LABELS_V281[method]}</button>)}
    </div>}
    <div className={css.columns}><Treatment {...props}/><Forge {...props}/></div></>:
      <><p>Prélève peaux, os et autres pièces sur une proie digne. Outil permanent, sans emplacement d’arme.</p>
        <button data-tool-buy disabled={marks<fieldTool.clanMarkCost} onClick={()=>call({op:'buy'})}>Acquérir · {fieldTool.clanMarkCost} marques</button>
        {marks<fieldTool.clanMarkCost&&<p>Gagnez des marques en accomplissant des contrats ou en explorant les sentiers.</p>}</>}
    <small>Sur le terrain, P change de geste, Maj + P change de méthode. Maintenez E pour agir.</small>
  </section>;
}
