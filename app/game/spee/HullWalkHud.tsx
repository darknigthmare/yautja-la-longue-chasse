import type {Frame,Expedition} from './Expedition';
import {checkTime,circuit,contact,nextRelay,reach,speedOf,stations,tether} from './hullWalk';
import css from './HullWalkHud.module.css';

export function HullWalkHud({game,f}:{game:Expedition;f:Frame}){
  const s=f.s,p=s.hullWalk!,h=s.shipLife!,fault=circuit(f.aboard?.part);
  const at=contact(p),home=reach(p)<1.6,aligned=h.aligned??0;
  const goal=p.reel?-1:fault!==-1&&h.patches?fault:nextRelay(s);
  const q=stations[goal],target=q?.name??'Trappe';
  const bearing=Math.atan2((q?.x??0)-p.x,p.z-(q?.z??0))-s.yaw;
  const delta=(q?.y??0)-p.y;
  const task=home?'Rentrer au caisson':at<0?'':!(aligned&(1<<at))?'Aligner · '+stations[at].name:
    at===fault&&h.patches?'Réparer · '+f.aboard?.damage:'';
  return <section className={css.suit} data-hull-walk aria-label="Combinaison">
    <article>
      <strong>Maintenance extérieure</strong>
      <div className={css.reading}><span>Air · {Math.ceil(p.air)} s</span><span>{speedOf(p).toFixed(1)} m/s</span></div>
      <div>Longe · {reach(p).toFixed(1)} / {tether} m</div>
      <meter aria-label="Longe" min="0" max={tether} value={reach(p)}/>
      <div>Relais · {stations.filter((_,i)=>aligned&(1<<i)).length} / 3 · Renforts {h.patches}</div>
      <div className={css.target}><span style={{transform:'rotate('+bearing+'rad)'}} aria-hidden>↑</span>
        {target} · {reach(p,q).toFixed(1)} m {Math.abs(delta)>.5&&(delta>0?'↑ ':'↓ ')+Math.abs(delta).toFixed(1)+' m'}
      </div>
      {f.aboard?.damage&&fault!==-1&&<div>{f.aboard.damage} · {stations[fault].name}</div>}
      <small>{p.boots?'Semelles magnétiques · marche': 'Vol inertiel · Espace ↑ C ↓'}</small>
      {p.reel?<strong>Rappel vers la trappe</strong>:p.check!==null?
        <progress aria-label="Alignement" value={p.progress} max={checkTime}/>:
        <small role="status">{f.aboard?.notice??(h.aligned===7?'Dorsale synchronisée · fabrication en 10 s':'Rejoins chaque anneau ambre puis stabilise-toi.')}</small>}
    </article>
    {!p.reel&&<div className={css.bar}>
      {task&&p.check===null&&<button data-hull="use" onClick={e=>{if(e.detail)e.currentTarget.blur();game.onHull('use');}}>E · {task}</button>}
      <button data-hull="boots" disabled={p.y>.5} onClick={e=>{if(e.detail)e.currentTarget.blur();game.onHull('boots');}}>B · {p.boots?'Décrocher':'Ancrer'}</button>
      {!p.boots&&<button data-hull="steady" onClick={e=>{if(e.detail)e.currentTarget.blur();game.onHull('steady');}}>H · Stabiliser</button>}
      <button data-hull="reel" onClick={e=>{if(e.detail)e.currentTarget.blur();game.onHull('reel');}}>R · Rappel</button>
      <button onClick={e=>{if(e.detail)e.currentTarget.blur();game.command('view');}}>V · Vue</button>
    </div>}
  </section>;
}
