import * as T from 'three';
import {checkCanvas,VisibilityCanvas} from './VisibilityCanvas.ts';

// Only the optional indirect pass needs WebGPU. Keep the WebGL build and
// Node tools independent of the browser's WebGPU type declarations.
export type BufferHandle={destroy():void};
export type ColorTarget={destroy():void;createView():unknown};
export type Pipeline={getBindGroupLayout(index:number):unknown};
type Pass={setPipeline(pipe:Pipeline):void;setBindGroup(index:number,b:unknown):void;end():void};
export type Device={
  limits:{maxTextureDimension2D:number};
  lost:Promise<unknown>;destroy():void;
  addEventListener(event:'uncapturederror',handler:()=>void):void;
  queue:{writeBuffer(buffer:BufferHandle,offset:number,data:Float32Array|Uint32Array):void;
    submit(commands:unknown[]):void;onSubmittedWorkDone():Promise<void>};
  createBuffer(spec:object):BufferHandle;
  createTexture(spec:object):ColorTarget;
  createShaderModule(spec:object):unknown;
  createComputePipelineAsync(spec:object):Promise<Pipeline>;
  createRenderPipelineAsync(spec:object):Promise<Pipeline>;
  createBindGroup(spec:object):unknown;
  createCommandEncoder():{
    clearBuffer(buffer:BufferHandle,offset:number,size:number):void;
    beginComputePass():Pass&{dispatchWorkgroups(n:number):void};
    beginRenderPass(spec:object):Pass&{drawIndirect(buffer:BufferHandle,offset:number):void};
    copyTextureToTexture(source:object,target:object,size:object):void;
    finish():unknown;
  };
};
type Adapter={requestDevice():Promise<Device>;isFallbackAdapter?:boolean;
  info?:{isFallbackAdapter?:boolean;architecture?:string;description?:string}};
export type GPU={requestAdapter():Promise<Adapter|null>};
// An unaccelerated compositor may expose compute without a compatible
// WebGPU swap chain. Only the dedicated Vulkan QA process opts into that.
export function softwareAdapter(adapter:Adapter){
  const i=adapter.info;
  return !!(i?.isFallbackAdapter||adapter.isFallbackAdapter||/swiftshader|llvmpipe|software/i.test((i?.architecture??'')+' '+(i?.description??'')));
}
type Output={color:ColorTarget;atlas:VisibilityCanvas;w:number;h:number;imported:boolean};
type Catalog=T.Points<T.BufferGeometry,T.ShaderMaterial>;
const code=`
struct View {
  earth:mat4x4f, clip:mat4x4f, eye:vec4f, solar:vec4f, lunar:vec4f, viewport:vec4f
}
struct Arguments {vertices:u32, count:atomic<u32>, firstVertex:u32, firstInstance:u32}
@group(0) @binding(0) var<storage,read> stars:array<vec4f>;
@group(0) @binding(1) var<uniform> view:View;
@group(0) @binding(2) var<storage,read_write> args:Arguments;
@group(0) @binding(3) var<storage,read_write> list:array<vec4f>;
@group(0) @binding(4) var<storage,read> points:array<vec4f>;

@compute @workgroup_size(64)
fn selectStars(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=arrayLength(&stars)){return;}
  let s=stars[id.x];
  let ray=(view.earth*vec4f(s.xyz,0.)).xyz;
  let p=view.clip*vec4f(ray,1.);
  if(p.w<=0.||any(abs(p.xy)>vec2f(p.w))){return;}
  let axis=vec3f(1.,1.,view.solar.w);
  let edge=dot(view.eye.xyz*axis,normalize(ray*axis))+sqrt(max(0.,view.eye.w));
  let light=clamp((8.-s.w)/6.7,.16,1.);
  let flux=light*view.lunar.w*smoothstep(.002,.038,edge)
    *smoothstep(.006,.048,length(ray-view.solar.xyz))
    *smoothstep(.0046,.0055,length(ray-view.lunar.xyz));
  if(flux<.001){return;}
  let slot=atomicAdd(&args.count,1u);
  list[slot]=vec4f(p.xy/p.w,(1.68+5.8*light*light)*view.viewport.z,flux);
}
struct Vertex { @builtin(position) pos:vec4f, @location(0) uv:vec2f, @location(1) flux:f32 }
@vertex
fn quad(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32)->Vertex{
  let corners=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),
    vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.));
  let q=points[i];
  let xy=corners[v];
  return Vertex(vec4f(q.xy+xy*q.z/view.viewport.xy,0.,1.),xy*.5,q.w);
}
@fragment
fn sparkle(in:Vertex)->@location(0) vec4f{
  let d=length(in.uv);
  let tint=mix(vec3f(.48,.69,.97),vec3f(1.,.91,.73),in.flux);
  let intensity=in.flux*((1.-smoothstep(0.,.28,d))+.28*exp(-d*d*13.));
  return vec4f(tint*min(1.,intensity),1.);
}`;

// The compute pass appends only stars above the ellipsoid and away from
// the Sun and Moon. Its counter is the draw's instance count. Only the final
// colour layer crosses APIs. Neither the list nor the arguments leave the GPU.
export class IndirectStars{
  readonly stats={active:false,draws:0,reused:0,skipped:0,failures:0,stars:0,bytes:0,ram:0,inFlight:0,latencyMs:0,importMs:0,imports:0};
  private device?:Device;
  private gpu?:{compute:Pipeline;draw:Pipeline;select:unknown;render:unknown;args:BufferHandle;
    params:BufferHandle};
  private output?:Output;
  private ready=false;
  private snapshot=new Float32Array(48);
  private previous=new Float32Array(48);
  private source?:Catalog;
  private closed=false;
  private view=new Float32Array(48);
  private a=new T.Matrix4();
  private b=new T.Matrix4();
  private size=new T.Vector2();
  private idle=0;
  readonly mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms:{sky:{value:null}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 v; uniform sampler2D sky; void main(){gl_FragColor=vec4(texture2D(sky,vec2(v.x,1.-v.y)).rgb,1.);}',
  }));

  private readonly contextLife=new AbortController();
  private readonly testSoftware:boolean;
  constructor(testSoftware=false){
    this.testSoftware=testSoftware;
    this.mesh.visible=this.mesh.frustumCulled=false;
    this.mesh.renderOrder=-999;
    this.mesh.name='Étoiles · WebGPU indirect';
  }
  private async init(r:T.WebGLRenderer,gpu:GPU,source:Catalog){
    try{
      const adapter=await gpu.requestAdapter();
      if(this.closed||!adapter||!this.testSoftware&&softwareAdapter(adapter))return;
      const d=await adapter.requestDevice();
      if(this.closed){d.destroy();return;}
      this.device=d;
      const fail=()=>{if(d===this.device)this.fail();};
      void d.lost.then(fail);
      d.addEventListener('uncapturederror',fail);
      if(!checkCanvas(r,d)){this.fail();return;}
      r.domElement.addEventListener('webglcontextlost',fail,{signal:this.contextLife.signal});
      const format='rgba8unorm';
      const shader=d.createShaderModule({code});
      const add={operation:'add',srcFactor:'one',dstFactor:'one'};
      const [compute,draw]=await Promise.all([
        d.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'selectStars'}}),
        d.createRenderPipelineAsync({layout:'auto',vertex:{module:shader,entryPoint:'quad'},
          fragment:{module:shader,entryPoint:'sparkle',targets:[{format,blend:{color:add,alpha:add}}]}}),
      ]);
      if(this.device!==d)return;
      const {position,mag}=source.geometry.attributes;
      const data=new Float32Array(mag.count*4);
      for(let i=0;i<mag.count;i++){
        data[i*4]=position.getX(i);data[i*4+1]=position.getY(i);
        data[i*4+2]=position.getZ(i);data[i*4+3]=mag.getX(i);
      }
      // COPY_SRC 4, COPY_DST 8, UNIFORM 64, STORAGE 128, INDIRECT 256.
      const stars=d.createBuffer({size:data.byteLength,usage:128|8});
      const params=d.createBuffer({size:this.view.byteLength,usage:64|8});
      const args=d.createBuffer({size:16,usage:256|128|8|4});
      const list=d.createBuffer({size:data.byteLength,usage:128});
      d.queue.writeBuffer(stars,0,data);
      d.queue.writeBuffer(args,0,new Uint32Array([6,0,0,0]));
      const entry=(buffer:BufferHandle,binding:number)=>({binding,resource:{buffer}});
      const select=d.createBindGroup({layout:compute.getBindGroupLayout(0),entries:[stars,params,args,list].map(entry)});
      const render=d.createBindGroup({layout:draw.getBindGroupLayout(0),entries:[entry(params,1),entry(list,4)]});
      this.gpu={compute,draw,select,render,args,params};
      this.stats.stars=mag.count;
      this.stats.bytes=data.byteLength*2+this.view.byteLength+16;
    }catch{this.fail();}
  }

  update(r:T.WebGLRenderer,c:T.Camera,source:Catalog,budgetBytes:number){
    const s=this.stats;
    this.mesh.visible=s.active=false;source.material.visible=true;
    const {x:w,y:h}=r.getDrawingBufferSize(this.size);
    const count=source.geometry.attributes.mag?.count??0;
    // Colour target, transient presentation image and WebGL texture.
    const bytes=32*count+208+w*h*12;
    if(this.closed||!source.visible||!count||!w||!h||bytes>budgetBytes){
      if(this.gpu&&++this.idle>60)this.trim();
      return;
    }
    this.idle=0;
    if(!this.source){
      this.source=source;
      const gpu=(globalThis.navigator as {gpu?:GPU})?.gpu;
      if(gpu)void this.init(r,gpu,source);
      return;
    }
    const g=this.gpu,d=this.device;
    if(!g||!d||Math.max(w,h)>Math.min(d.limits.maxTextureDimension2D,r.capabilities.maxTextureSize))return;
    try{
      const u=source.material.uniforms,v=this.view;
      this.a.setFromMatrix3(u.starFrame.value).toArray(v);
      this.a.extractRotation(c.matrixWorldInverse).multiply(this.b.setFromMatrix3(u.localFrame.value));
      this.a.premultiply(c.projectionMatrix).toArray(v,16);
      u.eye.value.toArray(v,32);v[35]=u.eyeNorm.value;
      u.solar.value.toArray(v,36);v[39]=u.flatten.value;
      u.lunar.value.toArray(v,40);v[43]=u.exposure.value;
      v[44]=w;v[45]=h;v[46]=u.pixelRatio.value;
      // Wait out turns on the native points path. Never display a texture
      // from another view, even when the previous submission is unfinished.
      const close=(pose:Float32Array)=>v.every((value,i)=>Math.abs(value-pose[i])<=
        (i>=44?0:i===43?.002:.14/Math.max(w,h)));
      const stable=close(this.previous);
      this.previous.set(v);
      if(this.ready&&this.output&&close(this.snapshot)){
        if(!this.output.imported){
          s.importMs=this.output.atlas.present(r,this.output.color);
          s.imports++;this.output.imported=true;
        }
        s.active=true;s.reused++;
        this.mesh.material.transparent=source.material.transparent;
        this.mesh.visible=true;
        source.material.visible=false;
        return;
      }
      if(!stable||s.inFlight){s.skipped++;return;}
      if(!this.output||this.output.w!==w||this.output.h!==h){
        this.trim();
        const color=d.createTexture({size:[w,h],format:'rgba8unorm',usage:16|1});
        const atlas=new VisibilityCanvas(d,w,h,1);
        this.output={color,atlas,w,h,imported:false};
        this.mesh.material.uniforms.sky.value=atlas.texture;
        s.bytes=bytes;s.ram=0;
      }
      const output=this.output;
      this.ready=false;this.snapshot.set(v);
      const start=performance.now();
      d.queue.writeBuffer(g.params,0,v);
      const cmd=d.createCommandEncoder();
      cmd.clearBuffer(g.args,4,4);
      const pass=cmd.beginComputePass();
      pass.setPipeline(g.compute);pass.setBindGroup(0,g.select);
      pass.dispatchWorkgroups(Math.ceil(count/64));pass.end();
      const render=cmd.beginRenderPass({colorAttachments:[{view:output.color.createView(),
        clearValue:[0,0,0,1],loadOp:'clear',storeOp:'store'}]});
      render.setPipeline(g.draw);render.setBindGroup(0,g.render);
      render.drawIndirect(g.args,0);render.end();
      output.imported=false;
      d.queue.submit([cmd.finish()]);
      s.inFlight=1;s.draws++;
      void d.queue.onSubmittedWorkDone().then(()=>{
        if(output!==this.output)return;
        this.ready=!this.idle&&close(this.snapshot);
        s.inFlight=0;s.latencyMs=performance.now()-start;
      }).catch(()=>{if(this.output===output)this.fail();});
    }catch{this.fail();}
  }

  private trim(){
    const output=this.output;
    if(!output)return;
    this.output=undefined;this.ready=false;
    output.color.destroy();output.atlas.dispose();
    this.mesh.material.uniforms.sky.value=null;
    this.stats.ram=this.stats.inFlight=0;
    this.stats.bytes=this.stats.stars*32+208;
  }
  private fail(){
    if(!this.closed){this.stats.failures++;this.dispose();}
  }
  dispose(){
    if(this.closed)return;
    this.closed=true;this.contextLife.abort();
    this.mesh.visible=this.stats.active=false;
    if(this.source)this.source.material.visible=true;
    this.mesh.removeFromParent();this.mesh.material.dispose();this.mesh.geometry.dispose();
    this.trim();this.gpu=undefined;
    this.device?.destroy();this.device=undefined;
    this.stats.bytes=this.stats.inFlight=0;
  }
}
