import {MaskSignal,maskAction} from './MaskSignal';
import type {CSSProperties} from 'react';
import type {HuntCommand} from './inputs';
import {protectionNote,type HuntReadout} from './exoHuntSession';
import {exoHuntBody} from './exoBestiary';
import {lensOf,visionName} from './exoVision';
import {LensColumn} from './ExoTechHud';
import css from './ExoHunt.module.css';
import {useState} from 'react';

type Props={visor?:import('./visor').MaskInfo;companion?:{text:string;action:string};hunt:HuntReadout;guard?:{name:string;guard:number}|null;act:(a:HuntCommand|'thermal')=>void;hold:(down:boolean)=>void;
  /** A trigger pressed or let go, by the key that it stands for. */
  pull?:(key:'KeyR'|'Digit6',down:boolean)=>void};
const percent=(n:number)=>Math.round(Math.min(1,Math.max(0,n))*100);
const modes:Record<string,string>={circle:'Vous encercle',tell:'Va charger',charge:'Charge',recover:'À découvert',flee:'En fuite',lost:'A perdu votre trace',held:'Immobilisée'};

function Meter({name,value,low}:{name:string;value:number;low:number}){
  if(value>=99.5)return null;
  return <div className={css.meter} data-low={value<=low||undefined}>
    <span>{name}</span>
    <i role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}
      style={{'--fill':value+'%'} as CSSProperties}/>
    <b>{Math.ceil(value)}</b>
  </div>;
}

/** The mask on a hunt. Nothing stays on screen that the moment does not need. */
export function ExoHuntHud({visor,companion,hunt:h,guard,act,hold,pull}:Props){
  const {sight:t,gadgets:g}=h,known=!!t?.known;
  // Under a finger, one key gives the three weapons their other use.
  const [other,setOther]=useState(false);
  const [gear,setGear]=useState(false);
  const button=(a:HuntCommand|'thermal',label:string,glyph:string,on=false,disabled=false)=>
    <button data-hunt-action={a} aria-label={label} aria-pressed={on||undefined} disabled={disabled}
      onClick={e=>{act(a);e.currentTarget.blur();}}><i aria-hidden="true">{glyph}</i>{a==='posture'&&label==='Rugissement'?'Rugir':a==='book'?'Carnet':label}</button>;
  const alt=(slot:'main'|'caster'|'ranged',glyph:string)=>button(('second:'+slot) as HuntCommand,h.seconds[slot],glyph);
  // Held, these two load. A keyboard on the button still fires at once.
  const trigger=(a:'plasma'|'launch',key:'KeyR'|'Digit6',label:string,glyph:string,disabled:boolean)=>
    <button data-hunt-action={a} aria-label={label} disabled={disabled}
      onPointerDown={pull&&(e=>{e.currentTarget.setPointerCapture(e.pointerId);pull(key,true);})} onPointerUp={()=>pull?.(key,false)} onPointerCancel={()=>pull?.(key,false)} onLostPointerCapture={()=>pull?.(key,false)}
      onClick={e=>{if(!pull||!e.detail)act(a);e.currentTarget.blur();}}><i aria-hidden="true">{glyph}</i>{label}</button>;
  const upwind=t&&Math.cos(h.wind)>.45;
  return <div className={css.hud} data-hunt-health={Math.round(h.health)} data-hunt-honor={h.honor} data-hunt-kits={h.kits}
    data-hunt-veil={h.cloaked} data-hunt-bare={h.presence.bare||undefined} data-hunt-posture={h.presence.held||undefined} data-hunt-thermal={h.thermal} data-hunt-vision={h.vision} data-hunt-threats={h.threats.length}
    data-hunt-gesture={h.gesture} data-hunt-hand={h.hands.slot??undefined} data-hunt-idle={h.hands.idle??undefined} data-hunt-care={h.hands.care??undefined} data-hunt-arm={h.arm} data-hunt-left={h.ranged.left} data-hunt-shafts={h.shaft?.count} data-hunt-swell={h.swell?h.swell.toFixed(2):undefined} data-hunt-riposte={h.riposte||undefined} data-hunt-spear={h.spear?h.spear.distance.toFixed(1):undefined} data-hunt-decoy={h.decoy.left?h.decoy.left.toFixed(2):undefined} data-hunt-drawn={t?.drawn||undefined}
    data-hunt-traps={g?.traps} data-hunt-sensors={g?.sensors} data-hunt-marks={g?.count||undefined} data-hunt-held={g?.holding?true:undefined}
    data-hunt-target={t?.card.niche} data-hunt-rival={h.rival?.name} data-hunt-known={known||undefined} data-hunt-mode={t?.mode??undefined}
    data-hunt-distance={t?.distance.toFixed(1)} data-hunt-trophy={h.trophy?percent(h.trophy.progress):undefined}>
    <div key={h.vision} className={css.lens} data-vision={h.vision} aria-hidden="true">{h.vision!=='bare'&&<LensColumn seed={h.vision.length}/>}</div>
    {h.health<=35&&<div className={css.edge} data-threat={h.threats.length>0||undefined} aria-hidden="true"/>}
    {h.threats.map(a=><div key={a.id} className={css.threat} data-mode={a.mode} data-bearing={a.bearing.toFixed(3)} data-range={a.distance.toFixed(1)} aria-hidden="true"
      style={{transform:'rotate('+a.bearing+'rad)'}}><i/></div>)}
    <div className={css.vitals} aria-label="État du chasseur">
      <MaskSignal info={visor}/>
      <Meter name="Vie" value={h.health} low={35}/>
      <Meter name="Souffle" value={h.stamina} low={26}/>
      <Meter name="Charge" value={h.charge} low={h.load}/>
      {guard&&<Meter name={guard.name} value={guard.guard} low={25}/>}
      {(h.health<99.5||h.healing>0||h.wounds.length>0)&&<div className={css.kits} data-hunt-treatment={h.treatment??undefined}>{h.healing>0?h.treatment+' · '+percent(h.healing)+' %':
        h.kits?<><kbd>H</kbd>Soins {h.kits}</>:'Plus aucun soin'}</div>}
      {h.wounds.length>0&&<div className={css.modes} data-hunt-wounds={h.wounds.map(w=>w.slot).join(' ')}>{h.wounds.map(w=><span key={w.slot} data-grave={w.severity>1||undefined}>{w.name}</span>)}</div>}
      {(h.cloaked||h.vision!=='bare'||h.presence.bare)&&<div className={css.modes}>{h.presence.bare&&<span>Visage nu</span>}{h.cloaked&&<span>Voile actif</span>}{h.vision!=='bare'&&<span>Vision · {visionName(h.vision)}</span>}</div>}
    </div>
    {t&&<div className={css.card} data-known={known} aria-live="off">
      <div><strong>{h.rival?h.rival.name:known?t.card.name:'Espèce inconnue'}</strong><span>{Math.round(t.distance)} m</span></div>
      {t.hp<1&&<i className={css.wound} style={{'--fill':percent(t.hp)+'%'} as CSSProperties}/>}
      {h.rival&&<small className={css.rival}>{h.rival.wounds} cicatrice{h.rival.wounds>1?'s':''} de votre main{h.rival.words.map(w=><b key={w}>{w}</b>)}</small>}
      {known?<>
        <small data-worthy={t.protection==='worthy'}>{protectionNote[t.protection]}{t.mode&&t.mode!=='lost'?' · '+modes[t.mode]:t.drawn?' · Attirée par le leurre':t.mode?' · '+modes[t.mode]:' · '+t.card.temperament}</small>
        <small>{t.card.weakSpot}</small>
        {h.contrast!==undefined&&<small data-hunt-contrast={h.contrast.toFixed(2)}>{t.card.thermalDeltaK<0?'Plus froide que le sol':'Plus chaude que le sol'}{h.contrast<.45?' · contraste faible':''}</small>}
      </>:<>{h.vision==='living'&&<small data-hunt-living={t.mode??'calm'} data-worthy={t.protection==='worthy'}>{t.mode?modes[t.mode]:'Calme'} · {protectionNote[t.protection]}</small>}<small><kbd>X</kbd>Analyser</small></>}
      {!t.mode&&t.distance>8&&<small className={css.wind} data-bad={upwind||undefined}>
        <b style={{transform:'rotate('+h.wind+'rad)'}} aria-hidden="true">↑</b>{upwind?'Le vent porte votre odeur vers elle':'Vent favorable'}</small>}
    </div>}
    <div className={css.centre}>
      {(companion||known&&t&&t.distance<=26&&!h.rival&&['helpless','worthy'].includes(t.protection))&&!h.trophy&&
        <button data-hunt-action="capture" data-bay-action="" className={css.catch} onClick={e=>{act('capture');e.currentTarget.blur();}}>
          <kbd>Maj X</kbd>{companion?companion.text+' · '+companion.action:t?.mode==='held'?'Sécuriser':'Vivier'}
        </button>}
      {h.notice&&<strong role="status" data-tone={h.notice.tone}>{h.notice.text}</strong>}
      {h.warning&&<strong role="alert" data-tone="warn">{h.warning}</strong>}
      {h.trophy&&<button className={css.take} data-hunt-take aria-label="Maintenir pour prélever le trophée"
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);hold(true);}}
        onPointerUp={()=>hold(false)} onPointerCancel={()=>hold(false)} onLostPointerCapture={()=>hold(false)}
        style={{'--fill':percent(h.trophy.progress)+'%'} as CSSProperties}>
        <kbd>E</kbd>{h.trophy.progress?'Prélèvement…':'Maintenir · Prélever le trophée'}</button>}
      {h.finish&&<small className={css.spear} data-hot data-hunt-finish>À bout de forces · <kbd>F</kbd>Achever</small>}
      {h.spear&&!h.trophy&&<small className={css.spear}>{h.weapon.name} · {Math.round(h.spear.distance)} m · <kbd>Maj 2</kbd>Rappeler <b aria-hidden="true" style={{transform:'rotate('+h.spear.turn+'rad)'}}>↑</b></small>}
      {h.swell>0&&<i className={css.swell} role="meter" aria-label="Charge du tir" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(h.swell)} data-full={h.swell>=1||undefined} style={{'--fill':percent(h.swell)+'%'} as CSSProperties}/>}
      {h.shaft&&!h.trophy&&!h.spear&&<small className={css.spear}>À reprendre{h.shaft.count>1?' · '+h.shaft.count:''} · {Math.round(h.shaft.distance)} m {h.seconds.ranged==='Rappel'&&<><kbd>Maj 6</kbd>Rappeler </>}<b aria-hidden="true" style={{transform:'rotate('+h.shaft.turn+'rad)'}}>↑</b></small>}
      {g?.near&&!h.trophy&&<small className={css.spear}><kbd>{g.near==='trap'?4:5}</kbd>{g.near==='trap'?'Reprendre le piège':'Reprendre le capteur'}</small>}
      {g?.holding&&!h.trophy&&<small className={css.spear} data-hot>Piège refermé · {Math.round(g.holding.distance)} m <b aria-hidden="true" style={{transform:'rotate('+g.holding.turn+'rad)'}}>↑</b></small>}
      {g?.mark&&!h.trophy&&<small className={css.spear} data-hot={g.mark.hunter||undefined}>{g.mark.by} · {g.mark.name} · {Math.round(g.mark.distance)} m{g.count>1?' · +'+(g.count-1):''} <b aria-hidden="true" style={{transform:'rotate('+g.mark.turn+'rad)'}}>↑</b></small>}
      {!h.trophy&&h.left>0&&!h.threats.length&&<small>Un corps vous attend · Repère vert</small>}
    </div>
    <div className={css.other}>
      <button data-hunt-other aria-label="Second usage des armes" aria-pressed={other}
        onClick={e=>{setOther(!other);setGear(false);e.currentTarget.blur();}}><i aria-hidden="true">⇄</i>{other?'Premier':'Second'}</button>
      <button data-hunt-gear aria-label="Équipement de chasse" aria-pressed={gear}
        onClick={e=>{setGear(!gear);e.currentTarget.blur();}}><i aria-hidden="true">{gear?'⫽':'▤'}</i>{gear?'Armes':'Outils'}</button>
    </div>
    <div className={css.touch} data-gear={gear}>
      <div className={css.weapons}>
      {button('blade','Lames','⫽')}{other?alt('caster','◉'):trigger('plasma','KeyR','Plasma','◉',h.charge<h.load||h.caster.left===0)}
      {other?button('hands',h.hands.kept?'Ranger':'En main','✋',!!h.hands.kept):button('heavy','Lourd','⚒')}{other?alt('main','⟋'):button('lance',h.weapon.short,'⟋',false,!!h.spear)}{other?alt('ranged','✧'):trigger('launch','Digit6',h.ranged.carry>1?h.ranged.short+' '+h.ranged.left:h.ranged.short,'✧',!h.ranged.left)}{other&&visor?.id&&visor.location!=='ground'?button('face:drop','Déposer','⇣',false,!!visor.operation):button('parry','Parade','⛨',h.gesture==='guard')}
      {other?button('face',visor?.id?maskAction(visor):'Visage','☗',h.presence.bare,!!visor&&(!visor.id||!!visor.operation)):button('dodge','Esquive','⤺')}{other?button('posture',h.presence.name,'♜',h.presence.held):button('scan','Analyse','⌖')}{other&&button('posture:next','Autre geste','↻')}
      </div>
      <div className={css.gear}>
      {button('veil','Voile','◌',h.veil)}{button('thermal',lensOf(h.vision)?.label??'Vision','◐',h.vision!=='bare')}
      {button('decoy','Leurre','⌁',h.decoy.left>0,!h.decoy.ready)}
      {button('trap','Piège '+(g?.traps??0),'⛒',g?.near==='trap',!g||!g.traps&&g.near!=='trap')}{button('sensor','Capteur '+(g?.sensors??0),'⍟',g?.near==='sensor',!g||!g.sensors&&g.near!=='sensor')}
      {button('gauntlet','Bracelet','▤',false,h.tech?.lost)}{button('heal','Soin','✚',h.healing>0,!h.kits||h.health>=100&&!h.wounds.length)}{button('book','Trophées','◈')}
      </div>
    </div>
    <div className={css.keys}><span><kbd>F</kbd>Lames</span><span><kbd>1</kbd>Lourd</span>{!h.spear&&<span><kbd>2</kbd>{h.weapon.short}</span>}<span><kbd>3</kbd>Parade</span><span><kbd>Maj</kbd>+ 2, 6, R · Second usage</span><span><kbd>O</kbd>{h.hands.kept?'Ranger':'En main'}</span><span><kbd>R</kbd>Plasma</span>{h.ranged.left>0&&<span><kbd>6</kbd>{h.ranged.short}{h.ranged.carry>1?' '+h.ranged.left:''}</span>}<span><kbd>Espace</kbd>Esquive</span><span><kbd>N</kbd>Bond</span>
      <span><kbd>X</kbd>Analyse</span><span><kbd>C</kbd>Voile</span><span><kbd>T</kbd>Vision</span>{visor?.id&&<span><kbd>M</kbd>{maskAction(visor)}{visor.location!=='ground'&&' · Maj + M Déposer'}</span>}<span><kbd>9</kbd>{h.presence.name}</span><span><kbd>0</kbd>Autre geste</span>{h.decoy.ready&&<span><kbd>J</kbd>Leurre</span>}{!!g?.traps&&<span><kbd>4</kbd>Piège</span>}{!!g?.sensors&&<span><kbd>5</kbd>Capteur</span>}{!h.tech?.lost&&<span><kbd>7</kbd>Bracelet</span>}<span><kbd>L</kbd>Trophées</span></div>
  </div>;
}
export const worldName=(w:{system:string;body:string})=>exoHuntBody(w)?.name??w.body;
