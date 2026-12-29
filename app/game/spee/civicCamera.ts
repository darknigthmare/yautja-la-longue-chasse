import type {HomeworldInteriorV64 as Room} from '../systems/homeworldInteriorsV64';
import {METRE as U} from './civicDoors';
import {roomLayout} from './civicFixtures';
import {furnitureHeight,chamberHeight} from './civicStone';
import type {Chamber} from './civicWalk';

const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(x,hi));
/** Clip a shoulder boom against the same walls and furniture as the walker.
 * A short boom reverts to the eye instead of entering the back of the head. */
export function chamberCamera(p:Chamber,r:Room,third:boolean,height:number,aspect:number,bob=0){
  const eye=height*.902+bob,sw=Math.sin(p.yaw),cw=Math.cos(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
  const close=()=>({x:p.x,y:eye,z:p.z,yaw:p.yaw,pitch:p.pitch,body:false});
  if(!third)return close();
  const back=height*1.51/Math.min(1,Math.max(.67,aspect*1.06));
  const arm=Math.min(.57,aspect*.46);
  const a=arm*cw-back*sw*cp,b=.41-back*sp,c=arm*sw+back*cw*cp;
  let end=1;
  const edge=(x:number,v:number,lo:number,hi:number)=>{
    if(v>1e-8)end=Math.min(end,(hi-x)/v);
    if(v< -1e-8)end=Math.min(end,(lo-x)/v);
  };
  edge(p.x,a,.35,r.width*U-.35);edge(p.z,c,.35,r.depth*U-.57);
  edge(eye,b,.38,chamberHeight(r)-.75);
  const layout=roomLayout(r);
  const block=(x1:number,z1:number,x2:number,z2:number,h:number)=>{
    let start=0,stop=end;
    function axis(x:number,v:number,lo:number,hi:number){
      if(Math.abs(v)<1e-8)return lo<=x&&x<=hi;
      const l=(lo-x)/v,t=(hi-x)/v;
      start=Math.max(start,Math.min(l,t));stop=Math.min(stop,Math.max(l,t));
      return start<=stop;
    }
    if(axis(p.x,a,x1-.201,x2+.201)&&axis(p.z,c,z1-.201,z2+.201)&&axis(eye,b,-1,h+.20))end=start;
  };
  for(const q of layout.objects)block(q.left*U,q.top*U,q.right*U,q.bottom*U,furnitureHeight(q.kind));
  for(const n of layout.people)block(n.x*U-.39,n.y*U-.29,n.x*U+.39,n.y*U+.29,2.52);
  if(end*back<height*.426||end*back<height*.63&&Math.abs(p.pitch)>.44)return close();
  // Keep the eye on the shoulder when the back wall is close. Only move
  // sideways along an already checked short arm.
  if(end<.85){
    const from=end,extra=arm*(1-end);
    const reach=clamp(Math.min((r.width*U-.35-(p.x+end*a))/.57,(p.x+end*a-.35)/.57,
      (r.depth*U-.35-(p.z+end*c))/.57,(p.z+end*c-.35)/.57),0,1);
    const dx=cw*extra*reach,dz=sw*extra*reach;
    const free=layout.objects.every(q=>furnitureHeight(q.kind)<eye+end*b-.22||
      p.x+end*a+dx<q.left*U-.22||p.x+end*a+dx>q.right*U+.22||p.z+end*c+dz<q.top*U-.22||p.z+end*c+dz>q.bottom*U+.22);
    if(free&&reach>.22)return {x:p.x+from*a+dx,y:eye+from*b,z:p.z+from*c+dz,yaw:p.yaw,
      pitch:clamp(p.pitch-.128*cp,-1.37,1.24),body:true};
  }
  return {x:p.x+end*a,y:eye+end*b,z:p.z+end*c,yaw:p.yaw,
    pitch:clamp(p.pitch-.128*cp,-1.37,1.24),body:true};
}
