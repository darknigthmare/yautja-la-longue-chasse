import {plantSite,spatialHash,surfaceFrame,type ExoPoint} from './exoTerrain';
import {mul,type StarNode} from './starCatalog';
import type {Vec3} from './solar';

const cell=10, span=36, extent=166;
export const REGION_SIZE=cell*span;
export const REGION_LIMIT=8;
export type RegionIndex={x:number;y:number;z:number};
export const regionKey=(p:RegionIndex)=>p.x+','+p.y+','+p.z;
export const regionOf=(p:Vec3)=>({
  x:Math.floor(p.x/REGION_SIZE),y:Math.floor(p.y/REGION_SIZE),z:Math.floor(p.z/REGION_SIZE),
});
const third=(n:number)=>Math.floor(n/(REGION_SIZE/3))-3*Math.floor(n/REGION_SIZE);
export const plotIndex=(p:Vec3)=>third(p.x)*9+third(p.y)*3+third(p.z);
export type HabitatSite={position:Vec3;seed:number};

// The shell adds 5 m of projection error. A 342 m window intersects
// at most two 360 m regions on each axis.
// Both rendering and simulation use these same Cartesian cells across poles.
export function nearbyRegions(p:ExoPoint,b:StarNode){
  const centre=mul(surfaceFrame(p).up,b.radius);
  const reach=extent+cell/2;
  const a=regionOf({x:centre.x-reach,y:centre.y-reach,z:centre.z-reach});
  const c=regionOf({x:centre.x+reach,y:centre.y+reach,z:centre.z+reach});
  const gap=(coordinate:number,index:number)=>Math.max(0,Math.abs(coordinate-(index+.5)*REGION_SIZE)-REGION_SIZE/2);
  const low=(i:number)=>Math.max(0,Math.abs(i+.5)-.5)*REGION_SIZE;
  const high=(i:number)=>(Math.abs(i+.5)+.5)*REGION_SIZE;
  const list:RegionIndex[]=[];
  for(let x=a.x;x<=c.x;x++)for(let y=a.y;y<=c.y;y++)for(let z=a.z;z<=c.z;z++){
    // Ignore boxes which miss the planet completely.
    if(Math.hypot(gap(centre.x,x),gap(centre.y,y),gap(centre.z,z))>reach||
       Math.hypot(low(x),low(y),low(z))>b.radius||Math.hypot(high(x),high(y),high(z))<b.radius)continue;
    list.push({x,y,z});
  }
  return list;
}
function sitesIn(start:RegionIndex,count:number,radius:number,seed:number,centre?:Vec3){
  const sites:HabitatSite[]=[];
  for(let x=start.x;x<start.x+count;x++)for(let y=start.y;y<start.y+count;y++)for(let z=start.z;z<start.z+count;z++){
    // A jittered point is at most 4 sqrt(3) metres from its cell centre.
    const d2=(cell*x+5)**2+(cell*y+5)**2+(cell*z+5)**2;
    if(d2<(radius-12)**2||d2>(radius+12)**2)continue;
    const a=cell*(x+.1+.8*spatialHash(x,y,z,seed+21));
    const b=cell*(y+.1+.8*spatialHash(x,y,z,seed+22));
    const c=cell*(z+.1+.8*spatialHash(x,y,z,seed+23));
    if(centre&&(a-centre.x)**2+(b-centre.y)**2+(c-centre.z)**2>extent**2||
       Math.abs(Math.sqrt(a*a+b*b+c*c)-radius)>cell/2)continue;
    // Signed mirror cells can share a 32-bit hash near a pole. Retain the
    // old high bits for appearance and append an independent 21-bit tag.
    const tag=Math.floor(spatialHash(x+2023,y+4321,z+1297,seed+25)*2**21);
    sites.push({position:plantSite(a,b,c,radius),seed:spatialHash(x,y,z,seed+24)+tag/2**53});
  }
  return sites;
}
export function habitatSites(centre:Vec3,radius:number,seed:number){
  const n=Math.ceil(extent/cell)+1;
  return sitesIn({x:Math.floor(centre.x/cell)-n,y:Math.floor(centre.y/cell)-n,z:Math.floor(centre.z/cell)-n},
    2*n+1,radius,seed,centre);
}
export function regionSites(index:RegionIndex,radius:number,seed:number){
  // Projection back to the sphere can cross the edge of a cell. Include
  // a one-cell margin, then assign home sites by their projected position.
  const key=regionKey(index);
  return sitesIn({x:index.x*span-1,y:index.y*span-1,z:index.z*span-1},span+2,radius,seed)
    .filter(s=>regionKey(regionOf(s.position))===key);
}
