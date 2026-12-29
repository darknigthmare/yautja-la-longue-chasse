import {spearBlocks} from './orbitalSpear.ts';
import {armDelivery,atPod,boardPod,cancelDelivery,deliveryBlock,deliveryInfo,deliveryVisual,launchDelivery,
  occupiesDeck,rebaseDelivery,STANDBY,stepDelivery,validDelivery,type DeliveryMode,type FlightDrop} from './planetInsertion.ts';
import type {Register} from './earthRegister.ts';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import {CLASSIC_HULL,footprintRadius} from './hull.ts';
import {clampFlightCoefficient} from '../systems/flagshipHulls.ts';
import {floodAt,floodBlock,floodFor,type Flood} from './earthFlood.ts';
import { beginRecall, cancelRecall, rebaseRecall, recallInfo, recallMotion, stepRecall,
  validRecall, type FlightRecall, type RecallHazard } from './planetRecall.ts';
import { ATMOSPHERE, bankAngle, MAX_BANK, MAX_PITCH, SKIFF_LIMIT } from './planetFrame.ts';
import {withCuts,validCuts,type EarthCut} from './earthCuts.ts';
import {scanRevision,scansActive} from './planetScanContacts.ts';
import {passageBookmark,passageHint,resumePassage,surfaceCheckpoint,underground,passageInteraction,walkPassage} from './planetPassage.ts';
import {frameRailway,passenger,railPrompt,rideStep,stationSave,trainBlocks,trainInteraction} from './planetRide.ts';
import {deckName,footing,levelAt,occupiedAt,type Turn} from './planetWalk.ts';
import { cityIndexes,flightRoof } from './planetObstacles.ts';
import {fieldKit} from './fieldKit.ts';
import {trunkAt} from './earthForest.ts';
import {fittingAt,supportAt} from './streetLayout.ts';
import {baseBlocks,baseRoof,bays,walkSurface} from './fieldHabitat.ts';
import { undulation } from './earthDatum.ts';
import { hasPlanetDEM, withoutPlanetDEM, withEarlierCoast, withOriginalHeights } from './planetDEM.ts';
import { entryHeat, MAX_GRADE, operationInfo, ORBIT, SCAN_COST, SCAN_RADIUS, surveyPost,
  type FlightOperation } from './planetOperation.ts';
import { WGS84, wrapLongitude } from './geo.ts';
import { advanceGeo, inverseGeo, type LatLon } from './planetGeodesy.ts';
import type { PlanetFrame } from './planetFrame';
import { MIN_LAND_MSL, surfaceHeight, surfaceHeightV7, surfacePoint, surfaceWet, withSurfaceV10 } from './planetSurface.ts';
import { localSun, sunPosition } from './physics.ts';

export type FlightControls={
  forward:number;right:number;lift:number;yaw:number;pitch:number;sprint:boolean;roll?:number;
  decor?:(p:LatLon)=>{tree:LatLon;keep:number}|undefined;
};
export type FlightAction=DeliveryMode|'ship'|'interact'|'view'|'thermal'|'cloak'|'mask'|'fast'|'guide'|'brake'|'turn'|'back'|'ascend'|'descend'|'operation'|'recall'|'pilot';
export type PlanetFlight=Omit<PlanetFrame,'payload'|'dt'|'scan'|'entryHeat'|'recall'|'railway'|'passenger'|'passage'> & {
  cuts?:EarthCut[];
  release?:DeliveryMode;drop?:FlightDrop;
  mask:boolean;charge:number;fast:number;rate:number;vertical:number;course:number;
  orbitEntry:boolean;auto:boolean;target:LatLon|null;landing:boolean;braking:boolean;
  assist:'ascend'|'descend'|null;guideAltitude:number;route:Turn[];
  recovery?:'water'|'slope'|'building';obstacle?:'water'|'slope'|'hull'|'building'|'flood'|'train';
  operation?:FlightOperation;recall?:FlightRecall;recallIssue?:'terrain'|RecallHazard;
  refusal?:'Aucun passage vers le relevé'|'Aire devenue impraticable'|'Façade · remonte la coque'|'Front glaciaire · remonte la coque';
};
export const FLIGHT_KEY='spee.earth.free-flight.v2';
const LEGACY_KEY='spee.earth.free-flight.v1';
const R=6371000, FLOOR=3, TOP=20000000, TAU=2*Math.PI;
const modes=['Temps réel','Croisière','Transit','Grand trajet'];
const caps=[1,32,64,512];
const MAX_TURNS=192;
const scanSeen=new WeakMap<PlanetFlight,number>();
function roof(p:LatLon){
  const city=flightRoof(p.lat,p.lon,9),base=baseRoof(fieldKit().snapshot(),p,9);
  return city===null?base:base===null?city:Math.max(city,base);
}
const structure=(p:LatLon)=>baseBlocks(fieldKit().snapshot(),p);
function canBoard(s:PlanetFlight){
  if(!s.ship||s.deck)return false;
  if(s.drop)return s.drop.kind==='pod'?atPod(s):inverseGeo(s,s.ship).metres<(s.drop.kind==='spear'?3.9:2);
  const path=inverseGeo(s,s.ship);
  if(path.metres>=13)return false;
  const kit=fieldKit().snapshot();
  if(!kit.sites.length&&!scansActive()&&!cityIndexes(s.lat,s.lon,14).length)return true;
  if(walkSurface(kit,s)?.room)return false;
  for(let d=.35;d<path.metres;d+=.35){
    const p=advanceGeo(s,path.heading,d);
    if(baseBlocks(kit,p,.3)||building(p))return false;
  }
  return true;
}
const building=(p:LatLon)=>flightRoof(p.lat,p.lon,.42,2.4)!==null;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));
const compass=(v:number)=>(v%TAU+TAU)%TAU;
const height=(p:LatLon)=>surfaceHeight(p.lat,p.lon);
const wet=(p:LatLon)=>surfaceWet(p.lat,p.lon);
const finite=(n:number,lo:number,hi:number)=>Number.isFinite(n)&&n>=lo&&n<=hi;
const dateOK=(jd:number)=>finite(jd,2300000,2600000);
const approach=(current:number,goal:number,amount:number)=>current+clamp(goal-current,-amount,amount);

function coordinate(p:LatLon) {
  if(!finite(p.lat,-90,90)) throw new RangeError('Latitude terrestre invalide');
  return {lat:p.lat,lon:wrapLongitude(p.lon)};
}

export function newFlight(p:LatLon,jd:number,orbitHeight?:number):PlanetFlight {
  const point=coordinate(p),ground=height(point);
  if(!dateOK(jd)||orbitHeight!==undefined&&!Number.isFinite(orbitHeight)) throw new RangeError('Départ terrestre invalide');
  const altitude=clamp(orbitHeight??140000,Math.max(ground,roof(point)??ground)+FLOOR,ground+TOP);
  return {...point,heading:0,pitch:-.64,altitude,agl:altitude-ground,jd,speed:0,
    thermal:false,onFoot:false,third:true,ship:null,cloak:false,time:0,mask:true,charge:100,
    fast:1,rate:1,vertical:0,course:0,orbitEntry:orbitHeight!==undefined,auto:false,
    target:null,landing:false,braking:false,assist:null,guideAltitude:altitude,route:[]};
}

/** Advance to illuminated local noon, including the end of polar night.
 * The requested date is otherwise kept exactly, even in darkness. */
export function dayFlight(s:PlanetFlight) {
  const longitude=s.lon*Math.PI/180;
  function hourAngle(jd:number) {
    const sun=sunPosition(jd);
    return wrap(Math.atan2(sun.y,sun.x)-longitude);
  }
  let jd=s.jd+compass(hourAngle(s.jd))/TAU;
  for(let i=0;i<230;i++,jd++) {
    for(let n=0;n<3;n++) jd+=hourAngle(jd)/TAU;
    if(jd>s.jd&&localSun(jd,s.lat,s.lon).y>.08&&dateOK(jd)) {s.jd=jd;return;}
  }
}

// Powered survey craft. Horizontal limits are local tangential m/s,
// distinct from the rate at which its ground projection moves.
const envelope=[
  // clearance (m), horizontal (m/s), vertical (m/s), max time factor
  [3,18,8,1],[20,35,16,1],[100,85,42,3],[500,220,95,6],
  [2000,450,180,12],[10000,1200,490,24],[50000,4200,1600,64],
  [140000,7800,3200,128],[408000,8500,5500,196],[2000000,12000,10000,384],
  [TOP,16000,16000,512],
];
function limits(agl:number) {
  let i=1;
  while(i<envelope.length-1&&envelope[i][0]<agl) i++;
  const a=envelope[i-1],b=envelope[i];
  const fraction=clamp((agl-a[0])/(b[0]-a[0]),0,1);
  const mix=(column:number)=>a[column]+fraction*(b[column]-a[column]);
  return {horizontal:mix(1),vertical:mix(2),rate:Math.floor(mix(3))};
}
function release(s:PlanetFlight) {
  s.assist=null;s.landing=false;s.auto=false;
}
function stop(s:PlanetFlight) {
  release(s);
  s.speed=0;s.vertical=0;s.braking=false;s.rate=1;
}

export function setFlightTarget(s:PlanetFlight,p:LatLon) {
  if(s.onFoot||s.drop) return;
  const point=coordinate(p);
  const path=inverseGeo(s,point);
  release(s);
  delete s.recovery;
  delete s.operation;delete s.refusal;
  s.target=point;
  s.braking=false;
  s.auto=true;
  // Long routes climb into the fast corridor. The pilot chooses whether
  // to descend or continue at cruise height after arriving.
  s.guideAltitude=Math.max(s.altitude,height(point)+12,Math.min(140000,path.metres*.14));
}

export type LandingPad={
  dx:number;dz:number;height:number;slope:number;spread:number;residual:number;
  block:string|null;
};
const SHORE='Rive trop proche';

/** Least squares in ship coordinates (+x starboard, +z aft). Centring the
 * samples also handles a nose leg on the axis and unequal track widths. */
export function supportPlane(pads:readonly {x:number;z:number}[],probe:(x:number,z:number)=>number) {
  const samples=pads.map(({x,z})=>probe(x,z));
  let x0=0,z0=0,y0=0;
  for(let i=0;i<pads.length;i++){
    x0+=pads[i].x;z0+=pads[i].z;y0+=samples[i];
  }
  x0/=pads.length;z0/=pads.length;y0/=pads.length;
  let xx=0,zz=0,xz=0,xy=0,zy=0;
  for(let i=0;i<pads.length;i++){
    const x=pads[i].x-x0,z=pads[i].z-z0,y=samples[i]-y0;
    xx+=x*x;zz+=z*z;xz+=x*z;xy+=x*y;zy+=z*y;
  }
  const det=xx*zz-xz*xz;
  const dx=(xy*zz-zy*xz)/det,dz=(zy*xx-xy*xz)/det,height=y0-dx*x0-dz*z0;
  const slope=Math.atan(Math.hypot(dx,dz))*180/Math.PI;
  const spread=Math.max(...samples)-Math.min(...samples);
  const residual=Math.max(...pads.map(({x,z},i)=>Math.abs(samples[i]-height-dx*x-dz*z)));
  return {dx,dz,height,slope,spread,residual};
}

// null is reserved for checking already parked v1 saves, never a new landing.
const oldPads=[-2.32,2.82].flatMap(z=>[-2.17,2.17].map(x=>({x,z})));
export function landingPad(s:NonNullable<PlanetFrame['ship']>&Pick<PlanetFrame,'spear'>,ignoreBuildings=false,
  spec:FlagshipHullSpec|null=CLASSIC_HULL):LandingPad|null {
  const centre=surfacePoint(s.lat,s.lon);
  if(centre.wet) return null;
  let water=false;
  function probe(x:number,z:number) {
    const p=advanceGeo(s,s.heading+Math.atan2(x,-z),Math.hypot(x,z));
    const sample=surfacePoint(p.lat,p.lon);
    if(sample.wet) water=true;
    return sample.height;
  }
  const {dx,dz,height,slope,spread,residual}=supportPlane(spec?.anchors.landingPads??oldPads,probe);
  const clearance=(x:number,z:number)=>probe(x,z)-(height+dx*x+dz*z);
  const nose=spec?spec.silhouette.sections[0].z+.2:-6.8;
  const wing=spec?spec.dimensions.beam/2-.2:4.4;
  const hump=Math.max(centre.height-height,clearance(0,nose),clearance(-wing,0),clearance(wing,0));
  const ramp=probe(0,7);
  const gap=Math.max(Math.abs(ramp-height-7*dz),Math.abs(clearance(-1.13,7)),Math.abs(clearance(1.13,7)));
  const approach=probe(0,8),exit=probe(0,9);
  const occupied=!ignoreBuildings&&(roof(s)!==null||building(advanceGeo(s,s.heading+Math.PI,9)));
  const block=spearBlocks(s.spear,s,10)?'Pétales de Drop Spear':occupied?'Bâtiment sous la coque':water?SHORE:slope>8?'Pente trop forte':
    spread>.8||residual>.15?'Appuis instables':hump>.45?'Relief sous la coque':
    gap>.3||Math.max(Math.abs(exit-approach),Math.abs(approach-ramp))>MAX_GRADE?'Rampe impraticable':null;
  return {dx,dz,height,slope,spread,residual,block};
}

// Once on foot, keep an existing v1 mooring legal across validation, DEM
// rebasing and re-export. Never use that exception to authorise a landing.
function parkedPad(p:NonNullable<PlanetFrame['ship']>,ignoreBuildings:boolean,spec:FlagshipHullSpec|null){
  const pad=landingPad(p,ignoreBuildings,spec);
  if(pad?.block&&spec?.id===CLASSIC_HULL.id){
    const previous=landingPad(p,ignoreBuildings,null);
    if(previous?.block===null)return previous;
  }
  return pad;
}

function safePad(p:NonNullable<PlanetFrame['ship']>,spec:FlagshipHullSpec) {
  return landingPad(p,false,spec)?.block===null;
}

function disembark(s:PlanetFlight,spec:FlagshipHullSpec) {
  stop(s);
  if(!safePad(s,spec)) {abortInsertion(s);return;}
  if(s.operation?.phase==='descent'){
    const post=surveyPost(s);
    if(!post){abortInsertion(s,true);return;}
    s.operation={phase:'survey',post};
  }
  s.ship={lat:s.lat,lon:s.lon,heading:s.heading};
  const exit=advanceGeo(s,s.heading+Math.PI,9);
  s.lat=exit.lat;s.lon=exit.lon;s.heading=exit.heading;s.course=s.heading;
  if(s.manual)s.roll=0;
  s.onFoot=true;s.altitude=height(s);s.agl=0;s.pitch=-.1;
  s.route=[{lat:s.lat,lon:s.lon}];
}
function board(s:PlanetFlight) {
  if(!s.ship||!canBoard(s))return;
  if(s.drop){boardPod(s);return;}
  stop(s);
  delete s.obstacle;delete s.recallIssue;
  const {lat,lon,heading}=s.ship;
  s.lat=lat;s.lon=lon;s.heading=heading;s.course=heading;
  delete s.deck;s.ship=null;s.onFoot=false;s.altitude=height(s)+FLOOR;s.agl=FLOOR;s.pitch=-.15;
  s.route=[];
  if(s.operation?.phase==='return'){
    s.operation.phase='ascent';
    s.assist='ascend';s.guideAltitude=ORBIT;
  }else delete s.operation;
}

function abortInsertion(s:PlanetFlight,noPost=false) {
  if(s.operation?.phase!=='descent'&&s.operation?.phase!=='approach')return;
  stop(s);
  s.refusal=noPost?'Aucun passage vers le relevé':'Aire devenue impraticable';
  delete s.operation;
}

function insertionBlock(s:PlanetFlight,pad:LandingPad|null,spec:FlagshipHullSpec) {
  if(s.onFoot)return null;
  if(s.auto&&s.target){
    const path=inverseGeo(s,s.target);
    const heading=path.metres>.01?advanceGeo(s,path.heading,path.metres).heading:s.heading;
    pad=landingPad({...s.target,heading,spear:s.spear},false,spec);
  }else if(s.speed>.01||s.vertical>0)return 'Stabilise la coque';
  return pad?pad.block:'Surface en eau';
}

function beginDescent(s:PlanetFlight,spec:FlagshipHullSpec) {
  s.operation={phase:'descent'};
  if(!safePad(s,spec)){abortInsertion(s);return;}
  release(s);s.braking=false;
  s.assist='descend';
  s.guideAltitude=height(s)+Math.min(s.agl,12);
  if(s.pitch===-.64)s.pitch=-.2;
}

/** The mask must actually reach the post. A successful reading is retained
 * through a detour, boarding and the orbital climb in the independent bookmark. */
export function observeFlight(s:PlanetFlight):boolean {
  const op=s.operation;
  if(!s.onFoot||s.recall||!op||op.phase!=='survey'||!s.mask||s.charge<SCAN_COST||
    Math.hypot(inverseGeo(s,op.post).metres,s.altitude-height(op.post))>SCAN_RADIUS)return false;
  s.charge-=SCAN_COST;
  if(!s.charge)s.thermal=s.cloak=false;
  const {lat,lon,altitude,jd}=s;
  s.operation={phase:'return',observation:{lat,lon,altitude,jd}};
  s.auto=true;s.braking=false;
  return true;
}

function rememberTurn(s:PlanetFlight) {
  const last=s.route[s.route.length-1];
  if(!last||inverseGeo(s,last).metres>=1) {
    if(s.route.length>=MAX_TURNS) s.route.splice(1,1);
    s.route.push({lat:s.lat,lon:s.lon,...(s.deck?{level:Math.round(s.altitude*10000)/10000}:{})});
  }
}

function operationAction(s:PlanetFlight,spec:FlagshipHullSpec) {
  delete s.refusal;
  if(s.onFoot&&s.ship) {
    if(!s.operation){
      const post=surveyPost(s.ship);
      if(!post){s.refusal='Aucun passage vers le relevé';return;}
      s.operation={phase:'survey',post};
    }
    const op=s.operation;
    if(op.phase==='return'){s.auto=!s.auto;s.braking=false;return;}
    if(op.phase==='walk'){op.phase='survey';stop(s);return;}
    if(op.phase==='survey'){
      if(inverseGeo(s,op.post).metres<=SCAN_RADIUS){observeFlight(s);return;}
      rememberTurn(s);
      op.phase='walk';s.auto=true;s.braking=false;
    }
    return;
  }
  if(s.operation&&s.operation.phase!=='complete'){
    release(s);s.braking=true;delete s.operation;
    return;
  }
  if(insertionBlock(s,landingPad(s,false,spec),spec))return;
  delete s.recovery;
  if(s.auto&&s.target)s.operation={phase:'approach'};
  else beginDescent(s,spec);
}

function interruptOperation(s:PlanetFlight) {
  if(s.operation?.phase==='walk')s.operation.phase='survey';
  if(!s.onFoot)delete s.operation;
  delete s.refusal;
}

export function flightAction(s:PlanetFlight,action:FlightAction,spec:FlagshipHullSpec=CLASSIC_HULL,launcher=false) {
  if(!launcher&&(action==='spear'||action==='interact'&&s.release==='spear'))return;
  if(s.deck==='tunnel'&&!['interact','thermal','cloak','mask','turn','fast','back','brake'].includes(action))return;
  if(s.deck==='train'&&!['interact','view','thermal','cloak','mask','turn'].includes(action))return;
  if(action==='pod'||action==='drop'||action==='ship'||action==='spear'){armDelivery(s,action);return;}
  if(s.drop&&!s.onFoot){
    if(action==='back'||action==='brake'){cancelDelivery(s);return;}
    if(action==='interact'&&s.drop.phase==='fall'){
      if(s.drop.hold)delete s.drop.hold;else s.drop.hold=true;
      return;
    }
    if(!['view','thermal','cloak','mask','turn','fast'].includes(action))return;
  }
  if(action==='operation'&&(s.drop||s.release))return;
  if(action==='recall'&&s.drop?.kind==='pod')return;
  if(action==='pilot'){
    if(s.onFoot)return;
    interruptOperation(s);release(s);s.braking=false;
    s.manual=!s.manual;s.roll=0;
    return;
  }
  if(s.recall){
    if(action==='recall'||action==='back'||action==='brake'){cancelRecall(s);return;}
    if(['interact','guide','operation','ascend','descend'].includes(action))return;
  }
  if(action==='recall'){
    if(beginRecall(s)){
      stop(s);interruptOperation(s);
      delete s.obstacle;
      if(s.recall?.phase==='relocate')rememberTurn(s);
    }
    return;
  }
  if(action==='operation'){operationAction(s,spec);return;}
  if(action==='guide'||action==='back'||action==='brake'||
    !s.onFoot&&(action==='ascend'||action==='descend'))interruptOperation(s);
  switch(action) {
    case 'view':s.third=!s.third;break;
    case 'thermal':if(s.mask&&s.charge>0) s.thermal=!s.thermal;break;
    case 'cloak':if(s.mask&&s.charge>0) s.cloak=!s.cloak;break;
    case 'mask':s.mask=!s.mask;s.thermal=s.cloak=false;break;
    case 'fast':s.fast=(s.fast+1)%modes.length;break;
    case 'turn':s.heading=compass(s.heading+Math.PI);break;
    case 'back':
    case 'brake':
      release(s);s.braking=true;
      if(action==='back') {
        s.target=null;
        if(s.onFoot)delete s.operation;
      }
      break;
    case 'guide':
      if(s.auto) {release(s);s.braking=true;}
      else if(s.onFoot) {s.auto=true;s.braking=false;}
      else if(s.target) setFlightTarget(s,s.target);
      break;
    case 'ascend':
    case 'descend': {
      if(s.onFoot) break;
      const cancel=s.assist===action;
      release(s);
      s.braking=cancel;
      if(!cancel) {
        delete s.recovery;
        s.assist=action;
        // Level out the default orbital view on approach. A pilot who has
        // already looked around keeps full control of the camera.
        if(action==='descend'&&s.pitch===-.64)s.pitch=-.2;
        s.guideAltitude=action==='ascend'?(s.altitude<ORBIT-1?ORBIT:TOP):Math.min(s.altitude,height(s)+12);
      }
      break;
    }
    case 'interact':
      if(s.release){launchDelivery(s);return;}
      if(s.onFoot){
        if(!trainInteraction(s)&&!passageInteraction(s)){
          if(s.drop&&s.drop.kind!=='pod')flightAction(s,'recall',spec);
          else board(s);
        }
      }
      else if(!s.landing&&safePad(s,spec)) {
        interruptOperation(s);
        delete s.recovery;
        release(s);s.landing=true;s.braking=false;
      }
      break;
  }
}

export function flightInfo(s:PlanetFlight,spec:FlagshipHullSpec=CLASSIC_HULL) {
  const delivery=deliveryInfo(s);
  const motion=s.recall?recallMotion(s):null;
  const recall=recallInfo(s,motion);
  const dest=motion?.ship??s.ship??s.target;
  const path=dest?inverseGeo(s,dest):null;
  const pad=s.onFoot||s.drop||s.release?null:landingPad(s,false,spec);
  const block=pad?pad.block:'Surface en eau';
  const train=s.onFoot?railPrompt(s):undefined;
  const tunnel=s.onFoot&&!train?passageHint(s):undefined;
  const feedback=s.obstacle==='train'?'Voie occupée · laisse passer la rame':s.obstacle==='flood'?'Passage fermé · voie haute à l’est':s.obstacle==='water'?'Rive atteinte':s.obstacle==='slope'?'Pente trop forte':
    s.obstacle==='building'?'Bâtiment':s.obstacle==='hull'?s.spear?'Pétales déployés':s.drop?'Paroi de la capsule':'Coque du vaisseau':'Rejoins le vaisseau';
  const wall=s.refusal==='Façade · remonte la coque'||s.refusal==='Front glaciaire · remonte la coque';
  const room=s.onFoot&&!s.deck?walkSurface(fieldKit().snapshot(),s)?.room:undefined;
  const ready=s.onFoot?canBoard(s):!s.landing&&!block&&!wall;
  const prompt=s.onFoot?(s.deck?deckName[s.deck]+' · '+(s.obstacle?feedback:s.deck==='inside'||s.deck==='steps'?'R · Refaire le trajet':'H · Treuil'):room?bays[room].name+' · U Équipement':ready?'Remonter à bord':feedback):
    wall?s.refusal!:s.landing?'Atterrissage en cours':block??'Se poser et débarquer';
  const top=s.onFoot?null:roof(s);
  const operation=operationInfo(s,s.operation&&s.operation.phase!=='complete'?null:insertionBlock(s,pad,spec));
  if(s.recall||s.deck==='train'||s.deck==='tunnel'||delivery)operation.enabled=false;
  if(s.deck==='tunnel'||s.deck==='train'||s.drop?.kind==='pod')recall.enabled=false;
  const mode=s.drop&&!s.onFoot?'Temps ×'+delivery!.rate:modes[s.fast];
  const action=delivery&&!s.deck&&!train&&!tunnel?.action;
  const winchKey=!!action&&s.onFoot&&s.drop?.kind!=='pod';
  return {operation,recall,delivery,winchKey,deck:s.deck,roofClearance:top===null?null:s.altitude-top,
    distance:path?.metres??null,bearing:path?wrap(path.heading-s.heading):null,
    prompt:recall.active?recall.hint:action?(s.onFoot&&!winchKey&&!delivery.ready?delivery.hint:delivery.prompt):train??tunnel?.prompt??prompt,
    enabled:!recall.active&&(action?winchKey?recall.enabled:delivery.ready:!!train||!!tunnel?.action||ready),mode,
    manual:atControls(s),velocity:Math.hypot(s.speed,s.vertical),
    limit:s.deck==='train'?22:s.onFoot?7.2:s.drop?delivery!.limit:atControls(s)?manualLimits(s).horizontal:limits(s.agl).horizontal,
    pad,water:!s.onFoot&&(delivery?wet(s):!pad),canReturn:s.orbitEntry&&!s.onFoot&&!s.drop&&s.altitude>=100000};
}

function walk(s:PlanetFlight,c:FlightControls,dt:number,flood?:Flood) {
  if(s.obstacle==='flood'&&!flood?.closed)delete s.obstacle;
  if(flood&&floodAt(flood,s)>.18){
    s.cloak=false;
    if(flood.steam)s.thermal=false;
  }
  const ship=s.ship!;
  const outbound=s.operation?.phase==='walk'?s.operation:null;
  if(s.auto&&!outbound) {
    const home=inverseGeo(s,ship);
    if(home.metres<11.5&&canBoard(s)) {
      s.heading=home.heading;stop(s);
      if(s.operation?.phase==='return')board(s);
      return dt;
    }
    while(s.route.length&&inverseGeo(s,s.route[s.route.length-1]).metres<.01) s.route.pop();
  }
  const returning=s.auto?inverseGeo(s,outbound?.post??s.route[s.route.length-1]??ship):null;
  if(outbound&&returning&&returning.metres<.05){
    stop(s);outbound.phase='survey';return dt;
  }
  const strength=Math.min(1,Math.hypot(c.forward,c.right));
  const yaw=returning?.heading??s.heading+Math.atan2(c.right,c.forward);
  const speed=returning?7.2:strength*(c.sprint?7.2:4.2);
  // Retrace turns rather than cut across an inlet on the way back.
  // Keep the ramp and thin the oldest turns if the walk is very long.
  if(!returning&&speed&&Math.abs(wrap(yaw-s.course))>.001)rememberTurn(s);
  const guidedWalk=outbound||s.operation?.phase==='return'&&s.auto;
  s.rate=speed?(guidedWalk?[1,1,2,2]:[1,1,4,16])[s.fast]:1;
  const elapsed=dt*s.rate;
  if(returning) s.heading=returning.heading;
  s.speed=speed;
  s.vertical=0;
  s.braking=false;
  // Even the fastest walk checks each 40 cm against water, cliffs and the hull.
  let left=Math.min(speed*elapsed,returning?.metres??Infinity);
  const yards=fieldKit().snapshot().sites,goal=outbound?.post??s.route[s.route.length-1]??ship;
  let course=yaw;
  while(left>0) {
    const d=Math.min(left,.4);
    let p=advanceGeo(s,course,d);
    // A trunk, a lamp post or a kiosk turns the walker aside; it never holds them, and never hides the place they return to.
    const trunk=(s.deck?null:trunkAt(p,ship,yards)??fittingAt(p)??c.decor?.(p))??supportAt(p,s.altitude);
    if(trunk&&!(returning&&inverseGeo(trunk.tree,goal).metres<trunk.keep+.4)){
      const from=inverseGeo(trunk.tree,s).heading,side=Math.sin(inverseGeo(trunk.tree,p).heading-from)<0?-1:1;
      p={...advanceGeo(trunk.tree,from+side*d/trunk.keep,trunk.keep+.01),heading:p.heading};
    }
    const ground=surfacePoint(p.lat,p.lon);
    const level=footing(p,s.altitude,d,!!s.deck,ground);
    const obstacle=!level?(occupiedAt(p,s.altitude+.302,s.altitude+2.4,.42)?'building':ground.wet?'water':'slope'):
      trainBlocks(s,p,level.altitude)?'train':!level.deck&&floodBlock(flood,s,p)?'flood':structure(p)?'building':occupiesDeck(s,p)?'hull':null;
    if(!level||obstacle) {
      s.obstacle=obstacle??'slope';stop(s);
      if(outbound)outbound.phase='survey';
      break;
    }
    delete s.obstacle;delete s.recallIssue;
    s.heading=compass(s.heading+p.heading-course);
    s.course=course=p.heading;s.lat=p.lat;s.lon=p.lon;s.altitude=level.altitude;
    if(level.deck)s.deck=level.deck;
    else delete s.deck;
    left-=d;
    if(returning&&!outbound&&inverseGeo(s,ship).metres<11.5&&canBoard(s)) {
      stop(s);
      if(s.operation?.phase==='return')board(s);
      break;
    }
  }
  return elapsed;
}

function verticalStep(s:PlanetFlight,lift:number,cap:number,dt:number) {
  const ground=Math.max(s.altitude-s.agl,s.agl<2000?roof(s)??-Infinity:-Infinity);
  if(s.assist==='descend') s.guideAltitude=Math.min(s.altitude,ground+12);
  const guided=s.landing||s.assist!==null||s.auto;
  const goal=s.landing?ground+FLOOR:guided?Math.max(ground+FLOOR,s.guideAltitude):
    lift>0?ground+TOP:ground+FLOOR;
  const gap=goal-s.altitude;
  const command=guided?Math.sign(gap):lift;
  // Limit powered descent by remaining braking distance in physical time.
  const limit=Math.min(cap,Math.sqrt(2*27*Math.abs(gap)),Math.max(.5,Math.abs(gap)*1.5));
  const desired=command*limit;
  const v=approach(s.vertical,desired,(s.braking?120:36)*dt);
  let altitude=s.altitude+(s.vertical+v)*.5*dt;
  s.vertical=v;
  if((guided||lift)&&gap*(goal-altitude)<=0) {altitude=goal;s.vertical=0;}
  return altitude;
}

function horizontalStep(s:PlanetFlight,c:FlightControls,limit:number,dt:number,path:ReturnType<typeof inverseGeo>|null,spec:FlagshipHullSpec) {
  const old=s.speed;
  if(path) {
    const gap=path.metres*(1+s.altitude/R);
    s.course=path.heading;
    s.speed=approach(old,Math.min(limit,Math.sqrt(2*50*gap)),75*dt);
  } else {
    const strength=Math.hypot(c.forward,c.right);
    const goal=limit*Math.min(1,strength)*(c.sprint?1:.8);
    const heading=s.heading+Math.atan2(c.right,c.forward);
    const x=old*Math.sin(s.course), z=old*Math.cos(s.course);
    const dx=goal*Math.sin(heading)-x,dz=goal*Math.cos(heading)-z;
    const acceleration=s.braking||s.assist||s.landing?200:clamp(limit*.26,16,75)*handling(spec).axial;
    const u=Math.min(1,acceleration*dt/Math.max(1e-10,Math.hypot(dx,dz)));
    const east=x+dx*u,north=z+dz*u;
    s.speed=Math.min(limit,Math.hypot(east,north));
    if(s.speed<1e-6) s.speed=0;
    else s.course=compass(Math.atan2(east,north));
  }
  return (old+s.speed)*.5*dt/(1+s.altitude/R);
}

/** Trace the actual hull sections before the pilot reaches a shelf edge.
 * Standing water has no solid floor at the height of the ice. Keep a low
 * approach on the sea side until the landing gear clears the top. */
function shelfTop(p:LatLon,heading:number,spec:FlagshipHullSpec,
  sample:ReturnType<typeof surfacePoint>,lastGround:number){
  if((sample.polar??0)>1)return sample.height-lastGround>1?sample.height:null;
  if(sample.polar!==0||sample.shore< -footprintRadius(spec))return null;
  let ceiling:number|null=null;
  for(const section of spec.silhouette.sections){
    const distance=Math.hypot(section.halfWidth,section.z);
    const bearing=Math.atan2(section.halfWidth,-section.z);
    for(const angle of [heading-bearing,heading+bearing]){
      const q=advanceGeo(p,angle,distance);
      const h=surfacePoint(q.lat,q.lon);
      if((h.polar??0)>1)ceiling=Math.max(ceiling??0,h.height);
    }
  }
  return ceiling;
}

function sweep(s:PlanetFlight,altitude:number,distance:number,path:ReturnType<typeof inverseGeo>|null,
  arrived:boolean|null,spec:FlagshipHullSpec,course=s.course,offset?:number){
  const origin=s.altitude;
  // Below the highest possible terrain, sweep short sections of the
  // projected geodesic instead of checking only the end of a time warp.
  const span=Math.min(origin,altitude)>12000?Infinity:clamp(s.agl*.07,.45,s.agl<2000?8:40);
  const length=arrived&&path?path.metres:distance;
  const pieces=Math.max(1,Math.ceil(length/span));
  for(let piece=1;piece<=pieces;piece++) {
    const p=advanceGeo(s,course,length/pieces);
    const next=arrived&&piece===pieces?s.target!:p;
    const polar=next.lat< -60&&Math.min(altitude,origin)<2500?surfacePoint(next.lat,next.lon):undefined;
    const ground=polar?.height??height(next);
    // In the upper atmosphere an inertial coast keeps ellipsoidal height,
    // even over a changing geoid. At low altitude the pilot holds MSL.
    const delta=offset===undefined?0:offset-undulation(next.lat,next.lon);
    const y=origin+(altitude-origin)*piece/pieces+delta;
    const roofTop=y-ground<2000?roof(next):null;
    const ice=polar?shelfTop(next,s.heading,spec,polar,s.altitude-s.agl):null;
    const wall=ice!==null&&(roofTop===null||ice>roofTop);
    const deck=wall?ice:roofTop;
    if(length&&deck!==null&&Math.max(s.altitude,y)<deck+FLOOR-.001){
      // A facade is a wall, not a step in the height field. Hold the last
      // clear coordinate and climb under normal thrust before crossing it.
      s.speed=0;
      if(altitude>s.altitude){s.agl+=altitude-s.altitude;s.altitude=altitude;}
      else s.vertical=0;
      if(path)s.guideAltitude=Math.max(s.guideAltitude,deck+12);
      else {
        release(s);interruptOperation(s);
        s.refusal=wall?'Front glaciaire · remonte la coque':'Façade · remonte la coque';
      }
      return false;
    }
    const rotation=p.heading-course;
    s.heading=compass(s.heading+rotation);
    s.course=course===s.course?p.heading:compass(s.course+rotation);
    course=p.heading;s.lat=next.lat;s.lon=next.lon;
    const floor=FLOOR+Math.max(0,(deck??ground)-ground);
    s.agl=clamp(y-ground,floor,TOP);
    s.altitude=ground+s.agl;
    if(y!==s.altitude&&((s.agl===floor&&s.vertical<0)||(s.agl===TOP&&s.vertical>0))) s.vertical=0;
  }
  return true;
}

function fly(s:PlanetFlight,c:FlightControls,elapsed:number,spec:FlagshipHullSpec) {
  const env=limits(s.agl);
  const path=s.auto&&s.target?inverseGeo(s,s.target):null;
  if(path) s.heading=compass(s.heading+clamp(wrap(path.heading-s.heading),-2*elapsed,2*elapsed));
  const active=s.auto||s.assist||s.landing||s.speed||s.vertical||c.forward||c.right||c.lift;
  s.rate=active?Math.min(caps[s.fast],env.rate):1;
  if(path) s.rate=Math.min(s.rate,1+Math.floor(Math.sqrt(path.metres/5)));
  const dt=elapsed*s.rate;
  const altitude=verticalStep(s,c.lift,env.vertical,dt);
  const distance=s.refusal==='Façade · remonte la coque'||s.refusal==='Front glaciaire · remonte la coque'?0:horizontalStep(s,c,env.horizontal,dt,path,spec);
  const arrived=path&&path.metres<=Math.max(.1,distance);
  if(!sweep(s,altitude,distance,path,arrived,spec))return dt;
  if(arrived) {
    stop(s);
    if(s.operation?.phase==='approach')beginDescent(s,spec);
  }
  if(s.braking&&!s.speed&&!s.vertical) s.braking=false;
  if(s.landing&&!s.speed){
    if(s.agl<=FLOOR+.01)disembark(s,spec);
    else if(s.agl<2000&&roof(s)!==null){stop(s);abortInsertion(s);}
  }
  if(s.assist&&!s.speed&&Math.abs(s.altitude-s.guideAltitude)<.02) {
    s.agl=clamp(s.agl+s.guideAltitude-s.altitude,FLOOR,TOP);
    s.altitude=height(s)+s.agl;
    stop(s);
    if(s.operation?.phase==='descent'){
      if(!safePad(s,spec))abortInsertion(s);
      else if(!surveyPost(s))abortInsertion(s,true);
      else s.landing=true;
    }else if(s.operation?.phase==='ascent')s.operation.phase='complete';
  }
  return dt;
}

function atControls(s:PlanetFlight){
  return !!s.manual&&!s.onFoot&&!s.drop&&!s.landing&&!s.assist&&!s.auto;
}

function ramp(v:number){
  const u=clamp(v,0,1);
  return u*u*(3-2*u);
}

function manualLimits(s:PlanetFlight){
  const base=limits(s.agl);
  // Blend the atmospheric envelope into the orbital one well before crossing
  // the interface. An incoming orbital velocity must not hit a different cap.
  const orbit=ramp((s.altitude-30000)/70000);
  const ceiling=(v:number)=>Math.min(SKIFF_LIMIT,v+(SKIFF_LIMIT-v)*orbit);
  return {horizontal:ceiling(base.horizontal),vertical:ceiling(base.vertical),
    rate:Math.min(128,Math.max(base.rate,Math.floor(128*orbit)))};
}

const fringe=Math.exp(-ATMOSPHERE/8500);
/** What the chosen hull changes under the pilot's hands, relative to the classic one. The card shown in the
 * hangar gives forces and mass; the hand feels their ratio, kept inside the same ±20 % band. Speed limits,
 * braking and every guided manoeuvre stay common to all hulls. */
export function handling({flight}:FlagshipHullSpec){
  const {thrust,turn,drag:air,hover,mass}=flight;
  return {axial:clampFlightCoefficient(thrust/mass),lateral:clampFlightCoefficient(hover/mass),
    turn:clampFlightCoefficient(turn),air:clampFlightCoefficient(air/mass),hold:clampFlightCoefficient(hover)};
}

function stickMotion(s:PlanetFlight,c:FlightControls,wall:number,dt:number,spec:FlagshipHullSpec){
  const feel=handling(spec);
  const heading=compass(s.heading+c.yaw*wall*.78*feel.turn);
  const pitch=clamp(s.pitch+c.pitch*wall*.78*feel.turn,-MAX_PITCH,MAX_PITCH);
  const roll=bankAngle(s.roll??0,c,wall*feel.turn);
  const oldEast=s.speed*Math.sin(s.course),oldNorth=s.speed*Math.cos(s.course);
  let east=oldEast,north=oldNorth,up=s.vertical;
  if(s.braking){
    const scale=Math.hypot(s.speed,up)<.25?0:Math.max(0,1-2*dt);
    east*=scale;north*=scale;up*=scale;
  }else{
    // Hover jets balance gravity. Forward and reverse act along the nose.
    // Lateral and lift jets keep a level reference for fine pad approaches.
    const precision=ramp((s.agl-FLOOR)/420);
    const acceleration=(10+38*precision)*(c.sprint?2+4*precision:1);
    const thrust=dt*acceleration*feel.axial,jets=feel.lateral/feel.axial,forward=c.forward*Math.cos(pitch);
    const sin=Math.sin(heading),cos=Math.cos(heading);
    east+=thrust*(forward*sin+c.right*jets*cos);
    north+=thrust*(forward*cos-c.right*jets*sin);
    up+=thrust*(c.lift*jets+c.forward*Math.sin(pitch));
    // A bank curves the flight path in dense air, not the existing inertial
    // vector in vacuum. This rotation changes direction without adding energy.
    const density=Math.max(0,(Math.exp(-s.altitude/8500)-fringe)/(1-fringe));
    const turn=9.80665*Math.tan(roll)*feel.turn*density*ramp(s.speed/45)*dt/Math.max(10,s.speed);
    const x=east*Math.cos(turn)+north*Math.sin(turn);
    north=north*Math.cos(turn)-east*Math.sin(turn);east=x;
    // Integrate quadratic air resistance without reversing its sign at high
    // time factors. A low-speed stabiliser damps the last metres over a pad.
    const speed=Math.hypot(east,north,up);
    const hover=ramp(1-s.agl/70);
    const coast=!c.forward&&!c.right&&!c.lift;
    const drag=density*(.04+.0012*speed)*feel.air+hover*(coast?1.15:.24)*feel.hold;
    const factor=Math.max(speed/SKIFF_LIMIT,1+drag*dt);
    east/=factor;north/=factor;up/=factor;
    const env=manualLimits(s);
    // When descending into a lower envelope, brake excess speed over time
    // instead of instantaneously clipping the incoming vector.
    const excess=(v:number,cap:number)=>v<=cap?v:cap+(v-cap)*Math.exp(-(2+6*hover)*dt);
    const side=Math.hypot(east,north);
    if(side>env.horizontal){
      const k=excess(side,env.horizontal)/side;
      east*=k;north*=k;
    }
    up=Math.sign(up)*excess(Math.abs(up),env.vertical);
    if(coast&&Math.hypot(east,north,up)<.015&&density>.01)east=north=up=0;
  }
  const altitude=s.altitude+(s.vertical+up)*dt*.5;
  const dx=(oldEast+east)*dt*.5,dz=(oldNorth+north)*dt*.5;
  const offset=undulation(s.lat,s.lon);
  const distance=Math.hypot(dx,dz)*WGS84.a/(WGS84.a+(altitude+s.altitude)*.5+offset);
  return {heading,pitch,roll,east,north,up,distance,altitude,bearing:Math.atan2(dx,dz)};
}

/** Resolve the crossing in wall time. Evaluate trial steps from the same
 * state, then apply one position, orientation and velocity update. */
function flyManual(s:PlanetFlight,c:FlightControls,seconds:number,linked:boolean,spec:FlagshipHullSpec){
  if(linked&&s.altitude+undulation(s.lat,s.lon)>=ATMOSPHERE-1e-8&&s.vertical>0)return {wall:0,simulated:0,crossed:true};
  const moving=s.speed||s.vertical||c.forward||c.right||c.lift;
  s.rate=moving&&!s.braking?Math.min(caps[s.fast],manualLimits(s).rate):1;
  const count=Math.ceil(seconds*s.rate/.25),slice=seconds/count;
  for(let i=0;i<count;i++){
    let wall=slice;
    let v=stickMotion(s,c,wall,wall*s.rate,spec);
    const shift=s.altitude>12000?undulation(s.lat,s.lon):undefined;
    const ceiling=ATMOSPHERE-(shift??0);
    const crossed=linked&&s.altitude<=ceiling&&v.altitude>=ceiling&&v.up>0;
    if(crossed){
      let lo=0,hi=wall;
      for(let j=0;j<36;j++){
        const mid=(lo+hi)*.5;
        if(stickMotion(s,c,mid,mid*s.rate,spec).altitude<ceiling)lo=mid;
        else hi=mid;
      }
      wall=hi;v=stickMotion(s,c,wall,wall*s.rate,spec);
      v.altitude=ceiling;
    }
    s.heading=v.heading;s.pitch=v.pitch;s.roll=v.roll;
    s.speed=Math.hypot(v.east,v.north);
    if(s.speed)s.course=compass(Math.atan2(v.east,v.north));
    s.vertical=v.up;
    sweep(s,v.altitude,v.distance,null,false,spec,v.bearing,shift);
    if(crossed){
      const used=i*slice+wall;
      return {wall:used,simulated:used*s.rate,crossed:true};
    }
    if(!s.speed&&!s.vertical)s.braking=false;
  }
  return {wall:seconds,simulated:seconds*s.rate,crossed:false};
}

function extract(s:PlanetFlight,dt:number){
  s.rate=s.fast===3?2:1;
  const elapsed=dt*s.rate;
  if(stepRecall(s,elapsed)){
    const {ship}=recallMotion(s),end=s.recall!.end;
    stop(s);
    delete s.recall;delete s.recallIssue;
    s.ship=null;s.onFoot=false;s.route=[];
    s.heading=s.course=ship.heading;s.pitch=-.15;
    delete s.deck;s.altitude=end;s.agl=end-height(s);
    if(s.drop){
      if(s.drop.kind==='spear'&&s.spear)s.spear.used=true;
      delete s.drop;
      s.assist=null;s.fast=0;s.guideAltitude=s.altitude;
    }else{
      if(s.operation?.phase==='return')s.operation.phase='ascent';
      else delete s.operation;
      s.assist='ascend';s.guideAltitude=ORBIT;
    }
  }
  return elapsed;
}

/** For a linked skiff, return the unused wall seconds at the upward
 * handoff. Undefined means the entire frame remains in Earth flight. */
export function stepFlight(s:PlanetFlight,c:FlightControls,dt:number,linked=false,register?:Register,
  spec:FlagshipHullSpec=CLASSIC_HULL):number|undefined {
  if(!Number.isFinite(dt)||dt<0) return;
  // The host can apply a drag before the first frame after closing the map.
  if(dt===0) {s.heading=compass(s.heading);return;}
  // A finished PLY read replaces its prior LOD in one render pass.
  // Recheck the craft, path, landing and winch before any subsequent motion.
  if((scansActive()||s.deck==='scan'||scanSeen.has(s))&&scanSeen.get(s)!==scanRevision()){
    scanSeen.set(s,scanRevision());
    rebasePlanetFlight(s,spec);
  }
  const seconds=Math.min(dt,1),count=Math.ceil(seconds*60),slice=seconds/count;
  if(c.forward||c.right||c.lift||s.manual&&c.roll&&!s.onFoot) {
    if(s.recall)cancelRecall(s);
    else {interruptOperation(s);release(s);s.braking=false;delete s.recovery;}
  }
  for(let i=0;i<count;i++) {
    const payload=s.drop&&!s.onFoot;
    const motion=atControls(s)?flyManual(s,c,slice,linked,spec):null;
    if(!motion){
      s.heading=compass(s.heading+c.yaw*slice*(s.onFoot?1:handling(spec).turn));
      const cap=s.manual?MAX_PITCH:1.55;
      s.pitch=clamp(s.pitch+c.pitch*slice,-cap,cap);
      if(s.roll)s.roll=bankAngle(s.roll,{yaw:0,right:0},slice);
    }
    // Arriving resets the next rate to one. Keep this interval's duration.
    const wasRiding=s.deck==='train',riding=wasRiding&&rideStep(s,slice);
    if(wasRiding&&!riding)rebasePlanetFlight(s,spec);
    const passage=s.deck==='tunnel'?walkPassage(s,c,slice):undefined;
    const simulated=payload?stepDelivery(s,c,slice):motion?.simulated??passage??(riding?slice:s.recall?extract(s,slice):s.onFoot?walk(s,c,slice,floodFor(register,(i+1)*slice)):fly(s,c,slice,spec));
    const wall=motion?.wall??slice;
    s.time+=wall;
    s.jd+=simulated/86400;
    const drain=(s.thermal?.65:0)+(s.cloak?3:0);
    s.charge=clamp(s.charge+wall*(drain?-drain:1.6),0,100);
    if(!s.charge) s.thermal=s.cloak=false;
    if(motion?.crossed)return Math.max(0,seconds-i*slice-wall);
  }
}

export function flightFrame(s:PlanetFlight,dt:number):PlanetFrame {
  const {lat,lon,heading,pitch,altitude,agl,jd,speed,thermal,onFoot,third,cloak,time,ship}=s;
  return {lat,lon,heading,pitch,altitude,agl,jd,speed,dt,thermal,onFoot,third,cloak,time,...(s.deck?{deck:s.deck}:{}),ship:ship?{...ship}:null,
    ...(s.deck==='tunnel'?{passage:underground(s)}:{railway:frameRailway(s)}),...(s.deck==='train'?{passenger:passenger(s)}:{}),
    mask:s.mask,charge:s.charge,vertical:s.vertical,entryHeat:entryHeat(s),
    manual:atControls(s),roll:s.roll??0,course:s.course,
    ...(s.spear?{spear:{...s.spear}}:{}),...(s.drop?{payload:deliveryVisual(s)}:{}),...(s.recall?recallMotion(s):{})};
}

const legacyFields=new Set([
  'lat','lon','heading','pitch','altitude','agl','jd','speed','thermal','onFoot','third','ship','cloak','time',
  'mask','charge','fast','rate','vertical','course','orbitEntry','auto','target','landing','braking','assist','guideAltitude','route',
]);
const fields=new Set([...legacyFields,'release','drop','spear','cuts','recovery','obstacle','operation','refusal','recall','recallIssue','manual','roll','deck']);
const validPoint=(p:LatLon)=>!!p&&typeof p==='object'&&finite(p.lat,-90,90)&&finite(p.lon,-180,180)&&p.lon<180;
const validAngle=(v:number)=>finite(v,0,TAU)&&v<TAU;
const oldHeight=(p:LatLon)=>surfaceHeightV7(p.lat,p.lon);
function validOperation(s:PlanetFlight) {
  const op=s.operation;
  if(op===undefined)return true;
  if(!op||typeof op!=='object')return false;
  const keys=Object.keys(op).length;
  switch(op.phase){
    case 'approach':return !s.onFoot&&s.auto&&keys===1;
    case 'descent':return !s.onFoot&&(s.assist==='descend'||s.landing)&&keys===1;
    case 'walk':
    case 'survey':
      return s.onFoot&&(op.phase!=='walk'||s.auto)&&keys===2&&validPoint(op.post)&&
        Object.keys(op.post).length===2&&inverseGeo(s.ship!,op.post).metres<=42;
    case 'return':
    case 'ascent':
    case 'complete':{
      const data=op.observation;
      if(keys!==2||!validPoint(data)||Object.keys(data).length!==4||!dateOK(data.jd)||data.jd>s.jd||
        !finite(data.altitude,MIN_LAND_MSL,12000))return false;
      if(op.phase==='return')return s.onFoot&&inverseGeo(s.ship!,data).metres<=47;
      return !s.onFoot&&(op.phase==='complete'||(s.assist==='ascend'&&s.guideAltitude===ORBIT));
    }
    default:return false;
  }
}
function validFlight(value:unknown,legacy:boolean,ignoreBuildings:boolean,spec:FlagshipHullSpec|null):value is PlanetFlight {
  const cuts=(value as PlanetFlight|null)?.cuts;
  if(cuts!==undefined&&!validCuts(cuts))return false;
  return withCuts(cuts,()=>checkFlight(value,legacy,ignoreBuildings,spec));
}
function checkFlight(value:unknown,legacy:boolean,ignoreBuildings:boolean,spec:FlagshipHullSpec|null) {
  const s=value as PlanetFlight;
  const keys=legacy?legacyFields:fields;
  const dry=(p:LatLon)=>legacy?oldHeight(p)>0:!wet(p);
  if(!validPoint(s)||Object.keys(s).some(key=>!keys.has(key))||
    !validAngle(s.heading)||!validAngle(s.course)||!finite(s.pitch,-MAX_PITCH,MAX_PITCH)||
    s.manual!==undefined&&typeof s.manual!=='boolean'||
    s.roll!==undefined&&(!finite(s.roll,-MAX_BANK,MAX_BANK)||(!s.manual||s.onFoot)&&s.roll!==0)||
    !dateOK(s.jd)||!finite(s.time,0,1e10)||!finite(s.altitude,legacy?0:MIN_LAND_MSL,TOP+12000)||
    !finite(s.agl,0,TOP)||!finite(s.guideAltitude,legacy?FLOOR:MIN_LAND_MSL,TOP+12000)||
    !finite(s.speed,0,s.onFoot?7.2:16000)||!finite(s.vertical,-16000,16000)||
    !Number.isInteger(s.fast)||!finite(s.fast,0,3)||!Number.isInteger(s.rate)||!finite(s.rate,1,512)||
    !finite(s.charge,0,100)||!['ascend','descend',null].includes(s.assist)||
    ![s.onFoot,s.thermal,s.third,s.cloak,s.mask,s.auto,s.braking,s.landing,s.orbitEntry].every(x=>typeof x==='boolean')||
    (s.thermal||s.cloak)&&(!s.mask||!s.charge)||[s.auto,s.landing,s.assist,s.braking].filter(Boolean).length>1||
    s.refusal!==undefined&&!['Aucun passage vers le relevé','Aire devenue impraticable','Façade · remonte la coque','Front glaciaire · remonte la coque'].includes(s.refusal)||
    s.recovery!==undefined&&(s.onFoot||!['water','slope','building'].includes(s.recovery))||
    s.obstacle!==undefined&&(!s.onFoot||!['water','slope','hull','building','flood','train'].includes(s.obstacle))||
    !Array.isArray(s.route)||s.route.length>MAX_TURNS||!s.onFoot&&s.route.length>0||
    !s.route.every(p=>validPoint(p)&&(p.level===undefined?
      Object.keys(p).length===2&&dry(p)&&(legacy||ignoreBuildings||!building(p)):
      !legacy&&Object.keys(p).length===3&&finite(p.level,MIN_LAND_MSL,12000)&&(ignoreBuildings||!!levelAt(p,p.level))))||
    s.target!==null&&(!validPoint(s.target)||Object.keys(s.target).length!==2)||
    s.auto&&!s.onFoot&&!s.target) return false;
  const ground=legacy?oldHeight(s):height(s);
  if(s.deck!==undefined){
    if(legacy||!s.onFoot||!['bridge','roof','scan','inside','steps','quay'].includes(s.deck)||s.altitude>12000||
      !ignoreBuildings&&levelAt(s,s.altitude)!==s.deck)return false;
  }else if(Math.abs(s.altitude-ground-s.agl)>.001)return false;
  if(s.drop&&s.onFoot&&(!s.ship||!validPoint(s.ship)||!validAngle(s.ship.heading)))return false;
  if(!validDelivery(s,ignoreBuildings))return false;
  if(!s.onFoot&&s.drop)return validRecall(s);
  if(!s.onFoot) return s.ship===null&&s.agl>=FLOOR&&validOperation(s)&&validRecall(s)&&
    (legacy||ignoreBuildings||s.altitude+.001>=(roof(s)??ground)+FLOOR);
  return s.agl===0&&(!!s.deck||dry(s))&&s.vertical===0&&!s.assist&&!s.landing&&s.ship!==null&&validPoint(s.ship)
    &&validAngle(s.ship.heading)&&Object.keys(s.ship).length===3&&!occupiesDeck(s,s)
    &&(s.drop||legacy?dry(s.ship):parkedPad(s.ship,ignoreBuildings,spec)?.block===null)
    &&(legacy||ignoreBuildings||(s.deck||!building(s))&&!structure(s))&&validOperation(s)&&validRecall(s,ignoreBuildings)
    &&(ignoreBuildings||!s.operation||!('post' in s.operation)||!wet(s.operation.post)&&!building(s.operation.post));
}

// Terrain edits from a version 14 save are read-only. Keep the old public
// command inert, including when invoked directly by an older controller.
export function excavateEarth(_s:PlanetFlight):string {
  void _s;
  return 'Terre protégée · excavation indisponible';
}

export function isPlanetFlight(value:unknown,spec:FlagshipHullSpec|null=CLASSIC_HULL):value is PlanetFlight {
  return validFlight(value&&typeof value==='object'?surfaceCheckpoint(stationSave(value as PlanetFlight)):value,false,false,spec);
}

/** Install a relief window without moving longitude or latitude. Close to the
 * ground keep clearance, at altitude keep MSL. A walker displaced by a new
 * obstacle resumes in a hover above it, without a fictitious extraction. */
export function rebasePlanetFlight(s:PlanetFlight,spec:FlagshipHullSpec=CLASSIC_HULL):void {
  if(s.deck==='train'&&passenger(s)||s.deck==='tunnel'&&underground(s))return;
  withCuts(s.cuts,()=>rebaseHere(s,spec));
}
function rebaseHere(s:PlanetFlight,spec:FlagshipHullSpec):void {
  if(s.drop&&!s.onFoot){rebaseDelivery(s);return;}
  const ground=surfacePoint(s.lat,s.lon);
  if(s.agl>500)s.agl=clamp(s.altitude-ground.height,12,TOP);
  if(s.onFoot||s.landing) {
    const berth=s.ship??s;
    const pad=s.drop?{block:deliveryBlock(berth,s.drop.kind,berth.heading)??null}:
      s.onFoot?parkedPad(berth,false,spec):landingPad(berth,false,spec);
    const level=s.deck?footing(s,s.altitude,0,true,ground):undefined;
    const lost=!!s.deck&&!level?.deck;
    if(level?.deck){s.deck=level.deck;s.altitude=level.altitude;}
    const flooded=ground.wet&&!s.deck||!pad||pad.block===SHORE||s.route.some(p=>p.level===undefined&&wet(p));
    const occupied=lost||!s.drop&&roof(berth)!==null||!s.deck&&building(s)||structure(s)||
      s.route.some(p=>p.level===undefined?building(p):!levelAt(p,p.level));
    if(flooded||occupied||pad.block!==null) {
      stop(s);
      delete s.operation;delete s.obstacle;delete s.refusal;
      s.recovery=flooded?'water':occupied?'building':'slope';
      delete s.recall;delete s.recallIssue;
      s.agl=Math.max(s.drop?STANDBY:12,s.agl,s.deck?s.altitude-ground.height:0);
      if(s.drop?.kind==='spear'&&s.spear)s.spear.used=true;
      delete s.drop;
      delete s.deck;s.onFoot=false;s.ship=null;s.route=[];
    }
  }
  if(!s.onFoot){
    const deck=roof(s);
    if(deck!==null&&ground.height+s.agl<deck+FLOOR){
      stop(s);delete s.operation;
      s.recovery='building';
      s.agl=deck+12-ground.height;
    }
  }
  if(!s.deck)s.altitude=ground.height+s.agl;
  rebaseRecall(s);
  if(s.recall&&!validRecall(s)){
    stop(s);delete s.recall;s.recallIssue='terrain';
  }
  if(s.recovery)s.guideAltitude=s.altitude;
  if(s.assist==='descend')s.guideAltitude=Math.min(s.altitude,Math.max(ground.height,roof(s)??ground.height)+12);
  if(s.auto&&!s.onFoot&&s.target)s.guideAltitude=Math.max(s.guideAltitude,height(s.target)+12);
  if(s.operation?.phase==='descent'&&!safePad(s,spec))abortInsertion(s);
  if(s.operation&&'post' in s.operation&&(wet(s.operation.post)||building(s.operation.post))){
    stop(s);delete s.operation;s.refusal='Aire devenue impraticable';
  }
}

/** Validate historical flights in the source datum and migrate a detached
 * copy. Never accept an arbitrary altitude on the strength of the AGL alone. */
export function convertSurveyFlight(value:unknown,spec:FlagshipHullSpec=CLASSIC_HULL){
  if(!withOriginalHeights(()=>isPlanetFlight(value,spec))&&
     !withEarlierCoast(()=>isPlanetFlight(value,spec)))return;
  const fixed=structuredClone(value) as PlanetFlight;
  rebasePlanetFlight(fixed,spec);
  if(isPlanetFlight(fixed,spec))return fixed;
}

function migrateFlight(value:unknown,legacy:boolean,spec:FlagshipHullSpec) {
  // A v2 bookmark from the earlier harbour survey is valid only against
  // the previous shoreline. Recheck its entire structure before migrating.
  const source=validFlight(value,legacy,true,spec)?value:
    !legacy&&withSurfaceV10(()=>validFlight(value,false,true,spec)?value:undefined);
  if(!source)return;
  rebasePlanetFlight(source,spec);
  if(isPlanetFlight(source,spec))return source;
}

/** Never depend on a transient file handle to restore a bookmark. Convert a
 * detached copy to the shipped relief, leaving live controls and routes alone. */
export function stableState(s:PlanetFlight,spec:FlagshipHullSpec=CLASSIC_HULL){
  s=surfaceCheckpoint(stationSave(s));
  if(!hasPlanetDEM())return s;
  return withoutPlanetDEM(()=>{
    const stable=structuredClone(s);
    rebasePlanetFlight(stable,spec);
    if(isPlanetFlight(stable,spec))return stable;
  });
}

/** Separate from expedition slots, mission receipts and campaign progress. */
export function saveFlight(s:PlanetFlight,spec:FlagshipHullSpec=CLASSIC_HULL,owner?:import('./earthVisor').FieldOwner):boolean {
  try {
    if(!isPlanetFlight(s,spec)) return false;
    const state=stableState(s,spec);
    if(!state)return false;
    const text=JSON.stringify({version:2,state,passage:passageBookmark(s),owner:owner?{hunter:owner.hunter,mask:owner.mask}:undefined});
    if(text.length>16384)return false;
    localStorage.setItem(FLIGHT_KEY,text);
    return true;
  } catch {return false;}
}
export function restoreFlight(spec:FlagshipHullSpec=CLASSIC_HULL,read?:(owner:unknown)=>void):PlanetFlight|undefined {
  try {
    const current=localStorage.getItem(FLIGHT_KEY);
    const text=current??localStorage.getItem(LEGACY_KEY);
    if(!text||text.length>16384) return;
    const record=JSON.parse(text);
    if(current===null&&record?.version===1)return migrateFlight(record.state,true,spec);
    if(current!==null&&record?.version===2){
      const state=withoutPlanetDEM(()=>isPlanetFlight(record.state,spec)?record.state:convertSurveyFlight(record.state,spec)??migrateFlight(record.state,false,spec));
      if(state&&(hasPlanetDEM()||state.recall&&!state.recall.dynamic))rebasePlanetFlight(state,spec);
      if(isPlanetFlight(state,spec)){
        resumePassage(state,record.passage);
        read?.(record.owner);
        return state;
      }
    }
  } catch {
    // Missing storage permission and stale files must not prevent a new flight.
  }
}
