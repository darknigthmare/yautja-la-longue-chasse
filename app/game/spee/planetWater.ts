import catalogue from './data/waterDirectory.json' with {type:'json'};
import lakes from './data/planetLakes.json' with {type:'json'};
import { WGS84, wrapLongitude } from './geo.ts';
import { planetHeight } from './planetRelief.ts';

type LakeRecord = {
  id:string; name:string; level:number|null; reservoir:boolean; alkaline:boolean;
  polygons:number[][][];
};
type Basin = Readonly<{
  id:string; name:string; level:number; referenceLevel:number; estimated:boolean;
  reservoir:boolean; alkaline:boolean;
}>;
export type InlandWater = Basin & {readonly distance:number};
type Bounds = readonly [west:number,south:number,east:number,north:number];
export type WaterPolygon = Basin & {
  readonly bbox:Bounds;
  /** Closed CRS84 rings. First longitude/latitude then deltas in microdegrees. */
  readonly rings:readonly number[][];
};

export const WATER_RANGE=2000;
const range2=WATER_RANGE**2;
const guard2=(WATER_RANGE+200)**2;
const rad=Math.PI/180;
const latitudeMargin=WATER_RANGE/110000;
const cols=720,rows=360;
const unit=1e6;
const stride=7, chunk=8;

// Keep longitudes continuous across the date line, including islands whose
// first vertex was encoded on the opposite side to the exterior ring.
function geometry(rings:readonly number[][]) {
  let count=0;
  for(const ring of rings) count+=ring.length/2-1;
  const edges=new Float64Array(count*4);
  const anchor=rings[0][0]/unit;
  let p=0;
  for(const ring of rings) {
    let x=ring[0],y=ring[1];
    let a=anchor+wrapLongitude(x/unit-anchor);
    for(let i=2;i<ring.length;i+=2) {
      const b=y/unit;
      x+=ring[i];y+=ring[i+1];
      const c=x/unit+360*Math.round((a-x/unit)/360);
      edges[p++]=a;edges[p++]=b;edges[p++]=c;edges[p++]=y/unit;
      a=c;
    }
  }

  // Flat preorder tree over consecutive groups of edges. A rejected node
  // jumps to the end of its subtree. The hot query needs no traversal stack.
  const chunks=Math.ceil(count/chunk);
  const tree=new Float64Array((2*chunks-1)*stride);
  let cursor=0;
  function branch(first:number,last:number) {
    const at=cursor;
    cursor+=stride;
    let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;
    if(last===first+1) {
      const start=first*chunk*4,end=Math.min(edges.length,last*chunk*4);
      for(let j=start;j<end;j+=2) {
        west=Math.min(west,edges[j]);east=Math.max(east,edges[j]);
        south=Math.min(south,edges[j+1]);north=Math.max(north,edges[j+1]);
      }
      tree[at+5]=start;tree[at+6]=end;
    } else {
      const mid=(first+last)>>>1;
      const left=branch(first,mid),right=branch(mid,last);
      west=Math.min(tree[left],tree[right]);south=Math.min(tree[left+1],tree[right+1]);
      east=Math.max(tree[left+2],tree[right+2]);north=Math.max(tree[left+3],tree[right+3]);
    }
    tree[at]=west;tree[at+1]=south;tree[at+2]=east;tree[at+3]=north;tree[at+4]=cursor;
    return at;
  }
  branch(0,chunks);
  const bbox:Bounds=[tree[0],tree[1],tree[2],tree[3]];
  return {rings,edges,tree,bbox,safeX:Infinity,safeY:Infinity,safeValue:Infinity};
}
type Geometry=ReturnType<typeof geometry>;

// Estimate once per lake, shared by all its pieces. A median over the
// widest component's shoreline limits the effect of an isolated high ridge or
// a single bad depth sample. Islands are deliberately excluded.
function estimatedLevel(polygons:Geometry[]) {
  let best=polygons[0],longest=-1;
  for(const polygon of polygons) {
    const [west,south,east,north]=polygon.bbox;
    const span=Math.hypot((east-west)*Math.cos((north+south)*rad/2),north-south);
    if(span>longest) {longest=span;best=polygon;}
  }
  const {edges,rings,bbox}=best,count=rings[0].length/2-1;
  const scale=Math.cos((bbox[1]+bbox[3])*rad/2);
  let length=0;
  const cumulative=new Float64Array(count);
  for(let i=0;i<count;i++) {
    const j=i*4;
    length+=Math.hypot((edges[j+2]-edges[j])*scale,edges[j+3]-edges[j+1]);
    cumulative[i]=length;
  }
  const samples:number[]=[];
  for(let i=0,edge=0;i<33;i++) {
    const distance=length*(i+.5)/33;
    while(edge<count-1&&cumulative[edge]<distance) edge++;
    const j=4*edge,start=edge?cumulative[edge-1]:0;
    const t=(distance-start)/(cumulative[edge]-start||1);
    samples.push(planetHeight(edges[j+1]+t*(edges[j+3]-edges[j+1]),edges[j]+t*(edges[j+2]-edges[j])));
  }
  return Math.round(samples.sort((a,b)=>a-b)[16]);
}

// Signed distance to the closest actual edge in a local WGS84 metric.
// The same traversal counts ray crossings for both the exterior and holes.
function signedDistance(g:Geometry,x:number,y:number,mx:number,my:number) {
  if(Math.abs(x-g.safeX)<=.001&&Math.abs(y-g.safeY)<=.001) return g.safeValue;
  const {tree,edges}=g;
  let inside=false,best=guard2+1;
  for(let at=0;at<tree.length;) {
    const w=tree[at],s=tree[at+1],e=tree[at+2],n=tree[at+3];
    if(y<s||y>=n||x>e) {
      const dx=Math.max(0,w-x,x-e)*mx,dy=Math.max(0,s-y,y-n)*my;
      if(dx*dx+dy*dy>best) {at=tree[at+4];continue;}
    }
    const end=tree[at+6];
    for(let j=tree[at+5];j<end;j+=4) {
      const a=edges[j],b=edges[j+1],c=edges[j+2],d=edges[j+3];
      if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b)) inside=!inside;
      const u=(c-a)*mx,v=(d-b)*my,px=(x-a)*mx,py=(y-b)*my;
      const t=Math.max(0,Math.min(1,(px*u+py*v)/(u*u+v*v||1)));
      const dx=px-u*t,dy=py-v*t;
      best=Math.min(best,dx*dx+dy*dy);
    }
    at+=stride;
  }
  if(best<1e-12) return 0;
  // For a saturated sample a further 200 m away from every edge, reuse
  // the exact answer within a tiny box. The farthest corner is <159 m
  // away and the metric varies by <1 m over 2.2 km up to 85° latitude.
  // One fixed slot per polygon keeps the result independent of history.
  if(best>guard2&&Math.abs(y)<85) {
    g.safeX=x;g.safeY=y;g.safeValue=inside?-WATER_RANGE:Infinity;
    return g.safeValue;
  }
  if(best>range2) return inside?-WATER_RANGE:Infinity;
  return (inside?-1:1)*Math.sqrt(best);
}

/** Construct a bounded spatial index. The runtime keeps exactly one instance.
 * The constructor is also useful for checking isolated shoreline geometries. */
export function createWaterIndex(records:readonly LakeRecord[],directory?:number[][]) {
  const heads=new Uint32Array(cols*rows);
  const pairs=[0,0];
  const polygons:WaterPolygon[]=[];
  const shapes:{g?:Geometry;basin:Basin;deep:InlandWater;pad:number;center:number}[]=[];
  for(const lake of records) {
    // All rims remain available to the global map. Only a queried basin
    // needs a collision hierarchy and unpacked edge coordinates.
    const parts=directory?undefined:lake.polygons.map(geometry);
    const referenceLevel=lake.level??(parts?estimatedLevel(parts):directory![polygons.length][0]);
    const basin:Basin={id:lake.id,name:lake.name||(lake.reservoir?'Réservoir':'Lac'),
      level:referenceLevel,referenceLevel,estimated:lake.level===null,
      reservoir:lake.reservoir,alkaline:lake.alkaline};
    const deep=Object.freeze({...basin,distance:-WATER_RANGE});
    for(let i=0;i<lake.polygons.length;i++){
      const rings=lake.polygons[i],g=parts?.[i];
      const bbox:Bounds=g?.bbox??directory![polygons.length].slice(1) as unknown as Bounds;
      polygons.push({...basin,bbox,rings});
      const [west,south,east,north]=bbox;
      const maxLat=Math.min(90,Math.max(Math.abs(south),Math.abs(north))+latitudeMargin);
      const pad=Math.min(180,latitudeMargin/Math.cos(maxLat*rad));
      const id=shapes.length;
      shapes.push({g,basin,deep,pad,center:(west+east)/2});
      const i0=Math.floor((west-pad+180)*2),i1=Math.min(i0+cols-1,Math.floor((east+pad+180)*2));
      const j0=Math.max(0,Math.floor((south-latitudeMargin+90)*2));
      const j1=Math.min(rows-1,Math.floor((north+latitudeMargin+90)*2));
      for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++) {
        const cell=j*cols+(i+cols)%cols;
        const next=pairs.length;
        pairs.push(id,heads[cell]);
        heads[cell]=next;
      }
    }
  }
  const links=Uint32Array.from(pairs);
  const recent:number[]=[];
  let bytes=0;
  const limit=5*1024**2;
  const memory=(g:Geometry)=>g.edges.byteLength+g.tree.byteLength;
  function unpack(id:number){
    const g=geometry(polygons[id].rings);
    if(memory(g)>limit)return g;
    while(recent.length&&(recent.length>=160||bytes+memory(g)>limit)){
      const old=shapes[recent.shift()!];bytes-=memory(old.g!);old.g=undefined;
    }
    recent.push(id);bytes+=memory(g);shapes[id].g=g;
    return g;
  }

  function find(lat:number,lon:number):InlandWater|null {
    if(!Number.isFinite(lat)||Math.abs(lat)>90) throw new RangeError('Latitude terrestre invalide');
    lon=wrapLongitude(lon);
    const i=Math.min(cols-1,Math.floor((lon+180)*2)),j=Math.min(rows-1,Math.floor((lat+90)*2));
    let node=heads[j*cols+i];
    if(!node) return null;
    let distance=Infinity,winner=-1,mx=0,my=0;
    while(node) {
      const id=links[node],part=shapes[id],bbox=polygons[id].bbox;
      node=links[node+1];
      if(lat<bbox[1]-latitudeMargin||lat>bbox[3]+latitudeMargin) continue;
      const x=lon+360*Math.round((part.center-lon)/360);
      if(x<bbox[0]-part.pad||x>bbox[2]+part.pad) continue;
      if(!my) {
        const phi=lat*rad,q=1-WGS84.e2*Math.sin(phi)**2;
        const radius=WGS84.a/Math.sqrt(q);
        mx=rad*radius*Math.cos(phi);
        my=rad*radius*(1-WGS84.e2)/q;
      }
      const d=signedDistance(part.g??unpack(id),x,lat,mx,my);
      // A containing basin wins over a nearby bank. Ties in overlapping
      // basins use the stable identifier, independent of file order.
      if(d<distance||d===distance&&winner>=0&&part.basin.id<shapes[winner].basin.id) {
        distance=d;winner=id;
      }
    }
    if(winner<0) return null;
    const {basin,deep}=shapes[winner];
    return distance===-WATER_RANGE?deep:{...basin,distance};
  }
  function clear(){
    for(const id of recent)shapes[id].g=undefined;
    recent.length=bytes=0;
  }
  return {find,polygons:Object.freeze(polygons),clear,status:()=>({bytes,limit,basins:recent.length})};
}

let water:ReturnType<typeof createWaterIndex>|undefined;
function index() {
  return water??=createWaterIndex(lakes.lakes,catalogue.lakes);
}
export const waterStatus=()=>water?.status();
export const clearLakes=()=>water?.clear();
export function waterPolygons():readonly WaterPolygon[] {
  return index().polygons;
}
export function inlandWater(lat:number,lon:number):InlandWater|null {
  return index().find(lat,lon);
}
