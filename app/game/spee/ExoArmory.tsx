import {useEffect,useState} from 'react';
import tuning from './data/exoHuntTuning.json';
import {armProfile,kitOf,mains,wrists,type ArmProfile,type Loadout,type MainWeapon,type SwingStyle} from './exoArsenal';
import {portraits} from './ExoArsenalPortraits';
import css from './ExoArmory.module.css';

export type ArmsBook={loadout:Loadout;warning:string;busy:string};
type Slot='main'|'wrist';
const styles:Record<SwingStyle,string>={thrust:'Lances',spin:'Glaives',sweep:'Lames et faucilles',chop:'Armes lourdes',lash:'Fouets et chaînes',stab:'Dagues',punch:'Poings'};
const order=Object.keys(styles) as SwingStyle[];
const metres=(n:number)=>n.toLocaleString('fr-FR',{maximumFractionDigits:1})+' m';
const seconds=(p:ArmProfile)=>((p.startup+p.active+p.recovery)/tuning.clock.hz).toLocaleString('fr-FR',{maximumFractionDigits:2})+' s';
const traits=(m:MainWeapon)=>[m.thrown&&'Lancer '+m.thrown.damage+' à '+m.thrown.range+' m',m.cleave&&'Touche '+m.cleave+' corps',m.bleed&&'Saignement',m.drag&&'Ramène la proie',m.staggerTicks&&'Sonne',m.share&&'Tue en '+Math.ceil(1/m.share)+' coups'].filter(Boolean).join(' · ');

/** The rack of weapons. Every picture is the model that the hunt will show. */
export function ExoArmory({book,arm}:{book:ArmsBook;arm:(slot:Slot,id:string)=>void}){
  const [pictures,setPictures]=useState<ReadonlyMap<string,string>>(()=>new Map());
  useEffect(()=>portraits([...mains.map(m=>'main/'+m.id),...wrists.map(w=>'wrist/'+w.id)],setPictures),[]);
  const card=(slot:Slot,id:string,name:string,text:string,p:ArmProfile,more='')=>{
    const worn=book.loadout[slot]===id,src=pictures.get(slot+'/'+id);
    return <li key={id}><button data-arm={id} data-worn={worn||undefined} aria-pressed={worn} disabled={!!book.busy&&!worn} onClick={()=>arm(slot,id)}>
      <span className={css.view} aria-hidden="true" style={src?{backgroundImage:'url('+src+'), var(--rack)'}:undefined}/>
      <strong>{name}{worn&&<em>Portée</em>}</strong><span className={css.text}>{text}</span>
      <span className={css.stats}><span><b>{p.damage}</b> dégâts</span><span><b>{metres(p.range)}</b> portée</span><span><b>{seconds(p)}</b> geste</span><span><b>{p.cost}</b> souffle</span></span>
      {more&&<small>{more}</small>}</button></li>;
  };
  return <div className={css.armory} data-armory={pictures.size}>
    {(book.busy||book.warning)&&<p role="alert" className={css.warn}>{book.busy||book.warning}</p>}
    <section aria-label="Arme tenue"><h3>Arme tenue<span>{mains.length}</span></h3>
      {order.map(s=><div key={s} role="group" aria-label={styles[s]}><h4>{styles[s]}</h4><ul>{mains.filter(m=>m.style===s).map(m=>card('main',m.id,m.name,m.text,m,traits(m)))}</ul></div>)}</section>
    <section aria-label="Lames de poignet"><h3>Lames de poignet<span>{wrists.length}</span></h3>
      <ul>{wrists.map(w=>card('wrist',w.id,w.name,w.text,armProfile('blade',kitOf({...book.loadout,wrist:w.id})),'Coup lourd '+armProfile('heavy',kitOf({...book.loadout,wrist:w.id})).damage))}</ul></section>
  </div>;
}
