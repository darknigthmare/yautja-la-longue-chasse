import {validBoard} from './boardingSave';
import type {Boarding,Courier} from './wreckOrbit';
import {validStationInterior,type StationInterior} from './stationInterior';
import {validCuts,type EarthCut} from './earthCuts';
import {validBiosphere,type Biosphere} from './biosphere';
import {validMemory,type SystemPage} from './systemMemory';
import {validExo,validWorks,type ExoSurface,type ExoDig,type ExoGallery} from './exoSurface';
import {validCharts,type StarCharts} from './galaxyRoutes';
import {validStarFlight,type StarFlight} from './starflight';
import {bankAngle,ATMOSPHERE,MAX_BANK} from './planetFrame';
import {validVoyage,type Voyage} from './voyage';
import {validSpaceSurvey,type SpaceSurvey} from './spaceSurvey';
import {BODY} from './solar';
import {SOLID_IDS,profile} from './worlds';
import {enuToGeo,geoToENU,WGS84,type GeoPoint} from './geo';
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy';
import {bayPose} from './launch';
import {dockingPose} from './docking';
import {bayReading,MAX_RANGE,OUTER_Z,stepBay,validBay,type BayMode} from './bayPilot';
import type {Controls} from './simulation';

/** Planet-fixed powered flight. Distances and velocities are metres and m/s.
 * The carrier holds its ground track while the pilot is aboard the skiff. */
import {cruiseVelocity,driveTuning} from './spaceDrive';
export type Helm=GeoPoint&{roll?:number;heading:number;pitch:number;east:number;north:number;up:number};
type Order='manual'|'brake'|'route'|'approach'|'return'|'align'|'surface';
export type SpaceLog={
  boarding?:Boarding;derelicts?:Courier[];
  cityMemory?:import('./cityLife').Community[];
  systemArchive?:SystemPage[];
  biosphere?:Biosphere;exoGalleries?:ExoGallery[];
  cuts?:EarthCut[];interior?:StationInterior;exo?:ExoSurface;exoDigs?:ExoDig[];
  charts?:StarCharts;interstellar?:StarFlight;berth?:BayMode;body?:string;carrierBody?:string;voyage?:Voyage;survey?:SpaceSurvey;
  reserve?:number;star?:string;pulse?:boolean;mark?:LatLon;
  carrier:Helm; skiff?:Helm; free:boolean; target:LatLon|null; order:Order;
  boost:boolean; warning:string;
};
const tau=2*Math.PI;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi));
const near=(v:number,end:number,amount:number)=>v+clamp(end-v,-amount,amount);
const blank={pitch:0,east:0,north:0,up:0};
const lower=ATMOSPHERE,upper=20000000;
export const sameOrbit=(log:SpaceLog)=>(log.body??'earth')===(log.carrierBody??'earth');
export const groundGate=(id:string)=>Math.min(650,profile(id).orbit*.19);
export const flightFloor=(id:string|undefined,shuttle:boolean)=>id?
  (shuttle?groundGate(id):Math.max(900,profile(id).orbit*.6)):(shuttle?lower:160000);
// Keep the geometry of the real reference sphere around a non-terrestrial body.
// The great-circle tangent is transported with the ship, including over a pole.
const deg=Math.PI/180;
function arc(p:LatLon,course:number,angle:number){
  const phi=p.lat*deg,lambda=p.lon*deg;
  const x=Math.cos(angle)*Math.cos(phi)-Math.sin(angle)*Math.cos(course)*Math.sin(phi);
  const y=Math.sin(angle)*Math.sin(course);
  const z=Math.cos(angle)*Math.sin(phi)+Math.sin(angle)*Math.cos(course)*Math.cos(phi);
  return {lat:Math.atan2(z,Math.hypot(x,y))/deg,lon:wrap(lambda+Math.atan2(y,x))/deg,
    heading:Math.atan2(Math.sin(course)*Math.cos(phi),Math.cos(angle)*Math.cos(course)*Math.cos(phi)-Math.sin(angle)*Math.sin(phi))};
}
function relative(p:GeoPoint,h:GeoPoint,id?:string){
  if(!id)return geoToENU(p,h);
  const r=BODY[id].radius+p.altitude,a=h.lat*deg,b=p.lat*deg,d=(p.lon-h.lon)*deg;
  const x=r*Math.cos(b)*Math.cos(d),y=r*Math.sin(b);
  return {east:r*Math.cos(b)*Math.sin(d),north:Math.cos(a)*y-Math.sin(a)*x,
    up:Math.sin(a)*y+Math.cos(a)*x-BODY[id].radius-h.altitude};
}
export function carrierENU(log:SpaceLog){return relative(log.carrier,helm(log),log.body);}
function pathTo(h:Helm,end:GeoPoint,id?:string){
  if(!id)return inverseGeo(h,end);
  const v=relative(end,h,id),r=BODY[id].radius;
  return {heading:Math.atan2(v.east,v.north),metres:r*Math.atan2(Math.hypot(v.east,v.north),v.up+r+h.altitude)};
}
export function newSpace(p:LatLon):SpaceLog{
  return {carrier:{lat:p.lat,lon:p.lon,altitude:408000,heading:Math.PI/2,...blank},free:true,
    target:null,order:'manual',boost:false,warning:''};
}
export function helm(log:SpaceLog){return log.skiff??log.carrier;}
export function speed(h:Helm){return Math.hypot(h.east,h.north,h.up);}
function stop(h:Helm){h.east=h.north=h.up=0;}
export function berthPoint(h:Helm,p:{x:number;y:number;z:number},id?:string){
  if(id){
    const r=BODY[id].radius+h.altitude+p.y,d=Math.hypot(p.x,p.z);
    const fix=arc(h,h.heading+Math.atan2(p.x,-p.z),Math.atan2(d,r));
    return {lat:fix.lat,lon:fix.lon,altitude:Math.hypot(r,d)-BODY[id].radius};
  }
  const c=Math.cos(h.heading),s=Math.sin(h.heading);
  return enuToGeo({east:c*p.x-s*p.z,north:-s*p.x-c*p.z,up:p.y},h);
}
export function separate(log:SpaceLog){
  const h=log.carrier,exit=bayPose(1);
  if(log.carrierBody)log.body=log.carrierBody;else delete log.body;
  log.skiff={...berthPoint(h,exit,log.body),...blank,heading:h.heading};
  const axis=bayHeading(log);
  Object.assign(log.skiff,{heading:axis,east:Math.sin(axis)*exit.velocity,north:Math.cos(axis)*exit.velocity});
  log.target=log.mark??null;delete log.mark;log.order='manual';log.boost=false;log.warning='';
}
export function berthOffset(p:GeoPoint,h:Helm,id?:string){
  const v=relative(p,h,id),c=Math.cos(h.heading),s=Math.sin(h.heading);
  return {x:c*v.east-s*v.north,y:v.up,z:-s*v.east-c*v.north};
}
// The carrier holds its planet-fixed position. Transport the axes of its
// berth to the active tangent plane, including during polar approaches.
export function bayHeading(log:SpaceLog){
  const base=log.carrier,h=log.skiff!;
  const half=(h.lon-base.lon)*deg*.5;
  return wrap(base.heading+2*Math.atan2(Math.sin(half)*Math.sin((h.lat+base.lat)*deg*.5),
    Math.cos(half)*Math.cos((h.lat-base.lat)*deg*.5)));
}
function bayFrame(log:SpaceLog){
  const h=log.skiff!,a=bayHeading(log),c=Math.cos(a),s=Math.sin(a);
  return {...berthOffset(h,log.carrier,log.body),vx:c*h.east-s*h.north,vy:h.up,vz:-s*h.east-c*h.north,
    yaw:wrap(h.heading-a-Math.PI),pitch:h.pitch,roll:h.roll??0};
}
export function bayInfo(log:SpaceLog){
  if(!log.skiff||!sameOrbit(log)||log.voyage)return null;
  const p=bayFrame(log);
  return {...p,...bayReading(p)};
}
export function bayCommand(log:SpaceLog,action:string){
  const mode=log.berth;
  if(!mode){
    if(action!=='dock')return false;
    const b=bayInfo(log);
    if(!b||!log.free||log.order==='surface'||log.survey)log.warning='Baie indisponible';
    else if(Math.hypot(b.x,b.y,b.z)>MAX_RANGE)log.warning='Baie à plus de 3 km · H pour le retour guidé';
    else if(b.z>OUTER_Z+.00001)log.warning='Rejoindre l’avant du vaisseau · H pour le guidage';
    else if(b.speed>120)log.warning='Freiner sous 120 m/s · X';
    else{
      log.berth='pilot';log.boost=log.pulse=false;log.order='manual';log.warning='';
    }
    return true;
  }
  if(typeof mode==='object')return true;
  if(action==='dock'||action==='recall'){
    const p=bayFrame(log);
    log.warning='';log.order='manual';
    if(p.z<=OUTER_Z+.00001){
      delete log.berth;
      if(action==='recall')log.order='return';
      else if(p.vz>0)log.order='brake';
    }else log.berth=action==='recall'?'guide':'exit';
  }else if(action==='back'){
    log.berth='pilot';log.order='brake';log.warning='';
  }else if(action==='guide'){
    log.berth=mode==='orient'?'pilot':'orient';log.warning='';
  }else if(action==='fast'||action==='turn')log.warning='Vitesse limitée dans le couloir';
  return true;
}
function pilotBay(log:SpaceLog,c:Controls,seconds:number){
  const h=log.skiff!,p=bayFrame(log);
  // Wait for neutral before returning the thrusters after an emergency
  // stop. A held key or touch button must not restart a rejected approach.
  const next=stepBay(p,log.berth!,c,seconds,log.order==='brake');
  const fix=berthPoint(log.carrier,p,log.body);
  if(fix.altitude<flightFloor(log.body,true)||fix.altitude>upper+300){
    stop(h);log.order='manual';log.warning='Limite du vol orbital';return;
  }
  Object.assign(h,fix);
  const axis=bayHeading(log),k=Math.cos(axis),s=Math.sin(axis);
  h.heading=wrap(axis+Math.PI+p.yaw);h.pitch=p.pitch;h.roll=p.roll;
  h.east=k*p.vx-s*p.vz;h.north=-s*p.vx-k*p.vz;h.up=p.vy;
  log.warning=next.warning;
  if(next.clear||Math.hypot(p.x,p.y,p.z)>MAX_RANGE){
    log.order=next.mode==='guide'?'return':'brake';
    delete log.berth;log.warning='Couloir dégagé';
    return;
  }
  log.berth=next.mode;
  if(typeof next.mode==='object'){log.order='manual';return 'dock' as const;}
  if(log.order==='brake'&&!speed(h)&&!c.forward&&!c.right&&!c.lift)log.order='manual';
}

export function spaceInfo(log:SpaceLog){
  const h=helm(log),fix=log.skiff&&sameOrbit(log)?carrierENU(log):null;
  const carrier=fix?Math.hypot(fix.north,fix.east,fix.up):null;
  const home=log.order==='return'||log.order==='align';
  const route=home?log.carrier:log.target;
  const path=route?pathTo(h,{altitude:h.altitude,...route},log.body):null;
  return {pilot:log.skiff?'skiff':'carrier',h,carrier,home,velocity:speed(h),range:path?.metres??null,
    bearing:path?wrap(path.heading-h.heading):null,rate:spaceRate(log)};
}
export function spaceRate(log:SpaceLog){
  if(log.berth||log.voyage||!log.boost||log.order==='align'||log.order==='brake')return 1;
  if(log.skiff&&sameOrbit(log)){
    const p=carrierENU(log);
    if(Math.hypot(p.east,p.north,p.up)<3000)return 4;
  }
  if(log.order==='return'||log.order==='route'||log.order==='approach'){
    const d=pathTo(helm(log),{altitude:0,...(log.order==='return'?log.carrier:log.target!)},log.body).metres;
    if(d<1000)return 4;
    if(d<30000)return 32;
  }
  if(log.body){
    const h=helm(log);
    return Math.max(1,Math.min(128,Math.ceil((h.altitude-flightFloor(log.body,!!log.skiff))/500)));
  }
  return 128;
}
export function setCourse(log:SpaceLog,fix:LatLon){
  if(log.berth||!position(fix))return;
  log.pulse=false;log.target={lat:fix.lat,lon:fix.lon};log.order='route';log.warning='';
}
export function spaceCommand(log:SpaceLog,action:'dock'|'back'|'guide'|'fast'|'recall'|'interact'){
  if(bayCommand(log,action))return;
  log.warning='';
  if(action!=='fast')log.pulse=false;
  if(action==='back'){log.order='brake';log.boost=false;}
  if(action==='fast')log.boost=!log.boost;
  if(action==='recall'&&log.skiff&&sameOrbit(log))log.order='return';
  if(action==='guide'&&log.target)log.order=log.order==='route'?'brake':'route';
  if(action==='interact'&&log.skiff){
    if(!log.target)log.target={lat:log.skiff.lat,lon:log.skiff.lon};
    log.order='approach';
  }
}
function turn(h:Helm,bearing:number,dt:number){
  h.heading=wrap(h.heading+clamp(wrap(bearing-h.heading),-1.6*dt,1.6*dt));
  h.pitch=near(h.pitch,0,dt);
}
// Isolate the open approach corridor from the large swept wings. Never step
// over the exclusion volume, even while the clock is compressed.
function obstructed(p:GeoPoint,h:Helm,id?:string){
  const at=berthOffset(p,h,id);
  return at.z>OUTER_Z&&at.z<390&&Math.abs(at.x)<318&&Math.abs(at.y)<88;
}
// Intersect the entire guided step in the same local box as manual flight.
// A compressed step may cross both walls without either endpoint inside.
function crossesBay(a:GeoPoint,b:GeoPoint,carrier:Helm,id?:string){
  const first=berthOffset(a,carrier,id),last=berthOffset(b,carrier,id);
  let enter=0,exit=1;
  for(const [x,y,lo,hi] of [[first.x,last.x,-318,318],[first.y,last.y,-88,88],[first.z,last.z,OUTER_Z,390]]){
    if(x===y){if(x<=lo||x>=hi)return false;continue;}
    const u=(lo-x)/(y-x),v=(hi-x)/(y-x);
    enter=Math.max(enter,Math.min(u,v));exit=Math.min(exit,Math.max(u,v));
    if(exit<=enter)return false;
  }
  return true;
}
function move(h:Helm,east:number,north:number,up:number,id?:string){
  const length=Math.hypot(east,north);
  if(length){
    const bearing=Math.atan2(east,north);
    const p=id?arc(h,bearing,length/(BODY[id].radius+h.altitude)):advanceGeo(h,bearing,length*WGS84.a/(WGS84.a+h.altitude));
    const delta=wrap(p.heading-bearing);
    const v=Math.hypot(h.east,h.north),course=Math.atan2(h.east,h.north)+delta;
    h.lat=p.lat;h.lon=p.lon;h.heading=wrap(h.heading+delta);
    h.east=v*Math.sin(course);h.north=v*Math.cos(course);
  }
  h.altitude+=up;
}
function follow(log:SpaceLog,h:Helm,dt:number){
  const home=log.order==='return'||log.order==='align',carrier=log.carrier;
  const dock=dockingPose(0);
  const end=home?berthPoint(carrier,dock,log.body):{...log.target!,altitude:h.altitude};
  // Stay above the dorsal structures until the whole formation is clear.
  const path=pathTo(h,end,log.body),length=path.metres*(1+h.altitude/(log.body?BODY[log.body].radius:WGS84.a));
  const point=home?berthOffset(h,carrier,log.body):null;
  let height=end.altitude;
  if(point&&point.z> -150&&Math.abs(point.x)<420&&point.z<530&&Math.abs(point.y)<160){
    height=carrier.altitude+(point.y<0?-195:195);
    if(Math.abs(point.y)<125){
      h.altitude=near(h.altitude,height,dt*70);
      h.up=Math.sign(height-h.altitude)*70;h.east=h.north=0;return;
    }
  }else if(home&&length>300)height=carrier.altitude+200;
  const dy=height-h.altitude;
  const remaining=Math.hypot(length,dy);
  if(remaining<.08){
    h.lat=end.lat;h.lon=end.lon;h.altitude=height;stop(h);
    if(home){
      log.order='align';
      const finish=wrap(carrier.heading+Math.PI);
      turn(h,finish,dt);
      if(Math.abs(wrap(h.heading-finish))<.001&&Math.abs(h.pitch)<.001){
        log.boost=false;return 'dock';
      }
    }else{
      const descent=log.order==='approach';
      log.order=descent?'surface':'manual';log.boost=false;
      return descent?'surface':'arrival';
    }
    return;
  }
  if(length>.1)turn(h,path.heading,dt);
  const accel=log.skiff?165:55;
  const cruise=Math.min(log.skiff?11500:8300,Math.sqrt(2*accel*remaining),speed(h)+dt*accel);
  const step=Math.min(cruise,remaining/dt),v=step*length/remaining;
  h.east=Math.sin(path.heading)*v;h.north=Math.cos(path.heading)*v;h.up=step*dy/remaining;
  move(h,h.east*dt,h.north*dt,h.up*dt,log.body);
}
export function stepSpace(log:SpaceLog,c:Controls,seconds:number,crossed?:(remaining:number)=>void){
  const h=helm(log);
  if(log.order==='surface')return 'surface';
  if(log.berth)return pilotBay(log,c,seconds);
  if(c.roll||c.yaw||c.right||h.roll)h.roll=bankAngle(h.roll??0,c,seconds);
  if(c.roll||c.forward||c.right||c.lift||c.yaw||c.pitch){log.order='manual';log.warning='';}
  const dt=seconds*spaceRate(log);
  if(log.order==='align'||log.order==='return'||log.order==='route'||log.order==='approach'){
    const before={...h},event=follow(log,h,dt);
    if(log.skiff&&sameOrbit(log)&&crossesBay(before,h,log.carrier,log.body)){
      Object.assign(h,before);stop(h);
      // Clear the wings before turning back across the carrier. A descent
      // uses the ventral corridor so the next vertical leg stays clear.
      const offset=berthOffset(h,log.carrier,log.body);
      const side=offset.y< -88||offset.y<88&&log.order==='approach'?-1:1;
      h.altitude=near(h.altitude,log.carrier.altitude+side*195,70*dt);
      return;
    }
    return event;
  }
  const shuttle=!!log.skiff;
  h.heading=wrap(h.heading+c.yaw*seconds*(shuttle?.78:.4));
  h.pitch=clamp(h.pitch+c.pitch*seconds*.78,-1.57,1.57);
  const limit=flightFloor(log.body,shuttle);
  if(log.pulse&&(c.forward<0||c.lift||h.altitude<limit+2500)){
    log.pulse=false;log.warning='Impulsion coupée';
  }
  if(log.order==='brake'){
    const v=speed(h),k=1-Math.min(1,dt*3);
    h.east*=k;h.north*=k;h.up*=k;
    if(v<.25){stop(h);log.order='manual';}
  }else if(log.pulse){
    // A held forward drive follows the live nose, never the navigation mark.
    const v=Math.min(shuttle?11500:8300,speed(h)+dt*4400);
    h.east=v*Math.sin(h.heading)*Math.cos(h.pitch);
    h.north=v*Math.cos(h.heading)*Math.cos(h.pitch);
    h.up=v*Math.sin(h.pitch);
  }else{
    // Hands off, the ship keeps its path: a descent that was set goes on to the air.
    if(c.forward||c.right||c.lift||c.yaw||c.pitch||c.sprint){
    const s=Math.sin(h.heading),k=Math.cos(h.heading),p=Math.cos(h.pitch),q=Math.sin(h.pitch);
    // Same handling as between worlds, with a stronger lift to leave or reach the air.
    const n=cruiseVelocity({x:h.east,y:h.north,z:h.up},{x:s*p,y:k*p,z:q},{x:-s*q,y:-k*q,z:p},c,dt,driveTuning.orbitLift);
    h.east=n.x;h.north=n.y;h.up=n.z;
    }
    const ratio=Math.max(1,speed(h)/(shuttle?11500:8300));
    h.east/=ratio;h.north/=ratio;h.up/=ratio;
  }
  if(log.body&&shuttle&&h.up<0){
    // Reserve room for the grounded skiff under the local collision solver.
    h.up=Math.max(h.up,-Math.sqrt(40*Math.max(0,h.altitude-limit)+36));
  }
  // Bound substeps only near the carrier. Far away the geodesic itself is exact.
  const delta=speed(h)*dt;
  const relative=shuttle&&sameOrbit(log)?carrierENU(log):null;
  const steps=relative&&Math.hypot(relative.east,relative.north,relative.up)<delta+800?Math.ceil(delta/16)||1:1;
  for(let i=0;i<steps;i++){
    const before={...h};
    // End the orbital leg at the interface, even at high time compression.
    // The host gives the unused wall time to the atmospheric integrator.
    const slice=dt/steps;
    const crossing=!log.body&&shuttle&&h.up<0&&h.altitude+h.up*slice<=limit;
    const part=crossing?(limit-h.altitude)/h.up:slice;
    move(h,h.east*part,h.north*part,h.up*part,log.body);
    if(crossing)h.altitude=limit;
    if(relative&&obstructed(h,log.carrier,log.body)){
      Object.assign(h,before);stop(h);log.pulse=false;log.boost=false;log.warning='Sécurité du sas · U en manuel ou H guidé';break;
    }
    if(h.altitude<=limit||h.altitude>=upper){
      h.altitude=clamp(h.altitude,limit,upper);
      if(shuttle&&h.altitude===limit&&h.up<0){
        if(crossing)crossed?.(clamp(seconds*(1-(i+part/slice)/steps),0,seconds));
        log.pulse=false;log.order='surface';log.warning='';
        return 'surface';
      }
      if(h.altitude===upper&&h.up>0)return 'escape';
      h.up=0;
      log.warning=h.altitude===upper?'Limite du vol orbital':shuttle?'Entrée disponible · E pour descendre':'Plancher orbital du vaisseau-mère';
    }
  }
}
function position(p:LatLon){
  return !!p&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180;
}
function validHelm(h:Helm,min:number){
  return position(h)&&Object.keys(h).every(k=>['lat','lon','altitude','heading','pitch','east','north','up','roll'].includes(k))
    &&h.altitude>=min&&h.altitude<=upper+300&&Number.isFinite(h.altitude)
    &&Math.abs(h.heading)<=tau&&Number.isFinite(h.heading)&&Number.isFinite(h.pitch)&&Math.abs(h.pitch)<=1.57
    &&(h.roll===undefined||Number.isFinite(h.roll)&&Math.abs(h.roll)<=MAX_BANK)
    &&[h.east,h.north,h.up].every(Number.isFinite)&&speed(h)<=11500.01;
}
export function validSpace(log:SpaceLog){
  return !!log&&Object.keys(log).every(k=>['boarding','derelicts','cityMemory','systemArchive','biosphere','exoGalleries','cuts','interior','exo','exoDigs','charts','interstellar','berth','carrier','skiff','target','order','boost','free','warning','body','carrierBody','voyage','reserve','star','pulse','survey','mark'].includes(k))
    &&(log.body===undefined||SOLID_IDS.includes(log.body))&&(log.carrierBody===undefined||SOLID_IDS.includes(log.carrierBody))
    &&(log.skiff||sameOrbit(log))
    &&(log.star===undefined||typeof log.star==='string'&&Object.hasOwn(BODY,log.star))
    &&(log.pulse===undefined||typeof log.pulse==='boolean')
    &&(log.mark===undefined||position(log.mark)&&Object.keys(log.mark).length===2)
    &&(log.reserve===undefined||Number.isFinite(log.reserve)&&log.reserve>=0&&log.reserve<=100)
    &&(log.survey===undefined||!log.voyage&&!log.body&&validSpaceSurvey(log.survey))
    &&(log.voyage===undefined||log.free&&log.order==='manual'&&validVoyage(log.voyage)&&log.voyage.skiff===!!log.skiff)
    &&validHelm(log.carrier,flightFloor(log.carrierBody,false))&&(log.skiff===undefined||log.free&&validHelm(log.skiff,flightFloor(log.body,true)))
    &&(log.charts===undefined||validCharts(log.charts))
    &&(!!log.interstellar===!!log.charts?.departure)
    &&(log.interstellar===undefined||log.free&&log.voyage&&!log.voyage.jump&&!log.survey&&!log.berth&&
       log.order==='manual'&&validStarFlight(log.interstellar)&&log.voyage.skiff===log.interstellar.skiff)
    &&(log.cuts===undefined||validCuts(log.cuts))
    &&(log.interior===undefined||!!log.interstellar&&log.interstellar.mode==='docked'&&!log.exo&&validStationInterior(log.interior,log.interstellar))
    &&(log.biosphere===undefined||validBiosphere(log.biosphere))
    &&validExo(log)&&validBoard(log)&&validMemory(log,validWorks)
    &&(log.berth===undefined||!!log.skiff&&sameOrbit(log)&&!log.survey&&!log.voyage&&!log.pulse&&!log.boost&&
      (log.order==='manual'||log.order==='brake')&&validBay(bayFrame(log),log.berth))
    &&(log.target===null||position(log.target)&&Object.keys(log.target).length===2)
    &&['manual','brake','route','approach','return','align','surface'].includes(log.order)
    &&(!['approach','return','align','surface'].includes(log.order)||!!log.skiff)
    &&(!['return','align'].includes(log.order)||sameOrbit(log))
    &&(!['approach','route'].includes(log.order)||!!log.target)
    &&typeof log.free==='boolean'&&typeof log.boost==='boolean'&&typeof log.warning==='string'&&log.warning.length<100;
}
