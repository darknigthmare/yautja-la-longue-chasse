import * as T from 'three';
import type {MeshBuffers, MeshDraft, MeshRequest} from './meshDraft';

declare const SPEE_MESH_WORKER: string|undefined;

type Install=(geometry:T.BufferGeometry)=>void;
type Ticket=MeshRequest & {key:string;priority:number;install:Install};

function createMeshWorker(){
  if(typeof Worker==='undefined')return;
  // The downloaded version must also run directly from file://.
  if(typeof SPEE_MESH_WORKER==='string'){
    const url=URL.createObjectURL(new Blob([SPEE_MESH_WORKER],{type:'text/javascript'}));
    try{return new Worker(url,{name:'SPEE · relief'});}
    finally{URL.revokeObjectURL(url);}
  }
  if(!import.meta.url)return;
  return new Worker(new URL('./meshWorker.ts',import.meta.url),{type:'module',name:'SPEE · relief'});
}

/** One job in flight. Work still in the queue is reprioritised as the player
 * moves. No backlog for the places left behind, no mesh swap during a frame.
 * Disabling Workers in the browser retains the synchronous renderer. */
export class MeshStream {
  private worker?:Worker;
  private disabled=false;
  private active?:Ticket;
  private wanted=new Map<string,Ticket>();
  private completed=0;
  private bytes=0;
  private timeout?:ReturnType<typeof setTimeout>;
  private failed=new Set<string>();
  readonly stats={built:0,bytes:0,fallback:0};
  constructor(private create=createMeshWorker){}
  begin(){
    this.wanted.clear();this.bytes=this.completed=0;
  }
  request(key:string,draft:MeshDraft,detail:number,priority:number,install:Install){
    if(this.disabled||this.failed.has(key))return false;
    if(!this.worker){
      try{
        const worker=this.worker=this.create();
        if(!worker){this.disabled=true;return false;}
        worker.onmessage=({data}:MessageEvent<MeshBuffers|null>)=>{
          if(worker===this.worker)this.accept(data);
        };
        worker.onerror=e=>{e.preventDefault();if(worker===this.worker)this.fail();};
        worker.onmessageerror=()=>{if(worker===this.worker)this.fail();};
      }catch{this.fail();return false;}
    }
    const current=this.wanted.get(key);
    if(this.active?.key!==key&&(!current||current.priority>priority))this.wanted.set(key,{key,draft,detail,priority,install});
    return true;
  }
  finish(){
    if(!this.worker||this.active||this.completed>=3||this.bytes>=2*1024*1024)return;
    let next:Ticket|undefined;
    for(const job of this.wanted.values())if(!next||job.priority<next.priority)next=job;
    if(!next)return;
    this.wanted.delete(next.key);this.active=next;
    try{
      this.timeout=setTimeout(()=>this.fail(),20000);
      this.worker.postMessage({draft:next.draft,detail:next.detail});
    }catch{this.fail();}
  }
  private accept(data:MeshBuffers|null){
    clearTimeout(this.timeout);
    const job=this.active;this.active=undefined;
    if(!job)return;
    if(!data){
      this.failed.add(job.key);this.stats.fallback++;
    }else{
      const geo=new T.BufferGeometry();
      let size=data.index.byteLength;
      for(const {name,data:array,stride} of data.attributes){
        size+=array.byteLength;
        geo.setAttribute(name,new T.BufferAttribute(array,stride));
      }
      geo.setIndex(new T.BufferAttribute(data.index,1));
      job.install(geo);
      this.completed++;this.bytes+=size;this.stats.built++;this.stats.bytes+=size;
    }
    this.finish();
  }
  private fail(){
    this.clear();this.disabled=true;this.stats.fallback++;
  }
  clear(){
    clearTimeout(this.timeout);
    this.worker?.terminate();this.worker=undefined;
    this.active=undefined;this.wanted.clear();this.failed.clear();
  }
}
