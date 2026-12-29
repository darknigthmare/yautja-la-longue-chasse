import atlas from './data/couleurs.json' with {type:'json'};
import {Matrix3,Texture,Vector4} from 'three';
import {WGS84,wrapLongitude} from './geo.ts';
import {hasReliefFiles,reliefBytes} from './localMedia.ts';

const rad=Math.PI/180;
const scale=atlas.scale;
export const earthColourCredits={median:atlas.credit,scene:atlas.scenes,reference:atlas.reference,license:atlas.license,terms:atlas.conditions};
const regions=atlas.files.map(file=>{
  const [l,t,r,b]=file.bounds;
  const latitude=90-(b+t)/(2*scale),longitude=(l+r)/(2*scale)-180;
  const w=r-l,h=b-t,product=file.observation;
  return {file,w,h,latitude,longitude,extent:Math.cos(latitude*rad),summary:{
    id:file.targets[0],source:'Sentinel-2 · '+(product?.date??'2021'),
    date:product?.date,scene:product?.id,href:product?.href??atlas.reference,
    credit:product?atlas.scenes:atlas.credit,width:w,height:h,
  }};
});
type Region=typeof regions[number];
type Plate={place:Region;image:ImageBitmap};
type Read=(p:Region,signal:AbortSignal,max:number)=>Promise<ImageBitmap>;
type Pending={place:Region;abort:AbortController};
const smooth=(t:number)=>t<0?0:t>1?1:t*t*(3-2*t);
const hold=12000;

// EPSG:4326, bounds at the *corners* of the outer pixels, row zero north.
// Leave data in that grid. The browser never repaints thousands of XYZ
// cells when a single satellite observation covers the local area.
export function colourPoint(place:Region,lat:number,lon:number){
  return {x:.5+wrapLongitude(lon-place.longitude)*scale/place.w,
    y:.5+(place.latitude-lat)*scale/place.h};
}
function distance(place:Region,lat:number,lon:number){
  const u=Math.abs(wrapLongitude(lon-place.longitude))*scale-place.w*.5;
  const v=Math.abs(lat-place.latitude)*scale-place.h*.5;
  return Math.max(u*place.extent,v)*111132/scale;
}
export function localColour(lat:number,lon:number,radius=0,previous?:Region){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)return;
  let best:Region|undefined,near=radius;
  for(const p of regions){
    if(Math.abs(p.latitude-lat)>.07+radius/110000)continue;
    const d=distance(p,lat,lon);
    // Keep an observation across minor changes of course in the overlap.
    const rank=p===previous&&d< -380?d-510:d;
    if(rank<near){best=p;near=rank;}
  }
  return best;
}

async function unpack(p:Region,signal:AbortSignal,max:number){
  const bytes=await reliefBytes(p.file,signal);
  const factor=Math.min(1,max/Math.max(p.w,p.h));
  const options:ImageBitmapOptions={premultiplyAlpha:'premultiply',colorSpaceConversion:'none'};
  if(factor<1){
    options.resizeWidth=Math.round(p.w*factor);options.resizeHeight=Math.round(p.h*factor);
    options.resizeQuality='high';
  }
  signal.throwIfAborted();
  const bitmap=await createImageBitmap(bytes,options);
  if(bitmap.width!==(options.resizeWidth??p.w)||bitmap.height!==(options.resizeHeight??p.h)){
    bitmap.close();throw Error('Image de surface incorrecte');
  }
  return bitmap;
}

/** One active texture and at most one incoming bitmap. A completed
 * image only enters the renderer during update, including on file://. */
export function createColourStream(read:Read=unpack,now=()=>performance.now()){
  const uniforms={
    colourMap:{value:null as Texture|null},colourFrame:{value:new Vector4()},
    colourAnchor:{value:new Vector4()},colourCurve:{value:new Vector4()},colourBehind:{value:false},
  };
  let request:Pending|undefined,ready:Plate|undefined,live:Plate|undefined;
  let target:Region|undefined,wait=0,shown=false;
  let selected:Region|undefined,until=0,last=0,start=0;
  let reads=0,errors=0,revision=0;
  const failures=new Map<Region,number>();
  function cancel(){
    request?.abort.abort();request=undefined;
    ready?.image.close();ready=undefined;
  }
  function release(){
    live?.image.close();live=undefined;
    uniforms.colourMap.value?.dispose();uniforms.colourMap.value=null;
    uniforms.colourCurve.value.w=0;shown=false;
  }
  function reset(){
    cancel();release();target=selected=undefined;
    wait=until=last=start=0;failures.clear();errors=0;
  }
  function prewarm(lat:number,lon:number){
    selected=localColour(lat,lon);until=now()+hold;
  }
  function fetch(place:Region,max:number){
    const abort=new AbortController();
    reads++;request={place,abort};
    const timer=setTimeout(()=>abort.abort(),18000);
    void read(place,abort.signal,max).then(image=>{
      if(abort.signal.aborted||request?.abort!==abort){image.close();return;}
      ready={place,image};failures.delete(place);
    }).catch(()=>{
      if(request?.abort===abort){errors++;failures.set(place,now()+60000);}
    }).finally(()=>{
      if(request?.abort===abort)request=undefined;
      clearTimeout(timer);
    });
  }
  function update(lat:number,lon:number,span:number,max:number,behind:boolean,axes:Matrix3){
    const time=now(),near=span>0&&span<76000;
    const region=near?localColour(lat,lon,Math.min(14000,2500+span*.49),target):time<until?selected:undefined;
    if(region!==target){cancel();target=region;wait=time+88;}
    if(target&&live?.place!==target&&ready?.place===target){
      const blend=!!live&&shown&&distance(live.place,lat,lon)<-250;
      release();live=ready;ready=undefined;
      const image=new Texture(live.image);
      image.flipY=false;image.needsUpdate=true;
      uniforms.colourMap.value=image;
      uniforms.colourFrame.value.set(.5+target.longitude/360,.5+target.latitude/180,scale*360/target.w,scale*180/target.h);
      start=time-(blend?360:0);last=time;revision++;
    }
    if(target&&target!==live?.place&&!ready&&!request&&time>=wait&&time>=(failures.get(target)??0)){
      fetch(target,Math.min(2048,Math.max(1,Math.floor(max))));
    }
    const p=live?.place;
    shown=false;uniforms.colourCurve.value.w=0;
    if(!p||!near||distance(p,lat,lon)>Math.max(900,span*.65)){
      if(p&&target!==p&&time-last>hold)release();
      return;
    }
    last=time;shown=true;
    const phi=lat*rad,lambda=lon*rad;
    const c=Math.cos(phi),s=Math.sin(phi),cl=Math.cos(lambda),sl=Math.sin(lambda);
    const e=1-WGS84.e2*s*s,N=WGS84.a/Math.sqrt(e),M=N*(1-WGS84.e2)/e;
    const anchor=colourPoint(p,lat,lon);
    axes.set(-sl,cl,0,c*cl,c*sl,s,s*cl,s*sl,-c);
    uniforms.colourAnchor.value.set(anchor.x,anchor.y,scale/(p.w*rad*N*Math.max(c,1e-6)),scale/(p.h*rad*M));
    uniforms.colourCurve.value.set(Math.tan(phi)/N,1/N,1/M,
      smooth((time-start)/310)*smooth((76000-span)/52000));
    uniforms.colourBehind.value=behind;
  }
  function status(){
    const bytes=(plate?:Plate)=>plate?plate.image.width*plate.image.height*4:0;
    return {selected:shown?live?.place.summary:undefined,loading:!!request,ready:!!ready,reads,revision,errors,
      bytes:bytes(live)+bytes(ready),active:!!live};
  }
  return {uniforms,prewarm,update,status,reset};
}

export const colours=createColourStream();
export const canReadColours=()=>hasReliefFiles()&&typeof createImageBitmap==='function';
