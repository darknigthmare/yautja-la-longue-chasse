import type {ExoPoint} from './exoTerrain';

type Sample=[lat:number,lon:number,depth:number];
export type ExoDig=ExoPoint&{system:string;body:string;depth:number;samples?:Sample[]};
export const DIG_LIMIT=128;
export const SAMPLES=32;
export const CUT_RADIUS=4.2;
const reach=48;
const rad=Math.PI/180;
type Hole={x:number;y:number;z:number;depth:number};
function xyz(p:ExoPoint,r:number){
  const u=p.lat*rad,v=p.lon*rad,c=Math.cos(u)*r;
  return {x:c*Math.sin(v),y:Math.sin(u)*r,z:c*Math.cos(v)};
}
function metres(a:ExoPoint,b:ExoPoint,r:number){
  const p=xyz(a,r),q=xyz(b,r);
  return Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
}
function precise(d:ExoDig){
  return [d,...d.samples?.map(([lat,lon,depth])=>({lat,lon,depth,system:d.system,body:d.body}))??[]];
}
export function digsOn(sites:readonly ExoDig[]|undefined,system:string|undefined,body:string){
  return sites?.filter(d=>d.body===body&&(!system||d.system===system)).flatMap(precise)??[];
}
export function digCount(sites?:readonly ExoDig[]){
  return sites?.reduce((n,d)=>n+1+(d.samples?.length??0),0)??0;
}
export function digDepth(d:ExoDig){
  return d.depth+(d.samples?.reduce((n,p)=>n+p[2],0)??0);
}
export function validCluster(d:ExoDig,radius:number){
  const points=d.samples;
  if(points===undefined)return true;
  if(!Array.isArray(points)||!points.length||points.length>=SAMPLES)return false;
  const seen:ExoPoint[]=[d];
  for(const s of points){
    if(!Array.isArray(s)||s.length!==3||!s.every(Number.isFinite)||Math.abs(s[0])>90||
      Math.abs(s[1])>180||![2,4,6].includes(s[2]))return false;
    const p={lat:s[0],lon:s[1]};
    if(seen.some(q=>{const gap=metres(q,p,radius);return gap<.8499||gap>reach;}))return false;
    seen.push(p);
  }
  return true;
}

/** One stroke is all-or-nothing. The first point of each cluster is still a
 * valid pre-v21 bore. Distances use Earth-centred style 3D chords in the
 * local planet frame. A trench may cross a pole or the date line. */
export function editSites(original:readonly ExoDig[]|undefined,system:string,body:string,radius:number,
  points:readonly ExoPoint[],fill=false){
  if(body==='earth'||!points.length)return;
  const next=original?.slice()??[],marks:ExoPoint[]=[];
  let delta=0,deepest=0;
  for(const pt of points){
    let target=-1,part=-1,group=-1,gap=fill?2.36:.85;
    for(const [j,d] of next.entries()){
      if(d.system!==system||d.body!==body||metres(d,pt,radius)>reach+gap)continue;
      const cluster=precise(d);
      let fits=cluster.length<SAMPLES;
      for(const [k,q] of cluster.entries()){
        const distance=metres(q,pt,radius);
        if(distance>reach)fits=false;
        if(distance<gap){target=j;part=k;gap=distance;}
      }
      if(group<0&&fits)group=j;
    }
    const index=target<0?group:target;
    if(target<0&&fill)continue;
    if(index<0){
      if(next.length>=DIG_LIMIT)return;
      next.push({lat:pt.lat,lon:pt.lon,system,body,depth:2});
      marks.push({lat:pt.lat,lon:pt.lon});delta++;deepest=Math.max(deepest,2);continue;
    }
    const d=next[index],cluster:Sample[]=[[d.lat,d.lon,d.depth],...(d.samples??[])];
    if(target<0){
      marks.push({lat:pt.lat,lon:pt.lon});cluster.push([pt.lat,pt.lon,2]);deepest=Math.max(deepest,2);
    }else{
      const [lat,lon,n]=cluster[part];
      if(!fill&&n>=6)continue;
      marks.push({lat,lon});
      const depth=n+(fill?-2:2);
      if(depth===0)cluster.splice(part,1);else cluster[part]=[lat,lon,depth];
      deepest=Math.max(deepest,depth);
    }
    delta++;
    if(!cluster.length){next.splice(index,1);continue;}
    const [[lat,lon,depth],...samples]=cluster;
    next[index]={system,body,lat,lon,depth,...samples.length&&{samples}};
  }
  return {next,delta,deepest,marks};
}

/** Pre-bin by 16 m ECEF cells, including every touched neighbour. Sampling
 * a rendered vertex is independent of edits on distant continents. */
const width=16;
const cell=(v:number)=>Math.floor(v/width);
const key=(x:number,y:number,z:number)=>x+','+y+','+z;
const none=()=>0;
function build(list:Hole[]){
  const grid=new Map<string,Hole[]>();
  if(list.length>12)for(const h of list)
    for(let i=cell(h.x-CUT_RADIUS);i<=cell(h.x+CUT_RADIUS);i++)
      for(let j=cell(h.y-CUT_RADIUS);j<=cell(h.y+CUT_RADIUS);j++)
        for(let k=cell(h.z-CUT_RADIUS);k<=cell(h.z+CUT_RADIUS);k++){
          const id=key(i,j,k),bucket=grid.get(id);
          if(bucket)bucket.push(h);else grid.set(id,[h]);
        }
  let ix=NaN,iy=NaN,iz=NaN,local:Hole[]|undefined=list;
  return function cut(x:number,y:number,z:number){
    if(grid.size){
      const i=cell(x),j=cell(y),k=cell(z);
      if(i!==ix||j!==iy||k!==iz){ix=i;iy=j;iz=k;local=grid.get(key(i,j,k));}
    }
    if(!local)return 0;
    let depth=0;
    for(const h of local){
      const dx=x-h.x;
      if(Math.abs(dx)>=CUT_RADIUS)continue;
      const r2=(dx*dx+(y-h.y)**2+(z-h.z)**2)/CUT_RADIUS**2;
      if(r2<1)depth=Math.max(depth,h.depth*(1-r2)**2);
    }
    return depth;
  };
}
const pages=new WeakMap<readonly ExoDig[],{body:string;system?:string;radius:number;size:number;cut:ReturnType<typeof build>}>();
export function digField(sites:readonly ExoDig[],system:string|undefined,body:string,radius:number){
  if(!sites.length||body==='earth')return none;
  const old=pages.get(sites);
  if(old&&old.body===body&&old.system===system&&old.radius===radius&&old.size===sites.length)return old.cut;
  const list=digsOn(sites,system,body).map(d=>({...xyz(d,radius),depth:d.depth}));
  const cut=list.length?build(list):none;
  // Stroke edits always replace the affected array. Legacy callers may
  // still deepen individual single bores in place.
  if(sites.some(s=>s.samples))pages.set(sites,{system,body,radius,size:sites.length,cut});
  return cut;
}

// A transient effect and an invalidation hint. These keys never enter
// snapshots. A second edit before the next render falls back to a refresh.
let serial=0;
const versions=new WeakMap<readonly ExoDig[],number>();
export function digVersion(sites:readonly ExoDig[]|undefined){
  if(!sites)return 0;
  let version=versions.get(sites);
  if(version===undefined){version=++serial;versions.set(sites,version);}
  return version;
}
export type SoilImpact={from:number;to:number;marks:ExoPoint[];at:number;fill:boolean};
const impacts=new WeakMap<ExoPoint,SoilImpact>();
export function soilImpact(e:ExoPoint){return impacts.get(e);}
export function struckSoil(e:ExoPoint,impact:SoilImpact){impacts.set(e,impact);}
