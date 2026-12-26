import * as T from 'three';
import {VisibilityDepth,maxProbes} from './VisibilityDepth.ts';

// A hierarchical depth test nominates probable occlusions in one batch.
// A small round-robin subset is checked against the original depth samples.
// Neither path waits for the current frame to finish.
const perFrame=6,maxPending=18,lifetime=24,minimumBatch=32;
type Probe={
  key:object;box:T.Box3;query?:WebGLQuery;last:number;issued:number;
  hidden:boolean;covered:boolean;hint:number;confirmed:number;
};

export class VisibilityPass {
  private depth:VisibilityDepth;
  readonly stats;
  private matrix=new T.Matrix4();
  private previous=new T.Matrix4();
  private planes=new T.Frustum();
  private eye=new T.Vector3();
  private camera?:T.Camera;
  private frame=0;
  private enabled=false;
  private pending=0;
  private pool=new Map<object,Probe>();
  private candidates:Probe[]=[];
  private probes:Probe[]=[];
  private scene=new T.Scene();
  private box=new T.BoxGeometry();
  private material=new T.MeshBasicMaterial({depthWrite:false,depthTest:true,colorWrite:false,side:T.DoubleSide});
  private proxies:T.Mesh[]=[];
  private ctx?:WebGL2RenderingContext;
  private disabled=false;
  private generation=0;
  private stable=0;
  private width=0;
  private height=0;
  private nextBatch=0;
  private maxQueries=perFrame;
  private lastBatch=0;
  private renderer:T.WebGLRenderer;
  constructor(renderer:T.WebGLRenderer){
    this.renderer=renderer;
    this.depth=new VisibilityDepth(renderer);
    this.stats={tested:0,frustum:0,occluded:0,queries:0,pending:0,spared:0,confirmed:0,depth:this.depth.stats};
  }
  private clear(){
    for(const entry of this.pool.values())if(entry.query)this.ctx?.deleteQuery(entry.query);
    this.pool.clear();this.pending=0;this.candidates.length=0;this.probes.length=0;
    this.generation++;this.stable=this.nextBatch=0;
    this.depth.stats.boxes=this.depth.stats.covered=0;
  }

  begin(camera:T.Camera,query=true,detailScale=1,dt=0){
    this.frame++;
    const stats=this.stats;
    stats.tested=stats.frustum=stats.occluded=stats.queries=stats.spared=stats.confirmed=stats.pending=0;
    this.camera=camera;
    this.planes.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.candidates.length=this.probes.length=0;
    this.enabled=false;
    const gl=query&&!this.disabled?this.renderer.getContext?.() as WebGL2RenderingContext:undefined;
    if(this.frame-this.lastBatch>lifetime)stats.depth.boxes=stats.depth.covered=0;
    if(this.lastBatch&&this.frame-this.lastBatch>60){
      this.depth.retire();
      this.lastBatch=0;
    }
    if(!gl?.createQuery||gl.isContextLost()){
      if(this.pool.size||this.stable)this.clear();
      if(this.ctx?.isContextLost())this.depth.timer.dispose();
      return;
    }
    // A changed lens, turn or resolution invalidates every delayed result.
    // Avoid issuing work during a sweep that will be discarded next frame.
    if(this.ctx!==gl||!this.previous.equals(this.matrix)||
       gl.drawingBufferWidth!==this.width||gl.drawingBufferHeight!==this.height){
      this.clear();this.ctx=gl;this.previous.copy(this.matrix);
      this.width=gl.drawingBufferWidth;this.height=gl.drawingBufferHeight;
      return;
    }
    this.enabled=true;
    if(this.lastBatch)this.depth.timer.prepare(gl,dt);
    this.stable++;
    this.maxQueries=detailScale>1.3?3:perFrame;
    for(const [key,p] of this.pool){
      if(this.frame-p.last>lifetime||p.query&&this.frame-p.issued>lifetime){
        if(p.query){gl.deleteQuery(p.query);this.pending--;}
        this.pool.delete(key);
        continue;
      }
      if(p.query&&gl.getQueryParameter(p.query,gl.QUERY_RESULT_AVAILABLE)){
        p.hidden=!gl.getQueryParameter(p.query,gl.QUERY_RESULT);
        p.confirmed=p.issued;
        gl.deleteQuery(p.query);p.query=undefined;this.pending--;
      }
    }
    stats.pending=this.pending;
  }

  visible(key:object,worldBounds:T.Box3){
    this.stats.tested++;
    if(worldBounds.isEmpty())return true;
    if(!this.planes.intersectsBox(worldBounds)){this.stats.frustum++;return false;}
    if(!this.enabled||!this.camera||worldBounds.distanceToPoint(this.eye)<Math.max(3,2*((this.camera as T.PerspectiveCamera).near??1)))return true;
    let p=this.pool.get(key);
    if(!p||!p.box.containsBox(worldBounds)){
      if(p?.query){this.ctx!.deleteQuery(p.query);this.stats.pending=--this.pending;}
      p={key,box:worldBounds.clone().expandByScalar(.35),issued:-lifetime,last:this.frame,
        hidden:false,covered:false,hint:-lifetime,confirmed:-lifetime};
      this.pool.set(key,p);
    }
    p.last=this.frame;
    if(this.probes.length<maxProbes)this.probes.push(p);
    const fresh=this.frame-p.hint<=lifetime;
    if(fresh&&!p.covered){
      if(!p.query&&this.frame-p.issued>=12)this.stats.spared++;
      return true;
    }
    if(!p.query&&this.frame-p.issued>=(p.hidden?3:fresh?6:12))this.candidates.push(p);
    // Expire negatives quickly, even when the query queue is saturated.
    if(!p.hidden||this.frame-p.confirmed>6)return true;
    this.stats.occluded++;
    if(fresh)this.stats.confirmed++;
    return false;
  }

  private batch(gl:WebGL2RenderingContext){
    const depth=this.depth;
    if(this.stable<3||this.probes.length<minimumBatch||this.frame<this.nextBatch)return;
    // Large depth resolves would compete with the main view on a strained GPU.
    if(this.maxQueries<perFrame&&this.width*this.height>1_000_000)return;
    const stamp=this.frame,generation=this.generation;
    const probes=this.probes.slice();
    // A costly copy reduces the sampling rate, never the main display size.
    this.nextBatch=stamp+(depth.timer.stats.pressure?48:20);
    const issued=depth.submit(gl,this.matrix,probes,(pixels,count)=>{
      const s=depth.stats;
      if(generation!==this.generation||this.frame-stamp>12){s.late++;return;}
      s.solutions++;s.boxes=s.covered=0;
      for(let i=0;i<count;i++){
        const p=probes[i];
        if(this.pool.get(p.key)!==p)continue;
        p.hint=stamp;p.covered=pixels[4*i]===255;
        s.boxes++;
        if(p.covered)s.covered++;
      }
    });
    if(issued)this.lastBatch=stamp;
  }

  end(){
    const gl=this.ctx,camera=this.camera,r=this.renderer;
    if(!gl||!camera||!this.enabled)return;
    if(!this.candidates.length&&(this.frame<this.nextBatch||this.probes.length<minimumBatch))return;
    const target=gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
    if(gl.getQuery(target,gl.CURRENT_QUERY)||gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))return;
    this.batch(gl);
    if(!this.candidates.length||this.pending>=maxPending)return;
    const count=Math.min(this.maxQueries,maxPending-this.pending,this.candidates.length);
    this.candidates.sort((a,b)=>a.issued-b.issued);
    for(const mesh of this.proxies)mesh.visible=false;
    let drawing=false;
    for(let i=0;i<count;i++){
      const p=this.candidates[i],q=gl.createQuery();
      if(!q)break;
      let mesh=this.proxies[i];
      if(!mesh){
        mesh=new T.Mesh(this.box,this.material);
        mesh.frustumCulled=false;
        this.proxies.push(mesh);this.scene.add(mesh);
      }
      mesh.visible=true;
      p.box.getCenter(mesh.position);p.box.getSize(mesh.scale);
      p.query=q;p.issued=this.frame;
      this.pending++;
      mesh.onBeforeRender=()=>{gl.beginQuery(target,q);drawing=true;};
      mesh.onAfterRender=()=>{gl.endQuery(target);drawing=false;};
      this.stats.queries++;
    }
    this.stats.pending=this.pending;
    if(!this.stats.queries)return;
    const clear=r.autoClear,reset=r.info.autoReset;
    try{
      r.autoClear=false;r.info.autoReset=false;
      r.render(this.scene,camera);
    }finally{
      if(drawing)gl.endQuery(target);
      r.autoClear=clear;r.info.autoReset=reset;
    }
  }
  invalidate(){this.clear();this.stats.pending=0;}
  dispose(){
    this.clear();this.disabled=true;this.enabled=false;
    this.depth.dispose();
    this.box.dispose();this.material.dispose();this.proxies.length=0;this.scene.clear();
  }
}
