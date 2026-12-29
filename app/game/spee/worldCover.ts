import {earthBudget,type EarthBudget} from './earthBudget.ts';
import {mapBytes,mapFetch} from './mapCache.ts';
import {wrapLongitude} from './geo.ts';
import type {Ground} from './streamedRegions.ts';

export const worldCoverCredit='© ESA WorldCover project 2021 · v200 · CC BY 4.0 · données Sentinel-1 et Sentinel-2 · Microsoft Planetary Computer';
export const landClasses={
  10:'Arbres',20:'Arbustes',30:'Prairie',40:'Cultures',50:'Bâti',60:'Terrain nu',70:'Neige ou glace',
  80:'Eau permanente',90:'Marais herbacé',95:'Mangrove',100:'Mousses et lichens',
} as const;
export type ClassCode=keyof typeof landClasses;
const ground:Record<ClassCode,Ground>={
  10:'forest',20:'scrub',30:'grass',40:'field',50:'built',60:'rock',70:'ice',
  80:'water',90:'wetland',95:'forest',100:'grass',
};
const codes=new Uint8Array(256);
for(const value of Object.keys(landClasses))codes[+value]=+value;
const side=256,n=2**14,rad=Math.PI/180,edge=85.0511287798066;
const yAt=(lat:number)=>n*(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2;
const latitude=(y:number)=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad;
const longitude=(x:number)=>x*360/n-180;
const name=(y:number,x:number)=>(y<0?'S':'N')+String(Math.abs(y)).padStart(2,'0')+
  (x<0?'W':'E')+String(Math.abs(x)).padStart(3,'0');
const root='https://planetarycomputer.microsoft.com/api/data/v1/collections/esa-worldcover/items/ESA_WorldCover_10m_2021_v200_';
type Observer={lat:number;lon:number;agl:number;landing:boolean;onFoot:boolean;speed?:number;auto?:boolean;target?:{lat:number;lon:number}|null};
type Cell={key:number;x:number;y:number;range:number;urls:string[]};
type Read=(url:string,signal:AbortSignal)=>Promise<Uint8Array>;

/** The source is in 3° sheets. A single Web Mercator tile can intersect
 * four at a corner. Only request the ones with a pixel centre in the cell. */
export function coverWindow(lat:number,lon:number){
  const cells:Cell[]=[];
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>=edge)return cells;
  const u=(wrapLongitude(lon)+180)*n/360,v=yAt(lat);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const a=Math.floor(u)+i,x=(a+n)%n,y=Math.floor(v)+j;
    if(y<0||y>=n)continue;
    const west=Math.floor(longitude(x+.5/side)/3)*3,east=Math.floor(longitude(x+1-.5/side)/3)*3;
    const south=Math.floor(latitude(y+1-.5/side)/3)*3,north=Math.floor(latitude(y+.5/side)/3)*3;
    const urls=[];
    for(let b=south;b<=north;b+=3)for(let l=west;l<=east;l+=3)
      urls.push(root+name(b,l)+'/tiles/WebMercatorQuad/14/'+x+'/'+y+'@1x.png?assets=map');
    const range=!i&&!j?0:Math.hypot(u-a-.5,v-y-.5);
    cells.push({x,y,key:y*n+x,range,urls});
  }
  return cells.sort((a,b)=>a.range-b.range);
}

export function classify(rgba:Uint8ClampedArray){
  if(rgba.length!==4*side*side)throw RangeError('Image WorldCover incomplète');
  const data=new Uint8Array(side*side);
  for(let i=0,j=0;i<rgba.length;i+=4,j++){
    if(rgba[i+3]===0)continue;
    const raw=rgba[i];
    if(raw!==rgba[i+1]||raw!==rgba[i+2]||raw&&!codes[raw])throw RangeError('Classe WorldCover inattendue');
    data[j]=raw;
  }
  return data;
}

export async function decodeWorldCover(bytes:Uint8Array,signal:AbortSignal){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length<33||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||
    view.getUint32(16)!==side||view.getUint32(20)!==side||bytes[24]!==8)throw RangeError('Tuile WorldCover invalide');
  signal.throwIfAborted();
  const bitmap=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}),
    {colorSpaceConversion:'none',premultiplyAlpha:'none'});
  try{
    signal.throwIfAborted();
    const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(side,side):document.createElement('canvas');
    canvas.width=canvas.height=side;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}) as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D|null;
    if(!ctx||bitmap.width!==side||bitmap.height!==side)throw Error('WorldCover indisponible');
    ctx.drawImage(bitmap,0,0);
    return classify(ctx.getImageData(0,0,side,side).data);
  }finally{bitmap.close();}
}

const download:Read=async(url,signal)=>{
  const response=await mapFetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!response.ok)throw Error('Feuille WorldCover indisponible');
  return decodeWorldCover(await mapBytes(response.body,384*1024),signal);
};

/** A 360° neighbourhood. None of the callbacks install collision data.
 * Terrain, vegetation and foot contacts swap together at a flight boundary. */
export function createCover(read:Read=download,budget:EarthBudget=earthBudget){
  const live=new Map<number,Uint8Array>(),retry=new Map<number,number>();
  let queue:Cell[]=[],focus=-1,requested=0,ready:{key:number;data:Uint8Array}|undefined;
  let request:{key:number;ctrl:AbortController}|undefined;
  let revision=0,errors=0,reads=0,enabled=false,stable=0,paused=false;
  function cancel(){
    request?.ctrl.abort();request=undefined;ready=undefined;
  }
  function toggle(value:boolean){
    if(value===enabled)return;
    enabled=value;cancel();retry.clear();focus=-1;queue=[];errors=0;
    paused=true;
  }
  function clear(){
    cancel();queue=[];focus=-1;retry.clear();
    if(live.size){live.clear();revision++;return true;}
    return false;
  }
  async function load(cell:Cell,release:NonNullable<ReturnType<EarthBudget['take']>>,now:number){
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
    request={key:cell.key,ctrl};
    let status:Parameters<typeof release>[0]='cancelled';
    try{
      let data:Uint8Array|undefined;
      for(const url of cell.urls){
        let page;
        try{reads++;page=await read(url,ctrl.signal);}
        catch{ctrl.signal.throwIfAborted();continue;}
        if(page.length!==side*side)continue;
        if(!data)data=page;
        else for(let i=0;i<page.length;i++)if(!data[i])data[i]=page[i];
      }
      ctrl.signal.throwIfAborted();
      if(!data)throw Error('Aucun relevé');
      if(request?.ctrl===ctrl){
        ready={key:cell.key,data};status='ok';
      }
    }catch{
      if(request?.ctrl===ctrl){status='failed';errors++;retry.set(cell.key,now+(budget.offline?10000:90000));}
    }finally{
      if(request?.ctrl===ctrl)request=undefined;
      clearTimeout(timer);
      release(status,performance.now());
    }
  }
  function update(p:Observer,now=performance.now()){
    if(p.onFoot||p.landing)return false;
    const target=p.auto&&p.target;
    if(!enabled||!target&&(p.agl>8500||(p.speed??0)>260)){
      if(request||ready||focus>=0){cancel();queue=[];focus=-1;}
      if(!enabled||p.agl>100000){paused=false;return clear();}
      return false;
    }
    const {lat,lon}=target||p;
    const key=Math.abs(lat)<edge?Math.floor(yAt(lat))*n+Math.floor((wrapLongitude(lon)+180)*n/360):-1;
    const size=budget.limited?4:9,count=target||p.agl>2400?1:size;
    if(key!==focus||requested!==count&&key!==-1){
      focus=key;requested=count;queue=coverWindow(lat,lon).slice(0,count);
      const wanted=(k:number)=>queue.some(c=>c.key===k);
      if(request&&!wanted(request.key)||ready&&!wanted(ready.key))cancel();
      for(const k of retry.keys())if(!wanted(k))retry.delete(k);
      stable=now+260;
    }
    if(!queue.length)return clear();
    let changed=false;
    if(ready){
      while(live.size>=size){
        const discard=[...live.keys()].find(k=>!queue.some(c=>c.key===k))??live.keys().next().value!;
        live.delete(discard);
      }
      live.set(ready.key,ready.data);ready=undefined;changed=true;revision++;
    }
    if(now>=stable&&!request){
      const next=queue.find(c=>!live.has(c.key)&&(retry.get(c.key)??0)<=now);
      const release=next&&budget.take('cover',now,true);
      if(next&&release)void load(next,release,now);
    }
    paused=false;
    return changed;
  }
  function at(lat:number,lon:number):ClassCode|undefined{
    if(!live.size||Math.abs(lat)>=edge)return;
    const x=(wrapLongitude(lon)+180)*n/360,y=yAt(lat),i=Math.floor(x),j=Math.floor(y);
    const cell=live.get(j*n+i);
    const code=cell?.[Math.floor((y-j)*side)*side+Math.floor((x-i)*side)];
    if(code)return code as ClassCode;
  }
  return {toggle,clear,update,at,revision:()=>revision,status:()=>({enabled,waiting:paused,reading:!!request,ready:!!ready,tiles:live.size,
    bytes:live.size*side*side,reads,errors})};
}

export const worldCover=createCover();
export function coverGround(lat:number,lon:number){
  const code=worldCover.at(lat,lon);
  if(!code)return;
  // Bare rock and exposed sand share one class. Retain the local climate
  // to separate them, and keep the coast survey authoritative about water.
  return {kind:code===60&&Math.abs(lat)<37?'sand' as const:ground[code],woods:true};
}
