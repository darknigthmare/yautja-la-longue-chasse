import settings from '../data/earthRealtimeV1.json' with {type:'json'};
import {earthFieldTile,type EarthFieldContract,type EarthFieldDirection,type EarthFieldPoint} from '../systems/earthFieldContracts';
import {earthSites} from './earthRegister';
import {advanceGeo,type LatLon} from './planetGeodesy';
import {geoToENU} from './geo';

const regions=['Okavango','Sundarbans','Pantanal','Kimberley','Everglades','Carpates','Congo','Bornéo','Nouvelle-Guinée',
  'Kamtchatka','Namib','Tibesti','Gobi','Alang','Mustang','Altiplano','Brooks Range','Iakoutie','Norilsk','Patagonie','New York'];
export const earthAreas=regions.map((region,i)=>{
  // The narrative fixes New York. Its rendezvous on the Great Lawn is a SPEE staging choice.
  const {lat,lon}=earthSites[i]??{lat:40.782754,lon:-73.9668};
  return {id:i+1,lat,lon,region};
});
const areas=new Map(earthAreas.map(s=>[s.region,s]));
export const areaOf=(c:EarthFieldContract)=>areas.get(c.region)!;
export const fieldPace=settings.world.columnWidth/60;
const approach=24;
export type Chart={pad:LatLon;heading:number;lane:number};

/** Stay on WGS84. Heading is along the columns, positive lane to the right.
 * Test other bearings about the very same landing site before moving the pad. */
export function groundChart(c:EarthFieldContract,anchor=0):Chart{
  const area=areaOf(c),i=anchor-16;
  const n=1+Math.floor(i/4);
  const a=2.399963229728653*n;
  const {lat,lon}=i<0?area:advanceGeo(area,a,26*Math.sqrt(n)+Math.max(n-52,0)*7);
  const heading=i<0?anchor*Math.PI/8:(a+Math.PI/2*(i%4))%(2*Math.PI);
  return {pad:{lat,lon},heading,lane:c.start.lane};
}

export function dutyPoint(g:Chart,p:EarthFieldPoint,along=0,right=0){
  const u=approach+p.x*fieldPace+along,v=(p.lane-g.lane)*fieldPace+right;
  const {lat,lon}=advanceGeo(g.pad,g.heading+Math.atan2(v,u),Math.hypot(u,v));
  return {lat,lon};
}
export function localDuty(g:Chart,p:LatLon){
  const {east,north}=geoToENU({...p,altitude:0},{...g.pad,altitude:0}),s=Math.sin(g.heading),c=Math.cos(g.heading);
  return {x:(s*east+c*north-approach)/fieldPace,lane:g.lane+(c*east-s*north)/fieldPace};
}
export const cellGap=(a:{x:number;lane:number},b:EarthFieldPoint)=>Math.hypot(a.x-b.x,a.lane-b.lane)*fieldPace;
export const atCell=(a:{x:number;lane:number},b:EarthFieldPoint)=>cellGap(a,b)<=2.35;

/** A thin overlap stops GPS jitter from recording two turns at the boundary.
 * Only real steps through a shared edge advance the trace. Leaving the trail
 * never snaps the world or credits markers that were skipped in flight. */
export function crossedEdge(a:{x:number;lane:number},b:EarthFieldPoint):EarthFieldDirection|null{
  const x=a.x-b.x,y=a.lane-b.lane;
  if(Math.abs(x)>.54&&Math.abs(x)<1.5&&Math.abs(y)<=.54)return x>0?'right':'left';
  if(Math.abs(y)>.54&&Math.abs(y)<1.5&&Math.abs(x)<=.54)return y>0?'down':'up';
  return null;
}

export const neighbourSteps=[
  {x:1,lane:0,direction:'right'},{x:-1,lane:0,direction:'left'},
  {x:0,lane:-1,direction:'up'},{x:0,lane:1,direction:'down'},
] as const;
export function neighbour(c:EarthFieldContract,p:EarthFieldPoint,dir:EarthFieldDirection){
  const d=neighbourSteps.find(s=>s.direction===dir)!;
  const q={x:p.x+d.x,lane:(p.lane+d.lane) as EarthFieldPoint['lane']};
  return earthFieldTile(c,q)==='#'?null:q;
}
export function openCells(c:EarthFieldContract){
  const cells:EarthFieldPoint[]=[];
  c.tiles.forEach((s,i)=>{
    for(let x=0;x<s.length;x++)if(s[x]!=='#')cells.push({x,lane:i as EarthFieldPoint['lane']});
  });
  return cells;
}
