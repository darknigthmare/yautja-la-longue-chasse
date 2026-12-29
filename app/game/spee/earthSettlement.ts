import {surfaceWater} from './earthWater.ts';
import {civilTime,localities} from './earthPlaces.ts';
import atlas from './data/settlement.json' with {type:'json'};
import {earthPages,sectorAt,worldRelief} from './earthRelief2022.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import {mapBytes} from './mapCache.ts';
import type {DemPosition} from './planetDemWindow.ts';
import type {LatLon} from './planetGeodesy.ts';

export const settlementBytes=atlas.width*atlas.height/2;
export const settlementCredit=atlas.credit;
export async function decodeSettlement(blob:Blob,signal:AbortSignal){
  signal.throwIfAborted();
  const stream=blob.stream().pipeThrough(new DecompressionStream('deflate'),{signal});
  const data=await mapBytes(stream,settlementBytes);
  signal.throwIfAborted();
  if(data.length!==settlementBytes)throw Error('Relevé de population incomplet');
  return data;
}

const fromDisk=async(id:number,signal:AbortSignal)=>
  decodeSettlement(await reliefBytes(atlas.files[id]!,signal),signal);

export function createSettlements(load=fromDisk){
  const archive=earthPages(load,settlementBytes,settlementBytes,id=>!!atlas.files[id]);
  function at(lat:number,lon:number){
    if(!archive.hasData())return;
    const q=sectorAt(lat,lon),data=archive.page(q.id);
    if(!data)return;
    const x=Math.min(atlas.width-1,Math.floor(q.u*2));
    const y=Math.min(atlas.height-1,Math.floor(q.v*2));
    const packed=data[(y*atlas.width+x)>>1],code=(packed>>((x&1)*4))&15;
    return {urban:!!(code&8),rank:code&7};
  }
  return {...archive,at};
}

export const settlements=createSettlements();
export const updateSettlements=(p:DemPosition)=>hasReliefFiles()&&!worldRelief.status().loading&&!surfaceWater.status().loading&&settlements.update(p);

export type Settlement={rank:number;urban:boolean};
const density=['< 0,01','0,01 à 10','10 à 70','70 à 250','250 à 1 000','1 000 à 4 000','4 000 à 10 000','≥ 10 000'];
export function settlementSummary(a:Settlement){
  return (a.urban?'Agglomération · ':'')+density[a.rank]+' hab./km²';
}

/** Relative intensity, capped by the active graphics tier. The grid
 * estimates human presence. It neither places nor identifies individuals.
 * The daily cycle uses local mean solar time in the absence of a zone. */
export function dailyActivity(a:Settlement,lon:number,jd:number,civilMinutes?:number){
  const local=jd+.5+(civilMinutes===undefined?lon/360:civilMinutes/1440),hour=(local-Math.floor(local))*24;
  const weekday=(Math.floor(local)+1)%7,weekend=weekday===0||weekday===6;
  const peak=(h:number,r:number)=>Math.exp(-((hour-h)**2)/(2*r*r));
  const daylight=Math.min(1,peak(13,4.35)+.52*peak(19,2.4));
  const commute=weekend?.5*peak(13,3.8):Math.max(peak(8,1.58),peak(17.5,1.95));
  const r=Math.max(a.rank,a.urban?4:0);
  const crowd=[.01,.04,.16,.29,.49,.70,.9,1][r];
  const traffic=[.18,.21,.25,.38,.54,.73,.92,1][r];
  return {hour,weekend,
    walking:Math.min(1,crowd*(.13+.84*daylight+.24*commute)),
    driving:Math.min(1,traffic*(.24+.52*daylight+.42*commute))};
}
export function activityAt(p:LatLon & {jd:number}){
  const a=settlements.at(p.lat,p.lon);
  if(!a)return;
  const place=localities.at(p.lat,p.lon);
  return dailyActivity(a,p.lon,p.jd,place?.zone?civilTime(p.jd,place.zone)?.offset:undefined);
}
