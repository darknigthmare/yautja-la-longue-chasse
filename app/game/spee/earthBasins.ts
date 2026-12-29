import index from './data/basinDirectory.json' with {type:'json'};
import lows from './data/etopoBasins.json' with {type:'json'};
import {integers} from './spatialDirectory.ts';

// Sparse 60″ posts under dry land. Available even in portable saves before
// the full ETOPO 2022 page arrives. Neither a depth map nor a water mask.
const width=21600,height=10800;
const mask=atob(index.mask);
function decode(band:number){
  const [offset,initial,end,count]=index.rows[band];
  const text=atob(lows.data.slice(Math.floor(offset/3)*4,Math.ceil(end/3)*4));
  const reader=integers(text,offset%3);
  const x=new Uint16Array(count),metres=new Int16Array(count);
  const rows=new Uint32Array(63),first=band*60-1;
  let at=initial;
  for(let i=0;i<count;i++){
    at+=reader.integer();metres[i]=-reader.integer();
    const row=Math.floor(at/width)-first;
    x[i]=at%width;rows[row+1]++;
  }
  if(reader.offset()!==end-offset+offset%3)throw Error('Grille de dépressions incomplète');
  for(let y=1;y<rows.length;y++)rows[y]+=rows[y-1];
  function post(i:number,j:number,fallback:number){
    const col=(i+width)%width,row=j-first;
    let a=rows[row],b=rows[row+1];
    while(a<b){
      const mid=(a+b)>>>1;
      if(x[mid]<col)a=mid+1;else b=mid;
    }
    return a<rows[row+1]&&x[a]===col?metres[a]:fallback;
  }
  if(bands.size>=6)bands.delete(bands.keys().next().value!);
  bands.set(band,post);
  return post;
}
type Sampler=(i:number,j:number,fallback:number)=>number;
const bands=new Map<number,Sampler>();
export const clearBasins=()=>bands.clear();
export const basinBands=()=>bands.size;

/** The caller supplies normalized longitude and an already evaluated fallback. */
export function basinHeight(lat:number,lon:number,fallback:number){
  const u=(lon+180)*60,v=(90-lat)*60;
  const band=Math.floor(v/60),key=band*360+Math.floor(u/60);
  if(v<.5||v>height-.5||!(mask.charCodeAt(key>>3)&(1<<(key&7))))return fallback;
  const post=bands.get(band)??decode(band);
  const i=Math.floor(u-.5),j=Math.floor(v-.5),dx=u-.5-i,dy=v-.5-j;
  const a=post(i,j,fallback),b=post(i+1,j,fallback),c=post(i,j+1,fallback),d=post(i+1,j+1,fallback);
  return (a+dx*(b-a))*(1-dy)+(c+dx*(d-c))*dy;
}
