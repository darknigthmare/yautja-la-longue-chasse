import type {Vector3} from 'three';
import {cityDoors,type CitySpot} from './civicDoors';

// The street model includes the bronze frame, projecting lintel, seal
// and waypoint in front of the solid building. The capital is a tangent
// plane. Project the boom into that plane before clipping it.
const gates=cityDoors.map(d=>({
  at:d.front,s:Math.sin(d.angle),c:Math.cos(d.angle),
  half:(d.hall?2.75:2.1)+.26,
  // Keep the near plane and the corners of a wide lens in the clear.
  front:Math.max(.82,(d.hall?.46:.31)+.42-d.face)+.24,
  top:(d.hall?6.1:4.7)+.24,
}));
const eye=1.88;
/** Safe fraction of the offset from head to camera. Catch an oblique
 * crossing even when both endpoints are outside the portal. */
export function streetLimit(p:CitySpot,cam:CitySpot&{y:number},yaw:number,up:number){
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const x=cam.x*co+cam.z*si,z=cam.z*co-cam.x*si,dy=cam.y-eye;
  let stop=1;
  for(const g of gates){
    const u=p.x-g.at.x,v=p.z-g.at.z;
    if(Math.abs(u)>Math.abs(x)+6||Math.abs(v)>Math.abs(z)+6)continue;
    const wide=u*g.c+v*g.s,front=u*g.s-v*g.c;
    const side=x*g.c+z*g.s,away=x*g.s-z*g.c;
    if(front<-.3||front>g.front&&away>=0)continue;
    // The seal extends into walkable space. Looking at the building
    // from right beside it must still allow the view to back away.
    if(front<=g.front&&away>=0&&Math.abs(wide)<=g.half)continue;
    let a=0,b=stop;
    if(Math.abs(side)<1e-8){
      if(Math.abs(wide)>g.half)continue;
    }else{
      const k=(-g.half-wide)/side,h=(g.half-wide)/side;
      a=Math.max(a,Math.min(k,h));b=Math.min(b,Math.max(k,h));
    }
    if(Math.abs(away)<1e-8){
      if(front>g.front)continue;
    }else{
      const k=(-.31-front)/away,h=(g.front-front)/away;
      a=Math.max(a,Math.min(k,h));b=Math.min(b,Math.max(k,h));
    }
    if(a>b||Math.min(eye+a*dy,eye+b*dy)+up>g.top)continue;
    stop=a;
  }
  return stop;
}
/** Retract immediately and restore the requested shoulder gradually,
 * independently of frame rate. Never write the player's camera setting. */
export class StreetCamera{
  private reach=Infinity;
  release(){this.reach=Infinity;}
  clip(p:CitySpot,cam:Vector3,yaw:number,up:number,dt:number,still=false){
    const limit=streetLimit(p,cam,yaw,up),length=Math.hypot(cam.x,cam.y-eye,cam.z);
    const safe=length*limit;
    if(limit===1&&!Number.isFinite(this.reach))return false;
    this.reach=still||safe<=this.reach?safe:this.reach+(safe-this.reach)*(1-Math.exp(-11*dt));
    if(limit===1&&length-this.reach<.005)this.release();
    if(this.reach<1.38){cam.set(0,eye,0);return true;}
    if(length>this.reach){
      const k=this.reach/length;
      cam.set(cam.x*k,eye+(cam.y-eye)*k,cam.z*k);
    }
    return false;
  }
}
