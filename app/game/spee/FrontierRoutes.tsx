import {useRef,useState} from 'react';
import {EXAMPLE_ADDRESS,LIGHT_YEAR,frontierAddress,frontierId,isFrontier,nextAddress} from './frontier';
import {norm,starSystem,sub} from './starCatalog';
import type {StarFlight} from './starflight';
import type {StarCharts} from './galaxyRoutes';
import css from './FrontierRoutes.module.css';

type Props={selected:string;onSelect:(id:string)=>void;flight?:StarFlight;charts?:StarCharts};

export function FrontierRoutes({selected,onSelect,flight,charts}:Props){
  const field=useRef<HTMLInputElement>(null);
  const [address,setAddress]=useState(frontierAddress(selected)??frontierAddress(flight?.systemId??'')??EXAMPLE_ADDRESS);
  const [notice,setNotice]=useState('');
  const parsed=frontierId(address);
  const from=flight&&starSystem(flight.systemId)?.centreM,to=starSystem(selected)?.centreM;
  const distance=from&&to?norm(sub(from,to))/LIGHT_YEAR:null;
  const contract=charts?.contract?.system;
  const recent=(charts?.recent??[]).filter(key=>key!==contract);
  function open(id:string|null){
    if(!id){setNotice('Saisir 12 caractères de 0 à 9 ou de A à F.');field.current?.focus();return;}
    setAddress(frontierAddress(id)!);
    setNotice('');
    onSelect(id);
    field.current?.blur();
  }
  async function copy(){
    const normalized=frontierAddress(address);
    if(!normalized)return;
    try{
      await navigator.clipboard.writeText(normalized);
      setNotice('Adresse copiée');
    }catch{
      field.current?.select();
      setNotice('Adresse sélectionnée. Utilisez la commande Copier.');
    }
  }
  const route=(id:string)=>(
    <button type="button" className={css.route} key={id} onClick={()=>open(id)}
      data-frontier-route={id} aria-pressed={id===selected}>
      {frontierAddress(id)}{id===flight?.systemId?' · Ici':''}
    </button>
  );
  return <section className={css.frontier} aria-label="Exploration procédurale">
    <label className={css.field}>
      Adresse stellaire
      <input ref={field} data-frontier-address="" placeholder={EXAMPLE_ADDRESS} value={address} maxLength={32}
        autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!parsed&&!!notice}
        onChange={event=>{setAddress(event.target.value);setNotice('');}}
        onKeyDown={event=>{
          if(event.key==='Enter'){event.preventDefault();open(parsed);}
          if(event.key==='Escape')event.currentTarget.blur();
          if(event.key!=='Escape')event.stopPropagation();
        }}/>
    </label>
    <div className={css.tools}>
      <button type="button" data-frontier-open="" onClick={()=>open(parsed)}>Ouvrir</button>
      <button type="button" data-frontier-copy="" disabled={!parsed} onClick={copy}>Copier</button>
      <button type="button" data-frontier-next="" onClick={()=>open(frontierId(nextAddress(address)))}>Explorer</button>
    </div>
    <div role="status" className={css.status}>
      {notice||(distance===0?'Système actuel':distance?distance.toLocaleString('fr-FR',{maximumFractionDigits:2})+' années-lumière':'')}
    </div>
    {contract&&isFrontier(contract)&&<div className={css.job}>Commande en cours{route(contract)}</div>}
    {recent.length>0&&<details>
      <summary>Dernières adresses · {recent.length}</summary>
      {recent.map(route)}
    </details>}
  </section>;
}
