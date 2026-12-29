import {useState} from 'react';
import {planetaryDestinationV1,type PlanetaryTerrainV1} from '../systems/planetaryDestinationsV1';
import {planetaryRegionsV2,type PlanetaryRegionV2} from '../systems/planetaryRegionsV2';
import {planetaryLogisticsV4,planetaryRegionProgressV4,planetaryRegionAvailableV4} from '../systems/planetaryJournalV4';
import {planetaryFaunaEncountersV4} from '../systems/planetaryFaunaV4';
import {CAMP_OFFSET,fieldAtlas,fieldBand,fieldX,type FieldSite} from './fieldAtlas';
import {lane} from './fieldLanes';
import {TrailDesk,TrailLog} from './TrailDesk';
import {activeSurvey} from './fieldSurvey';
import {ARC_COST} from './orbitalArc';
import type {Expedition,Frame} from './Expedition';
import {starLanding,starSystem,type StarNode} from './starflight';
import {identified} from './galaxyRoutes';
import {calledAs} from './spaceDrive';
import base from './SpeeMode.module.css';
import css from './ExpeditionAtlas.module.css';
import sheet from './FieldDesk.module.css';

type Props={game:Expedition;f:Frame};
type Route='low'|'high';
type Point='landing'|'camp';
type Order=Parameters<Expedition['fieldOrder']>[0];
const names:Record<PlanetaryTerrainV1,string>={
  canopy:'Canopée',savanna:'Savane',karst:'Karst','ice-shelf':'Plateforme de glace',
  basalt:'Basalte',marsh:'Marais',dunes:'Dunes',tidal:'Estran',fungal:'Forêt fongique',
  ruins:'Ruines',storm:'Champ d’orage',industrial:'Installation',
};
const wayName=(r:Route)=>r==='high'?'Hauteurs':'Voie basse';
const ofBody=(f:Frame,id:string)=>f.s.surveys?.log.bodies[id];
const coords=({lat,lon}:{lat:number;lon:number})=>lat.toFixed(5)+'°　'+lon.toFixed(5)+'°';
const count=(f:Frame,id:string)=>Object.values(ofBody(f,id)?.regions??{}).reduce((n,r)=>n+r.completedRouteIds.length,0);

export function PlateLine({game,f,body:b}:{body:StarNode}&Props){
  const log=f.s.space!,flight=log.interstellar,d=planetaryDestinationV1(b.id);
  if(!d)return null;
  const labelled=b.id===starSystem(d.systemId)?.entry||identified(log,b.id);
  const local=flight?.systemId===d.systemId,here=local&&starLanding(flight)?.id===b.id;
  const plate=here&&flight.mode!=='boost'&&!f.duel?.fight;
  const pending=f.s.surveys?.log.active?.bodyId===b.id||!!d.missionId&&f.s.provinces?.trails?.active?.mission===d.missionId;
  const aim=()=>{
    if(plate)return game.directoryMode('sites');
    game.stellarTarget(b.id);game.directoryMode(null);
  };
  return <div className={sheet.line}>
    {labelled&&<small>{d.access==='survey-expedition'?'Voies reconnues　'+count(f,b.id)+' / 6':
      d.access==='campaign-hunt'?'Territoire de chasse':'Observation orbitale'}{pending?' · Sortie engagée':''}</small>}
    {local&&<button data-plate-aim={b.id} disabled={here&&!plate} onClick={aim}>
      {plate?'Ouvrir le registre':here?'Couper la poussée':'Viser'}
    </button>}
  </div>;
}

/** Scaled plan of the actual walk. Orientation along the survey axis.
 * The two parking circles are the nine-metre landing tolerances. */
function Trace({site,way,pad}:{site:FieldSite;way:Route;pad:Point}){
  const {fork,evidence,landmark,bridge,cache,trap}=site.survey!,roof=site.roof;
  const camp=pad==='camp',start=camp?CAMP_OFFSET:{x:0,z:0};
  const ink='#75efcf',amber='#ffba66',dark='#08151b',moss='#25534f';
  return <svg viewBox={[-11,-35,site.end+16,53].join(' ')} className={sheet.plan} role="img"
    aria-label={'Plan métrique · '+wayName(way)+' · Pose '+(camp?'au camp':'sur l’aire principale')}>
    {Array.from({length:10},(_,i)=><path key={i} d={'M'+i*10+' -34v50'} stroke="#456b66" opacity=".29" strokeWidth=".15"/>)}
    {roof&&<rect x={roof.x0} y={-roof.half} width={roof.x1-roof.x0} height={roof.half*2} fill="#44766e5e" stroke={moss} strokeWidth=".25"/>}
    <circle cx={start.x} cy={start.z} r="9" stroke={ink} strokeWidth=".3" strokeDasharray=".66 1.02" fill="#6efed510"/>
    <path d={'M'+start.x+' '+start.z+'V0H'+fork} stroke={ink} strokeWidth=".58" fill="none"/>
    <rect x={fieldX(trap.x)} y={fieldBand-2} width={trap.width/60} height="4" fill="#ffb2674d" stroke={amber} strokeWidth=".22"/>
    {([-1,1]).map(m=>{
      const z=fieldBand*m,active=way===(m<0?'high':'low');
      return <g key={m} opacity={active?1:.45}>
        <path d={'M'+fork+' 0L'+evidence+' '+z+'H'+bridge+'L'+landmark+' 0H'+cache}
          fill="none" stroke={ink} strokeWidth={active?.61:.32} strokeDasharray={active?undefined:'1 .7'}/>
        <circle cx={evidence} cy={z} r="1.22" fill={dark} stroke={ink} strokeWidth=".4"/>
      </g>;
    })}
    {site.boxes.map((b,i)=><rect key={i} x={b.x-b.w*.5} y={b.z-b.d*.5} width={b.w} height={b.d} fill="#6d8989"/>)}
    <g fill="#c4e9e2" fontSize="2.45" fontFamily="system-ui">
      <text x={start.x} y={start.z+.77} textAnchor="middle" fill={ink}>POSE</text>
      <text x={fieldX(790)} y="6.8" textAnchor="middle">Camp</text>
      <text x={landmark} y="-5.5" textAnchor="middle">Repère</text>
      <text x={evidence} y="-11.7" textAnchor="middle">Indice</text>
      <text x={bridge} y="14" textAnchor="end" fill={amber}>Exposition</text>
      <text x="-8" y="-25">10 m</text>
      <path d="M-8 -23v1h10v-1" stroke="#c4e9e2" strokeWidth=".5" fill="none"/>
    </g>
    {[fieldX(790),landmark,cache].map(x=><circle key={x} cx={x} cy="0" r=".92" fill={amber}/>)}
  </svg>;
}

function Region({game,f,site,region:r}:{site:FieldSite;region:Readonly<PlanetaryRegionV2>}&Props){
  const id=r.bodyId,journal=f.s.surveys?.log,body=ofBody(f,id);
  const p=planetaryRegionProgressV4(body,r.id);
  const [routeId,route]=useState<Route>(()=>p.completedRouteIds.includes('low')?'high':'low');
  const [pad,land]=useState<Point>(p.campEstablished?'camp':'landing');
  const [kit,pack]=useState(false),[warning,warn]=useState('');
  const logistics=journal&&planetaryLogisticsV4(journal,id);
  const unlocked=planetaryRegionAvailableV4(body,r.id);
  const available=!p.campEstablished&&!!logistics?.available;
  const start=(order:Order)=>warn(game.fieldOrder(order));
  const namesOf=planetaryFaunaEncountersV4(id,r.id);
  return <div className={css.page} data-plate-region={r.index}>
    <div className={css.heading}>
      <small>{r.kind==='interior'?'Passage couvert':'Surface'}　/　{names[r.terrain]}</small><h2>{r.name}</h2>
      <code>{coords(site.parking(pad==='camp'))}</code>
    </div>
    {!unlocked?<p>Rapporte le relevé de la région précédente pour ouvrir le passage.</p>:<>
      <Trace site={site} way={routeId} pad={pad}/>
      <div className={sheet.options}>
        {(['low','high'] as const).map(x=><button key={x} aria-pressed={x===routeId} data-route={x} onClick={()=>route(x)}>
          <small>{wayName(x)}{p.completedRouteIds.includes(x)?' · ✓':''}</small>
          {x==='low'?r.lowRoute:r.highRoute}
        </button>)}
      </div>
      {p.campEstablished?<div className={sheet.pads}>
        <span>Insertion</span>
        <button aria-pressed={pad==='landing'} data-berth="landing" onClick={()=>land('landing')}>Aire de pose</button>
        <button aria-pressed={pad==='camp'} data-berth="camp" onClick={()=>land('camp')}>Camp</button>
      </div>:available?<button data-kit aria-pressed={kit} onClick={()=>pack(!kit)} className={sheet.pack}>
        {kit?'✓ Kit réservé · Retirer':'+ Emporter un kit de camp'}
      </button>:<p className={css.note}>Une cache rapportée en orbite fournit un kit de camp pour ce monde.</p>}
      <button className={base.primary} data-order="register" onClick={()=>start({bodyId:id,regionId:r.id,routeId,
        insertionSiteId:pad,allocateCampKit:kit&&available})}>Inscrire la sortie</button>
      {warning&&<strong role="status">{warning}</strong>}
      <dl className={sheet.points}>
        <dt>Insertion</dt><dd>{r.landing}</dd>
        <dt>Indice</dt><dd>{r.evidence}</dd>
        <dt>Repère</dt><dd>{r.landmark}</dd>
        <dt>Écologie</dt><dd>{r.ecology}</dd>
      </dl>
      {p.visits>0&&<div className={css.card}>
        <small>{p.visits} sorties · {p.extractions} extractions · {Math.floor(p.environmentSeconds)} s sur place</small>
        {p.contacts.map((actor,i)=><p key={actor.actorId}>
          {actor.observed?namesOf[i].label:'Contact non identifié'} · {actor.healthRatio===0?'à terre':actor.observed?
            Math.round(actor.healthRatio*100)+' %':'à observer'}
        </p>)}
      </div>}
    </>}
  </div>;
}

function OpenWalk({game,f,body:b,trip:c}:{body:StarNode;trip:NonNullable<ReturnType<typeof activeSurvey>>}&Props){
  const [leaving,leave]=useState(false),[warning,warn]=useState('');
  const {plan,w,goal}=c,run=w.run,a=plan.a,r=plan.site.survey!.region;
  const here=b.id===a.bodyId,charge=f.s.space!.interstellar!.charge;
  return <div className={css.page} data-plate-run={run}>
    <div className={css.heading}>
      <small>{planetaryDestinationV1(a.bodyId)?.name}　/　{wayName(a.routeId)}　/　{w.stamps.length} sur {plan.goals.length}</small>
      <h2>{r.name}</h2><code>{coords(plan.parking)} · {a.insertionSiteId==='camp'?'Camp':'Aire de pose'}</code>
    </div>
    <p>{goal?.title??'Reprendre la navette avec le relevé'}</p>
    {here?<><button data-order="zenith" className={base.primary} disabled={charge<ARC_COST}
      onClick={()=>warn(game.fieldOrder({run,do:'zenith'}))}>Saut au-dessus du site · {ARC_COST} %</button>
      {charge<ARC_COST&&<strong>Charge disponible · {Math.floor(charge)} %</strong>}
      <p className={css.note}>Le saut reste facultatif. Face au site, N engage la descente. Pose-toi dans le cercle de 9 m. E ouvre la rampe.</p>
    </>:<button data-order="find" onClick={()=>game.directoryMode('galaxy')}>Retrouver la planète dans les routes</button>}
    {warning&&<strong role="status">{warning}</strong>}
    <Trace site={plan.site} way={a.routeId} pad={a.insertionSiteId}/>
    <ol className={sheet.steps}>{plan.goals.map((g,i)=>
      <li key={g.id} aria-current={i===w.stamps.length?'step':undefined} data-done={i<w.stamps.length||undefined}>
        {g.title} <small>{i<w.stamps.length?'✓':g.action==='hold'?'Rester immobile · '+g.hold/60+' s':
          g.action==='reach'?'Rejoindre':g.action==='scan'?'X · Scanner':'E · Action'}</small>
      </li>)}
      <li>Remonter en orbite avec le relevé</li>
    </ol>
    <p className={css.note}>Un contact vivant s’identifie au masque à moins de 3,83 m. Garde sa silhouette en vue. Les observations et le camp restent acquis en cas de repli. La cache exige un retour en orbite.</p>
    {leaving?<><button data-order="abort" onClick={()=>warn(game.fieldOrder({run,do:'leave'}))}>Confirmer le repli</button>
      <button className={css.cancel} onClick={()=>leave(false)}>Garder la sortie</button></>:
      <button data-order="leave" onClick={()=>leave(true)}>Se replier</button>}
  </div>;
}

/** Terrain survey only. No target, patrol or hidden evidence on this chart. */
function Course({site,game,free}:{site:FieldSite;game:Expedition;free:boolean}){
  const [index,focus]=useState(0),[message,warn]=useState('');
  const w=site.blueprint!,l=site.lanes!,r=w.routes[index],z=lane(w,r.id);
  const x=fieldX(r.startX),end=fieldX(r.endX);
  return <section data-course={site.mission}>
    <div className={sheet.pads}>
      <code>{coords(site.parking())}</code>
    {free&&<button className={base.primary} data-order="preview" onClick={()=>warn(game.fieldOrder({do:'preview',bodyId:site.body}))}>
      Survol libre · {ARC_COST} %
    </button>}
    {message&&<strong role="status">{message}</strong>}
    </div>
    <svg viewBox="-12 -23 186 63" className={sheet.plan} role="img" aria-label="Les quatre voies de la réserve">
      {l.channels.map((p,i)=><rect key={i} x={p.lo} y={p.near} width={p.hi-p.lo} height={p.far-p.near} fill="#64c8f9" opacity=".27"/>)}
      {w.routes.map(v=><path key={v.id} d={'M'+fieldX(v.startX)+' '+lane(w,v.id)+' H'+fieldX(v.endX)}
        fill="none" stroke="#799ca6" strokeWidth=".31" strokeDasharray="1 .6"/>)}
      {l.hazards.map(({x,z,w,d,source})=><rect key={source.id} x={x-w/2} y={z-d/2} width={w} height={d} fill="#ef9347" opacity=".59"/>)}
      {l.decks.map(p=><rect key={p.source.id} x={p.x-p.w/2} y={p.z-p.d/2} width={p.w} height={p.d}
        fill={p.source.routeId===r.id?'#51e9ce':'#698787'} opacity=".65"/>)}
      <path d={'M0 0 L'+x+' '+z+'H'+end} fill="none" stroke="#84ffdb" strokeWidth=".53"/>
      {l.grips.map(p=><circle key={p.source.id} cx={p.x} cy={p.z} r=".65" fill="#bffdee"/>)}
      <circle r="9" stroke="#9bdcd0" strokeWidth=".34" fill="none"/>
      <g fill="#ccf0ec" fontSize="3.6">
        <text y="1" textAnchor="middle">Pose</text><text x="20" y="24">Prises</text>
        <circle cx="17.5" cy="22.7" r=".92"/><text x="49" y="24">Danger</text>
        <rect x="44" y="21" width="3" height="3" fill="#ef9347"/>
        <path d="M1 22v2h10v-2" stroke="#ccf0ec" strokeWidth=".5" fill="none"/><text x="1" y="21">10 m</text>
      </g>
    </svg>
    <div className={sheet.options}>{w.routes.map((v,i)=>
      <button key={v.id} onClick={()=>focus(i)} aria-pressed={i===index}>
        <small>Voie {i+1}　·　Risque {v.risk}/3</small>{v.label}
      </button>)}</div>
    <p className={css.note}>Survol libre. Les balises indiquent la voie et les prises de la carte. Tu gardes la main après le saut local. Descends avec N et pose-toi avec E. À pied, E saisit ou lâche la prise et N permet de bondir.</p>
  </section>;
}

export function FieldDesk({game,f}:Props){
  const log=f.s.space!,flight=log.interstellar!,b=starLanding(flight),c=activeSurvey(f.s);
  const [selected,choose]=useState(0),[history,archive]=useState(false);
  const trail=f.s.provinces?.trails?.active;
  const d=planetaryDestinationV1(b?.id);
  if(!b||!d)return null;
  const name=calledAs({...b,known:identified(log,b.id)});
  const id=b.id,regions=planetaryRegionsV2(id),r=regions[selected];
  const journal=f.s.surveys?.log,record=ofBody(f,id);
  const supply=journal&&planetaryLogisticsV4(journal,id);
  const site=r&&fieldAtlas(b)?.sites.find(v=>v.id===r.id),course=d.missionId&&fieldAtlas(b)?.sites[0];
  return <div className={css.split}>
    <div className={css.list}>
      <small>{name}</small>
      {regions.length>0&&<small>{count(f,id)} voies sur 6　·　Kits {supply?.available??0}</small>}
      {(trail||course)&&!c?<button aria-pressed={!history} onClick={()=>archive(false)}>
        <b>›</b>{trail?'Chasse en cours':'Territoire de chasse'}</button>:
        c?<button onClick={()=>archive(false)} aria-pressed={!history}><b>›</b>Sortie en cours</button>:
        regions.map((v,i)=><button key={v.id} aria-pressed={!history&&i===selected} data-plate={i+1} onClick={()=>{choose(i);archive(false);}}>
          <b>0{i+1}</b>{v.name}
          <span>{planetaryRegionAvailableV4(record,v.id)?(record?.regions[v.id]?.completedRouteIds.length??0)+'/2':'—'}</span>
        </button>)}
      {(course||trail||!!f.s.provinces?.trails?.log.length)&&
        <button data-order="history" aria-pressed={history} onClick={()=>archive(true)}><b>Σ</b>Retour au clan</button>}
      <button onClick={()=>game.directoryMode('galaxy')}><b>Y</b>Routes</button>
    </div>
    {history?<TrailLog f={f}/>:c?<OpenWalk game={game} f={f} body={b} trip={c} key={c.w.run}/>:
      trail||course?<div className={css.page}>
        <TrailDesk game={game} f={f} mission={course?.mission} key={trail?.run??id}/>
        {course&&(!trail||trail.mission===course.mission)&&<Course site={course} game={game} free={!trail}/>}
      </div>:
      r&&site?<Region game={game} f={f} site={site} region={r} key={r.id}/>:
      <div className={css.page}><div className={css.heading}><small>{d.access==='orbital-only'?'Observation orbitale':'Territoire de chasse'}</small>
        <h2>{name}</h2></div><p>{d.accessReason}</p>
        <p>La navigation libre et le registre des sorties sont indépendants.</p>
      </div>}
  </div>;
}
