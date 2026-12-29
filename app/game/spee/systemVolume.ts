import type {SystemPage} from './systemMemory';

/**
 * An immutable B+ tree per save slot. Pages are addressed by their digest.
 * A departure changes only the touched paths. The old root still sees the
 * previous world even after a crash, without a second copy of the galaxy.
 */
export const FANOUT=32;
export const PAGE_LIMIT=1024*1024;
type Ref=[end:string, hash:string, count:number, bytes:number];
export type Volume={depth:number;index:Ref};
export type DiskChanges={put:Map<string,string>;retire:Set<string>};
export type PageInfo={id:string;bytes:number};
const utf8=new TextEncoder();
const natural=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0;
const address=(s:unknown)=>typeof s==='string'&&/^[a-zA-Z0-9._:-]{1,128}$/.test(s);
export const isDigest=(s:unknown):s is string=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
export const damaged=()=>new Error('Mémoire des mondes illisible. La descente est suspendue et les traces sont conservées.');
export async function fingerprint(text:string){
  if(!globalThis.crypto?.subtle)throw new Error('Utilise HTTPS ou localhost pour vérifier les sauvegardes SPEE.');
  const hash=await crypto.subtle.digest('SHA-256',utf8.encode(text));
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
function validRef(v:unknown):v is Ref{
  return Array.isArray(v)&&v.length===4&&address(v[0])&&isDigest(v[1])&&natural(v[2])&&natural(v[3]);
}
export function validRoot(v:Volume){
  return !!v&&Object.keys(v).length===2&&natural(v.depth)&&v.depth<=32&&validRef(v.index);
}
export function changes():DiskChanges{return {put:new Map(),retire:new Set()};}
function totals(list:Ref[]){
  let count=0,bytes=0;
  for(const entry of list){count+=entry[2];bytes+=entry[3];}
  if(!natural(count)||!natural(bytes))throw damaged();
  return {count,bytes};
}
export function volumeInfo(v:Volume|null){
  return {count:v?.index[2]??0,bytes:v?.index[3]??0};
}

type GetBlock=(hash:string)=>Promise<unknown>;
export class SystemVolume {
  // Bounded cache of authenticated directory nodes only. Never keep a planet
  // or its terrain buffers alive here. Read the actual world on approach.
  private directory=new Map<string,Ref[]>();
  private readonly read:GetBlock;
  constructor(read:GetBlock){this.read=read;}
  private async block(hash:string,limit:number){
    const text=await this.read(hash);
    if(typeof text!=='string'||text.length>limit||await fingerprint(text)!==hash)throw damaged();
    return text;
  }
  private async children(ref:Ref,depth:number):Promise<Ref[]>{
    const hit=this.directory.get(ref[1]);
    if(hit)return hit;
    const text=await this.block(ref[1],16384);
    let list:Ref[];
    try{list=JSON.parse(text);}catch{throw damaged();}
    if(!Array.isArray(list)||!list.length||list.length>FANOUT||
      !list.every((v,i)=>validRef(v)&&(!i||v[0]>list[i-1][0])&&(depth>1||v[2]===1&&v[3]<=PAGE_LIMIT)))throw damaged();
    const {count,bytes}=totals(list);
    if(count!==ref[2]||bytes!==ref[3]||list.at(-1)![0]!==ref[0])throw damaged();
    if(this.directory.size>=64)this.directory.delete(this.directory.keys().next().value!);
    this.directory.set(ref[1],list);
    return list;
  }
  private async page(r:Ref):Promise<SystemPage>{
    const text=await this.block(r[1],PAGE_LIMIT);
    let p:SystemPage;
    try{p=JSON.parse(text);}catch{throw damaged();}
    if(!p||p.system!==r[0]||utf8.encode(text).length!==r[3])throw damaged();
    return p;
  }
  async get(root:Volume|null,id:string):Promise<SystemPage|undefined>{
    if(!root||!address(id)||root.index[0]<id)return;
    let r=root.index;
    for(let d=root.depth;d>0;d--){
      const next=(await this.children(r,d)).find(v=>v[0]>=id);
      if(!next)throw damaged();
      r=next;
    }
    if(r[0]===id)return this.page(r);
  }
  /** Ranges are by rank, so opening the last page costs as little as the first. */
  private async *range(r:Ref,depth:number,start:number,limit:number):AsyncGenerator<Ref>{
    for(const entry of await this.children(r,depth)){
      if(limit<=0)return;
      if(start>=entry[2]){start-=entry[2];continue;}
      const take=Math.min(entry[2]-start,limit);
      if(depth===1)yield entry;
      else yield* this.range(entry,depth-1,start,take);
      start=0;limit-=take;
    }
  }
  async list(root:Volume|null,start=0,limit=24){
    const result:PageInfo[]=[];
    if(root&&Number.isSafeInteger(start)&&start>=0&&Number.isSafeInteger(limit)&&limit>0)
      for await(const ref of this.range(root.index,root.depth,start,Math.min(limit,64)))result.push({id:ref[0],bytes:ref[3]});
    return result;
  }
  async *pages(root:Volume|null){
    if(!root)return;
    for await(const ref of this.range(root.index,root.depth,0,root.index[2]))yield await this.page(ref);
  }
  /** Prepare changes outside the IndexedDB transaction. An async crypto call
   * inside a write transaction would let the browser commit a partial tree. */
  async edit(root:Volume|null,added:SystemPage[],removed:ReadonlySet<string>){
    const delta=changes();
    if(!added.length&&!removed.size)return {root,delta};
    const edits=new Map<string,Ref|null>();
    for(const id of removed)edits.set(id,null);
    for(const page of added){
      if(!address(page.system)||edits.has(page.system))throw damaged();
      const text=JSON.stringify(page),bytes=utf8.encode(text).length;
      if(bytes>PAGE_LIMIT)throw damaged();
      const hash=await fingerprint(text);
      delta.put.set(hash,text);
      edits.set(page.system,[page.system,hash,1,bytes]);
    }
    async function pack(rows:Ref[]){
      const out:Ref[]=[];
      const groups=Math.ceil(rows.length/FANOUT);
      for(let i=0;i<groups;i++){
        const entries=rows.slice(Math.floor(i*rows.length/groups),Math.floor((i+1)*rows.length/groups));
        const text=JSON.stringify(entries),hash=await fingerprint(text),{count,bytes}=totals(entries);
        delta.put.set(hash,text);
        out.push([entries.at(-1)![0],hash,count,bytes]);
      }
      return out;
    }
    const replace=async(ref:Ref|undefined,depth:number,keys:string[]):Promise<Ref[]>=>{
      const list=ref?await this.children(ref,depth):[];
      const next:Ref[]=[];
      let changed=false;
      if(depth===1){
        const leaves=new Map(list.map(r=>[r[0],r]));
        for(const id of keys){
          const old=leaves.get(id),item=edits.get(id);
          if(old?.[1]===item?.[1]){
            if(old)delta.put.delete(old[1]);
            continue;
          }
          changed=true;
          if(old)delta.retire.add(old[1]);
          if(item)leaves.set(id,item);else leaves.delete(id);
        }
        next.push(...Array.from(leaves.values()).sort((a,b)=>a[0]<b[0]?-1:1));
      }else{
        let at=0;
        for(const child of list){
          const begin=at;
          while(at<keys.length&&(child===list.at(-1)||keys[at]<=child[0]))at++;
          if(begin===at){next.push(child);continue;}
          const rows=await replace(child,depth-1,keys.slice(begin,at));
          if(rows.length!==1||rows[0]!==child)changed=true;
          next.push(...rows);
        }
      }
      if(!changed)return ref?[ref]:[];
      if(ref)delta.retire.add(ref[1]);
      return pack(next);
    };
    let depth=root?.depth??1;
    let rows=await replace(root?.index,depth,[...edits.keys()].sort());
    while(rows.length>1){rows=await pack(rows);depth++;}
    for(const k of delta.put.keys())delta.retire.delete(k);
    const next=rows.length?{depth,index:rows[0]}:null;
    return {root:next,delta};
  }
}
