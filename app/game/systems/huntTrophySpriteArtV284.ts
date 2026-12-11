import { anatomyPartDescriptorV282 } from './anatomyProfilesV282.ts';
import type { AnatomyTrophyDrawV282 } from './huntAnatomyTrophyV282.ts';
import type { AnatomyTrophyGeometryOptionsV282 } from './anatomyTrophyGeometryV282.ts';
import type { SpecimenStageV112 } from './harvestInventoryV112.ts';
import { HUNT_TROPHY_SPRITE_DATA_V284 } from './huntTrophySpriteDataV284.ts';

interface TrophySpritePointV284 { readonly x:number; readonly y:number }
export interface HuntTrophySpriteRegistrationV284 {
  readonly id:string;
  readonly speciesId:string;
  readonly partId:string;
  /** One cleaned base may serve several explicitly listed preparation stages.
   * This never claims a distinct generated image for each listed stage. */
  readonly stages:readonly SpecimenStageV112[];
  readonly imageSrc:string;
  /** Pinned to PNG bytes by source tests; HTMLImageElement cannot prove a hash. */
  readonly sha256:string;
  readonly imageWidth:number;
  readonly imageHeight:number;
  /** Occupied bounds measured with alpha >= 24, in original PNG coordinates. */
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

function validRegistration(registration:HuntTrophySpriteRegistrationV284):boolean {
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

/** Exact species, part and stage only. Missing children disable a complete
 * texture; no generated image restores an already harvested tooth or finger.
 * Admission continues to belong to the existing anatomy catalogue. */
export function huntTrophySpriteArtV284(speciesId:string,partId:string,
  options:AnatomyTrophyGeometryOptionsV282={}):HuntTrophySpriteRegistrationV284|null {
  if(options.reducedGore||typeof options.stage!=='string'||!stages.includes(options.stage)
    ||options.excludedPartIds!==undefined&&(!Array.isArray(options.excludedPartIds)||options.excludedPartIds.length>0)
    ||!anatomyPartDescriptorV282(speciesId,partId))return null;
  const matches=HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>entry.speciesId===speciesId&&entry.partId===partId
    &&Array.isArray(entry.stages)&&entry.stages.includes(options.stage as SpecimenStageV112));
  // An ambiguous registration must not depend on order in the data file.
  return matches.length===1&&validRegistration(matches[0])?matches[0]:null;
}

export interface HuntTrophySpritePreviewV284 {
  readonly href:string;
  readonly viewBox:string;
  readonly width:number;
  readonly height:number;
  readonly artStatus:'generated-review-draft';
}

/** SVG previews use the original occupied bounds, not a crop that repaints or
 * rescales each piece independently. The caller retains its onError fallback. */
export function huntTrophySpritePreviewV284(speciesId:string,partId:string,
  options:AnatomyTrophyGeometryOptionsV282={}):HuntTrophySpritePreviewV284|null {
  const registration=huntTrophySpriteArtV284(speciesId,partId,options);
  if(!registration)return null;
  const {left,top,width,height}=registration.alphaBounds;
  return {href:registration.imageSrc,viewBox:`${left} ${top} ${width} ${height}`,
    width:registration.imageWidth,height:registration.imageHeight,artStatus:registration.artStatus};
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
    if(huntTrophySpriteArtV284(entry.speciesId,entry.partId,{stage:'raw'})!==entry)continue;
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
    // Draw the complete transparent PNG: alpha-bounds measurement is placement
    // metadata, not permission to discard translucent edge pixels.
    context.drawImage(image,0,0,registration.imageWidth,registration.imageHeight);
  }finally{context.restore();}
  return true;
}
