import {tracks,type CitySurvey,type RoadPiece} from './planetObstacles.ts';
import type {GroundPoint} from './osm.ts';

/** Metres from coupling to coupling, and metres per second by kind of track. */
export const carriage={'tram-cab':15.9,locomotive:18.4,'coach-car':24.9,'metro-cab':15.9,'metro-car':15.9,'wagon-flat':16.1,'wagon-tank':16.1,'wagon-gondola':16.1} as const;
export type Carriage=keyof typeof carriage;
const speeds:Record<string,number>={rail:22,metro:13,tram:7.5,siding:0};
const node=(p:GroundPoint)=>Math.round(p.x*20)+','+Math.round(p.z*20);
/** A stretch of line: its pieces end to end, straight over the points. */
export type Line={kind:string;length:number;seed:number;stops?:number[];way?:1|-1;epoch?:number;pieces:{piece:RoadPiece;back:boolean;from:number}[]};
const known=new WeakMap<CitySurvey,Line[]>();

/** Joins the pieces of track into lines, always the same way for the same survey. */
export function railLines(pieces:Iterable<RoadPiece>):Line[]{
  const ends=new Map<string,RoadPiece[]>(),left=new Set<RoadPiece>(),out:Line[]=[];
  for(const p of pieces){
    if(!tracks.has(p.kind)||left.has(p))continue;left.add(p);
    for(const q of [p.a,p.b]){const k=node(q),l=ends.get(k);if(l)l.push(p);else ends.set(k,[p]);}
  }
  const way=(p:RoadPiece,back:boolean)=>{const k=(back?-1:1)/p.length;return [(p.b.x-p.a.x)*k,(p.b.z-p.a.z)*k];};
  const next=(p:RoadPiece,back:boolean)=>{
    const k=node(back?p.a:p.b),[x,z]=way(p,back);let best:{piece:RoadPiece;back:boolean}|undefined,most=.9;
    for(const o of ends.get(k)??[]){
      if(!left.has(o)||o.kind!==p.kind)continue;const turned=node(o.a)!==k,[u,v]=way(o,turned),straight=x*u+z*v;
      if(straight>most){most=straight;best={piece:o,back:turned};}
    }
    if(best)left.delete(best.piece);return best;
  };
  for(const first of left){
    left.delete(first);const list=[{piece:first,back:false}],prefix:typeof list=[];
    for(let n=next(first,false);n;n=next(n.piece,n.back))list.push(n);
    for(let n=next(first,true);n;n=next(n.piece,n.back))prefix.push({piece:n.piece,back:!n.back});
    let length=0;const run=prefix.reverse().concat(list).map(o=>{const from=length;length+=o.piece.length;return {...o,from};});
    out.push({kind:first.kind,length,pieces:run,seed:Math.abs(Math.imul(Math.round(first.a.x*3)^Math.imul(Math.round(first.a.z*3),0x5f356495),2654435761))%100003});
  }
  return out;
}
/** Every line of a survey, joined once. */
export function surveyLines(data:CitySurvey){
  let list=known.get(data);
  if(!list){
    // Imported districts may still expose only the original square accessor.
    const all=data.rails??[];
    if(!data.rails)for(let i=-12;i<12;i++)for(let j=-12;j<12;j++)all.push(...data.square(i,j)?.roads??[]);
    known.set(data,list=railLines(all));
  }
  return list;
}
/** What a line carries. */
export function trainOf(line:Line):Carriage[]{
  const {seed,kind}=line;
  if(kind==='tram')return ['tram-cab','tram-cab'];
  if(kind==='metro')return ['metro-cab','metro-car','metro-car','metro-car','metro-cab'];
  if(kind==='siding'){const all=['wagon-flat','wagon-tank','wagon-gondola','coach-car'] as const;return Array.from({length:Math.min(6,Math.floor((line.length-20)/26))},()=>all[seed%4]);}
  if(seed%5===0)return ['locomotive',...Array.from({length:9},(_,i)=>(['wagon-tank','wagon-gondola','wagon-flat'] as const)[(seed+(i>>1))%3])];
  return ['locomotive',...Array<Carriage>(5).fill('coach-car')];
}
/** Where a line is, `s` metres from its start. */
export function onLine(line:Line,s:number){
  if(s<0||s>line.length)return;
  let a=0,b=line.pieces.length-1;while(a<b){const m=(a+b+1)>>1;if(line.pieces[m].from<=s)a=m;else b=m-1;}
  const {piece,back,from}=line.pieces[a],t=Math.min(piece.length,s-from),u=back?piece.length-t:t;
  return {piece,at:u,x:piece.a.x+(piece.b.x-piece.a.x)*u/piece.length,z:piece.a.z+(piece.b.z-piece.a.z)*u/piece.length};
}

/** Distances are in the direction of travel and refer to the front coupler. */
type Leg={from:number;to:number;start:number;end:number;depart:number;speed:number;up:number;down:number};
type Run={cars:Carriage[];length:number;way:1|-1;legs:Leg[];period:number;accel:number};
export type TrainMotion={head:number;speed:number;wait:number;station?:number;next?:number};
const timetable=new WeakMap<Line,Run>();
export function schedule(line:Line):Run{
  const cached=timetable.get(line);if(cached)return cached;
  const cars=trainOf(line),length=cars.reduce((sum,c)=>sum+carriage[c],0);
  const way=line.way??(line.seed%2?1:-1),speed=speeds[line.kind]??0;
  const accel=line.kind==='rail'?.85:1.12,legs:Leg[]=[];
  // No invented stations. Only call at surveyed platforms, centre the consist
  // on the stop and leave space to accelerate between separate platforms.
  const calls=cars.some(c=>c==='tram-cab'||c==='metro-cab'||c==='coach-car')&&speed?
    (line.stops??[]).map(s=>(way>0?s:line.length-s)+length/2).sort((a,b)=>a-b):[];
  let from=0,start=0;
  if(speed)for(const to of [...calls,line.length+length]){
    const distance=to-from,brake=to<line.length+length,accelerate=from>0;
    if(brake&&(to<length||to>line.length||distance<Math.max(58,length*.9)))continue;
    const ramps=Number(brake)+Number(accelerate);
    const top=ramps?Math.min(speed,Math.sqrt(2*accel*distance/ramps)):speed;
    const up=accelerate?top/accel:0,down=brake?top/accel:0;
    const end=start+distance/top+(up+down)*.5;
    const depart=end+(brake?(line.kind==='tram'?12:line.kind==='metro'?18:25):0);
    legs.push({from,to,start,end,depart,speed:top,up,down});
    start=depart;from=to;
  }
  const run={cars,length,way,legs,period:start+(line.kind==='tram'?60:80)+line.seed%120,accel};
  timetable.set(line,run);return run;
}

export function running(line:Line,time:number):TrainMotion{
  const {period,length,legs,accel}=schedule(line);
  if(!legs.length)return {head:(line.length+length)/2,speed:0,wait:0};
  const clock=((time+(line.epoch??line.seed))%period+period)%period;
  for(const leg of legs){
    if(clock>=leg.depart)continue;
    const elapsed=clock-leg.start,left=leg.end-clock;
    const next=leg.down?leg.to:undefined;
    if(left<=0)return {head:leg.to,speed:0,wait:leg.depart-clock,station:leg.to};
    if(elapsed<leg.up)return {head:leg.from+.5*accel*elapsed**2,speed:accel*elapsed,wait:0,next};
    if(left<leg.down)return {head:leg.to-.5*accel*left**2,speed:accel*left,wait:0,next};
    return {head:leg.from+(elapsed-leg.up*.5)*leg.speed,speed:leg.speed,wait:0,next};
  }
  return {head:Infinity,speed:0,wait:0};
}

/** Inverse time along a run. Reconnect a moving consist after a neighbour streams in. */
export function alignRun(line:Line,time:number,head:number,wait:number){
  const {legs,accel}=schedule(line);
  const leg=legs.find(l=>head<=l.to+.01);
  if(!leg||head<0)return;
  const d=head-leg.from,left=Math.max(0,leg.to-head);
  const t=wait>0&&leg.down&&left<.1?Math.max(leg.end,leg.depart-wait):
    d<leg.up*leg.speed*.5?leg.start+Math.sqrt(2*d/accel):
    left<leg.down*leg.speed*.5?leg.end-Math.sqrt(2*left/accel):
    leg.start+d/leg.speed+leg.up*.5;
  line.epoch=t-time;
}

export type TrainCar={car:Carriage;index:number;s:number;way:1|-1;turned:boolean};
/** Coupled cars share a single analytical clock, even across a pause or a long frame. */
export function trainAt(line:Line,time:number):TrainCar[]{
  const {cars,length,way,legs}=schedule(line);
  if(!cars.length||(legs.length?line.length<120:line.seed%3||line.length<length+8))return [];
  let {head}=running(line,time);
  if(!Number.isFinite(head))return [];
  const out:TrainCar[]=[];
  for(const [index,car] of cars.entries()){
    const half=carriage[car]/2,s=way===1?head-half:line.length-head+half;
    if(s>half&&s<line.length-half)out.push({car,index,s,way,turned:index>0&&index===cars.length-1&&(car==='metro-cab'||car==='tram-cab')});
    head-=2*half;
  }
  return out;
}
