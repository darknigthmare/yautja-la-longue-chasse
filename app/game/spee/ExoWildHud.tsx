import type {CSSProperties} from 'react';
import {exoHuntBody} from './exoBestiary';
import {lineage,type Snare} from './exoLineages';
import {naturalistTuning,type NaturalistRegister} from './exoNaturalist';
import type {WildReadout} from './exoWildSession';
import {RidePanel,TitanBearing,TitanCard,TitanWarning} from './ExoTitanHud';
import {CityBearing,CityPanel} from './ExoCityHud';
import camp from './ExoCamp.module.css';
import css from './ExoHunt.module.css';

const percent=(n:number)=>Math.round(Math.min(1,Math.max(0,n))*100);
const signs:Record<string,string>={tell:'Elle vous a senti',strike:'Elle frappe',recover:'Refermée · À découvert'};
const place=(w:{system:string;body:string})=>exoHuntBody(w)?.name??w.body;

/** Toits d'un peuple au loin, tant que rien ne presse. */
export function HamletBearing({wild:{hamlet:h,titan,city}}:{wild:WildReadout}){
  if(!h&&!titan&&(!city||city.inside||city.level))return null;
  return <div className={camp.bearings} style={{marginTop:38}}>{h&&<div data-hamlet-range={Math.round(h.distance)} data-hamlet-turn={h.turn.toFixed(3)}>
    <span>{h.known?h.name:'Toits habités'} · {Math.round(h.distance/10)*10} m</span><b aria-hidden="true" style={{transform:'rotate('+h.turn+'rad)'}}>↑</b></div>}{titan&&titan.mode!=='dead'&&<TitanBearing titan={titan}/>}{city&&<CityBearing city={city}/>}</div>;
}
/** The plant in the axis, the root around the legs, the specimen at hand. */
export function WildPanel({wild:w,hold,quiet,consult}:{wild:WildReadout;hold:(down:boolean)=>void;quiet:boolean;consult:(action?:import('./cityLife').CivicAction)=>void}){
  const {snare:t,gather:g}=w;
  return <>
    {w.city&&<CityPanel city={w.city} quiet={quiet&&!t} consult={consult}/>}
    {t&&quiet&&!w.titan?.ride&&<div className={css.card} data-known={t.known} data-snare={t.mode} data-snare-distance={t.distance.toFixed(1)} data-snare-hp={t.hp.toFixed(2)}>
      <div><strong>{t.name}</strong><span>{Math.round(t.distance)} m</span></div>
      {t.hp<1&&<i className={css.wound} style={{'--fill':percent(t.hp)+'%'} as CSSProperties}/>}
      <small data-worthy={t.mode==='tell'||undefined}>{signs[t.mode]??t.label}</small>
      <small className={css.extra}>{t.habit}</small>
      {t.mode==='still'&&<small>Elle sent les pas · Immobile, elle vous oublie</small>}
    </div>}
    {w.titan&&(w.titan.near||w.titan.ride)&&quiet&&(!t||w.titan.ride)&&<TitanCard titan={w.titan}/>}
    {w.titan?.ride?<RidePanel titan={w.titan} hold={hold}/>:w.titan&&!w.held&&!g&&!w.warning&&<TitanWarning titan={w.titan}/>}
    {!w.titan?.ride&&(w.held||g||w.warning)&&<div className={css.centre} data-snare-held={w.held||undefined}>
      {w.held&&<strong role="alert" data-tone="warn"><kbd>F</kbd> Trancher la prise</strong>}
      {g&&<button className={css.take} data-snare-gather aria-label={'Maintenir pour cueillir '+g.name}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);hold(true);}}
        onPointerUp={()=>hold(false)} onPointerCancel={()=>hold(false)} onLostPointerCapture={()=>hold(false)}
        style={{'--fill':percent(g.progress)+'%'} as CSSProperties}><kbd>E</kbd>{g.label?'Maintenir · '+g.label:g.progress?'Cueillette…':'Maintenir · Cueillir le spécimen'}</button>}
      {w.warning&&<small>{w.warning}</small>}
    </div>}
  </>;
}
/** What the hunter cut, and whom they met. Neither is ever counted as a trophy. */
export function Naturalist({register:r,page}:{register:NaturalistRegister;page:'flora'|'peoples'}){
  if(page==='flora'){
    if(!r.flora.length)return <p className={css.empty}>Herbier vide. Certaines plantes sentent les pas et attaquent : abattez-en une, puis maintenez E pour en garder un spécimen.</p>;
    return <><p className={css.tally}>Plantes chasseuses {r.flora.length} · Une plante coupée repousse en {naturalistTuning.snares.regrowDays} jours</p>
      <ul className={css.species}>{[...r.flora].reverse().map(f=>{const l=lineage(f.lineage) as Snare;return <li key={f.lineage} data-seen={true} data-book-flora={f.lineage}>
        <Swatch hues={l.hues}/><div><strong>{l.name}</strong><small>{l.label} · {place(f)}</small><small>{l.note}</small><small>Spécimens {f.count}</small></div></li>;})}</ul></>;
  }
  if(!r.met.length)return <p className={css.empty}>Aucun peuple rencontré. Approchez d’un hameau sans voile ni bête à vos trousses, et sans tirer.</p>;
  return <><p className={css.tally}>Peuples rencontrés {r.met.length} · Jamais des proies</p>
    <ul className={css.species}>{[...r.met].reverse().map(m=>{const l=lineage(m.lineage)!;return <li key={m.system+m.body} data-seen={true} data-book-people={m.lineage}>
      <Swatch hues={l.hues}/><div><strong>{l.name}</strong><small>{place(m)}</small><small>{l.note}</small></div></li>;})}</ul></>;
}
export const Swatch=({hues}:{hues:readonly (string|number)[]})=><svg viewBox="0 0 64 66" aria-hidden="true" className={css.skull}>
  {hues.slice(0,3).map((h,i)=><path key={i} d={'M32 60C'+(10+i*7)+' '+(44-i*3)+' '+(12+i*7)+' '+(20+i*8)+' 32 '+(6+i*11)+'c'+(20-i*7)+' '+(14-i*3)+' '+(22-i*7)+' '+(38-i*8)+' 0 '+(54-i*11)+'z'}
    style={{fill:typeof h==='number'?'#'+h.toString(16).padStart(6,'0'):h,stroke:'none'}}/>)}</svg>;
