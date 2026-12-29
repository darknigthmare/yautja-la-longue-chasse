import type {MobilityRoute} from '../systems/mobility/course';
import type {BufferGeometry} from 'three';
import {castParts,order,receive,prepared,type Sculpt,type Rig,type Statue,type Shipment} from './shapeLibrary';

declare const SPEE_FIGURE_WORKER: string|undefined;

function start(){
  if(typeof Worker==='undefined')return;
  if(typeof SPEE_FIGURE_WORKER==='string'){
    const url=URL.createObjectURL(new Blob([SPEE_FIGURE_WORKER],{type:'text/javascript'}));
    try{return new Worker(url,{name:'SPEE · sculptures'});}
    finally{URL.revokeObjectURL(url);}
  }
  if(!import.meta.url)return;
  return new Worker(new URL('./shapeWorker.ts',import.meta.url),{type:'module',name:'SPEE · sculptures'});
}
const id=(r:Sculpt)=>'cast' in r?r.style+'/'+r.cast+(r.style==='beast'?'/'+r.detail:''):'role' in r?'role/'+r.role:'look/'+r.look;
type Job={subject:Sculpt;uid:string;priority:number;seen:number};
type Response={data:Shipment;bytes:number}|null;
/** A single sculptor for the city, its halls and the villages. Work has
 * no gameplay effects. An actor outside the clip volume may still be
 * prepared. The simulation never waits for a new face to finish. */
export class FigureStream{
  private worker?:Worker;
  private active?:Job;
  private wanted=new Map<string,Job>();
  private returned=new Map<string,BufferGeometry[]>();
  private failed=new Set<string>();
  private disabled=false;
  private timeout?:ReturnType<typeof setTimeout>;
  private idle?:ReturnType<typeof setTimeout>;
  readonly stats={count:0,bytes:0,fallback:0};
  constructor(private create=start){}
  get waiting(){return this.wanted.size+Number(!!this.active);}
  private ask(subject:Sculpt,priority:number){
    const uid=id(subject);
    if(this.active?.uid===uid)return;
    const now=performance.now(),prior=this.wanted.get(uid);
    if(prior&&prior.priority<=priority&&now-prior.seen<210){
      prior.seen=now;return;
    }
    this.wanted.set(uid,{subject,priority,uid,seen:now});
    this.next();
  }
  request(r:Rig,priority:number){
    if(this.disabled||this.failed.has(id(r))||prepared(r))return true;
    this.ask(r,priority);
    return this.disabled;
  }
  /** A signed reservation can prepare its static environment while the
   * player is still walking there. Never run the fallback at the desk. */
  prepareSite(layout:import('./fieldLayout').FieldLayout){
    const target:Statue={cast:layout.id,style:'site',layout},uid=id(target);
    if(!this.disabled&&!this.returned.has(uid)&&!this.failed.has(uid))this.ask(target,265**2);
  }
  /** Never consume a prepared mesh from the orbital desk. It belongs
   * to the first live actor to reach the camera bubble. */
  prepareBeast(cast:string,detail:number,priority:number){
    const target:Statue={cast,style:'beast',detail},uid=id(target);
    if(!this.disabled&&!this.returned.has(uid)&&!this.failed.has(uid))this.ask(target,priority);
  }
  prepareDepot(route?:MobilityRoute){
    const target:Statue={cast:route??'practice',style:'depot'},uid=id(target);
    if(!this.disabled&&!this.returned.has(uid)&&!this.failed.has(uid))this.ask(target,374**2);
  }
  statue(s:Statue,priority:number){
    const uid=id(s),out=this.returned.get(uid);
    if(out){this.returned.delete(uid);return out;}
    if(!this.disabled&&!this.failed.has(uid))this.ask(s,priority);
    if(this.disabled||this.failed.has(uid))return castParts(s);
  }
  private next(){
    if(this.active||this.disabled)return;
    let job:Job|undefined;
    const now=performance.now();
    for(const [key,q] of this.wanted){
      if(now-q.seen>4700||!('cast' in q.subject)&&prepared(q.subject)){this.wanted.delete(key);continue;}
      if(!job||q.priority<job.priority)job=q;
    }
    clearTimeout(this.idle);
    if(!job){
      if(this.worker)this.idle=setTimeout(()=>this.stop(),12900);
      return;
    }
    this.active=job;this.wanted.delete(job.uid);
    try{
      if(!this.worker){
        const w=this.worker=this.create();
        if(!w){this.abort();return;}
        w.onmessage=({data}:MessageEvent<Response>)=>{
          if(this.worker===w)this.accept(data);
        };
        w.onmessageerror=()=>{if(this.worker===w)this.abort();};
        w.onerror=e=>{e.preventDefault();if(this.worker===w)this.abort();};
      }
      this.watch(job,6);
      this.worker!.postMessage(order(job.subject));
    }catch{this.abort();}
  }
  /** A cold GPU or a suspended tab can block the main loop for longer
   * than the whole watchdog. Give pending worker replies a turn between
   * checks. Six live turns still retire a genuinely stuck worker. */
  private watch(job:Job,turns:number){
    this.timeout=setTimeout(()=>{
      if(this.active!==job)return;
      if(turns===1)this.abort();
      else this.watch(job,turns-1);
    },5000);
  }
  private accept(packet:Response){
    clearTimeout(this.timeout);
    const q=this.active;this.active=undefined;
    if(!q)return;
    try{
      if(!packet||!packet.data)throw Error();
      const s=q.subject,entity=packet.data;
      if('cast' in s?'rig' in entity:'stone' in entity||id(entity.rig)!==q.uid)throw Error();
      const assets=receive(entity);
      if(assets){
        // One unused yard and one unused expedition site at most.
        // Installed meshes are owned by their active view.
        const group=q.uid.startsWith('depot/')?'depot/':q.uid.startsWith('site/')?'site/':null;
        if(group)for(const [uid,parts] of this.returned){
          if(!uid.startsWith(group))continue;
          for(const g of parts)g.dispose();
          this.returned.delete(uid);
        }
        // A pilot can leave while the worker is preparing a body. Keep
        // a bounded queue of unused skins, each with a single owner.
        if(q.uid.startsWith('beast/')){
          const waiting=[...this.returned.keys()].filter(k=>k.startsWith('beast/'));
          if(waiting.length>=3){
            for(const g of this.returned.get(waiting[0])!)g.dispose();
            this.returned.delete(waiting[0]);
          }
        }
        this.returned.set(q.uid,assets);
      }
      this.stats.count++;this.stats.bytes+=packet.bytes;
    }catch{this.failed.add(q.uid);this.stats.fallback++;}
    this.next();
  }
  private abort(){
    this.stats.fallback++;this.disabled=true;this.stop();this.wanted.clear();
  }
  private stop(){
    clearTimeout(this.timeout);clearTimeout(this.idle);
    this.worker?.terminate();this.worker=undefined;this.active=undefined;
  }
  dispose(){
    this.stop();this.disabled=false;this.failed.clear();this.wanted.clear();
    for(const models of this.returned.values())for(const g of models)g.dispose();
    this.returned.clear();
  }
}
export const figures=new FigureStream();
