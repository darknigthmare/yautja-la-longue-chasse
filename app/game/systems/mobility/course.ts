/** Fixed-step, deterministic driving yard. No film/hunt completion or reward lives here. */
import { mobilityDefinition, mobilityStats, TROPHY_CARRIER_MODEL, type MobilityLevels } from './catalogue.ts';
import {TOW_RIG_V24,validTowRigV24,followTowHeadingV24,nearTrailerV24,towPoseV24,towRigCollisionV24,damageTowRigV24,
  type TowRigV24} from './towRigV24';
export const COURSE_STEP = 1 / 60;
export const COURSE_MAX_TICKS = 72_000;
export const MOBILITY_YARD = {
  name: 'Aire des convois',
  track: 'M140 490 H820 V130 H140 Z',
  width: 1000, height: 620, radius: 18,
  depot: { x: 140, y: 490, radius: 50 },
  checkpoints: [{ x: 820, y: 490 }, { x: 820, y: 130 }, { x: 140, y: 130 }],
  obstacles: [{ x: 330, y: 240, w: 350, h: 150 }, { x: 700, y: 270, w: 65, h: 90 }],
  mud: { x: 630, y: 430, w: 100, h: 115 },
  cargo: { x: 820, y: 130, kg: 25 },
} as const;
export type MobilityRoute = 'forge-delivery' | 'dunes-crossing' | 'trophy-convoy' | 'wreck-recovery' | 'derelict-haul' | 'badlands-coast';

export const FORGE_DELIVERY_YARD = {
  ...MOBILITY_YARD,
  name: 'Livraison des Forges',
  checkpoints: [{ x: 140, y: 290 }, { x: 140, y: 130 }, { x: 840, y: 290 }],
  cargo: { x: 140, y: 130, kg: 25 },
} as const;

const DUNES_CROSSING_YARD = {
  ...MOBILITY_YARD,
  name: 'Piste des dunes',
  track: 'M140 490 H870 V125 H140 Z',
  checkpoints: [{ x: 470, y: 490 }, { x: 870, y: 490 }, { x: 870, y: 125 }],
  obstacles: [{ x: 335, y: 245, w: 325, h: 155 }, { x: 750, y: 235, w: 55, h: 110 }],
  mud: { x: 255, y: 425, w: 445, h: 120 },
  cargo: { x: 870, y: 490, kg: 25 },
} as const;

/** This is a traversable original wilderness recovery course, not an instant
 * loot button. A derelict assembly must be loaded after two checkpoints and
 * physically returned to the Forge depot in the existing fixed-step physics.
 */
export const WRECK_RECOVERY_YARD_V22 = {
  ...MOBILITY_YARD,
  name:'Ravin des épaves · retour au comptoir',
  track:'M140 490 H870 V125 H140 Z',
  checkpoints:[{x:470,y:490},{x:870,y:490},{x:870,y:125}],
  obstacles:[{x:330,y:235,w:325,h:150},{x:750,y:215,w:55,h:100}],
  mud:{x:255,y:425,w:445,h:120},
  cargo:{x:870,y:490,kg:25},
} as const;

const TROPHY_CONVOY_YARD = {
  ...MOBILITY_YARD,
  name: 'Convoi de la Salle des trophées',
  track: 'M140 490 V140 H825 V490 Z',
  checkpoints: [{ x: 140, y: 285 }, { x: 140, y: 140 }, { x: 825, y: 490 }],
  cargo: { x: 140, y: 140, kg: 75 },
} as const;

/** A driveable subtrail of the existing Glass Desert. The player's registered
 * bike, fuel, collision damage and cargo all use the shared native simulation.
 * These coordinates are authored gameplay, not a reconstruction of film scale.
 */
export const BADLANDS_COAST_YARD_V1 = {
  ...MOBILITY_YARD,
  name: 'Littoral des Strates · patrouille en skiff',
  track: 'M140 490 H870 V125 H140 Z',
  checkpoints: [{ x: 470, y: 490 }, { x: 870, y: 490 }, { x: 870, y: 125 }],
  obstacles: [{ x: 330, y: 235, w: 325, h: 150 }, { x: 744, y: 228, w: 62, h: 120 }],
  mud: { x: 275, y: 430, w: 425, h: 110 },
  cargo: { x: 870, y: 490, kg: 25 },
} as const;

/** Full recovered chassis is 150 kg, requiring the personal Trophy Carrier
 * and its demonstrated cargo capacity. A hoverbike cannot carry the wreck.
 * This is a clan-owned original-game derelict, not a film hero's vehicle. */
export const DERELICT_HAUL_YARD_V23={
  ...MOBILITY_YARD,
  name:'Ravin des Anciens · rapatriement de carcasse',
  track:'M140 490 V115 H840 V490 Z',
  checkpoints:[{x:140,y:285},{x:140,y:140},{x:830,y:465}],
  obstacles:[{x:325,y:225,w:355,h:155},{x:700,y:240,w:65,h:95}],
  mud:{x:104,y:180,w:110,h:260},
  cargo:{x:140,y:140,kg:150},
} as const;

const routes = {
  'forge-delivery': FORGE_DELIVERY_YARD,
  'dunes-crossing': DUNES_CROSSING_YARD,
  'trophy-convoy': TROPHY_CONVOY_YARD,
  'wreck-recovery': WRECK_RECOVERY_YARD_V22,
  'derelict-haul': DERELICT_HAUL_YARD_V23,
  'badlands-coast': BADLANDS_COAST_YARD_V1,
} as const;
export const isMobilityRoute = (route: unknown): route is MobilityRoute =>
  typeof route==='string'&&Object.hasOwn(routes,route);
export const mobilityCourseLayout = (route?: MobilityRoute) => route ? routes[route] : MOBILITY_YARD;

export interface MobilityInput { throttle: -1|0|1; steer: -1|0|1; brake: boolean; boost: boolean; interact: boolean }
export interface MobilityCourseState {
  x: number; y: number; heading: number; speed: number; tick: number; energy: number;
  heat: number; condition: number; distance: number; impacts: number; hitCooldown: number;
  npcTicks: [number, number]; checkpoint: number; cargoKg: number; cargoDelivered: boolean; overheated: boolean;
  /** Present only after attaching the V24 trailer in the original derelict haul. */
  towV24?:TowRigV24;
}
export interface MobilityNpcPose { id: string; modelId: string; x: number; y: number; heading: number; state: 'moving'|'yielding' }
const bounded = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const towards = (n: number, target: number, delta: number) => n < target ? Math.min(n + delta, target) : Math.max(n - delta, target);
export function createMobilityCourse(energy = 100, condition = 100): MobilityCourseState {
  return { x:140, y:490, heading:0, speed:0, tick:0, energy, condition, heat:0, distance:0,
    impacts:0, hitCooldown:0, npcTicks:[0,0], checkpoint:0, cargoKg:0, cargoDelivered:false, overheated:false };
}
export function validMobilityInput(v: unknown): v is MobilityInput {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const i = v as Record<string, unknown>;
  return Object.keys(i).length === 5 && [-1,0,1].includes(i.throttle as number) && [-1,0,1].includes(i.steer as number) &&
    typeof i.brake === 'boolean' && typeof i.boost === 'boolean' && typeof i.interact === 'boolean';
}
export function validMobilityCourse(v: unknown, route?: MobilityRoute): v is MobilityCourseState {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const s = v as MobilityCourseState;
  const hasTow=Object.hasOwn(s,'towV24');
  if(Object.keys(s).length!==(hasTow?17:16)||hasTow&&
    (route!==TOW_RIG_V24.route||!validTowRigV24(s.towV24)||s.checkpoint<2||
      !(s.cargoKg===TOW_RIG_V24.payloadKg||
        (s.cargoKg===0&&s.cargoDelivered&&s.checkpoint===3))))
    return false;
  const finite = (n: unknown, lo: number, hi: number) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
  return Array.isArray(s.npcTicks) && s.npcTicks.length === 2 && s.npcTicks.every(t => Number.isSafeInteger(t) && t >= 0 && t <= s.tick) && finite(s.x,18,982) && finite(s.y,18,602) && finite(s.heading,-Math.PI,Math.PI) && finite(s.speed,-160,240) &&
    Number.isSafeInteger(s.tick) && s.tick >= 0 && s.tick <= COURSE_MAX_TICKS && finite(s.energy,0,100) && finite(s.heat,0,100) &&
    finite(s.condition,0,100) && finite(s.distance,0,300000) && Number.isSafeInteger(s.impacts) && s.impacts >= 0 && s.impacts <= s.tick &&
    finite(s.hitCooldown,0,1) && Number.isInteger(s.checkpoint) && s.checkpoint >= 0 && s.checkpoint <= 3 &&
    (s.cargoKg === 0 || s.cargoKg === mobilityCourseLayout(route).cargo.kg) && typeof s.cargoDelivered === 'boolean' && typeof s.overheated === 'boolean' &&
    !(s.cargoDelivered && s.cargoKg > 0) && !(s.cargoKg > 0 && s.checkpoint < 2);
}
function rectanglePoint(t: number) {
  // Dedicated upper logistics lane; never enters the player's depot or civic interiors.
  const route = [{x:400,y:80},{x:640,y:80},{x:640,y:180},{x:400,y:180},{x:400,y:80}];
  let progress = ((t % 680) + 680) % 680;
  for (let i=0;i<4;i++) {
    const a=route[i], b=route[i+1], distance=Math.hypot(b.x-a.x,b.y-a.y);
    if(progress<=distance) return {x:a.x+(b.x-a.x)*progress/distance,y:a.y+(b.y-a.y)*progress/distance,heading:Math.atan2(b.y-a.y,b.x-a.x)};
    progress-=distance;
  }
  return {x:400,y:80,heading:0};
}
export function mobilityYardNpcs(ticks: readonly number[], driver: {
  x:number;y:number;heading?:number;cargoKg?:number;towV24?:TowRigV24;
},route?:MobilityRoute): MobilityNpcPose[] {
  const tow=driver.towV24&&driver.cargoKg&&driver.heading!==undefined?
    towPoseV24(driver.x,driver.y,driver.heading,driver.towV24.heading):null;
  // A 150 kg convoy takes priority. Service traffic finishes its leg
  // under power and queues at the upper signal, outside the tow lane.
  // Stop at the next signal crossing, without jumping a tick or a metre.
  const advance=COURSE_STEP*16;
  const phase=(i:number)=>(ticks[i]*advance+i*340)%680;
  const stop=113;
  const signal=(t:number)=>t<=stop&&t+advance>stop;
  return [0,1].map(i=>{
    const distance=phase(i),p=rectanglePoint(distance);
    const queued=(route===TOW_RIG_V24.route||tow)&&(signal(distance)||signal(phase(1-i))&&distance>=stop-58&&distance<=stop);
    let wait=Math.hypot(p.x-driver.x,p.y-driver.y)<65||!!tow&&nearTrailerV24(tow,p,7);
    if(wait&&tow){
      // A service driver leaving a crossing must clear it, not stop
      // between the tractor and the front of the passing load.
      const q=rectanglePoint((ticks[i]+1)*COURSE_STEP*16+i*340);
      const departing=(o:{x:number;y:number})=>
        (p.x-o.x)*(q.x-p.x)+(p.y-o.y)*(q.y-p.y)>0;
      if(departing(driver)&&tow.corners.every(departing))wait=false;
    }
    return {id:`yard-convoy-${i}`,modelId:TROPHY_CARRIER_MODEL,...p,state:queued||wait?'yielding':'moving'};
  });
}
export function courseCollision(x: number, y: number, route?: MobilityRoute): boolean {
  const { radius, width, height, obstacles } = mobilityCourseLayout(route);
  return x<radius || y<radius || x>width-radius || y>height-radius ||
    obstacles.some(o=>x>o.x-radius&&x<o.x+o.w+radius&&y>o.y-radius&&y<o.y+o.h+radius);
}
export function parkedAtDepot(s: MobilityCourseState): boolean {
  return Math.hypot(s.x-140,s.y-490)<=50 && Math.abs(s.speed)<6;
}
export function mobilityCoursePassed(s: MobilityCourseState): boolean {
  return s.checkpoint===3 && s.cargoDelivered && s.condition>=50 && s.tick>=600 &&
    (!s.towV24||s.towV24.integrity>=TOW_RIG_V24.minimumIntegrity)&&parkedAtDepot(s);
}
export function stepMobilityCourse(
  previous: MobilityCourseState, input: MobilityInput, modelId: string, levels: MobilityLevels, route?: MobilityRoute,
): MobilityCourseState {
  if (!validMobilityInput(input) || !validMobilityCourse(previous,route) || !mobilityDefinition(modelId)) throw new TypeError('Commande de conduite incompatible');
  if (previous.tick>=COURSE_MAX_TICKS) return {...previous,speed:0};
  const s={...previous,npcTicks:[...previous.npcTicks] as [number,number]}, dt=COURSE_STEP;
  const stats=mobilityStats(modelId,levels,s.condition,s.cargoKg);
  const layout=mobilityCourseLayout(route);
  const surface=layout.mud;
  const inSoftGround=s.x>surface.x&&s.x<surface.x+surface.w&&s.y>surface.y&&s.y<surface.y+surface.h;
  // The course represents the skimmer's sand preference and lateral wind.
  const traction=route==='dunes-crossing'?(inSoftGround?1:.66):(inSoftGround?.55:1);
  // V24: full-size exterior trailer has its own articulated heading, hull
  // collision envelope and integrity. Old V23 sessions without the optional
  // towV24 are upgraded on their next native physics step, not on save import.
  const heavyTowV23=route===TOW_RIG_V24.route&&s.cargoKg===TOW_RIG_V24.payloadKg;
  if(heavyTowV23&&!s.towV24)s.towV24={heading:s.heading,integrity:100};
  const powered=s.energy>0&&s.condition>0;
  s.overheated=s.heat>=98||(s.overheated&&s.heat>40);
  const boost=input.boost&&input.throttle>0&&powered&&!s.overheated;
  const target=powered&&!input.brake?
    input.throttle*stats.speed*(input.throttle<0?.35:boost?1.35:1)*traction*(heavyTowV23?.72:1):0;
  s.speed=towards(s.speed,target,(input.brake?(heavyTowV23?165:240):
    input.throttle===0?(heavyTowV23?30:45):stats.acceleration*(heavyTowV23?.68:1))*dt);
  // Low-speed steering remains possible, but a damaged unpowered hull cannot pivot for free.
  const turn=powered?input.steer*stats.turn*dt*(Math.abs(s.speed)>3?Math.sign(s.speed):.35)*
    (heavyTowV23?.65:1):0;
  const wind=route==='dunes-crossing'&&powered&&Math.abs(s.speed)>3?Math.sin(s.tick*dt*.48)*.17*dt:0;
  s.heading=Math.atan2(Math.sin(s.heading+turn+wind),Math.cos(s.heading+turn+wind));
  const x=s.x+Math.cos(s.heading)*s.speed*dt, y=s.y+Math.sin(s.heading)*s.speed*dt;
  const movingNpc=mobilityYardNpcs(s.npcTicks,s,route);
  const trafficHit=movingNpc.some(p=>Math.hypot(x-p.x,y-p.y)<36);
  const projectedTow=heavyTowV23&&s.towV24?
    followTowHeadingV24(s.towV24,s.heading,dt):null;
  const towHit=!!projectedTow&&towRigCollisionV24(
    x,y,s.heading,projectedTow,layout,movingNpc.map(p=>({x:p.x,y:p.y})));
  s.hitCooldown=Math.max(0,s.hitCooldown-dt);
  if(courseCollision(x,y,route)||trafficHit||towHit){
    if(Math.abs(s.speed)>12&&s.hitCooldown===0){
      s.condition=bounded(s.condition-Math.abs(s.speed)*.12*(1-stats.collisionResistance),0,100);
      if(towHit&&projectedTow)s.towV24=damageTowRigV24(
        s.towV24??projectedTow,s.speed);
      s.impacts++;s.hitCooldown=.7;
    }
    // Rolling back a blocked hitch includes its offset, which changes
    // when the tractor turns even with no forward translation.
    if(projectedTow)s.heading=previous.heading;
    s.speed=0;
  }else{
    s.distance+=Math.hypot(x-s.x,y-s.y);s.x=x;s.y=y;
    if(projectedTow)s.towV24=projectedTow;
  }
  const effort=Math.abs(s.speed)>1;
  s.energy=bounded(s.energy-(effort?stats.energyUse*(boost?4:1)*dt:0),0,100);
  s.heat=bounded(s.heat+(boost?16:-stats.cooling)*dt,0,100);
  s.condition=bounded(s.condition-(effort?.0005*Math.abs(s.speed)*dt:0),0,100);
  const targetGate=layout.checkpoints[s.checkpoint];
  if(targetGate&&Math.hypot(s.x-targetGate.x,s.y-targetGate.y)<55)s.checkpoint++;
  if(input.interact&&Math.abs(s.speed)<6){
    const cargo=layout.cargo;
    if(!s.cargoDelivered&&s.cargoKg===0&&s.checkpoint>=2&&Math.hypot(s.x-cargo.x,s.y-cargo.y)<55&&stats.capacity>=cargo.kg){
      const initialTow:TowRigV24={heading:s.heading,integrity:100};
      if(route!==TOW_RIG_V24.route||!towRigCollisionV24(
        s.x,s.y,s.heading,initialTow,layout,movingNpc.map(p=>({x:p.x,y:p.y})))){
        s.cargoKg=cargo.kg;
        if(route===TOW_RIG_V24.route)s.towV24=initialTow;
      }
    }
    else if(s.cargoKg===cargo.kg&&parkedAtDepot(s)&&(!route||s.checkpoint===3)){s.cargoKg=0;s.cargoDelivered=true;}
  }
  // Resolve priority after a coupled body has actually moved. An NPC
  // cannot advance through the back of a stopped or turning trailer.
  const traffic=heavyTowV23||s.towV24?mobilityYardNpcs(s.npcTicks,s,route):movingNpc;
  traffic.forEach((npc,i)=>{if(npc.state==='moving')s.npcTicks[i]++;});
  s.tick++;
  return s;
}
