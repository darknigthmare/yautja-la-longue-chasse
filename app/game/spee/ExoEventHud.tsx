import type {EventReadout} from './exoEventSession';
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
/** The dates that the hunter lived through. */
export function EventTally({followed,stones}:{followed:number;stones:number}){
  return followed||stones?<p className={css.tally} data-book-events>{[followed&&'Migrations suivies '+followed,stones&&'Fers célestes récents '+stones].filter(Boolean).join(' · ')}</p>:null;
}
