import {TROPHY_RITUAL_ACTIONS,TROPHY_RITUAL_TIMING,trophyRitualMeterV112,
  trophyRitualReadyRemaining,type TrophyRitualAction} from '../systems/trophyRitual';
import type {TrailStatus} from './trailStatus';
import css from './ExoHud.module.css';
import styles from './TrailBearing.module.css';

const label={left:'Gauche',right:'Droite',melee:'Lames',interact:'Valider'};
const key={left:'Q',right:'D',melee:'F',interact:'E'};
export function TrailBearing({read:r,act,sign}:{read:TrailStatus;act:(v:'interact'|'scan')=>void;
  sign:(v:TrophyRitualAction)=>void}){
  const v=r.ritual;
  const n=r.distance;
  if(v){
    const gesture=v.sequence[v.cueIndex],timing=TROPHY_RITUAL_TIMING,t=v.cueElapsedSeconds;
    const ready=v.phase==='ready',green=!ready&&t>=timing.earliestHitSeconds&&t<=timing.latestHitSeconds;
    const left=timing.earliestHitSeconds/timing.cueTimeoutSeconds,width=timing.latestHitSeconds/timing.cueTimeoutSeconds-left;
    return <div data-ritual={gesture} data-window={green||undefined} className={styles.rite}>
      <div className={styles.cap}><span>Rite de la prise</span><span>{v.cueIndex+1} / {v.sequence.length}</span></div>
      <strong>{ready?'Observez · '+trophyRitualReadyRemaining(v).toFixed(1)+' s':label[gesture]}</strong>
      <div className={styles.track}>
        <i style={{left:left*100+'%',width:width*100+'%'}}/>
        <b style={{left:trophyRitualMeterV112(v)*100+'%'}}/>
      </div>
      <div className={styles.keys}>{TROPHY_RITUAL_ACTIONS.map(g=>
        <button key={g} type="button" data-sign={g} data-current={g===gesture||undefined}
          onClick={e=>{sign(g);e.currentTarget.blur();}}><kbd>{key[g]}</kbd>{label[g]}</button>)}</div>
      <div className={styles.cap}><span>{ready?'Attendez la zone claire':green?'Maintenant':t<timing.earliestHitSeconds?'Attendez':'Trop tard'}</span>
        <span>Erreurs {v.mistakes}/{timing.maximumMistakes}</span></div>
    </div>;
  }
  return <div className={css.field} data-stage={r.phase} data-warning={r.alert||undefined}>
    <div><b style={{transform:'rotate('+r.turn+'rad)'}}>↑</b> {n>999?(n/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km':
      n.toFixed(n>=100?0:1).replace('.',',')+' m'}</div>
    <div>{r.title}</div>
    {r.health!==undefined&&r.health>0&&<div className={styles.life}>
      {r.target!==r.title&&<span>Proche · {r.target}</span>}<progress aria-label={r.target} max={1} value={r.health}/>
    </div>}
    <em>{r.alert??r.note}</em>
    {r.action&&<button data-trail-action={r.action} onClick={e=>{act(r.action!);e.currentTarget.blur();}}>
      {r.action==='scan'?'X · Analyser':r.phase==='rite'?'E · Commencer le rite':r.phase==='board'?'E · Embarquer':'E · Activer'}</button>}
  </div>;
}
