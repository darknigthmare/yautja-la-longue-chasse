/** RESOLVE 2017, CC BY 4.0. Potential habitats at two resolutions.
 * Keep ecological sampling separate from surveyed land use and hydrology. */
import atlas from './data/ecoregions.json' with {type:'json'};
import {wrapLongitude} from './geo.ts';
import {earthPages} from './earthRelief2022.ts';
import type {DemPosition} from './planetDemWindow.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';

export const habitatNames=['','Forêt tropicale humide','Forêt tropicale sèche','Conifères tropicaux',
  'Forêt tempérée','Conifères tempérés','Taïga','Savane tropicale','Steppe tempérée',
  'Plaine inondable','Prairie de montagne','Toundra','Maquis méditerranéen','Milieu aride','Mangrove'];
export const ecoregionCredit={credit:atlas.credit,source:atlas.source,license:atlas.license,reference:atlas.reference};
export const ecoZones=atlas.zones.map((zone,id)=>({...zone,id,title:habitatNames[zone.biome]}));
export type Habitat=typeof ecoZones[number];
export type HabitatFile={file:string;size:number;count:number;sha256:string};
const {side,scale,overviewScale:overview}=atlas;
const files:Record<number,HabitatFile>=atlas.files;
const maxWords=40000;
type Page={length:1;byteLength:number;keys:Uint32Array};
type Read=(f:HabitatFile,signal:AbortSignal)=>Promise<Blob>;
const format=()=>Error('Secteur écologique invalide');
const row=(lat:number,n:number)=>Math.min(180*n-1,Math.floor((90-lat)*n));
const column=(lon:number,n:number)=>Math.floor((180+wrapLongitude(lon))*n)%(360*n);

/** The packed order is unsigned, including the southern half of large pages.
 * A run index lets the sampler skip directly to a location in the compressed
 * grid. No separate million-cell allocation when looking at a coastline. */
function decode(bytes:Uint8Array,total:number){
  const n=bytes.byteLength/4;
  if(!Number.isInteger(n)||!n)throw format();
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const keys=new Uint32Array(n);
  let prev=-1;
  for(let i=0;i<n;i++){
    const pair=view.getUint32(i*4,true),first=pair>>>10;
    if((!i&&first!==0)||first<=prev||first>=total||(pair&1023)>ecoZones.length)throw format();
    keys[i]=pair;prev=first;
  }
  return keys;
}
function sample(keys:Uint32Array,offset:number):Habitat|undefined{
  let lo=0,hi=keys.length;
  while(lo+1<hi){
    const i=(lo+hi)>>>1;
    if((keys[i]>>>10)>offset)hi=i;else lo=i;
  }
  return ecoZones[(keys[lo]&1023)-1];
}
let general:Uint32Array|undefined;
export function overviewHabitat(lat:number,lon:number){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)return;
  general??=decode(Uint8Array.from(atob(atlas.coarse),s=>s.charCodeAt(0)),360*180*overview**2);
  return sample(general,row(lat,overview)*360*overview+column(lon,overview));
}
export function habitatTile(lat:number,lon:number){
  const col=column(lon,scale),line=row(lat,scale);
  const x=Math.floor(col/side),y=Math.floor(line/side),u=col%side,v=line%side;
  return {x,y,u,v,id:36*y+x};
}
function window(p:DemPosition){
  const {id,x,y,u,v}=habitatTile(p.lat,p.lon);
  const out=[id],nextX=u<30?-1:u>=side-30?1:0,nextY=y>0&&v<30?-1:y<17&&v>=side-30?1:0;
  if(nextX)out.push(36*y+(x+nextX+36)%36);
  if(nextY)out.push(id+36*nextY);
  if(nextX&&nextY)out.push(36*(y+nextY)+(x+nextX+36)%36);
  return out;
}

export async function decodeHabitat(f:HabitatFile,signal:AbortSignal,read:Read=reliefBytes):Promise<Page>{
  if(!Number.isInteger(f.count)||f.count<=0||f.count>maxWords)throw format();
  signal.throwIfAborted();
  const blob=await read(f,signal);
  if(blob.size!==f.size)throw format();
  const data=new Uint8Array(f.count*4);
  const stream=blob.stream().pipeThrough(new DecompressionStream('deflate'),{signal}).getReader();
  let end=0;
  try{
    for(;;){
      const {done,value}=await stream.read();
      if(done)break;
      if(end+value.length>data.length)throw format();
      data.set(value,end);end+=value.length;
    }
  }finally{await stream.cancel().catch(()=>{});}
  signal.throwIfAborted();
  if(end!==data.length)throw format();
  return {length:1,byteLength:end,keys:decode(data,side**2)};
}

export function createHabitats(read:Read=reliefBytes){
  const pages=earthPages((i,s)=>decodeHabitat(files[i],s,read),1,maxWords*4,id=>!!files[id],window);
  function at(lat:number,lon:number):Habitat|undefined{
    if(!pages.hasData())return overviewHabitat(lat,lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)return;
    const {id,u,v}=habitatTile(lat,lon),p=pages.page(id);
    return p?sample(p.keys,v*side+u):overviewHabitat(lat,lon);
  }
  /** For dry sites only. On small islands a 15' cell may be centred in the
   * sea. Use the closest terrestrial centre in the neighbouring ring for
   * species filtering. Survey labels always use the original cell via at(). */
  function onLand(lat:number,lon:number){
    const zone=at(lat,lon);
    if(zone||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>=90)return zone;
    const fine=pages.hasData()&&pages.page(habitatTile(lat,lon).id);
    const s=fine?scale:overview,dx=Math.cos(lat*Math.PI/180);
    const originX=wrapLongitude(lon)*s,originY=lat*s;
    let selected:Habitat|undefined,near=Infinity;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if(!i&&!j)continue;
      const x=Math.floor(originX)+.5+i,y=Math.floor(originY)+.5+j;
      const d=((x-originX)*dx)**2+(y-originY)**2;
      if(d<near){
        const q=at(y/s,x/s);
        if(q){near=d;selected=q;}
      }
    }
    return selected;
  }
  return {at,onLand,update:pages.update,revision:pages.revision,status:pages.status,close:pages.close,
    fine:(lat:number,lon:number)=>!!pages.page(habitatTile(lat,lon).id)};
}
export const earthHabitats=createHabitats();
export function updateHabitats(p:DemPosition&{target?:{lat:number;lon:number}|null},now:number){
  if(!hasReliefFiles())return false;
  const prime=p.target&&p.agl>30000;
  if(p.agl>220000&&!prime&&!p.preload)return false;
  return earthHabitats.update(prime?{...p,...p.target,agl:90000}:p,now);
}
