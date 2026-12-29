import type {CivicAction} from './cityLife';
import {holdLimit} from './portMarket';
import type {CSSProperties} from 'react';
import {exoHuntBody} from './exoBestiary';
import {cityTuning} from './exoCityPlan';
import type {CityRegister} from './exoCityRules';
import {cityById, type CityReadout} from './exoCitySession';
import {Swatch} from './ExoWildHud';
import hunt from './ExoHunt.module.css';
import css from './ExoCity.module.css';

const percent=(n:number)=>Math.round(Math.min(1,Math.max(0,n))*100);
const range=(n:number)=>n<1000?Math.round(n/10)*10+' m':(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km';
const Arrow=({turn}:{turn:number})=><b aria-hidden="true" style={{transform:'rotate('+turn+'rad)'}}>↑</b>;
const signs:Record<string,string>={calm:'Ne vous a pas vu',move:'Vous cherche',tell:'Vise · Quittez sa ligne',strike:'Frappe',recover:'À découvert'};

/** Une cité au loin, sur le sol comme en vol. */
export function CityBearing({city:c}:{city:CityReadout}){
  return c.inside?null:<div data-city-range={Math.round(c.distance)} data-city-turn={c.turn.toFixed(3)} data-city-style={c.style}>
    <span>{c.known?c.name:c.look} · {range(c.distance)}</span><Arrow turn={c.turn}/></div>;
}
/** Ce que le masque lit de la loi des rues : l’alerte, la cible, puis celui qui se tient dans l’axe. */
export function CityPanel({city:c,quiet,consult}:{city:CityReadout;quiet:boolean;consult:(action?:CivicAction)=>void}){
  const {foe,wanted,notice,civic,route}=c;
  if(!c.inside&&!c.level)return null;
  return <>
    <div className={css.state} data-city={c.name} data-city-level={c.level} data-city-roof={c.roof} data-city-suspicion={c.suspicion.toFixed(2)}>
      <strong>{c.name}</strong><span role={c.level?'alert':undefined}>{c.alert}</span>
      <i role="meter" aria-label="Attention des sentinelles" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(c.level?1:c.suspicion)} style={{'--fill':percent(c.level?1:c.suspicion)+'%'} as CSSProperties}/>
      {!!c.passage&&!c.level&&<small>Libre passage · Armes au repos</small>}
      {route&&<small className={css.route} data-city-route>{route.place} · {route.arrived?'E · Borne':Math.ceil(route.distance)+' m'} · {route.seconds} s <Arrow turn={route.turn}/></small>}
      {c.high&&<small>Toit · {c.roof} m</small>}
      {wanted&&<small className={css.mark} data-city-wanted={wanted.kind} data-city-wanted-range={Math.round(wanted.distance)} data-city-wanted-turn={wanted.turn.toFixed(3)}>
        {wanted.name} · {range(wanted.distance)}{Math.abs(wanted.lift)>5?' · '+(wanted.lift>0?'+':'−')+Math.abs(wanted.lift)+' m':''} <Arrow turn={wanted.turn}/></small>}
    </div>
    {foe&&quiet&&!notice&&<div className={hunt.card} data-known data-city-foe={foe.kind} data-city-foe-mode={foe.mode} data-city-foe-distance={foe.distance.toFixed(1)} data-city-foe-hp={foe.hp.toFixed(2)}>
      <div><strong>{foe.name}</strong><span>{Math.round(foe.distance)} m</span></div>
      <i className={hunt.wound} style={{'--fill':percent(foe.hp)+'%'} as CSSProperties}/>
      <small data-worthy={foe.mode==='tell'||undefined}>{signs[foe.mode]??''}</small><small className={hunt.extra}>{foe.note}</small>
    </div>}
    {notice&&<section className={css.notice} role="status" aria-label="Avis de recherche" data-city-notice={notice.kind}>
      <header><h3>Avis de recherche</h3><small>{c.name}</small>
        <button type="button" onClick={()=>consult('close')} aria-label="Fermer la borne">×</button></header>
      <strong>{notice.name}</strong><p>{notice.kind} · {notice.note}</p><p>{notice.lair}.</p>
      <footer>{notice.done?<small>Déjà à terre. Un nouvel avis paraîtra à la saison prochaine.</small>:<button onClick={e=>{consult();e.currentTarget.blur();}}><kbd>E</kbd>{notice.taken?'Fermer':'Prendre la piste'}</button>}</footer>
      {civic&&<div className={css.civic} data-public-works>
        <header><h3>{civic.place}</h3><small>{civic.steward.role} · {civic.steward.name}</small></header>
        <small>{civic.population.toLocaleString('fr')} habitants · {civic.order}</small>
        <small>{civic.reputation} · Confiance {civic.trust} · Relève dans {civic.next} s</small>
        {civic.delivery.active?<button data-city-hand disabled={!civic.delivery.canHand} onClick={()=>consult('handOver')}>
          Remettre à {civic.delivery.gate} · {civic.delivery.seconds} s
        </button>:<button data-city-take disabled={!civic.delivery.canTake} onClick={()=>consult('dispatch')}>
          Porter un envoi · {civic.delivery.gate} · +5 crédits
        </button>}
        <header><h3>{civic.credit} crédits</h3><small>Soute {civic.hold} / {holdLimit}</small></header>
        {civic.lines.map(q=><div key={q.k} className={css.goods} data-city-stock={q.k}>
          <div><b>{q.name} · {q.qty}</b><small>{q.rate>=0?'+':''}{q.rate} / relève · {q.own} en soute</small></div>
          <button type="button" disabled={!q.buy} onClick={()=>consult('acquire-'+q.k as CivicAction)}>Acheter {q.ask}</button>
          <button type="button" disabled={!q.sell} onClick={()=>consult('deliver-'+q.k as CivicAction)}>Vendre {q.bid}</button>
          {q.built?<small>{q.project} · En service</small>:
            <button type="button" data-city-build={q.k} disabled={!q.build} onClick={()=>consult('build-'+q.k as CivicAction)}>
              {q.project} · {q.cost} crédits + 4 du stock local
            </button>}
        </div>)}
        <small>Chaque équipement apporte 2 unités par relève. À 4 de confiance les gardes laissent passer les chasseurs pacifiques.</small>
      </div>}
    </section>}
    {c.warning&&<small role="alert" className={css.warning}>{c.warning}</small>}
  </>;
}
/** Cities seen and wanted killers brought down. Neither is ever counted as a trophy. */
export function CityBook({register:r}:{register:CityRegister}){
  if(!r.visits.length)return <p className={hunt.empty}>Aucune cité traversée. Certains mondes en portent : suivez leur signal depuis la navette, posez-vous hors des murs, puis entrez à pied.</p>;
  return <><p className={hunt.tally}>Cités traversées {r.visits.length} · Avis honorés {r.marks.filter(m=>m.called).length} · Marques {r.marks.length} · Les passants ne sont jamais des proies</p>
    <ul className={hunt.species}>{[...r.visits].reverse().map(v=>{
      const c=cityById(v),marks=r.marks.filter(m=>m.city===v.id);
      return <li key={v.id} data-seen={true} data-book-city={v.id}><Swatch hues={c?cityTuning.styles[c.style].lights:['#27e0ff','#ff3fa4','#ffc24a']}/><div><strong>{c?.name??'Cité'}</strong><small>{c?cityTuning.styles[c.style].name+' · ':''}{exoHuntBody(v)?.name??v.body}</small>
        {c&&<small>{cityTuning.styles[c.style].note}</small>}<small>{marks.length?marks.map(m=>m.name).join(', '):'Aucune marque prélevée'}</small></div></li>;})}</ul></>;
}
