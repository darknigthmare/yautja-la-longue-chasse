import index from './data/surfaceWater.json' with {type:'json'};
import {earthPages,worldRelief} from './earthRelief2022.ts';
import {wrapLongitude} from './geo.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import {mapBytes} from './mapCache.ts';
import type {DemPosition} from './planetDemWindow.ts';
import type {LatLon} from './planetGeodesy.ts';

type Meta={file:string;size:number;sha256:string;raw:number;details:number};
const {side,step,north,west,cols,rows}=index;
const files:Record<number,Meta>=index.files;
const records=side*side,plane=records/8,width=side*cols,height=side*rows;
const bundles=side/8,patchLimit=Math.max(...Object.values(files).map(v=>v.details));
const memory=plane+bundles*bundles+(side+1)*4+patchLimit*6;
const wet=1,dry=2,mixed=wet|dry,detailed=4;
const invalid=()=>new Error('Relevé des eaux incomplet');
const sector=(x:number,y:number)=>y<0||y>=height?-1:Math.floor(y/side)*cols+Math.floor(x/side);
const wrap=(x:number,n:number)=>x<0?x+n:x>=n?x-n:x;
const base=4*step,rad=Math.PI/180;
const xOf=(lon:number)=>Math.min(width-1,Math.floor((wrapLongitude(lon)-west)/base));
const yOf=(lat:number)=>Math.floor((north-lat)/base);
export const waterSector=(lat:number,lon:number)=>sector(xOf(lon),yOf(lat));
export const surfaceWaterCredit={source:'Source: EC JRC/Google',credit:index.credit,reference:index.reference};
export const waterRange=128;
export type WaterPage={length:number;byteLength:number;bits:Uint8Array;flags:Uint8Array;
  starts:Uint32Array;columns:Uint16Array;patterns:Uint16Array};

// The dense layer costs one bit per 4 × 4 square. Only shoreline patterns
// consume extra space. The row table is rebuilt here, never read as pointers.
function* unpack(raw:Uint8Array,details:number){
  if(!Number.isInteger(details)||details<0||details>patchLimit||
      raw.length<plane+3*details||raw.length>plane+6*details)throw invalid();
  const bits=raw.slice(0,plane),flags=new Uint8Array(bundles*bundles);
  for(let j=0;j<bundles;j++){
    const offset=j*bundles;
    for(let i=8*offset;i<8*(offset+bundles);i+=bundles){
      for(let x=0;x<bundles;x++){
        const v=bits[i+x];
        flags[offset+x]|=v===0?dry:v===255?wet:mixed;
      }
    }
    if((j&31)===31)yield;
  }
  const starts=new Uint32Array(side+1),columns=new Uint16Array(details),patterns=new Uint16Array(details);
  let i=plane,address=-1;
  for(let k=0;k<details;k++){
    let skip=0,shift=0,part:number;
    do{
      if(shift>21||i>=raw.length-2)throw invalid();
      part=raw[i++];skip|=(part&127)<<shift;shift+=7;
    }while(part&128);
    const word=raw[i++]|raw[i++]<<8;
    if(!skip||!part||!word||word===65535||(address+=skip)>=records)throw invalid();
    const x=address%side,y=(address-x)/side;
    flags[(y>>3)*bundles+(x>>3)]|=detailed|mixed;
    starts[y+1]++;columns[k]=x;patterns[k]=word;
    if((k&16383)===16383)yield;
  }
  if(i!==raw.length)throw invalid();
  for(let j=0;j<side;j++)starts[j+1]+=starts[j];
  const byteLength=bits.byteLength+flags.byteLength+starts.byteLength+columns.byteLength+patterns.byteLength;
  return {length:records,byteLength,bits,flags,starts,columns,patterns};
}
export function readWater(raw:Uint8Array,details:number):WaterPage{
  const parser=unpack(raw,details);
  for(;;){
    const value=parser.next();
    if(value.done)return value.value;
  }
}

export async function decodeWater(blob:Blob,id:number,signal:AbortSignal){
  const meta=files[id];
  if(!meta||blob.size!==meta.size)throw invalid();
  signal.throwIfAborted();
  const stream=blob.stream().pipeThrough(new DecompressionStream('deflate'),{signal});
  const data=await mapBytes(stream,meta.raw);
  if(data.length!==meta.raw)throw invalid();
  const parser=unpack(data,meta.details);
  let until=performance.now()+2;
  for(;;){
    signal.throwIfAborted();
    const value=parser.next();
    if(value.done)return value.value;
    if(performance.now()>until){
      await new Promise(resolve=>setTimeout(resolve,0));
      until=performance.now()+2;
    }
  }
}

export function waterWindow(p:LatLon){
  const pad=24000/110000,k=Math.max(.16,Math.cos(p.lat*rad)),ids=new Set<number>();
  for(const a of [0,pad,-pad])for(const b of [0,pad/k,-pad/k]){
    const id=waterSector(p.lat+a,p.lon+b);
    if(files[id])ids.add(id);
  }
  return [...ids];
}

const flagAt=(p:WaterPage,x:number,y:number)=>p.flags[(y>>3)*bundles+(x>>3)];
function word(p:WaterPage,x:number,y:number){
  if(flagAt(p,x,y)&detailed){
    let lo=p.starts[y],hi=p.starts[y+1];
    while(lo<hi){
      const i=(hi+lo)>>1,k=p.columns[i];
      if(k===x)return p.patterns[i];
      if(k<x)lo=i+1;else hi=i;
    }
  }
  return p.bits[y*bundles+(x>>3)]&(1<<(x&7))?65535:0;
}
const fromDisk=async(id:number,signal:AbortSignal)=>decodeWater(await reliefBytes(files[id],signal),id,signal);

/** Signed distances at the original pixel centres. The nearest point of
 * another wet/dry square is measured in WGS84 metres, including diagonals.
 * Bilinear reconstruction avoids hard steps at the quantised boundary.
 * No 16× expansion of the regional bitmap. Keep small on-demand fields. */
export function createSurfaceWater(load=fromDisk){
  const cache=earthPages(load,records,memory,id=>!!files[id],waterWindow);
  const fields=new Map<number,Float32Array>();
  let version=0;
  function reset(){
    fields.clear();version=cache.revision();
  }
  function flags(x:number,y:number){
    x=wrap(x,width);
    const data=cache.page(sector(x,y));
    return data?flagAt(data,x%side,y%side):0;
  }
  function pattern(x:number,y:number){
    x=wrap(x,width);
    const data=cache.page(sector(x,y));
    return data?word(data,x%side,y%side):-1;
  }
  function nearby(x:number,y:number){
    // Retire approximate lines only near positive observations. A completely
    // unobserved, frozen or clouded river keeps its original cartography.
    for(let j=-8;j<=8;j+=8)for(let i=-8;i<=8;i+=8)if(flags(x+i,y+j)&wet)return true;
    return false;
  }
  function signed(u:number,v:number,fallback:number){
    u=wrap(u,width*4);
    const x=u>>2,y=v>>2;
    const block=pattern(x,y);
    if(block<0)return fallback;
    const negative=!!(block&(1<<((v&3)*4+(u&3))));
    const key=(y>>3)*(width>>3)+(x>>3),slot=(v&31)*32+(u&31);
    let known=fields.get(key);
    if(known&&known[slot])return known[slot];
    if(!known){
      if(fields.size>=192)fields.delete(fields.keys().next().value!);
      fields.set(key,known=new Float32Array(1024));
    }
    const cos=Math.cos((north-(v+.5)*step)*rad),s=1-.00669437999014*(1-cos*cos);
    const dx=111319.49079327358*step*cos/Math.sqrt(s),dy=110574.27582159436*step/(s*Math.sqrt(s));
    let distance=waterRange*waterRange;
    const reach=Math.ceil(waterRange/(4*dx)),across=u+.5,down=v+.5;
    for(let j=y-2;j<=y+2;j++){
      const b=dy*Math.max(0,4*j-down,down-4*(j+1)),bb=b*b;
      if(bb>=distance)continue;
      for(let i=x-reach;i<=x+reach;i++){
        const a=dx*Math.max(0,4*i-across,across-4*(i+1));
        if(a*a+bb>=distance)continue;
        const w=i===x&&j===y?block:pattern(i,j);
        if(w<0)continue;
        const other=negative?65535^w:w;
        if(other===65535){distance=a*a+bb;continue;}
        for(let mask=other;mask;mask&=mask-1){
          const bit=31-Math.clz32(mask&-mask);
          const cx=dx*Math.max(0,Math.abs(4*i+(bit&3)-u)-.5);
          const cy=dy*Math.max(0,Math.abs(4*j+(bit>>2)-v)-.5);
          distance=Math.min(distance,cx*cx+cy*cy);
        }
      }
    }
    known[slot]=(negative?-1:1)*Math.sqrt(distance);
    return known[slot];
  }
  function sample(lat:number,lon:number){
    if(!cache.hasData())return;
    const px=(wrapLongitude(lon)-west)/step,py=(north-lat)/step;
    const x=Math.min(width-1,Math.floor(px/4)),y=Math.floor(py/4);
    const data=cache.page(sector(x,y));
    if(!data)return;
    const cx=x%side,cy=y%side,info=flagAt(data,cx,cy);
    const w=word(data,cx,cy);
    const span=w&&w!==65535?1:4;
    const inside=!!(w&(1<<((Math.floor(py)&3)*4+(Math.floor(px)&3))));
    const polarity=inside?-waterRange:waterRange;
    const u=px-.5,v=py-.5,i=Math.floor(u),j=Math.floor(v);
    // Far from a transition, avoid the distance field and all trigonometry.
    if((info&mixed)!==mixed){
      const across=Math.abs(lat)<57?10:Math.abs(lat)<70?15:28;
      let edge=false;
      const a=px%32<across?-8:0,b=px%32>32-across?8:0;
      const c=py%32<6?-8:0,d=py%32>26?8:0;
      for(let m=c;m<=d;m+=8)for(let n=a;n<=b;n+=8){
        if((m||n)&&flags(x+n,y+m)&(inside?dry:wet))edge=true;
      }
      if(!edge)return {shore:polarity,span};
    }
    const a=signed(i,j,polarity),b=signed(i+1,j,polarity);
    const c=signed(i,j+1,polarity),d=signed(i+1,j+1,polarity);
    const p=a+(u-i)*(b-a),q=c+(u-i)*(d-c);
    return {shore:p+(v-j)*(q-p),span};
  }
  function update(p:DemPosition,now=performance.now()){
    const changed=cache.update(p.agl>210000?{...p,agl:Infinity}:p,now);
    if(version!==cache.revision())reset();
    return changed;
  }
  return {...cache,update,sample,pattern,nearby,
    close(){cache.close();reset();},
    covers:(lat:number,lon:number)=>!!cache.page(waterSector(lat,lon))&&nearby(xOf(lon),yOf(lat)),
    available:(lat:number,lon:number)=>!!files[waterSector(lat,lon)],
    loaded:(lat:number,lon:number)=>!!cache.page(waterSector(lat,lon)),
    status:()=>({...cache.status(),fields:fields.size,fieldBytes:fields.size*4096})};
}
export const surfaceWater=createSurfaceWater();
export function updateSurfaceWater(p:DemPosition,now=performance.now()){
  if(!hasReliefFiles()||worldRelief.status().loading)return false;
  return surfaceWater.update(p,now);
}
