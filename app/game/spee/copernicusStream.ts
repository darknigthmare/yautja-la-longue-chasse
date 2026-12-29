import {earthBudget,type EarthBudget,type ReleaseMapSlot} from './earthBudget.ts';
import {readSurvey,surveyCell,surveyPlan,type SurveyCell,type SurveySlice} from './copernicus.ts';
import {createSurveyProcessor} from './surveyProcessor.ts';
import {surveyHeight,type SurveyGrid,type SurveyPiece} from './copernicusMosaic.ts';
import type {DemPosition} from './planetDemWindow.ts';

type Read=(p:SurveySlice,signal:AbortSignal)=>Promise<Float32Array>;
type Work={
  cell:SurveyCell;parts:SurveySlice[];ready:SurveyPiece[];due:number;begun:number;
  retry:number;errors:number;preview:boolean;built:number;
};
const limit=12; // ≤ 12 × 160 × 160 floats + the active and incoming grids.

/** Shared by the atlas, low orbit and free flight. The neighbourhood is
 * independent of heading. No network callback ever swaps in a new surface. */
export function createCopernicus(read:Read|undefined=undefined,now=()=>performance.now(),budget:EarthBudget=earthBudget){
  const processor=createSurveyProcessor();
  const fetch=read??((p,signal)=>readSurvey(p,signal,processor.unpack));
  const keep=new Map<string,Float32Array>();
  let enabled=false,revision=0,reads=0,reset=false;
  let active:SurveyGrid|undefined,waiting:SurveyGrid|undefined;
  let job:Work|undefined,building:Work|undefined;
  let request:{controller:AbortController;work:Work}|undefined;

  function stop(){
    request?.controller.abort();
    job=waiting=undefined;
  }
  function toggle(on:boolean){
    if(enabled===on)return;
    enabled=on;
    if(!on){stop();processor.stop();reset=true;keep.clear();}
  }
  function plan(cell:SurveyCell,time:number){
    stop();
    const parts:SurveySlice[]=[],ready:SurveyPiece[]=[];
    for(const part of surveyPlan(cell)){
      const values=keep.get(part.url);
      if(!values){parts.push(part);continue;}
      keep.delete(part.url);
      keep.set(part.url,values);
      ready.push({part,values});
    }
    const due=time+(budget.replay?20:budget.limited?900:430);
    job={cell,ready,parts,due,begun:due,errors:0,retry:Infinity,preview:false,built:0};
  }
  async function load(work:Work,part:SurveySlice,slot:ReleaseMapSlot){
    const controller=new AbortController();
    request={work,controller};
    const timer=setTimeout(()=>controller.abort(),9000);
    let ok=false;
    try{
      reads++;
      const values=await fetch(part,controller.signal);
      if(job!==work)return;
      controller.signal.throwIfAborted();
      if(values.length!==part.width*part.height)throw RangeError('Dimensions de dalle incorrectes');
      if(keep.size>=limit)keep.delete(keep.keys().next().value!);
      keep.set(part.url,values);
      work.ready.push({part,values});
      ok=true;
    }catch{
      if(job===work){
        work.errors++;
        work.retry=now()+(budget.offline?60000:30000);
      }
    }finally{
      clearTimeout(timer);
      slot(job!==work?'cancelled':ok?'ok':'failed',now());
      request=undefined;
    }
  }

  function build(work:Work,time:number){
    if(building||work.built===work.ready.length)return;
    const complete=!work.parts.length&&request?.work!==work;
    if(!complete){
      // A slow connection can still show the centre while outer tiles are
      // arriving. At most two builds per window, never one per HTTP reply.
      if(work.preview||time-work.begun<2100||active?.key===work.cell.key)return;
      if(!work.ready.some(({part:p})=>p.tileX===Math.floor(work.cell.u)&&p.tileY===Math.floor(work.cell.v)))return;
      work.preview=true;
    }
    work.built=work.ready.length;
    building=work;
    void processor.assemble(work.cell,work.ready.slice()).then(next=>{
      if(job===work&&(!active||active.key!==next.key||active.count<next.count))waiting=next;
    }).catch(()=>{
      if(job===work){work.errors++;work.retry=now()+30000;}
    }).finally(()=>{building=undefined;});
  }
  function sample(lat:number,lon:number){
    return active?surveyHeight(active,lat,lon):null;
  }
  function publish(p:DemPosition){
    if(!waiting)return false;
    if(p.onFoot){
      const a=sample(p.lat,p.lon),b=surveyHeight(waiting,p.lat,p.lon);
      if(!a||!b||Math.abs(a.height-b.height)>.001||Math.abs(a.weight-b.weight)>1e-6)return false;
    }
    active=waiting;waiting=undefined;revision++;
    return true;
  }
  function suspend(){
    // Release in-flight work and its worker when the player leaves the
    // atlas. The last published ground stays fixed until a flight tick.
    stop();processor.stop();keep.clear();
  }
  function clear(){
    suspend();reset=false;
    if(!active)return false;
    active=undefined;revision++;
    return true;
  }
  function update(p:DemPosition,allowRead=true,covered=false){
    // A landing, a walker or a paused close-up keeps the established datum.
    if(p.landing||p.onFoot&&(!active||reset))return false;
    let changed=false;
    if(reset)changed=clear();
    const cell=enabled&&(p.agl<=15000||p.onFoot||p.preload)?surveyCell(p.lat,p.lon):undefined;
    if(!cell){
      if(job||active)return clear()||changed;
      return changed;
    }
    const time=now();
    if(covered&&!active){
      if(job)stop();
      return changed;
    }
    if(!job||cell.key!==job.cell.key||(!request&&!job.parts.length&&time>=job.retry))plan(cell,time);
    const work=job!;
    if(!work.parts.length&&!work.ready.length&&!request&&!work.errors){
      if(active&&!p.onFoot){active=undefined;revision++;return true;}
      return changed;
    }
    if(allowRead&&!request&&work.parts.length&&time>=work.due){
      const slot=budget.take('relief',time,true);
      if(slot)void load(work,work.parts.shift()!,slot);
    }
    build(work,time);
    return publish(p)||changed;
  }
  function status(){
    let bytes=(active?.bytes??0)+(waiting?.bytes??0);
    for(const array of keep.values())bytes+=array.byteLength;
    return {enabled,active:active?.count??0,coarse:active?.coarse??0,cached:keep.size,reads,bytes,
      processor:processor.status(),loading:!!job&&(request?.work===job||building===job),pending:!!waiting||reset,errors:job?.errors??0,
      queued:job?.parts.length??0,ready:job?.ready.length??0};
  }
  return {toggle,update,suspend,sample,busy:()=>!!request,hasData:()=>!!active,revision:()=>revision,status};
}
