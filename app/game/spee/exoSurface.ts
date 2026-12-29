import {clinging,settleFeet,validPerch,type Perch} from './fieldTraversal';
import {struckSoil,digVersion,DIG_LIMIT,digsOn,editSites,validCluster} from './digSites';
import type {RegionResidentVisitV68} from '../systems/homeworldRegionsV68';
import {apron,padContact} from './convoyPad';
import type {MobilityRun} from '../systems/mobility/garageLedger';
import {across,depositAt} from './regionalRelief';
import {sceneryContact} from './regionalScenery';
import {stationContact} from './regionalStations';
import {marshContact} from './marshBanks';
import type {HunterSpeeder} from '../systems/hunterSpeeder';
import {waysideBlocked} from './regionalLand';
import {tenderInWay,type Visit} from './guestPath';
import {validCommunities} from './cityLife';
import {validDerelicts} from './boardingSave';
import {openSystem,type SystemPage} from './systemMemory';
import relief from './data/exoRelief.json';
import exoIdentityData from './data/exoIdentity.json';
import exoMountsData from './data/exoMounts.json';
import {disturbBiosphere,stepBiosphere,type ResidentControl,type Surroundings} from './biosphere';
import {clearOfGalleries,excavateGallery,validFloor,validGalleries} from './exoGalleries';
import {GALLERY_WIDTH} from './gallery';
import {V,mul,dot,unit,norm,clamp,starSystem,type StarNode} from './starCatalog';
import {starLanding,type StarFlight} from './starflight';
import {stepTraffic} from './starTraffic';
import {CUT_RADIUS,makeTerrain,rangeTo,rotateBody,surfaceFrame,surfacePoint,travel,wrap,type ExoDig,type ExoPoint,type ExoTerrain} from './exoTerrain';
import {ruinBlocks,ruinHere} from './exoRuins';
import {citySky} from './exoCityPlan';
import type {Controls} from './simulation';
import type {SpaceLog} from './space';

export type {ExoDig,ExoGallery} from './exoTerrain';

const {stream:water}=exoIdentityData;
const {ride:reins}=exoMountsData;
export type ExoAction='land'|'interact'|'dig'|'bore'|'carve'|'collapse'|'trench'|'backfill';
type Skiff=ExoPoint&{heading:number};
export type ExoSurface=Skiff&{
  body:string;phase:'approach'|'flight'|'landed'|'foot'|'ascent';onFoot:boolean;underground?:boolean;
  pitch:number;altitude:number;floor:number;motion:number;alert:number;ship:Skiff|null;perch?:Perch;
};
export {DIG_LIMIT} from './digSites';
export const BOARD_RANGE=12;
export const LAND_HEIGHT=40;
const pi=Math.PI;
const orbit=(b:StarNode,f:StarFlight)=>f.hold-b.radius;

/** Origin of the local ENU camera in the planet's orbital frame. */
export function surfaceOrbit(e:ExoSurface,b:StarNode,time:number){
  const axes=surfaceFrame(e),up=rotateBody(axes.up,b,time);
  return {position:mul(up,b.radius+e.altitude+e.floor),up,forward:rotateBody(axes.north,b,time)};
}
function arrive(f:StarFlight,b:StarNode,digs?:ExoDig[]):ExoSurface{
  const p=surfacePoint(rotateBody(unit(f.position),b,f.time,true)),frame=surfaceFrame(p);
  const nose=rotateBody(f.forward,b,f.time,true);
  const heading=Math.abs(dot(nose,frame.up))>.99999?0:Math.atan2(dot(nose,frame.east),dot(nose,frame.north));
  delete f.synchronous;
  f.velocity=V();f.warning='';f.mode='coast';
  const floor=makeTerrain(b,digs,f.systemId).sample(p);
  const altitude=Math.max(2,norm(f.position)-b.radius-floor);
  return {...p,body:b.id,heading,pitch:0,motion:0,altitude,floor,
    phase:altitude>16?'approach':'flight',onFoot:false,ship:null,alert:0};
}

export function exoLook(e:ExoSurface,yawDelta:number,pitchDelta:number){
  if(![yawDelta,pitchDelta].every(Number.isFinite))return;
  e.heading=wrap(e.heading+yawDelta);
  e.pitch=clamp(e.pitch+pitchDelta,-1.28,1.26);
}
export function drillSite(e:ExoSurface,b:StarNode){
  const {lat,lon}=travel(e,e.heading,5,b.radius);
  return {lat,lon};
}
export function exoCommand(log:SpaceLog,action:ExoAction,cold?:SystemPage,protectedSites:readonly ExoPoint[]=[]):boolean{
  const f=log.interstellar,b=f&&starLanding(f),e=log.exo;
  if(!f||!b||log.interior)return false;
  const block=(message:string)=>{f.warning=message;return false;};
  if(!e){
    if(action!=='land')return false;
    if(!openSystem(log,f.systemId,validWorks,cold))return block('Archive du système indisponible ou pleine. Les traces restent conservées.');
    log.exo=arrive(f,b,log.exoDigs);
    return true;
  }
  if(e.body!==b.id)return false;
  f.warning='';
  const terrain=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries);
  const passage=e.onFoot&&terrain.passage(e,e.underground);
  if(e.perch)return block('Reprenez pied avant la manœuvre.');
  const remains=()=>ruinHere({system:f.systemId,body:b.id},e,terrain);
  // Whoever built these stones, nobody digs under them.
  if((action==='trench'||action==='backfill')&&passage)return block('Revenez à la surface pour terrasser.');
  if((action==='bore'||action==='dig'||action==='trench')&&!passage&&remains())return block('Vestiges sous vos pieds. Le forage reste au repos.');
  if((action==='bore'||action==='dig')&&!passage&&terrain.builtOver(e,12))return block('Dalle de la cité sous vos pieds. Le forage reste au repos.');
  if(action==='carve'||action==='collapse')return excavateGallery(log,terrain,false,action);
  if(action==='bore'||action==='dig'&&passage){
    const changed=excavateGallery(log,terrain,action==='dig');
    if(changed&&!passage)disturbBiosphere(log,log.exoGalleries![log.exoGalleries!.length-1]);
    return changed;
  }
  if(action==='dig'||action==='trench'||action==='backfill'){
    if(b.id==='earth')return block('Le terrain terrestre reste protégé.');
    if(!e.onFoot||!e.ship)return block('Le forage se commande à pied.');
    const fill=action==='backfill',sites=action==='trench'?
      Array.from({length:6},(_,i)=>travel(e,e.heading,5+i*2,b.radius)):[drillSite(e,b)];
    const world={system:f.systemId,body:b.id};
    for(const site of sites){
      if(!fill&&(ruinHere(world,site,terrain)||terrain.taken(site,CUT_RADIUS)))return block('Sol protégé. Décalez le forage.');
      if(rangeTo(site,e.ship,b.radius).distance<6+CUT_RADIUS)return block('Forage bloqué sous le train de pose.');
      if(terrain.passages.some(g=>g.distance(site)<CUT_RADIUS+GALLERY_WIDTH))
        return block('Forage bloqué à proximité de la galerie.');
      if(protectedSites.some(p=>rangeTo(p,site,b.radius).distance<5+CUT_RADIUS))return block('Zone occupée par un camp.');
    }
    const change=editSites(log.exoDigs,f.systemId,b.id,b.radius,sites,fill);
    if(!change)return block('Les chantiers sont pleins. Remblayez une fosse pour libérer du terrain.');
    if(!change.delta)return block(fill?'Visez une fosse à 5 m.':'Profondeur maximale atteinte.');
    const from=digVersion(log.exoDigs);
    if(change.next.length)log.exoDigs=change.next;else delete log.exoDigs;
    struckSoil(e,{from,to:digVersion(log.exoDigs),marks:change.marks,at:f.time,fill});
    e.floor=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries).footing(e);
    e.alert=6;
    if(!fill){
      disturbBiosphere(log,sites[0]);
      if(sites.length>1)disturbBiosphere(log,sites.at(-1)!);
    }
    f.warning=fill?(change.deepest?'Remblai · Profondeur '+change.deepest+' m':'Sol rétabli à cet endroit'):
      (action==='trench'?'Tranchée de 10 m':'Forage effectué')+' · '+change.deepest+' m';
    return true;
  }
  if(e.onFoot&&e.ship){
    if(passage)return block('Remontez la rampe avant d’embarquer.');
    if(action!=='interact'||rangeTo(e,e.ship,b.radius).distance>BOARD_RANGE)return block('Rejoignez la navette pour embarquer.');
    Object.assign(e,e.ship);
    e.floor=makeTerrain(b,log.exoDigs,f.systemId).sample(e);
    e.ship=null;e.onFoot=false;e.motion=0;e.altitude=0;e.pitch=0;e.phase='landed';
    return true;
  }
  if(action==='land'){
    if(e.phase==='ascent'||e.phase==='approach')e.phase='flight';
    else e.phase='ascent';
    return true;
  }
  if(action!=='interact')return false;
  if(e.phase==='landed'){
    const {lat,lon,heading}=e;
    e.ship={lat,lon,heading};
    const exit=travel(e,e.heading+pi,10,b.radius);
    e.lat=exit.lat;e.lon=exit.lon;e.heading=wrap(e.heading+pi+exit.turn);
    e.onFoot=true;e.phase='foot';e.pitch=0;
    e.floor=makeTerrain(b,log.exoDigs,f.systemId).sample(e);
    return true;
  }
  if(e.altitude>LAND_HEIGHT)return block('Descendez à moins de 40 m du sol.');
  if(terrain.country?.world.settled){
    const u=surfaceFrame(e).up,p=terrain.country.local(u.x*b.radius,u.y*b.radius,u.z*b.radius);
    if(apron(p.x,p.z)<16)return block('Aire des convois sous la navette. Posez-vous au-delà des balises.');
  }
  const field=terrain.fields?.locate(e,16);
  if(field&&!field.site.berth(field.x,field.z))
    return block('Site au sol · Posez-vous sur l’aire de départ ou à l’extérieur du site.');
  if(terrain.builtOver(e,130))return block('Espace aérien de la cité. Posez-vous hors de ses murs.');
  if(remains())return block('Vestiges sous la zone de pose. Décalez la navette.');
  if(!clearOfGalleries(terrain,e))return block('Galerie sous la zone de pose. Décalez la navette.');
  if(digsOn(log.exoDigs,f.systemId,b.id).some(d=>rangeTo(e,d,b.radius).distance<6+CUT_RADIUS))
    return block('Sol excavé sous le train. Décalez la navette.');
  e.phase='landed';e.pitch=0;e.altitude=0;e.motion=0;
  return true;
}

/** Vertical assistance is interruptible. The pilot retains lateral control
 * through both crossings. Altitude is clearance above the edited heightfield,
 * including at zero clearance on foot. */
function tick(log:SpaceLog,b:StarNode,c:Controls,dt:number,guest?:Visit|null,indoors=false,visits?:readonly RegionResidentVisitV68[],parked?:HunterSpeeder,run?:MobilityRun){
  const e=log.exo!,f=log.interstellar!;
  f.time+=dt;
  stepTraffic(f,dt);
  e.alert=Math.max(0,e.alert-dt);
  if(indoors)return; // Street and orbital clocks run, the threshold is fixed.
  const lift=clamp(c.lift,-1,1);
  if(e.phase==='landed'&&lift<=0)return;
  exoLook(e,c.yaw*dt,c.pitch*dt);
  if(!e.onFoot){
    const ceiling=orbit(b,f);
    if(lift){
      e.phase='flight';
      e.altitude=Math.max(1.5,e.altitude+lift*(14+.78*e.altitude)*(c.sprint?3:1)*dt);
    }else if(e.phase==='approach'){
      e.altitude=Math.max(16,(e.altitude+12)*Math.exp(-dt*1.1)-12);
      if(e.altitude===16)e.phase='flight';
    }else if(e.phase==='ascent'){
      e.altitude=(e.altitude+12)*Math.exp(dt)-12;
    }else e.altitude=Math.max(1.5,e.altitude);
    if(e.altitude>=ceiling&&(e.phase==='ascent'||lift>0)){
      const orbitFrame=surfaceOrbit(e,b,f.time);
      f.position=mul(orbitFrame.up,f.hold);
      f.forward=mul(orbitFrame.up,-1);f.up=orbitFrame.forward;
      f.warning='En orbite · '+b.name;
      delete log.exo;
      return;
    }
  }
  // Towers rise under the hull: the pilot assistance climbs over them.
  const clear=()=>{
    if(e.onFoot||e.phase==='landed')return;
    const ground=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries);
    const q=ground.fields?.locate(e,17);
    const clearance=q?q.site.clearance(q.x,q.z):0;
    e.altitude=Math.max(e.altitude,citySky(ground.cityAt(e)),clearance);
  };
  clear();
  if(clinging(e)){e.motion=0;return;}
  const input=Math.min(1,Math.hypot(c.right,c.forward));
  const top=e.onFoot?(e.perch?.mode==='swim'?c.sprint?3.1:1.75:c.sprint?7.4:3.85)*(c.stride??1):(c.sprint?3:1)*Math.min(45000,32+.56*e.altitude),{ride}=c;
  e.motion=ride&&e.onFoot?clamp(ride.pace,0,reins.topMps):input*top;
  if(!e.motion)return;
  f.warning='';
  const bearing=ride&&e.onFoot?ride.heading:e.heading+Math.atan2(c.right,c.forward);
  const radius=b.radius+e.floor+e.altitude;
  let next=travel(e,bearing,e.motion*dt,radius);
  const terrain=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries);
  let ground=terrain.sample(next);
  if(e.onFoot){
    // A metre walked on a crater wall covers less horizontal distance.
    const ds=e.motion*dt;
    const trial=terrain.step(e,next,e.underground);
    if(!trial.allowed){e.motion=0;return;}
    // The floor of a gallery is cut in steps: only open rock is climbed.
    // Beyond a steep slope the hunter climbs with hands and claws, sprint or not.
    const rise=(trial.height-e.floor)/ds,{walkSlope,upFactor,downFactor}=relief.climb;
    // Hooves neither climb a wall nor go down a shaft.
    if(ride&&(trial.underground||rise>ride.slope)){e.motion=0;return;}
    e.motion*=ds/Math.hypot(ds,trial.height-e.floor)*(trial.underground?1:rise>walkSlope?upFactor:rise<-walkSlope?downFactor:1);
    const at=mul(surfaceFrame(e).up,b.radius);
    if(!trial.underground&&Math.abs(terrain.stream(at.x,at.y,at.z))<1)e.motion*=water.wade;
    if(!trial.underground&&terrain.country?.world.settled){
      const p=terrain.country.local(at.x,at.y,at.z);
      if(p.far<terrain.country.edge)e.motion*=depositAt(p.x,p.z)?.traction??1;
    }
    next=travel(e,bearing,e.motion*dt,radius);
    const step=terrain.step(e,next,e.underground);
    if(!step.allowed||e.ship&&rangeTo(next,e.ship,b.radius).distance<6){e.motion=0;return;}
    if(!step.underground){
      const country=terrain.country;
      if(country&&(country.world.settled||guest&&country.world.id==='carriere')){
        const place=(p:ExoPoint)=>{
          const {x,y,z}=surfaceFrame(p).up,r=country.radius;
          return country.local(x*r,y*r,z*r);
        };
        const target=place(next);
        if(target.far<country.edge){
          const from=place(e);
          if(country.world.settled?padContact(from,target,run)||across(from,target)||stationContact(from,target)||waysideBlocked(from,target,visits)||marshContact(from,target,parked)||sceneryContact(country,from,target)
            :guest&&tenderInWay(guest,from,target)){e.motion=0;return;}
        }
      }
      const near=ruinHere({system:f.systemId,body:b.id},next,terrain);
      if(near&&ruinBlocks(near,e,next,b.radius)){e.motion=0;return;}
    }
    ground=step.height;
    if(step.underground)e.underground=true;
    else delete e.underground;
  }
  e.floor=ground;e.lat=next.lat;e.lon=next.lon;e.heading=wrap(e.heading+next.turn);
  clear();
}

/** An active hunt passes its controller so that engaged animals are steered once. */
export function stepExo(log:SpaceLog,c:Controls,seconds:number,controlled?:ResidentControl,around?:Surroundings,guest?:Visit|null,indoors=false,visits?:readonly RegionResidentVisitV68[],parked?:HunterSpeeder,run?:MobilityRun){
  const b=log.interstellar&&starLanding(log.interstellar);
  if(!b||log.exo?.body!==b.id||seconds<=0||
    ![seconds,c.yaw,c.pitch,c.lift,c.right,c.forward].every(Number.isFinite))return;
  const duration=Math.min(60,seconds),steps=Math.ceil(duration*60);
  for(let i=0;i<steps&&log.exo;i++){
    const floor=log.exo.floor;
    tick(log,b,c,duration/steps,guest,indoors,visits,parked,run);
    if(!indoors&&log.exo?.onFoot)settleFeet(log.exo,b,c,duration/steps,floor);
  }
  stepBiosphere(log,duration,controlled,around);
}

/** The wall under the hands: its slope (rise over run) and the bearing that climbs it. */
export function wallAt(e:ExoPoint,terrain:ExoTerrain){
  const m=relief.climb.reachM,at=(bearing:number)=>terrain.footing(travel(e,bearing,m,terrain.radius));
  const north=(at(0)-at(pi))/(2*m),east=(at(pi/2)-at(-pi/2))/(2*m);
  const slope=Math.hypot(north,east),bearing=Math.atan2(east,north),{walkSlope}=relief.climb;
  // At the edge of a drop the ground falls but nothing rises: one stands there, one does not cling.
  return {slope,bearing,steep:slope>walkSlope&&at(bearing)-terrain.footing(e)>.5*walkSlope*m};
}
/** The relief of a world can gain detail between two versions of the game. The saved height follows
 * the ground at load; every other field still has to pass the strict checks. */
export function resettleExo(log:SpaceLog){
  try{
    const e=log.exo,f=log.interstellar,b=f&&starLanding(f);
    if(!e||!b||b.id!==e.body||!Number.isFinite(e.floor)||!Number.isFinite(e.lat)||!Number.isFinite(e.lon))return;
    const terrain=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries),at=e.onFoot&&terrain.passage(e,e.underground);
    const floor=(e.onFoot&&!at?terrain.footing(e):terrain.sample(e))+(at?at.floor:0);
    if(Number.isFinite(floor))e.floor=floor;
  }catch{/* A damaged record is left as it is: validation refuses it. */}
}
function finite(v:number,lo:number,hi:number){return Number.isFinite(v)&&v>=lo&&v<=hi;}
const record=(o:object,n:number)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===n;
const point=(p:ExoPoint)=>finite(p.lat,-90,90)&&finite(p.lon,-180,180);
function validDig(d:ExoDig){
  if(!record(d,d?.samples===undefined?5:6)||!point(d)||![2,4,6].includes(d.depth)||typeof d.system!=='string'||typeof d.body!=='string')return false;
  const b=starSystem(d.system)?.bodies.find(node=>node.id===d.body);
  return !!b&&b.id!=='earth'&&(b.kind==='planet'||b.kind==='moon')&&validCluster(d,b.radius);
}
export function validWorks(log:Pick<SpaceLog,'exoDigs'|'exoGalleries'|'cityMemory'|'biosphere'|'derelicts'>){
  if(!validCommunities(log)||!validDerelicts(log.derelicts))return false;
  const digs=log.exoDigs;
  if(digs!==undefined&&(!Array.isArray(digs)||digs.length>DIG_LIMIT||!digs.every(validDig)))return false;
  return validGalleries(log.exoGalleries);
}
export function validExo(log:SpaceLog):boolean{
  const e=log.exo,f=log.interstellar;
  if(!validWorks(log))return false;
  if(e===undefined)return true;
  const b=f&&starLanding(f);
  if(!b||!f||f.synchronous||log.interior||log.boarding||f.mode!=='coast'||norm(f.velocity)!==0||!record(e,12+Number(e?.underground!==undefined)+Number(e?.perch!==undefined))||!point(e)||b.id!==e.body||
    !['approach','ascent','flight','landed','foot'].includes(e.phase)||!finite(e.heading,-pi,pi)||
    !finite(e.pitch,-1.28,1.26)||!finite(e.alert,0,6)||!finite(e.altitude,0,b.radius*2+1000)||
    !finite(e.floor,-relief.floorLimit,relief.floorLimit)||!validFloor(log,b)||
    !finite(e.motion,0,e.onFoot?reins.topMps:135000)||e.onFoot!==(e.phase==='foot'))return false;
  if(e.perch!==undefined&&!validPerch(e,b))return false;
  if(e.onFoot)return e.altitude===0&&!!e.ship&&record(e.ship,3)&&point(e.ship)&&
    finite(e.ship.heading,-pi,pi)&&rangeTo(e,e.ship,b.radius).distance>=6;
  return e.ship===null&&(e.phase!=='landed'||e.altitude===0&&e.motion===0);
}
