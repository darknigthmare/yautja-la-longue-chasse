import {earthBudget,type EarthBudget,type ReleaseMapSlot} from './earthBudget.ts';
import {wrapLongitude} from './geo.ts';
import {mapFetch} from './mapCache.ts';
import type {DemPosition} from './planetDemWindow.ts';
import type {DemDetail} from './planetDEM.ts';

// XYZ coordinates refer to pixel centres. Pixel spacing is not an
// estimate of the accuracy of the survey encoded into a Terrarium image.
const size=256,side=2*size,mercatorLimit=85.0511287798066,maxBytes=524288;
const missing=-32768,fade=24,rad=Math.PI/180;
const xOf=(lon:number)=>(180+wrapLongitude(lon))/360;
const yOf=(lat:number)=>(1-Math.asinh(Math.tan(lat*rad))/Math.PI)*.5;
type ReadTile=(x:number,y:number,signal:AbortSignal,zoom:number,file?:File)=>Promise<Float32Array>;
type Mosaic={x:number;y:number;heights:Float32Array;distances:Uint8Array;count:number};
type Window={
  zoom:number;n:number;x:number;y:number;due:number;errors:number;
  active?:Mosaic;pending?:Mosaic|null;
};
const tileID=(n:number,x:number,y:number)=>n*n+y*n+x;

export function terrariumAt(lat:number,lon:number,zoom:number){
  if(!Number.isFinite(lat)||Math.abs(lat)>=mercatorLimit||!Number.isFinite(lon)||
    !Number.isInteger(zoom)||zoom<1||zoom>20)return null;
  const n=2**zoom;
  const x=Math.min(n-1,Math.floor(xOf(lon)*n));
  const y=Math.min(n-1,Math.max(0,Math.floor(yOf(lat)*n)));
  return zoom+'/'+x+'/'+y+'.png';
}

export function indexTerrarium(files:ArrayLike<File>){
  const found=new Map<number,File>();
  const levels=new Set<number>();
  for(let i=0;i<files.length;i++){
    const file=files[i];
    const match=/(?:^|\/)(\d{1,2})[-/](\d{1,7})[-/](\d{1,7})\.png$/i.exec(file.webkitRelativePath||file.name);
    if(!match)continue;
    const zoom=+match[1],x=+match[2],y=+match[3],n=2**zoom;
    if(zoom<1||zoom>20||x>=n||y>=n)throw RangeError('Tuile XYZ hors limites · '+file.name);
    const id=tileID(n,x,y);
    if(found.has(id))throw RangeError('Tuile Terrarium en double · '+zoom+'/'+x+'/'+y);
    if(file.size<24||file.size>maxBytes)throw RangeError('Taille PNG invalide · '+file.name);
    if(found.size>=65536)throw RangeError('Sélectionne au plus 65 536 tuiles Terrarium.');
    levels.add(zoom);
    found.set(id,file);
  }
  if(!found.size)throw RangeError('Tuiles Terrarium attendues au format z/x/y.png ou z-x-y.png.');
  return {files:found,levels:[...levels].sort((a,b)=>a-b)};
}

export function decodeTerrarium(rgba:Uint8ClampedArray) {
  if(rgba.length!==4*size*size)throw new RangeError('Tuile Terrarium incomplète');
  const heights=new Float32Array(size*size);
  for(let i=0,k=0;i<heights.length;i++,k+=4){
    const value=rgba[k]*256+rgba[k+1]+rgba[k+2]/256-32768;
    heights[i]=rgba[k+3]===255&&value>=-12000&&value<=9500?value:missing;
  }
  return heights;
}

async function download(x:number,y:number,signal:AbortSignal,zoom:number) {
  const url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+zoom+'/'+x+'/'+y+'.png';
  const response=await mapFetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',mode:'cors'});
  if(!response.ok||!response.body)throw Error('Tuile Mapzen indisponible');
  const reader=response.body.getReader(),pieces:Uint8Array<ArrayBuffer>[]=[];
  let length=0;
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      length+=value.byteLength;
      if(length>maxBytes){await reader.cancel();throw RangeError('Image Mapzen trop volumineuse');}
      pieces.push(new Uint8Array(value));
    }
  } finally {reader.releaseLock();}
  return new Blob(pieces,{type:'image/png'});
}

async function readTerrarium(x:number,y:number,signal:AbortSignal,zoom:number,file?:File) {
  const blob=file??await download(x,y,signal,zoom);
  signal.throwIfAborted();
  // Reject an unexpected size before decoding, including highly compressed
  // images whose byte count alone does not bound the decoded buffer.
  const header=new DataView(await blob.slice(0,24).arrayBuffer());
  if(header.byteLength!==24||header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||
    header.getUint32(12)!==0x49484452||header.getUint32(16)!==size||header.getUint32(20)!==size){
    throw RangeError('Image Terrarium invalide');
  }
  signal.throwIfAborted();
  const image=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  try {
    const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(size,size):document.createElement('canvas');
    canvas.width=size;canvas.height=size;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    if(!context||!('drawImage' in context)||image.width!==size||image.height!==size)throw RangeError('Tuile Mapzen invalide');
    context.drawImage(image,0,0);
    return decodeTerrarium(context.getImageData(0,0,size,size).data);
  } finally {image.close();}
}

// A single mosaic gives one bilinear surface through all four tiles. Blend
// back to the permanent survey at missing samples and around its perimeter.
function assemble(x:number,y:number,tiles:(Float32Array|undefined)[]):Mosaic|null {
  const count=tiles.filter(Boolean).length;
  if(!count)return null;
  const heights=new Float32Array(side*side).fill(missing),distances=new Uint8Array(heights.length);
  tiles.forEach((tile,index)=>{
    if(!tile)return;
    const offset=(index%2)*size+(index>>1)*size*side;
    for(let j=0;j<size;j++)heights.set(tile.subarray(j*size,(j+1)*size),offset+j*side);
  });
  for(let i=0;i<heights.length;i++){
    distances[i]=heights[i]===missing?0:Math.min(fade,
      i%side?distances[i-1]+1:0,i>=side?distances[i-side]+1:0);
  }
  for(let i=heights.length-1;i>=0;i--){
    distances[i]=Math.min(distances[i],
      (i+1)%side?distances[i+1]+1:0,i+side<heights.length?distances[i+side]+1:0);
  }
  return {x,y,count,heights,distances};
}

function sample(w:Window,m:Mosaic,xPos:number,yPos:number,lat:number,source:string):DemDetail|null {
  const u=((xPos*w.n-m.x+w.n)%w.n)*size-.5,v=(yPos*w.n-m.y)*size-.5;
  if(u<0||u>=side-1||v<0||v>=side-1)return null;
  const x=Math.floor(u),y=Math.floor(v),fx=u-x,fy=v-y;
  let weighted=0,valid=0,confidence=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const index=(y+j)*side+x+i;
    if(m.heights[index]===missing)continue;
    const weight=(j?fy:1-fy)*(i?fx:1-fx);
    weighted+=m.heights[index]*weight;
    valid+=weight;
    confidence+=m.distances[index]*weight;
  }
  if(!valid||!confidence)return null;
  const t=confidence/fade;
  return {height:weighted/valid,weight:t*t*(3-2*t),
    resolutionM:Math.max(.01,Math.round(Math.cos(lat*rad)*40075016.686/(size*w.n)*(w.zoom>15?100:1))/(w.zoom>15?100:1)),source};
}

export function createTerrarium(read:ReadTile=readTerrarium,now=()=>performance.now(),budget?:EarthBudget){
  const cache=new Map<number,Float32Array>();
  let local:ReturnType<typeof indexTerrarium>|undefined;
  let online=false,active=false,reset=false,revision=0,retryAt=0;
  let windows:Window[]=[];
  let source='Mapzen';
  let inFlight:{window:Window;controller:AbortController}|undefined;
  let lastZoom=0,lastX=-1,lastY=-1;

  function select(selection:ArrayLike<File>|'world'|null){
    const indexed=selection&&selection!=='world'?indexTerrarium(selection):undefined;
    inFlight?.controller.abort();
    local=indexed;
    online=selection==='world';
    cache.clear();
    retryAt=0;
    reset=true;
  }
  function toggle(value:boolean){
    if(value!==online||local)select(value?'world':null);
  }

  async function load(w:Window,release?:ReleaseMapSlot) {
    const controller=new AbortController();
    const {signal}=controller;
    inFlight={window:w,controller};
    w.due=Infinity;
    const timeout=setTimeout(()=>controller.abort(),8000);
    const results:(Float32Array|undefined)[]=new Array(4);
    let next=0,expected=0;
    async function worker(){
      while(next<4&&!signal.aborted){
        const i=next++,tx=(w.x+i%2)%w.n,ty=w.y+(i>>1);
        if(ty<0||ty>=w.n)continue;
        const id=tileID(w.n,tx,ty),file=local?.files.get(id);
        if(local&&!file)continue;
        expected++;
        let tile=cache.get(id);
        if(tile)cache.delete(id);
        else {
          try {tile=await read(tx,ty,signal,w.zoom,file);}
          catch {continue;}
          if(signal.aborted||tile.length!==size*size)continue;
        }
        if(cache.size>=12)cache.delete(cache.keys().next().value!);
        cache.set(id,tile);
        results[i]=tile;
      }
    }
    try {
      // A remote window occupies one shared HTTP lane. Local files can
      // still decode two at a time without delaying street or photo traffic.
      if(release)await worker();
      else await Promise.all([worker(),worker()]);
      if(reset||!windows.includes(w))return;
      w.pending=assemble(w.x,w.y,results);
      w.errors=expected-(w.pending?.count??0);
      if(w.errors&&!local){
        w.due=now()+(budget?.offline?5000:30000);
        if(!w.pending)retryAt=w.due;
      }
    } finally {
      clearTimeout(timeout);
      release?.(reset||!windows.includes(w)?'cancelled':w.errors&&!w.pending?'failed':'ok',now());
      inFlight=undefined;
    }
  }

  // Every boundary for a coarser 2 × 2 window lies on a half-tile
  // boundary of the finest level. Replan only on a crossing or tier change.
  function plan(p:DemPosition,time:number){
    const limit=p.agl>30000?9:p.agl>1200?12:!local?14:p.agl>250?15:p.agl>60?17:20;
    const xPos=xOf(p.lon),yPos=yOf(p.lat),scale=2**(limit+1);
    const cellX=Math.floor(xPos*scale),cellY=Math.floor(yPos*scale);
    if(limit===lastZoom&&cellX===lastX&&cellY===lastY)return false;
    lastZoom=limit;lastX=cellX;lastY=cellY;
    const next:Window[]=[];
    for(const zoom of local?.levels??[9,12,14]){
      if(zoom>limit)break;
      const n=2**zoom,x=(Math.floor(xPos*n-.5)+n)%n,y=Math.floor(yPos*n-.5);
      if(local){
        let present=false;
        for(let i=0;i<4;i++){
          const ty=y+(i>>1);
          if(ty>=0&&ty<n&&local.files.has(tileID(n,(x+i%2)%n,ty))){present=true;break;}
        }
        if(!present)continue;
      }
      const prev=windows.find(w=>w.zoom===zoom);
      if(prev&&prev.x===x&&prev.y===y)next.push(prev);
      else next.push({zoom,n,x,y,due:time+(local?0:350),errors:0,active:prev?.active});
    }
    if(next.length>3)next.splice(0,next.length-3);
    if(inFlight&&!next.includes(inFlight.window))inFlight.controller.abort();
    const removed=windows.some(w=>w.active&&!next.some(t=>t.active===w.active));
    windows=next;
    return removed;
  }

  function update(p:DemPosition,occupied=false){
    // On foot the relief follows only where it is already measured, and never moves underfoot.
    if(p.landing||p.onFoot&&(!active||reset))return false;
    let changed=false;
    const available=(online||local)&&p.agl<=110000&&Number.isFinite(p.lon)&&Math.abs(p.lat)<mercatorLimit;
    if(!available&&!reset&&!windows.length)return false;
    if(reset||!available){
      inFlight?.controller.abort();
      changed=windows.some(w=>w.active);
      windows=[];
      lastZoom=0;
      source=local?'Terrarium local':'Mapzen';
      reset=false;
    }
    if(available){
      const time=now();
      const before=p.onFoot?detail(p.lat,p.lon):null;
      // A walker on a tower keeps the finest relief, as one in the street.
      changed=plan(p.onFoot?{...p,agl:0}:p,time)||changed;
      for(const w of windows){
        if(w.pending===undefined)continue;
        if(p.onFoot){
          const old=w.active;w.active=w.pending??undefined;
          const after=detail(p.lat,p.lon);w.active=old;
          if(!before||!after||Math.abs(after.height-before.height)>.04||Math.abs(after.weight-before.weight)>.01)continue;
        }
        changed=changed||!!w.active||!!w.pending;
        w.active=w.pending??undefined;
        w.pending=undefined;
      }
      // With no network only a populated persistent cache may be read.
      if((!occupied||local)&&!inFlight&&time>=retryAt&&(local||!earthBudget.offline||budget?.replay)){
        const w=windows.find(w=>time>=w.due);
        if(w){
          const slot=local?undefined:budget?.take('relief',time,true);
          if(local||!budget||slot)void load(w,slot);
        }
      }
    }
    if(changed){revision++;active=windows.some(w=>w.active);}
    return changed;
  }

  function detail(lat:number,lon:number){
    if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lat)>=mercatorLimit)return null;
    const x=xOf(lon),y=yOf(lat);
    let hit:DemDetail|null=null;
    for(let i=windows.length-1;i>=0;i--){
      const w=windows[i];
      if(!w.active)continue;
      const backup=sample(w,w.active,x,y,lat,source);
      if(!backup)continue;
      if(!hit)hit=backup;
      else {
        const rest=backup.weight*(1-hit.weight),weight=rest+hit.weight;
        hit.height=(hit.height*hit.weight+backup.height*rest)/weight;
        hit.weight=weight;
      }
      if(hit.weight>=1)break;
    }
    return hit;
  }
  function status(){
    let tiles=0,errors=0,bytes=cache.size*size*size*4,pending=false;
    const levels:number[]=[];
    for(const w of windows){
      if(reset)break;
      errors+=w.errors;
      if(w.pending!==undefined)pending=true;
      if(w.pending)bytes+=w.pending.heights.byteLength+w.pending.distances.byteLength;
      if(!w.active)continue;
      tiles+=w.active.count;
      levels.push(w.zoom);
      bytes+=w.active.heights.byteLength+w.active.distances.byteLength;
    }
    return {online,files:local?.files.size??0,tiles,levels,cached:cache.size,bytes,loading:!!inFlight&&!reset,pending:pending||reset,errors};
  }
  return {toggle,select,update,revision:()=>revision,sample:detail,busy:()=>!!inFlight,hasData:()=>active,isLocal:()=>!!local,status};
}
