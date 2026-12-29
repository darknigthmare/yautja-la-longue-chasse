import {useState} from 'react';
import {ARGOS_ROOMS,ARGOS_RESCUE_SECONDS,earthArgosPatrolAtPassage} from '../systems/earthArgosEscape';
import {earthFieldAlertLimit,earthFieldDangerAt,EARTH_FIELD_MODES,earthFieldHuntPending} from '../systems/earthFieldContracts';
import {EARTH_TARGET_MARKS} from '../systems/earthTargetMarks';
import type {Frame,Expedition} from './Expedition';
import {dutyGoal} from './earthLedger';
import {cueLabel,reachContact} from './earthContact';
import {dutyBearing,dutyPath,isExit} from './earthPath';
import {dutyPoint,localDuty,fieldPace,cellGap} from './earthTraverse';
import {EarthStrip} from './EarthStrip';
import {MaskSignal,maskAction} from './MaskSignal';
import css from './EarthDutyHud.module.css';

type Flight=NonNullable<Frame['planet']>;
const distance=(n:number)=>n<1000?(n<10?n.toFixed(1).replace('.',','):Math.round(n))+' m':Math.round(n/1000).toLocaleString('fr-FR')+' km';
const arrow=(angle:number)=><svg width="26" height="26" viewBox="-12 -12 24 24" style={{transform:'rotate('+angle+'rad)'}} aria-hidden="true">
  <path d="M0-10 8 9 0 5-8 9Z" fill="currentColor"/><path d="M0-5V3" stroke="#052318" strokeWidth="1.5"/>
</svg>;

export function EarthDutyHud({planet,game}:{planet:Flight;game:Expedition}){
  const [detail,toggle]=useState(false);
  const {state:s,info,visor}=planet;
  const {c,v,g,op,options,arrived,sealed,alert,lock,rooms,seconds,interval,indice,near}=planet.duty!;
  const goal=v?dutyGoal(c,v):undefined;
  const duel=v&&earthFieldHuntPending(v)?reachContact(g,c,v,seconds,s):undefined;
  const hit=duel?.h;
  const player=localDuty(g,s),path=v?dutyPath(c,v):[],next=path[1];
  const again=arrived&&v&&cellGap(player,v)>fieldPace*.83;
  const at=duel?.at??(sealed&&s.ship?s.ship:rooms?rooms.origin:dutyPoint(g,arrived&&v?again||!next?v:next:c.start));
  const bearing=dutyBearing(s,at);
  const danger=!!(v&&next&&earthFieldDangerAt(c,v,next));
  const ready=v&&isExit(c,v);
  const title=duel?duel.hunt.target:op?ARGOS_ROOMS[op.room].label:sealed?'Rejoignez la coque':!arrived?'Point de départ':
    again?'Reprendre la piste':ready?'Sortie atteinte':goal?.label??'Rejoignez la sortie';
  const notice=op?op.lastEvent:!arrived?lock||c.title:sealed?'Le débrief sera déposé à bord.':
    duel?.line??(alert||(!near&&!next?'Approchez du signal.':danger?'Passage surveillé.':goal?.action));
  const mark=goal&&v?.targetMarks?.[goal.id];
  const busy=!!(duel||op),manual=s.onFoot&&!s.auto;
  return <section className={css.track} data-duty-target={c.id} data-duel={duel?.h.phase} data-room={op?.room}>
    <div className={css.bearing} data-danger={danger||undefined}>
      {arrow(bearing.angle)}
      <span>{title}</span>
      <b>{distance(bearing.metres)}</b>
    </div>
    <div className={css.panel}>
      <div className={css.top}><b>{c.region}　·　{c.id}</b><button aria-expanded={detail} onClick={()=>toggle(!detail)}>{detail?'Réduire':'Détails'}</button></div>
      {!op&&!duel&&v&&!sealed&&<>
        <div className={css.svg}><EarthStrip c={c} v={v} path={path} player={player} angle={s.heading-g.heading}/></div>
        <div className={css.stats}><span>{v.completed.length} / {c.goals.length}　{EARTH_FIELD_MODES[v.mode]}</span>
          <span>Alerte {v.alert} / {earthFieldAlertLimit(c)}</span></div>
        {v.pack&&<small>Pack · {v.pack.members.filter(m=>m.trophy).length} / {v.pack.members.length} prises · {v.pack.order}
          {v.pack.disobedient!==null?' · Rappel urgent !':''}</small>}
        {v.hivePressure!==undefined&&<small>Propagation　{v.hivePressure} %</small>}
        {v.bodyHeat!==undefined&&<small>Chaleur　{v.bodyHeat} %</small>}
        {v.argosHealth!==undefined&&<small>Vitalité　{v.argosHealth} / 100</small>}
        {goal?.beforeTurn!==undefined&&<small>Fenêtre　{Math.max(0,goal.beforeTurn-v.turn)} tours</small>}
        {mark&&<small>{EARTH_TARGET_MARKS[mark].color} · {EARTH_TARGET_MARKS[mark].label}</small>}
      </>}
      {duel&&hit&&<div className={css.fight}>
        <div><b>{hit.phase==='duel'?hit.opening?'Ouverture':cueLabel[duel.cue]:hit.phase==='decision'?'Décision':'Prise'}</b>
          <span>{hit.targetHealth} / {duel.hunt.vitality}</span></div>
        <progress value={hit.targetHealth} max={duel.hunt.vitality} aria-label="Résistance de la cible"/>
        <div><span>Chasseur</span><b>{'◆'.repeat(hit.playerHealth)}{'◇'.repeat(3-hit.playerHealth)}</b></div>
      </div>}
      {op&&rooms&&<>
        {op.kind==='escape'&&<small>Secours · {Math.ceil(ARGOS_RESCUE_SECONDS-op.seconds-seconds)} s</small>}
        {earthArgosPatrolAtPassage(op)&&!op.covered&&<b>Patrouille en galerie</b>}
        {rooms.links.map(p=>{
          const a=dutyBearing(s,p.at);
          return <div key={p.room} className={css.link}>{arrow(a.angle)}{p.name}<span>{distance(a.metres)}</span></div>;
        })}
      </>}
      {notice&&<p role="status">{notice}</p>}
      {interval>0&&arrived&&!sealed&&<progress value={Math.max(0,interval-seconds)} max={interval} aria-label="Temps avant la prochaine action"/>}
      {detail&&<div className={css.notes}>
        <p>{duel?.hunt.rule??c.briefing.split('Parcours de chasse adapté')[0]}</p>
        <p>Indice {indice} / 100　·　Charge {Math.floor(s.charge)} %</p>
        {v&&<p>{c.lanes[v.lane]}　·　{v.crouched?'Accroupi':'Debout'}　·　Tour {v.turn}</p>}
        {hit?<p>Parez une charge, feintez la garde, esquivez le danger ou coupez la fuite. Reprenez la cible de face pendant l’ouverture.</p>:
          <p>Chaque intervalle mesure 5 m. Marchez sur les repères liés par les pointillés. À la sortie, ramenez le relevé à bord.</p>}
      </div>}
    </div>
    <div className={css.controls} data-duty-controls="">
      {options.map(({label,order,block},i)=><button key={JSON.stringify(order)} data-duty-step={i+1} disabled={!!block||!!visor?.operation} title={block}
        onClick={e=>{game.dutyAction(order);e.currentTarget.blur();}}>
        <kbd>{i+1}</kbd><span>{label}{block&&<em>{block}</em>}</span>
      </button>)}
      {!busy&&info.enabled&&!info.winchKey&&<button data-planet-action="interact" onClick={()=>game.planetAction('interact')}><kbd>E</kbd>{info.prompt}</button>}
      {!busy&&sealed&&<button data-planet-action="guide" aria-pressed={s.auto} onClick={()=>game.planetAction('guide')}>{manual?'Vers la coque':'Couper le guidage'}</button>}
      {!busy&&sealed&&s.drop?.kind!=='pod'&&<button data-planet-action="recall" disabled={!info.recall.enabled} onClick={()=>game.planetAction('recall')}>Treuil</button>}
    </div>
    <div className={css.row}>
      <button onClick={()=>game.directoryMode('earth')} data-planet-action="register"><kbd>Y</kbd>Registre</button>
      <button onClick={()=>game.planetAction('view')} data-planet-action="view">{s.third?'Vue interne':'Vue externe'}</button>
      {!op&&<button onClick={()=>game.planetAction('mask')} data-planet-action="mask" aria-pressed={s.mask}>{visor?.id?maskAction(visor):'Masque'}</button>}
      {!busy&&<button onClick={()=>game.planetAction('cloak')} disabled={!s.mask||!s.charge} aria-pressed={s.cloak} data-planet-action="cloak">Camouflage</button>}
    </div>
    <div className={css.status}>
      <MaskSignal info={visor}/>
      {planet.visorNote&&<small>{planet.visorNote}</small>}
      {planet.warning&&<small role="alert">Enregistrement local indisponible</small>}
    </div>
  </section>;
}
