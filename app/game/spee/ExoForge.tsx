import {BAG,canForge,carried,gearCard,gearCost,gears,materialCard,materials,type GearRegister} from './exoGear';
import type {GearAction} from './exoGearSession';
import css from './ExoForge.module.css';

type Props={register:GearRegister;aboard:boolean;warning:string;act:(a:GearAction)=>void};
/** The bag of the hunter and the forge of the ship. Tools only: honour is never made here. */
export function ExoForge({register:r,aboard,warning,act}:Props){
  return <div className={css.forge} data-forge-bag={carried(r.bag)} data-forge-gear={r.gear.length}>
    {warning&&<p role="alert" className={css.warn}>{warning}</p>}
    <section aria-label="Paquetage"><h3>Paquetage<span>{carried(r.bag)} / {BAG}</span></h3>
      <ul className={css.bag}>{materials.map(m=><li key={m} data-material={m}>
        <i aria-hidden="true" style={{background:materialCard(m).glow}}/><span>{materialCard(m).name}</span><b>{r.bag[m]}</b>
        <button disabled={!r.bag[m]} aria-label={'Jeter une part · '+materialCard(m).name} onClick={()=>act({type:'drop',material:m})}>Jeter</button></li>)}</ul></section>
    <section aria-label="Forge"><h3>Forge<span>{r.gear.length} / {gears.length}</span></h3>
      <ul className={css.gear}>{gears.map(g=>{
        const c=gearCard(g),owned=r.gear.includes(g),cost=gearCost(g);
        return <li key={g} data-gear={g} data-owned={owned}><div><strong>{c.name}</strong><p>{c.text}</p>
          {!owned&&<small>{materials.filter(m=>cost[m]).map((m,i)=><span key={m} data-short={r.bag[m]<cost[m]||undefined}>{i>0&&' · '}{materialCard(m).name} {Math.min(r.bag[m],cost[m])} / {cost[m]}</span>)}</small>}</div>
          {owned?<em>Porté</em>:aboard?<button disabled={!canForge(r,g)} onClick={()=>act({type:'forge',gear:g})}>Forger</button>:null}</li>;
      })}</ul></section>
    <p className={css.note}>{aboard?'Les filons des mondes lointains ressortent dans la vision Relevé.':'La forge est à bord. Les filons ressortent dans la vision Relevé ; les briser s’entend de loin.'}</p>
  </div>;
}
