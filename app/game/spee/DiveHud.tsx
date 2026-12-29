import type {Frame} from './Expedition';
import {diveBearing,diveHome,diveReserve,linePoints,lineUsed,nearPanel,panelChecked,panels,reelLimit,serviceTime,suitSight} from './hullDive';
import {speedOf} from './hullWalk';
import type {HullAction} from './hullWalk';
import css from './HullWalkHud.module.css';

function chart(x:number,y:number,z:number){
  return [x-.34*z,z*.69-y*.52];
}
type Button=(a:HullAction|'view')=>(event:React.MouseEvent<HTMLButtonElement>)=>void;
export function DiveHud({f,action}:{f:Frame;action:Button}){
  const s=f.s,p=s.hullWalk!,h=s.shipLife!,d=p.dive!,here=nearPanel(p),home=diveHome(p);
  const target=d.target,panel=panels[target],systems=f.aboard?.systems;
  const remaining=systems?.[panel.part]??100;
  const checked=panelChecked(h,target),used=lineUsed(p),margin=Math.floor(p.air-diveReserve(p));
  const lead=diveBearing(p,target),at=lead.dest.clone().sub(p).applyQuaternion(suitSight(s).invert());
  const range=at.length(),bearing=Math.atan2(at.x,-at.z),rise=Math.atan2(at.y,Math.hypot(at.x,at.z));
  const arrow=Math.abs(rise)<.08?'':(rise>0?'↑ ':'↓ ')+Math.round(Math.abs(rise)*180/Math.PI)+'°';
  const [x,y]=chart(p.x,p.y,p.z);
  const task=home?'Raccourcir la longe':here<0||!p.boots?'':!panelChecked(h,here)?
    'Diagnostic':(systems?.[panels[here].part]??100)<100&&h.patches?'Réparer · 1 renfort':'';
  const slow=speedOf(p)<.35;
  const note=here>=0?!p.boots?'H pour stabiliser, B pour ancrer.':!slow?'Arrête-toi pour intervenir.':
    (systems?.[panels[here].part]??100)<100&&!h.patches?'Renfort requis aux machines.':task?'E · '+task:'Prise opérationnelle.':
    p.boots?'Marche aimantée. B pour repartir.':'Espace monte, C descend. Maj freine. Virgule et point règlent le roulis.';
  const half=Math.max(360,Math.abs(x)+20,2.1*Math.abs(y)+20);
  return <>
    <article data-hull-dive="">
      <strong>Grande longe · {p.boots?'Marche':'Vol libre'}</strong>
      <div className={css.reading}><span>Air · {Math.ceil(p.air)} s</span><span>{speedOf(p).toFixed(1)} m/s</span></div>
      <svg className={css.plan} viewBox={[-half,-.48*half,2*half,.96*half].join(' ')} role="img" aria-label="Coque, chemin de retour et prises">
        <g transform="matrix(1 0 -.34 .69 0 30)" stroke="#80c6c7" strokeWidth="2.7" fill="#16353c">
          <path d="M-50 -114 L-84 -95 -217 -107 -243 -132 -270 -120 -299 -40 -293 25 -250 55 -218 35 -161 36 -100 74 -44 102 44 102 100 74 161 36 218 35 250 55 293 25 299 -40 270 -120 243 -132 217 -107 84 -95 50 -114 0 -132Z"/>
          <path d="M-60 -90 Q-145 10 -54 90 L54 90 Q145 10 60 -90Z M-267 -94 L-222 -90 -203 22 -264 36Z M267 -94 L222 -90 203 22 264 36Z" fill="#2b5057"/>
        </g>
        <circle cx="0" cy="0" r="7" fill="#ddf8fb"/>
        <polyline points={linePoints(p).map(q=>chart(...q).join(',')).join(' ')} stroke="#f8b96f" strokeWidth="3" fill="none"/>
        {panels.map(({site},i)=>{
          const [u,v]=chart(...site);
          return <circle key={i} cx={u} cy={v} r={i===target?14:7} strokeWidth="4"
            stroke={i===target?'#ffcf88':'none'} fill={panelChecked(h,i)?'#6ef1d4':'#efa667'}/>;
        })}
        <circle cx={x} cy={y} r="10" stroke="#09202c" strokeWidth="3" fill="white"/>
      </svg>
      <div className={css.reading}><span>{Math.ceil(used)} / {reelLimit} m</span><span className={margin<18?css.warn:undefined}>{p.reel?'Rappel':Math.max(0,margin)+' s avant rappel'}</span></div>
      <meter aria-label="Grande longe" min="0" max={reelLimit} value={used}/>
      <div>{panels.filter((_,i)=>panelChecked(h,i)).length} / {panels.length} prises · {h.patches} renfort{h.patches>1?'s':''}</div>
      {!p.reel&&<>
        <div className={css.reading}><b>{panel.name}</b><span>{remaining} %</span></div>
        <div className={css.target}><span style={{transform:'rotate('+bearing+'rad)'}} aria-hidden>↑</span>
          {here===target?'En contact':(lead.blocked?'Masqué':lead.direct?checked?'Vérifié':'Prise':'Contour')+' · '+Math.round(range)+' m '+arrow}
        </div>
      </>}
      {p.reel?<strong>Retour sur la trajectoire de sortie</strong>:p.check!==null?
        <progress aria-label="Diagnostic" value={p.progress} max={serviceTime}/>:<small role="status">{f.aboard?.notice??note}</small>}
    </article>
    {!p.reel&&<div className={css.bar}>
      {task&&p.check===null&&<button data-hull="use" onClick={action('use')}>E · {task}</button>}
      <button data-hull="port" onClick={action('port')}>G · Précédente</button>
      <button data-hull="starboard" onClick={action('starboard')}>F · Suivante</button>
      <button data-hull="boots" onClick={action('boots')}>B · {p.boots?'Décrocher':'Ancrer'}</button>
      {!p.boots&&<button data-hull="steady" onClick={action('steady')}>H · Stabiliser</button>}
      <button data-hull="reel" onClick={action('reel')}>R · Rappel</button>
      <button onClick={action('view')}>V · Vue</button>
    </div>}
  </>;
}
