import * as T from 'three';
import type {ColorTarget,Device} from './VisibilityStars.ts';

// GPUCanvasContext is optional in our DOM types. Keep all calls behind
// capability checks. A browser without an exact import stays on WebGL.
type Context={
  configure(spec:object):void;
  unconfigure():void;
  getCurrentTexture():ColorTarget;
};

// Keep persistent WebGPU targets while work is pending. A canvas swap image
// expires on presentation, so acquire, populate and import it in one task.
export class VisibilityCanvas {
  readonly texture:T.Texture<ImageBitmap>;
  private readonly context:Context;
  private readonly canvas:OffscreenCanvas;
  private readonly device:Device;
  private readonly width:number;
  constructor(d:Device,w:number,h:number,layers:1|2){
    this.width=w;this.device=d;
    const canvas=this.canvas=new OffscreenCanvas(w*layers,h);
    const ctx=(canvas as unknown as {getContext(kind:'webgpu'):Context|null}).getContext('webgpu');
    if(!ctx)throw Error('GPUCanvasContext');
    this.context=ctx;
    ctx.configure({device:d,format:'rgba8unorm',alphaMode:'opaque',usage:16|2});
    const t=this.texture=new T.Texture<ImageBitmap>();
    t.flipY=false;t.generateMipmaps=false;
    t.minFilter=t.magFilter=T.NearestFilter;
  }

  present(r:T.WebGLRenderer,color:ColorTarget,depth?:ColorTarget){
    const t0=performance.now();
    const cmd=this.device.createCommandEncoder();
    const texture=this.context.getCurrentTexture();
    const size=[this.width,this.canvas.height];
    cmd.copyTextureToTexture({texture:color},{texture},size);
    if(depth)cmd.copyTextureToTexture({texture:depth},{texture,origin:[this.width,0]},size);
    this.device.queue.submit([cmd.finish()]);
    const image=this.canvas.transferToImageBitmap();
    try{
      if(r.getContext().isContextLost()||image.width!==this.canvas.width||image.height!==this.canvas.height)
        throw Error('GPU canvas unavailable');
      this.texture.image=image;this.texture.needsUpdate=true;
      r.initTexture(this.texture);
    }finally{image.close();}
    return performance.now()-t0;
  }
  dispose(){
    this.texture.dispose();
    this.context.unconfigure();
    this.canvas.width=this.canvas.height=1;
  }
}

// Once per device, check channel order and byte precision before suppressing
// any native meshes. Only this test pixel leaves the GPU, never a scene image.
export function checkCanvas(r:T.WebGLRenderer,d:Device){
  const gl=r.getContext() as WebGL2RenderingContext;
  const target=d.createTexture({size:[1,1],format:'rgba8unorm',usage:16|1});
  const probe=new VisibilityCanvas(d,1,1,2);
  const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
  const fb=gl.createFramebuffer();
  try{
    if(!fb)return false;
    const cmd=d.createCommandEncoder();
    cmd.beginRenderPass({colorAttachments:[{view:target.createView(),loadOp:'clear',storeOp:'store',
      clearValue:[7/255,108/255,213/255,1]}]}).end();
    d.queue.submit([cmd.finish()]);
    probe.present(r,target,target);
    const texture=(r.properties.get(probe.texture) as {__webglTexture?:WebGLTexture}).__webglTexture;
    if(!texture)return false;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
    if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return false;
    const pixel=new Uint8Array(4);
    gl.readPixels(1,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    return pixel[0]===7&&pixel[1]===108&&pixel[2]===213&&pixel[3]===255;
  }finally{
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);
    gl.deleteFramebuffer(fb);
    probe.dispose();target.destroy();
  }
}
