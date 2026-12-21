import current from './data/land50m.json' with { type: 'json' };
import overview from '../data/earthLandNaturalEarth110mV126.json' with { type: 'json' };
import { earthLandContainsV147, type EarthLandGeoJsonV147 } from '../earthGeoReferenceV147';
import { wrapLongitude } from './geo';

// The 50 M source closes Antarctica at 89.998926° S. Extend the cap
// another 120 metres to keep the South Pole available for new sites.
const antarcticEdge=Math.min(...current.land.map(polygon=>polygon.bbox[1]));

// Natural Earth publishes closed rings, already split at the antimeridian.
// Coordinates and deltas are exact integer microdegrees. Do not shorten the
// segment across the South Pole which closes the Antarctic polygon.
function inside(ring:readonly number[],x:number,y:number) {
  let a=ring[0], b=ring[1], hit=false;
  for(let i=2;i<ring.length;i+=2){
    const dx=ring[i], dy=ring[i+1];
    if((b>y)!==(b+dy>y) && x<a+dx*(y-b)/dy) hit=!hit;
    a+=dx;
    b+=dy;
  }
  return hit;
}

export function landContains(lon:number,lat:number){
  if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lat)>90) return false;
  const x=wrapLongitude(lon)*1e6, y=lat*1e6;
  if(y<=antarcticEdge) return true;
  for(const {bbox,rings} of current.land){
    if(x<bbox[0]||y<bbox[1]||x>bbox[2]||y>bbox[3]) continue;
    if(inside(rings[0],x,y)&&!rings.slice(1).some(hole=>inside(hole,x,y))) return true;
  }
  return false;
}

/** Only for decoding a saved wgs84@ ID originally accepted by the 1:110 M mask. */
export function legacyLandContains(lon:number,lat:number){
  return earthLandContainsV147(overview as unknown as EarthLandGeoJsonV147,lon,lat);
}
