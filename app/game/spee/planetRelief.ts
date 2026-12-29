import index from './data/elevationDirectory.json' with {type:'json'};
import {integers} from './spatialDirectory.ts';
import data from './data/planetRelief.json' with { type: 'json' };

const {width,height,samplesPerDegree}=data;
export const RELIEF_STEP_DEG=1/samplesPerDegree;
export const RELIEF_SOURCE=data.source;
export const RELIEF_CREDIT=data.credit+'\n\n'+data.licenseText;
let samples:Int16Array|undefined;

const {stride,rows}=index;
const ready=new Uint8Array(rows.length);
let filled=0;

/** Geographic checkpoints contain the previous quantised row and the
 * exact first bit. One request decodes four degrees of latitude. The
 * shared grid is allocated once, even when the atlas is opened later. */
function section(group:number){
  const first=group*stride,end=Math.min(height,first+stride);
  const [bit,encoded]=rows[group] as [number,string];
  const next=rows[group+1]?.[0] as number|undefined;
  const start=Math.floor(bit/24),skip=bit%24;
  const packed=atob(data.gamma.slice(start*4,next===undefined?undefined:Math.ceil(next/24)*4));
  const output=samples??=new Int16Array(width*height);
  const history=integers(atob(encoded)),above=new Int16Array(width);
  let prev=0;
  for(let i=0;i<width;i++)above[i]=prev+=history.delta();
  let word=0,bits=0,offset=0,i=first*width;
  if(skip){
    word=(packed.charCodeAt(0)<<16)|(packed.charCodeAt(1)<<8)|packed.charCodeAt(2);
    bits=24-skip;offset=3;
  }
  for(let y=first;y<end;y++) {
    let delta=0;
    for(let x=0;x<width;x++) {
      // Read one Elias gamma code (at most 23 bits) with a 24-bit lookahead.
      // The final lookahead can include zeroes beyond the last byte.
      while(bits<24) {
        word=(word<<8)|packed.charCodeAt(offset++);
        bits+=8;
      }
      const prefix=Math.clz32(word<<(32-bits));
      if(prefix>11)throw new Error('Données ETOPO5 invalides');
      bits-=2*prefix+1;
      const code=(word>>>bits)&((2<<prefix)-1);
      delta+=(code&1?1:-1)*(code>>>1);
      const q=above[x]+=delta;
      output[i++]=q>100?(q-90)*10:q< -100?(q+90)*10:q;
    }
  }
  const position=start*24+offset*8-bits,padding=8*(packed.length-offset)+bits;
  if(next!==undefined?position!==next:padding<0||padding>7)throw new Error('Taille de la grille ETOPO5 invalide');
  ready[group]=1;filled++;
  return output;
}
export const reliefSections=()=>({read:filled,total:ready.length});

/** Only rows in the inclusive interval may be read. Coordinates and
 * the linear indexing convention are the same as the whole grid. */
export function planetRows(north:number,south:number){
  const first=Math.max(0,Math.floor(north/stride)),last=Math.min(rows.length-1,Math.floor(south/stride));
  if(filled<ready.length)for(let k=first;k<=last;k++)if(!ready[k])section(k);
  return samples!;
}

/** Shared read-only grid in metres. Rows go from 90° N to 90° S, columns
 * start at 180° W. No duplicated antimeridian column. See relief-planete.md.
 */
export function planetGrid():Int16Array {
  if(filled<ready.length)for(let k=0;k<ready.length;k++)if(!ready[k])section(k);
  return samples!;
}

/** Signed sea-level metres on the global 5′ grid, including ocean depths.
 * The longitude wraps and latitude saturates at the poles. */
export function planetHeight(lat:number,lon:number):number {
  if(!Number.isFinite(lat)||!Number.isFinite(lon))throw new RangeError('Coordonnées terrestres non finies');
  let u=(lon%360-data.west)*samplesPerDegree;
  if(u<0)u+=width;
  if(u>=width)u-=width;
  const v=Math.max(0,Math.min(height-1,(data.north-lat)*samplesPerDegree));
  const x=Math.floor(u),y=Math.floor(v),next=x+1===width?0:x+1;
  const top=y*width,bottom=y===height-1?top:top+width;
  if(filled<ready.length){
    const group=Math.floor(y/stride);
    if(!ready[group])section(group);
    if(y+1===stride*(group+1)&&y+1<height&&!ready[group+1])section(group+1);
  }
  const grid=samples!,dx=u-x,dy=v-y;
  const a=grid[top+x],b=grid[top+next],c=grid[bottom+x],d=grid[bottom+next];
  return (a+dx*(b-a))*(1-dy)+(c+dx*(d-c))*dy;
}
