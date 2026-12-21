'use client';

import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {capacity,fieldDeposits,fieldKit,limits,names,nearbyStation,orders,reach,readyOrder,recipes,
  stationPoint,supplies,total,type Cargo,type FieldAction,type Material,type Order,type Receipt} from './fieldKit';
import {inverseGeo,type LatLon} from './planetGeodesy';
import type {PlanetFlight} from './planetFlight';
import {FieldArchives,FieldBaseControls} from './FieldBaseControls';
import {roomAt,stockLimit} from './fieldHabitat';
import css from './FieldKitPanel.module.css';

type Props={flight?:PlanetFlight|null;onClose:()=>void;onGo?:(p:LatLon)=>void};
const tabs={terrain:'Terrain',workshop:'Fabrication',sites:'Installations',orders:'Contrats',market:'Troc',archives:'Sauvegarde'};
type Tab=keyof typeof tabs;
const colour={iron:'#ffa863',quartz:'#73eafa',carbon:'#c9a0ff'};
const effect={beacon:'Un repère de navigation au sol.',post:'Atelier et dépôt de 24 unités à cette balise.',
  pack:'Capacité portée de 12 à 20 unités.',extractor:'3 unités par prélèvement à 4,5 m de portée.',cell:'Une recharge pour le saut hyperspatial.'};
const metres=(d:number)=>d>=1000?(d/1000).toLocaleString('fr',{maximumFractionDigits:1})+' km':
  d.toLocaleString('fr',{maximumFractionDigits:1})+' m';
const heading=(angle:number)=>String((Math.round(angle*180/Math.PI)%360+360)%360).padStart(3,'0')+'°';
const cost=(c:Cargo)=>supplies.filter(k=>c[k]>0).map(k=>c[k]+' '+names[k].toLowerCase()).join(' · ');
const turn=(angle:number)=>{
  const deg=Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI);
  return Math.abs(deg)<=10?'Droit devant':Math.abs(deg)+'° à '+(deg<0?'gauche':'droite');
};
const enough=(bag:Cargo,c:Cargo)=>supplies.every(k=>bag[k]>=c[k]);

function Mineral({kind}:{kind:Material}){
  return <svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true" fill="none" stroke={colour[kind]} strokeWidth="1.25">
    <path d="M3 22 8 10 17 4 25 8 29 21 18 28 8 26Z" fill={colour[kind]} fillOpacity=".13"/>
    <path d="m3 22 10-2 5 8 4-13 7 6M8 10l5 10 9-5-5-11-4 16m9-5 3-7"/>
  </svg>;
}

export function FieldKitPanel({flight,onClose,onGo}:Props){
  const kit=fieldKit();
  const state=useSyncExternalStore(kit.subscribe,kit.snapshot,kit.snapshot);
  const f=flight??undefined;
  const [page,setPage]=useState<Tab>(()=>f?.onFoot&&!nearbyStation(f,state)?.base?'terrain':f?'sites':'workshop');
  const [notice,setNotice]=useState<Receipt>();
  const [selected,select]=useState('');
  const back=useRef<HTMLButtonElement>(null);
  const content=useRef<HTMLDivElement>(null);
  useEffect(()=>{back.current?.focus();},[]);
  const foot=!!f?.onFoot&&!f.recall;
  const site=f&&foot?nearbyStation(f,state):undefined;
  const deposits=f&&foot&&page==='terrain'?fieldDeposits(f,state):[];
  const range=reach(state);
  const aligned=(p:typeof deposits[number])=>p.metres<=.85||Math.cos(p.heading-(f?.heading??0))>=.45;
  const target=deposits.find(p=>p.id===selected)??deposits.find(p=>p.metres<=range&&aligned(p))??deposits[0];
  const count=total(state.bag),max=capacity(state);
  const build=f&&foot&&page==='terrain'?stationPoint(f,state):undefined;
  const hangar=!f;
  const currentRoom=site&&f?roomAt(site,f):undefined;
  const accessible=!!site&&(!site.base||currentRoom===(site.base.rooms.includes('store')?'store':'hall'));
  const workshop=hangar||!!site?.outpost&&(!site.base||currentRoom==='hall');
  const run=(action:FieldAction)=>{
    const result=kit.run(f,action,state.revision);
    setNotice(result);
    if(result.ok)select('');
  };
  function change(tab:Tab){
    setPage(tab);setNotice(undefined);
    if(content.current){content.current.scrollTop=0;content.current.focus({preventScroll:true});}
  }
  const task=state.active&&orders[state.active];
  return <section className={css.shade} role="dialog" aria-modal="true" aria-label="Équipement" data-testid="field-kit"
    onKeyDown={e=>{
      if(e.key!=='Tab')return;
      const all=e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),summary,input[type=file]');
      const visible=Array.from(all).filter(el=>el.getClientRects().length);
      const first=visible[0],last=visible[visible.length-1];
      if(e.shiftKey&&e.target===first){e.preventDefault();last?.focus();}
      if(!e.shiftKey&&e.target===last){e.preventDefault();first?.focus();}
    }}>
    <div className={css.panel}>
      <header className={css.top}>
        <div><small>SPEE　/　{hangar?'HANGAR':foot?'SURFACE':'NAVETTE'}</small><h2>Équipement</h2></div>
        <button ref={back} onClick={onClose} data-testid="kit-close">Revenir <kbd>U</kbd></button>
      </header>
      <div className={css.stock} aria-label="Ressources">
        <div className={css.capacity}><small>Paquetage</small><strong>{count} / {max}</strong>
          <meter min={0} max={max} value={count} aria-label="Charge du paquetage"/></div>
        {supplies.map(k=><div key={k} className={css.item}><Mineral kind={k}/><span><small>{names[k]}</small>
          <strong data-field-item={k}>{state.bag[k]}</strong></span></div>)}
        <div><small>Minerai spatial</small><strong data-field-item="ore">{state.ore} / {limits.ore}</strong></div>
        <div><small>Cellules de saut</small><strong data-field-item="cells">{state.cells} / {limits.cells}</strong></div>
      </div>
      <nav className={css.tabs} aria-label="Sections de l’équipement">
        {(Object.keys(tabs) as Tab[]).filter(k=>k==='terrain'?f?.onFoot:k==='market'||k==='archives'?hangar:true).map(tab=>
          <button key={tab} data-kit-tab={tab} aria-pressed={page===tab} onClick={()=>change(tab)}>{tabs[tab]}</button>)}
      </nav>
      <div ref={content} className={css.content} tabIndex={-1}>
        {page==='terrain'&&f&&<>
          {!foot?<p>Termine le rappel du vaisseau pour reprendre les prélèvements.</p>:<>
            <div className={css.scan}>
              <svg viewBox="-112 -112 224 224" role="img" aria-label="Gisements proches, direction du regard vers le haut">
                <circle r="103" fill="#071f25" stroke="#387672"/>
                <path d="M0 0 -92 -46 A103 103 0 0 1 92 -46Z" fill="#14443f"/>
                {[34,68,101].map(r=><circle key={r} r={r} fill="none" stroke="#598580" strokeOpacity=".47" strokeDasharray="2 4"/>)}
                <path d="M0-102V102M-102 0H102" stroke="#558682" strokeOpacity=".55"/>
                {deposits.map(d=>{
                  const a=d.heading-f.heading,r=d.metres*3.1;
                  return <circle key={d.id} cx={Math.sin(a)*r} cy={-Math.cos(a)*r} r={target===d?5:3}
                    onClick={()=>select(d.id)} fill={colour[d.material]} stroke={target===d?'white':'none'} strokeWidth={2}/>;
                })}
                <path d="M0-7 5 5 0 3-5 5Z" fill="white"/>
              </svg>
              <div>
                <small>RAYON 32 M　/　CAP {heading(f.heading)}</small>
                <h3>{target?names[target.material]+' · '+metres(target.metres):'Aucun gisement à portée du masque'}</h3>
                <p>{target?turn(target.heading-f.heading)+' · Cap '+heading(target.heading):'Cherche un terrain sec hors des chaussées et des bâtiments.'}</p>
                <p>Face au filon, approche à {metres(range)} ou moins. Le masque allumé signale les cristaux par un anneau.</p>
                {!!target&&<button className={css.primary} data-testid="kit-collect"
                  disabled={target.metres>range||count>=max||!aligned(target)} onClick={()=>run({type:'collect',id:target.id})}>
                  {count>=max?'Paquetage plein':target.metres>range?'Approche de '+metres(target.metres-range):
                    !aligned(target)?'Tourne-toi vers le filon':'Prélever · +'+Math.min(max-count,state.extractor?3:2)+' '+names[target.material].toLowerCase()}</button>}
              </div>
            </div>
            <div className={css.choices}>
              {deposits.slice(0,6).map(d=><button key={d.id} aria-pressed={d===target} onClick={()=>select(d.id)}>
                <span style={{color:colour[d.material]}}>{names[d.material]}</span> {metres(d.metres)} · {heading(d.heading)}</button>)}
            </div>
            {site?<article className={css.row}><div><h3>{site.outpost?'Avant-poste':'Balise'} {site.id}</h3><p>Installation à portée.</p></div>
              <button onClick={()=>change(site.outpost?'sites':'workshop')}>{site.outpost?'Base et dépôt':'Construire'}</button></article>:
              <article className={css.row}><div><h3>Balise de repérage</h3>
                <p>{cost(recipes.beacon.cost)} · {build?'À 2,75 m, cap '+heading(inverseGeo(f,build).heading):'Cherche un sol plat et libre.'}</p></div>
                <button data-testid="kit-beacon" disabled={!build||!enough(state.bag,recipes.beacon.cost)} onClick={()=>run({type:'craft',recipe:'beacon'})}>Déployer</button>
              </article>}
          </>}
        </>}
        {page==='workshop'&&<>
          <p>{workshop?'Atelier disponible. Les matériaux sont pris dans ton paquetage.':site?.base?'Rejoins le vestibule pour accéder à l’atelier.':
            'Transforme une balise proche en avant-poste. Les autres plans se fabriquent au hangar ou à un avant-poste.'}</p>
          {(Object.keys(recipes) as (keyof typeof recipes)[]).filter(k=>k!=='beacon'&&(!hangar||k!=='post')).map(k=>{
            const recipe=recipes[k];
            const installed=(k==='pack'||k==='extractor')&&state[k];
            const access=k==='post'?site&&!site.outpost:workshop;
            const full=k==='cell'&&state.cells===limits.cells;
            return <article className={css.row} key={k}><div><h3>{recipe.name}</h3><p>{effect[k]}</p><small>{cost(recipe.cost)}</small></div>
              <button data-kit-recipe={k} disabled={installed||!access||full||!enough(state.bag,recipe.cost)} onClick={()=>run({type:'craft',recipe:k})}>
                {installed?'Installé':full?'Réserve pleine':k==='post'?'Construire':'Fabriquer'}</button>
            </article>;
          })}
          <details className={css.drop}><summary>Libérer une place dans le paquetage</summary>
            <p>Une unité abandonnée est perdue.</p>
            <div className={css.choices}>{supplies.map(item=><button key={item} disabled={!state.bag[item]} onClick={()=>run({type:'discard',item})}>Abandonner 1 {names[item].toLowerCase()}</button>)}</div>
          </details>
        </>}
        {page==='archives'&&hangar&&<FieldArchives state={state} notify={setNotice}/>}
        {page==='sites'&&<>
          <p>{state.sites.length} / {limits.sites} sites sur Terre. Déploie une balise à pied. À moins de 4 m, tu peux la transformer en avant-poste.</p>
          {site?.outpost&&f&&<FieldBaseControls key={site.id} site={site} state={state} flight={f} run={run}/>}
          {site?.base&&!accessible&&<p>Le dépôt est {site.base.rooms.includes('store')?'dans la réserve à l’est':'dans le vestibule'}.</p>}
          {site&&accessible&&<section className={css.store}>
            <h3>{site.outpost?'Dépôt '+site.id+' · '+total(site.stock)+' / '+stockLimit(site):'Balise '+site.id}</h3>
            {site.outpost?supplies.map(item=><div key={item} className={css.row}>
              <strong>{names[item]}　{site.stock[item]}</strong>
              <div className={css.choices}>
                <button disabled={!state.bag[item]||total(site.stock)>=stockLimit(site)} onClick={()=>run({type:'store',item})}>Déposer 1</button>
                <button disabled={!site.stock[item]||count===max} onClick={()=>run({type:'take',item})}>Reprendre 1</button>
              </div></div>):<button onClick={()=>change('workshop')}>Accéder au plan de construction</button>}
            {!site.base&&<details className={css.drop}><summary>Démonter ce site</summary>
              <p>Vide le dépôt. Le démontage récupère une seule unité de fer.</p>
              <button disabled={total(site.stock)>0||count>=max} onClick={()=>run({type:'recycle',id:site.id})}>Confirmer le démontage</button>
            </details>}
          </section>}
          {state.sites.map(p=>{
            const route=f&&inverseGeo(f,p);
            return <article className={css.row} key={p.id}><div>
              <h3>{p.base?'Base':p.outpost?'Avant-poste':'Balise'} {p.id}{p.outpost?' · '+total(p.stock)+' en dépôt':''}</h3>
              <small>{p.lat.toFixed(5)}°　{p.lon.toFixed(5)}°</small>
              {p.base&&<small>{p.base.rooms.length} modules · sas {p.base.open?'ouvert':'fermé'} · entrée au sud</small>}
              {route&&<p>{metres(route.metres)} · Cap {heading(route.heading)}</p>}</div>
              {f&&!f.onFoot&&onGo&&<button disabled={f.landing} onClick={()=>onGo({lat:p.lat,lon:p.lon})}>Viser le site</button>}
            </article>;
          })}
        </>}
        {page==='orders'&&<>
          <p>Un contrat à la fois. Accepte et dépose les preuves au hangar. Les matériaux demandés sont remis à la livraison.</p>
          {(Object.keys(orders) as Order[]).map(id=>{
            const job=orders[id],active=id===state.active,complete=state.completed.includes(id),ready=readyOrder(state,id);
            return <article key={id} className={css.row}><div>
              <h3>{job.name}</h3><p>{job.task}</p>
              <small>+{job.cells} cellule{job.cells>1?'s':''}　+{job.ore} minerais</small>
              {active&&<strong>{ready?'Livraison prête':'En cours'}</strong>}</div>
              {complete?<strong>Livré</strong>:active?<div className={css.choices}>
                {hangar&&<button onClick={()=>run({type:'cancel'})}>Annuler</button>}
                <button data-testid="kit-deliver" disabled={!hangar||!ready} onClick={()=>run({type:'deliver'})}>Livrer</button></div>:
                <button data-kit-order={id} disabled={!hangar||!!state.active} onClick={()=>run({type:'accept',order:id})}>Accepter</button>}
            </article>;
          })}
        </>}
        {page==='market'&&hangar&&<>
          <p>Le minerai spatial vient du minage ou du troc. Le comptoir reprend deux unités d’un matériau contre un minerai.</p>
          <article className={css.row}><div><h3>Cellule de saut</h3><small>3 minerais par cellule</small></div>
            <button data-testid="kit-refine" disabled={state.ore<3||state.cells>=limits.cells} onClick={()=>run({type:'refine'})}>Raffiner</button></article>
          {supplies.map(item=><article key={item} className={css.row}>
            <div><h3>{names[item]}</h3><small>Comptoir · {state.market[item]} en stock</small></div>
            <div className={css.choices}>
              <button disabled={state.bag[item]<2||state.ore>=limits.ore||state.market[item]>limits.market-2} onClick={()=>run({type:'sell',item})}>Céder 2 → 1 minerai</button>
              <button disabled={!state.market[item]||!state.ore||count===max} onClick={()=>run({type:'buy',item})}>1 minerai → recevoir 1</button>
            </div>
          </article>)}
        </>}
      </div>
      <footer className={css.note} role="status">
        <span className={notice&&!notice.ok?css.error:''}>{notice?.message??(task?'Contrat · '+task.name:'Aucun contrat actif · consulte le hangar.')}</span>
        {kit.warning&&<span className={css.error}>{kit.warning}</span>}
      </footer>
    </div>
  </section>;
}
