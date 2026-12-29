import * as T from 'three';
import type {ReserveWork} from './exoReserve';
import {POD} from './captiveBodies';

type Distances = readonly [near: number, middle: number];
/** Start measuring at the nearest facade. A tall rack above a visitor should not
 * lose its bottom row. Large dimensions alone do not buy a larger detail radius. */
const bands: Partial<Record<ReserveWork['kind'], Distances>> = {
  pods:[6,19], vault:[8,25], panel:[6,21], spire:[9,38], lid:[9,38], deck:[9,38],
  cradle:[8,26], coffin:[8,26], tier:[7,39], rampart:[8,53], tribune:[11,48],
  blade:[13,47], stele:[9,32], tilt:[16,59], kerb:[6,24], pyramid:[18,73],
};
export type ReserveBounds={box:T.Box3; bands:Distances; ring?:number};

/** Only for masonry of known dimensions. An angled wall's outer AABB is safe
 * for a visibility test. Its corners are empty, so never use it as a screen. */
export function reserveBounds(w:ReserveWork,at:T.Vector3,walls:T.Box3[]):ReserveBounds|undefined{
  const range=bands[w.kind];if(!range)return;
  const h=w.h!,angle=-(w.turn??0)*Math.PI/180,frame=new T.Matrix4().makeRotationY(angle).setPosition(at);
  if(w.ring){
    const R=w.ring[2],section=new T.Box3(),step=(w.to!-w.from!)/36;
    for(let i=0;i<=36;i++){
      const a=(w.from!+step*i)*Math.PI/180;
      section.expandByPoint(new T.Vector3(w.ring[0]+Math.sin(a)*R,at.y,w.ring[1]-Math.cos(a)*R));
    }
    section.expandByScalar(w.w!/2+3);section.max.y+=h;
    return {box:section,bands:range,ring:R};
  }
  if(!w.at||!Number.isFinite(h))return;
  const rx=w.w!==undefined?w.w/2:w.r!,rz=w.d!==undefined?w.d/2:w.r!;
  if(!Number.isFinite(rx+rz))return;
  const block=(x:number,y:number,z:number,a:number,b:number,c:number)=>new T.Box3(
    new T.Vector3(x-a,y-b,z-c),new T.Vector3(x+a,y+b,z+c)).applyMatrix4(frame);
  // Only fully opaque material, inset from worn edges of the actual solid boxes
  // in captiveBodies. The sliding glass and open doorways never hide anything.
  if((w.turn??0)%90===0){
    const solid=(y:number,z:number,xr:number,yr:number,zr:number)=>{
      const inset=Math.min(.34*Math.min(xr,yr,zr),.05+.012*Math.max(xr,yr,zr))+.015;
      if(inset<Math.min(xr,yr,zr))walls.push(block(0,y,z,xr-inset,yr-inset,zr-inset));
    };
    switch(w.kind){
      case 'pods':solid(h*.5-.75,-POD.deep*.5,rx,h*.5+.75,rz-POD.deep*.5);break;
      case 'vault':solid(h*.5-.7,-rz+.2,rx,h*.5+.7,.22);break;
      case 'panel':solid(h*.5-.6,0,rx,h*.5+.6,rz);break;
      case 'lid':solid(.6,0,rx,.4,rz);break;
      case 'deck':solid(h-.3,0,rx,.27,rz);break;
      case 'spire':{
        let y=-1.5;
        for(let i=0;i<6;i++){
          const tall=(h+1.5)*(i?.13:.35),scale=1-i*.13;
          solid(y+tall*.5-.3,rz*(1-scale)*(i%2?.4:-.4),rx*scale,tall*.5+.3,rz*scale);
          y+=tall;
        }
      }
    }
  }
  const pad=w.kind==='tilt'?h*.42+3:w.kind==='blade'?h*.35+2:w.kind==='pyramid'?6:
    w.kind==='pods'||w.kind==='spire'? .4:
    w.kind==='tribune'?8:w.kind==='coffin'||w.kind==='cradle'?3:1.2;
  return {box:block(0,h/2,0,rx+pad,h/2+Math.max(pad,2.25),rz+pad),bands:range};
}

/** Segment / box slab test, with no division by a parallel component. */
function crosses(eye:T.Vector3,x:number,y:number,z:number,wall:T.Box3){
  let near=0,far=1;
  for(let i=0;i<3;i++){
    const s=i===0?'x':i===1?'y':'z',a=eye[s],d=(i===0?x:i===1?y:z)-a;
    if(Math.abs(d)<1e-8){
      if(a<=wall.min[s]||a>=wall.max[s])return false;
      continue;
    }
    const l=(wall.min[s]-a)/d,r=(wall.max[s]-a)/d;
    near=Math.max(near,Math.min(l,r));far=Math.min(far,Math.max(l,r));
    if(near>=far)return false;
  }
  return true;
}

/** A single convex shadow must cover every corner. Separate walls could hide
 * all eight corners while leaving the centre in sight through a gap. */
export function screened(eye:T.Vector3,target:T.Box3,walls:readonly T.Box3[]){
  const A=target.min,B=target.max;
  for(const wall of walls){
    if(wall.intersectsBox(target)||wall.distanceToPoint(eye)<.35)continue;
    let i=0;
    for(;i<8;i++)if(!crosses(eye,i&1?A.x:B.x,i&2?A.y:B.y,i&4?A.z:B.z,wall))break;
    if(i===8)return true;
  }
  return false;
}
