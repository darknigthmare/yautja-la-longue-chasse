import * as T from 'three';

// Submit a small round-robin subset of conservative boxes against the depth
// already produced by the opaque scene. No readPixels, finish or wait loop.
const perFrame=6, maxPending=18, lifetime=24;
type Probe={
  key:object; box:T.Box3; query?:WebGLQuery; last:number; issued:number;
  eye:T.Vector3; orientation:T.Quaternion; lens:T.Matrix4; hidden:boolean;
};
export class VisibilityPass {
  readonly stats={tested:0,frustum:0,occluded:0,queries:0,pending:0};
  private matrix=new T.Matrix4();
  private planes=new T.Frustum();
  private eye=new T.Vector3();
  private orientation=new T.Quaternion();
  private camera?:T.Camera;
  private frame=0;
  private enabled=false;
  private pending=0;
  private pool=new Map<object,Probe>();
  private candidates:Probe[]=[];
  private scene=new T.Scene();
  private box=new T.BoxGeometry();
  private material=new T.MeshBasicMaterial({depthWrite:false,depthTest:true,colorWrite:false,side:T.DoubleSide});
  private proxies:T.Mesh[]=[];
  private ctx?:WebGL2RenderingContext;
  private disabled=false;
  constructor(private renderer:T.WebGLRenderer){}
  private clear(){
    for(const entry of this.pool.values())if(entry.query)this.ctx?.deleteQuery(entry.query);
    this.pool.clear();this.pending=0;this.candidates.length=0;
  }
  begin(camera:T.Camera,query=true){
    this.frame++;
    const stats=this.stats;
    stats.tested=stats.frustum=stats.occluded=stats.queries=0;
    this.camera=camera;
    this.planes.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.orientation.setFromRotationMatrix(camera.matrixWorld);
    this.candidates.length=0;
    this.enabled=false;
    const gl=query&&!this.disabled?this.renderer.getContext?.() as WebGL2RenderingContext:undefined;
    if(!gl?.createQuery||gl.isContextLost()){
      if(this.pool.size)this.clear();
      stats.pending=0;
      return;
    }
    if(this.ctx!==gl){this.clear();this.ctx=gl;}
    this.enabled=true;
    for(const [key,p] of this.pool){
      if(this.frame-p.last>lifetime||p.query&&this.frame-p.issued>lifetime){
        if(p.query){gl.deleteQuery(p.query);this.pending--;}
        this.pool.delete(key);
        continue;
      }
      if(p.query&&gl.getQueryParameter(p.query,gl.QUERY_RESULT_AVAILABLE)){
        p.hidden=!gl.getQueryParameter(p.query,gl.QUERY_RESULT);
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
    if(!p){
      p={key,box:new T.Box3(),eye:new T.Vector3(),orientation:new T.Quaternion(),lens:new T.Matrix4(),
        issued:-lifetime,last:this.frame,hidden:false};
      this.pool.set(key,p);
    }
    p.last=this.frame;
    // Ignore stale negatives after a turn, rebase, FOV change or LOD rebuild.
    const valid=p.box.containsBox(worldBounds)&&p.eye.distanceToSquared(this.eye)<.0025&&
      Math.abs(p.orientation.dot(this.orientation))>.9999995&&p.lens.equals(this.camera.projectionMatrix);
    if(!valid)p.hidden=false;
    if(!p.query&&(!valid||this.frame-p.issued>=(p.hidden?3:12))){
      p.box.copy(worldBounds).expandByScalar(.35);
      this.candidates.push(p);
    }
    const hidden=valid&&p.hidden&&this.frame-p.issued<=lifetime;
    if(hidden)this.stats.occluded++;
    return !hidden;
  }
  end(){
    const gl=this.ctx,camera=this.camera,r=this.renderer;
    if(!gl||!camera||!this.enabled||!this.candidates.length||this.pending>=maxPending)return;
    const target=gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
    if(gl.getQuery(target,gl.CURRENT_QUERY)||gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))return;
    const count=Math.min(perFrame,maxPending-this.pending,this.candidates.length);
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
      p.eye.copy(this.eye);p.orientation.copy(this.orientation);p.lens.copy(camera.projectionMatrix);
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
    this.box.dispose();this.material.dispose();this.proxies.length=0;this.scene.clear();
  }
}
