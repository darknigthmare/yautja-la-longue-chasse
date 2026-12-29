import type {PlanetFlight} from './planetFlight.ts';
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfacePoint} from './planetSurface.ts';
import {footing,occupiedAt} from './planetWalk.ts';
import {platformHeight} from './planetObstacles.ts';
import {occupiesDeck} from './planetInsertion.ts';
import {baseBlocks} from './fieldHabitat.ts';
import {fieldKit} from './fieldKit.ts';
import {Railway,type Coach} from './planetRail.ts';
import {carriage,running,schedule,trainAt} from './railSchedule.ts';

type Station=LatLon & {altitude:number};
type Ride={service:number;index:number;last:Station;turn:number;exit:boolean;doors?:Station};
const rides=new WeakMap<PlanetFlight,Ride>(),networks=new WeakMap<PlanetFlight,Railway>();
const tau=Math.PI*2;
const wrap=(angle:number)=>(angle%tau+tau)%tau;

export function railway(s:PlanetFlight){
  let network=networks.get(s);
  if(!network){network=new Railway();networks.set(s,network);}
  return network;
}
/** Freeze the same nearby track layout for collision and drawing. Release
 * the surveys when ascending, even if the flight is kept in a saved slot. */
export function frameRailway(s:PlanetFlight){
  if(s.agl>=360&&!rides.has(s)){networks.delete(s);return;}
  const network=railway(s);
  network.around(s,s.time);
  return network;
}
export function passenger(s:PlanetFlight){
  const ride=rides.get(s);
  if(ride){
    const side=ride.doors?Math.sign(Math.sin(inverseGeo(s,ride.doors).heading-ride.turn)):0;
    const line=railway(s).lines.find(l=>l.id===ride.service);
    const wait=line?running(line,s.time).wait:0;
    return {service:ride.service,index:ride.index,doors:side*Math.min(1,wait/.65)};
  }
}
const name=(kind:string)=>kind==='tram'?'Tramway':kind==='metro'?'Métro':'Train régional';
function approach(s:PlanetFlight){
  if(!s.onFoot||s.deck!=='quay'||s.recall||s.operation||s.auto||!s.ship)return;
  const network=railway(s);network.around(s,s.time);
  let nearest:Coach|undefined,best=Infinity;
  for(const coach of network.near(s,s.time,16)){
    const {service,car}=coach;
    if(car.car!=='tram-cab'&&car.car!=='metro-cab'&&car.car!=='metro-car'&&car.car!=='coach-car')continue;
    const motion=running(service,s.time);
    if(motion.wait<1||!schedule(service).legs.some(l=>l.down&&l.to>motion.head+.1))continue;
    const here=network.chart!.foot(coach.x,coach.z);
    const path=inverseGeo(s,here),angle=path.heading-coach.heading;
    const gap=Math.abs(path.metres*Math.sin(angle));
    if(gap<1.6||gap>5.8||path.metres>=best||Math.abs(path.metres*Math.cos(angle))>carriage[car.car]*.47||
      Math.abs(s.altitude-coach.height)>1.35)continue;
    // Do not board from a different platform through a wall.
    let clear=true;
    for(let d=.6;d<path.metres-1.6;d+=.6){
      const p=advanceGeo(s,path.heading,d);
      if(occupiedAt(p,s.altitude+.45,s.altitude+1.9,.26)){clear=false;break;}
    }
    if(clear){nearest=coach;best=path.metres;}
  }
  return nearest;
}

export function railPrompt(s:PlanetFlight){
  const ride=rides.get(s);
  if(ride){
    const service=railway(s).lines.find(l=>l.id===ride.service);
    if(!service)return 'Rejoindre le quai';
    const {wait,next,head}=running(service,s.time);
    const prefix=name(service.kind)+' · ';
    if(ride.doors)return prefix+'Descendre · '+Math.ceil(wait)+' s';
    const distance=next?Math.ceil(Math.max(0,next-head)):0;
    return prefix+(ride.exit?'Annuler la descente':'Descendre au prochain quai')+(distance?' · '+distance+' m':'');
  }
  const coach=approach(s);
  if(coach)return 'Monter · '+name(coach.service.kind)+' · '+Math.ceil(running(coach.service,s.time).wait)+' s';
}

function door(s:PlanetFlight,coach:Coach):Station|undefined{
  const c=railway(s).chart!.foot(coach.x,coach.z);
  for(const side of [-1,1])for(let d=2.15;d<6;d+=.42){
    const {lat,lon}=advanceGeo(c,coach.heading+side*Math.PI/2,d);
    const p={lat,lon},ground=surfacePoint(lat,lon);
    if(ground.wet||Math.abs(ground.height-coach.height)>1.25)continue;
    const stand=footing(p,ground.height+platformHeight,0,true,ground);
    if(stand?.deck!=='quay'||stand.altitude-ground.height<.5||occupiesDeck(s,p)||baseBlocks(fieldKit().snapshot(),p))continue;
    if(occupiedAt(p,stand.altitude+.34,stand.altitude+2.38,.42))continue;
    return {lat,lon,altitude:stand.altitude};
  }
}

/** A save never serialises a train or the transient OSM cache. Resume at the last
 * verified platform even if the player later opens the game without the tiles. */
export function stationSave(s:PlanetFlight):PlanetFlight{
  const ride=rides.get(s);
  return ride?{...s,...ride.last,deck:'quay',route:[],speed:0,vertical:0,rate:1,auto:false}:s;
}

function alight(s:PlanetFlight,stop:Station){
  Object.assign(s,stop,{deck:'quay',speed:0,vertical:0,rate:1,auto:false,route:[]});
  rides.delete(s);
}

function place(s:PlanetFlight,ride:Ride,coach:Coach){
  const p=railway(s).chart!.foot(coach.x,coach.z);
  s.lat=p.lat;s.lon=p.lon;s.altitude=coach.height+(coach.car.car==='tram-cab'?.42:.95);
  s.heading=wrap(s.heading+coach.heading-ride.turn);ride.turn=coach.heading;
  s.course=wrap(coach.heading);s.deck='train';
}

export function trainInteraction(s:PlanetFlight):boolean{
  const riding=rides.get(s);
  if(riding){
    if(riding.doors)alight(s,riding.doors);
    else riding.exit=!riding.exit;
    return true;
  }
  const coach=approach(s);if(!coach)return false;
  const station={lat:s.lat,lon:s.lon,altitude:s.altitude};
  const ride={service:coach.service.id,index:coach.car.index,last:station,turn:coach.heading,exit:false,doors:station};
  rides.set(s,ride);
  s.speed=0;s.rate=1;s.vertical=0;s.braking=false;s.fast=0;
  delete s.obstacle;delete s.recallIssue;
  s.heading=wrap(coach.heading);s.pitch=-.05;
  place(s,ride,coach);
  return true;
}

/** Never strand a player beyond available data. At the final verified platform
 * leave the car before the doors close. The ship stays at its original site. */
export function rideStep(s:PlanetFlight,dt:number){
  const ride=rides.get(s);if(!ride)return false;
  const time=s.time+dt,network=railway(s);
  network.around(s,time);
  const service=network.lines.find(q=>q.id===ride.service);
  const car=service&&trainAt(service,time).find(q=>q.index===ride.index);
  const coach=service&&car&&network.coach(service,car);
  if(!service||!coach){
    alight(s,ride.last);
    return false;
  }
  const {head,speed,wait}=running(service,time);
  if(wait>0){
    ride.doors??=door(s,coach);
    if(ride.doors){
      ride.last=ride.doors;
      if(ride.exit||wait<.5&&!schedule(service).legs.some(l=>l.down&&l.to>head+.1)){
        alight(s,ride.last);
        return true;
      }
    }
  }else delete ride.doors;
  s.speed=speed;place(s,ride,coach);
  return true;
}

/** Test the swept leg of a walker against the same physical carriage and bridge
 * height used by the renderer. A walker already overlapping can still step out. */
export function trainBlocks(s:PlanetFlight,p:LatLon,feet:number){
  if(s.deck==='train')return false;
  const network=railway(s);network.around(s,s.time);
  if(!network.lines.length)return false;
  const now=network.anchor!.locate(s.lat,s.lon),next=network.anchor!.locate(p.lat,p.lon);
  for(const q of network.near(p,s.time,16)){
    if(feet>q.height+4.4||feet+2.2<q.height)continue;
    const sin=Math.sin(q.heading),cos=Math.cos(q.heading);
    const depth=({x,z}:{x:number;z:number})=>Math.min(
      (q.car.car==='tram-cab'?1.66:1.94)-Math.abs((x-q.x)*cos+(z-q.z)*sin),
      carriage[q.car.car]/2+.38-Math.abs((x-q.x)*sin-(z-q.z)*cos));
    if(depth(next)>Math.max(0,depth(now)-1e-5))return true;
  }
  return false;
}
