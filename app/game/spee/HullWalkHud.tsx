import type {Frame,Expedition} from './Expedition';
import {checkTime,circuit,contact,nextRelay,reach,speedOf,stations,tether,type HullAction} from './hullWalk';
import {airReserve,checkedSocket,railContact,railEnd,railLine,shortLine,railName,railPost,recovered,socket,stranded,workTime,type Side} from './hullRail';
import {DiveHud} from './DiveHud';
import css from './HullWalkHud.module.css';

function Flank({f,side}:{f:Frame;side:Side}){
  const p=f.s.hullWalk!,r=p.rail!,h=f.s.shipLife!,systems=f.aboard?.systems;
  const u=side*p.x,done=recovered(h,side),here=railContact(p);
  const next=(!done&&!r.tow)?0:[1,2].find(i=>!checkedSocket(h,side,i)||
    h.patches&&(systems?.[socket(side,i)]??100)<100);
  const distance=p.reel||next===undefined?0:railPost(side,next);
  const bearing=(u<distance?1:-1)*side*Math.PI/2-f.s.yaw;
  const target=next===undefined?'Trappe':next===0?'Harnais':next===1?'Canon':'Propulseur';
  const action=here<0?'':here===0?(r.medic<stranded(side)?'Attends le secouriste.':'Libère le harnais avec E.'):
    !checkedSocket(h,side,here)?'Contrôle la prise avec E.':(systems?.[socket(side,here)]??100)===100?'Prise opérationnelle.':
    h.patches?'E consomme un renfort pour rétablir cette pièce à 100 %.':'Renfort requis aux machines.';
  return <>
    <div>Rail · {Math.max(0,u).toFixed(1)} / {railEnd.toFixed(1)} m</div>
    <meter aria-label="Rail" min="0" max={railEnd} value={Math.max(0,u)}/>
    <div className={css.target}><span style={{transform:'rotate('+bearing+'rad)'}} aria-hidden>↑</span>
      {p.reel?'Trappe':target} · {Math.abs(u-distance).toFixed(1)} m
    </div>
    <div data-rescue={done?'safe':r.tow?'tow':r.medic===stranded(side)?'ready':p.reel?'abort':'out'}>
      {done?'Blessé à bord':r.tow?'Remorquage · '+r.medic.toFixed(1)+' m':p.reel?'Retour de l’équipe':
       r.medic===stranded(side)?'Secouriste en position':'Secouriste en approche · '+Math.ceil(stranded(side)-r.medic)+' m'}
    </div>
    {[1,2].map(i=><small key={i} data-socket={i} data-checked={checkedSocket(h,side,i)}>
      {i===1?'Canon':'Propulseur'} · {systems?.[socket(side,i)]??100} % · {checkedSocket(h,side,i)?'contrôlé':'à vérifier'}
    </small>)}
    {r.anchor!==undefined&&<small>Vol local · {railLine(p).toFixed(1)} / {shortLine} m · Espace ↑ C ↓</small>}
    <small>Renforts {h.patches} · Marge avant rappel {Math.max(0,Math.floor(p.air-airReserve(p)))} s</small>
    {p.reel?<strong>Rappel des chariots</strong>:p.check!==null?
      <progress aria-label="Intervention" value={p.progress} max={workTime}/>:
      <small role="status">{f.aboard?.notice??(!p.boots?'B pour reprendre appui à moins de 50 cm.':here===0&&(done||r.tow)?'Poursuis vers les prises.':
        action||'Avance sur le rail. Arrête-toi dans chaque anneau.')}</small>}
  </>;
}

export function HullWalkHud({game,f}:{game:Expedition;f:Frame}){
  const s=f.s,p=s.hullWalk!,h=s.shipLife!,fault=circuit(f.aboard?.part);
  const at=contact(p),home=reach(p)<1.6,aligned=h.aligned??0;
  const goal=p.reel?-1:fault!==-1&&h.patches?fault:nextRelay(s);
  const q=stations[goal],target=q?.name??'Trappe';
  const bearing=Math.atan2((q?.x??0)-p.x,p.z-(q?.z??0))-s.yaw;
  const delta=(q?.y??0)-p.y,r=p.rail;
  let task=home?'Rentrer au caisson':at<0?'':!(aligned&(1<<at))?'Aligner · '+stations[at].name:
    at===fault&&h.patches?'Réparer · '+f.aboard?.damage:'';
  if(r){
    const i=railContact(p),side=r.side;
    task=!p.boots?'':Math.abs(p.x)<1.6&&!r.medic?'Quitter le rail':i<0?'':i===0?
      !recovered(h,side)&&!r.tow?'Libérer le harnais':'':
      !checkedSocket(h,side,i)?'Contrôler · '+(i===1?'Canon':'Propulseur'):
        h.patches&&(f.aboard?.systems?.[socket(side,i)]??100)<100?'Réparer · 1 renfort':'';
  }
  const action=(a:HullAction|'view')=>(e:React.MouseEvent<HTMLButtonElement>)=>{
    if(e.detail)e.currentTarget.blur();
    if(a==='view')game.command('view');else game.onHull(a);
  };
  if(p.dive)return <section className={css.suit} data-hull-walk data-eva="" aria-label="Combinaison">
    <DiveHud f={f} action={action}/>
  </section>;
  return <section className={css.suit} data-hull-walk data-flank={r?.side} aria-label="Combinaison">
    <article>
      <strong>{r?'Rail · '+railName(r.side):'Maintenance extérieure'}</strong>
      <div className={css.reading}><span>Air · {Math.ceil(p.air)} s</span><span>{speedOf(p).toFixed(1)} m/s</span></div>
      {r?<Flank f={f} side={r.side}/>:<>
        <div>Longe · {reach(p).toFixed(1)} / {tether} m</div>
        <meter aria-label="Longe" min="0" max={tether} value={reach(p)}/>
        <div>Relais · {stations.filter((_,i)=>aligned&(1<<i)).length} / 3 · Renforts {h.patches}</div>
        <div className={css.target}><span style={{transform:'rotate('+bearing+'rad)'}} aria-hidden>↑</span>
          {target} · {reach(p,q).toFixed(1)} m {Math.abs(delta)>.5&&(delta>0?'↑ ':'↓ ')+Math.abs(delta).toFixed(1)+' m'}
        </div>
        {f.aboard?.damage&&fault!==-1&&<div>{f.aboard.damage} · {stations[fault].name}</div>}
        <small>{p.boots?'Semelles magnétiques · marche': 'Vol inertiel · Espace ↑ C ↓'}</small>
        {home&&p.boots&&<small>Rails de secours · G bâbord · F tribord</small>}
        {p.reel?<strong>Rappel vers la trappe</strong>:p.check!==null?
          <progress aria-label="Alignement" value={p.progress} max={checkTime}/>:
          <small role="status">{f.aboard?.notice??(h.aligned===7?'Dorsale synchronisée · fabrication en 10 s':'Rejoins chaque anneau ambre puis stabilise-toi.')}</small>}
      </>}
    </article>
    {!p.reel&&<div className={css.bar}>
      {task&&p.check===null&&<button data-hull="use" onClick={action('use')}>E · {task}</button>}
      {!r&&home&&p.boots&&<>
        <button data-hull="dive" onClick={action('dive')}>J · Grande longe</button>
        <button data-hull="port" onClick={action('port')}>G · Bâbord</button>
        <button data-hull="starboard" onClick={action('starboard')}>F · Tribord</button>
      </>}
      <button data-hull="boots" disabled={p.y>.5} onClick={action('boots')}>B · {p.boots?'Décrocher':'Ancrer'}</button>
      {!p.boots&&<button data-hull="steady" onClick={action('steady')}>H · Stabiliser</button>}
      <button data-hull="reel" onClick={action('reel')}>R · Rappel</button>
      <button onClick={action('view')}>V · Vue</button>
    </div>}
  </section>;
}
