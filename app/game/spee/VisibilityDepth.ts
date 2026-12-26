import * as T from 'three';
import {WeatherTiming} from './weatherTiming.ts';

// Each pyramid texel covers *all* source samples in a 4×4 block. A clear
// pixel has depth one, so even a one-pixel gap survives every reduction.
const vertexShader=`
precision highp float;
in vec3 position;
void main(){gl_Position=vec4(position,1.);}
`;
const reduceDepth=`
precision highp float;
precision highp sampler2D;
uniform sampler2D source;
out vec4 color;
void main(){
  ivec2 last=textureSize(source,0)-1;
  ivec2 base=ivec2(gl_FragCoord.xy)*4;
  float depth=0.;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){
    depth=max(depth,texelFetch(source,min(last,base+ivec2(i,j)),0).r);
  }
  gl_FragDepth=depth;
  color=vec4(0.);
}
`;
const testBoxes=`
precision highp float;
precision highp sampler2D;
uniform sampler2D bounds,four,sixteen,sixtyFour,coarse;
uniform mat4 clip;
uniform vec2 size;
out vec4 color;
bool behind(sampler2D level,vec2 a,vec2 b,float block,float nearDepth){
  ivec2 lo=ivec2(a/block),hi=ivec2(b/block);
  if(any(greaterThan(hi-lo,ivec2(3))))return false;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){
    ivec2 p=lo+ivec2(i,j);
    if(all(lessThanEqual(p,hi))&&texelFetch(level,p,0).r>=nearDepth)return false;
  }
  return true;
}
void main(){
  color=vec4(0.);
  int id=int(gl_FragCoord.x);
  vec3 low=texelFetch(bounds,ivec2(id,0),0).xyz;
  vec3 high=texelFetch(bounds,ivec2(id,1),0).xyz;
  vec2 a=vec2(1.),b=vec2(-1.);
  float z=1.;
  for(int i=0;i<8;i++){
    vec3 corner=mix(low,high,vec3(i&1,(i>>1)&1,i>>2));
    vec4 p=clip*vec4(corner,1.);
    if(p.w<=0.||p.z<=-p.w)return;
    vec3 q=p.xyz/p.w;
    a=min(a,q.xy);b=max(b,q.xy);z=min(z,q.z);
  }
  // Raster guards for projection, viewport edges and depth quantisation.
  a=clamp(floor((a*.5+.5)*size)-1.,vec2(0.),size-1.);
  b=clamp(floor((b*.5+.5)*size)+1.,vec2(0.),size-1.);
  float side=max(b.x-a.x,b.y-a.y);
  z=z*.5+.5-0.0000005;
  bool hidden=side<=12.?behind(four,a,b,4.,z):
              side<=48.?behind(sixteen,a,b,16.,z):
              side<=192.?behind(sixtyFour,a,b,64.,z):behind(coarse,a,b,256.,z);
  color=vec4(hidden?1.:0.,0.,0.,1.);
}
`;

export const maxProbes=512;
const maxPixels=2_400_000;
function depthTarget(width:number,height:number,source=false){
  const depthTexture=new T.DepthTexture(width,height);
  if(source){
    depthTexture.format=T.DepthStencilFormat;
    depthTexture.type=T.UnsignedInt248Type;
  }
  return new T.WebGLRenderTarget(width,height,{depthTexture,stencilBuffer:source,format:T.RedFormat,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter});
}

// Optional WebGL 2 broad phase. The resolved MSAA depth of a pixel can
// miss subpixel holes. Only a native conservative query may confirm a hide.
export class VisibilityDepth {
  readonly timer=new WeatherTiming();
  readonly stats={bytes:0,passes:0,boxes:0,covered:0,solutions:0,late:0,failures:0,pending:false,timing:this.timer.stats};
  private size=new T.Vector2();
  private viewport=new T.Vector4();
  private targets:T.WebGLRenderTarget[]=[];
  private screen=new T.Scene();
  private camera=new T.Camera();
  private data=new Float32Array(maxProbes*8);
  private bounds=new T.DataTexture(this.data,maxProbes,2,T.RGBAFormat,T.FloatType);
  private mask=new T.WebGLRenderTarget(maxProbes,1,{depthBuffer:false});
  private result=new Uint8Array(maxProbes*4);
  private reduce=new T.RawShaderMaterial({vertexShader,fragmentShader:reduceDepth,glslVersion:T.GLSL3,
    uniforms:{source:{value:null}},depthFunc:T.AlwaysDepth,colorWrite:false});
  private test=new T.RawShaderMaterial({vertexShader,fragmentShader:testBoxes,glslVersion:T.GLSL3,
    uniforms:{bounds:{value:this.bounds},clip:{value:new T.Matrix4()},size:{value:this.size},
      four:{value:null},sixteen:{value:null},sixtyFour:{value:null},coarse:{value:null}},
    depthTest:false,depthWrite:false});
  private plane=new T.Mesh(new T.PlaneGeometry(2,2),this.reduce);
  private supported?:boolean;
  private disabled=false;
  private renderer:T.WebGLRenderer;
  constructor(renderer:T.WebGLRenderer){
    this.renderer=renderer;
    this.plane.frustumCulled=false;
    this.screen.add(this.plane);
  }
  private release(){
    for(const target of this.targets)target.dispose();
    this.targets.length=0;this.size.set(0,0);
    this.stats.bytes=0;
  }
  private prepare(gl:WebGL2RenderingContext){
    const r=this.renderer;
    if(this.disabled||this.stats.pending||!r.getRenderTarget||!r.readRenderTargetPixelsAsync||
       r.getRenderTarget()||r.getScissorTest())return false;
    // A depth blit across unlike formats is illegal. Use the ordinary
    // conservative queries on other framebuffers, including depth-only ones.
    this.supported??=!!(!r.capabilities.reversedDepthBuffer&&!r.capabilities.logarithmicDepthBuffer&&
      gl.getContextAttributes()?.stencil&&
      gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.STENCIL_BITS)===8);
    if(!this.supported)return false;
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    const view=r.getCurrentViewport(this.viewport);
    if(view.x||view.y||view.z!==w||view.w!==h)return false;
    if(this.size.x!==w||this.size.y!==h){
      this.release();
      if(!w||!h||w*h>maxPixels)return false;
      this.size.set(w,h);
      for(const divisor of [1,4,16,64,256]){
        const target=depthTarget(Math.ceil(w/divisor),Math.ceil(h/divisor),divisor===1);
        this.targets.push(target);
        this.stats.bytes+=target.width*target.height*5;
      }
    }
    return this.targets.length===5;
  }

  submit(gl:WebGL2RenderingContext,clip:T.Matrix4,probes:readonly {box:T.Box3}[],
         accept:(mask:Uint8Array,count:number)=>void){
    const stats=this.stats,r=this.renderer;
    if(!probes.length||gl.isContextLost()||!this.prepare(gl))return false;
    const count=Math.min(probes.length,maxProbes);
    for(let i=0;i<count;i++){
      probes[i].box.min.toArray(this.data,i*4);
      probes[i].box.max.toArray(this.data,(i+maxProbes)*4);
    }
    this.bounds.needsUpdate=true;
    const clear=r.autoClear,reset=r.info.autoReset;
    try{
      r.autoClear=false;r.info.autoReset=false;
      this.timer.begin();
      // Only the depth attachment is copied. The next setRenderTarget
      // rebinds both read and draw framebuffers through Three's state cache.
      r.setRenderTarget(this.targets[0]);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
      const {x:w,y:h}=this.size;
      gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
      this.plane.material=this.reduce;
      for(let i=1;i<this.targets.length;i++){
        this.reduce.uniforms.source.value=this.targets[i-1].depthTexture;
        r.setRenderTarget(this.targets[i]);
        r.render(this.screen,this.camera);
      }
      this.plane.material=this.test;
      const u=this.test.uniforms;
      u.clip.value.copy(clip);
      u.four.value=this.targets[1].depthTexture;
      u.sixteen.value=this.targets[2].depthTexture;
      u.sixtyFour.value=this.targets[3].depthTexture;
      u.coarse.value=this.targets[4].depthTexture;
      this.mask.viewport.z=count;
      r.setRenderTarget(this.mask);
      r.render(this.screen,this.camera);
      this.timer.end();
      stats.passes++;stats.pending=true;
      // Three uses a pixel pack buffer and a fence. Never wait for the GPU
      // in the frame that submitted the tests, even when running offline.
      void r.readRenderTargetPixelsAsync(this.mask,0,0,count,1,this.result).then(()=>{
        stats.pending=false;
        if(!this.disabled)accept(this.result,count);
      },()=>{stats.pending=false;this.disable();});
      return true;
    }catch{
      this.disable();
      return false;
    }finally{
      this.timer.end();r.setRenderTarget(null);
      r.autoClear=clear;r.info.autoReset=reset;
    }
  }

  retire(){
    // Release the large snapshot when leaving the surface. Keep only the
    // fixed-size classification strip until the view itself is disposed.
    this.release();this.timer.dispose();
    this.reduce.uniforms.source.value=null;
    const u=this.test.uniforms;
    u.four.value=u.sixteen.value=u.sixtyFour.value=u.coarse.value=null;
  }

  private disable(){
    if(this.disabled)return;
    this.stats.pending=false;
    this.stats.failures++;
    this.dispose();
  }
  dispose(){
    this.disabled=true;
    this.retire();
    this.mask.dispose();this.bounds.dispose();this.plane.geometry.dispose();
    this.reduce.dispose();this.test.dispose();this.screen.clear();
  }
}
