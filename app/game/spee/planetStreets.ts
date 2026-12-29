import {clearOf,DistrictPreview} from './estimatedStream.ts';
import {estimatedRegions} from './streamedRegions.ts';
import {DistrictBuildings} from './earthBuildings.ts';
import {earthBudget,type EarthBudget,type ReleaseMapSlot} from './earthBudget.ts';
import {mapFetch,mapBytes} from './mapCache.ts';
import {advanceGeo} from './planetGeodesy.ts';
import {noteTile,streamedRegions,type Survey} from './streamedRegions.ts';
import {streamVectorTile,vectorCell,vectorLimit,vectorTileName} from './planetVector.ts';

const limit=9,cacheLimit=3,walkLimit=30;
type Position={lat:number;lon:number;agl:number;speed:number;course?:number;onFoot:boolean;ship?:{lat:number;lon:number}|null;landing:boolean;auto:boolean;target:{lat:number;lon:number}|null};
type Request={key:string;x:number;y:number;z:number};
const endpoint='https://tiles.openfreemap.org/planet';
const credits='© OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors · ODbL 1.0';
export {credits as streetCredits};

const bytes=(stream:ReadableStream<Uint8Array>|null,max=vectorLimit)=>mapBytes(stream,max);

export function streetFiles(files:ArrayLike<File>){
  const found=new Map<string,File>();
  for(let i=0;i<files.length;i++){
    const file=files[i];
    const tile=/(?:^|\/)(1[4-7])[-/](\d{1,6})[-/](\d{1,6})(?:\.vector)?\.(?:pbf|mvt)(?:\.gz)?$/i.exec(file.webkitRelativePath||file.name);
    if(!tile)continue;
    const z=+tile[1],x=+tile[2],y=+tile[3],side=2**z;
    if(x>=side||y>=side)continue;
    if(file.size>vectorLimit)throw RangeError('Tuile de plus de 4 Mio');
    const key=vectorTileName(x,y,z);
    if(found.has(key))throw RangeError('Tuile en double · '+key);
    found.set(key,file);
  }
  if(!found.size)throw RangeError('Fichiers attendus au format z-x-y.pbf ou z/x/y.mvt · niveaux 14 à 17');
  return found;
}

async function remote(url:string,signal:AbortSignal,max=vectorLimit,fresh=false){
  const r=await mapFetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'},{fresh});
  if(!r.ok)throw Error('Service de voirie indisponible');
  return bytes(r.body,max);
}
async function onlineSource(signal:AbortSignal){
  const catalog=JSON.parse(new TextDecoder().decode(await remote(endpoint,signal,262144,true)));
  const pattern=catalog?.tiles?.[0];
  if(typeof pattern!=='string'||new URL(pattern).origin!=='https://tiles.openfreemap.org'||
    !['{z}','{x}','{y}'].every(t=>pattern.includes(t)))throw Error('Catalogue OSM absent');
  return pattern;
}

export function streetWindow(lat:number,lon:number,z=14){
  const side=2**z,point=vectorCell(lat,lon,z);
  const items:Request[]=[];
  if(!point)return items;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const x=(Math.floor(point.x)+side+i)%side,y=Math.floor(point.y)+j;
    if(y>=0&&y<side)items.push({x,y,z,key:vectorTileName(x,y,z)});
  }
  const distance=(t:Request)=>{
    const dx=Math.abs(t.x+.5-point.x);
    return Math.hypot(Math.min(dx,side-dx),t.y+.5-point.y);
  };
  return items.sort((a,b)=>distance(a)-distance(b));
}

export class StreetStream {
  private readonly budget?:EarthBudget;
  private readonly buildings?:DistrictBuildings;
  private readonly preview?:DistrictPreview;
  constructor(budget?:EarthBudget,buildings?:DistrictBuildings,preview?:DistrictPreview){
    this.budget=budget;this.buildings=buildings;this.preview=preview;
  }
  private retry=0;
  private stableAt=0;
  private files=new Map<string,File>();
  private mode:'world'|'local'|'off'='off';
  private active=new Map<string,AbortController>();
  private waiting=new Map<string,Survey>();
  private failed=new Set<string>();
  private pattern='';
  private focus='';
  private queue:Request[]=[];
  // One retired column of the 3×3 window, outside collision ownership.
  // The decoder bounds each survey, less for small machines.
  private readonly retired=new Map<string,Survey>();
  private readonly totals={requested:0,committed:0,evicted:0,aborted:0,reused:0};
  private zoom=14;
  private levels=[14];
  private fresh=false;
  private wake=0;
  private failures=0;
  private unavailable=false;

  get metrics(){
    const queued=this.queue.filter(t=>!this.failed.has(t.key)&&!this.active.has(t.key)&&
      !this.waiting.has(t.key)&&!streamedRegions.has(t.key)).length;
    return {...this.totals,zoom:this.zoom,waiting:this.waiting.size,queued,limit,active:this.active.size,
      cached:this.retired.size,cacheLimit,resident:streamedRegions.size};
  }

  estimateStatus(){return this.preview?.status();}
  buildingStatus(){return this.buildings?.status();}
  status(){
    return {mode:this.mode,files:this.files.size,loaded:streamedRegions.size,loading:this.active.size,
      errors:this.failed.size,unavailable:this.unavailable};
  }
  select(files:'world'|ArrayLike<File>|null){
    const indexed=files&&files!=='world'?streetFiles(files):new Map<string,File>();
    for(const a of this.active.values())a.abort();
    this.buildings?.close();
    this.preview?.suspend();
    this.retired.clear();
    this.levels=indexed.size?[...new Set(Array.from(indexed.keys(),key=>Number(key.slice(0,2))))].sort((a,b)=>b-a):[14];
    this.zoom=this.levels[0];
    this.files=indexed;
    this.mode=files==='world'?'world':files?'local':'off';
    this.active.clear();this.waiting.clear();this.failed.clear();
    this.queue=[];this.pattern='';this.focus='';this.fresh=true;
    this.failures=0;this.wake=0;this.retry=0;this.stableAt=0;this.unavailable=false;
  }
  close(){
    this.select(null);this.preview?.close();this.totals.evicted+=streamedRegions.size;streamedRegions.forEach(d=>noteTile(d,-1));streamedRegions.clear();this.fresh=false;
  }

  private async load(item:Request,release?:ReleaseMapSlot){
    let result:Parameters<ReleaseMapSlot>[0]='cancelled';
    const {x,y,z,key}=item;
    const c=new AbortController();
    this.active.set(key,c);
    this.totals.requested++;
    c.signal.addEventListener('abort',()=>{this.totals.aborted++;},{once:true});
    const timer=setTimeout(()=>c.abort(),12000);
    try{
      const file=this.files.get(key);
      let raw:Uint8Array;
      if(file)raw=new Uint8Array(await file.arrayBuffer());
      else if(this.mode==='world'){
        const pattern=this.pattern||await onlineSource(c.signal);
        if(c.signal.aborted)return;
        this.pattern=pattern;
        raw=await remote(pattern.replace('{z}','14').replace('{x}',String(x)).replace('{y}',String(y)),c.signal);
      }else return;
      if(raw[0]===31&&raw[1]===139){
        raw=await bytes(new Blob([new Uint8Array(raw)]).stream().pipeThrough(new DecompressionStream('gzip')));
      }
      if(c.signal.aborted)return;
      const data=await streamVectorTile({x,y,z},raw,c.signal,undefined,undefined,!!this.budget?.limited);
      if(c.signal.aborted||this.active.get(key)!==c)return;
      // A world tile without any water layer is all land.
      data.hydro??=this.mode==='world';
      this.waiting.set(key,data);
      this.failures=0;result='ok';
    }catch{
      if(this.active.get(key)===c){
        this.failed.add(key);result='failed';
        if(this.mode==='world')this.retry=performance.now()+(this.budget?.offline?5000:30000);
        if(this.mode==='world'&&(!this.pattern||!this.budget?.offline&&++this.failures>=3))this.unavailable=true;
      }
    }finally{
      clearTimeout(timer);release?.(result,performance.now());
      if(this.active.get(key)===c)this.active.delete(key);
    }
  }

  // A preloaded survey is never a collider. During a landing we neither
  // swap the committed neighbourhood nor evict the ground beneath the pilot.
  suspend(){
    this.buildings?.suspend();this.preview?.suspend();
    for(const c of this.active.values())c.abort();
    this.active.clear();this.waiting.clear();this.queue=[];this.focus='';
  }

  // Commit one decoded tile at a frame boundary. No callback mutates live
  // collision data, including when a read completes during a landing.
  update(f:Position){
    if(f.landing)return false;
    // On foot the world still comes in ahead, but never under the walker, and nothing leaves:
    // the ship and the way back stand on the tiles already there.
    const walking=f.onFoot;
    let changed=false;
    const target=f.auto&&f.target;
    const world=this.mode==='world',now=performance.now();
    if(world)this.preview?.read(target||f,target?0:f.agl,now);
    // A ground save resumed without surveys must not acquire a different
    // river bed underfoot. Only dry reconstructions can resume early.
    if(this.fresh&&walking&&world&&this.preview&&!streamedRegions.size){
      return this.preview.step(f,streetWindow(f.lat,f.lon),this.waiting,true,true);
    }
    if(this.fresh&&!walking){
      this.totals.evicted+=streamedRegions.size;
      changed=streamedRegions.size>0;
      streamedRegions.forEach(d=>noteTile(d,-1));
      streamedRegions.clear();
      if(!world&&this.preview?.clear())changed=true;
      this.fresh=false;
    }
    if(this.mode==='off'||this.fresh||!walking&&f.agl<12||walking&&!world)return changed;
    const full=walking&&streamedRegions.size>=walkLimit;
    // In orbit only the chosen destination matters. The complete 360°
    // neighbourhood becomes useful during the final descent.
    if(world&&f.agl>30000&&!target){
      if(this.focus)this.suspend();
      return changed;
    }
    const count=!world?limit:f.agl>30000?1:f.agl>8500?3:limit;
    if(world&&this.retry&&now>=this.retry){
      this.failed.clear();this.unavailable=false;this.retry=0;
      if(this.failures>=3)this.pattern='';
      this.failures=0;
    }
    const flying=!target&&f.speed>=24&&f.speed<1500&&f.agl<8500&&Number.isFinite(f.course);
    if(!target&&!flying&&f.speed>350){
      if(world&&this.focus)this.suspend();
      return changed;
    }
    const p=target||(flying?advanceGeo(f,f.course!,Math.min(1200,f.speed*1.6)):f);
    const address=(p:{lat:number;lon:number},z:number)=>{
      const c=vectorCell(p.lat,p.lon,z);
      return c?vectorTileName(Math.floor(c.x),Math.floor(c.y),z):'polar';
    };
    // Never stack two zooms over the same ground. Read the finest locally
    // available centre tile, keeping OpenFreeMap on its native level 14.
    const z=this.levels.length===1?this.levels[0]:
      this.levels.find(level=>this.files.has(address(target||f,level)))??this.zoom;
    this.zoom=z;
    const here=address(f,z),ahead=address(p,z);
    const focus=(target?'guide':walking?'foot':'flight')+count+':'+here+'>'+ahead;
    if(focus!==this.focus){
      this.focus=focus;
      if(world&&this.budget)this.stableAt=now+(flying?85:count===1?420:190);
      // Preserve the tile under the ship when guidance changes destination.
      // During manual flight, read the current tile and then the forward
      // corridor. Keep the nine-tile cap, including across longitude 180°.
      const current=streetWindow(f.lat,f.lon,z),next=streetWindow(p.lat,p.lon,z);
      const order=here===ahead?next:target
        ?[...next.slice(0,1),...current.slice(0,1),...current.filter(t=>streamedRegions.has(t.key)).slice(0,2),...next]
        :[...current.slice(0,1),...next.slice(0,1),...current,...next];
      const unique=new Map(order.map(t=>[t.key,t]));
      this.queue=Array.from(unique.values()).filter(t=>this.mode==='world'||this.files.has(t.key)).slice(0,count);
      const keep=new Set(this.queue.map(t=>t.key));
      for(const [key,c] of this.active)if(!keep.has(key)){c.abort();this.active.delete(key);}
      for(const key of this.waiting.keys())if(!keep.has(key))this.waiting.delete(key);
      for(const key of this.failed)if(!keep.has(key))this.failed.delete(key);
      // Restore cached reads first so the outgoing column cannot evict
      // the returning one. Publication remains capped at one per frame.
      for(const key of keep){
        const cached=this.retired.get(key);
        if(cached){
          this.waiting.set(key,cached);
          this.retired.delete(key);
          this.totals.reused++;
        }
      }
      for(const [key,data] of streamedRegions)if(!walking&&!keep.has(key)){
        streamedRegions.delete(key);
        this.totals.evicted++;
        noteTile(data,-1);
        this.retired.set(key,data);
        if(this.retired.size>cacheLimit)this.retired.delete(this.retired.keys().next().value!);
        changed=true;
      }
    }
    const ready=!full&&this.queue.find(t=>{
      const data=this.waiting.get(t.key);
      if(!data)return false;
      if(walking)return clearOf(data,f);
      return !estimatedRegions.has(t.key)||f.agl>=260||clearOf(data,f,150);
    });
    if(ready){
      const {key}=ready;
      this.preview?.remove(key);
      this.totals.committed++;
      noteTile(this.waiting.get(key),1);
      streamedRegions.set(key,this.waiting.get(key)!);this.waiting.delete(key);changed=true;
    }
    if(world&&this.buildings&&!walking){
      const eligible=!!target||f.agl<8500&&f.speed<180;
      if(this.buildings.update(eligible?this.queue:[],now,!changed,now>=this.stableAt))changed=true;
    }
    if(world&&this.preview){
      // Give a healthy MVT provider first refusal. A disconnected pilot
      // does not have to wait for the public catalogue to time out.
      const need=!!target||f.agl<8500&&f.speed<180;
      const start=need&&(!!this.budget?.offline&&!this.budget.replay||this.unavailable||now>this.stableAt+1050);
      if(this.preview.step(f,this.queue,this.waiting,start,!changed))changed=true;
    }
    if(full)return changed;
    // Only one catalog fetch. Failed tiles retry after a quiet interval.
    if(this.active.size<(world&&!this.pattern?1:2)&&!this.unavailable&&now>=this.wake&&now>=this.stableAt){
      const next=this.queue.find(t=>!this.failed.has(t.key)&&!this.active.has(t.key)&&
        !this.waiting.has(t.key)&&!streamedRegions.has(t.key));
      if(next){
        const release=world?this.budget?.take('streets',now,true):undefined;
        if(world&&this.budget&&!release)return changed;
        if(world)this.wake=now+220;
        void this.load(next,release);
      }
    }
    return changed;
  }
}
export const planetStreets=new StreetStream(earthBudget,new DistrictBuildings(earthBudget),new DistrictPreview(earthBudget));
