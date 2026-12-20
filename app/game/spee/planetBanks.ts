import {osmRegion} from './osm.ts';
import {OSM_SITES} from './geo.ts';

// The regional water polygons already include piers and harbour walls.
// Index them in latitude strips for the large number of ground probes.
type Edge={x:number;y:number;dx:number;dy:number};
function shoreMap(site:typeof OSM_SITES[number]){
  const data=osmRegion(site)!;
  const [west,south,east,north]=data.bounds;
  const lines:Edge[][]=Array.from({length:256},()=>[]);
  const strip=(lat:number)=>Math.min(255,Math.max(0,Math.floor((lat-south)*256/(north-south))));
  for(const water of data.water)for(const ring of [water.ring,...water.holes??[]]){
    for(let i=0;i<ring.length;i++){
      const [x,y]=ring[i],[u,v]=ring[(i+1)%ring.length];
      if(v===y)continue;
      const edge={x,y,dx:u-x,dy:v-y};
      for(let j=strip(Math.min(y,v));j<=strip(Math.max(y,v));j++)lines[j].push(edge);
    }
  }
  return {west,south,east,north,lines,strip};
}
const ports=OSM_SITES.filter(site=>site.id!=='vaduz').map(shoreMap);
const bins=new Map<number,typeof ports>();
for(const p of ports) {
  for(let i=Math.floor(p.west);i<=Math.floor(p.east);i++)for(let j=Math.floor(p.south);j<=Math.floor(p.north);j++){
    const key=j*360+i;
    bins.set(key,[...bins.get(key)??[],p]);
  }
}
export function coastOverride(lat:number,lon:number,original:number) {
  const regions=bins.get(Math.floor(lat)*360+Math.floor(lon));
  if(!regions)return original;
  for(const p of regions) {
    if(lat<p.south||lat>p.north||lon<p.west||lon>p.east)continue;
    let wet=false;
    for(const {x,y,dx,dy} of p.lines[p.strip(lat)]) {
      if((y>lat)!==(y+dy>lat)&&lon<x+dx*(lat-y)/dy)wet=!wet;
    }
    const border=Math.min(lat-p.south,p.north-lat,lon-p.west,p.east-lon);
    // Retain the global grade on the outer edge, rise a little on quays.
    const blend=Math.min(1,border/.0004);
    if(wet)return original*(1-blend);
    return original>0?original:blend*.005;
  }
  return original;
}

/** In a detailed port, retain surveyed quays and island holes. */
export function surveyedPort(lat:number,lon:number){
  const regions=bins.get(Math.floor(lat)*360+Math.floor(lon));
  if(regions)for(const p of regions){
    if(lat>=p.south&&lat<=p.north&&lon>=p.west&&lon<=p.east)return true;
  }
  return false;
}
