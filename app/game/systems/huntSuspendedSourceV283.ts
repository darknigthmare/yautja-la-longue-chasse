import {
  huntCorpseSourceRegistrationV282, resolveHuntCorpseSourceMaskV282, clipHuntCorpseSourceHeadV282,
  type HuntCorpseSourcePointV282, type HuntCorpseSourceRegistrationV282, type HuntCorpseSourcePlacementV282,
} from './huntCorpseSourceMasksV282.ts';
import {
  huntCorpseSourceFragmentsV283, clipHuntCorpseSourceFragmentsV283,
  clipHuntCorpseSourcePartsV283, drawHuntCorpseSourceFragmentV283,
} from './huntCorpseSourceFragmentsV283.ts';
import type { SuspendedCorpseV270, RitualOccluderV277 } from './huntRitualPresentationV270.ts';
import { huntCorpseSourceFallbackV283, drawHuntCorpseSourceFallbackV283 } from './huntCorpseSourceFallbackV283.ts';

type Point = HuntCorpseSourcePointV282;
export interface SuspendedSourceMatrixV283 { a:number; b:number; c:number; d:number; e:number; f:number }

/** Ankle registrations in the five exact death cells inspected in V283.
 * These orient the existing curled/kneeling pixels. They neither straighten
 * a dead character into an idle pose nor supply anatomy hidden by the image. */
const anklePoints:Readonly<Record<string,Point>> = {
  'colonial-marine':{x:55,y:170},
  'weyland-synth':{x:64,y:169},
  'xeno-drone':{x:62,y:163},
  'bad-blood-duelist':{x:69,y:168},
  'hell-hound-stalker':{x:63,y:119},
};
/** Visible torso/armour pixels, outside the registered removable head and
 * near-side members. The rear palm braces here instead of on a generic body. */
const bracePoints:Readonly<Record<string,Point>> = {
  'colonial-marine':{x:141,y:155},
  'weyland-synth':{x:101,y:112},
  'xeno-drone':{x:129,y:139},
  'bad-blood-duelist':{x:121,y:143},
  'hell-hound-stalker':{x:106,y:105},
};
/** Separate visible torso pixels keep the knife clear of the bracing palm. */
const torsoCutPoints:Readonly<Record<string,Point>> = {
  'colonial-marine':{x:133,y:143},
  'weyland-synth':{x:111,y:105},
  'xeno-drone':{x:141,y:141},
  'bad-blood-duelist':{x:131,y:139},
  'hell-hound-stalker':{x:117,y:97},
};
const clamp=(value:number,maximum:number)=>Math.max(-maximum,Math.min(maximum,value));
const apply=(matrix:SuspendedSourceMatrixV283,point:Point):Point=>({
  x:matrix.a*point.x+matrix.c*point.y+matrix.e,
  y:matrix.b*point.x+matrix.d*point.y+matrix.f,
});
const rotatePoint=(point:Point,joint:Point,angle:number):Point=>({
  x:joint.x+(point.x-joint.x)*Math.cos(angle)-(point.y-joint.y)*Math.sin(angle),
  y:joint.y+(point.x-joint.x)*Math.sin(angle)+(point.y-joint.y)*Math.cos(angle),
});

export interface HuntSuspendedSourceFrameV283 {
  speciesId:string;
  registration:HuntCorpseSourceRegistrationV282;
  sourceRect:{x:number;y:number;width:number;height:number};
  /** Exactly the same uniform scale as the registered ground corpse. */
  sourceScale:number;
  sourceAnkles:Point;
  /** Complete source-to-world angle, also used when a held piece separates. */
  bodyAngle:number;
  /** Source cell to drawBody's existing local ankle frame. */
  localMatrix:SuspendedSourceMatrixV283;
  worldMatrix:SuspendedSourceMatrixV283;
  headCutPoint:Point;
  bracePoint:Point;
  torsoCutPoint:Point;
  bounds:RitualOccluderV277;
  fragments:readonly {id:string;joint:Point;angle:number}[];
}
export interface HuntSuspendedSourceInputV283 {
  speciesId:string;
  width:number;height:number;
  pose:Pick<SuspendedCorpseV270,'ankles'|'rotation'|'limbSway'>;
}

/** Pure, nominal registration: simulation sockets do not depend on image IO.
 * The body retains the native corpse scale during hoist, hang and extraction;
 * only the ankle placement and orientation follow the existing cable pose. */
export function resolveHuntSuspendedSourceV283(input:HuntSuspendedSourceInputV283):HuntSuspendedSourceFrameV283|null {
  const registration=huntCorpseSourceRegistrationV282(input.speciesId);
  if(!registration||!Object.hasOwn(anklePoints,input.speciesId)||!input.pose?.ankles
    ||![input.pose.ankles.x,input.pose.ankles.y,input.pose.rotation].every(Number.isFinite))return null;
  const native=resolveHuntCorpseSourceMaskV282({speciesId:input.speciesId,corpse:{x:0,y:0},
    width:input.width,height:input.height,imageSrc:registration.imageSrc,
    imageWidth:registration.imageWidth,imageHeight:registration.imageHeight});
  if(!native)return null;
  const sourceAnkles={...anklePoints[input.speciesId]},sourceScale=native.scale;
  const axis={x:registration.headCutPoint.x-sourceAnkles.x,y:registration.headCutPoint.y-sourceAnkles.y};
  if(Math.hypot(axis.x,axis.y)<1)return null;
  const localAngle=Math.PI/2-Math.atan2(axis.y,axis.x),bodyAngle=localAngle+input.pose.rotation;
  const matrix=(angle:number,anchor:Point):SuspendedSourceMatrixV283=>{
    const a=Math.cos(angle)*sourceScale,b=Math.sin(angle)*sourceScale,c=-b,d=a;
    return {a,b,c,d,e:anchor.x-a*sourceAnkles.x-c*sourceAnkles.y,
      f:anchor.y-b*sourceAnkles.x-d*sourceAnkles.y};
  };
  const localMatrix=matrix(localAngle,{x:0,y:0}),worldMatrix=matrix(bodyAngle,input.pose.ankles);
  const sway=Number.isFinite(input.pose.limbSway)?input.pose.limbSway:0;
  const fragments=huntCorpseSourceFragmentsV283(input.speciesId).map(fragment=>({
    id:fragment.id,joint:{...fragment.joint},angle:clamp(sway*3.2,fragment.maxAngle),
  }));
  const {left,top,width,height}=registration.alphaBounds;
  const points=[{x:left,y:top},{x:left+width,y:top},{x:left,y:top+height},{x:left+width,y:top+height}]
    .map(point=>apply(worldMatrix,point));
  for(const fragment of huntCorpseSourceFragmentsV283(input.speciesId)){
    const angle=fragments.find(value=>value.id===fragment.id)!.angle;
    points.push(...fragment.polygon.map(([x,y])=>apply(worldMatrix,rotatePoint({x,y},fragment.joint,angle))));
  }
  const x=Math.min(...points.map(point=>point.x))-2,y=Math.min(...points.map(point=>point.y))-2;
  return {speciesId:input.speciesId,registration,sourceRect:native.sourceRect,sourceScale,sourceAnkles,
    bodyAngle,localMatrix,worldMatrix,headCutPoint:apply(worldMatrix,registration.headCutPoint),
    bracePoint:apply(worldMatrix,bracePoints[input.speciesId]),
    torsoCutPoint:apply(worldMatrix,torsoCutPoints[input.speciesId]),
    bounds:{x,y,width:Math.max(...points.map(point=>point.x))+2-x,height:Math.max(...points.map(point=>point.y))+2-y},
    fragments};
}

/** Ground and suspended flaying use the same measured torso surface. This
 * socket is presentation metadata; it never grants anatomical admission. */
export function huntCorpseSourceTorsoSocketV283(input:HuntCorpseSourcePlacementV282):Point|null {
  const source=huntCorpseSourceRegistrationV282(input.speciesId);
  if(!source||!Object.hasOwn(torsoCutPoints,input.speciesId))return null;
  const mask=resolveHuntCorpseSourceMaskV282({...input,imageSrc:source.imageSrc,
    imageWidth:source.imageWidth,imageHeight:source.imageHeight});
  if(!mask)return null;
  const point=torsoCutPoints[input.speciesId];
  return {x:mask.origin.x+point.x*mask.scale,y:mask.origin.y+point.y*mask.scale};
}

/** The optional member id carries a source socket through its real hinge.
 * Unknown ids keep the unarticulated source frame rather than inventing a rig. */
export function projectHuntSuspendedSourcePointV283(frame:HuntSuspendedSourceFrameV283,
  point:Point,fragmentId?:string):Point {
  const fragment=frame.fragments.find(value=>value.id===fragmentId);
  return apply(frame.worldMatrix,fragment?rotatePoint(point,fragment.joint,fragment.angle):point);
}
export function huntSuspendedSourceFragmentAngleV283(frame:HuntSuspendedSourceFrameV283,fragmentId?:string):number {
  return frame.bodyAngle+(frame.fragments.find(value=>value.id===fragmentId)?.angle??0);
}

export interface HuntSuspendedSourceDrawOptionsV283 {
  imageSrc:string;imageWidth:number;imageHeight:number;
  skullRemoved?:boolean;removedPartIds?:readonly string[];
}
/** Called inside drawSuspendedCorpseV270.drawBody, after that renderer has
 * applied the ankle translation and pendulum rotation. Original pixels are
 * painted once; moving members replace their old regions before rotating.
 * Removed parent/child parts remain missing inside articulated fragments. */
export function drawHuntSuspendedSourceBodyV283(context:CanvasRenderingContext2D,image:CanvasImageSource,
  frame:HuntSuspendedSourceFrameV283,options:HuntSuspendedSourceDrawOptionsV283):boolean {
  if(!image)return false;
  const source=frame.registration;
  // This nominal placement has identity source coordinates (origin 0, scale 1).
  const input={speciesId:frame.speciesId,corpse:source.pivot,width:source.alphaBounds.width,
    height:source.alphaBounds.height,imageSrc:options.imageSrc,imageWidth:options.imageWidth,imageHeight:options.imageHeight};
  if(!resolveHuntCorpseSourceMaskV282(input))return false;
  const removedPartIds=options.removedPartIds??[],moving=frame.fragments.filter(fragment=>Math.abs(fragment.angle)>1e-8);
  context.save();
  try{
    const m=frame.localMatrix;context.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    context.save();
    try{
      if(options.skullRemoved)clipHuntCorpseSourceHeadV282(context,input);
      clipHuntCorpseSourcePartsV283(context,input,removedPartIds);
      clipHuntCorpseSourceFragmentsV283(context,input,moving.map(fragment=>fragment.id));
      const rect=frame.sourceRect;
      context.drawImage(image,rect.x,rect.y,rect.width,rect.height,0,0,rect.width,rect.height);
    }finally{context.restore();}
    for(const fragment of moving)drawHuntCorpseSourceFragmentV283(context,image,{...input,
      fragmentId:fragment.id,rotation:fragment.angle,
      removedPartIds:options.skullRemoved?[...removedPartIds,'head']:removedPartIds});
  }finally{context.restore();}
  return true;
}

/** Image-independent presentation for a missing or rejected source bitmap.
 * It uses the measured alpha silhouette, the same source transform and the
 * same missing parts. A late image load changes detail, never anatomy scale,
 * cable attachment, incision, palm contact or the articulated source frame. */
export function drawHuntSuspendedSourceFallbackV283(context:CanvasRenderingContext2D,
  frame:HuntSuspendedSourceFrameV283,
  options:Pick<HuntSuspendedSourceDrawOptionsV283,'skullRemoved'|'removedPartIds'>={}):boolean {
  const fallback=huntCorpseSourceFallbackV283(frame.speciesId),source=frame.registration;
  if(!fallback||fallback.sourceSha256!==source.sha256)return false;
  const input={speciesId:frame.speciesId,corpse:source.pivot,width:source.alphaBounds.width,
    height:source.alphaBounds.height,imageSrc:source.imageSrc,imageWidth:source.imageWidth,imageHeight:source.imageHeight};
  if(!resolveHuntCorpseSourceMaskV282(input))return false;
  const removedPartIds=options.removedPartIds??[];
  const moving=huntCorpseSourceFragmentsV283(frame.speciesId).flatMap(fragment=>{
    const angle=frame.fragments.find(value=>value.id===fragment.id)?.angle??0;
    return Number.isFinite(angle)&&Math.abs(angle)>1e-8?[{fragment,angle:clamp(angle,fragment.maxAngle)}]:[];
  });
  const clipMissing=()=>{
    if(options.skullRemoved)clipHuntCorpseSourceHeadV282(context,input);
    clipHuntCorpseSourcePartsV283(context,input,removedPartIds);
  };
  context.save();
  try{
    const m=frame.localMatrix;context.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    context.save();
    try{
      clipMissing();
      clipHuntCorpseSourceFragmentsV283(context,input,moving.map(value=>value.fragment.id));
      drawHuntCorpseSourceFallbackV283(context,frame.speciesId);
    }finally{context.restore();}
    for(const {fragment,angle} of moving){
      context.save();
      try{
        context.translate(fragment.joint.x,fragment.joint.y);context.rotate(angle);
        context.translate(-fragment.joint.x,-fragment.joint.y);
        context.beginPath();
        fragment.polygon.forEach(([x,y],index)=>{
          if(index===0)context.moveTo(x,y);else context.lineTo(x,y);
        });
        context.closePath();context.clip();
        clipMissing();
        drawHuntCorpseSourceFallbackV283(context,frame.speciesId);
      }finally{context.restore();}
    }
  }finally{context.restore();}
  return true;
}
