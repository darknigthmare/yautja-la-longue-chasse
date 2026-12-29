"use client";
import {TownSearch} from './TownSearch';
import {MaskSignal,maskAction} from './MaskSignal';
import {useEffect, useRef, useState} from 'react';
import {CivicPanel} from './CivicPanel';
import {ConvoyHud} from './ConvoyHud';
import {SpeederHud} from './SpeederHud';
import {RaceHud} from './RaceHud';
import {TrialHud} from './BayBook';
import {ClanWatchHud} from './ClanWatchHud';
import {HullWalkHud} from './HullWalkHud';
import {wingGravity} from './shipLife';
import {LevelSurvey,Itinerary,Compass,Forecast,Icon,Logbook,PhotoControls,Preferences,Sensor} from './InstrumentPanel';
import {ExpeditionAtlas,FieldSignal} from './ExpeditionAtlas';
import {EarthEntry,PlanetHud} from './PlanetHud';
import {Expedition, type Frame} from './Expedition';
import {MONACO, VERDANT, SITES, type GeoPoint} from './geo';
import {hasBodyDEM,BODY_DEM_CREDIT} from './bodyDEM';
import {BODY} from './solar';
import {WORLD_SITES,surfaceSun} from './worlds';
import {allowedInsertion,releaseHeight} from './spaceflight';
import {Transit,SurveyMap,duration} from './SurveyPanel';
import {course} from './cruise';
import {resolveSite, RIVIERA, VIADUCT, skiffOnly, stops, stopCount} from './places';
import {createSpeeStore} from './storage';
import {hasOSM,localMaps,localRegions,osmRegion} from './osm';
import {loadMaps} from './mapDepot';
import {MapImport} from './MapImport';
import SolarPanel, {utc} from './SolarPanel';
import {SourcesOSM} from './SourcesOSM';
import {StreetMap} from './StreetMap';
import {expeditionHull} from './hull';
import {EVA_CAPACITY,createSpeeState, phaseNames as phases, type Action, type Phase} from './simulation';
import {BoardingHud} from './BoardingHud';
import {StationInteriorHud} from './StationInteriorHud';
import {ExoHud} from './ExoHud';
import {ExoHuntBook} from './ExoHuntBook';
import {TrophyHud} from './TrophyHud';
import {BenchPanel} from './RitesHud';
import {exoWorldOf} from './exoHuntSession';
import {SpaceHud,GroundTools,GroundScale,ImageryCredit,ImageryPanel} from './SpaceHud';
import {clanPlace} from './clanDeck';
import {SiegeHud} from './SiegeHud';
import {WarCouncil} from './WarHud';
import {ArenaCouncil,ArenaResultPanel} from './ArenaHud';
import {ReserveAirHud,ReserveCouncil,ReserveReportPanel} from './ReserveHud';
import {FieldKitPanel} from './FieldKitPanel';
import {helm} from './space';
import Archives from './Archives';
import css from './SpeeMode.module.css';

const modes={ship:'Vaisseau',pod:'Capsule',drop:'Harnais'};
const desc={ship:'Vol libre à 42 m minimum · pose manuelle',pod:'Largage à 15 600 m · récupération au treuil',drop:'Saut à 3 600 m · rétropropulsion et treuil'};
const biomes={forest:'Forêt',desert:'Désert',ice:'Terres polaires',grass:'Prairie',mountain:'Montagne',wetland:'Zone humide'};
const back:Partial<Record<Phase,string>>={cockpit:'Se lever',launch:'Annuler le départ',orbit:'Regagner le hangar',flight:'Remonter',descent:'Interrompre',landing:'Reprendre le vol',landed:'Décoller',docking:'Annuler',release:'Remonter',recall:'Annuler le rappel',fall:'Extraction directe'};
const coords=({lat,lon}:GeoPoint)=>Math.abs(lat).toFixed(5)+'° '+(lat<0?'S':'N')+'   '+Math.abs(lon).toFixed(5)+'° '+(lon<0?'O':'E');
const measure=(m:number)=>m>=10000?Math.round(m/1000).toLocaleString('fr-FR')+' km':Math.round(m).toLocaleString('fr-FR')+' m';
const errorText=(e:unknown)=>e instanceof Error?e.message:'Impossible de démarrer la scène 3D.';
type View={f:Frame;game:Expedition};

function Insignia() {
  return <svg viewBox="0 0 46 46" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <circle cx="23" cy="23" r="13"/><ellipse cx="23" cy="23" rx="23" ry="6.8" transform="rotate(-35 23 23)"/>
    <path d="M23 1v9m0 26v9M4 23h6m26 0h6M16 24l7-10 7 10-7-3z" />
  </svg>;
}
function AtlasLegend({game}:{game:Expedition}){
  const element=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    game.orbitLegend(element.current);
    return ()=>game.orbitLegend(null);
  },[game]);
  return <div className={css.orbitLegend} ref={element} aria-hidden="true"/>;
}

function Atlas({f,game}:View) {
  const {s,site,id,spec}=f;
  const earth=id==='earth';
  const date=f.osm?osmRegion(site)?.date:undefined;
  const travel=!earth&&(s.location==='earth'&&!s.visited||s.location!=='earth'&&s.visited)&&['orbit','hangar','cockpit'].includes(s.phase)?
    course(s.location,s.location==='earth'?id:'earth',f.jd):null;
  const arrival=travel&&s.location==='earth'?f.jd+travel.duration/86400:null;
  const [adding,setAdding]=useState(false);
  const local=localRegions.get(site.id);
  const close=()=>{setAdding(false);game.setBusy(false);};
  const [map,setMap]=useState(true);
  const [detail,setDetail]=useState(1);
  const [locating,setLocating]=useState(false);
  const free=site.id.includes('@');
  const chart=s.phase==='space',unplanned=f.unplanned&&f.canPlan;
  const probe=f.canPlan&&f.probe;
  const start=f.atlas?(f.started?'Reprendre · '+phases[s.phase]:'Rejoindre le hangar'):f.prompt;
  return <>
    {adding&&<MapImport close={close} select={next=>{close();game.select(next);}}/>}
    <section data-atlas-block className={css.planner} inert={adding}>
      <div className={css.eyebrow}>Système solaire <i/> {earth?'03':s.location===id?'En orbite':'Mission'}</div>
      <h1>{BODY[id].name}</h1>
      <div className={css.scale}>{earth?'WGS84':'Surface'} <b>·</b> Échelle 1:1</div>
      <div className={css.rule}/>
      <div className={css.siteHeading}>
      <label htmlFor="spee-site">{chart?'Cible du vol libre':f.canPlan?'Site de reconnaissance':'Destination en cours'}</label>
      {earth&&(f.canPlan||chart)&&<button title="Registre des Anciens · Y" data-spee-action="register" onClick={()=>game.directoryMode('earth')}>Registre</button>}
      {earth&&f.canPlan&&<button aria-label="Importer un quartier OSM" onClick={()=>{game.setBusy(true);setAdding(true);}}>+ OSM</button>}
      {(f.canPlan||chart)&&<button aria-label="Saisir des coordonnées" aria-expanded={locating} onClick={()=>setLocating(!locating)}>{locating?'Fermer':'GPS'}</button>}</div>
      {locating&&<form className={css.locator} onSubmit={e=>{
        e.preventDefault();
        const data=new FormData(e.currentTarget);
        game.probe({lat:Number(data.get('lat')),lon:Number(data.get('lon')),altitude:0});
        setLocating(false);
      }}>
        <input aria-label="Latitude" placeholder="Lat. ±90°" type="number" step="any" name="lat" min="-90" max="90" required/>
        <input aria-label="Longitude" placeholder="Lon. ±180°" type="number" step="any" name="lon" min="-180" max="180" required/>
        <button type="submit">Viser</button>
      </form>}
      {earth&&(f.canPlan||chart)&&!locating&&<TownSearch point={f.position} onPick={p=>game.probe({...p,altitude:0})}/>}
      <select id="spee-site" value={chart||unplanned||probe?'':site.id} disabled={!f.canPlan&&!chart} onChange={e=>{
        game.select(resolveSite(e.target.value)!);e.target.blur();
      }}>
        {(chart||unplanned||probe)&&<option value="" disabled>{chart?'Viser un repère':probe?'Point visé':'Sans destination'}</option>}
        {free&&<option value={site.id}>{site.name}</option>}
        {earth&&<optgroup label="Missions régionales"><option value="viaduc">{VIADUCT.name}{s.reports.includes('viaduc/survey')?'  ✓':''}</option><option value="riviera">{RIVIERA.name}{s.reports.includes('riviera/survey')?'  ✓':''}</option></optgroup>}
        {earth&&!!localMaps.size&&<optgroup label="Quartiers importés">{[...localMaps.values()].map(p=>
          <option value={p.id} key={p.id}>{p.name}{(s.reports.includes(p.id+'/survey')||s.reports.includes(p.id+'/trail'))?'  ✓':''}</option>)}</optgroup>}
        {(earth?SITES:WORLD_SITES.filter(p=>p.bodyId===id)).map(p=><option value={p.id} key={p.id}>{p.name}{(s.reports.includes(p.id+'/survey')||s.reports.includes(p.id+'/trail'))?'  ✓':''}</option>)}
      </select>
      <div className={css.coordinates}><Icon id="marker"/>{coords(f.position)}</div>
      {earth&&<GroundTools game={game} f={f}/>}
      {!chart&&<>
      {!probe&&unplanned?<small>Choisis un repère de vol ou décolle sans destination.</small>:f.probe?<div className={css.probe}>
        {f.canPlan&&<small>{!earth?(hasBodyDEM(id)?'Relief mesuré':'Relief simulé')+' · longitude positive à l’est':f.custom?hasOSM(f.custom)?'Emprise OSM · pose sur aire sûre proche':f.custom.id.endsWith('~8')?'Relief du vol libre · rive estimée':'Point GPS classique · terrain simulé':'Eau ou côte incertaine · pose indisponible'}</small>}
        <button className={css.nearest} onClick={()=>game.select(f.canPlan?f.probe!:site)}>
          {f.canPlan?earth?'Site proche · '+f.probe.name:'Centrer sur '+f.probe.name:'Recentrer sur '+site.name} ↗</button>
      </div>:<div className={css.local}>
        {!earth?<span>{spec.temperature} K · {BODY[id].gravity.toLocaleString('fr-FR',{maximumFractionDigits:4})} m/s²</span>:
          f.osm?<><span>OpenStreetMap · {date&&date!=='inconnue'?date.slice(0,4):'local'}</span><button aria-pressed={map} onClick={()=>setMap(!map)}>Plan</button></>:
          <span>{biomes[site.biome]} · {site.fictional?'Île fictive':free?'Point libre':'Repère régional'}</span>}
        <small>{!earth?spec.composition+' · '+spec.hazard:f.elevation!==undefined?f.elevationSource+' · maille '+f.resolution+' m · ≈ '+Math.round(f.elevation)+' m mer':f.osm?'Altitude inconnue · sol plat':'Secteur simulé de 700 × 700 m'}</small>
        <small>{utc(f.jd).slice(11)} UTC · {f.daylight?'Jour':'Nuit'} · Orbite {measure(s.orbitHeight)}</small>
        {f.osm&&f.canPlan&&<small className={css.padNote} data-spee-pad={f.pad?'safe':'blocked'}>{!f.pad?'Aucune aire dégagée · Vise un autre point':
          f.conflict?f.conflict+' · Pose décalée de '+measure(Math.hypot(f.pad.x,f.pad.z)):'Aire de pose dégagée · Rayon 9 m'}</small>}
        {!earth&&<small>Relief simulé{travel?' · Vol '+duration(travel.duration):''}</small>}
        {arrival&&<small>Arrivée {utc(arrival).replace('T',' ')} UTC · {surfaceSun(site,arrival).y>0?'Jour':'Nuit'}</small>}
      </div>}
      {!probe&&!unplanned&&f.canPlan&&!f.spec.vacuum&&<Forecast f={f} game={game} key={site.id}/>}
      {f.refusal&&<small role="alert">{f.refusal}</small>}
      {!probe&&!unplanned&&f.canPlan&&<div className={css.insertion}>
        <div className={css.siteHeading}><label>Insertion</label>
        <button aria-pressed={s.realtime} onClick={()=>game.realtime()}>{s.realtime?'Temps réel ×1':'Temps accéléré'}</button></div>
        <div className={css.chips}>{(['ship','pod','drop'] as const).map(mode=>
          <button key={mode} aria-pressed={s.insertion===mode} data-insertion={mode} disabled={!!allowedInsertion(id,mode)||skiffOnly(site.id)&&mode!=='ship'} title={allowedInsertion(id,mode)??undefined} onClick={()=>game.plan(mode)}>{modes[mode]}</button>)}</div>
        <small>{site.id==='viaduc'?'Deux niveaux · R à pied · Extraction au treuil':site.id==='riviera'?'3 balises · Marche ou vol entre les escales':site.id===VERDANT.id?'N au sol · Activer les pistes croisées':earth?desc[s.insertion]:s.insertion==='ship'?'Pilotage libre · Trois prélèvements au sol':'Largage à '+measure(releaseHeight(id,s.insertion))+' · Treuil'}</small>
        {f.manualPlan&&<button data-spee-action="guided" aria-pressed={f.guided} onClick={()=>game.guidedMode()}>
          {f.guided?'Approche assistée · passer en manuel':'Pilotage manuel · activer le guidage'}</button>}
        {allowedInsertion(id,'drop')&&<small>Harnais interdit · Pression ou chaleur excessive</small>}
      </div>}
      <button className={css.primary} data-spee-action="interact" onClick={()=>game.command('interact')}>
        <kbd>E</kbd>{probe?(f.custom?'Choisir ce point':'Garder la destination'):start}<span>›</span>
      </button>
      {!f.atlas&&!s.visited&&<button className={css.secondary} onClick={()=>game.command('back')}><kbd>X</kbd>{s.location==='earth'?'Regagner le hangar':'Retour vers la Terre'}</button>}
      </>}
    </section>
    {!chart&&!unplanned&&!f.probe&&f.osm&&map&&<div className={css.overview} data-riviera={skiffOnly(site.id)}>
      <StreetMap site={site} detail={detail} overview bridge={f.bridge} level={f.level} objective={f.objective} districts={f.districts} target={s.waypoint} verified={s.verified}
        ship={!f.canPlan?s.ship:undefined} player={!f.canPlan&&s.phase==='foot'?s.player:undefined} goal={f.canPlan?f.pad??undefined:undefined} onProbe={f.canPlan&&!local&&!skiffOnly(site.id)?point=>game.probe(point):undefined}/>
      <button className={css.mapZoom} aria-label="Zoom du plan OSM" onClick={()=>setDetail(detail===1?3:detail===3?8:1)}>×{detail}</button>
    </div>}
    <div data-atlas-block className={css.zoom}>
      <button aria-label="Rapprocher" onClick={()=>game.zoom(.66)}>+</button>
      <button aria-label="Éloigner" onClick={()=>game.zoom(1.5)}>−</button>
      <button aria-label="Recentrer sur la destination" onClick={()=>chart?game.atlas():game.select(site)}>◎</button>
    </div>
    <GroundScale f={f}/>
    <footer data-atlas-block className={css.orbitFooter}>
      <div><small>Altitude de vue</small><strong>{measure(f.altitude)}</strong></div>
      <span>{f.mapWarning||f.warning||(!f.ready?'Chargement des cartes NASA…':'Glisser pour tourner · Cliquer pour sonder · Molette pour zoomer')}</span>
      <small>{f.osm&&!f.probe?'© OpenStreetMap contributors · ODbL':earth?'NASA / Web WorldWind · GeoNames CC BY 4.0':'NASA / JPL · Simulation'}</small>
    </footer>
  </>;
}

function Pad({game,flight,leap,space}:{game:Expedition;flight:boolean;leap?:string;space?:boolean}) {
  const hold=(key:string,name:string,label:string)=><button aria-label={name}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);game.inputs.hold(key,true);}}
    onPointerUp={()=>game.inputs.hold(key,false)} onLostPointerCapture={()=>game.inputs.hold(key,false)}
    onPointerCancel={()=>game.inputs.hold(key,false)}>{label}</button>;
  return <div className={css.pad}>
    {hold('KeyW','Avancer','▲')}{hold('KeyA','Gauche','◂')}{hold('KeyS','Reculer','▼')}{hold('KeyD','Droite','▸')}
    {space?<>{hold('ShiftLeft','Accélérer','⇈')}{hold('PageUp','Monter','＋')}{hold('PageDown','Descendre','−')}</>:flight?<>{hold('Space','Monter','＋')}{hold('KeyC','Descendre','−')}</>:<>{hold('ShiftLeft','Courir','⇈')}{leap&&hold(leap,'Bondir','⤒')}</>}
  </div>;
}

function Hud({f,game}:View) {
  if(f.siege)return <SiegeHud s={f.siege} act={c=>game.warCall(c)} pad={<Pad game={game} flight={false}/>}/>;
  if(f.table)return <WarCouncil t={f.table} call={c=>game.tableCall(c)}/>;
  if(f.bench)return <BenchPanel tools={game.tools()} bench={f.bench} call={a=>game.benchCall(a)} show={game.benchShow}/>;
  if(f.pit)return f.pit.result?<ArenaResultPanel result={f.pit.result} call={c=>game.arenaCall(c)}/>:<ArenaCouncil call={c=>game.arenaCall(c)} register={f.pit.register} warning={f.pit.warning}/>;
  if(f.hall)return f.hall.report?<ReserveReportPanel report={f.hall.report} call={c=>game.reserveCall(c)}/>:<ReserveCouncil call={c=>game.reserveCall(c)} register={f.hall.register} warning={f.hall.warning} refusal={f.hall.refusal}/>;
  const {s}=f, p=s.phase, foot=p==='foot', flying=p==='flight', walk=p==='hangar'||foot;
  if(p==='hangar'&&s.bay?.trial)return <TrialHud bay={s.bay} call={game.trial}/>;
  if(s.hullWalk)return <><HullWalkHud game={game} f={f}/><Pad game={game} flight/></>;
  if(p==='space'&&f.s.space?.boarding)return <BoardingHud log={f.s.space} act={cmd=>game.board(cmd)} pad={<Pad game={game} flight={false}/>}/>;
  if(p==='space'&&f.s.space?.interior)return <StationInteriorHud log={f.s.space} onAction={a=>game.station(a)} pad={<Pad game={game} flight={false}/>}/>;
  if(f.chamber&&(f.chamber.hall||f.chamber.map||f.chamber.district))return <CivicPanel data={f.chamber} ask={game.chamber} pad={<Pad game={game} flight={false}/>}/>;
  if(f.chamber?.driver)return <ConvoyHud r={f.chamber.driver} act={()=>game.knock()} stop={game.motorStop}
    look={()=>game.command('view')} first={!s.third} hold={game.raceKey}/>;
  if(f.chamber?.street.machine?.mounted)return <SpeederHud r={f.chamber.street.machine}
    act={()=>game.knock()} look={()=>game.command('view')} map={()=>game.chamber({do:'guide'})} first={!s.third} hold={game.raceKey}/>;
  if(f.race&&s.racing?.run)return <RaceHud run={s.racing.run} info={f.race} ask={game.race} view={()=>game.command('view')} hold={game.raceKey}/>;
  if(p==='space'&&f.reserve?.fall)return <><ReserveAirHud r={f.reserve} command={game.command}/><Pad game={game} flight={false}/></>;
  if(p==='space'&&f.s.space?.exo)return <ExoHud trail={f.trail} sign={v=>game.ritualAction(v)} field={f.field} visor={f.visor} s={f.s} companion={f.companion} skip={game.skipOuting} rites={f.rites} reserve={f.reserve} arena={f.arena} clash={f.clash} retreat={game.soundRetreat} council={game.askArena} home={f.home} street={f.chamber?.street} guide={()=>game.chamber({do:'guide'})} knock={game.knock} event={f.event} wrath={f.wrath} climate={f.climate} mission={f.mission} errand={{act:()=>game.errand(),close:game.leaveMemory}} call={f.call} ruins={f.ruins} stela={()=>game.stela()} gear={f.gear} camp={f.camp} wild={f.wild} mount={f.mount} hound={f.hound} party={f.party} banned={f.banned} defy={game.defy} fires={game} harvest={()=>game.harvest()} consult={action=>game.consult(action)} hunt={f.hunt} wrist={f.wrist} gauntlet={game.gauntlet} hunter={a=>game.hunter(a)} hold={down=>game.inputs.hold('KeyE',down)} pull={(key,down)=>game.inputs.hold(key,down)} act={a=>game.exo(a)} view={()=>game.command('view')} pad={<Pad game={game} flight={!f.s.space.exo.onFoot} leap={f.hunt?'KeyN':'Space'}/>} leap={f.leap}/>;
  if(p==='space')return <SpaceHud f={f} game={game} pad={<Pad game={game} flight space={!f.s.space?.berth&&!f.duel?.fight}/>}/>;
  if(f.crossing) return <Transit game={game} f={f}/>;
  const crossing=!!f.bridge&&foot;
  const regional=s.siteId==='riviera', field=regional&&(foot||flying||p==='landed');
  const eva=f.id!=='earth'&&foot;
  const sensors=!foot||s.mask;
  const cockpit=p==='cockpit'||flying&&f.firstPerson;
  const capsule=p==='fall'&&s.insertion==='pod';
  const transit=['ascent','descent','docking','fall'].includes(p);
  const aboard=['hangar','cockpit','launch','docking'].includes(p);
  function button(action:Action|'face:drop',key:string,name:string,active?:boolean,disabled=false) {
    return <button data-spee-action={action} aria-pressed={active} disabled={disabled}
      onClick={e=>{game.command(action);e.currentTarget.blur();}}><kbd>{key}</kbd>{name}</button>;
  }
  const jump=foot&&!s.tracker&&!eva&&!f.osm&&Math.abs(s.player.x)<3.5&&Math.abs(s.player.z-21)<4&&s.player.y<.5
    && (21-s.player.z)*Math.cos(s.yaw)<0;
  const heading=String(Math.round(s.yaw*180/Math.PI+360)%360).padStart(3,'0');
  const probing=!!f.rescue&&s.insertion!=='pod'&&!s.auto&&!s.vertical;
  return <>
    {sensors&&(foot||flying)&&<Compass f={f}/>}
    {foot&&<Sensor f={f}/>}
    <div className={css.mission} data-region={field||crossing}>
      <div className={css.eyebrow}>{aboard?'Clan Ship':crossing?'Larvotto · '+stopCount(s.verified)+' / 2':field?'Riviera · '+stopCount(s.verified)+' / 3':f.id==='earth'?f.site.name:BODY[f.id].name+' · '+f.site.name}</div>
      <h2>{p==='hangar'&&clanPlace(s.player)?clanPlace(s.player):p==='descent'&&f.spec.vacuum?'Descente orbitale':phases[p]}</h2>
      {sensors&&!s.underway&&f.distance!==null&&!f.aboard?.goal&&!f.aboard?.at&&<div className={css.bearing} data-spee-bearing={f.bearing}>
        <span style={{transform:'rotate('+f.bearing+'rad)'}}>↑</span>
        {f.remaining!==undefined?measure(f.remaining):f.distance.toFixed(1)+' m'} · {crossing?(s.observed?'Treuil':s.verified?'Sous le pont':'Tablier'):foot?(s.observed||f.stopDone||!s.supply?(s.insertion==='ship'?'Rampe':s.insertion==='pod'?'Capsule':'Extraction'):eva?'Dépôt '+(s.samples+1):s.tracker?'Indice '+(s.traces+1):regional?stops[s.waypoint]:f.osm?'Balise':'Faune'):flying&&regional?stops[s.waypoint]:flying||p==='fall'?'Aire de pose':s.visited?'Borne de rapport':'Siège pilote'}
      </div>}
      {foot&&<MaskSignal info={f.visor}/>}
      {f.osm&&foot&&!s.mask&&<small className={css.attribution}>© OpenStreetMap contributors</small>}
      {foot&&f.sortieMessage?<small role="status">{f.sortieMessage}</small>:foot&&!s.mask&&!f.visor?.id&&<small>Visage nu</small>}
      {foot&&s.mask&&<div className={css.charge}><meter min="0" max="100" value={s.charge} aria-label="Charge"/> {Math.round(s.charge)} %</div>}
      {eva&&<>
        <div className={css.charge}><meter low={180} optimum={EVA_CAPACITY} min="0" max={EVA_CAPACITY} value={s.supply} aria-label="Réserve EVA"/> EVA {Math.ceil(s.supply/EVA_CAPACITY*100)} %</div>
        <small data-spee-samples={s.samples}>Prélèvements · {s.samples} / 3</small>
      </>}
      {(p==='cockpit'||p==='launch')&&<small>{s.space?.free?s.space.mark?'Repère · '+f.site.name:'Vol libre · Sans destination':f.site.name+' · '+modes[s.insertion]}</small>}
      {p==='docking'&&<small>Retour · {Math.round(s.progress*100)} % · ×{f.elapsedRate}</small>}
      {p==='launch'&&<small>Sortie · {Math.abs(s.ship.z).toFixed(1)} m · ×1</small>}
      {s.reports.length>0&&p==='hangar'&&<small>Rapports déposés · {s.reports.length}</small>}
    </div>
    {p==='hangar'&&<ClanWatchHud game={game} f={f} reportName={reportName}/>}
    {crossing&&sensors&&<LevelSurvey f={f}/>}
    {field&&sensors&&<Itinerary f={f} game={game}/>}
    {eva&&<SurveyMap f={f}/>}
    {sensors&&f.osm&&(foot||flying)&&<div className={css.minimap} data-region={regional||crossing}>
      <StreetMap site={f.site} player={foot?s.player:s.ship} yaw={s.yaw} goal={f.goal} ship={s.ship} shipYaw={foot?0:s.yaw}
        pickup={f.pickup??undefined}
        bridge={f.bridge} level={f.level} objective={f.objective} districts={f.districts} target={s.waypoint} verified={s.verified} route={f.route} onTarget={flying&&regional?i=>game.stop(i):undefined}/>
    </div>}
    {!aboard&&sensors&&<div className={css.telemetry}>
      <small>{f.clearance!==null?'Hauteur sol':'Altitude'}</small><strong>{measure(f.clearance??f.altitude)}</strong>
      <small>{coords(f.position)}</small>
      {field&&f.district&&<small>Proche · {f.district.name}</small>}
      {(walk||flying)&&<small>Cap {heading}° · {f.firstPerson?'Vue subjective':'Vue externe'}</small>}
      {f.clearance!==null&&<small>{f.elevation===undefined?f.osm?'Sol plat':'Relief simulé':f.elevationSource+' · '+measure(f.altitude)+' mer'}</small>}
      {!f.spec.vacuum&&(flying||foot)&&<small className={css.meteo} data-spee-weather={f.conditions.kind}>{f.conditions.name} · {Math.round(f.conditions.temperature-273.15)} °C</small>}
      {flying&&!f.spec.vacuum&&<small>Rafales {Math.round(f.conditions.gust*3.6)} km/h</small>}
      {eva&&<small>{f.spec.vacuum&&f.conditions.temperature.toFixed(0)+' K · '}{f.air.gravity.toFixed(3)} m/s²</small>}
      {f.osm&&!foot&&!flying&&<small>© OpenStreetMap contributors</small>}
      {(transit||flying||p==='landing')&&<>
        {f.arc&&<small>Sol {Math.round(f.arc.speed)} m/s · {measure(f.arc.range)}</small>}
        <small>Vᵧ {s.vertical.toFixed(1)} m/s · ×{f.elapsedRate}</small>
        <small>{(f.air.pascal/100).toFixed(1)} hPa · {f.air.sound?(Math.abs(s.vertical)/f.air.sound).toFixed(2)+' Mach':'Vide'}</small>
        <small>Échauffement {Math.round(s.heat)} %</small>
      </>}
    </div>}
    {sensors&&(foot||flying)&&<div className={css.cross} aria-hidden="true"/>}
    {f.gallery&&<TrophyHud wall={f.gallery}/>}
    <div className={css.prompt} data-cockpit={cockpit} aria-live="polite">
      {f.enabled?<button className={css.primary} data-spee-action="interact" onClick={e=>{game.command('interact');e.currentTarget.blur();}}>
        <kbd>E</kbd>{f.prompt}<span>›</span></button>:<strong>{jump?'Saute ou contourne le tronc':f.prompt}</strong>}
      {crossing&&!f.enabled&&<small>{s.auto?'Marche guidée · ×'+f.elapsedRate+' · F pour changer l’allure':s.observed?f.rescue?'R vers la sortie · H pour sonder':'R vers l’aire balisée':s.verified?'R vers le niveau inférieur':'R vers le tablier'}</small>}
      {walk&&!crossing&&!(p==='hangar'&&clanPlace(s.player))&&<small>{eva?(!s.supply?'Réserve épuisée · Retour de secours':s.observed?'Échantillons scellés · R pour revenir':s.auto?'Guidage actif · Déplace-toi pour reprendre la main':'R pour rejoindre le dépôt · E pour prélever'):s.walkFrom>=0?s.auto?'Marche guidée · ×'+f.elapsedRate+' · Déplace-toi pour reprendre la main':'Suis le tracé · R pour reprendre le guidage':f.cue&&!s.observed?s.tracker?'P pour passer à l’observation · Échap pour les lectures':'P pour suivre les empreintes':s.tracker?'Approche à moins de 7 m et regarde le sol':regional&&f.stopDone&&!s.observed?'Balise relevée · Rejoins le vaisseau ou continue à pied':foot?(s.observed?'Observation enregistrée · retour à bord':f.osm?'Vise la balise à moins de 23 m':'Observe la faune à moins de 23 m'):'Suis la flèche vers ton objectif'}</small>}
      {flying&&<small>{s.auto?regional?'Guidage · ×'+f.elapsedRate+' · F pour changer l’allure':'Retour automatique vers l’aire centrale':regional?'N pour la prochaine aire · R pour le guidage':'Espace pour monter · C pour descendre'}</small>}
      {transit&&<small>{p==='fall'&&s.abort?'Extraction demandée à la pose':p==='docking'?s.abort?'Éloignement du sas':'Caméra arrière':modes[p==='fall'?s.insertion:'ship']+' · '+Math.floor(s.physical)+' s simulées'}</small>}
      {capsule&&<small>Capsule · {Math.ceil(s.player.y-s.zone.y)} m du sol · {s.third?'Extérieur':'Hublot'} · Freinage final assisté</small>}
      {p==='release'&&<small>{f.id==='earth'?desc[s.insertion]:'Largage · '+measure(releaseHeight(f.id,s.insertion))}</small>}
      {eva&&<small data-solar-reading={s.solarCuts?.length??0}>{f.mining}</small>}
      {foot&&(s.observed||f.pickup!==undefined)&&f.rescue&&!s.auto&&<small>{f.rescue}</small>}
      {foot&&f.rescue&&f.pickup!==undefined&&!s.auto&&<small data-spee-pickup>{f.pickup?'Treuil possible · '+Math.ceil(f.pickupRange)+' m · Cap '+String(f.pickupBearing%360).padStart(3,'0')+'°':'Aucune verticale dégagée à proximité'}</small>}
      {['launch','winch','board','opening','recall','disembark'].includes(p)&&<progress max={1} value={s.progress}/>}
    </div>
    <div className={css.actions}>
      {p==='hangar'&&<button data-spee-action="equipment" onClick={()=>game.equipment()}><kbd>U</kbd>Atelier</button>}
      {f.gallery&&<button data-spee-action="trophies" onClick={()=>game.huntBook()}>{f.summoned?'L’ancien vous attend':'Chasses lointaines'}</button>}
      {p==='hangar'&&!s.visited&&!s.underway&&s.shipLife?.pressure!==0&&!s.shipLife?.cycle&&f.id==='earth'&&<button data-spee-action="carrier" onClick={()=>game.pilot('carrier')}>Vaisseau-mère</button>}
      {p==='cockpit'&&!s.space?.free&&f.id==='earth'&&<button data-spee-action="free" onClick={()=>game.pilot('free')}>Sans destination</button>}
      {(walk||flying||capsule)&&button('view','V','Vue')}
      {walk&&button('turn','B','Demi-tour')}
      {eva&&<>
        <button data-solar-action="dig" onClick={()=>game.mine('dig')}><kbd>N</kbd>Creuser</button>
        <button data-solar-action="tunnel" onClick={()=>game.mine('tunnel')}><kbd>J</kbd>Galerie</button>
        <button data-solar-action="carve" onClick={()=>game.mine('carve')}><kbd>O</kbd>Forage libre</button>
        <button data-solar-action="collapse" onClick={()=>game.mine('collapse')}><kbd>L</kbd>Éboulement</button>
      </>}
      {foot&&regional&&f.stopDone&&!s.observed&&button('field','N','Continuer à pied')}
      {foot&&s.walkFrom>=0&&<>
        {button('guide','R','Guidage',s.auto)}
        {s.auto&&button('fast','F',s.fast?'Temps réel':'Accélérer',s.fast)}
        {button('back','X','Quitter le trajet')}
      </>}
      {flying&&regional&&button('field','N','Escale')}
      {flying&&regional&&s.auto&&button('fast','F',s.fast?'Temps réel':'Accélérer',s.fast)}
      {foot&&s.siteId===VERDANT.id&&!s.wildlife&&!s.traces&&!s.observed&&button('field','N','Pistes croisées',false,!s.mask||!s.charge)}
      {crossing&&s.auto&&button('fast','F',s.fast?'Temps réel':'Accélérer',s.fast)}
      {foot&&s.walkFrom===-1&&<>
        {probing?<button data-spee-action="probe" onClick={e=>{game.command('recall');e.currentTarget.blur();}}><kbd>H</kbd>Sonder</button>
          :button('recall','H',s.insertion==='pod'?'Récupération':'Rappel',undefined,!!f.rescue)}
        {button('jump','Espace','Sauter')}{button('thermal','T','Thermique',s.thermal,!s.mask||!s.charge||!s.supply)}
        {!!f.clues.length&&!s.observed&&s.traces<3&&button('tracker','P','Pisteur',s.tracker,!s.mask||!s.charge)}
        {button('cloak','G','Camouflage',s.cloak,!s.mask||!s.charge||!s.supply)}
        {!eva&&(!f.visor||f.visor.id)&&button('mask','M',f.visor?maskAction(f.visor):'Masque',s.mask,!!f.visor?.operation)}
        {!eva&&f.visor?.id&&f.visor.location!=='ground'&&button('face:drop','Maj M','Déposer',false,!!f.visor.operation)}
      </>}
      {(flying||eva||crossing)&&button('guide','R','Guidage',s.auto)}
      {capsule&&<>{(['Space','KeyC'] as const).map((code,i)=><button key={code} data-pod-control={code}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);game.inputs.hold(code,true);}}
        onPointerUp={()=>game.inputs.hold(code,false)} onLostPointerCapture={()=>game.inputs.hold(code,false)}
        onPointerCancel={()=>game.inputs.hold(code,false)}><kbd>{i?'C':'Espace'}</kbd>{i?'Plonger':'Freiner'}</button>)}</>}
      {transit&&button('fast','F',s.fast?'Ralentir':'Accélérer',s.fast)}
      {back[p]&&!(p==='landed'&&s.observed)&&button('back','X',p==='fall'&&s.abort?'Maintenir la mission':back[p]!,p==='fall'||p==='recall'?s.abort:undefined)}
    </div>
    {(walk||flying)&&<>
      <div className={css.instructions}>ZQSD / WASD · Déplacement &nbsp; Maj · Sprint &nbsp; Flèches ou glisser · Regard</div>
      <Pad game={game} flight={flying||wingGravity(s)!==undefined}/>
    </>}
  </>;
}

function reportName(receipt:string) {
  const [id,result]=receipt.split('/');
  const site=resolveSite(id);
  const name=(site?.bodyId?BODY[site.bodyId].name+' · ':'')+(site?.name??id);
  if(result.startsWith('wild')||result.startsWith('sighting')) return name+' · '+(result.endsWith('0')?'Flanc clair':'Dos rayé')+(result.startsWith('wild')?' · Piste confirmée':' · Observation à vue');
  if(id==='viaduc'&&result!=='withdraw') return name+' · '+(result==='survey'?2:1)+' / 2 niveaux';
  if(id==='riviera'&&result!=='withdraw') return name+' · '+(result==='survey'?3:stopCount(Number(result.at(-1))))+' / 3 balises';
  if(result==='trail') return name+' · Piste complète et faune observée';
  if(result==='withdraw') return name+' · Retrait sans observation';
  if(!site?.bodyId) return name+' · Relevé effectué';
  return name+' · Prélèvements '+(result==='survey'?'3':result.slice(-1))+' / 3';
}

function Pause({game,f,onExit}:View & {onExit:()=>void}) {
  const [busy,setBusy]=useState(false);
  return <section className={css.overlay} role="dialog" aria-modal="true" aria-label="SPEE en pause">
    <div className={css.dialog}>
      <div className={css.eyebrow}>SPEE · {f.unplanned?'Vol libre':f.site.name}</div>
      <h2>Exploration en pause</h2>
      {f.mapWarning&&<p role="alert">{f.mapWarning} Les autres secteurs restent disponibles.</p>}
      {game.recordsWarning&&<p role="status">{game.recordsWarning}</p>}
      {f.problem&&<p role="alert">{f.problem}</p>}
      <div className={css.row}>
        {f.problem?<button disabled={busy} onClick={()=>void game.save()}>Réessayer la sauvegarde</button>:
          <button className={css.primary} disabled={busy} onClick={()=>game.resume()}>Reprendre</button>}
        <button disabled={busy} onClick={async()=>{if(f.problem||await game.exit()) onExit();}}>{f.problem?'Quitter sans enregistrer':'Retour au menu'}</button>
      </div>
      <Logbook f={f} game={game}/>
      <Preferences f={f} game={game}/>
      {f.id==='earth'&&<ImageryPanel f={f} game={game}/>}
      <details>
        <summary>Commandes et objectif</summary>
        <p>La Terre est protégée. Sur les autres mondes solides du système solaire, N creuse à pied et J perce une galerie. Le panneau de forage permet de provoquer un éboulement. Sur les mondes extérieurs, B perce ou prolonge le passage.</p>
        <p>En orbite d’une planète solide distante, N permet de descendre. E te fait passer de la navette au sol. À pied, G creuse. De retour en vol, N permet de reprendre de l’altitude. À quai, I ouvre le sas de la station et H te ramène à la cabine.</p>
        <p>À pied sur un monde lointain, tu chasses. F frappe aux lames, R tire au plasma, 6 lance ou tire votre seconde arme à distance (maintenus, certains tirs se chargent), Espace esquive. X analyse la bête visée et révèle son point faible, C lève le voile, T passe en vision thermique, H soigne à l’arrêt. Près d’un corps, maintiens E pour prélever le trophée. L ouvre le mur des trophées et les espèces. À la manette : gâchettes pour les armes, X pour esquiver, B pour analyser, LB pour le voile, RB pour la thermique, A maintenu pour le trophée.</p>
        <p>Y ouvre le Registre sur Terre ou la carte de la galaxie en vol spatial. Depuis l’orbite terrestre, Galaxie permet aussi de viser un site du Registre. Dans un autre système, E prend le quai, J engage le saut local, L relève la cible et K rejoint le Soleil.</p>
        <p>Pour rejoindre la baie depuis la navette, approche à moins de 3 km et presse U. R oriente le nez, X freine. Pilote jusqu’à 3,25 m du berceau. H lance le retour guidé.</p>
        <p>En vol libre, P ouvre la carte de la Terre. Sélectionne un point ou saisis ses coordonnées. F accélère le temps, X freine, R reprend le guidage et V change de vue. Depuis le vaisseau-mère, E rejoint le hangar. En navette, E lance la descente et H ramène au sas.</p>
        <p>Monde natal · P ouvre les territoires. Choisis Hunter Speeder pour retrouver la selle. Près de la machine, E donne les consignes puis permet de monter. Espace gère le fret au quai. Z ou W pousse vers le village, S vers la cité, Q ou A décale à gauche et D à droite. Freine avec E pendant l’essai. À l’arrêt, E permet de descendre hors des gués. V alterne entre le guidon et la vue arrière.</p>
        <p>Le plan du bord propose des trajets à pied. Un mouvement interrompt le guidage. Prends ton premier quart dans les quartiers. En capsule, V change la vue, Espace ralentit la descente et C demande la vitesse maximale autorisée. X prépare le retour.</p>
        <p>Monte par la rampe et assieds-toi aux commandes. E au siège lance la navette. Sans destination, tu prends la main dans l’espace. Une mission sélectionnée depuis l’atlas déclenche la descente guidée. X permet de rentrer tant que la coque dégage la baie. Choisis le vaisseau, la capsule ou le harnais. Après la pose, observe la faune ou relève la balise urbaine, reviens au vaisseau et dépose ton rapport entre les deux bornes du hangar.</p>
        <p>ZQSD ou WASD pour marcher, Maj pour courir, flèches ou glisser pour regarder. E pour agir, X pour annuler une manœuvre. En vol, Espace monte et C descend. Sur la carte, utilise les flèches et + ou −.</p>
        <p>R guide vers l’aire de pose. F accélère les transits. E déclenche le largage, le débarquement ou le retour par la rampe. H appelle l’extraction sur terrain dégagé ou depuis la capsule. X interrompt l’approche avant accrochage.</p>
        <p>En vol libre, B lance l’impulsion dans l’axe du nez. K passe en navigation interplanétaire. Choisis un astre puis presse J pour le saut. Les flèches corrigent la trajectoire, X freine. En navette, C descend vers la surface, Espace remonte. H rappelle le cap du vaisseau-mère et demande l’amarrage en orbite locale.</p>
        <p>L lance la prospection en orbite terrestre, G tire le faisceau. U ouvre l’atelier dans le hangar ou sur Terre. Les cellules fabriquées rechargent le moteur de saut.</p>
        <p>Dans Système solaire, sélectionne un monde puis Préparer une mission. Le transfert depuis la Terre et la descente s’enchaînent automatiquement. Hors Terre, le masque reste scellé. R guide vers chaque dépôt et E prélève. Surveille la réserve EVA et ramène les trois échantillons au hangar.</p>
        <p>P active le pisteur sur les sites naturels terrestres. Regarde chaque trace à moins de 7 m et appuie sur E. Termine par une observation et le dépôt au hangar. La thermique et le pisteur partagent le même canal. M retire le masque et coupe les capteurs.</p>
        <p>Larvotto · Une balise sur le tablier, une autre juste dessous. Suis le tracé avec R et utilise E à moins de 2,5 m. F accélère la marche guidée. H sonde les obstacles si le rappel est impossible. R guide vers la zone de récupération une fois les deux relevés terminés.</p>
        <p>Riviera · Rejoins le port Hercule en vaisseau. R guide vers une aire, N change de destination, F accélère le trajet guidé. Après chaque relevé, retourne à la rampe et utilise E pour redécoller localement. Pour suivre le chemin à pied depuis la balise, presse N, puis F pour accélérer. La coque reste au départ. H permet une extraction sur une aire dégagée. X permet de rentrer avant la fin.</p>
        <p>Sur Verdant, N active les pistes croisées avant la première analyse. Suis les empreintes avec P, lis les marques avec E et désactive le pisteur pour confirmer un individu en vue. Le secteur ambre estime la direction d’un passage. Il s’élargit avec le temps.</p>
        <p>I ouvre le mode photo à pied, en vol libre ou dans le hangar. Cadre avec les flèches ou par glissement, V change la vue, E exporte un PNG. I ou Échap reprend la mission.</p>
        <p>Manette standard · Sticks pour marcher et regarder, A pour agir, B pour revenir, X pour sauter, Y pour changer de vue. Gâchettes pour l’altitude, LB et RB pour le camouflage et la vision thermique. Croix gauche pour le rappel, Back pour le pisteur, Start pour la pause.</p>
      </details>
      <details>
        <summary>Journal de reconnaissance · {f.s.reports.length}</summary>
        {!f.s.reports.length&&<p>Aucun rapport déposé.</p>}
        {f.s.reports.map(id=><p key={id}>{reportName(id)}</p>)}
      </details>
      <SourcesOSM/>
      <details>
        <summary>Géographie, astronomie et échelle</summary>
        <p>NASA WorldWind et NASA 3D Resources · Orbites JPL approchées · Relief SRTM NASA/NGA, USGS · ETOPO1 NOAA/NCEI · Côtes Natural Earth.</p>
        {BODY_DEM_CREDIT&&<p>{BODY_DEM_CREDIT}</p>}
        <p>Vaduz · produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</p>
        <p>The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</p>
        <p>La redistribution du relief de Vaduz est soumise à la <a href="https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf" target="_blank" rel="noopener noreferrer">licence Copernicus WorldDEM-30</a>, notamment à son article 6.</p>
        <p>Le masque Natural Earth à 1:50 millions simplifie les côtes. Les anciennes positions restent lisibles avec le masque à 1:110 millions. Dans les quartiers, les plans d’eau OSM ont priorité.</p>
        <p>Les distances sont en mètres. Les extraits OSM sont historiques et certains gabarits sont estimés. Hors des cartes installées, les décors sont générés. Les reliefs des 29 mondes hors Terre sont simulés. Le transit utilise une propulsion fictive et une vue agrandie de la cible.</p>
        <p>Sur Terre, un arc guidé relie l’orbite à 120 km d’altitude. L’atmosphère standard et les caractéristiques fictives des appareils produisent une trajectoire de jeu. Le mode temps réel désactive l’accélération automatique.</p>
      </details>
      <Archives store={game.store} state={f.s} forArchive={()=>game.forArchive()} register={f.register} onLoad={(s,r,local)=>game.load(s,r,local)} onBusy={v=>{game.setBusy(v);setBusy(v);}}/>
      <small>Les relevés restent dans SPEE. La campagne et The Isles conservent leurs propres sauvegardes.</small>
    </div>
  </section>;
}

export default function SpeeMode({onExit,selectedShipId}:{onExit:()=>void;selectedShipId?:string}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const [view,setView]=useState<View>();
  const [error,setError]=useState('');
  useEffect(()=>{
    let live=true,engine:Expedition|undefined;
    const store=createSpeeStore();
    const fail=(e:unknown)=>{if(live)setError(errorText(e));};
    async function boot() {
      let state=createSpeeState(selectedShipId),problem='';
      state.siteId=MONACO.id;state.realtime=true;
      let mapWarning='';
      try {await loadMaps();} catch(e) {mapWarning=errorText(e);}
      try {state=await store.load()??state;} catch(e) {problem=errorText(e);}
      if (!live||!canvas.current) return;
      engine=new Expedition(canvas.current,state,store,f=>{
        if(live&&engine) setView({f,game:engine});
      },fail,problem,mapWarning,selectedShipId);
      setView({f:engine.snapshot(),game:engine});
      canvas.current.focus();
    }
    void boot().catch(fail);
    return ()=>{live=false;engine?.dispose();};
  },[selectedShipId]);
  const {f,game}=view??{};
  const log=f?.s.phase==='space'?f.s.space:undefined;
  return <main className={css.root} data-gamepad-scene-v1="spee" data-site={f?.s.siteId} data-hull={f?.s.manifest?.hull}
    data-exo-level={log?.exo?.underground?'below':log?.exo?'surface':undefined} data-galleries={log?.exoGalleries?.length}
    data-exo-phase={log?.exo?.phase} data-excavations={log?.exoDigs?.length} data-stellar={log?.interstellar?.mode} data-system-id={log?.interstellar?.systemId} data-berth={log?.berth}
    data-body={log&&(log.body??'earth')} data-voyage={log?.voyage?.mode} data-star={log?.voyage?.target??log?.star}
    data-phase={f?.s.phase} data-pulse={log?.pulse} data-craft={log?log.skiff?'skiff':'carrier':undefined} data-space-order={log?.order}
    data-space-lat={log&&helm(log).lat} data-space-lon={log&&helm(log).lon}
    data-flight-z={f?.s.ship.z} data-altitude={f?.altitude} data-map={f?.mapId}
    data-camera={f?.firstPerson?'internal':f&&['descent','launch','flight','ascent','transfer','docking','space'].includes(f.s.phase)?'chase':undefined}
    data-time-rate={f?.elapsedRate} data-spee={f?.planet?'planet':f?.solar?'solar':f?.atlas?'atlas':f?.siege?'siege':f?.s.phase??'loading'}>
    <canvas className={css.canvas} tabIndex={-1} ref={canvas} aria-label="SPEE · Exploration spatiale et planétaire en 3D"/>
    {!!game&&f?.globe&&f.id==='earth'&&!f.solar&&!f.siege&&!f.table&&
      <AtlasLegend game={game}/>}
    {/* Only where the photographs of the Earth are on screen. */}
    {f&&(f.detail.active||f.detail.colours.selected)&&f.id==='earth'&&!f.solar&&!f.siege&&!f.table&&!log?.exo&&<ImageryCredit detail={f.detail}/>}
    {error||!f||!game?<div className={css.overlay}><div className={css.dialog}>
      <h2>{error?'SPEE indisponible':'Initialisation de la Terre…'}</h2>
      {error&&<p role="alert">{error} Le mode 3D nécessite WebGL 2.</p>}
      <button onClick={onExit}>Retour au menu</button>
    </div></div>:f.directory?<ExpeditionAtlas game={game} f={f}/>:f.huntBook?<ExoHuntBook tools={game.tools()} alcoves={f.alcoves?{plan:f.alcoves,install:game.enlargeHall}:undefined} clinic={f.s.survivor&&f.workshop?{p:f.s.survivor,at:f.workshop,renderer:game.inspectionRenderer,
      ask:game.assist,fit:game.tailor,repair:game.restoreMask}:undefined} race={f.qualify?{book:f.s.racing,ask:game.race,qualify:f.qualify}:undefined} bay={{state:f.s,order:game.manageBay}} save={f.huntBook} first={f.bookPage} ruins={f.ruinBook} duels={f.duelBook} finds={f.findBook} events={f.eventBook} banned={f.bannedBook} gear={f.gearBook} arms={f.armsBook} arm={(slot,id)=>game.arm(slot,id)} kin={f.kinBook} wear={id=>game.wear(id)} equip={a=>game.equip(a)} calls={f.callBook} honor={f.honorBook} plead={a=>game.plead(a)} mandates={f.mandateBook} mandate={a=>game.mandate(a)} missions={f.missionBook} mission={a=>game.mission(a)} wild={f.wildBook} rivals={f.rivalBook} titans={f.titanBook} mounts={f.mountBook} stable={a=>game.stable(a)} party={f.partyBook} partner={(id,comes)=>game.partner(id,comes)} hounds={f.kennelBook} kennel={a=>game.kennel(a)} cities={f.cityBook} aboard={f.s.phase==='hangar'} answer={a=>game.answer(a)} here={exoWorldOf(f.s.space)} onClose={()=>game.huntBook()}/>:f.outfitting?<FieldKitPanel flight={f.planet?.state} onClose={()=>game.equipment()} onGo={p=>game.fieldTarget(p)}/>:f.photo?<PhotoControls f={f} game={game}/>:f.planet?<><PlanetHud f={f} game={game} pad={<Pad game={game} flight={!f.planet.state.onFoot}/>}/>{!f.planet.chart&&<FieldSignal f={f}/>}</>:f.paused?<Pause game={game} f={f} onExit={onExit}/>:<>
      {f.metrics&&<output className={css.fps} aria-live="off">{f.fps} i/s · ×{f.stats.ratio.toFixed(2)}</output>}
      <header data-atlas-block className={css.header} data-watching={!!f.s.bay?.trial||!!f.race||undefined}>
        <div className={css.brand}><Insignia/><strong>SPEE</strong><small>{f.solar?'Navigation solaire':f.atlas?'Carte stratégique':f.siege?'Guerre des clans':f.s.hullWalk?'Sortie sur coque':f.s.space?.boarding?'Abordage':f.chamber?.driver?'Conduite':f.chamber?.street.machine?.mounted?'Hunter Speeder':f.reserve?.fall?'Largage':f.s.space?.exo?.onFoot?'À pied':f.s.space?.interior?'Station':f.s.underway?'Vaisseau-mère · en vol':['hangar','cockpit','launch','docking'].includes(f.s.phase)?`${phases[f.s.phase]} · ${expeditionHull(f.s).label}`:phases[f.s.phase]}</small></div>
        <div className={css.row}>
          {f.globe&&!f.solar&&f.s.phase!=='space'&&f.id==='earth'&&<EarthEntry f={f} game={game}/>}
          {f.globe&&f.s.phase!=='space'&&<button onClick={()=>game.system(!f.solar)}><Icon id="system"/>{f.solar?BODY[f.id].name+' 3D':'Système solaire'}</button>}
          {log?.free&&!f.globe&&!log.interior&&!log.boarding&&!log.exo&&!log.interstellar?.leg&&log.interstellar?.mode!=='docked'&&!log.voyage?.jump&&!log.berth&&<button data-spee-action="galaxy" onClick={()=>game.directoryMode('galaxy')}><kbd>Y</kbd>Galaxie</button>}
          {f.mount?.ride&&!f.race&&<button onClick={()=>game.huntBook('mounts')} data-spee-action="mounted">Tournoi</button>}
          {!f.chamber&&!f.race&&!f.siege&&!f.s.bay?.trial&&!f.globe&&!f.s.underway&&!f.s.shipLife?.cycle&&f.s.shipLife?.pressure!==0&&!log?.berth&&!log?.voyage&&!f.s.space?.body&&<button onClick={()=>game.atlas()}>{BODY[f.id].name} 3D</button>}
          {!f.siege&&!f.globe&&!f.s.hullWalk&&['hangar','foot','flight'].includes(f.s.phase)&&<button aria-label="Mode photo" title="Mode photo · I" onClick={()=>game.photo()}><Icon id="camera"/></button>}
          {!f.globe&&<button aria-label="Son" title="Son" aria-pressed={f.audible} onClick={()=>game.audio()}><Icon id={f.audible?'sound':'mute'}/></button>}
          <button aria-label="Pause" title="Pause et journal" onClick={()=>game.pause()}><Icon id="pause"/><span>Pause</span></button>
          {f.atlas&&<button aria-label="Menu" onClick={async()=>{if(await game.exit()) onExit();}}><Icon id="menu"/><span>Menu</span></button>}
        </div>
      </header>
      {f.solar?<SolarPanel f={f} game={game}/>:f.globe?<Atlas f={f} game={game}/>:<Hud f={f} game={game}/>}
    </>}
  </main>;
}
