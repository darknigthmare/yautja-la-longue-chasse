import {vaults} from './trainSheds.ts';
import type {City,GroundPoint} from './osm.ts';

// A ridge inferred from a cut polygon or a courtyard would close streets
// and courtyards. Limit pitched roofs to near-rectangular surveyed walls.
type House=City['buildings'][number];
export function ridge({roofShape,roofHeight,ring,holes,height,minHeight=0}:House){
  if(!roofShape||roofShape==='flat'||holes.length||ring.length!==4)return;
  const length=(a:GroundPoint,b:GroundPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
  for(let i=0;i<4;i++){
    const a=ring[i],b=ring[(i+1)%4],c=ring[(i+2)%4];
    const l=length(a,b),w=length(b,c);
    if(l<1||Math.abs((b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z))>.09*l*w)return;
  }
  const i=length(ring[0],ring[1])>=length(ring[1],ring[2])?0:1;
  const a=ring[i],b=ring[i+1],c=ring[i+2],d=ring[(i+3)%4];
  const width=length(a,d),long=length(a,b);
  const rise=roofHeight??Math.min(width*.28,(height-minHeight)*.26,6);
  const inset=roofShape==='pyramidal'?.5:roofShape==='hipped'?Math.min(.5,width/(2*long)):0;
  const at=(t:number)=>({x:((a.x+d.x)*(1-t)+(b.x+c.x)*t)*.5,z:((a.z+d.z)*(1-t)+(b.z+c.z)*t)*.5});
  const left=at(inset),right=inset===.5?left:at(1-inset);
  return {a,b,c,d,left,right,rise,gable:inset===0};
}


// Interpolate exactly the split used in geometrySteps, including a slightly
// skewed rectangular footprint. The two vertical gables provide no footing.
export function roofSurface(house:House,x:number,z:number){
  if(house.shed){const {height,grade}=vaults(house.ring,house.shed,house.height).at(x,z);return {height:house.roof-house.height+house.shed.foot+height,grade};}
  const pitch=ridge(house);
  if(!pitch)return {height:house.roof,grade:0};
  const {a,b,c,d,left,right,rise}=pitch;
  const eave=house.roof-rise;
  function face(p:GroundPoint,q:GroundPoint,r:GroundPoint,qHigh=false){
    const u=q.x-p.x,v=q.z-p.z,s=r.x-p.x,t=r.z-p.z;
    const det=u*t-v*s;
    if(Math.abs(det)<1e-10)return;
    const j=((x-p.x)*t-(z-p.z)*s)/det,k=(u*(z-p.z)-v*(x-p.x))/det;
    if(j< -1e-8||k< -1e-8||j+k>1+1e-8)return;
    const h=qHigh?rise:0;
    return {height:eave+rise*k+h*j,grade:Math.hypot(h*t-rise*v,u*rise-s*h)/Math.abs(det)};
  }
  return face(a,b,right)??face(a,right,left,true)??face(c,d,left)??face(c,left,right,true)??
    face(b,c,right)??face(d,a,left)??{height:eave,grade:Infinity};
}
