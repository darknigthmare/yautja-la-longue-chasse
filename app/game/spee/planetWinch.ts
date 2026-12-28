import {WINCH_LINE,WINCH_GRIP,WINCH_HOVER,WINCH_CLEARANCE,winchTravel,WELL_Z} from './planetFrame.ts';
import {advanceGeo,type LatLon} from './planetGeodesy.ts';
import {surfacePoint} from './planetSurface.ts';
import {occupiedAt} from './planetWalk.ts';
import {flightRoof} from './planetObstacles.ts';

// Local east / south deflection in metres and rates in m/s. The drum controls
// the vertical projection of the line, compensating for the extra slant length.
export type Pendulum={x:number;z:number;vx:number;vz:number};
type Wind={windX:number;windZ:number;gust:number};
export const LOWER_TIME=3.45,HOIST_TIME=4.1,STOW_TIME=1.15,SEAT_TIME=3.25;
export const SWAY_LIMIT=1.25,ANGLE_LIMIT=12,LOAD_LIMIT=2400;
const LIFT=WINCH_HOVER-WINCH_CLEARANCE;
const G=9.80665;
const norm=Math.hypot;
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const ease=(t:number)=>t*t*(3-2*t);
const speed=(t:number)=>6*t*(1-t);

export function winchDrive(time:number,rate=1){
  const elapsed=time-LOWER_TIME,stow=elapsed-HOIST_TIME;
  const attached=elapsed>=0;
  const span=!attached?LOWER_TIME:stow<0?HOIST_TIME:STOW_TIME;
  const distance=!attached?WINCH_LINE:stow<0?-LIFT:LIFT-WINCH_LINE;
  const fraction=clamp((!attached?time:stow<0?elapsed:stow)/span);
  const drop=Math.max(0,(!attached?0:stow<0?WINCH_LINE:WINCH_LINE-LIFT)+distance*ease(fraction));
  const lift=attached?WINCH_LINE-drop:0;
  const seat=clamp((stow-STOW_TIME)/SEAT_TIME);
  const velocity=rate*distance*speed(fraction)/span;
  const acceleration=rate*rate*distance*(6-12*fraction)/(span*span);
  const mass=attached?124:7.5;
  // A fairlead centres the hook and harness at both ends. Its smooth
  // engagement also forces zero transverse velocity at latch and touchdown.
  const upper=(drop-(attached?WINCH_LINE-LIFT:0))/3.2,lower=(WINCH_LINE-drop)/3;
  const room=clamp(Math.min(upper,lower));
  const blend=ease(room);
  const change=speed(room)*velocity*(lower<upper?-1/3:1/3.2);
  return {drop,lift,seat,attached,velocity,acceleration,mass,blend,change};
}
type Drive=ReturnType<typeof winchDrive>;

export function winchPose(d:Drive,p?:Pendulum){
  const x=p?.x??0,z=p?.z??0;
  const swayX=x*d.blend,swayZ=z*d.blend;
  const swayVX=(p?.vx??0)*d.blend+x*d.change,swayVZ=(p?.vz??0)*d.blend+z*d.change;
  const {drop,lift,seat}=d;
  const sway=norm(swayX,swayZ),cable=norm(drop,sway);
  const angle=Math.atan2(sway,drop)*180/Math.PI;
  // With prescribed vertical travel, the vertical component of the reaction
  // is m(g - d''). Project it along the taut line to obtain the drum load.
  const tension=drop>0?Math.max(0,d.mass*(G-d.acceleration))*cable/drop:0;
  return {swayX,swayZ,swayVX,swayVZ,drop,lift,seat,cable,angle,tension};
}
export type WinchPose=ReturnType<typeof winchPose>;

/** Integrate horizontal momentum in the tangent frame. The load experiences
 * relative-air drag, restoring force from line tension and an active damper.
 * Rate changes never negate the payload's existing horizontal velocity. */
export function integrateWinch(p:Pendulum|undefined,d:Drive,w:Wind,time:number,altitude:number,
  dt:number,braking:boolean,heading=0):Pendulum|undefined{
  if(d.blend===0)return;
  const x=p?.x??0,z=p?.z??0,vx=p?.vx??0,vz=p?.vz??0;
  const wind=norm(w.windX,w.windZ);
  const gust=Math.max(0,w.gust-wind)*(.5+.32*Math.sin(time*2.7)+.18*Math.sin(time*5.4));
  const gain=1+gust/Math.max(.1,wind);
  const u=w.windX*gain-vx,v=w.windZ*gain-vz;
  const airDensity=1.225*Math.exp(-Math.max(0,altitude)/8500);
  const cdArea=d.attached?1.52:.125;
  const drag=.5*airDensity*cdArea*norm(u,v,d.velocity)/d.mass;
  // Force along each horizontal axis divided by mass = -(g - d'') x / d.
  const restoring=Math.max(0,G-d.acceleration)/Math.max(d.drop,.15);
  const servo=braking?1:1-d.blend;
  const damping=.28+6*servo,stiffness=restoring+13*servo;
  // Relative to the moving trolley, an aft acceleration displaces the
  // suspended mass forward. The fairlead takes over as the line shortens.
  const rail=trolleyAcceleration(d)*d.blend;
  const ax=drag*u*(1-.95*servo)-stiffness*x-damping*vx+rail*Math.sin(heading);
  const az=drag*v*(1-.95*servo)-stiffness*z-damping*vz-rail*Math.cos(heading);
  const nextVX=vx+ax*dt,nextVZ=vz+az*dt;
  return {x:x+nextVX*dt,z:z+nextVZ*dt,vx:nextVX,vz:nextVZ};
}

function trolleyAcceleration(d:Drive){
  const step=.002;
  const delta=-step*d.velocity,gravity=-step*step*d.acceleration*.5;
  const y=d.lift;
  if(!d.attached||y<=0||winchTravel(y)===WELL_Z)return 0;
  return (winchTravel(y+delta+gravity)+winchTravel(y-delta+gravity)-2*winchTravel(y))/(step*step);
}

export function validPendulum(value:Pendulum|undefined){
  if(value===undefined)return true;
  return !!value&&typeof value==='object'&&Object.keys(value).length===4&&
    [value.x,value.z,value.vx,value.vz].every(Number.isFinite)&&
    norm(value.x,value.z)<=4&&norm(value.vx,value.vz)<=12;
}

// Check the next swept footprint, not just its endpoint. The broad phase
// encloses the cable, shoulder offset and body. A near wall is tested against
// smaller disks along the slant, including the swept radius between samples.
export function clearWinch(point:LatLon,base:number,old:WinchPose,next:WinchPose,heading=0,elevated=false){
  if(!old.drop&&!next.drop)return true;
  const travel=winchTravel(next.lift);
  const motion=norm(next.swayX-old.swayX,next.swayZ-old.swayZ)+Math.abs(travel-winchTravel(old.lift));
  const radius=norm(next.swayX,next.swayZ);
  const bearing=Math.atan2(next.swayX,-next.swayZ);
  const loaded=next.lift>0||old.lift>0;
  const rail=travel?advanceGeo(point,heading+Math.PI,travel):point;
  if(loaded&&next.lift<3){
    const foot=advanceGeo(rail,bearing,radius);
    const ground=surfacePoint(foot.lat,foot.lon);
    if(ground.wet&&!elevated||ground.height>base+next.lift+.01)return false;
  }
  const broad=flightRoof(point.lat,point.lon,radius+motion+travel+.86);
  if(broad===null)return true;
  const bottom=base+WINCH_LINE+WINCH_GRIP-Math.max(old.drop,next.drop);
  const tip=advanceGeo(rail,bearing,radius);
  // The same face may support the pilot. Exclude only the contact
  // tolerance under the boots, never a face higher along the cable.
  const low=base+Math.min(old.lift,next.lift);
  if(loaded&&(elevated?occupiedAt(tip,low+.3,low+2.4,.65+motion):
    (flightRoof(tip.lat,tip.lon,.65+motion)??0)>low))return false;
  if(broad<bottom-.24)return true;
  const samples=Math.max(1,Math.ceil(radius/.24));
  for(let i=1;i<=samples;i++){
    const p=advanceGeo(rail,bearing,radius*i/samples);
    const y=bottom+Math.max(old.drop,next.drop)*(1-i/samples);
    if(elevated){
      if(occupiedAt(p,y-.24,base+WINCH_LINE+WINCH_GRIP+.24,.54+motion))return false;
    }else{
      const roof=flightRoof(p.lat,p.lon,.54+motion);
      if(roof!==null&&roof>=y-.24)return false;
    }
  }
  return true;
}
