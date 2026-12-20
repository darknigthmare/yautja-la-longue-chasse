import type {ReactNode} from 'react';
import {streetCredits} from './planetStreets';
import {spaceInfo} from './space';
import type {Expedition,Frame} from './Expedition';
import type {Action} from './simulation';
import base from './SpeeMode.module.css';
import css from './SpaceHud.module.css';

type View={f:Frame;game:Expedition};
const heading=(r:number)=>String(Math.round(r*180/Math.PI+360)%360).padStart(3,'0')+'°';
const distance=(n:number)=>n<10000?Math.round(n)+' m':Math.round(n/1000).toLocaleString('fr-FR')+' km';
const orders={manual:'Vol libre',brake:'Freinage',route:'Guidage',approach:'Approche terrestre',return:'Retour au sas',align:'Alignement',surface:'Descente'};

export function Satellite({f,game}:View){
  const d=f.detail;
  return <button aria-pressed={d.online} data-spee-action="satellite" onClick={()=>game.detail(!d.online)}
    title="Imagerie Sentinel-2 · Envoie les numéros de tuiles de la zone visible à EOX">
    {d.online?d.loading?'EOX '+d.loaded+'/'+d.total:d.errors?'EOX · repli':d.loaded?'EOX · z'+d.zoom:'EOX · zoomer':'Satellite HD · en ligne'}
  </button>;
}

export function ImageryCredit(){
  return <details className={css.credit}>
    <summary>EOxCloudless · CC BY 4.0</summary>
    <a target="_blank" rel="noreferrer" href="https://cloudless.eox.at/">EOxCloudless</a> by <a target="_blank" rel="noreferrer" href="https://eox.at/">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016) · <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><br/>
    <a target="_blank" rel="noreferrer" href="https://maps.eox.at/">Tuiles EOX</a> · reprojection et éclairage du jeu
  </details>;
}

export function GroundScale({f}:{f:Frame}){
  if(!f.groundPoint||f.altitude>80000||!f.metresPerPixel)return null;
  const max=f.metresPerPixel*112,unit=10**Math.floor(Math.log10(max));
  const size=unit*(max/unit>=5?5:max/unit>=2?2:1);
  return <div className={css.rule} style={{width:size/f.metresPerPixel}}>{distance(size)}</div>;
}

export function GroundTools({f,game}:View){
  const ground=f.groundPoint,streets=f.streets,online=streets.mode==='world';
  if(!ground)return null;
  const chart=f.s.phase==='space',locked=f.s.space?.order==='surface';
  return <div className={css.survey}>
    <div><button data-spee-action="inspect" onClick={()=>game.inspect()}>Zoom local</button><Satellite game={game} f={f}/></div>
    <button data-spee-action="streets" aria-pressed={online} onClick={()=>game.streets(!online)}
      title="OpenFreeMap reçoit les numéros de tuiles de la sélection et de la vue rapprochée">
      {online?streets.unavailable?'OSM indisponible · désactiver':streets.loading?'Chargement OSM…':'OpenFreeMap · '+streets.loaded+' / 9':'Routes et bâtiments en ligne'}</button>
    {online&&<small>{streetCredits}</small>}
    <small data-spee-surface={ground.wet?'water':'land'}>{ground.name||(ground.wet?'Eau · survol':'Sol')} · {Math.round(ground.height).toLocaleString('fr-FR')} m
      {f.detail.online?' · '+(f.detail.errors?'Imagerie partielle':f.detail.source):' · '+f.detail.source}</small>
    {chart?<>{!locked&&<div>
      <button data-spee-action="course" onClick={()=>game.course()}>Mettre le cap</button>
      {f.s.space?.skiff&&<button data-spee-action="approach" onClick={()=>game.course(true)}>Descendre ici</button>}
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
  const skiff=!!log.skiff;
  function button(action:Action,key:string,name:string,on?:boolean){
    return <button data-spee-action={action} aria-pressed={on}
      onClick={e=>{game.command(action);e.currentTarget.blur();}}><kbd>{key}</kbd>{name}</button>;
  }
  return <>
    <div className={base.mission}>
      <div className={base.eyebrow}>{skiff?'Navette':'Vaisseau-mère'}</div>
      <h2>{orders[log.order]}</h2>
      {range!==null&&bearing!==null?<div className={base.bearing}><span style={{transform:'rotate('+bearing+'rad)'}}>↑</span>
        {home?'Sas':'Cible'} · {distance(home&&carrier!==null?carrier:range)}</div>:<small>Sans destination</small>}
      {carrier!==null&&!home&&<small>Vaisseau-mère · {distance(carrier)}</small>}
    </div>
    <div className={base.telemetry}>
      <strong>{distance(h.altitude)}</strong>
      <small>{Math.round(info.velocity)} m/s · ×{info.rate}</small>
      <small>Cap {heading(h.heading)} · {h.up.toFixed(0)} m/s ↑</small>
      <small>{h.lat.toFixed(4)}° · {h.lon.toFixed(4)}°</small>
    </div>
    <div className={base.prompt}>
      {log.warning&&<strong role="status">{log.warning}</strong>}
      {!home&&<button data-spee-action="interact" className={base.primary} onClick={()=>game.command('interact')}>
        <kbd>E</kbd>{skiff?log.target?'Descendre vers la cible':'Descendre ici':'Rejoindre le hangar'}</button>}
    </div>
    <div className={base.actions}>
      {button('tracker','P','Carte')}
      {button('view','V','Vue')}
      {log.target&&!home&&button('guide','R','Cap',log.order==='route')}
      {button('fast','F',log.boost?'×1':'Accélérer',log.boost)}
      {button('back','X','Frein',log.order==='brake')}
      {skiff&&button('recall','H','Amarrer',home)}
    </div>
    <div className={base.instructions}>ZQSD / WASD · Poussée　 Maj · Pleine puissance　 Espace / C · Altitude　 Flèches ou glisser · Cap</div>
    {pad}
  </>;
}
