import type { HunterAppearance, WeaponId } from "../types";
import type { ProducedArsenalRegistration } from "../producedArsenal";
import { modularWeaponKit, solveModularWeapon } from "../modularWeapons";
import { fpsHandArtV1, fpsHandArtPathsV1, type FpsHandArtV1, type FpsHandFamilyV1, type FpsHandPoseV1, type FpsHandUvV1 } from "./fpsHandAssetsV1";
import { resolveFpsArsenalItemV1, fpsArsenalAssetPathsV1, type FpsActiveItemV1, type FpsArsenalVisualV1 } from "./fpsArsenalV1";
import type { FpsTargetingPoseV1 } from "./fpsTargetingPresentationV1";
import { fpsBoreCalibrationV1 } from "./fpsBoreCalibrationV1";

/** Read-only presentation. Model identity changes pixels, never ownership or stats.
 * attack is the progression of a real action (0 at rest), charge/extension 0..1.
 * Native side illustrations and newly authored POV arms remain visual studies.
 */
export interface FpsHandsFrameV1 {
  appearance: HunterAppearance; weaponId: WeaponId; modelId?: string | null;
  seconds: number; attack: number; charge: number; bladeExtension?: number; cloaked?: boolean;
  /** Host-owned physical possession (for a thrown last item), never inferred here. */
  held?: boolean;
  activeItem?:FpsActiveItemV1;
  /** Actual firing point in normalised viewport units; may leave 0..1. Depth is camera-local metres. */
  aim?:{x:number;y:number;depth?:number;locked?:boolean};
  vanishingPoint?:{x:number;y:number};
  targetingPose?:Pick<FpsTargetingPoseV1,"phase"|"aimNormalized">;
}
export interface FpsHandsPointV1 { x: number; y: number; z: number }
export type FpsHandsQuadV1 = readonly [FpsHandsPointV1,FpsHandsPointV1,FpsHandsPointV1,FpsHandsPointV1];
interface Camera { width:number; height:number; focal:number }
type NativeVisual=FpsArsenalVisualV1;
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
  boreRear:FpsHandsPointV1|null; boreCalibrationId:string|null;
}
export interface FpsHandsLayoutV1 {
  camera:Camera; family:FpsHandFamilyV1; left:FpsHandsPortV1; right:FpsHandsPortV1;
  items:readonly FpsHandsItemV1[]; bow: {tips:readonly [FpsHandsPointV1,FpsHandsPointV1]|null;nock:FpsHandsPointV1;arrowTip:FpsHandsPointV1}|null;
  aimScreenNormalized:{x:number;y:number}; aimPoint3D:FpsHandsPointV1;
}
const clamp=(n:number,min=0,max=1)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):min;
const add=(a:FpsHandsPointV1,b:FpsHandsPointV1):FpsHandsPointV1=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const scale=(a:FpsHandsPointV1,n:number):FpsHandsPointV1=>({x:a.x*n,y:a.y*n,z:a.z*n});
const sub=(a:FpsHandsPointV1,b:FpsHandsPointV1)=>add(a,scale(b,-1));
const norm=(a:FpsHandsPointV1)=>scale(a,1/(Math.hypot(a.x,a.y,a.z)||1));
const mix=(a:FpsHandsPointV1,b:FpsHandsPointV1,t:number)=>add(scale(a,1-t),scale(b,t));
const quadPoint=(q:FpsHandsQuadV1,u:number,v:number)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v);
export function projectFpsHandsPointV1(p:FpsHandsPointV1,camera:Camera){
  if(![p.x,p.y,p.z].every(Number.isFinite)||p.z<.075)return null;
  const s=camera.focal/p.z;return {x:camera.width*.5+p.x*s,y:camera.height*.53-p.y*s,scale:s};
}
const registered="/game/assets/v3/actors/yautja/hunter/weapons/registered/";
function activeFor(frame:FpsHandsFrameV1):FpsActiveItemV1 {
  const active=frame.activeItem??{kind:"weapon" as const,id:frame.weaponId,modelId:frame.modelId};
  return active.state!==undefined?active:{...active,...(active.kind==="weapon"&&active.id==="wristblades"&&(frame.bladeExtension??1)<.5?{state:"folded" as const}:{})};
}
function visualsFor(frame:FpsHandsFrameV1):readonly NativeVisual[] {
  return resolveFpsArsenalItemV1(activeFor(frame),frame.appearance)?.visuals??[];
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
function item(visual:NativeVisual,origin:FpsHandsPointV1,forward:FpsHandsPointV1,length:number,shoulder=false,target?:FpsHandsPointV1,roll=0,surface=false,raised=false):FpsHandsItemV1 {
  const b=visual.bounds,p=visual.pivot,calibration=fpsBoreCalibrationV1(visual.id),mu=calibration?.muzzle??visual.muzzle,rear=calibration?.rear;
  let axis=mu?{x:mu.x-(rear??p).x,y:mu.y-(rear??p).y}:b.width>b.height?{x:-1,y:0}:{x:0,y:-1};
  const d=Math.hypot(axis.x,axis.y)||1;axis={x:axis.x/d,y:axis.y/d};
  let f=norm(forward);
  // Keep the source's anatomical vertical roll. The tube runs in depth,
  // while its housing/support extends down toward the offscreen shoulder.
  // This is a source plane, not a reconstruction of unseen canonical faces.
  let across=shoulder?norm(add({x:0,y:-1,z:0},scale(f,f.y))):norm(sub({x:1,y:0,z:0},scale(f,f.x)));
  if(shoulder&&across.y*(axis.x||1)>0)across=scale(across,-1);
  if(shoulder&&roll){
    const side={x:f.y*across.z-f.z*across.y,y:f.z*across.x-f.x*across.z,z:f.x*across.y-f.y*across.x};
    across=add(scale(across,Math.cos(roll)),scale(side,Math.sin(roll)));
  }
  const unit=length/Math.max(b.width,b.height);
  if(calibration&&target){
    // The bore is offset from its mounting pivot. Solve an orthonormal plane
    // whose tube line, not the housing-to-mouth diagonal, reaches the target.
    const delta=sub(target,origin),range=Math.hypot(delta.x,delta.y,delta.z),toward=norm(delta);
    const offset=(-(rear!.x-p.x)*axis.y+(rear!.y-p.y)*axis.x)*unit;
    const k=clamp(offset/Math.max(range,Math.abs(offset)+1e-6),-.999999,.999999),c=Math.sqrt(1-k*k),reference=across;
    across=add(scale(toward,k),scale(reference,c));f=sub(scale(toward,c),scale(reference,k));
  }
  // A palm tool or held disc is a surface to read, not a tube to aim down.
  // Preserve its native aspect and grip on a modestly oblique source plane.
  const faceRight=norm({x:1,y:.10,z:.18}),faceDown=norm(sub({x:0,y:-1,z:.12},scale(faceRight,-faceRight.y+.12*faceRight.z)));
  // The useful end of a held blade may point down in its source illustration.
  // Raise that native long side from the same grip; do not call it a muzzle.
  const ends=[{x:b.x-p.x,y:0},{x:b.x+b.width-p.x,y:0},{x:0,y:b.y-p.y},{x:0,y:b.y+b.height-p.y}];
  const useful=ends.reduce((a,b)=>Math.hypot(a.x,a.y)>Math.hypot(b.x,b.y)?a:b),usefulLength=Math.hypot(useful.x,useful.y)||1,usefulAxis={x:useful.x/usefulLength,y:useful.y/usefulLength};
  const raisedUp=norm({x:-.25,y:.90,z:.25}),raisedAcross=norm(sub({x:1,y:0,z:0},scale(raisedUp,raisedUp.x)));
  const sourcePoint=(x:number,y:number)=>{const dx=x-p.x,dy=y-p.y;return add(origin,raised?add(scale(raisedUp,(dx*usefulAxis.x+dy*usefulAxis.y)*unit),scale(raisedAcross,(-dx*usefulAxis.y+dy*usefulAxis.x)*unit)):surface?add(scale(faceRight,dx*unit),scale(faceDown,dy*unit)):add(scale(f,(dx*axis.x+dy*axis.y)*unit),scale(across,(-dx*axis.y+dy*axis.x)*unit)));};
  const quad:FpsHandsQuadV1=[sourcePoint(b.x,b.y),sourcePoint(b.x+b.width,b.y),sourcePoint(b.x+b.width,b.y+b.height),sourcePoint(b.x,b.y+b.height)];
  return {visual,origin,sourcePoint,quad,muzzle:mu?sourcePoint(mu.x,mu.y):null,mount:visual.registration.anchor,boreRear:rear?sourcePoint(rear.x,rear.y):null,boreCalibrationId:calibration?.id??null};
}
/** Working viewmodel ports for inspected illustrations with different support
 * proportions. These are framing choices, not physical prop dimensions. */
const shoulderPorts:Readonly<Record<string,{origin:FpsHandsPointV1;roll:number}>>={
  "legacy-caster":{origin:{x:-.24,y:-.16,z:.32},roll:-.50},
  "jungle-plasmacaster-barrel":{origin:{x:-.24,y:-.08,z:.24},roll:-.50},
  "city-plasma-caster":{origin:{x:-.24,y:.08,z:.24},roll:-1.10},
};
/** Relative palm presentation fits, not canonical dimensions or gameplay reach. */
const gearFits={"motion-sensor":.11,"audio-decoy":.12,snare:.18,netgun:.33,"wolf-trace-syringe":.22,"wolf-cleaner":.24} as const;
export function resolveFpsHandsLayoutV1(frame:FpsHandsFrameV1,width:number,height:number):FpsHandsLayoutV1 {
  width=Math.max(1,width);height=Math.max(1,height);
  const active=activeFor(frame),activeId=active.id,effectiveAnchor=(v:NativeVisual)=>active.kind==="gear"&&v.registration.anchor==="gear-mount"?"hand-grip":v.registration.anchor;
  const camera={width,height,focal:Math.min(height,width*.75)/(2*Math.tan(55*Math.PI/360))},family=familyFor(frame.appearance),visuals=visualsFor(frame),anchor=visuals[0]?effectiveAnchor(visuals[0]):undefined;
  const finitePoint=(p:{x:number;y:number}|null|undefined)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;
  const rawVp=finitePoint(frame.vanishingPoint),vp=rawVp?{x:clamp(rawVp.x),y:clamp(rawVp.y)}:{x:.5,y:.5};
  // Switching the laser off cannot redirect a shot to the camera horizon.
  // A live shared pose wins; otherwise retain the host's actual manual aim.
  const poseAim=frame.targetingPose?.phase!=="off"?finitePoint(frame.targetingPose?.aimNormalized):null;
  const aimScreenNormalized=poseAim??finitePoint(frame.aim)??vp;
  const depth=frame.aim?.depth!==undefined&&Number.isFinite(frame.aim.depth)?clamp(frame.aim.depth,.5,10000):80;
  const target={x:(aimScreenNormalized.x*width-width*.5)/camera.focal*depth,y:(height*.53-aimScreenNormalized.y*height)/camera.focal*depth,z:depth};
  const attack=Math.sin(clamp(frame.attack)*Math.PI),charge=clamp(frame.charge);
  // Portrait exposes more vertical world area. Lower the resting anatomical
  // anchors in camera metres, instead of magnifying every source image ×2.9.
  const inset=Math.max(0,height-width*.75)*.32;
  const lower=(p:FpsHandsPointV1)=>add(p,{x:0,y:-inset*p.z/camera.focal,z:0});
  const mounted=anchor!==undefined&&anchor!=="hand-grip",isBow=activeId==="yautja-bow"&&frame.held!==false,support=["combistick","polearm","rifle","energy-rifle","spear-gun"].includes(activeId)&&!mounted&&frame.held!==false;
  const bladeLeft=anchor==="wrist-blades"&&visuals[0]?.registration.wristSide==="left",rightMotion=anchor==="hand-grip"||anchor==="wrist-blades"&&!bladeLeft?attack:0;
  let lg:FpsHandsPointV1=lower({x:-.27+(bladeLeft?attack*.07:0),y:-.17+(bladeLeft?attack*.10:0),z:.65+(bladeLeft?attack*.18:0)}),rg:FpsHandsPointV1=lower({x:.26-rightMotion*.07,y:-.17+rightMotion*.10,z:.54+rightMotion*.18});
  const forward=norm(sub(target,rg));if(support)lg=add(rg,scale(forward,.18));
  let bow:FpsHandsLayoutV1["bow"]=null;
  if(isBow){lg=lower({x:-.12,y:-.17,z:.78});rg=lower({x:.14,y:-.20,z:.60-charge*.12});}
  const sharedOrigin=rg;
  const left=handPort("left",isBow||support?"grip":"open",lg,family,camera),right=handPort("right",!visuals.length||frame.held===false&&!mounted?"open":mounted?"open":isBow?"pinch":"grip",rg,family,camera);
  const items=visuals.filter(v=>frame.held!==false||effectiveAnchor(v)!=="hand-grip").map((v,i)=>{
    const a=effectiveAnchor(v),side=a==="wrist-blades"?(v.registration.wristSide==="left"?left:right):["wrist-cannon","wrist-gauntlet","wrist-shield"].includes(a)?left:right;
    const isWrist=["wrist-blades","wrist-cannon","wrist-gauntlet","wrist-shield"].includes(a);
    const anatomicalScale=isWrist?side.fitScale:1;
    const shoulder=v.registration.shoulderBone==="armBackUpper"?1:-1;
    const shoulderPort=shoulderPorts[v.id];
    // The anatomical shoulder is outside the eye's field. Keep the actual
    // source base there; only the forward support/barrel enters the picture.
    let origin=a==="shoulder-cannon"?(shoulderPort?{...shoulderPort.origin,x:shoulder*Math.abs(shoulderPort.origin.x)}:{x:shoulder*.34,y:-.25,z:.48}):isWrist?side.wrist:sharedOrigin;
    if(a==="companion"||a==="gear-mount"||a==="articulated-arm")origin={x:.43,y:-.26,z:.65};
    if(i>0){const primary=visuals[0].registration.rigPivot,relative=v.registration.rigPivot;origin=add(origin,{x:(relative.x-primary.x)/400*anatomicalScale,y:-(relative.y-primary.y)/400*anatomicalScale,z:0});}
    const direction=isWrist?norm(sub(side.grip,side.wrist)):norm(sub(target,origin));
    const length=isWrist?.34:a==="shoulder-cannon"?.42:activeId==="smart-disc"?.23:support?.75:.53;
    const fit=active.kind==="gear"?gearFits[active.id]*right.fitScale:length*clamp(v.registration.longSideRigPx/130,.6,1.7)*anatomicalScale;
    const surface=a==="hand-grip"&&!v.muzzle&&!support&&!isBow;
    const raised=surface&&active.kind==="weapon"&&!["smart-disc","shuriken"].includes(active.id);
    return {...item(v,origin,direction,fit,a==="shoulder-cannon",target,shoulderPort?shoulderPort.roll*-shoulder:0,surface,raised),mount:a};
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
  return {camera,family,left,right,items,bow,aimScreenNormalized,aimPoint3D:target};
}
export function fpsHandsAssetPathsV1(frame:FpsHandsFrameV1):readonly string[] {
  const paths=new Set(fpsHandArtPathsV1(familyFor(frame.appearance)));
  for(const path of fpsArsenalAssetPathsV1(activeFor(frame),frame.appearance,{allStates:true}))paths.add(path);
  if(activeFor(frame).id==="yautja-bow")paths.add(registered+"arrow.webp");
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
  if(kit){
    const solved=solveModularWeapon(kit,{deployment:model.mount==="wrist-blades"?frame.bladeExtension??1:1,attack:Math.sin(clamp(frame.attack)*Math.PI),recoil:Math.sin(clamp(frame.attack)*Math.PI),phase:frame.seconds,projectileVisible:activeFor(frame).id==="yautja-bow"?clamp(frame.charge)>0:true}).map(p=>({...p,image:imageFor(p.part.src)}));
    if(solved.some(p=>!validImage(p.image))){
      const master=imageFor(visual.src),b=visual.bounds;
      if(validImage(master)&&!(model.mount==="wrist-blades"&&(frame.bladeExtension??1)<.5&&visual.state!=="folded"))texture(ctx,master,[b.x,b.y,b.width,b.height],model.quad,camera);
      return;
    }
    for(const {part,matrix,image} of solved){
    if(!validImage(image))continue;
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
