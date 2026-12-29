import {mammals,type RegionalKind} from './regionalSpecies.ts';
import {animalName,type EcologySight} from './planetEcology.ts';
import {surfaceBiome,surfacePoint} from './planetSurface.ts';
import {placeName} from './planetNames.ts';
import type {PlanetFlight} from './planetFlight.ts';

export const JOURNAL_KEY='spee.earth.field-journal.v1';
export const capacities={entries:24,photo:75000,total:1100000};
export const biomeLabels={ice:'Glaces',forest:'Forêt',desert:'Désert',mountain:'Montagne',grass:'Prairie',wetland:'Zone humide',ocean:'Océan'};
const kinds=['animal','track','survey','position','photo'] as const;
export type FieldRecord={
  kind:typeof kinds[number];label:string;lat:number;lon:number;altitude:number;jd:number;
  heading:number;thermal:boolean;individual?:string;photo?:string;species?:RegionalKind;
};
const range=(n:number,a:number,b:number)=>Number.isFinite(n)&&n>=a&&n<=b;

function safe(entry:FieldRecord){
  if(!entry||!kinds.includes(entry.kind)||typeof entry.label!=='string'||entry.label.length>100||
    !range(entry.lat,-90,90)||!range(entry.lon,-180,180)||!range(entry.altitude,-11000,20100000)||
    !range(entry.jd,2300000,2600000)||!Number.isFinite(entry.heading)||typeof entry.thermal!=='boolean')return false;
  if(entry.individual!==undefined&&(typeof entry.individual!=='string'||!/^[0-9-]{1,64}$/.test(entry.individual)))return false;
  if(entry.species!==undefined&&(typeof entry.species!=='string'||!Object.hasOwn(mammals,entry.species)||
    !entry.individual||(entry.kind!=='animal'&&entry.kind!=='track')))return false;
  if(entry.photo!==undefined&&(typeof entry.photo!=='string'||entry.photo.length>capacities.photo||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(entry.photo)))return false;
  return true;
}
/** The same tile slot may have been inhabited by another animal before
 * the regional atlas arrived. Historical entries only match each other. */
export function individualKey(r:FieldRecord){
  return r.individual?(r.species??'')+'/'+r.individual:undefined;
}

export function archiveEntries(entries:FieldRecord[]){
  let budget=capacities.total;
  return entries.filter(safe).slice(0,capacities.entries).map(entry=>{
    const {label,lat,lon,altitude,jd,heading,kind,individual,thermal,photo}=entry;
    const copy:FieldRecord={kind,label,lat,lon,altitude,jd,heading,thermal};
    if(individual)copy.individual=individual;
    if(entry.species)copy.species=entry.species;
    if(photo&&photo.length<=budget){copy.photo=photo;budget-=photo.length;}
    return copy;
  });
}
export function restoreJournal():FieldRecord[]{
  try {
    const raw=localStorage.getItem(JOURNAL_KEY);
    if(!raw||raw.length>capacities.total+50000)return [];
    const items=JSON.parse(raw);
    return Array.isArray(items)&&items.length<=capacities.entries?archiveEntries(items):[];
  }catch{return [];}
}
export function persistJournal(items:FieldRecord[]){
  try{localStorage.setItem(JOURNAL_KEY,JSON.stringify(archiveEntries(items)));return true;}
  catch{return false;}
}
export function fieldRecord(s:PlanetFlight,mode:'scan'|'survey'|'photo',sight:EcologySight|null):FieldRecord{
  const {jd,heading,thermal}=s;
  const target=mode==='scan'?sight:null;
  const {lat,lon,altitude}=target?.target??s;
  const sample=surfacePoint(lat,lon);
  const habitat=sample.wet?(sample.name??'Océan'):placeName(lat,lon)??biomeLabels[surfaceBiome(lat,lon,sample.height,false)];
  const kind=mode==='scan'?target?.kind??'position':mode;
  const label=target?(target.kind==='animal'?'Observation':'Empreinte')+' · '+animalName(target.target):
    (mode==='photo'?'Photo':mode==='survey'?'Relevé':'Repère')+' · '+habitat;
  return {lat,lon,altitude,jd,heading,thermal,kind,label:label.slice(0,100),individual:target?.target.id,
    ...(target?.target.kind?{species:target.target.kind}:{})};
}

/** Capture immediately after the WebGL draw, before buffer invalidation.
 * Only the in-game frame is used. A missing thumbnail never loses a fix. */
export function framePrint(source:HTMLCanvasElement) {
  try{
    if(!source.width||!source.height)return;
    const page=document.createElement('canvas'),ctx=page.getContext('2d');
    if(!ctx)return;
    const scale=Math.min(1,384/source.width,260/source.height);
    page.width=Math.max(1,Math.round(source.width*scale));
    page.height=Math.max(1,Math.round(source.height*scale));
    ctx.drawImage(source,0,0,page.width,page.height);
    const names=['© OpenStreetMap contributors · ODbL · openstreetmap.org/copyright',
      'NASA · NOAA · Natural Earth · OpenFreeMap · OpenMapTiles · Mapzen · RESOLVE 2017 CC BY 4.0'];
    ctx.fillStyle='rgba(2,8,15,.8)';
    ctx.fillRect(0,page.height-23,page.width,23);
    ctx.font='9px system-ui';ctx.fillStyle='white';
    names.forEach((v,i)=>ctx.fillText(v,4,page.height-13+10*i,page.width-8));
    const photo=page.toDataURL('image/jpeg',.78);
    if(photo.length<=capacities.photo&&photo.startsWith('data:image/jpeg;base64,'))return photo;
  }catch{/* Coordinates remain useful when canvas readback is unavailable. */}
}
