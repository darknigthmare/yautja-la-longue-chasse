import type { Insertion } from './physics';
import type { SpeeState } from './simulation';
import { shelter, type TerrainModel } from './terrainModel';

type Point={x:number;y:number;z:number};
type Operation='release'|'recall';
export const WINCH_SOCKET=4.45;
export const WINCH_HOVER=12;

const epsilon=.002;
const same=(a:number,b:number)=>Math.abs(a-b)<epsilon;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const smooth=(t:number)=>t*t*(3-2*t);
const directions=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);

// Cylinder sweep along +Y. The ship keeps its bow to the north during
// retrieval. Each disk covers a section of the hull in ship-local metres.
const hull=[
  [0,-5.7,1.8], [0,-3.15,2.95], [0,.45,4.92],
  [-2.9,3.04,2.67], [2.9,3.04,2.67], [0,2.8,2.05],
];

function obstacle(m:TerrainModel,x:number,z:number,y:number,r:number) {
  if(m.bridge && m.bridge.top(x,z,r)>y+epsilon) return 'tablier ou pilier du viaduc';
  if(m.city?.occupied(x,z,y,r)) return 'bâtiment';
  if(!m.city&&!m.offworld&&shelter.some(b=>b.y+b.height>y&&
    Math.hypot(Math.max(0,Math.abs(b.x-x)-b.width/2),Math.max(0,Math.abs(b.z-z)-b.depth/2))<=r)) {
    return 'toit de l’abri';
  }
  let kind='';
  // The collision grid indexes trunks. Include the broad crown rendered by
  // groundLife, even when the trunk is outside the payload's footprint.
  m.nearby(x,z,r+5,f=>{
    const tree=f.kind==='tree';
    if(f.y+f.height*(tree?1.1:1)<=y+epsilon) return false;
    const reach=tree?(2+3.2*f.radius)*1.04:f.radius;
    if(Math.hypot(f.x-x,f.z-z)>r+reach) return false;
    kind=tree?'branches':'rocher';
    return true;
  });
  return kind;
}

function support(m:TerrainModel,p:Point,r:number,pod:boolean) {
  const {x,y,z}=p;
  if(Math.abs(y-m.floor(x,z,y))>epsilon) return 'Reviens sur un sol stable';
  if(m.blocked(x,z,y)||m.city?.wet(x,z,r)) return 'Appui impraticable';
  for(const [dx,dz] of directions) {
    const u=x+r*dx,v=z+r*dz;
    const h=m.floor(u,v,y);
    if(!Number.isFinite(h)||h<m.seaLevel-.3||m.waterAt?.(u,v)) return 'Bord de l’eau';
    if(Math.abs(h-y)>(pod?.25:.41)) return 'Pente ou ressaut sous la charge';
  }
  return null;
}

function carrierBlock(m:TerrainModel,p:Point) {
  const y=p.y+WINCH_HOVER-.5;
  for(const [dx,dz,r] of hull) {
    const x=p.x+dx,z=p.z-WINCH_SOCKET+dz;
    if(Math.max(Math.abs(x),Math.abs(z))+r>m.limit||m.city&&!m.city.covers(x,z,r)) return 'Approche hors secteur';
    const kind=obstacle(m,x,z,y,r);
    if(kind) return 'Approche du vaisseau bloquée · '+kind;
    if(m.height(x,z)>y||directions.some(([u,v])=>m.height(x+r*u,z+r*v)>y)) return 'Relief sous le vaisseau';
  }
  return null;
}

// Check the eventual recovery as well as the descent before releasing a
// capsule. The pod cannot move to another pickup position after touchdown.
export function winchBlock(m:TerrainModel,p:Point,insertion:Insertion,stage:Operation='recall'):string|null {
  const {x,y,z}=p;
  if(![x,y,z].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(z))>m.limit) return 'Hors du secteur reconnu';
  if(stage==='release'&&insertion==='ship') return m.landing(x,z);
  if(m.excavation&&Number.isFinite(m.ceiling(x,z,y)))return 'Sors de la galerie avant le treuillage';
  const pod=insertion==='pod';
  // The open jaws hang over the pilot's rear lug, displaced by 36 cm from
  // the vertical axis. A capsule's own lug is centred on the pressure dome.
  const hook=pod?3.76:1.59;
  const radius=pod?1.8:.79;
  const axis=obstacle(m,x,z,y+hook,pod?.32:.68);
  if(axis) return (stage==='release'?'Largage bloqué · ':'Câble bloqué · ')+axis;
  const load=obstacle(m,x,z,y+(pod?.16:.23),radius);
  if(load) return (pod?'Capsule bloquée · ':'Harnais bloqué · ')+load;
  const unstable=support(m,p,radius,pod);
  if(unstable) return unstable;
  if(pod) {
    // The aft door must also leave room for disembarkation and boarding.
    for(let i=1.5;i<=3;i+=.3) {
      const h=m.floor(x,z+i,y);
      if(Math.abs(h-y)>.4||m.blocked(x,z+i,h)) return 'Accès à la capsule bloqué';
    }
  }
  return carrierBlock(m,p);
}

// The cruise leg runs horizontally between the parked ship and a hover
// directly above the load. Sample the full corridor, not just its endpoints.
export function winchCeiling(m:TerrainModel,origin:Point,zone:Point) {
  const dx=zone.x-origin.x,dz=zone.z-WINCH_SOCKET-origin.z;
  const steps=Math.ceil(Math.hypot(dx,dz)/4)+1;
  let ceiling=Math.max(origin.y,zone.y+35);
  for(let i=0;i<=steps;i++) {
    const t=i/steps,x=origin.x+dx*t,z=origin.z+dz*t;
    // clearance() already reserves 24 m laterally around buildings.
    ceiling=Math.max(ceiling,m.clearance(x,z)+6);
    for(const side of [-6,6]) ceiling=Math.max(ceiling,m.height(x+side,z)+8,m.height(x,z+side)+8);
    if(m.bridge) ceiling=Math.max(ceiling,m.bridge.top(x,z,9)+6);
  }
  return ceiling;
}

// Suggest a position a player can actually walk to. Radial probes never
// cross a wall, snap from under a deck to its roof or pass through the ship.
export function nearbyWinch(m:TerrainModel,from:Point,insertion:Insertion,ship?:Point):Point|null {
  if(insertion==='pod'||![from.x,from.y,from.z].every(Number.isFinite)) return null;
  const rays=Array.from({length:48},(_,i)=>{
    const a=2*Math.PI*i/48;
    return {dx:Math.cos(a),dz:Math.sin(a),y:from.y,blocked:false};
  });
  for(let step=1;step<=192;step++) {
    let count=0;
    for(const ray of rays) {
      if(ray.blocked) continue;
      const x=from.x+ray.dx*step*.25,z=from.z+ray.dz*step*.25;
      const y=m.floor(x,z,ray.y);
      if(Math.abs(y-ray.y)>.35||m.blocked(x,z,y)||
        (ship&&insertion==='ship'&&Math.abs(x-ship.x)<5.4&&Math.abs(z-ship.z)<7.3)) {
        ray.blocked=true;
        continue;
      }
      ray.y=y;
      count++;
      if(step%4||ship&&insertion==='ship'&&Math.hypot(x-ship.x,z-ship.z)<11.2) continue;
      const position={x,y,z};
      if(!winchBlock(m,position,insertion,'recall')) return position;
    }
    if(!count) break;
  }
  return null;
}

export function validWinch(s:SpeeState,m:TerrainModel) {
  const {phase,ship:a,player:p,zone:b,origin:o,insertion}=s;
  const release=phase==='release'||phase==='fall';
  if(winchBlock(m,b,insertion,release?'release':'recall')) return false;
  // A capsule or a payload still on its way down belongs to the selected
  // launch area. A pilot may instead call for a pickup away from the pad.
  if((release||insertion==='pod')&&(m.landing(b.x,b.z)||!same(b.y,m.height(b.x,b.z)))) return false;
  const aligned=same(a.x,b.x)&&same(a.z+WINCH_SOCKET,b.z);
  const socket=a.y-(insertion==='pod'?3.45:1.75);
  if(release) return aligned&&socket>=b.y&&(phase==='release'||
    distance(p,b)<epsilon&&p.y>=b.y&&p.y<=socket+epsilon);
  if(phase!=='winch'&&phase!=='recall') return true;
  if(Math.max(Math.abs(o.x),Math.abs(o.z))>m.limit||o.y<m.height(o.x,o.z)-epsilon) return false;
  if(insertion==='ship'&&(m.landing(o.x,o.z)||!same(o.y,m.height(o.x,o.z)))) return false;
  if(distance(p,b)>epsilon||s.ceiling+epsilon<winchCeiling(m,o,b)) return false;
  const end=b.y+WINCH_HOVER;
  if(phase==='winch') {
    const t=smooth(Math.max(0,2*s.progress-1));
    return aligned&&same(a.y,end)&&same(p.y,b.y+(socket-b.y)*t);
  }
  const point=winchRoute(o,b,s.ceiling).position(s.progress);
  // Immediate withdrawal after touchdown skips the pod boarding step.
  const inside=same(p.y,b.y)||insertion==='pod'&&same(p.y,b.y+.23);
  return inside&&distance(point,a)<epsilon&&same(point.y,a.y);
}

// Keep resumption and live flight on a single reversible profile.
export function winchRoute(origin:Point,zone:Point,ceiling:number) {
  const end={x:zone.x,y:zone.y+WINCH_HOVER,z:zone.z-WINCH_SOCKET};
  const climb=Math.max(2,1.5*(ceiling-origin.y)/24);
  const cruise=Math.max(1,1.5*distance(origin,end)/38);
  const lower=Math.max(2,1.5*(ceiling-end.y)/24);
  const total=climb+cruise+lower;
  function position(progress:number):Point {
    const t=progress*total;
    const u=smooth(Math.max(0,Math.min(1,(t-climb)/cruise)));
    return {
      x:origin.x+(end.x-origin.x)*u,
      z:origin.z+(end.z-origin.z)*u,
      y:t<climb?origin.y+(ceiling-origin.y)*smooth(t/climb):
        ceiling+(end.y-ceiling)*smooth(Math.max(0,Math.min(1,(t-climb-cruise)/lower))),
    };
  }
  return {total,position};
}
