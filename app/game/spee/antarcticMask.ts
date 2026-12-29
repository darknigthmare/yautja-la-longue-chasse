import {antarctica} from './antarctic.ts';
import {polarRaster,type PolarView,type PolarImage,type PolarResult,type PolarRequest} from './antarcticRaster.ts';

declare const SPEE_POLAR_WORKER:string|undefined;
function create(){
  if(typeof Worker==='undefined')return;
  if(typeof SPEE_POLAR_WORKER==='string'){
    const url=URL.createObjectURL(new Blob([SPEE_POLAR_WORKER],{type:'text/javascript'}));
    try{return new Worker(url,{name:'SPEE · Antarctique'});}
    finally{URL.revokeObjectURL(url);}
  }
  if(import.meta.url)return new Worker(new URL('./antarcticWorker.ts',import.meta.url),{type:'module',name:'SPEE · Antarctique'});
}

function paste(ctx:CanvasRenderingContext2D,image:PolarImage){
  ctx.putImageData(new ImageData(image.buffer,image.size),0,image.first);
}

/** One active draw, one latest request. A quick turn cannot queue an
 * unlimited number of old views. Drop the worker on leaving Antarctica.
 * Without workers the same job advances a few blocks per frame. */
export class PolarSheet{
  private job?:ReturnType<typeof polarRaster>;
  private preview?:HTMLCanvasElement;
  private ctx?:CanvasRenderingContext2D;
  private frame?:PolarView;
  private worker?:Worker;
  private result?:PolarImage;
  private next=0;
  private started=0;
  private busy=false;
  private queued=false;
  private disabled=false;
  private revision=-1;
  private readonly launch:typeof create;
  constructor(launch=create){this.launch=launch;}
  private stop(){
    this.worker?.terminate();this.worker=undefined;this.busy=false;
  }
  private retry(){
    this.stop();
    this.disabled=true;
    this.queued=!!this.ctx;
  }
  private boot(){
    const instance=this.worker=this.launch();
    if(!instance){this.disabled=true;return;}
    instance.onmessage=({data:{id,image}}:MessageEvent<PolarResult>)=>{
      if(this.worker!==instance)return;
      this.busy=false;
      if(id!==this.next)return;
      if(image)this.result=image;
      else this.retry();
    };
    instance.onerror=e=>{e.preventDefault();if(this.worker===instance)this.retry();};
    instance.onmessageerror=()=>{if(this.worker===instance)this.retry();};
  }
  start(ctx:CanvasRenderingContext2D,lat:number,lon:number,span:number,latitudeSpan?:number){
    if(lat-span*.5>=-60){this.cancel();return;}
    const size=ctx.canvas.width;
    const frame={lat,lon,span,size,latitudeSpan};
    const small=polarRaster({...frame,size:48},antarctica.window(frame,false));
    if(small){
      const canvas=this.preview??=document.createElement('canvas');
      const img=small.image;
      canvas.width=img.size;canvas.height=img.buffer.length/(4*img.size);
      small.draw(Infinity);
      paste(canvas.getContext('2d')!,img);
      ctx.drawImage(canvas,0,img.first*size/img.size,size,canvas.height*size/img.size);
    }
    this.ctx=ctx;this.frame=frame;
    this.refine();
  }
  private refine(){
    this.next++;this.queued=true;
    this.result=this.job=undefined;
    this.revision=antarctica.revision();
  }
  private draw(frame:PolarView){
    this.queued=false;
    const data=antarctica.window(frame,frame.span<=4);
    if(!this.worker&&!this.disabled)try{this.boot();}catch{this.retry();}
    if(this.worker){
      const task:PolarRequest={id:this.next,frame,data};
      this.busy=true;this.started=performance.now();
      try{this.worker.postMessage(task);return;}
      catch{this.retry();}
    }
    this.queued=false;
    this.job=polarRaster(frame,data);
  }
  update(){
    if(!this.ctx||!this.frame)return false;
    if(this.frame.span<=4&&this.revision!==antarctica.revision())this.refine();
    if(this.busy&&performance.now()-this.started>8000)this.retry();
    if(this.busy)return false;
    if(this.queued)this.draw(this.frame);
    const job=this.job;
    if(job){
      const limit=performance.now()+1.1;
      do{
        if(job.draw(1)){
          this.result=job.image;
          this.job=undefined;
          break;
        }
      }while(performance.now()<limit);
    }
    if(!this.result)return false;
    paste(this.ctx,this.result);
    this.result=undefined;
    return true;
  }
  get pending(){return this.busy||this.queued||!!this.job||!!this.result;}
  get background(){return !!this.worker;}
  cancel(){
    this.stop();this.queued=false;
    this.ctx=this.frame=this.result=this.job=undefined;
  }
}
