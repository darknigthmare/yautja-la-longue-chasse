import type {DamageReadout} from './starDamageSession';
import css from './StarDamageHud.module.css';

const words={whole:'intact',marked:'marqué',damaged:'endommagé',out:'hors service'};
/** Seen from above, nose up. */
const shapes:Record<string,string>={
  eyes:'M44 8 L50 3 L56 8 L55 20 L45 20 Z',gunPort:'M33 14 L38 14 L39 36 L32 38 Z',gunStarboard:'M67 14 L62 14 L61 36 L68 38 Z',
  shield:'M42 34 L58 34 L61 56 L50 62 L39 56 Z',port:'M24 68 L36 66 L37 88 L26 90 Z',starboard:'M76 68 L64 66 L63 88 L74 90 Z',keel:'M43 68 L57 68 L56 93 L44 93 Z',
};
type Props={damage:DamageReadout;fight:boolean;mend:()=>void};
/** The hull from above with its wounds, and the one gesture that mends the worst of them. */
export function StarDamageHud({damage:{parts,work,offer,warning,thrust},fight,mend}:Props){
  const hurt=parts.filter(p=>p.state!=='whole').sort((a,b)=>a.left-b.left);
  return <section aria-label="Avaries" className={css.damage} data-fight={fight||undefined} data-damage={hurt.map(p=>p.id+':'+p.state).join(' ')} data-damage-thrust={Math.round(thrust*100)} data-damage-work={work?Math.round(work.done*100):undefined}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path className={css.hull} d="M50 1 C61 9 63 24 66 34 C82 46 94 60 96 78 C84 72 77 74 76 92 L58 97 L42 97 L24 92 C23 74 16 72 4 78 C6 60 18 46 34 34 C37 24 39 9 50 1 Z"/>
      {parts.map(p=><path key={p.id} d={shapes[p.id]} data-state={p.state}/>)}
    </svg>
    <div className={css.list}>
      <ul>{hurt.slice(0,fight?2:4).map(p=><li key={p.id} data-state={p.state}>{p.name} · {words[p.state]}</li>)}</ul>
      {!fight&&(work?<div className={css.work} role="meter" aria-label="Réparation" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(work.done*100)}>
        <span>{work.part??'Atelier du quai'}</span><i><b style={{transform:'scaleX('+work.done+')'}}/></i></div>:
        offer&&(offer.ready?<button data-damage-act onClick={e=>{mend();e.currentTarget.blur();}}><kbd>O</kbd>{offer.text}</button>:<small>{offer.text}</small>))}
      {warning&&<small>{warning}</small>}
    </div>
  </section>;
}
