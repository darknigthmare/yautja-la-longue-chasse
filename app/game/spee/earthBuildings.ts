import type {EarthBudget,ReleaseMapSlot} from './earthBudget.ts';
import {streamedRegions,noteTile,type Survey} from './streamedRegions.ts';
import {retainTunnels} from './tunnelSurvey.ts';
import {overtureArchive} from './overtureArchive.ts';
import {streamVectorTile} from './planetVector.ts';

export const buildingCredit='© OpenStreetMap contributors, Overture Maps Foundation · ODbL 1.0';
type Lot=Survey['buildings'][number];
type Tile={x:number;y:number;z:number;key:string};
type XY=[number,number];
type Box={x0:number;x1:number;y0:number;y1:number};
type Feature=Box & {ring:XY[];radius:number;road:boolean};
const bounds=(ring:XY[],r=0):Box=>{
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const [x,y] of ring){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  return {x0:x0-r,x1:x1+r,y0:y0-r,y1:y1+r};
};
function inside([x,y]:XY,ring:XY[]){
  let hit=false;
  for(let i=0,k=ring.length-1;i<ring.length;k=i++){
    const [a,b]=ring[k],[c,d]=ring[i];
    if((b>y)!==(d>y)&&x<a+(y-b)*(c-a)/(d-b))hit=!hit;
  }
  return hit;
}
function distance([x,y]:XY,[a,b]:XY,[c,d]:XY){
  const u=c-a,v=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/Math.max(.0001,u*u+v*v)));
  return (x-a-u*t)**2+(y-b-v*t)**2;
}
function side([a,b]:XY,[c,d]:XY,[x,y]:XY){
  return (x-a)*(d-b)-(y-b)*(c-a);
}
function crosses(a:XY,b:XY,c:XY,d:XY){
  return side(a,b,c)*side(a,b,d)<-.00001&&side(c,d,a)*side(c,d,b)<-.00001;
}
function intersects(box:Box,polygon:XY[],old:Feature){
  if(old.x0>box.x1||old.x1<box.x0||old.y0>box.y1||old.y1<box.y0)return false;
  const line=old.ring;
  // Never run an unbounded quadratic comparison for a large station.
  if(polygon.length*line.length>8192)return true;
  if(!old.road){
    const overlap=Math.min(box.x1,old.x1)-Math.max(box.x0,old.x0);
    const depth=Math.min(box.y1,old.y1)-Math.max(box.y0,old.y0);
    if(Math.min(overlap,depth)<.18)return false;
    if(inside([(box.x0+box.x1)/2,(box.y0+box.y1)/2],line)||
      inside([(old.x0+old.x1)/2,(old.y0+old.y1)/2],polygon)||inside(polygon[0],line))return true;
  }
  if(inside(line[0],polygon))return true;
  for(let i=0,k=polygon.length-1;i<polygon.length;k=i++){
    const a=polygon[k],b=polygon[i];
    for(let j=old.road?1:0,n=old.road?0:line.length-1;j<line.length;n=j++){
      if(crosses(a,b,line[n],line[j]))return true;
      if(old.road&&Math.min(distance(a,line[n],line[j]),distance(line[n],a,b),distance(line[j],a,b))<old.radius**2)return true;
    }
  }
  return false;
}

/** Add only genuinely unrepresented lots. Primary OSM keeps every wall,
 * public door, bridge, cut, station, monument, square and water polygon.
 * Auxiliary geometry never replaces it or runs a wall across a street. */
export function* infill(main:Survey,extra:Survey,room=8000){
  if(main.bounds.some((v,i)=>Math.abs(extra.bounds[i]-v)>1e-8))throw RangeError('Secteurs de bâti différents');
  const [lon,lat]=main.origin,kx=111320*Math.cos(lat*Math.PI/180);
  const local=(p:number[]):XY=>[(p[0]-lon)*kx,(p[1]-lat)*111320];
  const grid=new Map<number,Feature[]>(),large:Feature[]=[];
  const project=(b:Box)=>[Math.floor(b.x0/32),Math.floor(b.x1/32),Math.floor(b.y0/32),Math.floor(b.y1/32)];
  function add(points:number[][],radius=0){
    if(points.length<2)return;
    const ring=points.map(local),box=bounds(ring,radius);
    const entry={...box,ring,radius,road:radius>0};
    const [a,b,c,d]=project(box);
    if((b-a+1)*(d-c+1)>288){large.push(entry);return;}
    for(let y=c;y<=d;y++)for(let x=a;x<=b;x++){
      const index=y*512+x;
      let list=grid.get(index);
      if(!list)grid.set(index,list=[]);
      list.push(entry);
    }
  }
  let counter=0;
  for(const items of [main.buildings,main.water,main.squares??[]])for(const record of items){
    if(++counter%112===0)yield;
    add(record.ring);
  }
  for(const road of main.roads){
    if(++counter%112===0)yield;
    add(road.line,Math.min(10,Math.max(.6,(road.width??4)*.43)));
  }
  const accepted:Lot[]=[];
  const checked=new Set<Feature>();
  let vertices=0;
  next:for(const lot of extra.buildings){
    if(++counter%24===0)yield;
    if(accepted.length>=room||vertices+lot.ring.length>64000)break;
    if(lot.ring.length<3||lot.ring.length>768||lot.mouth||lot.hidden)continue;
    const ring=lot.ring.map(local),box=bounds(ring);
    if(Math.min(box.x1-box.x0,box.y1-box.y0)<.85)continue;
    const [a,b,c,d]=project(box);
    if((b-a+1)*(d-c+1)>512)continue;
    for(const f of large)if(intersects(box,ring,f))continue next;
    checked.clear();
    for(let y=c;y<=d;y++)for(let x=a;x<=b;x++)for(const f of grid.get(y*512+x)??[]){
      if(checked.has(f))continue;
      if(intersects(box,ring,f))continue next;
      checked.add(f);
    }
    vertices+=lot.ring.length;
    accepted.push({...lot,id:'ovt/'+lot.id});
    add(lot.ring);
  }
  if(!accepted.length)return main;
  const result={...main,buildings:main.buildings.concat(accepted)};
  retainTunnels(main,result);
  return result;
}

async function yieldFrame(){
  const scheduler=(globalThis as typeof globalThis & {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  if(scheduler?.yield)await scheduler.yield();
  else await new Promise<void>(resolve=>setTimeout(resolve,0));
}
async function combine(main:Survey,item:Tile,raw:Uint8Array,room:number,signal:AbortSignal){
  const data=await streamVectorTile(item,raw,signal,undefined,undefined,room<2300,true);
  const work=infill(main,data,room);
  for(;;){
    signal.throwIfAborted();
    const until=performance.now()+1.6;
    do{
      const answer=work.next();
      if(answer.done)return answer.value;
    }while(performance.now()<until);
    await yieldFrame();
  }
}

type Request={key:string;base:Survey;controller:AbortController};
type TileSource=ReturnType<typeof overtureArchive>;
export class DistrictBuildings {
  private processed=new WeakMap<Survey,number>();
  private request?:Request;
  private waiting?:Request & {data:Survey};
  private retry=new WeakMap<Survey,number>();
  private failed=0;
  private readonly budget:EarthBudget;
  private readonly source:TileSource;
  constructor(budget:EarthBudget,source:TileSource=overtureArchive()){
    this.budget=budget;this.source=source;
  }
  private added(){
    let n=0;
    for(const d of streamedRegions.values())n+=this.processed.get(d)??0;
    return n;
  }
  status(){
    return {...this.source.status(),additional:this.added(),loading:!!this.request,failed:this.failed};
  }
  suspend(){
    this.request?.controller.abort();this.request=undefined;this.waiting=undefined;
  }
  close(){
    this.suspend();this.source.clear();this.failed=0;
    this.retry=new WeakMap();this.processed=new WeakMap();
  }
  private async load(item:Tile,base:Survey,room:number,release:ReleaseMapSlot){
    const controller=new AbortController(),signal=controller.signal;
    const request={key:item.key,base,controller};
    this.request=request;
    const timer=setTimeout(()=>controller.abort(),19000);
    let status:Parameters<ReleaseMapSlot>[0]='cancelled';
    try{
      const raw=await this.source.tile(item.x,item.y,signal);
      signal.throwIfAborted();
      const data=raw?await combine(base,item,raw,room,signal):base;
      if(this.request!==request||signal.aborted)return;
      this.waiting={...request,data};status='ok';
    }catch{
      if(this.request===request){
        this.failed++;status='failed';this.retry.set(base,performance.now()+(this.budget.offline?10000:120000));
      }
    }finally{
      clearTimeout(timer);
      if(this.request===request)this.request=undefined;
      release(status,performance.now());
    }
  }
  /** This lane only publishes at a safe flight boundary. A late reply
   * cannot replace a different edition, a retired tile or the pilot's pad. */
  update(queue:Tile[],now:number,commit:boolean,ready:boolean){
    const limit=this.budget.limited?3600:18000;
    const wanted=queue.slice(0,this.budget.limited?1:4);
    const stale=({key,base}:Request)=>streamedRegions.get(key)!==base||!wanted.some(q=>q.key===key);
    if(this.request&&stale(this.request))this.suspend();
    if(this.waiting&&stale(this.waiting))this.waiting=undefined;
    if(this.waiting&&commit){
      const {key,base,data}=this.waiting;
      this.waiting=undefined;
      this.processed.set(data,data.buildings.length-base.buildings.length);
      if(base===data)return false;
      noteTile(base,-1);
      streamedRegions.set(key,data);
      noteTile(data,1);
      return true;
    }
    if(!ready||this.request||this.waiting||typeof DecompressionStream==='undefined')return false;
    const room=Math.min(this.budget.limited?1900:8000,limit-this.added());
    if(room<=0)return false;
    for(const item of wanted){
      const base=streamedRegions.get(item.key);
      if(!base||this.processed.has(base)||(this.retry.get(base)??0)>now||item.z!==14)continue;
      const release=this.budget.take('buildings',now,true);
      if(release)void this.load(item,base,room,release);
      break;
    }
    return false;
  }
}
