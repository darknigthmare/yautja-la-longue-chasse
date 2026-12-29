import {canReadColours,colours} from './earthColour.ts';
import {mapBytes,mapFetch} from './mapCache.ts';
import {geography,photoURL,updateGeography,type CameraSource} from './earthAerial.ts';
import {marble,marbleShader} from './blueMarble.ts';
import {earthBudget,type EarthBudget,type ReleaseMapSlot} from './earthBudget.ts';
import {CanvasTexture,Matrix3,Matrix4,Vector4,type Texture} from 'three';
import {jpegSide,photoSide,orthophotos,readOrthophoto,type PhotoIndex} from './orthophotos.ts';
import {WGS84,wrapLongitude} from './geo.ts';

export const globeDetailCredit='EOxCloudless · https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016) · CC BY 4.0';
const base='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/';
const limit=85.0511287798066,maxBytes=256*1024,circumference=2*Math.PI*WGS84.a;
type Cell={key:string;url:string;x:number;y:number;tx:number;ty:number};
type Window={key:string;zoom:number;west:number;north:number;side:number;cells:Cell[];provider?:CameraSource};
type Reader=(url:string,signal:AbortSignal)=>Promise<ImageBitmap>;
type Request={key:string;url:string};
const mercatorY=(phi:number)=>(1-Math.asinh(Math.tan(phi))/Math.PI)*.5;
const id=(z:number,x:number,y:number)=>z+'/'+y+'/'+x;

function windowAt(lat:number,lon:number,zoom:number,side:number,previous?:Window,provider?:CameraSource):Window{
  const n=2**zoom;
  const x=(wrapLongitude(lon)+180)*n/360,y=mercatorY(lat*Math.PI/180)*n;
  const west=Math.round(x)-side/2,north=Math.round(y)-side/2;
  const prefix=provider?provider.id+':':'';
  const key=prefix+id(zoom,(west+n)%n,north);
  if(previous?.key===key)return previous;
  const cells:Cell[]=[];
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const tx=(west+i+n)%n,ty=north+j;
    if(ty<0||ty>=n)continue;
    const key=prefix+id(zoom,tx,ty);
    cells.push({key,url:provider?photoURL(provider,tx,ty,zoom):base+key+'.jpg',x:i,y:j,tx,ty});
  }
  const rank=(cell:Cell)=>(cell.x+.5+west-x)**2+(cell.y+.5+north-y)**2;
  cells.sort((a,b)=>rank(a)-rank(b));
  return {key,zoom,west,north,cells,side,provider};
}

// Only indexed levels are visited for local sources. The outer half-tile
// margin keeps the whole projected footprint inside the patch on a pan.
export function globeWindow(lat:number,lon:number,widthM:number,photos?:PhotoIndex,previous?:Window,provider?:CameraSource):Window|null{
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>=limit||!(widthM>0)||widthM>3_500_000)return null;
  const side=photos?8:4;
  const span=circumference*Math.cos(lat*Math.PI/180)*(side-1);
  const target=Math.max(3,Math.floor(Math.log2(span/widthM)));
  if(!photos&&provider&&target>14)return windowAt(lat,lon,Math.min(provider.zoom,target),side,previous,provider);
  if(!photos)return windowAt(lat,lon,Math.min(14,target),side,previous);
  // Sparse user pyramids often contain a world overview and only one
  // detailed city sheet. Prefer a nearby level before losing that sheet
  // entirely. On ties, the coarser of the two covers the full viewport.
  const choose=(z:number)=>{
    const w=windowAt(lat,lon,z,side,previous);
    return w===previous||w.cells.some(cell=>photos.files.has(cell.key))?w:null;
  };
  for(const z of [target,target-1,target+1,target-2,target+2]){
    if(!photos.levels.includes(z))continue;
    const w=choose(z);
    if(w)return w;
  }
  for(const z of photos.levels)if(z<target-2){
    const w=choose(z);
    if(w)return w;
  }
  return null;
}

export function isGlobeJPEG(bytes:Uint8Array){return jpegSide(bytes)===256;}

async function download(url:string,signal:AbortSignal){
  const res=await mapFetch(url,{signal,referrerPolicy:'no-referrer',credentials:'omit',mode:'cors',redirect:'error'});
  if(!res.ok||!res.body)throw Error('Image aérienne indisponible');
  if(!url.startsWith(base)){
    const bytes=await mapBytes(res.body,maxBytes);
    if(photoSide(bytes)!==256||bytes[0]!==255&&bytes[0]!==137)throw RangeError('Image aérienne incorrecte');
    return createImageBitmap(new Blob([bytes.slice()],{type:bytes[0]===137?'image/png':'image/jpeg'}));
  }
  const reader=res.body.getReader(),bytes=new Uint8Array(maxBytes);
  let length=0;
  try{
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(length+value.length>maxBytes)throw RangeError('Image Sentinel trop grande');
      bytes.set(value,length);length+=value.length;
    }
  }finally{await reader.cancel().catch(()=>{});}
  if(!isGlobeJPEG(bytes.subarray(0,length)))throw RangeError('Image Sentinel incorrecte');
  return createImageBitmap(new Blob([bytes.subarray(0,length)],{type:'image/jpeg'}));
}

// The atlas, orbital shell and terrain rings borrow a single GPU mosaic.
// Source bitmaps are closed on eviction, opt-out or cancelled reads.
export function createGlobeStream(read:Reader=download,now=()=>performance.now(),readLocal=readOrthophoto,budget?:EarthBudget){
  const uniforms={
    satelliteMap:{value:null as Texture|null},satelliteFrame:{value:new Vector4(0,0,0,0)},
    satelliteAnchor:{value:new Vector4()},satelliteCurve:{value:new Vector4()},
    satelliteAxes:{value:new Matrix3()},satelliteBlend:{value:new Matrix4()},
  };
  const fadeStart=new Float64Array(16);
  const published=new Array<string>(16).fill('');
  let prefetch:Window|null=null,warm=false,lastVisible=0,previousProvider='';
  let shown:CameraSource|undefined;
  let online=false,photos:PhotoIndex|undefined;
  let errors=0,loaded=0,revision=0,due=0,retry=0,nextUpload=0,fallback=0,pixelWidth=0;
  let wanted:Window|null=null,visible='',dirty=false,waiting=false;
  let ctx:CanvasRenderingContext2D|undefined;
  const cache=new Map<string,ImageBitmap>();
  const pending=new Map<string,AbortController>();
  let queue:Request[]=[];
  const keep=new Set<string>();
  let previousLat=NaN,previousLon=NaN,previousWidth=NaN,maxWidth=0,resolution=0;
  function reset(){
    for(const ctrl of pending.values())ctrl.abort();
    keep.clear();prefetch=null;warm=false;
    published.fill('');fadeStart.fill(-Infinity);
    queue=[];waiting=false;
    wanted=null;previousLat=previousLon=previousWidth=NaN;
    visible='';previousProvider='';shown=undefined;loaded=errors=retry=nextUpload=fallback=pixelWidth=0;dirty=false;
    for(const image of cache.values())image.close();
    cache.clear();
    uniforms.satelliteMap.value?.dispose();
    uniforms.satelliteMap.value=null;
    uniforms.satelliteFrame.value.w=0;
    ctx=undefined;
  }
  function toggle(value:boolean){
    if(online===value&&!photos)return;
    reset();
    photos=undefined;online=value;
  }
  function local(files:ArrayLike<File>){
    const indexed=orthophotos(files);
    reset();
    online=false;photos=indexed;
  }

  async function fetchCell(item:Request,release?:ReleaseMapSlot){
    let result:Parameters<ReleaseMapSlot>[0]='cancelled';
    const controller=new AbortController();
    const {key}=item,source=photos;
    pending.set(key,controller);
    let expired=false;
    const timeout=setTimeout(()=>{expired=true;controller.abort();},9000);
    try{
      const image=source?await readLocal(source.files.get(key)!,controller.signal):await read(item.url,controller.signal);
      if(!keep.has(key)||controller.signal.aborted||image.width!==image.height||
          (image.width!==256&&(!source||image.width!==512))){
        image.close();
        return;
      }
      while(cache.size>=(photos?80:32)){
        const oldest=cache.keys().next().value!;
        cache.get(oldest)!.close();
        cache.delete(oldest);
      }
      cache.set(key,image);result='ok';
      dirty=true;
    }catch{
      if(source===photos&&keep.has(key)&&(expired||!controller.signal.aborted)){
        errors++;result='failed';
        retry=now()+(budget?.offline?10000:30000);
        if(online&&!budget?.offline&&errors>=3&&!loaded){
          if(!wanted?.provider)queue=[];
          else if(key.includes(':'))queue=queue.filter(q=>!q.key.includes(':'));
        }
        if(source){
          // A damaged tile can still use the corresponding crop from an
          // installed coarser sheet. No remote substitute is requested.
          const [z,ty,tx]=key.split('/').map(Number);
          const spare=parent({tx,ty},z,source.files);
          if(spare&&!keep.has(spare.key)){
            keep.add(spare.key);
            if(cache.has(spare.key))dirty=true;
            else queue.push({key:spare.key,url:''});
          }
        }
      }
    }finally{
      clearTimeout(timeout);release?.(result,now());
      pending.delete(key);
    }
  }

  function parent(cell:Pick<Cell,'tx'|'ty'>,z:number,available:Map<string,ImageBitmap>|Map<string,File>,provider?:CameraSource){
    for(let i=1;i<=z-3;i++){
      const key=id(z-i,cell.tx>>i,cell.ty>>i);
      if(provider&&z-i>14){
        const prior=provider.id+':'+key;
        if(available.has(prior))return {key:prior,scale:2**i};
      }
      if(available.has(key))return {key,scale:2**i};
    }
  }
  function prepare(w:Window){
    queue=[];keep.clear();
    loaded=errors=0;
    // Keep a Sentinel underlay on direct arrivals from space, with
    // up to nine parents at z15 and four above it. Reuse an existing
    // crop on a pan, and never query this service for a local folder.
    if(w.provider)for(const {tx,ty} of w.cells){
      const shift=w.zoom-14,key=id(14,tx>>shift,ty>>shift);
      if(keep.has(key))continue;
      keep.add(key);
      const tile=cache.get(key);
      if(tile){cache.delete(key);cache.set(key,tile);}
      else if(!pending.has(key)||pending.get(key)!.signal.aborted)queue.push({key,url:base+key+'.jpg'});
    }
    for(const cell of w.cells){
      const key=!photos||photos.files.has(cell.key)?cell.key:parent(cell,w.zoom,photos.files)?.key;
      if(!key||keep.has(key))continue;
      keep.add(key);
      const tile=cache.get(key);
      if(tile){cache.delete(key);cache.set(key,tile);}
      else if(!pending.has(key)||pending.get(key)!.signal.aborted)queue.push({key,url:cell.url});
    }
    // Preserve in-flight columns on a one-tile pan. Cancel anything that
    // cannot be used in the new frame without waiting on the old fetch.
    for(const [key,ctrl] of pending)if(!keep.has(key))ctrl.abort();
    dirty=cache.size>0;
  }

  function publish(w:Window,time:number,maxSize:number){
    let side=256;
    loaded=fallback=0;
    const tiles=w.cells.map(cell=>{
      const direct=cache.get(cell.key);
      const ancestor=direct?undefined:parent(cell,w.zoom,cache,w.provider);
      const image=ancestor?cache.get(ancestor.key):direct;
      if(image){
        if(!loaded&&!fallback)resolution=Math.min(maxSize,w.side*image.width/(ancestor?.scale??1));
        if(ancestor)fallback++;else loaded++;
        side=Math.max(side,image.width);
      }
      return {cell,image,scale:ancestor?.scale??1};
    });
    dirty=false;
    if(!loaded&&!fallback)return;
    // Keep the existing level until the new centre is covered. This avoids
    // blanking most of a valid view on receipt of a single outer cell.
    if(visible&&visible!==w.key&&pending.size+queue.length>0&&
      !tiles.slice(0,4).every(tile=>tile.image))return;
    const width=Math.min(side*w.side,maxSize);
    if(!ctx||pixelWidth!==width){
      const image=document.createElement('canvas');
      image.width=image.height=width;
      ctx=image.getContext('2d')??undefined;
      if(!ctx){errors++;retry=time+30000;return;}
      const map=new CanvasTexture(image);
      map.flipY=false;
      map.premultiplyAlpha=true;
      map.anisotropy=4;
      uniforms.satelliteMap.value?.dispose();
      uniforms.satelliteMap.value=map;
      pixelWidth=width;
    }
    const size=width/w.side;
    if(online){
      const old=new Map(published.map((key,i)=>[key,fadeStart[i]]));
      published.fill('');
      for(const {cell,image,scale} of tiles){
        if(!image)continue;
        const i=cell.y*4+cell.x,key=cell.key;
        // Already visible neighbours (and cached parent crops on a zoom)
        // keep their opacity. Newly decoded cells fade independently.
        fadeStart[i]=old.get(key)??(scale>1?-Infinity:time);
        published[i]=key;
      }
    }else uniforms.satelliteBlend.value.elements.fill(1);
    ctx.clearRect(0,0,width,width);
    for(const {cell,image,scale} of tiles){
      if(!image)continue;
      // Images covering an irregular footprint may have transparent
      // margins. Preserve the underlying geographic colour in those pixels.
      if(w.provider&&scale===1){
        const ancestor=parent(cell,w.zoom,cache,w.provider);
        if(ancestor){
          const parentImage=cache.get(ancestor.key)!,s=ancestor.scale,side=parentImage.width/s;
          ctx.drawImage(parentImage,(cell.tx%s)*side,(cell.ty%s)*side,side,side,cell.x*size,cell.y*size,size,size);
        }
      }
      const source=image.width/scale;
      ctx.drawImage(image,(cell.tx%scale)*source,(cell.ty%scale)*source,source,source,
        cell.x*size,cell.y*size,size,size);
    }
    const n=2**w.zoom;
    uniforms.satelliteMap.value!.needsUpdate=true;
    uniforms.satelliteFrame.value.set((w.west+w.side/2)/n,(w.north+w.side/2)/n,n/w.side,1);
    visible=w.key;
    shown=loaded?w.provider:undefined;
    revision++;
    nextUpload=time+(photos?260:160);
  }

  // Subtract the patch origin in binary64. A float longitude near ±180°
  // otherwise quantises a few-centimetre orthophoto in metre-wide strips.
  function anchor(lat:number,lon:number){
    const frame=uniforms.satelliteFrame.value;
    if(!frame.w)return;
    const phi=lat*Math.PI/180,lambda=lon*Math.PI/180;
    const c=Math.cos(phi),s=Math.sin(phi),cl=Math.cos(lambda),sl=Math.sin(lambda);
    const e=1-WGS84.e2*s*s,N=WGS84.a/Math.sqrt(e),M=N*(1-WGS84.e2)/e;
    const dx=(wrapLongitude(lon)+180)/360-frame.x,k=frame.z/(2*Math.PI*c);
    uniforms.satelliteAnchor.value.set((dx-Math.round(dx))*frame.z,(mercatorY(phi)-frame.y)*frame.z,k/N,k/M);
    uniforms.satelliteCurve.value.set(Math.tan(phi)/N,1/N,1/M,N/(k*resolution));
    uniforms.satelliteAxes.value.set(-sl,cl,0,c*cl,c*sl,s,s*cl,s*sl,-c);
  }

  // A distant selection only needs the landing tile. It stays off screen
  // until its geographic footprint intersects the actual camera.
  function prewarm(lat:number,lon:number){
    if(!online)return;
    const w=globeWindow(lat,lon,500);
    if(w&&w.key!==prefetch?.key){
      prefetch={...w,key:'landing:'+w.cells[0].key,cells:w.cells.slice(0,1)};
      previousWidth=NaN;
    }
  }
  function update(lat:number,lon:number,widthM:number,maxSize=4096,provider?:CameraSource){
    if(!online&&!photos)return;
    const time=now();
    if(lat!==previousLat||lon!==previousLon||widthM!==previousWidth||previousProvider!==(provider?.id??'')){
      previousProvider=provider?.id??'';
      let next=globeWindow(lat,lon,widthM,photos,wanted??undefined,online?provider:undefined);
      if(next)prefetch=null;
      warm=!next&&!!prefetch&&widthM>3_500_000;
      if(warm)next=prefetch;
      previousLat=lat;previousLon=lon;previousWidth=widthM;
      if(next?.key!==wanted?.key){
        wanted=next;
        waiting=!!next;
        dirty=false;loaded=errors=fallback=0;
        if(next){
          prepare(next);
          due=time+(photos?0:warm?460:visible?100:340);
        }else{
          keep.clear();queue=[];
          for(const ctrl of pending.values())ctrl.abort();
        }
      }
    }
    const w=wanted;
    if(!w){
      uniforms.satelliteFrame.value.w=0;
      visible='';shown=undefined;
      if(cache.size&&time-lastVisible>15000)reset();
      return;
    }
    if(!warm)lastVisible=time;
    if(budget?.limited)maxSize=Math.min(maxSize,photos?2048:1024);
    if(maxWidth!==maxSize){
      maxWidth=maxSize;
      if(visible===w.key){dirty=true;nextUpload=0;}
    }
    if(online&&!waiting&&errors&&time>=retry&&!pending.size&&!queue.length)prepare(w);
    if(waiting&&time>=due)waiting=false;
    if(!waiting)while(queue.length&&pending.size<2&&!pending.has(queue[0].key)){
      const release=online?budget?.take('photo',time,true):undefined;
      if(online&&budget&&!release)break;
      void fetchCell(queue.shift()!,release);
    }
    if(warm){
      loaded=Number(cache.has(w.cells[0].key));dirty=false;visible='';
      uniforms.satelliteFrame.value.w=0;
      return;
    }
    if(dirty&&(time>=nextUpload||(!queue.length&&!pending.size)))publish(w,time,maxSize);
    if(online&&visible){
      const blend=uniforms.satelliteBlend.value.elements;
      for(let i=0;i<16;i++){
        const a=Math.max(0,Math.min(1,(time-fadeStart[i])/300));
        blend[i]=a*a*(3-2*a);
      }
    }
    anchor(lat,lon);
  }

  function status(){
    const mode:'world'|'local'|'off'=online?'world':photos?'local':'off';
    const active=online&&visible?shown:undefined;
    return {online,local:!!photos,mode,preloading:warm,active:online||!!photos,files:photos?.files.size??0,
      minZoom:photos?.levels.at(-1)??(online?3:0),maxZoom:photos?.levels[0]??(online?wanted?.provider?.zoom??14:0),
      metresPerPixel:loaded||fallback?uniforms.satelliteCurve.value.w:0,
      loading:!!(wanted&&(waiting||pending.size||queue.length||dirty)),loaded,fallback,pixelWidth,
      total:wanted?.cells.length??0,zoom:wanted?.zoom??0,errors,cached:cache.size,revision,
      aerial:active?.name,attribution:active?.link,
      source:photos?'Orthophotos XYZ locales':online?active?.name??'Sentinel-2 cloudless 2016':'NASA · NOAA · Natural Earth',
      credit:photos?'Orthophotos XYZ locales · droits du fournisseur':online?active?.credit??globeDetailCredit:''};
  }
  return {uniforms,update,toggle,local,status,prewarm,reset};
}

const service=createGlobeStream(download,()=>performance.now(),readOrthophoto,earthBudget);
export function prewarmGlobe(lat:number,lon:number){
  service.prewarm(lat,lon);
  if(canReadColours())colours.prewarm(lat,lon);
}
// The same mosaic eight times wider, three levels coarser: colours of the land up to the horizon around the player.
const horizon=createGlobeStream(download,()=>performance.now(),readOrthophoto,earthBudget);
export const releaseGlobeDetail=()=>{service.reset();horizon.reset();colours.reset();geography.release();};
export const setGlobeDetailOnline=(on:boolean)=>{service.toggle(on);horizon.toggle(on);};
export const setGlobeDetailLocal=(files:ArrayLike<File>)=>{service.local(files);horizon.toggle(false);};
export const globeDetailStatus=()=>({...service.status(),colours:colours.status(),marble:marble.status(),transport:earthBudget.metrics});
export function updateGlobeDetail(lat:number,lon:number,widthM:number,maxSize=4096){
  marble.update(lat,lon,widthM,maxSize);
  const photos=service.status().online;
  updateGeography(lat,lon,widthM,photos&&(!earthBudget.offline||earthBudget.replay));
  const close=photos&&widthM<4200?geography.best(lat,lon,widthM):undefined;
  service.update(lat,lon,widthM,maxSize,close);
  // The ground underfoot comes first; the horizon follows once it is there.
  const near=service.status();
  if(canReadColours())colours.update(lat,lon,widthM,earthBudget.limited?Math.min(maxSize,960):maxSize,
    near.local||!!near.aerial,service.uniforms.satelliteAxes.value);
  if(widthM<60000&&(near.loaded>=4||horizon.status().loaded))horizon.update(lat,lon,Math.max(near.zoom>14?3200:24000,widthM*8),Math.min(maxSize,1024));
  else if(widthM>=60000)horizon.update(lat,lon,Infinity,maxSize);
}
const {satelliteAxes:_axes,...wide}=horizon.uniforms;
void _axes;
export const satelliteUniforms={...service.uniforms,...marble.uniforms,...colours.uniforms,
  ...Object.fromEntries(Object.entries(wide).map(([k,u])=>[k.replace('satellite','horizon'),u]))};

// UV starts in the south-west, WMTS in the north-west. Fade the border
// before the atlas ends and keep unavailable pixels fully transparent.
export const satelliteShader=`
${marbleShader}
// The local image stays on the native WGS84 grid. Geodetic longitude
// needs the same convergence term as Mercator, latitude has no y² term.
uniform sampler2D colourMap;
uniform vec4 colourFrame,colourAnchor,colourCurve;
uniform bool colourBehind;
vec4 colourRead(vec2 p) {
  float edge=max(abs(p.x-.5),abs(p.y-.5));
  if(edge>=.5||colourCurve.w<=0.)return vec4(0.);
  vec4 c=texture2D(colourMap,p);
  return vec4(c.rgb/max(c.a,.001),c.a*colourCurve.w*(1.-smoothstep(.405,.50,edge)));
}
vec4 colourPatch(vec2 uv) {
  vec2 p=uv-colourFrame.xy;
  p.x-=floor(p.x+.5);
  return colourRead(.5+p*colourFrame.zw*vec2(1.,-1.));
}
vec4 colourNear(vec2 uv,vec3 point) {
  vec2 metres=point.xz;
  float extent=length(metres);
  if(extent>18000.||extent*abs(colourCurve.x)>.008)return colourPatch(uv);
  vec2 delta=metres*(1.-point.y*colourCurve.yz);
  delta+=colourCurve.x*vec2(-metres.x*metres.y,.5*metres.x*metres.x);
  return colourRead(colourAnchor.xy+delta*colourAnchor.zw);
}
// Composite independent alpha masks, including a partial custom photo.
// For clipped snow keep the terrain shading instead of a white rectangle.
vec4 landPhoto(vec4 net,vec4 sheet) {
  if(!colourBehind)net.a*=1.-smoothstep(.967,1.,min(min(net.r,net.g),net.b));
  vec4 a=colourBehind?net:sheet;
  vec4 b=colourBehind?sheet:net;
  float rest=b.a*(1.-a.a),alpha=a.a+rest;
  vec3 color=(a.rgb*a.a+b.rgb*rest)/max(.0001,alpha);
  return vec4(color,alpha);
}
uniform sampler2D satelliteMap;
uniform vec4 satelliteFrame,satelliteAnchor,satelliteCurve;
uniform mat3 satelliteAxes;
uniform mat4 satelliteBlend;
vec4 satelliteRead(vec2 p) {
  float edge=max(abs(p.x),abs(p.y));
  if(edge>=.5)return vec4(0.);
  vec4 tile=texture2D(satelliteMap,p+.5);
  ivec2 cell=ivec2(clamp((p+.5)*4.,0.,3.));
  return vec4(tile.rgb/max(tile.a,.001),tile.a*satelliteBlend[cell.y][cell.x]*(1.-smoothstep(.44,.50,edge)));
}
vec4 satellitePatch(vec2 uv) {
  if(satelliteFrame.w<.5||abs(uv.y-.5)>.47250627)return vec4(0.);
  float phi=(uv.y-.5)*3.14159265359;
  float y=.5-log(tan(.7853981634+.5*phi))*.15915494309;
  vec2 p=vec2(uv.x,y)-satelliteFrame.xy;
  p.x-=floor(p.x+.5);
  return satelliteRead(p*satelliteFrame.z);
}
// East/up/south metres about the player's WGS84 normal. A second-order
// Mercator expansion accounts for altitude and convergence toward the pole.
vec4 satelliteNear(vec2 uv,vec3 localPoint) {
  vec2 metres=localPoint.xz;
  float extent=length(metres);
  if(extent>18000.||extent*abs(satelliteCurve.x)>.008)return satellitePatch(uv);
  vec2 delta=metres*(1.-localPoint.y*satelliteCurve.yz);
  delta+=satelliteCurve.x*vec2(-metres.x*metres.y,.5*(metres.x*metres.x-metres.y*metres.y));
  return satelliteRead(satelliteAnchor.xy+delta*satelliteAnchor.zw);
}`;
/** Colours of the land beyond the detailed mosaic, for the ground of the flight only. */
export const horizonShader=(['uniform sampler2D satelliteMap;','uniform vec4 satelliteFrame,satelliteAnchor,satelliteCurve;','uniform mat4 satelliteBlend;'].join('\n')+
  satelliteShader.slice(satelliteShader.indexOf('vec4 satelliteRead'))).replaceAll('satellite','horizon');
