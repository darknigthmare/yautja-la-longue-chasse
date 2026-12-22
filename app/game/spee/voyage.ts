import { AU, BODIES, BODY, position, rotation, type Vec3 } from './solar.ts';
import { WGS84, ecefToGeo, geoToECEF, type GeoPoint } from './geo.ts';
import { SOLID_IDS, eclipticToBody, profile } from './worlds.ts';
import { ATMOSPHERE, MAX_BANK, MAX_PITCH, SKIFF_LIMIT } from './planetFrame.ts';
import {cruiseVelocity,driveTuning,homing,pulseSpeed} from './spaceDrive.ts';
import type { Helm } from './space.ts';
import type { Controls } from './simulation.ts';

// Same right-handed, heliocentric J2000 ecliptic axes as solar.position.
// Positions are metres. Conventional velocities include the parent body's
// translation and surface rotation. The jump field carries the ship in
// addition to its conventional velocity, which is restored on interruption.
export type Jump={elapsed:number;duration:number;distance:number;cost:number;drift:Vec3};
export type Voyage={
  position:Vec3;velocity:Vec3;forward:Vec3;up:Vec3;
  skiff:boolean;target:string;charge:number;
  mode:'coast'|'boost'|'jump'|'brake';jump:Jump|null;warning:string;
  reference:string;meridian:number;leftEarth:boolean;
};
type Pilot=Controls & {roll?:number};
const DAY=86400,DEG=Math.PI/180;
const SOLID=new Set(['earth',...SOLID_IDS]);
const EARTH_RANGE=20_000_000;
const vec=(x=0,y=0,z=0):Vec3=>({x,y,z});
const X=vec(1),Y=vec(0,1),Z=vec(0,0,1);
const dot=(a:Vec3,b:Vec3)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a:Vec3,b:Vec3)=>vec(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
const add=(a:Vec3,b:Vec3,k=1)=>vec(a.x+k*b.x,a.y+k*b.y,a.z+k*b.z);
const sub=(a:Vec3,b:Vec3)=>add(a,b,-1);
const mul=(a:Vec3,k:number)=>vec(a.x*k,a.y*k,a.z*k);
const norm=(a:Vec3)=>Math.hypot(a.x,a.y,a.z);
const unit=(a:Vec3)=>mul(a,1/(norm(a)||1));
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi));
const rotate=(a:Vec3,b:Vec3,r:number)=>add(mul(a,Math.cos(r)),b,Math.sin(r));
const axes=(e:Vec3,n:Vec3,u:Vec3)=>({
  toLocal:(p:Vec3)=>vec(dot(e,p),dot(n,p),dot(u,p)),
  toWorld:(p:Vec3)=>add(add(mul(e,p.x),n,p.y),u,p.z),
});

// Invert the exact body rotation already used by the orbital renderer,
// including the lunar node and the unusual spin of retrograde satellites.
function frame(id:string,jd:number){
  if(SOLID.has(id)){
    const a=eclipticToBody(id,jd,X),b=eclipticToBody(id,jd,Y),c=eclipticToBody(id,jd,Z);
    return axes(vec(a.x,b.x,c.x),vec(a.y,b.y,c.y),vec(a.z,b.z,c.z));
  }
  // The star and gas giants have no playable terrestrial frame.
  const body=BODY[id],angle=rotation(id,jd);
  const tilt=(body.rotationHours<0?180-body.tilt:body.tilt)*DEG;
  const y=vec(0,Math.cos(tilt),Math.sin(tilt));
  return axes(rotate(X,y,angle),rotate(y,X,-angle),cross(X,y));
}
function tangent(p:GeoPoint){
  const lon=p.lon*DEG,lat=p.lat*DEG;
  const e=vec(-Math.sin(lon),Math.cos(lon),0);
  const u=vec(Math.cos(lon)*Math.cos(lat),Math.sin(lon)*Math.cos(lat),Math.sin(lat));
  return axes(e,cross(u,e),u);
}
function surfaceFix(h:GeoPoint,id:string) {
  return id==='earth'?geoToECEF(h):tangent(h).toWorld(vec(0,0,BODY[id].radius+h.altitude));
}
function geodetic(p:Vec3,id:string,meridian:number):GeoPoint {
  const horizontal=Math.hypot(p.x,p.y);
  if(horizontal<.005)return {lat:p.z<0?-90:90,lon:meridian,
    altitude:Math.abs(p.z)-(id==='earth'?WGS84.b:BODY[id].radius)};
  if(id==='earth')return ecefToGeo(p,meridian);
  return {lat:Math.atan2(p.z,horizontal)/DEG,lon:Math.atan2(p.y,p.x)/DEG,
    altitude:norm(p)-BODY[id].radius};
}

// Differentiate the inertial location of one fixed surface reference. The
// divisor uses the represented Julian interval rather than an assumed 2 s.
function frameVelocity(id:string,jd:number,local:Vec3){
  const a=jd-1/DAY,b=jd+1/DAY;
  const relative=sub(frame(id,b).toWorld(local),frame(id,a).toWorld(local));
  return mul(add(sub(position(id,b),position(id,a)),relative),1/((b-a)*DAY));
}
function comoving(p:Vec3,id:string,jd:number) {
  return frameVelocity(id,jd,frame(id,jd).toLocal(sub(p,position(id,jd))));
}

export function fromBody(h:Helm,id:string,jd:number,skiff:boolean):Voyage {
  const local=surfaceFix(h,id),basis=frame(id,jd),enu=tangent(h);
  const convert=(v:Vec3)=>basis.toWorld(enu.toWorld(v));
  const bow=vec(Math.sin(h.heading),Math.cos(h.heading),0);
  const top=rotate(Z,bow,-h.pitch);
  const up=rotate(top,cross(bow,Z),h.roll??0);
  return {position:add(position(id,jd),basis.toWorld(local)),
    velocity:add(frameVelocity(id,jd,local),convert(vec(h.east,h.north,h.up))),
    forward:convert(rotate(bow,Z,h.pitch)),up:convert(up),
    target:id==='earth'?'moon':'earth',reference:id,meridian:h.lon,leftEarth:id!=='earth',
    charge:100,skiff,mode:'coast',jump:null,warning:''};
}

export function newVoyage(h:Helm,jd:number,skiff:boolean){
  return fromBody(h,'earth',jd,skiff);
}

export function bodyHelm(v:Voyage,id:string,jd:number):Helm {
  const basis=frame(id,jd),local=basis.toLocal(sub(v.position,position(id,jd)));
  const p=geodetic(local,id,v.meridian),enu=tangent(p);
  const relative=(x:Vec3)=>enu.toLocal(basis.toLocal(x));
  const velocity=relative(sub(v.velocity,frameVelocity(id,jd,local)));
  const direction=relative(v.forward),level=Math.hypot(direction.x,direction.y);
  const top=relative(v.up);
  const bearing=level>1e-4?direction:mul(top,-Math.sign(direction.z));
  const heading=Math.atan2(bearing.x,bearing.y);
  const right=vec(Math.cos(heading),-Math.sin(heading),0);
  const roll=clamp(Math.atan2(dot(top,right),dot(top,cross(right,direction))),-MAX_BANK,MAX_BANK);
  return {...p,east:velocity.x,north:velocity.y,up:velocity.z,heading,roll,
    pitch:clamp(Math.atan2(direction.z,level),-MAX_PITCH,MAX_PITCH)};
}
export function earthHelm(v:Voyage,jd:number):Helm|null{
  if(v.jump||norm(sub(v.position,position('earth',jd)))>WGS84.a+EARTH_RANGE+1)return null;
  const h=bodyHelm(v,'earth',jd);
  const floor=v.skiff?ATMOSPHERE:160000;
  if(h.altitude<floor-.01||h.altitude>EARTH_RANGE+.01||Math.hypot(h.east,h.north,h.up)>SKIFF_LIMIT+.001)return null;
  h.altitude=clamp(h.altitude,floor,EARTH_RANGE);
  return h;
}

// Intrinsic yaw, pitch and bank keep the controls usable after flying through
// either pole. Rebuild the third axis after every input to bound drift.
export function voyagelook(v:Voyage,yaw:number,pitch:number,roll=0) {
  if(!(yaw||pitch||roll)||![yaw,pitch,roll].every(Number.isFinite))return;
  const right=unit(cross(v.forward,v.up));
  const nose=rotate(v.forward,right,yaw);
  const forward=unit(rotate(nose,v.up,pitch));
  const top=rotate(v.up,nose,-pitch);
  v.forward=forward;
  v.up=unit(rotate(top,unit(cross(forward,top)),roll));
}
function face(v:Voyage,direction:Vec3){
  const forward=unit(direction),right=cross(forward,v.up);
  const lateral=norm(right)<1e-6?cross(v.forward,v.up):right;
  v.forward=forward;
  v.up=unit(cross(lateral,forward));
}

// Motion queries reuse the previous tick's ephemeris for the common
// 60 Hz case. At most two snapshots are retained even after a date jump.
type Sky={jd:number;centres:Vec3[]};
let recent:Sky|undefined,older:Sky|undefined;
function sky(jd:number):Sky {
  if(recent?.jd===jd)return recent;
  if(older?.jd===jd)return older;
  older=recent;
  recent={jd,centres:BODIES.map(b=>position(b.id,jd))};
  return recent;
}
function closest(p:Vec3,at:Sky) {
  let nearest='',altitude=Infinity;
  for(let i=0;i<BODIES.length;i++){
    const b=BODIES[i],h=norm(sub(p,at.centres[i]))-b.radius;
    if(h<altitude){altitude=h;nearest=b.id;}
  }
  if(nearest==='earth'){
    const local=frame('earth',at.jd).toLocal(sub(p,position('earth',at.jd)));
    altitude=geodetic(local,'earth',0).altitude;
  }
  return {nearest,altitude};
}

function orbit(id:string){
  return SOLID.has(id)?profile(id).orbit:BODY[id].radius*.22;
}
function clearance(id:string,skiff:boolean){
  if(id==='earth')return skiff?ATMOSPHERE:160000;
  const height=orbit(id)*.6;
  // Keep the carrier eligible for the matching local flight floor after
  // a safety stop. This prevents a dead zone below the local entry gate.
  if(!skiff&&SOLID.has(id))return Math.max(900,height);
  return Math.min(20_000,height);
}

// Solve the earliest segment contact in relative coordinates. Projection
// about the closest point avoids cancellation on a 10 AU leap past a
// kilometre-sized moon. Earth uses an expanded WGS84 ellipsoid.
function firstContact(a:Vec3,b:Vec3,start:Sky,end:Sky,skiff:boolean,ignore?:string) {
  let fraction=Infinity,id='',normal=vec();
  for(let i=0;i<BODIES.length;i++){
    const body=BODIES[i];
    if(body.id===ignore)continue;
    const floor=clearance(body.id,skiff);
    let p=sub(a,start.centres[i]),q=sub(b,end.centres[i]);
    let radius=body.radius+floor;
    const earth=body.id==='earth';
    if(earth){
      radius=WGS84.a+floor;
      const stretch=radius/(WGS84.b+floor);
      const basis=frame('earth',start.jd);
      p=basis.toLocal(p);p.z*=stretch;
      q=basis.toLocal(q);q.z*=stretch;
    }
    const change=sub(q,p),d2=dot(change,change);
    if(!d2)continue;
    const projection=-dot(p,change)/d2;
    if(projection<=0)continue;
    const miss=add(p,change,projection);
    const gap=radius*radius-dot(miss,miss);
    if(gap<0)continue;
    const t=Math.max(0,projection-Math.sqrt(gap/d2));
    if(t>1||t>=fraction)continue;
    fraction=t;
    id=body.id;
    normal=unit(add(p,change,t));
    if(earth){
      normal.z*=(WGS84.b+floor)/radius;
      normal=frame(id,start.jd).toWorld(normal);
    }
    normal=mul(normal,radius+2);
  }
  return id?{id,fraction,normal}:null;
}

function plan(v:Voyage,jd:number){
  const delta=sub(position(v.target,jd),v.position),range=norm(delta);
  const distance=Math.max(0,range-BODY[v.target].radius-orbit(v.target));
  const factor=Math.log1p(distance/AU);
  const duration=Math.min(21,4+factor*3.4+(v.skiff?.6:0));
  const cost=Math.min(94,Math.ceil(24+factor*9+(v.skiff?9:0)));
  return {delta,range,duration,cost};
}
const describe=(id:string)=>BODY[id].name;
function stopJump(v:Voyage){
  if(v.jump)v.velocity={...v.jump.drift};
  v.jump=null;
  v.mode='coast';
}
export function setVoyageTarget(v:Voyage,id:string){
  if(v.jump||!Object.hasOwn(BODY,id))return false;
  v.warning='';v.target=id;
  return true;
}
export function voyageCommand(v:Voyage,action:'boost'|'jump'|'brake',jd:number):boolean {
  v.warning='';
  if(v.jump){
    stopJump(v);
    if(action==='jump'){v.warning='Saut interrompu';return true;}
  }
  if(v.mode==='boost'&&action!=='boost')dropOut(v,jd);
  if(action==='brake'){v.mode='brake';return true;}
  if(action==='boost'){
    if(v.mode==='boost'){dropOut(v,jd);return true;}
    if(v.charge<drive.least){v.warning='Réserve insuffisante';return false;}
    if(massAhead(v,sky(jd))){v.warning='Masse trop proche · Écartez le nez';return false;}
    v.mode='boost';return true;
  }
  const {cost,duration,range}=plan(v,jd);
  if(v.charge<cost){v.warning='Réserve insuffisante · '+cost+' % requis';return false;}
  let radius=BODY[v.target].radius+orbit(v.target);
  if(range<radius+1000){v.warning='Déjà à proximité de '+describe(v.target);return false;}
  // One firing solution, fixed on engagement. The destination will continue
  // to move. A manual correction in transit is never silently undone.
  const endJD=jd+duration/DAY;
  const delta=sub(position(v.target,endJD),v.position);
  if(v.target==='earth'){
    // A reference altitude above WGS84 is not a fixed geocentric radius.
    const arrival=frame('earth',endJD).toLocal(mul(unit(delta),-1));
    for(let i=0;i<2;i++)radius+=orbit('earth')-ecefToGeo(mul(arrival,radius)).altitude;
  }
  const distance=norm(delta)-radius;
  if(distance<.01){v.warning='Cible trop proche';return false;}
  const hit=firstContact(v.position,add(v.position,unit(delta),distance),sky(jd),sky(endJD),v.skiff,v.target);
  if(hit){
    v.warning=describe(hit.id)+' sur la trajectoire · Contourne en impulsion';
    return false;
  }
  face(v,delta);
  v.charge-=cost;
  v.jump={elapsed:0,duration,distance,cost,drift:{...v.velocity}};
  v.mode='jump';
  return true;
}

function bounded(p:Vec3,limit:number) {
  return !!p&&Object.keys(p).length===3&&[p.x,p.y,p.z].every(Number.isFinite)&&norm(p)<=limit;
}
const finite=(x:number,lo:number,hi:number)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const known=(id:string)=>typeof id==='string'&&Object.hasOwn(BODY,id);
const MAX_SPEED=65_000_000;
export function validVoyage(v:Voyage):boolean{
  if(!v||Object.keys(v).length!==13||!known(v.target)||!known(v.reference)||
    typeof v.skiff!=='boolean'||typeof v.leftEarth!=='boolean'||
    !finite(v.meridian,-180,180)||!finite(v.charge,0,100)||
    typeof v.warning!=='string'||v.warning.length>=100||
    !bounded(v.position,1e18)||!bounded(v.forward,1.000001)||!bounded(v.up,1.000001)||
    norm(v.forward)<.999999||norm(v.up)<.999999||Math.abs(dot(v.forward,v.up))>1e-6)return false;
  if(v.mode!=='jump')return ['coast','boost','brake'].includes(v.mode)&&v.jump===null&&bounded(v.velocity,v.mode==='boost'?drive.cap+MAX_SPEED:MAX_SPEED+1);
  const j=v.jump;
  return !!j&&Object.keys(j).length===5&&finite(j.duration,4,21)&&
    Number.isInteger(j.cost)&&j.cost>=24&&j.cost<=94&&v.charge+j.cost<=100.00001&&
    finite(j.elapsed,0,j.duration)&&finite(j.distance,.01,1.1e18)&&
    bounded(j.drift,MAX_SPEED+1)&&bounded(v.velocity,Math.max(MAX_SPEED+1,1.51*j.distance/j.duration));
}

function reference(p:Vec3,at:Sky){
  const {nearest,altitude}=closest(p,at);
  // Near a world the ship shares its spin, farther out only its course around the star. The change is gradual.
  const edge=Math.max(EARTH_RANGE*1.1,BODY[nearest].radius*2),spin=clamp((edge-altitude)/(edge*.2),0,1);
  const drift=mul(sub(position(nearest,at.jd+1/DAY),position(nearest,at.jd-1/DAY)),1/(((at.jd+1/DAY)-(at.jd-1/DAY))*DAY));
  return {nearest,altitude,velocity:spin?add(drift,sub(comoving(p,nearest,at.jd),drift),spin):drift};
}
const {pulse:drive}=driveTuning;
const exitAltitude=(id:string)=>Math.max(orbit(id)*drive.exit,BODY[id].radius*drive.closeR);
function dropOut(v:Voyage,jd:number,mass?:string){
  v.mode='coast';
  v.velocity=add(reference(v.position,sky(jd)).velocity,v.forward,driveTuning.cruise);
  if(mass){v.reference=mass;v.target=mass;v.warning='Approche · '+describe(mass);}
}
/** The world that stops the drive: near, and ahead of the course. */
function massAhead(v:Voyage,at:Sky){
  const {nearest,altitude}=closest(v.position,at);
  if(altitude>exitAltitude(nearest))return;
  const p=sub(at.centres[BODIES.findIndex(b=>b.id===nearest)],v.position),d=norm(p);
  return dot(p,v.forward)>d*Math.sqrt(Math.max(0,1-(1.25*BODY[nearest].radius/d)**2))?nearest:undefined;
}
export function voyageInfo(v:Voyage,jd:number){
  const {nearest,altitude,velocity}=reference(v.position,sky(jd));
  const {delta,range,duration,cost}=plan(v,jd);
  const along=dot(delta,v.forward),across=dot(delta,cross(v.forward,v.up));
  const j=v.jump,relativeVelocity=sub(v.velocity,velocity);
  return {nearest,altitude,range,surface:Math.max(0,range-BODY[v.target].radius),cost:j?.cost??cost,relativeVelocity,speed:norm(relativeVelocity),
    bearing:Math.atan2(across,along),pitch:Math.atan2(dot(delta,v.up),Math.hypot(across,along)),
    progress:j?j.elapsed/j.duration:0,eta:j?j.duration-j.elapsed:duration,
    canReturn:nearest==='earth'&&earthHelm(v,jd)!==null};
}

// The drive grows on its own and eases down near any world. Manual controls
// rotate its axis and can take the vehicle completely off the firing line.
function impulse(v:Voyage,at:Sky,dt:number){
  const {altitude,velocity}=reference(v.position,at);
  const mass=massAhead(v,at);
  if(mass){dropOut(v,at.jd,mass);return;}
  v.velocity=add(velocity,v.forward,pulseSpeed(dot(sub(v.velocity,velocity),v.forward),altitude,dt));
  v.charge=Math.max(0,v.charge-dt*drive.cost);
  if(v.charge===0){dropOut(v,at.jd);v.warning='Impulsion coupée · Recharge';}
}

function conventional(v:Voyage,c:Pilot,dt:number,start:Sky,end:Sky) {
  const prior=v.velocity;
  if(v.mode==='boost')impulse(v,start,dt);
  else{
    v.charge=Math.min(100,v.charge+dt*(v.skiff?2:2.5));
    if(v.mode==='brake'){
      const {velocity}=reference(v.position,start);
      const delta=sub(v.velocity,velocity);
      const k=Math.exp(-dt*(v.skiff?3.5:2.8));
      const stopped=norm(delta)*k<.2;
      if(stopped)v.mode='coast';
      v.velocity=stopped?velocity:add(velocity,delta,k);
    }else{
      // The hull holds itself against the pull of the worlds: the pilot only flies.
      const {velocity}=reference(v.position,start),later=reference(v.position,end).velocity;
      v.velocity=add(later,cruiseVelocity(sub(v.velocity,velocity),v.forward,v.up,c,dt));
    }
  }
  return add(v.position,add(prior,v.velocity),dt/2);
}

function leap(v:Voyage,j:Jump,dt:number) {
  const initial=j.elapsed/j.duration;
  j.elapsed=Math.min(j.duration,j.elapsed+dt);
  if(j.duration-j.elapsed<1e-10)j.elapsed=j.duration;
  const final=j.elapsed/j.duration;
  const smooth=(t:number)=>t*t*(3-2*t);
  const distance=j.distance*(smooth(final)-smooth(initial));
  v.velocity=mul(v.forward,6*j.distance*final*(1-final)/j.duration);
  return add(v.position,v.forward,distance);
}

function arrive(v:Voyage,id:string,jd:number,contact:boolean) {
  v.mode='coast';v.jump=null;v.reference=id;
  v.velocity=comoving(v.position,id,jd);
  v.warning=contact?'Garde de sécurité · '+describe(id):'Arrivée · '+describe(id);
}
function tick(v:Voyage,c:Pilot,dt:number,jd:number) {
  const endJD=jd+dt/DAY,start=sky(jd),end=sky(endJD);
  const steer=v.skiff?.82:.55;
  const trim=v.jump?.16:0;
  voyagelook(v,dt*(c.yaw*steer+c.right*trim),dt*(c.pitch*steer+c.lift*trim),dt*(c.roll??0)*steer);
  if(v.mode==='boost'){
    const turn=homing(v.forward,v.up,sub(position(v.target,jd),v.position),c,dt);
    if(turn)voyagelook(v,turn.yaw,turn.pitch);
  }
  const j=v.jump;
  const p=j?leap(v,j,dt):conventional(v,c,dt,start,end);
  const hit=firstContact(v.position,p,start,end,v.skiff);
  if(hit){
    v.position=add(position(hit.id,endJD),hit.normal);
    arrive(v,hit.id,endJD,true);
  }else{
    v.position=p;
    if(j&&j.elapsed>=j.duration){
      const offset=v.target==='earth'?bodyHelm(v,'earth',endJD).altitude:
        norm(sub(v.position,position(v.target,endJD)))-BODY[v.target].radius;
      const tolerance=Math.max(12,orbit(v.target)*.005);
      if(Math.abs(offset-orbit(v.target))<tolerance)arrive(v,v.target,endJD,false);
      else{stopJump(v);v.warning='Sortie hors trajectoire';}
    }
  }
  const radial=sub(v.position,position('earth',endJD)),r=norm(radial);
  const away=r>WGS84.a+EARTH_RANGE||r>WGS84.b+EARTH_RANGE&&
    geodetic(frame('earth',endJD).toLocal(radial),'earth',v.meridian).altitude>EARTH_RANGE;
  if(away)v.leftEarth=true;
  else if((v.leftEarth||hit?.id==='earth')&&earthHelm(v,endJD)){
    v.leftEarth=false;
    return 'earth';
  }
}

/** jd is the epoch at the beginning of this step. Never select a surface
 * mission here. The caller owns explicit local controls and transitions. */
export function stepVoyage(v:Voyage,c:Pilot,seconds:number,jd:number):'earth'|undefined {
  if(!(seconds>0&&Number.isFinite(seconds)))return;
  let spent=0,result:'earth'|undefined;
  while(spent<seconds-1e-10){
    const dt=Math.min(.1,seconds-spent,v.jump?v.jump.duration-v.jump.elapsed:Infinity);
    result=tick(v,c,dt,jd+spent/DAY)??result;
    spent+=dt;
  }
  return result&&earthHelm(v,jd+seconds/DAY)?result:undefined;
}

export {frame as voyageFrame};
