import * as T from 'three';
import type {BufferHandle,ColorTarget,Device,GPU,Pipeline} from './VisibilityStars.ts';
import {surfaceFragment,surfaceShader} from './VisibilitySurfaceShader.ts';

// Three opaque Lambert paths share the indirect draw. More complex shaders,
// thermal vision, nearby LODs and all transparent objects stay in WebGL.
export type SurfaceKind='buildings'|'trees'|'creatures';
export type SurfaceSet=Record<SurfaceKind,T.Mesh[]>;
const kinds:SurfaceKind[]=['buildings','trees','creatures'];
type Lights={key:T.DirectionalLight;fill:T.DirectionalLight;ambient:T.HemisphereLight};
type Layout={mesh:T.Mesh;kind:SurfaceKind;geometry:T.BufferGeometry;count:number;first:number;size:number;version:number};
type Batch={vertices:BufferHandle;indices:BufferHandle;items:BufferHandle;list:BufferHandle;
  args:BufferHandle;params:BufferHandle;select:unknown;render:unknown;bridge:BufferHandle;
  color:ColorTarget;depth:ColorTarget;rgb:T.DataTexture;z:T.DataTexture;plane:number};
const mib=1048576;
const wordsPerVertex=12,wordsPerItem=24,wordsPerView=44;
const capacity=4096;
// Colour + depth on each renderer, and the staging buffer between them.
export function surfaceCost(w:number,h:number,vertices:number,indices:number,items:number,triangles:number){
  const plane=Math.ceil(w/64)*64*h*4;
  const source=(vertices*wordsPerVertex+indices+items*wordsPerItem+wordsPerView)*4;
  return {ram:plane*2+source+items*wordsPerItem*4,bytes:plane*4+w*h*8+source+16+16*triangles,plane};
}
export function surfaceLimit(pressure:number){
  return [72,36,14][Math.min(2,Math.max(0,pressure|0))]*mib;
}
function revision(g:T.BufferGeometry){
  const p=g.attributes.position;
  return p instanceof T.InterleavedBufferAttribute?p.data.version:p.version;
}
function meshCount(m:T.Mesh){return m instanceof T.InstancedMesh?m.count:1;}
function valid(m:T.Mesh){
  const g=m.geometry,a=g.attributes,p=a.position,n=a.normal;
  return !!p&&!!n&&p.count===n.count&&p.count>0&&g.drawRange.start===0&&
    g.drawRange.count===Infinity&&(g.index?.count??p.count)%3===0;
}

// Each view owns its surface. No second colour or depth copy is pending
// while an earlier mapping is unfinished.
export class IndirectSurface{
  readonly stats={active:false,draws:0,submitted:0,reused:0,failures:0,skipped:0,
    bytes:0,ram:0,inFlight:0,latencyMs:0,buildings:0,trees:0,creatures:0,triangles:0,
    budget:0,overBudget:0,uploads:0};
  readonly mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),layer:{value:null},depths:{value:null},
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
  private batch?:Batch;
  private cursor=0;
  private vertex=0;
  private w=0;private h=0;
  private index=0;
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
  private readonly urban:SurfaceSet={buildings:[],trees:[],creatures:[]};
  private staging?:{vertices:Float32Array;indices:Uint32Array};
  private hidden:T.Mesh[]=[];
  constructor(){
    this.mesh.visible=this.mesh.frustumCulled=false;
    this.mesh.name='Terre · surfaces indirectes';
    this.mesh.renderOrder=-2;
  }
  private async init(gpu:GPU){
    try{
      const a=await gpu.requestAdapter();
      if(!a||this.closed)return;
      const d=await a.requestDevice();
      if(this.closed){d.destroy();return;}
      this.device=d;
      const fail=()=>{if(d===this.device)this.fail();};
      void d.lost.then(fail);
      d.addEventListener('uncapturederror',fail);
      const shader=d.createShaderModule({code:surfaceShader});
      const [compute,draw]=await Promise.all([
        d.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'gather'}}),
        d.createRenderPipelineAsync({layout:'auto',vertex:{module:shader,entryPoint:'surface'},
          fragment:{module:shader,entryPoint:'illuminate',targets:[{format:'rgba8unorm'}]},
          depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less'}})
      ]);
      if(this.device===d)this.gpu={compute,draw};
    }catch{this.fail();}
  }

  private same(set:SurfaceSet,w:number,h:number){
    if(w!==this.w||h!==this.h)return false;
    let i=0;
    for(const k of kinds)for(const m of set[k]){
      const old=this.layout[i++];
      if(!old||old.mesh!==m||old.kind!==k||old.geometry!==m.geometry||old.count!==meshCount(m)||
        old.version!==revision(m.geometry))return false;
    }
    return i===this.layout.length;
  }
  private plan(set:SurfaceSet,w:number,h:number,budget:number){
    this.trim();
    const st=this.stats;
    let count=0,v=0,i=0,t=0;
    const layout:Layout[]=[];
    for(const kind of kinds)for(const mesh of set[kind]){
      const geometry=mesh.geometry,n=meshCount(mesh);
      if(!valid(mesh)||!n)return;
      const p=geometry.attributes.position;
      const size=geometry.index?.count??p.count;
      if(!size)return;
      layout.push({mesh,kind,geometry,count:n,first:i,size,version:revision(geometry)});
      count+=n;t+=n*size/3;
      v+=p.count;i+=size;
    }
    const cost=surfaceCost(w,h,v,i,count,t);
    if(!count||count>capacity||cost.bytes>budget||t>500000||v>175000||i>550000){
      st.overBudget++;return;
    }
    this.layout=layout;this.w=w;this.h=h;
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
    let left=4096;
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
      for(let j=0;j<b.size;j++)job.indices[b.first+j]=base+(g.index?g.index.getX(j):j);
      this.index=0;this.cursor++;
    }
    if(this.cursor!==this.layout.length)return;
    const d=this.device!,g=this.gpu!;
    const make=(size:number,usage:number)=>d.createBuffer({size,usage});
    const vertices=make(job.vertices.byteLength,128|8),indices=make(job.indices.byteLength,128|8);
    const items=make(this.instances.byteLength,128|8),params=make(this.view.byteLength,64|8);
    const args=make(16,256|128|8|4),list=make(16*this.stats.triangles,128);
    d.queue.writeBuffer(vertices,0,job.vertices);d.queue.writeBuffer(indices,0,job.indices);
    d.queue.writeBuffer(args,0,new Uint32Array([3,0,0,0]));
    const entry=(buffer:BufferHandle,binding:number)=>({binding,resource:{buffer}});
    const select=d.createBindGroup({layout:g.compute.getBindGroupLayout(0),entries:[params,vertices,items,indices,args,list].map(entry)});
    const render=d.createBindGroup({layout:g.draw.getBindGroupLayout(0),entries:[entry(params,0),entry(vertices,1),entry(items,2),entry(list,6)]});
    const w=this.w,h=this.h,stride=Math.ceil(w/64)*64,plane=stride*h*4;
    const target=(format:string)=>d.createTexture({size:[w,h],format,usage:16|1});
    const color=target('rgba8unorm'),depth=target('depth32float'),bridge=make(2*plane,1|8);
    const rgb=new T.DataTexture(new Uint8Array(plane),stride,h);
    const z=new T.DataTexture(new Float32Array(plane/4),stride,h,T.RedFormat,T.FloatType);
    this.batch={vertices,indices,items,params,list,args,select,render,bridge,color,depth,rgb,z,plane};
    const u=this.mesh.material.uniforms;
    u.layer.value=rgb;u.depths.value=z;u.viewport.value.set(w,h);
    this.staging=undefined;
    this.stats.uploads++;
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
        this.matrix.toArray(f,at);this.color.toArray(f,at+16);
        f[at+19]=gust;
        words[at+20]=first;words[at+21]=size;words[at+22]=kinds.indexOf(kind);
        at+=wordsPerItem;
      }
    }
  }

  private matches(){
    const a=this.saved,b=this.instances;
    for(let i=0;i<b.length;i+=wordsPerItem){
      // Allow subpixel articulation on distant bodies only. Keep the
      // original transforms for buildings and trees in exact agreement.
      const distance=Math.hypot(b[i+12]-this.view[16],b[i+13]-this.view[17],b[i+14]-this.view[18]);
      const tol=this.stats.creatures&&i>=(this.stats.buildings+this.stats.trees)*wordsPerItem
        ?Math.min(.01,.08*distance/this.h):.0002;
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
      colorAttachments:[{view:b.color.createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:b.depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}
    });
    render.setPipeline(g.draw);render.setBindGroup(0,b.render);
    render.drawIndirect(b.args,0);render.end();
    const line={buffer:b.bridge,bytesPerRow:b.plane/this.h};
    const size=[this.w,this.h];
    cmd.copyTextureToBuffer({texture:b.color},line,size);
    cmd.copyTextureToBuffer({texture:b.depth,aspect:'depth-only'},{...line,offset:b.plane},size);
    d.queue.submit([cmd.finish()]);
    const st=this.stats;
    st.inFlight=1;st.draws++;st.submitted+=this.layout.length;
    void b.bridge.mapAsync(1).then(()=>{
      if(b!==this.batch)return;
      if(!this.idle&&this.sameCamera(this.submitted)){
        const data=b.bridge.getMappedRange();
        b.rgb.image.data!.set(new Uint8Array(data,0,b.plane));
        b.z.image.data!.set(new Float32Array(data,b.plane,b.plane/4));
        b.rgb.needsUpdate=b.z.needsUpdate=true;
        this.ready=true;
      }
      b.bridge.unmap();st.inFlight=0;st.latencyMs=performance.now()-start;
    }).catch(()=>{if(b===this.batch)this.fail();});
  }

  update(r:T.WebGLRenderer,c:T.PerspectiveCamera,lights:Lights,set:SurfaceSet,time:number,budget:number){
    this.restore();
    const st=this.stats;
    this.mesh.visible=st.active=false;st.budget=budget;
    if(this.closed)return;
    try{
      const {x:w,y:h}=r.getDrawingBufferSize(this.size);
      // A slow colour/depth transfer must never become an endless stream
      // of stale herd poses. During recovery keep only static urban batches.
      if(this.cooldown>0){
        this.cooldown--;
        this.urban.buildings=set.buildings;
        set=this.urban;
      }
      if(!budget||!w||!h||r.capabilities.reversedDepthBuffer||r.capabilities.logarithmicDepthBuffer||
        !kinds.some(k=>set[k].length)||surfaceCost(w,h,0,0,0,0).bytes>budget){
        if(st.bytes&&(!budget||st.bytes>budget||++this.idle>60))this.trim();
        return;
      }
      this.capture(c,lights);
      const stable=this.sameCamera(this.previous);
      this.previous.set(this.view);
      if(!stable){st.skipped++;if(st.bytes&&++this.idle>60)this.trim();return;}
      this.idle=0;
      if(!this.started){
        this.started=true;
        const gpu=(globalThis.navigator as {gpu?:GPU})?.gpu;
        if(gpu)void this.init(gpu);
        return;
      }
      if(!this.gpu)return;
      if(!this.same(set,w,h)||st.bytes>budget){
        if(st.inFlight)return;
        this.plan(set,w,h,budget);
      }
      if(this.staging)this.pack();
      if(!this.batch)return;
      this.pose(time);
      if(this.ready&&this.sameCamera(this.submitted)&&this.matches()){
        this.mesh.visible=st.active=true;st.reused++;
        for(const b of this.layout){this.hidden.push(b.mesh);b.mesh.visible=false;}
        return;
      }
      if(st.inFlight){st.skipped++;return;}
      if(this.ready&&(st.creatures||st.trees)&&Math.abs(time-this.time)>.125&&st.latencyMs>100){
        this.cooldown=120;st.skipped++;this.trim();return;
      }
      // Do not pay for repeated readbacks of constantly moving poses.
      if(st.creatures>0&&st.draws&&Math.abs(time-this.time)<.08&&time!==this.time){st.skipped++;return;}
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
      for(const q of [b.vertices,b.indices,b.items,b.list,b.args,b.params,b.bridge,b.color,b.depth])q.destroy();
      b.rgb.dispose();b.z.dispose();
      const u=this.mesh.material.uniforms;u.layer.value=u.depths.value=null;
    }
    this.ready=false;this.staging=undefined;this.layout=[];
    this.cursor=this.vertex=this.index=this.itemCount=this.w=this.h=0;
    this.instances=this.saved=new Float32Array(0);
    Object.assign(this.stats,{buildings:0,trees:0,creatures:0,triangles:0,ram:0,bytes:0,inFlight:0});
  }
  private fail(){if(!this.closed){this.stats.failures++;this.dispose();}}
  dispose(){
    if(this.closed)return;
    this.closed=true;
    this.restore();this.trim();this.mesh.visible=this.stats.active=false;
    this.urban.buildings=[];
    this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();
    this.gpu=undefined;this.device?.destroy();this.device=undefined;
  }
}
