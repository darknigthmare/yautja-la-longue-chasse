import {useState} from 'react';
import type {Expedition,Frame} from './Expedition';
import {newWatch,places,proofName,shiftHint,stops,type Stop} from './clanWatch';
import css from './ClanWatchHud.module.css';

const route:Stop[]=['quarters','hold','medical','forge','circle','bridge','trophies','gate'];

export function ClanWatchHud({f,game}:{f:Frame;game:Expedition}){
  const [map,show]=useState(false);
  if(!f.aboard)return null;
  const {goal,at,options,notice}=f.aboard;
  const {player,watch}=f.s,w=watch??newWatch(),bins=w.bins;
  const dist=(k:Stop)=>Math.ceil(Math.hypot(stops[k].x-player.x,stops[k].z-player.z));
  const hint=w.shift==='fitted'&&!w.marks.includes('watch')?'Présente la bague au cercle du retour.':shiftHint[w.shift];
  return <section className={css.deck} aria-label="Vie du bord">
    {goal?<button className={css.toggle} data-deck-going={goal} onClick={()=>game.guideDeck(null)}>
      {places[goal]} · {dist(goal)} m <span>Arrêter ×</span></button>:
      <button className={css.toggle} data-deck-map aria-expanded={map} onClick={()=>show(!map)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M12 2v20M3 9h18M3 6v6m18-6v6M5 18l7 4 7-4M7 5l5-3 5 3"/></svg>
        Plan du bord <span>{map?'Fermer ×':'›'}</span>
      </button>}
    {map?<div className={css.body}>
      <strong>Guidage à pied</strong><small>Reprends la main en marchant ou en tournant la caméra.</small>
      <div className={css.grid}>{route.map(k=><button key={k} data-deck-route={k} onClick={()=>{show(false);game.guideDeck(k);}}>
        {places[k]} <small>{dist(k)} m</small>
      </button>)}</div>
      <p>{hint}</p>
      <strong>Registre · {w.marks.length}</strong>
      {[...w.marks].reverse().map(k=><small key={k}>{proofName(k)}</small>)}
    </div>:!goal&&at?<div className={css.body} data-deck-near={at}>
      <strong>{places[at]}</strong>
      {at==='circle'?<small>Registre · {w.marks.length} {w.pending?' · '+proofName(w.pending.id):''}</small>:
        <small>{bins.plate} plaques · {bins.aid} soins · {bins.cell} cellules</small>}
      {notice?<p role="status">{notice}</p>:<small>{hint}</small>}
      {at==='circle'&&!options.length&&<small>Apporte la bague du quart, un rapport achevé, un reçu de fret ou une prise admissible déjà accrochée.</small>}
      {w.pending?.replay&&at==='circle'&&<small>Souvenir · La relecture ne change ni l’honneur ni le propriétaire.</small>}
      {options.map(o=><button key={o.id??o.action} data-deck-action={o.action} disabled={o.disabled}
        onClick={()=>game.aboard(o.action,o.id)}>{o.title}</button>)}
      {at==='forge'&&<button onClick={()=>game.equipment()}>Ouvrir l’atelier</button>}
    </div>:notice?<p role="status">{notice}</p>:null}
  </section>;
}
