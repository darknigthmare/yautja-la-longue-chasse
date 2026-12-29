import {colours} from './earthColour';
import {heightSources} from './earthHeights';
import {groundDetail} from './planetDEM';
import {scar} from './antarctic';
import { hasOSM } from './osm';
import type { Site } from './geo';

export const modes=['auto','eco','high'] as const;
export type Quality=typeof modes[number];
const key='yautja.spee.visual-v1';
export function readQuality():Quality {
  try {
    const mode=localStorage.getItem(key);
    if(mode==='eco'||mode==='high') return mode;
  } catch { /* Private sessions can still use the in-memory setting. */ }
  return 'auto';
}
export function keepQuality(mode:Quality) {
  try {localStorage.setItem(key,mode);} catch { /* Session only. */ }
}

// Called immediately after the WebGL draw, before the back buffer is lost.
// No save metadata, profile, telemetry or DOM overlays are included.
export async function exportPhoto(canvas:HTMLCanvasElement,site:Site|{lat:number;lon:number},jd:number) {
  const film=document.createElement('canvas');
  film.width=canvas.width;film.height=canvas.height;
  const g=film.getContext('2d');
  if(!g||!film.width||!film.height) throw new Error('Image indisponible');
  g.drawImage(canvas,0,0);
  const notices=[];
  const planetary=!('id' in site);
  if(planetary)notices.push('Terre · NASA Blue Marble · NOAA ETOPO5 / ETOPO 2022 · Natural Earth · GeoNames CC BY 4.0',
    'Source: EC JRC/Google · WSF 3D © DLR · RESOLVE 2017 · CC BY 4.0',
    'Cartes complémentaires · OpenFreeMap · OpenMapTiles · Mapzen Terrain Tiles');
  if(planetary||hasOSM(site)) notices.push('© OpenStreetMap contributors · ODbL 1.0 · openstreetmap.org/copyright');
  const photo=planetary&&colours.status().selected;
  if(photo)notices.push(photo.credit+(photo.scene?' · '+photo.date:' · CC BY 4.0'));
  const survey=planetary?groundDetail(site.lat,site.lon):undefined;
  const scene=survey?.source.startsWith('Copernicus GLO')?survey:undefined;
  if(site.lat< -59&&(planetary||!site.bodyId&&!site.fictional))notices.push(scar.title+' · CC BY 4.0');
  const vaduz=(planetary||!site.bodyId&&!site.fictional)&&site.lat>=47.04&&site.lat<=47.24&&site.lon>=9.42&&site.lon<=9.62;
  if(scene||vaduz){
    const coarse=scene&&scene.resolutionM>50;
    const credit=coarse?heightSources.credit90:heightSources.credit;
    const notice=coarse?heightSources.notice90:heightSources.notice;
    const split=credit.indexOf(' provided ');
    notices.push(credit.slice(0,split),credit.slice(split+1),notice);
  }
  if(notices.length){
    const size=Math.max(11,Math.floor(film.width/105));
    g.fillStyle='rgba(2,8,15,.8)';
    g.fillRect(0,film.height-(size+6)*notices.length,film.width,(size+6)*notices.length);
    g.font=size+'px system-ui';g.fillStyle='white';
    notices.forEach((v,i)=>g.fillText(v,8,film.height-5-(notices.length-1-i)*(size+6),film.width-16));
  }
  const blob=await new Promise<Blob|null>(resolve=>film.toBlob(resolve,'image/png'));
  if(!blob) throw new Error('Capture indisponible');
  const link=document.createElement('a');
  const url=URL.createObjectURL(blob);
  link.href=url;
  const id=planetary?'Terre-'+site.lat.toFixed(5)+'_'+site.lon.toFixed(5):site.id;
  link.download='SPEE-'+id+'-'+Math.round((jd-2440587.5)*86400)+'.png';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
