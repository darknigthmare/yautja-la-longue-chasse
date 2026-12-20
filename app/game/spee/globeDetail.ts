import {CanvasTexture,Vector4,type Texture} from 'three';
import {wrapLongitude} from './geo.ts';

export const globeDetailCredit='EOxCloudless · https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016) · CC BY 4.0';
const base='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/';
const size=256,side=4,limit=85.0511287798066,maxBytes=256*1024;
type Cell={key:string;url:string;x:number;y:number};
type Window={key:string;zoom:number;west:number;north:number;cells:Cell[]};
type Reader=(url:string,signal:AbortSignal)=>Promise<ImageBitmap>;

// A four-tile square centred on the nearest tile corner covers at least
// three tile widths. X wraps, Y is clipped at the Web Mercator limit.
export function globeWindow(lat:number,lon:number,widthM:number):Window|null{
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>=limit||!(widthM>0)||widthM>3_500_000)return null;
  const angle=lat*Math.PI/180;
  const zoom=Math.max(3,Math.min(14,Math.floor(Math.log2(3*40075016.686*Math.cos(angle)/widthM))));
  const n=2**zoom;
  const x=(wrapLongitude(lon)+180)*n/360,y=(1-Math.asinh(Math.tan(angle))/Math.PI)*n*.5;
  const west=Math.round(x)-2,north=Math.round(y)-2;
  const cells:Cell[]=[];
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const tx=(west+i+n)%n,ty=north+j;
    if(ty<0||ty>=n)continue;
    const key=zoom+'/'+ty+'/'+tx;
    cells.push({key,url:base+key+'.jpg',x:i,y:j});
  }
  const rank=(cell:Cell)=>(cell.x+.5+west-x)**2+(cell.y+.5+north-y)**2;
  cells.sort((a,b)=>rank(a)-rank(b));
  return {key:zoom+'/'+north+'/'+((west+n)%n),zoom,west,north,cells};
}

// Reject a non-JPEG or a wrong-size frame before submitting it for decoding.
export function isGlobeJPEG(bytes:Uint8Array){
  if(bytes[0]!==255||bytes[1]!==216)return false;
  let p=2;
  while(p+8<bytes.length&&bytes[p]===255){
    const tag=bytes[p+1],length=256*bytes[p+2]+bytes[p+3];
    if(length<2||p+2+length>bytes.length)return false;
    if(tag===192||tag===194)return length>=8&&bytes[p+4]===8&&
      256*bytes[p+5]+bytes[p+6]===size&&256*bytes[p+7]+bytes[p+8]===size;
    p+=length+2;
  }
  return false;
}

async function download(url:string,signal:AbortSignal){
  const res=await fetch(url,{signal,referrerPolicy:'no-referrer',credentials:'omit',mode:'cors',redirect:'error'});
  if(!res.ok||!res.body)throw Error('Image Sentinel indisponible');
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

// The atlas, orbital shell and terrain rings borrow these same uniforms.
// The service owns one GPU mosaic and a small set of decoded source images.
export function createGlobeStream(read:Reader=download,now=()=>performance.now()){
  const uniforms={satelliteMap:{value:null as Texture|null},satelliteFrame:{value:new Vector4(0,0,0,0)}};
  let online=false,errors=0,loaded=0,revision=0,due=0,retry=0,nextUpload=0;
  let wanted:Window|null=null,visible='',dirty=false,waiting=false;
  let ctx:CanvasRenderingContext2D|undefined;
  const cache=new Map<string,ImageBitmap>();
  const pending=new Map<string,AbortController>();
  let queue:Cell[]=[];
  function cancel(){
    for(const ctrl of pending.values())ctrl.abort();
    queue=[];waiting=false;
  }
  function toggle(value:boolean){
    if(online===value)return;
    cancel();
    online=value;
    wanted=null;
    visible='';loaded=errors=retry=0;dirty=false;
    for(const image of cache.values())image.close();
    cache.clear();
    uniforms.satelliteMap.value?.dispose();
    uniforms.satelliteMap.value=null;
    uniforms.satelliteFrame.value.w=0;
    ctx=undefined;
  }

  async function fetchCell(cell:Cell,owner:Window){
    const controller=new AbortController();
    pending.set(cell.key,controller);
    const timeout=setTimeout(()=>controller.abort(),9000);
    try{
      const image=await read(cell.url,controller.signal);
      if(owner!==wanted||controller.signal.aborted||image.width!==size||image.height!==size){
        image.close();
        throw Error('Image Sentinel ignorée');
      }
      while(cache.size>=32){
        const id=cache.keys().next().value!;
        cache.get(id)!.close();
        cache.delete(id);
      }
      cache.set(cell.key,image);
      loaded++;dirty=true;
    }catch{
      if(owner===wanted){
        errors++;
        retry=now()+30000;
        // A denied origin should not trigger a full sweep of the viewport.
        if(errors>=3&&!loaded)queue=[];
      }
    }finally{
      clearTimeout(timeout);
      pending.delete(cell.key);
    }
  }

  function publish(w:Window,time:number){
    if(!ctx){
      const image=document.createElement('canvas');
      image.width=image.height=size*side;
      ctx=image.getContext('2d')!;
      const map=new CanvasTexture(image);
      map.flipY=false;
      map.premultiplyAlpha=true;
      uniforms.satelliteMap.value=map;
    }
    ctx.clearRect(0,0,size*side,size*side);
    for(const cell of w.cells){
      const tile=cache.get(cell.key);
      if(tile)ctx.drawImage(tile,cell.x*size,cell.y*size);
    }
    const n=2**w.zoom;
    uniforms.satelliteMap.value!.needsUpdate=true;
    uniforms.satelliteFrame.value.set((w.west+2)/n,(w.north+2)/n,n/side,1);
    visible=w.key;
    revision++;
    dirty=false;
    nextUpload=time+160;
  }

  let previousLat=NaN,previousLon=NaN,previousWidth=NaN;
  function update(lat:number,lon:number,widthM:number){
    if(!online)return;
    const time=now();
    if(!wanted||lat!==previousLat||lon!==previousLon||widthM!==previousWidth){
      const next=globeWindow(lat,lon,widthM);
      previousLat=lat;previousLon=lon;previousWidth=widthM;
      if(next?.key!==wanted?.key){
        cancel();
        wanted=next;
        dirty=false;loaded=errors=0;
        waiting=!!next;
        due=time+340;
      }
    }
    const w=wanted;
    if(!w){
      uniforms.satelliteFrame.value.w=0;
      visible='';
      return;
    }
    if(!waiting&&errors&&time>=retry&&!pending.size&&!queue.length)waiting=true;
    if(waiting&&time>=due){
      waiting=false;
      loaded=errors=0;
      for(const cell of w.cells){
        const tile=cache.get(cell.key);
        if(tile){
          cache.delete(cell.key);cache.set(cell.key,tile);loaded++;
        }else queue.push(cell);
      }
      dirty=loaded>0&&visible!==w.key;
    }
    while(queue.length&&pending.size<2&&!pending.has(queue[0].key))void fetchCell(queue.shift()!,w);
    if(dirty&&(time>=nextUpload||(!queue.length&&!pending.size)))publish(w,time);
  }

  function status(){
    return {online,loading:!!(online&&(waiting||pending.size||queue.length||dirty)),loaded,
      total:wanted?.cells.length??0,zoom:wanted?.zoom??0,errors,cached:cache.size,revision,
      source:online?'Sentinel-2 cloudless 2016':'NASA · NOAA · Natural Earth',
      credit:online?globeDetailCredit:''};
  }
  return {uniforms,update,toggle,status};
}

const service=createGlobeStream();
export const setGlobeDetailOnline=service.toggle;
export const globeDetailStatus=service.status;
export const updateGlobeDetail=service.update;
export const satelliteUniforms=service.uniforms;

// Geodetic UV starts in the south-west. The source WMTS has its origin
// in the north-west. Account for the 180° seam before differentiating.
export const satelliteShader=`
uniform sampler2D satelliteMap;
uniform vec4 satelliteFrame;
vec4 satellitePatch(vec2 uv) {
  if(satelliteFrame.w<.5||abs(uv.y-.5)>.47250627)return vec4(0.);
  float phi=(uv.y-.5)*3.14159265359;
  float y=.5-log(tan(.7853981634+.5*phi))*.15915494309;
  vec2 p=vec2(uv.x,y)-satelliteFrame.xy;
  p.x-=floor(p.x+.5);
  p*=satelliteFrame.z;
  float edge=max(abs(p.x),abs(p.y));
  if(edge>=.5)return vec4(0.);
  vec4 tile=texture2D(satelliteMap,p+.5);
  return vec4(tile.rgb/max(tile.a,.001),tile.a*(1.-smoothstep(.425,.50,edge)));
}`;
