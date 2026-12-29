'use client';
import {useRef,useState,type ReactNode} from 'react';
import {HOMEWORLD_REGION_HAZARD_V68 as danger,HOMEWORLD_REGION_TRAIL_V68 as course,HOMEWORLD_REGION_TRACES_V68 as trails,
  regionResidentPositionV68 as resident} from '../systems/homeworldRegionsV68';
import {houseForBuildingV149 as residence} from '../systems/residenceV149';
import {terrainFeaturesV231} from '../systems/homeworldTerrainV231';
import {byStation,stations,nearStation} from './regionalStations';
import {knowledgeOf,cacheMaterial,contents} from './regionalSurvey';
import {byRegion,openPoint,paths,towns,provinces,U,MILE_ZERO,type RegionId,type XZ,type Town} from './regionalLand';
import {targetFor,errand} from './regionalGuide';
import {reports,allowedIn,fieldTitle,guestList,type Destination} from './regionalTravels';
import {RoadButton} from './GaragePanel';
import {ContractButton} from './CommissionPanel';
import {ResidencePanel} from './ResidencePanel';
import {floorNames} from './regionalResidence';
import {civicServices} from './civicInquiry';
import {lodgePlan} from './regionalHouse';
import {roomLayout} from './civicFixtures';
import {facing} from './civicWalk';
import type {ChamberOrder} from './CivicSession';
import type {RegionalDialog} from './RegionalSession';
import css from './CivicPanel.module.css';

type Ask=(a:ChamberOrder)=>void;
type Props={data:RegionalDialog;ask:Ask};
type Place=NonNullable<RegionalDialog['hall']>;
const range=(p:XZ,q:XZ)=>Math.hypot(p.x-q.x,p.z-q.z);
const m=(d:number)=>(d<10?d.toFixed(1).replace('.',','):Math.round(d))+' m';
const accent='#ffca81',here='#75ffcf',cold='#7aa9a2';
const points=(a:XZ[])=>a.map(v=>v.x+','+v.z).join(' ');
const pin='M0 -23 16 15 0 9 -16 15Z';

function Fold({data,t,pick}:{data:RegionalDialog;t:Town;pick:(id:RegionId)=>void}){
  const {at,book}=data;
  return <svg viewBox="-1640 -745 3280 2515" aria-label="Les dix territoires de la cité">
    <g fill="none" stroke="#6f9e9d" strokeWidth="2">
      {Array.from({length:6},(_,i)=><circle key={i} cx={MILE_ZERO.x} cy={MILE_ZERO.z} r={(i+1)*250} opacity=".35"/>)}
      <path d="M-1630 387H1630 M-18-745V1770" strokeDasharray="9 12"/>
      {paths.map(p=><polyline key={p.id} points={points(p.way)} opacity=".42" strokeWidth="6"/>)}
    </g>
    {provinces.map(d=><circle key={d.id} cx={d.at.x} cy={d.at.z} r={Math.min(89,d.radius*U)}
      fill={byRegion.get(d.region)?.r.accent??cold} opacity=".21"/>)}
    <circle r="414" fill="#16292c" stroke="#839993" strokeWidth="4" opacity=".69"/>
    <text textAnchor="middle" fill="#e1fff6" y="175" fontSize="83">Cité</text>
    <path d="M1410 -370V-630l-46 88m46-88 46 88 M-1470 1495v50m0-25h500m0-25v50" fill="none" stroke="#c3e7d8" strokeWidth="10"/>
    <g fontSize="74" fill="#c3e7d8"><text x="1380" y="-305">N</text><text x="-1460" y="1617">500 m</text></g>
    {towns.map((v,i)=>{
      const selected=v===t,color=!allowedIn(book,v.id)?'#9c9b9f':selected?accent:v.r.accent;
      return <g className={css.pin} data-road={v.id} key={v.id} onClick={()=>pick(v.id)}>
        <polyline points={points(v.route.map(p=>p.at))} fill="none" stroke={color} strokeWidth={selected?17:8}/>
        {v.route.slice(0,-1).map(p=><circle key={p.i} cx={p.at.x} cy={p.at.z} r={p.i?13:24} stroke={color} strokeWidth="5"
          fill={(book?.routes[v.id]??0)>p.i?color:'#142934'}/>)}
        <g transform={'translate('+v.hub.x+' '+v.hub.z+')'}>
          {selected&&<circle r="126" stroke={color} strokeWidth="6" fill="none"/>}
          <circle r="93" fill={reports(book,v.id)?color:'#132932'} stroke={color} strokeWidth="12"/>
          <text y="31" fontWeight="bold" textAnchor="middle" fontSize="89" fill={reports(book,v.id)?'#1d211e':color}>{i+1}</text>
        </g>
      </g>;
    })}
    <path d={pin} fill={here} stroke="#062421" strokeWidth="2" transform={'translate('+at.x+' '+at.z+') rotate('+at.heading*180/Math.PI+') scale(4)'}/>
  </svg>;
}
function TownMap({data,t,goal,pick}:{data:RegionalDialog;t:Town;goal:string;pick:(id:string)=>void}){
  const {at,book}=data,r=book?.trips[t.id]?.run,p=t.village(at.x,at.z);
  const visits=book&&r?guestList(book,r):[];
  const point=targetFor({region:t.id,goal},book).at;
  const pointer=t.village(point.x,point.z);
  return <svg viewBox="-110 -235 8840 4680" aria-label={'Plan de '+t.r.village}>
    <polyline points={course.map(q=>q.x+','+q.y).join(' ')} stroke="#e1c581" strokeWidth="243" opacity=".27" fill="none"/>
    <g fill="#283f43" stroke={cold} strokeWidth="38" strokeLinejoin="round">
      {t.doorways.map(d=><g key={d.building.id} className={css.pin} data-door-pin={d.building.id} onClick={()=>pick(d.building.id)}>
        <rect x={d.foot.left} y={d.foot.top} width={d.width/U} height={d.depth/U} rx="28"
          fill={goal===d.building.id?accent:r?.visitedBuildings.includes(d.building.id)?'#337b71':'#152b33'}/>
        <circle cx={d.mouth.approach.x} cy={d.mouth.approach.y} r="67" stroke="none"
          fill={residence(t.id,d.building.id)?accent:'#eff1ed'}/>
      </g>)}
    </g>
    <circle cx={danger.x} cy={danger.y} r={danger.radius} fill="#b948324f" stroke="#e88d74" strokeWidth="33"/>
    {t.fixtures.map(i=><path key={i.id} d="M-32-53H32V53H-32Z" fill={i.artId==='beacon'?accent:cold} transform={'translate('+i.x+' '+i.y+')'}/>)}
    {t.r.residents.map(n=>{
      const g=visits.find(v=>v.residentId===n.id);if(g?.inside)return;
      const v=g??resident(n,r?.tick??0);
      return <circle key={n.id} cx={v.x} cy={v.y} r="74" fill={n.id==='guide'?accent:'#c9dfde'} className={css.pin} onClick={()=>pick(n.id)}/>;
    })}
    {trails.map(v=><circle key={v.id} cx={v.x} cy={v.y} r="95" fill={r?.traces.includes(v.id)?here:accent}/>)}
    <g fill="#f3e5b3" fontSize="210">
      <text x="4440" y="1110">Piste</text>
      <text x="6940" y="1150">Poste</text>
      <text x="6040" y="3880">25 m</text>
      <path d={'M6040 3990v135m0-67h'+25/U+'m0-68v135'} stroke="#d4ede4" strokeWidth="26" fill="none"/>
    </g>
    <g transform={'translate(7940 3720) rotate('+-t.angle*180/Math.PI+')'}>
      <path d="M0 260V-240l-104 165M0-240 104-75" stroke="#d4ede4" strokeWidth="24" fill="none"/>
      <text x="-66" y="-320" fill="#d4ede4" fontSize="194">N</text>
    </g>
    <circle cx={pointer.x} cy={pointer.y} r="173" stroke={accent} strokeWidth="42" fill="none"/>
    <path d={pin} fill={here} stroke="#062421" strokeWidth="3"
      transform={'translate('+p.x+' '+p.y+') rotate('+(at.heading-t.angle)*180/Math.PI+') scale(9)'}/>
  </svg>;
}

const glyph={
  camp:'M-8 7 0-7 8 7H-8M0 1V7',cache:'M-7 6V-4L-4-7H4L7-4V6H-7M-7-1H7M0-2V2',
  archive:'M0-9 5-4V7H-5V-4Z M0-4V3',vista:'M-10 0Q0-12 10 0Q0 12-10 0M0-2a2 2 0 1 1 0 4 2 2 0 1 1 0-4',
};
function FieldMap({t,goal,pick,at,journal}:{t:Town;goal:string;pick:(id:string)=>void;at:RegionalDialog['at'];journal:ReturnType<typeof knowledgeOf>}){
  const marks=stations.filter(q=>q.site.region===t.id);
  const x=marks.map(o=>o.at.x),z=marks.map(o=>o.at.z);
  const left=Math.min(...x)-51,top=Math.min(...z)-51,w=Math.max(...x)+51-left,d=Math.max(...z)+51-top;
  const charted=journal.chartedDistrictIds.includes(marks[0].site.districtId);
  return <svg viewBox={[left,top,w,d].join(' ')} aria-label={'Les six sites · '+t.r.name}>
    <g fill="none" stroke="#718989" strokeWidth="1.5" opacity=".47">
      {paths.map(r=><polyline key={r.id} points={points(r.way)} strokeWidth={r.width*U}/>)}
    </g>
    {terrainFeaturesV231().filter(f=>f.region===t.id&&charted).map(f=>{
      const c=f.kind==='lava'||f.kind==='geyser'?'#ff8b5a':f.kind==='pool'||f.kind==='stream'?'#5ae9fa':
        f.kind==='crevasse'||f.kind==='ravine'?'#91b3c9':f.kind==='terrace'?t.r.accent:'#b1b5b7';
      const pts=points(f.points.map(openPoint));
      return f.shape==='polygon'?<polygon key={f.id} points={pts} fill={c} fillOpacity=".14" stroke={c} opacity=".7"/>:
        <polyline key={f.id} points={pts} stroke={c} strokeWidth={Math.max(f.width*U,1)} fill="none" opacity=".42"/>;
    })}
    {marks.map((o,i)=>{
      const q=journal.bySiteId[o.site.id],active=goal===o.site.id;
      const c=active?accent:q.known?here:'#d5eded';
      return <g key={o.site.id} data-post-pin={o.site.id} onClick={()=>pick(o.site.id)} className={css.pin}>
        <polyline points={points(o.approach)} stroke={c} strokeWidth="2" fill="none"/>
        <g transform={'translate('+o.at.x+' '+o.at.z+')'}>
          {active&&<circle r="19" fill="none" stroke={c} strokeDasharray="9 3" strokeWidth="2"/>}
          <circle r="13" fill={q.known?'#114642':'#0a1a21'} stroke={c} strokeWidth="1.8"/>
          <path d={glyph[o.site.kind]} strokeWidth="1.5" stroke={c} strokeLinejoin="round" fill="none"/>
          <text x="14" y="-13" fill={c} fontSize="14" fontWeight="bold">{i+1}</text>
        </g>
      </g>;
    })}
    <g transform={'translate('+(left+18)+' '+(top+d-18)+')'} fill="#c8e8de" fontSize="13">
      <path d="M0 -3V3M0 0H50M50 -3V3" stroke="#c8e8de" strokeWidth="1.5"/><text x="57" y="4">50 m</text>
    </g>
    <g transform={'translate('+(left+w-18)+' '+(top+31)+')'}><path d="M-5 3 0-6 5 3 M0-5V14" fill="none" stroke="#c8e8de" strokeWidth="2"/>
      <text fill="#c8e8de" textAnchor="middle" y="-9" fontSize="13">N</text></g>
    <path d={pin} fill={here} stroke="#062421" strokeWidth="2" pointerEvents="none"
      transform={'translate('+at.x+' '+at.z+') rotate('+at.heading*180/Math.PI+') scale(.92)'}/>
  </svg>;
}

function MapSheet({data,ask}:Props){
  const [id,select]=useState<RegionId>(data.start!);
  const {at,book}=data,t=byRegion.get(id)!;
  const selected=book?.mark?.region===id?book.mark.goal:'trail';
  const local=!book?.inside&&nearStation(at.x,at.z);
  const localPost=local&&local.site.region===id?local.site.id:undefined;
  const [tab,set]=useState<'world'|'village'|'reports'|'sites'>(localPost||byStation.has(selected)?'sites':'world');
  const [goal,choose]=useState(localPost??selected);
  const collection=stations.filter(o=>o.site.region===id);
  const journal=knowledgeOf(book);
  const station=collection.find(o=>o.site.id===goal)??collection[0];
  const kit=contents(cacheMaterial(book?.survey));
  const r=book?.trips[id]?.run,open=allowedIn(book,id);
  const act=(target:Destination)=>ask({do:'region',request:{order:'mark',target}});
  const ref=useRef<HTMLDivElement>(null);
  const focus=(id:string)=>{const a=ref.current?.querySelector<HTMLElement>('[data-goal="'+id+'"]');
    if(a&&ref.current)ref.current.scrollTop=a.offsetTop-ref.current.clientHeight/2+a.clientHeight/2;};
  const travel=errand(t,book);
  const pick=(id:RegionId)=>{select(id);choose('trail');};
  const mark=tab==='world'?'gate':tab==='sites'?station.site.id:tab==='reports'||byStation.has(goal)?'trail':goal;
  const dst=targetFor({region:id,goal:mark},book);
  const rooms=t.doorways.map(d=>d.building.id);
  const people=t.r.residents.map(n=>n.id);
  const choices=['trail',...id==='luminous-marshes'?['speeder']:[],'gate','return','field',...rooms,...people];
  const address=(value:string)=>rooms.includes(value)?residence(id,value)?'Foyer':'Porte':
    value==='speeder'?'Convoi':people.includes(value)?'Habitant':value==='trail'?'Mission':value==='gate'?'Corniche':'Route';
  return <section className={css.map} data-territories={tab} role="dialog" aria-modal aria-label="Carte du monde natal">
    <header>
      <div><small>MONDE NATAL　/　{Object.keys(book?.trips??{}).length} sur {towns.length} villages explorés</small>
        <h2>{tab==='world'?'Les routes des clans':tab==='sites'?t.r.name:t.r.village}</h2></div>
      <button onClick={()=>ask({do:'close'})} data-civic-close>Retour <kbd>Échap</kbd></button>
    </header>
    <div className={css.selector}>
      <button onClick={()=>ask({do:'region',request:{order:'city'}})} data-village="city">Cité</button>
      {([['world','Régions'],['village','Village'],['sites','Sites'],['reports','Mission']] as const).map(([v,n])=>
        <button key={v} data-village={v} aria-pressed={tab===v} onClick={()=>{set(v);if(ref.current)ref.current.scrollTop=0;}}>{n}</button>)}
      <ContractButton ask={ask}/>
      {book?.motors&&<RoadButton ask={ask} waiting={book.motors.waiting}/>}
      {book?.mark&&<button data-village="forget" onClick={()=>ask({do:'region',request:{order:'forget'}})}>Effacer</button>}
    </div>
    <div className={css.split}>
      <div className={css.column}>
        <div className={css.chart}>
          {tab==='world'?<Fold data={data} t={t} pick={v=>{pick(v);focus(v);}}/>:
            tab==='sites'?<FieldMap t={t} goal={mark} journal={journal} at={at} pick={v=>{choose(v);focus(v);}}/>:
            <TownMap data={data} t={t} goal={mark} pick={v=>{choose(v);set('village');focus(v);}}/>}
        </div>
        <div className={css.detail}>
          <div>
            <small>{open?t.r.clan:'Rapport du Désert de Verre requis'}</small>
            <strong>{tab==='world'?t.r.name:dst.name} · {m(range(dst.at,at))}</strong>
            <p>{tab==='world'?t.r.routeTitle+' · '+(book?.routes[id]??0)+' sur '+t.route.length+' jalons':tab==='sites'?journal.bySiteId[mark].known?station.site.line:'Explore ce site à pied pour ouvrir le relevé.':dst.hint??t.r.name}</p>
          </div>
          <button data-mark={mark} disabled={!open} onClick={()=>act({region:id,goal:mark})}>{open?tab==='world'?'Suivre la route':'Guider':'Fermé'}</button>
        </div>
      </div>
      <div className={css.list} ref={ref}>
        {tab==='world'&&<button data-find-speeder onClick={()=>act({region:'luminous-marshes',goal:'speeder'})}>
          <span><small>Marais Luminescents · Convoi</small>Hunter Speeder</span><b>Guider</b>
        </button>}
        {tab==='world'?towns.map((v,i)=>
          <button key={v.id} data-goal={v.id} aria-pressed={v===t} onClick={()=>pick(v.id)}>
            <span><small>{i+1}　{reports(book,v.id)?'✓ ':''}{v.r.name}</small>{v.r.village}</span>
            <b>{allowedIn(book,v.id)?m(range(v.hub,at)):'Fermé'}</b>
          </button>):tab==='sites'?<>
            <div className={css.case}><small>Terrain　/　{journal.counts.known} sur {journal.counts.total} sites</small>
              <p>{journal.counts.charted} secteurs cartographiés · {journal.counts.rested} haltes utilisées</p>
            </div>
            {collection.map((o,i)=>{
              const entry=journal.bySiteId[o.site.id];
              return <button key={o.site.id} data-goal={o.site.id} aria-pressed={mark===o.site.id} onClick={()=>choose(o.site.id)}>
                <span><small>{i+1}　{entry.statusLabel}</small>{o.site.label}</span><b>{m(range(o.at,at))}</b>
              </button>;
            })}
            <div className={css.facts}>
              <p>Les vigies révèlent le relief des six secteurs de la région. Les notes rejoignent les archives au retour.</p>
              {kit&&<p data-supplies>{kit}</p>}
            </div>
          </>:tab==='village'?choices.map(k=>{
          const dest=targetFor({region:id,goal:k},book);
          const seen=r?.visitedBuildings.includes(k)||r?.greeted.includes(k);
          return <button key={k} data-goal={k} aria-pressed={k===goal} onClick={()=>choose(k)}>
            <span><small>{seen?'✓ ':''}{address(k)}</small>{dest.name}</span><b>{m(range(dest.at,at))}</b>
          </button>;
        }):<>
          <div className={css.case}><small>Relève　/　{reports(book,id)} rapports remis</small>
            <p>{travel.name} · {travel.hint}</p>
            <p>{r?.traces.length??0} sur 3 relevés · {r?.visitedBuildings.length??0} sur 12 portes · {r?.greeted.length??0} sur 12 habitants</p>
          </div>
          <div className={css.facts}>
            <p>{t.r.introduction}</p>
            {r?.eventReceipts.map(a=><div key={a}>✓　{fieldTitle[a]}</div>)}
            {r?.traces.map((a,i)=><div key={a}>{i+1}　{t.r.traceNotes[i]}</div>)}
            <h3>{t.r.hazard}</h3>
            <p>Franchis la limite au signal et ressors avant le danger. Récupère le coffret pendant l’accalmie.</p>
            <p>Le pisteur reçoit le rapport dès qu’une tâche de terrain est validée. Tu peux finir les autres avant de relancer une sortie.</p>
          </div>
        </>}
      </div>
    </div>
  </section>;
}
function Welcome({data,ask}:Props){
  const q=data.speech!,t=byRegion.get(q.region)!;
  const target={region:q.region,goal:'trail'};
  const a=errand(t,data.book);
  return <section className={css.talk} data-person={q.id} role="dialog" aria-modal aria-label={q.name}>
    <header><div><small>{q.title}</small><h2>{q.name}</h2></div>
      <button data-civic-close onClick={()=>ask({do:'close'})}>Retour <kbd>Échap</kbd></button>
    </header>
    <div className={css.text}>
      <p>{q.text}</p>
      {q.guide&&<><small>{t.r.name}</small><p>{a.name} · {a.hint}</p>
        <button className={css.do} data-patrol="track" onClick={()=>ask({do:'region',request:{order:'mark',target}})}>Suivre le relevé</button>
        {q.again&&<button data-patrol="again" onClick={()=>ask({do:'region',request:{order:'again'}})}>Repartir avec un carnet vierge</button>}
      </>}
      {data.hall?.place&&<button className={css.do} data-house onClick={()=>ask({do:'region',request:{order:'house'}})}>Registre du foyer</button>}
      {q.service&&<button className={css.do} data-patrol="service" onClick={()=>ask({do:'region',request:{order:'service'}})}>{civicServices[q.service]}</button>}
      {q.guide&&<ContractButton ask={ask}/>}
      <button data-patrol="map" onClick={()=>ask({do:'region',request:{order:'open'}})}>Plan des territoires</button>
    </div>
  </section>;
}

function Floor({hall}:{hall:Place}){
  const {pose,plan}=hall,layout=roomLayout(plan),spots=[lodgePlan.service,lodgePlan.entry];
  return <div className={css.floor}>
    <small>{hall.place?floorNames[hall.place.position]:plan.description}</small><b>{plan.title}</b>
    <svg viewBox="-12 -12 784 724" aria-label="Plan de la salle">
      <rect width="760" height="700" fill="#192d31" stroke="#88a59c" strokeWidth="9"/>
      {layout.objects.map(f=><rect key={f.id} x={f.left} y={f.top} width={f.right-f.left} height={f.bottom-f.top} fill="#607677"/>)}
      {spots.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="18" fill={i?'#fcfff3':accent}/>)}
      <path d={pin} fill={here} stroke="#062421" strokeWidth="3" transform={'translate('+pose.x/U+' '+pose.z/U+') rotate('+pose.yaw*180/Math.PI+') scale(1.46)'}/>
    </svg>
    {spots.map((p,i)=>{const a=facing(p.x*U-pose.x,p.y*U-pose.z,pose.yaw);
      return <p key={i}><b style={{transform:'rotate('+a.turn+'rad)'}} aria-hidden>↑</b><span>{i?'Sortie':'Registre'}</span><em>{m(a.distance)}</em></p>;
    })}
  </div>;
}
export function RegionalPanel({data,ask,third,pad}:Props&{third:boolean;pad:ReactNode}){
  if(data.residence)return <ResidencePanel v={data.residence} ask={ask}/>;
  if(data.start)return <MapSheet data={data} ask={ask}/>;
  if(data.speech)return <Welcome data={data} ask={ask}/>;
  const v=data.hall;if(!v)return null;
  return <>
    <div className={css.hud} data-lodge={v.plan.buildingId}>
      <Floor hall={v}/>
      <div className={css.options}>
        {v.place&&<button data-house onClick={()=>ask({do:'region',request:{order:'house'}})}><kbd>H</kbd> Foyer</button>}
        <button data-civic-guide onClick={()=>ask({do:'guide'})}><kbd>P</kbd> Plan</button>
        <button data-civic-view onClick={()=>ask({do:'view'})} aria-pressed={third}><kbd>V</kbd> Vue</button>
      </div>
      <div className={css.use}>
        {v.point?<button className={css.do} data-house-act={v.point.kind} onClick={()=>ask({do:'act'})}><kbd>E</kbd>
          {v.point.kind==='service'?'Consulter le registre':'Sortir sur la place'}</button>:
          <small>{v.place?'H · Foyer · Atelier à gauche en entrant, couchage à droite.':'Approche du registre ou du seuil blanc.'}</small>}
      </div>
    </div>
    {pad}
  </>;
}
