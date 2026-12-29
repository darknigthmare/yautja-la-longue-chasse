import atlas from './data/massifs.json' with {type:'json'};
import {wrapLongitude} from './geo.ts';
import {decodeElevationGrid,earthPages} from './earthRelief2022.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import type {DemPosition} from './planetDemWindow.ts';
import type {DemDetail} from './planetDEM.ts';

const side=atlas.width,half=side>>1,count=side*side,edge=48;
const rad=Math.PI/180;
type Layer=typeof atlas.files[number];
export const sceneBytes=count*2;
const {credit,credit90,notice,notice90,license,terms}=atlas;
export const heightSources={
  credit,credit90,notice,notice90,license,terms,
  scenes:atlas.files.length,controls:atlas.files.filter(f=>f.crest).length,
  fine:atlas.files.filter(f=>f.m===3600).length,
};

// GLO-30 is PixelIsPoint. Unlike ETOPO there is no half-pixel translation.
// The longitude spacing changes with latitude and may be 2, 3 or 6 times
// the latitude spacing. Store addresses in the native integer lattice.
const sources=atlas.files.map((file,id)=>({
  ...file,id,centre:file.x/file.n-180,north:90-file.y/file.m,
  resolutionM:Math.round(111132/file.m),mx:111319*Math.cos(file.lat*rad),
  source:file.m===3600?atlas.source:atlas.secondary,
}));
type Scene=typeof sources[number];
const byDegree=new Map<number,Scene[]>();
function cell(lat:number,lon:number){
  return Math.floor(lat)*360+Math.floor(wrapLongitude(lon))+180;
}
for(const scene of sources){
  const dy=half/scene.m,dx=half/scene.n;
  for(let y=Math.floor(scene.north-dy);y<=scene.north+dy;y++){
    for(let x=Math.floor(scene.centre-dx);x<=scene.centre+dx;x++){
      const index=cell(y,x),list=byDegree.get(index);
      if(list)list.push(scene);else byDegree.set(index,[scene]);
    }
  }
}

function view(p:DemPosition){
  // Load before crossing an edge, including behind the camera. Bound the
  // look-ahead even in orbit and sort by distance to each observed rectangle.
  const approach=Math.min(47000,12000+Math.max(0,p.agl)*.35);
  const hits:{id:number;distance:number}[]=[];
  for(const s of sources){
    const y=Math.abs(s.north-p.lat);
    if(y>half/s.m+approach/110000)continue;
    const x=Math.abs(wrapLongitude(s.centre-p.lon));
    const distance=Math.max((y-half/s.m)*111132,(x-half/s.n)*s.mx);
    if(distance<approach)hits.push({id:s.id,distance});
  }
  hits.sort((a,b)=>a.distance-b.distance||a.id-b.id);
  return hits.map(p=>p.id);
}

export async function decodeScene(blob:Blob,signal:AbortSignal){
  return decodeElevationGrid(blob,signal,side,count,-23500,25000);
}
export function sceneHeight(raw:Int16Array,u:number,v:number){
  const x=Math.min(side-2,Math.floor(u)),y=Math.min(side-2,Math.floor(v));
  const dx=u-x,dy=v-y,k=y*side+x;
  const a=raw[k]+dx*(raw[k+1]-raw[k]);
  const b=raw[k+side]+dx*(raw[k+side+1]-raw[k+side]);
  return (a+dy*(b-a)+20000)/5;
}
const smooth=(t:number)=>t*t*(3-2*t);
const fromDisk=async(id:number,signal:AbortSignal)=>decodeScene(await reliefBytes(atlas.files[id],signal),signal);

// Keep the DSM as an independent observation. Only raise a missing crest
// inside its measured neighbourhood, never carve out a higher adjacent
// ridge. A correction cannot depend on which overlapping page arrived first.
function refine(list:Scene[],lat:number,lon:number,value:DemDetail){
  let anchor:Layer|undefined;
  const observed=value.height;
  for(const s of list){
    const c=s.crest;
    if(!c||!s.top)continue;
    const y=(s.lat-lat)*111132;
    if(Math.abs(y)>=c.radius)continue;
    const x=wrapLongitude(s.lon-lon)*s.mx;
    if(Math.abs(x)>=c.radius)continue;
    const d=Math.sqrt(x*x+y*y);
    if(d>=c.radius)continue;
    const target=s.top-c.grade*d;
    const next=observed+Math.max(0,target-observed)*smooth(1-d/c.radius);
    if(next>value.height){value.height=next;anchor=atlas.files[s.id];}
  }
  if(anchor)value.crest={observed,name:anchor.name,id:Number(anchor.id)};
}

export function createEarthHeights(load=fromDisk){
  const archive=earthPages(load,count,sceneBytes,undefined,view);
  function sample(lat:number,lon:number,estimate=true):DemDetail|null{
    if(!archive.hasData()||!Number.isFinite(lon)||Math.abs(lat)>90)return null;
    const list=byDegree.get(cell(lat,lon));
    if(!list)return null;
    let best:Scene|undefined,raw:Int16Array|undefined,u=0,v=0,margin=0;
    for(const s of list){
      const data=archive.page(s.id);
      if(!data)continue;
      const dy=(s.north-lat)*s.m,dx=wrapLongitude(lon-s.centre)*s.n;
      const m=half-Math.max(Math.abs(dy),Math.abs(dx));
      if(m<=margin)continue;
      margin=m;u=half+dx;v=half+dy;raw=data;best=s;
    }
    if(!best||!raw)return null;
    const weight=margin>=edge?1:smooth(margin/edge);
    const value:DemDetail={source:best.source,resolutionM:best.resolutionM,height:sceneHeight(raw,u,v),weight};
    if(estimate&&weight===1)refine(list,lat,lon,value);
    return value;
  }
  return {...archive,sample};
}

export const earthHeights=createEarthHeights();
export const updateEarthHeights=(p:DemPosition)=>hasReliefFiles()&&earthHeights.update(p);
