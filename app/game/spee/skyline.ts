import grid from './data/fabric.json' with {type:'json'};
import {fabric,type BlockSample} from './earthFabric.ts';
import {surfaceWater} from './earthWater.ts';
import {WGS84,wrapLongitude} from './geo.ts';
import {groundDetail} from './planetDEM.ts';
import {planetHeight} from './planetRelief.ts';
import {marineMargin} from './planetShore.ts';
import type {LatLon} from './planetGeodesy.ts';

const {north,west,step,width,height}=grid;
const rad=Math.PI/180;
const rows=32;
const lastX=Math.min(width,Math.ceil((180-west)/step-.5));
const startX=Math.max(0,Math.ceil((-180-west)/step-.5));
export const limits={
  eco:{radius:7600,high:13000,tiles:56,count:24000,ms:.86,steps:104},
  auto:{radius:12200,high:19000,tiles:124,count:58000,ms:1.38,steps:176},
  high:{radius:17600,high:26000,tiles:230,count:116000,ms:1.95,steps:245},
};
export type SkylineTier=keyof typeof limits;
export type Band={id:string;x:number;y:number;nx:number;ny:number;lat:number;lon:number;
  across:number;down:number;distance:number;stride:number};

/** Native post intervals. Make tiles wider in longitude at high latitudes,
 * never re-project the satellite raster into an equally-spaced flat map.
 * A truncated final interval and a wrap handle the date line exactly once. */
export function skylineWindow(p:LatLon,range:number){
  const wanted:Band[]=[];
  if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>85||
    !(range>=0)||range>24000)return wanted;
  const py=(north-p.lat)/step;
  const px=(wrapLongitude(p.lon)-west)/step;
  const nearRow=Math.floor(py/rows),radius=Math.ceil(range/(110000*step*rows))+1;
  for(let j=Math.max(0,nearRow-radius);j<=nearRow+radius&&j*rows<height;j++){
    const y=j*rows,ny=Math.min(rows,height-y),lat=north-(y+ny*.5)*step;
    const c=Math.cos(lat*rad),r=1-WGS84.e2*(1-c*c);
    const across=step*rad*WGS84.a*c/Math.sqrt(r),down=step*rad*WGS84.a*(1-WGS84.e2)/r**1.5;
    const span=rows*2**Math.round(-Math.log2(c));
    const cols=Math.ceil(lastX/span);
    const count=Math.ceil(range/(span*across))+2;
    const centre=Math.floor(px/span);
    const dz=Math.max(0,Math.abs((lat-p.lat)/step)-ny/2)*down;
    for(let i=centre-count;i<=centre+count;i++){
      const column=(i+cols)%cols,x=Math.max(startX,column*span),nx=Math.min(lastX,(column+1)*span)-x;
      const lon=west+(x+nx*.5)*step;
      const dx=Math.max(0,Math.abs(wrapLongitude(lon-p.lon)/step)-nx/2)*across;
      const distance=Math.hypot(dx,dz);
      if(distance>range)continue;
      wanted.push({x,y,nx,ny,id:j+'/'+column,lat,lon,across,down,distance,
        stride:distance<5300?1:distance<10500?2:4});
    }
  }
  return wanted.sort((a,b)=>a.distance-b.distance||a.y-b.y||a.x-b.x);
}
export function residentStride(before:number,distance:number,desired:number){
  // Hysteresis spans one kilometre. Keep the current band on either side
  // of a threshold during a tight turn or a backward pass.
  if(before===1&&distance<6000||before===2&&distance>4750&&distance<11200||
      before===4&&distance>9800)return before;
  return desired;
}

// One count upper bound, shared by scheduling and geometry. Reserve an
// outer belt first, then a medium belt, then native detail nearest the eye.
// Even if every post is occupied and every facade splits in two, a stable
// frame cannot alternate evictions and new loads of the same tile.
const deltaX=(band:Band,stride:number)=>Math.max(1,Math.round(60/band.across))*stride;
export const maximumLots=(b:Band,s=b.stride)=>Math.ceil(b.ny/s)*Math.ceil(b.nx/deltaX(b,s))*(s===1?2:1);
export function skylinePlan(p:LatLon,mode:SkylineTier,lead:number,previous?:(id:string)=>number|undefined){
  const limit=limits[mode];
  const bands=skylineWindow(p,limit.radius+Math.min(3600,Math.max(0,lead))+480).slice(0,limit.tiles);
  const desired=bands.map(b=>residentStride(previous?.(b.id)??0,b.distance,b.stride));
  let used=0;
  for(const band of bands){band.stride=4;used+=maximumLots(band);}
  for(let i=bands.length-1;i>=0&&used>limit.count;i--){
    const b=bands[i];used-=maximumLots(b);b.stride=8;used+=maximumLots(b);
  }
  function refine(level:number,target:number){
    for(let i=0;i<bands.length;i++){
      const b=bands[i];
      if(desired[i]>level||b.stride<=level)continue;
      const next=used+maximumLots(b,level)-maximumLots(b);
      if(next<=target){b.stride=level;used=next;}
    }
  }
  refine(2,.52*limit.count);
  refine(1,limit.count);
  refine(2,limit.count);
  return bands;
}

function noise(x:number,y:number,n:number){
  let b=Math.imul(x,536870909)^Math.imul(y,75896789)^Math.imul(n,23458991);
  b=Math.imul(b^b>>>16,0x21f0aaad);b=Math.imul(b^b>>>15,0x735a2d97);
  return ((b^b>>>15)>>>0)/4294967296;
}

function heightAt(lat:number,lon:number){
  // A crest may rise above terrain LOD. Skirts disappear into the ground
  // below it. A distant volume has neither collision nor a landing pad.
  if((surfaceWater.sample(lat,lon)?.shore??1)<2||marineMargin(lat,lon)<0)return;
  const tile=groundDetail(lat,lon);
  const base=tile?.weight===1?tile.height:planetHeight(lat,lon);
  const h=tile?base+tile.weight*(tile.height-base):base;
  if(h< -500||h>5100)return;
  return h;
}

export type DistantLot={lat:number;lon:number;base:number;width:number;depth:number;height:number;angle:number;paint:number};
export type SkylineSource={
  sample:(lat:number,lon:number)=>BlockSample|undefined;
  height:(lat:number,lon:number)=>number|undefined;
};
const observed:SkylineSource={sample:fabric.at,height:heightAt};
const angle=(i:number,j:number)=>Math.PI*(noise(i>>3,j>>3,21)-.5)*.8;

/** Yield after at most 12 samples, including over an ocean. A far post is a
 * proxy of an occupied fraction, never a recovered facade. Its dimensions
 * stay inside the local WGS84 block. Keep tall ensembles in coarse bands. */
export function* distantLots(band:Band,add:(p:DistantLot)=>void,source:SkylineSource=observed){
  const {x,y,nx,ny,stride,across,down}=band;
  let left=12;
  for(let j=y;j<y+ny;j+=stride){
    const sy=Math.min(stride,y+ny-j);
    // Keep an east-west width of at least one plausible facade near
    // the poles without scaling any height with latitude.
    const delta=deltaX(band,stride);
    for(let i=x;i<x+nx;i+=delta){
      const sx=Math.min(delta,x+nx-i);
      let best:BlockSample|undefined,area=0,volume=0,max=-1,ox=i,oy=j;
      for(let v=j;v<j+sy;v++)for(let u=i;u<i+sx;u++){
        if(--left===0){left=12;yield;}
        const post=source.sample(north-(v+.5)*step,west+(u+.5)*step);
        if(!post)continue;
        area+=post.fraction;
        volume+=post.height*post.fraction;
        const rank=post.height*Math.sqrt(post.fraction);
        const centre=u===i+(sx>>1)&&v===j+(sy>>1);
        if(rank>max||rank===max&&centre){best=post;max=rank;ox=u;oy=v;}
      }
      if(!best||!area)continue;
      const fraction=area/(sx*sy),tall=best.height>=25;
      const minimum=stride===1?3:stride===2?5:7;
      if(!tall&&fraction<minimum&&noise(i,j,7)*minimum>=fraction)continue;
      const postHeight=best.height||volume/area||5.2;
      const h=tall?postHeight:Math.max(3,volume/area||postHeight)*(.86+.28*noise(i,j,1));
      const size=Math.sqrt(Math.min(.74,Math.max(minimum,fraction)*.01));
      const a=angle(i,j),paint=noise(i,j,9);
      const ratio=.76+.54*noise(i,j,11),dx=Math.min(145,across*sx),dz=Math.min(145,down*sy);
      const w=Math.min(dx*.9,Math.max(6,dx*size*ratio)),d=Math.min(dz*.9,Math.max(6,dz*size/ratio));
      const lat=north-(oy+.5+(noise(i,j,3)-.5)*.42)*step;
      const lon=west+(ox+.5+(noise(i,j,4)-.5)*.42)*step;
      const ground=source.height(lat,lon);
      if(ground===undefined)continue;
      if(!tall&&fraction>22&&stride===1&&w>23){
        // Two differently sized wings, the area-weighted average roof
        // height is unchanged. The gap between them reads as a side street.
        const v=.09+.26*noise(i,j,6),mixed=(1+v)*.46;
        for(const sign of [-1,1]){
          const offset=sign*w*.26;
          add({lat:lat-offset*Math.sin(a)*step/down,lon:wrapLongitude(lon+offset*Math.cos(a)*step/across),
            width:w*.46,depth:d,height:h*(sign<0?1+v:(.92-mixed)/.46),base:ground,
            angle:a,paint:(paint+(sign>0?.16:0))%1});
        }
      }else add({lat,lon,width:w,depth:d,height:h,base:ground,angle:a,paint});
    }
  }
}
