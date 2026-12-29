import type {DuelSpecial} from './starDuel';
import type {DuelReadout} from './starDuelSession';
import css from './StarDuelHud.module.css';

const modes={stalk:'Voilé',tell:'Il vous vise · Esquivez',volley:'Tir',recover:'Blindage baissé · Frappez'};
const tells={plasma:'Il vous vise · Esquivez',harpoon:'Il arme son harpon · Esquivez',net:'Il arme son filet · Écartez-vous'};
const launchers=[['harpoon','G','Harpon'],['net','T','Filet']] as const;
const ranks=['Banni','Banni aguerri','Banni redouté'];
const percent=(n:number)=>Math.ceil(n*100);
type Props={duel:DuelReadout;zoom:()=>void;challenge:()=>void;flee:()=>void;sweep:()=>void;fire:(down:boolean)=>void;launch:(kind:DuelSpecial)=>void};

/** The call before the duel, then the instruments of the fight. */
export function StarDuelHud({duel,zoom,challenge,sweep,fire,flee,launch}:Props){
  const {foe,fight:d,note}=duel;
  const bar=(name:string,value:number,tone:string)=><div className={css.bar} data-tone={tone} role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(value)}>
    <span>{name}</span><i><b style={{transform:'scaleX('+Math.max(0,Math.min(1,value))+')'}}/></i></div>;
  return <>
    {note&&<strong role="status" className={css.note} data-tone={note.tone} data-duel-note>{note.text}</strong>}
    {foe&&!note&&<div className={css.call} data-duel-foe={foe.name}><span>{ranks[foe.rank]} · <b>{foe.name}</b> rôde ici</span>
      <button data-duel-action="challenge" aria-label={'Défier '+foe.name} title={'Défier '+foe.name} onClick={e=>{challenge();e.currentTarget.blur();}}><kbd>F</kbd>Défier</button></div>}
    {d&&<section aria-label="Duel" className={css.duel} data-duel-zoom={d.zoom} data-duel-mode={d.mode} data-duel-ship={d.ship} data-duel-sends={d.sends} data-duel-caught={d.caught??undefined} data-duel-seen={d.seen} data-duel-hull={percent(d.hull)} data-duel-shield={percent(d.shield)} data-duel-own={percent(d.own)} data-duel-off={d.off.toFixed(3)} data-duel-turn={d.turn.toFixed(3)}>
      <div className={css.foe}><header><strong>{d.name}</strong><span>{d.seen?Math.round(d.range)+' m':'— m'}</span></header>
        {bar('Coque adverse',d.hull,'foe')}<small data-alert={d.mode==='tell'||d.mode==='volley'||undefined}>{d.mode==='stalk'&&d.seen?'Voile percé':d.mode==='tell'?tells[d.sends]:modes[d.mode]}</small></div>
      {d.seen&&d.off>.3/d.zoom&&<div className={css.ring} aria-hidden="true" style={{transform:'translate(-50%,-50%) rotate('+d.turn+'rad)'}}><i/></div>}
      {d.sight&&<div className={css.range} data-duel-lock={d.sight.locked}>
        <b>{d.sight.rate<-1?'Approche':d.sight.rate>1?'Éloignement':'Relatif'} · {Math.round(Math.abs(d.sight.rate))} m/s</b>
        <span>{!d.sight.assist?'Visée manuelle':d.sight.seconds===null?'Hors de portée':(d.sight.locked?'Aligné':'Anticiper')+' · '+d.sight.seconds.toFixed(2).replace('.',',')+' s'}</span>
      </div>}
      <div className={css.own}>{bar('Bouclier',d.shield,'shield')}{bar('Coque',d.own,'hull')}{bar(d.jammed?'Canon bloqué':'Canon',d.heat,d.jammed?'jam':'heat')}</div>
      <div className={css.keys}>
        <button className={css.fire} data-duel-action="fire" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);fire(true);}} onPointerUp={()=>fire(false)} onPointerCancel={()=>fire(false)} onLostPointerCapture={()=>fire(false)}><kbd>R</kbd>Tirer</button>
        {d.specials&&launchers.map(([kind,key,name])=><button key={kind} data-duel-action={kind} disabled={d.specials![kind]>0} onClick={e=>{launch(kind);e.currentTarget.blur();}}><kbd>{key}</kbd>{d.specials![kind]>0?name+' · '+Math.ceil(d.specials![kind])+' s':name}</button>)}
        <button data-duel-action="zoom" aria-label={'Optique ×'+d.zoom+' · changer le grossissement'} onClick={e=>{zoom();e.currentTarget.blur();}}><kbd>N</kbd>Optique ×{d.zoom}</button>
        <button data-duel-action="sweep" disabled={d.sweep>0} onClick={e=>{sweep();e.currentTarget.blur();}}><kbd>L</kbd>{d.sweep>0?Math.ceil(d.sweep)+' s':'Percer le voile'}</button>
        <button data-duel-action="flee" onClick={e=>{flee();e.currentTarget.blur();}}><kbd>B</kbd>Rompre</button>
      </div>
      <p className={css.help}>Flèches ou souris · Viser　 ZQSD, Espace et C · Esquiver</p>
    </section>}
  </>;
}
