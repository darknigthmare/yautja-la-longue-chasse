'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {countryName,createWorldFinder,nameQuery,placeCredit,type Locality} from './earthPlaces';
import type {LatLon} from './planetGeodesy';
import css from './TownSearch.module.css';

type Result={query:string;values:Locality[];error?:boolean};
const heading=(place:Locality)=>place.name+' · '+countryName(place.country);

export function TownSearch({point,onPick}:{point?:LatLon|null;onPick:(p:Locality)=>void}){
  const input=useRef<HTMLInputElement>(null);
  const [finder]=useState(createWorldFinder);
  const list=useId();
  const [value,setValue]=useState('');
  const [selected,select]=useState<Locality>();
  const [response,setResponse]=useState<Result>();
  const [active,focus]=useState(0);
  const query=nameQuery(value)?value:'';
  const reply=response?.query===query?response:undefined;
  const options=reply?.values??[];
  const marker=point&&selected&&Math.abs(selected.lat-point.lat)<.000001&&Math.abs(selected.lon-point.lon)<.000001?selected:null;
  useEffect(()=>{
    if(!query)return;
    const c=new AbortController();
    const timer=setTimeout(async()=>{
      try{
        const values=await finder.find(query,c.signal);
        if(!c.signal.aborted)setResponse({query,values});
      }catch{if(!c.signal.aborted)setResponse({query,values:[],error:true});}
    },115);
    return ()=>{clearTimeout(timer);c.abort();};
  },[query,finder]);
  function edit(text:string){
    setValue(text);focus(0);
  }
  function choose(p:Locality){
    input.current?.blur();select(p);edit('');onPick(p);
  }
  return <div className={css.lookup} data-locality={marker?.id} onKeyDown={e=>{
    if(e.nativeEvent.isComposing)return;
    if(e.key==='Escape'&&value){edit('');e.preventDefault();e.stopPropagation();}
    if(e.key==='Enter'){
      e.preventDefault();e.stopPropagation();
      if(options[active])choose(options[active]);
    }
    if(options.length&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
      e.preventDefault();e.stopPropagation();
      const n=(active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
      focus(n);document.getElementById(list+'-'+n)?.scrollIntoView({block:'nearest'});
    }
  }}>
    <div className={css.field}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="10" cy="10" r="6.8"/><path d="M15 15l6 6"/>
      </svg>
      <span id={list+'-help'} hidden>Villes, quartiers, sommets, lacs, îles et autres lieux. Ajoute une virgule puis la région ou le pays pour filtrer.</span>
      <input ref={input} type="search" autoComplete="off" spellCheck={false} aria-label="Rechercher une ville sur Terre" aria-describedby={list+'-help'}
        role="combobox" aria-expanded={!!options.length} aria-controls={options.length?list:undefined}
        aria-activedescendant={options[active]?list+'-'+active:undefined} aria-autocomplete="list"
        placeholder={marker?heading(marker):'Ville, sommet, lac…'} value={value}
        onChange={e=>edit(e.target.value)}/>
    </div>
    {!!value&&<div className={css.results}>
      <span className={css.line} role="status">{!query?'Deux lettres minimum':!reply?'Lecture du répertoire…':
        reply.error?'Répertoire indisponible':!options.length?'Aucun résultat · essaie le nom local':'Lieu, région ou pays · '+options.length+' résultat'+(options.length===1?'':'s')}</span>
      {options.length>0&&<div className={css.list} role="listbox" id={list} aria-label="Localités">
        {options.map((p,i)=><button type="button" id={list+'-'+i} key={p.id} tabIndex={-1}
          role="option" aria-selected={active===i} data-town={p.id} data-nature={p.feature?.type} onClick={()=>choose(p)}>
          <span>
            <strong>{p.name}{p.native&&<bdi> · {p.native}</bdi>}</strong>
            <span>{[p.feature?.type,p.region,countryName(p.country)].filter(Boolean).join(' · ')}</span>
          </span>
          <span className={css.iso}>{p.country}</span>
        </button>)}
      </div>}
      <span className={css.line} title={placeCredit}>Repère indicatif · GeoNames · CC BY 4.0</span>
    </div>}
  </div>;
}
