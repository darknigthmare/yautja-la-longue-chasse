import {advanceGeo,inverseGeo,type LatLon} from './planetGeodesy.ts';
import {surfaceBiome,surfaceHeight,surfacePoint} from './planetSurface.ts';
import {cityRoof} from './planetObstacles.ts';
import {weather} from './weather.ts';
import {MAX_GRADE} from './planetOperation.ts';
import {WINCH_LINE,WINCH_CLEARANCE,WINCH_HOVER,type RecallPhase,type RecallVisual} from './planetFrame.ts';
import type {PlanetFlight} from './planetFlight.ts';

type Ship=NonNullable<PlanetFlight['ship']>;
export type FlightRecall={
  phase:RecallPhase;point:LatLon;elapsed:number;ceiling:number;start:number;end:number;
  reason?:'pilot'|'weather';
};

const MAX_RANGE=12000,SEARCH_RADIUS=64,TAU=2*Math.PI;
const LIFT=WINCH_HOVER-WINCH_CLEARANCE;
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
  const {lat,lon}=p;
  const biome=surfaceBiome(lat,lon,altitude);
  const w=weather({id:'earth-recall',name:'Terre',fictional:false,lat,lon,altitude,biome:biome==='ocean'?'wetland':biome},jd);
  const block=w.kind==='storm'?'Orage en cours':w.gust>=16?'Rafales trop fortes':w.visibility<1200?'Visibilité insuffisante':null;
  return {weather:w.name,gust:w.gust,wind:Math.hypot(w.windX,w.windZ),block};
}

// The pilot needs stable footing and the entire hovering hull must stay clear.
function pickupBlock(p:LatLon){
  if(cityRoof(p.lat,p.lon,9)!==null)return 'Façade proche';
  const base=surfacePoint(p.lat,p.lon);
  if(base.wet||base.shore<2)return 'Berge trop proche';
  for(let i=0;i<8;i++){
    const heading=TAU*i/8,foot=advanceGeo(p,heading,1.4);
    const sample=surfacePoint(foot.lat,foot.lon);
    if(sample.wet||Math.abs(sample.height-base.height)>1.4*Math.tan(22*Math.PI/180))return 'Appui instable';
    if(height(advanceGeo(p,heading,8))-base.height>WINCH_HOVER-4)return 'Relief sous la coque';
  }
  return null;
}

function walkable(start:LatLon,end:LatLon,ship:Ship){
  const path=inverseGeo(start,end),steps=Math.ceil(path.metres/.4);
  let y=height(start);
  for(let i=1;i<=steps;i++){
    const p=advanceGeo(start,path.heading,path.metres*i/steps),ground=surfacePoint(p.lat,p.lon);
    if(ground.wet||Math.abs(ground.height-y)>MAX_GRADE*path.metres/steps+1e-6||
      cityRoof(p.lat,p.lon,.42)!==null||insideShip(ship,p))return false;
    y=ground.height;
  }
  return true;
}
export function insideShip(ship:Ship,p:LatLon) {
  const path=inverseGeo(ship,p);
  const offset=path.heading-ship.heading;
  return Math.abs(path.metres*Math.sin(offset))<4.4&&Math.abs(path.metres*Math.cos(offset))<6.8;
}

function pickup(s:PlanetFlight){
  if(!pickupBlock(s))return {lat:s.lat,lon:s.lon};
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
  let highest=0;
  for(let i=0;i<=steps;i++){
    const p=advanceGeo(ship,path.heading,path.metres*i/steps);
    highest=Math.max(highest,height(p),cityRoof(p.lat,p.lon,10)??0,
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
  const lower=hover+2.6,hoist=lower+4.1,total=hoist+1.15;
  return {path,start,end,launch,inbound,hover,lower,hoist,total};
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
  const t=r.elapsed,sign=r.reason?-1:1;
  const up=clamp(t/p.launch),across=clamp((t-p.launch)/(p.inbound-p.launch));
  const down=clamp((t-p.inbound)/(p.hover-p.inbound));
  const line=clamp((t-p.hover)/(p.lower-p.hover)),hoist=clamp((t-p.lower)/(p.hoist-p.lower));
  const stow=clamp((t-p.hoist)/(p.total-p.hoist));
  const lift=LIFT*ease(hoist)+(WINCH_LINE-LIFT)*ease(stow);
  const position=advanceGeo(ship,p.path.heading,p.path.metres*ease(across));
  // Align with the flight path only once the legs have cleared the pad.
  const yaw=ease(clamp((up-.22)/.78));
  const heading=(position.heading+angle(ship.heading-p.path.heading)*(1-yaw)+TAU)%TAU;
  return {
    ship:{lat:across===1?r.point.lat:position.lat,lon:across===1?r.point.lon:position.lon,heading},
    recall:{phase:r.phase,altitude:p.start+(r.ceiling-p.start)*ease(up)+(p.end-r.ceiling)*ease(down),
      vertical:sign*((r.ceiling-p.start)*speed(up)/p.launch+(p.end-r.ceiling)*speed(down)/(p.hover-p.inbound)),
      speed:p.path.metres*speed(across)/(p.inbound-p.launch),cable:WINCH_LINE*ease(line)-lift,
      lift,progress:t/p.total,approach:clamp((t-p.inbound+1.9)/1.9)},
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
  const local=!block&&!r?pickupBlock(s):null;
  const hint=r?labels[r.phase]:block??(s.recallIssue==='terrain'?'Aucune zone sûre · déplace-toi':
    s.recallIssue==='weather'?'Retour préventif · météo':local?local+' · repli possible':'Treuil puis orbite à 408 km');
  return {...wind,phase:r?.phase??'idle' as const,active:!!r,enabled:r?!r.reason:!block,
    label:r?r.reason?'Retour en cours':'Annuler le rappel':local?'Chercher un repli':'Rappeler la navette',
    hint,block,distance:path?.metres??null,bearing:path?angle(path.heading-s.heading):null,
    point,progress:visual?.progress??0,lift:visual?.lift??0,cable:visual?.cable??0,
    altitude:visual?.altitude??null,vertical:visual?.vertical??0,speed:visual?.speed??0};
}

export function beginRecall(s:PlanetFlight){
  if(!s.ship||!s.onFoot||s.recall||recallInfo(s).block)return false;
  const point=pickup(s);
  if(!point){s.recallIssue='terrain';return false;}
  if(windAt(point,s.jd).block||windAt(s.ship,s.jd).block){s.recallIssue='weather';return false;}
  s.recall={point,phase:point.lat===s.lat&&point.lon===s.lon?'launch':'relocate',
    elapsed:0,ceiling:clearance(s.ship,point),start:height(s.ship),end:height(point)+WINCH_HOVER};
  delete s.recallIssue;
  return true;
}

export function cancelRecall(s:PlanetFlight,reason:'pilot'|'weather'='pilot'){
  const r=s.recall;
  if(!r||r.reason)return;
  if(reason==='weather')s.recallIssue='weather';
  if(!r.elapsed){delete s.recall;s.speed=0;s.rate=1;return;}
  r.reason=reason;
  r.phase=phaseAt(r,plan(s.ship!,r));
}

// A cancelled hoist retraces the complete sequence, including touchdown of
// the pilot before the cable is withdrawn. No separate teleport or respawn.
export function stepRecall(s:PlanetFlight,dt:number){
  const r=s.recall!,ship=s.ship!;
  if(!r.reason&&(windAt(r.point,s.jd,r.end-WINCH_HOVER).block||windAt(ship,s.jd,r.start).block||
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
  r.elapsed=Math.max(0,Math.min(p.total,r.elapsed+(r.reason?-dt:dt)));
  r.phase=phaseAt(r,p);
  if(r.reason&&r.elapsed===0){delete s.recall;s.rate=1;}
  return r.elapsed===p.total;
}

export function validRecall(s:PlanetFlight,ignoreBuildings=false){
  const r=s.recall;
  if(s.recallIssue!==undefined&&(!s.onFoot||!['terrain','weather'].includes(s.recallIssue)))return false;
  if(r===undefined)return true;
  if(!r||!s.ship||!s.onFoot||s.auto||s.braking||s.assist||s.landing||s.obstacle||s.refusal||
    (r.phase!=='relocate'&&s.speed!==0)||!r.point||typeof r.point!=='object'||
    Object.keys(r.point).length!==2||!Number.isFinite(r.point.lat)||Math.abs(r.point.lat)>90||
    !Number.isFinite(r.point.lon)||r.point.lon< -180||r.point.lon>=180||
    Object.keys(r).length!==(r.reason===undefined?6:7)||
    r.start!==height(s.ship)||r.end!==height(r.point)+WINCH_HOVER||
    r.reason!==undefined&&!['pilot','weather'].includes(r.reason)||
    !Number.isFinite(r.elapsed)||r.elapsed<0||!Number.isInteger(r.ceiling)||r.ceiling<Math.max(r.start,r.end-WINCH_HOVER)+24-.001||r.ceiling>14000||
    inverseGeo(s.ship,r.point).metres>MAX_RANGE)return false;
  if(r.phase==='relocate'){
    if(r.reason||r.elapsed!==0||inverseGeo(s,r.point).metres>SEARCH_RADIUS+.01||
      !ignoreBuildings&&!walkable(s,r.point,s.ship))return false;
  }else{
    const p=plan(s.ship,r);
    if(s.lat!==r.point.lat||s.lon!==r.point.lon||r.elapsed>=p.total||phaseAt(r,p)!==r.phase)return false;
  }
  return ignoreBuildings||!pickupBlock(r.point)&&r.ceiling>=clearance(s.ship,r.point);
}

// A temporary height file can disappear between sessions. Carry the fraction
// of the current segment across the new profile, including during a reversal.
// A blocked path is rejected by validRecall after the new projection.
export function rebaseRecall(s:PlanetFlight){
  const r=s.recall,ship=s.ship;
  if(!r||!ship)return;
  const start=height(ship),end=height(r.point)+WINCH_HOVER;
  if(start===r.start&&end===r.end)return;
  const previous=plan(ship,r);
  r.start=start;r.end=end;r.ceiling=clearance(ship,r.point);
  const next=plan(ship,r);
  let from=0,to=0;
  for(const key of ['launch','inbound','hover','lower','hoist','total'] as const){
    if(r.elapsed<previous[key]){
      const fraction=(r.elapsed-from)/(previous[key]-from);
      r.elapsed=to+fraction*(next[key]-to);
      break;
    }
    from=previous[key];to=next[key];
  }
}
