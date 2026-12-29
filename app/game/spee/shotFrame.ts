import {add,sub,dot,clamp} from './starCatalog';
import {shotSkin} from './shotSkin';
import {betweenFrames,shipLocal,shipPoint,type ShotFrame} from './shipBasis';
import type {Vec3} from './solar';
export * from './shipBasis';

/** Transform BOTH endpoints into the moving hull frame. At 1,900 m/s one
 * 60-Hz tick covers 31.7 m, already longer than several of the targets.
 * Subdivide large rotations, especially on the 600 m carrier. */
export function hullContact(id:string,prev:ShotFrame,now:ShotFrame,start:Vec3,end:Vec3,radius:number){
  const length=id==='carrier'?390:24;
  const da=sub(start,prev.position),db=sub(end,now.position),path=sub(db,da);
  const closest=add(da,path,clamp(-dot(da,path)/(dot(path,path)||1),0,1));
  if(dot(closest,closest)>(length+radius)**2)return;
  const skin=shotSkin(id);
  const turn=Math.max(0,1-Math.min(dot(prev.up,now.up),dot(prev.forward,now.forward)));
  const steps=Math.min(32,Math.max(1,Math.ceil(Math.sqrt(turn*length/.12))));
  const mix=(a:Vec3,b:Vec3,t:number)=>add(a,sub(b,a),t);
  let from=shipLocal(prev,start);
  for(let i=1;i<=steps;i++){
    const t=i/steps;
    const to=i===steps?shipLocal(now,end):shipLocal(betweenFrames(prev,now,t),mix(start,end,t));
    const hit=skin.sweep(from,to,radius);
    if(hit){
      const onHull=shipPoint(now,hit.point);
      return {local:hit.point,at:onHull,fraction:(i-1+hit.fraction)/steps};
    }
    from=to;
  }
}
