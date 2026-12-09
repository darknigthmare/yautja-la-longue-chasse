import { invertAffine, multiplyAffine, type AffineMatrix } from './hunterRig';
import { solveModularWeapon, type ModularWeaponKit, type ModularWeaponPart, type ModularWeaponPose } from './modularWeapons';

export interface WeaponInspectionBounds { x:number; y:number; width:number; height:number }
type Interval=readonly [number,number];
const product=(a:Interval,b:Interval):Interval=>{
  const values=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];
  return [Math.min(...values),Math.max(...values)];
};
const sum=(a:Interval,b:Interval):Interval=>[a[0]+b[0],a[1]+b[1]];
const trigRange=(minimum:number,maximum:number,fn:(v:number)=>number):Interval=>{
  const values=[fn(minimum),fn(maximum)];
  for(let n=Math.ceil(minimum/(Math.PI/2));n<=Math.floor(maximum/(Math.PI/2));n++)values.push(fn(n*Math.PI/2));
  return [Math.min(...values),Math.max(...values)];
};
const fromRanges=(x:Interval,y:Interval):WeaponInspectionBounds=>({x:x[0],y:y[0],width:x[1]-x[0],height:y[1]-y[0]});
const affineBounds=(bounds:WeaponInspectionBounds,m:AffineMatrix):WeaponInspectionBounds=>{
  const x:Interval=[bounds.x,bounds.x+bounds.width],y:Interval=[bounds.y,bounds.y+bounds.height];
  return fromRanges(sum(sum(product(x,[m.a,m.a]),product(y,[m.c,m.c])),[m.e,m.e]),
    sum(sum(product(x,[m.b,m.b]),product(y,[m.d,m.d])),[m.f,m.f]));
};

/** Bounds affect the inspector's camera only. Part transforms and native pixels stay unchanged. */
export function modularWeaponInspectionBounds(kit:ModularWeaponKit,pose:ModularWeaponPose={},chainCycle=false):WeaponInspectionBounds {
  const solved=solveModularWeapon(kit,pose),byId=new Map(solved.map(node=>[node.part.id,node]));
  let left=0,top=0,right=kit.width,bottom=kit.height;
  const include=(b:WeaponInspectionBounds)=>{
    left=Math.min(left,b.x);top=Math.min(top,b.y);
    right=Math.max(right,b.x+b.width);bottom=Math.max(bottom,b.y+b.height);
  };
  const attack=typeof pose.attack==='number'&&Number.isFinite(pose.attack)?Math.min(1,Math.max(0,pose.attack)):0;
  for(const node of solved){
    const radius=Math.min(kit.width,kit.height)*.008+2;
    const px=node.part.pivot.x-node.part.sourceRect.x,py=node.part.pivot.y-node.part.sourceRect.y;
    const x=Math.min(0,px-radius),y=Math.min(0,py-radius);
    const rect={x,y,width:Math.max(node.part.sourceRect.width,px+radius)-x,height:Math.max(node.part.sourceRect.height,py+radius)-y};
    if(!chainCycle){include(affineBounds(rect,node.matrix));continue;}
    // Independent joint intervals contain the entire authored cycle. They are conservative,
    // not sampled frames; the viewport therefore stays still while a chain is playing.
    let bounds=affineBounds(rect,multiplyAffine(invertAffine(node.masterMatrix),node.matrix));
    let current:typeof node|undefined=node;
    while(current){
      const part:ModularWeaponPart=current.part;
      const parent:typeof node|undefined=part.parentId?byId.get(part.parentId):undefined;
      if(part.joint.type==='chain'){
        const amplitude=Math.abs(attack*(part.joint.maximum??18));
        const clamp=(n:number)=>Math.min(part.joint.maximum??180,Math.max(part.joint.minimum??-180,n));
        const minimum=clamp(-amplitude)*Math.PI/180,maximum=clamp(amplitude)*Math.PI/180;
        const cosine=trigRange(minimum,maximum,Math.cos),sine=trigRange(minimum,maximum,Math.sin);
        const x:Interval=[bounds.x-part.pivot.x,bounds.x+bounds.width-part.pivot.x];
        const y:Interval=[bounds.y-part.pivot.y,bounds.y+bounds.height-part.pivot.y];
        bounds=fromRanges(sum(sum(product(x,cosine),product(y,[-sine[1],-sine[0]])),[part.pivot.x,part.pivot.x]),
          sum(sum(product(x,sine),product(y,cosine)),[part.pivot.y,part.pivot.y]));
      }else{
        const own=parent?multiplyAffine(invertAffine(parent.masterMatrix),current.masterMatrix):current.masterMatrix;
        bounds=affineBounds(bounds,own);
      }
      current=parent;
    }
    include(bounds);
  }
  const padding=Math.max(2,Math.min(kit.width,kit.height)*.04);
  return {x:left-padding,y:top-padding,width:right-left+padding*2,height:bottom-top+padding*2};
}
