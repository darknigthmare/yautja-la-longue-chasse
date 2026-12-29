import index from './data/fabric.json' with {type:'json'};
import {earthPages,worldRelief} from './earthRelief2022.ts';
import {surfaceWater} from './earthWater.ts';
import {settlements} from './earthSettlement.ts';
import {wrapLongitude,WGS84} from './geo.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import {mapBytes} from './mapCache.ts';
import type {DemPosition} from './planetDemWindow.ts';
import type {LatLon} from './planetGeodesy.ts';

type FilePage={file:string;size:number;sha256:string;raw:number};
const {side,step,north,west,cols,width,height,heights,fractions}=index;
const files:Record<number,FilePage>=index.files;
const records=side*side,dimension=side*4,header=records/8;
const maxBytes=Math.max(...Object.values(files).map(v=>v.raw));
const memory=records*4+maxBytes;
export const fabricCredit={source:'WSF 3D v02',credit:index.credit,reference:index.reference};
export type BlockSample={fraction:number;height:number;span:number;metres:number};
type Page={length:number;byteLength:number;root:Uint32Array;raw:Uint8Array};
const invalid=()=>new Error('Relevé de bâti incomplet');
const bits=new Uint8Array(256);
for(let i=1;i<256;i++)bits[i]=bits[i>>1]+(i&1);

/** Index the occupied parents once, without expanding fine samples. The
 * index is at most 4 MiB per sector, even under the largest conurbations.
 * Offsets are established by the reader. A file supplies no addresses. */
export function readFabric(raw:Uint8Array):Page{
  if(raw.length<header||raw.length>maxBytes)throw invalid();
  let active=0,medium=0,fine=0;
  for(let i=0;i<header;i++)active+=bits[raw[i]];
  if(header+active>raw.length)throw invalid();
  for(let i=header;i<header+active;i++){
    const c=raw[i];
    if(c===1)medium++;else if(c===2)fine++;else if(c<16)throw invalid();
  }
  let q=header+active,r=q+4*medium,j=header;
  if(r+16*fine!==raw.length)throw invalid();
  for(let i=q;i<raw.length;i++)if(raw[i]&&raw[i]<16)throw invalid();
  const root=new Uint32Array(records);
  for(let i=0;i<header;i++){
    for(let b=raw[i];b;b&=b-1){
      const offset=8*i+31-Math.clz32(b&-b),c=raw[j++];
      if(c===1){root[offset]=2*q;q+=4;}
      else if(c===2){root[offset]=2*r+1;r+=16;}
      else root[offset]=c;
    }
  }
  return {length:records,byteLength:root.byteLength+raw.byteLength,root,raw};
}
export async function decodeFabric(blob:Blob,id:number,signal:AbortSignal){
  const meta=files[id];
  if(!meta||blob.size!==meta.size)throw invalid();
  signal.throwIfAborted();
  const stream=blob.stream().pipeThrough(new DecompressionStream('deflate'),{signal});
  const data=await mapBytes(stream,meta.raw);
  signal.throwIfAborted();
  if(data.length!==meta.raw)throw invalid();
  return readFabric(data);
}

const degree=Math.PI/180;
function coordinates(lat:number,lon:number){
  return {x:Math.floor((wrapLongitude(lon)-west)/step),y:Math.floor((north-lat)/step)};
}
function sector(x:number,y:number){
  return x>=0&&y>=0&&x<width&&y<height?Math.floor(y/dimension)*cols+Math.floor(x/dimension):-1;
}
export function fabricSector(lat:number,lon:number){
  const {x,y}=coordinates(lat,lon);
  return sector(x,y);
}

export function fabricWindow(p:LatLon){
  // At the highest mapped latitudes the parallel is much shorter. Keep
  // a fixed physical overlap and select the other side of the date line.
  // Include the visual skyline and the approach collar. At the last
  // northern posts keep the requested width within two page columns.
  const range=22600/110000,k=Math.max(.098,Math.cos(p.lat*degree));
  const across=Math.min(dimension*step*.48,range/k);
  const result=new Set<number>();
  for(const north of [0,range,-range])for(const east of [0,across,-across]){
    const id=fabricSector(p.lat+north,p.lon+east);
    if(files[id])result.add(id);
  }
  return [...result];
}

export function fabricPoint(data:Page,x:number,y:number){
  const v=data.root[((y%dimension)>>2)*side+((x%dimension)>>2)];
  if(!v)return;
  const span=v<256?4:v&1?1:2;
  const c=span===4?v:data.raw[(v>>1)+Math.floor((y&3)/span)*(4/span)+Math.floor((x&3)/span)];
  if(c)return {fraction:fractions[c>>4],height:heights[c&15],span,metres:Math.round(step*degree*WGS84.a*span)};
}

async function fromDisk(id:number,signal:AbortSignal){
  return decodeFabric(await reliefBytes(files[id],signal),id,signal);
}
export function createFabric(load=fromDisk){
  const cache=earthPages(load,records,memory,id=>!!files[id],fabricWindow);
  function at(lat:number,lon:number){
    if(!cache.hasData())return;
    const {x,y}=coordinates(lat,lon),data=cache.page(sector(x,y));
    return data&&fabricPoint(data,x,y);
  }
  function update(p:DemPosition,now=performance.now()){
    // Reading statistics does not install a single wall. Collision-safe
    // publication is a separate transaction in the street manager.
    const high=p.agl>90000;
    return cache.update({...p,agl:high?Infinity:p.agl,onFoot:false,landing:false},now);
  }
  return {...cache,update,at,
    available:(lat:number,lon:number)=>!!files[fabricSector(lat,lon)],
    loaded:(lat:number,lon:number)=>!!cache.page(fabricSector(lat,lon))};
}

export const fabric=createFabric();
export function updateFabric(p:DemPosition,now=performance.now()){
  if(!hasReliefFiles()||worldRelief.status().loading||surfaceWater.status().loading||settlements.status().loading)return false;
  return fabric.update(p,now);
}
