import type {MaskInfo} from './visor';
import {maskReach} from './visor';
import css from './MaskSignal.module.css';

export const maskAction=(info?:MaskInfo)=>info?.location==='ground'?'Reprendre':info?.location==='worn'?'Retirer':'Équiper';
const metres=(m:number)=>m<10?m.toFixed(2).replace('.',',')+' m':
  m<1000?Math.round(m)+' m':(m/1e3).toFixed(m<1e5?1:0).replace('.',',')+' km';

/** Bearing is measured from the player. A signal on a different body
 * gives a name and a position, never a direction across systems. */
export function MaskSignal({info}:{info?:MaskInfo}){
  if(!info?.id||!info.operation&&info.online&&info.condition===100)return null;
  const {condition:hp,near,anchor:p,where}=info;
  const away=info.location==='ground'&&!info.operation;
  const can=away&&near&&!near.blocked&&near.distance<=maskReach;
  return <div className={css.signal} data-visor={info.location} data-operation={info.operation}
    data-integrity={hp} data-ready={can||undefined} data-broken={hp===0||undefined}>
    <span>{where} · {Math.ceil(hp??0)} %</span>
    {away&&p&&(near?<span>{near.blocked?'Accès barré':can?'M · Reprendre':p.below?'En galerie':'Masque'} · {metres(near.distance)}
      {!can&&near.distance>.01&&<b aria-hidden="true" style={{transform:'rotate('+near.off+'rad)'}}>↑</b>}</span>:
      <span>{info.world} · {p.lat.toFixed(5)}° {p.lon.toFixed(5)}°</span>)}
    {hp===0&&!away&&!info.operation&&<span>Réparation à la forge</span>}
  </div>;
}
