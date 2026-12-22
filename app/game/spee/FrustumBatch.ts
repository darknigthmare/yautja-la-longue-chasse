import * as T from 'three';

// Structural types keep WebGPU optional in the WebGL build and in Node tests.
type BufferHandle={
  destroy():void;mapAsync(mode:number):Promise<void>;getMappedRange():ArrayBuffer;unmap():void;
};
type Pipeline={getBindGroupLayout(index:number):unknown};
type ComputePass={setPipeline(pipe:Pipeline):void;setBindGroup(slot:number,group:unknown):void;
  dispatchWorkgroups(n:number):void;end():void};
type Device={
  lost:Promise<unknown>; destroy():void;
  queue:{writeBuffer(buffer:BufferHandle,offset:number,data:Float32Array):void;submit(commands:unknown[]):void};
  createShaderModule(spec:{code:string}):unknown;
  createComputePipelineAsync(spec:object):Promise<Pipeline>;
  createBuffer(spec:{size:number;usage:number}):BufferHandle;
  createBindGroup(spec:object):unknown;
  createCommandEncoder():{beginComputePass():ComputePass;copyBufferToBuffer(a:BufferHandle,x:number,b:BufferHandle,y:number,n:number):void;finish():unknown};
};
type Adapter={requestDevice():Promise<Device>};
type GPU={requestAdapter():Promise<Adapter|null>};
type Resources={input:BufferHandle;planes:BufferHandle;result:BufferHandle;read:BufferHandle;group:unknown;capacity:number};
const shader=`
struct Parameters {planes:array<vec4f,6>, info:vec4f};
@group(0) @binding(0) var<storage,read> spheres:array<vec4f>;
@group(0) @binding(1) var<uniform> params:Parameters;
@group(0) @binding(2) var<storage,read_write> flags:array<u32>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if (i>=u32(params.info.x)){return;}
  let s=spheres[i];
  let margin=s.w+0.32+0.036*length(s.xyz);
  var visible=1u;
  for(var p=0u;p<6u;p++){
    let plane=params.planes[p];
    if(dot(plane.xyz,s.xyz)+plane.w < -margin){visible=0u;break;}
  }
  flags[i]=visible;
}`;
const minCount=512,maxCount=1048576;
// A buffered result can only reject an object if the new six planes stay
// within the shader's safety margin. Rapid camera movement forces a CPU test.
function compatible(a:Float32Array,b:Float32Array){
  for(let i=0;i<24;i+=4){
    if(Math.abs(a[i+3]-b[i+3])>.25||Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2])>.03)return false;
  }
  return true;
}
export class FrustumBatch{
  readonly stats={mode:'CPU',tested:0,visible:0,dispatches:0,accepted:0};
  private matrix=new T.Matrix4();
  private frustum=new T.Frustum();
  private current=new Float32Array(28);
  private submitted=new Float32Array(28);
  private previous=new Float32Array(28);
  private maskCPU=new Uint32Array(0);
  private maskGPU=new Uint32Array(0);
  private device?:Device;
  private pipe?:Pipeline;
  private resources?:Resources;
  private revision=-1;
  private loaded?:Float32Array;
  private uploadedCount=0;
  private generation=0;
  private valid=false;
  private pending=false;
  private requested=false;
  private disposed=false;
  private async init(gpu:GPU){
    try{
      const a=await gpu.requestAdapter();
      if(!a||this.disposed)return;
      const d=await a.requestDevice();
      if(this.disposed){d.destroy();return;}
      this.device=d;
      void d.lost.then(()=>{if(this.device===d)this.release();});
      const pipe=await d.createComputePipelineAsync({layout:'auto',compute:{module:d.createShaderModule({code:shader}),entryPoint:'main'}});
      if(!this.disposed&&this.device===d)this.pipe=pipe;
    }catch{this.release();}
  }
  private clearBuffers(){
    const b=this.resources;
    if(b)for(const buffer of [b.input,b.planes,b.result,b.read])buffer.destroy();
    this.resources=undefined;this.loaded=undefined;this.valid=false;
  }
  private release(){
    this.clearBuffers();
    this.pipe=undefined;
    const d=this.device;this.device=undefined;d?.destroy();
  }
  private allocate(d:Device,pipe:Pipeline,count:number){
    this.clearBuffers();
    const capacity=2**Math.ceil(Math.log2(count));
    // WebGPU usage flags: MAP_READ 1, COPY_SRC 4, COPY_DST 8, UNIFORM 64, STORAGE 128.
    const input=d.createBuffer({size:capacity*16,usage:128|8});
    const planes=d.createBuffer({size:112,usage:64|8});
    const result=d.createBuffer({size:capacity*4,usage:128|4});
    const read=d.createBuffer({size:capacity*4,usage:8|1});
    const group=d.createBindGroup({layout:pipe.getBindGroupLayout(0),
      entries:[input,planes,result].map((buffer,binding)=>({binding,resource:{buffer}}))});
    return this.resources={capacity,input,planes,result,read,group};
  }
  private async submit(d:Device,pipe:Pipeline,bounds:Float32Array,count:number,revision:number){
    this.pending=true;
    const generation=this.generation;
    try{
      const b=this.resources&&this.resources.capacity>=count?this.resources:this.allocate(d,pipe,count);
      if(this.loaded!==bounds||this.revision!==revision||count!==this.uploadedCount){
        d.queue.writeBuffer(b.input,0,bounds.subarray(0,count*4));
        this.loaded=bounds;this.revision=revision;this.uploadedCount=count;
      }
      this.submitted.set(this.current);this.submitted[24]=count;
      d.queue.writeBuffer(b.planes,0,this.submitted);
      const cmd=d.createCommandEncoder(),pass=cmd.beginComputePass();
      pass.setPipeline(pipe);pass.setBindGroup(0,b.group);pass.dispatchWorkgroups(Math.ceil(count/64));pass.end();
      cmd.copyBufferToBuffer(b.result,0,b.read,0,count*4);
      d.queue.submit([cmd.finish()]);this.stats.dispatches++;
      await b.read.mapAsync(1);
      if(!this.disposed&&generation===this.generation&&this.resources===b){
        if(this.maskGPU.length<count)this.maskGPU=new Uint32Array(b.capacity);
        this.maskGPU.set(new Uint32Array(b.read.getMappedRange(),0,count));
        this.previous.set(this.submitted);
        this.valid=true;
      }
      b.read.unmap();
    }catch{this.release();}finally{this.pending=false;}
  }
  /** One local frame per batch. Keep the sphere buffer stable and increment
   * revision when any center, radius, or slot changes. Only read count flags. */
  mask(camera:T.Camera,world:T.Matrix4,bounds:Float32Array,count:number,revision:number){
    if(!Number.isSafeInteger(count)||count<0||count*4>bounds.length)throw new RangeError('Nombre de sphères invalide');
    const eligible=count>=minCount&&count<=maxCount&&!this.disposed;
    if(eligible&&!this.requested){
      this.requested=true;
      const gpu=(globalThis.navigator as {gpu?:GPU}|undefined)?.gpu;
      if(gpu)void this.init(gpu);
    }
    const planes=this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(world)).planes;
    const current=this.current;
    for(let i=0;i<6;i++){
      planes[i].normal.toArray(current,i*4);
      current[i*4+3]=planes[i].constant;
    }
    if(this.loaded!==bounds||revision!==this.revision||this.uploadedCount!==count){
      this.valid=false;
      this.generation++;
    }
    const useGPU=eligible&&this.valid&&compatible(current,this.previous);
    if(eligible&&this.device&&this.pipe&&!this.pending&&(!useGPU||!current.every((v,i)=>i>=24||v===this.previous[i])))
      void this.submit(this.device,this.pipe,bounds,count,revision);
    const stats=this.stats;
    stats.mode=useGPU?'WebGPU':'CPU';stats.tested=count;stats.visible=0;
    if(useGPU){
      stats.accepted++;
      for(let i=0;i<count;i++)stats.visible+=this.maskGPU[i];
      return this.maskGPU;
    }
    if(this.maskCPU.length<count)this.maskCPU=new Uint32Array(2**Math.ceil(Math.log2(count)));
    for(let i=0,j=0;i<count;i++,j+=4){
      const x=bounds[j],y=bounds[j+1],z=bounds[j+2],threshold=-bounds[j+3]-.005;
      let show=1;
      for(let k=0;k<6;k++){
        const {normal:n,constant}=planes[k];
        if(n.x*x+n.y*y+n.z*z+constant<threshold){show=0;break;}
      }
      this.maskCPU[i]=show;stats.visible+=show;
    }
    return this.maskCPU;
  }
  dispose(){
    this.disposed=true;this.release();this.maskCPU=new Uint32Array(0);this.maskGPU=new Uint32Array(0);
  }
}
