import {unzlibSync} from 'three/addons/libs/fflate.module.js';
import atlas from './data/geoid.json' with {type:'json'};
import {geoToECEF,ecefToGeo,localFrame,wrapLongitude,type GeoPoint,type ECEF} from './geo.ts';
import {earthPages} from './earthRelief2022.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import type {DemPosition} from './planetDemWindow.ts';

/** Latitudes and longitudes refer to WGS84. H is the flight altimeter
 * reading (physical height). EPSG:4978 needs h = H + N in metres, where
 * N is the undulation of the specified geoid relative to the ellipsoid. */
export type VerticalDatum='EGM96'|'EGM2008';
const {columns,rows,span,rate,coarseRate,halo}=atlas;
const side=span*rate, width=side+2*halo+1, coarse=span*coarseRate+1;
const coarseArea=coarse*coarse;
const base=new Map<number,Int16Array>();
const index=(x:number,y:number)=>y*columns+(x+columns)%columns;
const maxBase=16;
export const geoidCredit=atlas.credit;

function sector(lat:number,lon:number){
  if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon))throw RangeError('Position verticale terrestre invalide');
  const w=(180+wrapLongitude(lon))%360,n=90-lat;
  const x=Math.floor(w/span),y=Math.min(rows-1,Math.floor(n/span));
  return {x,y,id:index(x,y),u:w-x*span,v:n-y*span};
}
type Sector=ReturnType<typeof sector>;

function unpack(bytes:Uint8Array,stride:number,count:number){
  if(bytes.length!==count*2)throw new Error('Taille de grille verticale incorrecte');
  const out=new Int16Array(count);
  for(let i=0;i<count;i++){
    const change=bytes[i] | bytes[count+i]<<8;
    out[i]=(i%stride?out[i-1]:0)+change;
    if(Math.abs(out[i])>13000)throw new Error('Altitude du géoïde incohérente');
  }
  return out;
}

function readBase(id:number){
  const found=base.get(id);
  if(found)return found;
  const raw=atob(atlas.base[id]),packed=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)packed[i]=raw.charCodeAt(i);
  const decoded=unpack(unzlibSync(packed),coarse,coarseArea*2);
  if(base.size===maxBase)base.delete(base.keys().next().value!);
  base.set(id,decoded);
  return decoded;
}

function bilinear(samples:Int16Array,stride:number,x:number,y:number,offset=0){
  const i=Math.min(Math.floor(x),stride-2),j=Math.min(Math.floor(y),stride-2);
  const k=offset+j*stride+i,dx=x-i,dy=y-j;
  const a=samples[k]+(samples[k+1]-samples[k])*dx;
  const b=samples[k+stride]+(samples[k+stride+1]-samples[k+stride])*dx;
  return (a+(b-a)*dy)*.01;
}

function resident(p:Sector,datum:VerticalDatum){
  return bilinear(readBase(p.id),coarse,p.u*coarseRate,p.v*coarseRate,datum==='EGM96'?coarseArea:0);
}
export function residentGeoid(lat:number,lon:number,datum:VerticalDatum='EGM2008'){
  return resident(sector(lat,lon),datum);
}

/** The high-density world grid is paged, like the ground under it. A halo
 * carries six real posts beyond the meridian, including across 180°. No
 * change of page is allowed to move the ground during the last metre. */
function wanted({lat,lon}:DemPosition){
  const {x,y,id,u,v}=sector(lat,lon);
  const dx=u<1?-1:u>span-1?1:0,dy=y&&v<1?-1:y<rows-1&&v>span-1?1:0;
  const ids=[id];
  if(dx)ids.push(index(x+dx,y));
  if(dy)ids.push(index(x,y+dy));
  if(dx&&dy)ids.push(index(x+dx,y+dy));
  return ids;
}

const area=width*width;
export async function decodeGeoid(blob:Blob,signal:AbortSignal){
  const bytes=new Uint8Array(area*2);
  const reader=blob.stream().pipeThrough(new DecompressionStream('deflate'),{signal}).getReader();
  let length=0;
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(length+value.length>bytes.length)throw Error('Secteur de géoïde trop grand');
      bytes.set(value,length);length+=value.length;
    }
  }finally{ await reader.cancel().catch(()=>{}); }
  signal.throwIfAborted();
  return unpack(bytes.subarray(0,length),width,area);
}
async function fromDisk(id:number,signal:AbortSignal){
  return decodeGeoid(await reliefBytes(atlas.files[id],signal),signal);
}
export function createGeoid(load=fromDisk){
  const cache=earthPages(load,area,area*2,()=>true,wanted);
  function sample(lat:number,lon:number,datum:VerticalDatum='EGM2008'){
    const p=sector(lat,lon);
    if(datum==='EGM96'||!cache.hasData())return resident(p,datum);
    const {x,y}=p;
    let u=p.u*rate,v=p.v*rate;
    let page=cache.page(p.id);
    // Use the nearest available halo outside a loaded page. At the outer
    // limit both altitude and the fade's first derivative meet the parent.
    if(!page){
      const dx=u<halo?-1:u>side-halo?1:0,dy=y&&v<halo?-1:y<rows-1&&v>side-halo?1:0;
      if(dx&&(page=cache.page(index(x+dx,y))))u-=dx*side;
      else if(dy&&(page=cache.page(index(x,y+dy))))v-=dy*side;
      else if(dx&&dy&&(page=cache.page(index(x+dx,y+dy)))){u-=dx*side;v-=dy*side;}
      else return resident(p,datum);
    }
    const fine=bilinear(page,width,u+halo,v+halo);
    const t=Math.max(-u,u-side,-v,v-side)/halo;
    if(t<=0)return fine;
    return fine+(resident(p,datum)-fine)*t*t*(3-2*t);
  }
  return {...cache,sample};
}

export const geoid=createGeoid();
export const updateGeoid=(p:DemPosition)=>hasReliefFiles()&&geoid.update(p);
export function releaseGeoid(){base.clear();geoid.close();}
export const verticalBytes=()=>({base:base.size*coarseArea*4,baseLimit:maxBase*coarseArea*4,...geoid.status()});
export const undulation=geoid.sample;
export function altimetry(p:GeoPoint){
  const n=undulation(p.lat,p.lon);
  const fine=!!geoid.page(sector(p.lat,p.lon).id);
  return {msl:p.altitude,n,h:p.altitude+n,minutes:fine?2.5:15};
}
export function ellipsoidal(p:GeoPoint,datum:VerticalDatum='EGM2008'):GeoPoint{
  return {lat:p.lat,lon:p.lon,altitude:p.altitude+undulation(p.lat,p.lon,datum)};
}
export function orthometric(p:GeoPoint,datum:VerticalDatum='EGM2008'):GeoPoint{
  return {lat:p.lat,lon:p.lon,altitude:p.altitude-undulation(p.lat,p.lon,datum)};
}
export const groundECEF=(p:GeoPoint)=>geoToECEF(ellipsoidal(p));
export const groundGeo=(p:ECEF,meridian=0)=>orthometric(ecefToGeo(p,meridian));
export const groundFrame=(p:GeoPoint)=>localFrame(ellipsoidal(p));
export const groundENU=(p:GeoPoint,origin:GeoPoint)=>groundFrame(origin).toENU(groundECEF(p));
