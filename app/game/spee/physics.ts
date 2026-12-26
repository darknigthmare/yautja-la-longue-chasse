/** SI units. 1976 standard atmosphere to 84.852 km geopotential altitude,
 * then a bounded exponential tail for the game's very high corridor. */
const g0=9.80665, gas=287.05287, re=6356766;
const levels=[0,11000,20000,32000,47000,51000,71000,84852];
const lapse=[-.0065,0,.001,.0028,0,-.0028,-.002,0];
const temperature=[288.15],pressure=[101325];
function ratio(base:number,rate:number,h:number) {
  return rate?Math.pow(1+rate*h/base,-g0/(gas*rate)):Math.exp(-g0*h/(gas*base));
}
for(let i=0;i<levels.length-1;i++) {
  const h=levels[i+1]-levels[i];
  temperature.push(temperature[i]+lapse[i]*h);
  pressure.push(pressure[i]*ratio(temperature[i],lapse[i],h));
}
export function atmosphere(altitude:number) {
  const h=Math.max(-500,altitude);
  const height=h*re/(re+h);
  let i=0;
  while(i<levels.length-1&&height>=levels[i+1]) i++;
  const delta=height-levels[i], kelvin=temperature[i]+delta*lapse[i];
  const pascal=h>120000?0:pressure[i]*ratio(temperature[i],lapse[i],delta);
  return {kelvin,pascal,density:pascal/(gas*kelvin),gravity:3.986004418e14/(6371000+h)**2,
    sound:pascal?Math.sqrt(1.4*gas*kelvin):0};
}
export type Insertion='ship'|'pod'|'drop';
// Fictional vehicle envelopes. Drag area equals Cd times frontal area.
// Below the orbital braking arc the powered approach follows a radial guide.
export const vehicle={
  ship:{mass:18600,area:14.5,brake:26,speed:2400,release:42},
  pod: {mass:930,area:5.7,brake:17,speed:440,release:15600},
  drop:{mass:185,area:.87,brake:13,speed:95,release:3600},
};
export function drag(density:number,velocity:number,mode:Insertion) {
  return -.5*density*vehicle[mode].area*velocity*Math.abs(velocity);
}
export function verticalStep(y:number,v:number,goal:number,dt:number,mode:Insertion,landing=false,lift=0) {
  const craft=vehicle[mode], air=atmosphere(y);
  const gap=Math.abs(goal-y), up=goal>y;
  const qLimit=mode==='ship'?45000:mode==='pod'?14000:4200;
  const cruise=Math.min(craft.speed,Math.sqrt(2*qLimit/Math.max(1e-8,air.density)));
  const brake=landing?5:craft.brake;
  const limit=landing?Math.min(16,Math.max(.5,gap*1.35)):cruise;
  // In a pod the pilot controls descent speed inside the aerodynamic
  // and braking envelope. Braking never reverses the capsule into its escort.
  const pod=mode==='pod'&&!up&&!landing;
  const target=pod&&lift>0?limit+(Math.min(12,limit)-limit)*Math.min(1,lift):limit;
  const command=(up?1:-1)*Math.min(target,Math.sqrt(2*brake*.84*gap));
  const passive=drag(air.density,v,mode)/craft.mass-air.gravity;
  // A falling scout opens the retrothrusters only for terminal braking.
  const thrust=mode==='drop' && gap>340?0:Math.min(air.gravity+brake,
    Math.max(mode==='ship'?-brake:pod&&lift<0?brake*Math.max(-1,lift):0,(command-v)/dt-passive));
  const speed=v+(passive+thrust)*dt;
  const dy=(speed+v)*.5*dt;
  if(gap<.001 || (up?dy>=gap:-dy>=gap)) return {y:goal,v:0,thrust,arrived:true};
  return {y:y+dy,v:speed,thrust,arrived:false};
}

// Ordinary game time is always 60 Hz. Only the powered/ballistic segment
// advances extra physical seconds. Every physical step lasts 1/60 s.
export function timeRate(h:number,realtime:boolean,fast:boolean) {
  if(realtime&&!fast) return 1;
  const factor=h>=80000?64:h>=20000?36:h>=3000?20:h>=360?10:h>=80?4:1;
  return factor*(fast?4:1);
}

export const START_JD=Date.UTC(2026,2,20,13)/86400000+2440587.5;
export function sunPosition(jd:number) {
  // Solar mean anomaly, apparent longitude, obliquity and Greenwich sidereal angle.
  const d=jd-2451545, rad=Math.PI/180;
  const a=rad*(357.529+.98560028*d);
  const lambda=rad*(280.459+.98564736*d+1.915*Math.sin(a)+.020*Math.sin(2*a));
  const epsilon=rad*(23.439-.00000036*d);
  const declination=Math.asin(Math.sin(epsilon)*Math.sin(lambda));
  const ra=Math.atan2(Math.cos(epsilon)*Math.sin(lambda),Math.cos(lambda));
  const lon=ra-rad*(280.46061837+360.98564736629*d);
  return {x:Math.cos(lon)*Math.cos(declination),y:Math.sin(lon)*Math.cos(declination),z:Math.sin(declination)};
}
export function localSun(jd:number,latitude:number,longitude:number) {
  const lat=latitude*Math.PI/180,lon=longitude*Math.PI/180,s=sunPosition(jd);
  const h=s.x*Math.cos(lon)+s.y*Math.sin(lon);
  return {x:s.y*Math.cos(lon)-s.x*Math.sin(lon),y:h*Math.cos(lat)+s.z*Math.sin(lat),
    z:h*Math.sin(lat)-s.z*Math.cos(lat)};
}

// Powered transition in an Earth-fixed frame. At u=0 the ground track
// is stationary over the site. At u=1 it matches a prograde, circular
// orbit at the turning latitude. No impulsive changes at either endpoint.
export const INTERFACE=120000;
export const BURN_TIME=420;
export function orbitArc(site:{lat:number;lon:number},orbit:number,u:number,outbound:boolean) {
  const rad=Math.PI/180,lat=site.lat*rad,lon=site.lon*rad;
  const R=6371000, r=R+orbit, mu=3.986004418e14;
  const angularSpeed=Math.sqrt(mu/r**3)-7.292115e-5*Math.cos(lat);
  const delta=orbit-INTERFACE,sign=outbound?1:-1;
  const height=INTERFACE+delta*u*u*(3-2*u);
  const vertical=sign*delta*6*u*(1-u)/BURN_TIME;
  const speed=(R+height)*angularSpeed*u;
  const angle=sign*.5*BURN_TIME*angularSpeed*u*u;
  // Great circle with east as the tangent at the atmospheric interface,
  // well-defined even at the poles and when crossing the date line.
  const a=Math.cos(lat)*Math.cos(angle), b=Math.sin(angle), z=Math.sin(lat)*Math.cos(angle);
  const x=a*Math.cos(lon)-b*Math.sin(lon),y=a*Math.sin(lon)+b*Math.cos(lon);
  const point={lat:Math.atan2(z,Math.hypot(x,y))/rad,lon:Math.atan2(y,x)/rad,altitude:height};
  const omega=angularSpeed*u+7.292115e-5*Math.cos(lat);
  const radial=delta*(6-12*u)/BURN_TIME**2+mu/(R+height)**2-(R+height)*omega**2;
  const tangent=sign*angularSpeed*(R+height)/BURN_TIME+2*vertical*omega;
  return {point,height,vertical,speed,thrust:Math.hypot(radial,tangent),range:R*Math.abs(angle)};
}
