'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {MOBILITY_CATALOGUE as all,mobilityDefinition,mobilityStats,type MobilityDefinition} from '../systems/mobility/catalogue';
import {mobilityCourseLayout} from '../systems/mobility/course';
import {
  VEHICLE_LIVERY_COST_V20 as cost,VEHICLE_LIVERY_PRESETS_V20 as paints,VEHICLE_LIVERY_ZONES_V20 as zones,
  vehicleLiveryForV20,vehicleLiveryMatchesV20,type VehicleLiveryV20,
} from '../systems/mobility/vehicleLiveryV20';
import {vehicleImage} from './localMedia';
import {SLED} from './motorLedger';
import {M,approachLength} from './convoyPad';
import {deskName,type MotorDesk} from './convoy';
import {departures,fleet,exchanges,workOrders,rankOf,authorization,type Chassis,type Offer} from './forgeFleet';
import type {ChamberOrder} from './CivicSession';
import css from './GaragePanel.module.css';

type Ask=(a:ChamberOrder)=>void;
type Props={d:MotorDesk;ask:Ask};
type Section='depart'|'counter'|'hull'|'catalogue';
type Decide={d:MotorDesk;propose:(o:Offer)=>void};
const tabs=[['depart','Départs'],['counter','Échanges'],['hull','Atelier'],['catalogue','Catalogue']] as const;
const value=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:1});
const format=(s:string)=>s.replaceAll(' : ',' · ').replace(/ ; (\p{Ll})/gu,(_,p:string)=>'. '+p.toLocaleUpperCase('fr-FR'));
const price=(o:Offer)=>o.action&&o.action!=='cancel'&&'expectedCost'in o.action?o.action.expectedCost:0;
const route=(ask:Ask,outbound:boolean)=>ask({do:'garage',request:{order:'route',outbound}});
export function RoadButton({ask,waiting}:{ask:Ask;waiting?:true}){
  return <button data-motor-guide={waiting?'departure':'forge'} onClick={()=>route(ask,!!waiting)}>
    {waiting?'Rejoindre le dépôt':'Retour aux Forges'}</button>;
}
/** A single plate is live. Switching a selection cancels both a file://
 * fragment request and an ordinary network read. */
function Plate({data}:{data:MobilityDefinition}){
  const image=useRef<HTMLImageElement>(null);
  const [unavailable,fail]=useState(false);
  useEffect(()=>{
    const file=data.previewPath,node=image.current;if(!file||!node)return;
    const abort=new AbortController();
    let url:string|undefined;
    void vehicleImage(file,abort.signal).then(blob=>{
      if(abort.signal.aborted)return;
      url=URL.createObjectURL(blob);node.src=url;
    }).catch(()=>{if(!abort.signal.aborted)fail(true);});
    return ()=>{abort.abort();node.removeAttribute('src');if(url)URL.revokeObjectURL(url);};
  },[data]);
  if(!data.previewPath||unavailable)return <p className={css.sketch}>{format(data.silhouette)}</p>;
  // eslint-disable-next-line @next/next/no-img-element -- on-demand local blob, including a file:// build
  return <img ref={image} alt={data.name} decoding="async" onError={()=>fail(true)}/>;
}
function Model({id,slot}:{id:string;slot?:Chassis}){
  const data=mobilityDefinition(id)!,h=slot?.record,stats=mobilityStats(data.id,h?.upgrades,h?.condition);
  return <div className={css.model}>
    <Plate key={data.id} data={data}/>
    <div>
      <small>N° {String(data.index).padStart(2,'0')}　/　{data.family}</small>
      <h3>{data.name}</h3>
      <p>{data.dimensions}</p><p>{data.crew} · {rankOf(data)}</p>
      {data.trialEnabled&&<p>{value(stats.speed*M*3.6)} km/h · {value(stats.capacity)} kg</p>}
      {h&&<p className={css.health}>Coque {value(h.condition)} % · Énergie {value(h.energy)} % · {value(h.distance*M)} m</p>}
    </div>
  </div>;
}
function Command({d,o,propose}:{o:Offer}&Decide){
  const amount=price(o),reason=d.actor.exile?'Exil en cours.':o.reason??(amount>d.marks?'Il manque '+(amount-d.marks)+' marques.':undefined);
  return <div className={css.offer}>
    <div><h4>{o.name}</h4><p>{o.hint}</p>{reason&&<small>{reason}</small>}</div>
    {!!o.action&&<button data-deal={typeof o.action==='string'?o.action:o.action.type}
      data-module={typeof o.action==='object'&&'module'in o.action?o.action.module:undefined}
      aria-label={o.name+(amount?' · '+amount+' marques':'')} disabled={!!reason}
      onClick={()=>propose(o)}>{amount?amount+' marques':o.action==='cancel'?'Annuler':o.action.type==='start'?'Réserver':'Choisir'}</button>}
  </div>;
}
function DepartureList({d,propose}:Decide){
  const [index,select]=useState('lesson');
  const list=departures(d),picked=list.find(item=>item.id===index)??list[0],slot=fleet(d.ledger).find(v=>v.chassisIdV21===index||
    !v.chassisIdV21&&v.record.id===picked.model&&picked.id!=='lesson'&&picked.id!=='trophy-convoy'&&!index.startsWith('chassis-'));
  const detail=useRef<HTMLElement>(null);
  const {cargo}=mobilityCourseLayout(picked.route);
  return <div className={css.split}>
    <div className={css.shelf} aria-label="Sorties proposées">
      {list.map(row=><button key={row.id} data-motor-job={row.id} aria-pressed={row===picked}
        onClick={()=>{select(row.id);detail.current?.scrollTo(0,0);}}>
        <small>{row.tag}</small><b>{row.name}</b>
        <span>{row.offer.reason?'Conditions à remplir':deskName(row.model)}</span></button>)}
    </div>
    <article ref={detail} className={css.page}>
      <Model id={picked.model} slot={slot}/>
      <h3>{picked.name}</h3>
      <Command d={d} o={picked.offer} propose={propose}/>
      <div className={css.steps}>
        <span>01　Balises</span><span>02　Charge · {cargo.kg} kg</span><span>03　Retour</span>
      </div>
      <p>Le dépôt se rejoint à pied par le gué. Suis les lacets depuis les Forges sur {Math.round(approachLength)} m.</p>
      <p>Conserve au moins 50 % de coque. Laisse la priorité aux deux convois de la voie haute et évite les obstacles centraux.</p>
    </article>
  </div>;
}
function Waiting({d,ask,propose}:Props&Decide){
  const a=d.ledger!.active!;
  const slot=!a.loaned?fleet(d.ledger).find(t=>t.record.id===a.modelId&&t.chassisIdV21===a.chassisIdV21):undefined;
  return <article className={css.page} data-reserved={a.modelId}>
    <Model id={a.modelId} slot={slot}/>
    <h3>{mobilityCourseLayout(a.route).name} · Départ {a.id}</h3>
    <p>La machine t’attend au dépôt. Sors par la porte des Forges puis suis les flèches jusqu’au gué et à la rampe sud. Le plan conserve la destination.</p>
    <div className={css.row}>
      <RoadButton ask={ask} waiting/>
      <button onClick={()=>ask({do:'garage',request:{order:'back'}})}>Revoir le maître des Forges</button>
    </div>
    <Command d={d} propose={propose} o={{name:'Libérer la machine',hint:'Renonce à ce départ avant de modifier le châssis.',action:'cancel'}}/>
  </article>;
}
const zoneNames={body:'Coque',trim:'Liseré',signal:'Feux'};
const original={body:'#524942',trim:'#bc845e',signal:'#74eabe'};
function Paint({d,slot,propose}:{slot:Chassis}&Decide){
  const start=vehicleLiveryForV20(slot.record),[paint,choose]=useState<VehicleLiveryV20>(start);
  const px=(a:VehicleLiveryV20)=><span className={css.chip} aria-hidden>{zones.map(k=>
    <i key={k} style={{background:a[k]??original[k]}}/>)}</span>;
  return <div className={css.paint}>
    <h3>Livrée du châssis</h3>
    <div className={css.row}>{paints.map(p=><button key={p.id} data-paint={p.id} aria-pressed={vehicleLiveryMatchesV20(paint,p.paint)}
      onClick={()=>choose(p.paint)}>{px(p.paint)} {p.label}</button>)}</div>
    <div className={css.row}>{zones.map(zone=><label key={zone}>{zoneNames[zone]}
      <input type="color" data-pigment={zone} value={paint[zone]??original[zone]}
        onChange={e=>choose({...paint,[zone]:e.target.value})}/></label>)}</div>
    <Command d={d} propose={propose} o={{name:'Appliquer les pigments',hint:'La livrée reste attachée à ce châssis.',
      reason:authorization(d)??(vehicleLiveryMatchesV20(start,paint)?'Livrée actuelle.':undefined),
      action:{type:'paint',modelId:slot.record.id,expectedCost:cost,paint,chassisIdV21:slot.chassisIdV21}}}/>
  </div>;
}
function Hangar({d,propose}:Decide){
  const hulls=fleet(d.ledger),[id,set]=useState('');
  const key=(t:Chassis)=>t.chassisIdV21??t.record.id;
  const slot=hulls.find(t=>key(t)===id)??hulls[0];
  const content=useRef<HTMLElement>(null);
  if(!slot)return <article className={css.page}><h3>Aucun châssis personnel</h3>
    <p>Termine l’initiation au rang Blooded, puis reviens au comptoir pour recevoir ton Grav-Sled.</p></article>;
  return <div className={css.split}>
    <div className={css.shelf}>{hulls.map(t=><button key={key(t)} data-chassis={key(t)}
      aria-pressed={key(t)===key(slot)} onClick={()=>{set(key(t));content.current?.scrollTo(0,0);}}>
      <small>{t.name}</small><b>{deskName(t.record.id)}</b>
      <span>{value(t.record.condition)} % · {value(t.record.energy)} %</span>
    </button>)}</div>
    <article className={css.page} ref={content} key={key(slot)}>
      <Model id={slot.record.id} slot={slot}/>
      {workOrders(d.ledger!,slot).map(o=>
        <Command key={o.name} d={d} o={{...o,reason:o.reason??(d.ledger?.recoveryDebt?'Règle le remorquage.':undefined)}} propose={propose}/>)}
      <Paint d={d} slot={slot} propose={propose}/>
    </article>
  </div>;
}

const scores={speed:'Vitesse',acceleration:'Accélération',handling:'Maniabilité',armor:'Blindage',
  offense:'Attaque',traversal:'Terrain',stealth:'Discrétion',cargo:'Charge'};
function Catalogue(){
  const [picked,pick]=useState(SLED),[group,filter]=useState('all');
  const list=all.filter(m=>group==='all'||group===m.kind||group==='trial'&&m.trialEnabled);
  const model=list.find(m=>m.id===picked)??list[0],detail=useRef<HTMLElement>(null);
  return <div className={css.split}>
    <div className={css.index}>
      <select aria-label="Famille de mobilité" value={group} onChange={e=>{filter(e.target.value);detail.current?.scrollTo(0,0);}}>
        <option value="all">{all.length} fiches</option>
        <option value="machine">Machines</option><option value="mount">Montures</option><option value="trial">Modèles de la piste</option>
      </select>
      <div className={css.shelf}>
        {list.map(m=><button key={m.id} data-model={m.id} aria-pressed={model.id===m.id}
          onClick={()=>{pick(m.id);detail.current?.scrollTo(0,0);}}>
          <small>{String(m.index).padStart(2,'0')} · {m.family}</small><b>{m.name}</b></button>)}
      </div>
    </div>
    <article ref={detail} className={css.page} data-plate={model.id}>
      <Model id={model.id}/>
      <h3>{model.trialEnabled?'Sur la piste · Conditions de départ':model.id==='hunter_speeder'?'Chaussée des Racines':'Fiche de reconnaissance'}</h3>
      <p>{format(model.role)}</p>
      <div className={css.stats}>{(Object.keys(scores) as (keyof typeof scores)[]).map(k=>
        <span key={k}>{scores[k]} <b>{model.stats[k]}/10</b></span>)}</div>
      <p>{format(model.acquisition)}</p>
      <h4>Aptitudes</h4><p>{model.abilities.map(format).join(' · ')}</p>
      <h4>Terrains</h4><p>{model.biomes.map(format).join(' · ')}</p>
      <h4>Limites</h4><p>{model.weaknesses.map(format).join(' · ')}</p>
    </article>
  </div>;
}
function Confirm({o,d,ask,cancel}:{o:Offer;cancel:()=>void}&Props){
  const n=price(o),action=o.action!;
  return <article className={css.page+' '+css.review} data-confirm-motor>
    <small>Registre des Forges</small>
    <h3>{o.name}</h3><p>{o.hint}</p>
    {!!n&&<div className={css.sum}><span>{d.marks} marques</span><b>− {n}</b><span>Solde · {d.marks-n}</span></div>}
    <div className={css.row}>
      <button onClick={cancel} data-civic-close>Revenir</button>
      <button data-motor-yes onClick={()=>{cancel();ask({do:'garage',request:{order:'choose',revision:d.revision,action}});}}>
        Confirmer{n?' · '+n+' marques':''}
      </button>
    </div>
  </article>;
}
export function GaragePanel({d,ask}:Props){
  const [tab,go]=useState<Section>('depart'),[pending,propose]=useState<Offer>();
  const l=d.ledger,r=l?.lastReport;
  const ops={d,propose},back=()=>ask({do:'garage',request:{order:'back'}});
  const reserved=!!l?.active;
  let content:ReactNode;
  if(pending)content=<Confirm d={d} o={pending} ask={ask} cancel={()=>propose(undefined)}/>;
  else if(tab==='catalogue')content=<Catalogue/>;
  else if(reserved)content=<Waiting {...ops} ask={ask}/>;
  else if(tab==='depart')content=<DepartureList {...ops}/>;
  else if(tab==='hull')content=<Hangar {...ops}/>;
  else content=<article className={css.page}>
    {r&&<p data-report={r.result}>Dernier retour　/　{deskName(r.modelId)} · {value(r.distance*M)} m · {r.impacts} choc{r.impacts>1?'s':''} · {
      r.result==='passed'?'Épreuve réussie':r.result==='recovered'?'Remorqué':'Remisé'}</p>}
    {exchanges(d).map(o=><Command key={o.name} {...ops} o={o}/>)}
  </article>;
  return <section className={css.desk} data-garage={tab} role="dialog" aria-modal aria-label="Hangar des Forges">
    <header>
      <div><small>FORGES PROFONDES　/　{d.actor.hunterName}</small><h2>Hangar des convois</h2></div>
      <div className={css.balance}><b>{d.marks}</b> marques<small>{l?.circulationPermit?'Marque de pilote gravée':'Initiation requise'}</small></div>
      <button data-civic-close onClick={()=>pending?propose(undefined):back()}>Retour</button>
    </header>
    {!pending&&<nav aria-label="Comptoir des Forges">{tabs.map(([id,label])=>
      <button key={id} aria-pressed={tab===id} data-garage-tab={id} disabled={reserved&&(id==='counter'||id==='hull')}
        onClick={()=>go(id)}>{label}</button>)}</nav>}
    {d.note&&!pending&&<div role="status" className={css.note} data-ok={d.note.ok}>{d.note.message}</div>}
    {content}
  </section>;
}
