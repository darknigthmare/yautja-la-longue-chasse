import {STANDBY} from './planetInsertion.ts';
import {spearBlocks} from './orbitalSpear.ts';
import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfaceHeight,surfacePoint} from './planetSurface.ts';
import {footing,occupiedAt} from './planetWalk.ts';
import {flightRoof} from './planetObstacles.ts';
import {fieldKit} from './fieldKit.ts';
import {baseBlocks,baseRoof,insideShip} from './fieldHabitat.ts';
export {insideShip} from './fieldHabitat.ts';
import {surfaceWeather} from './planetForecast.ts';
import {MAX_GRADE} from './planetOperation.ts';
import {WINCH_HOVER,type RecallPhase,type RecallVisual} from './planetFrame.ts';
import {ANGLE_LIMIT,HOIST_TIME,LOAD_LIMIT,LOWER_TIME,SEAT_TIME,STOW_TIME,SWAY_LIMIT,
  clearWinch,integrateWinch,validPendulum,winchDrive,winchPose,type Pendulum} from './planetWinch.ts';
import type {PlanetFlight} from './planetFlight.ts';

type Ship=NonNullable<PlanetFlight['ship']>;
export type RecallHazard='weather'|'swing'|'obstacle'|'overload';
export type FlightRecall={
  phase:RecallPhase;point:LatLon;elapsed:number;ceiling:number;start:number;end:number;
  reason?:'pilot'|RecallHazard;
  dynamic?:true;swing?:Pendulum;brake?:number;
};

const MAX_RANGE=12000,SEARCH_RADIUS=64,TAU=2*Math.PI;
const warnings:Record<RecallHazard,string>={
  weather:'Météo dangereuse',swing:'Déport excessif',obstacle:'Obstacle sur le trajet',overload:'Surcharge du treuil',
};
const hazard=(r?:FlightRecall)=>r?.reason&&r.reason!=='pilot'?r.reason:null;
const rate=(r:FlightRecall)=>r.brake?0:hazard(r)?-.8:r.reason?-1:1;
const height=(p:LatLon)=>surfaceHeight(p.lat,p.lon);
const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const ease=(t:number)=>t*t*(3-2*t);
const speed=(t:number)=>6*t*(1-t);
const labels:Record<RecallPhase,string>={
  relocate:'Vers le point de repli',launch:'Décollage autonome',inbound:'Navette en approche',
  hover:'Stabilisation à la verticale',lower:'Déploiement du treuil',hoist:'Remontée au treuil',
  stow:'Entrée dans le sas',abort:'Mise en sécurité du pilote',returning:'Retour au point de pose',park:'Pose de la navette',
};

function windAt(p:LatLon,jd:number,altitude=height(p)){
  const w=surfaceWeather(p,jd,altitude);
  const block=w.kind==='storm'?'Orage en cours':w.gust>=16?'Rafales trop fortes':w.visibility<1200?'Visibilité insuffisante':null;
  return {weather:w.name,gust:w.gust,wind:Math.hypot(w.windX,w.windZ),windX:w.windX,windZ:w.windZ,block};
}

// The pilot needs stable footing and the entire hovering hull must stay clear.
function abovePad(p:LatLon,feet?:number){
  const high=feet===undefined?flightRoof(p.lat,p.lon,9)!==null:
    occupiedAt(p,feet+.31,Infinity,1.35)||occupiedAt(p,feet+WINCH_HOVER-4,Infinity,9);
  return high||baseRoof(fieldKit().snapshot(),p,9)!==null;
}
function pickupBlock(p:LatLon,feet?:number){
  if(abovePad(p,feet))return 'Façade proche';
  const base=surfacePoint(p.lat,p.lon);
  if(feet===undefined&&(base.wet||base.shore<2))return 'Berge trop proche';
  for(let i=0;i<8;i++){
    const heading=TAU*i/8,foot=advanceGeo(p,heading,1.4);
    const sample=surfacePoint(foot.lat,foot.lon);
    const y=feet??base.height;
    const support=feet===undefined?(sample.wet?undefined:sample.height):footing(foot,feet,1.4,true,sample)?.altitude;
    if(support===undefined||Math.abs(support-y)>1.4*Math.tan(22*Math.PI/180))return 'Appui instable';
    if(height(advanceGeo(p,heading,8))-y>WINCH_HOVER-4)return 'Relief sous la coque';
  }
  return null;
}

function walkable(start:PlanetFlight,end:LatLon,ship:Ship){
  const path=inverseGeo(start,end),steps=Math.ceil(path.metres/.4);
  let y=height(start);
  for(let i=1;i<=steps;i++){
    const p=advanceGeo(start,path.heading,path.metres*i/steps),ground=surfacePoint(p.lat,p.lon);
    if(ground.wet||Math.abs(ground.height-y)>MAX_GRADE*path.metres/steps+1e-6||
      flightRoof(p.lat,p.lon,.42,2.4)!==null||baseBlocks(fieldKit().snapshot(),p)||spearBlocks(start.spear,p)||!start.drop&&insideShip(ship,p))return false;
    y=ground.height;
  }
  return true;
}
function pickup(s:PlanetFlight){
  if(!pickupBlock(s,s.deck?s.altitude:undefined))return {lat:s.lat,lon:s.lon};
  // A planar fallback may be on a different level at the same coordinate.
  // Leave navigation on the roof or walkway under the player's control.
  if(s.deck)return null;
  // Nearest ring first. A walkable escape matters more than a clear roof.
  for(const distance of [6,12,22,32,48,SEARCH_RADIUS]){
    for(let i=0;i<16;i++){
      const {lat,lon}=advanceGeo(s,s.heading+TAU*i/16,distance);
      const p={lat,lon};
      if(!pickupBlock(p)&&inverseGeo(s.ship!,p).metres<=MAX_RANGE&&walkable(s,p,s.ship!))return p;
    }
  }
  return null;
}

// Frozen local surveys and relief are shared with normal flight. Sweep the
// hull width before launch. The return flight reuses this same clear corridor.
function clearance(ship:Ship,point:LatLon){
  const path=inverseGeo(ship,point),steps=Math.max(1,Math.ceil(path.metres/6));
  let highest=-Infinity;
  for(let i=0;i<=steps;i++){
    const p=advanceGeo(ship,path.heading,path.metres*i/steps);
    highest=Math.max(highest,height(p),flightRoof(p.lat,p.lon,10)??-Infinity,baseRoof(fieldKit().snapshot(),p,10)??-Infinity,
      height(advanceGeo(p,p.heading+Math.PI/2,8)),height(advanceGeo(p,p.heading-Math.PI/2,8)));
  }
  return Math.ceil(highest+24);
}

// The parked craft is the canonical origin of a reversible motion. Keeping a
// single clock also makes a mid-hoist save independent of the frame interval.
function plan(ship:Ship,r:FlightRecall){
  const path=inverseGeo(ship,r.point),{start,end}=r;
  const launch=Math.max(2.5,(r.ceiling-start)/9);
  const inbound=launch+Math.max(2.6,path.metres/28,Math.sqrt(path.metres*.32));
  const hover=inbound+Math.max(1.8,(r.ceiling-end)/7);
  const lower=hover+(r.dynamic?LOWER_TIME:2.6),hoist=lower+HOIST_TIME,stow=hoist+STOW_TIME;
  const total=stow+(r.dynamic?SEAT_TIME:0);
  return {path,start,end,launch,inbound,hover,lower,hoist,stow,total};
}
type Plan=ReturnType<typeof plan>;
function phaseAt(r:FlightRecall,p:Plan):RecallPhase{
  const t=r.elapsed;
  if(r.reason)return t>=p.hover?'abort':t>=p.launch?'returning':'park';
  return t<p.launch?'launch':t<p.inbound?'inbound':t<p.hover?'hover':
    t<p.lower?'lower':t<p.hoist?'hoist':'stow';
}

export function recallMotion(s:PlanetFlight):{ship:Ship;recall:RecallVisual}{
  const r=s.recall!,ship=s.ship!,p=plan(ship,r);
  const t=r.elapsed,sign=rate(r);
  const up=clamp(t/p.launch),across=clamp((t-p.launch)/(p.inbound-p.launch));
  const down=clamp((t-p.inbound)/(p.hover-p.inbound));
  const load=winchPose(winchDrive(t-p.hover,sign),r.swing);
  const position=advanceGeo(ship,p.path.heading,p.path.metres*ease(across));
  // Align with the flight path only once the legs have cleared the pad.
  const yaw=ease(clamp((up-.22)/.78));
  const heading=(position.heading+angle(ship.heading-p.path.heading)*(1-yaw)+TAU)%TAU;
  return {
    ship:{lat:across===1?r.point.lat:position.lat,lon:across===1?r.point.lon:position.lon,heading},
    recall:{phase:r.phase,altitude:p.start+(r.ceiling-p.start)*ease(up)+(p.end-r.ceiling)*ease(down),
      vertical:sign*((r.ceiling-p.start)*speed(up)/p.launch+(p.end-r.ceiling)*speed(down)/(p.hover-p.inbound)),
      speed:Math.abs(sign)*p.path.metres*speed(across)/(p.inbound-p.launch),
      ...load,emergency:!!hazard(r),progress:t/p.total,approach:clamp((t-p.inbound+1.9)/1.9)},
  };
}

export function recallInfo(s:PlanetFlight,motion=s.recall?recallMotion(s):null){
  const r=s.recall,point=r?.point??null;
  const localWind=s.onFoot?windAt(point??s,s.jd):{weather:'',wind:0,gust:0,block:null};
  const departure=s.ship&&windAt(s.ship,s.jd);
  const wind=departure?.block&&!localWind.block?departure:localWind;
  const visual=motion?.recall;
  const dest=r?.phase==='relocate'?point:motion?.ship??s.ship;
  const path=dest&&inverseGeo(s,dest);
  const block=!s.onFoot?'À pied uniquement':wind.block??(path&&path.metres>MAX_RANGE?'Navette à plus de 12 km':null);
  const local=!block&&!r?pickupBlock(s,s.deck?s.altitude:undefined):null;
  const risk=hazard(r);
  const safety=risk?warnings[risk]:null;
  const caution=visual&&(visual.angle>=ANGLE_LIMIT*.8||Math.hypot(visual.swayX,visual.swayZ)>=SWAY_LIMIT*.8||
    visual.tension>=LOAD_LIMIT*.9);
  const hint=r?r.brake?'Freinage du treuil':visual?.seat&&!r.reason?'Transfert au siège':labels[r.phase]:block??(s.recallIssue==='terrain'?'Aucune zone sûre · déplace-toi':
    s.recallIssue?'Retour préventif · '+warnings[s.recallIssue]:local?local+(s.deck?' · Cherche une zone dégagée':' · repli possible'):s.drop?'Treuil puis reprise du pilotage':'Treuil puis orbite à 408 km');
  return {...wind,phase:r?.phase??'idle' as const,active:!!r,enabled:r?!r.reason:!block,
    label:r?r.reason?'Retour en cours':'Annuler le rappel':local?(s.deck?'Changer d’appui':'Chercher un repli'):'Rappeler la navette',
    hint,block,distance:path?.metres??null,bearing:path?angle(path.heading-s.heading):null,
    angle:visual?.angle??0,tension:visual?.tension??0,emergency:!!risk,safety,caution:!!caution,
    sway:visual?Math.hypot(visual.swayX,visual.swayZ):0,
    point,progress:visual?.progress??0,lift:visual?.lift??0,cable:visual?.cable??0,
    altitude:visual?.altitude??null,vertical:visual?.vertical??0,speed:visual?.speed??0};
}

// A deployed harness leaves the ship in a hold. Its reversible route
// starts and ends there, never inside a fictitious ground footprint.
const startHeight=(s:PlanetFlight)=>height(s.ship!)+(s.drop?STANDBY:0);
export function beginRecall(s:PlanetFlight){
  if(!s.ship||!s.onFoot||s.recall||s.drop?.kind==='pod'||recallInfo(s).block)return false;
  const point=pickup(s);
  if(!point){s.recallIssue='terrain';return false;}
  if(windAt(point,s.jd).block||windAt(s.ship,s.jd).block){s.recallIssue='weather';return false;}
  s.recall={point,dynamic:true,phase:point.lat===s.lat&&point.lon===s.lon?'launch':'relocate',
    elapsed:0,ceiling:Math.max(clearance(s.ship,point),Math.ceil(startHeight(s)),Math.ceil((s.deck?s.altitude:height(point))+24)),
    start:startHeight(s),end:(s.deck?s.altitude:height(point))+WINCH_HOVER};
  delete s.recallIssue;
  return true;
}

export function cancelRecall(s:PlanetFlight,reason:'pilot'|RecallHazard='pilot'){
  const r=s.recall;
  if(!r||r.reason)return;
  if(reason!=='pilot')s.recallIssue=reason;
  if(!r.elapsed){delete s.recall;s.speed=0;s.rate=1;return;}
  r.reason=reason;
  const p=plan(s.ship!,r);
  if(r.elapsed>p.hover&&r.elapsed<p.stow)r.brake=.48;
  r.phase=phaseAt(r,p);
}

// A cancelled hoist retraces the complete sequence, including touchdown of
// the pilot before the cable is withdrawn. No separate teleport or respawn.
export function stepRecall(s:PlanetFlight,dt:number){
  const r=s.recall!,ship=s.ship!;
  const wind=windAt(r.point,s.jd,r.end-WINCH_HOVER);
  if(!r.reason&&(wind.block||windAt(ship,s.jd,r.start).block||
    r.phase==='inbound'&&windAt(recallMotion(s).ship,s.jd).block)){
    cancelRecall(s,'weather');
    if(!s.recall)return false;
  }
  if(r.phase==='relocate'){
    const path=inverseGeo(s,r.point),step=Math.min(path.metres,4.2*dt);
    const p=advanceGeo(s,path.heading,step);
    if(!walkable(s,p,ship)){
      cancelRecall(s);
      s.recallIssue='terrain';
      return false;
    }
    const arrived=path.metres<=step;
    const dest=arrived?r.point:p;
    s.lat=dest.lat;s.lon=dest.lon;s.altitude=height(dest);
    s.speed=arrived?0:4.2;s.course=s.heading=p.heading;
    if(arrived)r.phase='launch';
    return false;
  }
  const p=plan(ship,r);
  if(!r.reason&&r.elapsed>=p.inbound&&abovePad(r.point,s.deck?s.altitude:undefined))
    cancelRecall(s,'obstacle');
  // Sample even a fast-forwarded hoist at no more than 1/120 simulated s.
  // A candidate collision stops the drum before publishing the next pose.
  const heading=r.elapsed+dt>=p.hover?advanceGeo(ship,p.path.heading,p.path.metres).heading:0;
  const count=Math.ceil(dt*120),h=dt/count;
  const seconds=(s.jd-2451545)*86400;
  for(let i=0;i<count;i++){
    const sign=rate(r),next=Math.max(0,Math.min(p.total,r.elapsed+h*sign));
    if(next>=p.hover||r.elapsed>=p.hover){
      const drive=winchDrive(next-p.hover,sign);
      const old=winchPose(winchDrive(r.elapsed-p.hover,sign),r.swing);
      const swing=integrateWinch(r.swing,drive,wind,seconds+i*h,r.end-drive.drop,h,!!r.reason,heading);
      const pose=winchPose(drive,swing);
      const blocked=!clearWinch(r.point,r.end-WINCH_HOVER,old,pose,heading,!!s.deck);
      const risk=blocked?'obstacle':pose.tension>LOAD_LIMIT?'overload':
        pose.angle>ANGLE_LIMIT||Math.hypot(pose.swayX,pose.swayZ)>SWAY_LIMIT?'swing':null;
      if(risk&&!r.reason)cancelRecall(s,risk);
      if(blocked){
        if(r.swing){r.swing.vx=0;r.swing.vz=0;}
        r.brake=.48;
        break;
      }
      if(swing)r.swing=swing;
      else delete r.swing;
      if(r.brake){
        r.brake-=h;
        if(r.brake<=0)delete r.brake;
      }
    }
    r.elapsed=next;
  }
  r.phase=phaseAt(r,p);
  if(r.reason&&r.elapsed===0){delete s.recall;s.rate=1;}
  return r.elapsed===p.total;
}

export function validRecall(s:PlanetFlight,ignoreBuildings=false){
  const r=s.recall;
  if(s.recallIssue!==undefined&&(!s.onFoot||!['terrain',...Object.keys(warnings)].includes(s.recallIssue)))return false;
  if(r===undefined)return true;
  if(!r||!s.ship||!s.onFoot||s.auto||s.braking||s.assist||s.landing||s.obstacle||s.refusal||
    (r.phase!=='relocate'&&s.speed!==0)||!r.point||typeof r.point!=='object'||
    Object.keys(r.point).length!==2||!Number.isFinite(r.point.lat)||Math.abs(r.point.lat)>90||
    !Number.isFinite(r.point.lon)||r.point.lon< -180||r.point.lon>=180||
    Object.keys(r).some(key=>!['point','phase','elapsed','ceiling','start','end','dynamic','reason','swing','brake'].includes(key))||
    r.dynamic!==undefined&&r.dynamic!==true||!validPendulum(r.swing)||
    !r.dynamic&&(r.swing!==undefined||r.brake!==undefined)||
    r.brake!==undefined&&(!r.reason||!Number.isFinite(r.brake)||r.brake<=0||r.brake>.48)||
    r.start!==startHeight(s)||r.end!==(s.deck?s.altitude:height(r.point))+WINCH_HOVER||
    r.reason!==undefined&&!['pilot',...Object.keys(warnings)].includes(r.reason)||
    !Number.isFinite(r.elapsed)||r.elapsed<0||!Number.isInteger(r.ceiling)||r.ceiling<Math.max(r.start,Math.max(height(s.ship),r.end-WINCH_HOVER)+24)-.001||r.ceiling>14000||
    inverseGeo(s.ship,r.point).metres>MAX_RANGE)return false;
  if(r.phase==='relocate'){
    if(s.deck||r.reason||r.swing||r.elapsed!==0||inverseGeo(s,r.point).metres>SEARCH_RADIUS+.01||
      !ignoreBuildings&&!walkable(s,r.point,s.ship))return false;
  }else{
    const p=plan(s.ship,r);
    if(s.lat!==r.point.lat||s.lon!==r.point.lon||r.elapsed>=p.total||phaseAt(r,p)!==r.phase)return false;
    if(r.brake&&r.phase!=='abort')return false;
    if(r.swing){
      const drive=winchDrive(r.elapsed-p.hover,rate(r));
      const pose=winchPose(drive,r.swing);
      if(!drive.blend||pose.angle>22||Math.hypot(pose.swayX,pose.swayZ)>2.4||
        !ignoreBuildings&&!clearWinch(r.point,r.end-WINCH_HOVER,pose,pose,recallMotion(s).ship.heading,!!s.deck))return false;
    }
  }
  return ignoreBuildings||(!pickupBlock(r.point,s.deck?s.altitude:undefined)||r.reason==='obstacle')&&r.ceiling>=clearance(s.ship,r.point);
}

// A temporary height file can disappear between sessions. Carry the fraction
// of the current segment across the new profile, including during a reversal.
// A blocked path is rejected by validRecall after the new projection.
export function rebaseRecall(s:PlanetFlight){
  const r=s.recall,ship=s.ship;
  if(!r||!ship)return;
  const start=startHeight(s),end=(s.deck?s.altitude:height(r.point))+WINCH_HOVER;
  if(r.elapsed>=plan(ship,r).hover&&abovePad(r.point,s.deck?s.altitude:undefined))cancelRecall(s,'obstacle');
  const moved=start!==r.start||end!==r.end;
  if(!moved&&r.dynamic&&r.reason!=='obstacle')return;
  const previous=plan(ship,r);
  r.start=start;r.end=end;r.dynamic=true;
  if(moved||r.reason==='obstacle')r.ceiling=Math.max(clearance(ship,r.point),Math.ceil(start),Math.ceil(end-WINCH_HOVER+24));
  const next=plan(ship,r);
  let from=0,to=0;
  for(const key of ['launch','inbound','hover','lower','hoist','stow','total'] as const){
    if(r.elapsed<previous[key]){
      const fraction=(r.elapsed-from)/(previous[key]-from);
      r.elapsed=to+fraction*(next[key]-to);
      break;
    }
    from=previous[key];to=next[key];
  }
}
