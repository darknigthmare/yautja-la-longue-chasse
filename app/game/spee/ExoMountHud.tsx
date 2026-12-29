import {useEffect,useState,type CSSProperties,type ReactNode} from 'react';
import type {MountReadout,StableEntry} from './exoMountSession';
import {mountTuning,type StableAction} from './exoMounts';
import css from './ExoHunt.module.css';
import camp from './ExoCamp.module.css';

const percent=(n:number)=>Math.round(Math.min(1,Math.max(0,n))*100),fill=(n:number)=>({'--fill':percent(n)+'%'}) as CSSProperties;
const gaits={stand:'À l’arrêt',walk:'Au pas',trot:'Au trot',gallop:'Au galop'} as const;
/** Une ligne de cap, tant que rien ne presse. */
export function MountBearing({mount:m}:{mount:MountReadout}){
  const {own,wild}=m;
  if(own?.here&&!own.aboard&&!m.ride)return own.distance<7?null:<div className={camp.bearings} style={{marginTop:-38}}><div data-mount-range={Math.round(own.distance)}><span>{own.name}{own.down?' · À terre':own.order==='wait'?' · Attend':''} · {Math.round(own.distance)} m</span><b aria-hidden="true" style={{transform:'rotate('+own.turn+'rad)'}}>↑</b></div></div>;
  return wild&&!wild.near?<div className={camp.bearings} style={{marginTop:-38}}><div data-steed-range={Math.round(wild.distance)}><span>Destrier sauvage · {Math.round(wild.distance/10)*10} m</span><b aria-hidden="true" style={{transform:'rotate('+wild.turn+'rad)'}}>↑</b></div></div>:null;
}
/** A gesture held down. Its panel may vanish under the finger: leaving always lets go. */
function Grasp({name,says,hold,children}:{name:string;says:string;hold:(down:boolean)=>void;children:ReactNode}){
  const [release]=useState(()=>()=>hold(false));
  useEffect(()=>release,[release]);
  return <button className={css.take} data-grasp={name} aria-label={says} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);hold(true);}} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} style={fill(0)}><kbd>E</kbd>{children}</button>;
}
const moods:Record<string,string>={graze:'Il ne vous a pas senti',watch:'Il vous écoute',bolt:'Il fuit'};
const reasons:Record<string,string>={run:'Trop vite · Marchez',noise:'Le bruit l’a chassé',veil:'Il sent le voile · Dévoilez-vous',thrown:'Laissez-le se calmer'};
export function MountPanel({mount:m,hold,quiet}:{mount:MountReadout;hold:(down:boolean)=>void;quiet:boolean}){
  const {buck,ride,wild,own}=m;
  if(buck){
    const way=buck.kick==='left'?'Penchez à droite':buck.kick==='right'?'Penchez à gauche':buck.kick==='rear'?'Penchez en avant':'Il reprend son souffle';
    return <div className={css.centre+' '+css.ride} data-buck={buck.kick??'rest'} data-buck-pull={buck.pull||undefined} data-buck-grip={buck.grip.toFixed(1)} data-buck-calm={buck.calm.toFixed(2)}>
      <strong data-tone={buck.kick?'warn':undefined}>{buck.kick&&<b aria-hidden="true" style={{display:'inline-block',marginRight:9,transform:'rotate('+(buck.kick==='left'?90:buck.kick==='right'?-90:0)+'deg)'}}>↑</b>}{way}</strong>
      <div className={css.meter} data-low={buck.grip<30||undefined} style={{width:230}}><span>Prise</span><i role="meter" aria-label="Prise" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(buck.grip)} style={fill(buck.grip/100)}/><b>{Math.round(buck.grip)}</b></div>
      <div className={css.meter} style={{width:230}}><span>Calme</span><i role="meter" aria-label="Calme de la bête" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(buck.calm)} style={fill(buck.calm)}/><b>{percent(buck.calm)}</b></div>
      <Grasp name="clench" says="Maintenir pour serrer la prise" hold={hold}>Maintenir · Serrer</Grasp></div>;
  }
  if(ride)return <div className={css.saddle} data-riding={ride.gait} data-riding-pace={ride.pace.toFixed(1)} data-riding-breath={Math.round(ride.breath)}>
    <div><strong>{ride.name}</strong><span>{Math.round(ride.pace*3.6)} km/h</span></div>
    <div className={css.meter} data-low={ride.winded||undefined}><span>Souffle</span><i role="meter" aria-label="Souffle de la monture" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ride.breath)} style={fill(ride.breath/100)}/></div>
    <div className={css.meter} data-low={ride.health<.3||undefined}><span>Santé</span><i role="meter" aria-label="Santé de la monture" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(ride.health)} style={fill(ride.health)}/></div>
    <small>{ride.winded?'Essoufflée · Relâchez Maj':gaits[ride.gait]+' · L · Montures'}</small></div>;
  if(!quiet)return null;
  if(wild?.near)return <div className={css.card} data-known data-steed={wild.mood} data-steed-trust={wild.trust.toFixed(2)} data-steed-distance={wild.distance.toFixed(1)}>
    <div><strong>Destrier sauvage</strong><span>{Math.round(wild.distance)} m</span></div>
    <small>Confiance</small><i className={css.wound} style={fill(wild.trust)}/>
    <small data-worthy={wild.ready||undefined}>{reasons[wild.reason??'']??moods[wild.mood]??''}</small>
    <small className={css.extra}>{wild.ready?'Approchez jusqu’à toucher son flanc':wild.reach?'Immobile, main tendue':'Avancez au pas, lames rentrées'}</small>
    {wild.reach&&!wild.ready&&<Grasp name="offer" says="Maintenir pour tendre la main" hold={hold}>Maintenir · Tendre la main</Grasp>}</div>;
  return own?.here&&own.distance<6&&!own.aboard?<div className={css.card} data-known data-mount-near={own.order}>
    <div><strong>{own.name}</strong><span>{own.word}</span></div><i className={css.wound} style={fill(own.health)}/>
    <small>{own.down?<><kbd>H</kbd> Soigner la blessée</>:<><kbd>U</kbd> {own.order==='wait'?'Rappeler':'Faire attendre'}</>}</small></div>:null;
}
/** L'écurie : chaque bête gagnée, son lien, l'endroit où elle attend. */
export function StableBook({book,answer}:{book:{list:StableEntry[];warning:string;free:boolean};answer?:(a:StableAction)=>void}){
  const {list,warning,free}=book;
  return <>{warning&&<p className={css.empty}>{warning}</p>}
    {!list.length?<p className={css.empty}>Écurie vide. Sur certains mondes vivent des destriers : approchez au pas, sans voile, tendez la main avec E, puis montez et tenez bon. Une bête prise au piège peut aussi être montée.</p>:
      <p className={css.tally}>Montures {list.length} / {mountTuning.clock.stableMax}</p>}
    <ul className={css.species}>{list.map(m=><li key={m.id} data-seen={true} data-book-mount={m.id} data-active={m.active||undefined}><Mark steed={m.steed}/><div><strong>{m.name}</strong><small>{m.kind} · Née sur {m.born}</small>
      <dl><dt>Lien</dt><dd>{m.word} · {Math.round(m.bond)} %</dd><dt>Santé</dt><dd>{m.down?'À terre':percent(m.health)+' %'}</dd><dt>Galop</dt><dd>{Math.round(m.gallop*3.6)} km/h</dd><dt>Parcouru</dt><dd>{m.ridden<1000?Math.round(m.ridden)+' m':(m.ridden/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' km'}</dd><dt>Où</dt><dd>{m.place}</dd></dl>
      {answer&&<p><button type="button" disabled={m.active||!free} data-mount-ride onClick={()=>answer({type:'ride',id:m.id})}>{m.active?'Vous accompagne':'Prendre avec vous'}</button> <button type="button" disabled={!free} data-mount-free onClick={()=>answer({type:'free',id:m.id})}>Rendre à sa terre</button></p>}</div></li>)}</ul></>;
}
const Mark=({steed}:{steed:boolean})=><svg viewBox="0 0 64 66" aria-hidden="true" className={css.skull}>{steed?<><path d="M6 20C10 8 30 4 48 10c9 3 12 10 9 16-6-3-12-4-18-3L10 25z"/><path d="M12 27l27-2c2 12 4 24 14 36H25c4-10 4-20 2-28l-15-1z"/><path className={css.seam} d="M10 20h5v5M17 19h5v5M24 18h5v5M34 32c1 9 3 17 8 26"/></>:
  <><path d="M8 34c6-14 40-16 50-4-4 6-8 8-14 8l-4 20h-6l1-18H25l-2 18h-6l-1-20c-4 0-7-1-8-4z"/><path d="M24 25c2-8 14-8 17 0z"/></>}</svg>;
