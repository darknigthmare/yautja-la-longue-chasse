/** Excavated passage in metres. X east, Z south, positive heading clockwise
 * from north. The ramp and tunnel occupy a second walkable layer under the
 * surface. Geology and rendering are supplied by the host world. */
import {voxelSample,validVolume,volumeBounds,editVolume,type Volume} from './voxel.ts';
/** Only the reciprocal gallery indices are persisted. Geometry in the
 * tangent frame is rebuilt after projection or reload. */
export type Junction={gap:number;offset:number;sin:number;cos:number;draw:boolean;length:number;exit:number};
export const LINK_PITCH=.7,LINK_GAP=9,LINK_MAX=30;
export type Gallery={link?:number;junction?:Junction;x:number;z:number;heading:number;sections:number;blocked:boolean;volume?:Volume};
export const GALLERY_WIDTH=2.4; // half width
export const RAMP=12;
export const SECTION=7;
export const MAX_SECTIONS=6;
export const DEPTH=5.2;
export const GALLERY_LIMIT=16;
export const WALL_MARGIN=.39;
export const galleryLength=(g:Gallery)=>RAMP+SECTION*g.sections;
export const galleryFront=(g:Gallery)=>galleryLength(g)-(g.blocked?SECTION-2.25:0);

export function validGallery(g:Gallery){
  return !!g&&Number.isFinite(g.x)&&Number.isFinite(g.z)&&Number.isFinite(g.heading)&&
    Math.abs(g.heading)<=2*Math.PI&&typeof g.blocked==='boolean'&&
    Number.isInteger(g.sections)&&g.sections>=1&&g.sections<=MAX_SECTIONS&&
    (g.link===undefined||Number.isSafeInteger(g.link)&&g.link>=0&&!g.volume&&!g.blocked)&&
    (g.volume===undefined||!g.blocked&&validVolume(g.volume));
}
export function extendGallery(g:Gallery){
  if(g.link!==undefined||g.volume||g.blocked||g.sections>=MAX_SECTIONS)return false;
  g.sections++;
  g.blocked=g.sections===3||g.sections===5;
  return true;
}
export function galleryLocal(g:Gallery,x:number,z:number){
  const u=Math.sin(g.heading),v=Math.cos(g.heading);
  return {d:(x-g.x)*u-(z-g.z)*v,t:(x-g.x)*v+(z-g.z)*u};
}
export function galleryWorld(g:Gallery,d:number,t:number){
  const u=Math.sin(g.heading),v=Math.cos(g.heading);
  return {x:g.x+d*u+t*v,z:g.z-d*v+t*u};
}

// Join opposing arches. Each end retains its own heading, which matters
// alongside a polar crossing or a non-axial approach from a second ramp.
export function joinArches(a:Gallery,b:Gallery,draw:boolean):Junction|undefined{
  if(a.blocked||b.blocked||a.volume||b.volume)return;
  const tip=galleryWorld(b,galleryLength(b),0),q=galleryLocal(a,tip.x,tip.z);
  const gap=q.d-galleryLength(a),offset=q.t,length=Math.hypot(gap,offset);
  const cos=-Math.cos(b.heading-a.heading),sin=-Math.sin(b.heading-a.heading);
  // Walled, convex bridge. Both bores must face the gap within 20 degrees.
  if(!Number.isFinite(length)||length<5.4||length>LINK_MAX||gap<length*.94||gap*cos+offset*sin<length*.94)return;
  return {gap,offset,sin,cos,length,draw,exit:galleryLength(b)};
}
export function bridgePoint(g:Gallery,u:number,t:number){
  const j=g.junction!;
  return {d:galleryLength(g)+u*(j.gap-j.sin*t),t:t+u*(j.offset+(j.cos-1)*t)};
}
function bridgeSample(g:Gallery,d:number,t:number){
  const j=g.junction!,start=galleryLength(g),x=d-start;
  if(x<0||(x-j.gap)*j.cos+(t-j.offset)*j.sin>.001)return;
  // Inverse of the ruled strip used by GalleryMesh. At any u the two
  // rails are exactly the left and right sides of the collision section.
  let lo=0,hi=1;
  for(let i=0;i<16;i++){
    const u=(lo+hi)/2,side=(t-u*j.offset)/(1+u*(j.cos-1));
    if(u*(j.gap-j.sin*side)<x)lo=u;else hi=u;
  }
  const u=(lo+hi)/2,side=(t-u*j.offset)/(1+u*(j.cos-1));
  if(Math.abs(side)>=GALLERY_WIDTH)return;
  return {d:start+u*j.length,t:side,open:false,underground:true,floor:-DEPTH,ceiling:tunnelRoof(side)};
}
export function linkDistance(g:Gallery,d:number,t:number){
  const j=g.junction;
  if(!j)return Infinity;
  const x=d-galleryLength(g);
  const u=Math.max(0,Math.min(1,(x*j.gap+t*j.offset)/(j.length*j.length)));
  return Math.hypot(x-u*j.gap,t-u*j.offset);
}
export function exitDistance(g:Gallery,d:number){
  const j=g.junction!;
  return Math.min(d,galleryLength(g)+j.length+j.exit-d);
}

export function rampFloor(d:number){
  const r=Math.max(0,Math.min(1,d/RAMP));
  return -DEPTH*r*r*(3-2*r);
}
export function tunnelRoof(t:number){
  return -DEPTH+3.5-1.08*(t/GALLERY_WIDTH)**2;
}

/** Heights are offsets from the original terrain at (x,z). A surveyor
 * standing on top of a tunnel remains above the roof until using the ramp. */
export function gallerySample(g:Gallery,x:number,z:number,underground=false,y=-DEPTH){
  const {d,t}=galleryLocal(g,x,z);
  if(underground&&g.junction&&d>=galleryLength(g)){
    const bridge=bridgeSample(g,d,t);
    if(bridge)return bridge;
  }
  if(underground&&g.volume&&d>=galleryLength(g)){
    const cell=voxelSample(g.volume,d-galleryLength(g),t,y);
    return {d,t,open:false,underground:!!cell,floor:cell?.floor??0,ceiling:cell?.ceiling??Infinity};
  }
  const within=Math.abs(t)<GALLERY_WIDTH;
  const open=within&&d>0&&d<RAMP;
  const below=within&&underground&&d>=RAMP&&d<=galleryFront(g);
  return {d,t,open,underground:below,floor:open||below?rampFloor(d):0,
    ceiling:below?tunnelRoof(t):Infinity};
}

/** Walk substeps. Only axial passage through the portal switches layers.
 * Moving across the top of a closed roof never drops the actor through it.
 * A shoulder margin prevents contact with the tapered sides and rubble. */
export function galleryMove(g:Gallery,x:number,z:number,nextX:number,nextZ:number,underground:boolean,y=-DEPTH){
  const a=gallerySample(g,x,z,underground,y);
  const b=gallerySample(g,nextX,nextZ,a.open||a.underground,a.underground?a.floor:y);
  const inside=a.open||a.underground,enter=b.open||b.underground;
  const lip=inside!==enter&&Math.max(a.d,b.d)>.91;
  const wall=b.open&&Math.abs(b.t)>GALLERY_WIDTH-WALL_MARGIN&&b.d>.91;
  const back=b.underground&&(shoulderBlocked(g,b.d,b.t,b.floor)||Math.abs(b.floor-a.floor)>.36);
  const allowed=!(lip||wall||back);
  const at=allowed?b:a;
  return {allowed,underground:at.underground,floor:at.floor,ceiling:at.ceiling};
}

export function shoulderBlocked(g:Gallery,d:number,t:number,y:number){
  const reach=galleryLength(g);
  if(g.junction)return Math.abs(t)>GALLERY_WIDTH-WALL_MARGIN;
  if(!g.volume||d<reach-WALL_MARGIN)return Math.abs(t)>GALLERY_WIDTH-WALL_MARGIN||d>galleryFront(g)-WALL_MARGIN;
  for(let i=0;i<8;i++){
    const u=d-reach+WALL_MARGIN*Math.cos(i*Math.PI/4),v=t+WALL_MARGIN*Math.sin(i*Math.PI/4);
    if(u<0){
      if(Math.abs(v)>=GALLERY_WIDTH||Math.abs(y+DEPTH)>.36)return true;
    }else{
      const at=voxelSample(g.volume,u,v,y);
      if(!at||at.ceiling<y+2||at.floor>y+.36)return true;
    }
  }
  return false;
}
export function reachOf(g:Gallery){
  if(!g.volume)return galleryLength(g)+(g.junction?.length??0);
  const b=volumeBounds(g.volume);
  return Math.hypot(galleryLength(g)+b.length,Math.max(-b.left,b.right));
}
/** Conservative footprint in the gallery tangent frame. */
export function volumeDistance(g:Gallery,d:number,t:number){
  if(!g.volume)return Infinity;
  const b=volumeBounds(g.volume),start=galleryLength(g);
  return Math.hypot(Math.max(0,start-d,d-start-b.length),Math.max(0,b.left-t,t-b.right));
}
export type VolumeAction='carve'|'collapse'|'clear';
export function drillGallery(g:Gallery,p:{d:number;t:number;floor:number},yaw:number,pitch:number,
  action:VolumeAction,seed:number){
  if(g.link!==undefined)return 'Galeries déjà reliées';
  if(g.blocked)return 'Déblaye les gravats avant de percer';
  return editVolume(g.volume,{d:p.d-galleryLength(g),t:p.t,floor:p.floor,yaw:yaw-g.heading,pitch},seed,action);
}
