import {useState} from 'react';
import {since} from './worldKeeper';
import {memoryTuning,worldId,type WorldHead} from './worldMemory';
import css from './FrontierRoutes.module.css';

type Props={list:readonly WorldHead[];warning:string;jd:number;selected:string;onSelect:(id:string)=>void};

/** Every world where the hunter went down, the last one first. Choosing one opens its system on the chart. */
export function KeptWorlds({list,warning,jd,selected,onSelect}:Props){
  const [word,setWord]=useState('');
  const sought=word.trim().toLocaleLowerCase('fr'),rows=[...list].sort((a,b)=>b.last-a.last).filter(w=>!sought||w.name.toLocaleLowerCase('fr').includes(sought)||w.place.toLocaleLowerCase('fr').includes(sought));
  if(!list.length)return warning?<p className={css.status}>{warning}</p>:null;
  return <details className={css.frontier} open data-kept-worlds={list.length}>
    <summary>Mondes foulés · {list.length}</summary>
    {warning&&<p className={css.status}>{warning}</p>}
    {list.length>8&&<label className={css.field}>Chercher un monde
      <input value={word} maxLength={40} autoComplete="off" spellCheck={false} onChange={event=>setWord(event.target.value)} onKeyDown={event=>event.stopPropagation()}/></label>}
    {rows.slice(0,memoryTuning.list).map(w=><button type="button" className={css.world} key={worldId(w)} data-kept-world={worldId(w)}
      aria-pressed={w.system===selected} onClick={()=>onSelect(w.system)}>
      <b>{w.name}</b><small>{w.place} · il y a {since(Math.max(0,jd-w.last))}</small>
      <small>{[w.stays+(w.stays>1?' descentes':' descente'),w.camp&&'abri debout',w.prey>0&&w.prey+(w.prey>1?' prises':' prise'),
        w.digs>0&&w.digs+(w.digs>1?' forages':' forage')].filter(Boolean).join(' · ')}</small>
    </button>)}
    {!rows.length&&<p className={css.status}>Aucun monde de ce nom.</p>}
  </details>;
}
