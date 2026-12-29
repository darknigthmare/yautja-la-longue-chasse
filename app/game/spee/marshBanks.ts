import {
  createSpeeder,speederCentre,SPEEDER_FORDS as fords,SPEEDER_QUAYS,type HunterSpeeder,
} from '../systems/hunterSpeeder';
import {U,byRegion,type XZ} from './regionalLand';

export const MARSH='luminous-marshes';
export const causeway=byRegion.get(MARSH)!;
const route=causeway.r.route;
export const waiting=Object.freeze(createSpeeder(route));
export const centre=(x:number)=>speederCentre(route,x);
export const roadPoint=(x:number,y=0)=>causeway.along({x,y:centre(x)+y});
const water=fords.map(f=>{
  const mid=(f.end+f.start)/2,p=roadPoint(mid);
  return {...f,p,mid,half:U*(f.end-f.start)/2,root:roadPoint(f.snag)};
});
/** Half widths as expected by the other rivers. The slab under the ford
 * is already at its final elevation. Floodwater covers the slab. */
export function flood(x:number,z:number){
  for(const f of water){
    if(Math.abs(x-f.p.x)>44||Math.abs(z-f.p.z)>44)continue;
    const u=(x-f.p.x)*causeway.a+(z-f.p.z)*causeway.b;
    const v=(z-f.p.z)*causeway.a-(x-f.p.x)*causeway.b;
    const d=Math.hypot(u/f.half,Math.max(0,Math.abs(v)-4)/13);
    return Math.min(9,d+Math.max(0,d-1)*11);
  }
  return 9;
}
export const moorings=Object.entries(SPEEDER_QUAYS).map(([stage,x])=>{
  const mid=roadPoint(x);
  const offset=stage==='city'?-2.44:2.44;
  return {stage,mid,offset};
});
function fixed(p:XZ){
  for(const {mid,offset} of moorings){
    if(Math.abs(p.x-mid.x)>6||Math.abs(p.z-mid.z)>6)continue;
    const u=(p.x-mid.x)*causeway.a+(p.z-mid.z)*causeway.b;
    const v=(p.z-mid.z)*causeway.a-(p.x-mid.x)*causeway.b;
    if(Math.abs(u-offset)<.61&&Math.abs(Math.abs(v)-2.82)<.61)return true;
  }
  for(const f of water){
    if(Math.abs(p.x-f.root.x)>6||Math.abs(p.z-f.root.z)>6)continue;
    const u=(p.x-f.root.x)*causeway.a+(p.z-f.root.z)*causeway.b;
    const v=((p.z-f.root.z)*causeway.a-(p.x-f.root.x)*causeway.b)*f.pass;
    if(Math.abs(u)<.79&&v<.35&&v> -3.27)return true;
  }
  return false;
}
function hull(p:XZ,s:HunterSpeeder){
  const at=causeway.passage(p.x,p.z);
  const x=(at.x-s.x)*U,y=(at.y-s.y)*U;
  return Math.hypot(Math.max(0,Math.abs(x)-1.51),y);
}
/** Keep the contact band inside the 2.53 m mounting radius. An avatar
 * loaded from an old save under a hull may always walk out of it. */
export function marshContact(from:XZ,to:XZ,parked:HunterSpeeder=waiting){
  const gap=causeway.side(to.x,to.z);
  if(gap< -16||gap>12)return false;
  if(fixed(to)&&!fixed(from))return true;
  const u=causeway.axis(to.x,to.z);
  if(Math.abs(u-(parked.x-route[0].x)*U)>2.57)return false;
  const d=hull(to,parked);
  return d<1.04&&d<hull(from,parked);
}
