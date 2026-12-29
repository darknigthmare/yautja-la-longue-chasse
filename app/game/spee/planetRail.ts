import {tangent,type Chart} from './planetGrid.ts';
import {cityIndexes,deckHeight,trackLevel,type CitySurvey,type RoadPiece} from './planetObstacles.ts';
import type {GroundPoint} from './osm.ts';
import type {LatLon} from './planetGeodesy.ts';
import {alignRun,carriage,onLine,railLines,running,schedule,trainAt,type Line,type TrainCar} from './railSchedule.ts';

type Source={owner:CitySurvey;road:RoadPiece};
type Along=NonNullable<ReturnType<typeof onLine>>;
type Mark=GroundPoint & {radius:number};
type RunPiece=Line['pieces'][number];
export type Service=Line & {id:number};
export type Position=GroundPoint & {height:number};
export type Coach={service:Service;car:TrainCar;front:Position;rear:Position;x:number;z:number;height:number;heading:number};
const bin=(x:number,z:number)=>Math.floor(x/64)+65536*Math.floor(z/64);
const forward=(piece:RunPiece,along:number)=>piece.from+(piece.back?piece.piece.length-along:along);
const ordered=(a:CitySurvey,b:CitySurvey)=>a.id<b.id?-1:a.id>b.id?1:0;

/** Quays are polygons, often split from the line at a tile border. Match their middle
 * to a track within reach of the edge. Separate tracks may share one island platform. */
function calls(service:Line,places:Map<number,Mark[]>){
  const stops=new Map<Mark,{distance:number;at:number}>();
  for(const node of service.pieces){
    const {piece:{a,b,length,deck}}=node;
    if(deck)continue;
    const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
    const count=Math.ceil(length/32);
    for(let i=0;i<=count;i++){
      const home=bin(a.x+(b.x-a.x)*i/count,a.z+(b.z-a.z)*i/count);
      for(const p of places.get(home)??[]){
        const along=Math.max(0,Math.min(length,(p.x-a.x)*dx+(p.z-a.z)*dz));
        const distance=Math.hypot(p.x-a.x-along*dx,p.z-a.z-along*dz);
        if(distance>p.radius||distance>=(stops.get(p)?.distance??Infinity))continue;
        stops.set(p,{distance,at:forward(node,along)});
      }
    }
  }
  return [...stops.values()].map(q=>q.at).sort((a,b)=>a-b);
}

/** Keep the same train, direction, dwell countdown and coupler position when
 * the first vertex changes. Anchor on the source piece under the train. */
function inherit(line:Service,from:RunPiece,previous:Service,old:RunPiece,time:number){
  const motion=running(previous,time),sign=old.back===from.back?1:-1;
  const before=schedule(previous).way;
  line.way=before*sign as 1|-1;
  line.id=previous.id;
  line.seed=previous.seed;
  if(!Number.isFinite(motion.head))return;
  const was=before===1?motion.head:previous.length-motion.head;
  const now=forward(from,0)+sign*(was-forward(old,0));
  alignRun(line,time,line.way===1?now:line.length-now,motion.wait);
}

/** The local rail graph lives in one WGS84 tangent chart, independent of the
 * renderer's current district. Only a change of ready surveys rebuilds it. */
export class Railway {
  lines:Service[]=[];
  readonly seams:(GroundPoint & {yaw:number;length:number;width:number;tram:boolean})[]=[];
  chart?:Chart;
  anchor?:CitySurvey;
  private districts:CitySurvey[]=[];
  private sources=new Map<RoadPiece,Source>();
  private serial=0;
  private checked=-1;

  around(p:LatLon,time:number){
    if(this.checked===time)return;
    this.checked=time;
    const visible=cityIndexes(p.lat,p.lon,1150).filter(d=>d.ready&&(d.rails.length||d.platforms.length));
    this.connect(visible,time);
  }

  connect(visible:CitySurvey[],time:number){
    if(visible.length===this.districts.length&&visible.every(v=>this.districts.includes(v)))return;
    this.districts=visible.slice().sort(ordered);
    if(!this.districts.length){this.clear();return;}
    this.seams.length=0;
    const anchor=this.districts[0];
    const chart=tangent(anchor.lat,anchor.lon);
    const sources=new Map<RoadPiece,Source>(),places=new Map<number,Mark[]>();
    // MVT integer rounding on either side of a cut can differ by one post
    // (~60 cm at the equator at z14). Never weld separate posts within a tile.
    const border=new Map<string,{owner:CitySurvey;point:GroundPoint}[]>();
    for(const owner of this.districts){
      const local=owner===anchor?chart:tangent(owner.lat,owner.lon);
      const project=(p:GroundPoint)=>{
        if(owner===anchor)return p;
        const {lat,lon}=local.foot(p.x,p.z);
        return anchor.locate(lat,lon);
      };
      const ends=new Map<GroundPoint,GroundPoint>();
      const join=(at:GroundPoint,other:GroundPoint,road:RoadPiece)=>{
        const kind=road.kind;
        const known=ends.get(at);if(known)return known;
        const p=project(at),i=Math.floor(p.x),j=Math.floor(p.z);
        let snap=p,best=.86;
        for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
          for(const q of border.get(kind+x+':'+z)??[]){
            if(q.owner===owner)continue;
            const d=Math.hypot(p.x-q.point.x,p.z-q.point.z);
            if(d<best){best=d;snap=q.point;}
          }
        }
        if(snap!==p&&best>.015&&!road.deck){
          const q=project(other);
          const yaw=Math.atan2(q.x-p.x,q.z-p.z);
          this.seams.push({x:(p.x+snap.x)*.5,z:(p.z+snap.z)*.5,yaw,length:best+.04,width:road.width,tram:kind==='tram'});
        }
        const key=kind+i+':'+j;
        const group=border.get(key)??[];
        group.push({owner,point:snap});border.set(key,group);ends.set(at,snap);
        return snap;
      };
      for(const road of owner.rails){
        const a=join(road.a,road.b,road),b=join(road.b,road.a,road),length=Math.hypot(a.x-b.x,a.z-b.z);
        if(length>.01)sources.set({...road,a,b,length},{owner,road});
      }
      for(const quay of owner.platforms){
        const p=project({x:(quay.x0+quay.x1)/2,z:(quay.z0+quay.z1)/2});
        const mark={...p,radius:Math.min(11,3.8+Math.min(quay.x1-quay.x0,quay.z1-quay.z0)*.5)};
        const home=bin(p.x,p.z);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          const k=home+i+j*65536,near=places.get(k)??[];
          near.push(mark);places.set(k,near);
        }
      }
    }
    const previous=new Map<RoadPiece,{service:Service;old:RunPiece}>();
    for(const service of this.lines)for(const old of service.pieces){
      previous.set(this.sources.get(old.piece)!.road,{service,old});
    }
    const used=new Set<Service>();
    const lines=railLines(sources.keys()).sort((a,b)=>b.length-a.length);
    this.lines=lines.map(line=>{
      const service:Service={...line,id:++this.serial};
      if(places.size&&line.kind!=='siding'){
        service.stops=calls(line,places);
        if(service.stops.length&&service.seed%5===0)service.seed+=2;
      }
      let match:{service:Service;old:RunPiece;piece:RunPiece;score:number}|undefined;
      for(const piece of service.pieces){
        const prior=previous.get(sources.get(piece.piece)!.road);
        if(!prior||used.has(prior.service))continue;
        const run=schedule(prior.service),motion=running(prior.service,time);
        const centre=motion.head-run.length/2;
        const d=run.way===1?centre:prior.service.length-centre;
        const score=Math.abs(d-prior.old.from-piece.piece.length*.5);
        if(!match||score<match.score)match={...prior,piece,score};
      }
      if(match){
        inherit(service,match.piece,match.service,match.old,time);
        used.add(match.service);
      }
      return service;
    });
    this.sources=sources;this.chart=chart;this.anchor=anchor;
  }

  private at(p:Along):Position{
    if(p.piece.deck){
      const {owner,road}=this.sources.get(p.piece)!;
      owner.refreshDeck(p.piece.deck);
      return {x:p.x,z:p.z,height:deckHeight(p.piece.deck,road.offset+p.at*road.length/p.piece.length)+trackLevel(road)};
    }
    return {x:p.x,z:p.z,height:this.chart!.project(p.x,p.z).height+trackLevel(p.piece)};
  }
  coach(service:Service,car:TrainCar):Coach|undefined{
    const half=carriage[car.car]*.36*car.way;
    const a=onLine(service,car.s+half),b=onLine(service,car.s-half);
    if(!a||!b)return;
    const front=this.at(a),rear=this.at(b);
    return {service,car,front,rear,x:(a.x+b.x)/2,z:(a.z+b.z)/2,height:(front.height+rear.height)/2,heading:Math.atan2(a.x-b.x,b.z-a.z)};
  }
  *near(p:LatLon,time:number,reach:number){
    if(!this.anchor)return;
    const eye=this.anchor.locate(p.lat,p.lon);
    for(const service of this.lines)for(const car of trainAt(service,time)){
      const at=onLine(service,car.s)!;
      if(Math.abs(at.x-eye.x)>reach+2||Math.abs(at.z-eye.z)>reach+2)continue;
      const body=this.coach(service,car);
      if(body&&Math.hypot(body.x-eye.x,body.z-eye.z)<reach)yield body;
    }
  }
  clear(){
    this.sources.clear();this.seams.length=0;this.lines=[];this.districts=[];
    this.chart=undefined;this.anchor=undefined;this.checked=-1;
  }
}
