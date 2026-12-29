import type {Survey} from './streamedRegions.ts';
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {wrapLongitude} from './geo.ts';
import type {Bore} from './tunnelPlaces.ts';

type XY=[number,number];
export type Passage='road'|'rail'|'walk'|'tram'|'metro';
export type End=LatLon & {open:boolean;edge:boolean};
export type Tube={kind:Passage;width:number;layer:number;path:LatLon[];first:End;last:End};
const pages=new WeakMap<Survey,Tube[]>();
export const tubesOf=(survey:Survey)=>pages.get(survey)??[];
export function retainTunnels(from:Survey,to:Survey){
  const list=pages.get(from);
  if(list)pages.set(to,list);
}

/** A buffered vector tile can include the first metres of its neighbour.
 * Retain only the owned section. Crossing the border is never a portal. */
export function traceTunnels(survey:Survey,bores:readonly Bore[],open:ReadonlySet<string>,geo:(xy:XY)=>XY,
  clip:(a:XY,b:XY)=>[XY,XY]|null){
  const found:Tube[]=[];
  const point=(xy:XY)=>{const [lon,lat]=geo(xy);return {lat,lon:wrapLongitude(lon)};};
  const equal=(a:XY,b:XY)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])<1e-10;
  const end=(p:XY,from:XY):End=>({...point(p),open:equal(p,from)&&open.has(from[0]+':'+from[1]),
    edge:p.some(v=>Math.abs(v)<1e-10||Math.abs(1-v)<1e-10)});
  let posts=0;
  for(const bore of bores){
    const {line,width,layer=-1,kind=bore.rail?'rail':'road'}=bore;
    let section:XY[]=[];
    const keep=()=>{
      if(section.length>1&&posts<=8192)found.push({kind,width,layer,path:section.map(point),
        first:end(section[0],line[0]),last:end(section.at(-1)!,line.at(-1)!)});
      section=[];
    };
    for(let i=1;i<line.length&&posts<=8192;i++){
      const cut=clip(line[i-1],line[i]);
      if(!cut){keep();continue;}
      const [a,b]=cut;
      if(equal(a,b))continue;
      if(section.length&&!equal(a,section.at(-1)!))keep();
      if(!section.length)section.push(a);
      section.push(b);posts++;
    }
    keep();
    if(posts>8192)break;
  }
  if(found.length)pages.set(survey,found);
}

type Way={tube:Tube;back:boolean;index:number;enter:End;leave:End};
export type Link={lat:number;lon:number;heading:number;distance:number};
export type PassagePath={key:string;kind:Passage;width:number;points:Link[];length:number};

function assemble(legs:Way[]):PassagePath|undefined{
  const path:LatLon[]=[];
  let width=Infinity;
  for(const {tube,back} of legs){
    width=Math.min(width,tube.width);
    const line=back?tube.path.toReversed():tube.path;
    for(let i=path.length?1:0;i<line.length;i++)path.push(line[i]);
  }
  // Suppress sub-metre quantisation noise but keep both surveyed endpoints.
  const points:Link[]=[];
  let distance=0,last=path[0],heading=0;
  for(let i=1;i<path.length;i++){
    const step=inverseGeo(last,path[i]);
    if(step.metres<(i===path.length-1?.04:.28))continue;
    if(points.length&&Math.cos(heading-step.heading)<-.18)return;
    heading=step.heading;
    points.push({...last,distance,heading});distance+=step.metres;
    last=path[i];
  }
  if(distance<6||!Number.isFinite(distance)||points.length>4096)return;
  points.push({...last,distance,heading});
  const kind=legs[0].tube.kind;
  return {key:kind+'/'+legs[0].enter.lat+'/'+legs[0].enter.lon+'/'+last.lat+'/'+last.lon,
    kind,width,points,length:distance};
}

// A crossing in plan is not a junction. Only join *ends*, with the same
// type and underground level. At tile edges two independent z14 roundings
// may differ by just over a metre. Do not fuse parallel tubes within a tile.
export function passages(p:LatLon,tiles:readonly Tube[][]){
  const exits:PassagePath[]=[],starts:Way[]=[],joints=new Map<string,Way[]>();
  const scale=111320*Math.cos(p.lat*Math.PI/180);
  const cell=(a:LatLon)=>[Math.floor(wrapLongitude(a.lon-p.lon)*scale/2),Math.floor((a.lat-p.lat)*55000)];
  const key=(w:Way,x:number,y:number)=>[w.tube.kind,w.tube.layer,x,y].join('/');
  for(const [index,list] of tiles.entries())for(const tube of list)for(const back of [false,true]){
    const enter=back?tube.last:tube.first,leave=back?tube.first:tube.last;
    const w={tube,back,index,enter,leave},[x,y]=cell(enter);
    const k=key(w,x,y);
    let list=joints.get(k);
    if(!list)joints.set(k,list=[]);
    if(list.length<12)list.push(w);
    if(enter.open&&Math.max(Math.abs(x),Math.abs(y))<=5&&inverseGeo(p,enter).metres<8)starts.push(w);
  }
  let budget=640;
  function follow(legs:Way[]){
    if(--budget<0||legs.length>128||exits.length>=12)return;
    const w=legs.at(-1)!,end=w.leave;
    if(end.open){
      if(inverseGeo(legs[0].enter,end).metres<4)return;
      const path=assemble(legs);
      if(path)exits.push(path);
      return;
    }
    const [x,y]=cell(end);
    for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++){
      for(const next of joints.get(key(w,a,b))??[]){
        if(legs.some(l=>l.tube===next.tube))continue;
        const across=w.index!==next.index&&end.edge&&next.enter.edge;
        if(inverseGeo(end,next.enter).metres>(across?1.15:.05))continue;
        follow([...legs,next]);
      }
    }
  }
  for(const way of starts)follow([way]);
  return exits;
}

export function linkAt(path:PassagePath,distance:number){
  const posts=path.points;
  let a=0,b=posts.length-1;
  while(b-a>1){
    const k=(a+b)>>>1;
    if(posts[k].distance<=distance)a=k;else b=k;
  }
  const link=posts[a];
  const d=distance-link.distance;
  const step=advanceGeo(link,link.heading+(d<0?Math.PI:0),Math.abs(d));
  return {lat:step.lat,lon:step.lon,heading:link.heading,index:a};
}

/** Round the view direction through a join, without moving the geographic
 * centreline. The transition fits even the shortest leg of the route. */
export function passageHeading(path:PassagePath,distance:number){
  const at=linkAt(path,distance),posts=path.points;
  const ahead=posts[at.index+1].distance-distance,behind=distance-posts[at.index].distance;
  const i=ahead<behind?at.index+1:at.index;
  if(i<1||i>=posts.length-1)return at.heading;
  const joint=posts[i];
  const radius=Math.min(path.width*1.6,(joint.distance-posts[i-1].distance)/2,(posts[i+1].distance-joint.distance)/2);
  if(Math.abs(distance-joint.distance)>=radius)return at.heading;
  const start=posts[i-1].heading,t=(distance-joint.distance+radius)/(2*radius);
  const delta=joint.heading-start;
  return start+Math.atan2(Math.sin(delta),Math.cos(delta))*t*t*(3-2*t);
}
