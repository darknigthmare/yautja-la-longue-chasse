import {localities,naturalPlaces} from './earthPlaces.ts';
import {cityDistrict,streamedRegions} from './planetObstacles.ts';

export const placeKinds=['city','town','village','quarter','landmark','peak'] as const;
export type PlaceKind=typeof placeKinds[number];
/** A named place of the tiles. `fame`: in how many languages it bears a name. */
export type Place={kind:PlaceKind;name:string;lon:number;lat:number;fame:number};
export type NamedStreet={name:string;line:number[][]};
export type Mark={name:string;distance:number;offset:number};

const RAD=Math.PI/180,DEGREE=111320;
/** How far a settlement gives its name, in metres. */
const reach:Record<PlaceKind,number>={city:12000,town:5000,village:2500,quarter:1500,landmark:0,peak:0};
/** Half the width of the heading band, in radians. */
export const bandAngle=40*RAD;
const across=(lon:number)=>((lon+540)%360+360)%360-180;

/** The street underfoot, the quarter and the town of a place, as the tiles name them. */
export function namesAt(lat:number,lon:number,low:boolean){
  const sx=DEGREE*Math.cos(lat*RAD);
  const best:Partial<Record<'town'|'quarter'|'street',string>>={},score={town:Infinity,quarter:Infinity,street:22};
  for(const region of streamedRegions.values()){
    for(const p of region.places??[]){
      const limit=reach[p.kind];if(!limit)continue;
      const d=Math.hypot(across(p.lon-lon)*sx,(p.lat-lat)*DEGREE);if(d>limit)continue;
      // A city outweighs the village on its edge: distances are read against their reach.
      const slot=p.kind==='quarter'?'quarter':'town',s=d/limit;
      if(s<score[slot]){score[slot]=s;best[slot]=p.name;}
    }
    const [w,s,e,n]=region.bounds;
    if(!low||lat<s||lat>=n||lon<w||lon>=e)continue;
    for(const {name,line} of region.streets??[])for(let i=1;i<line.length;i++){
      const ax=(line[i-1][0]-lon)*sx,ay=(line[i-1][1]-lat)*DEGREE,dx=(line[i][0]-lon)*sx-ax,dy=(line[i][1]-lat)*DEGREE-ay;
      const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(ax+dx*t,ay+dy*t);
      if(d<score.street){score.street=d;best.street=name;}
    }
  }
  if(!best.town||!best.quarter){
    for(const p of localities.nearby(lat,lon)){
      if(p.distance>p.reach)continue;
      if(p.district){if(low)best.quarter??=p.name;}
      else best.town??=p.name;
    }
  }
  return best;
}
/** Name of the district for the readings and the notebook; nothing where the tiles have none. */
export function placeName(lat:number,lon:number){
  const known=cityDistrict(lat,lon);
  if(known&&!known.startsWith('OSM · '))return known;
  const {quarter,town}=namesAt(lat,lon,false);
  return quarter??naturalPlaces.at(lat,lon)?.name??town??null;
}
/** Names on the heading band: the most famous places ahead first, none over another, never the town one is in. `offset` runs from -1 (left) to 1. */
export function marksAhead(lat:number,lon:number,heading:number,agl:number,most=4):Mark[]{
  const home=namesAt(lat,lon,false).town;
  const sx=DEGREE*Math.cos(lat*RAD),found=new Map<string,Mark&{weight:number}>();
  for(const region of streamedRegions.values())for(const p of region.places??[]){
    if(p.kind==='quarter'||p.name===home)continue;
    const x=across(p.lon-lon)*sx,y=(p.lat-lat)*DEGREE,distance=Math.hypot(x,y);
    const far=(p.kind==='landmark'?250+p.fame*70:p.kind==='peak'?9000:reach[p.kind])*(1+Math.min(2,agl/1500));
    if(distance<40||distance>far)continue;
    const turn=Math.atan2(x,y)-heading,offset=Math.atan2(Math.sin(turn),Math.cos(turn))/bandAngle;
    if(Math.abs(offset)>1)continue;
    const weight=1-distance/far+p.fame/60,old=found.get(p.name);
    if(!old||old.weight<weight)found.set(p.name,{name:p.name,distance,offset,weight});
  }
  for(const p of localities.nearby(lat,lon)){
    if(p.district||p.name===home||found.has(p.name)||p.distance<Math.max(800,p.reach*.5))continue;
    const turn=Math.atan2(across(p.lon-lon)*sx,(p.lat-lat)*DEGREE)-heading;
    const offset=Math.atan2(Math.sin(turn),Math.cos(turn))/bandAngle;
    if(Math.abs(offset)>1||p.population<8000&&!p.capital)continue;
    const weight=Math.log10(1+p.population)/12-p.distance/55000;
    found.set(p.name,{name:p.name,distance:p.distance,offset,weight});
  }
  for(const p of naturalPlaces.nearby(lat,lon)){
    if(!p.feature||found.has(p.name)||p.distance<180||p.distance>Math.min(22000,2800+agl*2))continue;
    const turn=Math.atan2(across(p.lon-lon)*sx,(p.lat-lat)*DEGREE)-heading;
    const offset=Math.atan2(Math.sin(turn),Math.cos(turn))/bandAngle;
    if(Math.abs(offset)>1)continue;
    const weight=Math.min(.76,.11*Math.log2(1+p.feature.rank)+Math.max(0,p.feature.height??0)/15000)-p.distance/32000;
    found.set(p.name,{name:p.name,distance:p.distance,offset,weight});
  }
  const shown:Mark[]=[],width=(m:Mark)=>Math.min(26,m.name.length)*.012+.06;
  for(const {name,distance,offset} of [...found.values()].sort((a,b)=>b.weight-a.weight)){
    const m={name,distance,offset};
    if(shown.length>=most)break;
    if(shown.every(o=>Math.abs(o.offset-m.offset)>width(o)+width(m)))shown.push(m);
  }
  return shown.sort((a,b)=>a.offset-b.offset);
}
