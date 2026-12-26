import * as T from 'three';
import type {SurfaceSet} from './VisibilitySurface.ts';
import type {Quality} from './fieldCamera.ts';

type LevelKey=string|number|object;
type Level={level:number;frame:number};
type Occlusion={visible(key:object,bounds:T.Box3):boolean};

// Distances are ordered near to far. The first observation chooses the
// nominal band, then transitions must cross the full guard band.
export function detailBand(distance:number,levels:readonly number[],previous?:number,hysteresis=.12){
  let index=previous===undefined?0:Math.min(levels.length,Math.max(0,previous));
  const pad=previous===undefined?0:hysteresis;
  while(index<levels.length&&distance>=levels[index]*(1+pad))index++;
  while(index>0&&distance<levels[index-1]*(1-pad))index--;
  return index;
}

/** One camera snapshot shared by terrain, animated groups and sectors.
 * Moving objects are CPU tested. Only stable world boxes use delayed
 * occlusion, so stale queries cannot hide a moving animal. */
export class Visibility {
  readonly stats={tested:0,frustum:0,visible:0,levels:0,transitions:0,
    staged:0,stagedBytes:0,uploaded:0,uploadBudget:512*1024,pressure:0,detailScale:1};
  private mode:Quality='auto';
  private slow=0;
  private fast=0;
  get detailScale(){return this.stats.detailScale;}

  // Keep the 360° resident radius independent of model detail. Respond to
  // sustained pressure, then recover slowly to avoid rebuilding urban shells
  // on every expensive frame. Pausing and tab suspension do not change LOD.
  adapt(dt:number,mode:Quality){
    const s=this.stats;
    if(this.mode!==mode){this.mode=mode;this.slow=this.fast=0;s.pressure=mode==='eco'?2:0;}
    if(!(dt>0&&dt<=.25))return;
    if(mode==='auto'){
      this.slow=dt>1/32?this.slow+1:0;
      this.fast=dt<1/48?this.fast+1:0;
      if(this.slow>=15){s.pressure=Math.min(2,s.pressure+1);this.slow=0;}
      if(this.fast>=120){s.pressure=Math.max(0,s.pressure-1);this.fast=0;}
    }
    const target=1+.3*s.pressure,step=Math.min(.04,dt*.7);
    s.detailScale+=T.MathUtils.clamp(target-s.detailScale,-step,step);
    s.uploadBudget=512*1024>>s.pressure;
  }
  readonly surface:SurfaceSet={buildings:[],trees:[],creatures:[],traffic:[],quays:[],pasture:[]};
  readonly preload=new T.Group();
  private readonly hidden=new T.MeshBasicMaterial({visible:false});
  private readonly buffers=new WeakMap<T.BufferGeometry,{version:number;bytes:number;staged:boolean}>();
  private readonly frustum=new T.Frustum();
  private readonly projection=new T.Matrix4();
  private readonly levels=new Map<LevelKey,Level>();
  private readonly sphere=new T.Sphere();
  private readonly box=new T.Box3();
  private frame=0;
  private pass?:Occlusion;
  camera!:T.PerspectiveCamera;

  begin(camera:T.PerspectiveCamera,pass?:Occlusion){
    this.surface.buildings.length=this.surface.trees.length=this.surface.creatures.length=
      this.surface.quays.length=this.surface.traffic.length=this.surface.pasture.length=0;
    this.preload.clear();
    this.stats.staged=this.stats.stagedBytes=this.stats.uploaded=0;
    this.camera=camera;
    this.pass=pass;
    camera.updateWorldMatrix(true,false);
    this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projection,camera.coordinateSystem);
    this.frame++;
    const stats=this.stats;
    stats.tested=stats.frustum=stats.visible=stats.transitions=0;
  }

  // Three's WebGL renderer uploads vertex attributes during projection,
  // before considering material.visible for its draw list. Share that same
  // geometry for one frame to warm a hidden neighbour without a draw call.
  // Index buffers are bound later by Three, on the first real submission.
  buffer(geometry:T.BufferGeometry,visible:boolean){
    const position=geometry.attributes.position;
    if(!(position instanceof T.BufferAttribute))return;
    let state=this.buffers.get(geometry);
    if(!state){
      const bytes=Object.values(geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);
      const entry={version:-1,bytes,staged:false};
      this.buffers.set(geometry,entry);
      state=entry;
      position.onUpload(()=>{
        entry.version=position.version;
        if(entry.staged)this.stats.uploaded++;
      });
    }
    state.staged=false;
    const stats=this.stats;
    if(visible||state.version===position.version||stats.staged>=2||
       stats.stagedBytes+state.bytes>stats.uploadBudget)return;
    const proxy=new T.Mesh(geometry,this.hidden);
    proxy.frustumCulled=false;
    this.preload.add(proxy);
    state.staged=true;
    stats.staged++;
    stats.stagedBytes+=state.bytes;
  }

  dispose(){
    this.surface.buildings.length=this.surface.trees.length=this.surface.creatures.length=
      this.surface.quays.length=this.surface.traffic.length=this.surface.pasture.length=0;
    this.preload.clear();
    this.hidden.dispose();
    this.levels.clear();
  }

  private count(test:boolean){
    this.stats.tested++;
    if(test)this.stats.visible++;else this.stats.frustum++;
    return test;
  }

  visible(object:T.Object3D,bounds:T.Box3|T.Sphere){
    object.updateWorldMatrix(true,false);
    return bounds instanceof T.Sphere
      ?this.count(this.frustum.intersectsSphere(this.sphere.copy(bounds).applyMatrix4(object.matrixWorld)))
      :this.count(this.frustum.intersectsBox(this.box.copy(bounds).applyMatrix4(object.matrixWorld)));
  }

  sphereVisible(x:number,y:number,z:number,radius:number){
    this.sphere.center.set(x,y,z);
    this.sphere.radius=radius;
    return this.count(this.frustum.intersectsSphere(this.sphere));
  }

  staticBox(key:object,worldBounds:T.Box3){
    return this.pass?this.pass.visible(key,worldBounds):this.count(this.frustum.intersectsBox(worldBounds));
  }

  lod(key:LevelKey,distance:number,levels:readonly number[],hysteresis=.12){
    const old=this.levels.get(key);
    const level=detailBand(distance*this.detailScale,levels,old?.level,hysteresis);
    if(old){
      if(old.level!==level)this.stats.transitions++;
      old.frame=this.frame;old.level=level;
    }else this.levels.set(key,{level,frame:this.frame});
    return level;
  }

  finish(){
    for(const [key,value] of this.levels)if(value.frame!==this.frame)this.levels.delete(key);
    this.stats.levels=this.levels.size;
    this.pass=undefined;
  }
}
