'use client';
import type {Cockpit} from './marshPassage';
import css from './SpeederHud.module.css';

type Props={r:Cockpit;act:()=>void;look:()=>void;map:()=>void;first:boolean;hold:(key:string,down:boolean)=>void};
const dec=(n:number)=>n.toFixed(1).replace('.',',');
export function SpeederHud({r,act,look,map,first,hold}:Props){
  const key=(key:string,name:string,label:string,text:string)=>
    <button aria-label={name} data-drive={key}
      onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);hold(key,true);}}
      onPointerUp={()=>hold(key,false)} onLostPointerCapture={()=>hold(key,false)}
      onPointerCancel={()=>hold(key,false)} onKeyDown={e=>{if(e.key==='Enter')hold(key,true);}}
      onKeyUp={()=>hold(key,false)} onBlur={()=>hold(key,false)}><kbd>{label}</kbd> {text}</button>;
  return <section className={css.root} data-speeder={r.braking?'braking':r.trained?'running':'training'}
    aria-label="Pilotage du Hunter Speeder">
    <div className={css.dials}>
      <div className={css.cap}>{r.ford?'Gué':r.trained?'Chaussée des Racines':'Essai de freinage'}</div>
      <div className={css.speed}><b>{dec(3.6*r.pace)}</b> km/h <span>{r.next} · {Math.ceil(r.distance)} m</span></div>
      <div className={css.gauge}><i style={{width:100*(r.charged<1?r.charged:r.pace/19.55)+'%'}}/></div>
      <div className={css.hold}>{r.goods==='sensor'?'Capteur de crue':r.goods==='record'?'Relevé scellé':r.done?'Convoi terminé':'À vide'}　/　{Math.floor(r.odometer)} m</div>
    </div>
    <div className={css.hint}>
      {!!r.pass&&<div className={css.trim} data-bypass={r.pass>0?'right':'left'} aria-hidden>
        <span style={{left:r.pass>0?'0%':'17.85%'}}/>
        <i style={{left:(r.lane+1)*50+'%'}}/>
      </div>}
      <span role="status">{r.hint}</span>
    </div>
    <div className={css.nav}>
      <button onClick={map} data-local="atlas"><kbd>P</kbd> Plan</button>
      <button onClick={look} data-local="view"><kbd>V</kbd> {first?'Arrière':'Guidon'}</button>
    </div>
    <div className={css.side} aria-label="Déport latéral">
      {key('KeyA','Déport à gauche','Q','◂')}{key('KeyD','Déport à droite','D','▸')}
    </div>
    <div className={css.thrust} aria-label="Poussée">
      {key('KeyW','Vers le village','Z','Village')}{key('KeyS','Vers la cité','S','Cité')}
    </div>
    <button className={css.stop} data-local="brake" disabled={!r.action} onClick={e=>{e.currentTarget.blur();act();}}>
      <kbd>E</kbd> {r.action??(r.braking?'Freinage':'Dans le gué')}
    </button>
  </section>;
}
