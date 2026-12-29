import data from './data/earthRegister.json' with {type:'json'};
import {advanceGeo,inverseGeo} from './planetGeodesy.ts';
import {surfaceWet} from './planetSurface.ts';
import {cityRoof} from './planetObstacles.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {brokenRule,lockReason,missingCondition,nextClue,orderById,qualification,qualifications,
  validDossier,validOrder,type Dossier} from './earthOrders.ts';
import {floodAt,floodFor,shelterReading,WADE} from './earthFlood.ts';

export const earthSites=data.sites.map(s=>{
  const {lat,lon}=advanceGeo(s,Math.PI,34);
  return {...s,point:{lat,lon},kind:s.id===14?'inscribe':s.id===19?'absence':'observe'};
});
export const earthContracts=data.contracts;
export const earthThreads=data.threads;
export type FieldSite=typeof earthSites[number];
export type EarthRecord={id:number;jd:number;seen:boolean};
export type Register={version:1;reports:EarthRecord[];index:number;argos:boolean;dossier?:Dossier;
  trip:null|{id:number;scanned:boolean;seen:boolean;elapsed:number;order?:string;stage?:number;cloaked?:boolean;peakAtStart?:number}};
export const EARTH_REGISTER='spee.earth.register.v1';
export const levels=['Rumeur','Incident','Alerte','Traque','Contre-chasse'];
export function newRegister():Register{return {version:1,reports:[],index:0,argos:false,trip:null};}
const isId=(id:number)=>Number.isInteger(id)&&id>=1&&id<=earthSites.length;
export function isRegister(v:unknown):v is Register{
  if(!v||typeof v!=='object')return false;
  const r=v as Register,t=r.trip;
  return r.version===1&&Object.keys(r).length===(r.dossier?6:5)&&Array.isArray(r.reports)&&r.reports.length<=earthSites.length
    &&r.reports.every(p=>p&&Object.keys(p).length===3&&isId(p.id)&&Number.isFinite(p.jd)&&p.jd>=2300000&&p.jd<=2600000&&typeof p.seen==='boolean')
    &&new Set(r.reports.map(p=>p.id)).size===r.reports.length&&Number.isInteger(r.index)&&r.index<=100
    &&typeof r.argos==='boolean'&&r.index>=(r.argos?40:0)&&(r.argos||r.index<60)
    &&(r.dossier===undefined||validDossier(r.dossier)&&r.dossier.peak>=r.index&&(r.dossier.peak>=60)===r.argos)
    &&(t===null||!!t&&isId(t.id)&&typeof t.seen==='boolean'&&typeof t.scanned==='boolean'
      &&Number.isFinite(t.elapsed)&&t.elapsed>=0&&t.elapsed<1e10&&
      (t.order===undefined?Object.keys(t).length===4&&!r.reports.some(p=>p.id===t.id):Object.keys(t).length===8&&validOrder(r)));
}
export function readRegister():Register{
  try{const item=JSON.parse(localStorage.getItem(EARTH_REGISTER)??'null');if(isRegister(item))return item;}catch{}
  return newRegister();
}
export function keepRegister(r:Register){
  try{if(isRegister(r)){localStorage.setItem(EARTH_REGISTER,JSON.stringify(r));return true;}}catch{}
  return false;
}
export function assignSite(r:Register,id:number){
  if(!isId(id)||r.trip?.order||r.reports.some(p=>p.id===id))return false;
  if(r.trip?.id===id)return true;
  if(r.trip?.scanned)return false;
  r.trip={id,scanned:false,seen:false,elapsed:0};
  return true;
}
function dossier(r:Register){
  return r.dossier??={records:[],peak:Math.max(r.index,r.argos?60:0),faults:0};
}
export function acceptOrder(r:Register,id:string){
  const o=orderById(id);
  if(!o||lockReason(r,o))return false;
  if(r.trip?.order===id)return true;
  r.trip={id:o.site,order:id,stage:0,cloaked:false,scanned:false,seen:false,elapsed:0,peakAtStart:dossier(r).peak};
  return true;
}
export function abandonField(r:Register){
  const t=r.trip;
  if(t?.order&&(t.stage||t.seen||t.cloaked))dossier(r).faults++;
  r.trip=null;
}
export function activeSite(r:Register){return r.trip?earthSites[r.trip.id-1]:undefined;}
// The synthetic patrol is part of the survey exercise. Its clock only runs
// during local gameplay and never advances during a pause or while offline.
export function patrol(r:Register){
  const t=r.trip!,site=earthSites[t.id-1];
  const level=Math.floor(Math.min(4,r.index/20));
  const radius=site.sensitivity==='forte'?9:site.sensitivity==='moyenne'?7:5;
  const phase=t.elapsed*(.29+level*.045)+site.id*.51;
  const north=11+13*Math.cos(phase*.5),east=19*Math.sin(phase);
  return {...advanceGeo(site.point,Math.atan2(east,north),Math.hypot(north,east)),radius:radius+level,phase};
}
function alter(r:Register,amount:number){
  const record=dossier(r);
  r.index=Math.max(r.argos?40:0,Math.min(100,r.index+amount));
  record.peak=Math.max(record.peak,r.index);
  if(r.index>=60)r.argos=true;
}
export function fieldReading(r:Register,player:PlanetFrame){
  const site=activeSite(r),trip=r.trip;
  if(!site||!trip)return null;
  const step=nextClue(r),point=step?.point??site.point;
  const fix=trip.scanned&&player.ship?player.ship:player.onFoot?point:site;
  const inv=inverseGeo(player,fix),a=inv.heading-player.heading;
  const bearing=Math.atan2(Math.sin(a),Math.cos(a));
  const observer=patrol(r);
  const close=player.onFoot&&inv.metres<7.5;
  const flood=player.onFoot&&floodFor(r);
  const visible=player.onFoot&&!player.cloak&&inverseGeo(observer,player).metres<observer.radius&&
    !(flood&&shelterReading(flood,player).inside);
  const aligned=Math.abs(bearing)<.83||inv.metres<1.6;
  const blocked=close&&(surfaceWet(point.lat,point.lon)||cityRoof(point.lat,point.lon)!==null||
    !!flood&&floodAt(flood,player)>=WADE);
  const missing=step?missingCondition(r,step.clue,player):'';
  const ready=!!player.mask&&!!player.charge&&close&&aligned&&!blocked&&!missing&&!trip.scanned;
  const hint=blocked?'Accès obstrué':!aligned?'Viser':missing||'L';
  const objective=step&&player.onFoot?
    (step.stage+1)+'/'+step.o.clues.length+' · '+(close?hint+' · ':'')+step.clue.label:undefined;
  return {site,metres:inv.metres,bearing,visible,observer,close,aligned,blocked,ready,objective};
}
export function inspectMark(r:Register,frame:PlanetFrame){
  const t=r.trip;
  if(!t||!fieldReading(r,frame)?.ready)return false;
  if(t.order){
    t.cloaked ||= frame.cloak;
    t.stage=t.stage!+1;
    t.scanned=t.stage===orderById(t.order)!.clues.length;
  }else t.scanned=true;
  return true;
}
export function advanceRegister(r:Register,frame:PlanetFrame,wasOnFoot:boolean,dt:number){
  const t=r.trip,site=activeSite(r);
  if(!t||!site||!(dt>0&&Number.isFinite(dt)))return '';
  // Closing a pod is not an extraction until the load is actually docked.
  if(wasOnFoot&&!frame.onFoot&&!frame.payload&&t.scanned&&inverseGeo(site,frame).metres<12000){
    if(t.order){
      const o=orderById(t.order)!;
      const fault=brokenRule(o,t,r.index);
      if(fault){
        abandonField(r);
        return 'Contrat refusé · '+fault+' · Honneur −2';
      }
      const before=qualification(r);
      dossier(r).records.push({order:t.order,jd:frame.jd,seen:t.seen,cloaked:!!t.cloaked,peakAtStart:t.peakAtStart!});
      if(o.rule==='cleaner')alter(r,-12);
      else if(!t.seen)alter(r,-5);
      r.trip=null;
      const after=qualification(r);
      return 'Contrat déposé · Honneur +'+(after.honor-before.honor)+
        (after.level>before.level?' · SPEE '+qualifications[after.level]:'');
    }
    r.reports.push({id:t.id,jd:frame.jd,seen:t.seen});
    if(!t.seen)alter(r,-5);
    r.trip=null;
    return 'Rapport déposé · '+r.reports.length+' / '+earthSites.length;
  }
  if(frame.onFoot&&inverseGeo(site,frame).metres<200){
    const cloak=t.order&&!t.cloaked&&frame.cloak;
    if(cloak)t.cloaked=true;
    t.elapsed+=dt;
    if(!t.seen&&fieldReading(r,frame)?.visible){
      t.seen=true;
      const penalty=site.id===5?16:8;
      alter(r,penalty);
      return 'Image transmise · Indice +'+penalty;
    }
    if(cloak&&orderById(t.order)?.rule==='uncloaked')return 'Camouflage utilisé · Épreuve compromise';
  }
  return '';
}
