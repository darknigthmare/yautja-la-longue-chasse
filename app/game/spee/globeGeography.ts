import {waterOverlay} from './waterOverlay.ts';
import {worldOutlines} from './planetShore.ts';
import {waterPolygons} from './planetWater.ts';
import {visitRiverSegments} from './planetRivers.ts';
import {planetRows,RELIEF_STEP_DEG} from './planetRelief.ts';

// A moving subset of the original NOAA posts, including signed bathymetry.
// RG = height + 12 km in two bytes, BA = east and north facing gradients.
// No resampling until rendering. Longitude wraps, latitude clamps.
export const topographySize=257;
export function globeTopography(bytes:Uint8Array,lat:number,lon:number){
  const stride=Math.round(360/RELIEF_STEP_DEG),half=topographySize>>1;
  const x0=Math.round((lon+180)/RELIEF_STEP_DEG),y0=Math.round((90-lat)/RELIEF_STEP_DEG);
  const height=stride/2,grid=planetRows(y0-half-1,y0+half+1);
  const dy=111132*RELIEF_STEP_DEG;
  for(let j=0,k=0;j<topographySize;j++){
    const y=Math.min(height,Math.max(0,y0+j-half));
    const dx=dy*Math.max(.015,Math.sin(y*Math.PI/height));
    for(let i=0;i<topographySize;i++){
      const x=(x0+i-half+stride)%stride,id=y*stride+x;
      const h=grid[id]+12000;
      const east=grid[x?id-1:id+stride-1]-grid[x===stride-1?id-stride+1:id+1];
      const north=grid[y===height?id:id+stride]-grid[y?id-stride:id];
      bytes[k++]=h>>8;
      bytes[k++]=h&255;
      bytes[k++]=Math.max(0,Math.min(255,Math.round(128+east*127/dx)));
      bytes[k++]=Math.max(0,Math.min(255,Math.round(128+north*127/dy)));
    }
  }
  return {lon:x0*RELIEF_STEP_DEG-180,lat:90-y0*RELIEF_STEP_DEG,span:topographySize*RELIEF_STEP_DEG};
}

// Natural Earth land and inland water use delta-encoded CRS84 rings. Skip
// points lying on the same side of the window as both neighbours, preserving
// every segment which can cross it, holes and polygons surrounding the view.
function ringPath(ctx:CanvasRenderingContext2D,ring:ArrayLike<number>,west:number,north:number,span:number){
  let x=ring[0]-west,y=north-ring[1];
  const k=ctx.canvas.width/span;
  const out=(x:number,y:number)=>(x<0?1:x>span?2:0)|(y<0?4:y>span?8:0);
  ctx.moveTo(x*k,y*k);
  let prev=out(x,y);
  for(let i=2;i<ring.length;i+=2){
    x+=ring[i];y-=ring[i+1];
    const current=out(x,y);
    if(!(prev&current)||i+2>=ring.length||!(prev&current&out(x+ring[i+2],y-ring[i+3]))){
      ctx.lineTo(x*k,y*k);
      prev=current;
    }else prev&=current;
  }
  ctx.closePath();
}

export function paintGeography(ctx:CanvasRenderingContext2D,lon:number,lat:number,span:number){
  const size=ctx.canvas.width,north=lat+span/2,south=lat-span/2,west=lon-span/2;
  ctx.fillStyle='black';ctx.fillRect(0,0,size,size);
  ctx.fillStyle='white';
  const unit=1e6;
  for(const copy of [west,west-360,west+360]){
    if(copy>180||copy+span< -180)continue;
    for(const {bbox,rings} of worldOutlines()){
      if(bbox[0]>(copy+span)*unit||bbox[1]>north*unit||bbox[2]<copy*unit||bbox[3]<south*unit)continue;
      ctx.beginPath();
      for(const ring of rings)ringPath(ctx,ring,copy*unit,north*unit,span*unit);
      ctx.fill('evenodd');
    }
  }
  const observed=waterOverlay(ctx,west,north,span);
  ctx.fillStyle='#002dff';
  for(const {bbox,rings} of waterPolygons()){
    if(bbox[1]>north||bbox[3]<south)continue;
    const start=west-360*Math.round((lon-(bbox[0]+bbox[2])*.5)/360);
    if(bbox[0]>start+span||bbox[2]<start)continue;
    ctx.beginPath();
    for(const ring of rings)ringPath(ctx,ring,start*unit,north*unit,span*unit);
    ctx.fill('evenodd');
  }
  if(span>16)return;
  ctx.lineCap='round';ctx.strokeStyle='#005eff';
  const k=size/span;
  visitRiverSegments(west,south,west+span,north,(x,y,dx,dy,width)=>{
    const x0=(x-west)*k,y0=(north-y)*k;
    const cos=Math.max(.02,Math.cos(y*Math.PI/180));
    const stretch=Math.hypot(dx,dy)/Math.max(1e-10,Math.hypot(dx*cos,dy));
    const stroke=width*k/(111132*cos*stretch);
    if(stroke<.17)return;
    ctx.lineWidth=Math.max(.7,stroke);
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0+dx*k,y0-dy*k);ctx.stroke();
  });
  observed?.();
}
