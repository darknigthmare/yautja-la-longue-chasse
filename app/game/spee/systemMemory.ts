import {towTime} from './wreckOrbit';
import {digDepth} from './digSites';
import type {SpaceLog} from './space';
import {resumeHabitats,validBiosphere,type Biosphere} from './biosphere';
import {starSystem} from './starCatalog';
import type {ExoGallery} from './exoTerrain';

type WorldEdits=Pick<SpaceLog,'exoDigs'|'exoGalleries'|'biosphere'|'cityMemory'|'derelicts'>;
// One immutable page per inactive star system. No terrain buffers, render
// objects, campaign inventory or live quest handles belong in these pages.
export type SystemPage={system:string;generator:string;version:1;data:string};
export const SHELF_BYTES=6*1024*1024;
export const SHELF_COUNT=192;
const utf8=new TextEncoder();
const fields=['derelicts','cityMemory','exoDigs','exoGalleries','biosphere'];
const generator=(id:string)=>starSystem(id)?.generator??'atlas-1';
const habitatKeys=['regions','archive','soils','history'] as const;
export function systems(data:WorldEdits){
  const ids=new Set<string>();
  for(const w of data.derelicts??[])ids.add(w.system);
  for(const c of data.cityMemory??[])ids.add(c.system);
  for(const d of data.exoDigs??[])ids.add(d.system);
  for(const g of data.exoGalleries??[])ids.add(g.system);
  for(const k of habitatKeys)for(const h of data.biosphere?.[k]??[])ids.add(h.system);
  return ids;
}
function works(data:WorldEdits,system:string){
  const rows=data.exoGalleries??[];
  const index=new Map<number,number>();
  rows.forEach((g,i)=>{if(g.system===system)index.set(i,index.size);});
  // Old saves could interleave systems. Both links and crosscuts are
  // positional references and must move together with the filtered list.
  const galleries:ExoGallery[]=[];
  for(const i of index.keys()){
    const g={...rows[i]};
    if(g.link!==undefined)g.link=index.get(g.link)??-1;
    if(g.ties)g.ties=g.ties.map(([rib,peer,end])=>[rib,index.get(peer)??-1,end]);
    galleries.push(g);
  }
  const digs=data.exoDigs?.filter(d=>d.system===system);
  return {...digs?.length&&{exoDigs:digs},...galleries.length&&{exoGalleries:galleries}};
}

function select(data:WorldEdits,system:string):WorldEdits{
  const life=data.biosphere;
  const page:WorldEdits=works(data,system);
  const hulls=data.derelicts?.filter(w=>w.system===system);
  if(hulls?.length)page.derelicts=hulls;
  const cities=data.cityMemory?.filter(c=>c.system===system);
  if(cities?.length)page.cityMemory=cities;
  if(life){
    const same=(h:{system:string})=>h.system===system;
    const bio:Biosphere={regions:life.regions.filter(same),clock:life.clock??0,fraction:life.fraction};
    if(life.archive?.some(same))bio.archive=life.archive.filter(same);
    if(life.soils?.some(same))bio.soils=life.soils.filter(same);
    if(life.history?.some(same))bio.history=life.history.filter(same);
    page.biosphere=bio;
  }
  return page;
}
export function archiveSize(pages:SystemPage[]){
  return utf8.encode(JSON.stringify(pages)).length;
}
type Validate=(page:WorldEdits)=>boolean;
// Immutable strings let an unchanged page survive multiple autosaves
// without revalidating and regenerating all the star systems each time.
const checked=new Map<string,{system:string;clock:number;generator:string}>();
let cached=0;
export function validPage(p:SystemPage,clock:number,validate:Validate){
  if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length!==4||p.version!==1||
    typeof p.system!=='string'||typeof p.data!=='string'||typeof p.generator!=='string')return false;
  const hit=checked.get(p.data);
  if(hit)return hit.system===p.system&&hit.generator===p.generator&&hit.clock<=clock;
  if(!starSystem(p.system)||p.generator!==generator(p.system))return false;
  const d=JSON.parse(p.data) as WorldEdits;
  if(!d||typeof d!=='object'||Array.isArray(d)||!Object.keys(d).every(k=>fields.includes(k))||
    JSON.stringify(d)!==p.data||!validate(d)||d.biosphere!==undefined&&!validBiosphere(d.biosphere))return false;
  const ids=systems(d),tick=d.biosphere?.clock??0;
  if(ids.size!==1||!ids.has(p.system)||tick>clock)return false;
  while(checked.size>=SHELF_COUNT||cached+p.data.length>SHELF_BYTES){
    const oldest=checked.keys().next().value;
    if(oldest===undefined)return false;
    checked.delete(oldest);cached-=oldest.length;
  }
  checked.set(p.data,{system:p.system,generator:p.generator,clock:tick});cached+=p.data.length;
  return true;
}
export function validMemory(log:SpaceLog,validate:Validate){
  const pages=log.systemArchive;
  if(pages===undefined)return true;
  try{
    if(!Array.isArray(pages)||!pages.length||pages.length>SHELF_COUNT||archiveSize(pages)>SHELF_BYTES)return false;
    const ids=systems(log);
    if(log.exo&&log.interstellar)ids.add(log.interstellar.systemId);
    for(const p of pages){
      if(!validPage(p,log.biosphere?.clock??0,validate)||ids.has(p.system))return false;
      ids.add(p.system);
    }
    return true;
  }catch{return false;}
}

// Commit only on atmospheric entry or an explicit distress survey. A cancelled jump or a close fly-by
// must never evict a surface or apply offscreen time twice.
export function openSystem(log:SpaceLog,id:string,validate:Validate,cold?:SystemPage){
  if(log.exo||log.boarding||!starSystem(id))return false;
  const ids=systems(log),pages=log.systemArchive??[];
  if(cold&&cold.system!==id)return false;
  const from=pages.find(p=>p.system===id)??(!ids.has(id)?cold:undefined);
  if(!from&&(!ids.size||ids.size===1&&ids.has(id)))return true;
  const next=pages.filter(p=>p!==from);
  for(const system of ids)if(system!==id){
    const source=select(log,system);
    next.push({version:1,system,generator:generator(system),data:JSON.stringify(source)});
  }
  const clock=log.biosphere?.clock??0;
  if(next.length>SHELF_COUNT||archiveSize(next)>SHELF_BYTES)return false;
  try{
    if(from&&!validPage(from,clock,validate))return false;
    const active:WorldEdits=from?JSON.parse(from.data):select(log,id);
    if(!validate(active))return false;
    if(log.biosphere){
      const life=active.biosphere??={regions:[],fraction:0};
      if(from)resumeHabitats(life,clock);
      life.clock=clock;life.fraction=log.biosphere.fraction;
    }
    const candidate={...active,systemArchive:next.length?next:undefined};
    if(!validMemory(candidate as SpaceLog,validate))return false;
    delete log.derelicts;delete log.cityMemory;delete log.exoDigs;delete log.exoGalleries;delete log.biosphere;delete log.systemArchive;
    Object.assign(log,active);
    if(next.length)log.systemArchive=next;
    return true;
  }catch{return false;}
}

export function systemReport(log:SpaceLog){
  function details(id:string,d:WorldEdits,dormant:boolean){
    const life=d.biosphere,sites=new Set<string>();
    const row={id,name:starSystem(id)?.name??id,dormant,bodies:0,digs:0,galleries:0,depth:0,
      cities:0,population:0,works:0,routes:0,couriers:0,rescued:0,towed:0,
      regions:0,animals:0,births:0,generation:0,lineages:0,evacuations:0,patches:0,
      seconds:Math.max(0,((log.biosphere?.clock??0)-(life?.clock??0))/8)};
    for(const w of d.derelicts??[])if(w.system===id){
      sites.add(w.body);row.couriers++;if(w.settled)row.rescued++;
      if(w.tender===towTime&&w.on.includes('tow'))row.towed++;
    }
    for(const c of d.cityMemory??[])if(c.system===id){
      sites.add(c.body);row.cities++;row.population+=c.population;row.routes+=c.trips;
      for(let bits=c.works;bits>0;bits>>=1)row.works+=bits&1;
    }
    for(const h of d.exoDigs??[])if(h.system===id){sites.add(h.body);row.digs+=1+(h.samples?.length??0);row.depth+=digDepth(h);}
    for(const h of d.exoGalleries??[])if(h.system===id){sites.add(h.body);row.galleries+=1+(h.wings?.length??0);}
    for(const k of habitatKeys)for(const h of life?.[k]??[])if(h.system===id){
      row.regions++;sites.add(h.body);row.births+=h.births;row.evacuations+=h.evacuations??0;
      if('animals' in h){
        row.animals+=h.animals.length;
        for(const a of h.animals){
          const gen=Array.isArray(a)?(a.length===15||a.length===18?a.at(-1)!:0):a.kin?.generation??0;
          if(gen)row.lineages++;
          row.generation=Math.max(row.generation,gen);
        }
        row.patches+=h.plots.filter(p=>p?.cover!==undefined).length;
      }else{
        row.animals+=(h.survey?.[1]??0)+(h.survey?.[2]??0);
        row.patches+=h.cover?.length??0;
        for(const a of h.lineages??[]){row.lineages++;row.generation=Math.max(row.generation,a[2]);}
      }
    }
    row.bodies=sites.size;
    return row;
  }
  return [...Array.from(systems(log),id=>details(id,log,false)),
    ...Array.from(log.systemArchive??[],p=>details(p.system,JSON.parse(p.data),true))];
}
