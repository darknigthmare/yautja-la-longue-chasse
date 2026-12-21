import {enuToGeo,geoToENU,type GeoPoint} from './geo.ts';
import type {Helm,SpaceLog} from './space.ts';
import {creditOre} from './fieldKit.ts';

export type SurveyAction='scan'|'beam'|'leave';
export type SpaceSurvey={
  origin:GeoPoint; heading:number; pitch:number; skiff:boolean;
  time:number; shield:number; recovering:number; cooldown:number; pulse:number; scanner:number;
  active:boolean; attack:number; sentry:number; lock:GeoPoint|null; impact:number;
  beam:number; hits:number[]; stock:number[]; collision:number;
};
export type SurveyTarget={
  id:number; x:number; y:number; z:number; radius:number; range:number;
  yaw:number; pitch:number; angle:number; ready:boolean; gone:boolean;
};
const radians=Math.PI/180;
const cooldown=.6,scanDuration=1.35,charge=1.8,recovery=6;
const bayLimit=1500;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const wrap=(n:number)=>Math.atan2(Math.sin(n),Math.cos(n));
const helm=(log:SpaceLog)=>log.skiff??log.carrier;
const point=({lat,lon,altitude}:GeoPoint)=>({lat,lon,altitude});
const remaining=(value:number,dt:number)=>value-dt<1e-8?0:value-dt;
const gone=(s:SpaceSurvey,id:number)=>id<3?s.stock[id]===0:s.hits[id]>=2;
const complete=(s:SpaceSurvey)=>s.stock.every(n=>n===0);
const patrol=(s:SpaceSurvey)=>!gone(s,3)||!gone(s,4);
const reach=(s:SpaceSurvey)=>s.skiff?2900:5100;
const hazard=(s:SpaceSurvey)=>s.skiff?2150:3950;

function distance(a:GeoPoint,b:GeoPoint){
  const v=geoToENU(a,b);
  return Math.hypot(v.east,v.north,v.up);
}

function safety(log:SpaceLog,starting:boolean){
  if(log.body||log.voyage)return 'Prospection disponible autour de la Terre';
  if(log.order!=='manual'&&log.order!=='brake')return 'Prospection · repasse en vol libre';
  if(log.boost||log.pulse)return 'Prospection · désactive l’accélération';
  if(log.skiff&&!log.carrierBody&&distance(log.carrier,log.skiff)<bayLimit)return 'Zone protégée · éloigne-toi à 1,5 km du sas';
  const h=helm(log);
  if(Math.hypot(h.east,h.north,h.up)>(starting?200:850))return starting?
    'Prospection · freine sous 200 m/s':'Prospection interrompue · vitesse excessive';
  return '';
}

// An encounter stays fixed in the tangent frame where the player scanned.
// Local right/up/forward offsets are in metres. Only the two sentries move.
export function surveyPoint(s:SpaceSurvey,id:number):GeoPoint{
  const side=id===1||id===3?-1:1;
  const phase=s.time*(id===3?.61:.51)+id;
  const x=id===0?0:id<3?side*521:side*(327+79*Math.cos(phase));
  const y=id===0?50:id<3?(id===1?238:-94):295+68*Math.sin(phase*1.35);
  const z=id===0?1460:id<3?(id===1?1840:1695):1040+89*Math.sin(phase);
  const scale=s.skiff?1:1.75;
  const climb=Math.sin(s.pitch),level=Math.cos(s.pitch),east=Math.sin(s.heading),north=Math.cos(s.heading);
  const forward=z*level-y*climb;
  return enuToGeo({east:scale*(x*north+forward*east),north:scale*(-x*east+forward*north),
    up:scale*(y*level+z*climb)},s.origin);
}

function target(s:SpaceSurvey,h:Helm,id:number):SurveyTarget{
  const v=geoToENU(surveyPoint(s,id),h);
  const yaw=wrap(Math.atan2(v.east,v.north)-h.heading);
  const incline=Math.atan2(v.up,Math.hypot(v.east,v.north));
  const angle=Math.acos(clamp(Math.sin(incline)*Math.sin(h.pitch)+
    Math.cos(incline)*Math.cos(h.pitch)*Math.cos(yaw),-1,1));
  const range=Math.hypot(v.east,v.north,v.up);
  const radius=(id===0?107:id===1?130:id===2?121:31)*(s.skiff?1:1.6);
  const ready=range<=reach(s)&&angle<Math.max((id<3?5:6.5)*radians,Math.atan2(radius,range));
  return {id,x:v.east,y:v.up,z:-v.north,radius,range,yaw,pitch:incline-h.pitch,angle,ready,gone:gone(s,id)};
}

// Never fire through the launch corridor, including when a moving pilot
// swings around and places the carrier between the emitter and its target.
function screened(log:SpaceLog,t:SurveyTarget){
  if(!log.skiff||log.carrierBody)return false;
  const p=geoToENU(log.carrier,log.skiff);
  const u=clamp((t.x*p.east+t.y*p.up-t.z*p.north)/Math.max(1,t.range*t.range),0,1);
  return Math.hypot(p.east-t.x*u,p.up-t.y*u,p.north+t.z*u)<640;
}

export function surveyInfo(log:SpaceLog){
  const s=log.survey;
  if(!s)return null;
  const h=helm(log),objects=[0,1,2,3,4].map(id=>target(s,h,id));
  let aim:SurveyTarget|undefined;
  for(const t of objects){
    if(t.gone||complete(s))continue;
    if(!aim||(t.ready&&!aim.ready)||(t.ready===aim.ready&&t.angle<aim.angle))aim=t;
  }
  const done=complete(s),blocked=!!aim&&screened(log,aim);
  const canFire=!!aim?.ready&&!blocked&&!s.cooldown&&!s.recovering&&s.time>=scanDuration;
  const phase=done?'complete':s.recovering?'recovery':s.time<scanDuration?'scanning':s.active?'defence':'ready';
  return {objects,aim,blocked,canFire,phase,ore:6-s.stock[0]-s.stock[1]-s.stock[2],
    reveal:1-s.pulse/scanDuration,pulseRange:reach(s),warning:s.lock!==null};
}

function disarm(s:SpaceSurvey){
  s.active=false;s.attack=0;s.lock=null;
}

export function surveyCommand(log:SpaceLog,action:SurveyAction,credit:(units:number)=>number=creditOre){
  const s=log.survey;
  if(action==='leave'){delete log.survey;log.warning='';return;}
  if(!s&&action!=='scan'){log.warning='L · lance le scanner avant le rayon';return;}
  const reason=safety(log,!s);
  if(reason){log.warning=reason;return;}
  if(s&&action==='beam'&&s.cooldown)return;
  const h=helm(log);
  log.warning='';
  if(!s){
    const field:SpaceSurvey={origin:point(h),heading:h.heading,pitch:clamp(h.pitch,-1.05,1.05),skiff:!!log.skiff,
      time:0,shield:100,recovering:0,cooldown:0,pulse:scanDuration,scanner:0,
      active:false,attack:0,sentry:3,lock:null,impact:0,beam:-1,
      hits:[0,0,0,0,0],stock:[1,2,3],collision:0};
    if(log.skiff&&[0,1,2,3,4].some(i=>screened(log,target(field,h,i)))){
      log.warning='Sas dans le champ · vise à l’opposé du vaisseau-mère';return;
    }
    log.survey=field;
    return;
  }
  if(s.recovering||complete(s)||s.time<scanDuration)return;
  if(action==='scan'){
    if(s.scanner)return;
    s.pulse=scanDuration;s.scanner=9;
    // A repeat sweep breaks an incoming lock. It does not damage the drone.
    if(s.active){s.attack=Math.max(s.attack,4);s.lock=null;}
    return;
  }
  if(action!=='beam'||s.cooldown)return;
  const info=surveyInfo(log)!;
  if(!info.canFire||!info.aim){
    log.warning=info.blocked?'Tir interdit · vaisseau-mère dans l’axe':
      info.aim&&info.aim.range>reach(s)?'Rayon hors de portée':'Aligne le nez sur la cible';
    return;
  }
  s.beam=info.aim.id;s.cooldown=cooldown;
  if(!s.active&&patrol(s)){
    s.active=true;s.attack=5.5;s.sentry=gone(s,3)?4:3;
  }
  // The host saves after this command. Resolve the beam before the save:
  // loading a frame with residual light must not repeat the ore transfer.
  hit(log,s,credit);
}

function hit(log:SpaceLog,s:SpaceSurvey,credit:(units:number)=>number){
  const id=s.beam;
  if(id<0||gone(s,id))return;
  if(id>=3){
    s.hits[id]++;
    if(!patrol(s))disarm(s);
    else if(gone(s,id)&&s.sentry===id){
      s.sentry=id===3?4:3;s.lock=null;s.attack=4;
    }
  }else if(s.hits[id]<2)s.hits[id]++;
  else{
    // Only the accepted quantity leaves the vein. A full hold never loses
    // a sample, and the same pulse cannot credit the inventory twice.
    const accepted=credit(s.stock[id]);
    if(Number.isInteger(accepted)&&accepted>0&&accepted<=s.stock[id])s.stock[id]-=accepted;
    if(!s.stock[id])s.hits[id]=3;
    else log.warning='Réserve indisponible · minerai laissé sur place';
    if(complete(s))disarm(s);
  }
}

export function stepSurvey(log:SpaceLog,dt:number){
  const s=log.survey;
  if(!s||!Number.isFinite(dt)||dt<=0)return;
  const h=helm(log),reason=safety(log,false);
  if(reason||s.skiff!==!!log.skiff||distance(h,s.origin)>7600){
    delete log.survey;
    if(log.order==='manual'||log.order==='brake')log.warning=reason||'Prospection terminée · hors secteur';
    return;
  }
  s.time+=dt;
  s.scanner=remaining(s.scanner,dt);s.pulse=remaining(s.pulse,dt);
  s.collision=remaining(s.collision,dt);
  s.impact=Math.sign(s.impact)*remaining(Math.abs(s.impact),dt);
  s.cooldown=remaining(s.cooldown,dt);
  if(!s.cooldown)s.beam=-1;
  // At the normal 60 Hz simulation tick, even the fastest permitted
  // approach advances by less than 15 m between exclusion checks.
  for(let i=0;i<3;i++){
    if(gone(s,i))continue;
    const t=target(s,h,i);
    if(t.range<t.radius+(s.skiff?55:445)&&h.east*t.x+h.up*t.y-h.north*t.z>0){
      h.east=h.up=h.north=0;s.collision=1.2;
      break;
    }
  }
  if(s.recovering){
    s.recovering=remaining(s.recovering,dt);
    s.shield=100*(1-s.recovering/recovery);
    return;
  }
  if(!s.active){
    s.shield=Math.min(100,s.shield+dt*7);
    return;
  }
  const drone=target(s,h,s.sentry);
  if(drone.range>hazard(s)||screened(log,drone)){
    s.lock=null;s.attack=Math.max(s.attack,charge+1);
    s.shield=Math.min(100,s.shield+dt*7);
    return;
  }
  s.attack=remaining(s.attack,dt);
  if(!s.lock&&s.attack<=charge)s.lock=point(h);
  if(s.attack>0||!s.lock)return;
  const evaded=distance(s.lock,h)>(s.skiff?32:100);
  s.impact=evaded?-.62:.62;
  if(!evaded)s.shield=Math.max(0,s.shield-(s.skiff?34:26));
  s.lock=null;s.attack=4;
  if(!gone(s,7-s.sentry))s.sentry=7-s.sentry;
  if(!s.shield){
    disarm(s);s.recovering=recovery;
    s.cooldown=0;s.beam=-1;
  }
}

const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const between=(n:unknown,a:number,b:number):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
const fix=(p:unknown)=>record(p)&&Object.keys(p).length===3&&between(p.lat,-90,90)&&between(p.lon,-180,180)&&between(p.altitude,120000,20000300);

export function validSpaceSurvey(value:unknown):value is SpaceSurvey{
  if(!record(value)||Object.keys(value).length!==19)return false;
  const s=value as SpaceSurvey;
  if(!fix(s.origin)||!between(s.heading,-2*Math.PI,2*Math.PI)||!between(s.pitch,-1.05,1.05)||
    typeof s.skiff!=='boolean'||typeof s.active!=='boolean'||!between(s.time,0,1e9)||
    !between(s.shield,0,100)||!between(s.recovering,0,recovery)||!between(s.cooldown,0,cooldown)||
    !between(s.pulse,0,scanDuration)||!between(s.scanner,0,9)||!between(s.attack,0,5.5)||
    ![3,4].includes(s.sentry)||!(s.lock===null||fix(s.lock))||!between(s.impact,-.62,.62)||
    !Number.isInteger(s.beam)||s.beam< -1||s.beam>4||!between(s.collision,0,1.2))return false;
  if(!Array.isArray(s.hits)||s.hits.length!==5||!Array.isArray(s.stock)||s.stock.length!==3)return false;
  for(let i=0;i<5;i++){
    if(!Number.isInteger(s.hits[i])||s.hits[i]<0||s.hits[i]>(i<3?3:2))return false;
    if(i<3&&(!Number.isInteger(s.stock[i])||s.stock[i]<0||s.stock[i]>i+1||(s.stock[i]===0)!==(s.hits[i]===3)))return false;
  }
  return (s.cooldown>0)===(s.beam!==-1)&&s.active===(s.attack>0)&&
    (!s.active||(!complete(s)&&!s.recovering&&!gone(s,s.sentry)))&&
    (!s.lock||(s.active&&s.attack<=charge))&&(!s.recovering||s.beam===-1);
}
