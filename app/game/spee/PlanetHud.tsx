import {useState,type ReactNode} from 'react';
import {Satellite,ImageryPanel} from './SpaceHud';
import {Icon,Preferences} from './InstrumentPanel';
import type {Frame,Expedition} from './Expedition';
import {PlanetChart} from './PlanetChart';
import {expeditionHull} from './hull';
import {utc} from './SolarPanel';
import {iceKind} from './antarctic';
import {geography,countryCredit} from './earthAerial';
import {surfaceWater,surfaceWaterCredit} from './earthWater';
import {settlements,settlementCredit,settlementSummary} from './earthSettlement';
import {landClasses,worldCover} from './worldCover';
import {surfaceBiome,surfacePoint} from './planetSurface';
import {PlanetRecords,PlanetStreetPanel} from './PlanetRecords';
import {PlanetDemPanel} from './PlanetDemPanel';
import {civilTime,countryName,localities,naturalPlaces} from './earthPlaces';
import {fabric} from './earthFabric';
import {estimateAt} from './streamedRegions';
import {planetStreets} from './planetStreets';
import {deckName} from './planetWalk';
import {entranceHint} from './planetObstacles';
import {marksAhead,namesAt,placeName} from './planetNames';
import {earthHabitats,ecoregionCredit} from './earthEcoregions';
import {biomeLabels} from './planetJournal';
import {speciesNames} from './planetEcology';
import {SCAN_COST} from './planetOperation';
import {demDetail,demCredits,planetDemStatus} from './planetDEM';
import lakes from './data/planetLakes.json';
import {planetHeight,RELIEF_SOURCE,RELIEF_CREDIT} from './planetRelief';
import {localSun} from './physics';
import type {FlightAction} from './planetFlight';
import css from './PlanetHud.module.css';
import base from './SpeeMode.module.css';

type View={game:Expedition;f:Frame};
const heading=(r:number)=>String(Math.round(r*180/Math.PI+360)%360).padStart(3,'0')+'°';
const format=(m:number)=>m>=10000?Math.round(m/1000).toLocaleString('fr-FR')+' km':Math.round(m).toLocaleString('fr-FR')+' m';
const coordinates=({lat,lon}:{lat:number;lon:number})=>Math.abs(lat).toFixed(5)+'° '+(lat<0?'S':'N')+'   '+Math.abs(lon).toFixed(5)+'° '+(lon<0?'O':'E');

export function EarthEntry({f,game}:View){
  const [choose,setChoose]=useState(false);
  return <>
    <button className={css.start} data-spee-action="planet" onClick={()=>f.resumeFlight?setChoose(true):game.openPlanet()}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.3" ry="10"/><path d="M2 12H22M4 6.5Q12 10 20 6.5M4 17.5Q12 14 20 17.5"/>
      </svg>Terre entière
    </button>
    {choose&&f.resumeFlight&&<div className={css.choice} role="dialog" aria-label="Vol planétaire">
      <small>TERRE · VOL LIBRE</small>
      <button onClick={()=>game.openPlanet(true)} data-spee-action="planet-resume">Reprendre le vol<small>{coordinates(f.resumeFlight)}</small></button>
      <button onClick={()=>game.openPlanet()} data-spee-action="planet-new">Remplacer le vol par ce départ<small>{coordinates(f.position)}</small></button>
      <button onClick={()=>setChoose(false)}>Fermer</button>
    </div>}
  </>;
}

import {EarthDutyHud} from './EarthDutyHud';
import {MaskSignal,maskAction} from './MaskSignal';

export function PlanetHud({f,game,pad}:{f:Frame;game:Expedition;pad:ReactNode}){
  const planet=f.planet!;
  const {state:s,info,chart,warning,canTransfer,sight,scanTime,scanResult}=planet;
  const {operation:op,recall,delivery}=info;
  const deploying=!!s.drop&&!s.onFoot,pod=s.drop?.kind==='pod';
  const beacon=s.drop?.kind==='spear';
  const spearAvailable=planet.launcher&&!s.spear;
  const canRelease=!s.drop&&!s.onFoot&&!s.landing&&!op.active&&(s.agl<=(spearAvailable?120000:20000)||!!s.release);
  const tunnel=s.deck==='tunnel',aboard=s.deck==='train',moving=tunnel||aboard;
  const streets=planetStreets.status();
  const reconstructed=estimateAt(s.lat,s.lon);
  const postWSF=reconstructed&&fabric.at(s.lat,s.lon);
  const dem=planetDemStatus();
  const district=placeName(s.lat,s.lon);
  const city=localities.at(s.lat,s.lon),clock=city?.zone&&civilTime(s.jd,city.zone);
  const here=s.mask?namesAt(s.lat,s.lon,s.agl<60):{};
  const marks=!tunnel&&s.mask&&s.agl<12000?marksAhead(s.lat,s.lon,s.heading,s.agl):[];
  const scanning=scanTime>0&&s.mask;
  const locked=s.onFoot||s.landing||deploying;
  const post=!!op.post;
  const decimal=(n:number)=>n.toFixed(1).replace('.',',');
  const winching=['lower','hoist','stow','abort'].includes(recall.phase);
  const distance=recall.active?recall.distance:post?op.distance:info.distance;
  const angle=recall.active?recall.bearing:post?op.bearing:info.bearing;
  const contact=sight?.kind==='animal'?speciesNames[sight.target.species]:
    sight?'Empreinte · '+speciesNames[sight.target.species]:null;
  const altitude=s.altitude-s.agl;
  const biome=surfaceBiome(s.lat,s.lon,altitude,info.water);
  const surface=surfacePoint(s.lat,s.lon);
  const terrain=demDetail(s.lat,s.lon);
  const cover=worldCover.at(s.lat,s.lon),region=settlements.at(s.lat,s.lon);
  const zone=surface.wet?undefined:earthHabitats.at(s.lat,s.lon);
  const water=surface.wet?(surface.inland??'ocean'):'land';
  const label=surface.polar&&surface.polar>1?iceKind(surface.polar):surface.wet&&surface.inland?(surface.name||(surface.inland==='river'?'Cours d’eau':'Eau intérieure')):district??(postWSF?reconstructed!.name:biomeLabels[biome]);
  const country=surface.wet&&!surface.inland?undefined:geography.locate(s.lat,s.lon);
  const wild=zone&&!here.street&&!district&&!postWSF&&water==='land'&&!tunnel&&
    biome!=='ice'&&biome!=='mountain'&&label===biomeLabels[biome]?zone:undefined;
  const place=here.street??wild?.title??label,natural=naturalPlaces.at(s.lat,s.lon);
  // A point can have a different catalogue affiliation than a cell of
  // the coarse administrative grid, particularly on mountain ridges.
  const regionLabel=place===natural?.name&&natural.country!=='ZZ'?
    countryName(natural.country)+' · GeoNames':country?.name;
  const around=[...new Set([here.quarter,here.town,regionLabel])].filter(n=>n&&n!==place).join(' · ');
  const level=surface.referenceLevel??surface.height;
  const hint=s.mask&&s.onFoot&&!moving?entranceHint(s.lat,s.lon,s.altitude,info.deck):undefined;
  const probe=tunnel?'Profil estimé · sorties OSM':aboard?'La sauvegarde reprend au dernier quai':info.deck?deckName[info.deck]+' · '+format(s.altitude-surface.height)+' au-dessus du relief':dem.loading?'Lecture du relief…':
    info.roofClearance!==null&&s.agl<500?'Toit à '+format(info.roofClearance):
    water==='lake'?(surface.reservoir?'Réservoir':'Lac')+(surface.estimated?' ≈ ':' · ')+format(level):
    water==='river'?'Largeur estimée · '+format(surface.width??0):
    water==='ocean'?RELIEF_SOURCE+' · Fond ≈ '+format(Math.max(0,-planetHeight(s.lat,s.lon))):
    info.pad&&s.agl<100?'Pente '+info.pad.slope.toFixed(1)+'° · Écart '+Math.round(info.pad.spread*100)+' cm':
    (surface.iceFallback?'NOAA · Profil glaciaire':terrain?.source??RELIEF_SOURCE)+' · Sol ≈ '+format(altitude);
  const sun=localSun(s.jd,s.lat,s.lon);
  const act=(action:FlightAction|'day'|'chart'|'scan'|'drop-mask',label:string,key:string,active?:boolean,disabled=false)=>
    <button data-planet-action={action} aria-pressed={active} disabled={disabled}
      onClick={e=>{game.planetAction(action);e.currentTarget.blur();}}><kbd>{key}</kbd>{label}</button>;
  if(f.paused)return <div className={base.overlay}>
    <section className={base.dialog} role="dialog" aria-label="Vol planétaire en pause">
      <div className={base.eyebrow}>SPEE · Terre entière</div>
      <h2>Vol planétaire en pause</h2>
      <button className={base.primary} onClick={()=>game.resume()}>Reprendre</button>
      <button disabled={planet.linked&&(locked||recall.active)} onClick={()=>game.closePlanet()}>{planet.linked?'Rejoindre l’espace':'Retour à la carte'}</button>
      <Satellite game={game} f={f}/>
      <ImageryPanel game={game} f={f}/>
      <Preferences game={game} f={f}/>
      {(planet.biosphere||zone)&&<details data-biosphere="earth">
        <summary>Écosystème · {planet.biosphere?.line??zone?.title}</summary>
        {zone&&<p data-habitat={zone.id}><strong>{zone.title}</strong><br/>{zone.name} · {earthHabitats.fine(s.lat,s.lon)?'30″':'15′'}</p>}
        {planet.biosphere&&<p>{planet.biosphere.details}</p>}
        <p>Les écorégions indiquent les milieux naturels possibles. Les troupeaux et leurs déplacements sont simulés. Le relevé du sol et les constructions peuvent limiter la présence d’animaux.</p>
        <p>{ecoregionCredit.credit} · <a href={ecoregionCredit.reference} target="_blank" rel="noreferrer">Publication</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>
      </details>}
      <PlanetRecords planet={planet} game={game}/>
      <PlanetDemPanel locked={locked} position={s}/>
      <PlanetStreetPanel locked={locked}/>
      <details>
        <summary>Insertion et extraction continues</summary>
        <p>À la forge du bord, le rang Blooded permet d’équiper le chasseur et sa coque d’un module orbital. Avec ce module, 4 prépare la Drop Spear jusqu’à 120 km du sol. Le tir est consommé à l’impact. Le passage entre les pétales mène dehors. H appelle la navette au treuil. La capsule reste sur place pour cette sortie.</p>
        <p>En vol libre, choisis la capsule avec 1 ou le harnais avec 2. La touche 3 annule la sélection. Stabilise la navette avec X, entre 55 et 15 600 m du sol en capsule ou 3 600 m en harnais. E confirme le largage.</p>
        <p>Oriente la chute avec ZQSD ou WASD. Espace freine, E maintient l’altitude et C relance la descente. X ramène la charge à la navette. F accélère le temps en chute verticale, avec retour au temps réel près du sol.</p>
        <p>La navette reste en vol au-dessus de la zone. Après une sortie en capsule, R retrace le chemin et E permet de remonter par les portes. En harnais, H demande le treuil. Une rafale, un obstacle ou un point de chute inondé peuvent imposer un changement de trajectoire.</p>
        <p>Une entrée éclairée donne sur un intérieur simulé. Suis les escaliers en changeant de côté à chaque palier. Certaines toitures sont accessibles. Les aménagements intérieurs et les installations de toit sont fictifs.</p>
        <p>En ville, place-toi sur le quai. E permet de monter à l’arrêt puis de réserver la descente au prochain quai. V change de vue. La position enregistrée reste celle du dernier quai accessible.</p>
        <p>À pied, face à une entrée de tunnel raccordée, E ouvre le passage. Avance, recule ou fais demi-tour. Garde le cap jusqu’à la sortie ou appuie sur E au seuil. Sans les mêmes tuiles, la sauvegarde reprend devant l’entrée. Le tracé suit OSM et la pente intérieure est estimée.</p>
        <p>En vol stable, O lance une insertion sous la coque ou à l’arrivée du guidage. Après la pose, O mène au poste de relevé. Au poste, L ou O déclenche le relevé et le retour vers l’orbite à 408 km. X interrompt la manœuvre.</p>
        <p>Sur le terrain, garde le masque actif et vise une empreinte en optique ou un animal. L consomme cinq points et inscrit l’observation au carnet. En l’absence de cible, il enregistre ta position. K ouvre le carnet.</p>
      </details>
      <p>{coordinates(s)} · {utc(s.jd).replace('T',' ')} UTC</p>
      <p>{warning?'Enregistrement indisponible. Le vol reste en mémoire pour cette session.':'Position, appareil et commandes enregistrés dans ce navigateur.'} Le vol libre possède une sauvegarde indépendante de tes missions.</p>
      <p>Pour une mission classique avec passage au hangar, survole une terre et sélectionne « Préparer une mission ici ». La carte reprend ces coordonnées. Le hangar et les procédures du vaisseau, de la capsule et du harnais restent accessibles depuis la mission.</p>
      <p>ZQSD ou WASD pour te déplacer. Glisse ou utilise les flèches pour regarder. Espace et C changent l’altitude. Maj accélère. I fige la scène pour la photographier. P ouvre le plan de vol. F règle le temps. N descend, H remonte et X freine. À pied, R ramène à la coque. H appelle la navette pour une extraction au treuil. H ou X annule avec dépose de sécurité. À pied, suis la rampe pour accéder à un pont ou à une toiture. Le treuil demande un appui stable et une colonne dégagée.</p>
      <details>
        <summary>Données de la Terre</summary>
        <p>WGS84 · {RELIEF_SOURCE} · littoral Natural Earth · classes de couleur dérivées de Blue Marble, NASA Earth Observatory, mai 2004. Relief local de détail simulé. Les fonds marins restent sous la surface. Les dépressions terrestres et les lacs sous le niveau marin conservent leur altitude négative.</p>
        <p>Les ports couverts utilisent les plans d’eau © OpenStreetMap contributors, ODbL 1.0. Le vol libre affiche les quartiers et leurs collisions à basse altitude. Les détails supplémentaires chargés en vol restent propres à ce mode. Les côtes restent approximatives. Usage ludique uniquement.</p>
        <p>Terres, lacs et rivières · Natural Earth au 1:10 000 000, domaine public. Les largeurs sont simulées. Les lacs sans cote connue utilisent une estimation issue du relief. Le niveau d’eau est fixe.</p>
        <pre className={css.credits}>{lakes.credit}</pre>
        <p>En approche, les rives observées en 2021 remplacent les tracés généraux, sous les relevés des ports et les cartes locales. Le pas nord-sud atteint 28 m près du bâti et 111 m ailleurs. Les lits sans cote restent estimés.</p>
        <pre className={css.credits}>{surfaceWaterCredit.credit}{'\n'}{surfaceWaterCredit.reference}</pre>
        {demCredits.map(({source,datum,credit})=><pre key={source+datum} className={css.credits}>{source} · {datum} · {credit}</pre>)}
        <pre className={css.credits}>{RELIEF_CREDIT}</pre>
        <p data-worldpop-rank={region?.rank}>Présence humaine · {region?settlementSummary(region):'Aucun relevé local actif'}. Les tranches de densité guident la fréquentation simulée des rues selon l’heure solaire locale.</p>
        <pre className={css.credits}>{settlementCredit}</pre>
        <p>Les libellés nationaux restent indicatifs, en particulier aux frontières et sur les petites îles. {countryCredit}</p>
      </details>
      <div className={css.quality}>{(['auto','eco','high'] as const).map((quality,i)=><button key={quality} aria-pressed={quality===f.quality} onClick={()=>game.setQuality(quality)}>{['Adaptatif','Économie','Haute définition'][i]}</button>)}</div>
    </section>
  </div>;
  if(chart)return <PlanetChart here={s} hull={expeditionHull(f.s)} onGo={p=>game.planetTarget(p)} onClose={()=>game.planetAction('chart')}/>;
  const tracking=planet.duty&&s.onFoot&&!recall.active&&!moving&&!op.active;
  const status=deploying?delivery!.name:moving?deckName[s.deck!]:s.onFoot?'À pied':s.landing?'Atterrissage':s.assist==='ascend'?'Ascension':s.assist==='descend'?'Descente':s.braking?'Freinage':s.auto?'Guidage':s.agl>=100000?'Vol spatial':s.agl>=11000?'Haute atmosphère':'Vol libre';
  return <section className={css.hud} data-planet-delivery={delivery?.phase} data-planet-load={delivery?.kind} data-planet-water={water} data-operation={op.phase} data-recall={recall.phase}
    data-reconstruction={reconstructed?.id} data-street-tiles={streets.loaded} data-planet-deck={info.deck} data-dem-source={terrain?.source} data-records={planet.recordCount} data-planet-phase={s.onFoot?'foot':'flight'} data-planet-manual={s.manual} data-flight-altitude={s.altitude} data-planet-auto={s.auto} data-planet-assist={s.assist??'off'}>
    {op.heat>.01&&<div className={css.reentry} style={{opacity:op.heat}}/>}
    <header className={css.head}>
      <div><b>SPEE</b><span>TERRE ENTIÈRE</span></div>
      <button disabled={planet.linked&&(locked||recall.active||planet.returning)} onClick={()=>game.closePlanet()} data-planet-action="exit">
        {planet.linked?planet.returning?'Ascension…':s.onFoot?'À pied':'Vers l’espace':info.canReturn?'Orbite':'Atlas'}</button>
      {!s.onFoot&&!deploying&&act('chart','Plan de vol','P')}
      <button data-planet-action="equipment" onClick={()=>game.equipment()} title="Atelier · U">Atelier</button>
      <button aria-label="Carnet du chasseur" title="Carnet · K" onClick={()=>game.showJournal()} data-planet-action="journal">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1-2-2zM5 19q0-2 2-2h12M9 7h6m-6 4h4"/></svg>
      </button>
      <button aria-label="Mode photo" title="Mode photo · I" onClick={()=>game.photo()}><Icon id="camera"/></button>
      <button aria-pressed={f.audible} aria-label="Son" onClick={()=>game.audio()}><Icon id={f.audible?'sound':'mute'}/></button>
      <button aria-label="Pause" onClick={()=>game.pause()}><Icon id="pause"/></button>
    </header>
    {tracking?<EarthDutyHud planet={planet} game={game}/>:<>
    {s.mask&&<>
      <section className={css.reading}>
        <small>{status}</small>{planet.duty&&<small data-duty-flight={planet.duty.c.id}>◎ {planet.duty.c.id} · {planet.duty.c.region}</small>}<strong data-zone={wild?.id} title={place}>{place}</strong>
        {around&&<small data-planet-place>{around}</small>}
        <small data-planet-position>{coordinates(s)}</small>
        <small>{clock?<span data-local-clock={city?.zone}>{clock.stamp} locale</span>:utc(s.jd).slice(11)+' UTC'} · {sun.y<0?'Nuit':'Jour'} · {heading(s.heading)}</small>
        {surface.polar!==undefined&&<small data-scar={surface.polar}>Côte SCAR · 2026 · CC BY 4.0</small>}
        {surface.waterGrid&&s.agl<8500&&!tunnel&&<small data-jrc={surface.waterGrid}>Rives 2021 · ≈ {surface.waterGrid} m</small>}
        {reconstructed&&s.agl<8500&&!tunnel&&!surface.wet&&<small data-dlr={postWSF?.metres??0}>
          Bâti simulé · WSF{postWSF?' ≈ '+postWSF.metres+' m':''}</small>}
        {!reconstructed&&region&&region.rank>=4&&s.mask&&!surface.wet&&s.agl<800&&!tunnel&&<small data-human-density={region.rank}>Est. 2020 · {settlementSummary(region)}</small>}
        {wild&&!cover&&s.agl<800&&<small data-cover-approx="">Couvert estimé · {biomeLabels[biome]}</small>}
        {cover&&s.mask&&!tunnel&&s.agl<800&&!surface.wet&&<small data-world-cover={cover}>ESA 2021 · {landClasses[cover]}</small>}
        {terrain&&s.agl<100&&<small>{terrain.source} · {terrain.resolutionM} m</small>}
        {f.metrics&&f.visibility&&<small data-visibility={f.visibility.cover.mode}>
          {f.fps} i/s · {f.visibility.cover.mode} · {f.visibility.terrain.drawn} tuiles
        </small>}
        <small>{hint??probe}</small>
      </section>
      <section className={css.telemetry}>
        <small>{s.onFoot?'Altitude':'Hauteur sol'}</small>
        <strong data-planet-altitude={Math.round(s.agl)}>{format(s.onFoot?s.altitude+recall.lift:s.agl)}</strong>
        {!s.onFoot&&altitude<=0&&s.agl<5000&&<small data-planet-msl={Math.round(s.altitude)}>Altitude · {format(s.altitude)}</small>}
        {deploying&&delivery?<div className={css.dropData}>
          <small>{decimal(s.vertical)} m/s ↕ · ×{s.rate}</small>
          <small>{decimal(s.speed)} m/s ↔</small>
          <small>{decimal(delivery.pressure/1000)} kPa · {Math.round(Math.abs(delivery.drive)*100)} %</small>
          <small>Navette +{decimal(delivery.gap)} m</small>
          {delivery.kind==='spear'&&<small>Seuil {Math.round(delivery.qLimit/1000)} kPa</small>}
        </div>:<small>{Math.round(s.speed).toLocaleString('fr-FR')} m/s · ×{s.rate}</small>}
        <small>Masque · {Math.round(s.charge)} %</small>
        <meter min={0} max={100} value={s.charge} aria-label="Charge"/>
      </section>
      {!deploying&&marks.length>0&&<div className={css.band} aria-label="Lieux en vue">
        {marks.map(m=><span key={m.name} data-planet-mark style={{left:50+m.offset*50+'%'}}><b>{m.name}</b>{m.distance<1000?Math.round(m.distance/10)*10+' m':(m.distance/1000).toFixed(1).replace('.',',')+' km'}</span>)}
      </div>}
      {scanning&&<div className={css.scanPulse}/>}
      {!deploying&&(scanning||contact)&&<div className={css.contact} data-contact={sight?.kind??'fix'}>
        {scanning?scanResult+' · Archivé':contact+' · '+format(sight!.target.distance)}
        {scanning&&zone&&<small data-scan-habitat={zone.id}>{zone.title}</small>}
        {scanning&&planet.biosphere&&<small data-biosphere-scan="earth">{planet.biosphere.line}</small>}
        {!scanning&&sight?.kind==='animal'&&<small>{sight.target.juvenile?'Jeune · ':''}
          {{rest:'Au repos',graze:'Pâture',walk:'En marche',alert:'Aux aguets',flee:'En fuite',
            stalk:'À l’approche',chase:'Poursuite',feed:'Repas',display:'Parade'}[sight.target.state]}</small>}
        {!scanning&&sight?.kind==='track'&&<small>Âge estimé · {Math.ceil(sight.target.age)} s</small>}
      </div>}
      <svg className={css.reticle} aria-hidden="true" viewBox="-20 -20 40 40">
        {[0,120,240].map(a=><path key={a} transform={'rotate('+a+')'} d="M-5 -13 L0 -10 L5 -13 M0 -17 V-11" />)}
        <circle r="1" fill="currentColor"/>
      </svg>
      {(distance!==null||op.active||op.phase==='complete')&&<div className={css.compass}
        data-winch={winching||undefined} data-rescue={recall.emergency||undefined}
        data-planet-distance={info.distance!==null?Math.round(info.distance):undefined}>
        {distance!==null&&!winching&&<span style={{transform:'rotate('+(angle??0)+'rad)'}}>↑</span>}
        <div>
          {recall.active&&<><b>{recall.hint}</b><meter min={0} max={1} value={recall.progress} aria-label={`Rappel · ${expeditionHull(f.s).label}`}/></>}
          {!recall.active&&op.phase!=='idle'&&<b data-testid="operation-hint">{op.hint}</b>}
          {recall.safety&&<strong className={css.winchAlarm} role="alert">{recall.safety}</strong>}
          {winching?<dl aria-label="Treuil" className={css.winch} data-caution={recall.caution}>
            <div><dt>Câble</dt><dd>{decimal(recall.cable)} m</dd></div>
            <div><dt>Angle</dt><dd>{decimal(recall.angle)}°</dd></div>
            <div><dt>Déport</dt><dd>{Math.round(recall.sway*100)} cm</dd></div>
            <div><dt>Tension</dt><dd>{Math.round(recall.tension)} N</dd></div>
          </dl>:distance!==null&&<div>{recall.active?(recall.phase==='relocate'?'Repli':'Treuil'):post?'Poste':s.onFoot?pod?'Capsule':beacon?'Balise':s.drop?'Navette':'Coque':'Cible'} · {format(distance)}</div>}
          {op.heat>.01&&<meter min={0} max={1} value={op.heat} aria-label="Échauffement"/>}
        </div>
      </div>}
    </>}
    <section className={css.bottom}>
      <MaskSignal info={planet.visor}/>
      {planet.visorNote&&<small role="status">{planet.visorNote}</small>}
      {s.recovery&&<small role="status">Reprise en vol · {s.recovery==='water'?'rive déplacée':s.recovery==='building'?'bâtiment sous la coque':'appuis instables'}</small>}
      {s.refusal&&<small role="status">{s.refusal}</small>}
      {(streets.unavailable||dem.errors>0||dem.networkErrors>0)&&<small role="status">Données partielles · cartes intégrées actives</small>}
      {warning&&<small role="alert">Vol en mémoire · enregistrement local indisponible</small>}
      {canTransfer&&!delivery&&!s.auto&&!s.assist&&!s.landing&&<button className={css.transfer} data-planet-action="mission" onClick={()=>game.closePlanet(true)} aria-label="Préparer une mission ici"><span>Préparer une </span>mission ici ↗</button>}
      {!s.mask&&recall.safety&&<small role="alert">{recall.safety} · {recall.hint}</small>}
      {s.onFoot&&!moving&&!pod&&(recall.block||s.recallIssue)&&!recall.active&&<small role="status">{recall.hint} · {recall.weather} · Rafales {Math.round(recall.gust*3.6)} km/h</small>}
      {delivery&&!s.onFoot&&(!deploying||s.drop?.phase==='fall')&&
        <div className={css.dropHint} role="status" data-block={!!(delivery.warning||delivery.block)}>
          <b>{delivery.name}</b>
          {!deploying&&<span>{delivery.mass} kg · 55 – {delivery.max.toLocaleString('fr-FR')} m</span>}
          <span>{delivery.hint}</span>
        </div>}
      {!deploying&&<div className={css.actions}>
        {!moving&&!recall.active&&<button data-planet-action="register" onClick={()=>game.directoryMode('earth')}><kbd>Y</kbd>Registre</button>}
        {s.onFoot&&!moving&&!pod&&(!info.winchKey||recall.active)&&act('recall',recall.label,'H',recall.active,!recall.enabled)}
        {!delivery&&!moving&&!recall.active&&act('operation',op.label,'O',op.active,!op.enabled)}
        {!moving&&!recall.active&&act('scan',contact?'Identifier':'Scanner','L',scanning,!s.mask||s.charge<SCAN_COST||scanning)}
        {canRelease&&(s.release?act('ship','Navette','3'):<>
          {s.agl<=20000&&<>{act('pod','Capsule','1')}{act('drop','Harnais','2')}</>}
          {spearAvailable&&act('spear','Drop Spear','4')}
        </>)}
      </div>}
      {!recall.active&&<div className={css.main}>
        {info.winchKey?act('recall',beacon?'Balise de retour':info.prompt,'H',false,!info.enabled):
          info.enabled?act('interact',info.prompt,'E'):!s.release&&<strong>{info.prompt}</strong>}
        {moving||deploying?null:s.onFoot?act('guide',pod?'Vers la capsule':beacon?'Vers la balise':'Vers la coque','R',s.auto):act('descend',s.assist==='descend'?'Stabiliser':'Descendre','N',s.assist==='descend')}
        {!s.onFoot&&!deploying&&act('ascend',s.assist==='ascend'?'Stabiliser':'Monter','H',s.assist==='ascend')}
      </div>}
      <div className={css.bar}>
        {!tunnel&&act('view',s.third?'Vue interne':'Vue externe','V')}
        {!aboard&&(!deploying||s.drop?.phase==='fall')&&act('fast',info.mode,'F',s.fast!==0)}
        {act('thermal','Thermique','T',s.thermal,!s.mask||!s.charge)}
        {!recall.active&&act('cloak','Camouflage','G',s.cloak,!s.mask||!s.charge)}
        {(!planet.visor||planet.visor.id)&&act('mask',planet.visor?maskAction(planet.visor):'Masque','M',s.mask,!!planet.visor?.operation)}
        {!moving&&!deploying&&!recall.active&&planet.visor?.id&&planet.visor.location!=='ground'&&act('drop-mask','Déposer','Maj M',false,!!planet.visor.operation)}
        {!recall.active&&!deploying&&act('day','Midi local','J')}
        {!locked&&act('pilot',s.manual?'Manuel':'Stabilisé','',!!s.manual)}
        {!s.onFoot&&!deploying&&!!s.target&&act('guide','Guidage','R',s.auto)}
        {deploying?(s.drop?.phase==='release'||s.drop?.phase==='fall')&&act('back','Récupérer','X'):
          (!s.onFoot||op.active||recall.active)&&act('back',s.onFoot?'Interrompre':'Freiner','X')}
      </div>
      <small className={css.hint}>{deploying?'ZQSD / WASD · Trajectoire　 Espace / C · Freiner / plonger':aboard?'E · Descente　 V · Vue':tunnel?'ZQSD / WASD · Marchez vers l’une des deux issues　 Maj · Courir':`ZQSD / WASD · Déplacement　 ${s.onFoot?'Maj · Courir':'Espace / C · Altitude'}`}　 Flèches ou glisser · Regard　 Échap · Aide</small>
    </section>
    </>}
    {pad}
    <small className={css.credit}>{surfaceWater.hasData()?surfaceWaterCredit.source+' · ':''}{localities.hasData()?'GeoNames · CC BY 4.0 · ':''}{fabric.hasData()?'WSF 3D · DLR · CC BY 4.0 · ':''}{streets.mode==='world'?'OpenFreeMap · OpenMapTiles · Overture Maps Foundation · ':''}© OpenStreetMap contributors</small>
  </section>;
}
