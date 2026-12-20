import {osmRegion} from './osm.ts';
import {OSM_SITES,WGS84} from './geo.ts';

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

// Free flight shares one continuous shore with the Riviera building layer.
// Keep the original six clipped overrides above for older saves and missions.
const coastalSites=[{...OSM_SITES.find(s=>s.id==='monaco')!,id:'riviera'},
  ...OSM_SITES.filter(s=>['baltimore','new-york','singapore'].includes(s.id))];
const reach=96,fade=360,step=64;
function metricPort(site:typeof coastalSites[number]) {
  const {water,bounds:[w,s,e,n]}=osmRegion(site)!;
  const rad=Math.PI/180,phi=(n+s)*.5*rad;
  const q=1-WGS84.e2*Math.sin(phi)**2;
  const sx=rad*WGS84.a*Math.cos(phi)/Math.sqrt(q),sy=rad*WGS84.a*(1-WGS84.e2)/Math.pow(q,1.5);
  const stripes:Edge[][]=Array.from({length:256},()=>[]);
  const strip=(y:number)=>Math.min(255,Math.max(0,Math.floor(y*256/((n-s)*sy))));
  const bins=new Map<number,Edge[]>();
  for(const area of water)for(const ring of [area.ring,...area.holes??[]]){
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
      const x=(a-w)*sx,y=(b-s)*sy,u=(c-w)*sx,v=(d-s)*sy;
      const edge={x,y,dx:u-x,dy:v-y};
      if(v!==y)for(let j=strip(Math.min(y,v));j<=strip(Math.max(y,v));j++)stripes[j].push(edge);
      // A file boundary closes a water polygon for containment but does
      // not describe a physical quay. Never measure distance to this cut.
      if((a===c&&(a===w||a===e))||(b===d&&(b===s||b===n))||(x===u&&y===v))continue;
      for(let j=Math.floor((Math.min(y,v)-reach)/step);j<=Math.floor((Math.max(y,v)+reach)/step);j++){
        for(let i=Math.floor((Math.min(x,u)-reach)/step);i<=Math.floor((Math.max(x,u)+reach)/step);i++){
          const id=i+j*65536;
          const list=bins.get(id);
          if(list)list.push(edge);else bins.set(id,[edge]);
        }
      }
    }
  }
  function sample(lat:number,lon:number){
    const x=(Math.min(e-1e-10,Math.max(w+1e-10,lon))-w)*sx;
    const y=(Math.min(n-1e-10,Math.max(s+1e-10,lat))-s)*sy;
    const outside=Math.hypot(sx*Math.max(w-lon,lon-e,0),sy*Math.max(s-lat,lat-n,0));
    if(outside>=fade)return;
    let wet=false;
    for(const edge of stripes[strip(y)]){
      if((edge.y>y)!==(edge.y+edge.dy>y)&&x<edge.x+edge.dx*(y-edge.y)/edge.dy)wet=!wet;
    }
    let distance=reach*reach;
    const list=bins.get(Math.floor(x/step)+Math.floor(y/step)*65536);
    if(list)for(const edge of list) {
      const a=x-edge.x,b=y-edge.y,u=edge.dx,v=edge.dy;
      const t=Math.max(0,Math.min(1,(a*u+b*v)/(u*u+v*v)));
      distance=Math.min(distance,(a-t*u)**2+(b-t*v)**2);
    }
    const t=outside/fade;
    return {shore:(wet?-1:1)*Math.max(.00001,Math.sqrt(distance)),weight:1-t*t*(3-2*t)};
  }
  function edges(lat:number,lon:number) {
    const x=(lon-w)*sx,y=(lat-s)*sy;
    const list=bins.get(Math.floor(x/step)+Math.floor(y/step)*65536);
    if(!list)return [];
    return list.map(edge=>({lon:w+edge.x/sx,lat:s+edge.y/sy,
      endLon:w+(edge.x+edge.dx)/sx,endLat:s+(edge.y+edge.dy)/sy}));
  }
  return {sample,edges};
}
const localPorts=coastalSites.map(site=>{
  const [w,s,e,n]=osmRegion(site)!.bounds;
  let port:ReturnType<typeof metricPort>|undefined;
  return {w,s,e,n,get:()=>port??=metricPort(site)};
});

/** Signed WGS84 metres to an actual bank, with a skirt for blending back
 * to global shores outside the survey. Negative means water. */
export function portBank(lat:number,lon:number) {
  for(const p of localPorts) {
    if(lat<p.s-.004||lat>p.n+.004||lon<p.w-.006||lon>p.e+.006)continue;
    return p.get().sample(lat,lon);
  }
}

export function portEdges(lat:number,lon:number) {
  for(const p of localPorts) {
    if(lat<p.s-.001||lat>p.n+.001||lon<p.w-.002||lon>p.e+.002)continue;
    return p.get().edges(lat,lon);
  }
  return [];
}
