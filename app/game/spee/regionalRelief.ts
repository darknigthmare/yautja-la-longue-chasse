import {apron} from './convoyPad';
import {stationSurface,nearStation} from './regionalStations';
import {
  OPEN_WORLD_V231,sampleTerrainV231,terrainCollisionV231,terrainFeaturesV231,terrainRegionV231,
  type TerrainSampleV231 as Soil,
} from '../systems/homeworldTerrainV231';
import {U,byRegion,nearRoads,oldPoint,openPoint,paths,spans,type Town,type XZ} from './regionalLand';

type Path={x:number;z:number;dx:number;dz:number;norm:number;radius:number};
type Cell={p:Path[];rough:boolean};
const index=new Map<number,Cell>(),size=24;
const key=(x:number,z:number)=>Math.floor(x/size)*256+Math.floor(z/size);
function record(x1:number,z1:number,x2:number,z2:number,p?:Path){
  for(let i=Math.floor(x1/size);i<=Math.floor(x2/size);i++)for(let j=Math.floor(z1/size);j<=Math.floor(z2/size);j++){
    const id=i*256+j,list=index.get(id)??{p:[],rough:false};
    if(p)list.p.push(p);
    else list.rough=true;
    index.set(id,list);
  }
}
for(const t of paths){
  const [a,b]=t.way,dx=b.x-a.x,dz=b.z-a.z,norm=1/(dx*dx+dz*dz);
  const p={x:a.x,z:a.z,dx,dz,norm,radius:t.width*U/2};
  const n=Math.ceil(Math.hypot(dx,dz)/size);
  for(let i=0;i<n;i++){
    const x=a.x+dx*i/n,z=a.z+dz*i/n;
    record(x-size-4,z-size-4,x+size+4,z+size+4,p);
  }
}
for(const l of index.values())l.p=[...new Set(l.p)];
for(const f of terrainFeaturesV231()){
  const m=openPoint(f.bounds);
  record(m.x-1,m.z-1,m.x+f.bounds.width*U+1,m.z+f.bounds.height*U+1);
}
const clamp=(x:number)=>Math.max(0,Math.min(x,1));
function smooth(x:number){
  const u=clamp(x);
  return u*u*(3-2*u);
}
/** Barriers are real drops on the two sides. There is only one floor at
 * the crossing, shared by the rendered deck and the walking surface. */
function trench(t:Town,u:number,v:number,deck:boolean){
  for(const s of t.bridges){
    if(u<=s.from||u>=s.to)continue;
    const d=Math.abs(v-s.side);
    if(d>=38||deck&&d>spans.deck/2)return 0;
    return 13*smooth((38-d)/19)*smooth(Math.min(u-s.from,s.to-u)/6);
  }
  return 0;
}
export function bridgeFloor(x:number,z:number){
  for(const t of nearRoads(x,z)){
    const h=trench(t,t.axis(x,z),t.side(x,z),true);
    if(h)return h;
  }
  return 0;
}
/** Score across a cross section (1 = prepared ground, 0 = wild terrain).
 * Measurements along the passage use the tangent of that village only. */
function pavement(t:Town,u:number,v:number,wash:boolean){
  if(u< -24||u>t.length+214||v< -87||v>57)return 0;
  if(u<t.length){
    const road=t.route;
    let i=1;
    while(i<road.length-1&&u>road[i].u)i++;
    const a=road[i-1],b=road[i],s=a.v+(b.v-a.v)*clamp((u-a.u)/(b.u-a.u));
    const d=Math.hypot(Math.min(u,0),v-s);
    if(d<6||u<t.length-31)return wash?1-smooth((d-7)/17):1-smooth((d-2.85)/1.2);
  }
  const along=u-t.length;
  const d=Math.max(-11-along,along-186,-64-v,v-27);
  if(wash)return 1-smooth((d-3)/19);
  if(d>0)return 0;
  const cross=Math.max(-6-along,along-88,-59-v,v-23);
  if(cross<0)return .61+.38*(1-smooth((Math.abs(v)-.85)/2));
  if(along>153&&along<180&&v> -30&&v< -.3)return .39;
  for(let i=1;i<t.trail.length;i++){
    const a=t.trail[i-1],b=t.trail[i],dx=b.x-a.x,dz=b.z-a.z,k=clamp(((along-a.x)*dx+(v-a.z)*dz)/(dx*dx+dz*dz));
    const ds=(along-a.x-k*dx)**2+(v-a.z-k*dz)**2;
    if(ds<18)return 1-smooth((ds-5)/13);
  }
  return 0;
}
function roadAt(sector:Cell,x:number,z:number){
  let high=0;
  for(const o of sector.p){
    const a=x-o.x,b=z-o.z,q=clamp((a*o.dx+b*o.dz)*o.norm),d2=(a-q*o.dx)**2+(b-q*o.dz)**2;
    if(d2<(o.radius+1)**2){
      high=Math.max(high,1-smooth((Math.sqrt(d2)-o.radius+.25)/1.25));
      if(high===1)return high;
    }
  }
  return high;
}
export function pavedAt(x:number,z:number){
  for(const t of nearRoads(x,z)){
    const p=pavement(t,t.axis(x,z),t.side(x,z),false);if(p)return p;
  }
  const sector=index.get(key(x,z));
  return sector?.p.length?roadAt(sector,x,z):0;
}
export function surfaceOf(x:number,z:number){
  const p=oldPoint(x,z);
  if(p.x<0||p.y<0||p.x>OPEN_WORLD_V231.width||p.y>OPEN_WORLD_V231.height)return;
  return sampleTerrainV231(p);
}
const features=new Map(terrainFeaturesV231().map(f=>[f.id,f]));
function run(s:Soil){
  if(s.surface==='water')return -.54;
  if(s.surface==='mud')return -.19;
  if(s.surface==='lava')return -.28;
  if(!s.blocked)return 0;
  const f=s.featureId&&features.get(s.featureId);
  return f&&(f.kind==='ridge'||f.kind==='ruins')?Math.max(1.17,(f.elevation-s.elevation)*U):-2.3;
}
function restored(x:number,z:number){
  if(x*x+z*z<652*652||!index.get(key(x,z))?.rough)return false;
  for(const t of nearRoads(x,z))if(pavement(t,t.axis(x,z),t.side(x,z),true)>.35)return false;
  return !nearStation(x,z,5.17);
}
/** One channel per material shared by boots, mask and terrain shader.
 * V68 paths, V232 aprons and the original city are always kept clear. */
export function depositAt(x:number,z:number){
  return apron(x,z)>1.5&&restored(x,z)?surfaceOf(x,z):undefined;
}
export function across(a:XZ,b:XZ){
  const next=depositAt(b.x,b.z);
  if(!next?.blocked)return false;
  const last=depositAt(a.x,a.z);
  if(last?.blocked&&last.featureId===next.featureId)return false;
  // A ramp in V231 clears its approach by 40 native units. The same
  // rule overrides secondary ridges along the two intersecting trails.
  return terrainCollisionV231(oldPoint(b.x,b.z),14,oldPoint(a.x,a.z));
}
export function materialOf(s:Soil|undefined){
  if(!s)return 0;
  if(s.surface==='water')return 1;
  if(s.surface==='mud')return 2;
  if(s.surface==='lava')return 3;
  return s.surface==='ice'?4:0;
}
export function trouble(x:number,z:number){
  const soil=depositAt(x,z);
  if(!soil)return;
  if(soil.damage)return soil.damage>=30?'Coulée · Sors de la lave':'Geyser · Éloigne-toi de la vapeur';
  return soil.surface==='mud'?'Vase · Progression ralentie':soil.surface==='water'?'Gué · Progression ralentie':undefined;
}
/** Low relief between the road cut and the distant ridgeline. The
 * wavefronts are fixed in the village's metric frame, so the flight,
 * collision samples and the walking chart all meet at the same grade. */
function shoulders(t:Town,u:number,v:number){
  const inner=Math.min(Math.max(-v-64,v-27,u-t.length-186,t.length-u-12),Math.abs(v)-19);
  if(inner<0||u< -40||u>t.length+254)return 0;
  const span=smooth((u+40)/92)*smooth((t.length+254-u)/62)*smooth(inner/41)*smooth((76-Math.abs(v))/19);
  if(!span)return 0;
  const a=u*.054+v*.025,b=v*.117+u*.021;
  const rise=.44+.24*Math.cos(a)+.21*Math.sin(b)+.083*Math.cos(a*2.7-b);
  switch(t.id){
    case 'cold-crown':case 'storm-chain':return span*(4+16*rise+2.35*Math.abs(Math.sin(a*2.76+b)));
    case 'thermal-caves':case 'ash-marches':return span*(4.1+9.3*smooth(rise*1.52));
    case 'glass-desert':return span*(3.74+3.1*Math.sin(b+1.85*Math.cos(a*.34))+rise);
    case 'leviathan-coast':case 'luminous-marshes':return span*(-1.5+3.6*rise);
    default:return span*(1.5+5.9*rise);
  }
}
export function regionalHeight(x:number,z:number,h:number,level:number,foundation:number[],water:number){
  // The city owns its own streets, wells and underground rooms. V231
  // additions fade out before the original ramparts of the high city.
  const blend=smooth((x*x+z*z-626**2)/(734**2-626**2));
  const sector=index.get(key(x,z));
  if(blend&&sector?.rough){
    const s=surfaceOf(x,z);
    if(s)h+=blend*(s.elevation*U+run(s));
  }
  const track=blend&&sector?.p.length?roadAt(sector,x,z)*blend:0;
  if(track)h+=(level-h)*track;
  for(const t of nearRoads(x,z)){
    const u=t.axis(x,z),v=t.side(x,z),k=pavement(t,u,v,true),d=trench(t,u,v,false);
    if(k<1&&blend&&d<4&&track<1)h+=shoulders(t,u,v)*blend*(1-track)*(1-smooth(d/4));
    if(k||d)h+=(level-h)*k-d;
  }
  return stationSurface(x,z,h,foundation,water);
}
export function districtAt(x:number,z:number){
  const p=oldPoint(x,z);
  if(p.x<0||p.y<0||p.x>OPEN_WORLD_V231.width||p.y>OPEN_WORLD_V231.height)return;
  const id=terrainRegionV231(p);
  return id?byRegion.get(id):undefined;
}
