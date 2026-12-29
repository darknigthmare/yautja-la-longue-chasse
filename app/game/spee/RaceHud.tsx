import {useEffect,useRef,useState} from 'react';
import {beacons,charge,deadline,metres,raceLength,requiredBond,resultName,shuttles,timeText,yard,
  type RaceNote,type RaceOrder,type Racing,type TimeTrial,type previewRace} from './mountedRace';
import {exoHuntBody} from './exoBestiary';
import css from './RaceHud.module.css';

type Ask=(a:RaceOrder)=>RaceNote|undefined;
export type RaceBookProps={book?:Racing;qualify:{practice:string;enter:string};ask:Ask};
type Info=NonNullable<ReturnType<typeof previewRace>>;
const town=(g:TimeTrial['start'])=>exoHuntBody(g)?.name??g.body;
const speed=(mps:number)=>Math.round(mps*3.6);
export function RaceBook({book:b,qualify,ask}:RaceBookProps){
  const [warning,warn]=useState('');
  function launch(a:RaceOrder){
    const status=ask(a);
    if(status&&!status.ok)warn(status.text);
  }
  return <section className={css.book} aria-label="Tournoi des Bêtes">
    <div className={css.intro}><div><small>Aire des convois · {Math.round(raceLength)} m</small>
      <strong>Tournoi des Bêtes</strong></div>
      <div className={css.stamp}>{b?.finished??0} / {b?.started??0} terminées</div></div>
    {b?.run?<p>Le chrono est suspendu pendant la lecture. Fermez le registre pour retrouver la piste.</p>:<>
      <p>En selle, à l’arrêt sur un sol dégagé, allumez les trois portiques. Passez le deuxième au galop et immobilisez-vous au sas avant {deadline/60} s. Un seul choc autorisé.</p>
      <div className={css.choices}>
        <div><button disabled={!!qualify.practice} onClick={()=>launch('practice')}>Essayer la piste</button>
          <small>{qualify.practice||'Toutes les montures · 150 s · allure libre'}</small></div>
        <div><button data-race-entry="ranked" disabled={!!qualify.enter} onClick={()=>launch('enter')}>Courir le tournoi</button>
          <small>{qualify.enter||'Première victoire · barde et +5 de lien'}</small></div>
      </div>
      <p>Tournoi réservé aux destriers avec {requiredBond} % de lien et au rang Élite sans sanction. Les deux convois cèdent le passage à votre approche. Les lisières orange délimitent les obstacles.</p>
      {warning&&<p role="alert">{warning}</p>}
    </>}
    {b&&b.winners.length>0&&<div className={css.winners}>{b.winners.map(({id,name,place,ticks,impacts})=>
      <div key={id}><b>{name}</b><span>Barde · {town(place)}</span><span>{timeText(ticks)} · {impacts} choc</span></div>)}</div>}
    {b&&b.recent.length>0&&<details><summary>Derniers parcours · {resultName[b.recent[0].cause]}</summary>
      {b.recent.map((o,i)=><div className={css.receipt} key={i}>
        <b>{o.name} · {o.practice?'Exercice':'Tournoi'} · {town(o.start)}</b>
        <span>{o.cause==='finish'?timeText(o.ticks):resultName[o.cause]} · {Math.round(o.meters)} m · {o.impacts} choc{o.impacts>1?'s':''}</span>
        <small>{o.times.length?o.times.map(n=>timeText(n)).join('  /  '):'Aucun passage'}{o.first?' · Barde gagnée':''}</small>
      </div>)}</details>}
  </section>;
}

function Diagram({run:g,info}:{run:TimeTrial;info:Info}){
  const i=g.times.length;
  return <svg className={css.diagram} viewBox="-25 -25 1050 670" role="img" aria-label="Position de la monture et des convois">
    <g transform={g.start.side<0?'translate(0 620) scale(1 -1)':undefined}>
      <rect x={yard.radius} y={yard.radius} width={yard.width-2*yard.radius} height={yard.height-2*yard.radius} fill="none" stroke="#dc8555" strokeWidth="7" strokeDasharray="35 15"/>
      {yard.obstacles.map(p=><rect key={p.x} x={p.x-yard.radius} y={p.y-yard.radius} width={p.w+2*yard.radius} height={p.h+2*yard.radius} fill="#95593d"/>)}
      <path d={yard.track} stroke="#668481" fill="none" strokeWidth="14"/>
      <path d={'M'+beacons.at(i-1)!.x+' '+beacons.at(i-1)!.y+' L'+beacons[i].x+' '+beacons[i].y} stroke="#a8f7e6" strokeWidth="14"/>
      {beacons.map((p,k)=><circle key={k} cx={p.x} cy={p.y} r={i===k?51:31} fill={k<i?'#74988a':k===i?k===charge&&!g.practice?'#ffbf6a':'#5cffd8':'#354745'} stroke="#d4e4e6" strokeWidth="6"/>)}
      {shuttles(g).map(c=><circle key={c.id} cx={c.x} cy={c.y} r="36" fill="#ff804a" stroke="#ffce91" strokeWidth="8"/>)}
      <path d="M56 0 L-40 40 L-25 0 L-40 -40 Z" fill="white" stroke="#142c2b" strokeWidth="9" strokeLinejoin="round" transform={'translate('+g.offset.x+' '+g.offset.y+') rotate('+info.nose+')'}/>
    </g>
  </svg>;
}

type Hold=(key:string,down:boolean)=>void;
function Reins({hold}:{hold:Hold}){
  const ids=useRef(new Map<number,string[]>());
  useEffect(()=>{
    const keys=ids.current;
    return ()=>{keys.forEach(words=>words.forEach(key=>hold(key,false)));keys.clear();};
  },[hold]);
  function release(id:number){
    const got=ids.current.get(id);if(!got)return;
    ids.current.delete(id);
    for(const k of got)if(![...ids.current.values()].some(list=>list.includes(k)))hold(k,false);
  }
  const button=(name:string,text:string,...keys:string[])=><button type="button" aria-label={name}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);ids.current.set(e.pointerId,keys);keys.forEach(k=>hold(k,true));}}
    onLostPointerCapture={e=>release(e.pointerId)} onPointerUp={e=>release(e.pointerId)} onPointerCancel={e=>release(e.pointerId)}>{text}</button>;
  return <div className={css.reins}>
    <div>{button('Tourner à gauche','◀','ArrowLeft')}{button('Tourner à droite','▶','ArrowRight')}</div>
    <div>{button('Avancer au trot','Trot','KeyW')}{button('Charger au galop','Galop','KeyW','ShiftLeft')}</div>
  </div>;
}

export function RaceHud({run:g,info:v,ask,view,hold}:{run:TimeTrial;info:Info;ask:Ask;view:()=>void;hold:Hold}){
  const [confirm,check]=useState(false);
  const a=v.off*180/Math.PI,need=v.needed,ms=Math.max(0,v.pace);
  const end=v.times.length===3&&v.gap<=yard.depot.radius*metres;
  const brake=v.times.length===3&&v.gap<=ms*ms/26+6;
  return <div className={css.hud} data-race={v.practice?'practice':'ranked'}>
    <div className={css.course}>
      <Diagram run={g} info={v}/>
      <div className={css.clock} data-alert={v.close||v.time<8||undefined}>
        <small>{v.practice?'Exercice':'Tournoi'} · {v.impacts} choc{v.impacts>1?'s':''}</small>
        <strong>{v.time.toFixed(2).replace('.',',')} s</strong>
        <div>{v.times.map((t,i)=><span key={i}>{timeText(t)}</span>)}</div>
      </div>
    </div>
    <div data-charge={!!need||undefined} className={css.bearing}>
      <svg viewBox="-25 -25 50 50" role="img" aria-label={'Écart '+Math.round(a)+' degrés'}>
        <circle r="23" stroke="currentColor" fill="#082022" strokeWidth="1"/>
        <path transform={'rotate('+a+')'} d="M0 -18 L13 13 L0 7 L-13 13Z" fill="currentColor"/>
      </svg>
      <div><strong>{end||brake?'Freinez':v.target} · {Math.round(v.gap)} m</strong>
        <small>{v.close?'Contact · écartez-vous':brake||end?'Relâchez les rênes':need?'Galop · au moins '+need+' km/h':Math.abs(a)>10?(a<0?'Gauche':'Droite')+' '+Math.round(Math.abs(a))+'°':'Dans l’axe'}</small></div>
    </div>
    {v.count>0&&<strong className={css.count}>{v.count}</strong>}
    <div className={css.pace}>
      <strong>{speed(ms)} km/h</strong>
      <small data-alert={g.seat.winded||undefined}>{g.seat.winded?'Essoufflée':'Souffle'} · {Math.round(g.seat.breath)} %</small>
      <meter min={0} max={100} low={24} optimum={90} value={g.seat.breath} aria-label="Souffle"/>
      <div>{confirm?<><button onClick={()=>check(false)}>Rester</button><button onClick={()=>ask('leave')}>Quitter</button></>:
        <><button onClick={view}>Vue</button><button onClick={()=>check(true)}>Retrait</button></>}</div>
    </div>
    <div className={css.hint}>Z / W · Trot　 Maj · Galop　 ← → · Tourner　 Relâcher · Freiner</div>
    <Reins hold={hold}/>
  </div>;
}
