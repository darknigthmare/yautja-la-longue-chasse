/** Original-game physics for one externally hauled derelict. The carrier and
 * the salvaged motorcycle have independent collision envelopes. This module
 * is not a movie-authentic CAD model or finished 1:1 art rig. */
export interface TowRigV24 {
  heading:number;
  integrity:number;
}
export interface TowPointV24 {x:number;y:number}
export const TOW_RIG_V24={
  route:'derelict-haul' as const,
  payloadKg:150 as const,
  hitchOffset:52,
  hitchToCenter:87,
  halfLength:59,
  halfWidth:25,
  yawRate:1.35,
  minimumIntegrity:35,
} as const;
const bound=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
export const angleDeltaV24=(start:number,end:number)=>
  Math.atan2(Math.sin(end-start),Math.cos(end-start));
export const signedHeadingV24=(angle:number)=>
  Math.atan2(Math.sin(angle),Math.cos(angle));
export function validTowRigV24(raw:unknown):raw is TowRigV24 {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
  const r=raw as Record<string,unknown>;
  return Object.keys(r).length===2&&Object.hasOwn(r,'heading')&&Object.hasOwn(r,'integrity')&&
    typeof r.heading==='number'&&Number.isFinite(r.heading)&&
    r.heading>=-Math.PI&&r.heading<=Math.PI&&
    typeof r.integrity==='number'&&Number.isFinite(r.integrity)&&
    r.integrity>=0&&r.integrity<=100;
}
export function followTowHeadingV24(rig:TowRigV24,vehicleHeading:number,dt:number):TowRigV24 {
  const angular=angleDeltaV24(rig.heading,vehicleHeading);
  return {...rig,heading:signedHeadingV24(
    rig.heading+bound(angular,-TOW_RIG_V24.yawRate*dt,TOW_RIG_V24.yawRate*dt))};
}
/** Hitch is behind the carrier and the trailer centre is behind its own
 * yaw axis, producing a realistic lateral sweep when the carrier turns. */
export function towPoseV24(x:number,y:number,carrierHeading:number,towHeading:number){
  const hitch={
    x:x-TOW_RIG_V24.hitchOffset*Math.cos(carrierHeading),
    y:y-TOW_RIG_V24.hitchOffset*Math.sin(carrierHeading),
  };
  const center={
    x:hitch.x-TOW_RIG_V24.hitchToCenter*Math.cos(towHeading),
    y:hitch.y-TOW_RIG_V24.hitchToCenter*Math.sin(towHeading),
  };
  const forward={x:Math.cos(towHeading),y:Math.sin(towHeading)};
  const side={x:-Math.sin(towHeading),y:Math.cos(towHeading)};
  const corners:TowPointV24[]=[];
  for(const a of [-1,1])for(const b of [-1,1])corners.push({
    x:center.x+a*TOW_RIG_V24.halfLength*forward.x+b*TOW_RIG_V24.halfWidth*side.x,
    y:center.y+a*TOW_RIG_V24.halfLength*forward.y+b*TOW_RIG_V24.halfWidth*side.y,
  });
  return {hitch,center,corners,heading:towHeading};
}
const overlaps=(pointsA:readonly TowPointV24[],pointsB:readonly TowPointV24[],axis:TowPointV24)=>{
  let minA=Infinity,maxA=-Infinity,minB=Infinity,maxB=-Infinity;
  for(const p of pointsA){const d=p.x*axis.x+p.y*axis.y;minA=Math.min(minA,d);maxA=Math.max(maxA,d);}
  for(const p of pointsB){const d=p.x*axis.x+p.y*axis.y;minB=Math.min(minB,d);maxB=Math.max(maxB,d);}
  return maxA>minB&&maxB>minA;
};
function orientedRectangleHitsBox(
  corners:readonly TowPointV24[],heading:number,
  box:{x:number;y:number;w:number;h:number},
){
  const bx=[
    {x:box.x,y:box.y},{x:box.x+box.w,y:box.y},
    {x:box.x+box.w,y:box.y+box.h},{x:box.x,y:box.y+box.h},
  ];
  const axes=[
    {x:1,y:0},{x:0,y:1},
    {x:Math.cos(heading),y:Math.sin(heading)},
    {x:-Math.sin(heading),y:Math.cos(heading)},
  ];
  return axes.every(a=>overlaps(corners,bx,a));
}
/** Right of way uses the same oriented envelope as impact. A vehicle
 * about to enter the rear sweep yields a little before contact. */
export function nearTrailerV24(pose:ReturnType<typeof towPoseV24>,p:TowPointV24,buffer=0){
  const r=30+buffer;
  return orientedRectangleHitsBox(pose.corners,pose.heading,{x:p.x-r,y:p.y-r,w:r*2,h:r*2});
}
export function towRigCollisionV24(
  x:number,y:number,carrierHeading:number,rig:TowRigV24,
  layout:{width:number;height:number;radius:number;obstacles:readonly {x:number;y:number;w:number;h:number}[]},
  npcPoints:readonly TowPointV24[]=[],
):boolean {
  const pose=towPoseV24(x,y,carrierHeading,rig.heading);
  // Trailer corners must remain within the yard; unlike the ordinary
  // vehicle's central point the full hauled body has true volume.
  if(pose.corners.some(p=>
    p.x<=layout.radius||p.x>=layout.width-layout.radius||
    p.y<=layout.radius||p.y>=layout.height-layout.radius))return true;
  if(layout.obstacles.some(ob=>orientedRectangleHitsBox(pose.corners,rig.heading,ob)))return true;
  // Traffic safety: conservative AABB around a convoy's 24-unit collision
  // zone (the rotating trailer itself is still projected by SAT).
  return npcPoints.some(p=>nearTrailerV24(pose,p));
}
export function damageTowRigV24(rig:TowRigV24,speed:number):TowRigV24 {
  return {...rig,integrity:bound(rig.integrity-Math.max(1,Math.abs(speed)*.19),0,100)};
}
