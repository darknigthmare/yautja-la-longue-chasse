import { anatomyPartDescriptorV282 } from './anatomyProfilesV282.ts';
import { drawHuntCorpseSourceFallbackV283, huntCorpseSourceFallbackV283 } from './huntCorpseSourceFallbackV283.ts';
import {
  huntCorpseSourceRegistrationV282, resolveHuntCorpseSourceMaskV282,
  type HuntCorpseSourceMaskInputV282, type HuntCorpseSourcePlacementV282,
  type HuntCorpseSourcePointV282, type HuntCorpseSourceMaskV282,
} from './huntCorpseSourceMasksV282.ts';

type Point = HuntCorpseSourcePointV282;
type Polygon = readonly (readonly [number, number])[];
export interface HuntCorpseSourceFragmentV283 {
  id:string;
  /** Source-cell pixels, never world coordinates. Hidden anatomy is not redrawn. */
  polygon:Polygon;
  joint:Point;
  tip:Point;
  /** Radians: an art limit for callers' damped presentation, not a simulation force. */
  maxAngle:number;
  observation:string;
}
export interface HuntCorpseSourcePartRegistrationV283 {
  id:string;
  partIds:readonly string[];
  polygon:Polygon;
  joint:Point;
  tip:Point;
}

/** Seven visible articulation regions across five inspected source images.
 * These are NOT seven new harvests. Synth/drone forearms and the hound's tail
 * and paw remain presentation pieces; admission stays in the V282 catalogue. */
const fragments:Readonly<Record<string,readonly HuntCorpseSourceFragmentV283[]>> = {
  'colonial-marine': [{
    id:'near-forearm',
    polygon:[[151,169],[163,169],[177,173],[182,178],[194,179],[202,183],
      [203,186],[181,187],[167,184],[152,183],[147,178]],
    joint:{x:151,y:175},tip:{x:195,y:184},maxAngle:.14,
    observation:'Visible near forearm with glove, below the head mask. The source does not reveal the torso behind this arm.',
  }],
  'weyland-synth': [{
    id:'near-forearm',
    polygon:[[84,120],[95,119],[100,130],[103,147],[108,156],[111,166],
      [110,175],[104,179],[98,173],[92,166],[90,155],[85,143],[80,127]],
    joint:{x:88,y:123},tip:{x:104,y:174},maxAngle:.10,
    observation:'Forearm nearest the viewer, elbow to lowered mechanical hand. No complete synthetic forearm harvest is added.',
  }],
  'xeno-drone': [{
    id:'tail',
    polygon:[[100,133],[87,135],[67,135],[52,137],[40,143],[28,149],[20,159],
      [16,166],[18,174],[24,178],[33,181],[38,179],[32,175],[27,172],[27,167],
      [32,160],[41,154],[52,150],[67,148],[86,149],[100,146]],
    joint:{x:96,y:140},tip:{x:34,y:178},maxAngle:.16,
    observation:'Exposed curved tail, with its terminal harvest mask nested inside. Taking one bone segment never removes the whole tail.',
  },{
    id:'near-forearm',
    polygon:[[126,154],[132,152],[143,159],[156,171],[166,174],[177,177],
      [183,184],[180,187],[169,183],[164,186],[160,178],[145,174],[135,167],[126,161]],
    joint:{x:129,y:157},tip:{x:174,y:182},maxAngle:.12,
    observation:'Foreground forearm and exposed fingers beneath the head. The nearer shoulder remains part of the unmodified torso.',
  }],
  'bad-blood-duelist': [{
    id:'near-hand',
    polygon:[[138,174],[145,173],[151,176],[155,181],[157,185],[151,187],
      [146,183],[142,185],[137,181]],
    joint:{x:139,y:176},tip:{x:151,y:183},maxAngle:.10,
    observation:'Visible hand only. Wrist device and blades are equipment and are deliberately outside the anatomical mask.',
  }],
  'hell-hound-stalker': [{
    id:'tail',
    polygon:[[72,109],[59,109],[46,112],[34,111],[29,106],[33,99],[42,94],
      [52,90],[57,87],[56,84],[47,86],[36,91],[29,98],[26,104],[27,113],
      [33,118],[44,120],[57,118],[72,115]],
    joint:{x:68,y:112},tip:{x:54,y:87},maxAngle:.12,
    observation:'Exposed curled tail left of the hind leg. It is not a new whole-tail trophy.',
  },{
    id:'near-paw',
    polygon:[[117,112],[127,111],[136,115],[145,119],[155,120],[161,125],
      [160,129],[153,127],[151,130],[145,126],[140,127],[134,123],[124,121],[116,118]],
    joint:{x:120,y:115},tip:{x:154,y:125},maxAngle:.09,
    observation:'Foreleg and paw under the shoulder. The jaw and selected claw catalogue entries do not imply taking the entire paw.',
  }],
};

const parts:Readonly<Record<string,readonly HuntCorpseSourcePartRegistrationV283[]>> = {
  'colonial-marine': [{...fragments['colonial-marine'][0],id:'near-forearm',partIds:['limb']}],
  'weyland-synth': [{
    id:'near-hand',partIds:['hand'],joint:{x:97,y:154},tip:{x:105,y:173},
    polygon:[[93,154],[103,151],[107,160],[111,168],[110,176],[105,179],
      [101,174],[98,173],[94,165]],
  }],
  'bad-blood-duelist': [{...fragments['bad-blood-duelist'][0],id:'near-hand',partIds:['hand']}],
  'xeno-drone': [{
    id:'terminal-tail-segment',partIds:['bone'],joint:{x:22,y:165},tip:{x:33,y:178},
    polygon:[[17,163],[25,163],[27,170],[31,174],[38,177],[38,180],
      [33,182],[25,178],[19,173]],
  }],
};
const headTips:Readonly<Record<string,Point>> = {
  'colonial-marine':{x:212,y:171}, 'weyland-synth':{x:135,y:75},
  'xeno-drone':{x:182,y:164}, 'bad-blood-duelist':{x:178,y:169},
};

export function huntCorpseSourceFragmentsV283(speciesId:string):readonly HuntCorpseSourceFragmentV283[] {
  return Object.hasOwn(fragments,speciesId)?fragments[speciesId]:[];
}

/** This is an exact image registration, not a family or alias lookup. The
 * catalogue independently confirms that a registered visual is an admitted
 * part. A raw head is not a skull, a glove is not a finger, and one caudal
 * segment is not the whole tail. */
export function huntCorpseSourcePartRegistrationV283(speciesId:string,partId:string):HuntCorpseSourcePartRegistrationV283|null {
  if(!anatomyPartDescriptorV282(speciesId,partId))return null;
  const source=huntCorpseSourceRegistrationV282(speciesId);
  if(!source)return null;
  if(partId==='head'&&Object.hasOwn(headTips,speciesId))return {
    id:'head',partIds:['head'],polygon:source.headPolygon,joint:source.headCutPoint,tip:headTips[speciesId],
  };
  return Object.hasOwn(parts,speciesId)?parts[speciesId].find(part=>part.partIds.includes(partId))??null:null;
}

function worldPoint(mask:HuntCorpseSourceMaskV282,point:Point):Point {
  return {x:mask.origin.x+point.x*mask.scale,y:mask.origin.y+point.y*mask.scale};
}
export interface HuntCorpseSourcePartInputV283 extends HuntCorpseSourceMaskInputV282 {partId:string}
export function resolveHuntCorpseSourcePartV283(input:HuntCorpseSourcePartInputV283) {
  const mask=resolveHuntCorpseSourceMaskV282(input);
  const registration=huntCorpseSourcePartRegistrationV283(input.speciesId,input.partId);
  if(!mask||!registration)return null;
  return {mask,registration,joint:worldPoint(mask,registration.joint),tip:worldPoint(mask,registration.tip),
    polygon:registration.polygon.map(([x,y])=>worldPoint(mask,{x,y})),
    verticalRotation:Math.PI/2-Math.atan2(registration.tip.y-registration.joint.y,registration.tip.x-registration.joint.x)};
}

export function huntCorpseSourcePartSocketV283(input:HuntCorpseSourcePlacementV282&{partId:string}):Point|null {
  const source=huntCorpseSourceRegistrationV282(input.speciesId);
  if(!source)return null;
  return resolveHuntCorpseSourcePartV283({...input,imageSrc:source.imageSrc,
    imageWidth:source.imageWidth,imageHeight:source.imageHeight})?.joint??null;
}

function path(context:CanvasRenderingContext2D,polygon:Polygon,transform:(p:Point)=>Point = point=>point) {
  polygon.forEach(([x,y],index)=>{
    const point=transform({x,y});
    if(index===0)context.moveTo(point.x,point.y);else context.lineTo(point.x,point.y);
  });
  context.closePath();
}
function clipWorldPolygons(context:CanvasRenderingContext2D,mask:HuntCorpseSourceMaskV282,polygons:readonly Polygon[]) {
  // Successive clips subtract the union. One even-odd path with overlapping
  // child/parent masks would incorrectly turn their intersection back on.
  for(const polygon of polygons){
    context.beginPath();context.rect(mask.bounds.x,mask.bounds.y,mask.bounds.width,mask.bounds.height);
    path(context,polygon,point=>worldPoint(mask,point));context.clip('evenodd');
  }
}
function removedPolygons(speciesId:string,partIds:readonly string[]):Polygon[] {
  return [...new Set(partIds.map(partId=>partId==='skull'?'head':partId))].flatMap(partId=>{
    // A skull extraction also removes the raw head from the corpse, without
    // allowing that head crop to masquerade as a cleaned skull in the hand.
    const part=huntCorpseSourcePartRegistrationV283(speciesId,partId);
    return part?[part.polygon]:[];
  });
}

/** Unknown parts leave their existing presentation unchanged. Known source
 * identity/dimensions must match before this helper touches the context. */
export function clipHuntCorpseSourcePartsV283(context:CanvasRenderingContext2D,
  input:HuntCorpseSourceMaskInputV282,removedPartIds:readonly string[]):boolean {
  const mask=resolveHuntCorpseSourceMaskV282(input);
  if(!mask)return false;
  const polygons=removedPolygons(input.speciesId,removedPartIds);
  if(!polygons.length)return false;
  clipWorldPolygons(context,mask,polygons);return true;
}

export function clipHuntCorpseSourceFragmentsV283(context:CanvasRenderingContext2D,
  input:HuntCorpseSourceMaskInputV282,fragmentIds:readonly string[]):boolean {
  const mask=resolveHuntCorpseSourceMaskV282(input);
  if(!mask)return false;
  const wanted=new Set(fragmentIds),polygons=huntCorpseSourceFragmentsV283(input.speciesId)
    .filter(fragment=>wanted.has(fragment.id)).map(fragment=>fragment.polygon);
  if(!polygons.length)return false;
  clipWorldPolygons(context,mask,polygons);return true;
}

interface SourcePixelDraw {
  anchor:Point;rotation:number;facing:-1|1;
  polygon:Polygon;joint:Point;removedPolygons:readonly Polygon[];
}
function paintSource(context:CanvasRenderingContext2D,mask:HuntCorpseSourceMaskV282,
  input:SourcePixelDraw,paint:()=>void):boolean {
  context.save();
  try{
    context.translate(input.anchor.x,input.anchor.y);context.rotate(input.rotation);
    context.scale(input.facing*mask.scale,mask.scale);context.translate(-input.joint.x,-input.joint.y);
    context.beginPath();path(context,input.polygon);context.clip();
    for(const removed of input.removedPolygons){
      context.beginPath();context.rect(0,0,mask.sourceRect.width,mask.sourceRect.height);
      path(context,removed);context.clip('evenodd');
    }
    paint();
  }finally{context.restore();}
  return true;
}
function paintPixels(context:CanvasRenderingContext2D,image:CanvasImageSource,
  mask:HuntCorpseSourceMaskV282,input:SourcePixelDraw):boolean {
  return paintSource(context,mask,input,()=>{
    const source=mask.sourceRect;
    context.drawImage(image,source.x,source.y,source.width,source.height,0,0,source.width,source.height);
  });
}

export interface HuntCorpseSourcePartDrawV283 extends HuntCorpseSourcePartInputV283 {
  anchor:Point;
  /** Rotation from the original source orientation. Zero preserves the exact
   * separation frame; resolve.verticalRotation turns the tip downwards. */
  rotation?:number;facing?:-1|1;
  stage?:string;excludedPartIds?:readonly string[];reducedGore?:boolean;
}
function intactRawPart(input:HuntCorpseSourcePartDrawV283):boolean {
  return !!input.anchor&&!input.reducedGore&&(input.stage===undefined||input.stage==='raw')
    &&(input.excludedPartIds?.length??0)===0&&[input.anchor.x,input.anchor.y,input.rotation??0].every(Number.isFinite)
    &&(input.facing===undefined||input.facing===1||input.facing===-1);
}
export function drawHuntCorpseSourcePartV283(context:CanvasRenderingContext2D,image:CanvasImageSource,
  input:HuntCorpseSourcePartDrawV283):boolean {
  const resolved=resolveHuntCorpseSourcePartV283(input);
  if(!resolved||!image||!intactRawPart(input))return false;
  return paintPixels(context,image,resolved.mask,{anchor:input.anchor,rotation:input.rotation??0,
    facing:input.facing??1,polygon:resolved.registration.polygon,joint:resolved.registration.joint,removedPolygons:[]});
}

/** A missing/rejected image keeps the same measured source silhouette, grip
 * and clipping as its real pixels. The fallback never fills a missing child,
 * invents prepared art or borrows another species' silhouette. */
export function drawHuntCorpseSourceFallbackPartV283(context:CanvasRenderingContext2D,
  input:HuntCorpseSourcePartDrawV283):boolean {
  const resolved=resolveHuntCorpseSourcePartV283(input);
  if(!resolved||!intactRawPart(input)||!huntCorpseSourceFallbackV283(input.speciesId))return false;
  return paintSource(context,resolved.mask,{anchor:input.anchor,rotation:input.rotation??0,
    facing:input.facing??1,polygon:resolved.registration.polygon,joint:resolved.registration.joint,removedPolygons:[]},
  ()=>{drawHuntCorpseSourceFallbackV283(context,input.speciesId);});
}

export interface HuntCorpseSourceFragmentDrawV283 extends HuntCorpseSourceMaskInputV282 {
  fragmentId:string;anchor?:Point;rotation?:number;removedPartIds?:readonly string[];
}
/** Callers animate only the damped visual rotation, not the saved corpse.
 * The same removal masks are applied inside the rotated member, preventing
 * an extracted hand/terminal tail piece from reappearing during suspension. */
export function drawHuntCorpseSourceFragmentV283(context:CanvasRenderingContext2D,image:CanvasImageSource,
  input:HuntCorpseSourceFragmentDrawV283):boolean {
  const mask=resolveHuntCorpseSourceMaskV282(input);
  const fragment=huntCorpseSourceFragmentsV283(input.speciesId).find(entry=>entry.id===input.fragmentId);
  if(!mask||!fragment||!image)return false;
  const anchor=input.anchor??worldPoint(mask,fragment.joint),rotation=input.rotation??0;
  if(![anchor.x,anchor.y,rotation].every(Number.isFinite))return false;
  return paintPixels(context,image,mask,{anchor,rotation:Math.max(-fragment.maxAngle,Math.min(fragment.maxAngle,rotation)),
    facing:1,polygon:fragment.polygon,joint:fragment.joint,
    removedPolygons:removedPolygons(input.speciesId,input.removedPartIds??[])});
}
