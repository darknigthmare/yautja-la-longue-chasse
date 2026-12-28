import {useState,type CSSProperties} from 'react';
import type {PartyBook as Book,PartyReadout} from './exoPartySession';
import type {PartnerId,PartyOrder} from './exoParty';
import type {HuntCommand} from './inputs';
import css from './ExoPartyHud.module.css';

const percent=(n:number)=>Math.round(Math.min(1,Math.max(0,n))*100),fill=(n:number)=>({'--fill':percent(n)+'%'}) as CSSProperties;
const orders:[PartyOrder,string][]=[['track','Pister'],['flank','Contourner'],['guard','Couvrir'],['hold','Tenir'],['regroup','Regrouper'],['extract','Extraction']];
const doing=(p:PartyReadout)=>p.order==='flank'?p.holding?'Tiennent la bête · Frappez par derrière':'Contournent la bête':p.order==='track'?p.pointing?'La bête est là':'Suivent la piste':
  p.order==='guard'?'Vous couvrent':p.order==='hold'?'Tiennent la place':p.order==='extract'?'Rejoignent la navette':'Vous suivent';
/** Those who walk beside the hunter: where they stand, what they can still take, what they were asked. */
export function PartyPanel({party:p,act,over}:{party:PartyReadout;act:(c:HuntCommand)=>void;/** The hound already has its place there. */over?:boolean}){
  const [open,setOpen]=useState(false),arrow=(turn:number)=><b aria-hidden="true" style={{transform:'rotate('+turn+'rad)'}}>↑</b>;
  const next=p.order==='flank'?'Regrouper':p.order==='track'?p.pointing?'Contourner':'Regrouper':'Pister';
  return <section className={css.party} data-party={p.list.length} data-party-order={p.order} data-party-point={p.pointing||undefined} data-party-holds={p.holding||undefined} data-open={open||undefined} data-over={over||undefined} aria-label="Compagnons de chasse">
    {p.list.map(m=><div key={m.id} data-partner={m.id} data-down={m.down||undefined} data-partner-distance={m.distance.toFixed(1)} data-partner-turn={m.turn.toFixed(2)} style={{'--own':m.color} as CSSProperties}>
      <header><strong>{m.name}</strong><small>{m.down?m.near?'H pour le soigner':<>À terre · {Math.round(m.distance)} m {arrow(m.turn)}</>:m.distance<7?m.post:<>{Math.round(m.distance)} m {arrow(m.turn)}</>}</small></header>
      <i className={css.bar} role="meter" aria-label={'Santé de '+m.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(m.health)} style={fill(m.health)}/></div>)}
    <small role="status">{doing(p)}</small>
    {p.holding&&<i className={css.bar} role="meter" aria-label="Souffle des compagnons" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(p.left)} style={fill(p.left)}/>}
    {p.prey&&<small className={css.prey} data-party-prey={p.prey.turn.toFixed(2)} data-party-prey-distance={p.prey.distance.toFixed(1)}>{p.prey.name} · {Math.round(p.prey.distance)} m {arrow(p.prey.turn)}</small>}
    <small className={css.hints}><kbd>I</kbd> {next} <kbd>Maj I</kbd> {p.order==='follow'||p.order==='regroup'?'Couvrir':p.order==='guard'?'Tenir':'Suivre'}</small>
    <button type="button" className={css.toggle} aria-expanded={open} onClick={()=>setOpen(!open)}>Ordres</button>
    <div className={css.orders}>{orders.map(([id,label])=><button type="button" key={id} data-party-act={id} aria-pressed={p.order===id} onClick={event=>{act(`party:${id}`);setOpen(false);event.currentTarget.blur();}}>{label}</button>)}</div>
  </section>;
}
/** Who comes along, asked from the book. */
export function PartyBook({book:b,ask}:{book:Book;ask?:(id:PartnerId,comes:boolean)=>void}){
  return <section className={css.book} aria-label="À vos côtés"><h3>À vos côtés</h3>{b.warning&&<p role="alert">{b.warning}</p>}
    <p>Ils mènent à la bête, ferment sa sortie et brisent ses charges. La première blessure, la prise et l’honneur vous reviennent.</p>
    <ul>{b.list.map(p=><li key={p.id} data-partner-page={p.id} style={{'--own':p.color} as CSSProperties}><strong>{p.name}</strong><small>{p.label}</small>
      <button type="button" disabled={!ask} aria-pressed={p.along} data-partner-ask={p.id} onClick={()=>ask?.(p.id,!p.along)}>{p.along?'Vous accompagne · Laisser à bord':'Demander de venir'}</button></li>)}</ul></section>;
}
