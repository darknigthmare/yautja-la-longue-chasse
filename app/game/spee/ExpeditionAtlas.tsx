import {consignment} from './freight';
import {MissionLine} from './MissionHud';
import {useState,type ReactNode} from 'react';
import {earthSites,earthContracts,earthThreads,levels,fieldReading} from './earthRegister';
import {FrontierRoutes} from './FrontierRoutes';
import {FieldDesk,PlateLine} from './FieldDesk';
import {planetaryDestinationV1} from '../systems/planetaryDestinationsV1';
import {EarthCampaignBook} from './EarthCampaignBook';
import {FieldOrders,FieldWarnings} from './FieldOrders';
import {RESERVE_ID} from './exoReserve';
import {HOME_ID} from './exoHome';
import {STAR_SYSTEMS,starLanding,starEntryCost,starInfo,starSystem,type StarSystem,type StarNode,type StarAction} from './starflight';
import {stellarPositions} from './starCatalog';
import {chartObject,identified,stationJob,surveyRange} from './galaxyRoutes';
import {calledAs} from './spaceDrive';
import {distanceLabel as units} from './flightUnits';
import {SpeedDisplay} from './SpeedDisplay';
import {SpaceGlass} from './SpaceGlass';
import {cellCount} from './fieldKit';
import {StarDuelHud} from './StarDuelHud';
import {courier} from './wreckOrbit';
import {RescueChannel} from './BoardingHud';
import {StarFindHud} from './StarFindHud';
import {StarDamageHud} from './StarDamageHud';
import {AU} from './solar';
import type {Expedition,Frame} from './Expedition';
import base from './SpeeMode.module.css';
import css from './ExpeditionAtlas.module.css';

/** The reserves of the clans and their home world are on the chart, though no contract leads there. */
const charted=[...STAR_SYSTEMS,starSystem(RESERVE_ID)!,starSystem(HOME_ID)!];

type Props={f:Frame;game:Expedition};
const degrees=(n:number)=>Math.round(n*180/Math.PI)+'°';
const distance=(n:number)=>n>=AU*.08?(n/AU).toLocaleString('fr-FR',{maximumFractionDigits:3})+' ua':
  n>10000?Math.round(n/1000).toLocaleString('fr-FR')+' km':Math.round(n)+' m';
const index=(n:number)=>String(n).padStart(2,'0');
function age(jd:number,observed:number){
  const days=jd-observed;
  if(days<0)return 'Autre date simulée';
  if(days<1/24)return 'Relevé récent';
  if(days<1)return 'Il y a '+Math.floor(days*24)+' h';
  return 'Il y a '+Math.floor(days)+' j';
}
const kinds={'asteroid-belt':'Ceinture',planet:'Planète',moon:'Lune','gas-giant':'Géante',station:'Station',anomaly:'Anomalie'};
export function ExpeditionAtlas({game,f}:Props){
  const [contracts,toggle]=useState(!!f.dutyId);
  return <section className={css.shade} role="dialog" aria-modal="true" aria-label="Registre de navigation" data-directory={f.directory}>
    <div className={css.panel}>
      <div className={css.top} data-planet-shelf={f.directory==='earth'||undefined}>
        <div><small>SPEE　/　{f.directory==='earth'?'T-AN-30':'Navigation'}</small>
          <h2>{f.directory==='earth'?contracts?'Pistes de Terre':'Registre des Anciens':f.directory==='sites'?'Carnet de surface':'Routes interstellaires'}</h2></div>
        <div>
          {f.directory==='earth'&&<button data-earth-contracts="" aria-pressed={contracts} onClick={()=>toggle(!contracts)}>
            {contracts?'Reconnaissances':'Contrats de terrain'}
          </button>}
          {f.directory==='galaxy'&&!f.s.space?.body&&!f.s.space?.voyage&&
            <button data-spee-action="orbital-register" onClick={()=>game.directoryMode('earth')}>Registre Terre</button>}
          <button autoFocus onClick={()=>game.directoryMode(null)}><kbd>Échap</kbd>Retour</button>
        </div>
      </div>
      {f.directory==='earth'?contracts?<EarthCampaignBook f={f} game={game}/>:<EarthBook game={game} f={f}/>:f.directory==='sites'?<FieldDesk game={game} f={f}/>:<Routes game={game} f={f}/>}
    </div>
  </section>;
}
function EarthBook({f,game}:Props){
  const r=f.register;
  const [id,choose]=useState(r.trip?.id??earthSites.find(s=>!r.reports.some(e=>e.id===s.id))?.id??1);
  const site=earthSites[id-1],done=r.reports.find(e=>e.id===id);
  const contracts=earthContracts.filter(c=>Number(c.site)===id);
  const archive=earthThreads.find(t=>Number(t.site)===id);
  const busy=r.trip?.scanned&&r.trip.id!==id;
  const flight=f.planet?.state;
  const orbital=!flight&&f.s.phase==='space';
  const [replace,setReplace]=useState<string|null>(null);
  const start=(order?:string)=>{
    if(!flight&&!orbital&&f.resumeFlight){setReplace(order??'');return;}
    game.registerSite(id,order);
  };
  const known=done||r.trip?.id===id&&r.trip.scanned;
  const locked=!!(f.dutyId||flight?.operation||flight?.landing||flight?.recall);
  return <div className={css.split}>
    <div className={css.list}>
      <small>{r.reports.length} / 20 relevés · Indice {r.index} / 100</small>
      {earthSites.map(s=><button key={s.id} data-earth-site={s.id} aria-pressed={id===s.id} onClick={()=>{choose(s.id);setReplace(null);}}>
        <b>{index(s.id)}</b>{s.name}<span>{r.reports.some(e=>e.id===s.id)?'✓':s.id===r.trip?.id?'◎':'›'}</span>
      </button>)}
    </div>
    <div className={css.page} key={id}>
      <div className={css.heading}>
        <small>{site.rank}　/　Palier {site.tier}　·　{site.season}</small>
        <h2>{site.name}</h2>
        <code>{site.lat.toFixed(4)}°　{site.lon.toFixed(4)}°</code>
      </div>
      <p>{known?site.history:site.layout}</p>
      {done&&<small>Rapport au Registre · {age(flight?.jd??f.jd,done.jd)}</small>}
      <div className={css.card}>
        <b>{site.kind==='inscribe'?'Inscrire la première marque':site.kind==='absence'?'Documenter le site vierge':'Retrouver la marque'}</b>
        {site.kind==='observe'&&known&&<p>{site.mark}</p>}
        <p>Pose-toi au repère. À pied, suis la flèche et presse L à moins de 7,5 m, masque actif. Évite le cercle du drone ou active le camouflage avec G. Remonte à bord avec le relevé.</p>
        <small>{levels[Math.min(4,Math.floor(r.index/20))]} · Sensibilité {site.sensitivity}{r.argos?' · ARGOS actif':''}</small>
      </div>
      {done?<strong>Rapport déposé · {done.seen?'Image transmise':'Passage discret'}</strong>:
        <button className={base.primary} disabled={!!busy||locked||!!r.trip?.order} data-spee-action="earth-trip" onClick={()=>start()}>
          {r.trip?.order?'Contrat en cours':busy?'Rapport en attente de retour':f.dutyId?'Piste engagée · '+f.dutyId:locked?'Termine la manœuvre en cours':flight?flight.onFoot?'Suivre le relevé':'Marquer le point':orbital?'Viser depuis l’orbite':'Départ en survol'}　↗
        </button>}
      <FieldOrders r={r} site={id} locked={locked||replace!==null} onSelect={start}/>
      {replace!==null&&<div className={css.card}>
        <p>Ce départ remplace le survol enregistré. Tu peux aussi reprendre ce vol depuis l’atlas et y marquer la cible.</p>
        <button data-spee-action="confirm-trip" onClick={()=>game.registerSite(id,replace||undefined)}>Remplacer le survol</button>
        <button onClick={()=>setReplace(null)}>Annuler</button>
      </div>}
      {r.trip&&<button className={css.cancel} onClick={()=>game.registerSite(0)}>{r.trip.order?'Abandonner le contrat':'Abandonner le relevé en cours'}</button>}
      {r.reports.length===20&&<p>Registre complet · Les vingt observations sont archivées.</p>}
      <p className={css.note}>Coordonnées et marques de jeu indicatives. Les contrats SPEE ont leur propre progression. Les fiches de campagne détaillent les objectifs d’origine.</p>
      <details>
        <summary>Fiche du terrain et contrats · {contracts.length}</summary>
        <p>{site.rule}</p>
        {done?<><p>{site.apex}</p><p>{site.evolution}</p></>:<p>Dépose le relevé pour consulter le dossier complet.</p>}
        {done&&contracts.map(c=><div key={c.id} className={css.row}><b>{c.id}　{c.name}</b><p>{c.objective} · {c.honor}</p></div>)}
        {done&&archive&&<p>{archive.id}　{archive.name} · {archive.reward}</p>}
      </details>
      <details>
        <summary>Annexes et contrats transversaux</summary>
        {[...earthThreads,...earthContracts].filter(c=>!Number(c.site)).map(c=><p key={c.id}><b>{c.id}</b> {c.name}</p>)}
      </details>
    </div>
  </div>;
}

function Diagram({system,clock,called}:{system:StarSystem;clock:number;called:(b:StarNode)=>string}){
  const positions=stellarPositions(system,clock);
  return <svg viewBox="-180 -87 360 174" className={css.diagram} aria-label="Schéma orbital, distances comprimées">
    <g fill="none" stroke="#92e5df" strokeOpacity=".14">
      <path d="M-180 0H180M0 -87V87" strokeDasharray="3 5"/>
      {system.bodies.map((b,i)=><ellipse key={b.id} rx={24+i*135/system.bodies.length} ry={12+i*66/system.bodies.length}/>)}
    </g>
    <circle r="13" fill="#ffbf6a" opacity=".17"/><circle r="5" fill="#ffdc99"/>
    {system.bodies.map((b,i)=>{
      const p=positions.get(b.id)!,a=Math.atan2(p.z,p.x);
      return <g key={b.id} transform={'translate('+Math.cos(a)*(24+i*135/system.bodies.length)+' '+Math.sin(a)*(12+i*66/system.bodies.length)+')'}>
        <title>{called(b)}</title>
        {system.entry===b.id&&<circle r="9" stroke="#8ff5df" fill="none"/>}
        {b.kind==='station'?<rect x="-3" y="-3" width="6" height="6" fill="#9bfae4" transform="rotate(45)"/>:
          <circle r={b.kind==='moon'?2.4:4.2} fill={b.accent}/>}
      </g>;
    })}
  </svg>;
}
function Routes({game,f}:Props){
  const [id,choose]=useState(f.s.space?.interstellar?.systemId??'system-nivalis');
  const log=f.s.space!,system=starSystem(id)??STAR_SYSTEMS[0];
  const entry=system.bodies.find(b=>b.id===system.entry)!;
  const cost=starEntryCost(!!log.skiff),charge=log.interstellar?.charge??log.voyage?.charge??log.reserve??100;
  const delivery=log.charts?.freight?.aboard?consignment(log.charts.freight.aboard):undefined;
  const seen=log.charts?.observations??{};
  // The chart announces the port of entry. The rest is named by whoever goes and looks.
  const called=(b:StarNode)=>calledAs({...b,known:b.id===system.entry||identified(log,b.id)});
  return <div className={css.split}>
    <div className={css.list}>
      <FrontierRoutes selected={id} onSelect={choose} flight={log.interstellar} charts={log.charts}/>
      {delivery&&<button data-freight-target={delivery.target.system} onClick={()=>choose(delivery.target.system)}>
        Fret · {delivery.target.name}
      </button>}
      <small>{charted.length} systèmes répertoriés · {Object.keys(seen).length} relevés</small>
      {charted.map((s,i)=><button key={s.id} data-star-route={s.id} aria-pressed={s.id===system.id} onClick={()=>choose(s.id)}>
        <b>{index(i+1)}</b>{s.name}<span>{s.bodies.filter(b=>seen[b.id]).length}/{s.bodies.length}</span>
      </button>)}
    </div>
    <div className={css.page} key={id}>
      <div className={css.heading}><small>{system.sector}　/　{system.starClass}</small>
        <h2>{system.name}</h2>
        <code>{system.starName}　·　{system.bodies.length} destinations</code>
      </div>
      <Diagram called={called} system={system} clock={f.s.physical}/>
      <small>Orbites schématiques · Arrivée à {entry.name}</small>
      <p>{system.summary}</p>
      <button className={base.primary} disabled={charge<cost||log.interstellar?.systemId===system.id} data-spee-action="interstellar" onClick={()=>game.systemJump(system.id)}>
        {log.interstellar?.systemId===system.id?'Système actuel':charge<cost?'Recharge nécessaire':'Engager le transit'}　{cost} / {Math.floor(charge)} %
      </button>
      <p className={css.note}>Corrige la trajectoire au manche. K permet de retrouver le système solaire. Prévois 14 points pour le retour.</p>
      {system.bodies.map(b=><div key={b.id} className={css.row}>
        <small>{kinds[b.kind]}{b.id===entry.id?' · Arrivée':''}{seen[b.id]?' · '+age(f.jd,seen[b.id]):''}</small>
        <b>{called(b)}</b>{seen[b.id]&&<p>{b.summary}</p>}
        <PlateLine game={game} f={f} body={b}/>
      </div>)}
    </div>
  </div>;
}

export function StellarHud({game,f,pad}:Props&{pad:ReactNode}){
  const log=f.s.space!,flight=log.interstellar!,info=starInfo(flight);
  const {system,target,speed,range,surface,bearing,pitch,traffic,station,returning}=info;
  const fight=!!f.duel?.fight,beacon=courier(log);
  const berthed=flight.mode==='docked',job=log.charts?.contract,offer=stationJob(log);
  const stock=log.charts?.freight,load=stock?.aboard?consignment(stock.aboard):undefined;
  const goal=job&&chartObject(job.sampled?job.station:job.object);
  const labels={docked:'À quai',coast:'Vol libre',jump:'Hypersaut',boost:'Hyperespace',transit:returning?flight.origin?'Retour · '+starSystem(flight.origin.systemId)?.starName:'Retour solaire':'Transit',brake:'Freinage'};
  const action=(id:StarAction|'scan'|'job'|'abandon',key:string,label:string,disabled=false)=>
    <button disabled={disabled} data-star-action={id} onClick={e=>{game.stellar(id);e.currentTarget.blur();}}>{key&&<kbd>{key}</kbd>}{label}</button>;
  const duel=f.duel&&<StarDuelHud duel={f.duel} zoom={()=>game.duelZoom()} challenge={()=>game.challenge()} flee={()=>game.stellar('boost')} sweep={()=>game.stellar('scan')} fire={down=>game.inputs.hold('KeyR',down)} launch={kind=>game.launch(kind)}/>;
  const damage=f.damage&&<StarDamageHud damage={f.damage} fight={fight} mend={()=>game.mend()}/>;
  // A duel leaves the glass to its own instruments.
  if(fight)return <>{duel}{damage}{pad}</>;
  return <>
    <SpaceGlass game={game}/>
    <div className={base.mission+' '+css.helm}>
      <div className={base.eyebrow}>{system.name}</div>
      <h2>{labels[flight.mode]}</h2>
      {f.s.pursuit?.receipt&&<small data-reserve-receipt="orbit">Bilan au hangar{!flight.leg&&!berthed?' · H pour le retour solaire':''}</small>}
      {load&&<small>Fret · {load.count} {load.item} · {load.target.name} / {load.target.port}</small>}
      {f.mission&&!f.mission.here&&<MissionLine mission={f.mission}/>}
      <select aria-label="Destination locale" data-spee-action="stellar-target" value={target.id} disabled={!!flight.leg||berthed}
        onChange={e=>{game.stellarTarget(e.currentTarget.value);e.currentTarget.blur();}}>
        {system.bodies.map(b=><option key={b.id} value={b.id}>{log.charts?.observations[b.id]?'✓ ':''}{calledAs({...b,known:identified(log,b.id)})}</option>)}
      </select>
      <div className={base.bearing}><span style={{transform:'rotate('+bearing+'rad)'}}>↑</span>{units(surface)}　{degrees(pitch)}</div>
      {flight.leg?<><progress max="1" value={info.progress}/><small>{info.eta.toFixed(1)} s</small></>:<small>{kinds[target.kind]} · {log.charts?.observations[target.id]?'Relevé acquis':'À étudier'}</small>}
      {goal&&<small>Contrat · {goal.name}</small>}
    </div>
    <div className={base.telemetry+' '+css.data} data-recovery={beacon?'near':undefined}>
      <SpeedDisplay speed={speed}/>
      <small>Énergie · {Math.floor(flight.charge)} %</small>
      {!flight.leg&&flight.charge<100&&<button data-star-action="cell" disabled={!cellCount()} onClick={()=>game.drive('cell')}>Cellule ×{cellCount()}</button>}
      {stock&&stock.delivered.length>stock.used&&<button data-star-action="freight-cell"
        disabled={flight.mode!=='coast'||flight.charge>75} onClick={()=>game.useFreight()}
        title="Utilisable en vol libre à 75 % de charge ou moins">Bon de fret +25 % ×{stock.delivered.length-stock.used}</button>}
      <small>Trafic · {traffic.length}</small>
      <RescueChannel log={log} call={()=>game.distress()}/>
      {traffic.slice(0,2).map(p=><small key={p.id}>{p.label} · {units(p.range)}</small>)}
    </div>
    <div className={base.prompt+' '+css.centre}>
      {flight.warning&&!(beacon&&flight.warning.startsWith('SOS reçu'))&&<strong role="status">{flight.warning}</strong>}
      {log.free&&starLanding(flight)&&flight.mode!=='boost'&&planetaryDestinationV1(target.id)&&<button data-star-action="sites" onClick={()=>game.directoryMode('sites')}><kbd>1</kbd>Carnet de surface</button>}
      {starLanding(flight)&&<button data-star-action="land" onClick={()=>game.exo('land')}><kbd>N</kbd>Descendre sur {calledAs({...target,known:identified(log,target.id)})}</button>}
      {!flight.leg&&station&&!berthed&&(info.canDock?action('dock','E','Amarrer'):range<8000&&<small>Approche du quai · Face au sas, sous {units(35)}/s</small>)}
      {berthed&&<>
        {job?job.station===flight.target&&job.sampled?action('job','','Déposer le rapport · +35 %'):
          <><small>{job.sampled?'Livrer à ':'Scanner puis revenir · '}{goal?.name}</small>{action('abandon','','Annuler le contrat')}</>:
          offer?action('job','','Relever '+offer.name):<small>Station visitée · Mission accomplie</small>}
        <button data-star-action="enter" onClick={()=>game.station('enter')}><kbd>I</kbd>Entrer dans la station</button>
        {action('dock','E','Quitter le quai')}
      </>}
    </div>
    <div className={base.actions+' '+css.strip}>
      {f.canWalkDeck&&<button data-spee-action="walk-deck" onClick={()=>game.walkDeck()}>Passerelle à pied</button>}
      <button onClick={()=>game.command('view')}><kbd>V</kbd>Vue</button>
      {!berthed&&<>
        {!flight.leg&&action('boost','Espace',flight.mode==='boost'?'Couper':'Hyperespace')}
        {!flight.leg&&<button data-star-action="sweep" onClick={e=>{game.command('sweep');e.currentTarget.blur();}}><kbd>C</kbd>Scanner</button>}
        {action('jump','J',flight.leg?flight.mode==='transit'?'Inverser':'Interrompre':'Saut · '+info.cost+' %')}
        {f.far&&<button data-far-star onClick={e=>{game.starJump();e.currentTarget.blur();}} disabled={flight.charge<f.far.cost}><kbd>T</kbd>Vers {f.far.name} · {f.far.cost} %</button>}
        {!flight.leg&&action('scan','L','Relevé',range>surveyRange(target))}
        {!flight.leg&&action('brake','X','Frein')}
        {flight.mode!=='transit'&&action('return','K','Soleil')}
      </>}
    </div>
    {duel}{damage}
    {f.finds&&<StarFindHud finds={f.finds} busy={!!f.duel?.note} act={()=>game.tend()} fire={down=>game.inputs.hold('KeyR',down)} drop={()=>game.stellar('boost')}/>}
    <div className={base.instructions}>Z / W · Avancer　 Maj · Accélérer　 Flèches ou glisser · Orienter　 Page ↑ / ↓ · Monter, descendre　 , / . · Roulis</div>
    {pad}
  </>;
}

export function FieldSignal({f}:{f:Frame}){
  const p=f.planet?.state,t=f.register.trip;
  if(!p||!t||f.planet?.chart||f.paused||p.operation||p.recall)return null;
  if(!p.mask)return <div className={css.signal}><FieldWarnings r={f.register} player={p}/></div>;
  const cue=fieldReading(f.register,{...p,recall:undefined,dt:0});
  if(!cue)return null;
  const text=t.scanned?'Revenir à la coque':!p.onFoot?'Poser la navette':cue.blocked?'Accès obstrué':cue.ready?
    cue.site.kind==='inscribe'?'L · Inscrire':cue.site.kind==='absence'?'L · Documenter':'L · Relever':cue.close?'Viser la marque':'Rejoindre le repère';
  return <div className={css.signal} data-field-signal={cue.ready?'ready':t.scanned?'return':'approach'}>
    <b><span style={{transform:'rotate('+cue.bearing+'rad)'}}>↑</span> {cue.objective||text} · {distance(cue.metres)}</b>
    <FieldWarnings r={f.register} player={p}/>
    {f.registerWarning&&<small>Registre en mémoire uniquement</small>}
  </div>;
}
