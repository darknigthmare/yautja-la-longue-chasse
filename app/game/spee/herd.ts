import type { SpeeState } from './simulation';
import type { TerrainModel } from './terrainModel';
import type { Wildlife } from './wildlife';

// Three grazing areas beside the clearing, outside the two marked animals'
// range. Position and heading are in the same local metres and radians as
// the scout. Identity is stable across changes in update frequency.
const patches=[
  {west:-37,east:-17,north:5,south:28},
  {west:18,east:36,north:29,south:54},
  {west:-25,east:7,north:63,south:86},
];
const homes=[
  [-18,14],[-22,19],[-21,13],[-26,15],[-19,21],[-24,22],
  [19,36],[23,35],[27,38],[21,40],[26,45],[20,45],
  [-19,64],[-15,67],[-17,70],[-10,64],[-6,65],[-2,67],
];
const group=(i:number)=>Math.floor(i/6);
const patch=(i:number)=>patches[group(i)];
const sq=(x:number,z:number)=>x*x+z*z;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const within=(i:number,x:number,z:number)=>{
  const area=patch(i);
  return x>=area.west&&x<=area.east&&z>=area.north&&z<=area.south;
};
export const HERD_SIZE=homes.length;
export type Member={
  id:number;x:number;z:number;yaw:number;speed:number;
  near:boolean;travel:number;alarm:number;flights:number;
};
export type HerdMemory={
  visits:number;flights:number;observations:number;
  pair:{flights:number;observations:number}[];
  members:Member[];
  tick:number;
};

export function createHerd():HerdMemory {
  return {visits:0,flights:0,observations:0,tick:0,
    pair:[{flights:0,observations:0},{flights:0,observations:0}],
    members:homes.map(([x,z],i)=>({id:i+2,x,z,yaw:wrap(i*2.4),speed:0,near:false,travel:0,alarm:0,flights:0})),
  };
}

// Store a fresh value so replaying the same debrief is idempotent and
// cannot mutate the still-active expedition or an earlier save.
export function rememberHerd(w:Wildlife):HerdMemory {
  const h=structuredClone(w.herd);
  h.visits++;
  if(w.observed!==null) {
    h.pair[w.observed].observations++;
    h.observations++;
  }
  return h;
}

export function herdStats(s:SpeeState) {
  const h=s.wildlife?.herd??s.herd;
  const total=s.wildlife?2+HERD_SIZE:0;
  const near=s.wildlife?2+s.wildlife.herd.members.filter(a=>a.near).length:0;
  return {total,near,far:total-near,visits:h?.visits??0,flights:h?.flights??0,observations:h?.observations??0};
}

function openGround(m:TerrainModel,x:number,z:number) {
  const y=m.height(x,z);
  return y>=m.seaLevel&&m.floor(x,z)===y&&!m.blocked(x,z,y);
}
export function craftBlocks(s:SpeeState,x:number,z:number) {
  return s.ship.y<4&&Math.abs(x-s.ship.x)<5.9&&Math.abs(z-s.ship.z)<8.6
    ||s.insertion==='pod'&&sq(x-s.zone.x,z-s.zone.z)<3.2**2;
}
function apart(h:HerdMemory,i:number,x:number,z:number) {
  const start=group(i)*6;
  for(let j=start;j<start+6;j++) {
    const b=h.members[j];
    if(j!==i&&sq(b.x-x,b.z-z)<2.25**2) return false;
  }
  return true;
}
function free(h:HerdMemory,m:TerrainModel,i:number,x:number,z:number,s?:SpeeState) {
  if(!within(i,x,z)||s&&craftBlocks(s,x,z)||!apart(h,i,x,z)) return false;
  return openGround(m,x,z)&&openGround(m,x-.74,z)&&openGround(m,x+.74,z)
    &&openGround(m,x,z-.74)&&openGround(m,x,z+.74);
}

function relocate(h:HerdMemory,m:TerrainModel,i:number,s?:SpeeState) {
  const a=h.members[i],area=patch(i);
  let best=Infinity,px=a.x,pz=a.z;
  for(let x=area.west;x<=area.east;x++) for(let z=area.north;z<=area.south;z++) {
    const d=sq(x-a.x,z-a.z);
    if(d<best&&free(h,m,i,x,z,s)) {px=x;pz=z;best=d;}
  }
  a.x=px;a.z=pz;a.speed=0;
}

export function restoreHerd(m:TerrainModel,previous?:HerdMemory|null,s?:SpeeState) {
  const h=previous?structuredClone(previous):createHerd();
  for(let i=0;i<HERD_SIZE;i++) {
    const a=h.members[i];
    // A craft can land in a former grazing area. Resolve the displacement
    // before showing the returning herd, preserving individual history.
    if(!free(h,m,i,a.x,a.z,s)) relocate(h,m,i,s);
    a.near=!!s&&sq(a.x-s.player.x,a.z-s.player.z)<20**2;
    a.speed=0;
  }
  return h;
}

// A nearby peer can relay an alarm once. Only direct sight can start the
// longer reaction, preventing endless feedback between fleeing neighbours.
function steer(h:HerdMemory,i:number,s:SpeeState,m:TerrainModel,time:number,range2:number,period:number) {
  const a=h.members[i], g=group(i);
  const prior=a.alarm;
  const limit=s.cloak?2.8:7.5+Math.min(a.flights,4)*.5;
  let escape=a.yaw;
  if(range2<limit*limit&&m.visiblePoint({x:a.x,y:m.height(a.x,a.z)+.94,z:a.z},
    {...s.player,y:s.player.y+1.86})) {
    a.alarm=3;
    escape=Math.atan2(a.x-s.player.x,s.player.z-a.z);
  } else if(a.near&&a.alarm<1.6) {
    for(let j=g*6;j<g*6+6;j++) {
      const peer=h.members[j];
      if(peer.alarm>2.65&&sq(a.x-peer.x,a.z-peer.z)<7**2) {
        a.alarm=1.6;
        escape=peer.yaw;
        break;
      }
    }
  }
  if(!prior&&a.alarm) {a.flights++;h.flights++;}
  // Neighbours share the motion of the grazing patch. The smaller phase
  // offset and the individual home keep the group from marching in lockstep.
  const phase=time*.109+g*2.2+i*.14;
  const dx=homes[i][0]+5.1*Math.cos(phase)-a.x;
  const dz=homes[i][1]+4.3*Math.sin(phase*1.35)-a.z;
  if(!a.alarm&&sq(dx,dz)<1.1) {a.speed=0;return;}
  const target=a.alarm?escape:Math.atan2(dx,-dz);
  const turn=period*(a.alarm?5:2.6);
  const heading=a.yaw+Math.max(-turn,Math.min(turn,wrap(target-a.yaw)));
  const speed=a.alarm?3.9:.76+.13*Math.sin(.85*time+i);
  const reach=speed*period+.18;
  for(const offset of [0,.5,-.5,1.1,-1.1,1.9,-1.9,2.7,-2.7,Math.PI]) {
    const yaw=wrap(heading+offset);
    if(!free(h,m,i,a.x+reach*Math.sin(yaw),a.z-reach*Math.cos(yaw),s)) continue;
    a.yaw=yaw;
    a.speed=speed;
    return;
  }
  a.speed=0;
}

export function stepHerd(s:SpeeState,m:TerrainModel,w:Wildlife,dt:number) {
  const h=w.herd;
  h.tick=(h.tick+1)%60;
  for(let i=0;i<HERD_SIZE;i++) {
    const a=h.members[i];
    if(craftBlocks(s,a.x,a.z)) relocate(h,m,i,s);
    const d=sq(a.x-s.player.x,a.z-s.player.z);
    const previous=a.near;
    // Hysteresis prevents repeated promotion at the edge of a cell.
    a.near=d<(previous?25:20)**2;
    a.alarm=Math.max(0,a.alarm-dt);
    const interval=a.near?3:15;
    if(previous!==a.near||(h.tick+i)%interval===0) steer(h,i,s,m,w.time,d,interval/60);
    if(!a.speed) continue;
    // Integrate continuously even between coarse decisions. Cheap checks
    // each tick prevent clipping when neighbours converge or the ship lands.
    const step=a.speed*dt,x=a.x+step*Math.sin(a.yaw),z=a.z-step*Math.cos(a.yaw);
    if(!within(i,x,z)||!apart(h,i,x,z)||craftBlocks(s,x,z)||!openGround(m,x,z)) {
      a.speed=0;
      continue;
    }
    a.travel+=step;
    a.x=x;
    a.z=z;
  }
}

const counter=(n:number)=>Number.isSafeInteger(n)&&n>=0;
export function isHerdMemory(value:unknown,m?:TerrainModel):value is HerdMemory {
  if(!value||typeof value!=='object') return false;
  const h=value as HerdMemory;
  if(!counter(h.visits)||!counter(h.observations)||h.observations>h.visits||!counter(h.flights)
    ||!counter(h.tick)||h.tick>=60||!Array.isArray(h.members)||h.members.length!==HERD_SIZE
    ||!Array.isArray(h.pair)||h.pair.length!==2||!h.pair.every(p=>p&&counter(p.flights)&&counter(p.observations))
    ||h.observations!==h.pair[0].observations+h.pair[1].observations) return false;
  let flights=h.pair[0].flights+h.pair[1].flights;
  for(let i=0;i<HERD_SIZE;i++) {
    const a=h.members[i];
    if(!a||a.id!==i+2||!Number.isFinite(a.x)||!Number.isFinite(a.z)||!within(i,a.x,a.z)
      ||!Number.isFinite(a.yaw)||Math.abs(a.yaw)>Math.PI||!Number.isFinite(a.speed)||a.speed<0||a.speed>4
      ||typeof a.near!=='boolean'||!Number.isFinite(a.travel)||a.travel<0||a.travel>1e12
      ||!Number.isFinite(a.alarm)||a.alarm<0||a.alarm>3||!counter(a.flights)
      ||m&&!openGround(m,a.x,a.z)) return false;
    for(let j=group(i)*6;j<i;j++) {
      const b=h.members[j];
      if(sq(a.x-b.x,a.z-b.z)<2.25**2) return false;
    }
    flights+=a.flights;
  }
  return flights===h.flights;
}
