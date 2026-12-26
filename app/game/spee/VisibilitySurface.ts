import * as T from 'three';
import {checkCanvas,VisibilityCanvas} from './VisibilityCanvas.ts';
import {softwareAdapter,type BufferHandle,type ColorTarget,type Device,type GPU,type Pipeline} from './VisibilityStars.ts';
import {surfaceFragment,surfaceShader} from './VisibilitySurfaceShader.ts';

// Opaque Lambert paths share the indirect draw. More complex shaders,
// thermal vision, nearby LODs and all transparent objects stay in WebGL.
const kinds=['buildings','trees','creatures','traffic','quays','pasture'] as const;
export type SurfaceKind=typeof kinds[number];
export type SurfaceSet=Record<SurfaceKind,T.Mesh[]>;
// Static groups go first so animated models can't evict urban infrastructure.
const priority:SurfaceKind[]=['buildings','quays','trees','pasture','creatures','traffic'];
type Lights={key:T.DirectionalLight;fill:T.DirectionalLight;ambient:T.HemisphereLight};
type Layout={mesh:T.Mesh;kind:SurfaceKind;geometry:T.BufferGeometry;count:number;first:number;size:number;version:number};
type Batch={vertices:BufferHandle;indices:BufferHandle;items:BufferHandle;list:BufferHandle;
  args:BufferHandle;params:BufferHandle;select:unknown;render:unknown;
  color:ColorTarget;depth:ColorTarget;packed:ColorTarget;atlas:VisibilityCanvas;imported:boolean};
const mib=1048576;
const wordsPerVertex=12,wordsPerItem=24,wordsPerView=44;
const capacity=4096;
// Two colour outputs, native depth, a transient presentation image and
// one packed WebGL texture. No padded CPU row or full-frame JS allocation.
export function surfaceCost(w:number,h:number,vertices:number,indices:number,items:number,triangles:number){
  const plane=w*h*4;
  const source=(vertices*wordsPerVertex+indices+items*wordsPerItem+wordsPerView)*4;
  return {ram:source+items*wordsPerItem*4,bytes:plane*7+source+16+16*triangles,plane};
}
export function surfaceLimit(pressure:number,high=false){
  return [high?128:72,36,14][Math.min(2,Math.max(0,pressure|0))]*mib;
}
function revision(g:T.BufferGeometry){
  const version=(a?:T.BufferAttribute|T.InterleavedBufferAttribute)=>a instanceof T.InterleavedBufferAttribute?a.data.version:a?.version??0;
  const {position,normal,color,leaf}=g.attributes;
  return version(position)+version(normal)+version(color)+version(leaf)+(g.index?.version??0);
}
function meshCount(m:T.Mesh){return m instanceof T.InstancedMesh?m.count:1;}
function valid(m:T.Mesh){
  const g=m.geometry,a=g.attributes,p=a.position,n=a.normal;
  const mat=m.material;
  return m.visible&&mat instanceof T.MeshLambertMaterial&&mat.visible&&!mat.map&&!mat.emissiveMap&&
    !mat.transparent&&!mat.polygonOffset&&mat.depthTest&&mat.depthWrite&&mat.side!==T.BackSide&&
    !!p&&!!n&&p.count===n.count&&p.count>0&&g.drawRange.start===0&&
    g.drawRange.count===Infinity&&(g.index?.count??p.count)%3===0;
}

// Each view owns its surface. Only one submission may be pending.
export class IndirectSurface{
  readonly stats={active:false,draws:0,submitted:0,reused:0,failures:0,skipped:0,
    bytes:0,ram:0,inFlight:0,latencyMs:0,buildings:0,trees:0,creatures:0,traffic:0,quays:0,pasture:0,triangles:0,
    budget:0,overBudget:0,uploads:0,importMs:0,imports:0};
  readonly mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),layer:{value:null},
      viewport:{value:new T.Vector2()},coefficients:{value:new T.Vector2()}},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:surfaceFragment,fog:true,
  }));
  private gpu?:{compute:Pipeline;draw:Pipeline};
  private device?:Device;
  private started=false;
  private closed=false;
  private idle=0;
  private ready=false;
  private layout:Layout[]=[];
  private candidates:Layout[]=[];
  private plannedBudget=0;
  private batch?:Batch;
  private cursor=0;
  private vertex=0;
  private w=0;private h=0;
  private index=0;
  private faceIndex=0;
  private uploadOffset=0;
  private itemCount=0;
  private previous=new Float32Array(wordsPerView);
  private submitted=new Float32Array(wordsPerView);
  private view=new Float32Array(wordsPerView);
  private instances=new Float32Array(0);
  private saved=new Float32Array(0);
  private size=new T.Vector2();
  private matrix=new T.Matrix4();
  private part=new T.Matrix4();
  private color=new T.Color();
  private time=0;
  private cooldown=0;
  private readonly urban:SurfaceSet={buildings:[],trees:[],creatures:[],traffic:[],quays:[],pasture:[]};
  private staging?:{vertices:Float32Array;indices:Uint32Array};
  private hidden:T.Mesh[]=[];
  private readonly contextLife=new AbortController();
  private readonly testSoftware:boolean;
  constructor(testSoftware=false){
    this.testSoftware=testSoftware;
    this.mesh.visible=this.mesh.frustumCulled=false;
    this.mesh.name='Terre · surfaces indirectes';
    this.mesh.renderOrder=-2;
  }
  private async init(r:T.WebGLRenderer,gpu:GPU){
    try{
      const a=await gpu.requestAdapter();
      if(!a||this.closed||!this.testSoftware&&softwareAdapter(a))return;
      const d=await a.requestDevice();
      if(this.closed){d.destroy();return;}
      this.device=d;
      const fail=()=>{if(d===this.device)this.fail();};
      void d.lost.then(fail);
      d.addEventListener('uncapturederror',fail);
      if(!checkCanvas(r,d)){this.fail();return;}
      r.domElement.addEventListener('webglcontextlost',fail,{signal:this.contextLife.signal});
      const shader=d.createShaderModule({code:surfaceShader});
      const [compute,draw]=await Promise.all([
        d.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'gather'}}),
        d.createRenderPipelineAsync({layout:'auto',vertex:{module:shader,entryPoint:'surface'},
          fragment:{module:shader,entryPoint:'illuminate',targets:[{format:'rgba8unorm'},{format:'rgba8unorm'}]},
          depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less'}})
      ]);
      if(this.device===d)this.gpu={compute,draw};
    }catch{this.fail();}
  }

  private same(set:SurfaceSet,w:number,h:number){
    if(w!==this.w||h!==this.h)return false;
    let i=0;
    for(const k of priority)for(const m of set[k]){
      const old=this.candidates[i++];
      if(!old||!valid(m)||old.mesh!==m||old.kind!==k||old.geometry!==m.geometry||old.count!==meshCount(m)||
        old.version!==revision(m.geometry))return false;
    }
    return i===this.candidates.length;
  }
  private plan(set:SurfaceSet,w:number,h:number,budget:number){
    this.trim();
    const st=this.stats;
    let count=0,v=0,i=0,t=0;
    const layout:Layout[]=[];
    for(const kind of priority)for(const mesh of set[kind]){
      const geometry=mesh.geometry,n=meshCount(mesh);
      if(!valid(mesh)||!n)return;
      const p=geometry.attributes.position;
      const size=geometry.index?.count??p.count;
      if(!size)return;
      const entry={mesh,kind,geometry,count:n,first:i,size,version:revision(geometry)};
      this.candidates.push(entry);
      const triangles=t+n*size/3;
      if(count+n>capacity||triangles>500000||v+p.count>175000||i+size>550000||
        surfaceCost(w,h,v+p.count,i+size,count+n,triangles).bytes>budget){
        st.overBudget++;continue;
      }
      layout.push(entry);
      count+=n;t=triangles;
      v+=p.count;i+=size;
    }
    this.plannedBudget=budget;
    this.layout=layout;this.w=w;this.h=h;
    if(!count)return;
    const cost=surfaceCost(w,h,v,i,count,t);
    this.itemCount=count;
    st.triangles=t;st.bytes=cost.bytes;st.ram=cost.ram;
    for(const b of layout)st[b.kind]+=b.count;
    this.instances=new Float32Array(count*wordsPerItem);
    this.saved=new Float32Array(this.instances.length);
    this.staging={vertices:new Float32Array(v*wordsPerVertex),indices:new Uint32Array(i)};
  }

  // Bounded packing of resident vertex buffers. Never rebuild geometry
  // just because a tree moved in the wind or a joint changed pose.
  private pack(){
    const job=this.staging!;
    let left=4096,indexBudget=16384;
    while(this.cursor<this.layout.length&&left>0){
      const b=this.layout[this.cursor],g=b.geometry;
      const {position:p,normal:n,color:c,leaf}=g.attributes;
      const t=job.vertices;
      const base=this.vertex-this.index;
      while(this.index<p.count&&left>0){
        const i=this.index++,k=this.vertex++*wordsPerVertex;
        t[k]=p.getX(i);t[k+1]=p.getY(i);t[k+2]=p.getZ(i);
        t[k+4]=n.getX(i);t[k+5]=n.getY(i);t[k+6]=n.getZ(i);t[k+7]=leaf?.getX(i)??0;
        t[k+8]=c?.getX(i)??1;t[k+9]=c?.getY(i)??1;t[k+10]=c?.getZ(i)??1;
        left--;
      }
      if(this.index<p.count)return;
      while(this.faceIndex<b.size&&indexBudget>0){
        const j=this.faceIndex++;
        job.indices[b.first+j]=base+(g.index?g.index.getX(j):j);
        indexBudget--;
      }
      if(this.faceIndex<b.size)return;
      this.faceIndex=this.index=0;this.cursor++;
    }
    if(this.cursor!==this.layout.length)return;
    const d=this.device!,g=this.gpu!;
    const make=(size:number,usage:number)=>d.createBuffer({size,usage});
    const vertices=make(job.vertices.byteLength,128|8),indices=make(job.indices.byteLength,128|8);
    const items=make(this.instances.byteLength,128|8),params=make(this.view.byteLength,64|8);
    const args=make(16,256|128|8|4),list=make(16*this.stats.triangles,128);
    d.queue.writeBuffer(args,0,new Uint32Array([3,0,0,0]));
    const entry=(buffer:BufferHandle,binding:number)=>({binding,resource:{buffer}});
    const select=d.createBindGroup({layout:g.compute.getBindGroupLayout(0),entries:[params,vertices,items,indices,args,list].map(entry)});
    const render=d.createBindGroup({layout:g.draw.getBindGroupLayout(0),entries:[entry(params,0),entry(vertices,1),entry(items,2),entry(list,6)]});
    const w=this.w,h=this.h;
    const target=(format:string)=>d.createTexture({size:[w,h],format,usage:16|1});
    const color=target('rgba8unorm'),packed=target('rgba8unorm'),depth=target('depth32float');
    const atlas=new VisibilityCanvas(d,w,h,2);
    this.batch={vertices,indices,items,params,list,args,select,render,color,depth,packed,atlas,imported:false};
    const u=this.mesh.material.uniforms;
    u.layer.value=atlas.texture;u.viewport.value.set(w,h);
  }

  private upload(){
    const job=this.staging!,b=this.batch!,q=this.device!.queue;
    // Keep large city meshes from turning one frame into a multi-MiB upload.
    const start=this.uploadOffset,split=job.vertices.length,end=Math.min(start+65536,split+job.indices.length);
    if(start<split)q.writeBuffer(b.vertices,4*start,job.vertices.subarray(start,Math.min(end,split)));
    if(end>split){
      const offset=Math.max(0,start-split);
      q.writeBuffer(b.indices,4*offset,job.indices.subarray(offset,end-split));
    }
    this.uploadOffset=end;
    if(end===split+job.indices.length){this.staging=undefined;this.stats.uploads++;}
  }

  private capture(c:T.PerspectiveCamera,l:Lights){
    const v=this.view;
    this.matrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).toArray(v);
    c.position.toArray(v,16);
    l.key.position.toArray(v,20);l.fill.position.toArray(v,24);
    const tint=(a:T.Color,k:number,i:number)=>this.color.copy(a).multiplyScalar(k).toArray(v,i);
    tint(l.key.color,l.key.intensity,28);tint(l.fill.color,l.fill.intensity,32);
    tint(l.ambient.color,l.ambient.intensity,36);tint(l.ambient.groundColor,l.ambient.intensity,40);
    const e=c.projectionMatrix.elements;
    this.mesh.material.uniforms.coefficients.value.set(e[10],e[14]);
  }
  private pose(time:number){
    const f=this.instances,words=new Uint32Array(f.buffer);
    let at=0;
    for(const {mesh,kind,count,first,size} of this.layout){
      mesh.updateWorldMatrix(true,false);
      const mat=mesh.material as T.MeshLambertMaterial;
      const scale=1023*mat.emissiveIntensity;
      const radiance=(v:number)=>Math.min(1023,Math.max(0,Math.round(v*scale)));
      const e=mat.emissive;
      const flags=radiance(e.r)|(radiance(e.g)<<10)|(radiance(e.b)<<20)|(mat.side===T.DoubleSide?1<<30:0);
      for(let i=0;i<count;i++){
        this.matrix.copy(mesh.matrixWorld);
        this.color.setRGB(1,1,1);
        let gust=0;
        if(mesh instanceof T.InstancedMesh){
          mesh.getMatrixAt(i,this.part);
          this.matrix.multiply(this.part);
          if(mesh.instanceColor)mesh.getColorAt(i,this.color);
          if(kind==='trees'){
            const m=this.part.elements;
            gust=Math.sin(m[12]*.17+m[14]*.13+time*1.31);
          }
        }
        this.matrix.toArray(f,at);this.color.multiply(mat.color).toArray(f,at+16);
        f[at+19]=gust;
        words[at+20]=first;words[at+21]=size;words[at+22]=kinds.indexOf(kind);words[at+23]=flags;
        at+=wordsPerItem;
      }
    }
  }

  private matches(){
    const a=this.saved,b=this.instances;
    const before=new Uint32Array(a.buffer),now=new Uint32Array(b.buffer);
    for(let i=0;i<b.length;i+=wordsPerItem){
      // Allow subpixel articulation on distant bodies only. Keep the
      // original transforms for buildings and trees in exact agreement.
      const distance=Math.hypot(b[i+12]-this.view[16],b[i+13]-this.view[17],b[i+14]-this.view[18]);
      if(before[i+23]!==now[i+23])return false;
      const dynamic=i>=(this.stats.buildings+this.stats.quays+this.stats.trees)*wordsPerItem;
      const tol=dynamic?Math.min(.04,.12*distance/this.h):.0002;
      for(let k=0;k<20;k++)if(Math.abs(a[i+k]-b[i+k])>(k===19?.065:k<16?tol:.0002))return false;
    }
    return true;
  }
  private sameCamera(snapshot:Float32Array){
    return this.view.every((v,i)=>Math.abs(v-snapshot[i])<(i<20?.00001:.002));
  }
  private submit(time:number){
    const d=this.device!,g=this.gpu!,b=this.batch!,start=performance.now();
    this.ready=false;this.time=time;
    this.saved.set(this.instances);this.submitted.set(this.view);
    d.queue.writeBuffer(b.params,0,this.view);
    d.queue.writeBuffer(b.items,0,this.instances);
    const cmd=d.createCommandEncoder();
    cmd.clearBuffer(b.args,4,4);
    const compute=cmd.beginComputePass();
    compute.setPipeline(g.compute);compute.setBindGroup(0,b.select);
    compute.dispatchWorkgroups(this.itemCount);compute.end();
    const render=cmd.beginRenderPass({
      colorAttachments:[b.color,b.packed].map(tex=>({view:tex.createView(),clearValue:[0,0,0,1],loadOp:'clear',storeOp:'store'})),
      depthStencilAttachment:{view:b.depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}
    });
    render.setPipeline(g.draw);render.setBindGroup(0,b.render);
    render.drawIndirect(b.args,0);render.end();
    b.imported=false;
    d.queue.submit([cmd.finish()]);
    const st=this.stats;
    st.inFlight=1;st.draws++;st.submitted+=this.layout.length;
    void d.queue.onSubmittedWorkDone().then(()=>{
      if(b!==this.batch)return;
      this.ready=!this.idle&&this.sameCamera(this.submitted);
      st.inFlight=0;st.latencyMs=performance.now()-start;
    }).catch(()=>{if(b===this.batch)this.fail();});
  }

  update(r:T.WebGLRenderer,c:T.PerspectiveCamera,lights:Lights,set:SurfaceSet,time:number,budget:number){
    this.restore();
    const st=this.stats;
    this.mesh.visible=st.active=false;st.budget=budget;
    if(this.closed||this.started&&!this.gpu)return;
    try{
      const {x:w,y:h}=r.getDrawingBufferSize(this.size);
      // A slow colour/depth transfer must never become an endless stream
      // of stale herd poses. During recovery keep only static urban batches.
      if(this.cooldown>0){
        this.cooldown--;
        this.urban.buildings=set.buildings;this.urban.quays=set.quays;
        set=this.urban;
      }
      const limit=Math.min(this.device?.limits.maxTextureDimension2D??8192,r.capabilities.maxTextureSize);
      if(!budget||!w||!h||w*2>limit||h>limit||r.capabilities.reversedDepthBuffer||r.capabilities.logarithmicDepthBuffer||
        !kinds.some(k=>set[k].length)||surfaceCost(w,h,0,0,0,0).bytes>budget){
        if(this.candidates.length&&(!budget||st.bytes>budget||++this.idle>60))this.trim();
        return;
      }
      this.capture(c,lights);
      const stable=this.sameCamera(this.previous);
      this.previous.set(this.view);
      if(!stable){st.skipped++;if(this.candidates.length&&++this.idle>60)this.trim();return;}
      this.idle=0;
      if(!this.started){
        this.started=true;
        const gpu=(globalThis.navigator as {gpu?:GPU})?.gpu;
        if(gpu)void this.init(r,gpu);
        return;
      }
      if(!this.gpu)return;
      if(!this.same(set,w,h)||this.plannedBudget!==budget){
        if(st.inFlight)return;
        this.plan(set,w,h,budget);
      }
      if(this.staging&&!this.batch)this.pack();
      if(!this.batch)return;
      if(this.staging){
        this.upload();
        if(this.staging)return;
      }
      this.pose(time);
      if(this.ready&&this.sameCamera(this.submitted)&&this.matches()){
        const b=this.batch;
        if(!b.imported){
          st.importMs=b.atlas.present(r,b.color,b.packed);
          st.imports++;b.imported=true;
        }
        this.mesh.visible=st.active=true;st.reused++;
        for(const b of this.layout){this.hidden.push(b.mesh);b.mesh.visible=false;}
        return;
      }
      if(st.inFlight){st.skipped++;return;}
      if(this.ready&&(st.creatures||st.trees||st.traffic||st.pasture)&&Math.abs(time-this.time)>.125&&st.latencyMs>100){
        this.cooldown=120;st.skipped++;this.trim();return;
      }
      // Do not pay for repeated submissions of constantly moving poses.
      if((st.creatures||st.traffic||st.pasture)&&st.draws&&Math.abs(time-this.time)<.08&&time!==this.time){st.skipped++;return;}
      this.submit(time);
    }catch{this.fail();}
  }

  // Called in finally after rendering. Native visibility still belongs to
  // the city/woodland/animal systems and must survive an interrupted frame.
  restore(){
    for(const m of this.hidden)m.visible=true;
    this.hidden.length=0;
  }
  private trim(){
    const b=this.batch;
    this.batch=undefined;
    if(b){
      for(const q of [b.vertices,b.indices,b.items,b.list,b.args,b.params,b.packed,b.color,b.depth])q.destroy();
      b.atlas.dispose();
      const u=this.mesh.material.uniforms;u.layer.value=null;
    }
    this.ready=false;this.staging=undefined;this.layout=[];this.candidates=[];this.plannedBudget=0;
    this.cursor=this.vertex=this.index=this.faceIndex=this.uploadOffset=this.itemCount=this.w=this.h=0;
    this.instances=this.saved=new Float32Array(0);
    Object.assign(this.stats,{buildings:0,trees:0,creatures:0,traffic:0,quays:0,pasture:0,triangles:0,ram:0,bytes:0,inFlight:0});
  }
  private fail(){if(!this.closed){this.stats.failures++;this.dispose();}}
  dispose(){
    if(this.closed)return;
    this.closed=true;this.contextLife.abort();
    this.restore();this.trim();this.mesh.visible=this.stats.active=false;
    this.urban.buildings=[];this.urban.quays=[];
    this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();
    this.gpu=undefined;this.device?.destroy();this.device=undefined;
  }
}
