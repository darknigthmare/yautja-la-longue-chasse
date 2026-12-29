import {useState,type ReactNode} from 'react';
import panel from './PlanetDemPanel.module.css';
import {iceKind,scar} from './antarctic';
import {earthColourCredits} from './earthColour';
import {cacheOverview} from './mapCache';
import {worldCover,worldCoverCredit} from './worldCover';
import {estimateAt} from './streamedRegions';
import {surfaceWater,surfaceWaterCredit} from './earthWater';
import {fabric} from './earthFabric';
import {localities,naturalPlaces,civilTime} from './earthPlaces';
import {streetCredits} from './planetStreets';
import {StellarHud} from './ExpeditionAtlas';
import {BayHud,BayButton} from './BayHud';
import {SpaceSurveyHud} from './SpaceSurveyHud';
import {BODIES,BODY,AU} from './solar';
import {missionJD} from './simulation';
import {expeditionHull} from './hull';
import {cellCount} from './fieldKit';
import {voyageInfo} from './voyage';
import {spaceInfo} from './space';
import type {Expedition,Frame} from './Expedition';
import type {Action} from './simulation';
import base from './SpeeMode.module.css';
import css from './SpaceHud.module.css';
import {SpaceGlass} from './SpaceGlass';
import {distanceLabel as units} from './flightUnits';
import {SpeedDisplay} from './SpeedDisplay';

type View={f:Frame;game:Expedition};
const heading=(r:number)=>String(Math.round(r*180/Math.PI+360)%360).padStart(3,'0')+'°';
const distance=(n:number)=>n>=AU*.1?(n/AU).toLocaleString('fr-FR',{maximumFractionDigits:4})+' ua':n<10000?Math.round(n)+' m':Math.round(n/1000).toLocaleString('fr-FR')+' km';
const orders={manual:'Vol libre',brake:'Freinage',route:'Guidage',approach:'Approche terrestre',return:'Retour au sas',align:'Alignement',surface:'Descente'};

export function Satellite({f,game}:View){
  const d=f.detail;
  if(d.local)return <button aria-pressed="true" data-spee-action="satellite" onClick={()=>game.detail(false)}
    title="Désactiver les orthophotos locales">Photos locales · {d.loaded?'z'+d.zoom:d.files+' tuiles'}</button>;
  return <button aria-pressed={d.online} data-spee-action="satellite" onClick={()=>game.detail(!d.online)}
    title="Imagerie et orthophotos · les fournisseurs reçoivent les numéros des tuiles consultées">
    {d.online?d.transport.offline?'Satellite · hors ligne':d.aerial?d.aerial+' · z'+d.zoom:d.errors?'EOX · repli':d.preloading?'EOX · cible':d.loaded?'EOX · z'+d.zoom:'Satellite · auto':d.transport.offline?'Satellite · hors ligne':'Activer le satellite'}
  </button>;
}

function LocalScene({detail}:{detail:Frame['detail']}){
  const scene=detail.colours.selected;
  if(!scene)return null;
  return <p data-scene={scene.id}><b>{scene.source} · ≈ 10 m</b><br/>
    {scene.scene?'Prise de vue '+scene.scene:'Composite médian annuel'} · couleurs adaptées et projetées sur le relief.<br/>
    <a target="_blank" rel="noreferrer" href={scene.scene?earthColourCredits.terms:earthColourCredits.reference}>{scene.credit}</a>
    {!scene.scene&&<> · <a target="_blank" rel="noreferrer" href={earthColourCredits.license}>CC BY 4.0</a></>}
  </p>;
}

export function ImageryPanel({game,f}:View){
  const [message,setMessage]=useState('');
  const d=f.detail,classes=worldCover.status(),storage=cacheOverview();
  return <details className={panel.panel}>
    <summary data-imagery-mode={d.mode}>Photos aériennes · {d.local?d.files+' locales':d.online?d.aerial??'Sentinel-2':'Atlas intégré'}</summary>
    <p data-marble-ready={d.marble.ready}>NASA · Blue Marble · Mai 2004 · Monde 21 600 × 10 800
      {d.marble.ready?' · Détail actif':d.marble.loading?' · Lecture en cours':' · Zoom pour le détail'}</p>
    <p>Par défaut, les fournisseurs reçoivent ton adresse IP et les numéros des tuiles visibles ou sélectionnées. EOX et Microsoft Planetary Computer couvrent le monde. Selon la zone, le zoom utilise aussi OpenAerialMap, BD ORTHO, PNOA, basemap.at, swisstopo, PDOK ou USGS. Le choix de l’atlas intégré est mémorisé sur cet appareil.</p>
    {d.aerial&&<p data-imagery-aerial={d.aerial}><a target="_blank" rel="noreferrer" href={d.attribution}>{d.credit}</a> · image projetée sur le relief. Le pas d’affichage peut être plus fin que la résolution de la prise de vue.</p>}
    <LocalScene detail={d}/>
    <p data-cover-tiles={classes.tiles}>Occupation des sols · {classes.enabled?classes.tiles+' tuiles à environ 10 m'+(classes.reading?' · Lecture…':''):'Sources locales'}. Les contours OSM priment. Les teintes et la végétation s’adaptent avant la pose.</p>
    <p>{worldCoverCredit} · <a href="https://doi.org/10.5281/zenodo.7254221" target="_blank" rel="noreferrer">Atlas</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">Licence</a></p>
    <p data-map-workers={d.transport.active}>Lectures cartographiques · {d.transport.active} / {d.transport.limit} · Pic {d.transport.peak}</p>
    <p data-map-replays={storage.hits}>Le navigateur peut garder environ {storage.capacity} fichiers cartographiques. {storage.hits} lecture(s) depuis le cache durant cette session. Hors connexion, les zones manquantes utilisent le fond embarqué.</p>
    <p>Charge tes orthophotos XYZ dans un dossier z/x/y.jpg ou sous forme de fichiers z-x-y.png. Niveaux 3 à 22, JPEG, PNG ou WebP, côtés de 256 ou 512 pixels. Conserve les droits et crédits du fournisseur.</p>
    <p>Le lot local remplace la source en ligne. Les images restent sur l’appareil pour cette session.</p>
    <div className={panel.tools}>
      {[true,false].map(directory=><label key={String(directory)}>
        {directory?'Dossier XYZ':'Fichiers XYZ'}
        <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" data-ortho-input={directory?'folder':'files'}
          {...(directory?{webkitdirectory:''}:{})} onChange={event=>{
            const input=event.currentTarget;
            if(!input.files?.length)return;
            try{game.localImages(input.files);setMessage('');}
            catch(err){setMessage(err instanceof Error?err.message:'Lot illisible.');}
            finally{input.value='';}
          }}/>
      </label>)}
      {d.active&&<button onClick={()=>{game.detail(false);setMessage('');}}>Revenir à l’atlas intégré</button>}
    </div>
    {d.active&&<p data-imagery-source={d.mode}>{d.source} · {d.loaded} / {d.total} tuiles
      {d.loaded>0&&d.metresPerPixel>0&&' · '+d.metresPerPixel.toLocaleString('fr-FR',{maximumFractionDigits:2})+' m/px'}
      {d.fallback>0&&' · '+d.fallback+' tuiles de repli'}</p>}
    {message&&<p role="alert">{message}</p>}
  </details>;
}

export function ImageryCredit({detail}:{detail:Frame['detail']}){
  if(detail.local)return <details data-atlas-block className={css.credit}><summary>Orthophotos locales</summary>{detail.credit}</details>;
  return <details data-atlas-block className={css.credit}>
    <summary>{detail.aerial??detail.colours.selected?.source??'EOxCloudless · CC BY 4.0'}</summary>
    <LocalScene detail={detail}/>
    {detail.aerial&&<p><a target="_blank" rel="noreferrer" href={detail.attribution}>{detail.credit}</a> · reprojection et éclairage du jeu</p>}
    {detail.online&&<><a target="_blank" rel="noreferrer" href="https://cloudless.eox.at/">EOxCloudless</a> by <a target="_blank" rel="noreferrer" href="https://eox.at/">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016) · <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><br/>
    <a target="_blank" rel="noreferrer" href="https://maps.eox.at/">Tuiles EOX</a> · reprojection et éclairage du jeu</>}
  </details>;
}

export function GroundScale({f}:{f:Frame}){
  if(!f.groundPoint||f.altitude>80000||!f.metresPerPixel)return null;
  const max=f.metresPerPixel*112,unit=10**Math.floor(Math.log10(max));
  const size=unit*(max/unit>=5?5:max/unit>=2?2:1);
  return <div data-atlas-block="scale" className={css.rule} style={{width:size/f.metresPerPixel}}>{distance(size)}</div>;
}

export function GroundTools({f,game}:View){
  const ground=f.groundPoint,streets=f.streets,online=streets.mode==='world';
  if(!ground)return null;
  const chart=f.s.phase==='space',locked=f.s.space?.order==='surface';
  const p=f.position;
  const place=localities.at(p.lat,p.lon),clock=place?.zone&&civilTime(f.jd,place.zone);
  const natural=naturalPlaces.at(p.lat,p.lon);
  const model=estimateAt(p.lat,p.lon)&&fabric.at(p.lat,p.lon);
  return <div className={css.survey}>
    <div><button data-spee-action="inspect" onClick={()=>game.inspect()}>Zoom local</button><Satellite game={game} f={f}/></div>
    <button data-spee-action="streets" aria-pressed={online} onClick={()=>game.streets(!online)}
      title="OpenFreeMap reçoit les numéros de tuiles de la sélection et de la vue rapprochée">
      {online?f.detail.transport.offline?'OSM · hors ligne':streets.unavailable?'OSM · repli':streets.loaded?'OpenFreeMap · '+streets.loaded+' / 9':'OSM · auto':'Routes et bâtiments en ligne'}</button>
    {place&&<small data-town-point={place.id}>{place.name}{clock?' · '+clock.stamp+' locale':''} · GeoNames</small>}
    {natural?.feature&&<small data-natural-point={natural.id}>{natural.name} · {natural.feature.type} · GeoNames</small>}
    {ground.polar!==undefined&&<small data-scar={ground.polar}>{iceKind(ground.polar)} · SCAR {scar.edition}
      {ground.surveyedIce?' · Côte détaillée':' · Côte générale'}</small>}
    {model&&!ground.wet&&<small data-town-grid={model.metres}>Bâti simulé · WSF ≈ {model.metres} m · DLR · CC BY 4.0</small>}
    {surfaceWater.loaded(p.lat,p.lon)&&<small data-jrc={ground.waterGrid??0}>
      Rives 2021{ground.waterGrid?' · ≈ '+ground.waterGrid+' m':''} · {surfaceWaterCredit.source}</small>}
    {online&&!!streets.loaded&&<small>{streetCredits}</small>}
    <small data-spee-surface={ground.wet?'water':'land'}>{ground.name||(ground.wet?'Eau · survol':'Sol')} · {Math.round(ground.height).toLocaleString('fr-FR')} m
      {' · '+(f.detail.aerial??f.detail.colours.selected?.source??(f.detail.online&&f.detail.errors?'Imagerie partielle':f.detail.source))}</small>
    {f.survey&&<details className={css.levels} data-relief-point={f.survey.source}>
      <summary>{f.survey.source} · maille ≈ {f.survey.resolution.toLocaleString('fr-FR')} m{f.survey.mixed?' · raccord':''}{f.survey.crest?' · crête estimée':''}</summary>
      <small>{ground.wet?'Eau':'Sol'} au point visé · mer H ≈ {f.survey.msl.toLocaleString('fr-FR',{maximumFractionDigits:2})} m</small>
      <small>Géoïde N ≈ {f.survey.n.toLocaleString('fr-FR',{maximumFractionDigits:2})} m · EGM2008 {f.survey.minutes.toLocaleString('fr-FR')}′</small>
      <small>WGS84 h ≈ {f.survey.h.toLocaleString('fr-FR',{maximumFractionDigits:2})} m</small>
      {f.survey.crest&&<small data-dsm={f.survey.crest.id}>
        Surface radar ≈ {f.survey.crest.observed.toLocaleString('fr-FR',{maximumFractionDigits:2})} m · crête estimée avec le repère GeoNames
      </small>}
      {natural?.feature?.height!==undefined&&<small>Altitude indiquée par GeoNames · {natural.feature.height.toLocaleString('fr-FR')} m</small>}
      {ground.polar!==undefined&&<small>{scar.title} · CC BY 4.0 · contours fixes de 2026.</small>}
      <small>La maille indique l’espacement du relevé. La précision varie selon la source.</small>
    </details>}
    {chart?<>{!locked&&<div>
      <button data-spee-action="course" onClick={()=>game.course()}>Marquer le point</button>
      {f.s.space?.skiff&&<button data-spee-action="approach" onClick={()=>game.course(true)}>Approche assistée</button>}
    </div>}
      <button className={base.primary} data-spee-action="interact" onClick={()=>game.command('interact')}><kbd>E</kbd>{locked?'Reprendre sur Terre':'Reprendre le vol'}</button>
    </>:f.canPlan&&<>
      {(f.probe||f.altitude<30000)&&<button data-spee-action="flyover" onClick={()=>game.openPlanet(false,true)}>Survoler ce point en 3D</button>}
      <div>
        {f.s.phase!=='orbit'&&<button data-spee-action="carrier" onClick={()=>game.pilot('carrier')}>Vaisseau-mère</button>}
        <button data-spee-action="free" onClick={()=>game.pilot('free')}>{f.s.phase==='orbit'?'Vol spatial':'Sans destination'}</button>
      </div>
    </>}
  </div>;
}

export function SpaceHud({game,f,pad}:View&{pad:ReactNode}){
  const log=f.s.space!,info=spaceInfo(log),{h,home,range,bearing,carrier}=info;
  if(log.interstellar)return <StellarHud game={game} f={f} pad={pad}/>;
  if(log.berth)return <BayHud game={game} log={log} pad={pad}/>;
  const skiff=!!log.skiff,v=log.voyage,deep=v?voyageInfo(v,missionJD(f.s)):null;
  const star=v?.target??log.star??(log.body?'earth':'moon'),charge=v?.charge??log.reserve??100;
  const cells=cellCount(),pulse=v?v.mode==='boost':log.pulse;
  const body=deep?.nearest??log.body??'earth';
  const warning=v?.warning||log.warning;
  const relative=(a:number)=>Math.round(a*180/Math.PI)+'°';
  function button(action:Action,key:string,name:string,on?:boolean){
    return <button data-spee-action={action} aria-pressed={on}
      onClick={e=>{game.command(action);e.currentTarget.blur();}}><kbd>{key}</kbd>{name}</button>;
  }
  return <>
    <SpaceGlass game={game}/>
    <div className={base.mission+' '+css.helm}>
      <div className={base.eyebrow}>{skiff?expeditionHull(f.s).label:'Vaisseau-mère'} · {BODY[body].name}</div>
      <h2>{v?.jump?'Hypersaut':pulse?v?'Hyperespace':'Impulsion':v?v.mode==='brake'?'Freinage':'Interplanétaire':orders[log.order]}</h2>
      {f.s.pursuit?.receipt&&<small data-reserve-receipt="solar">Bilan au hangar{!home?' · H pour rejoindre le vaisseau-mère':''}</small>}
      {deep?<div className={base.bearing}><span style={{transform:'rotate('+deep.bearing+'rad)'}}>↑</span>
        {units(deep.surface)} · {relative(deep.pitch)}</div>:
        range!==null&&bearing!==null?<div className={base.bearing}><span style={{transform:'rotate('+bearing+'rad)'}}>↑</span>
        {home?'Sas':'Cible'} · {distance(home&&carrier!==null?carrier:range)}</div>:null}
      {!v&&carrier!==null&&!home&&<small>Vaisseau-mère · {distance(carrier)}</small>}
      <select aria-label="Destination du saut" data-spee-action="star" value={star} disabled={!!v?.jump}
        onChange={e=>{game.jumpTarget(e.currentTarget.value);e.currentTarget.blur();}}>
        {BODIES.map(b=><option key={b.id} value={b.id}>↗ {b.name}</option>)}
      </select>
      {deep&&<small>{deep.eta.toFixed(1)} s · {v?.jump?Math.round(deep.progress*100)+' %':'Coût '+deep.cost+' %'}</small>}
      {v?.jump&&<progress value={deep?.progress} max="1" aria-label="Progression du saut"/>}
    </div>
    <div className={base.telemetry+' '+css.readout}>
      <SpeedDisplay speed={deep?.speed??info.velocity}/>
      <small>Altitude · {units(deep?.altitude??h.altitude)}{!deep&&' · ×'+info.rate}</small>
      {!deep&&<><small>Cap {heading(h.heading)} · {h.up.toFixed(0)} m/s ↑</small>
        <small>{h.lat.toFixed(4)}° · {h.lon.toFixed(4)}°</small></>}
      <small>Énergie · {Math.floor(charge)} %</small>
      {charge<100&&!v?.jump&&<button disabled={!cells} onClick={()=>game.drive('cell')} data-spee-action="cell" title="Recharge de 45 %">Cellule ×{cells}</button>}
    </div>
    {log.survey&&<SpaceSurveyHud log={log} onAction={action=>game.survey(action)}/>}
    <div className={base.prompt+' '+css.centre}>
      {warning&&!log.survey&&<strong role="status">{warning}</strong>}
      {!home&&!log.survey&&!v&&!(skiff&&log.body)&&<button data-spee-action="interact" className={base.primary} onClick={e=>{game.command('interact');e.currentTarget.blur();}}>
        <kbd>E</kbd>{skiff?'Approche assistée':'Rejoindre le hangar'}</button>}
      {!v&&skiff&&log.body&&<small>Page ↓ · Descendre vers {BODY[log.body].name}　 Page ↑ · Monter</small>}
    </div>
    <div className={base.actions+' '+css.strip}>
      {f.canWalkDeck&&<button data-spee-action="walk-deck" onClick={()=>game.walkDeck()}>Passerelle à pied</button>}
      {!v&&!log.body&&button('tracker','P','Carte')}
      {button('view','V','Vue')}
      {!v&&log.target&&!home&&button('guide','R','Cap',log.order==='route')}
      {!v&&button('fast','F',log.boost?'×1':'Accélérer',log.boost)}
      {f.far&&<button data-far-star onClick={e=>{game.starJump();e.currentTarget.blur();}} disabled={charge<f.far.cost}><kbd>T</kbd>Vers {f.far.name} · {f.far.cost} %</button>}
      {!v?.jump&&button('turn','Espace',pulse?'Couper':'Hyperespace',!!pulse)}
      <button data-spee-action="sweep" onClick={e=>{game.command('sweep');e.currentTarget.blur();}}><kbd>C</kbd>Scanner</button>
      <button data-spee-action="jump" aria-pressed={!!v?.jump} onClick={e=>{game.drive('jump');e.currentTarget.blur();}}><kbd>J</kbd>{v?.jump?'Interrompre':'Saut guidé'}</button>
      {!v?.jump&&<button data-spee-action="system" onClick={e=>{game.drive('system');e.currentTarget.blur();}}><kbd>K</kbd>{v?'Orbite locale':'Système'}</button>}
      {!v&&!log.body&&!log.survey&&<button data-spee-action="scan" onClick={()=>game.survey('scan')}><kbd>L</kbd>Débris</button>}
      {button('back','X','Frein',v?v.mode==='brake':log.order==='brake')}
      {!v&&<BayButton game={game} log={log}/>}
      {skiff&&!v?.jump&&button('recall','H',v||log.body!==log.carrierBody?'Vaisseau-mère':'Amarrer',home)}
    </div>
    <div className={base.instructions}>Z / W · Avancer　 Maj · Accélérer　 Flèches ou glisser · Orienter　 Page ↑ / ↓ · Monter, descendre　 , / . · Roulis</div>
    {pad}
  </>;
}
