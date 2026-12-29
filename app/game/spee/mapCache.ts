/** Pieces of map already seen stay on this device: the next visit asks the services for nothing, and a place once walked opens without a network. */
export const MAP_CACHE='yautja-spee-cartes-v1';
/** About 150 MB at the usual weight of a tile; the oldest leave first. */
export const MAP_CACHE_TILES=900;
export async function mapBytes(stream:ReadableStream<Uint8Array>|null,max:number) {
  if(!stream)throw Error('Tuile absente');
  const reader=stream.getReader();
  const parts:Uint8Array[]=[];
  let length=0;
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      length+=value.byteLength;
      if(length>max)throw RangeError('Tuile trop grande');
      parts.push(value);
    }
  }finally{await reader.cancel().catch(()=>{});}
  const data=new Uint8Array(length);
  let i=0;
  for(const part of parts){data.set(part,i);i+=part.length;}
  return data;
}

type Shelf=Pick<Cache,'match'|'put'|'keys'|'delete'>;
let shelf:Promise<Shelf|null>|undefined,written=0,tiles:number|undefined,checking=false,hits=0;
let origin:CacheStorage|undefined;
async function open(){
  try{
    if(typeof caches==='undefined')return null;
    if(origin!==caches){
      origin=caches;tiles=undefined;
      shelf=origin.open(MAP_CACHE);
    }
    return await shelf??null;
  }catch{return null;}
}

const offline=()=>typeof navigator!=='undefined'&&navigator.onLine===false;
const missing=()=>new Error('Tuile absente du cache hors connexion');
/** Only schedule reads when this origin has actual cached maps. A cold
 * start in a local folder must not retry hundreds of absent URLs. */
export function hasStoredMaps(){
  if(tiles===undefined&&!checking){
    checking=true;
    void open().then(async store=>{
      try{tiles=store?(await store.keys()).length:0;}catch{tiles=0;}
      finally{checking=false;}
    });
  }
  return (tiles??0)>0;
}
export function cacheOverview(){return {stored:tiles,hits,capacity:MAP_CACHE_TILES};}

async function keep(store:Shelf,url:string,copy:Response,max:number){
  try{
    await store.put(url,copy);
    tiles=Math.min(max,(tiles??0)+1);
    if(written++%24)return;
    const all=await store.keys();
    for(const old of all.slice(0,Math.max(0,all.length-max)))await store.delete(old);
    tiles=Math.min(all.length,max);
  }catch{/* No room left, or a private window: the tile is simply asked for again next time. */}
}

/**
 * `fetch`, with what was kept from earlier visits. A tile never changes at its address, so the kept one is enough.
 * @param fresh for an address whose content changes (a catalogue): the network first, the kept one without it.
 */
export async function mapFetch(url:string,init:RequestInit,{fresh=false,store=undefined as Shelf|null|undefined,max=MAP_CACHE_TILES}={}):Promise<Response>{
  const own=store===undefined?await open():store,known=async()=>{try{return await own?.match(url);}catch{return undefined;}};
  init.signal?.throwIfAborted();
  if(!fresh||offline()){
    const kept=await known();init.signal?.throwIfAborted();
    if(kept){hits++;return kept;}
    if(offline())throw missing();
  }
  let answer:Response;
  try{answer=await fetch(url,init);}
  catch(error){
    const kept=fresh&&!init.signal?.aborted?await known():undefined;
    if(kept)return kept;
    throw error;
  }
  if(answer.ok&&own&&Number(answer.headers.get('Content-Length')??0)<=2*1024*1024)
    void keep(own,url,answer.clone(),max);
  return answer;
}

/** Cache API refuses 206 responses. Only store a complete, validated range
 * under a private segment key. Never clone a response to an ignored Range. */
export async function mapRange(url:string,start:number,size:number,signal:AbortSignal){
  if(!Number.isSafeInteger(start)||start<0||!Number.isInteger(size)||size<=0||size>4*1024*1024||
    !Number.isSafeInteger(start+size))throw RangeError('Plage invalide');
  const end=start+size-1,key=url+'?segment='+start+'-'+end,store=await open();
  if(store){
    try{
      const cached=await store.match(key);
      if(cached){
        const body=await mapBytes(cached.body,size);
        if(body.length===size){signal.throwIfAborted();hits++;return body;}
      }
    }catch{signal.throwIfAborted();}
  }
  signal.throwIfAborted();
  if(offline())throw missing();
  const r=await fetch(url,{headers:{Range:'bytes='+start+'-'+end},signal,credentials:'omit',
    referrerPolicy:'no-referrer',redirect:'error'});
  const header=r.headers.get('Content-Range');
  if(r.status!==206||!header?.startsWith('bytes '+start+'-'+end+'/')){
    await r.body?.cancel().catch(()=>{});
    throw Error('Réponse partielle attendue');
  }
  const data=await mapBytes(r.body,size);
  signal.throwIfAborted();
  if(data.length!==size)throw Error('Segment tronqué');
  if(store&&size<=1024*1024)void keep(store,key,new Response(data),MAP_CACHE_TILES);
  return data;
}

/** A provider may return a much larger array than the actual measurements.
 * Validate the input first. Cache only the compact survey, under a versioned
 * local key, and validate both its size and its contents on the way back. */
export async function mapSurvey(
  url:string,key:string,signal:AbortSignal,max:number,expected:number,
  compact:(bytes:Uint8Array)=>Promise<Uint8Array<ArrayBuffer>>,valid:(bytes:Uint8Array)=>boolean,
){
  if(!(expected>0&&expected<=max&&max<=1024*1024))throw RangeError('Dimensions du relevé incorrectes');
  const store=await open();
  if(store){
    try{
      const cached=await store.match(key);
      if(cached){
        const body=await mapBytes(cached.body,expected);
        signal.throwIfAborted();
        if(body.length===expected&&valid(body)){hits++;return body;}
      }
    }catch{signal.throwIfAborted();}
  }
  signal.throwIfAborted();
  if(offline())throw missing();
  const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(r.status!==200||Number(r.headers.get('Content-Length')??0)>max){
    await r.body?.cancel().catch(()=>{});
    throw Error('Relevé de surface indisponible');
  }
  const bytes=await mapBytes(r.body,max);
  signal.throwIfAborted();
  const packed=await compact(bytes);
  signal.throwIfAborted();
  if(packed.length!==expected||!valid(packed))throw RangeError('Relevé incomplet');
  if(store)void keep(store,key,new Response(packed),MAP_CACHE_TILES);
  return packed;
}
