import nature from './data/naturalNames.json' with {type:'json'};
import atlas from './data/gazetteer.json' with {type:'json'};
import {earthPages,worldRelief} from './earthRelief2022.ts';
import {wrapLongitude} from './geo.ts';
import {hasNameFiles,hasReliefFiles,reliefBytes} from './localMedia.ts';
import {mapBytes} from './mapCache.ts';
import type {LatLon} from './planetGeodesy.ts';

export const placeCredit=atlas.credit;
export const townStats=atlas.stats;
export const naturalStats=nature.stats;
export type Feature={type:string;rank:number;height?:number};
export type Locality=LatLon & {id:number;name:string;native:string;country:string;
  population:number;zone:string;capital:boolean;district:boolean;region:string;admin:string;feature?:Feature};
export type Nearby=Locality & {distance:number;reach:number};
type Page={file:string;size:number;raw:number;count:number;sha256:string};
type Loader=(file:Page,signal:AbortSignal)=>Promise<Blob>;
const regions:Record<number,Page>=atlas.geo;
const landscape:Record<number,Page>=nature.geo;
const stride=28,start=8;
const maxBytes=Math.max(...[...Object.values(regions),...atlas.lex,...Object.values(landscape),...nature.lex].map(f=>f.raw));
const decoder=new TextDecoder('utf-8',{fatal:true});
const bad=()=>new Error('Répertoire des localités incomplet');
const digraphs:Record<string,string>={'œ':'oe','æ':'ae','ß':'ss','ø':'o','ł':'l','đ':'d','ð':'d','ı':'i','þ':'th','ŋ':'n'};
export const foldName=(raw:string)=>raw.toLowerCase().replace(/[œæßøłđðıþŋ]/g,c=>digraphs[c])
  .normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,'');

export async function decodePlaces(file:Page,lexical:boolean,signal:AbortSignal,read:Loader=reliefBytes){
  const media=await read(file,signal);
  signal.throwIfAborted();
  if(media.size!==file.size||file.raw>maxBytes)throw bad();
  const raw=await mapBytes(media.stream().pipeThrough(new DecompressionStream('deflate'),{signal}),file.raw);
  signal.throwIfAborted();
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
  if(raw.length!==file.raw||view.getUint32(0)!==0x47323100+Number(lexical)||view.getUint32(4,true)!==file.count)throw bad();
  const body=start+stride*file.count;
  if(body>=raw.length)throw bad();
  const latitude=(i:number)=>view.getInt32(start+i*stride+4,true)/1e5;
  const longitude=(i:number)=>view.getInt32(start+i*stride+8,true)/1e5;
  const offset=(i:number)=>i===file.count?raw.length:body+view.getUint32(start+i*stride+24,true);
  function fields(i:number){
    const from=offset(i),end=offset(i+1);
    if(!(from<end&&end<=raw.length&&end-from<=2048))throw bad();
    const parts=decoder.decode(raw.subarray(from,end)).split('\t');
    if(parts.length!==(lexical?3:2)||!parts[0])throw bad();
    return parts;
  }
  function record(i:number,parts=fields(i)):Locality{
    const j=start+i*stride,lat=latitude(i),lon=longitude(i);
    const zone=atlas.zones[view.getUint16(j+20,true)],kind=raw[j+18];
    const country=String.fromCharCode(raw[j+16],raw[j+17]);
    const area=atlas.admin[view.getUint16(j+22,true)];
    if(!area)throw bad();
    const [admin,region]=area;
    if(Math.abs(lat)>90||Math.abs(lon)>180||zone===undefined||!/^[A-Z]{2}$/.test(country))throw bad();
    const value=view.getUint32(j+12,true),name=parts[+lexical],native=parts[+lexical+1];
    const point={lat,lon,country,zone,admin,region,id:view.getUint32(j,true),name,native,capital:kind===1,district:kind===2};
    if(kind<4)return {...point,population:value};
    const type=nature.types[kind-4];
    if(!type||value&&(value<21768||value>41768))throw bad();
    const feature:Feature={type,rank:raw[j+19]};
    if(value)feature.height=value-32768;
    return {...point,population:0,feature};
  }
  function lowerBound(check:(i:number)=>boolean){
    let a=0,b=file.count;
    while(a<b){
      const k=(a+b)>>>1;
      if(check(k))a=k+1;else b=k;
    }
    return a;
  }
  return {length:1,byteLength:raw.length,latitude,longitude,fields,record,lowerBound,count:file.count};
}
type OpenPage=Awaited<ReturnType<typeof decodePlaces>>;
const site=(lat:number,lon:number)=>Math.min(17,Math.floor((lat+90)/10))*30+Math.floor((wrapLongitude(lon)+180)/12);
const cosine=(lat:number)=>Math.cos(lat*Math.PI/180);
export function vicinity(p:LatLon,lookup=regions){
  const list=new Set<number>(),range=.255,east=range/Math.max(.05,cosine(p.lat));
  for(const north of [0,range,-range])for(const x of [0,east,-east]){
    const cell=site(Math.min(90,Math.max(-90,p.lat+north)),p.lon+x);
    if(lookup[cell])list.add(cell);
  }
  return [...list];
}
const radius=(p:Locality)=>p.feature?
  Math.min(15000,1350+240*p.feature.rank+Math.max(0,p.feature.height??0)*.62):p.district?1320:Math.min(22500,Math.max(p.capital?4400:950,390+Math.sqrt(p.population)*7.4));

export function createLocalities(read:Loader=reliefBytes,physical=false){
  const lookup=physical?landscape:regions;
  const cells=(p:LatLon)=>vicinity(p,lookup);
  const bytes=Math.max(...Object.values(lookup).map(f=>f.raw));
  const files=earthPages((id,signal)=>decodePlaces(lookup[id],false,signal,read),1,bytes,id=>!!lookup[id],cells);
  let last:{lat:number;lon:number;generation:number;places:Nearby[]}|undefined;
  let local:{lat:number;lon:number;generation:number;towns:(Locality&{reach:number})[]}|undefined;
  function nearby(lat:number,lon:number){
    const generation=files.revision();
    if(last&&last.lat===lat&&last.lon===lon&&generation===last.generation)return last.places;
    const places:Nearby[]=[];
    if(files.hasData()&&Number.isFinite(lat+lon)&&Math.abs(lat)<=90){
      const scale=111320*cosine(lat);
      // Keep candidate labels, never their distances. A 1.4 km halo
      // covers a 700 m displacement and changing parallel scale.
      if(!local||generation!==local.generation||Math.hypot((lat-local.lat)*111320,wrapLongitude(lon-local.lon)*scale)>700){
        local={lat,lon,generation,towns:[]};
        for(const id of cells({lat,lon})){
          const page=files.page(id);
          if(!page)continue;
          const lo=page.lowerBound(i=>page.latitude(i)<lat-.25);
          for(let i=lo;i<page.count;i++){
            const y=page.latitude(i)-lat;
            if(y>.25)break;
            const distance=Math.hypot(y*111320,wrapLongitude(page.longitude(i)-lon)*scale);
            if(distance>27200)continue;
            const p=page.record(i),reach=radius(p);
            if(distance<=Math.max(2600,reach*1.6)+1400)local.towns.push({...p,reach});
          }
        }
      }
      for(const p of local.towns){
        const distance=Math.hypot((p.lat-lat)*111320,wrapLongitude(p.lon-lon)*scale);
        if(distance<=25800&&distance<=Math.max(2600,p.reach*1.6))places.push({...p,distance});
      }
      places.sort((a,b)=>a.distance/a.reach-b.distance/b.reach||b.population-a.population);
    }
    last={lat,lon,generation,places};
    return places;
  }
  function at(lat:number,lon:number){
    return nearby(lat,lon).find(p=>!p.district&&p.distance<=(physical?Math.min(375,p.reach):p.reach));
  }
  function update(p:LatLon,agl:number,now=performance.now()){
    // Names never affect contact geometry. They may change while on foot.
    return files.update({...p,agl:agl>160000?Infinity:agl,onFoot:false,landing:false},now);
  }
  return {...files,at,nearby,update,close:()=>{files.close();last=undefined;local=undefined;}};
}
export const localities=createLocalities();
export const naturalPlaces=createLocalities(reliefBytes,true);
export function updateLocalities(p:LatLon,agl:number,now=performance.now()){
  if(!hasNameFiles()||worldRelief.status().loading)return false;
  const installed=localities.update(p,agl,now);
  // Avoid decoding place pages in competition with the relief or a fresh
  // city search. The compact single-HTML edition only embeds city pages.
  if(installed||localities.status().loading||!hasReliefFiles())return installed;
  return naturalPlaces.update(p,agl,now);
}

let regionsFR:Intl.DisplayNames|undefined;
export function countryName(code:string){
  if(code==='ZZ')return 'Monde';
  try{
    regionsFR??=new Intl.DisplayNames(['fr'],{type:'region'});
    return regionsFR.of(code)??code;
  }catch{return code;}
}

export function nameQuery(value:string){
  const [name,...parts]=value.trim().slice(0,120).split(',',3);
  const term=foldName(name);
  if(!term||term.length<2&&/^[a-z0-9]$/.test(term))return;
  return {term,areas:parts.map(foldName).filter(Boolean)};
}
export function createFinder(read:Loader=reliefBytes,physical=false){
  const recent=new Map<Page,OpenPage>();
  async function find(value:string,signal:AbortSignal){
    signal.throwIfAborted();
    const query=nameQuery(value);
    if(!query)return [];
    const {term,areas}=query;
    const output=new Map<number,Locality&{score:number}>(),national=new Map<string,string>();
    let visited=0;
    for(const entry of physical?nature.lex:atlas.lex){
      if(entry.last<term||entry.first>term+'\uffff')continue;
      let page=recent.get(entry);
      if(!page){
        page=await decodePlaces(entry,true,signal,read);
        signal.throwIfAborted();
        if(recent.size>=3)recent.delete(recent.keys().next().value!);
        recent.set(entry,page);
      }
      const p=page;
      for(let i=p.lowerBound(i=>p.fields(i)[0]<term);i<p.count;i++){
        const parts=p.fields(i),key=parts[0];
        if(!key.startsWith(term))break;
        const a=p.record(i,parts);
        if(areas.length){
          if(!national.has(a.country))national.set(a.country,foldName(countryName(a.country)));
          const filters=[a.country.toLowerCase(),national.get(a.country),foldName(a.region),foldName(a.admin)];
          if(!areas.every(filter=>filters.includes(filter)))continue;
        }
        // Exact names precede completions. A capital or a major town
        // normally comes before one of its districts of the same name.
        const weight=a.feature?Math.min(9,Math.log2(1+a.feature.rank)*.91+Math.max(0,a.feature.height??0)/2400):
          (a.capital?3:0)-(a.district?4:0)+Math.log10(1+a.population);
        const preferred=a.feature&&key===term&&(term===foldName(a.name)||term===foldName(a.native));
        const score=(key===term?32:0)+weight+(preferred?8:0)-.018*(key.length-term.length);
        if((output.get(a.id)?.score??-Infinity)<score)output.set(a.id,{...a,score});
        if(++visited%384===0){
          await new Promise(resolve=>setTimeout(resolve,0));
          signal.throwIfAborted();
        }
      }
    }
    return [...output.values()].sort((a,b)=>b.score-a.score||a.id-b.id).slice(0,7);
  }
  return {find,clear:()=>recent.clear(),size:()=>recent.size};
}

/** Search the city and physical indexes independently. An unavailable
 * optional page never erases results from the other layer. */
export function createWorldFinder(read:Loader=reliefBytes,physical=hasReliefFiles()){
  const towns=createFinder(read),land=createFinder(read,true);
  async function find(value:string,signal:AbortSignal){
    if(!physical)return towns.find(value,signal);
    const results=await Promise.allSettled([towns.find(value,signal),land.find(value,signal)]);
    signal.throwIfAborted();
    const matches=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
    const broken=results.find(r=>r.status==='rejected');
    if(!matches.length&&broken)throw broken.reason;
    return matches.sort((a,b)=>b.score-a.score||a.id-b.id).slice(0,7);
  }
  return {find,clear:()=>{towns.clear();land.clear();},size:()=>towns.size()+land.size()};
}

// One civil minute per active time zone. Daylight and the stars continue
// to use the astronomical instant, even if a time-zone rule is missing.
const clocks=new Map<string,{format:Intl.DateTimeFormat;minute?:number;offset?:number}>();
export function civilTime(jd:number,zone:string){
  if(!zone||!Number.isFinite(jd))return;
  const minute=Math.floor((jd-2440587.5)*1440+1e-6);
  let entry=clocks.get(zone);
  try{
    if(!entry){
      const format=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
        hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      if(clocks.size>=6)clocks.delete(clocks.keys().next().value!);
      clocks.set(zone,entry={format});
    }
    if(entry.minute!==minute){
      const parts:Record<string,number>={};
      for(const p of entry.format.formatToParts(minute*60000))if(p.type!=='literal')parts[p.type]=Number(p.value);
      const local=Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute)/60000;
      entry.offset=local-minute;entry.minute=minute;
    }
    const offset=entry.offset!,total=((minute+offset)%1440+1440)%1440;
    const stamp=String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');
    return {offset,stamp};
  }catch{return;}
}
