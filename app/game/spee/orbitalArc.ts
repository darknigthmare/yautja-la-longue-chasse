import type {Vec3} from './solar';
import {V,add,mul,dot,cross,unit,norm,type StarNode} from './starCatalog';
import {rotateBody,surfaceFrame,type ExoPoint} from './bodyFrame';

/** Selected local impulse, within one planet's approach sphere. The arc
 * ends in the frame that the ground WILL occupy, including spin and tilt.
 * Its radial distance never dips below either endpoint. */
export const ARC_COST=7;
export const arcSeconds=(skiff:boolean)=>skiff?5.5:6.5;

export function zenith(b:StarNode,p:ExoPoint,time:number,heading:number){
  const axes=surfaceFrame(p);
  const ahead=add(mul(axes.north,Math.cos(heading)),axes.east,Math.sin(heading));
  return {normal:rotateBody(axes.up,b,time),toward:rotateBody(ahead,b,time)};
}

type Pose={forward:Vec3;up:Vec3};
type Arc={from:Vec3;to:Vec3;arc:Vec3};
function path(a:Arc,t:number){
  const start=unit(a.from),end=unit(a.to);
  const plane=cross(start,end),length=norm(plane);
  // A coincident point or the antipode has no unique great circle.
  // Choose the plane containing the requested course at the exit.
  const side=length>1e-10?unit(plane):unit(cross(end,a.arc));
  const direction=cross(side,start);
  const angle=Math.atan2(length,dot(start,end)),u=t*t*(3-2*t);
  const sin=Math.sin(angle*u),cos=Math.cos(angle*u);
  const radial=add(mul(start,cos),direction,sin);
  const tangent=add(mul(direction,cos),start,-sin);
  const position=t===1?a.to:t===0?a.from:mul(radial,norm(a.from)*(1-u)+norm(a.to)*u);
  return {side,radial,tangent,position,end};
}
export function arcPosition(a:Arc,t:number){return path(a,t).position;}

/** Turn the hull and the chase camera together with the local horizon.
 * The pilot's own look and roll survive each parallel transport. */
export function arcFrame(a:Arc,t:number){
  const {side,radial,tangent,end}=path(a,t);
  const u=Math.min(1,Math.max(0,(t-.48)/.52)),w=u*u*(3-2*u);
  const turn=Math.atan2(dot(side,a.arc),dot(cross(side,end),a.arc))*w;
  const along=add(mul(tangent,Math.cos(turn)),side,Math.sin(turn));
  const pitch=.314+(1.49-.314)*w;
  const forward=unit(add(mul(along,Math.cos(pitch)),radial,-Math.sin(pitch)));
  const right=unit(cross(forward,radial));
  return {forward,right,up:cross(right,forward)};
}
export function carryLook(f:Pose,a:Arc,from:number,to:number){
  const before=arcFrame(a,from),after=arcFrame(a,to);
  const project=(v:Vec3)=>unit(add(add(mul(after.forward,dot(v,before.forward)),
    after.right,dot(v,before.right)),after.up,dot(v,before.up)));
  f.forward=project(f.forward);f.up=project(f.up);
}

export function synchronousStep(f:Pose&{position:Vec3;time:number;velocity:Vec3},b:StarNode,dt:number){
  const advance=(v:Vec3)=>rotateBody(rotateBody(v,b,f.time,true),b,f.time+dt);
  f.forward=unit(advance(f.forward));f.up=unit(advance(f.up));f.velocity=V();
  return advance(f.position);
}
