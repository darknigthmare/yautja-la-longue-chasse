import {SIGNS,STELAE,signStrokes,type RuinWord} from './exoRuins';
import type {RuinReadout} from './exoRuinSession';
import css from './ExoRuins.module.css';

/** The same strokes as on the stone. */
function Sign({sign}:{sign:number}){
  return <svg className={css.sign} viewBox="-1 -1 6 8" role="img" aria-label="signe inconnu">
    <path d={signStrokes(sign).map(([a,b,c,d])=>'M'+a+' '+b+'L'+c+' '+d).join('')}/></svg>;
}
export function Inscription({words}:{words:readonly RuinWord[]}){
  return <p className={css.line}>{words.map((w,i)=><span key={i}>{w.known?w.text:<Sign sign={w.sign}/>} </span>)}</p>;
}
const range=(n:number)=>n<1000?Math.round(n/10)*10+' m':(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km';

/** Bearing to the nearest stones that still have something to say. */
export function RuinBearing({ruins}:{ruins:RuinReadout}){
  const {next}=ruins;
  if(!next||ruins.text)return null;
  return <div className={css.bearing} data-ruin-range={Math.round(next.distance)} data-ruin-turn={next.turn.toFixed(3)} data-ruin-read={next.read}>
    {next.inside?<span>Stèles lues {next.read} / {STELAE}</span>:<><span>Vestiges · {range(next.distance)}</span>
      <b aria-hidden="true" style={{transform:'rotate('+next.turn+'rad)'}}>↑</b></>}
  </div>;
}

/** One stela through the mask. Words appear as its signs become familiar. */
export function StelaPanel({ruins,close}:{ruins:RuinReadout;close:()=>void}){
  const {text:t}=ruins;
  if(!t)return null;
  const understood=t.words.filter(w=>w.known).length;
  return <section className={css.stela} role="status" aria-label="Inscription" data-stela={t.index} data-stela-read={t.read} data-stela-learned={t.learned}>
    <header><h3>{understood>=t.words.length/2?t.title:'Inscription'}</h3>
      <ol aria-label={t.read+' stèles lues sur '+STELAE}>{Array.from({length:STELAE},(_,i)=><li key={i} data-on={i<t.read||undefined}/>)}</ol></header>
    <Inscription words={t.words}/>
    <footer><small>{t.completed?'Site lu en entier · Le suivant répond au loin':understood<t.words.length?'Signes compris '+t.learned+' / '+SIGNS:'Tous les signes sont compris'}</small>
      <button onClick={close}><kbd>E</kbd>Fermer</button></footer>
    {ruins.warning&&<small role="alert">{ruins.warning}</small>}
  </section>;
}
