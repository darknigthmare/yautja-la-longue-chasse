/** Local registrations in the existing 1024 x 1536 suspended-human artwork.
 * Coordinates are sprite pixels, not a medical model. The same registrations
 * drive source visibility and tool contact. Unregistered alien art is excluded. */
export const HUMAN_SMALL_PART_REGISTRATIONS_V282 = Object.freeze({
  hand: {x:366,y:1375,mask:[318,1374,120,146] as const},
  finger: {x:365,y:1458,mask:[355,1455,26,52] as const},
  ear: {x:451,y:1204,mask:[435,1187,38,43] as const},
  eye: {x:526,y:1254,mask:[514,1243,24,24] as const},
  tooth: {x:555,y:1227,mask:[550,1221,10,12] as const},
  jaw: {x:557,y:1215,mask:[532,1184,60,54] as const},
});
export function humanPartSocketV282(partId:string,height:number) {
  if(!Object.hasOwn(HUMAN_SMALL_PART_REGISTRATIONS_V282,partId)||!Number.isFinite(height)||height<=0)return null;
  const point=HUMAN_SMALL_PART_REGISTRATIONS_V282[partId as keyof typeof HUMAN_SMALL_PART_REGISTRATIONS_V282];
  return {x:(point.x-510)*height/1484,y:(point.y-30)*height/1484};
}
/** Nested clips intersect holes instead of even-odd toggling overlaps back on
 * (a finger followed by the hand must not repaint the missing finger). */
export function clipMissingHumanPartsV282(context:CanvasRenderingContext2D,height:number,removed:readonly string[]) {
  if(!Number.isFinite(height)||height<=0)return;
  const scale=height/1484;
  for(const id of new Set(removed)) {
    if(!Object.hasOwn(HUMAN_SMALL_PART_REGISTRATIONS_V282,id))continue;
    const [x,y,w,h]=HUMAN_SMALL_PART_REGISTRATIONS_V282[id as keyof typeof HUMAN_SMALL_PART_REGISTRATIONS_V282].mask;
    context.beginPath();context.rect(-height,-height,height*3,height*3);
    context.rect((x-510)*scale,(y-30)*scale,w*scale,h*scale);context.clip('evenodd');
  }
}
