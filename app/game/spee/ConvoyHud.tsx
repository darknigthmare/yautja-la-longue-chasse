'use client';
import {mobilityCourseLayout,mobilityYardNpcs} from '../systems/mobility/course';
import {towPoseV24,TOW_RIG_V24} from '../systems/mobility/towRigV24';
import {trafficLane} from './convoyPad';
import type {DriverInfo} from './convoy';
import css from './ConvoyHud.module.css';

type Props={r:DriverInfo;act:()=>void;stop:()=>void;look:()=>void;first:boolean;hold:(key:string,down:boolean)=>void};
const dec=(n:number)=>n.toFixed(1).replace('.',',');
const pct=(n:number)=>Math.ceil(n)+' %';
const dir=(x:number,y:number,a:number)=>'translate('+x+' '+y+') rotate('+(a*180/Math.PI)+')';
function Route({r}:{r:DriverInfo}){
  const area=mobilityCourseLayout(r.route),v=r.course,goal=r.target.point;
  const trailer=v.towV24&&v.cargoKg?v.towV24:r.preview;
  const tow=trailer?towPoseV24(v.x,v.y,v.heading,trailer.heading):null;
  const paint=r.preview?r.preview.blocked?'#ff685f':'#8efadb':'#e19554';
  return <svg viewBox="-16 -16 1032 652" aria-label="Plan de l’aire, balises et trafic">
    <rect x="0" y="0" width={area.width} height={area.height} fill="#07181f" stroke="#709f99" strokeWidth="9"/>
    <rect x={area.mud.x} y={area.mud.y} width={area.mud.w} height={area.mud.h} fill="#7e5833" opacity=".8"/>
    {area.obstacles.map(p=><rect key={p.x} x={p.x} y={p.y} width={p.w} height={p.h} fill="#71918e" opacity=".65"/>)}
    <rect x="400" y="80" width="240" height="100" fill="none" stroke="#97765a" strokeWidth="7" strokeDasharray="22 13"/>
    <polyline points={trafficLane(r.route).map(t=>t.x+','+t.y).join(' ')}
      fill="none" stroke={r.wait?'#f68f43':'#a2ebcb'} opacity=".88" strokeWidth="9" strokeDasharray="26 10"/>
    <circle cx="140" cy="490" r="52" stroke="#95e5c4" fill="none" strokeWidth="10"/>
    {area.checkpoints.map((g,i)=><g key={i} transform={dir(g.x,g.y,0)}>
      <circle r="50" fill={i<v.checkpoint?'#336257':'#182c32'} stroke={i<v.checkpoint?'#54b4a1':'#9dbdb7'} strokeWidth="9"/>
      <text x="0" y="23" textAnchor="middle" fill="#d2ebdd" fontSize="68">{i+1}</text>
    </g>)}
    <circle cx={goal.x} cy={goal.y} r="67" stroke="#ffbf5d" strokeWidth="16" fill="none"/>
    {mobilityYardNpcs(v.npcTicks,v,r.route).map(p=>
      <rect key={p.id} transform={dir(p.x,p.y,p.heading)} x="-24" y="-17" width="48" height="34" fill="#e58c78"/>)}
    {tow&&<line x1={v.x} y1={v.y} x2={tow.center.x} y2={tow.center.y} stroke={paint} strokeWidth="8"/>}
    {tow&&trailer&&<g transform={dir(tow.center.x,tow.center.y,trailer.heading)}
      stroke={paint} strokeWidth="8" fill={r.preview?'none':paint}>
      <rect x={-TOW_RIG_V24.halfLength} y="-25" width={2*TOW_RIG_V24.halfLength} height="50"/>
    </g>}
    <path transform={dir(v.x,v.y,v.heading)} d="M56 0-30-28-14 0-30 28Z" stroke="#163037" strokeWidth="8" fill="#d4fff1"/>
  </svg>;
}
function Gauge({name,n,hot=false}:{name:string;n:number;hot?:boolean}){
  return <div data-low={(hot?n>87:n<30)||undefined}>
    <span>{name}</span><b>{pct(n)}</b><i><em style={{width:n+'%'}}/></i>
  </div>;
}
export function ConvoyHud({r,act,stop,look,first,hold}:Props){
  const v=r.course;
  const key=(key:string,name:string,label:string,text:string)=>
    <button aria-label={name} data-drive={key}
      onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);hold(key,true);}}
      onPointerUp={()=>hold(key,false)} onLostPointerCapture={()=>hold(key,false)}
      onPointerCancel={()=>hold(key,false)} onKeyDown={e=>{if(e.key==='Enter')hold(key,true);}}
      onKeyUp={()=>hold(key,false)} onBlur={()=>hold(key,false)}><kbd>{label}</kbd> {text}</button>;
  const fee=r.fee?' · '+r.fee+' marques':' · gratuit';
  return <section className={css.root} data-convoy={r.route??'practice'} aria-label="Conduite sur l’aire des convois">
    <div className={css.top}>
      <div className={css.meters}>
        <small>{r.name}　/　{Math.floor(r.remaining/60)}′{String(r.remaining%60).padStart(2,'0')}″</small>
        <div className={css.speed}>
          <b>{dec(3.6*r.pace)}</b> km/h <span>{Math.floor(r.distance)} m</span>
        </div>
        <div className={css.bars}>
          <Gauge name="Coque" n={v.condition}/><Gauge name="Énergie" n={v.energy}/><Gauge name="Chaleur" n={v.heat} hot/>
          {v.towV24&&<Gauge name="Attelage" n={v.towV24.integrity}/>}
        </div>
        <div className={css.leg}><span>{v.checkpoint} / 3</span>
          {v.cargoDelivered?'Livré':v.cargoKg?v.cargoKg+' kg':'À vide'} <span>{v.impacts} choc{v.impacts>1?'s':''}</span>
        </div>
      </div>
      <div className={css.chart}><Route r={r}/><small>{r.target.name}</small></div>
    </div>
    <div className={css.hint} data-warning={r.wait||r.asking||v.overheated||v.hitCooldown>0||undefined}>
      <div><i style={{transform:'rotate('+r.target.turn+'rad)'}} aria-hidden>↑</i>
        <b>{r.asking?r.parked?'Abandonner la sortie ?':'Remorquer'+fee+' ?':r.hint}</b></div>
      <span>{r.asking?'Confirme avec X dans les cinq secondes.':r.job}</span>
    </div>
    <div className={css.deck}>
      <nav>
        <button data-drive="view" onClick={look}><kbd>V</kbd> {first&&r.towing?'Attelage':first||r.wide?'Arrière':'Pilote'}</button>
        {!r.passed&&<button data-drive="return" data-confirm={r.asking||undefined} onClick={stop} disabled={!r.ready}
          title="Arrête-toi pour demander le retour du véhicule"><kbd>X</kbd> {r.asking?'Confirmer':r.parked?'Remiser':'Dépanner'}</button>}
      </nav>
      <div className={css.steer}>
        {key('KeyA','Virer à gauche','Q','◂')}{key('KeyD','Virer à droite','D','▸')}
        {key('ShiftLeft','Accélération brève','Maj','Poussée')}
      </div>
      <button className={css.use} disabled={!r.action} data-drive="use" onClick={act}>
        <kbd>E</kbd> {r.action??(r.passed?'Retour':r.target.name)}
      </button>
      <div className={css.drive}>
        {key('KeyW','Avancer','Z','Avant')}{key('KeyS','Reculer','S','Arrière')}
        {key('Space','Freiner','Espace','Frein')}
      </div>
    </div>
  </section>;
}
