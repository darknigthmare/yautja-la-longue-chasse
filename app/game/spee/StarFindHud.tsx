import type {FindReadout} from './spaceFindsSession';
import duel from './StarDuelHud.module.css';
import css from './StarFindHud.module.css';

type Props={finds:FindReadout;busy:boolean;act:()=>void;fire:(down:boolean)=>void;drop:()=>void};
/** What was heard, what can be done here, and the trigger once something can be broken. */
export function StarFindHud({finds,busy,act,fire,drop}:Props){
  const {note,offer,act:here,rocks,find,aimed}=finds,shoot=rocks>0||find?.kind==='wreck'&&!find.erased;
  return <div className={css.finds} data-find={find?.kind} data-find-state={find?find.erased?'erased':find.done?'done':'open':undefined} data-find-range={find?Math.round(find.range):undefined} data-rocks={rocks} data-find-aimed={aimed?aimed.rock?'rock':'wreck':undefined}>
    {note&&!busy&&<strong role="status" className={duel.note+' '+css.note} data-tone={note.tone} data-find-note>{note.text}</strong>}
    {offer&&<div className={css.offer} data-find-offer><span><b>{offer.name}</b> sur la route</span><i><b style={{transform:'scaleX('+offer.left+')'}}/></i>
      <button onClick={e=>{drop();e.currentTarget.blur();}}><kbd>Espace</kbd>Sortir et suivre</button></div>}
    {here&&<button className={css.act} data-find-act onClick={e=>{act();e.currentTarget.blur();}}><kbd>E</kbd>{here.text}
      {here.work>0&&<i role="meter" aria-label="Avancement" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(here.work*100)}><b style={{transform:'scaleX('+here.work+')'}}/></i>}</button>}
    {shoot&&<button className={css.fire} data-find-fire data-on={!!aimed} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);fire(true);}} onPointerUp={()=>fire(false)} onPointerCancel={()=>fire(false)} onLostPointerCapture={()=>fire(false)}><kbd>R</kbd>Tirer</button>}
  </div>;
}
