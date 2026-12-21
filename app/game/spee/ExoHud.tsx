import type {ReactNode} from 'react';
import {BOARD_RANGE,LAND_HEIGHT,DIG_LIMIT,type ExoAction} from './exoSurface';
import {rangeTo} from './exoTerrain';
import {starLanding} from './starflight';
import type {SpeeState} from './simulation';
import base from './SpeeMode.module.css';
import css from './ExoHud.module.css';

const phaseName={approach:'Approche',ascent:'Ascension',flight:'Vol libre',landed:'Au sol',foot:'Exploration'};
const heading=(r:number)=>String(Math.round(r*180/Math.PI+360)%360).padStart(3,'0')+'°';
const distance=(n:number)=>n<1000?Math.round(n)+' m':(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km';
type Props={s:SpeeState;act:(a:ExoAction)=>void;view:()=>void;pad:ReactNode};
export function ExoHud({s,act,view,pad}:Props){
  const log=s.space!,f=log.interstellar!,e=log.exo!,b=starLanding(f);
  if(!b)return null;
  const {phase,onFoot}=e,landed=phase==='landed',assist=phase==='approach'||phase==='ascent';
  const ship=e.ship&&rangeTo(e,e.ship,b.radius);
  const ground=e.floor;
  const action=(a:ExoAction,key:string,name:string,active=false,disabled=false)=>
    <button className={active?base.primary:undefined} data-exo-action={a} disabled={disabled}
      onClick={event=>{act(a);event.currentTarget.blur();}}><kbd>{key}</kbd>{name}</button>;
  return <section aria-label="Exploration planétaire" data-exo-body={b.id}
    data-exo-altitude={e.altitude} data-exo-ground={ground} data-exo-lat={e.lat} data-exo-lon={e.lon}>
    <div className={base.mission+' '+css.place}>
      <div className={base.eyebrow}>{b.kind==='moon'?'Lune':'Planète'} · {phaseName[phase]}</div>
      <h2>{b.name}</h2>
      <small>{b.environment}</small>
      <small>{e.lat.toFixed(5)}° · {e.lon.toFixed(5)}°</small>
    </div>
    <div className={base.telemetry}>
      <small>{onFoot?'Navette':'Hauteur sol'}</small>
      <strong>{distance(ship?.distance??e.altitude)}</strong>
      <small>Cap {heading(e.heading)} · {e.motion.toFixed(1)} m/s</small>
      <small>{onFoot?'Forages '+(log.exoDigs?.length??0)+' / '+DIG_LIMIT:'Rayon '+distance(b.radius)}</small>
      {ship&&<div className={css.compass}>
        <b style={{transform:'rotate('+(ship.bearing-e.heading)+'rad)'}}>↑</b> {heading(ship.bearing)}
      </div>}
    </div>
    <div className={base.prompt+' '+css.notice}>
      {f.warning?<strong role="status">{f.warning}</strong>:onFoot?<small>Forage à 5 m · Répétez pour approfondir</small>:
        assist?<small>Guidage vertical · Cap libre</small>:landed?null:
        <small>{e.altitude>LAND_HEIGHT?'Descendez à moins de 40 m pour vous poser':'Pose possible'}</small>}
    </div>
    <div className={base.actions}>
      {onFoot&&action('dig','G','Forer',true)}
      {(!assist||e.altitude<=LAND_HEIGHT)&&action('interact','E',onFoot?'Embarquer':landed?'Sortir':'Se poser',!onFoot,
        ship?ship.distance>BOARD_RANGE:e.altitude>LAND_HEIGHT)}
      {!onFoot&&action('land','N',assist?'Pilotage libre':'Rejoindre l’orbite')}
      <button onClick={event=>{view();event.currentTarget.blur();}}><kbd>V</kbd>{s.third?'Vue interne':'Vue arrière'}</button>
    </div>
    <div className={base.instructions}>ZQSD · Déplacement Maj · Accélérer {!onFoot&&'Espace / C · Monter / Descendre'}</div>
    {pad}
  </section>;
}
