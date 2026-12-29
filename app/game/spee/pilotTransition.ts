import {ellipsoidal,orthometric} from './earthDatum.ts';
import {newFlight,type PlanetFlight} from './planetFlight.ts';
import {MAX_BANK,MAX_PITCH,SKIFF_LIMIT} from './planetFrame.ts';
import type {Helm} from './space.ts';
export {ATMOSPHERE,bankAngle} from './planetFrame.ts';

const compass=(n:number)=>((n%(2*Math.PI))+2*Math.PI)%(2*Math.PI);

/** Both helms use a planet-fixed east, north, up tangent frame in metres per
 * second. Course is distinct from the nose, including for sideways drifts.
 * Keep the whole vector until atmospheric forces have time to act on it. */
export function enterAtmosphere(h:Helm&{roll?:number},jd:number,boost=false,third=true):PlanetFlight{
  const {east,north,up,heading,pitch,altitude,roll=0}=h;
  if(![east,north,up,heading,pitch,altitude,roll].every(Number.isFinite)||
    Math.abs(roll)>MAX_BANK||Math.abs(pitch)>MAX_PITCH||Math.hypot(east,north,up)>SKIFF_LIMIT+.01)
    throw new RangeError('État orbital de la navette invalide');
  const flight=newFlight(h,jd,orthometric(h).altitude);
  const speed=Math.hypot(east,north);
  flight.manual=true;
  flight.heading=compass(heading);
  flight.pitch=pitch;flight.roll=roll;
  flight.course=speed?compass(Math.atan2(east,north)):flight.heading;
  flight.speed=speed;flight.vertical=up;
  flight.fast=boost?3:0;flight.rate=boost?128:1;
  flight.third=third;
  return flight;
}

/** Convert the flight vector back at its actual WGS84 position. Only the
 * remote upper boundary of free flight lies outside the orbital helm limits. */
export function leaveAtmosphere(s:PlanetFlight):Helm&{roll:number}{
  if(s.onFoot||s.landing||s.recall)throw new RangeError('Navette indisponible pour le vol orbital');
  const ratio=Math.max(1,Math.hypot(s.speed,s.vertical)/SKIFF_LIMIT);
  return {lat:s.lat,lon:s.lon,altitude:Math.min(20000000,ellipsoidal(s).altitude),
    heading:Math.atan2(Math.sin(s.heading),Math.cos(s.heading)),pitch:s.pitch,roll:s.roll??0,
    east:s.speed*Math.sin(s.course)/ratio,north:s.speed*Math.cos(s.course)/ratio,up:s.vertical/ratio};
}
