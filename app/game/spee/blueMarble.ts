import {CanvasTexture,Vector4,type Texture} from 'three';
import {wrapLongitude} from './geo.ts';
import {readOrbitImage,orbitTexture,refineTexture} from './localMedia.ts';

export const earthDayMap=(limit:number)=>limit>=5400?'may/earth.jpg':'blue-marble-200405.jpg';

// Begin with an 8 MiB map. A stable intermediate view can benefit from
// 5400 px, while close-ups use the regional mosaic instead.
export function dayAtlas(limit:number,ready?:()=>void,failed?:()=>void){
  const map=orbitTexture(earthDayMap(2048),ready,failed);
  const memory=typeof navigator==='undefined'?undefined:(navigator as Navigator&{deviceMemory?:number}).deviceMemory;
  const detail=earthDayMap(memory&&memory<=4?2048:limit);
  let due=0,complete=false,loading:AbortController|undefined;
  const cancel=()=>{
    loading?.abort();
    loading=undefined;
    due=0;
  };
  map.addEventListener('dispose',cancel);
  const refine=(span:number)=>{
    if(!map.image||complete||detail===earthDayMap(2048))return;
    if(span<2_000_000||span>10_000_000){
      cancel();
      return;
    }
    const now=performance.now();
    if(!due)due=now+350;
    if(now<due||loading)return;
    const c=loading=new AbortController();
    void refineTexture(map,detail,c.signal).then(()=>{
      if(map.image)complete=true;
    },()=>{
      if(loading===c){loading=undefined;due=performance.now()+30_000;}
    });
  };
  return {map,refine};
}

const cellSize=900;
export function marbleWindow(lat:number,lon:number){
  // Closest intersection of a 24 x 12 lattice, clamped to two valid rows.
  const west=Math.round((wrapLongitude(lon)+180)/15)-1;
  const north=Math.max(0,Math.min(10,Math.round((90-lat)/15)-1));
  const parts=Array.from({length:4},(_,i)=>{
    const x=(west+(i%2)+24)%24,y=north+(i>>1);
    return {name:'may/'+(x>>2)+'-'+(y>>1)+'.jpg',u:x%4,v:y%2,dx:i%2,dy:i>>1};
  });
  return {west,north,key:((west+24)%24)+':'+north,parts};
}
type Patch=ReturnType<typeof marbleWindow>;
type Sheet={width:number;height:number;close():void};
type Read=(name:string,signal:AbortSignal)=>Promise<Sheet>;

// Keep just the existing patch during a change of sector. A single decoder
// feeds a staging canvas and publishes only a complete, still-current window.
export function createMarble(read:Read=readOrbitImage,now=()=>performance.now()){
  const uniforms={marbleMap:{value:null as Texture|null},marbleFrame:{value:new Vector4()}};
  let active='',wanted:Patch|undefined,controller:AbortController|undefined;
  let revision=0,failures=0,due=0,born=0;
  let staging:HTMLCanvasElement|undefined;
  async function prepare(w:Patch){
    const c=controller=new AbortController();
    try{
      const canvas=staging??document.createElement('canvas');
      canvas.width=canvas.height=2*cellSize;
      const ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)throw Error('Surface indisponible');
      for(const name of new Set(w.parts.map(part=>part.name))){
        const image=await read(name,c.signal);
        try{
          if(c.signal.aborted)return;
          if(image.width!==3600||image.height!==1800)throw Error('Dimensions NASA invalides');
          for(const p of w.parts)if(p.name===name)
            ctx.drawImage(image as ImageBitmap,p.u*cellSize,p.v*cellSize,cellSize,cellSize,
              p.dx*cellSize,p.dy*cellSize,cellSize,cellSize);
        }finally{image.close();}
      }
      if(wanted!==w||c.signal.aborted)return;
      const map=uniforms.marbleMap;
      staging=map.value?.image as HTMLCanvasElement|undefined;
      if(map.value){map.value.image=canvas;map.value.needsUpdate=true;}
      else {map.value=new CanvasTexture(canvas);map.value.flipY=false;}
      // X is periodic. Y counts rows southward from the north pole.
      uniforms.marbleFrame.value.set((w.west+1)/24,(w.north+1)/12,0,0);
      active=w.key;born=now();revision++;
    }catch{
      if(!c.signal.aborted){failures++;due=now()+30000;}
    }finally{controller=undefined;}
  }
  function close(){
    controller?.abort();
    wanted=undefined;active='';staging=undefined;
    uniforms.marbleMap.value?.dispose();uniforms.marbleMap.value=null;
    uniforms.marbleFrame.value.w=0;
  }
  function update(lat:number,lon:number,widthM:number,maxSize:number){
    if(typeof document==='undefined'||![lat,lon,widthM].every(Number.isFinite)||widthM<=0||widthM>5_000_000||maxSize<1800){
      if(wanted)close();
      return;
    }
    const t=now(),frame=uniforms.marbleFrame.value;
    const x=(wrapLongitude(lon)+180)/360,y=(90-lat)/180;
    // Hysteresis around the selected centre avoids repeated uploads in a hover.
    const delta=wanted?Math.abs(x*24-wanted.west-1):Infinity;
    if(!wanted||Math.min(delta,Math.abs(24-delta))>.61||
      Math.abs(Math.max(1,Math.min(11,y*12))-wanted.north-1)>.61){
      controller?.abort();wanted=marbleWindow(lat,lon);due=t+120;
    }
    if(!controller&&active!==wanted.key&&t>=due)void prepare(wanted);
    const fade=Math.max(0,Math.min(1,(5_000_000-widthM)/2_500_000));
    frame.w=active?fade*Math.min(1,Math.max(0,t-born)/250):0;
  }
  return {uniforms,close,update,status:()=>({active,wanted:wanted?.key??'',revision,failures,
    loading:!!controller,ready:uniforms.marbleFrame.value.w>0})};
}
export const marble=createMarble();
export const marbleShader=`
uniform sampler2D marbleMap;
uniform vec4 marbleFrame;
vec3 marbleDay(vec2 uv,vec3 base){
  if(marbleFrame.w<=.0)return base;
  vec2 p=vec2(uv.x,1.-uv.y)-marbleFrame.xy;
  p.x-=floor(p.x+.5);
  p*=vec2(12.,6.);
  float a=marbleFrame.w*(1.-smoothstep(.405,.498,max(abs(p.x),abs(p.y))));
  if(a<=.0)return base;
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  vec3 colour=textureGrad(marbleMap,p+.5,dx*vec2(12.,-6.),dy*vec2(12.,-6.)).rgb;
  return mix(base,colour,a);
}
`;
