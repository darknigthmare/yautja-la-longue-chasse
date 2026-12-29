'use client';
import {useState,useRef} from 'react';
import {contractRegionNameV68,type ContractActionV68} from '../systems/homeworldContractsV68';
import {towns,byRegion} from './regionalLand';
import {byDoor} from './civicDoors';
import {fieldTitle} from './regionalTravels';
import type {ChamberOrder} from './CivicSession';
import type {CommissionList} from './civicContracts';
import css from './CommissionPanel.module.css';

type Ask=(a:ChamberOrder)=>void;
type Request=CommissionList['rows'][number];
type Tab='here'|'all'|'work'|'chain'|'past';
const stateOf=(a:Request)=>a.status==='completed'?'Remis':a.active?.ready?'À remettre':a.active?
  a.active.completedStages+'/'+a.active.totalStages+(a.active.totalStages===1?' retour':' retours'):a.status==='abandoned'?'À reprendre':
  a.missing.length?'Verrouillé':a.present?'À signer':'Disponible';
const sortKey=(r:Request)=>r.active?.ready?0:r.linked?1:r.active?2:r.status==='completed'?6:r.missing.length?5:r.status==='abandoned'?4:3;
const visible=(r:Request,k:Tab)=>k==='here'?r.present:k==='all'?true:
  k==='work'?!!r.active:k==='chain'?!!r.d.chain:r.status==='completed';
/** Plan in metres, north up. The bright lines are the actual approach
 * roads, never an invented path cutting across gorges or walls. */
function Circuit({row}:{row:Request}){
  const origin=byDoor.get(row.d.buildingId)!;
  const target=row.d.objectives.map(o=>byRegion.get(o.regionId)!);
  const corners=[origin,...target.map(t=>t.hub),origin];
  const distance=corners.slice(1).reduce((a,c,i)=>a+Math.hypot(c.x-corners[i].x,c.z-corners[i].z),0);
  return <figure className={css.trip}>
    <svg viewBox="-1720 -809 3440 2610" role="img" aria-label="Cité et routes vers les villages concernés, nord en haut">
      <g fill="none" stroke="#427670" strokeWidth="10">
        {[460,920,1380].map(r=><circle key={r} cx="-18" cy="387" r={r}/>)}
        <path d="M-1630 387H1630 M-18-745V1770" strokeDasharray="23 36"/>
      </g>
      <circle r="381" fill="#204546" stroke="#83b5ac" strokeWidth="14"/>
      <circle cx={origin.x} cy={origin.z} r="61" fill="#9dffda"/>
      {towns.map(t=>{
        const i=target.indexOf(t),ink=i>=0?'#ffcd81':'#59817f';
        return <g key={t.id}>
          <polyline fill="none" stroke={ink} strokeWidth={i>=0?33:15}
            points={t.route.map(n=>n.at.x+','+n.at.z).join(' ')}/>
          <circle cx={t.hub.x} cy={t.hub.z} r={i>=0?178:58} fill={ink}/>
          {i>=0&&<text x={t.hub.x} y={t.hub.z+85} fontSize="255" fill="#201806" fontWeight="bold" textAnchor="middle">{i+1}</text>}
        </g>;
      })}
      <path d="M1490 -280v-370l-86 135m86-135 86 135 M-1440 1500v90m0-45h500m0-45v90" strokeWidth="25" stroke="#d6ede5" fill="none"/>
      <text x="-1440" y="1760" fontSize="180" fill="#d6ede5">500 m</text>
    </svg>
    <figcaption><small>Trajet aller-retour</small><strong>{(distance/1000).toFixed(2).replace('.',',')} km</strong>
      <small>À vol d’oiseau entre le commanditaire et {target.length===1?'la place du village.':'les places des villages, dans l’ordre indiqué.'}</small></figcaption>
  </figure>;
}
export function ContractButton({ask}:{ask:Ask}){
  return <button data-contracts onClick={()=>ask({do:'contracts',request:{order:'open'}})}>Contrats</button>;
}
export function CommissionPanel({page,ask}:{page:CommissionList;ask:Ask}){
  const [tab,go]=useState<Tab>(page.speaker?'here':page.active?'work':'all');
  const [picked,pick]=useState<string>();
  const [pause,confirm]=useState<string>();
  const panel=useRef<HTMLDivElement>(null),list=useRef<HTMLDivElement>(null);
  const tabs:[Tab,string][]=[['all','Tous'],['work','En cours'],['chain','Récits'],['past','Remis']];
  if(page.speaker)tabs.unshift(['here','Ici']);
  const rows=page.rows.filter(r=>visible(r,tab)).sort((a,b)=>sortKey(a)-sortKey(b));
  const row=page.note?.id===picked&&page.rows.find(r=>r.d.id===picked)||rows.find(r=>r.d.id===picked)||rows[0];
  const choose=(id?:string)=>{
    confirm(undefined);pick(id);
    if(panel.current)panel.current.scrollTop=0;
  };
  const sign=(kind:ContractActionV68['kind'])=>{
    choose(row.d.id);
    ask({do:'contracts',request:{order:'sign',revision:page.revision,action:{contractId:row.d.id,kind}}});
  };
  const pin=(id:string)=>ask({do:'contracts',request:{order:'pin',revision:page.revision,id}});
  const d=row?.d,a=row?.active;
  const note=page.note?.id===d?.id&&page.note?.message;
  const chain=page.chains.find(c=>c.id===d?.chain?.id);
  return <section className={css.ledger} data-commissions={tab} role="dialog" aria-modal aria-label="Contrats des clans">
    <header>
      <div><small>MONDE NATAL　/　{page.completed} sur {page.rows.length} remis</small><h2>Contrats des clans</h2></div>
      <div className={css.balance} aria-label="Solde des marques de clan"><b>{page.total}</b> marques<small>Contrats · +{page.earned}</small></div>
      <button data-civic-close onClick={()=>ask({do:'contracts',request:{order:'back'}})}>Retour</button>
    </header>
    <div className={css.tabs}>{tabs.map(([k,label])=>{
      const size=page.rows.filter(r=>visible(r,k)).length;
      return <button key={k} data-contract-tab={k} aria-pressed={tab===k}
        onClick={()=>{go(k);choose();if(list.current)list.current.scrollTop=0;}}>
        {label} <small>{size}</small></button>;
    })}</div>
    {!row?<p className={css.empty}>{tab==='past'?'Aucune remise consignée.':'Aucun contrat dans cette rubrique.'}</p>:
    <div className={css.main}>
      <div className={css.jobs} ref={list} role="group" aria-label="Choisir un contrat">
        {rows.map(r=><button key={r.d.id} data-offer={r.d.id} aria-pressed={r===row} onClick={()=>choose(r.d.id)}>
          <span>{r.linked?'◆ ':''}{r.d.title}</span><b>+{r.d.rewardMarks}</b>
          <small>{r.d.chain?.title??contractRegionNameV68(r.d.objectives[0].regionId)}</small>
          <small data-ready={r.active?.ready||undefined}>{stateOf(r)}</small>
        </button>)}
      </div>
      <article className={css.detail} data-job={d.id}>
        <div className={css.story} ref={panel}>
          <div className={css.head}><small>{d.giverName} · {row.place}</small><b>{d.rewardMarks} marques</b></div>
          <h3>{d.title}</h3>
          {note&&<p className={css.note} role="status">{note}</p>}
          {d.chain&&<div className={css.chain}><b>{d.chain.title}　/　{d.chain.chapter} sur {d.chain.total}</b><p>{d.chain.relation}</p>
            <div aria-label={chain?.completed+' chapitres terminés'}>{Array.from({length:d.chain.total},(_,i)=>
              <i key={i} data-done={i<(chain?.completed??0)||undefined} data-now={i+1===d.chain?.chapter||undefined}/>)}</div></div>}
          <p>{row.brief}</p>
          <p className={css.law}>{row.law}</p>
          <ol className={css.legs} aria-label="Étapes du contrat">{d.objectives.map((v,i)=>{
            const step=row.status==='completed'?'confirmed':a?.route[i]?.status;
            const label=step==='report'?'Retour au guide':step==='confirmed'?'Confirmé':step==='later'?'Après le retour':'Terrain';
            return <li key={i} data-progress={step}><b>{i+1}</b><span>{contractRegionNameV68(v.regionId)}
              <small>{fieldTitle[v.action]}</small></span><small>{label}</small></li>;
          })}</ol>
          {row.missing.map(m=><div key={m.id} className={css.prior}>
            <p>Remets d’abord « {m.title} » à {m.giverName}.</p>
            <button data-prerequisite={m.id} onClick={()=>pin(m.id)}>Guider vers ce contrat</button>
          </div>)}
          <p>{row.hint&&row.brief.includes(row.hint)?'Accomplis le relevé et reviens au pisteur de ce village.':
            row.hint??(row.status==='completed'?d.completionText??'Le commanditaire a reçu le rapport.':
            'Après la signature, pars avec un carnet vierge et fais confirmer chaque étape au pisteur du village.')}</p>
          <Circuit row={row}/>
          {!row.present&&<small>Signature et remise en personne · {row.district}, {row.place}.</small>}
        </div>
        {row.status!=='completed'&&<div className={css.actions}>
          {pause===d.id?<><span>La reprise exigera une nouvelle sortie.</span>
            <button onClick={()=>confirm(undefined)}>Garder</button>
            <button data-contract-do="abandon" onClick={()=>sign('abandon')}>Confirmer l’abandon</button></>:
          <>
            {row.present&&a&&!a.ready&&<button data-contract-do="pause" onClick={()=>confirm(d.id)}>Mettre de côté</button>}
            {row.present&&!row.missing.length&&(!a||a.ready)?
              <button data-contract-do={a?'deliver':row.status==='abandoned'?'resume':'accept'} className={css.go}
                onClick={()=>sign(a?'deliver':row.status==='abandoned'?'resume':'accept')}>
                {a?'Remettre le rapport':row.status==='abandoned'?'Reprendre':'Accepter et suivre'}</button>:
              <button data-contract-do="pin" className={css.go} onClick={()=>pin(d.id)}>
                {a&&!a.ready?'Suivre cette étape':'Rejoindre le commanditaire'}</button>}
          </>}
        </div>}
      </article>
    </div>}
  </section>;
}
