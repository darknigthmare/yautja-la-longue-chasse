import { sampleYautjaCloakAppearanceV270, yautjaCloakCoverageAt, type YautjaCloakStyleV267, type YautjaCloakRupture } from "./biomaskStealthEffectsV267.ts";
export interface HunterCloakBounds { x:number;y:number;width:number;height:number }
interface Surface { canvas:HTMLCanvasElement;context:CanvasRenderingContext2D }
interface Buffers { body:Surface;background:Surface;coverage:Surface;refraction:Surface;mask:Surface }
const surfaces = new WeakMap<object,Buffers>();
function surface():Surface|null{
  const canvas=document.createElement("canvas"),context=canvas.getContext("2d");return context?{canvas,context}:null;
}
function buffers(owner:object,width:number,height:number):Buffers|null{
  if(typeof document==="undefined")return null;
  let value=surfaces.get(owner);
  if(!value){const body=surface(),background=surface(),coverage=surface(),refraction=surface(),mask=surface();if(!body||!background||!coverage||!refraction||!mask)return null;value={body,background,coverage,refraction,mask};surfaces.set(owner,value);}
  for(const entry of Object.values(value)){
    if(entry.canvas.width!==width||entry.canvas.height!==height){entry.canvas.width=width;entry.canvas.height=height;}
    entry.context.setTransform(1,0,0,1,0,0);entry.context.globalAlpha=1;entry.context.globalCompositeOperation="source-over";entry.context.filter="none";entry.context.clearRect(0,0,width,height);
  }
  return value;
}
/** Testable clipping contract: UVs refer to the full character, not the clipped buffer. */
export function hunterCloakViewport(bounds:HunterCloakBounds,viewportWidth:number,viewportHeight:number,padding=10){
  const x=Math.max(0,Math.floor(bounds.x-padding)),y=Math.max(0,Math.floor(bounds.y-padding));
  const right=Math.min(viewportWidth,Math.ceil(bounds.x+bounds.width+padding)),bottom=Math.min(viewportHeight,Math.ceil(bounds.y+bounds.height+padding));
  return {x,y,width:Math.max(0,right-x),height:Math.max(0,bottom-y),uOffset:(x-bounds.x)/Math.max(1,bounds.width),vOffset:(y-bounds.y)/Math.max(1,bounds.height)};
}
/**
 * Capture the real scene behind the complete articulated hunter and refract it through
 * that hunter's actual alpha silhouette. No pixel readback, image fetch or new buffers per frame.
 * `bounds` and `drawHunter` share the caller's coordinate system. Call with the real Canvas
 * context (outside a vision proxy); drawHunter can itself apply the vision palette.
 */
export function compositeHunterCloak(context:CanvasRenderingContext2D,options:{
  bounds:HunterCloakBounds;profile:YautjaCloakStyleV267;amount:number;now:number;
  reduceMotion?:boolean;rupture?:YautjaCloakRupture;drawHunter:(target:CanvasRenderingContext2D)=>void;
}):boolean{
  const amount=Math.max(0,Math.min(1,Number.isFinite(options.amount)?options.amount:0));
  if(amount<=.001){options.drawHunter(context);return true;}
  const transform=context.getTransform(),b=options.bounds;
  const corners=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>({x:transform.a*x+transform.c*y+transform.e,y:transform.b*x+transform.d*y+transform.f}));
  const x0=Math.min(...corners.map(p=>p.x)),y0=Math.min(...corners.map(p=>p.y));
  const full={x:x0,y:y0,width:Math.max(...corners.map(p=>p.x))-x0,height:Math.max(...corners.map(p=>p.y))-y0};
  const box=hunterCloakViewport(full,context.canvas.width,context.canvas.height,12);
  if(box.width===0||box.height===0)return true;
  // Bounded scratch allocation even when a debug camera zooms far into the character.
  const scale=Math.min(1,1024/Math.max(box.width,box.height));
  const w=Math.max(1,Math.ceil(box.width*scale)),h=Math.max(1,Math.ceil(box.height*scale));
  const scratch=buffers(context.canvas,w,h);if(!scratch){options.drawHunter(context);return false;}
  const {body,background,coverage,refraction,mask}=scratch;
  background.context.drawImage(context.canvas,box.x,box.y,box.width,box.height,0,0,w,h);
  body.context.setTransform(transform.a*scale,transform.b*scale,transform.c*scale,transform.d*scale,(transform.e-box.x)*scale,(transform.f-box.y)*scale);
  options.drawHunter(body.context);body.context.setTransform(1,0,0,1,0,0);
  const now=Number.isFinite(options.now)?options.now:0;
  const cfg=sampleYautjaCloakAppearanceV270({profile:options.profile,amount,now,reduceMotion:options.reduceMotion,rupture:options.rupture});
  const reduced=options.reduceMotion===true;
  // Disjoint integer rectangles have no accumulating overlap seams or uncovered pixels.
  const cell=options.profile==="upgrade-2018"?Math.max(5,Math.round(full.width*scale/11)):Math.max(3,Math.round(full.width*scale/40));
  for(let y=0;y<h;y+=cell)for(let x=0;x<w;x+=cell){
    const u=(box.x+(x+cell*.5)/scale-full.x)/Math.max(1,full.width),v=(box.y+(y+cell*.5)/scale-full.y)/Math.max(1,full.height);
    const covered=reduced?amount:yautjaCloakCoverageAt(options.profile,amount,u,v);
    coverage.context.fillStyle=`rgba(255,255,255,${covered})`;coverage.context.fillRect(x,y,Math.min(cell,w-x),Math.min(cell,h-y));
  }
  mask.context.drawImage(body.canvas,0,0);mask.context.globalCompositeOperation="destination-in";mask.context.drawImage(coverage.canvas,0,0);mask.context.globalCompositeOperation="source-over";
  const tile=options.profile==="upgrade-2018"?Math.max(8,Math.round(full.width*scale/11)):Math.max(4,Math.round(4*scale));
  const amplitude=reduced?0:cfg.refractionPx*scale;
  for(let y=0;y<h;y+=tile){
    const rowHeight=Math.min(tile,h-y),v=(box.y+y/scale-full.y)/Math.max(1,full.height);
    if(options.profile==="upgrade-2018"){
      for(let x=0;x<w;x+=tile){
        const cw=Math.min(tile,w-x),u=(box.x+x/scale-full.x)/Math.max(1,full.width);
        const dx=Math.sin(Math.floor(u*11)*2+Math.floor(v*19)*1.3+now*.8)*amplitude;
        const dy=Math.cos(Math.floor(v*19)*2.1)*amplitude*.5;
        const sx=Math.max(0,Math.min(w-cw,x+dx)),sy=Math.max(0,Math.min(h-rowHeight,y+dy));
        refraction.context.drawImage(background.canvas,sx,sy,cw,rowHeight,x,y,cw,rowHeight);
      }
    }else{
      const phase=options.profile==="classic-1987"?Math.floor(v*14)*.8:options.profile==="feral-2022"?v*21-now*2:v*17+now*2.7;
      const dx=Math.sin(phase)*amplitude,sy=Math.max(0,Math.min(h-rowHeight,y+Math.cos(phase*.7)*amplitude*.36));
      // Stretch the sampled background fractionally, with edge clamping rather than transparency.
      const inset=Math.min(w*.08,Math.abs(dx));
      refraction.context.drawImage(background.canvas,dx>0?inset:0,sy,Math.max(1,w-inset),rowHeight,0,y,w,rowHeight);
    }
  }
  refraction.context.globalCompositeOperation="destination-in";refraction.context.drawImage(mask.canvas,0,0);
  // Clear the visible body only where the cloak has propagated; retain a faint physical shimmer.
  body.context.globalCompositeOperation="destination-out";body.context.globalAlpha=.92;body.context.drawImage(coverage.canvas,0,0);body.context.globalAlpha=1;body.context.globalCompositeOperation="source-over";
  coverage.context.clearRect(0,0,w,h);coverage.context.globalAlpha=1;
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])coverage.context.drawImage(mask.canvas,dx,dy);
  coverage.context.globalCompositeOperation="destination-out";coverage.context.drawImage(mask.canvas,0,0);
  coverage.context.globalCompositeOperation="source-in";coverage.context.fillStyle=cfg.edgeColor;coverage.context.fillRect(0,0,w,h);
  context.save();context.setTransform(1,0,0,1,0,0);
  context.drawImage(refraction.canvas,0,0,w,h,box.x,box.y,box.width,box.height);
  context.drawImage(body.canvas,0,0,w,h,box.x,box.y,box.width,box.height);
  if(!reduced){context.globalAlpha*=cfg.edgePulse*.5;context.drawImage(coverage.canvas,0,0,w,h,box.x,box.y,box.width,box.height);}
  context.restore();return true;
}
