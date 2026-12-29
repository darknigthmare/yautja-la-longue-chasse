import atlas from './data/etopo2022.json' with {type:'json'};
import {wrapLongitude} from './geo.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import type {DemPosition} from './planetDemWindow.ts';
import type {DemDetail} from './planetDEM.ts';

const {width:w,height:h,cellsPerDegree:scale,rows,columns,halo}=atlas;
const stride=w+2*halo,count=stride*(h+2*halo);
const index=(x:number,y:number)=>y*columns+(x+columns)%columns;
const reach=90,fade=18,capacity=4;
type Address={x:number;y:number;u:number;v:number;id:number};
export const earthReliefCredit={source:atlas.source,datum:atlas.datum,credit:atlas.credit};
export const sectorBytes=count*2;

/** Signed elevations at pixel centres. Each tile carries the actual neighbouring
 * post on all four sides, including the opposite side of the date line. */
export function sectorAt(lat:number,lon:number):Address{
  if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon))throw RangeError('Coordonnées de relief invalides');
  const ew=(180+wrapLongitude(lon))*scale,ns=(90-lat)*scale;
  const x=Math.min(columns-1,Math.floor(ew/w)),y=Math.min(rows-1,Math.floor(ns/h));
  return {x,y,u:ew-x*w,v:ns-y*h,id:index(x,y)};
}

export function decodeSector(blob:Blob,signal:AbortSignal){
  return decodeElevationGrid(blob,signal,stride,count,-11500,9000);
}

/** Two transposed byte planes of zigzagged XY predictors. The encoder
 * uses signed 16-bit wrapping for both successive differences. Restore
 * that width before checking bounds, also on a very steep cliff. */
export async function decodeElevationGrid(blob:Blob,signal:AbortSignal,stride:number,count:number,low:number,high:number){
  signal.throwIfAborted();
  if(!Number.isInteger(stride)||!Number.isInteger(count)||stride<=0||count<=0||count%stride||count>2**21)
    throw Error('Taille de grille invalide');
  const stream=blob.stream().pipeThrough(new DecompressionStream('deflate'),{signal}).getReader();
  const planes=new Uint8Array(2*count);
  let length=0;
  try{
    for(;;){
      const {value,done}=await stream.read();
      if(done)break;
      if(length+value.length>planes.length)throw Error('Secteur de relief trop grand');
      planes.set(value,length);length+=value.length;
    }
  }finally{await stream.cancel().catch(()=>{});}
  signal.throwIfAborted();
  if(length!==planes.length)throw Error('Secteur de relief incomplet');
  const out=new Int16Array(count);
  for(let i=0;i<count;){
    let delta=0;
    for(let x=0;x<stride;x++,i++){
      const n=planes[i]+(planes[i+count]<<8);
      delta+=(n>>>1)^-(n&1);
      out[i]=(i>=stride?out[i-stride]:0)+delta;
      if(out[i]<low||out[i]>high)throw Error('Altitude hors limites');
    }
  }
  return out;
}

export function sectorHeight(raw:Int16Array,p:Address){
  const u=p.u+halo-.5,v=p.v+halo-.5;
  const x=Math.floor(u),y=Math.floor(v),dx=u-x,dy=v-y,k=y*stride+x;
  const a=raw[k]+dx*(raw[k+1]-raw[k]);
  const b=raw[k+stride]+dx*(raw[k+stride+1]-raw[k+stride]);
  const value=a+dy*(b-a);
  // A single pole has no longitude. Meet the mean of the last row over
  // the final half-pixel, keeping all published pixel centres exact.
  if(p.y===0&&p.v<.5)return atlas.poles[0]+2*p.v*(value-atlas.poles[0]);
  if(p.y===rows-1&&p.v>h-.5)return atlas.poles[1]+2*(h-p.v)*(value-atlas.poles[1]);
  return value;
}

function wanted({x,y,id,u,v}:Address){
  const result=[id],dx=u<reach?-1:u>w-reach?1:0,dy=y&&v<reach?-1:y<rows-1&&v>h-reach?1:0;
  if(dx)result.push(index(x+dx,y));
  if(dy)result.push(index(x,y+dy));
  if(dx&&dy)result.push(index(x+dx,y+dy));
  return result;
}
const fromDisk=async(id:number,signal:AbortSignal)=>decodeSector(await reliefBytes(atlas.files[id],signal),signal);

/** Four decoded pages at most (8.27 MiB for ETOPO). A finished read changes nothing until
 * update() reaches a safe flight frame. No install or eviction during touchdown. */
export function earthPages<Page extends {length:number;byteLength:number}>(load:(id:number,signal:AbortSignal)=>Promise<Page>,
  count:number,sectorBytes:number,available:(id:number)=>boolean=()=>true,
  window:(p:DemPosition)=>number[]=p=>wanted(sectorAt(p.lat,p.lon))){
  const tiles=new Map<number,Page>(),retry=new Map<number,number>();
  let request:{id:number;controller:AbortController}|undefined;
  let ready:{id:number;data:Page}|undefined;
  let version=0,errors=0,reads=0,evicted=0;
  function stop(){
    request?.controller.abort();request=undefined;ready=undefined;
  }
  function close(){
    stop();retry.clear();errors=0;
    if(tiles.size){tiles.clear();version++;}
  }
  function prefetch(ids:number[],now:number){
    if(request&&!ids.includes(request.id))stop();
    if(ready&&!ids.includes(ready.id))ready=undefined;
    if(request||ready)return;
    const id=ids.find(k=>!tiles.has(k)&&now>=(retry.get(k)??0));
    if(id===undefined)return;
    const controller=new AbortController();
    request={id,controller};reads++;
    const timer=setTimeout(()=>controller.abort(),20000);
    void load(id,controller.signal).then(data=>{
      if(controller.signal.aborted||request?.controller!==controller)return;
      if(data.length!==count||data.byteLength>sectorBytes)throw Error('Nombre de postes inattendu');
      ready={id,data};retry.delete(id);
    }).catch(()=>{
      if(request?.controller===controller){errors++;retry.set(id,now+60000);}
    }).finally(()=>{
      if(request?.controller===controller)request=undefined;
      clearTimeout(timer);
    });
  }
  function update(p:DemPosition,now=performance.now()){
    if(p.onFoot||p.landing)return false;
    if(p.agl>1550000||!Number.isFinite(p.lon)||!Number.isFinite(p.lat)||Math.abs(p.lat)>90){
      const previous=version;close();return version!==previous;
    }
    const ids=window(p).filter(available).slice(0,capacity);
    let changed=false;
    if(ready&&ids.includes(ready.id)){
      if(tiles.size>=capacity){
        const id=[...tiles.keys()].find(id=>!ids.includes(id))!;
        tiles.delete(id);evicted++;
      }
      tiles.set(ready.id,ready.data);ready=undefined;version++;changed=true;
    }
    prefetch(ids,now);
    return changed;
  }

  const status=()=>({tiles:tiles.size,bytes:Array.from(tiles.values()).reduce((n,t)=>n+t.byteLength,0),limit:sectorBytes*capacity,
    loading:!!request,pending:!!ready,reads,errors,evicted});
  return {update,page:(id:number)=>tiles.get(id),close,status,revision:()=>version,hasData:()=>tiles.size>0};
}

export function createEarthRelief(load=fromDisk){
  const archive=earthPages(load,count,sectorBytes);
  function sample(lat:number,lon:number):DemDetail|null{
    if(!archive.hasData())return null;
    const p=sectorAt(lat,lon),data=archive.page(p.id);
    if(!data)return null;
    let edge=fade;
    const {x,y,u,v}=p;
    const west=u<fade,east=u>w-fade,north=y>0&&v<fade,south=y<rows-1&&v>h-fade;
    const dx=west?-1:east?1:0,dy=north?-1:south?1:0;
    const across=west?u:w-u,along=north?v:h-v;
    if(dx&&!archive.page(index(x+dx,y)))edge=Math.min(edge,across);
    if(dy&&!archive.page(index(x,y+dy)))edge=Math.min(edge,along);
    if(dx&&dy&&!archive.page(index(x+dx,y+dy)))edge=Math.min(edge,Math.max(across,along));
    const t=edge/fade;
    return {height:sectorHeight(data,p),weight:t*t*(3-2*t),resolutionM:1855,source:atlas.source};
  }
  return {...archive,sample};
}

export const worldRelief=createEarthRelief();
export const updateWorldRelief=(p:DemPosition)=>hasReliefFiles()&&worldRelief.update(p);
