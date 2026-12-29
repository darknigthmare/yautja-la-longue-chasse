import type {WorldBlueprint,WorldRect,WorldClimbable,WorldPlatform,WorldHazard,RouteId} from '../systems/worldBlueprints';
import type {FieldBox} from './fieldAtlas';
import {FIELD_SCALE as U,fieldX,ease} from './fieldLayout';

/** X and height come from the campaign. The depth of each lane,
 * banks and backdrops were authored here for the 3D adaptation. */
export const courseX=(m:number)=>(m-18)/U+160;
const bands=[0,-5.7,6.45,-11.4];
type Volume={x:number;y:number;z:number;w:number;h:number;d:number};
export type Deck=Volume&{source:WorldPlatform};
export type Handhold=Volume&{source:WorldClimbable};
export type Obstacle=Volume&{source:WorldHazard};
type Channel={lo:number;hi:number;near:number;far:number;depth:number};
export type Lanes={
  decks:Deck[];grips:Handhold[];hazards:Obstacle[];
  channels:Channel[];mound:number;floor:number;
};
export function lane(w:WorldBlueprint,id:RouteId){
  return bands[w.routes.findIndex(v=>v.id===id)]??0;
}
export function lanesFor(w:WorldBlueprint,boxes:FieldBox[]):Lanes{
  function volume(r:WorldRect&{routeId:RouteId},d:number){
    return {x:fieldX(r.x+r.width*.5),y:(w.floorY-r.y)*U,z:lane(w,r.routeId),
      w:r.width*U,h:r.height*U,d};
  }
  const decks=w.platforms.map(source=>({...volume(source,source.routeId==='canopy-transfer'?2.64:3.58),source}));
  const grips=w.climbables.map(source=>({...volume(source,1.3),source}));
  const hazards=w.hazards.map(source=>({...volume(source,5.1),source}));
  for(const [i,c] of w.covers.entries()){
    const {x,z,w:width,h}=volume(c,1);
    // Keep an approach on either side of the sightline. The authored
    // gap at the base is part of the silhouette of a campaign cover.
    boxes.push({x,z:z+(i%2?-1:1)*2.12,w:width,d:1.04,h:h+Math.max(0,(w.floorY-c.y-c.height)*U),kind:'cover'});
  }
  const ocean=w.biome==='ocean',marsh=w.biome==='swamp';
  const channels:Channel[]=[];
  for(const s of w.surfaces)if(s.material==='water'){
    const lo=fieldX(s.x),hi=lo+s.width*U;
    channels.push({lo,hi,near:-2.7,far:11.5,depth:marsh?1.13:ocean?1.32:.67});
    if(ocean||marsh)channels.push({lo:lo-1,hi:hi+1,near:1.3,far:14.5,depth:marsh?2.36:4.65});
  }
  if(ocean){
    // A continuous submerged channel joins the reefs beside the
    // footpath. The arena remains accessible by land on its port side.
    channels.push({lo:fieldX(500),hi:fieldX(w.extraction.x+180),near:8,far:34,depth:6.55},
      {lo:fieldX(w.bossArena.x),hi:fieldX(w.extraction.x-230),near:1.5,far:24,depth:4.7});
  }
  const mound=w.biome==='desert'?2.55:w.biome==='volcano'?2.25:ocean?.63:1.2;
  const lanes={decks,grips,hazards,channels,mound,floor:w.floorY};
  // Cantilevered from a footing outside the walking line. Crossings
  // on the V112 line are hung from the overhead supports instead.
  for(const [i,d] of decks.entries()){
    if(d.source.routeId==='canopy-transfer')continue;
    const x=d.x+Math.sin(d.x*3.4)*d.w*.13,z=d.z+((d.z===0?i%2===0:d.z>0)?1:-1)*d.d*.39;
    const h=d.y-shoreHeight(lanes,x,z);
    boxes.push({x,z,w:Math.min(d.w*.48,.52),h,d:.54,kind:'stay'});
  }
  // This ring gives parallax even on the way out. Each silhouette
  // has a solid base. Avoid both the main path and the extraction pad.
  const organic=['jungle','fungal','swamp','ocean'].includes(w.biome);
  for(const side of [-1,1])for(let i=0;i<32;i++){
    const n=(w.wind.seed*(i+7)+(side+3)*79+i*i*41)%179;
    const x=16+i*4.68+n*.014,z=side*(15.9+(n%13)*1.36);
    if(shoreHeight(lanes,x,z)<-.1&&n%4!==0)continue;
    const trunk=organic&&n%4!==0;
    const width=trunk?.65+(n%7)*.23:2.55+n%6;
    boxes.push({kind:trunk?'trunk':'ridge',x,z,w:width,d:width*.86,h:(trunk?6.1:2.5)+(n%13)*.61});
  }
  return lanes;
}
/** Downward recess, in metres relative to the water surface. The same
 * eased banks are sampled on CPU, by the worker and by the foot rig. */
export function shoreHeight(l:Lanes,x:number,z:number){
  let depth=0;
  for(const c of l.channels){
    if(x<=c.lo||x>=c.hi||z<=c.near||z>=c.far)continue;
    const ramp=Math.min((c.hi-c.lo)*.5,c.depth*1.72);
    const v=ease(0,ramp,Math.min(x-c.lo,c.hi-x))*ease(0,Math.min(c.depth*1.5,(c.far-c.near)*.5),Math.min(z-c.near,c.far-z));
    depth=Math.max(depth,c.depth*v);
  }
  const bank=ease(12.9,25.5,Math.abs(z))*ease(9,24,x);
  return -depth+bank*l.mound*(1+.58*Math.sin(x*.31+z*.28)+.31*Math.sin(z*.7-x*.44));
}
export function insideLane(b:Volume,x:number,z:number,r=0){
  return Math.abs(x-b.x)<=b.w*.5+r&&Math.abs(z-b.z)<=b.d*.5+r;
}
export function deckBelow(l:Lanes,x:number,z:number,y:number){
  let top:Deck|undefined;
  for(const d of l.decks)if(d.y<=y+.0001&&(!top||d.y>top.y)&&insideLane(d,x,z,.17))top=d;
  return top;
}
export function headroom(l:Lanes,x:number,z:number){
  let clearance=0;
  for(const list of [l.decks,l.grips])for(const a of list){
    const d=Math.max(0,Math.abs(a.x-x)-a.w*.5,Math.abs(a.z-z)-a.d*.5);
    clearance=Math.max(clearance,(a.y+4)*(1-ease(7,15,d)));
  }
  return clearance;
}

/** Remaining vertical clearance above the soles. An upper platform
 * counts only from below, including while climbing onto a lower one. */
export function overhead(l:Lanes,x:number,z:number,sole:number,r=.16){
  let low=Infinity;
  for(const a of l.decks)if(a.y>sole+.02&&insideLane(a,x,z,r))low=Math.min(low,a.y-a.h-sole);
  return low;
}
