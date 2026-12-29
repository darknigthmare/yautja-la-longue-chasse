import {mapBytes,mapFetch,mapRange} from './mapCache.ts';
import {vectorLimit} from './planetVector.ts';

const recent='2026-12-16.0';
const index='https://stac.overturemaps.org/catalog.json';
const host='https://tiles.overturemaps.org/';
const invalid=()=>new RangeError('Secteur de bâtiments Overture illisible');
const eof=2**48;
const valid=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<eof;
const full=2**14;

/** Archive PMTiles v3. Buildings in this service are published up to z14.
 * Transform a Web Mercator cell to an offset in its zoom's Hilbert curve. */
export function buildingId(x:number,y:number){
  if(![x,y].every(v=>Number.isInteger(v)&&v>=0&&v<full))throw invalid();
  let n=(full*full-1)/3;
  for(let size=full/2;size>=1;size/=2){
    const east=(x&size)?1:0,south=(y&size)?1:0;
    n+=size*size*((3*east)^south);
    if(!south){
      if(east){x=size-1-x;y=size-1-y;}
      [x,y]=[y,x];
    }
  }
  return n;
}
type Entry={id:number;run:number;size:number;start:number};
type Header={leaf:number;leaves:number;data:number;bytes:number;directory:Entry[]};
type Reader=(url:string,start:number,size:number,signal:AbortSignal)=>Promise<Uint8Array>;
async function expand(raw:Uint8Array,signal:AbortSignal,limit:number){
  signal.throwIfAborted();
  const stream=new Blob([new Uint8Array(raw)]).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes=await mapBytes(stream,limit);
  signal.throwIfAborted();
  return bytes;
}
export function archiveEntries(bytes:Uint8Array){
  let at=0,id=0;
  function integer(){
    let n=0,factor=1;
    for(let i=0;i<8;i++){
      if(at>=bytes.length)throw invalid();
      const b=bytes[at++];
      n+=factor*(b&127);
      if(b<128&&valid(n))return n;
      factor*=128;
    }
    throw invalid();
  }
  const count=integer();
  if(count>32768||count*4>=bytes.length||!count)throw invalid();
  const list:Entry[]=[];
  for(let i=0;i<count;i++){
    const delta=integer();
    if(!delta&&i||!valid(id+=delta))throw invalid();
    list.push({id,run:0,size:0,start:0});
  }
  for(const entry of list)entry.run=integer();
  for(const entry of list)entry.size=integer();
  for(let i=0;i<count;i++){
    const entry=list[i],offset=integer();
    entry.start=!offset&&i?list[i-1].start+list[i-1].size:offset-1;
    if(!entry.size||!valid(entry.start)||!valid(entry.start+entry.size))throw invalid();
  }
  if(at!==bytes.length)throw invalid();
  return list;
}
function find(entries:Entry[],id:number){
  let a=0,b=entries.length;
  while(a<b){
    const mid=(a+b)>>>1;
    if(entries[mid].id>id)b=mid;else a=mid+1;
  }
  if(!a)return;
  const entry=entries[a-1];
  if(!entry.run||entry.id+entry.run>id)return entry;
}
export async function archiveHeader(data:Uint8Array,signal:AbortSignal):Promise<Header>{
  if(data.length!==16384||new TextDecoder().decode(data.subarray(0,7))!=='PMTiles'||data[7]!==3||
    data[97]!==2||data[98]!==2||data[99]!==1||data[100]>14||data[101]<14)throw invalid();
  const fields=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const number=(at:number)=>Number(fields.getBigUint64(at,true));
  const root=number(8),size=number(16),leaf=number(40),leaves=number(48),start=number(56),bytes=number(64);
  if(![root,size,leaf,leaves,start,bytes,leaf+leaves,start+bytes].every(valid)||
    root<127||root+size>data.length||start<root+size||!bytes)throw invalid();
  const plain=await expand(data.subarray(root,root+size),signal,1024*1024);
  return {leaf,leaves,data:start,bytes,directory:archiveEntries(plain)};
}

export function latestRelease(catalog:unknown){
  if(!catalog||typeof catalog!=='object'||!('links'in catalog)||!Array.isArray(catalog.links))return recent;
  const dates:string[]=[];
  for(const link of catalog.links){
    if(link?.rel!=='child'||typeof link.href!=='string')continue;
    const match=/^https:\/\/stac\.overturemaps\.org\/(20\d\d-[01]\d-[0-3]\d\.\d{1,2})\/catalog\.json$/.exec(link.href);
    if(match)dates.push(match[1]);
  }
  return dates.sort().at(-1)??recent;
}
async function edition(signal:AbortSignal){
  try{
    const reply=await mapFetch(index,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'},{fresh:true});
    const bytes=await mapBytes(reply.body,256*1024);
    return latestRelease(JSON.parse(new TextDecoder().decode(bytes)));
  }catch{signal.throwIfAborted();return recent;}
}

/** One edition per session. At most one root and six leaf directories in RAM.
 * Never fetch the archive itself, including on an origin without range support. */
export function overtureArchive(read:Reader=mapRange,catalog=edition){
  let release:string|undefined,header:Header|undefined;
  const cache=new Map<number,Entry[]>();
  async function tile(x:number,y:number,signal:AbortSignal){
    const id=buildingId(x,y);
    release??=await catalog(signal);
    if(!/^20\d\d-[01]\d-[0-3]\d\.\d{1,2}$/.test(release))throw invalid();
    const url=host+release+'/buildings.pmtiles';
    header??=await archiveHeader(await read(url,0,16384,signal),signal);
    let list=header.directory;
    for(let depth=0;depth<4;depth++){
      signal.throwIfAborted();
      const next=find(list,id);
      if(!next)return;
      const {start,size}=next;
      if(next.run){
        if(size>2*1024*1024||start+size>header.bytes)throw invalid();
        return expand(await read(url,header.data+start,size,signal),signal,vectorLimit);
      }
      if(start+size>header.leaves||size>256*1024)throw invalid();
      let page=cache.get(start);
      if(!page){
        const packed=await read(url,header.leaf+start,size,signal);
        page=archiveEntries(await expand(packed,signal,1024*1024));
        if(cache.size>=6)cache.delete(cache.keys().next().value!);
        cache.set(start,page);
      }
      list=page;
    }
    throw invalid();
  }
  return {tile,status:()=>({release,pages:cache.size}),clear(){header=release=undefined;cache.clear();}};
}
