'use client';
import {memo,useEffect,useRef,useState,type ReactNode} from 'react';
import {GaragePanel,RoadButton} from './GaragePanel';
import {CommissionPanel,ContractButton} from './CommissionPanel';
import {hasOffers} from './civicContracts';
import {RegionalPanel} from './RegionalPanel';
import {HOME} from './exoHome';
import {METRE} from './civicDoors';
import {roomLayout} from './civicFixtures';
import {decisions,civicServices,type Audience} from './civicInquiry';
import type {Witness} from './civicWalk';
import type {ChamberInfo,Atlas,ChamberOrder} from './CivicSession';
import type {CupOrder} from './civicHospitality';
import css from './CivicPanel.module.css';

type Ask=(a:ChamberOrder)=>void;
const m=(n:number)=>n<10?n.toLocaleString('fr-FR',{maximumFractionDigits:1})+' m':Math.round(n)+' m';
const CityPlan=memo(function CityPlan(){
  return <g aria-hidden="true">
    <g fill="none" stroke="#90c2b9" opacity=".19">
      {[100,200,300,400,500,600].map(r=><circle key={r} r={r}/>)}
      <path d="M-630 0H630 M0-410V410" strokeDasharray="9 6"/>
    </g>
    {HOME.works.map((q,i)=>{
      if(!q.at||!['block','hall','ziggurat','berth'].includes(q.kind))return null;
      const [x,z]=q.at,w=q.w??(q.r??3)*2,h=q.d??(q.r??3)*2;
      return <rect key={i} x={x-w/2} y={z-h/2} width={w} height={h} fill={q.kind==='block'?'#345051':'#647068'}
        transform={q.turn?'rotate('+q.turn+' '+x+' '+z+')':undefined}/>;
    })}
    <path d="M-568 385v-14m0 7h100m0-7v14 M566-341v-58l-13 22m13-22 13 22" fill="none" stroke="#c6e7dc" strokeWidth="3"/>
    <g fill="#c6e7dc" fontSize="25"><text x="-554" y="365">100 m</text><text x="557" y="-308">N</text></g>
  </g>;
});
function Guide({map,ask,reserve}:{map:Atlas;ask:Ask;reserve:ChamberInfo['reserve']}){
  const {report,streets,at}=map;
  const [picked,pick]=useState(map.way??report.lead?.door??streets[0].id);
  const [filter,show]=useState<'all'|'public'|'home'|'story'>('all');
  const current=streets.find(d=>d.id===picked)??streets[0];
  const mark=(id:string)=>ask({do:'way',id});
  const visible=(d:typeof current)=>filter==='home'?d.domestic:filter==='public'?!d.domestic:true;
  const story=filter==='story',list=useRef<HTMLDivElement>(null);
  const select=(id:string)=>{
    pick(id);
    const el=list.current?.querySelector<HTMLElement>('[data-street="'+id+'"]');
    if(el&&list.current)list.current.scrollTop=el.offsetTop-list.current.clientHeight/2+el.clientHeight/2;
  };
  return <section className={css.map} data-civic-map aria-label="Plan de la cité" role="dialog" aria-modal="true">
    <header>
      <div><small>MONDE NATAL　/　{map.visited} sur {streets.length} lieux explorés</small><h2>La première cité</h2></div>
      <button onClick={()=>ask({do:'close'})} data-civic-close>Retour <kbd>Échap</kbd></button>
    </header>
    <div className={css.selector}>
      {([['all','Toutes les portes'],['public','Édifices'],['home','Foyers'],['story','Dossier']] as const).map(([id,t])=>
        <button key={id} onClick={()=>{show(id);if(list.current)list.current.scrollTop=0;}}
          aria-pressed={filter===id} data-civic-filter={id}>{t}</button>)}
      <ContractButton ask={ask}/>
      {reserve&&<RoadButton ask={ask} waiting={reserve.waiting}/>}
      <button data-regions onClick={()=>ask({do:'region',request:{order:'open'}})}>Régions</button>
    </div>
    <div className={css.split}>
      <div className={css.column}>
        <div className={css.chart}>
          <svg viewBox="-624 -421 1248 856" aria-label="Entrées de la cité vues du dessus">
            <CityPlan/>
            <line x1={at.x} y1={at.z} x2={current.x} y2={current.z} stroke="#ffc172" strokeWidth="4" strokeDasharray="10 10"/>
            {streets.filter(visible).map(d=>
              <g key={d.id} transform={'translate('+d.x+' '+d.z+')'} onClick={()=>select(d.id)} className={css.pin}>
                <title>{d.name} · {m(d.distance)}</title>
                <circle r="19" fill="transparent"/>
                <rect x="-9" y="-9" width="18" height="18" transform={d.domestic?'rotate(45)':undefined}
                  stroke="#091e23" strokeWidth="3" fill={d.id===report.lead?.door?'#ff8b38':d.seen?'#6ca8a3':'#dfedda'}/>
                {(d.id===current.id||map.way===d.id)&&<circle r="18" fill="none" stroke={d.id===current.id?'#ffd18d':'#7cffde'} strokeWidth="5"/>}
              </g>)}
            <path transform={'translate('+at.x+' '+at.z+') rotate('+map.heading*180/Math.PI+')'}
              d="M0 -23 L16 18 0 11 -16 18 Z" fill="#6affd4" stroke="#001615" strokeWidth="3" pointerEvents="none"/>
          </svg>
        </div>
        <div className={css.detail}>
          <div><small>{current.district} · {m(current.distance)} à vol d’oiseau</small><strong>{current.name}</strong>
            <p>{current.people.join(' · ')||current.room.zones?.slice(0,2).map(z=>z.label).join(' · ')}</p>
          </div>
          <button data-civic-mark={current.id} onClick={()=>mark(map.way===current.id?'':current.id)}>
            {map.way===current.id?'Retirer le repère':'Marquer la porte'}</button>
        </div>
      </div>
      <div className={css.list} ref={list} data-civic-list>
        {report.lead?<div className={css.case}>
          <small>La Couronne de Cendres · {report.lead.i+1} / 5</small>
          <p>{report.lead.label}</p>
          <button data-civic-lead={report.lead.door} onClick={()=>mark(report.lead!.door)}>Suivre la piste</button>
        </div>:<div className={css.case}><small>Audience du Roi</small><p>{report.verdict}</p></div>}
        {story?<div className={css.facts}>
          <h3>Preuves · {report.evidence.length}/3</h3>
          {!report.evidence.length&&<p>La prise rapportée par le dernier convoi porte une marque inhabituelle. Commence par les quais.</p>}
          {report.evidence.map(v=><div key={v.id}><b>{v.label}</b><p>{v.description}</p></div>)}
          {report.choice&&<p>Décision retenue · {report.choice}</p>}
          <h3>Récits du C’ntlip · {map.hospitality.memories.length} / 4</h3>
          <p>Retrouve les hôtes à la maison des clans, au marché, à la Fosse et à la cour. Repos aux tables · {map.hospitality.hours} h</p>
          {map.hospitality.memories.map(t=><div key={t.id} data-memory={t.id}><b>{t.title}</b><p>{t.text}</p></div>)}
          <h3>Relations · {map.known} rencontres</h3>
          {report.factions.map(v=><div className={css.line} key={v.name}><span>{v.name}</span><b>{v.points>0?'+':''}{v.points}</b></div>)}
        </div>:streets.filter(visible).map(d=>
          <button key={d.id} data-street={d.id} aria-pressed={current.id===d.id} onClick={()=>pick(d.id)}>
            <span><small>{d.seen?'✓ ':''}{d.district}</small>{d.name}</span><b>{m(d.distance)}</b>
          </button>)}
      </div>
    </div>
  </section>;
}
function Meal({meal,ask}:{meal:NonNullable<ChamberInfo['meal']>;ask:Ask}){
  const {site,revision,elapsed,strength,stock,friend,memory}=meal;
  const serving=elapsed!==undefined;
  const order=(order:CupOrder)=>ask({do:'cup',request:{site,revision,order}});
  const body=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(body.current)body.current.scrollTop=0;},[meal.notes]);
  return <section className={css.talk} role="dialog" aria-modal="true" aria-label="Le C’ntlip" data-civic-meal={site}>
    <header>
      <div><small>{meal.name}</small><h2>{meal.who}</h2></div>
      <button onClick={()=>ask({do:'close'})} data-civic-close>{serving?'Interrompre':'Se lever'} <kbd>Échap</kbd></button>
    </header>
    <div className={css.text} ref={body}>
      {meal.invited&&<div className={css.cups}>
        <span>Réserve <b>{stock} / 4</b></span>
        <span>Chaleur <b>{strength} / 3</b></span>
      </div>}
      {!meal.safe?<p>La cour t’accueillera après l’audience. Consulte le dossier de la Couronne de Cendres sur le plan de la cité.</p>:
      serving?<>
        <progress value={elapsed} max={3000} aria-label="Préparation de la coupe"/>
        <p>La coupe est servie. Même si tu interromps le geste, cette portion reste consommée.</p>
      </>:<>
        <p role="status">{meal.notes}</p>
        {!meal.invited?<>
          <button data-cup="listen" onClick={()=>order('listen')}>Écouter l’histoire du C’ntlip</button>
          <button className={css.do} data-cup="invite" onClick={()=>order('invite')}>Accepter l’invitation</button>
        </>:<>
          {friend&&<small>✓ {memory} · récit conservé au dossier</small>}
          {!memory&&<small>Le porte-parole confie son récit aux chasseurs de rang Élite.</small>}
          {stock===0?<p>Cette table a donné ses quatre portions.</p>:
            strength===3?<p>Une autre coupe te fera perdre deux heures et le souvenir de la conversation.</p>:
            !friend&&memory&&<button className={css.do} data-cup="story" onClick={()=>order('story')}>Partager la coupe · {memory}</button>}
          {stock>0&&<button data-cup="taste" onClick={()=>order('taste')}>{strength===3?'Prendre la quatrième coupe · 2 h':'Prendre une coupe seule'}</button>}
        </>}
        {strength>0&&<button data-cup="rest" onClick={()=>order('rest')}>Se reposer ici · 2 h</button>}
      </>}
    </div>
  </section>;
}
function Talk({speech,ask}:{speech:Audience;ask:Ask}){
  const [picked,pick]=useState<Witness>();
  const option=decisions.find(c=>c.id===picked);
  return <section className={css.talk} role="dialog" aria-modal="true" aria-label={speech.who} data-civic-talk={speech.point}>
    <header>
      <div><small>{speech.role}</small><h2>{speech.who}</h2></div>
      <button onClick={()=>ask({do:'close'})} data-civic-close>Retour <kbd>Échap</kbd></button>
    </header>
    <div className={css.text} role="status">
      {speech.lines.map(t=><p key={t}>{t}</p>)}
      {speech.decide&&<div className={css.decisions}>
        <small>Quel témoignage présenter au Roi ?</small>
        {decisions.map(c=><button key={c.id} data-civic-choice={c.id} aria-pressed={c.id===picked} onClick={()=>pick(c.id)}>{c.label}</button>)}
        {option&&<>
          <p>{option.description}</p>
          <small>Cette décision est définitive pour cette audience.</small>
          <button data-civic-confirm className={css.do} onClick={()=>ask({do:'witness',choice:option.id})}>Confirmer la déposition</button>
        </>}
      </div>}
      {speech.point==='forge-service'&&<button data-open-garage className={css.do}
        onClick={()=>ask({do:'garage',request:{order:'open'}})}>Hangar des convois</button>}
      {hasOffers(speech.point)&&<ContractButton ask={ask}/>}
      {speech.service&&<button data-civic-service={speech.service} className={css.do}
        onClick={()=>ask({do:'service',point:speech.service!})}>{civicServices[speech.service]}</button>}
      <button onClick={()=>ask({do:'guide'})} data-civic-guide>Voir le dossier et le plan</button>
    </div>
  </section>;
}
type Floor=NonNullable<ChamberInfo['hall']>;
const Furniture=memo(function Furniture({door}:{door:Floor['door']}){
  const layout=roomLayout(door.room);
  return <g>
    <rect x="4" y="4" width={door.room.width-8} height={door.room.depth-8} stroke="#90a398" strokeWidth="8" fill="#0b2426"/>
    {layout.objects.map(q=>q.path?
      <polygon key={q.id} fill="#536666" points={q.path.map(v=>v.x+','+v.y).join(' ')}/>:
      <rect key={q.id} x={q.left} y={q.top} width={q.right-q.left} height={q.bottom-q.top}
        fill={q.kind==='wall'?'#9ca8a1':q.solid?'#445d5d':'#234544'}/>)}
    {layout.people.filter(q=>!q.point).map(q=><circle key={q.id} cx={q.x} cy={q.y} r="9" fill="#9ea8ad"/>)}
  </g>;
});
function Chart({hall}:{hall:Floor}){
  const {door,items}=hall,r=door.room,scale=Math.max(.56,r.width/500);
  return <div className={css.floor}>
    <small>{r.title.split(' · ')[0]}</small>
    <b>{hall.zone??door.name}</b>
    <svg viewBox={[-10,-10,r.width+20,r.depth+20].join(' ')} aria-label="Plan de la salle">
      <Furniture door={door}/>
      {items.map(o=><circle key={o.id} cx={o.x} cy={o.z} r={scale*(o.active?17:12)}
        stroke="#041916" strokeWidth="4" fill={o.id==='exit'?'#f0fcff':o.goal?'#ff8c44':'#eec986'}/>)}
      <path d="M0 -23 16 15 0 9 -16 15Z" stroke="#031e18" strokeWidth="3" fill="#79ffdc"
        transform={'translate('+hall.x+' '+hall.z+') rotate('+hall.heading*180/Math.PI+') scale('+scale+')'}/>
    </svg>
    <small>{m(r.width*METRE)} × {m(r.depth*METRE)}</small>
    {items.map(o=><p key={o.id}><b style={{transform:'rotate('+o.turn+'rad)'}} aria-hidden="true">↑</b>
      <span>{o.goal?'◆ ':''}{o.label}</span> <em>{m(o.distance)}</em></p>)}
  </div>;
}
export function CivicPanel({data,ask,pad}:{data:ChamberInfo;ask:Ask;pad:ReactNode}){
  const {speech,meal,map,hall,third,district,commissions}=data;
  const ledger=!!commissions||!!data.garage;
  const regional=district?.speech??district?.start??district?.residence?.house.id;
  const seated=!!meal;
  const panel=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!speech&&!map&&!seated&&!regional)return;
    const modal=panel.current;
    const last=document.activeElement;
    modal?.querySelector<HTMLButtonElement>('[data-civic-close]')?.focus({preventScroll:true});
    const keys=(event:KeyboardEvent)=>{
      if(event.code==='KeyP'&&!event.repeat&&!seated&&!ledger){event.preventDefault();ask({do:'guide'});return;}
      if(!modal||event.key!=='Tab')return;
      const all=modal.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled), input:not(:disabled)');
      if(!all.length)return;
      if(event.shiftKey&&document.activeElement===all[0]){event.preventDefault();all[all.length-1].focus();}
      if(!event.shiftKey&&document.activeElement===all[all.length-1]){event.preventDefault();all[0].focus();}
    };
    document.addEventListener('keydown',keys);
    return ()=>{document.removeEventListener('keydown',keys);if(last instanceof HTMLElement&&last.isConnected)last.focus({preventScroll:true});};
  },[speech,map,seated,regional,ledger,ask]);
  const warmth=data.glow?.peripheralOpacity?<div aria-hidden className={css.warmth} style={{opacity:data.glow.peripheralOpacity}} data-noise={!!data.glow.bioMaskNoise||undefined}/>:null;
  if(data.garage)return <div ref={panel} className={css.scrim}><GaragePanel d={data.garage} ask={ask}/></div>;
  if(commissions)return <div ref={panel} className={css.scrim}><CommissionPanel page={commissions} ask={ask}/></div>;
  if(district){
    const area=<RegionalPanel data={district} ask={ask} pad={pad} third={third}/>;
    return regional?<div ref={panel} className={css.scrim} data-speech={!!district.speech||undefined}>{area}</div>:area;
  }
  if(speech||meal||map)return <>{warmth}<div ref={panel} className={css.scrim} data-speech={!!speech||seated||undefined}>
    {meal?<Meal meal={meal} ask={ask}/>:map?<Guide map={map} ask={ask} reserve={data.reserve}/>:speech&&<Talk speech={speech} ask={ask}/>}
  </div></>;
  if(!hall)return null;
  return <>{warmth}
    <div className={css.hud} data-civic-inside={hall.door.id}>
      <Chart hall={hall}/>
      <div className={css.options}>
        <button data-civic-guide onClick={()=>ask({do:'guide'})}><kbd>P</kbd> Plan</button>
        <button data-civic-view onClick={()=>ask({do:'view'})} aria-pressed={third}><kbd>V</kbd> Vue</button>
      </div>
      <div className={css.use}>
        {hall.at?<button data-civic-use={hall.at.id} className={css.do} onClick={()=>ask({do:'act'})}>
          <kbd>E</kbd>{hall.at.id==='exit'?'Revenir dans la rue':hall.at.id==='table'?'S’asseoir · C’ntlip':hall.at.label}</button>:
          <small>Approchez des repères dorés ou de la sortie blanche.</small>}
      </div>
    </div>
    {pad}
  </>;
}
