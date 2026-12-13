import { anatomyFootprintV282, anatomyPartDescriptorV282 } from './anatomyProfilesV282.ts';
import type { AnatomyTrophyDrawV282 } from './huntAnatomyTrophyV282.ts';
import type { AnatomyTrophyGeometryOptionsV282 } from './anatomyTrophyGeometryV282.ts';
import type { SpecimenStageV112 } from './harvestInventoryV112.ts';
import { HUNT_TROPHY_SPRITE_DATA_V284 } from './huntTrophySpriteDataV284.ts';

interface TrophySpritePointV284 { readonly x:number; readonly y:number }
export interface HuntTrophySpriteRegistrationV284 {
  readonly id:string;
  readonly speciesId:string;
  readonly partId:string;
  /** Exact absent descendants depicted by this PNG. Omission means intact;
   * it must never match a parent whose child was already taken. */
  readonly excludedPartIds?:readonly string[];
  /** Partial edits retain this intact sprite's canvas, attachment and virtual
   * axis. It also supplies a common preview frame, so removing a tooth never
   * zooms the remaining jaw to fill the former tooth's space. */
  readonly intactReferenceId?:string;
  /** One cleaned base may serve several explicitly listed preparation stages.
   * This never claims a distinct generated image for each listed stage. */
  readonly stages:readonly SpecimenStageV112[];
  readonly imageSrc:string;
  /** Pinned to PNG bytes by source tests; HTMLImageElement cannot prove a hash. */
  readonly sha256:string;
  readonly imageWidth:number;
  readonly imageHeight:number;
  /** Optional visible child contour inside an exact registered parent PNG.
   * V288 keeps the parent's original pixels rather than inventing hidden
   * roots or repainting a crown. It is not a new image or a harvest right. */
  readonly sourceClip?:Readonly<{referenceId:string;polygon:readonly (readonly [number,number])[]}>;
  /** Occupied bounds measured with alpha >= 24, in original PNG coordinates,
   * restricted to sourceClip when one is explicitly registered. */
  readonly alphaBounds:Readonly<{left:number;top:number;width:number;height:number}>;
  /** Attachment at the cut/socket and an authored point along the held axis. */
  readonly pivot:TrophySpritePointV284;
  readonly tip:TrophySpritePointV284;
  /** Height of the occupied bounds after aligning the held axis downwards,
   * in world units at the existing 62-unit field-trophy reference size. */
  readonly referenceHeightAtSize62:number;
  readonly artStatus:'generated-review-draft';
}

export const HUNT_TROPHY_SPRITE_ART_V284 = HUNT_TROPHY_SPRITE_DATA_V284;
const stages:readonly string[]=['raw','cleaned','treated','dried','mounted'];

/** Use the existing physical catalogue to close the footprint. A duplicated,
 * unknown, independent or incompletely described descendant is not an alias
 * for a registered image. The lookup does not mutate or grant a harvest. */
function exclusionKey(speciesId:string,partId:string,value:unknown):string|null {
  if(value===undefined)return '[]';
  if(!Array.isArray(value)||value.length>32||value.some(id=>typeof id!=='string')
    ||new Set(value).size!==value.length)return null;
  const expected=anatomyFootprintV282(speciesId,partId,value.map(id=>({speciesId,partId:id})));
  if(!expected)return null;
  const key=JSON.stringify([...value].sort());
  return key===JSON.stringify(expected.excludedPartIds)?key:null;
}

function validMetadata(registration:HuntTrophySpriteRegistrationV284):boolean {
  const {alphaBounds:bounds,pivot,tip,imageWidth:width,imageHeight:height}=registration;
  return !!bounds&&!!pivot&&!!tip&&typeof registration.id==='string'&&registration.id.length>0
    &&/^\/game\/[A-Za-z0-9_/-]+\.png$/.test(registration.imageSrc)
    &&/^[a-f0-9]{64}$/.test(registration.sha256)
    &&[width,height,bounds.left,bounds.top,bounds.width,bounds.height].every(Number.isInteger)
    &&width>0&&height>0&&bounds.left>=0&&bounds.top>=0&&bounds.width>0&&bounds.height>0
    &&bounds.left+bounds.width<=width&&bounds.top+bounds.height<=height
    &&[pivot.x,pivot.y,tip.x,tip.y,registration.referenceHeightAtSize62].every(Number.isFinite)
    &&pivot.x>=0&&pivot.x<=width&&pivot.y>=0&&pivot.y<=height
    &&tip.x>=0&&tip.x<=width&&tip.y>=0&&tip.y<=height
    &&Math.hypot(tip.x-pivot.x,tip.y-pivot.y)>0&&registration.referenceHeightAtSize62>0
    &&Array.isArray(registration.stages)&&registration.stages.length>0
    &&registration.stages.every(stage=>stages.includes(stage))
    &&new Set(registration.stages).size===registration.stages.length
    &&registration.artStatus==='generated-review-draft';
}

function intactReference(registration:HuntTrophySpriteRegistrationV284):HuntTrophySpriteRegistrationV284|null {
  if(typeof registration.intactReferenceId!=='string')return null;
  const matches=HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>entry.id===registration.intactReferenceId);
  if(matches.length!==1)return null;
  const reference=matches[0];
  return reference!==registration&&reference.intactReferenceId===undefined&&validMetadata(reference)
    &&exclusionKey(reference.speciesId,reference.partId,reference.excludedPartIds)==='[]'
    &&reference.speciesId===registration.speciesId&&reference.partId===registration.partId
    &&reference.imageWidth===registration.imageWidth&&reference.imageHeight===registration.imageHeight
    &&reference.pivot.x===registration.pivot.x&&reference.pivot.y===registration.pivot.y
    &&reference.tip.x===registration.tip.x&&reference.tip.y===registration.tip.y?reference:null;
}

function validRegistration(registration:HuntTrophySpriteRegistrationV284):boolean {
  if(!validMetadata(registration))return false;
  if(registration.sourceClip!==undefined){
    // Only an intact child may use a measured parent contour. Partial parents
    // retain their separate, exact-footprint images and their original API.
    if(registration.intactReferenceId!==undefined||(registration.excludedPartIds?.length??0)>0)return false;
    const clip=registration.sourceClip;
    if(!clip||typeof clip.referenceId!=='string'||!Array.isArray(clip.polygon)
      ||clip.polygon.length<3||clip.polygon.length>64)return false;
    if(clip.polygon.some(point=>!Array.isArray(point)||point.length!==2
      ||!point.every(Number.isFinite)||point[0]<0||point[1]<0
      ||point[0]>registration.imageWidth||point[1]>registration.imageHeight))return false;
    const area=clip.polygon.reduce((sum,point,index)=>{
      const next=clip.polygon[(index+1)%clip.polygon.length];return sum+point[0]*next[1]-next[0]*point[1];
    },0);
    if(Math.abs(area)<1)return false;
    const references=HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>entry.id===clip.referenceId);
    if(references.length!==1)return false;
    const reference=references[0],parent=anatomyPartDescriptorV282(reference.speciesId,reference.partId);
    const child=anatomyPartDescriptorV282(registration.speciesId,registration.partId);
    return reference!==registration&&reference.sourceClip===undefined&&reference.intactReferenceId===undefined
      &&validMetadata(reference)&&exclusionKey(reference.speciesId,reference.partId,reference.excludedPartIds)==='[]'
      &&reference.speciesId===registration.speciesId&&reference.partId!==registration.partId
      &&reference.imageSrc===registration.imageSrc&&reference.sha256===registration.sha256
      &&reference.imageWidth===registration.imageWidth&&reference.imageHeight===registration.imageHeight
      &&registration.stages.every(stage=>reference.stages.includes(stage))
      &&!!parent&&!!child&&child.resourceIds.every(id=>parent.resourceIds.includes(id));
  }
  return registration.excludedPartIds?.length?!!intactReference(registration):registration.intactReferenceId===undefined;
}

/** Exact species, part, stage and closed anatomical footprint only. Partial
 * art is explicitly registered; an intact texture never restores a harvested
 * child. Admission continues to belong to the existing anatomy catalogue. */
export function huntTrophySpriteArtV284(speciesId:string,partId:string,
  options:AnatomyTrophyGeometryOptionsV282={}):HuntTrophySpriteRegistrationV284|null {
  if(options.reducedGore||typeof options.stage!=='string'||!stages.includes(options.stage)
    ||!anatomyPartDescriptorV282(speciesId,partId))return null;
  const footprint=exclusionKey(speciesId,partId,options.excludedPartIds);
  if(footprint===null)return null;
  const matches=HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>entry.speciesId===speciesId&&entry.partId===partId
    &&Array.isArray(entry.stages)&&entry.stages.includes(options.stage as SpecimenStageV112)
    &&exclusionKey(speciesId,partId,entry.excludedPartIds)===footprint);
  // An ambiguous registration must not depend on order in the data file.
  return matches.length===1&&validRegistration(matches[0])?matches[0]:null;
}

export interface HuntTrophySpritePreviewV284 {
  readonly href:string;
  readonly viewBox:string;
  readonly width:number;
  readonly height:number;
  readonly artStatus:'generated-review-draft';
  readonly preserveParentFrame?:true;
  readonly clipPolygon?:readonly (readonly [number,number])[];
}

/** Paired whole/partial previews share the union of their occupied bounds.
 * Empty space left by a child stays empty instead of enlarging the parent.
 * No source pixels are edited; the caller retains its onError fallback. */
export function huntTrophySpritePreviewV284(speciesId:string,partId:string,
  options:AnatomyTrophyGeometryOptionsV282={}):HuntTrophySpritePreviewV284|null {
  const registration=huntTrophySpriteArtV284(speciesId,partId,options);
  if(!registration)return null;
  const reference=intactReference(registration)??registration;
  const family=[reference,...HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>entry.intactReferenceId===reference.id
    &&validRegistration(entry)&&exclusionKey(speciesId,partId,entry.excludedPartIds)!==null)];
  const left=Math.min(...family.map(entry=>entry.alphaBounds.left));
  const top=Math.min(...family.map(entry=>entry.alphaBounds.top));
  const right=Math.max(...family.map(entry=>entry.alphaBounds.left+entry.alphaBounds.width));
  const bottom=Math.max(...family.map(entry=>entry.alphaBounds.top+entry.alphaBounds.height));
  return {href:registration.imageSrc,viewBox:`${left} ${top} ${right-left} ${bottom-top}`,
    width:registration.imageWidth,height:registration.imageHeight,artStatus:registration.artStatus,
    ...(registration.sourceClip?{clipPolygon:registration.sourceClip.polygon.map(([x,y])=>[x,y] as const)}:{}),
    ...(registration.excludedPartIds?.length?{preserveParentFrame:true as const}:{})};
}

function loadedSourcePath(src:string):string|null {
  if(typeof src!=='string'||!src)return null;
  try{
    const url=new URL(src,'https://repository.invalid');
    return ['http:','https:'].includes(url.protocol)&&!url.search&&!url.hash?url.pathname:null;
  }catch{return null;}
}

function matchesLoadedImage(image:HTMLImageElement|null,registration:HuntTrophySpriteRegistrationV284):image is HTMLImageElement {
  return !!image&&image.complete&&image.naturalWidth===registration.imageWidth
    &&image.naturalHeight===registration.imageHeight
    &&loadedSourcePath(image.currentSrc||image.src)===registration.imageSrc;
}

/** Shared by the native asset bank and its runtime QA. Prepared bases belong
 * to workshop previews and must not add field loading or reduced-gore traffic. */
export function queueHuntTrophySpriteArtV284(bank:Record<string,HTMLImageElement|null>,
  queue:(url:string,assign:(image:HTMLImageElement|null)=>void)=>void,reducedGore:boolean):void {
  if(reducedGore)return;
  for(const entry of HUNT_TROPHY_SPRITE_ART_V284){
    if(huntTrophySpriteArtV284(entry.speciesId,entry.partId,
      {stage:'raw',excludedPartIds:entry.excludedPartIds})!==entry)continue;
    queue(entry.imageSrc,image=>{bank[entry.id]=matchesLoadedImage(image,entry)?image:null;});
  }
}

/** The resolved hand remains the pivot. This renderer owns no clock, random
 * movement, admission or conservation progress. Callers try their existing
 * source/procedural renderer when this returns false, before any canvas change. */
export function drawHuntTrophySpriteArtV284(context:CanvasRenderingContext2D,image:HTMLImageElement|null,
  input:AnatomyTrophyDrawV282):boolean {
  const registration=huntTrophySpriteArtV284(input.speciesId,input.partId,input);
  if(!registration||!matchesLoadedImage(image,registration)
    ||!input.anchor||![input.anchor.x,input.anchor.y,input.size,input.elapsed,input.progress].every(Number.isFinite)
    ||input.size<=0||input.elapsed<0||(input.facing!==1&&input.facing!==-1)
    ||input.rotation!==undefined&&!Number.isFinite(input.rotation))return false;
  const {pivot,tip,alphaBounds}=registration;
  const uprightRotation=Math.PI/2-Math.atan2(tip.y-pivot.y,tip.x-pivot.x);
  const uprightHeight=Math.abs(Math.sin(uprightRotation))*alphaBounds.width
    +Math.abs(Math.cos(uprightRotation))*alphaBounds.height;
  const scale=registration.referenceHeightAtSize62/uprightHeight*Math.min(120,Math.max(12,input.size))/62;
  context.save();
  try{
    context.translate(input.anchor.x,input.anchor.y);
    context.rotate(input.rotation??0);
    context.scale(input.facing*scale,scale);
    context.rotate(uprightRotation);
    context.translate(-pivot.x,-pivot.y);
    if(registration.sourceClip){
      context.beginPath();
      registration.sourceClip.polygon.forEach(([x,y],index)=>{
        if(index===0)context.moveTo(x,y);else context.lineTo(x,y);
      });
      context.closePath();context.clip();
    }
    // Draw the complete transparent PNG: alpha-bounds measurement is placement
    // metadata, not permission to discard translucent edge pixels. An explicit
    // sourceClip is the only additional contour; the source bytes stay intact.
    context.drawImage(image,0,0,registration.imageWidth,registration.imageHeight);
  }finally{context.restore();}
  return true;
}
