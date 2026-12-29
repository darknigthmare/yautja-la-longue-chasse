import {
  explorationSitesV232 as sites,WAYSTATION_WIDTHS,
  type ExplorationSiteV232 as Site,
} from '../systems/homeworldExplorationV232';
import {riverBed} from './exoRelief';
import art from '../data/homeworldTraversalSiteArtV236.json' with {type:'json'};
import {sampleTerrainV231} from '../systems/homeworldTerrainV231';
import {MILE_ZERO,openPoint,U,type XZ} from './regionalLand';

function build(site:Site,i:number){
  const at=openPoint(site),approach=site.approach.map(openPoint);
  const target=approach.at(-2)??MILE_ZERO;
  const shape=art.assets[site.spriteId as keyof typeof art.assets];
  const width=U*(shape?.drawWidthWorld??WAYSTATION_WIDTHS[site.region]);
  const angle=Math.atan2(at.x-target.x,target.z-at.z);
  const a=Math.cos(angle),b=Math.sin(angle);
  const depth=width*(site.kind==='camp'?.64:site.kind==='cache'?.49:.54);
  const height=width*(site.kind==='camp'?.92:site.kind==='cache'?.537:site.kind==='archive'?1.16:.91);
  // The unprojected point is where the player stands to interact.
  // Place the front support behind it and keep the approach clear.
  const back=depth*.5+.71;
  const center={x:at.x+back*b,z:at.z-back*a};
  const elevation=sampleTerrainV231(site).elevation*U;
  return {site,at,center,width,depth,height,angle,a,b,back,approach,elevation,i};
}
export type Station=ReturnType<typeof build>;
export const stations=sites().map(build);
export const byStation=new Map(stations.map(q=>[q.site.id,q]));
const scale=24;
const index=new Map<number,Station[]>();
const code=(x:number,z:number)=>Math.floor(x/scale)*512+Math.floor(z/scale);
for(const s of stations){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const k=code(s.at.x,s.at.z)+512*i+j;
    const batch=index.get(k);if(batch)batch.push(s);else index.set(k,[s]);
  }
}
const sq=(a:number,b:number)=>a*a+b*b;
export function nearStation(x:number,z:number,range=7){
  const entries=index.get(code(x,z));
  if(!entries)return;
  for(const s of entries)if(sq(x-s.at.x,z-s.at.z)<=range*range)return s;
}
export function approachClear(x:number,z:number,r:number){
  const n=r+6,n2=n*n;
  for(const s of stations)for(const p of s.approach)if(sq(x-p.x,z-p.z)<n2)return false;
  return true;
}
const smooth=(t:number)=>t*t*(3-2*t);
export function stationSurface(x:number,z:number,h:number,foundation:readonly number[],water:number){
  const list=index.get(code(x,z));if(!list)return h;
  let closest=1,gradeHeight=h;
  for(const s of list){
    // Avoid discontinuities at the edges of terraces and at crossings
    // with an older landscape. Keep the final 2.5 m of every ramp clear.
    const u=(x-s.at.x)*s.a+(z-s.at.z)*s.b;
    if(Math.abs(u)>9)continue;
    const v=(z-s.at.z)*s.a-(x-s.at.x)*s.b;
    if(v< -10||v>23)continue;
    const d=Math.hypot(u,Math.min(v+s.back,0)+Math.max(v-16,0));
    const k=Math.max(0,Math.min(1,(d-2.85)/4.15));
    if(k>=closest)continue;
    const grade=Math.max(0,Math.min(1,(v-.3)/13.1));
    const ref=foundation[s.i]+s.elevation*(1-smooth(grade))+riverBed(water);
    if(k===0)return ref;
    closest=k;gradeHeight=ref;
  }
  return closest===1?h:gradeHeight+(h-gradeHeight)*smooth(closest);
}
function clearance(p:XZ,q:Station){
  const dx=p.x-q.center.x,dz=p.z-q.center.z;
  return Math.max(Math.abs(q.a*dx+q.b*dz)-q.width*.46,Math.abs(q.a*dz-q.b*dx)-q.depth*.5);
}
export function aboveStation(x:number,z:number){
  const q=nearStation(x,z);
  if(!q||clearance({x,z},q)>0)return 0;
  return q.height;
}
export function stationContact(from:XZ,to:XZ){
  const q=nearStation(to.x,to.z);
  if(!q)return false;
  const d=clearance(to,q);
  return d<.35&&d<clearance(from,q);
}
