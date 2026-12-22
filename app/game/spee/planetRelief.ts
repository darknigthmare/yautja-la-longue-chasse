import data from './data/planetRelief.json' with { type: 'json' };

const {width,height,samplesPerDegree}=data;
export const RELIEF_STEP_DEG=1/samplesPerDegree;
export const RELIEF_SOURCE=data.source;
export const RELIEF_CREDIT=data.credit+'\n\n'+data.licenseText;
let samples:Int16Array|undefined;

/** Shared read-only grid in metres. Rows go from 90° N to 90° S, columns
 * start at 180° W. No duplicated antimeridian column. See relief-planete.md.
 */
export function planetGrid():Int16Array {
  if(samples)return samples;
  const packed=atob(data.gamma);
  const output=new Int16Array(width*height);
  const above=new Int16Array(width);
  let word=0,bits=0,offset=0,i=0;
  for(let y=0;y<height;y++) {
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
      // Integrate the change between rows, then undo the altitude rounding scale.
      delta+=(code&1?1:-1)*(code>>>1);
      const q=above[x]+=delta;
      output[i++]=q>100?(q-90)*10:q< -100?(q+90)*10:q;
    }
  }
  const padding=8*(packed.length-offset)+bits;
  if(padding<0||padding>7)throw new Error('Taille de la grille ETOPO5 invalide');
  samples=output;
  return output;
}

/** Signed sea-level metres on the global 5′ grid, including ocean depths.
 * The longitude wraps and latitude saturates at the poles. */
export function planetHeight(lat:number,lon:number):number {
  if(!Number.isFinite(lat)||!Number.isFinite(lon))throw new RangeError('Coordonnées terrestres non finies');
  const grid=samples??planetGrid();
  let u=(lon%360-data.west)*samplesPerDegree;
  if(u<0)u+=width;
  if(u>=width)u-=width;
  const v=Math.max(0,Math.min(height-1,(data.north-lat)*samplesPerDegree));
  const x=Math.floor(u),y=Math.floor(v),next=x+1===width?0:x+1;
  const top=y*width,bottom=y===height-1?top:top+width;
  const dx=u-x,dy=v-y;
  const a=grid[top+x],b=grid[top+next],c=grid[bottom+x],d=grid[bottom+next];
  return (a+dx*(b-a))*(1-dy)+(c+dx*(d-c))*dy;
}
