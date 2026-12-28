/** Pieces of map already seen stay on this device: the next visit asks the services for nothing, and a place once walked opens without a network. */
export const MAP_CACHE='yautja-spee-cartes-v1';
/** About 150 MB at the usual weight of a tile; the oldest leave first. */
export const MAP_CACHE_TILES=900;
type Shelf=Pick<Cache,'match'|'put'|'keys'|'delete'>;
let shelf:Promise<Shelf|null>|undefined,written=0;
const open=()=>shelf??=(async()=>{try{return typeof caches==='undefined'?null:await caches.open(MAP_CACHE);}catch{return null;}})();

async function keep(store:Shelf,url:string,copy:Response,max:number){
  try{
    await store.put(url,copy);
    if(written++%24)return;
    const all=await store.keys();
    for(const old of all.slice(0,Math.max(0,all.length-max)))await store.delete(old);
  }catch{/* No room left, or a private window: the tile is simply asked for again next time. */}
}

/**
 * `fetch`, with what was kept from earlier visits. A tile never changes at its address, so the kept one is enough.
 * @param fresh for an address whose content changes (a catalogue): the network first, the kept one without it.
 */
export async function mapFetch(url:string,init:RequestInit,{fresh=false,store=undefined as Shelf|null|undefined,max=MAP_CACHE_TILES}={}):Promise<Response>{
  const own=store===undefined?await open():store,known=async()=>{try{return await own?.match(url);}catch{return undefined;}};
  if(!fresh){const kept=await known();if(kept){init.signal?.throwIfAborted();return kept;}}
  let answer:Response;
  try{answer=await fetch(url,init);}
  catch(error){
    const kept=fresh&&!init.signal?.aborted?await known():undefined;
    if(kept)return kept;
    throw error;
  }
  if(answer.ok&&own)void keep(own,url,answer.clone(),max);
  return answer;
}
