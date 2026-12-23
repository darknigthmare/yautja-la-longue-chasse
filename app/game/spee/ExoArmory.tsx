import {useEffect,useState} from 'react';
import tuning from './data/exoHuntTuning.json';
import {armProfile,kitOf,mains,wrists,type ArmProfile,type ArmSlot,type Loadout,type MainWeapon,type SwingStyle} from './exoArsenal';
import {casters,rangeds,type Launcher} from './exoLaunchers';
import {farSecond,mainSecond} from './exoSecond';
import {portraits} from './ExoArsenalPortraits';
import css from './ExoArmory.module.css';

export type ArmsBook={loadout:Loadout;warning:string;busy:string};
const styles:Record<SwingStyle,string>={thrust:'Lances',spin:'Glaives',sweep:'Lames et faucilles',chop:'Armes lourdes',lash:'Fouets et chaînes',stab:'Dagues',punch:'Poings'};
const order=Object.keys(styles) as SwingStyle[];
const metres=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:1})+' m';
const seconds=(p:ArmProfile)=>((p.startup+p.active+p.recovery)/tuning.clock.hz).toLocaleString('fr-FR',{maximumFractionDigits:2})+' s';
const traits=(m:MainWeapon)=>[m.thrown&&'Lancer '+m.thrown.damage+' à '+m.thrown.range+' m',m.cleave&&'Touche '+m.cleave+' corps',m.bleed&&'Saignement',m.drag&&'Ramène la proie',m.staggerTicks&&'Sonne',m.share&&'Tue en '+Math.ceil(1/m.share)+' coups'].filter(Boolean).join(' · ');

const shotGroups:[string,LauncherShots][]=[['Disques et étoiles',['disc','star']],['Arcs et lances-harpons',['arrow','spear']],['Filets et entraves',['net','bolas']],['Bombes et missiles',['grenade','missile']]];
type LauncherShots=readonly Launcher['shot'][];
const worn:Partial<Record<Launcher['mount'],string>>={twin:'Deux épaules',helmet:'Sur le casque',wrist:'Au gantelet',hand:'En main'};
const seconds1=(ticks:number)=>(ticks/tuning.clock.hz).toLocaleString('fr-FR',{maximumFractionDigits:1})+' s';
const talents=(w:Launcher)=>[worn[w.mount],w.volley&&'Rafale de '+w.volley[0],w.swell&&'Se charge · jusqu’à '+Math.round(w.damage*(1+w.swell.gain)),w.splash&&'Éclats à '+metres(w.splash[0]),w.blast&&'Souffle de '+metres(w.blast[0]),w.chain&&w.chain[0]>1&&'Jusqu’à '+w.chain[0]+' proies',w.cleave&&'Traverse '+w.cleave+' corps',w.bleed&&(w.shot==='beam'||w.tint==='#ff9a3c'||w.tint==='#ff8a3c'?'Brûle':'Saignement'),w.share&&'Ôte '+Math.round(w.share*100)+' % de la vie d’une bête intacte',w.hold&&'Retient '+seconds1(w.hold[0]),w.staggerTicks&&'Sonne',w.fetch&&'À reprendre au sol',w.stray&&'Plantée si elle manque',w.still&&'À l’arrêt'].filter(Boolean).join(' · ');

/** What the same weapon does with the other trigger. */
const second=(s?:{name:string;text:string})=>s&&<small data-second><b>Second usage · {s.name}</b> {s.text}</small>;
/** The rack of weapons. Every picture is the model that the hunt will show. */
export function ExoArmory({book,arm}:{book:ArmsBook;arm:(slot:ArmSlot,id:string)=>void}){
  const [pictures,setPictures]=useState<ReadonlyMap<string,string>>(()=>new Map());
  useEffect(()=>portraits([...mains.map(m=>'main/'+m.id),...wrists.map(w=>'wrist/'+w.id),...[...casters,...rangeds].map(w=>'shot/'+w.id)],setPictures),[]);
  const card=(slot:ArmSlot,id:string,name:string,text:string,p:ArmProfile,more='')=>{
    const worn=book.loadout[slot]===id,src=pictures.get(slot+'/'+id);
    return <li key={id}><button data-arm={id} data-worn={worn||undefined} aria-pressed={worn} disabled={!!book.busy&&!worn} onClick={()=>arm(slot,id)}>
      <span className={css.view} aria-hidden="true" style={src?{backgroundImage:'url('+src+'), var(--rack)'}:undefined}/>
      <strong>{name}{worn&&<em>Portée</em>}</strong><span className={css.text}>{text}</span>
      <span className={css.stats}><span><b>{p.damage}</b> dégâts</span><span><b>{metres(p.range)}</b> portée</span><span><b>{seconds(p)}</b> geste</span><span><b>{p.cost}</b> souffle</span></span>
      {more&&<small>{more}</small>}{second(slot==='main'?mainSecond(mains.find(m=>m.id===id)!):undefined)}</button></li>;
  };
  const gun=(slot:'caster'|'ranged',w:Launcher)=>{
    const on=book.loadout[slot]===w.id,src=pictures.get('shot/'+w.id),more=talents(w);
    return <li key={w.id}><button data-arm={w.id} data-worn={on||undefined} aria-pressed={on} disabled={!!book.busy&&!on} onClick={()=>arm(slot,w.id)}>
      <span className={css.view} aria-hidden="true" style={src?{backgroundImage:'url('+src+'), var(--rack)'}:undefined}/>
      <strong>{w.name}{on&&<em>Portée</em>}</strong><span className={css.text}>{w.text}</span>
      <span className={css.stats}><span><b>{w.damage}{w.volley?' × '+w.volley[0]:''}</b> dégâts</span><span><b>{metres(w.range)}</b> portée</span>
        {w.charge?<span><b>{w.charge}</b> charge</span>:w.cost?<span><b>{w.cost}</b> souffle</span>:null}{w.carry&&<span><b>{w.carry}</b> {w.chain?'arme':'coups'}</span>}</span>
      {more&&<small>{more}</small>}{second(farSecond(w))}</button></li>;
  };
  return <div className={css.armory} data-armory={pictures.size}>
    {(book.busy||book.warning)&&<p role="alert" className={css.warn}>{book.busy||book.warning}</p>}
    <section aria-label="Arme tenue"><h3>Arme tenue<span>{mains.length}</span></h3>
      {order.map(s=><div key={s} role="group" aria-label={styles[s]}><h4>{styles[s]}</h4><ul>{mains.filter(m=>m.style===s).map(m=>card('main',m.id,m.name,m.text,m,traits(m)))}</ul></div>)}</section>
    <section aria-label="Lames de poignet"><h3>Lames de poignet<span>{wrists.length}</span></h3>
      <ul>{wrists.map(w=>card('wrist',w.id,w.name,w.text,armProfile('blade',kitOf({...book.loadout,wrist:w.id})),'Coup lourd '+armProfile('heavy',kitOf({...book.loadout,wrist:w.id})).damage))}</ul></section>
    <section aria-label="Canons et plasma"><h3>Canons et plasma<span>{casters.length}</span></h3><ul>{casters.map(w=>gun('caster',w))}</ul></section>
    <section aria-label="Jet et tir"><h3>Jet et tir<span>{rangeds.length}</span></h3>
      {shotGroups.map(([name,shots])=><div key={name} role="group" aria-label={name}><h4>{name}</h4><ul>{rangeds.filter(w=>shots.includes(w.shot)).map(w=>gun('ranged',w))}</ul></div>)}</section>
  </div>;
}
