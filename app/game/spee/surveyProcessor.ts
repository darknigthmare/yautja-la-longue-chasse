import {decodeSurvey,type SurveySlice,type SurveyCell} from './copernicus.ts';
import {surfaceGrid,type SurveyGrid,type SurveyPiece} from './copernicusMosaic.ts';

declare const SPEE_SURVEY_WORKER:string|undefined;
export type SurveyTask={part:SurveySlice;bytes:Uint8Array}|{cell:SurveyCell;tiles:SurveyPiece[]};
export type SurveyReply=SurveyGrid|Float32Array;
type Process={resolve:(value:SurveyReply)=>void;reject:(reason:Error)=>void;timer:ReturnType<typeof setTimeout>};

function create(){
  if(typeof Worker==='undefined')return;
  if(typeof SPEE_SURVEY_WORKER==='string'){
    const url=URL.createObjectURL(new Blob([SPEE_SURVEY_WORKER],{type:'text/javascript'}));
    try{return new Worker(url,{name:'SPEE · altimétrie'});}
    finally{URL.revokeObjectURL(url);}
  }
  if(import.meta.url)return new Worker(new URL('./surveyWorker.ts',import.meta.url),{type:'module',name:'SPEE · altimétrie'});
}

/** The compact input is retained for adjacent windows. Only transfer the
 * output. A failed worker cannot strand the HTTP lane or a future flight. */
export function createSurveyProcessor(start=create){
  const pending=new Map<number,Process>();
  let worker:Worker|undefined,id=0,disabled=false,completed=0,fallback=0;
  function local(task:SurveyTask){
    fallback++;
    return 'part' in task?decodeSurvey(task.part,task.bytes):surfaceGrid(task.cell,task.tiles)!;
  }
  function stop(){
    worker?.terminate();worker=undefined;
    for(const job of pending.values()){
      clearTimeout(job.timer);
      job.reject(new Error('Lecture interrompue'));
    }
    pending.clear();
  }
  function fail(){
    disabled=true;
    stop();
  }
  function boot(){
    const instance=worker=start();
    if(!instance){disabled=true;return;}
    instance.onmessage=({data}:MessageEvent<{id:number;result?:SurveyReply}>)=>{
      if(instance!==worker)return;
      const job=pending.get(data.id);
      if(!job)return;
      pending.delete(data.id);clearTimeout(job.timer);
      if(data.result){completed++;job.resolve(data.result);}
      else job.reject(new RangeError('Format de relevé incorrect'));
    };
    instance.onerror=e=>{e.preventDefault();if(worker===instance)fail();};
    instance.onmessageerror=()=>{if(worker===instance)fail();};
  }
  async function run(task:SurveyTask){
    if(!worker&&!disabled)try{boot();}catch{fail();}
    const instance=worker;
    if(!instance)return local(task);
    try{
      return await new Promise<SurveyReply>((resolve,reject)=>{
        const tag=++id;
        pending.set(tag,{resolve,reject,timer:setTimeout(fail,4500)});
        try{instance.postMessage({id:tag,task});}
        catch{fail();}
      });
    }catch(error){
      if(disabled)return local(task);
      throw error;
    }
  }
  return {
    unpack:async(part:SurveySlice,bytes:Uint8Array)=>await run({part,bytes}) as Float32Array,
    assemble:async(cell:SurveyCell,tiles:SurveyPiece[])=>await run({cell,tiles}) as SurveyGrid,
    status:()=>({running:!!worker,completed,fallback,pending:pending.size}),
    stop,
  };
}
