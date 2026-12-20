import {useState,type ReactNode} from 'react';
import {Icon} from './InstrumentPanel';
import type {Frame,Expedition} from './Expedition';
import {PlanetChart} from './PlanetChart';
import {utc} from './SolarPanel';
import {surfaceBiome,surfacePoint} from './planetSurface';
import {demDetail,demCredits} from './planetDEM';
import lakes from './data/planetLakes.json';
import {planetHeight,RELIEF_SOURCE,RELIEF_CREDIT} from './planetRelief';
import {localSun} from './physics';
import type {FlightAction} from './planetFlight';
import css from './PlanetHud.module.css';
import base from './SpeeMode.module.css';

type View={game:Expedition;f:Frame};
const biomeLabels={ice:'Glaces',forest:'Forêt',desert:'Désert',mountain:'Montagne',grass:'Prairie',wetland:'Zone humide',ocean:'Océan'};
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

export function PlanetHud({f,game,pad}:{f:Frame;game:Expedition;pad:ReactNode}){
  const {state:s,info,chart,warning,canTransfer}=f.planet!;
  const altitude=s.altitude-s.agl;
  const biome=surfaceBiome(s.lat,s.lon,info.water?0:Math.max(.01,altitude));
  const surface=surfacePoint(s.lat,s.lon);
  const terrain=demDetail(s.lat,s.lon);
  const water=surface.wet?(surface.inland??'ocean'):'land';
  const label=surface.wet&&surface.inland?(surface.name||'Cours d’eau'):biomeLabels[biome];
  const level=surface.referenceLevel??surface.height;
  const probe=water==='lake'?(surface.reservoir?'Réservoir':'Lac')+(surface.estimated?' ≈ ':' · ')+format(level):
    water==='river'?'Largeur estimée · '+format(surface.width??0):
    water==='ocean'?RELIEF_SOURCE+' · Fond ≈ '+format(Math.max(0,-planetHeight(s.lat,s.lon))):
    info.pad&&s.agl<100?'Pente '+info.pad.slope.toFixed(1)+'° · Écart '+Math.round(info.pad.spread*100)+' cm':
    (terrain?.source??RELIEF_SOURCE)+' · Sol ≈ '+format(altitude);
  const sun=localSun(s.jd,s.lat,s.lon);
  const act=(action:FlightAction|'day'|'chart',label:string,key:string,active?:boolean,disabled=false)=>
    <button data-planet-action={action} aria-pressed={active} disabled={disabled}
      onClick={e=>{game.planetAction(action);e.currentTarget.blur();}}><kbd>{key}</kbd>{label}</button>;
  if(f.paused)return <div className={base.overlay}>
    <section className={base.dialog} role="dialog" aria-label="Vol planétaire en pause">
      <div className={base.eyebrow}>SPEE · Terre entière</div>
      <h2>Vol planétaire en pause</h2>
      <button className={base.primary} onClick={()=>game.resume()}>Reprendre</button>
      <button onClick={()=>game.closePlanet()}>Retour à la carte</button>
      <p>{coordinates(s)} · {utc(s.jd).replace('T',' ')} UTC</p>
      <p>{warning?'Enregistrement indisponible. Le vol reste en mémoire pour cette session.':'Position, appareil et commandes enregistrés dans ce navigateur.'} Le vol libre possède une sauvegarde indépendante de tes missions.</p>
      <p>Pour lancer une insertion, survole une terre et sélectionne « Préparer une mission ici ». La carte reprend ces coordonnées. Le hangar et les procédures du vaisseau, de la capsule et du harnais restent accessibles depuis la mission.</p>
      <p>ZQSD ou WASD pour te déplacer. Glisse ou utilise les flèches pour regarder. Espace et C changent l’altitude. Maj accélère. I fige la scène pour la photographier. P ouvre le plan de vol. F règle le temps. N descend, H remonte et X freine. À pied, R ramène à la coque.</p>
      <details>
        <summary>Données de la Terre</summary>
        <p>WGS84 · {RELIEF_SOURCE} · littoral Natural Earth · classes de couleur dérivées de Blue Marble, NASA Earth Observatory, mai 2004. Relief local de détail simulé. Les fonds marins restent sous la surface. Les valeurs sous le niveau marin à terre sont relevées pour le jeu.</p>
        <p>Les ports couverts utilisent les plans d’eau © OpenStreetMap contributors, ODbL 1.0. Les quartiers bâtis et leurs collisions sont disponibles dans les missions locales. Les côtes restent approximatives. Usage ludique uniquement.</p>
        <p>Terres, lacs et rivières · Natural Earth au 1:10 000 000, domaine public. Les largeurs sont simulées. Les niveaux de référence négatifs restent affichés, avec une surface de jeu à 0,10 m.</p>
        <pre className={css.credits}>{lakes.credit}</pre>
        {demCredits.map(({source,datum,credit})=><pre key={source+datum} className={css.credits}>{source} · {datum} · {credit}</pre>)}
        <pre className={css.credits}>{RELIEF_CREDIT}</pre>
      </details>
      <div className={css.quality}>{(['auto','eco','high'] as const).map((quality,i)=><button key={quality} aria-pressed={quality===f.quality} onClick={()=>game.setQuality(quality)}>{['Adaptatif','Économie','Haute définition'][i]}</button>)}</div>
    </section>
  </div>;
  if(chart)return <PlanetChart here={s} onGo={p=>game.planetTarget(p)} onClose={()=>game.planetAction('chart')}/>;
  const status=s.onFoot?'À pied':s.landing?'Atterrissage':s.assist==='ascend'?'Ascension':s.assist==='descend'?'Descente':s.braking?'Freinage':s.auto?'Guidage':s.agl>=100000?'Vol spatial':s.agl>=11000?'Haute atmosphère':'Vol libre';
  return <section className={css.hud} data-planet-water={water} data-planet-phase={s.onFoot?'foot':'flight'} data-planet-auto={s.auto} data-planet-assist={s.assist??'off'}>
    <header className={css.head}>
      <div><b>SPEE</b><span>TERRE ENTIÈRE</span></div>
      <button onClick={()=>game.closePlanet()} data-planet-action="exit">{info.canReturn?'Orbite':'Atlas'}</button>
      {!s.onFoot&&act('chart','Plan de vol','P')}
      <button aria-label="Mode photo" title="Mode photo · I" onClick={()=>game.photo()}><Icon id="camera"/></button>
      <button aria-pressed={f.audible} aria-label="Son" onClick={()=>game.audio()}><Icon id={f.audible?'sound':'mute'}/></button>
      <button aria-label="Pause" onClick={()=>game.pause()}><Icon id="pause"/></button>
    </header>
    {s.mask&&<>
      <section className={css.reading}>
        <small>{status}</small><strong title={label}>{label}</strong>
        <small data-planet-position>{coordinates(s)}</small>
        <small>{utc(s.jd).slice(11)} UTC · {sun.y<0?'Nuit':'Jour'} · {heading(s.heading)}</small>
        <small>{probe}</small>
      </section>
      <section className={css.telemetry}>
        <small>{s.onFoot?'Altitude':'Hauteur sol'}</small>
        <strong data-planet-altitude={Math.round(s.agl)}>{format(s.onFoot?s.altitude:s.agl)}</strong>
        <small>{Math.round(s.speed).toLocaleString('fr-FR')} m/s · ×{s.rate}</small>
        <small>Masque · {Math.round(s.charge)} %</small>
        <meter min={0} max={100} value={s.charge} aria-label="Charge"/>
      </section>
      <svg className={css.reticle} aria-hidden="true" viewBox="-20 -20 40 40">
        {[0,120,240].map(a=><path key={a} transform={'rotate('+a+')'} d="M-5 -13 L0 -10 L5 -13 M0 -17 V-11" />)}
        <circle r="1" fill="currentColor"/>
      </svg>
      {info.distance!==null&&<div className={css.compass} data-planet-distance={Math.round(info.distance)}>
        <span style={{transform:'rotate('+(info.bearing??0)+'rad)'}}>↑</span>
        {s.onFoot?'Coque':'Cible'} · {format(info.distance)}
      </div>}
    </>}
    <section className={css.bottom}>
      {s.recovery&&<small role="status">Reprise en vol à 12 m · {s.recovery==='water'?'rive déplacée':'appuis instables'}</small>}
      {warning&&<small role="alert">Vol en mémoire · enregistrement local indisponible</small>}
      {canTransfer&&!s.auto&&!s.assist&&!s.landing&&<button className={css.transfer} data-planet-action="mission" onClick={()=>game.closePlanet(true)}>Préparer une mission ici ↗</button>}
      <div className={css.main}>
        {info.enabled?act('interact',info.prompt,'E'):<strong>{info.prompt}</strong>}
        {s.onFoot?act('guide','Vers la coque','R',s.auto):act('descend',s.assist==='descend'?'Stabiliser':'Descendre','N',s.assist==='descend')}
        {!s.onFoot&&act('ascend',s.assist==='ascend'?'Stabiliser':'Monter','H',s.assist==='ascend')}
      </div>
      <div className={css.bar}>
        {act('view',s.third?'Vue interne':'Vue externe','V')}
        {act('fast',info.mode,'F',s.fast!==0)}
        {act('thermal','Thermique','T',s.thermal,!s.mask||!s.charge)}
        {act('cloak','Camouflage','G',s.cloak,!s.mask||!s.charge)}
        {act('mask','Masque','M',s.mask)}
        {act('day','Midi local','J')}
        {!s.onFoot&&!!s.target&&act('guide','Guidage','R',s.auto)}
        {!s.onFoot&&act('back','Freiner','X')}
      </div>
      <small className={css.hint}>ZQSD / WASD · Déplacement　 Flèches ou glisser · Regard　 {s.onFoot?'Maj · Courir':'Espace / C · Altitude'}　 Échap · Aide</small>
    </section>
    {pad}
    <small className={css.credit}>© OpenStreetMap contributors</small>
  </section>;
}
