import type {ReactNode} from 'react';
import {bayInfo,sameOrbit,type SpaceLog} from './space';
import {OUTER_Z} from './bayPilot';
import type {Expedition} from './Expedition';
import type {Action} from './simulation';
import base from './SpeeMode.module.css';
import css from './BayHud.module.css';

type Props={game:Expedition;log:SpaceLog};
const value=(n:number)=>Math.abs(n)<.005?'0':n.toFixed(Math.abs(n)<10?2:1);
const deg=(a:number)=>value(a*180/Math.PI)+'°';
const tick=(offset:number)=>Math.max(-43,Math.min(43,offset*22));

export function BayButton({game,log}:Props){
  if(log.voyage||log.survey||!log.skiff||!sameOrbit(log))return null;
  return <button data-spee-action="dock" title="Amarrage manuel à moins de 3 km du sas"
    onClick={e=>{game.command('dock');e.currentTarget.blur();}}><kbd>U</kbd>Baie</button>;
}

export function BayHud({game,log,pad}:Props&{pad:ReactNode}){
  const b=bayInfo(log);
  if(!b)return null;
  const exit=log.berth==='exit'||log.berth==='guide';
  const safe=b.safe&&!exit,ax=tick(b.x/b.limit.x),ay=tick(-b.dy/b.limit.y);
  const target=exit?'Dégagement':log.berth==='orient'?'Orientation':b.z<OUTER_Z?'Approche':'Dans la baie';
  const cue=exit?'Recul vers la sortie':log.warning||b.cue;
  function button(action:Action,key:string,name:string,on=false){
    return <button data-spee-action={action} aria-pressed={on}
      onClick={e=>{game.command(action);e.currentTarget.blur();}}><kbd>{key}</kbd>{name}</button>;
  }
  return <>
    <section className={css.reading} data-spee-berth={log.berth} data-safe={safe}
      data-bay-z={b.z} data-bay-x={b.x} data-bay-y={b.dy} data-bay-speed={b.vz}>
      <div className={css.title}>{target}</div>
      <strong>{value(Math.max(0,b.close))} m</strong><span> avant prise</span>
      <div className={css.velocity} data-alert={!b.steady}>
        {value(b.vz)} / {value(b.limit.speed)} m/s</div>
      <div>Dérive　{value(b.drift)} m/s</div>
      <div className={css.cue} role="status">{cue}</div>
    </section>
    <section className={css.align} data-safe={safe} aria-label="Écart par rapport au centre du sas">
      <svg viewBox="-54 -54 108 108" fill="none" stroke="currentColor" aria-hidden="true">
        <circle r="48" strokeOpacity=".36"/>
        <path d="M-51 0H-6M6 0H51M0 -51V-6M0 6V51" strokeOpacity=".48"/>
        <path d="M-22 -13V-22H-13M13 -22H22V-13M22 13V22H13M-13 22H-22V13" strokeWidth="2"/>
        <circle r="3" stroke="#fff"/>
        <path d={'M0 0 L'+ax+' '+ay} strokeDasharray="2 3"/>
        <path transform={'translate('+ax+' '+ay+') rotate('+b.roll*180/Math.PI+')'}
          d="M-10 3L-2 1L0 -5L2 1L10 3L0 5Z" fill="currentColor" stroke="#001116"/>
      </svg>
      <div>
        <div data-alert={!b.offset}>{b.x>0?'→':'←'} {value(Math.abs(b.x))} m</div>
        <div data-alert={!b.offset}>{b.dy>0?'↓':'↑'} {value(Math.abs(b.dy))} m</div>
        <div data-alert={!b.aligned}>Cap {deg(b.yaw)}</div>
        <div data-alert={!b.aligned}>Nez {deg(b.pitch)}</div>
        <div data-alert={!b.aligned}>Roulis {deg(b.roll)}</div>
      </div>
    </section>
    <div className={css.controls}>
      {button('guide','R','Orienter',log.berth==='orient')}
      {button('back','X','Freiner',log.order==='brake')}
      {button('view','V','Vue')}
      {button('dock','U','Dégager',exit)}
      {button('recall','H','Auto',log.berth==='guide')}
    </div>
    <div className={base.instructions}>Z / S · Avancer ou reculer　 Q / D · Translation　 Espace / C · Hauteur　 Flèches · Cap et assiette　 Maj · Poussée forte</div>
    {pad}
  </>;
}
