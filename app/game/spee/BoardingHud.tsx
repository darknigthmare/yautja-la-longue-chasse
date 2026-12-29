import type {ReactNode} from 'react';
import {boardingReport,type BoardCommand} from './boarding';
import {consoles,fixtures,partitions,securityDoor,visible,type Appliance} from './boardingPlan';
import {approach,courier,courierName,maxAir,readyOrbit,towTime,towing} from './wreckOrbit';
import type {SpaceLog} from './space';
import css from './BoardingHud.module.css';

type StatusProps={log:SpaceLog;call:()=>void};
const metres=(m:number)=>m<1000?Math.round(m)+' m':(m/1000).toLocaleString('fr-FR',{maximumFractionDigits:2})+' km';
export function RescueChannel({log,call}:StatusProps){
  const f=log.interstellar,w=courier(log);
  if(!f||!readyOrbit(log))return null;
  if(!w)return <button data-star-action="rescue" onClick={e=>{call();e.currentTarget.blur();}}><kbd>M</kbd>Chercher un SOS</button>;
  if(towing(w))return <small data-salvage={w.tender>=towTime?'clear':'tow'}>
    {courierName(w)} · Pilote sauvé<br/>+{w.reward} crédits
    {w.on.includes('tow')&&<><br/>{w.tender>=towTime?'Remorque remise':'Remorque · '+Math.ceil(towTime-w.tender)+' s'}</>}
  </small>;
  const a=approach(w,f);
  return <div className={css.channel} data-salvage="signal">
    <strong>{w.settled?'Prise à réparer':'SOS'} · {courierName(w)}</strong>
    {w.settled&&<small>Pilote sauvé · +{w.reward} crédits</small>}
    <small>Sas · {metres(a.range)} · {Math.ceil(a.speed)} m/s</small>
    {a.reason?<small>{a.reason}</small>:
      <button data-star-action="board" onClick={e=>{call();e.currentTarget.blur();}}><kbd>M</kbd>Amarrer au sas</button>}
    {a.reach&&!a.clear&&<small>Alignez-vous à l’arrière · 16 m/s max.</small>}
  </div>;
}
const codes:Record<Appliance,string>={airlock:'S',cell:'⚡',pressure:'O₂',tow:'↥',sentry:'Φ',record:'R',crew:'+',radio:'I',charts:'II',seal:'III'};
const floors=[...partitions,...fixtures];
const style=(x:number,z:number,yaw:number)=>'translate('+x+' '+z+') rotate('+(yaw*180/Math.PI)+')';
export function BoardingHud({log,act,pad}:{log:SpaceLog;act:(cmd:BoardCommand)=>void;pad:ReactNode}){
  const b=log.boarding!,w=courier(log)!;
  const button=(key:string,name:string,k:BoardCommand,off=false)=><button type="button" disabled={off} data-board-action={k}
    onClick={e=>{act(k);e.currentTarget.blur();}}><kbd>{key}</kbd>{name}</button>;
  const notice=b.notice&&b.time<b.until?b.notice:'';
  if(b.phase!=='deck')return <div className={css.transit} data-board-phase={b.phase}>
    <div className={css.iris} style={{opacity:Math.max(0,(b.progress-.91)/.09)}}/>
    <article>
      <span>{courierName(w)} · Sas arrière</span>
      <strong>{b.phase==='clamp'?'Verrouillage magnétique':b.forced?b.time?'Rappel de secours':'Interruption':'Désamarrage'}</strong>
      <progress value={b.phase==='clamp'?b.progress:1-b.progress} max={1}/>
      {b.phase==='clamp'?button('X','Interrompre','back'):<small>{b.forced?notice||'Retour au vaisseau':w.settled?'Prise de remorque réparée':'Pilote et archives à bord'}</small>}
    </article>
  </div>;
  const info=boardingReport(w,b),next=info.next,live=w.guards.filter(g=>g.hp).length;
  const meter=(title:string,n:number,m=100)=><label><span>{title}</span><meter min={0} low={m*.25} max={m} value={n}/><b>{Math.ceil(n)}{m===maxAir?' s':' %'}</b></label>;
  return <div className={css.hud} data-board-phase={b.phase} data-room={info.room} data-proofs={info.count} data-board-cloak={b.cloak}>
    {!!(b.pain||b.cloak||b.scan)&&<div className={css.tint} data-pain={!!b.pain} data-scan={!!b.scan}/>}
    <div className={css.panel}>
      <div><span>{courierName(w)} · </span>{info.room}</div>
      <strong>{info.objective}</strong>
      <div className={css.inset}>
        <svg viewBox="-9 -15.75 18 35" aria-label="Plan du courrier">
          {floors.map((s,i)=><rect key={i} x={s.x-s.w/2} y={s.z-s.d/2} width={s.w} height={s.d} opacity={i<partitions.length?.84:.19}/>)}
          {!w.open&&<rect x={-1.18} y={securityDoor.z-.21} width="2.36" height=".42" fill="#ff8566"/>}
          {consoles.map(s=>{
            const goal=s.kind===next,used=w.on.includes(s.kind);
            return <g key={s.kind} transform={style(s.x,s.z,0)} opacity={used?.36:1}>
              <circle r={goal?1.13:.85} fill={goal?'#fbcd83':'#1c3738'} stroke={goal?'#fff5dc':'#8de6da'} strokeWidth={goal?.13:.075}/>
              <text y=".36" fontSize="1.08" textAnchor="middle" fill={goal?'#201502':'white'}>{used?'✓':codes[s.kind]}</text>
            </g>;
          })}
          {!w.on.includes('sentry')&&w.guards.map((g,i)=>g.hp>0&&(b.scan||visible(w,b,g))?
            <path key={i} d="M0 -.68 .59 0 0 .68 -.59 0Z" transform={style(g.x,g.z,0)} fill="#ff745a"/>:null)}
          {w.crew&&<circle cx={w.crew.x} cy={w.crew.z} r=".55" fill="#9ec9ff" stroke="#132744" strokeWidth=".15"/>}
          <path transform={style(b.x,b.z,b.yaw)} fill="#7cf9da" stroke="#032729" strokeWidth=".14" d="M0 -1.16 .78 .75 0 .51 -.78 .75Z"/>
        </svg>
        <div>
          <b>Indices · {info.count}/3</b>
          <span>{w.open?'Passerelle ouverte':'Accès · 2 indices'}</span>
          <span>{w.on.includes('pressure')?'Air rétabli':'Dépressurisé'}</span>
          <span>{w.on.includes('tow')?'Remorque prête':'↥ Remorque'}</span>
          <span>{w.on.includes('sentry')?'Défense coupée':live+' sentinelle'+(live>1?'s':'')}</span>
          <span>{w.settled?'Pilote évacué':info.crew?info.crew.stay?'Pilote en attente':'Pilote · '+metres(info.crew.range):'+ Pilote'}</span>
          <b>{codes[next]} · {consoles.find(s=>s.kind===next)?.title}</b>
        </div>
      </div>
      <footer>
        {meter('Armure',b.integrity)}{meter('Cellule',b.energy)}{!w.on.includes('pressure')&&meter('Air',b.air,maxAir)}
      </footer>
    </div>
    <div className={css.read} role="status" aria-live="polite">
      {b.recall>0?<b>Rappel dans {Math.ceil(b.recall)} s · X pour annuler</b>:info.threat?<b>Sentinelle en charge · à couvert</b>:null}
      {notice&&<span>{notice}</span>}
    </div>
    <div className={css.aim} data-target={!!info.target} data-cool={b.cool>0}>{info.target>0&&<b>{'▰'.repeat(info.target)}</b>}</div>
    <div className={css.actions}>
      {button('R','Impulsion','guide',b.cool>0||b.energy<14)}
      {button('F','Lames','fast',b.cool>0)}
      {button('T',b.scan?'Traçage · '+Math.ceil(b.scan)+' s':'Détection','thermal',!!b.scan||b.energy<12)}
      {button('G',b.cloak?'Se révéler':'Voile','cloak',!b.cloak&&b.energy<=8)}
      {button('V','Vue','view')}
      {button('X',b.recall?'Annuler':'Retrait','back')}
    </div>
    <div className={css.prompt}>
      {info.here&&<>
        {info.here.why&&<span>{info.here.why}</span>}
        {button('E',info.here.name,'interact')}
      </>}
      {info.crew&&button('Espace',info.crew.stay?'Me suivre':'Attendre ici','jump')}
    </div>
    <p>ZQSD / WASD · Marcher　 Maj · Courir　 Souris ou flèches · Viser　 X · Rappel de secours</p>
    {pad}
  </div>;
}
