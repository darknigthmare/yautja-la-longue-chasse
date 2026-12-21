import {fieldReading,type Register} from './earthRegister';
import {floodAt,floodFor,shelterReading} from './earthFlood';
import {brokenRule,lockReason,orderById,orders,qualification,qualifications,trials} from './earthOrders';
import {inverseGeo} from './planetGeodesy';
import type {PlanetFlight} from './planetFlight';
import css from './FieldOrders.module.css';

const rules={
  unseen:'Aucune image jusqu’au retour',
  uncloaked:'Aucun camouflage sur le terrain',
  quiet:'Maintenir l’Indice sous 60',
  cleaner:'Aucune image · Indice −12 au retour, plancher ARGOS maintenu',
};
const conditions={high:'marée haute',low:'basses eaux',thermal:'thermique',clear:'vision directe'};
type Props={r:Register;site:number;locked:boolean;onSelect:(order:string)=>void};
export function FieldOrders({r,site,locked,onSelect}:Props){
  const q=qualification(r);
  const list=orders.filter(o=>o.site===site&&(site!==20||q.finale===o.id));
  const danger=floodFor({trip:{id:site,elapsed:0,scanned:false,seen:false}});
  return <section className={css.orders} aria-label="Contrats de reconnaissance">
    <small>Reconnaissance SPEE · {q.done.size} / 23 · Honneur {q.honor}</small>
    <h3>Épreuves de terrain · {qualifications[q.level]}</h3>
    <div>{q.next?'Prochaine qualification · '+q.next.id+' · '+q.next.name:'Épreuves validées · Patagonie ouverte'}</div>
    <small>Qualifications locales, sans effet sur le rang de campagne.</small>
    {danger&&<div className={css.hazard}>{danger.name} · cycle {danger.period} s. Le refuge à l’est permet de contourner le passage fermé.</div>}
    {list.map(o=>{
      const active=r.trip?.order===o.id,reason=lockReason(r,o);
      const receipt=r.dossier?.records.find(e=>e.order===o.id);
      return <article key={o.id} data-field-stage={active?r.trip?.stage:undefined}>
        <small>{o.id}{trials.includes(o.id)?' · Épreuve de qualification':''}</small>
        <h4>{o.name}</h4>
        <ol>{o.clues.map((c,i)=><li key={i}>
          {receipt||active&&(r.trip?.stage??0)>i?'✓ ':''}{c.label}{c.condition?' · '+conditions[c.condition]:''}
        </li>)}
          <li>Remonter à bord</li>
        </ol>
        {o.rule&&<div className={css.hazard}>{rules[o.rule]}</div>}
        {receipt?<strong>Rapport reçu · {receipt.seen?'Image transmise':'Aucune image'} · {receipt.cloaked?'Camouflé':'Sans camouflage'}</strong>:
          <button disabled={locked||!!reason} data-field-order={o.id} onClick={()=>onSelect(o.id)}>
            {reason||(active?'Reprendre':'Démarrer')+' · '+o.id}
          </button>}
      </article>;
    })}
    <small>L à moins de 7,5 m de chaque trace. T change la vision. Retour à bord obligatoire.
      {' '}Honneur +4, bonus +3 sans image et +2 sans camouflage. Échec ou abandon après engagement −2.
      {r.dossier?.faults?' Échecs et abandons · '+r.dossier.faults:''}</small>
  </section>;
}
const phases={low:'basses eaux',alert:'alerte',rise:'montée',high:'maximum',fall:'décrue'};
export function FieldWarnings({r,player:p}:{r:Register;player:PlanetFlight}){
  const t=r.trip,order=orderById(t?.order);
  const cue=fieldReading(r,{...p,recall:undefined,dt:0});
  if(!cue||!t)return null;
  const fault=order?brokenRule(order,t,r.index):'';
  const flood=p.onFoot&&inverseGeo(p,cue.site).metres<200?floodFor(r):undefined;
  const shelter=flood&&shelterReading(flood,p);
  return <>
    {p.mask&&<small>{cue.visible?'Exposé':p.cloak?'Camouflé':cue.site.name} · Indice {r.index}</small>}
    {fault&&p.mask&&<small className={css.warning} role="status">Épreuve compromise · {fault}</small>}
    {flood&&shelter&&<small data-field-phase={flood.phase} className={flood.phase==='alert'||flood.closed?css.warning:css.water}>
      {flood.name} · {phases[flood.phase]} {Math.ceil(flood.remaining)} s · {flood.crest.toFixed(2)} m
      {flood.closed?' · Passage fermé':''}
      {floodAt(flood,p)>.18?' · '+(flood.steam?'Thermique et camouflage coupés':'Camouflage coupé'):''}
      {shelter.inside?' · À l’abri'+(flood.wait&&p.mask&&!p.auto?' · L pour attendre la décrue (G/T coupés)':''):
        p.mask?<> · <span style={{transform:'rotate('+shelter.bearing+'rad)'}}>↑</span> Refuge {Math.ceil(shelter.metres)} m</>:null}
    </small>}
  </>;
}
