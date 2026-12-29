import * as T from 'three';

type Drawable=T.Mesh|T.Line|T.Points|T.Sprite;

/** compile() normally walks every descendant, including equipment in other
 * modes. Supply only the selected drawables. Never reparent the originals
 * or lend the renderer their children and lights a second time. */
class Batch extends T.Group{
  readonly parts:Drawable[]=[];
  override traverse(fn:(o:T.Object3D)=>void){this.parts.forEach(fn);}
  override traverseVisible(fn:(o:T.Object3D)=>void){this.traverse(fn);}
}

/** Prepare a little of the next view at a time in orbit. On a cold
 * ground resume normal Three rendering compiles only visible surfaces.
 * Keep spare time for blades, plasma and weather after that first frame. */
export class SurfacePrograms{
  private readonly queue:Drawable[]=[];
  private busy=false;
  private first=true;
  private ready=false;
  private grounded=false;
  private off=false;
  readonly stats={sent:0,batches:0,errors:0};
  get waiting(){return this.queue.length;}
  get pending(){return this.busy;}
  private collect(roots:readonly T.Object3D[]){
    this.queue.length=0;
    const known=new Set<T.Material>();
    for(const root of roots)root.traverse(o=>{
      if(!(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points||o instanceof T.Sprite))return;
      const ms=Array.isArray(o.material)?o.material:[o.material];
      // An imported multi-material model must not defeat the frame cap.
      if(ms.length>2||ms.every(m=>known.has(m)))return;
      for(const m of ms)known.add(m);
      this.queue.push(o);
    });
    this.queue.reverse();
  }
  step(renderer:T.WebGLRenderer,camera:T.Camera,scene:T.Scene,ground:boolean,dt:number,
    targets:()=>readonly T.Object3D[],adopt:(batch:T.Group)=>void){
    if(this.off||this.busy)return;
    if(!this.ready||this.grounded!==ground){
      this.grounded=ground;this.ready=true;
      this.collect(targets());
    }
    if(this.first&&ground){this.first=false;return;}
    this.first=false;
    if(!this.waiting||dt>.035||dt<=0||renderer.getContext().isContextLost())return;
    const batch=new Batch();
    const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
    let room=parallel?2:1;
    while(this.waiting&&room>0){
      const o=this.queue[this.queue.length-1],cost=Array.isArray(o.material)?o.material.length:1;
      if(cost>room){
        if(!batch.parts.length)this.queue.pop();
        break;
      }
      room-=cost;
      batch.parts.push(this.queue.pop()!);
    }
    if(!batch.parts.length)return;
    adopt(batch);
    this.stats.sent+=batch.parts.length;
    this.stats.batches++;
    this.busy=true;
    try{
      if(!parallel){
        renderer.compile(batch,camera,scene);this.busy=false;return;
      }
      // The setup phase of compileAsync runs synchronously. Do not start
      // another batch until the GPU reports completion.
      void renderer.compileAsync(batch,camera,scene).then(
        ()=>{this.busy=false;},()=>this.fail()
      );
    }catch{this.fail();}
  }
  private fail(){this.stats.errors++;this.busy=false;this.dispose();}
  dispose(){this.off=true;this.queue.length=0;}
}
