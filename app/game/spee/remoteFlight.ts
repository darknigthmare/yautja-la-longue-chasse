import { bodyHeight, hasBodyDEM } from './bodyDEM';
import { bankAngle, SKIFF_LIMIT } from './planetFrame';
import { berthOffset, groundGate } from './space';
import { sitePosition, worldSite, worldAir } from './worlds';
import type { Site } from './geo';
import type { Controls, SpeeState } from './simulation';
import type { TerrainModel } from './terrainModel';

const {sin,cos,atan2,hypot,min,max}=Math;
const wrap=(v:number)=>atan2(sin(v),cos(v));

export function mappedBody(id?:string){return hasBodyDEM(id??'');}
export function roaming(s:SpeeState){
  return !!(s.space?.free&&s.space.skiff&&s.space.body===s.location&&mappedBody(s.location));
}

// Parallel transport of heading across two tangent planes. A polar map
// uses zero longitude while the incoming craft can have any meridian.
export function meridianTurn(site:Site,fix:{lat:number;lon:number}){
  const half=Math.PI/360,d=(fix.lon-site.lon)*half;
  return 2*atan2(sin(d)*sin((fix.lat+site.lat)*half),cos(d)*cos((fix.lat-site.lat)*half));
}

// Orbit reports height above the mapped surface. Locally the Y axis
// instead measures displacement from the current tangent plane.
export function localGate(s:SpeeState,site:Site){
  const gate=groundGate(s.location);
  if(!roaming(s))return gate;
  const fix=sitePosition(site,s.ship),h=s.space!.skiff!;
  return gate+bodyHeight(s.location,fix.lat,fix.lon)-bodyHeight(s.location,h.lat,h.lon)
    -(fix.altitude-s.ship.y);
}

// The navigation archive holds one rounded origin and a sub-metre offset.
// Replacing that origin must not change radial height, course or true speed.
function recenter(s:SpeeState,old:Site){
  const id=s.location,fix=sitePosition(old,s.ship);
  const site=worldSite(id,fix.lat,fix.lon)!;
  const delta=meridianTurn(old,fix)-meridianTurn(site,fix);
  const c=cos(delta),u=sin(delta),x=s.vx,z=s.vz;
  s.yaw=wrap(s.yaw+delta);
  s.vx=c*x-u*z;s.vz=u*x+c*z;
  const h=s.space!.skiff!;
  h.lat=fix.lat;h.lon=fix.lon;
  fix.altitude+=bodyHeight(id,old.lat,old.lon)-bodyHeight(id,site.lat,site.lon);
  s.ship=berthOffset(fix,{...h,lat:site.lat,lon:site.lon,altitude:0,heading:0},id);
  s.siteId=site.id;
}

export function flyMapped(s:SpeeState,c:Controls,m:TerrainModel,dt:number){
  const h=s.space!.skiff!,a=s.ship,site=m.site;
  h.roll=bankAngle(h.roll??0,c,dt);
  const height=m.height(a.x,a.z),agl=a.y-height;
  const free=min(1,max(0,(agl-15)/120));
  const strength=free*free*(3-2*free);
  const stick=hypot(c.forward,c.right);
  const cruise=(c.sprint?38:14)+strength*(c.sprint?SKIFF_LIMIT-38:420);
  const previous=localGate(s,site);
  // Keep the incoming inertial velocity. Throttle alters velocity over
  // time. Near the pad, station keeping takes over for precise placement.
  const input=cruise/max(1,stick);
  const dx=input*(c.forward*sin(s.yaw)+c.right*cos(s.yaw))-s.vx;
  const dz=input*(-c.forward*cos(s.yaw)+c.right*sin(s.yaw))-s.vz;
  const accel=28+strength*(c.sprint?260:56);
  const fraction=min(1,dt*accel/max(.001,hypot(dx,dz)));
  s.vx+=dx*fraction;s.vz+=dz*fraction;
  const strata=min(1,max(0,(agl-31)/40));
  const power=9+strata*(c.sprint?61:23);
  const lift=agl<5&&c.lift<=0?1:c.lift;
  s.thrust=worldAir(s.location,agl).gravity+power*lift;
  s.vertical+=dt*(power*lift-.9*s.vertical);
  const cap=SKIFF_LIMIT/max(SKIFF_LIMIT,hypot(s.vx,s.vz,s.vertical));
  s.vx*=cap;s.vz*=cap;s.vertical*=cap;
  // Sweep the complete leg, even at 11.5 km/s. The safety envelope lifts
  // above a ridge instead of stopping at a former sector boundary.
  const steps=max(1,Math.ceil(hypot(s.vx,s.vz)*dt/4));
  let floor=height;
  for(let i=1;i<=steps;i++){
    const span=i*dt/steps;
    floor=max(floor,m.height(a.x+s.vx*span,a.z+s.vz*span));
  }
  a.x+=s.vx*dt;a.z+=s.vz*dt;
  const low=floor+min(31,max(0,agl));
  const next=localGate(s,site);
  a.y=max(low,a.y+s.vertical*dt+(next-previous)*strength);
  if(a.y===low&&s.vertical<0)s.vertical=0;
  // At 60 Hz a 192 m radius leaves one complete step of margin in
  // the collision grid. The new origin preserves the exact fix.
  let gate=next;
  if(hypot(a.x,a.z)>192){
    recenter(s,site);
    gate=localGate(s,worldSite(s.location,h.lat,h.lon)!);
  }
  if(s.ship.y>=gate-.00001){
    s.ship.y=gate;
    if(c.lift>0&&s.vertical>0)return true;
    s.vertical=min(0,s.vertical);
  }
  return false;
}
