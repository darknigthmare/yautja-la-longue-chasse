import { fpsWeaponImpulseV1, paintFpsWeaponFinishV1 } from "./fpsWeaponFinishV1";
import { paintFpsBowV1, poseFpsBowV1, type FpsBowPoseV1 } from "./fpsBowV1";
import {fpsHandLightFilterV1, type FpsHandLightV1} from "./fpsHandLightV1";
import type { FpsHandSurfaceV1 } from "./fpsHandSurfaceV1";
import { beginFpsHandSurfaceV1, finishFpsHandSurfaceV1 } from "./fpsHandDepositsV1";
import { fpsGripWristV1, sampleFpsGripV1, type FpsGripGestureV1, type FpsGripMotionV1 } from "./fpsGripGestureV1";
import { paintFpsFingersV1 } from "./fpsFingerRigV1";
import { fpsFingerGuardV1, type FpsFingerPoseV1 } from "./fpsFingerPoseV1";
import type { FpsImmersionV1 } from "./fpsImmersionV1";
import type { HunterAppearance, WeaponId } from "../types";
import type { ProducedArsenalRegistration } from "../producedArsenal";
import { modularWeaponKit, solveModularWeapon } from "../modularWeapons";
import { fpsHandArtV1, fpsHandArtPathsV1, fpsGripHandArtV1, fpsGripHandArtPathsV1, type FpsHandArtV1, type FpsHandFamilyV1, type FpsHandPoseV1, type FpsHandUvV1 } from "./fpsHandAssetsV1";
import { resolveFpsArsenalItemV1, fpsArsenalAssetPathsV1, type FpsActiveItemV1, type FpsArsenalVisualV1 } from "./fpsArsenalV1";
import { resolveFpsGripProfileV1, type FpsGripHandV1, type FpsGripProfileV1, type FpsGripRoleV1 } from "./fpsGripProfilesV1";
import type { FpsTargetingPoseV1 } from "./fpsTargetingPresentationV1";
import { fpsBoreCalibrationV1 } from "./fpsBoreCalibrationV1";
import { resolveFpsCannonRigidSourceV1 } from "./fpsCannonRigidSourceV1";
import { fpsWhipAndSupportPoseV1, fpsWhipAndSupportPlaneV1, fpsChainDepthV1, type FpsWhipAndSupportPoseV1 } from "./fpsWhipAndSupportV1";
import { paintFpsWhipV1 } from "./fpsWhipLinksV1";
import { fpsSupportHingeV1 } from "./fpsSupportHingeV1";
import { fpsReferenceViewmodelPathsV1, layoutFpsReferenceViewmodelV1, selectFpsReferenceViewmodelV1,
  type FpsMedicalActionV1, type FpsReferenceForegroundV1, type FpsReferenceViewmodelSelectionV1 } from "./fpsReferenceViewmodelsV1";

/** Read-only presentation. Model identity changes pixels, never ownership or stats.
 * attack is the progression of a real action (0 at rest), charge/extension 0..1.
 * Native side illustrations and newly authored POV arms remain visual studies.
 */
export interface FpsHandsFrameV1 {
  appearance: HunterAppearance; weaponId: WeaponId; modelId?: string | null;
  seconds: number; attack: number; charge: number; bladeExtension?: number; cloaked?: boolean;
  /** Elapsed simulation seconds after a confirmed discharge of this exact model. */
  shotAge?: number; weaponHeat?: number;
  /** Host-owned physical possession (for a thrown last item), never inferred here. */
  held?: boolean;
  /** Existing eight-second support state, read only for the matching model. */
  stabilizer?: Readonly<{modelId:string|null;remainingSeconds:number}>;
  illumination?: FpsHandLightV1;
  surface?: FpsHandSurfaceV1;
  gesture?: FpsGripGestureV1 | null;
  immersion?: FpsImmersionV1 | null;
  activeItem?:FpsActiveItemV1;
  /** Actual firing point in normalised viewport units; may leave 0..1. Depth is camera-local metres. */
  aim?:{x:number;y:number;depth?:number;locked?:boolean};
  vanishingPoint?:{x:number;y:number};
  targetingPose?:Pick<FpsTargetingPoseV1,"phase"|"aimNormalized">;
  /** Read-only accepted native medical action; the renderer never starts a heal. */
  medicalAction?:FpsMedicalActionV1|null;
}
export interface FpsHandsPointV1 { x: number; y: number; z: number }
export type FpsHandsQuadV1 = readonly [FpsHandsPointV1,FpsHandsPointV1,FpsHandsPointV1,FpsHandsPointV1];
interface Camera { width:number; height:number; focal:number; dropPixels?:number }
type NativeVisual=FpsArsenalVisualV1;
export interface FpsHandsPortV1 {
  side:"left"|"right"; pose:FpsHandPoseV1; grip:FpsHandsPointV1; wrist:FpsHandsPointV1;
  requestedRole:FpsGripRoleV1;
  /** A loaded role-specific hand can close directly at the end of the reach. */
  closingGrip?:FpsHandsPortV1;
  /** Registration provenance only. The image loader must still verify the pixels. */
  artSource:"specialized"|"legacy-fallback"|"gesture-atlas"|"missing";
  contactBasis:"inspected-handle"|"native-pivot"|"legacy-layout-estimate"|"none";
  /** Distinct from the palm anchor; pointing at a wrist panel must not size the arm by its fingertip. */
  interactionTip:FpsHandsPointV1|null;
  /** Final uniform source-image fit; worn hardware inherits these same units. */
  fitScale:number;
  /** Only an exact-profile long arm may use the opposite hand's anatomical span estimate. */
  gripFit?:Readonly<{method:"opposite-hand-span-estimate";referenceWristSpanPixels:number;fittedWristSpanPixels:number;weaponWidthSourcePx:number;handChannelWidthSourcePx:number;
    pixelsPerHandSourcePixel:number;channelPixels:readonly[Readonly<{x:number;y:number}>,Readonly<{x:number;y:number}>]}>;
  art:FpsHandArtV1|null; quad:FpsHandsQuadV1|null; exit:readonly [FpsHandsPointV1,FpsHandsPointV1]|null;
  /** Full measured cut includes opaque corners when it crosses two source edges. */
  cutBoundary?:readonly FpsHandsPointV1[];
}
export interface FpsHandsItemV1 {
  whipOrSupport?:FpsWhipAndSupportPoseV1;
  visual:NativeVisual; origin:FpsHandsPointV1; quad:FpsHandsQuadV1;
  sourceVisualId:string; presentation:"source-plane"|"rigid-native-source-study"|"offscreen-native-mount"; povArtId:null;
  offscreenByReference?:true;
  /** Covered only after the complete foreground image actually loads and paints. */
  coveredByForeground?:true;
  requiresNewPovArt?:true;
  sourceMirrored?:true;
  sourceCrop?:readonly[number,number,number,number];
  sourceClip?:readonly Readonly<{x:number;y:number}>[];
  sourceStudyDrawable?:boolean;
  visibleBoreStart?:FpsHandsPointV1;
  handleAlignment?:Readonly<{sourceAxis:readonly[Readonly<{x:number;y:number}>,Readonly<{x:number;y:number}>];
    channelPixels:readonly[Readonly<{x:number;y:number}>,Readonly<{x:number;y:number}>];sourceWidthPx:number;
    channelWidthPixels:number;sourceScalePixels:number;sourceRotationRadians:number;scope:"inspected-native-handle-to-measured-hand-channel"}>;
  coupledPose?:Readonly<{method:"authored-psprite-offset-and-rigid-roll";rotationRadians:number;scale:1;
    gripPixels:Readonly<{x:number;y:number}>;aimPixels:Readonly<{x:number;y:number}>;
    boreSource:Readonly<{rear:Readonly<{x:number;y:number}>;muzzle:Readonly<{x:number;y:number}>;uncertaintyPx:number}>;
    armExitOutside:boolean;targetBeyondMuzzle:boolean;supportArmExitOutside?:boolean;
    framingStatus?:"authored"|"viewport-adjusted"|"unresolved";framingAdjustmentPixels?:Readonly<{x:number;y:number}>}>;
  /** Shared mapping for master image, articulated parts, pivot and muzzle. */
  sourcePoint:(x:number,y:number)=>FpsHandsPointV1;
  muzzle:FpsHandsPointV1|null; mount:ProducedArsenalRegistration["anchor"];
  boreRear:FpsHandsPointV1|null; boreCalibrationId:string|null;
}
export interface FpsHandsLayoutV1 {
  gesture?:FpsGripMotionV1;
  camera:Camera; family:FpsHandFamilyV1; left:FpsHandsPortV1; right:FpsHandsPortV1;
  gripProfile:FpsGripProfileV1|null;
  items:readonly FpsHandsItemV1[]; bow: FpsBowPoseV1|{style?:undefined;tips:readonly [FpsHandsPointV1,FpsHandsPointV1]|null;nock:FpsHandsPointV1;arrowTip:FpsHandsPointV1}|null;
  aimScreenNormalized:{x:number;y:number}; aimPoint3D:FpsHandsPointV1;
  /** Selected render plan; image availability is established by the painter. */
  foreground:FpsReferenceForegroundV1|null;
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
  const s=camera.focal/p.z;return {x:camera.width*.5+p.x*s,y:camera.height*.53-p.y*s+(camera.dropPixels??0),scale:s};
}
const registered="/game/assets/v3/actors/yautja/hunter/weapons/registered/";
function activeFor(frame:FpsHandsFrameV1):FpsActiveItemV1 {
  const active=frame.activeItem??{kind:"weapon" as const,id:frame.weaponId,modelId:frame.modelId};
  // Physical retraction can precede the host's equipment label by a frame.
  if(active.kind==="weapon"&&active.id==="wristblades"&&(frame.bladeExtension??1)<.5)
    return {...active,state:"folded"};
  return active;
}
const familyFor=(a:HunterAppearance):FpsHandFamilyV1=>a.bodyMorphId==="feral"?"feral":a.armorStyleId==="avp"?"avp":"classic";
function artQuad(grip:FpsHandsPointV1,a:FpsHandArtV1,size:number,angle:number):FpsHandsQuadV1 {
  const unit=size/Math.max(a.crop[2],a.crop[3]),c=Math.cos(angle),s=Math.sin(angle);
  const right={x:c*a.crop[2]*unit,y:-s*a.crop[2]*unit,z:0},down={x:-s*a.crop[3]*unit,y:-c*a.crop[3]*unit,z:0};
  const tl=sub(sub(grip,scale(right,a.grip[0])),scale(down,a.grip[1]));return [tl,add(tl,right),add(add(tl,right),down),add(tl,down)];
}
function handPort(side:"left"|"right",pose:FpsHandPoseV1,grip:FpsHandsPointV1,family:FpsHandFamilyV1,camera:Camera,
  request?:FpsGripHandV1,profileId?:string,contactBasis:FpsHandsPortV1["contactBasis"]="none",fitExit=true,angle=side==="left"?.12:.16):FpsHandsPortV1 {
  const requestedRole=request?.role??"free-open",specialized=fpsGripHandArtV1(family,side,requestedRole,profileId);
  const art=specialized??fpsHandArtV1(family,side,pose);
  const artSource=specialized?"specialized" as const:art?"legacy-fallback" as const:"missing" as const;
  if(!art)return {side,pose,requestedRole,artSource,contactBasis,interactionTip:null,grip,wrist:add(grip,{x:side==="left"?-.035:.035,y:-.09,z:0}),fitScale:1,art:null,quad:null,exit:null};
  let size=.52,quad=artQuad(grip,art,size,angle);
  const p=projectFpsHandsPointV1(grip,camera)!,points=[...art.exit,...(art.cutCorners??[])].map(uv=>projectFpsHandsPointV1(quadPoint(quad,...uv),camera));
  if(fitExit&&points.every(Boolean)){
    const minDown=Math.min(...points.map(e=>e!.y-p.y));
    if(minDown>1e-6){size*=Math.max(1,(camera.height+8-p.y)/minDown);quad=artQuad(grip,art,size,angle);}
  }
  return {side,pose:art.pose,requestedRole,artSource,contactBasis,interactionTip:art.interactionTip?quadPoint(quad,...art.interactionTip):null,
    grip,wrist:quadPoint(quad,...art.wrist),fitScale:size/.52,art,quad,exit:[quadPoint(quad,...art.exit[0]),quadPoint(quad,...art.exit[1])],
    cutBoundary:[...art.exit,...(art.cutCorners??[])].map(uv=>quadPoint(quad,...uv))};
}
/** Position on the same reference span in landscape and portrait. */
function handAnchor(camera:Camera,x:number,above:number,z:number):FpsHandsPointV1 {
  const span=Math.min(camera.height,camera.width*.75);
  return {x:x*span*z/camera.focal,y:(above*span-camera.height*.47)*z/camera.focal,z};
}
/** Stage the native illustrations at their own painted handholds. The offsets
 * use the camera's reference span so a wider window reveals more scenery.
 * Both palms travel with the same rigid plane during the action. */
function heldPlane(visual:NativeVisual,profile:FpsGripProfileV1,camera:Camera,attack:number) {
  const {primary,support}=profile.sourceContacts;
  if(!primary||primary.visualId!==visual.id||primary.evidence!=="inspected-handle")return null;
  const {width,height,focal}=camera,span=Math.min(height,width*.75);
  const foreshortening=focal/(focal+.47*(height-span));
  const anchor=(x:number,above:number,z:number)=>handAnchor(camera,x,above,z);
  const star=profile.morphology==="shuriken-safe-hub";
  const rear=anchor(.36,.16,.71),right=star?anchor(.30-.07*attack,.235+.05*attack,.73+.09*attack):anchor(.36-.09*attack,.16+.055*attack,.71+.09*attack);
  let left=anchor(-.37,.14,.82);
  const plane=(dx:number,dy:number,direction:FpsHandsPointV1,normal:FpsHandsPointV1,length:number,mirrored=false)=>{
    const unit=length/(dx*dx+dy*dy);
    const u=norm(direction),dot=u.x*normal.x+u.y*normal.y+u.z*normal.z;
    const v=norm(sub(normal,scale(u,dot)));
    const sourcePoint=(x:number,y:number)=>{
      const rx=(x-primary.x)*unit,ry=(y-primary.y)*unit;
      return add(right,add(scale(u,rx*dx+ry*dy),scale(v,ry*dx-rx*dy)));
    };
    return {right,left,model:{...sourcePlaneItem(visual,sourcePoint),...(mirrored?{sourceMirrored:true as const}:{})}};
  };
  const up={x:0,y:1,z:0},down={x:0,y:-1,z:0},lateral={x:1,y:0,z:0},b=visual.bounds;
  if(profile.morphology==="two-handed-shaft"&&support?.visualId===visual.id){
    // Reserve room for the far end, even on an asymmetric or diagonal master.
    // Solve the forward palm's lateral limit from the projected axis, without
    // changing either source contact or stretching the illustration.
    const dx=support.x-primary.x,dy=support.y-primary.y;
    const reach=((b.x+(dx>0?b.width:0)-primary.x)*dx+(b.y+(dy>0?b.height:0)-primary.y)*dy)/(dx*dx+dy*dy);
    const rise=.18*foreshortening,z=rear.z+rise,tipDepth=rear.z+reach*rise;
    const minX=((reach-1)*.36*rear.z-.60*tipDepth)/(reach*z);
    const between=sub(anchor(Math.max(-.17,minX),.20,z),rear);
    left=add(right,between);
    return plane(dx,dy,between,up,Math.hypot(between.x,between.y,between.z));
  }
  if(profile.morphology==="collapsed-shaft"){
    const horizontal=b.width>b.height;
    return plane(horizontal?-b.width:0,horizontal?0:-b.height,{x:-.86,y:.17,z:.39*foreshortening},up,.33);
  }
  if(visual.id==="legacy-disc")return plane(0,b.height,{x:.84,y:-.39,z:-.14*foreshortening},{x:-.39,y:-.84,z:0},.27);
  if(star)return plane(b.width,0,{x:.96,y:.22,z:.25*foreshortening},{x:.22,y:-.96,z:-.29*foreshortening},.34);
  if(visual.id==="legacy-netgun")return plane(b.width,0,{x:-.78,y:.18,z:.60*foreshortening},down,.33,true);
  if(visual.id==="golden-angel-sword-r2"&&primary.axis){
    const [guard,pommel]=primary.axis;
    return plane(guard.x-pommel.x,guard.y-pommel.y,{x:-.12,y:.63,z:.77*foreshortening},lateral,.15);
  }
  return null;
}
/** The same projection and exact native pivot are used for every part of a kit. */
function sourcePlaneItem(visual:NativeVisual,sourcePoint:FpsHandsItemV1["sourcePoint"]):FpsHandsItemV1 {
  const b=visual.bounds,p=visual.pivot,origin=sourcePoint(p.x,p.y);
  const calibration=fpsBoreCalibrationV1(visual.id),mu=calibration?.muzzle??visual.muzzle,rear=calibration?.rear;
  const quad:FpsHandsQuadV1=[sourcePoint(b.x,b.y),sourcePoint(b.x+b.width,b.y),sourcePoint(b.x+b.width,b.y+b.height),sourcePoint(b.x,b.y+b.height)];
  return {visual,sourceVisualId:visual.id,presentation:"source-plane",povArtId:null,origin,sourcePoint,quad,muzzle:mu?sourcePoint(mu.x,mu.y):null,mount:visual.registration.anchor,boreRear:rear?sourcePoint(rear.x,rear.y):null,boreCalibrationId:calibration?.id??null};
}
/** Native wrist art is packed in both directions. The long edge alone cannot
 * tell which end is attached, especially for off-centre housings. */
function wristArtAxis(v:NativeVisual):readonly[number,number] {
  const b=v.bounds,p=v.pivot;
  if(v.id==="legacy-blades")return [1.32,1];
  if(v.id==="legacy-blades-folded")return [2,1];
  if(v.id==="assassin-wristblade-neca")return [2.4,1];
  if(v.id==="user-series03-green-chitin-warrior-equipment-weapon-2")return [-1,1];
  if(v.registration.anchor==="wrist-shield")return [0,-1];
  if(v.registration.anchor==="wrist-gauntlet")return b.width>b.height?[1,0]:[0,-1];
  if(v.registration.anchor==="wrist-cannon"&&v.muzzle)return [v.muzzle.x-p.x,v.muzzle.y-p.y];
  const slide=v.kit?.parts.find(part=>part.joint.type==="slide")?.joint;
  if(slide?.type==="slide"&&slide.axis)return [-slide.axis.x,-slide.axis.y];
  return b.width>b.height?[p.x<b.x+b.width/2?1:-1,0]:[0,p.y<b.y+b.height/2?1:-1];
}
/** Put a single rigid plane through the registered wrist. A positive depth
 * toward the knuckles foreshortens the distal end. Every kit part retains
 * the same pixel scale and its own calibrated source coordinates. */
function wristPlane(v:NativeVisual,hand:FpsHandsPortV1,origin:FpsHandsPointV1,camera:Camera):FpsHandsItemV1 {
  const b=v.bounds,p=v.pivot,mount=v.registration.anchor;
  const [dx,dy]=wristArtAxis(v),d=Math.hypot(dx,dy)||1,ax=dx/d,ay=dy/d;
  const forearm=norm(sub(hand.grip,hand.wrist));
  const portrait=camera.focal/(camera.focal+.47*Math.max(0,camera.height-camera.width*.75));
  const blade=mount==="wrist-blades"&&v.state!=="folded";
  const tilt=blade?(v.role==="paired"?.44:.75):1;
  const forward=norm({x:forearm.x*tilt,y:forearm.y+(blade?.13:0),z:.24*portrait});
  const across=norm({x:forward.y,y:-forward.x,z:0});
  const long=Math.max(b.width,b.height),short=Math.min(b.width,b.height);
  const reach=((b.x+(ax>0?b.width:0)-p.x)*ax+(b.y+(ay>0?b.height:0)-p.y)*ay)/long;
  let length=.25;
  if(v.id==="legacy-blades")length=.43;
  else if(v.id==="lasershot-cyber-claw")length=.38;
  else if(blade)length=Math.min(.65,.16*long/short,.36*clamp(v.registration.longSideRigPx/110,.7,1.15)/clamp(reach,.5,1));
  else if(mount==="wrist-shield")length=v.state==="folded"?.26:.39;
  else if(mount==="wrist-cannon")length=.36;
  else if(mount==="wrist-gauntlet"&&b.width>b.height)length=.38*clamp(v.registration.longSideRigPx/95,1,1.55);
  const unit=length*hand.fitScale/long;
  return sourcePlaneItem(v,(x,y)=>{
    const u=(x-p.x)*unit,w=(y-p.y)*unit;
    return add(origin,add(scale(forward,u*ax+w*ay),scale(across,w*ax-u*ay)));
  });
}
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
  return sourcePlaneItem(visual,sourcePoint);
}
/** Relative palm presentation fits, not canonical dimensions or gameplay reach. */
const gearFits={"motion-sensor":.11,"audio-decoy":.12,snare:.18,netgun:.33,"wolf-trace-syringe":.22,"wolf-cleaner":.24} as const;
function translatedItem(model:FpsHandsItemV1,offset:FpsHandsPointV1):FpsHandsItemV1 {
  return {...model,origin:add(model.origin,offset),quad:[add(model.quad[0],offset),add(model.quad[1],offset),add(model.quad[2],offset),add(model.quad[3],offset)],
    sourcePoint:(x,y)=>add(model.sourcePoint(x,y),offset),muzzle:model.muzzle?add(model.muzzle,offset):null,
    boreRear:model.boreRear?add(model.boreRear,offset):null};
}
interface SourceHandleAxis {
  readonly x:number;readonly y:number;
  readonly axis?:readonly[Readonly<{x:number;y:number}>,Readonly<{x:number;y:number}>];readonly widthPx?:number;
}
interface ChannelArt extends FpsHandArtV1 {
  readonly gripChannel?:Readonly<{axis:readonly[FpsHandUvV1,FpsHandUvV1];widthPx:number;uncertaintyPx:number}>;
}
/** A source-side gun cannot become a new 3D POV by putting its handle into Z.
 * This explicitly bounded prototype keeps native proportions, puts the actual
 * handle into the inspected finger channel, and traces any source reflection.
 * The hand image is never mirrored or magnified to hide an incorrectly held gun.
 */
function rigidHeldSource(model:FpsHandsItemV1,hand:FpsHandsPortV1,contact:SourceHandleAxis,camera:Camera,
  mirrored:boolean):FpsHandsItemV1|null {
  const art=hand.art as ChannelArt|null,channel=art?.gripChannel,axis=contact.axis;
  if(!art||!hand.quad||!channel||!axis||hand.artSource!=="specialized"||!Number.isFinite(contact.widthPx)||contact.widthPx!<=0||
    !Number.isFinite(channel.widthPx)||channel.widthPx<=0)return null;
  const channelPixels=channel.axis.map(uv=>projectFpsHandsPointV1(quadPoint(hand.quad!,...uv),camera));
  const grip=projectFpsHandsPointV1(hand.grip,camera),q0=projectFpsHandsPointV1(hand.quad[0],camera),q1=projectFpsHandsPointV1(hand.quad[1],camera);
  if(!grip||!q0||!q1||channelPixels.some(point=>!point))return null;
  const a=channelPixels[0],b=channelPixels[1];if(!a||!b)return null;
  const sx=(axis[1].x-axis[0].x)*(mirrored?-1:1),sy=axis[1].y-axis[0].y;
  if(![...axis.flatMap(point=>[point.x,point.y]),a.x,a.y,b.x,b.y].every(Number.isFinite)||Math.hypot(sx,sy)<1e-6||Math.hypot(b.x-a.x,b.y-a.y)<1e-6)return null;
  const channelWidthPixels=channel.widthPx*Math.hypot(q1.x-q0.x,q1.y-q0.y)/art.crop[2];
  const sourceScalePixels=channelWidthPixels/contact.widthPx!,sourceRotationRadians=Math.atan2(b.y-a.y,b.x-a.x)-Math.atan2(sy,sx);
  if(!Number.isFinite(sourceScalePixels)||sourceScalePixels<=0)return null;
  const c=Math.cos(sourceRotationRadians),s=Math.sin(sourceRotationRadians),z=hand.grip.z;
  const sourcePoint=(x:number,y:number):FpsHandsPointV1=>{
    const dx=(x-contact.x)*(mirrored?-1:1),dy=y-contact.y;
    const px=grip.x+(c*dx-s*dy)*sourceScalePixels,py=grip.y+(s*dx+c*dy)*sourceScalePixels;
    return {x:(px-camera.width*.5)*z/camera.focal,y:(camera.height*.53-py)*z/camera.focal,z};
  };
  const bounds=model.visual.bounds,pivot=model.visual.pivot,muzzle=model.visual.muzzle;
  return {...model,origin:sourcePoint(pivot.x,pivot.y),quad:[sourcePoint(bounds.x,bounds.y),sourcePoint(bounds.x+bounds.width,bounds.y),
    sourcePoint(bounds.x+bounds.width,bounds.y+bounds.height),sourcePoint(bounds.x,bounds.y+bounds.height)],sourcePoint,
    muzzle:muzzle?sourcePoint(muzzle.x,muzzle.y):null,boreRear:null,boreCalibrationId:null,
    presentation:"rigid-native-source-study",requiresNewPovArt:true,...(mirrored?{sourceMirrored:true as const}:{}),
    handleAlignment:{sourceAxis:axis,channelPixels:[a,b],sourceWidthPx:contact.widthPx!,channelWidthPixels,
      sourceScalePixels,sourceRotationRadians,scope:"inspected-native-handle-to-measured-hand-channel"}};
}
function rigidCannonSource(model:FpsHandsItemV1,camera:Camera,aimNormalized:{x:number;y:number}):FpsHandsItemV1 {
  const study=resolveFpsCannonRigidSourceV1(model.visual,{width:camera.width,height:camera.height,aimNormalized});
  if(!study)return model;
  const z=1,sourcePoint=(x:number,y:number):FpsHandsPointV1=>{
    const p=study.sourcePoint(x,y);return{x:(p.x-camera.width*.5)*z/camera.focal,y:(camera.height*.53-p.y)*z/camera.focal,z};
  };
  const b=model.visual.bounds,p=model.visual.pivot,calibration=fpsBoreCalibrationV1(model.visual.id);
  return {...model,origin:sourcePoint(p.x,p.y),quad:[sourcePoint(b.x,b.y),sourcePoint(b.x+b.width,b.y),sourcePoint(b.x+b.width,b.y+b.height),sourcePoint(b.x,b.y+b.height)],
    sourcePoint,muzzle:calibration?sourcePoint(calibration.muzzle.x,calibration.muzzle.y):null,
    boreRear:calibration?sourcePoint(calibration.rear.x,calibration.rear.y):null,
    visibleBoreStart:sourcePoint(study.visibleAxisStart.x,study.visibleAxisStart.y),
    sourceCrop:study.crop,sourceClip:study.clipSource,sourceStudyDrawable:study.drawable,
    presentation:study.presentation,requiresNewPovArt:true,...(study.mirrored?{sourceMirrored:true as const}:{})};
}
/** Per-weapon psprite placement. Move the SAME arm and source together, then
 * solve the roll from the inspected barrel line. No finger, handle width, source
 * aspect or image scale is altered to manufacture a successful composition.
 */
interface HeldSourceStudy { readonly rear:Readonly<{x:number;y:number}>;readonly muzzle:Readonly<{x:number;y:number}>;readonly uncertaintyPx:number;readonly calibrationId:string;readonly depth?:number;readonly requiresMeasuredSupport?:true;readonly portraitGripY?:number;readonly mirrored:boolean }
const heldSourceStudies:Readonly<Record<string,HeldSourceStudy>>={
  "wolf-plasma-pistol-avpr":{rear:{x:548,y:286},muzzle:{x:1324,y:269},uncertaintyPx:14,calibrationId:"wolf-pistol-visible-source-study-v1",depth:.6,mirrored:true},
  "broken-tusk-rifle-neca":{rear:{x:800,y:255},muzzle:{x:1285,y:255},uncertaintyPx:20,calibrationId:"broken-tusk-visible-source-study-v1",depth:.54,requiresMeasuredSupport:true,mirrored:true},
  "emissary1-rifle-packout-view-neca":{rear:{x:364,y:330},muzzle:{x:364,y:24},uncertaintyPx:6,calibrationId:"emissary1-visible-source-study-v1",depth:1.3,requiresMeasuredSupport:true,portraitGripY:.96,mirrored:true},
};
function coupledHeldSource(model:FpsHandsItemV1,hand:FpsHandsPortV1,camera:Camera,aim:{x:number;y:number},study:HeldSourceStudy,motion:{x:number;y:number},adjustment={x:0,y:0}):
  {item:FpsHandsItemV1;hand:FpsHandsPortV1}|null {
  if(!model.handleAlignment||!hand.quad||!hand.exit)return null;
  // Closed, individually inspected source points; catalogue rim points and
  // grip-to-muzzle diagonals must not replace the actual visible barrel line.
  const boreSource={rear:study.rear,muzzle:study.muzzle,uncertaintyPx:study.uncertaintyPx};
  const oldGrip=projectFpsHandsPointV1(hand.grip,camera),rear=projectFpsHandsPointV1(model.sourcePoint(study.rear.x,study.rear.y),camera),muzzle=projectFpsHandsPointV1(model.sourcePoint(study.muzzle.x,study.muzzle.y),camera);
  if(!oldGrip||!rear||!muzzle)return null;
  const portrait=Math.min(1,Math.max(0,(camera.height/camera.width-.75)/.8));
  const gripPixels={x:camera.width*(.905+.025*portrait)+motion.x+adjustment.x,y:camera.height*(.94+((study.portraitGripY??.94)-.94)*portrait)+motion.y+adjustment.y},aimPixels={x:aim.x*camera.width,y:aim.y*camera.height};
  const bx=muzzle.x-rear.x,by=muzzle.y-rear.y,length=Math.hypot(bx,by),dx=aimPixels.x-gripPixels.x,dy=aimPixels.y-gripPixels.y,range=Math.hypot(dx,dy);
  if(length<1e-6||range<1e-6)return null;
  const offset=(bx*(rear.y-oldGrip.y)-by*(rear.x-oldGrip.x))/length;
  if(Math.abs(offset)>=range)return null;
  const desired=Math.atan2(dy,dx)-Math.asin(offset/range),original=Math.atan2(by,bx);
  const rotationRadians=Math.atan2(Math.sin(desired-original),Math.cos(desired-original)),c=Math.cos(rotationRadians),s=Math.sin(rotationRadians);
  const pixel=(p:{x:number;y:number})=>{const x=p.x-oldGrip.x,y=p.y-oldGrip.y;return{x:gripPixels.x+c*x-s*y,y:gripPixels.y+s*x+c*y};};
  const point=(p:FpsHandsPointV1):FpsHandsPointV1=>{const projected=projectFpsHandsPointV1(p,camera);if(!projected)return p;
    const screen=pixel(projected);return{x:(screen.x-camera.width*.5)*p.z/camera.focal,y:(camera.height*.53-screen.y)*p.z/camera.focal,z:p.z};};
  const sourcePoint=(x:number,y:number)=>point(model.sourcePoint(x,y));
  const transformedHand:FpsHandsPortV1={...hand,grip:point(hand.grip),wrist:point(hand.wrist),
    quad:[point(hand.quad[0]),point(hand.quad[1]),point(hand.quad[2]),point(hand.quad[3])],exit:[point(hand.exit[0]),point(hand.exit[1])],
    interactionTip:hand.interactionTip?point(hand.interactionTip):null,cutBoundary:hand.cutBoundary?.map(point)};
  const exits=(transformedHand.cutBoundary??transformedHand.exit!).map(p=>projectFpsHandsPointV1(p,camera)),margin=8*Math.min(camera.width/390,camera.height/520);
  const armExitOutside=exits.every(p=>p&&p.y>camera.height+margin)||exits.every(p=>p&&p.x>camera.width+margin);
  const newRear=pixel(rear),newMuzzle=pixel(muzzle),targetBeyondMuzzle=(aimPixels.x-newMuzzle.x)*(newMuzzle.x-newRear.x)+(aimPixels.y-newMuzzle.y)*(newMuzzle.y-newRear.y)>0;
  const b=model.visual.bounds,p=model.visual.pivot,alignment=model.handleAlignment;
  return {hand:transformedHand,item:{...model,sourcePoint,origin:sourcePoint(p.x,p.y),
    quad:[sourcePoint(b.x,b.y),sourcePoint(b.x+b.width,b.y),sourcePoint(b.x+b.width,b.y+b.height),sourcePoint(b.x,b.y+b.height)],
    muzzle:sourcePoint(study.muzzle.x,study.muzzle.y),boreRear:sourcePoint(study.rear.x,study.rear.y),boreCalibrationId:study.calibrationId,
    handleAlignment:{...alignment,channelPixels:[pixel(alignment.channelPixels[0]),pixel(alignment.channelPixels[1])],
      sourceRotationRadians:alignment.sourceRotationRadians+rotationRadians},
    coupledPose:{method:"authored-psprite-offset-and-rigid-roll",rotationRadians,scale:1,gripPixels,aimPixels,boreSource,armExitOutside,targetBeyondMuzzle}}};
}
const framingCandidateCache=new Map<string,readonly Readonly<{x:number;y:number}>[]>();
function framingGrid(width:number,height:number):readonly Readonly<{x:number;y:number}>[] {
  const key=`${width}:${height}`,cached=framingCandidateCache.get(key);if(cached)return cached;
  const step=8*Math.min(width/390,height/520),candidates=[{x:0,y:0}];
  for(let y=0;y<=height*.24;y+=step)for(let x=step;x<=width*.24;x+=step){candidates.push({x,y},{x:-x,y});if(y)candidates.push({x,y:-y},{x:-x,y:-y});}
  for(let y=step;y<=height*.24;y+=step)candidates.push({x:0,y},{x:0,y:-y});
  candidates.sort((a,b)=>a.x*a.x+a.y*a.y-(b.x*b.x+b.y*b.y));
  if(framingCandidateCache.size>=8)framingCandidateCache.delete(framingCandidateCache.keys().next().value!);
  framingCandidateCache.set(key,candidates);return candidates;
}
/** Visibility can leave less than one coarse step at the viewport edge. Add
 * those exact boundaries without rounding a palm offscreen or relaxing cuts. */
function* framingCandidates(width:number,height:number,palm:{x:number;y:number},margin:number):Generator<Readonly<{x:number;y:number}>> {
  yield{x:0,y:0};
  const coarse=framingGrid(width,height),xs=new Set(coarse.map(p=>p.x)),ys=new Set(coarse.map(p=>p.y));
  const xBounds=[width*.60+.001-palm.x,width-margin-.001-palm.x],yBounds=[margin+.001-palm.y,height-margin-.001-palm.y];
  const boundary:{x:number;y:number}[]=[];
  const append=(x:number,y:number)=>{if(Math.abs(x)<=width*.24&&Math.abs(y)<=height*.24)boundary.push({x,y});};
  for(const x of xBounds){for(const y of ys)append(x,y);for(const y of yBounds)append(x,y);}
  for(const y of yBounds)for(const x of xs)append(x,y);
  const cost=(p:{x:number;y:number})=>p.x*p.x+p.y*p.y;boundary.sort((a,b)=>cost(a)-cost(b));
  let i=0,j=0;
  while(i<coarse.length||j<boundary.length){const next=i<coarse.length&&(j>=boundary.length||cost(coarse[i])<=cost(boundary[j]))?coarse[i++]:boundary[j++];
    if(next.x||next.y)yield next;}
}
/** An independently authored long support arm keeps its real image proportions.
 * Keep the opposite hand's anatomical palm-to-wrist span, then roll the whole
 * image to the real handle. A visible slit is not the hidden grip diameter.
 */
function fitMeasuredSupportHand(hand:FpsHandsPortV1,model:FpsHandsItemV1,contact:SourceHandleAxis,camera:Camera,profileId:string,referenceHand:FpsHandsPortV1):FpsHandsPortV1|null {
  const art=hand.art as (ChannelArt&{profileIds?:readonly string[]})|null,channel=art?.gripChannel;
  if(!art||hand.artSource!=="specialized"||!art.profileIds?.includes(profileId)||!channel||!contact.axis||!contact.widthPx||!model.handleAlignment)return null;
  const source=contact.axis.map(p=>projectFpsHandsPointV1(model.sourcePoint(p.x,p.y),camera)),grip=projectFpsHandsPointV1(hand.grip,camera);
  if(!grip||source.some(p=>!p)||channel.widthPx<=0)return null;
  const handAxis={x:(channel.axis[1][0]-channel.axis[0][0])*art.crop[2],y:(channel.axis[1][1]-channel.axis[0][1])*art.crop[3]};
  if(Math.hypot(handAxis.x,handAxis.y)<1e-6)return null;
  const referenceGrip=projectFpsHandsPointV1(referenceHand.grip,camera),referenceWrist=projectFpsHandsPointV1(referenceHand.wrist,camera);
  const sourceWristSpan=Math.hypot((art.wrist[0]-art.grip[0])*art.crop[2],(art.wrist[1]-art.grip[1])*art.crop[3]);
  if(!referenceGrip||!referenceWrist||sourceWristSpan<1e-6)return null;
  // A narrow visible fist slit is not the diameter hidden beneath its fingers.
  // Keep the same measured palm-to-wrist span as the opposite anatomical hand.
  const referenceWristSpanPixels=Math.hypot(referenceWrist.x-referenceGrip.x,referenceWrist.y-referenceGrip.y);
  const pixelsPerHandSourcePixel=referenceWristSpanPixels/sourceWristSpan;
  const angle=Math.atan2(source[1]!.y-source[0]!.y,source[1]!.x-source[0]!.x)-Math.atan2(handAxis.y,handAxis.x),c=Math.cos(angle),s=Math.sin(angle),z=hand.grip.z;
  const uvPoint=(uv:FpsHandUvV1):FpsHandsPointV1=>{const dx=(uv[0]-art.grip[0])*art.crop[2]*pixelsPerHandSourcePixel,dy=(uv[1]-art.grip[1])*art.crop[3]*pixelsPerHandSourcePixel;
    const px=grip.x+c*dx-s*dy,py=grip.y+s*dx+c*dy;return{x:(px-camera.width*.5)*z/camera.focal,y:(camera.height*.53-py)*z/camera.focal,z};};
  const channelA=projectFpsHandsPointV1(uvPoint(channel.axis[0]),camera),channelB=projectFpsHandsPointV1(uvPoint(channel.axis[1]),camera);
  if(!channelA||!channelB)return null;
  const channelPixels:readonly[Readonly<{x:number;y:number}>,Readonly<{x:number;y:number}>]=[channelA,channelB];
  return{...hand,quad:[uvPoint([0,0]),uvPoint([1,0]),uvPoint([1,1]),uvPoint([0,1])],wrist:uvPoint(art.wrist),exit:[uvPoint(art.exit[0]),uvPoint(art.exit[1])],
    interactionTip:art.interactionTip?uvPoint(art.interactionTip):null,cutBoundary:[...art.exit,...(art.cutCorners??[])].map(uvPoint),
    fitScale:pixelsPerHandSourcePixel*z/camera.focal*Math.max(art.crop[2],art.crop[3])/.52,
    gripFit:{method:"opposite-hand-span-estimate",referenceWristSpanPixels,fittedWristSpanPixels:sourceWristSpan*pixelsPerHandSourcePixel,weaponWidthSourcePx:contact.widthPx,handChannelWidthSourcePx:channel.widthPx,pixelsPerHandSourcePixel,channelPixels}};
}
/** Rotate the whole support arm at its measured palm contact. A channel cannot
 * be fixed by bending only the fingers or moving the support off its real grip. */
function alignSupportHand(hand:FpsHandsPortV1,model:FpsHandsItemV1,contact:SourceHandleAxis,camera:Camera):FpsHandsPortV1 {
  const channel=(hand.art as ChannelArt|null)?.gripChannel;
  if(!hand.quad||!hand.exit||!channel||!contact.axis||hand.artSource!=="specialized")return hand;
  const source=contact.axis.map(p=>projectFpsHandsPointV1(model.sourcePoint(p.x,p.y),camera));
  const opening=channel.axis.map(uv=>projectFpsHandsPointV1(quadPoint(hand.quad!,...uv),camera)),grip=projectFpsHandsPointV1(hand.grip,camera);
  if(!grip||source.some(p=>!p)||opening.some(p=>!p))return hand;
  const angle=Math.atan2(source[1]!.y-source[0]!.y,source[1]!.x-source[0]!.x)-Math.atan2(opening[1]!.y-opening[0]!.y,opening[1]!.x-opening[0]!.x),c=Math.cos(angle),s=Math.sin(angle);
  const point=(p:FpsHandsPointV1):FpsHandsPointV1=>{const q=projectFpsHandsPointV1(p,camera);if(!q)return p;
    const dx=q.x-grip.x,dy=q.y-grip.y,px=grip.x+c*dx-s*dy,py=grip.y+s*dx+c*dy;
    return{x:(px-camera.width*.5)*p.z/camera.focal,y:(camera.height*.53-py)*p.z/camera.focal,z:p.z};};
  return{...hand,wrist:point(hand.wrist),quad:[point(hand.quad[0]),point(hand.quad[1]),point(hand.quad[2]),point(hand.quad[3])],
    exit:[point(hand.exit[0]),point(hand.exit[1])],interactionTip:hand.interactionTip?point(hand.interactionTip):null,cutBoundary:hand.cutBoundary?.map(point)};
}
/** Resolve the host aim and active art once for both the painter and diagnostics.
 * Building an unused fallback can otherwise search many placements every frame. */
function resolveForegroundPlan(frame:FpsHandsFrameV1,width:number,height:number) {
  width=Math.max(1,width);height=Math.max(1,height);
  const active=activeFor(frame),activeId=active.id,effectiveAnchor=(v:NativeVisual)=>active.kind==="gear"&&v.registration.anchor==="gear-mount"?"hand-grip":v.registration.anchor;
  const camera={width,height,focal:Math.min(height,width*.75)/(2*Math.tan(55*Math.PI/360))},family=familyFor(frame.appearance),visuals=resolveFpsArsenalItemV1(active,frame.appearance)?.visuals??[],anchor=visuals[0]?effectiveAnchor(visuals[0]):undefined;
  const finitePoint=(p:{x:number;y:number}|null|undefined)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;
  const rawVp=finitePoint(frame.vanishingPoint),vp=rawVp?{x:clamp(rawVp.x),y:clamp(rawVp.y)}:{x:.5,y:.5};
  // Switching the laser off cannot redirect a shot to the camera horizon.
  // A live shared pose wins; otherwise retain the host's actual manual aim.
  const poseAim=frame.targetingPose?.phase!=="off"?finitePoint(frame.targetingPose?.aimNormalized):null;
  const aimScreenNormalized=poseAim??finitePoint(frame.aim)??vp;
  const selection:FpsReferenceViewmodelSelectionV1={family,activeItem:active,visualIds:visuals.map(v=>v.id),mounts:visuals.map(v=>effectiveAnchor(v)),
    state:active.state??"default",
    held:frame.held!==false,medicalAction:frame.medicalAction};
  const reference=selectFpsReferenceViewmodelV1(selection);
  const foreground=reference?layoutFpsReferenceViewmodelV1(reference,selection,camera,aimScreenNormalized,vp,fpsWeaponImpulseV1(reference.id,frame)):null;
  return {width,height,camera,family,active,activeId,effectiveAnchor,visuals,anchor,aimScreenNormalized,foreground};
}

/** Use the actual wrist in each atlas cell as pivot, so switching finger
 * silhouettes cannot detach a hand from its own cuff. */
function transitionHand(side:"left"|"right",motion:FpsGripMotionV1,family:FpsHandFamilyV1,camera:Camera):FpsHandsPortV1 {
  const pose=motion.poses![side],art=fpsHandArtV1(family,side,pose)!;
  const path=fpsGripWristV1(motion,side),wrist=handAnchor(camera,path.x,path.above,path.depth);
  const role=motion.roles[side];
  function attach(cell:FpsHandArtV1,source:FpsHandsPortV1["artSource"]):FpsHandsPortV1 {
    const size=.49;
    const origin=artQuad(wrist,cell,size,path.roll);
    const grip=add(wrist,sub(wrist,quadPoint(origin,...cell.wrist)));
    const quad=artQuad(grip,cell,size,path.roll);
    const point=(uv:FpsHandUvV1)=>quadPoint(quad,...uv);
    const exit:[FpsHandsPointV1,FpsHandsPointV1]=[point(cell.exit[0]),point(cell.exit[1])];
    return {side,pose:cell.pose,grip,wrist,quad,art:cell,exit,cutBoundary:[...exit,...(cell.cutCorners??[]).map(point)],
      interactionTip:null,fitScale:size/.52,artSource:source,requestedRole:role,contactBasis:"none"};
  }
  const port=attach(art,"gesture-atlas");
  if(motion.trigger!=="release"&&motion.reach>=(motion.lead===side?.64:.74)&&role!=="free-open"&&role!=="mounted-relaxed"){
    const cell=fpsGripHandArtV1(family,side,role,motion.profileId);
    if(cell){
      const target=attach(cell,"specialized");
      if(target.cutBoundary!.every(p=>(projectFpsHandsPointV1(p,camera)?.y??0)>camera.height+3))port.closingGrip=target;
    }
  }
  return port;
}

function gripFrame(frame:FpsHandsFrameV1,motion:FpsGripMotionV1|null) {
  if(motion?.phase!=="lower"||!frame.gesture)return frame;
  return {...frame,...frame.gesture.previous,attack:0,charge:0,shotAge:undefined,weaponHeat:0};
}

function emptyGrip(plan:ReturnType<typeof resolveForegroundPlan>,gesture:FpsGripMotionV1):FpsHandsLayoutV1 {
  const {camera,family,aimScreenNormalized}=plan;
  return {camera,family,gesture,gripProfile:null,aimScreenNormalized,
    aimPoint3D:{x:(aimScreenNormalized.x-.5)*camera.width/camera.focal*80,
      y:(.53-aimScreenNormalized.y)*camera.height/camera.focal*80,z:80},
    left:transitionHand("left",gesture,family,camera),right:transitionHand("right",gesture,family,camera),
    items:[],bow:null,foreground:null};
}

export function resolveFpsHandsLayoutV1(frame:FpsHandsFrameV1,width:number,height:number):FpsHandsLayoutV1 {
  const gesture=sampleFpsGripV1(frame,width,height),pose=gripFrame(frame,gesture);
  const plan=resolveForegroundPlan(pose,width,height);
  if(gesture?.poses)return emptyGrip(plan,gesture);
  const layout=resolveLayeredHands(pose,plan);
  if(!gesture)return layout;
  const {dropPixels}=gesture,fg=layout.foreground;
  return {...layout,gesture,camera:{...layout.camera,dropPixels},foreground:fg?{...fg,
    transform:{...fg.transform,translateY:fg.transform.translateY+dropPixels},
    anchorPixels:{...fg.anchorPixels,y:fg.anchorPixels.y+dropPixels}}:null};
}

function resolveLayeredHands(frame:FpsHandsFrameV1,plan:ReturnType<typeof resolveForegroundPlan>):FpsHandsLayoutV1 {
  const {width,height,camera,family,active,activeId,effectiveAnchor,visuals,anchor,aimScreenNormalized,foreground}=plan;
  const gripProfile=resolveFpsGripProfileV1(active,frame.appearance);
  const offscreenCannon=active.kind==="weapon"&&active.id==="plasma-caster"&&anchor==="shoulder-cannon";
  const freeHand:FpsGripHandV1={role:"free-open",fallbackPose:"open",contact:"none",socket:"none"};
  const released=frame.held===false&&anchor==="hand-grip";
  const requestFor=(side:"left"|"right")=>released?freeHand:gripProfile?.hands[side];
  const basisFor=(side:"left"|"right"):FpsHandsPortV1["contactBasis"]=>{
    const request=requestFor(side);if(!request||request.contact==="none")return "none";
    const contact=gripProfile?.sourceContacts[request.contact];
    return contact&&visuals.some(visual=>visual.id===contact.visualId)?contact.evidence:"legacy-layout-estimate";
  };
  const depth=frame.aim?.depth!==undefined&&Number.isFinite(frame.aim.depth)?clamp(frame.aim.depth,.5,10000):80;
  const target={x:(aimScreenNormalized.x*width-width*.5)/camera.focal*depth,y:(height*.53-aimScreenNormalized.y*height)/camera.focal*depth,z:depth};
  const attack=Math.sin(clamp(frame.attack)*Math.PI),charge=clamp(frame.charge);
  // Portrait exposes more vertical world area. Lower the resting anatomical
  // anchors in camera metres, instead of magnifying every source image ×2.9.
  const inset=Math.max(0,height-width*.75)*.32;
  const lower=(p:FpsHandsPointV1)=>add(p,{x:0,y:-inset*p.z/camera.focal,z:0});
  const mounted=anchor!==undefined&&anchor!=="hand-grip",isBow=activeId==="yautja-bow"&&frame.held!==false;
  const support=!mounted&&!isBow&&frame.held!==false&&(gripProfile
    ?gripProfile.hands.left.contact==="support"||gripProfile.hands.right.contact==="support"
    :["combistick","polearm","rifle","energy-rifle","spear-gun"].includes(activeId));
  const bladeLeft=anchor==="wrist-blades"&&visuals[0]?.registration.wristSide==="left",rightMotion=anchor==="hand-grip"||anchor==="wrist-blades"&&!bladeLeft?attack:0;
  let lg:FpsHandsPointV1=lower({x:-.27+(bladeLeft?attack*.07:0),y:-.17+(bladeLeft?attack*.10:0),z:.65+(bladeLeft?attack*.18:0)}),rg:FpsHandsPointV1=lower({x:.26-rightMotion*.07,y:-.17+rightMotion*.10,z:.54+rightMotion*.18});
  const forward=norm(sub(target,rg));if(support)lg=add(rg,scale(forward,.18));
  const motion=!released&&visuals[0]&&(activeId==="whip"||activeId==="articulated-arm")
    ?fpsWhipAndSupportPoseV1(visuals[0],frame,camera):null;
  const staged=!motion&&!released&&anchor==="hand-grip"&&gripProfile?heldPlane(visuals[0],gripProfile,camera,attack):null;
  if(staged){lg=staged.left;rg=staged.right;}
  if(motion){
    if(motion.id==="oni-chain-whip-phg")motion.tipRay={x:target.x/target.z,y:target.y/target.z};
    lg=handAnchor(camera,...motion.left.anchor);
    rg=handAnchor(camera,...motion.right.anchor);
  }else if(anchor==="wrist-blades"){
    const side=bladeLeft?-1:1;
    const fist=handAnchor(camera,side*(.33-.115*attack),.21+.13*attack,.68+.17*attack);
    lg=bladeLeft?fist:handAnchor(camera,-.37,.14,.82);
    rg=bladeLeft?handAnchor(camera,.37,.14,.82):fist;
  }else if(anchor==="wrist-gauntlet"||anchor==="wrist-shield"||anchor==="wrist-cannon"){
    const panel=visuals[0].id==="jungle-wrist-gauntlet-open";
    lg=handAnchor(camera,panel?-.09:-.17,panel?.25:.275,.73);
    rg=handAnchor(camera,.37,.14,.82);
  }
  let bow:FpsHandsLayoutV1["bow"]=null;
  if(isBow){lg=lower({x:-.12,y:-.17,z:.78});rg=lower({x:.14,y:-.20,z:.60-charge*.12});}
  const candidateStudy=frame.held!==false&&gripProfile?heldSourceStudies[gripProfile.sourceVisualId]:undefined;
  const supportArt=gripProfile?fpsGripHandArtV1(family,"left",gripProfile.hands.left.role,gripProfile.id):null;
  // Two-hand source studies require their actual independently authored long
  // support arm. Other families/models keep their native, explicitly limited path.
  const study=candidateStudy&&(!candidateStudy.requiresMeasuredSupport||supportArt?.profileIds?.includes(gripProfile!.id)&&supportArt.gripChannel)?candidateStudy:undefined;
  const nativeRestGrip=lower({x:.26,y:-.17,z:.54});
  let studyRestGrip=nativeRestGrip;
  if(study?.depth){
    // An authored extended-arm stance changes physical depth, not the hand's
    // native source shape/size. Its real attack delta is retained in metres.
    const portrait=clamp((height/width-.75)/.8),z=study.depth;
    studyRestGrip={x:(width*(.905+.025*portrait)-width*.5)*z/camera.focal,y:(height*.53-height*(.94+((study.portraitGripY??.94)-.94)*portrait))*z/camera.focal,z};
    rg=add(studyRestGrip,sub(rg,nativeRestGrip));
  }
  const animatedGripPixels=projectFpsHandsPointV1(rg,camera)!,restGripPixels=projectFpsHandsPointV1(studyRestGrip,camera)!;
  const studyMotion={x:animatedGripPixels.x-restGripPixels.x,y:animatedGripPixels.y-restGripPixels.y};
  const sharedOrigin=rg;
  const left=handPort("left",requestFor("left")?.fallbackPose??(isBow||support?"grip":"open"),lg,family,camera,
    requestFor("left"),gripProfile?.id,basisFor("left"),!(study&&gripProfile?.primarySide==="left"),motion?.left.roll);
  const right=handPort("right",requestFor("right")?.fallbackPose??(!visuals.length||frame.held===false&&!mounted?"open":mounted?"open":isBow?"pinch":"grip"),rg,family,camera,
    requestFor("right"),gripProfile?.id,basisFor("right"),!(study&&gripProfile?.primarySide==="right"),motion?.right.roll);
  const items=visuals.filter(v=>frame.held!==false||effectiveAnchor(v)!=="hand-grip").map((v,i)=>{
    if(motion&&motion.id===v.id){
      const plane=fpsWhipAndSupportPlaneV1(motion,v,camera,left,right);
      return {...sourcePlaneItem(v,plane.sourcePoint),whipOrSupport:motion,...(plane.mirrored?{sourceMirrored:true as const}:{})};
    }
    if(staged&&i===0)return {...staged.model,mount:effectiveAnchor(v)};
    const a=effectiveAnchor(v),side=a==="wrist-blades"?(v.registration.wristSide==="left"?left:right):["wrist-cannon","wrist-gauntlet","wrist-shield"].includes(a)?left:right;
    const isWrist=["wrist-blades","wrist-cannon","wrist-gauntlet","wrist-shield"].includes(a);
    const anatomicalScale=isWrist?side.fitScale:1;
    const shoulder=v.registration.shoulderBone==="armBackUpper"?1:-1;
    // The anatomical shoulder is outside the eye's field. Keep the actual
    // source base there; only the forward support/barrel enters the picture.
    let origin=a==="shoulder-cannon"?{x:shoulder*.34,y:-.25,z:.48}:isWrist?side.wrist:sharedOrigin;
    if(a==="companion"||a==="gear-mount"||a==="articulated-arm")origin={x:.43,y:-.26,z:.65};
    if(i>0){const primary=visuals[0].registration.rigPivot,relative=v.registration.rigPivot;origin=add(origin,{x:(relative.x-primary.x)/400*anatomicalScale,y:-(relative.y-primary.y)/400*anatomicalScale,z:0});}
    if(isWrist)return wristPlane(v,side,origin,camera);
    const direction=norm(sub(target,origin));
    const length=a==="shoulder-cannon"?.42:activeId==="smart-disc"?.23:support?.75:.53;
    const fit=active.kind==="gear"?gearFits[active.id]*right.fitScale:length*clamp(v.registration.longSideRigPx/130,.6,1.7);
    const surface=a==="hand-grip"&&!v.muzzle&&!support&&!isBow;
    const raised=surface&&active.kind==="weapon"&&!["smart-disc","shuriken"].includes(active.id);
    const native={...item(v,origin,direction,fit,a==="shoulder-cannon",target,0,surface,raised),mount:a,
      ...(a==="shoulder-cannon"?{requiresNewPovArt:true as const}:{})};
    const mapped=a==="shoulder-cannon"?rigidCannonSource(native,camera,aimScreenNormalized):native;
    if(offscreenCannon&&a==="shoulder-cannon"){
      // The supplied FPS reference shows a wrist command gesture, not a tube in
      // front of the face. Keep source/aim diagnostics without drawing that body.
      const hidden={...mapped};delete hidden.requiresNewPovArt;
      return {...hidden,presentation:"offscreen-native-mount" as const,offscreenByReference:true as const,sourceStudyDrawable:false};
    }
    return mapped;
  });
  if(items[0]?.sourceVisualId==="jungle-wrist-gauntlet-open"&&right.art?.interactionTip){
    // The second illuminated key in the open master. Rotate the entire right
    // arm before solving from the measured claw tip, without resizing fingers.
    const targetKey=items[0].sourcePoint(380,762),angle=.665;
    const offset=quadPoint(artQuad({x:0,y:0,z:0},right.art,.52,angle),...right.art.interactionTip);
    Object.assign(right,handPort("right","pinch",sub(targetKey,offset),family,camera,
      requestFor("right"),gripProfile?.id,"none",false,angle));
  }
  if(isBow&&items[0]){
    const v=items[0].visual,b=v.bounds,p=v.pivot;
    const drawn=poseFpsBowV1(v,camera,charge,clamp(frame.attack));
    if(drawn){
      const {bow:pose,...mount}=drawn;
      items[0]={...items[0],...mount,muzzle:pose.arrowTip};
      Object.assign(left,handPort("left","grip",mount.origin,family,camera,requestFor("left"),gripProfile?.id,basisFor("left"),true,-.09));
      Object.assign(right,handPort("right","pinch",pose.stringHand,family,camera,requestFor("right"),gripProfile?.id,basisFor("right"),true,.035));
      bow=pose;
    }else{
    // A held oblique bow plane; source branch proportions remain intact.
    const sourcePoint=(x:number,y:number)=>add(lg,add(scale({x:-.24,y:-.02,z:.12},(x-p.x)/b.width),scale({x:.07,y:-.63,z:-.12},(y-p.y)/b.height)));
    items[0]={...items[0],origin:lg,sourcePoint,quad:[sourcePoint(b.x,b.y),sourcePoint(b.x+b.width,b.y),sourcePoint(b.x+b.width,b.y+b.height),sourcePoint(b.x,b.y+b.height)]};
    if(v.id==="legacy-bow"){
      const top=sourcePoint(192.5,159),bottom=sourcePoint(192.5,299),rest=sourcePoint(192.5,231),nock=add(rest,scale(norm(sub(rest,target)),.025+charge*.19));
      const nockHand=handPort("right","pinch",nock,family,camera,requestFor("right"),gripProfile?.id,basisFor("right"));Object.assign(right,nockHand);
      bow={tips:[top,bottom],nock,arrowTip:add(nock,scale(norm(sub(target,nock)),.70))};
    }
    }
  }
  // Primary/support contacts belong to a specific source view. Translate every
  // part together to the inspected handle; never glue fingers to a guessed
  // percentage of a rifle or attach its second grip to the barrel by family.
  const primary=gripProfile?.sourceContacts.primary,primarySide=gripProfile?.primarySide;
  if(frame.held!==false&&primary&&primarySide&&!bow?.style){
    const model=items.find(item=>item.sourceVisualId===primary.visualId);
    if(model){
      const desired=primarySide==="left"?left.grip:right.grip,offset=sub(desired,model.sourcePoint(primary.x,primary.y));
      if(Math.hypot(offset.x,offset.y,offset.z)>1e-10){
        items.splice(0,items.length,...items.map(item=>translatedItem(item,offset)));
        if(bow&&!bow.style){bow={...bow,tips:bow.tips?[add(bow.tips[0],offset),add(bow.tips[1],offset)]:null,
          nock:add(bow.nock,offset),arrowTip:add(bow.arrowTip,offset)};
          Object.assign(right,handPort("right","pinch",bow.nock,family,camera,requestFor("right"),gripProfile?.id,basisFor("right")));}
      }
    }
  }
  const secondary=gripProfile?.sourceContacts.support;
  // First review slice only. Other identities retain their own source path;
  // no family-wide substitution or unreviewed mirror is enabled here.
  if(frame.held!==false&&primary&&primarySide&&!bow?.style&&study){
    const at=items.findIndex(item=>item.sourceVisualId===primary.visualId);
    if(at>=0){const rigid=rigidHeldSource(items[at],primarySide==="left"?left:right,primary,camera,study.mirrored);
      if(rigid){
        const primaryHand=primarySide==="left"?left:right,margin=8*Math.min(width/390,height/520);
        const outside=(hand:FpsHandsPortV1)=>{const points=(hand.cutBoundary??hand.exit)?.map(p=>projectFpsHandsPointV1(p,camera));
          return !!points&&["bottom","left","right"].some(edge=>points.every(p=>p&&(edge==="bottom"?p.y>height+margin:edge==="left"?p.x< -margin:p.x>width+margin)));};
        const visible=(hand:FpsHandsPortV1)=>{const p=projectFpsHandsPointV1(hand.grip,camera);return !!p&&p.x>margin&&p.x<width-margin&&p.y>margin&&p.y<height-margin;};
        const supportFor=(model:FpsHandsItemV1,reference:FpsHandsPortV1)=>{
          if(!secondary)return null;
          const side=requestFor("left")?.contact==="support"?"left":requestFor("right")?.contact==="support"?"right":null;
          if(!side)return null;
          const port=handPort(side,requestFor(side)?.fallbackPose??"grip",model.sourcePoint(secondary.x,secondary.y),family,camera,requestFor(side),gripProfile!.id,basisFor(side),false);
          return fitMeasuredSupportHand(port,model,secondary,camera,gripProfile!.id,reference)??alignSupportHand(port,model,secondary,camera);
        };
        // Minimise a bounded screen-space framing change while preserving the
        // real frame's scale/depth. Never redirect a shot or certify a new POV.
        const authored=coupledHeldSource(rigid,primaryHand,camera,aimScreenNormalized,study,studyMotion);
        const authoredPalm=projectFpsHandsPointV1(authored?.hand.grip??primaryHand.grip,camera)!;
        const candidates=framingCandidates(width,height,authoredPalm,margin);
        let selected:ReturnType<typeof coupledHeldSource>=null,selectedSupport:FpsHandsPortV1|null=null,chosen={x:0,y:0};
        for(const adjustment of candidates){
          const candidate=coupledHeldSource(rigid,primaryHand,camera,aimScreenNormalized,study,studyMotion,adjustment);
          if(!candidate)continue;
          const supportHand=supportFor(candidate.item,candidate.hand);
          if(!selected){selected=candidate;selectedSupport=supportHand;}
          const p=projectFpsHandsPointV1(candidate.hand.grip,camera);
          if(candidate.item.coupledPose?.targetBeyondMuzzle&&outside(candidate.hand)&&visible(candidate.hand)&&p&&p.x>width*.60&&
            (!supportHand||outside(supportHand)&&visible(supportHand))){selected=candidate;selectedSupport=supportHand;chosen=adjustment;break;}
        }
        if(selected){const selectedPalm=projectFpsHandsPointV1(selected.hand.grip,camera);
          const ok=selected.item.coupledPose!.targetBeyondMuzzle&&outside(selected.hand)&&visible(selected.hand)&&selectedPalm&&selectedPalm.x>width*.60&&(!selectedSupport||outside(selectedSupport)&&visible(selectedSupport));
          selected.item.coupledPose={...selected.item.coupledPose!,armExitOutside:outside(selected.hand),
            ...(selectedSupport?{supportArmExitOutside:outside(selectedSupport)}:{}),
            framingStatus:ok?chosen.x||chosen.y?"viewport-adjusted":"authored":"unresolved",framingAdjustmentPixels:chosen};
          items[at]=selected.item;Object.assign(primaryHand,selected.hand);
        }else items[at]=rigid;
      }}
  }
  if(frame.held!==false&&!isBow&&secondary){
    const model=items.find(item=>item.sourceVisualId===secondary.visualId);
    const side=requestFor("left")?.contact==="support"?"left":requestFor("right")?.contact==="support"?"right":null;
    if(model&&side){const hand=side==="left"?left:right,grip=model.sourcePoint(secondary.x,secondary.y);
      const supportHand=handPort(side,requestFor(side)?.fallbackPose??"grip",grip,family,camera,requestFor(side),gripProfile?.id,basisFor(side),model.presentation!=="rigid-native-source-study");
      Object.assign(hand,model.presentation==="rigid-native-source-study"
        ?fitMeasuredSupportHand(supportHand,model,secondary,camera,gripProfile!.id,primarySide==="left"?left:right)??alignSupportHand(supportHand,model,secondary,camera):supportHand);}
  }
  return {camera,family,left,right,gripProfile,items:foreground?items.map(model=>({...model,coveredByForeground:true as const})):items,bow,aimScreenNormalized,aimPoint3D:target,foreground};
}
export function fpsHandsAssetPathsV1(frame:FpsHandsFrameV1):readonly string[] {
  const family=familyFor(frame.appearance),paths=new Set(fpsHandArtPathsV1(family));
  for(const path of fpsGripHandArtPathsV1(family))paths.add(path);
  const active=activeFor(frame),resolved=resolveFpsArsenalItemV1(active,frame.appearance);
  for(const path of fpsReferenceViewmodelPathsV1(family,resolved))paths.add(path);
  if(!(active.kind==="weapon"&&active.id==="plasma-caster"&&resolved?.visuals[0]?.registration.anchor==="shoulder-cannon"))
    for(const path of fpsArsenalAssetPathsV1(active,frame.appearance,{allStates:true}))paths.add(path);
  if(active.id==="yautja-bow")paths.add(registered+"arrow.webp");
  return [...paths];
}
function polygon(ctx:CanvasRenderingContext2D,points:readonly {x:number;y:number}[],fill:string){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
/** Overlap the antialiased internal seams of opaque perspective tiles. Keep the
 * source transform exact and leave cutouts and translucent draws untouched. */
function seamPoint(p:{x:number;y:number},q:{x:number;y:number},r:{x:number;y:number}){
  const u=Math.hypot(p.x-q.x,p.y-q.y)||1,v=Math.hypot(p.x-r.x,p.y-r.y)||1;
  const ux=(p.x-q.x)/u,uy=(p.y-q.y)/u,vx=(p.x-r.x)/v,vy=(p.y-r.y)/v;
  const inset=Math.min(1,.55/Math.abs(ux*vy-uy*vx));
  return {x:p.x+(ux+vx)*inset,y:p.y+(uy+vy)*inset};
}
function textureTriangle(ctx:CanvasRenderingContext2D,image:HTMLImageElement,crop:readonly[number,number,number,number],q:FpsHandsQuadV1,camera:Camera,uv:readonly[FpsHandUvV1,FpsHandUvV1,FpsHandUvV1],overlap:boolean){
  const [u,v,w]=uv,a=projectFpsHandsPointV1(quadPoint(q,...u),camera),b=projectFpsHandsPointV1(quadPoint(q,...v),camera),c=projectFpsHandsPointV1(quadPoint(q,...w),camera);if(!a||!b||!c)return;
  const dx1=v[0]-u[0],dy1=v[1]-u[1],dx2=w[0]-u[0],dy2=w[1]-u[1],det=dx1*dy2-dx2*dy1;if(Math.abs(det)<1e-10)return;
  const aa=((b.x-a.x)*dy2-(c.x-a.x)*dy1)/det,cc=((c.x-a.x)*dx1-(b.x-a.x)*dx2)/det,bb=((b.y-a.y)*dy2-(c.y-a.y)*dy1)/det,dd=((c.y-a.y)*dx1-(b.y-a.y)*dx2)/det;
  const p=overlap?seamPoint(a,b,c):a,r=overlap?seamPoint(b,c,a):b,s=overlap?seamPoint(c,a,b):c;
  ctx.save();ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(r.x,r.y);ctx.lineTo(s.x,s.y);ctx.closePath();ctx.clip();ctx.transform(aa,bb,cc,dd,a.x-aa*u[0]-cc*u[1],a.y-bb*u[0]-dd*u[1]);ctx.drawImage(image,...crop,0,0,1,1);ctx.restore();
}
function texture(ctx:CanvasRenderingContext2D,image:HTMLImageElement,crop:readonly[number,number,number,number],quad:FpsHandsQuadV1,camera:Camera,cut?:readonly[number,number,number,number]){
  // Constant-depth images (especially the arm atlas) need no diagonal split.
  if(!cut&&quad.every(p=>p.z===quad[0].z)){
    const a=projectFpsHandsPointV1(quad[0],camera),b=projectFpsHandsPointV1(quad[1],camera),d=projectFpsHandsPointV1(quad[3],camera);
    if(!a||!b||!d)return;
    ctx.save();ctx.transform(b.x-a.x,b.y-a.y,d.x-a.x,d.y-a.y,a.x,a.y);
    ctx.drawImage(image,...crop,0,0,1,1);ctx.restore();return;
  }
  const du=Math.abs(quad[0].z-quad[1].z),dv=Math.abs(quad[0].z-quad[3].z);
  const steps=(depth:number)=>Math.ceil(clamp(depth/.04,1,Math.min(du,dv)>.04?5:12));
  const un=steps(du),vn=steps(dv),overlap=!cut&&ctx.globalAlpha===1;
  const us=Array.from({length:un+1},(_,i)=>i/un),vs=Array.from({length:vn+1},(_,i)=>i/vn);if(cut){us.push(cut[0],cut[0]+cut[2]);vs.push(cut[1],cut[1]+cut[3]);}
  const xs=[...new Set(us)].sort((a,b)=>a-b),ys=[...new Set(vs)].sort((a,b)=>a-b);
  for(let y=0;y<ys.length-1;y++)for(let x=0;x<xs.length-1;x++){const u=xs[x],v=ys[y],r=xs[x+1],b=ys[y+1];if(cut&&(u+r)/2>cut[0]&&(u+r)/2<cut[0]+cut[2]&&(v+b)/2>cut[1]&&(v+b)/2<cut[1]+cut[3])continue;textureTriangle(ctx,image,crop,quad,camera,[[u,v],[r,v],[r,b]],overlap);textureTriangle(ctx,image,crop,quad,camera,[[u,v],[r,b],[u,b]],overlap);}
}
function validImage(image:HTMLImageElement|null,width?:number,height?:number):image is HTMLImageElement{return !!image&&image.complete&&image.naturalWidth>0&&(width===undefined||image.naturalWidth===width)&&(height===undefined||image.naturalHeight===height);}
function drawArt(ctx:CanvasRenderingContext2D,port:FpsHandsPortV1,camera:Camera,imageFor:(src:string)=>HTMLImageElement|null,front=false,light="none",fingers?:FpsFingerPoseV1){
  const art=port.art,image=art?imageFor(art.src):null;if(!art||!port.quad||!validImage(image,art.width,art.height))return false;
  // The transverse shaft sits behind the full closed knuckles. Showing only
  // the old finger islands leaves a stripe through the back of each hand.
  const fullFront=port.contactBasis==="inspected-handle"&&
    (port.requestedRole==="shaft-forward"||port.requestedRole==="shaft-rear"||port.requestedRole==="disc-rim"||port.requestedRole==="shuriken-hub");
  if((fullFront&&!front)||(!fullFront&&front&&!art.foregroundPolygons?.length))return true;
  ctx.save();
  if(light!=="none")ctx.filter=light;
  if(fingers&&art.pose==="open"&&!front){
    const [x,y,w,h]=art.crop;
    const a=projectFpsHandsPointV1(port.quad[0],camera),b=projectFpsHandsPointV1(port.quad[1],camera),d=projectFpsHandsPointV1(port.quad[3],camera);
    if(a&&b&&d){
      const ux=(b.x-a.x)/w,uy=(b.y-a.y)/w,vx=(d.x-a.x)/h,vy=(d.y-a.y)/h;
      ctx.save();ctx.transform(ux,uy,vx,vy,a.x-x*ux-y*vx,a.y-x*uy-y*vy);
      const drawn=paintFpsFingersV1(ctx,art,image,fingers,camera.focal/Math.hypot(ux,uy));
      ctx.restore();
      if(drawn){ctx.restore();return true;}
    }
  }
  if(front&&!fullFront){ctx.beginPath();for(const poly of art.foregroundPolygons!){const points=poly.map(uv=>projectFpsHandsPointV1(quadPoint(port.quad!,...uv),camera));if(points.some(p=>!p))continue;points.forEach((p,i)=>i?ctx.lineTo(p!.x,p!.y):ctx.moveTo(p!.x,p!.y));ctx.closePath();}ctx.clip();}
  if((fullFront||port.requestedRole==="wrist-braced-fist")&&art.crop[1]>0){
    // Exclude the atlas row above the sprite from bilinear sampling.
    const [x,y,w,h]=art.crop,quad=port.quad;
    texture(ctx,image,[x,y+2,w,h-2],[quadPoint(quad,0,2/h),quadPoint(quad,1,2/h),quad[2],quad[3]],camera);
    ctx.restore();return true;
  }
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
// These housing layers include pixels from the extended tips beyond the end
// of the casing. Exclusive right edges in the inspected master coordinates.
const stowedHousingEnd:Readonly<Record<string,number>>={
  "city-wrist-blades":898,"wolf-wrist-blades-avpr":1154,"dek-training-wrist-blades":1030,
  "scar-wrist-blades-avp":679,"chopper-right-gauntlet-avp":948,
};
function drawNativeItem(ctx:CanvasRenderingContext2D,model:FpsHandsItemV1,frame:FpsHandsFrameV1,camera:Camera,imageFor:(src:string)=>HTMLImageElement|null){
  const visual=model.visual,kit=modularWeaponKit(visual.id);
  if(model.whipOrSupport?.unfurl!==undefined&&paintFpsWhipV1(ctx,model,camera,imageFor,texture,projectFpsHandsPointV1))return;
  const deployment=model.mount!=="wrist-blades"?1:frame.activeItem?.state==="folded"?0:frame.bladeExtension??1;
  // A complete unsegmented extended illustration cannot become a retracted
  // housing by stretching/cropping it. Use its actual folded view, or omit it.
  if(!kit&&deployment<.5&&visual.state!=="folded")return;
  if(kit){
    const motion=model.whipOrSupport;
    const solved=solveModularWeapon(kit,{deployment:motion?.deployment??deployment,
      attack:motion?.chain?.amplitude??Math.sin(clamp(frame.attack)*Math.PI),recoil:Math.sin(clamp(frame.attack)*Math.PI),
      phase:motion?.chain?.phase??frame.seconds,projectileVisible:activeFor(frame).id==="yautja-bow"?clamp(frame.charge)>0:true})
      // Some side illustrations leave a detached sliver above the knuckles at
      // zero travel. Omit only the fully stowed sliders, retaining fixed parts.
      .filter(({part})=>deployment>0||part.role!=="blade"||part.joint.type!=="slide")
      .map(p=>({...p,image:imageFor(p.part.src)}));
    if(solved.some(p=>!validImage(p.image))){
      const master=imageFor(visual.src),b=visual.bounds;
      if(validImage(master)&&(deployment>=.5||visual.state==="folded"))texture(ctx,master,[b.x,b.y,b.width,b.height],model.quad,camera);
      return;
    }
    if(motion?.base){
      const joint=fpsSupportHingeV1(model,solved);
      if(joint){
        const plate=solved[joint.parentIndex].image;
        if(validImage(plate))texture(ctx,plate,joint.crop,joint.quad,camera);
      }
    }
    const bend=motion?fpsChainDepthV1(motion,solved,model.sourcePoint):null;
    for(const {part,matrix,image} of solved){
    if(!validImage(image))continue;
    const end=deployment===0&&part.id==="housing"?stowedHousingEnd[visual.id]:undefined;
    const w=end===undefined?part.sourceRect.width:end-part.sourceRect.x,h=part.sourceRect.height;
    const point=(x:number,y:number)=>{
      const p=model.sourcePoint(matrix.a*x+matrix.c*y+matrix.e,matrix.b*x+matrix.d*y+matrix.f);
      return bend?bend(part,p):p;
    };
    texture(ctx,image,[0,0,w,h],[point(0,0),point(w,0),point(w,h),point(0,h)],camera);
  }}else{const image=imageFor(visual.src),b=visual.bounds;if(validImage(image))texture(ctx,image,[b.x,b.y,b.width,b.height],model.quad,camera,visual.id==="legacy-bow"?[6/58,12/154,6/58,131/154]:undefined);}
}
function drawItem(ctx:CanvasRenderingContext2D,model:FpsHandsItemV1,frame:FpsHandsFrameV1,camera:Camera,imageFor:(src:string)=>HTMLImageElement|null){
  if(model.sourceStudyDrawable===false)return;
  ctx.save();
  try{
    if(model.visual.width===256&&model.visual.height===384)ctx.imageSmoothingQuality="high";
    if(model.sourceClip){const points=model.sourceClip.map(p=>projectFpsHandsPointV1(model.sourcePoint(p.x,p.y),camera));
      if(points.some(point=>!point))return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p!.x,p!.y):ctx.moveTo(p!.x,p!.y));ctx.closePath();ctx.clip();}
    drawNativeItem(ctx,model,frame,camera,imageFor);
  }finally{ctx.restore();}
}
export interface FpsHandsPaintReceiptV1 { readonly foregroundDrawn:boolean; readonly foregroundId:string|null; readonly foregroundSrc:string|null }
export function drawFpsHandsV1(target:CanvasRenderingContext2D,current:FpsHandsFrameV1,imageFor:(src:string)=>HTMLImageElement|null):FpsHandsPaintReceiptV1 {
  const motion=sampleFpsGripV1(current,target.canvas.width,target.canvas.height);
  const frame=gripFrame(current,motion),drop=motion?.dropPixels??0;
  const layer=beginFpsHandSurfaceV1(target,frame.surface),ctx=layer?.ctx??target;
  const plan=resolveForegroundPlan(frame,ctx.canvas.width,ctx.canvas.height),c=plan.camera;
  const deposited=drop?{...c,dropPixels:drop}:c;
  const projectArm=(arm:Pick<FpsHandsPortV1,"grip"|"wrist">)=>({
    grip:projectFpsHandsPointV1(arm.grip,deposited),wrist:projectFpsHandsPointV1(arm.wrist,deposited),
  });
  ctx.save();ctx.setTransform(1,0,0,1,0,drop);ctx.globalAlpha=frame.cloaked?.35:1;ctx.globalCompositeOperation="source-over";
  const light=fpsHandLightFilterV1(frame.illumination);
  if(motion?.poses){
    const {left,right}=emptyGrip(plan,motion),atlas=imageFor(left.art!.src);
    if(validImage(atlas,left.art!.width,left.art!.height)){
      const painted={left,right};
      for(const hand of motion.lead==="left"?[right,left]:[left,right]){
        const closing=hand.closingGrip;
        if(closing&&drawArt(ctx,closing,c,imageFor,false,light))painted[hand.side]=closing;
        else drawArt(ctx,hand,c,()=>atlas,false,light,motion.fingers[hand.side]);
      }
      ctx.restore();
      if(layer)finishFpsHandSurfaceV1(target,layer,projectArm(painted.left),projectArm(painted.right),frame.seconds);
      return {foregroundDrawn:false,foregroundId:null,foregroundSrc:null};
    }
    // If the atlas is unavailable, the selected native pose remains usable.
  }
  const foreground=plan.foreground,foregroundImage=foreground?imageFor(foreground.src):null;
  if(foreground&&foreground.framingStatus==="ready"&&validImage(foregroundImage,foreground.width,foreground.height)){
    const t=foreground.transform,cos=Math.cos(t.rotationRadians),sin=Math.sin(t.rotationRadians);
    ctx.transform(t.scale*cos,t.scale*sin,-t.scale*sin,t.scale*cos,t.translateX,t.translateY);
    if(light!=="none")ctx.filter=light;
    ctx.drawImage(foregroundImage,...foreground.crop,...foreground.crop);
    paintFpsWeaponFinishV1(ctx,foreground,foregroundImage,frame);
    ctx.restore();
    if(layer)finishFpsHandSurfaceV1(target,layer,projectArm(foreground.hands.left),projectArm(foreground.hands.right),frame.seconds);
    return {foregroundDrawn:true,foregroundId:foreground.id,foregroundSrc:foreground.src};
  }
  const layout=resolveLayeredHands(frame,plan);
  const pointing=layout.right.requestedRole==="wrist-control"&&layout.right.interactionTip!==null;
  const baseHands=pointing?[layout.left]:[layout.left,layout.right];
  const free=(hand:FpsHandsPortV1)=>hand.requestedRole==="free-open"||hand.requestedRole==="mounted-relaxed";
  for(const hand of baseHands){
    const other=hand.side==="right"?layout.left:layout.right;
    const guard=free(hand)&&!frame.surface?.reducedMotion?fpsFingerGuardV1(other.requestedRole,frame.attack,frame.charge):undefined;
    if(!drawArt(ctx,hand,c,imageFor,false,light,guard))fallbackHand(ctx,hand,c);
  }
  for(const model of layout.items.filter(m=>m.mount==="hand-grip")){
    if(layout.bow?.style&&paintFpsBowV1(ctx,model,layout.bow,c,imageFor,texture,registered+"arrow.webp"))continue;
    drawItem(ctx,model,frame,c,imageFor);
  }
  if(layout.bow&&!layout.bow.style){const b=layout.bow,points=b.tips?[b.tips[0],b.nock,b.tips[1]].map(p=>projectFpsHandsPointV1(p,c)):[];if(points.length&&points.every(Boolean)){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p!.x,p!.y):ctx.moveTo(p!.x,p!.y));ctx.strokeStyle="#d1c9a7";ctx.lineWidth=1.5;ctx.stroke();}const arrow=clamp(frame.charge)>0?imageFor(registered+"arrow.webp"):null;if(validImage(arrow)){const across={x:0,y:.005,z:0};texture(ctx,arrow,[121,219,125,20],[add(b.nock,across),add(b.arrowTip,across),sub(b.arrowTip,across),sub(b.nock,across)],c);}}
  for(const hand of baseHands)if(!free(hand)&&!drawArt(ctx,hand,c,imageFor,true,light))fallbackHand(ctx,hand,c,true);
  // Dorsal and shoulder hardware lies above skin, never under a second palm.
  for(const model of layout.items.filter(m=>m.mount!=="hand-grip"))drawItem(ctx,model,frame,c,imageFor);
  if(pointing&&!drawArt(ctx,layout.right,c,imageFor,false,light))fallbackHand(ctx,layout.right,c);
  ctx.restore();
  if(layer)finishFpsHandSurfaceV1(target,layer,projectArm(layout.left),projectArm(layout.right),frame.seconds);
  return {foregroundDrawn:false,foregroundId:foreground?.id??null,foregroundSrc:foreground?.src??null};
}
