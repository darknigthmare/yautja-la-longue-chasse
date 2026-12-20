import {enuToGeo,geoToENU,WGS84,type GeoPoint} from './geo';
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy';
import {bayPose} from './launch';
import {dockingPose} from './docking';
import type {Controls} from './simulation';

/** Planet-fixed powered flight. Distances and velocities are metres and m/s.
 * The carrier holds its ground track while the pilot is aboard the skiff. */
export type Helm=GeoPoint&{heading:number;pitch:number;east:number;north:number;up:number};
type Order='manual'|'brake'|'route'|'approach'|'return'|'align'|'surface';
export type SpaceLog={
  carrier:Helm; skiff?:Helm; free:boolean; target:LatLon|null; order:Order;
  boost:boolean; warning:string;
};
const tau=2*Math.PI;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi));
const near=(v:number,end:number,amount:number)=>v+clamp(end-v,-amount,amount);
const blank={pitch:0,east:0,north:0,up:0};
const lower=120000,upper=20000000;
export function newSpace(p:LatLon):SpaceLog{
  return {carrier:{lat:p.lat,lon:p.lon,altitude:408000,heading:Math.PI/2,...blank},free:true,
    target:null,order:'manual',boost:false,warning:''};
}
export function helm(log:SpaceLog){return log.skiff??log.carrier;}
export function speed(h:Helm){return Math.hypot(h.east,h.north,h.up);}
function stop(h:Helm){h.east=h.north=h.up=0;}
export function berthPoint(h:Helm,p:{x:number;y:number;z:number}){
  const c=Math.cos(h.heading),s=Math.sin(h.heading);
  return enuToGeo({east:c*p.x-s*p.z,north:-s*p.x-c*p.z,up:p.y},h);
}
export function separate(log:SpaceLog){
  const h=log.carrier,exit=bayPose(1);
  log.skiff={...berthPoint(h,exit),...blank,heading:h.heading,
    east:Math.sin(h.heading)*exit.velocity,north:Math.cos(h.heading)*exit.velocity};
  log.target=null;log.order='manual';log.boost=false;log.warning='';
}
export function berthOffset(p:GeoPoint,h:Helm){
  const v=geoToENU(p,h),c=Math.cos(h.heading),s=Math.sin(h.heading);
  return {x:c*v.east-s*v.north,y:v.up,z:-s*v.east-c*v.north};
}
export function spaceInfo(log:SpaceLog){
  const h=helm(log),fix=log.skiff?geoToENU(log.carrier,h):null;
  const carrier=fix?Math.hypot(fix.north,fix.east,fix.up):null;
  const home=log.order==='return'||log.order==='align';
  const route=home?log.carrier:log.target;
  const path=route?inverseGeo(h,route):null;
  return {pilot:log.skiff?'skiff':'carrier',h,carrier,home,velocity:speed(h),range:path?.metres??null,
    bearing:path?wrap(path.heading-h.heading):null,rate:spaceRate(log)};
}
export function spaceRate(log:SpaceLog){
  if(!log.boost||log.order==='align'||log.order==='brake')return 1;
  if(log.skiff){
    const p=geoToENU(log.carrier,log.skiff);
    if(Math.hypot(p.east,p.north,p.up)<3000)return 4;
  }
  if(log.order==='return'||log.order==='route'||log.order==='approach'){
    const d=inverseGeo(helm(log),log.order==='return'?log.carrier:log.target!).metres;
    if(d<1000)return 4;
    if(d<30000)return 32;
  }
  return 128;
}
export function setCourse(log:SpaceLog,fix:LatLon){
  if(!position(fix))return;
  log.target={lat:fix.lat,lon:fix.lon};log.order='route';log.warning='';
}
export function spaceCommand(log:SpaceLog,action:'back'|'guide'|'fast'|'recall'|'interact'){
  log.warning='';
  if(action==='back'){log.order='brake';log.boost=false;}
  if(action==='fast')log.boost=!log.boost;
  if(action==='recall'&&log.skiff)log.order='return';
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
function obstructed(p:GeoPoint,h:Helm){
  const at=berthOffset(p,h);
  return at.z> -56&&at.z<390&&Math.abs(at.x)<318&&Math.abs(at.y)<88;
}
// Intersect the entire guided step in the same local box as manual flight.
// A compressed step may cross both walls without either endpoint inside.
function crossesBay(a:GeoPoint,b:GeoPoint,carrier:Helm){
  const first=berthOffset(a,carrier),last=berthOffset(b,carrier);
  let enter=0,exit=1;
  for(const [x,y,lo,hi] of [[first.x,last.x,-318,318],[first.y,last.y,-88,88],[first.z,last.z,-56,390]]){
    if(x===y){if(x<=lo||x>=hi)return false;continue;}
    const u=(lo-x)/(y-x),v=(hi-x)/(y-x);
    enter=Math.max(enter,Math.min(u,v));exit=Math.min(exit,Math.max(u,v));
    if(exit<=enter)return false;
  }
  return true;
}
function move(h:Helm,east:number,north:number,up:number){
  const length=Math.hypot(east,north);
  if(length){
    const bearing=Math.atan2(east,north);
    const p=advanceGeo(h,bearing,length*WGS84.a/(WGS84.a+h.altitude));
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
  const end=home?berthPoint(carrier,dock):{...log.target!,altitude:h.altitude};
  // Stay above the dorsal structures until the whole formation is clear.
  const path=inverseGeo(h,end),length=path.metres*(1+h.altitude/WGS84.a);
  const point=home?berthOffset(h,carrier):null;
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
  move(h,h.east*dt,h.north*dt,h.up*dt);
}
export function stepSpace(log:SpaceLog,c:Controls,seconds:number){
  const h=helm(log);
  if(log.order==='surface')return 'surface';
  if(c.forward||c.right||c.lift||c.yaw||c.pitch){log.order='manual';log.warning='';}
  const dt=seconds*spaceRate(log);
  if(log.order==='align'||log.order==='return'||log.order==='route'||log.order==='approach'){
    const before={...h},event=follow(log,h,dt);
    if(log.skiff&&crossesBay(before,h,log.carrier)){
      Object.assign(h,before);stop(h);
      // Clear the wings before turning back across the carrier. A descent
      // uses the ventral corridor so the next vertical leg stays clear.
      const offset=berthOffset(h,log.carrier);
      const side=offset.y< -88||offset.y<88&&log.order==='approach'?-1:1;
      h.altitude=near(h.altitude,log.carrier.altitude+side*195,70*dt);
      return;
    }
    return event;
  }
  const shuttle=!!log.skiff;
  h.heading=wrap(h.heading+c.yaw*seconds*(shuttle?.78:.4));
  h.pitch=clamp(h.pitch+c.pitch*seconds*.78,-1.46,1.42);
  if(log.order==='brake'){
    const v=speed(h),k=1-Math.min(1,dt*2);
    h.east*=k;h.north*=k;h.up*=k;
    if(v<.25){stop(h);log.order='manual';}
  }else{
    const a=dt*(shuttle?48:19)*(c.sprint?6:1);
    const s=Math.sin(h.heading),k=Math.cos(h.heading),f=c.forward*Math.cos(h.pitch);
    h.east+=a*(f*s+c.right*k);h.north+=a*(f*k-c.right*s);
    h.up+=a*(c.lift+c.forward*Math.sin(h.pitch));
    const ratio=Math.max(1,speed(h)/(shuttle?11500:8300));
    h.east/=ratio;h.north/=ratio;h.up/=ratio;
  }
  const limit=shuttle?lower:160000;
  // Bound substeps only near the carrier. Far away the geodesic itself is exact.
  const delta=speed(h)*dt;
  const relative=shuttle?geoToENU(log.carrier,h):null;
  const steps=relative&&Math.hypot(relative.east,relative.north,relative.up)<delta+800?Math.ceil(delta/16)||1:1;
  for(let i=0;i<steps;i++){
    const before={...h};
    move(h,h.east*dt/steps,h.north*dt/steps,h.up*dt/steps);
    if(shuttle&&obstructed(h,log.carrier)){
      Object.assign(h,before);stop(h);log.boost=false;log.warning='Sécurité du sas · H pour amarrer';break;
    }
    if(h.altitude<=limit||h.altitude>=upper){
      h.altitude=clamp(h.altitude,limit,upper);
      if(shuttle&&h.altitude===lower&&h.up<0){
        log.target=null;log.order='surface';log.boost=false;log.warning='';
        return 'surface';
      }
      h.up=0;
      log.warning=h.altitude===upper?'Limite haute du vol terrestre':shuttle?'Entrée disponible · E pour descendre':'Plancher orbital du vaisseau-mère';
    }
  }
}
function position(p:LatLon){
  return !!p&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180;
}
function validHelm(h:Helm,min:number){
  return position(h)&&Object.keys(h).every(k=>['lat','lon','altitude','heading','pitch','east','north','up'].includes(k))
    &&h.altitude>=min&&h.altitude<=upper+300&&Number.isFinite(h.altitude)
    &&Math.abs(h.heading)<=tau&&Number.isFinite(h.heading)&&Number.isFinite(h.pitch)&&Math.abs(h.pitch)<=1.57
    &&[h.east,h.north,h.up].every(Number.isFinite)&&speed(h)<=11500.01;
}
export function validSpace(log:SpaceLog){
  return !!log&&Object.keys(log).every(k=>['carrier','skiff','target','order','boost','free','warning'].includes(k))
    &&validHelm(log.carrier,160000)&&(log.skiff===undefined||log.free&&validHelm(log.skiff,lower))
    &&(log.target===null||position(log.target)&&Object.keys(log.target).length===2)
    &&['manual','brake','route','approach','return','align','surface'].includes(log.order)
    &&(!['approach','return','align','surface'].includes(log.order)||!!log.skiff)
    &&(!['approach','route'].includes(log.order)||!!log.target)
    &&typeof log.free==='boolean'&&typeof log.boost==='boolean'&&typeof log.warning==='string'&&log.warning.length<100;
}
