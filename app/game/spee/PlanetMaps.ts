import * as T from 'three';
import {dayAtlas,marble} from './blueMarble.ts';
import {orbitTexture} from './localMedia.ts';
import type { Orbit } from './Orbit.ts';
import { RELIEF_STEP_DEG, planetGrid } from './planetRelief.ts';
import { wrapLongitude } from './geo.ts';
import {PolarSheet} from './antarcticMask.ts';
import {worldOutlines} from './planetShore.ts';

/** Red and green hold positive elevations and bathymetry. Blue and alpha
 * store the east and north slopes, with one texture fetch for all four. */
function reliefTexture(limit:number){
  const data=planetGrid(),stride=Math.round(360/RELIEF_STEP_DEG);
  const skip=stride<=limit?1:stride<=limit*2?2:4;
  const width=stride/skip,height=width/2+1;
  const raw=skip===1?data:new Int16Array(width*height);
  if(skip>1)for(let y=0;y<height;y++)for(let x=0;x<width;x++)raw[y*width+x]=data[(y*stride+x)*skip];
  const bytes=new Uint8ClampedArray(width*height*4);
  const step=111_320*RELIEF_STEP_DEG*skip;
  for(let j=0;j<height;j++) {
    const east=step*Math.max(.015,Math.sin(j*Math.PI/(height-1)));
    for(let i=0;i<width;i++) {
      const k=j*width+i;
      const left=i?k-1:k+width-1,right=i===width-1?k-width+1:k+1;
      const top=k-(j?width:0),bottom=k+(j===height-1?0:width);
      bytes[k*4]=raw[k]*255/9000;
      bytes[k*4+1]=-raw[k]*255/11_000;
      bytes[k*4+2]=128+255*(Math.max(0,raw[left])-Math.max(0,raw[right]))/east;
      bytes[k*4+3]=128+255*(Math.max(0,raw[bottom])-Math.max(0,raw[top]))/step;
    }
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),width,height);
  map.wrapS=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function noiseTexture(){
  let seed=0x53504545;
  const samples=new Uint8Array(256*256);
  for(let i=0;i<samples.length;i++){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    samples[i]=seed&255;
  }
  const map=new T.DataTexture(samples,256,256,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

/** One moving shoreline tile resolves islands smaller than a Blue Marble
 * texel. At the antimeridian draw the neighbouring sheet into the same tile. */
class Shore {
  readonly polar=new PolarSheet();
  private image=document.createElement('canvas');
  readonly map=new T.CanvasTexture(this.image);
  readonly center=new T.Vector2(0,999);
  constructor(){
    this.image.width=this.image.height=1024;
    this.map.flipY=false;
  }
  update(lat:number,lon:number){
    if(Math.abs(wrapLongitude(lon-this.center.x))<3&&Math.abs(lat-this.center.y)<3){
      if(this.polar.update())this.map.needsUpdate=true;
      return;
    }
    this.center.set(lon,lat);
    const ctx=this.image.getContext('2d')!;
    const size=this.image.width;
    ctx.fillStyle='black';ctx.fillRect(0,0,size,size);
    ctx.fillStyle='white';
    const scale=size/16e6;
    const north=(lat+8)*1e6;
    for(const offset of [0,-360,360]) {
      const west=(lon-8+offset)*1e6;
      if(west>180e6||west+16e6< -180e6) continue;
      for(const {bbox,rings} of worldOutlines()) {
        if(bbox[0]>west+16e6||bbox[2]<west||bbox[1]>north||bbox[3]<north-16e6) continue;
        ctx.beginPath();
        for(const ring of rings){
          let x=ring[0],y=ring[1];
          ctx.moveTo((x-west)*scale,(north-y)*scale);
          for(let i=2;i<ring.length;i+=2){
            x+=ring[i]; y+=ring[i+1];ctx.lineTo((x-west)*scale,(north-y)*scale);
          }
          ctx.closePath();
        }
        ctx.fill('evenodd');
      }
    }
    this.polar.start(ctx,lat,lon,16);
    this.map.needsUpdate=true;
  }
}

export class PlanetMaps {
  readonly relief:T.DataTexture;
  readonly shore=new Shore();
  readonly day:T.Texture;
  readonly night:T.Texture;
  readonly noise:T.Texture;
  private readonly daylight?:ReturnType<typeof dayAtlas>;
  constructor(private borrowed?:Orbit['bayMaps'],limit=4096){
    this.relief=reliefTexture(limit);
    if(borrowed)this.day=borrowed.day;
    else{
      this.daylight=dayAtlas(limit);
      this.day=this.daylight.map;
    }
    this.night=borrowed?.night??orbitTexture('night-2012.png');
    this.noise=borrowed?.noise??noiseTexture();
  }
  refine(span:number){this.daylight?.refine(span);}
  dispose(){
    if(!this.borrowed){
      marble.close();
      this.day.dispose();this.night.dispose();this.noise.dispose();
    }
    this.relief.dispose();
    this.shore.polar.cancel();this.shore.map.dispose();
  }
}
