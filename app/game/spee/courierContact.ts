import {V,add,sub,dot,unit,norm,clamp} from './starCatalog';
import {betweenFrames,hullContact,shipPoint,shipLocal,type ShotFrame} from './shotFrame';
import {courier,towDistance,towTime} from './wreckOrbit';
import type {Vec3} from './solar';
import type {SpaceLog} from './space';

/** Longitudinal sections of the courier in metres. The collar, central hull,
 * outer vanes and nozzles have separate radii. Sweep these against the
 * actual player mesh. Its reference point can trail an impacting wing
 * by 300 metres and a boosted ship can cross a wreck within one tick. */
const sections:{point:Vec3;radius:number}[]=[];
const zone=(x:number,y:number,z:number,radius:number)=>sections.push({point:V(x,y,z),radius});
zone(0,1.58,17.4,3.04);
zone(0,.66,-17.65,3.6);
for(const z of [-13,-7,0,7,12.6]){
  zone(0,1.08,z,Math.abs(z)>11?4.95:5.74);
  for(const s of [-1,1]){
    zone(s*6.66,1.36,z,Math.abs(z)>11?4.45:5.04);
    zone(s*(z===-13?10.3:12.52),1.25,z,z<0?2.54:3.18);
  }
}
for(const s of [-1,1]){
  zone(s*16.05,2.52,10.87,2.2);
  zone(s*12.52,1,15.46,2.55);
}
const mix=(a:Vec3,b:Vec3,t:number)=>add(a,sub(b,a),t);
export function separateCourier(log:SpaceLog,hull:string,before:ShotFrame|undefined,travel:number,dt:number){
  const f=log.interstellar,w=courier(log);
  if(!f||!w||!before||w.tender>=towTime||f.leg||log.boarding||f.mode==='docked')return;
  const now=towDistance(w);
  const a=add(w.position,w.forward,travel),b=add(w.position,w.forward,now);
  const from=sub(before.position,a),delta=sub(sub(f.position,b),from);
  const closest=add(from,delta,clamp(-dot(from,delta)/(dot(delta,delta)||1),0,1));
  if(norm(closest)>(f.skiff?56:420))return;

  let first=Infinity,normal=V(),overlap=0;
  for(const {point,radius} of sections){
    const origin=shipPoint(w,point),start=add(origin,w.forward,travel),end=add(origin,w.forward,now);
    const hit=hullContact(f.skiff?hull:'carrier',before,f,start,end,radius);
    if(!hit||hit.fraction>=first)continue;
    const t=hit.fraction,p=betweenFrames(before,f,t);
    const local=shipLocal(p,mix(start,end,t));
    const gap=sub(hit.local,local),d=norm(gap);
    const axis=d>.00001?unit(sub(shipPoint(p,gap),p.position)):mulBack(delta,p.forward);
    // A tangent or an outward movement must let the pilot disengage.
    if(t===0&&d>=radius-.003&&dot(delta,axis)>0)continue;
    normal=axis;overlap=Math.max(0,radius-d);first=t;
  }
  if(first>1)return;
  const frame=betweenFrames(before,f,first);
  const drift=dot(w.forward,normal)*(now-travel);
  Object.assign(f,frame);
  f.position=add(frame.position,normal,overlap+.012+Math.max(0,drift*(1-first)));
  const impulse=dot(f.velocity,normal)-drift/Math.max(.00001,dt);
  if(f.mode==='boost'||norm(f.velocity)>3000){f.velocity=V();f.mode='coast';}
  else if(impulse<0)f.velocity=add(f.velocity,normal,-1.12*impulse);
  f.warning='Contact avec le courrier · Visez le sas arrière';
  return true;
}
function mulBack(delta:Vec3,fallback:Vec3){
  return sub(V(),norm(delta)>1e-6?unit(delta):fallback);
}
