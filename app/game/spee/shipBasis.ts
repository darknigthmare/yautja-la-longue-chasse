import {V,add,sub,cross,dot,norm,mul,unit,clamp} from './starCatalog';
import {shotSocket} from './duelSockets';
import type {Vec3} from './solar';

export type ShotFrame={position:Vec3;forward:Vec3;up:Vec3};
export const snapshot=({position,forward,up}:ShotFrame):ShotFrame=>({position:{...position},forward:{...forward},up:{...up}});
export function shipLocal(f:ShotFrame,p:Vec3){
  const v=sub(p,f.position);
  return V(dot(v,cross(f.forward,f.up)),dot(v,f.up),-dot(v,f.forward));
}
export function shipPoint(f:ShotFrame,p:Vec3){
  return add(add(add(f.position,f.forward,-p.z),f.up,p.y),cross(f.forward,f.up),p.x);
}
export function betweenFrames(a:ShotFrame,b:ShotFrame,t:number){
  const mix=(p:Vec3,q:Vec3)=>add(p,sub(q,p),t);
  const forward=unit(mix(a.forward,b.forward));
  const up=unit(cross(cross(forward,mix(a.up,b.up)),forward));
  return {position:mix(a.position,b.position),up,forward};
}
export function socketPoint(f:ShotFrame,id:string,barrel:number){
  const [x,y,z]=shotSocket(id);
  return shipPoint(f,V(x*barrel,y,z));
}
/** Parallel transport the bank as the bow turns. Avoid snapping its roll
 * on a polar pass or flipping into firing attitude in a single tick. */
export function turnBow(f:ShotFrame,want:Vec3,limit:number){
  if(norm(want)<1e-6||limit<=0)return;
  const target=unit(want),axis=cross(f.forward,target),cosine=clamp(dot(f.forward,target),-1,1);
  if(cosine>1-1e-12)return;
  const angle=Math.min(limit,Math.acos(cosine)),s=Math.sin(angle),c=Math.cos(angle);
  const a=norm(axis)<1e-7?f.up:unit(axis);
  const rotate=(w:Vec3)=>unit(add(add(mul(w,c),cross(a,w),s),a,dot(a,w)*(1-c)));
  f.forward=rotate(f.forward);
  f.up=unit(cross(cross(f.forward,rotate(f.up)),f.forward));
}
