import type {EventReadout} from './exoEventSession';
import type {WrathReadout} from './exoWrathSession';
import css from './ExoEventHud.module.css';

const arrow=(turn:number)=><b aria-hidden="true" style={{transform:'rotate('+turn+'rad)'}}>↑</b>;
/** What happens on this world today, under the weather of the place. */
export function EventLines({event:e}:{event:EventReadout}){
  return <>
    {e.shower&&<small className={css.sky} data-event-shower={e.shower.on?'on':'soon'}>Pluie de météores · {e.shower.text}</small>}
    {e.migration&&<small className={css.herd} data-event-migration="soon">Grande migration · {e.migration}</small>}
    {e.herd&&<small className={css.herd} data-event-herd={Math.round(e.herd.distance)} data-event-turn={e.herd.turn.toFixed(2)} data-event-count={e.herd.count} data-amid={e.herd.amid||undefined} data-panic={e.herd.panic||undefined}>
      {e.herd.panic?'Colonne emballée':e.herd.amid?'Au milieu du troupeau':<>Grande migration · {e.herd.name}</>} · {Math.round(e.herd.distance)} m {arrow(e.herd.turn)}</small>}
    {e.warning&&<small role="alert">{e.warning}</small>}
  </>;
}
/** A stone about to fall close by. */
export function ImpactAlert({event:{threat:t}}:{event:EventReadout}){
  return t&&<div className={css.impact} role="alert" data-event-impact={Math.round(t.distance)}><strong>Impact</strong><span>{Math.round(t.distance)} m {arrow(t.turn)}</span></div>;
}
/** The anger of the world: its name, when, and where it stands. */
export function WrathLines({wrath:w}:{wrath:WrathReadout}){
  const n=w.now;
  return <>
    {n&&<small className={css.wrath} data-wrath={n.kind} data-wrath-on={n.on||undefined} data-wrath-distance={Math.round(n.distance)} data-calm={n.harmless||undefined}>
      {n.name} · {n.text}{(n.on||n.soon)&&<> · {Math.round(n.distance)} m {arrow(n.turn)}</>}</small>}
    {w.warning&&<small role="alert">{w.warning}</small>}
  </>;
}
/** It is here: what to do, in five words. */
export function WrathAlert({wrath:{now:n}}:{wrath:WrathReadout}){
  return n&&(n.close||n.soon)?<div className={css.impact+' '+css.anger} role="alert" data-wrath-alert={n.on?'on':'soon'} data-calm={n.harmless||undefined}><strong>{n.name}</strong><span>{n.on?n.advice:n.text} {arrow(n.turn)}</span></div>:null;
}
/** The dates that the hunter lived through. */
export function EventTally({lived=0,followed,stones}:{lived?:number;followed:number;stones:number}){
  return lived||followed||stones?<p className={css.tally} data-book-events>{[lived&&'Catastrophes traversées '+lived,followed&&'Migrations suivies '+followed,stones&&'Fers célestes récents '+stones].filter(Boolean).join(' · ')}</p>:null;
}
