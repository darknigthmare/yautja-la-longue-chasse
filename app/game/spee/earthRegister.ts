import data from './data/earthRegister.json' with {type:'json'};
import {advanceGeo,inverseGeo} from './planetGeodesy.ts';
import {surfaceWet} from './planetSurface.ts';
import {cityRoof} from './planetObstacles.ts';
import type {PlanetFrame} from './planetFrame.ts';

export const earthSites=data.sites.map(s=>{
  const {lat,lon}=advanceGeo(s,Math.PI,34);
  return {...s,point:{lat,lon},kind:s.id===14?'inscribe':s.id===19?'absence':'observe'};
});
export const earthContracts=data.contracts;
export const earthThreads=data.threads;
export type FieldSite=typeof earthSites[number];
export type EarthRecord={id:number;jd:number;seen:boolean};
export type Register={version:1;reports:EarthRecord[];index:number;argos:boolean;
  trip:null|{id:number;scanned:boolean;seen:boolean;elapsed:number}};
export const EARTH_REGISTER='spee.earth.register.v1';
export const levels=['Rumeur','Incident','Alerte','Traque','Contre-chasse'];
export function newRegister():Register{return {version:1,reports:[],index:0,argos:false,trip:null};}
const isId=(id:number)=>Number.isInteger(id)&&id>=1&&id<=earthSites.length;
export function isRegister(v:unknown):v is Register{
  if(!v||typeof v!=='object')return false;
  const r=v as Register,t=r.trip;
  return r.version===1&&Object.keys(r).length===5&&Array.isArray(r.reports)&&r.reports.length<=earthSites.length
    &&r.reports.every(p=>p&&Object.keys(p).length===3&&isId(p.id)&&Number.isFinite(p.jd)&&p.jd>=2300000&&p.jd<=2600000&&typeof p.seen==='boolean')
    &&new Set(r.reports.map(p=>p.id)).size===r.reports.length&&Number.isInteger(r.index)&&r.index<=100
    &&typeof r.argos==='boolean'&&r.index>=(r.argos?40:0)&&(r.argos||r.index<60)
    &&(t===null||!!t&&Object.keys(t).length===4&&isId(t.id)&&typeof t.seen==='boolean'&&typeof t.scanned==='boolean'
      &&Number.isFinite(t.elapsed)&&t.elapsed>=0&&t.elapsed<1e10&&!r.reports.some(p=>p.id===t.id));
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
  if(!isId(id)||r.reports.some(p=>p.id===id))return false;
  if(r.trip?.id===id)return true;
  if(r.trip?.scanned)return false;
  r.trip={id,scanned:false,seen:false,elapsed:0};
  return true;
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
  r.index=Math.max(r.argos?40:0,Math.min(100,r.index+amount));
  if(r.index>=60)r.argos=true;
}
export function fieldReading(r:Register,player:PlanetFrame){
  const site=activeSite(r),trip=r.trip;
  if(!site||!trip)return null;
  const fix=trip.scanned&&player.ship?player.ship:player.onFoot?site.point:site;
  const inv=inverseGeo(player,fix),a=inv.heading-player.heading;
  const bearing=Math.atan2(Math.sin(a),Math.cos(a));
  const observer=patrol(r);
  const close=player.onFoot&&inv.metres<7.5;
  const visible=player.onFoot&&inverseGeo(observer,player).metres<observer.radius&&!player.cloak;
  const aligned=Math.abs(bearing)<.83||inv.metres<1.6;
  const blocked=close&&(surfaceWet(site.point.lat,site.point.lon)||cityRoof(site.point.lat,site.point.lon)!==null);
  return {site,metres:inv.metres,bearing,visible,observer,close,aligned,blocked,
    ready:!!player.mask&&close&&aligned&&!blocked&&!trip.scanned};
}
export function inspectMark(r:Register,frame:PlanetFrame){
  if(!r.trip||!fieldReading(r,frame)?.ready||!frame.charge)return false;
  r.trip.scanned=true;
  return true;
}
export function advanceRegister(r:Register,frame:PlanetFrame,wasOnFoot:boolean,dt:number){
  const t=r.trip,site=activeSite(r);
  if(!t||!site||!(dt>0&&Number.isFinite(dt)))return '';
  if(wasOnFoot&&!frame.onFoot&&t.scanned&&inverseGeo(site,frame).metres<12000){
    r.reports.push({id:t.id,jd:frame.jd,seen:t.seen});
    if(!t.seen)alter(r,-5);
    r.trip=null;
    return 'Rapport déposé · '+r.reports.length+' / '+earthSites.length;
  }
  if(frame.onFoot&&inverseGeo(site,frame).metres<200){
    t.elapsed+=dt;
    if(!t.seen&&fieldReading(r,frame)?.visible){
      t.seen=true;
      const penalty=site.id===5?16:8;
      alter(r,penalty);
      return 'Image transmise · Indice +'+penalty;
    }
  }
  return '';
}
