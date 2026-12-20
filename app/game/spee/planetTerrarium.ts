import {wrapLongitude} from './geo.ts';
import type {DemPosition} from './planetDemWindow.ts';
import type {DemDetail} from './planetDEM.ts';

// Public Mapzen terrain on AWS, zoom 12. Coordinates describe pixel centres.
// The spacing of these pixels is not the accuracy of the contributing DEM.
const zoom=12,n=2**zoom,size=256,side=2*size,mercatorLimit=85.0511287798066;
const missing=-32768,fade=24,rad=Math.PI/180;
const xOf=(lon:number)=>n*(180+wrapLongitude(lon))/360;
const yOf=(lat:number)=>n*(1-Math.asinh(Math.tan(lat*rad))/Math.PI)*.5;
type ReadTile=(x:number,y:number,signal:AbortSignal)=>Promise<Float32Array>;
type Mosaic={x:number;y:number;heights:Float32Array;distances:Uint8Array;count:number};

export function decodeTerrarium(rgba:Uint8ClampedArray) {
  if(rgba.length!==4*size*size)throw new RangeError('Tuile Terrarium incomplète');
  const heights=new Float32Array(size*size);
  for(let i=0,k=0;i<heights.length;i++,k+=4){
    const value=rgba[k]*256+rgba[k+1]+rgba[k+2]/256-32768;
    heights[i]=rgba[k+3]===255&&value>=-12000&&value<=9500?value:missing;
  }
  return heights;
}

async function readTerrarium(x:number,y:number,signal:AbortSignal) {
  const url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+zoom+'/'+x+'/'+y+'.png';
  const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',mode:'cors'});
  if(!response.ok||!response.body)throw Error('Tuile Mapzen indisponible');
  const reader=response.body.getReader(),pieces:Uint8Array<ArrayBuffer>[]=[];
  let length=0;
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      length+=value.byteLength;
      if(length>524288){await reader.cancel();throw RangeError('Image Mapzen trop volumineuse');}
      pieces.push(new Uint8Array(value));
    }
  } finally {reader.releaseLock();}
  const blob=new Blob(pieces,{type:'image/png'});
  // Reject an unexpected size before decoding, including highly compressed
  // images whose byte count alone does not bound the decoded buffer.
  const header=new DataView(await blob.slice(0,24).arrayBuffer());
  if(header.byteLength!==24||header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a||
    header.getUint32(12)!==0x49484452||header.getUint32(16)!==size||header.getUint32(20)!==size){
    throw RangeError('Image Terrarium invalide');
  }
  const image=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  try {
    const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(size,size):document.createElement('canvas');
    canvas.width=size;canvas.height=size;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    if(!context||!('drawImage' in context)||image.width!==size||image.height!==size)throw RangeError('Tuile Mapzen invalide');
    context.drawImage(image,0,0);
    return decodeTerrarium(context.getImageData(0,0,size,size).data);
  } finally {image.close();}
}

// A single mosaic gives one bilinear surface through all four tiles. Blend
// back to the permanent survey at missing samples and around its perimeter.
function assemble(x:number,y:number,tiles:(Float32Array|undefined)[]):Mosaic|null {
  const count=tiles.filter(Boolean).length;
  if(!count)return null;
  const heights=new Float32Array(side*side).fill(missing),distances=new Uint8Array(heights.length);
  tiles.forEach((tile,index)=>{
    if(!tile)return;
    const offset=(index%2)*size+(index>>1)*size*side;
    for(let j=0;j<size;j++)heights.set(tile.subarray(j*size,(j+1)*size),offset+j*side);
  });
  for(let i=0;i<heights.length;i++){
    distances[i]=heights[i]===missing?0:Math.min(fade,
      i%side?distances[i-1]+1:0,i>=side?distances[i-side]+1:0);
  }
  for(let i=heights.length-1;i>=0;i--){
    distances[i]=Math.min(distances[i],
      (i+1)%side?distances[i+1]+1:0,i+side<heights.length?distances[i+side]+1:0);
  }
  return {x,y,count,heights,distances};
}

function sample(m:Mosaic,lat:number,lon:number):DemDetail|null {
  if(!Number.isFinite(lat)||Math.abs(lat)>=mercatorLimit||!Number.isFinite(lon))return null;
  const u=((xOf(lon)-m.x+n)%n)*size-.5,v=(yOf(lat)-m.y)*size-.5;
  if(u<0||u>=side-1||v<0||v>=side-1)return null;
  const x=Math.floor(u),y=Math.floor(v),fx=u-x,fy=v-y;
  let weighted=0,valid=0,confidence=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const index=(y+j)*side+x+i;
    if(m.heights[index]===missing)continue;
    const w=(j?fy:1-fy)*(i?fx:1-fx);
    weighted+=m.heights[index]*w;
    valid+=w;
    confidence+=m.distances[index]*w;
  }
  if(!valid||!confidence)return null;
  const t=confidence/fade;
  return {height:weighted/valid,weight:t*t*(3-2*t),
    resolutionM:Math.round(Math.cos(lat*rad)*40075016.686/(size*n)),source:'Mapzen'};
}

export function createTerrarium(read:ReadTile=readTerrarium,now=()=>performance.now()){
  const cache=new Map<number,Float32Array>();
  let active:Mosaic|null=null;
  let pending:Mosaic|null|undefined;
  let loading=false,enabled=false,revision=0,errors=0;
  let request='',earliest=0,retryAt=0;
  let controller:AbortController|undefined;
  function cancel(){
    controller?.abort();
    controller=undefined;
    request='';
    pending=undefined;
  }
  function toggle(value:boolean){
    if(value===enabled)return;
    cancel();
    enabled=value;
    cache.clear();
    errors=0;
    retryAt=0;
  }

  async function load(x:number,y:number,key:string) {
    loading=true;
    const owner=controller=new AbortController();
    const timeout=setTimeout(()=>owner.abort(),8000);
    const results:(Float32Array|undefined)[]=new Array(4);
    let next=0;
    async function worker(){
      while(next<4&&!owner.signal.aborted){
        const i=next++,tx=(x+i%2+n)%n,ty=y+(i>>1);
        if(ty<0||ty>=n)continue;
        const id=ty*n+tx;
        let tile=cache.get(id);
        if(tile)cache.delete(id);
        else {
          try {tile=await read(tx,ty,owner.signal);}
          catch {continue;}
          if(owner.signal.aborted||tile.length!==size*size)continue;
        }
        if(cache.size>=12)cache.delete(cache.keys().next().value!);
        cache.set(id,tile);
        results[i]=tile;
      }
    }
    try {
      await Promise.all([worker(),worker()]);
      if(request!==key||controller!==owner)return;
      pending=assemble(x,y,results);
      const expected=(y<0||y+1>=n)?2:4;
      errors=expected-(pending?.count??0);
      if(errors)earliest=retryAt=now()+30000;
    } finally {
      clearTimeout(timeout);
      loading=false;
      controller=undefined;
    }
  }

  function update(p:DemPosition){
    if(p.onFoot||p.landing)return false;
    if(!enabled||p.agl>30000||Math.abs(p.lat)>=mercatorLimit){
      if(request)cancel();
      if(!active)return false;
      active=null;
      revision++;
      return true;
    }
    const x=(Math.floor(xOf(p.lon)-.5)+n)%n,y=Math.floor(yOf(p.lat)-.5);
    const key=x+'/'+y;
    if(request!==key){
      cancel();
      request=key;
      earliest=now()+350;
    }
    if(pending!==undefined){
      const changed=!!active||!!pending;
      active=pending;
      pending=undefined;
      if(changed)revision++;
      return changed;
    }
    if(!loading&&now()>=Math.max(earliest,retryAt)){
      earliest=Infinity;
      void load(x,y,key);
    }
    return false;
  }
  return {
    toggle,update,revision:()=>revision,
    sample:(lat:number,lon:number)=>active&&sample(active,lat,lon),
    hasData:()=>!!active,
    status:()=>({online:enabled,tiles:active?.count??0,cached:cache.size,loading,pending:pending!==undefined,errors}),
  };
}
