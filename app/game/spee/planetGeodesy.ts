import { WGS84, wrapLongitude, type ECEF } from './geo.ts';

export type LatLon = { lat:number; lon:number };
const {a,e2,f}=WGS84;
const PI=Math.PI, turn=2*PI, rad=PI/180, k=1-f;
const course=(angle:number)=>((angle%turn)+turn)%turn;

function validate(p:LatLon) {
  if(!Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lon))
    throw new RangeError('Position WGS84 invalide');
}

// On the auxiliary sphere beta is reduced latitude. A geodesic becomes
// a great circle parametrised by its arc sigma. u=sin(beta), v=du/dsigma,
// s=sin(azimuth)*cos(beta) is constant. See geodesie-planete.md.
function reduced(lat:number) {
  if(Math.abs(lat)===90) return {u:Math.sign(lat),c:0};
  const u=k*Math.sin(lat*rad), c=Math.cos(lat*rad), n=Math.hypot(u,c);
  return {u:u/n,c:c/n};
}

// ds/a = sqrt(1-e²D) dσ and dλ = dω - s (1-sqrt(1-e²D))/D dσ,
// D=1-u². Integrate both by the same recurrence for I_n = integral D^n.
// Taking differences of the boundary terms analytically keeps metre and
// sub-metre advances precise without subtracting nearly equal primitives.
function integrals(arc:number,s:number,u:number,v:number) {
  const sin=Math.sin(arc), cos=Math.cos(arc);
  const u2=u*cos+v*sin,v2=v*cos-u*sin;
  const d1=1-u*u,d2=1-u2*u2,delta=-sin*(u*v2+u2*v);
  let edge=sin*(v*v2-u*u2),first=u*v;
  let previous=0,current=arc,coefficient=e2/2;
  let reduction=0,correction=0;
  for(let n=1;n<=6;n++) {
    const next=(edge+(2*n-1)*(1+s*s)*current-2*(n-1)*s*s*previous)/(2*n);
    reduction+=coefficient*next;
    correction+=coefficient*current;
    edge=edge*d2+delta*first;
    first*=d1;
    previous=current;
    current=next;
    coefficient*=e2*(2*n-1)/(2*n+2);
  }
  return {metres:a*(arc-reduction),longitude:s*correction,u2,v2,sin,cos};
}

/** Direct WGS84 geodesic. Heading is clockwise from north in radians.
 * Negative distances travel backwards while preserving the craft's nose. */
export function advanceGeo(p:LatLon,heading:number,metres:number) {
  validate(p);
  if(!Number.isFinite(heading)||!Number.isFinite(metres)) throw new RangeError('Trajectoire non finie');
  const lon=wrapLongitude(p.lon);
  if(metres===0) return {lat:p.lat,lon,heading:course(heading)};
  const {u,c}=reduced(p.lat);
  const h=heading%turn;
  const east=Math.abs(h)===PI?0:Math.sin(h);
  const north=Math.abs(h)===PI/2||Math.abs(h)===3*PI/2?0:Math.cos(h);
  const s=c*east, v=c*north;
  let arc=metres/a;
  let path=integrals(arc,s,u,v);
  // Newton iteration, with the exact surface speed at the destination.
  for(let i=0;i<4;i++) {
    const error=metres-path.metres;
    if(Math.abs(error)<1e-10) break;
    arc+=error/(a*Math.sqrt(1-e2*(1-path.u2*path.u2)));
    path=integrals(arc,s,u,v);
  }
  const {sin,cos,u2,v2,longitude}=path;
  const c2=Math.hypot(v2,s);
  const atPole=c2<2e-15;
  // At the exact pole select the incoming meridian, so the next advance
  // has an unambiguous east axis even if the previous step ended there.
  const omega=atPole?Math.atan2(-Math.sign(metres)*east*cos,Math.sign(metres)*(c*sin+u*north*cos))
    :Math.atan2(east*sin,c*cos-u*north*sin);
  const final=atPole?(u2*metres>0?0:PI):Math.atan2(s,v2);
  return {lat:atPole?Math.sign(u2)*90:Math.atan2(u2,k*c2)/rad,
    lon:wrapLongitude(lon+(omega-longitude)/rad),heading:course(final)};
}

// Near antipodes a fixed point in auxiliary longitude may oscillate.
// Canonicalise to beta1 <= 0, |beta2| <= |beta1| and eastbound travel.
// The shortest geodesic then arrives northbound. Bracket its initial
// azimuth instead of dividing by a vanishing spherical separation.
function antipodal(a:LatLon,b:LatLon,delta:number) {
  const swap=Math.abs(a.lat)<Math.abs(b.lat);
  const start=swap?b:a,end=swap?a:b;
  const sign=start.lat>=0?-1:1;
  const east=(swap?-1:1)*(delta<0?-1:1);
  const {u,c}=reduced(sign*start.lat), {u:w,c:d}=reduced(sign*end.lat);
  const gap=(180-Math.abs(delta))*rad;
  const diff=Math.max(0,Math.abs(u)<.71?(u-w)*(u+w):(d-c)*(d+c));
  // Measure from due east. A near-equatorial azimuth can differ from
  // pi/2 by much less than its own floating-point spacing.
  let lo=-PI/2,hi=PI/2;
  function candidate(h:number) {
    const sa=h===PI/2?0:Math.cos(h),ca=-Math.sin(h);
    const v=c*ca,s=c*sa,v2=Math.sqrt(v*v+diff);
    const cross=Math.max(0,w*v-u*v2);
    // Opposite reduced latitudes, after the vertex: exactly half an arc.
    const half=end.lat===-start.lat&&ca<=0;
    const arc=half?PI:Math.atan2(cross,u*w+v*v2);
    const omegaGap=half?0:Math.atan2(s*cross,-(v*v2+s*s*u*w));
    const {metres,longitude}=integrals(arc,s,u,v);
    const heading=swap?Math.atan2(-east*s,-sign*v2):Math.atan2(east*sa,sign*ca);
    return {gap:omegaGap+longitude,metres,heading:course(heading)};
  }
  if(!gap) lo=hi;
  let result=candidate(hi);
  for(let i=0;i<108&&hi>lo;i++) {
    const mid=(lo+hi)/2;
    if(mid===lo||mid===hi) break;
    const trial=candidate(mid);
    if(Math.abs(trial.gap-gap)<Math.abs(result.gap-gap)) result=trial;
    if(trial.gap===gap) break;
    if(trial.gap>gap) lo=mid; else hi=mid;
  }
  return {metres:result.metres,heading:result.heading};
}

/** Shortest distance and initial azimuth. Coincident points return zero. */
export function inverseGeo(a:LatLon,b:LatLon) {
  validate(a);validate(b);
  const delta=wrapLongitude(wrapLongitude(b.lon)-wrapLongitude(a.lon));
  if(a.lat===b.lat&&(!delta||Math.abs(a.lat)===90)) return {metres:0,heading:0};
  const longitude=delta*rad;
  const {u,c}=reduced(a.lat),{u:w,c:d}=reduced(b.lat);
  if(!c||!d||!delta) {
    const north=b.lat>a.lat?1:-1;
    const arc=Math.atan2(Math.abs(w*c-u*d),u*w+c*d);
    const heading=!c?(u>0?PI-longitude:longitude):north>0?0:PI;
    return {metres:integrals(arc,0,u,c*north).metres,heading:course(heading)};
  }
  if(!u&&!w&&Math.abs(longitude)<=PI*k)
    return {metres:WGS84.a*Math.abs(longitude),heading:longitude>0?PI/2:3*PI/2};
  let omega=longitude;
  for(let i=0;i<16;i++) {
    const sin=Math.sin(omega),cos=Math.cos(omega);
    const east=d*sin,north=c*w-u*d*cos;
    const dot=u*w+c*d*cos;
    if(dot<-.9999) break;
    const cross=Math.hypot(east,north);
    if(!cross) return {metres:0,heading:0};
    const arc=Math.atan2(cross,dot);
    const path=integrals(arc,c*east/cross,u,c*north/cross);
    const next=longitude+path.longitude;
    if(Math.abs(next-omega)<2e-16||next===omega)
      return {metres:path.metres,heading:course(Math.atan2(east,north))};
    omega=next;
  }
  return antipodal(a,b,delta);
}

// SPEE V2.1. Face coordinates increase rightward and downward in [0,1].
// The projected direction is the WGS84 geodetic normal, not a radius
// to the centre of an assumed spherical Earth.
export type CubeFace = 0|1|2|3|4|5;
export type CubeEdge = 'left'|'right'|'top'|'bottom';
export type CubeTile = { face:CubeFace; level:number; x:number; y:number };
export type TerrainTileKey = CubeTile & {worldKey:string; datasetHash:string; layer:string};
export const CUBE_FACES:readonly CubeFace[]=Object.freeze([0,1,2,3,4,5]);
export const CUBE_EDGES:readonly CubeEdge[]=Object.freeze(['left','right','top','bottom']);
export const MAX_CUBE_LEVEL=30;
type Axis = readonly [number,number,number];
const frames:readonly {n:Axis;u:Axis;v:Axis}[]=[
  {n:[1,0,0],u:[0,1,0],v:[0,0,-1]},
  {n:[0,1,0],u:[-1,0,0],v:[0,0,-1]},
  {n:[-1,0,0],u:[0,-1,0],v:[0,0,-1]},
  {n:[0,-1,0],u:[1,0,0],v:[0,0,-1]},
  {n:[0,0,1],u:[0,1,0],v:[1,0,0]},
  {n:[0,0,-1],u:[0,1,0],v:[-1,0,0]},
];
const dot=(axis:Axis,x:number,y:number,z:number)=>axis[0]*x+axis[1]*y+axis[2]*z;
function validFace(face:number):face is CubeFace {
  return Number.isInteger(face)&&face>=0&&face<6;
}
function count(level:number) {
  if(!Number.isInteger(level)||level<0||level>MAX_CUBE_LEVEL) throw new RangeError('Niveau de tuile invalide');
  return 2**level;
}
function size(tile:CubeTile) {
  const n=count(tile.level);
  if(!validFace(tile.face)||!Number.isInteger(tile.x)||tile.x<0||tile.x>=n||
    !Number.isInteger(tile.y)||tile.y<0||tile.y>=n) throw new RangeError('Tuile invalide');
  return n;
}
function direction(face:CubeFace,u:number,v:number) {
  if(!validFace(face)||!(u>=0&&u<=1&&v>=0&&v<=1)) throw new RangeError('Coordonnées de face invalides');
  const axes=frames[face],i=2*u-1,j=2*v-1;
  return {x:axes.n[0]+i*axes.u[0]+j*axes.v[0],y:axes.n[1]+i*axes.u[1]+j*axes.v[1],
    z:axes.n[2]+i*axes.u[2]+j*axes.v[2]};
}
function normalGeo({x,y,z}:ECEF) {
  return {lat:Math.atan2(z,Math.hypot(x,y))/rad,lon:x||y?wrapLongitude(Math.atan2(y,x)/rad):0};
}
export function cubeGeo(face:CubeFace,u:number,v:number) {
  return normalGeo(direction(face,u,v));
}
export function cubeProject(p:LatLon) {
  validate(p);
  const phi=p.lat*rad,lambda=wrapLongitude(p.lon)*rad;
  const c=Math.abs(p.lat)===90?0:Math.cos(phi);
  const x=c*Math.cos(lambda),y=c*Math.sin(lambda),z=Math.sin(phi);
  // Canonical tie breaking at a shared edge or corner, including the
  // round trip through atan2 and geodetic degrees.
  const limit=Math.max(Math.abs(x),Math.abs(y),Math.abs(z))-8*Number.EPSILON;
  const face:CubeFace=Math.abs(x)>=limit?(x>=0?0:2):Math.abs(y)>=limit?(y>=0?1:3):z>=0?4:5;
  const frame=frames[face],scale=dot(frame.n,x,y,z);
  const coord=(axis:Axis)=>Math.max(0,Math.min(1,(dot(axis,x,y,z)/scale+1)/2));
  return {face,u:coord(frame.u),v:coord(frame.v)};
}

export function cubeTile(p:LatLon,level:number):CubeTile {
  const n=count(level),{face,u,v}=cubeProject(p);
  const index=(s:number)=>Math.min(n-1,Math.floor(s*n));
  return {face,level,x:index(u),y:index(v)};
}
function tileNormal(tile:CubeTile,u:number,v:number) {
  if(!(u>=0&&u<=1&&v>=0&&v<=1)) throw new RangeError('Coordonnées de tuile invalides');
  const n=size(tile);
  return direction(tile.face,(tile.x+u)/n,(tile.y+v)/n);
}
export function cubeTilePoint(tile:CubeTile,u=.5,v=.5):LatLon {
  return normalGeo(tileNormal(tile,u,v));
}
/** Avoid an angular round trip when constructing a shared edge. The optional
 * height follows the ellipsoid normal, in metres above the ellipsoid. */
export function cubeTileXYZ(tile:CubeTile,u=.5,v=.5,altitude=0):ECEF {
  if(!Number.isFinite(altitude)) throw new RangeError('Hauteur non finie');
  const {x,y,z}=tileNormal(tile,u,v);
  const xy=x*x+y*y,vertical=z*z;
  const s=a/Math.sqrt(xy+(1-e2)*vertical),h=altitude/Math.sqrt(xy+vertical);
  return {x:x*(s+h),y:y*(s+h),z:z*((1-e2)*s+h)};
}

// Precompute all 24 directed edges in integer axis space. No epsilon
// overshoot or longitude rounding is involved in inter-face neighbours.
const horizontal=(edge:CubeEdge)=>edge==='top'||edge==='bottom';
const edgeAxis=(face:CubeFace,edge:CubeEdge)=>horizontal(edge)?frames[face].v:frames[face].u;
const edgeTangent=(face:CubeFace,edge:CubeEdge)=>horizontal(edge)?frames[face].u:frames[face].v;
const edgeSign=(edge:CubeEdge)=>edge==='top'||edge==='left'?-1:1;
type Transition={face:CubeFace;edge:CubeEdge;reversed:boolean};
const transitions=CUBE_FACES.map(from=>{
  const table={} as Record<CubeEdge,Readonly<Transition>>;
  for(const side of CUBE_EDGES) {
    const face=CUBE_FACES.find(f=>dot(frames[f].n,...edgeAxis(from,side))===edgeSign(side))!;
    const edge=CUBE_EDGES.find(e=>dot(frames[from].n,...edgeAxis(face,e))===edgeSign(e))!;
    const reversed=dot(edgeTangent(from,side),...edgeTangent(face,edge))<0;
    table[side]=Object.freeze({face,edge,reversed});
  }
  return table;
});
export function cubeTransition(face:CubeFace,edge:CubeEdge) {
  if(!validFace(face)||!CUBE_EDGES.includes(edge)) throw new RangeError('Bord de cube invalide');
  return transitions[face][edge];
}
export function cubeNeighbor<T extends CubeTile>(tile:T,edge:CubeEdge):T {
  const n=size(tile),link=cubeTransition(tile.face,edge);
  const x=tile.x+(horizontal(edge)?0:edgeSign(edge)),y=tile.y+(horizontal(edge)?edgeSign(edge):0);
  if(x>=0&&x<n&&y>=0&&y<n) return {...tile,x,y};
  const index=horizontal(edge)?tile.x:tile.y;
  const along=link.reversed?n-1-index:index;
  const fixed=edgeSign(link.edge)<0?0:n-1;
  return {...tile,face:link.face,x:horizontal(link.edge)?along:fixed,y:horizontal(link.edge)?fixed:along};
}
export function cubeChildren(tile:CubeTile):CubeTile[] {
  size(tile);
  const level=tile.level+1;
  count(level);
  return [0,1,2,3].map(i=>({...tile,level,x:2*tile.x+i%2,y:2*tile.y+Math.floor(i/2)}));
}
export function cubeParent(tile:CubeTile):CubeTile|undefined {
  size(tile);
  if(tile.level) return {...tile,level:tile.level-1,x:Math.floor(tile.x/2),y:Math.floor(tile.y/2)};
}

/** Short geometric addresses or scoped cache keys. JSON tuples preserve
 * identifiers containing Unicode, slashes or separators without collisions. */
export function cubeKey(tile:CubeTile|TerrainTileKey):string {
  size(tile);
  const {face,level,x,y}=tile;
  if('worldKey' in tile||'datasetHash' in tile||'layer' in tile) {
    const {worldKey,datasetHash,layer}=tile as TerrainTileKey;
    if(![worldKey,datasetHash,layer].every(s=>typeof s==='string'&&s.length>0&&s.length<=256))
      throw new RangeError('Identifiant de couche invalide');
    return JSON.stringify([worldKey,datasetHash,face,level,x,y,layer]);
  }
  return [face,level,x,y].join('/');
}
export function cubeFromKey(key:string):CubeTile|TerrainTileKey|undefined {
  if(typeof key!=='string'||key.length>5000) return;
  try {
    let tile:CubeTile|TerrainTileKey;
    if(key.startsWith('[')) {
      const [worldKey,datasetHash,face,level,x,y,layer]=JSON.parse(key);
      tile={worldKey,datasetHash,face,level,x,y,layer};
    } else {
      const [face,level,x,y]=key.split('/').map(Number);
      if(!validFace(face)) return;
      tile={face,level,x,y};
    }
    if(cubeKey(tile)===key) return tile;
  } catch { return; }
}
