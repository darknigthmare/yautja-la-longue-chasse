import {GALAXY_SECTOR_REGISTRY,GALAXY_SYSTEM_REGISTRY,type GalaxyBodyType} from '../galaxyRegistry';
import {projectPlanetarySystemV1} from '../systems/planetaryOrbitV1';
import {interstellarTrafficForV2} from '../systems/interstellarTrafficV2';
import {AU,type Vec3} from './solar';
import {generateFrontier,isFrontier,cellCentre} from './frontier';
import {RESERVE_ID,reserveSystem} from './exoReserve';
import {HOME_ID,homeSystem} from './exoHome';

// The game registry owns identities. Its chart coordinates never become SI
// distances. The synthetic dynamics below have an explicit, versioned origin.
export const STAR_MODEL='spee-orbits-1';
export const G=6.67430e-11;
const turn=Math.PI*2;
export const V=(x=0,y=0,z=0):Vec3=>({x,y,z});
export const add=(a:Vec3,b:Vec3,k=1)=>V(a.x+k*b.x,a.y+k*b.y,a.z+k*b.z);
export const sub=(a:Vec3,b:Vec3)=>add(a,b,-1);
export const mul=(a:Vec3,k:number)=>V(a.x*k,a.y*k,a.z*k);
export const dot=(a:Vec3,b:Vec3)=>a.x*b.x+a.y*b.y+a.z*b.z;
export const cross=(a:Vec3,b:Vec3)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
export const norm=(a:Vec3)=>Math.hypot(a.x,a.y,a.z);
export const unit=(a:Vec3)=>mul(a,1/(norm(a)||1));
export const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function seedOf(id:string){
  let h=2166136261;
  for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
  return h>>>0;
}
export type StarNode=Readonly<{
  id:string;name:string;kind:GalaxyBodyType;biome:string;summary:string;accent:string;
  signal:string;hazard:string;environment:string;temperatureK?:number;parentId:string|null;radius:number;mass:number;
  axis:number;period:number;phase:number;inclination:number;eccentricity:number;tilt:number;spin:number;
}>;
type Beacon=Readonly<{id:string;name:string;radius:number;mass:number;color:number}>;
export type StarSystem=Readonly<{
  address?:string;centreM?:Readonly<Vec3>;generator?:string;
  id:string;name:string;sector:string;starName:string;starClass:string;summary:string;accent:string;
  bodies:readonly StarNode[];suns:readonly Beacon[];entry:string;
  pilots:readonly Readonly<{id:string;label:string;role:string}>[];
}>;
const solarMass=1.98847e30;
const stellar:Record<string,[number,number,number]>={
  A:[1.8,1.7,0xc0e2ff],B:[2.5,2.4,0x88c5ff],F:[1.2,1.3,0xfff2d4],G:[.95,1,0xffdfa5],
  K:[.78,.76,0xffa45f],M:[.4,.48,0xff7952],
};
function stars(id:string,name:string,category:string){
  return Object.freeze((category.includes('/')?['K4V','K7V']:[category.split(' ').pop()!]).map((type,i)=>{
    const [mass,size,color]=stellar[type[0]]??[1.4,.000018,0xa6cfff];
    const radius=type.endsWith('III')?9:size;
    return Object.freeze({id:id+'-star-'+i,name:name+(category.includes('/')?i?' B':' A':''),
      mass:solarMass*(i?.62:mass),radius:695700000*(i?.65:radius),color});
  }));
}
const period=(axis:number,mass:number)=>turn*Math.sqrt(axis**3/(G*mass));
export const STAR_SYSTEMS:readonly StarSystem[]=Object.freeze(GALAXY_SYSTEM_REGISTRY.map(s=>{
  const sector=GALAXY_SECTOR_REGISTRY.find(r=>r.systems.some(e=>e.systemId===s.id))!;
  const suns=stars(s.id,s.starName,s.starClass);
  const primary=suns.reduce((m,b)=>m+b.mass,0);
  const source=projectPlanetarySystemV1(s.bodies);
  const worlds=source.filter(b=>b.type==='planet'||b.type==='gas-giant');
  const radiusOf=(kind:string,n:number)=>kind==='station'?302:kind==='gas-giant'?45000000+n%33000000:
    kind==='planet'?4050000+n%4600000:kind==='moon'?450000+n%1850000:kind==='anomaly'?8000:65000;
  const massOf=(kind:string,r:number)=>4*Math.PI*r**3/3*(kind==='gas-giant'?1250:kind==='station'?95:3760);
  const bodies=Object.freeze(source.map((b,i)=>{
    const seed=seedOf(b.id),motion=b.orbitalMotion!,radius=radiusOf(b.type,seed),mass=massOf(b.type,radius);
    // In this orbital model a port flies above one world. Existing lunar
    // parentage and the sign of each orbit belong to the registry.
    const host=b.parentBodyId?source.find(a=>a.id===b.parentBodyId):b.type==='station'?worlds[0]:undefined;
    const base=host?radiusOf(host.type,seedOf(host.id)):0;
    const axis=host?base*(b.type==='station'?3.45:10+3*i):AU*(.56+.31*i+.12*i*i);
    const primaryMass=host?massOf(host.type,base):primary;
    return Object.freeze({id:b.id,name:b.name,kind:b.type,biome:b.biome,accent:b.accent,summary:b.summary,
      signal:b.signal,hazard:b.hazard,environment:b.environment,parentId:host?.id??null,radius,mass,axis,
      period:period(axis,primaryMass+mass)*motion.direction,phase:turn*(seed%360)/360,
      inclination:(host?.21:.07)*Math.sin(seed%314),eccentricity:(seed%35)/1000,
      tilt:b.axialTiltDegrees*turn/360,spin:motion.dayLengthGameMs/1000});
  }));
  const entry=(bodies.find(b=>b.kind==='station')??bodies.find(b=>b.kind==='planet')??bodies[0]).id;
  const pilots:StarSystem['pilots'][number][]=interstellarTrafficForV2({systemId:s.id,campaignOwner:'spee',confirmedYear:null})
    .map(({id,label,role})=>Object.freeze({id,label,role}));
  if(bodies.some(b=>b.kind==='station')){
    pilots.push(Object.freeze({id:entry+'-tug',label:'Remorqueur de quai',role:'tug'}),
      Object.freeze({id:entry+'-tender',label:'Navette de relève',role:'tender'}));
  }
  // The authored chart is flat: it lies around the home sun, one step for six points of the chart.
  const centreM=Object.freeze({x:cellCentre(32768+Math.round((s.position.x-50)/6)),y:cellCentre(32766+seedOf(s.id)%5),
    z:cellCentre(32768+Math.round((s.position.y-50)/6))});
  return Object.freeze({id:s.id,centreM,name:s.name,starName:s.starName,starClass:s.starClass,summary:s.summary,
    sector:sector.name,accent:s.accent,bodies,suns,entry,pilots:Object.freeze(pilots)});
}));
/** The hunting grounds of the clans: charted, but outside the public list. */
export const RESERVE_SYSTEM:StarSystem=reserveSystem(G,AU,solarMass);
/** The home world of the clans, under its three suns: outside the public list too. */
export const HOME_SYSTEM:StarSystem=homeSystem(G,AU,solarMass);
const catalog=new Map([...STAR_SYSTEMS,RESERVE_SYSTEM,HOME_SYSTEM].map(s=>[s.id,s]));
export {RESERVE_ID,HOME_ID};
const recent=new Map<string,StarSystem>();
let current:StarSystem|undefined;
export const FRONTIER_CACHE_LIMIT=8;
export function starSystem(id:string):StarSystem|undefined{
  if(current&&id===current.id)return current;
  if(!isFrontier(id))return catalog.get(id);
  const found=recent.get(id);
  if(found)recent.delete(id);
  else if(recent.size===FRONTIER_CACHE_LIMIT)recent.delete(recent.keys().next().value!);
  current=found??generateFrontier(id)!;
  recent.set(id,current);
  return current;
}

// SI coordinates, seconds of active game time. Newton's method converges
// rapidly for these low eccentricities. The barycentre is the system origin.
export function stellarPositions(system:StarSystem,time:number){
  const out=new Map<string,Vec3>();
  const [a,b,c]=system.suns;
  if(c){
    // Three equal masses hold a triangle: side s, and the cube of s over G times all of them gives the turn.
    const side=.125*AU,theta=turn*time/period(side,a.mass+b.mass+c.mass);
    system.suns.forEach((s,i)=>{const v=theta+turn*i/3,r=side/Math.sqrt(3);out.set(s.id,V(0,r*Math.cos(v),r*Math.sin(v)));});
  }else if(b){
    const separation=.048*AU,theta=turn*time/period(separation,a.mass+b.mass);
    const line=V(separation*Math.cos(theta),0,separation*Math.sin(theta));
    out.set(a.id,mul(line,-b.mass/(a.mass+b.mass)));
    out.set(b.id,mul(line,a.mass/(a.mass+b.mass)));
  }else out.set(a.id,V());
  function place(node:StarNode):Vec3{
    const cached=out.get(node.id);
    if(cached)return cached;
    const parent=node.parentId?place(system.bodies.find(b=>b.id===node.parentId)!):V();
    const e=node.eccentricity,M=node.phase+turn*((time%node.period)/node.period);
    let E=M;
    for(let i=0;i<4;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
    const orbitY=node.axis*Math.sqrt(1-e*e)*Math.sin(E);
    const p=add(parent,V(node.axis*(Math.cos(E)-e),orbitY*Math.sin(node.inclination),orbitY*Math.cos(node.inclination)));
    out.set(node.id,p);
    return p;
  }
  for(const node of system.bodies)place(node);
  return out;
}
