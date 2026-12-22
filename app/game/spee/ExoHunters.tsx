import {HUNTERS} from './yautjaRoster';
import css from './ExoHunters.module.css';

declare const SPEE_EMBEDDED: Record<string,string> | undefined;
const sheet=typeof SPEE_EMBEDDED==='undefined'?'/game/spee/hunters/roster.webp':SPEE_EMBEDDED['roster.webp'];
/** Columns and rows of the sheet drawn by `scripts/make-spee-hunter-portraits.mjs`, in the order of the list. */
const COLUMNS=6,ROWS=Math.ceil(HUNTERS.length/COLUMNS);
const metres=(n:number)=>n.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' m';
export type KinBook={id:string;warning:string};

/** Who hunts: every body of the films, masked and bare-faced. A choice of looks, never of strength. */
export function ExoHunters({book,wear}:{book:KinBook;wear:(id:string)=>void}){
  return <div className={css.kin}>
    {book.warning&&<p role="alert" className={css.warn}>{book.warning}</p>}
    <p className={css.note}>Votre corps, votre masque et votre armure. Les armes, les forces et l’honneur restent les mêmes.</p>
    <ul>{HUNTERS.map((h,i)=>{
      const on=book.id===h.id;
      return <li key={h.id}><button data-hunter={h.id} data-worn={on||undefined} aria-pressed={on} onClick={()=>wear(h.id)}>
        <span className={css.view} aria-hidden="true" style={{backgroundImage:'url('+sheet+')',backgroundSize:COLUMNS*100+'% '+ROWS*100+'%',backgroundPosition:i%COLUMNS/(COLUMNS-1)*100+'% '+Math.floor(i/COLUMNS)/(ROWS-1)*100+'%'}}/>
        <strong>{h.name}{on&&<em>Choisi</em>}</strong><span className={css.text}>{h.text}</span>
        <small>{h.source} <b>{metres(h.height)}</b></small></button></li>;
    })}</ul></div>;
}
