import {geoToECEF,type ECEF} from './geo.ts';
import {advanceGeo,type LatLon} from './planetGeodesy.ts';

export type EarthCut=LatLon;
const radius=4,depth=1.6;

export function validCuts(value:unknown):value is EarthCut[]{
  if(!Array.isArray(value)||value.length>48)return false;
  for(const p of value){
    if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length!==2||
      !Object.hasOwn(p,'lat')||!Object.hasOwn(p,'lon')||!Number.isFinite(p.lat)||Math.abs(p.lat)>90||
      !Number.isFinite(p.lon)||p.lon< -180||p.lon>=180)return false;
  }
  return true;
}

export function cutAhead(position:LatLon&{heading:number}):EarthCut{
  const {lat,lon}=advanceGeo(position,position.heading,6);
  return {lat,lon};
}

// One latitude strip spans at least 11 m. Index only the strips that
// intersect the footprint. A query outside them needs no trigonometry.
const strip=(lat:number)=>Math.floor(lat*10000);
function index(cuts:EarthCut[]){
  const rows=new Map<number,ECEF[]>();
  const centres=cuts.map(({lat,lon})=>{
    const point=geoToECEF({lat,lon,altitude:0});
    const span=radius/110000;
    for(let i=strip(lat-span);i<=strip(lat+span);i++){
      const row=rows.get(i);
      if(row)row.push(point);
      else rows.set(i,[point]);
    }
    return {lat,lon};
  });
  return {centres,rows};
}
let field=index([]),revision=0;
export const cutRevision=()=>revision;

export function setCuts(cuts:EarthCut[]=[]):void{
  const {centres}=field;
  if(cuts.length===centres.length&&centres.every((p,i)=>p.lat===cuts[i].lat&&p.lon===cuts[i].lon))return;
  field=index(cuts);
  revision++;
}

// Save validation may recursively inspect another expedition. Never expose
// its heights or invalidate the live terrain after the check.
export function withCuts<T>(cuts:EarthCut[]|undefined,fn:()=>T):T{
  const previous=field,stamp=revision;
  try{
    setCuts(cuts);
    return fn();
  }finally{field=previous;revision=stamp;}
}

export function depthAt(lat:number,lon:number):number{
  if(!field.centres.length)return 0;
  const row=field.rows.get(strip(lat));
  if(!row)return 0;
  // A 4 m ECEF chord and the ellipsoidal arc agree to sub-millimetres,
  // including across the antimeridian and at both poles.
  const p=geoToECEF({lat,lon,altitude:0});
  let nearest=radius*radius;
  for(const q of row){
    const d2=(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2;
    if(d2<nearest)nearest=d2;
  }
  // Take the lower envelope of overlapping bowls. Zero slope at the rim.
  return depth*(1-nearest/(radius*radius))**2;
}
