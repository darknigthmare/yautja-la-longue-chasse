import type { HunterAppearance, WeaponId } from "../types";
import { producedArsenalById, producedArsenalEntryVisual, selectedProducedArsenal, type ProducedArsenalRegistration } from "../producedArsenal";
import { modularWeaponKit, solveModularWeapon } from "../modularWeapons";
import { fpsHandArtV1, fpsHandArtPathsV1, type FpsHandArtV1, type FpsHandFamilyV1, type FpsHandPoseV1, type FpsHandUvV1 } from "./fpsHandAssetsV1";

/** Read-only presentation. Model identity changes pixels, never ownership or stats.
 * attack is the progression of a real action (0 at rest), charge/extension 0..1.
 * Native side illustrations and newly authored POV arms remain visual studies.
 */
export interface FpsHandsFrameV1 {
  appearance: HunterAppearance; weaponId: WeaponId; modelId?: string | null;
  seconds: number; attack: number; charge: number; bladeExtension?: number; cloaked?: boolean;
  /** Host-owned physical possession (for a thrown last item), never inferred here. */
  held?: boolean;
}
export interface FpsHandsPointV1 { x: number; y: number; z: number }
export type FpsHandsQuadV1 = readonly [FpsHandsPointV1,FpsHandsPointV1,FpsHandsPointV1,FpsHandsPointV1];
interface Camera { width:number; height:number; focal:number }
interface NativeVisual {
  id:string; src:string; width:number; height:number;
  state?:string;
  bounds:{x:number;y:number;width:number;height:number}; pivot:{x:number;y:number}; muzzle?:{x:number;y:number};
  registration: Pick<ProducedArsenalRegistration,"anchor"|"rigPivot"|"longSideRigPx"|"rotationDegrees"|"wristSide"|"shoulderBone">;
}
export interface FpsHandsPortV1 {
  side:"left"|"right"; pose:FpsHandPoseV1; grip:FpsHandsPointV1; wrist:FpsHandsPointV1;
  /** Final uniform source-image fit; worn hardware inherits these same units. */
  fitScale:number;
  art:FpsHandArtV1|null; quad:FpsHandsQuadV1|null; exit:readonly [FpsHandsPointV1,FpsHandsPointV1]|null;
}
export interface FpsHandsItemV1 {
  visual:NativeVisual; origin:FpsHandsPointV1; quad:FpsHandsQuadV1;
  /** Shared mapping for master image, articulated parts, pivot and muzzle. */
  sourcePoint:(x:number,y:number)=>FpsHandsPointV1;
  muzzle:FpsHandsPointV1|null; mount:ProducedArsenalRegistration["anchor"];
}
export interface FpsHandsLayoutV1 {
  camera:Camera; family:FpsHandFamilyV1; left:FpsHandsPortV1; right:FpsHandsPortV1;
  items:readonly FpsHandsItemV1[]; bow: {tips:readonly [FpsHandsPointV1,FpsHandsPointV1]|null;nock:FpsHandsPointV1;arrowTip:FpsHandsPointV1}|null;
}
const clamp=(n:number,min=0,max=1)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):min;
const add=(a:FpsHandsPointV1,b:FpsHandsPointV1):FpsHandsPointV1=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const scale=(a:FpsHandsPointV1,n:number):FpsHandsPointV1=>({x:a.x*n,y:a.y*n,z:a.z*n});
const sub=(a:FpsHandsPointV1,b:FpsHandsPointV1)=>add(a,scale(b,-1));
const norm=(a:FpsHandsPointV1)=>scale(a,1/(Math.hypot(a.x,a.y,a.z)||1));
const cross=(a:FpsHandsPointV1,b:FpsHandsPointV1):FpsHandsPointV1=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const mix=(a:FpsHandsPointV1,b:FpsHandsPointV1,t:number)=>add(scale(a,1-t),scale(b,t));
const quadPoint=(q:FpsHandsQuadV1,u:number,v:number)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v);
export function projectFpsHandsPointV1(p:FpsHandsPointV1,camera:Camera){
  if(![p.x,p.y,p.z].every(Number.isFinite)||p.z<.075)return null;
  const s=camera.focal/p.z;return {x:camera.width*.5+p.x*s,y:camera.height*.53-p.y*s,scale:s};
}
const registered="/game/assets/v3/actors/yautja/hunter/weapons/registered/";
function native(id:string,src:string,width:number,height:number,b:readonly[number,number,number,number],pivot:readonly[number,number],anchor:ProducedArsenalRegistration["anchor"],muzzle?:readonly[number,number]):NativeVisual {
  return {id,src,width,height,bounds:{x:b[0],y:b[1],width:b[2],height:b[3]},pivot:{x:pivot[0],y:pivot[1]},...(muzzle?{muzzle:{x:muzzle[0],y:muzzle[1]}}:{}),registration:{anchor,rigPivot:{x:0,y:0},longSideRigPx:130,rotationDegrees:0}};
}
/** Legacy native crops were checked against identical main Git blobs. They are
 * fallbacks for original equipment, never borrowed named produced variants. */
function legacyVisual(frame:FpsHandsFrameV1):NativeVisual|null {
  if(frame.weaponId==="combistick")return native("legacy-combi",registered+"combistick.webp",256,384,[47,220,205,19],[211,229.5],"hand-grip");
  if(frame.weaponId==="smart-disc")return native("legacy-disc",registered+"smart-disc.webp",256,384,[201,192,35,76],[216,247],"hand-grip");
  if(frame.weaponId==="yautja-bow")return native("legacy-bow",registered+"yautja-bow.webp",256,384,[184,153,58,154],[220,231],"hand-grip");
  if(frame.weaponId==="plasma-caster")return native("legacy-caster","/game/assets/v2/actors/yautja/hunter/equipment/plasma-caster.webp",263,394,[8,0,247,386],[126,330],"shoulder-cannon",[234,138]);
  if(frame.weaponId==="wristblades")return (frame.bladeExtension??1)<.01?native("legacy-blades-folded","/game/assets/v2/actors/yautja/hunter/equipment/wristblades-retracted.webp",250,194,[8,8,234,178],[180,130],"wrist-blades"):
    native("legacy-blades","/game/assets/v2/actors/yautja/hunter/equipment/wristblades-extended.webp",357,290,[8,8,341,274],[180,130],"wrist-blades",[325,240]);
  return null;
}
function entryFor(frame:FpsHandsFrameV1){
  const candidate=producedArsenalById(frame.modelId);
  return candidate?.binding.kind==="weapon"&&candidate.binding.id===frame.weaponId?candidate:selectedProducedArsenal(frame.appearance,frame.weaponId);
}
function visualsFor(frame:FpsHandsFrameV1):readonly NativeVisual[] {
  const entry=entryFor(frame);
  if(!entry){const fallback=legacyVisual(frame);return fallback?[fallback]:[];}
  const state=frame.weaponId==="wristblades"&&(frame.bladeExtension??1)<.5?"folded":"default",main=producedArsenalEntryVisual(entry,state);
  return [main,...entry.visuals.filter(v=>v.role==="paired")];
}
const familyFor=(a:HunterAppearance):FpsHandFamilyV1=>a.bodyMorphId==="feral"?"feral":a.armorStyleId==="avp"?"avp":"classic";
function artQuad(grip:FpsHandsPointV1,a:FpsHandArtV1,size:number,angle:number):FpsHandsQuadV1 {
  const unit=size/Math.max(a.crop[2],a.crop[3]),c=Math.cos(angle),s=Math.sin(angle);
  const right={x:c*a.crop[2]*unit,y:-s*a.crop[2]*unit,z:0},down={x:-s*a.crop[3]*unit,y:-c*a.crop[3]*unit,z:0};
  const tl=sub(sub(grip,scale(right,a.grip[0])),scale(down,a.grip[1]));return [tl,add(tl,right),add(add(tl,right),down),add(tl,down)];
}
function handPort(side:"left"|"right",pose:FpsHandPoseV1,grip:FpsHandsPointV1,family:FpsHandFamilyV1,camera:Camera):FpsHandsPortV1 {
  const art=fpsHandArtV1(family,side,pose),angle=side==="left"?.12:.16;
  if(!art)return {side,pose,grip,wrist:add(grip,{x:side==="left"?-.035:.035,y:-.09,z:0}),fitScale:1,art:null,quad:null,exit:null};
  let size=.52,quad=artQuad(grip,art,size,angle);
  const p=projectFpsHandsPointV1(grip,camera)!,points=art.exit.map(uv=>projectFpsHandsPointV1(quadPoint(quad,...uv),camera));
  if(points.every(Boolean)){
    const minDown=Math.min(...points.map(e=>e!.y-p.y));
    if(minDown>1e-6){size*=Math.max(1,(camera.height+8-p.y)/minDown);quad=artQuad(grip,art,size,angle);}
  }
  return {side,pose,grip,wrist:quadPoint(quad,...art.wrist),fitScale:size/.52,art,quad,exit:[quadPoint(quad,...art.exit[0]),quadPoint(quad,...art.exit[1])]};
}
/** The same projection and exact native pivot are used for every part of a kit. */
function item(visual:NativeVisual,origin:FpsHandsPointV1,forward:FpsHandsPointV1,length:number,shoulder=false):FpsHandsItemV1 {
  const b=visual.bounds,p=visual.pivot,mu=visual.muzzle;
  let axis=mu?{x:mu.x-p.x,y:mu.y-p.y}:b.width>b.height?{x:-1,y:0}:{x:0,y:-1};
  const d=Math.hypot(axis.x,axis.y)||1;axis={x:axis.x/d,y:axis.y/d};
  const f=norm(forward);
  // The shoulder artwork must present its native side, rather than lying on
  // the almost edge-on world-X/aim plane. This derives the transverse axis
  // from the actual mount-to-eye vector and native muzzle direction in 3D.
  // It preserves authored pixels and depth; it does not fabricate unseen faces.
  let across=shoulder?norm(cross(f,norm(scale(origin,-1)))):norm(sub({x:1,y:0,z:0},scale(f,f.x)));
  if(shoulder&&across.y>0)across=scale(across,-1);
  const unit=length/Math.max(b.width,b.height);
  const sourcePoint=(x:number,y:number)=>{const dx=x-p.x,dy=y-p.y;return add(origin,add(scale(f,(dx*axis.x+dy*axis.y)*unit),scale(across,(-dx*axis.y+dy*axis.x)*unit)));};
  const quad:FpsHandsQuadV1=[sourcePoint(b.x,b.y),sourcePoint(b.x+b.width,b.y),sourcePoint(b.x+b.width,b.y+b.height),sourcePoint(b.x,b.y+b.height)];
  return {visual,origin,sourcePoint,quad,muzzle:mu?sourcePoint(mu.x,mu.y):null,mount:visual.registration.anchor};
}
export function resolveFpsHandsLayoutV1(frame:FpsHandsFrameV1,width:number,height:number):FpsHandsLayoutV1 {
  width=Math.max(1,width);height=Math.max(1,height);
  const camera={width,height,focal:Math.min(height,width*.75)/(2*Math.tan(55*Math.PI/360))},family=familyFor(frame.appearance),visuals=visualsFor(frame),anchor=visuals[0]?.registration.anchor;
  const attack=Math.sin(clamp(frame.attack)*Math.PI),charge=clamp(frame.charge),target={x:0,y:.08,z:2.5};
  // Portrait exposes more vertical world area. Lower the resting anatomical
  // anchors in camera metres, instead of magnifying every source image ×2.9.
  const inset=Math.max(0,height-width*.75)*.32;
  const lower=(p:FpsHandsPointV1)=>add(p,{x:0,y:-inset*p.z/camera.focal,z:0});
  const mounted=anchor!==undefined&&anchor!=="hand-grip",isBow=frame.weaponId==="yautja-bow"&&frame.held!==false,support=["combistick","polearm","rifle","energy-rifle","spear-gun"].includes(frame.weaponId)&&!mounted&&frame.held!==false;
  const bladeLeft=anchor==="wrist-blades"&&visuals[0]?.registration.wristSide==="left",rightMotion=anchor==="hand-grip"||anchor==="wrist-blades"&&!bladeLeft?attack:0;
  let lg:FpsHandsPointV1=lower({x:-.27+(bladeLeft?attack*.07:0),y:-.17+(bladeLeft?attack*.10:0),z:.65+(bladeLeft?attack*.18:0)}),rg:FpsHandsPointV1=lower({x:.26-rightMotion*.07,y:-.17+rightMotion*.10,z:.54+rightMotion*.18});
  const forward=norm(sub(target,rg));if(support)lg=add(rg,scale(forward,.18));
  let bow:FpsHandsLayoutV1["bow"]=null;
  if(isBow){lg=lower({x:-.12,y:-.17,z:.78});rg=lower({x:.14,y:-.20,z:.60-charge*.12});}
  const sharedOrigin=rg;
  const left=handPort("left",isBow||support?"grip":"open",lg,family,camera),right=handPort("right",!visuals.length||frame.held===false&&!mounted?"open":mounted?"open":isBow?"pinch":"grip",rg,family,camera);
  const items=visuals.filter(v=>frame.held!==false||v.registration.anchor!=="hand-grip").map((v,i)=>{
    const a=v.registration.anchor,side=a==="wrist-blades"?(v.registration.wristSide==="left"?left:right):["wrist-cannon","wrist-gauntlet","wrist-shield"].includes(a)?left:right;
    const isWrist=["wrist-blades","wrist-cannon","wrist-gauntlet","wrist-shield"].includes(a);
    const anatomicalScale=isWrist?side.fitScale:1;
    const shoulder=v.registration.shoulderBone==="armBackUpper"?1:-1;
    // The anatomical shoulder is outside the eye's field. Keep the actual
    // source base there; only the forward support/barrel enters the picture.
    let origin=a==="shoulder-cannon"?{x:shoulder*.48,y:-.25,z:.48}:isWrist?side.wrist:sharedOrigin;
    if(a==="companion"||a==="gear-mount"||a==="articulated-arm")origin={x:.43,y:-.26,z:.65};
    if(i>0){const primary=visuals[0].registration.rigPivot,relative=v.registration.rigPivot;origin=add(origin,{x:(relative.x-primary.x)/400*anatomicalScale,y:-(relative.y-primary.y)/400*anatomicalScale,z:0});}
    const direction=isWrist?norm(sub(side.grip,side.wrist)):norm(sub(target,origin));
    const length=isWrist?.34:a==="shoulder-cannon"?.42:frame.weaponId==="smart-disc"?.23:support?.75:.53;
    return item(v,origin,direction,length*clamp(v.registration.longSideRigPx/130,.6,1.7)*anatomicalScale,a==="shoulder-cannon");
  });
  if(isBow&&items[0]){
    const v=items[0].visual,b=v.bounds,p=v.pivot;
    // A held oblique bow plane; source branch proportions remain intact.
    const sourcePoint=(x:number,y:number)=>add(lg,add(scale({x:-.24,y:-.02,z:.12},(x-p.x)/b.width),scale({x:.07,y:-.63,z:-.12},(y-p.y)/b.height)));
    items[0]={...items[0],origin:lg,sourcePoint,quad:[sourcePoint(b.x,b.y),sourcePoint(b.x+b.width,b.y),sourcePoint(b.x+b.width,b.y+b.height),sourcePoint(b.x,b.y+b.height)]};
    if(v.id==="legacy-bow"){
      const top=sourcePoint(192.5,159),bottom=sourcePoint(192.5,299),rest=sourcePoint(192.5,231),nock=add(rest,scale(norm(sub(rest,target)),.025+charge*.19));
      const nockHand=handPort("right","pinch",nock,family,camera);Object.assign(right,nockHand);
      bow={tips:[top,bottom],nock,arrowTip:add(nock,scale(norm(sub(target,nock)),.70))};
    }else if(v.id==="yautja-bow-phg"){
      // Reuse the inspected nock from producedArsenalNockedArrowRegistration.
      // Its source is static: do not invent moving branch tips/string geometry.
      const nock=sourcePoint(368,775);Object.assign(right,handPort("right","pinch",nock,family,camera));
      bow={tips:null,nock,arrowTip:add(nock,scale(norm(sub(target,nock)),.70))};
    }
  }
  return {camera,family,left,right,items,bow};
}
export function fpsHandsAssetPathsV1(frame:FpsHandsFrameV1):readonly string[] {
  const paths=new Set(fpsHandArtPathsV1(familyFor(frame.appearance)));
  const entry=entryFor(frame),visuals=entry?entry.visuals.filter(v=>v.role==="main"||v.role==="paired"):[legacyVisual({...frame,bladeExtension:0}),legacyVisual({...frame,bladeExtension:1})].filter((v):v is NativeVisual=>v!==null);
  for(const visual of visuals){const kit=modularWeaponKit(visual.id);if(kit)kit.parts.forEach(p=>paths.add(p.src));else paths.add(visual.src);}
  if(frame.weaponId==="yautja-bow")paths.add(registered+"arrow.webp");
  return [...paths];
}
function polygon(ctx:CanvasRenderingContext2D,points:readonly {x:number;y:number}[],fill:string){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function textureTriangle(ctx:CanvasRenderingContext2D,image:HTMLImageElement,crop:readonly[number,number,number,number],q:FpsHandsQuadV1,camera:Camera,uv:readonly[FpsHandUvV1,FpsHandUvV1,FpsHandUvV1]){
  const [u,v,w]=uv,a=projectFpsHandsPointV1(quadPoint(q,...u),camera),b=projectFpsHandsPointV1(quadPoint(q,...v),camera),c=projectFpsHandsPointV1(quadPoint(q,...w),camera);if(!a||!b||!c)return;
  const dx1=v[0]-u[0],dy1=v[1]-u[1],dx2=w[0]-u[0],dy2=w[1]-u[1],det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-10)return;
  const aa=((b.x-a.x)*dy2-(c.x-a.x)*dy1)/det,cc=((c.x-a.x)*dx1-(b.x-a.x)*dx2)/det,bb=((b.y-a.y)*dy2-(c.y-a.y)*dy1)/det,dd=((c.y-a.y)*dx1-(b.y-a.y)*dx2)/det;
  ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.clip();ctx.transform(aa,bb,cc,dd,a.x-aa*u[0]-cc*u[1],a.y-bb*u[0]-dd*u[1]);ctx.drawImage(image,...crop,0,0,1,1);ctx.restore();
}
function texture(ctx:CanvasRenderingContext2D,image:HTMLImageElement,crop:readonly[number,number,number,number],quad:FpsHandsQuadV1,camera:Camera,cut?:readonly[number,number,number,number]){
  const un=Math.max(Math.abs(quad[0].z-quad[1].z),Math.abs(quad[2].z-quad[3].z))>.04?5:1,vn=Math.max(Math.abs(quad[0].z-quad[3].z),Math.abs(quad[1].z-quad[2].z))>.04?5:1;
  const us=Array.from({length:un+1},(_,i)=>i/un),vs=Array.from({length:vn+1},(_,i)=>i/vn);if(cut){us.push(cut[0],cut[0]+cut[2]);vs.push(cut[1],cut[1]+cut[3]);}
  const xs=[...new Set(us)].sort((a,b)=>a-b),ys=[...new Set(vs)].sort((a,b)=>a-b);
  for(let y=0;y<ys.length-1;y++)for(let x=0;x<xs.length-1;x++){const u=xs[x],v=ys[y],r=xs[x+1],b=ys[y+1];if(cut&&(u+r)/2>cut[0]&&(u+r)/2<cut[0]+cut[2]&&(v+b)/2>cut[1]&&(v+b)/2<cut[1]+cut[3])continue;textureTriangle(ctx,image,crop,quad,camera,[[u,v],[r,v],[r,b]]);textureTriangle(ctx,image,crop,quad,camera,[[u,v],[r,b],[u,b]]);}
}
function validImage(image:HTMLImageElement|null,width?:number,height?:number):image is HTMLImageElement{return !!image&&image.complete&&image.naturalWidth>0&&(width===undefined||image.naturalWidth===width)&&(height===undefined||image.naturalHeight===height);}
function drawArt(ctx:CanvasRenderingContext2D,port:FpsHandsPortV1,camera:Camera,imageFor:(src:string)=>HTMLImageElement|null,front=false){
  const art=port.art,image=art?imageFor(art.src):null;if(!art||!port.quad||!validImage(image,art.width,art.height))return false;
  if(front&&!art.foregroundPolygons?.length)return true;ctx.save();
  if(front){ctx.beginPath();for(const poly of art.foregroundPolygons!){const points=poly.map(uv=>projectFpsHandsPointV1(quadPoint(port.quad!,...uv),camera));if(points.some(p=>!p))continue;points.forEach((p,i)=>i?ctx.lineTo(p!.x,p!.y):ctx.moveTo(p!.x,p!.y));ctx.closePath();}ctx.clip();}
  texture(ctx,image,art.crop,port.quad,camera);ctx.restore();return true;
}
/** Temporary missing-image drawing is an original articulated study, not a
 * lateral body-part sprite stretched into a subjective hand. */
function fallbackHand(ctx:CanvasRenderingContext2D,p:FpsHandsPortV1,c:Camera,front=false){
  const grip=projectFpsHandsPointV1(p.grip,c)!;const size=grip.scale*.048,sign=p.side==="left"?-1:1;
  if(!front){const elbow={x:c.width*(p.side==="left"?.15:.85),y:c.height+size*2};polygon(ctx,[{x:grip.x-size*.65,y:grip.y+size*.7},{x:grip.x+size*.65,y:grip.y+size*.7},{x:elbow.x+size*1.1,y:elbow.y},{x:elbow.x-size*1.1,y:elbow.y}],"#66553a");ctx.beginPath();ctx.ellipse(grip.x,grip.y,size*.78,size,sign*.15,0,Math.PI*2);ctx.fillStyle="#a48a56";ctx.fill();}
  if(front&&p.pose==="open")return;
  ctx.strokeStyle="#ac925e";ctx.lineCap="round";ctx.lineWidth=size*.28;
  for(let i=0;i<4;i++){const x=grip.x+(i-1.5)*size*.36;ctx.beginPath();ctx.moveTo(x,grip.y-size*.25);if(p.pose==="open"){ctx.quadraticCurveTo(x+(i-1.5)*size*.2,grip.y-size*1.4,x+(i-1.5)*size*.25,grip.y-size*(1.9-Math.abs(i-1.5)*.2));}else ctx.bezierCurveTo(x+sign*size*.65,grip.y-size*.8,x+sign*size*.60,grip.y+size*.15,x+sign*size*.12,grip.y+size*.18);ctx.stroke();}
  ctx.beginPath();ctx.moveTo(grip.x-sign*size*.62,grip.y+size*.45);ctx.quadraticCurveTo(grip.x-sign*size*1.35,grip.y+size*.05,grip.x-sign*size*.8,grip.y-size*.35);ctx.stroke();
}
function drawItem(ctx:CanvasRenderingContext2D,model:FpsHandsItemV1,frame:FpsHandsFrameV1,camera:Camera,imageFor:(src:string)=>HTMLImageElement|null){
  const visual=model.visual,kit=modularWeaponKit(visual.id);
  // A complete unsegmented extended illustration cannot become a retracted
  // housing by stretching/cropping it. Use its actual folded view, or omit it.
  if(model.mount==="wrist-blades"&&!kit&&(frame.bladeExtension??1)<.5&&visual.state!=="folded"&&visual.id!=="legacy-blades-folded")return;
  if(kit){for(const {part,matrix} of solveModularWeapon(kit,{deployment:model.mount==="wrist-blades"?frame.bladeExtension??1:1,attack:Math.sin(clamp(frame.attack)*Math.PI),recoil:Math.sin(clamp(frame.attack)*Math.PI),phase:frame.seconds,projectileVisible:frame.weaponId==="yautja-bow"?clamp(frame.charge)>0:true})){
    const image=imageFor(part.src);if(!validImage(image))continue;
    const point=(x:number,y:number)=>model.sourcePoint(matrix.a*x+matrix.c*y+matrix.e,matrix.b*x+matrix.d*y+matrix.f),w=part.sourceRect.width,h=part.sourceRect.height;
    texture(ctx,image,[0,0,w,h],[point(0,0),point(w,0),point(w,h),point(0,h)],camera);
  }}else{const image=imageFor(visual.src),b=visual.bounds;if(validImage(image))texture(ctx,image,[b.x,b.y,b.width,b.height],model.quad,camera,visual.id==="legacy-bow"?[6/58,12/154,6/58,131/154]:undefined);}
}
export function drawFpsHandsV1(ctx:CanvasRenderingContext2D,frame:FpsHandsFrameV1,imageFor:(src:string)=>HTMLImageElement|null):void {
  const layout=resolveFpsHandsLayoutV1(frame,ctx.canvas.width,ctx.canvas.height),c=layout.camera;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=frame.cloaked?.35:1;ctx.globalCompositeOperation="source-over";
  for(const hand of [layout.left,layout.right])if(!drawArt(ctx,hand,c,imageFor))fallbackHand(ctx,hand,c);
  for(const model of layout.items.filter(m=>m.mount==="hand-grip"))drawItem(ctx,model,frame,c,imageFor);
  if(layout.bow){const b=layout.bow,points=b.tips?[b.tips[0],b.nock,b.tips[1]].map(p=>projectFpsHandsPointV1(p,c)):[];if(points.length&&points.every(Boolean)){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p!.x,p!.y):ctx.moveTo(p!.x,p!.y));ctx.strokeStyle="#d1c9a7";ctx.lineWidth=1.5;ctx.stroke();}const arrow=clamp(frame.charge)>0?imageFor(registered+"arrow.webp"):null;if(validImage(arrow)){const across={x:0,y:.005,z:0};texture(ctx,arrow,[121,219,125,20],[add(b.nock,across),add(b.arrowTip,across),sub(b.arrowTip,across),sub(b.nock,across)],c);}}
  for(const hand of [layout.left,layout.right])if(!drawArt(ctx,hand,c,imageFor,true))fallbackHand(ctx,hand,c,true);
  // Dorsal and shoulder hardware lies above skin, never under a second palm.
  for(const model of layout.items.filter(m=>m.mount!=="hand-grip"))drawItem(ctx,model,frame,c,imageFor);
  ctx.restore();
}
