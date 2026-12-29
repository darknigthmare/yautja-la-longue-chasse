import {changes,damaged,fingerprint,isDigest,SystemVolume,validRoot,type DiskChanges,type Volume} from './systemVolume';

const DATABASE='yautja.spee';
const schema='spee/slot-v2';
export const conflict=()=>new Error('Cet emplacement a changé. Exporte ta session ou recharge la version enregistrée.');
type Slot={current:string;previous:string|null};
type Directory={mission:string;root:Volume|null;retire:string[]};
type SlotKey=[string,string];

export async function seal(mission:string,root:Volume|null,delta:DiskChanges){
  if(!root&&!delta.retire.size)return mission;
  const body=JSON.stringify({root,retire:[...delta.retire],mission});
  return JSON.stringify({schema,body,digest:await fingerprint(body)});
}
// The slot envelope is local to IndexedDB. A file import must always bring
// the actual system records, never references into another slot.
export async function unseal(text:string):Promise<Directory>{
  if(typeof text==='string'&&text.startsWith('{"schema":"'+schema+'",')){
    const {body,digest}=JSON.parse(text);
    if(typeof body!=='string'||!isDigest(digest)||digest!==await fingerprint(body))throw damaged();
    const {mission,root,retire}=JSON.parse(body);
    if(typeof mission!=='string'||root!==null&&!validRoot(root)||!Array.isArray(retire)||!retire.every(isDigest))throw damaged();
    return {mission,root,retire};
  }
  return {mission:text,root:null,retire:[]};
}
function storageError(error:unknown){
  if(error instanceof DOMException&&error.name==='QuotaExceededError')
    return new Error('Espace insuffisant. Exporte la session puis réessaie.');
  return new Error('Stockage SPEE indisponible. Tu peux exporter la session.');
}

async function transaction<T>(
  stores:string[],mode:IDBTransactionMode,run:(tx:IDBTransaction)=>IDBRequest<T>,
):Promise<T>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open(DATABASE,2);
    let blocked=false;
    req.onupgradeneeded=()=>{
      for(const name of ['slots','worlds','staging'])
        if(!req.result.objectStoreNames.contains(name))req.result.createObjectStore(name);
    };
    req.onblocked=()=>{
      blocked=true;
      reject(new Error('Ferme les anciens onglets du SPEE pour mettre à niveau les sauvegardes.'));
    };
    req.onsuccess=()=>{
      if(blocked)req.result.close();else resolve(req.result);
    };
    req.onerror=()=>reject(storageError(req.error));
  }).catch(error=>{throw error instanceof Error&&!(error instanceof DOMException)?error:storageError(error);});
  try{
    return await new Promise<T>((resolve,reject)=>{
      const tx=db.transaction(stores,mode);
      try{
        const request=run(tx);
        tx.oncomplete=()=>resolve(request.result);
        tx.onabort=()=>reject(storageError(tx.error));
      }catch(error){
        reject(storageError(error));tx.abort();
      }
    });
  }finally{db.close();}
}
const range=(key:string[])=>IDBKeyRange.bound(key,[...key,[]]);
export function readSlot(key:SlotKey){
  return transaction<Slot|undefined>(['slots'],'readonly',tx=>tx.objectStore('slots').get(key));
}
export function listSlots(profile:string){
  return transaction(['slots'],'readonly',tx=>tx.objectStore('slots').getAllKeys(range([profile])));
}
export function disk(key:SlotKey){
  return new SystemVolume(hash=>transaction(['worlds'],'readonly',tx=>tx.objectStore('worlds').get([...key,hash])));
}
function write(tx:IDBTransaction,key:SlotKey,delta:DiskChanges,deletions:Iterable<string>){
  const blocks=tx.objectStore('worlds');
  for(const hash of deletions)blocks.delete([...key,hash]);
  for(const [hash,text] of delta.put)blocks.put(text,[...key,hash]);
}

/** One compare-and-swap for the current root, its backup and new blocks.
 * Retire only paths made obsolete on the PREVIOUS save. A failure at any
 * point keeps both readable versions and all of their blocks together. */
export async function commit(key:SlotKey,expected:string|null,current:string,
  delta=changes(),retire:string[]=[],staged=false){
  let failure:Error|undefined;
  await transaction(['slots','worlds','staging'],'readwrite',tx=>{
    const slots=tx.objectStore('slots');
    const req=slots.get(key);
    req.onsuccess=()=>{
      const row=req.result;
      if(expected===null?row!==undefined:row?.current!==expected){
        failure=conflict();return;
      }
      try{
        if(expected!==current){
          write(tx,key,delta,retire);
          slots.put({current,previous:expected} satisfies Slot,key);
          if(staged)tx.objectStore('staging').delete(key);
        }
      }catch(error){
        failure=storageError(error);
        tx.abort();
      }
    };
    return req;
  }).catch(error=>{throw failure??error;});
  if(failure)throw failure;
}

/** A large import is revalidated in bounded batches under a fresh UUID.
 * It remains invisible until the footer and the mission are both accepted. */
export function stage(key:SlotKey,delta:DiskChanges){
  return transaction(['worlds','staging'],'readwrite',tx=>{
    write(tx,key,delta,delta.retire);
    return tx.objectStore('staging').put(Date.now(),key);
  });
}
function erase(tx:IDBTransaction,key:SlotKey){
  tx.objectStore('worlds').delete(range(key));
  tx.objectStore('staging').delete(key);
}
export function discardStage(key:SlotKey){
  return transaction(['worlds','staging'],'readwrite',tx=>{
    const req=tx.objectStore('staging').get(key);
    req.onsuccess=()=>{if(req.result!==undefined)erase(tx,key);};
    return req;
  });
}
export function cleanStages(profile:string){
  return transaction(['worlds','staging'],'readwrite',tx=>{
    const req=tx.objectStore('staging').openCursor(range([profile]));
    req.onsuccess=()=>{
      const c=req.result;
      if(!c)return;
      if(c.value<Date.now()-86400_000)erase(tx,c.key as SlotKey);
      c.continue();
    };
    return req;
  });
}
