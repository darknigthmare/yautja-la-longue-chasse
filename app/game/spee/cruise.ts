import { BODY, position, type Vec3 } from './solar';
import { profile } from './worlds';

// The interplanetary drive is fictional. It follows a smooth guide in J2000
// metres, with a moving destination, distinct from the Hohmann estimate.
const plus=(a:Vec3,b:Vec3,k=1)=>({x:a.x+k*b.x,y:a.y+k*b.y,z:a.z+k*b.z});
const dot=(a:Vec3,b:Vec3)=>a.x*b.x+a.y*b.y+a.z*b.z;
const length=(v:Vec3)=>Math.sqrt(dot(v,v));
const unit=(v:Vec3)=>{
  const n=length(v)||1;
  return {x:v.x/n,y:v.y/n,z:v.z/n};
};
const day=86400;
const radius=(id:string)=>BODY[id].radius+profile(id).orbit;
const curve=(s:number)=>s*s*(3-2*s);
const axis={x:0,y:0,z:1};

function route(origin:Vec3,destination:string,jd:number,from:string|null) {
  function guide(seconds:number) {
    const center=position(destination,jd+seconds/day);
    const vector=plus(center,origin,-1);
    const heading=unit(vector);
    const a=from?plus(origin,heading,radius(from)):origin;
    const b=plus(center,heading,-radius(destination));
    const delta=plus(b,a,-1), span=length(delta);
    const foot=plus(a,heading,-dot(heading,a));
    const minDistance=length(foot);
    // Bend away from the Sun on conjunctions. Also separate the guide
    // visually from a straight range measurement.
    const normal=unit(minDistance>1?foot:plus(axis,heading,-heading.z));
    const bend=Math.max(span*.045,Math.min(span*.24,BODY.sun.radius*6-minDistance));
    const point=(u:number)=>plus(plus(a,delta,u),normal,4*u*(1-u)*bend);
    const distanceTo=(u:number)=>{
      // Arc length integral for a quadratic with orthogonal displacement.
      const k=4*bend/span;
      const F=(x:number)=>.5*(x*Math.hypot(1,k*x)+Math.asinh(k*x)/k);
      return span*.5*(F(1)-F(1-2*u));
    };
    return {span,bend,point,distanceTo,distance:distanceTo(1)};
  }
  let duration=0;
  // Arrival is solved at the future epoch, including fast moving moons.
  for(let i=0;i<10;i++) duration=900+guide(duration).distance/2_500_000;
  const g=guide(duration);
  return {...g,duration,destination,jd};
}

type Course=ReturnType<typeof route>;
const cache=new Map<string,Course>();
export function course(from:string,to:string,jd:number,diversion=-1):Course {
  if(from===to||!Number.isFinite(jd)) throw new RangeError('Trajet interplanétaire invalide.');
  const key=[from,to,jd,diversion].join('/');
  let item=cache.get(key);
  if(!item) {
    const path=route(position(from,jd),to,jd,from);
    if(diversion<0) item=path;
    else {
      const t=curve(Math.min(1,diversion/path.duration));
      item=route(path.point(t),from,jd+diversion/day,null);
    }
    if(cache.size>=8) cache.delete(cache.keys().next().value!);
    cache.set(key,item);
  }
  return item;
}

export function along(path:Course,progress:number) {
  const t=curve(progress);
  const position=path.point(t), travel=path.distanceTo(t);
  const speed=6*progress*(1-progress)*Math.hypot(path.span,4*(1-2*t)*path.bend)/path.duration;
  return {position,speed,travel,total:path.distance,remaining:Math.max(0,path.distance-travel),
    duration:path.duration,eta:path.duration*(1-progress),destination:path.destination};
}
