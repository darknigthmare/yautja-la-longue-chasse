import type {CSSProperties} from 'react';
import type {ClimateReadout} from './exoClimateSession';
import css from './ExoClimateHud.module.css';

/** The air of the world on the edge of the mask: nothing while the mesh and the filter hold. */
export function ClimateEdge({climate:c}:{climate:ClimateReadout}){
  const hold=Math.min(1,Math.max(0,(60-c.guard)/60)*(c.load>.01||c.guard<=0?1:.6)+.3*c.fury*Math.min(1,c.load*2));
  return <div className={css.edge} data-kind={c.kind} data-gone={c.guard<=0||undefined} aria-hidden="true" data-climate-guard={Math.round(c.guard)} data-climate-shelter={c.shelter||undefined}
    data-climate-fury={c.fury.toFixed(2)} data-climate-load={c.load.toFixed(2)} style={{'--tint':c.tint,'--hold':hold.toFixed(2)} as CSSProperties}/>;
}
/** The danger, the storm that comes and the roof found, under the weather of the place. */
export function ClimateLines({climate:c}:{climate:ClimateReadout}){
  return <>
    {c.storm?<small className={css.storm} data-climate-storm={c.storm.here?'here':'soon'} data-here={c.storm.here||undefined}>{c.storm.here?'Se calme '+c.storm.text:<><b>{c.storm.name}</b> {c.storm.text}</>}</small>:
      c.label&&<small data-climate-label>{c.label}</small>}
    {c.shelter&&(c.storm?.here||c.guard<99.5)&&<small className={css.roof} data-climate-roof>À l’abri · {c.shelter}</small>}
    {c.warning&&<small role="alert">{c.warning}</small>}
  </>;
}
