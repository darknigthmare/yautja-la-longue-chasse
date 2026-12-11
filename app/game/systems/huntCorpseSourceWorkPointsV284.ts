import {
  huntCorpseSourceRegistrationV282, resolveHuntCorpseSourceMaskV282,
  type HuntCorpseSourcePlacementV282, type HuntCorpseSourcePointV282,
} from './huntCorpseSourceMasksV282.ts';

/** Work contacts in the inspected 256 × 192 death cells. These points do not
 * describe removable pixels or grant a harvest. The mask hides the selected
 * Bad Blood mandible and the drone's inner mechanism is not exposed: those
 * contacts use their visible lower-face/mouth boundary, never a fake cutout. */
const points = [
  {speciesId:'bad-blood-duelist',partId:'mandible',x:184,y:173,
    sha256:'0a5c0bd72b7ac615ffc46c72ed137c6bc932b9b73f9f68138982f549a0820d4b'},
  {speciesId:'xeno-drone',partId:'jaw',x:183,y:170,
    sha256:'5c8c72333dd0eead9721e90d1024f96cfc0e33aaec30ff10d2b09cb94d6dd9f9'},
  {speciesId:'weyland-synth',partId:'eye',x:134,y:81,
    sha256:'33f43fc22a82f48dfa9d90f89878a8d59c6f1759e3316e79437b8c58f62ba752'},
  // Same visible torso contact as huntCorpseSourceTorsoSocketV283.
  {speciesId:'weyland-synth',partId:'component',x:111,y:105,
    sha256:'33f43fc22a82f48dfa9d90f89878a8d59c6f1759e3316e79437b8c58f62ba752'},
  // V285: near lower-jaw hinge. The far branch is hidden by the head in this
  // flattened death pose; this contact cannot define a whole-jaw cutout.
  {speciesId:'hell-hound-stalker',partId:'jaw',x:187,y:121,
    sha256:'fb86911af183500053142280869a7a8676b077d83e512d501539475564e02204'},
  // V288: the selected teeth use the visible mouth boundary of their exact
  // death cell instead of a generic body contact. The duelist's biomask and
  // the drone's closed face hide the crown; a contact never supplies missing
  // anatomy or a pixel-removal mask. The hound point is the lower-front gum
  // boundary, not the rear jaw hinge and not an individually resolved root.
  {speciesId:'bad-blood-duelist',partId:'tooth',x:184,y:173,
    sha256:'0a5c0bd72b7ac615ffc46c72ed137c6bc932b9b73f9f68138982f549a0820d4b'},
  {speciesId:'xeno-drone',partId:'tooth',x:183,y:170,
    sha256:'5c8c72333dd0eead9721e90d1024f96cfc0e33aaec30ff10d2b09cb94d6dd9f9'},
  {speciesId:'hell-hound-stalker',partId:'tooth',x:211,y:123,
    sha256:'fb86911af183500053142280869a7a8676b077d83e512d501539475564e02204'},
] as const;

/** Source-cell coordinates, independent of bitmap loading. Exact species,
 * slot and pinned source are required; no alias or family inherits a point. */
export function huntCorpseSourceWorkPointV284(speciesId:string,partId:string):HuntCorpseSourcePointV282|null {
  const point=points.find(entry=>entry.speciesId===speciesId&&entry.partId===partId);
  if(!point)return null;
  const source=huntCorpseSourceRegistrationV282(speciesId);
  if(!source||source.sha256!==point.sha256||source.imageWidth!==1536||source.imageHeight!==192
    ||source.deathCell.index!==5||source.deathCell.width!==256||source.deathCell.height!==192)return null;
  return {x:point.x,y:point.y};
}

export interface HuntCorpseSourceWorkPlacementV284 extends HuntCorpseSourcePlacementV282 {partId:string}

/** The ground socket uses the existing nominal origin and uniform scale.
 * Callers project the local getter through the suspended source frame when
 * hanging; neither path depends on image IO or changes the corpse state. */
export function huntCorpseSourceWorkSocketV284(input:HuntCorpseSourceWorkPlacementV284):HuntCorpseSourcePointV282|null {
  const point=huntCorpseSourceWorkPointV284(input.speciesId,input.partId);
  const source=huntCorpseSourceRegistrationV282(input.speciesId);
  if(!point||!source)return null;
  const mask=resolveHuntCorpseSourceMaskV282({...input,imageSrc:source.imageSrc,
    imageWidth:source.imageWidth,imageHeight:source.imageHeight});
  return mask?{x:mask.origin.x+point.x*mask.scale,y:mask.origin.y+point.y*mask.scale}:null;
}
