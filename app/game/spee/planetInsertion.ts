/** Free-globe insertions, in metres above the same WGS84 point as the skiff.
 * The pod is recoverable. The harness returns on the ship's normal winch.
 * No mission instance or local scene is created for either procedure. */
import {atmosphere,vehicle as standard} from './physics.ts';
import {spearBlocks,spearEnvelope,spearHeat,spearPressure,spearSpeed,validSpear} from './orbitalSpear.ts';
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfaceHeight,surfacePoint} from './planetSurface.ts';
import {surfaceWeather} from './planetForecast.ts';
import {flightRoof} from './planetObstacles.ts';
import {fieldKit} from './fieldKit.ts';
import {baseRoof,insideShip} from './fieldHabitat.ts';
import {fittingAt,supportAt} from './streetLayout.ts';
import {trunkAt} from './earthForest.ts';
import {MAX_GRADE} from './planetOperation.ts';
import type {PlanetFlight,FlightControls} from './planetFlight.ts';

export type DeliveryMode='pod'|'drop'|'spear';
const vehicle={pod:standard.pod,drop:standard.drop,spear:spearEnvelope};
function drag(density:number,velocity:number,mode:DeliveryMode){
  return -.5*density*vehicle[mode].area*velocity*Math.abs(velocity);
}
type Phase='release'|'withdraw'|'fall'|'brake'|'opening'|'field'|'closing'|'lift';
type Obstruction='water'|'slope'|'column'|'hatch'|'wind'|'trees';
export type FlightDrop={
  kind:DeliveryMode;phase:Phase;heading:number;t:number;drive:number;
  from?:LatLon;warning?:Obstruction;hold?:true;
};
export const STANDBY=32;
export const POD_EXIT=3.2;
const EXIT=2.35,SEPARATE=1.6,RISE=4.8,SPREAD=2.5;
const MINIMUM=55;
const limits={pod:24,drop:16,spear:4.5};
const radius={pod:1.8,drop:.79,spear:3.25};
const tau=Math.PI*2;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const unit=(v:number)=>clamp(v,0,1);
const smooth=(x:number)=>unit(x)**2*(3-2*unit(x));
const slope=(v:number)=>6*unit(v)*(1-unit(v));
const wrap=(v:number)=>(v%tau+tau)%tau;
const finite=(v:number,lo:number,hi:number)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const warnings:Record<Obstruction,string>={
  water:'Eau ou rive sous le point de chute',slope:'Appuis instables',
  column:'Obstacle sur la verticale',hatch:'Sortie de capsule obstruée',
  wind:'Rafales ou orage au sol',trees:'Végétation ou mobilier sous la charge',
};
const labels:Record<Phase,string>={
  release:'Sortie de la soute',withdraw:'Retour en soute',fall:'Largage',brake:'Reprise de la charge',
  opening:'Ouverture de la capsule',field:'Navette en attente',closing:'Fermeture de la capsule',lift:'Arrimage à la navette',
};
const floor=(p:LatLon)=>surfaceHeight(p.lat,p.lon);
function top(p:LatLon,r:number){
  return Math.max(flightRoof(p.lat,p.lon,r)??-Infinity,baseRoof(fieldKit().snapshot(),p,r)??-Infinity);
}
function weatherBlock(p:LatLon,jd:number):Obstruction|undefined{
  const w=surfaceWeather(p,jd,floor(p));
  if(w.kind==='storm'||w.gust>=16||w.visibility<1200)return 'wind';
}
function clutter(p:LatLon,r:number){
  return !!(fittingAt(p,r)||supportAt(p,floor(p))||trunkAt(p,null,fieldKit().snapshot().sites,r));
}

/** The ship remains aloft. The payload must clear its own vertical column,
 * all four independent feet or the two boots, plus the moving doors.
 * The same test applies to a stored anchor and a new flight. */
export function deliveryBlock(p:LatLon,kind:DeliveryMode,yaw:number,terrainOnly=false):Obstruction|undefined{
  const ground=surfacePoint(p.lat,p.lon),r=radius[kind];
  if(ground.wet||ground.shore<r)return 'water';
  if(!terrainOnly){
    if(Number.isFinite(top(p,r))||top(p,9)>ground.height+STANDBY-5)return 'column';
    if(clutter(p,r))return 'trees';
  }
  const pod=kind==='pod';
  let low=Infinity,high=-Infinity;
  for(let i=0;i<8;i++){
    // The four centres are the sockets in Deployment.podBody.
    const feet=pod&&i<4;
    const d=feet?Math.hypot(.83,1.11):r;
    const heading=feet?Math.atan2(i%2?.83:-.83,i<2?1.11:-1.11):i*Math.PI/4;
    const q=advanceGeo(p,heading+yaw,d),point=surfacePoint(q.lat,q.lon);
    if(point.wet)return 'water';
    if(Math.abs(point.height-ground.height)>d*(pod?.25:.46))return 'slope';
    if(feet){low=Math.min(low,point.height);high=Math.max(high,point.height);}
  }
  if(kind==='drop')return;
  if(kind==='spear'){
    for(let arm=0;arm<3;arm++){
      for(const d of [.52,1.52,2.52]){
        const hinge=advanceGeo(p,yaw+Math.PI+arm*2*Math.PI/3,d);
        const point=surfacePoint(hinge.lat,hinge.lon);
        if(point.wet||Math.abs(point.height-ground.height)>.13*d)return 'slope';
      }
    }
  }
  if(pod&&high-low>.28)return 'slope';
  let previous=ground.height;
  for(let i=1;i<=8;i++){
    const q=advanceGeo(p,yaw,i*.4),probe=surfacePoint(q.lat,q.lon);
    if(probe.wet||Math.abs(probe.height-previous)>MAX_GRADE*.4||
       i>=4&&!terrainOnly&&(Number.isFinite(top(q,.55))||clutter(q,.55)))return 'hatch';
    previous=probe.height;
  }
}
function releaseBlock(s:PlanetFlight,kind:DeliveryMode){
  if(s.auto||s.assist||s.landing||s.onFoot||s.operation&&s.operation.phase!=='complete')
    return 'Reprendre le pilotage';
  if(kind==='spear'&&s.spear)return 'Drop Spear déjà utilisée sur ce vol';
  if(spearBlocks(s.spear,s,radius[kind]))return 'Pétales déployés sous la charge';
  if(s.agl<MINIMUM-1e-7)return 'Reprendre de la hauteur · 55 m minimum';
  if(s.agl>vehicle[kind].release+1e-7)return 'Descendre sous '+vehicle[kind].release.toLocaleString('fr-FR')+' m';
  if(s.speed>.5||Math.abs(s.vertical)>.5||Math.abs(s.roll??0)>.12)return 'X · Stabiliser la navette';
  const warning=deliveryBlock(s,kind,s.heading)??weatherBlock(s,s.jd);
  return warning?warnings[warning]:null;
}
export function armDelivery(s:PlanetFlight,kind:DeliveryMode|'ship'){
  if(s.onFoot||s.drop||s.landing||s.recall)return;
  if(kind==='ship'||s.release===kind)delete s.release;
  else if(!s.operation||s.operation.phase==='complete')s.release=kind;
}
export function launchDelivery(s:PlanetFlight){
  const kind=s.release;
  if(!kind||s.drop||releaseBlock(s,kind))return false;
  delete s.release;delete s.recovery;delete s.operation;delete s.refusal;
  s.drop={kind,phase:'release',t:0,heading:s.heading,drive:0};
  s.rate=1;s.fast=0;s.roll=0;s.speed=s.vertical=0;s.braking=false;
  s.course=s.heading;s.guideAltitude=s.altitude;
  return true;
}
export function occupiesDeck(s:PlanetFlight,p:LatLon){
  if(spearBlocks(s.spear,p))return true;
  if(!s.ship)return false;
  if(!s.drop)return insideShip(s.ship,p);
  return s.drop.kind==='pod'&&inverseGeo(s.ship,p).metres<radius.pod;
}
export function atPod(s:PlanetFlight){
  if(!s.ship||s.drop?.kind!=='pod'||!s.onFoot||s.deck)return false;
  const r=inverseGeo(s.ship,s),offset=r.heading-s.ship.heading;
  return r.metres>=radius.pod&&r.metres<4.2&&Math.cos(offset)>.965&&
    Math.abs(floor(s.ship)-s.altitude)<1.15;
}
export function boardPod(s:PlanetFlight){
  const d=s.drop,ship=s.ship;
  if(!ship||!d||!atPod(s)||deliveryBlock(ship,'pod',ship.heading))return false;
  d.from={lat:s.lat,lon:s.lon};d.phase='closing';d.t=0;
  s.lat=ship.lat;s.lon=ship.lon;s.altitude=floor(ship);s.agl=0;
  s.ship=null;s.onFoot=false;s.auto=s.braking=false;s.speed=s.vertical=0;
  s.route=[];s.fast=0;s.rate=1;s.course=s.heading=d.heading;
  delete s.obstacle;delete s.recallIssue;delete s.refusal;
  return true;
}

// The bay keeps physical clearance while the skiff matches vertical speed.
// A cancelled launch along the rail reverses that rail before free fall.
const depth=(kind:DeliveryMode)=>kind==='pod'?4.25:kind==='spear'?3.7:3.1;
function separation(d:FlightDrop){
  if(d.phase==='release'||d.phase==='withdraw')return depth(d.kind)*smooth(d.t/SEPARATE);
  if(d.phase==='fall'||d.phase==='brake')
    return depth(d.kind)+(STANDBY-depth(d.kind))*smooth(d.t/SPREAD);
  if(d.phase==='lift')return STANDBY*(1-smooth(d.t/RISE));
  return STANDBY;
}
function separationSpeed(d:FlightDrop){
  if(d.phase==='release'||d.phase==='withdraw')return (d.phase==='withdraw'?-1:1)*depth(d.kind)*slope(d.t/SEPARATE)/SEPARATE;
  if(d.phase==='fall'||d.phase==='brake')
    return (STANDBY-depth(d.kind))*slope(d.t/SPREAD)/SPREAD;
  if(d.phase==='lift')return -STANDBY*slope(d.t/RISE)/RISE;
  return 0;
}
export function deliveryVisual(s:PlanetFlight){
  const d=s.drop;
  if(!d)return;
  const u=d.phase==='field'?1:d.phase==='opening'?d.t/EXIT:d.phase==='closing'?1-d.t/EXIT:0;
  const gap=separation(d);
  return {kind:d.kind,phase:d.phase,heading:d.heading,gap,drive:d.drive,
    separationSpeed:separationSpeed(d),from:d.from,
    warning:d.warning,heat:d.kind==='spear'?spearHeat(atmosphere(s.altitude).density,s.vertical):0,open:smooth(u/.48),walk:smooth((u-.39)/.61),exposed:smooth(gap/depth(d.kind))};
}
export type DeliveryVisual=NonNullable<ReturnType<typeof deliveryVisual>>;
export function cancelDelivery(s:PlanetFlight){
  const d=s.drop;
  if(!d)return;
  if(d.phase==='fall'){d.phase='brake';s.fast=0;s.rate=1;delete d.warning;delete d.hold;}
  else if(d.phase==='release'){d.phase='withdraw';s.vertical=-s.vertical;}
}

function takeControls(s:PlanetFlight){
  delete s.drop;
  s.vertical=s.speed=s.fast=0;s.rate=1;
  s.course=s.heading;s.guideAltitude=s.altitude;s.roll=0;
}

function leaveLoad(s:PlanetFlight,d:FlightDrop){
  s.ship={lat:s.lat,lon:s.lon,heading:d.heading};
  if(d.kind!=='drop'){
    const p=advanceGeo(s,d.heading,POD_EXIT);
    s.lat=p.lat;s.lon=p.lon;s.heading=p.heading;
  }
  d.phase='field';d.t=d.drive=0;delete d.warning;
  s.onFoot=true;s.altitude=floor(s);s.agl=s.vertical=s.speed=s.fast=0;
  s.rate=1;s.course=s.heading;s.pitch=clamp(s.pitch,-.32,.19);
  s.route=[{lat:s.lat,lon:s.lon}];
}

// Pilot controls demand horizontal velocity. Reserve part of the authority
// for countering wind, then transport both the heading and momentum along
// the geodesic. One substep covers at most 40 cm, even at high time rates.
function steer(s:PlanetFlight,d:FlightDrop,c:FlightControls,dt:number){
  const braking=d.phase==='brake';
  const x=braking?0:c.right,z=braking?0:c.forward;
  const length=Math.hypot(x,z);
  if(!length&&!s.speed)return;
  const sn=Math.sin(s.heading),cs=Math.cos(s.heading);
  const target=Math.min(limits[d.kind]*(c.sprint?1:.62),3+s.agl*.26)/Math.max(1,length);
  let east=Math.sin(s.course)*s.speed,north=Math.cos(s.course)*s.speed;
  const wind=surfaceWeather(s,s.jd,s.altitude-s.agl);
  const air=atmosphere(s.altitude),body=vehicle[d.kind];
  const relative=Math.hypot(wind.windX-east,-wind.windZ-north,s.vertical);
  const dragRate=.5*air.density*body.area/body.mass*relative;
  east+=(wind.windX-east)*dragRate*dt;north+=(-wind.windZ-north)*dragRate*dt;
  const dx=(sn*z+cs*x)*target-east,dz=(cs*z-sn*x)*target-north;
  const thrust=Math.min(1,body.brake*dt/Math.max(1e-10,Math.hypot(dx,dz)));
  east+=dx*thrust;north+=dz*thrust;
  const speed=Math.min(limits[d.kind],Math.hypot(east,north));
  if(speed<.00001){s.speed=0;return;}
  const heading=Math.atan2(east,north);
  const next=advanceGeo(s,heading,speed*dt),y=floor(next);
  // Never trade lateral motion for penetration or a sudden gain in height.
  const clearance=Math.max(y+1.6,top(next,radius[d.kind])+1,
    top(next,9)-separation(d)+5);
  const stopping=Math.min(8000,Math.max(0,-s.vertical)**2/(2*body.brake));
  if(s.altitude<clearance+stopping&&clearance>s.altitude-s.agl+1.61||s.altitude<clearance){
    s.speed=0;return;
  }
  s.heading=wrap(s.heading+next.heading-heading);
  s.course=wrap(next.heading);s.speed=speed;
  s.lat=next.lat;s.lon=next.lon;s.agl=s.altitude-y;
}

function descent(s:PlanetFlight,d:FlightDrop,c:FlightControls,dt:number){
  const body=vehicle[d.kind],pod=d.kind==='pod',braking=d.phase==='brake';
  d.t=Math.min(SPREAD,d.t+dt);
  steer(s,d,c,dt);
  d.heading=s.heading;
  const y=s.altitude-s.agl;
  const air=atmosphere(s.altitude);
  const spear=d.kind==='spear';
  const warning=s.agl<160&&!braking?(spearBlocks(s.spear,s,radius[d.kind])?'column':
    deliveryBlock(s,d.kind,s.heading)??weatherBlock(s,s.jd)):undefined;
  if(warning)d.warning=warning;else delete d.warning;
  const clear=Math.max(top(s,radius[d.kind])+4,top(s,9)+5-separation(d));
  const moving=!!(s.speed>.1||c.right||c.forward);
  const reserve=Math.max(y+(warning?12:moving?4:0),clear);
  const gap=Math.max(0,s.altitude-reserve);
  if(c.lift<0)delete d.hold;
  const hold=braking||d.hold||c.lift>0||!!warning&&gap<=.03;
  // Limit dynamic pressure, terminal speed and the deceleration needed
  // to stop on the dry surface. The suit coasts until its retro burn.
  // Include the next integration interval, with one metre
  // of clearance and a reserve for lateral velocity in the final metres.
  const pressure=spear?Math.sqrt(Math.max(0,
    spearSpeed(s.altitude+Math.min(s.vertical,0)*dt-1)**2-limits.spear**2)):Math.sqrt(2*(pod?14000:4200)/air.density);
  const impact=spear&&!warning&&!moving&&!hold?3.1:0;
  const speed=Math.min(body.speed,pressure,Math.sqrt(1.48*body.brake*gap+impact**2),
    spear&&impact?impact+gap*2:.37+gap*1.25);
  const target=hold?0:-speed;
  const passive=drag(air.density,s.vertical,d.kind)/body.mass-air.gravity;
  const thrust=clamp((target-s.vertical)/dt-passive,!hold&&(spear||pod&&c.lift<0)?-body.brake:0,body.brake+air.gravity);
  const v=clamp(s.vertical+(passive+thrust)*dt,-body.speed,0);
  const travel=Math.max((v+s.vertical)*dt*.5,-gap);
  d.drive=thrust/(air.gravity+body.brake);
  s.agl=Math.max(0,s.agl+travel);s.altitude=y+s.agl;
  s.vertical=travel<=-gap+1e-9||Math.abs(v)<1e-7?0:v;
  if(braking&&s.vertical===0&&s.speed<.001&&d.t===SPREAD){
    d.t=0;d.phase='lift';s.speed=0;return;
  }
  if(!hold&&!warning&&!moving&&s.agl<.003){
    s.vertical=s.speed=s.agl=0;s.altitude=y;
    d.t=d.drive=0;s.rate=1;
    if(spear)s.spear={lat:s.lat,lon:s.lon,heading:d.heading,at:s.time,used:false};
    if(pod||spear)d.phase='opening';else leaveLoad(s,d);
  }
}

function deploy(s:PlanetFlight,c:FlightControls,dt:number){
  const d=s.drop!;
  switch(d.phase){
    case 'release':case 'withdraw':case 'lift':{
      const before=separation(d),returning=d.phase==='withdraw',rise=d.phase==='lift';
      const total=rise?RISE:SEPARATE;
      d.t=clamp(d.t+(returning?-dt:dt),0,total);
      // The clamp is fixed in world space, including during cancellation.
      const offset=before-separation(d);
      s.altitude+=offset;s.agl+=offset;
      s.vertical=-separationSpeed(d);
      if(rise){
        const air=atmosphere(s.altitude),a=6*STANDBY/RISE**2*(1-2*d.t/RISE);
        const body=vehicle[d.kind],resistance=drag(air.density,s.vertical,d.kind)/body.mass;
        d.drive=unit((a+air.gravity-resistance)/(air.gravity+body.brake));
      }
      if(returning?d.t===0:d.t===total){
        if(rise||returning)takeControls(s);
        else{d.phase='fall';d.t=0;}
      }
      break;
    }
    case 'brake':case 'fall':descent(s,d,c,dt);break;
    case 'opening':case 'closing':{
      d.t=Math.min(EXIT,d.t+dt);
      if(d.t===EXIT){
        if(d.phase==='opening')leaveLoad(s,d);
        else {d.phase='lift';d.t=0;}
      }
      break;
    }
  }
}

const rates=[1,4,8,16];
export function stepDelivery(s:PlanetFlight,c:FlightControls,dt:number){
  const d=s.drop!;
  const rate=d.phase==='fall'&&s.agl>170&&!d.hold&&!c.lift&&!c.forward&&!c.right&&!s.speed?
    Math.min(rates[s.fast],s.agl>1500?16:4):1;
  s.rate=rate;
  let elapsed=0;
  for(let i=0;i<rate;i++){
    deploy(s,c,dt);
    elapsed+=dt;
    if(!s.drop||s.onFoot||s.agl<=170&&rate>1)break;
  }
  return elapsed;
}

/** Replacing the elevation field keeps a payload local to the same point.
 * A late roof stops the descent, including when a scan is installed in flight. */
export function rebaseDelivery(s:PlanetFlight){
  const d=s.drop!;
  const y=floor(s);
  const target=s.agl>500?Math.max(y+12,s.altitude):y+s.agl;
  const roof=Math.max(top(s,radius[d.kind])+4,top(s,9)+5-separation(d));
  const badExit=(d.phase==='opening'||d.phase==='closing')&&deliveryBlock(s,d.kind,d.heading);
  if(roof>target||badExit){
    if(d.kind==='spear'&&s.spear)s.spear.used=true;
    delete d.from;delete d.warning;delete d.hold;
    d.phase='brake';d.t=SPREAD;d.drive=0;
    s.vertical=s.speed=0;
  }
  s.altitude=Math.max(roof,target);s.agl=s.altitude-y;
}

function mode(v:unknown){return v==='pod'||v==='drop'||v==='spear';}
function validAnchor(p:LatLon){
  return p!==null&&typeof p==='object'&&Object.keys(p).length===2&&
    finite(p.lat,-90,90)&&finite(p.lon,-180,180)&&p.lon<180;
}
export function validDelivery(s:PlanetFlight,terrainOnly:boolean){
  if(s.spear!==undefined){
    if(!validSpear(s.spear,s.time))return false;
    if(!s.spear.used){
      const fix=s.ship??s;
      if(s.drop?.kind!=='spear'||!['opening','field'].includes(s.drop.phase)||
        s.spear.lat!==fix.lat||s.spear.lon!==fix.lon||s.spear.heading!==s.drop.heading)return false;
    }
  }
  if(s.release!==undefined&&(!mode(s.release)||s.onFoot||s.landing||s.drop||s.operation&&s.operation.phase!=='complete'))return false;
  const d=s.drop;
  if(d===undefined)return true;
  if(!d||typeof d!=='object'||!mode(d.kind)||s.operation||s.assist||s.landing||s.recovery||s.refusal||
    !finite(d.heading,0,tau)||d.heading>=tau||!finite(d.drive,-1,1)||!finite(d.t,0,RISE)||
    typeof d.phase!=='string'||!Object.hasOwn(labels,d.phase)||
    d.warning!==undefined&&(d.phase!=='fall'||typeof d.warning!=='string'||!Object.hasOwn(warnings,d.warning))||
    d.hold!==undefined&&(d.phase!=='fall'||d.hold!==true)||
    Object.keys(d).some(k=>!['kind','phase','heading','drive','t','from','warning','hold'].includes(k)))return false;
  if(d.kind==='spear'){
    if((d.phase==='opening'||d.phase==='field')!==!!(s.spear&&!s.spear.used))return false;
    if(s.spear?.used&&d.phase!=='brake'&&d.phase!=='lift')return false;
  }
  if(d.from!==undefined){
    if(d.kind!=='pod'||!['closing','lift'].includes(d.phase)||!validAnchor(d.from))return false;
    const r=inverseGeo(s,d.from);
    if(r.metres<radius.pod||r.metres>=4.2||Math.cos(r.heading-d.heading)<=.965)return false;
  }else if(d.phase==='closing')return false;
  if(s.onFoot){
    return d.phase==='field'&&d.t===0&&d.drive===0&&!!s.ship&&d.heading===s.ship.heading&&
      (!s.recall||d.kind!=='pod')&&!occupiesDeck(s,s)&&
      !deliveryBlock(s.ship,d.kind,d.heading,terrainOnly);
  }
  if(s.roll||s.auto||s.braking||s.ship||s.deck||s.recall||s.speed>limits[d.kind]||
    s.agl>vehicle[d.kind].release+12000||!finite(s.vertical,-vehicle[d.kind].speed,11)||
    d.phase==='field'||!terrainOnly&&(top(s,radius[d.kind])>s.altitude+.001||
    top(s,9)+4>s.altitude+separation(d)+.001))return false;
  switch(d.phase){
    case 'release':case 'withdraw':
      return d.t<=SEPARATE&&d.drive===0&&s.speed===0&&Math.abs(s.vertical+separationSpeed(d))<1e-5;
    case 'fall':case 'brake':return d.t<=SPREAD&&s.vertical<=0;
    case 'opening':case 'closing':{
      if(d.kind==='drop'||d.t>EXIT||s.agl!==0||s.speed||s.vertical||d.drive||
         deliveryBlock(s,d.kind,d.heading,terrainOnly))return false;
      return true;
    }
    case 'lift':return s.speed===0&&Math.abs(s.vertical+separationSpeed(d))<1e-5;
    default:return false;
  }
}
export function deliveryInfo(s:PlanetFlight){
  const d=s.drop,kind=d?.kind??s.release;
  if(!kind)return null;
  const pod=kind==='pod',spear=kind==='spear',name=pod?'Capsule':spear?'Drop Spear':'Harnais',field=d?.phase==='field';
  const warning=d?.warning?warnings[d.warning]:null;
  const ready=d?.phase==='fall'||field&&pod&&atPod(s)&&!deliveryBlock(s.ship!,'pod',d!.heading);
  const block=d?null:releaseBlock(s,kind);
  const phase=d?.phase??'armed';
  const hint=block??warning??(!d?spear?'E · Tir unique par sortie':'E · Confirmer le largage':field?
    pod?ready?'E · Regagner la navette':'Rejoindre les portes de la capsule':'H · Appeler le treuil':
    d.phase==='fall'?d.hold?'Palier engagé · E pour descendre':'ZQSD · Espace pour freiner · X pour remonter':labels[d.phase]);
  const prompt=!d?spear?'Larguer · Drop Spear':'Larguer · '+name.toLocaleLowerCase('fr-FR'):field?pod?'Remonter en capsule':'Appeler le treuil':
    d.phase==='fall'?d.hold?'Reprendre la descente':'Tenir l’altitude':labels[d.phase];
  const air=atmosphere(s.altitude),q=air.density*(s.speed**2+s.vertical**2)*.5;
  return {kind,phase,name,block,warning,hint,prompt,ready:!d?!block:ready,
    max:vehicle[kind].release,mass:vehicle[kind].mass,limit:limits[kind],
    qLimit:spear?spearPressure:pod?14000:4200,pressure:q,drive:d?.drive??0,rate:rates[s.fast],gap:d?separation(d):0};
}
