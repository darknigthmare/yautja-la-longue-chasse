import * as T from 'three';
import atlas from './data/sols.json' with {type:'json'};
import {hasReliefFiles,reliefBytes} from './localMedia.ts';
import {bed} from './earthFloor.ts';

type Page=typeof atlas.files[number];
type Read=(p:Page,signal:AbortSignal,width:number)=>Promise<ImageBitmap>;
type Request={page:Page;abort:AbortController;width:number};
type Picture=Request&{image:ImageBitmap};
type Resident=Picture&{texture:T.Texture;alpha:number};
type Ring={geometry:T.BufferGeometry;step:number};
export const floorSources=atlas.files;
export const floorCredit=atlas.credit+' · '+atlas.license;
const {width}=atlas;
const sides=['bed0','bed1','bed2'];
const file=(id:number)=>atlas.files[id-1];
const available=()=>hasReliefFiles()&&typeof createImageBitmap==='function';

async function unpack(p:Page,signal:AbortSignal,size:number){
  const media=await reliefBytes(p,signal);
  signal.throwIfAborted();
  const options:ImageBitmapOptions={premultiplyAlpha:'none',colorSpaceConversion:'none'};
  if(size<width){
    options.resizeWidth=size;options.resizeHeight=2*size;options.resizeQuality='high';
  }
  return createImageBitmap(media,options);
}

export function bedUniforms(fallback:T.Texture){
  return {
    bed0:{value:fallback},bed1:{value:fallback},bed2:{value:fallback},
    bedIds:{value:new T.Vector3(-1,-1,-1)},bedAlpha:{value:new T.Vector3()},
    bedMetres:{value:new T.Vector3(1,1,1)},bedMean:{value:new T.Vector3(1,1,1)},
  };
}

/** Reuse the metre grid already on the CPU. Sampling the rings in every
 * direction avoids both a second world query and a camera-dependent cache. */
export function demand(rings:Map<number,Ring>,first:number,x:number,z:number){
  const weights=new Float32Array(atlas.files.length+1);
  // Two rings at the eye, one wider ring. No allocation inside the loops.
  for(const delta of [0,1,3]){
    const r=rings.get(first+delta);
    if(!r||r.step>16)continue;
    const a=r.geometry.attributes,pts=a.gridPoint.array,flags=a.soilFlags.array;
    const stride=delta===0?2:4;
    for(let n=0;n<pts.length;n+=2*stride){
      const id=flags[n]&127;
      if(id===0||id>=weights.length)continue;
      const dx=pts[n]-x,dz=pts[n+1]-z,d2=dx*dx+dz*dz;
      if(d2<180**2)weights[id]+=1/(6+d2);
    }
  }
  const ids:number[]=[];
  for(let id=1;id<weights.length;id++)if(weights[id]>0)ids.push(id);
  ids.sort((a,b)=>weights[b]-weights[a]);
  // One companion texture for exposed earth in the gaps. A mapped
  // neighbour takes priority over this cosmetic secondary material.
  switch(ids[0]){
    case bed.straw:case bed.steppe:case bed.pasture:
      if(!ids.includes(bed.loam))ids.push(bed.loam);
      break;
    case bed.moss:case bed.marsh:
      if(!ids.includes(bed.litter))ids.push(bed.litter);
      break;
    case bed.stone:case bed.laterite:case bed.crust:
      if(!ids.includes(bed.scree))ids.push(bed.scree);
      break;
  }
  return ids;
}

/** Three texture units, one fetch/decode at a time. A decoded image
 * waits until an update to become visible. Stale promises can only close
 * their own bitmaps, even after a return to the same part of Earth. */
export class EarthBeds{
  private readonly slots:(Resident|undefined)[]=[undefined,undefined,undefined];
  private request?:Request;
  private decoding=false;
  private waiting?:Picture;
  private retry=new Map<number,number>();
  private priorities:number[]=[];
  private key?:Ring;
  private next=0;
  private seconds=0;
  private u:Record<string,T.IUniform>;
  private fallback:T.Texture;
  private limit=0;
  private side=0;
  private errors=0;
  private reads=0;
  private live=true;
  private enabled:boolean;
  private read:Read;
  constructor(material:T.ShaderMaterial,read:Read=unpack){
    this.read=read;
    this.u=material.uniforms;
    this.fallback=this.u.noiseMap.value;
    this.enabled=read!==unpack||available();
  }
  status(){
    const ids=this.slots.map(s=>s?.page.id??0).filter(Boolean);
    const bytes=8*this.side*this.side;
    return {ids,reads:this.reads,errors:this.errors,loading:this.request?.page.id??0,pending:this.waiting?.page.id??0,
      limit:this.limit,bitmapBytes:bytes*(ids.length+Number(!!this.waiting)),gpuBytes:Math.ceil(bytes*4/3)*ids.length};
  }
  private release(i:number){
    const slot=this.slots[i];
    if(!slot)return;
    this.u[sides[i]].value=this.fallback;
    this.u.bedIds.value.setComponent(i,-1);
    this.u.bedAlpha.value.setComponent(i,0);
    slot.texture.dispose();
    slot.image.close();
    this.slots[i]=undefined;
  }
  private cancel(){
    this.request?.abort.abort();
    this.request=undefined;
    this.waiting?.image.close();
    this.waiting=undefined;
  }
  clear(){
    this.cancel();
    for(let i=0;i<3;i++)this.release(i);
    this.priorities=[];this.key=undefined;this.next=0;this.side=this.limit=0;
  }
  dispose(){this.live=false;this.clear();this.retry.clear();}
  update(rings:Map<number,Ring>,first:number,x:number,z:number,agl:number,dt:number,budget:number){
    if(!this.enabled||!this.live)return;
    if(agl>460||budget<1){
      if(this.side)this.clear();
      return;
    }
    const key=rings.get(first);
    this.seconds+=Math.min(.1,Math.max(0,dt));
    if(this.key!==key||this.seconds>=this.next||!this.next||this.limit!==budget){
      this.priorities=demand(rings,first,x,z);
      this.key=key;this.next=this.seconds+.18;
    }
    this.draw(this.priorities,budget,dt);
  }
  /** Also used by the streaming checks with explicit coverage priorities. */
  draw(target:readonly number[],budget:number,dt:number){
    if(!this.live||!this.enabled)return;
    const cap=Math.min(3,Math.max(0,Math.floor(budget))),size=cap===1?width/2:width;
    if(!cap){this.clear();return;}
    if(this.side&&this.side!==size)this.clear();
    this.limit=cap;this.side=size;
    const now=performance.now();
    const wanted=target.filter(id=>file(id)&&(this.retry.get(id)??0)<=now).slice(0,cap);
    const transfer=this.request??this.waiting;
    if(transfer&&!wanted.includes(transfer.page.id))this.cancel();
    const speed=Math.min(.1,Math.max(0,dt))/.52;
    let count=0;
    for(let i=0;i<this.slots.length;i++){
      const s=this.slots[i];if(!s)continue;
      const keep=wanted.includes(s.page.id);
      s.alpha=keep?Math.min(1,s.alpha+speed):Math.max(0,s.alpha-speed);
      if(!keep&&(!s.alpha||count>=cap)){this.release(i);continue;}
      this.u.bedAlpha.value.setComponent(i,T.MathUtils.smoothstep(s.alpha,0,1));count++;
    }
    if(count>cap)for(let i=this.slots.length-1;i>=0&&count>cap;i--){
      const s=this.slots[i];
      if(s&&!wanted.includes(s.page.id)){this.release(i);count--;}
    }
    if(this.waiting&&count<cap){
      const i=this.slots.findIndex(s=>!s),p=this.waiting;
      const texture=new T.Texture(p.image);
      texture.name=p.page.name;texture.flipY=false;
      texture.anisotropy=cap===3?4:2;
      texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true;
      this.slots[i]={...p,texture,alpha:0};
      this.u[sides[i]].value=texture;
      this.u.bedIds.value.setComponent(i,p.page.id);
      this.u.bedMetres.value.setComponent(i,p.page.millimetres*.001);
      this.u.bedMean.value.setComponent(i,p.page.mean/255);
      this.waiting=undefined;
    }
    if(this.request||this.waiting||this.decoding)return;
    const next=wanted.find(id=>!this.slots.some(s=>s?.page.id===id));
    if(!next)return;
    const task={page:file(next),abort:new AbortController(),width:size};
    this.request=task;this.reads++;this.decoding=true;
    this.read(task.page,task.abort.signal,task.width).then(image=>{
      if(this.request!==task){image.close();return;}
      if(image.width!==size||image.height!==2*size){
        image.close();throw Error('Dimensions de sol incorrectes');
      }
      this.request=undefined;
      this.waiting={...task,image};
      this.retry.delete(next);
    }).catch(()=>{
      if(this.request!==task)return;
      this.request=undefined;this.errors++;
      this.retry.set(next,performance.now()+30000);
    }).finally(()=>{this.decoding=false;});
  }
}
