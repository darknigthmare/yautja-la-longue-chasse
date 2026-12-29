import {
  earthFieldDangerAt,earthFieldMove,earthFieldHuntPending,type EarthFieldContract,
  type EarthFieldPoint,type EarthFieldView,
} from '../systems/earthFieldContracts';
import {ARGOS_ROOMS,type ArgosOperation} from '../systems/earthArgosEscape';
import {earthPackAtHome} from '../systems/earthPackOuting';
import {neighbourSteps,dutyPoint,type Chart} from './earthTraverse';
import {dutyGoal,type DutyRecord} from './earthLedger';
import {inverseGeo,type LatLon} from './planetGeodesy';
import {linksOf} from './earthGestures';

type Room=ArgosOperation['room'];
export const roomOffsets:Record<Room,[number,number]>={
  cell:[0,0],passage:[6,0],lockers:[6,-6],lab:[12,-6],control:[6,6],roof:[12,6],
};
export const roomIds=Object.keys(roomOffsets) as Room[];
export function facility(g:Chart,r:DutyRecord,room:Room,a=0,b=0){
  const at=r.argosAt??{x:0,lane:0 as const};
  const [along,right]=roomOffsets[room];
  return dutyPoint(g,at,along+a,right+b);
}
export function otherRooms(g:Chart,r:DutyRecord,op:ArgosOperation){
  return linksOf(op).map(room=>({room,name:ARGOS_ROOMS[room].label,at:facility(g,r,room)}));
}

const same=(a:EarthFieldPoint,b:EarthFieldPoint)=>a.x===b.x&&a.lane===b.lane;
export function isExit(c:EarthFieldContract,v:EarthFieldView){
  return v.stage==='ready'&&(!v.pack||earthPackAtHome(v))&&!earthFieldHuntPending(v)&&c.exits.some(q=>same(q,v));
}
export function passable(c:EarthFieldContract,v:EarthFieldView,p:EarthFieldPoint,d:typeof neighbourSteps[number]['direction']){
  if(v.pack&&!v.pack.safePassage&&p.x===2&&d==='right')return null;
  if(c.id==='T-CT-01B'&&p.lane===1&&c.tiles[1][p.x]==='#'&&d!=='up')return null;
  return earthFieldMove(c,{...v,x:p.x,lane:p.lane},d);
}

/** Show only the next walkable turn. This operates on the scout's readings,
 * never on inputs or position. Prefer a safe step among equal length routes. */
export function dutyPath(c:EarthFieldContract,v:EarthFieldView){
  const goal=dutyGoal(c,v);
  const desired=goal?[goal.at]:c.exits;
  const path:EarthFieldPoint[][]=[[{x:v.x,lane:v.lane}]],seen=new Set([v.x*3+v.lane]);
  if(earthFieldHuntPending(v))return path[0];
  for(let n=0;n<path.length;n++){
    const run=path[n],at=run.at(-1)!;
    if(desired.some(q=>same(q,at)))return run;
    const steps:EarthFieldPoint[]=[];
    for(const dir of neighbourSteps){
      const p=passable(c,v,at,dir.direction);
      if(!p||seen.has(p.x*3+p.lane))continue;
      seen.add(p.x*3+p.lane);
      if(!n&&earthFieldDangerAt(c,v,p))steps.push(p);
      else steps.unshift(p);
    }
    for(const next of steps)path.push([...run,next]);
  }
  return path[0];
}

export function dutyBearing(here:LatLon&{heading:number},at:LatLon){
  const {metres,heading}=inverseGeo(here,at),a=heading-here.heading;
  return {at,metres,angle:Math.atan2(Math.sin(a),Math.cos(a))};
}
