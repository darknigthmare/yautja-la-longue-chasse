import type {CSSProperties} from 'react';
import {exoHuntBody} from './exoBestiary';
import {lineage} from './exoLineages';
import {titanTuning,type TitanRegister} from './exoTitanRules';
import type {TitanReadout} from './exoTitanSession';
import {Swatch} from './ExoWildHud';
import css from './ExoHunt.module.css';

const percent=(n:number)=>Math.round(Math.min(1,Math.max(0,n))*100);
const signs:Partial<Record<TitanReadout['mode'],string>>={warn:'Il vous a vu · Reculez ou voilez-vous',hunt:'Il vous cherche',tell:'Il va frapper · Quittez le cercle',strike:'Il frappe',recover:'À découvert'};

/** Un colosse au loin, tant que rien ne presse. */
export function TitanBearing({titan:t}:{titan:TitanReadout}){
  return <div data-titan-range={Math.round(t.distance)} data-titan-turn={t.turn.toFixed(3)}>
    <span>{t.known?t.name:'Colosse'} · {Math.round(t.distance/10)*10} m</span><b aria-hidden="true" style={{transform:'rotate('+t.turn+'rad)'}}>↑</b></div>;
}
/** What the mask says of the giant ahead: its knots, then the time left while it lies down. */
export function TitanCard({titan:t}:{titan:TitanReadout}){
  const r=t.ride,down=t.mode==='down',fighting=t.mode!=='calm'&&t.mode!=='warn',flies=!t.knots.length;
  return <div className={css.card} data-known={t.known} data-titan={t.mode} data-titan-distance={t.distance.toFixed(1)} data-titan-knots={t.knots.filter(k=>k>0).length} data-titan-core={t.core.toFixed(2)} data-titan-master={r?.master.toFixed(2)}>
    <div><strong>{t.known||fighting?t.name:'Colosse inconnu'}</strong><span>{Math.round(t.distance)} m</span></div>
    <small className={css.extra}>{t.label} · {t.tall} m {flies?'d’altitude':'de haut'}</small>
    {r&&!down&&<><small>Nœud de la nuque</small><i className={css.wound} style={{'--fill':percent(r.master)+'%'} as CSSProperties}/></>}
    {!flies&&!down&&!r&&<div aria-label={'Nœuds intacts : '+t.knots.filter(k=>k>0).length} style={{justifyContent:'flex-start'}}>{t.knots.map((k,i)=>
      <i key={i} className={css.wound} style={{'--fill':percent(k)+'%',flex:1} as CSSProperties}/>)}</div>}
    {down?<><i className={css.wound} style={{'--fill':percent(t.core)+'%'} as CSSProperties}/><small data-worthy>À terre · {Math.max(0,Math.ceil(t.left))} s pour l’achever</small></>:
      <small data-worthy={fighting||undefined}>{r?r.warn?'Il se débat':'Vous êtes sur lui':signs[t.mode]??t.note}</small>}
    {!flies&&!down&&!r&&fighting&&<small className={css.extra}>Rompez les nœuds lumineux des membres</small>}
    {!fighting&&!t.known&&<small data-titan-watch={t.watch.toFixed(2)}>{t.watch?'Observation '+percent(t.watch)+' %':'Immobile, observez-le pour l’inscrire'}</small>}
  </div>;
}
/** Hands on the hide: what holds, what to do, where the knot is. */
export function RidePanel({titan:t,hold}:{titan:TitanReadout;hold:(down:boolean)=>void}){
  const r=t.ride;
  if(!r)return null;
  const down=t.mode==='down';
  return <div className={css.centre+' '+css.ride} data-titan-ride={r.limb?'limb':'back'} data-titan-grip={r.grip.toFixed(2)} data-titan-spot={Number.isFinite(r.spot)?r.spot.toFixed(1):undefined} data-titan-reach={r.reach||undefined} data-titan-way={r.turn.toFixed(2)}>
    <div className={css.meter} data-low={r.grip<.3||undefined} style={{width:230}}><span>Prise</span>
      <i role="meter" aria-label="Prise" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(r.grip)} style={{'--fill':percent(r.grip)+'%'} as CSSProperties}/><b>{percent(r.grip)}</b></div>
    <button className={css.take} data-titan-brace aria-label="Maintenir pour s’agripper"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);hold(true);}}
      onPointerUp={()=>hold(false)} onPointerCancel={()=>hold(false)} onLostPointerCapture={()=>hold(false)}
      style={{'--fill':(r.brace?100:0)+'%'} as CSSProperties}><kbd>E</kbd>{r.warn?'Il se débat · Maintenir':r.brace?'Agrippé':'Maintenir · S’agripper'}</button>
    <small>{r.limb?'Avancez pour grimper jusqu’au dos':down||r.reach?<><kbd>F</kbd>{down?'Lames · Il est à terre':'Lames · Nœud à portée'}</>:
      <><b aria-hidden="true" style={{display:'inline-block',marginRight:7,transform:'rotate('+r.turn+'rad)'}}>↑</b>Nœud de la nuque · {Math.round(r.spot)} m</>}</small>
  </div>;
}
export function TitanWarning({titan:t}:{titan:TitanReadout}){return t.warning?<div className={css.centre}><small>{t.warning}</small></div>:null;}
/** Colossi watched and colossi brought down. Neither is ever counted as a trophy. */
export function TitanBook({register:r}:{register:TitanRegister}){
  const ids=[...new Set([...r.seen.map(s=>s.lineage),...r.fallen.map(f=>f.lineage)])].reverse(),name=(w:{system:string;body:string})=>exoHuntBody(w)?.name??w.body;
  if(!ids.length)return <p className={css.empty}>Aucun colosse inscrit. Repérez-en un à l’horizon, puis restez immobile face à lui pour l’observer. Pour l’abattre, rompez les nœuds lumineux de ses membres.</p>;
  return <><p className={css.tally}>Colosses observés {r.seen.length} · Abattus {r.fallen.length} · Une terre reste vide {titanTuning.place.emptyDays} jours</p>
    <ul className={css.species}>{ids.map(id=>{
      const l=lineage(id)!,seen=r.seen.find(s=>s.lineage===id),down=r.fallen.filter(f=>f.lineage===id),[system,body]=down[0]?.id.split('/')??[];
      return <li key={id} data-seen={true} data-book-titan={id}><Swatch hues={l.hues}/><div><strong>{l.name}</strong><small>{l.label} · {name(seen??{system,body})}</small><small>{l.note}</small>
        <small>{seen?'Observé':'Jamais observé au calme'}{down.length?' · Abattu '+down.length+' fois'+(down.some(f=>f.marked)?', marque prélevée':''):''}</small></div></li>;})}</ul></>;
}
