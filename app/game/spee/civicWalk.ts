import {authenticMeal,type Hospitality} from './civicHospitality';
import type {SpeeState,Controls} from './simulation';
import {isHomeworldInteriorWalkableV64,nearestHomeworldInteriorTargetV64,type HomeworldInteriorV64} from '../systems/homeworldInteriorsV64';
import {METRE,doorHere,byService,byDoor,cityDoors,citySpot,type CityDoor} from './civicDoors';

export type Chamber={room:string;x:number;z:number;yaw:number;pitch:number};
export type Witness='protect'|'restitution'|'investigate';
type Outcome='protected-witness'|'ordered-restitution'|'continued-investigation';
export type CivicRecord={
  version:1;rooms:string[];greetings:string[];proof:number;
  choice?:Witness;audience?:Outcome;inside?:Chamber;way?:string;meal?:Hospitality;
};
export const evidencePoints=['suspect-trophy-point','memory-register-point','witness-point'] as const;
export const outcomes={protect:'protected-witness',restitution:'ordered-restitution',investigate:'continued-investigation'} as const;
export const blankCivic=():CivicRecord=>({version:1,rooms:[],greetings:[],proof:0});
export const civicRecord=(s:SpeeState)=>s.civic??=blankCivic();
const allowed=(o:object,keys:string[])=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
const unique=(l:string[],max:number)=>Array.isArray(l)&&l.length<=max&&new Set(l).size===l.length&&l.every(v=>typeof v==='string');

export function validCivic(s:SpeeState,b:CivicRecord){
  if(!allowed(b,['version','rooms','greetings','proof','choice','audience','inside','way','meal'])||b.version!==1||
    !unique(b.rooms,cityDoors.length)||!b.rooms.every(id=>byDoor.has(id))||!unique(b.greetings,12)||
    !b.greetings.every(id=>b.rooms.includes(byService.get(id)?.id??'')&&
      !['suspect-trophy-point','mausoleum-service','memory-service'].includes(id))||
    !Number.isInteger(b.proof)||b.proof<0||b.proof>3)return false;
  for(let i=0;i<b.proof;i++){
    const id=evidencePoints[i];
    if(!b.rooms.includes(byService.get(id)!.id)||i>0&&!b.greetings.includes(id))return false;
  }
  if(b.choice!==undefined&&(typeof b.choice!=='string'||!Object.hasOwn(outcomes,b.choice)||b.proof!==3))return false;
  if(b.audience!==undefined&&(!b.choice||b.audience!==outcomes[b.choice]||!b.greetings.includes('audience-point')))return false;
  if(b.way!==undefined&&!byDoor.has(b.way))return false;
  if(b.inside!==undefined){
    const p=b.inside,log=s.phase==='space'?s.space:undefined;
    if(!allowed(p,['room','x','z','yaw','pitch'])||!b.rooms.includes(p.room)||log?.exo?.phase!=='foot'||
      log.exo.body===undefined||![log.exo.lat,log.exo.lon,log.exo.altitude].every(Number.isFinite)||
      doorHere(log)?.id!==p.room||![p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)||
      Math.abs(p.yaw)>Math.PI||Math.abs(p.pitch)>1.24||!walkable(byDoor.get(p.room)!.room,p.x,p.z))return false;
  }
  return b.meal===undefined||authenticMeal(b);
}

/** Saved local coordinates are metres. Only the original campaign geometry
 * deals in plan units. Never multiply a depth by the isometric screen scale. */
export function walkable(r:HomeworldInteriorV64,x:number,z:number){
  // A contact may slide along the cut face. Remove only sub-nanometre
  // conversion error, otherwise an exact round trip can stick to a jamb.
  const unit=(m:number)=>Math.round(m/METRE*1e8)/1e8;
  return isHomeworldInteriorWalkableV64(r,{x:unit(x),y:unit(z)});
}
export function enterRoom(s:SpeeState,id:string){
  const door=s.phase==='space'?doorHere(s.space):undefined;
  if(!door||door.id!==id||s.civic?.inside)return false;
  const {room}=door,p=room.spawn;
  if(!walkable(room,p.x*METRE,p.y*METRE))return false;
  const record=civicRecord(s);
  record.inside={room:id,x:p.x*METRE,z:p.y*METRE,yaw:0,pitch:-.1};
  if(!record.rooms.includes(id))record.rooms.push(id);
  if(record.way===id)delete record.way;
  return true;
}
export function focusRoom(p:Chamber){
  const r=byDoor.get(p.room)!.room;
  return nearestHomeworldInteriorTargetV64(r,{x:p.x/METRE,y:p.z/METRE});
}
export function leaveRoom(s:SpeeState){
  const p=s.civic?.inside;
  if(!p||s.civic?.meal?.state.pending||focusRoom(p)?.kind!=='exit')return false;
  const e=s.space?.exo;
  if(e){
    // Leave at the very same exterior coordinates, looking away from the door.
    const facing=byDoor.get(p.room)!.angle;
    e.heading=Math.atan2(Math.sin(facing),Math.cos(facing));e.pitch=0;
  }
  delete s.civic!.inside;
  return true;
}
export const turn=(r:number)=>Math.atan2(Math.sin(r),Math.cos(r));
export function chamberStep(p:Chamber,c:Controls,look:{yaw:number;pitch:number},seconds:number){
  const room=byDoor.get(p.room)!.room;
  return walkPlan(p,c,look,seconds,(x,z)=>walkable(room,x,z));
}
export function walkPlan(p:Chamber,c:Controls,look:{yaw:number;pitch:number},seconds:number,
  clear:(x:number,z:number)=>boolean){
  const dt=Math.max(0,Math.min(.1,seconds));
  p.yaw=turn(p.yaw+c.yaw*dt+look.yaw);
  p.pitch=Math.max(-1.24,Math.min(1.24,p.pitch+c.pitch*dt+look.pitch));
  const size=Math.hypot(c.right,c.forward);
  if(!size)return 0;
  const length=(c.sprint?4.7:2.55)*dt*(c.stride??1)/Math.max(size,1);
  const a=Math.sin(p.yaw),b=Math.cos(p.yaw);
  const n=Math.max(1,Math.ceil(length*size/.047));
  const dx=(c.forward*a+c.right*b)*length/n,dz=(c.right*a-c.forward*b)*length/n;
  const x=p.x,z=p.z;
  // Split axes for sliding against jambs. No step can cross a thin partition.
  for(let i=0;i<n;i++){
    if(dx&&clear(p.x+dx,p.z))p.x+=dx;
    if(dz&&clear(p.x,p.z+dz))p.z+=dz;
  }
  return Math.hypot(p.x-x,p.z-z);
}

export const facing=(dx:number,dz:number,yaw:number)=>({distance:Math.hypot(dx,dz),turn:turn(Math.atan2(dx,-dz)-yaw)});
export function directions(s:SpeeState,at=citySpot(s.space)){
  if(!at)return;
  const b=s.civic;
  const target=b?.way&&byDoor.get(b.way);
  const way=(d:CityDoor)=>({id:d.id,name:d.name,place:d.district,home:d.domestic,
    seen:!!b?.rooms.includes(d.id),...facing(d.x-at.x,d.z-at.z,s.space!.exo!.heading)});
  const door=doorHere(s.space);
  return {here:door?way(door):undefined,chosen:target?way(target):undefined,
    nearest:cityDoors.map(way).sort((a,b)=>a.distance-b.distance).slice(0,3)};
}
