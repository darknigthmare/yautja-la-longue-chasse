import {useState,type CSSProperties} from 'react';
import type {HoundReadout,KennelBook as Kennel} from './exoHoundSession';
import type {KennelAction} from './exoHounds';
import type {HuntCommand} from './inputs';
import book from './ExoHunt.module.css';
import css from './ExoHoundHud.module.css';

const percent=(n:number)=>Math.round(Math.min(1,Math.max(0,n))*100),fill=(n:number)=>({'--fill':percent(n)+'%'}) as CSSProperties;
const orders=[['seek','Cherche'],['flush','Débusque'],['guard','Garde'],['stay','Attends'],['heel','Sifflet']] as const;
function doing(h:HoundReadout){
  if(h.down)return h.near?'À terre · H pour le soigner':'À terre · '+Math.round(h.distance)+' m';
  if(h.state==='bay')return 'Tient la bête aux abois';
  if(h.state==='point')return 'Marque la bête';
  if(h.state==='trail')return 'Suit une piste';
  if(h.state==='fetch')return 'Va chercher la lance';
  if(h.state==='back')return 'Rapporte la lance';
  if(h.order==='flush')return 'Contourne la bête';
  return h.order==='guard'?'Vous garde':h.order==='stay'?'Attend':h.tired?'Reprend son souffle · '+h.tired+' s':'Au pied';
}
/** The hound that walks with the hunter: what it does, what it found, what it can still take. */
export function HoundPanel({hound:h,act}:{hound:HoundReadout;act:(c:HuntCommand)=>void}){
  const [open,setOpen]=useState(false);
  if(!h.here)return null;
  const next=h.order==='flush'?'Rappeler':h.state==='point'?'Débusquer':h.order==='seek'?'Rappeler':'Chercher',arrow=(turn:number)=><b aria-hidden="true" style={{transform:'rotate('+turn+'rad)'}}>↑</b>;
  return <section className={css.hound} data-hound={h.breed} data-hound-order={h.order} data-state={h.state} data-down={h.down||undefined} data-open={open||undefined} data-hound-distance={h.distance.toFixed(1)} aria-label={'Chien de chasse · '+h.name}>
    <header><strong>{h.name}</strong><small>{h.distance<6?h.word:<>{Math.round(h.distance)} m {arrow(h.turn)}</>}</small></header>
    <i className={css.bar} role="meter" aria-label="Santé du chien" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(h.health)} style={fill(h.health)}/>
    <small role="status">{doing(h)}</small>
    {h.pack.map(m=><span key={m.id} className={css.mate} data-hound-mate={m.id} data-down={m.down||undefined}><small>{m.name}{m.down?m.near?' · H':<> · {Math.round(m.distance)} m {arrow(m.turn)}</>:''}</small><i className={css.bar} role="meter" aria-label={'Santé de '+m.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(m.health)} style={fill(m.health)}/></span>)}
    {h.courage!==null&&<i className={css.bar} role="meter" aria-label="Souffle du chien" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(h.courage)} style={fill(h.courage)}/>}
    {h.prey&&<small className={css.prey} data-hound-prey={h.prey.turn.toFixed(2)}>{h.prey.name} · {Math.round(h.prey.distance)} m {arrow(h.prey.turn)}</small>}
    {!h.down&&<small className={css.hints}><kbd>Y</kbd>{next} <kbd>Maj Y</kbd>{h.order==='heel'?'Garde':h.order==='guard'?'Attends':'Au pied'}</small>}
    {!h.down&&<button type="button" className={css.toggle} aria-expanded={open} onClick={()=>setOpen(!open)}>Ordres</button>}
    {!h.down&&<div className={css.orders}>{orders.map(([id,label])=><button type="button" key={id} data-hound-act={id} aria-pressed={h.order===id} onClick={event=>{act(`hound:${id}`);setOpen(false);event.currentTarget.blur();}}>{label}</button>)}</div>}
  </section>;
}
/** The kennel: two breeds that the clan lends to those who hunt, and the hounds already given. */
export function KennelBook({book:k,answer}:{book:Kennel;answer?:(a:KennelAction)=>void}){
  return <>{k.warning&&<p className={book.empty}>{k.warning}</p>}
    <p className={book.tally}>Chiens {k.list.length} / {k.most} · Un seul vous suit, sauf les chiens à cornes : ils sortent en meute, jusqu’à trois</p>
    <ul className={css.breeds}>{k.breeds.map(b=><li key={b.id} data-kennel-breed={b.id} data-shut={k.takes<b.needs||undefined}><strong>{b.name}</strong><small>{b.label}</small><small>Sang {b.blood}</small>
      <button type="button" data-kennel-adopt={b.id} disabled={!answer||!b.open} onClick={()=>answer?.({type:'adopt',breed:b.id})}>{k.takes<b.needs?'Après '+b.needs+' trophées · '+k.takes+' au mur':k.list.length>=k.most?'Chenil plein':'Choisir un chien'}</button></li>)}</ul>
    {!k.list.length&&<p className={book.empty}>Aucun chien. Il cherche avec Y, marque la bête, puis la débusque et la tient aux abois. Il ne tue pas et la prise reste la vôtre, mais une bête tenue par le chien ne compte pas comme approchée.</p>}
    <ul className={book.species}>{k.list.map(h=><li key={h.id} data-seen={true} data-kennel-hound={h.id} data-active={h.active||undefined}><Mark horned={h.breed==='cornu'}/><div><strong>{h.name}</strong><small>{h.kind}{h.away?' · Sur '+h.away:' · Au chenil'}</small>
      <dl><dt>Lien</dt><dd>{h.word} · {Math.round(h.bond)} %</dd><dt>Santé</dt><dd>{h.down?'À terre':percent(h.health)+' %'}</dd></dl>
      {answer&&<p><button type="button" disabled={h.active} data-kennel-lead onClick={()=>answer({type:'lead',id:h.id})}>{h.active?'Vous accompagne':'Prendre avec vous'}</button> {h.away&&<><button type="button" data-kennel-call onClick={()=>answer({type:'call',id:h.id})}>Ramener au chenil</button> </>}<button type="button" data-kennel-release onClick={()=>answer({type:'release',id:h.id})}>Rendre au clan</button></p>}</div></li>)}</ul></>;
}
const Mark=({horned}:{horned:boolean})=><svg viewBox="0 0 64 66" aria-hidden="true" className={book.skull}>{horned?<><path d="M20 26c4-6 20-6 24 0l3 12-8 18H25l-8-18z"/><path d="M19 27C10 24 5 15 6 5c4 9 9 13 17 16zM45 27c9-3 14-12 13-22-4 9-9 13-17 16zM17 38C9 40 6 48 9 58c2-8 5-11 11-12zM47 38c8 2 11 10 8 20-2-8-5-11-11-12z"/></>:
  <><path d="M17 20c6-10 24-10 30 0l3 18-9 20H23l-9-20z"/><path d="M14 22C6 30 6 44 9 58l4-20zM50 22c8 8 8 22 5 36l-4-20zM24 46l2-12 3 12zM40 46l-2-12-3 12z"/></>}</svg>;
