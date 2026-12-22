import {callCard,callOffers,callProgress,callRank,type CallKind,type CallProgress,type CallRegister} from './exoCalls';
import type {ExoHuntState} from './exoHuntState';
import type {RuinRegister} from './exoRuins';
import css from './ClanCalls.module.css';

export type CallAction={type:'accept';kind:CallKind}|{type:'drop'|'report'};
type Props={calls:CallRegister;locked:boolean;hunt:ExoHuntState;ruins:RuinRegister;aboard:boolean;act:(a:CallAction)=>void};

/** The calls of the elders: one at a time, answered far away, reported on the deck. */
export function ExoCalls({calls,locked,hunt,ruins,aboard,act}:Props){
  if(locked)return <p className={css.note} role="alert">Registre des appels illisible par cette version. Il est conservé tel quel.</p>;
  const p=callProgress(calls,{hunt,ruins}),marks=calls.done.length,rank=callRank(marks);
  return <div className={css.calls} data-call-marks={marks}>
    <p className={css.rank}><strong>{rank.name}</strong><span className={css.marks} aria-label={marks+' marque'+(marks>1?'s':'')}>
      {Array.from({length:Math.min(marks,16)},(_,i)=><i key={i}/>)}</span>
      {rank.next&&<small>Encore {rank.left} marque{rank.left>1?'s':''} : {rank.next}</small>}</p>
    {p?<article className={css.active} data-call-active={p.kind} data-call-met={p.met}>
      <h3>{callCard(p.kind).name}<span>{p.value} / {p.goal}</span></h3>
      <blockquote>{callCard(p.kind).words}</blockquote>
      <p>{callCard(p.kind).task}</p>
      {p.broken&&<p className={css.broken}>Vous avez tué sans honneur depuis cet appel. Abandonnez-le, puis reprenez-le proprement.</p>}
      <footer>{p.met?aboard?<button className={css.primary} data-call-report onClick={()=>act({type:'report'})}>Rendre compte</button>:
        <small>Parole tenue. Rentrez à bord pour rendre compte.</small>:null}
        {!p.met&&<button data-call-drop onClick={()=>act({type:'drop'})}>Abandonner l’appel</button>}</footer>
    </article>:<ul>{callOffers(calls).map(kind=>{
      const c=callCard(kind);
      return <li key={kind} data-call-offer={kind}><h3>{c.name}</h3><blockquote>{c.words}</blockquote><p>{c.task}</p>
        <button onClick={()=>act({type:'accept',kind})}>Répondre à l’appel</button></li>;
    })}</ul>}
    <p className={css.note}>Un appel tenu laisse une marque et regarnit vos soins. L’honneur ne vient que des trophées.</p>
  </div>;
}

/** One line on a distant world: what was promised, and when it is kept. */
export function CallLine({call}:{call:CallProgress}){
  return <small className={css.line} data-call-line={call.kind} data-met={call.met||undefined}>
    {call.met?'Parole tenue · Rentrer à bord':callCard(call.kind).name+' · '+call.value+' / '+call.goal}</small>;
}
