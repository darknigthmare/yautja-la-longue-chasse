import {osmRegion} from './osm.ts';
import {OSM_SITES,WGS84} from './geo.ts';
import {streamedRegions,type Survey} from './streamedRegions.ts';

// The regional water polygons already include piers and harbour walls.
// Index them in latitude strips for the large number of ground probes.
type Edge={x:number;y:number;dx:number;dy:number;kind?:Water;body?:number};
type Water='ocean'|'river'|'lake';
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
function metricPort({water,bounds:[w,s,e,n]}:Pick<Survey,'water'|'bounds'>) {
  const rad=Math.PI/180,phi=(n+s)*.5*rad;
  const q=1-WGS84.e2*Math.sin(phi)**2;
  const sx=rad*WGS84.a*Math.cos(phi)/Math.sqrt(q),sy=rad*WGS84.a*(1-WGS84.e2)/Math.pow(q,1.5);
  const stripes:Edge[][]=Array.from({length:256},()=>[]);
  const strip=(y:number)=>Math.min(255,Math.max(0,Math.floor(y*256/((n-s)*sy))));
  const bins=new Map<number,Edge[]>();
  for(const [body,area] of water.entries())for(const ring of [area.ring,...area.holes??[]]){
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
      const x=(a-w)*sx,y=(b-s)*sy,u=(c-w)*sx,v=(d-s)*sy;
      const edge:Edge={x,y,dx:u-x,dy:v-y,kind:area.kind as Water|undefined,body};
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
  /** The nearest bank in reach, also from just outside the survey. */
  function near(lat:number,lon:number){
    const x=(lon-w)*sx,y=(lat-s)*sy;
    let distance=reach*reach,kind:Water|undefined;
    for(const edge of bins.get(Math.floor(x/step)+Math.floor(y/step)*65536)??[]){
      const a=x-edge.x,b=y-edge.y,u=edge.dx,v=edge.dy;
      const t=Math.max(0,Math.min(1,(a*u+b*v)/(u*u+v*v))),d=(a-t*u)**2+(b-t*v)**2;
      if(d<distance){distance=d;kind=edge.kind;}
    }
    return {distance:Math.sqrt(distance),kind};
  }
  /** The water a point lies in. */
  function inside(lat:number,lon:number){
    const x=(lon-w)*sx,y=(lat-s)*sy;
    // Tiles lay a sea and the mouth of a river over each other: each body of water is
    // counted by itself, or the two would cancel out. Its edges follow one another here.
    let wet=false,body=-1,kind:Water|undefined,found:Water|undefined;
    for(const edge of stripes[strip(y)]){
      if(edge.body!==body){if(wet&&found!=='ocean')found=kind??'lake';wet=false;body=edge.body!;kind=edge.kind;}
      if((edge.y>y)!==(edge.y+edge.dy>y)&&x<edge.x+edge.dx*(y-edge.y)/edge.dy)wet=!wet;
    }
    return wet&&found!=='ocean'?kind??'lake':found;
  }
  /** Where two bodies of water meet there is no bank. */
  function openWater(){
    const seen=new Map<Edge,boolean>();
    const open=(edge:Edge)=>{
      let is=seen.get(edge);
      if(is===undefined){
        const l=Math.hypot(edge.dx,edge.dy),mx=edge.x+edge.dx/2,my=edge.y+edge.dy/2,nx=-edge.dy/l*.4,ny=edge.dx/l*.4;
        const at=(k:number)=>inside(s+(my+k*ny)/sy,w+(mx+k*nx)/sx);
        seen.set(edge,is=!!at(1)&&!!at(-1));
      }
      return is;
    };
    for(const [id,list] of bins)if(list.some(open))bins.set(id,list.filter(e=>!open(e)));
  }
  const outside=(lat:number,lon:number)=>Math.hypot(sx*Math.max(w-lon,lon-e,0),sy*Math.max(s-lat,lat-n,0));
  function edges(lat:number,lon:number) {
    const x=(lon-w)*sx,y=(lat-s)*sy;
    const list=bins.get(Math.floor(x/step)+Math.floor(y/step)*65536);
    if(!list)return [];
    return list.map(edge=>({lon:w+edge.x/sx,lat:s+edge.y/sy,
      endLon:w+(edge.x+edge.dx)/sx,endLat:s+(edge.y+edge.dy)/sy}));
  }
  return {sample,edges,near,inside,outside,openWater};
}
const localPorts=coastalSites.map(site=>{
  const [w,s,e,n]=osmRegion(site)!.bounds;
  let port:ReturnType<typeof metricPort>|undefined;
  return {w,s,e,n,get:()=>port??=metricPort(osmRegion(site)!)};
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

const tiles=new WeakMap<Survey,ReturnType<typeof metricPort>>();
/** Real banks of the streamed tiles, anywhere on Earth. `shore` is negative in water; `weight` falls to 0
 * over the 360 m that surround the tiles in service. */
export function tileBank(lat:number,lon:number){
  let shore=reach,kind:Water|undefined,wet:Water|undefined,away=fade,home=false;
  for(const data of streamedRegions.values()){
    const [w,s,e,n]=data.bounds;
    if(!data.hydro||lat<s-.004||lat>n+.004||(lon-w)*Math.cos(lat*Math.PI/180)<-.004||(lon-e)*Math.cos(lat*Math.PI/180)>.004)continue;
    let port=tiles.get(data);
    if(!port){tiles.set(data,port=metricPort(data));port.openWater();}
    // Half-open tiles: one owner for a point of a shared border.
    if(lon>=w&&lon<e&&lat>s&&lat<=n){home=true;wet=port.inside(lat,lon);}
    away=Math.min(away,port.outside(lat,lon));
    const bank=port.near(lat,lon);
    if(bank.distance<shore){shore=bank.distance;kind=bank.kind;}
  }
  if(!home&&away>=fade)return;
  const t=home?0:away/fade;
  return {shore:(wet?-1:1)*Math.max(.00001,shore),kind:wet??kind,home,weight:1-t*t*(3-2*t)};
}
