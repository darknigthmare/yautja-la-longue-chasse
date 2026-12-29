import mounts from './data/exoMounts.json' with {type:'json'};
import {MOBILITY_YARD as yard,mobilityCourseLayout,mobilityYardNpcs,type MobilityRoute} from '../systems/mobility/course';
import type {MobilityRun} from '../systems/mobility/garageLedger';
import type {XZ} from './regionalLand';

/** The V156 tournament and the driving school share the V1 yard.
 * Calibrate it once at the steed's gallop (107 course units per second).
 * The vehicle models themselves are built directly in metres. */
export const M=mounts.steed.gallopMps/107;
export const circuit={x:-324,z:626,angle:5*Math.PI/6,halfX:yard.width*M/2,halfZ:yard.height*M/2};
const c=Math.cos(circuit.angle),s=Math.sin(circuit.angle);
export type CoursePoint={x:number;y:number};
export function padAt(p:CoursePoint):XZ{
  const u=p.x*M-circuit.halfX,v=p.y*M-circuit.halfZ;
  return {x:circuit.x+c*u-s*v,z:circuit.z+s*u+c*v};
}
export function onPad(x:number,z:number){
  const u=x-circuit.x,v=z-circuit.z;
  return {x:(u*c+v*s+circuit.halfX)/M,y:(v*c-u*s+circuit.halfZ)/M};
}
export const departure=padAt(yard.depot);
export const depotWalk=padAt({x:yard.depot.x,y:yard.depot.y+14});
export const bearing=(angle:number)=>Math.atan2(Math.cos(circuit.angle+angle),-Math.sin(circuit.angle+angle));
/** Signed distance to the four sides, in metres. */
export function apron(x:number,z:number){
  const u=x-circuit.x,v=z-circuit.z;
  if(u*u+v*v>155**2)return Infinity;
  return Math.max(Math.abs(c*u+s*v)-circuit.halfX,Math.abs(c*v-s*u)-circuit.halfZ);
}
export function padLevel(x:number,z:number,h:number,level:number){
  const margin=apron(x,z);
  if(margin>10)return h;
  if(margin<=1.5)return level;
  const t=(margin-1.5)/8.5;
  return level+(h-level)*t*t*(3-2*t);
}
/** Modeles_50 of the project's mobility workbook, in metres. */
export const frames=new Map([
  ['clan_hoverbike',{length:4.2,width:1.5,height:1.45}],
  ['scout_grav_sled',{length:2.3,width:.8,height:.35}],
  ['sand_skimmer',{length:5.4,width:2.4,height:1.1}],
  ['trophy_carrier',{length:3.4,width:1.8,height:.9}],
]);
export const serviceTraffic=(run?:MobilityRun)=>mobilityYardNpcs(run?.course.npcTicks??[0,0],run?.course??yard.depot,run?.route);
/** Advisory paint only. The driver's key states never come from this
 * line. The official gate order, loading radii and result stay in V1. */
const lanes=new Map<MobilityRoute|undefined,CoursePoint[]>();
export function trafficLane(route?:MobilityRoute){
  const found=lanes.get(route);
  if(found)return found;
  const {depot,checkpoints:[a,b,c]}=mobilityCourseLayout(route);
  const north=(p:CoursePoint)=>({x:p.x,y:29});
  const south=(p:CoursePoint)=>({x:p.x,y:490});
  const line=route==='derelict-haul'?[depot,a,
    {x:168,y:173},{x:229,y:98},{x:302,y:114},{x:407,y:145},{x:590,y:160},
    {x:812,y:165},{x:888,y:220},{x:843,y:462},{x:774,y:561},{x:140,y:523}]:
    route==='trophy-convoy'?[depot,a,b,north(b),north(c),c,depot]:
    route==='forge-delivery'?[depot,a,b,north(b),north(c),c,south(c),depot]:
    route?[depot,a,b,c,north(c),north(depot),depot]:
    [depot,a,b,north(b),north(c),c,depot];
  lanes.set(route,line);return line;
}
export function priorityReady(a:MobilityRun){
  return a.route!=='derelict-haul'||serviceTraffic(a).every(n=>n.y===80&&n.state==='yielding');
}
/** Walkers can cross the painted perimeter. Only the raised structures are
 * solid. A save from before construction must allow leaving a footprint. */
export function padContact(a:XZ,b:XZ,run?:MobilityRun){
  if(apron(b.x,b.z)>0)return false;
  const next=onPad(b.x,b.z),from=onPad(a.x,a.z),r=.325/M;
  const blocked=(o:CoursePoint&{heading:number},model:string)=>{
    const shape=frames.get(model)!;
    const c=Math.cos(o.heading),s=Math.sin(o.heading);
    const gap=(p:CoursePoint)=>Math.max(
      Math.abs(c*(p.x-o.x)+s*(p.y-o.y))*M-shape.length/2,
      Math.abs(c*(p.y-o.y)-s*(p.x-o.x))*M-shape.width/2);
    return gap(next)<.32&&gap(from)>=.32;
  };
  if(run&&blocked(run.course,run.modelId)||serviceTraffic(run).some(n=>blocked(n,n.modelId)))return true;
  for(const u of mobilityCourseLayout(run?.route).obstacles){
    const outside=(p:CoursePoint)=>Math.max(u.x-p.x,p.x-u.x-u.w,u.y-p.y,p.y-u.y-u.h);
    if(outside(next)<r&&outside(from)>=r)return true;
  }
  return false;
}

/** Surveyed access on existing streets, two switchbacks and a ford.
 * Coordinates are points on the playable ground, not a cutscene rail. */
export const accessRoad=[
  {x:-138,z:139.52,name:'Forges profondes'},
  {x:-154.5,z:139,name:'Passage des ateliers'},
  {x:-336,z:230.5,name:'Palier ouest'},
  {x:-387,z:244,name:'Descente du ravin'},
  {x:-283.5,z:254.5,name:'Les marches du gué'},
  {x:-426,z:316,name:'Gué · rive opposée'},
  {x:-249,z:319,name:'Rampe de la rive sud'},
  {x:-250.5,z:410.5,name:'Chemin des convois'},
  {x:-262.5,z:422.5,name:'Borne de pierre'},
  {x:-264,z:512.5,name:'Promontoire sud'},
  {...depotWalk,name:'Dépôt des Forges'},
] as const;
const dist=(a:XZ,b:XZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const lengths=accessRoad.slice(1).map((b,i)=>dist(accessRoad[i],b));
export const approachLength=lengths.reduce((sum,n)=>sum+n,0);
/** Rejoin the nearest leg after a detour or reload. Approaching either
 * end unlocks no reward. Only a physical visit may board or sign. */
export function guideToPad(p:XZ,outbound:boolean){
  let nearest=Infinity,index=0,fraction=0,start=0,passed=0;
  for(let i=0;i<lengths.length;i++){
    const a=accessRoad[i],b=accessRoad[i+1],dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(lengths[i]**2)));
    const d=Math.hypot(a.x+t*dx-p.x,a.z+t*dz-p.z);
    if(d<nearest){
      nearest=d;index=i;fraction=t;passed=start+t*lengths[i];
    }
    start+=lengths[i];
  }
  let node=index+Number(outbound);
  const delta=outbound?1:-1;
  if(dist(accessRoad[node],p)<1.9&&accessRoad[node+delta])node+=delta;
  const join=nearest>18&&fraction>.06&&fraction<.94;
  const a=accessRoad[index],b=accessRoad[index+1];
  const target=join?{name:'Rejoindre les lacets',x:a.x+(b.x-a.x)*fraction,z:a.z+(b.z-a.z)*fraction}:accessRoad[node];
  return {target,node,remaining:nearest+(outbound?approachLength-passed:passed),
    ford:index===4||outbound&&node===5||!outbound&&node===4};
}
