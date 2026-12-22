import { islesFirstPersonRayV1, normalizeIslesFirstPersonV1, type IslesFirstPersonViewV1 } from "./islesFirstPersonV1.ts";

export type IslesPresentationV1 = "isometric" | "fps-mobile" | "fps-fixed";
export interface IslesFpsActorV1 { x:number; y:number; z:number; facing:number; grounded:boolean; climbing:boolean; swimming:boolean; wading?:boolean; vx:number; vy:number; vz:number }
export interface IslesFpsContextV1 { riding?:boolean; networked?:boolean; unavailable?:boolean; placeId?:string|null }
export interface IslesFpsControlV1 { mode:IslesPresentationV1; yaw:number; pitch:number; zoom:1|2|4; post:{x:number;y:number;z:number;yaw:number;pitch:number;placeId:string|null}|null }
export interface IslesFpsTargetV1 { id:string; x:number; y:number; z:number; radius?:number; dead?:boolean }
export type IslesFpsPointV1 = {x:number;y:number;z:number};
const finite=(n:number)=>Number.isFinite(n)?n:0;
export function createIslesFpsControlV1():IslesFpsControlV1 {return {mode:"isometric",yaw:0,pitch:0,zoom:1,post:null};}
function safePost(actor:IslesFpsActorV1,context:IslesFpsContextV1):boolean {
  return actor.grounded&&!actor.climbing&&!actor.swimming&&!actor.wading&&!context.riding&&!context.networked&&!context.unavailable
    &&Math.hypot(actor.vx,actor.vz)<.25&&Math.abs(actor.vy)<.1;
}
/** A post suppresses intentions; it never restores actor coordinates after physics. */
export function selectIslesPresentationV1(current:IslesFpsControlV1,mode:IslesPresentationV1,actor:IslesFpsActorV1,context:IslesFpsContextV1={}):{state:IslesFpsControlV1;reason:string|null} {
  if(mode==="fps-fixed"&&!safePost(actor,context))return {state:current,reason:"Le poste demande un appui immobile au sol, hors transport, escalade, eau et salle en réseau."};
  const first=current.mode==="isometric"&&mode!=="isometric";
  const yaw=first?finite(actor.facing):current.yaw,pitch=first?0:current.pitch;
  return {state:{...current,mode,yaw,pitch,zoom:mode==="isometric"?1:current.zoom,
    post:mode==="fps-fixed"?{x:actor.x,y:actor.y,z:actor.z,yaw,pitch,placeId:context.placeId??null}:null},reason:null};
}
export function releaseMovedIslesPostV1(current:IslesFpsControlV1,actor:IslesFpsActorV1,context:IslesFpsContextV1={}):IslesFpsControlV1 {
  if(current.mode!=="fps-fixed"||!current.post)return current;
  const p=current.post,moved=Math.hypot(actor.x-p.x,actor.z-p.z)>.025||Math.abs(actor.y-p.y)>.1;
  if(moved||!safePost(actor,context)||(context.placeId??null)!==p.placeId)return {...current,mode:"fps-mobile",post:null};
  return current;
}
export function lookIslesFpsV1(current:IslesFpsControlV1,right:number,up:number,aspect=16/9):IslesFpsControlV1 {
  if(current.mode==="isometric")return current;
  // Three's camera looks +Z at yaw0: its visual right is -X.
  const v=normalizeIslesFirstPersonV1({yaw:current.yaw-finite(right),pitch:current.pitch+finite(up),fovDegrees:82});
  if(current.mode==="fps-fixed"&&current.post){
    const tangent=Math.tan(islesFpsViewV1(current).fovDegrees*Math.PI/360),a=Number.isFinite(aspect)?Math.max(.15,aspect):16/9;
    const limitX=Math.atan(tangent*a*.82),limitY=Math.atan(tangent*.78),post=current.post;
    const delta=Math.atan2(Math.sin(v.yaw-post.yaw),Math.cos(v.yaw-post.yaw));
    return {...current,yaw:post.yaw+Math.max(-limitX,Math.min(limitX,delta)),pitch:post.pitch+Math.max(-limitY,Math.min(limitY,v.pitch-post.pitch))};
  }
  return {...current,yaw:v.yaw,pitch:v.pitch};
}
/** Height of the eye above the feet: a diver lies flat in the water, so the eye comes down to the body within the first metre. */
export function islesFpsEyeHeightV1(bodyHeight:number,diveDepth=0):number {
  const standing=bodyHeight*.85,flat=Math.max(0,Math.min(1,diveDepth/.8));
  return standing+(Math.min(standing,.7)-standing)*flat*flat*(3-2*flat);
}
export function islesFpsViewV1(current:IslesFpsControlV1,eyeHeight=1.9):IslesFirstPersonViewV1 {
  // Optical zoom changes only the projection, never the actor or aim direction.
  const fovDegrees=2*Math.atan(Math.tan(82*Math.PI/360)/current.zoom)*180/Math.PI;
  return {yaw:current.post?.yaw??current.yaw,pitch:current.post?.pitch??current.pitch,fovDegrees,eyeHeight};
}
export function islesFpsAimViewV1(current:IslesFpsControlV1,eyeHeight=1.9):IslesFirstPersonViewV1 {return {...islesFpsViewV1(current,eyeHeight),yaw:current.yaw,pitch:current.pitch};}
/** Standard right stick. It shares the same camera/reticle path as mouse and touch. */
export function islesFpsStickLookV1(current:IslesFpsControlV1,axes:readonly number[],dt:number,aspect=16/9):IslesFpsControlV1 {
  const axis=(value:number)=>{const a=Math.max(-1,Math.min(1,finite(value)));return Math.abs(a)<=.18?0:Math.sign(a)*(Math.abs(a)-.18)/.82;};
  const delta=Math.max(0,Math.min(.05,finite(dt)));
  return lookIslesFpsV1(current,axis(axes[2])*delta*2.2,-axis(axes[3])*delta*1.8,aspect);
}
/** The reticle ray intersects the same target spheres and opaque world used by projectiles.
 * It selects a point on the ray, without rotating toward a nearby target.
 */
export function aimIslesFpsV1(feet:IslesFpsPointV1,view:IslesFirstPersonViewV1,targets:readonly IslesFpsTargetV1[],clear:(a:IslesFpsPointV1,b:IslesFpsPointV1)=>boolean,range=80):{point:IslesFpsPointV1;targetId:string|null;distance:number;hit:"range"|"terrain"|"target"} {
  const ray=islesFirstPersonRayV1(feet,view),limit=Math.max(.5,Math.min(120,finite(range))),at=(d:number)=>({x:ray.origin.x+ray.direction.x*d,y:ray.origin.y+ray.direction.y*d,z:ray.origin.z+ray.direction.z*d});
  let wall=limit,previous=ray.origin,previousDistance=0,hit:"range"|"terrain"|"target"="range";
  for(let d=Math.min(.35,limit);;d=Math.min(limit,d+.35)){
    const next=at(d);
    if(!clear(previous,next)){let lo=previousDistance,hi=d;for(let i=0;i<8;i++){const middle=(lo+hi)/2;if(clear(previous,at(middle)))lo=middle;else hi=middle;}wall=lo;hit="terrain";break;}
    if(d>=limit)break;previous=next;previousDistance=d;
  }
  let distance=wall,targetId:string|null=null;
  for(const t of targets){
    if(t.dead||![t.x,t.y,t.z].every(Number.isFinite))continue;
    const dx=t.x-ray.origin.x,dy=t.y+1-ray.origin.y,dz=t.z-ray.origin.z,r=Number.isFinite(t.radius)?Math.max(.05,t.radius!):.55;
    const along=dx*ray.direction.x+dy*ray.direction.y+dz*ray.direction.z,perpendicular=dx*dx+dy*dy+dz*dz-along*along;
    if(along<0||perpendicular>r*r)continue;
    const entry=Math.max(.02,along-Math.sqrt(Math.max(0,r*r-perpendicular))),hit=entry+Math.min(.03,r*.1);
    if(hit<distance&&clear(ray.origin,at(hit))){distance=hit;targetId=t.id;}
  }
  return {point:at(distance),targetId,distance,hit:targetId?"target":hit};
}
