import * as T from 'three';
import {become,unmask,yautja} from './yautjaHunter';
import {animateHunter} from './models';
import {dressView} from './yautjaFittings';
import {maskId} from './visor';
import {hunterLook} from './yautjaRoster';
import type {Fitting} from './tailor';
import type {Survivor} from './exoClinic';

export type Detail='figure'|'head'|'chest'|'stride';
export type Inspection={yaw:number;zoom:number;detail:Detail;uncovered:boolean;fit:Fitting;p:Survivor};
const light=(color:number,intensity:number,x:number,y:number,z:number)=>{
  const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);return l;
};
const crop:Record<Detail,[number,number]>={figure:[.527,1.21],head:[.874,.30],chest:[.622,.63],stride:[.219,.59]};

/** The register pauses the flight renderer. Reuse that context and the live
 * rig for a fitting, with no second WebGL canvas and no readback when idle.
 * Read one frame at a time. Dragging replaces the pending request. */
export class FittingRoom{
  private readonly scene=new T.Scene();
  private readonly camera=new T.PerspectiveCamera(24,1,.05,30);
  private readonly target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,samples:2});
  private actor?:T.Group;
  private pending?:Inspection;
  private requested='';
  private pixels=new Uint8Array(0);
  private next=0;
  private disposed=false;
  private busy=false;

  constructor(private readonly renderer:T.WebGLRenderer,private readonly canvas:HTMLCanvasElement,
              private readonly failed:()=>void){
    this.scene.add(new T.HemisphereLight(0xefefea,0x806758,1.85),light(0xffe6c6,3.8,2.4,3.3,-4),
      light(0xacdcea,2,-3.4,1.4,-2.5),light(0x76eddf,3.65,-1.7,1.6,2.9),light(0xfac68c,1.65,2.3,1,1.8));
  }

  inspect(p:Inspection){
    if(this.disposed)return;
    const c=this.canvas,f=p.fit;
    const key=[p.p.hunter,p.p.revision,p.p.mask.unit?.condition,f.plate,f.armour,f.alloy,f.pack,
      p.detail,p.yaw,p.zoom,p.uncovered,c.clientWidth,c.clientHeight,window.devicePixelRatio].join('/');
    if(this.requested===key)return;
    this.requested=key;
    this.pending=p;c.setAttribute('aria-busy','true');
    if(!this.next&&!this.busy)this.schedule();
  }
  private schedule(){
    this.next=requestAnimationFrame(()=>void this.paint());
  }

  private prepare(q:Inspection){
    const base=hunterLook(q.p.hunter),{camera:c,canvas}=this;
    const outfit=dressView(q.p,q.fit);
    if(this.actor)become(this.actor,base.id,outfit);
    const g=this.actor??=yautja(base.id,outfit);
    if(!g.parent)this.scene.add(g);
    animateHunter(g,2.38,false,false);
    for(const s of [-1,1]){
      g.getObjectByName('shoulder'+s)!.rotation.z=s*.32;
      g.getObjectByName('elbow'+s)!.rotation.x=.20;
      g.getObjectByName('hip'+s)!.rotation.z=s*.077;
    }
    const plate=g.userData.faceplate as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
    unmask(g,q.uncovered||!plate?1:0);
    if(plate){
      plate.visible=!q.uncovered;
      const id=maskId(q.fit.plate||base.id),k=q.p.mask;
      const wear=id===k.unit?.maskId?k.unit?.condition:k.locker.find(o=>o.id===id)?.condition;
      plate.material.userData.shellWear.value=1-(wear??100)/100;
    }
    const [eye,scale]=crop[q.detail],h=base.height;
    const factor=Math.min(1.7,Math.max(1,window.devicePixelRatio),1024/Math.max(canvas.clientHeight,canvas.clientWidth,1));
    const width=Math.max(2,Math.round(canvas.clientWidth*factor)),height=Math.max(2,Math.round(canvas.clientHeight*factor));
    c.aspect=width/height;c.updateProjectionMatrix();
    const d=scale*h/Math.tan(c.fov*Math.PI/360)*.5/Math.min(1,c.aspect/(q.detail==='chest'?1:.71))/q.zoom;
    c.position.set(Math.sin(q.yaw)*d,eye*h+(q.detail==='head'?.025:.045)*d,-Math.cos(q.yaw)*d);
    c.lookAt(0,eye*h,0);
    if(width!==this.target.width||height!==this.target.height){
      this.target.setSize(width,height);
      this.pixels=new Uint8Array(width*height*4);
    }
    return {width,height};
  }

  private async paint(){
    this.next=0;
    const q=this.pending;
    if(this.disposed||!q)return;
    this.pending=undefined;this.busy=true;
    try{
      const r=this.renderer,t=this.target,{width,height}=this.prepare(q);
      const old=r.getRenderTarget(),bg=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),scissor=r.getScissorTest();
      try{
        r.setRenderTarget(t);r.setScissorTest(false);
        r.setClearColor(0,0);r.clear();r.render(this.scene,this.camera);
      }finally{
        r.setRenderTarget(old);r.setScissorTest(scissor);r.setClearColor(bg,alpha);
      }
      await r.readRenderTargetPixelsAsync(t,0,0,width,height,this.pixels);
      if(this.disposed)return;
      const ctx=this.canvas.getContext('2d',{alpha:true});
      if(!ctx)throw new Error('Surface d’inspection indisponible');
      if(this.canvas.width!==width||this.canvas.height!==height){
        this.canvas.width=width;this.canvas.height=height;
      }
      const rgba=new Uint8ClampedArray(this.pixels.buffer);
      ctx.putImageData(new ImageData(rgba,width,height),0,0);
      this.canvas.dataset.drawn='true';
    }catch{
      if(!this.disposed){this.requested='';this.failed();}
    }finally{
      this.busy=false;
      if(this.disposed)this.release();
      else if(this.pending)this.schedule();
      else this.canvas.setAttribute('aria-busy','false');
    }
  }

  dispose(){
    this.disposed=true;this.pending=undefined;cancelAnimationFrame(this.next);
    if(!this.busy)this.release();
  }
  private release(){
    this.target.dispose();
    const resources=new Set<T.Material|T.BufferGeometry|T.Skeleton>();
    this.actor?.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.Points){
        resources.add(o.geometry);
        for(const m of Array.isArray(o.material)?o.material:[o.material])resources.add(m);
      }
      if(o instanceof T.SkinnedMesh)resources.add(o.skeleton);
    });
    resources.forEach(o=>o.dispose());
    this.scene.clear();this.actor=undefined;
  }
}
