import type {Quality} from './fieldCamera.ts';

// Delayed measurements only. Retain at most one timer and let the existing
// display controller own pixel ratio. Change ray costs without reallocating.
type Timer={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};
export class WeatherTiming {
  private timer?:Timer|null;
  private gl?:WebGL2RenderingContext;
  private query?:WebGLQuery;
  private mode:Quality='auto';
  private countdown=0;
  private age=0;
  private high=0;
  private low=0;
  private active=false;
  readonly stats={pressure:0,gpuMs:0,measurements:0};

  modeChanged(mode:Quality){
    if(mode===this.mode)return;
    this.dispose();
    this.mode=mode;
  }

  private cost(ms:number,gpu:boolean){
    if(ms<=0||!Number.isFinite(ms))return;
    if(gpu){
      this.stats.gpuMs=ms;
      this.stats.measurements++;
    }
    this.high=ms>(gpu?4.8:34)?this.high+1:0;
    this.low=ms<(gpu?2.45:21)?this.low+1:0;
    if(this.high>=(gpu?3:12)){
      this.stats.pressure=Math.min(2,this.stats.pressure+1);
      this.high=0;
    }else if(this.low>=(gpu?20:120)){
      this.stats.pressure=Math.max(0,this.stats.pressure-1);
      this.low=0;
    }
  }

  prepare(gl:WebGL2RenderingContext,dt:number){
    if(this.mode!=='auto')return;
    if(this.gl!==gl||gl.isContextLost()){
      this.dispose();
      if(gl.isContextLost())return;
      this.gl=gl;
      this.timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    }
    if(!this.timer){this.cost(dt*1000,false);return;}
    if(!this.query)return;
    if(gl.getQueryParameter(this.query,gl.QUERY_RESULT_AVAILABLE)){
      const valid=!gl.getParameter(this.timer.GPU_DISJOINT_EXT);
      if(valid&&dt>0)this.cost(gl.getQueryParameter(this.query,gl.QUERY_RESULT)/1e6,true);
      gl.deleteQuery(this.query);
      this.query=undefined;
    }else if(++this.age>48){
      gl.deleteQuery(this.query);
      this.query=undefined;
      this.timer=null;
    }
  }

  begin(){
    const gl=this.gl,ext=this.timer;
    if(!gl||!ext||this.query||--this.countdown>0)return;
    this.countdown=5;
    if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return;
    const query=gl.createQuery();
    if(!query){this.timer=null;return;}
    this.query=query;
    this.age=0;
    gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    this.active=true;
  }

  end(){
    if(!this.active)return;
    this.gl!.endQuery(this.timer!.TIME_ELAPSED_EXT);
    this.active=false;
  }

  dispose(){
    this.end();
    if(this.query)this.gl?.deleteQuery(this.query);
    this.query=undefined;this.gl=undefined;this.timer=undefined;
    this.stats.pressure=this.stats.gpuMs=this.stats.measurements=0;
    this.high=this.low=this.countdown=0;
  }
}
