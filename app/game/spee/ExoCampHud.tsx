import {useEffect} from 'react';
import type {CampReadout} from './exoCampSession';
import css from './ExoCamp.module.css';

const range=(n:number)=>n<1000?Math.round(n/10)*10+' m':(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km';
/** Smoke of someone else first, then the way back to one's own shelter. */
export function CampBearing({camp}:{camp:CampReadout}){
  const own=camp.camp&&camp.camp.distance>12?camp.camp:null,smoke=camp.smoke&&camp.smoke.distance>8?camp.smoke:null;
  if(!own&&!smoke)return null;
  return <div className={css.bearings}>
    {smoke&&<div data-smoke-range={Math.round(smoke.distance)} data-smoke-turn={smoke.turn.toFixed(3)}><span>{smoke.known?'Feu connu':'Fumée'} · {range(smoke.distance)}</span>
      <b aria-hidden="true" style={{transform:'rotate('+smoke.turn+'rad)'}}>↑</b></div>}
    {own&&<div data-camp-range={Math.round(own.distance)} data-camp-turn={own.turn.toFixed(3)}><span>Votre camp · {range(own.distance)}</span>
      <b aria-hidden="true" style={{transform:'rotate('+own.turn+'rad)'}}>↑</b></div>}
  </div>;
}

type Props={camp:CampReadout;pick:(index:number)=>void;confirm:()=>void;close:()=>void};
/** Someone by their fire. The words stay theirs, the answers are gestures. */
export function FirePanel({camp,pick,confirm,close}:Props){
  const {talk:t}=camp,open=!!t&&!t.answered,count=t?.choices.length??0;
  useEffect(()=>{
    if(!open)return;
    const key=(e:KeyboardEvent)=>{
      const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
      if(!n||+n>count||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
      e.preventDefault();pick(+n-1);confirm();
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[open,count,pick,confirm]);
  if(!t)return null;
  return <section className={css.fire} aria-label={'Feu de '+t.name} data-fire-who={t.who} data-fire-answered={t.answered||undefined}>
    <header><h3>{t.name}</h3><small>{t.role}</small></header>
    <p role="status">{t.words}</p>
    {t.answered?<footer><button data-fire-close="" onClick={close}><kbd>E</kbd>Reprendre la route</button></footer>:
      <ol>{t.choices.map((c,i)=><li key={c.label}><button data-fire-choice={i} data-on={i===t.pick||undefined} aria-disabled={!!c.blocked||undefined}
        onClick={()=>{pick(i);confirm();}}><kbd>{i+1}</kbd><span>{c.label}</span>{(c.blocked||c.cost)&&<small>{c.blocked||c.cost}</small>}</button></li>)}
        <li><button className={css.leave} data-fire-close="" onClick={close}><kbd>X</kbd>Laisser le feu</button></li></ol>}
    {camp.warning&&<small role="alert">{camp.warning}</small>}
  </section>;
}
