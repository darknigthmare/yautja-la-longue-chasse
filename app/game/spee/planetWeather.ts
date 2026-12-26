import type {Quality} from './fieldCamera.ts';

export const cloudBase=1580,cloudTop=6580;
export const cloudSize=64;
const tau=Math.PI*2;
const fract=(x:number)=>x-Math.floor(x);
const mix=(a:number,b:number,x:number)=>a+(b-a)*x;
function smooth(lo:number,hi:number,v:number){
  const u=Math.min(1,Math.max(0,(v-lo)/(hi-lo)));
  return u*u*(3-2*u);
}

// A small R8 field. Trilinear sampling really crosses the volume, including
// the two poles and the date line. No texture download or WebGPU dependency.
export function weatherVolume(){
  let seed=0x5ca1ab1e;
  const bytes=new Uint8Array(cloudSize**3);
  for(let i=0;i<bytes.length;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    bytes[i]=seed&255;
  }
  return bytes;
}

// CPU counterpart of earthSampling.ts. One lookup per camera for local light,
// using the very same texels as the orbital map, even with borrowed textures.
export function cloudCover(map:Uint8Array,lat:number,lon:number,offset:number){
  const v=lat/180+.5,u=fract(lon/360+.5-offset);
  function n(x:number,y:number){
    const i=Math.floor(x)&255,j=Math.floor(y)&255,next=(i+1)&255;
    const a=256*j,b=256*((j+1)&255);
    return mix(mix(map[a+i],map[a+next],fract(x)),mix(map[b+i],map[b+next],fract(x)),fract(y))/255;
  }
  function field(x:number){
    let a=x+.032*(n(x*16,v*11)-.5),b=v+.016*(n(x*32+52,v*18+52)-.5);
    b+=.035*Math.sin(a*tau*4+b*7)+.009*Math.sin(a*tau*10);
    const first=n(a*32,b*26),second=n(a*64,b*48);
    a+=first*.008;b+=second*.008;
    const f=first*.33+second*.24+n(a*128,b*110)*.17+n(a*256,b*220)*.13+
      n(a*512,b*420)*.08+n(a*1024,b*690)*.05;
    return smooth(.49,.785,f+.055*Math.cos(v*tau*4))*smooth(0,.09,Math.min(v,1-v));
  }
  return u<.92?field(u):mix(field(u),field(u-1),smooth(.92,1,u));
}

export function weatherBudget(quality:Quality,width:number,height:number,altitude:number,pressure=0){
  const tier=quality==='eco'?0:quality==='high'?2:1;
  // Auto follows the renderer's adaptive drawing buffer and its own area cap.
  const scale=Math.min([.38,.54,.75][tier],Math.sqrt([57600,147456,368640][tier]/Math.max(width*height,1)));
  // The target stays resident at the same size during automatic changes.
  const near=quality==='auto'?(pressure>=2?7:pressure===1?10:14):tier===0?8:24;
  const steps=altitude>=181000?0:Math.round(mix(near,4,smooth(42000,170000,altitude)));
  return {tier,steps,width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}

// The public CPU reference is useful for tests and the local directional
// light. Positions are metres in scaled ECEF, z multiplied by a/b.
function voxel(data:Uint8Array,x:number,y:number,z:number){
  const m=cloudSize-1;
  const a=x*cloudSize-.5,b=y*cloudSize-.5,c=z*cloudSize-.5;
  const i=Math.floor(a)&m,j=Math.floor(b)&m,k=Math.floor(c)&m;
  const row=(v:number,w:number)=>{
    const p=(w*cloudSize+v)*cloudSize;
    return mix(data[p+i],data[p+((i+1)&m)],fract(a));
  };
  const layer=(w:number)=>mix(row(j,w),row((j+1)&m,w),fract(b));
  return mix(layer(k),layer((k+1)&m),fract(c))/255;
}
type Point={x:number;y:number;z:number};
export function weatherDensity(bytes:Uint8Array,p:Point,h:number,cover:number,offset:number,rain=0){
  if(h<=cloudBase||h>=cloudTop)return 0;
  const c=Math.cos(tau*offset),s=Math.sin(tau*offset);
  const x=p.x*c+p.y*s,y=p.y*c-p.x*s,z=p.z;
  const n=(scale:number)=>voxel(bytes,x/scale,y/scale,z/scale);
  const f=(h-cloudBase)/(cloudTop-cloudBase);
  const column=smooth(0,.13,f)*(1-smooth(.34,1,f));
  const shape=.53*n(324000)+.30*n(97000)+.17*n(29600);
  return column*smooth(.529,.738,shape+.184*cover+.117*rain-.22*(1-column));
}

export const cloudFunctions=`
uniform highp sampler3D cloudNoise;
uniform vec2 cloudSpin;
uniform int weatherTier;
uniform float localCover;
uniform vec4 localFront;
const float cloudBase=${cloudBase}.;
const float cloudTop=${cloudTop}.;
vec3 windFrame(vec3 p){
  return vec3(mat2(cloudSpin.x,-cloudSpin.y,cloudSpin.y,cloudSpin.x)*p.xy,p.z);
}
float columnAt(float h){
  float t=(h-cloudBase)/(cloudTop-cloudBase);
  return smoothstep(0.,.13,t)*(1.-smoothstep(.34,1.,t));
}
float formation(vec3 p){
  return .53*textureLod(cloudNoise,p/324000.,0.).r+
         .30*textureLod(cloudNoise,p/97000.,0.).r+
         .17*textureLod(cloudNoise,p/29600.,0.).r;
}
float massAt(float column,float shape,float cover){
  return column*smoothstep(.529,.738,shape+.184*cover+.117*localFront.y-.22*(1.-column));
}
// Approximate the solar column at the cloud's most opaque level. Multiplying
// by the remaining height keeps mountain peaks out of their own shadows.
float overcast(vec3 scaledPoint,vec3 solarAxis,float h,float cover){
  float mu=dot(normalize(scaledPoint),solarAxis);
  if(mu<=.012||h>=cloudTop)return 0.;
  float rise=max(0.,3450.-h);
  vec3 q=scaledPoint+solarAxis*(rise/max(.115,mu));
  float local=massAt(columnAt(max(h,3450.)),formation(windFrame(q)),cover);
  return local*smoothstep(.012,.19,mu);
}
`;
