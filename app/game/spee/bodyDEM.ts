import moon from './data/moonDEM.json' with {type:'json'};
import mars from './data/marsDEM.json' with {type:'json'};
import mercury from './data/mercuryDEM.json' with {type:'json'};
import venus from './data/venusDEM.json' with {type:'json'};
import ceres from './data/ceresDEM.json' with {type:'json'};
import enceladus from './data/enceladusDEM.json' with {type:'json'};
import {BODY} from './solar.ts';

type Origin={lat:number;lon:number};
type Grid={samples:Int16Array;shade:Uint8Array;scale:number};
const {width,height}=moon;
const rad=Math.PI/180,ppd=width/360;
const sources={moon,mars,mercury,venus,ceres,enceladus};
type MappedBody=keyof typeof sources;
const grids=new Map<MappedBody,Grid>();
const cacheLimit=3;
let current:MappedBody|undefined;
export const BODY_DEM_CREDIT=Object.values(sources).map(source=>source.credit).join(' · ');
export const hasBodyDEM=(id:string):id is MappedBody=>Object.hasOwn(sources,id);

// The two SPICE meshes deviate by several percent from a sphere.
// Atlas picking and GLSL must use the same number of ray refinements.
export const demIterations=(id:string)=>id==='ceres'||id==='enceladus'?5:2;

export function bodyDemCacheStats(){
  let bytes=0;
  for(const grid of grids.values())bytes+=grid.samples.byteLength+grid.shade.byteLength;
  return {ids:Array.from(grids.keys()),bytes};
}
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

// North first, east positive from each body’s prime meridian.
// Keep the signed words intact. Two extra rows collapse each polar cap
// to one common height, without changing any of the original cell centres.
function gridFor(id:MappedBody){
  const cached=grids.get(id);
  if(cached){
    // Touch the LRU only on a change of world, never per terrain vertex.
    if(current!==id){
      grids.delete(id);
      grids.set(id,cached);
      current=id;
    }
    return cached;
  }
  const source=sources[id];
  if(source.id!==id||source.width!==width||source.height!==height||
    ('radius' in source&&source.radius!==BODY[id].radius))throw new Error('Repère altimétrique incorrect pour '+id);
  const {scale,littleEndian}=source,bytes=atob(source.int16);
  if(bytes.length!==width*height*2)throw new Error('Taille de la grille altimétrique incorrecte');
  const samples=new Int16Array(width*(height+2));
  for(let i=0;i<width*height;i++){
    const a=bytes.charCodeAt(2*i),b=bytes.charCodeAt(2*i+1);
    samples[width+i]=littleEndian?(b<<8)|a:(a<<8)|b;
  }
  for(const [src,dest] of [[1,0],[height,height+1]]){
    let sum=0;
    for(let i=0;i<width;i++)sum+=samples[src*width+i];
    samples.fill(Math.round(sum/width),dest*width,(dest+1)*width);
  }
  // Common cartographic illumination from the north-west. These are
  // albedo multipliers, separate from the time-dependent solar lighting.
  const shade=new Uint8Array(samples.length);
  const step=BODY[id].radius*rad/ppd;
  for(let y=1;y<=height;y++){
    const east=Math.max(.08,Math.sin((y-.5)*Math.PI/height));
    for(let x=0;x<width;x++){
      const i=y*width+x;
      const dx=samples[x===width-1?i-width+1:i+1]-samples[x?i-1:i+width-1];
      const dz=samples[i+width]-samples[i-width];
      const h=samples[i]*scale;
      const slope=(dx/east+dz)*scale/step;
      // Preserve gradation across steep lunar uplands and crater rims.
      const lighting=.43*slope/(.205+Math.abs(slope));
      shade[i]=Math.round(255*clamp((.42+lighting+h/(id==='moon'?46500:94000))/.72,0,1));
    }
  }
  for(const y of [0,height+1]){
    let sum=0;
    for(let i=0;i<width;i++)sum+=shade[(y?height:1)*width+i];
    shade.fill(Math.round(sum/width),y*width,(y+1)*width);
  }
  const grid={samples,shade,scale};
  if(grids.size>=cacheLimit)grids.delete(grids.keys().next().value!);
  grids.set(id,grid);
  current=id;
  return grid;
}

function row(lat:number){
  const v=clamp((90-lat)*ppd,0,height);
  return v<.5?v*2:v>height-.5?height+1-2*(height-v):v+.5;
}

function interpolate(data:Int16Array|Uint8Array,x:number,y:number,u:number,v:number){
  const i=y*width+x,j=x===width-1?i-width+1:i+1;
  const a=data[i],b=data[i+width];
  return (a+u*(data[j]-a))*(1-v)+(b+u*(data[j+width]-b))*v;
}

function sample(data:Int16Array|Uint8Array,lat:number,lon:number){
  if(!Number.isFinite(lat)||!Number.isFinite(lon))throw new RangeError('Coordonnées planétaires non finies');
  const u=(lon%360*ppd-.5+2*width)%width,v=row(lat);
  const x=Math.floor(u),y=Math.min(height,Math.floor(v));
  return interpolate(data,x,y,u-x,v-y);
}

/** Metres above the mission datum, or above the mean sphere for the two DSKs. */
export function bodyHeight(id:string,lat:number,lon:number){
  if(!hasBodyDEM(id))return 0;
  const grid=gridFor(id);
  return sample(grid.samples,lat,lon)*grid.scale;
}

export function bodyShade(id:string,lat:number,lon:number){
  return hasBodyDEM(id) ? .58+sample(gridFor(id).shade,lat,lon)*(.72/255):1;
}

export function bodyCameraOffset(id:string,lat:number,lon:number,altitude:number){
  if(altitude>=110000)return 0;
  const t=clamp((altitude-25000)/85000,0,1);
  return bodyHeight(id,lat,lon)*(1-t*t*(3-2*t));
}

// RGB stores biased high and low elevation bytes and the shared shade.
// A weighted sum commutes with bilinear filtering. No sRGB conversion.
export function bodyRaster(id:string){
  if(!hasBodyDEM(id))return null;
  const {samples,scale,shade}=gridFor(id);
  const data=new Uint8Array(4*samples.length);
  for(let i=0;i<samples.length;i++){
    const h=samples[i]+32768;
    data[4*i]=h>>>8;data[4*i+1]=h&255;data[4*i+2]=shade[i];data[4*i+3]=255;
  }
  return {data,width,height:height+2,scale};
}

// Project the local tangent plane onto a body-fixed sphere. Unlike a linear
// degrees-per-metre conversion this crosses both poles and the date line.
// The output height is relative to the landing origin and includes curvature.
function localGrid(id:MappedBody,origin:Origin){
  const r=BODY[id].radius,base=bodyHeight(id,origin.lat,origin.lon);
  const c=Math.cos(origin.lat*rad),s=Math.sin(origin.lat*rad);
  const {samples,shade,scale}=gridFor(id);
  let u=0,v=0,i=0,j=0;
  function ground(x:number,z:number){
    const horizontal=r*c+z*s;
    const lat=Math.atan2(r*s-z*c,Math.sqrt(horizontal*horizontal+x*x))/rad;
    const lon=origin.lon+Math.atan2(x,horizontal)/rad;
    u=(lon%360*ppd-.5+2*width)%width;v=row(lat);
    i=Math.floor(u);j=Math.min(height,Math.floor(v));
    u-=i;v-=j;
    if(!x&&!z)return 0;
    const elevation=scale*interpolate(samples,i,j,u,v);
    return (r+elevation)/Math.sqrt(1+(x*x+z*z)/(r*r))-(r+base);
  }
  function patch(x:number,z:number){
    const height=ground(x,z);
    return {height,shade:.58+interpolate(shade,i,j,u,v)*(.72/255)};
  }
  return {ground,patch};
}

export function bodyRelief(id:string,origin:Origin){
  return hasBodyDEM(id)?localGrid(id,origin).ground:null;
}

export function bodyPatch(id:string,origin:Origin){
  return hasBodyDEM(id)?localGrid(id,origin).patch:()=>({height:0,shade:1});
}

/** Sub-grid rolling dust, anchored on the 3-D radial vector. No random seed
 * or sector index changes the field when the local origin moves. */
export function bodyFineRelief(id:string,origin:Origin){
  if(!hasBodyDEM(id))return null;
  const r=BODY[id].radius,c=Math.cos(origin.lat*rad),s=Math.sin(origin.lat*rad);
  const a=Math.cos(origin.lon*rad),b=Math.sin(origin.lon*rad);
  const roughness=id==='moon'?1:.71;
  return (x:number,z:number)=>{
    const k=1/Math.sqrt(1+(x*x+z*z)/(r*r)),h=r*c+z*s;
    const i=(a*h-b*x)*k,j=(b*h+a*x)*k,l=(r*s-z*c)*k;
    return roughness*(1.9*Math.sin(i*.012+j*.007)*Math.cos(l*.011-j*.017)
      +.58*Math.sin(j*.065+l*.052)*Math.cos(i*.049-l*.018)
      +.18*Math.cos(l*.143-i*.136)*Math.sin(j*.207+i*.038));
  };
}
