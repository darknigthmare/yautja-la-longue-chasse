import {useEffect,useState,type CSSProperties} from 'react';
import {PAGE,techTuning,type TechKind,type TechReadout} from './exoTech';
import {SIGNS} from './techSigns';
import css from './ExoTech.module.css';

export type Wrist={open:boolean;pick:number;last:TechKind|null};
const strokes=SIGNS.map(sign=>sign.map(line=>'M'+line.map(([x,y])=>x+' '+y).join('L')).join(''));
export function Glyph({n}:{n:number}){return <svg viewBox="0 0 12 10" aria-hidden="true"><path d={strokes[((n%10)+10)%10]}/></svg>;}
/** The column of signs on the left edge of every lens. It breathes slowly: a sign changes at a time. */
export function LensColumn({seed}:{seed:number}){
  const [tick,step]=useState(0);
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const id=setInterval(()=>step(t=>t+1),620);
    return ()=>clearInterval(id);
  },[]);
  return <div className={css.column} aria-hidden="true">{Array.from({length:9},(_,i)=><Glyph key={i} n={seed*7+i*3+Math.floor((tick+i*5)/9)*(i+1)}/>)}</div>;
}

/** The open lid: three faces of ten devices, one digit each. The world does not wait. */
export function GauntletPanel({tech:t,wrist,press}:{tech:TechReadout;wrist:Wrist;press:(kind?:TechKind|'page'|null)=>void}){
  const page=Math.floor(wrist.pick/PAGE),shown=t.devices.slice(page*PAGE,(page+1)*PAGE);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
      const n=/^(?:Digit|Numpad)([0-9])$/.exec(e.code)?.[1],kind=n&&t.devices[page*PAGE+(+n+9)%10]?.kind,turn=e.code==='Tab';
      if(!kind&&!turn&&e.code!=='Escape')return;
      // Read before the hands of the hunt: the digits are theirs otherwise.
      e.preventDefault();e.stopPropagation();press(turn?'page':kind||null);
    };
    window.addEventListener('keydown',key,true);
    return ()=>window.removeEventListener('keydown',key,true);
  },[t,press,page]);
  return <section className={css.panel} aria-label="Ordinateur de poignet" data-tech-panel={page}>
    <button className={css.turn} data-tech-page={page} onClick={()=>press('page')}>{techTuning.pages.map((name,i)=><span key={name} data-on={i===page||undefined}>{name}</span>)}<kbd>Tab</kbd></button>
    <ol>{shown.map((d,i)=><li key={d.kind}><button data-tech={d.kind} data-pick={page*PAGE+i===wrist.pick||undefined} data-on={d.on||undefined} aria-pressed={d.on||undefined} aria-disabled={!d.ready||undefined}
      onClick={()=>press(d.kind)}>
      <kbd>{(i+1)%10}</kbd><Glyph n={i+page*3}/><strong>{d.name}</strong>{d.left!==undefined&&<b>{d.left}</b>}{d.charge>0&&!d.on&&<em>−{d.charge}</em>}</button></li>)}</ol>
    <p>{t.devices[wrist.pick].note}</p>
    <button className={css.shut} data-tech-close="" onClick={()=>press(null)}>Refermer</button>
  </section>;
}

/** What still runs once the lid is shut. */
export function TechLine({tech:t,trail}:{tech:TechReadout;trail?:string|null}){
  const {bomb}=t,{near}=t,own=near&&t.devices.find(d=>d.kind===near);
  return <div className={css.line} data-tech-shield={t.shield||undefined} data-tech-map={t.map||undefined} data-tech-falcon={t.falcon===null?undefined:t.falcon.toFixed(0)} data-tech-near={near??undefined} data-tech-lost={t.lost||undefined} data-tech-bound={t.bound||undefined} data-tech-hung={t.hung||undefined} data-tech-pearl={t.pearl>0||undefined} data-tech-trail={t.trail?.count} data-tech-beacon={t.beacon?.distance.toFixed(0)} data-tech-shrine={t.shrine||undefined} data-tech-flay={t.flay||undefined} data-tech-count={bomb?.seconds.toFixed(1)}
    data-tech-used={t.devices.map(d=>d.left??'-').join(',')}>
    {bomb&&<div className={css.bomb} role="timer" aria-label={'Explosion dans '+Math.ceil(bomb.seconds)+' secondes'} data-safe={bomb.safe||undefined}>
      <span aria-hidden="true">{[0,1,2,3].map(i=><i key={i} style={{opacity:bomb.seconds>i*3.25?1:.16} as CSSProperties}><Glyph n={Math.floor(bomb.seconds*(3+i))+i*3}/></i>)}</span>
      <strong>{Math.ceil(bomb.seconds)} s · {Math.round(bomb.distance)} m</strong>
      <small>{bomb.safe?'Hors du souffle':'Dans le souffle · Fuyez à l’opposé'}{near==='destruct'?' · 7 puis 0 pour arrêter':''}</small>
    </div>}
    {t.falcon!==null&&<small data-scout={t.scout??'orbit'}>Faucon · {t.scout==='follow'?'Suivi':t.scout==='watch'?'Veille':t.scout==='forward'?'En avant':'Orbite'} · {Math.ceil(t.falcon)} s · {t.marks} repère{t.marks===1?'':'s'}</small>}
    {t.field.map(d=><small key={d.kind} data-field={d.kind}>{d.name} · {Math.round(d.distance)} m · {Math.ceil(d.seconds)} s{d.energy!==undefined?' · '+Math.ceil(d.energy)+'/48':''}</small>)}
    {t.shield&&<small>Bouclier ouvert</small>}
    {t.pearl>0&&<small>Voile de la bille · {Math.ceil(t.pearl)} s</small>}
    {t.trail&&<small>Piste · {trail??'Espèce prélevée'}</small>}
    {t.shrine&&<small>Autel présent</small>}
    {t.flay&&<small>Outil de dépouille</small>}
    {t.beacon&&t.beacon.distance>12&&<small><i className={css.way} style={{transform:`rotate(${t.beacon.turn}rad)`}} aria-hidden="true">↑</i>Balise · {t.beacon.distance<1000?Math.round(t.beacon.distance)+' m':(t.beacon.distance/1000).toFixed(1).replace('.',',')+' km'}</small>}
    {t.clean>0&&<small>Sans odeur · {Math.ceil(t.clean)} s</small>}
    {own&&near!=='destruct'&&near!=='sift'&&<small><kbd>7</kbd>Reprendre · {own.short}</small>}
  </div>;
}
