import {changeScale,distanceLabel,showMetres} from './flightUnits';
import style from './SpaceMarks.module.css';

/** One stream of metre values. Changing the readout also affects the 3D
 * labels on the next frame and never touches the navigation state. */
export function SpeedDisplay({speed}:{speed:number}){
  const hint=showMetres()?'Afficher les unités du clan':'Afficher les mètres et kilomètres';
  return <button className={style.units} title={hint} aria-label={hint} data-flight-units={showMetres()?'si':'clan'}
    onClick={e=>{changeScale();e.currentTarget.blur();}}>
    <strong data-space-speed>{distanceLabel(speed)}/s</strong>
    <span aria-hidden="true">⇄</span>
  </button>;
}
