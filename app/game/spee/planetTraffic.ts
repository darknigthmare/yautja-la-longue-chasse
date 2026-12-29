import {activityAt} from './earthSettlement.ts';
import * as T from 'three';
import {CrossingBatch,pedestrianPriority,light,type StreetMark} from './planetCrossings.ts';
import {zebra,type Crossing} from './osmStyles.ts';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {deckHeight,type CityCell,type CitySurvey,type RoadPiece} from './planetObstacles.ts';
import type {PlanetFrame} from './planetFrame.ts';
import type {GroundPoint} from './osm.ts';
import type {Chart} from './planetGrid.ts';
import {StreetTrains} from './StreetTrains.ts';
import {StreetPeople} from './StreetPeople.ts';
import {darkness} from './StreetFurniture.ts';
import {vehicleOf,vehicleHalf,StreetFleet,type Vehicle} from './StreetFleet.ts';

const directions:Record<string,number>={motorway:25,trunk:20,primary:13.8,secondary:12,tertiary:11,minor:9,
  residential:8,street:8,service:5,living_street:4,unclassified:8};
const maxCars=36,maxEdges=640;
const node=(p:GroundPoint)=>Math.round(p.x*100)+':'+Math.round(p.z*100);
const orient=(a:GroundPoint,b:GroundPoint)=>node(a)+'>'+node(b);
const random=(i:number)=>((Math.imul(i^0x7358,2654435761)>>>0)/4294967296);
type Lane={piece:RoadPiece;from:GroundPoint;to:GroundPoint;dx:number;dz:number;side:number;
  speed:number;reverse:boolean;end:string;key:string};
type Driver={lane:Lane;s:number;speed:number;seed:number;entry?:GroundPoint;wait?:number;kind:Vehicle};
type Graph={marks:Map<string,StreetMark>;lanes:Map<string,Lane>;exits:Map<string,Lane[]>;spawns:Lane[]};

// Nodes come only from connected OSM vertices. A crossing in screen space
// is not a junction, so traffic never turns from an overpass onto the road below.
/** Lights around one junction, even one of two carriageways, keep the same clock. */
function joinLights(marks:Iterable<StreetMark>,nodes:GroundPoint[]){
  const heart=nodes.map((_,i)=>i),find=(i:number):number=>heart[i]===i?i:heart[i]=find(heart[i]);
  nodes.forEach((p,i)=>{for(let j=0;j<i;j++)if(Math.hypot(p.x-nodes[j].x,p.z-nodes[j].z)<28)heart[Math.max(find(i),find(j))]=Math.min(find(i),find(j));});
  for(const m of marks){
    if(m.kind!=='lights')continue;
    let best=45,pick=-1;
    nodes.forEach((p,i)=>{const d=Math.hypot(p.x-m.p.x,p.z-m.p.z);if(d<best){best=d;pick=i;}});
    if(pick<0||best<1)continue;
    const p=nodes[find(pick)];m.toward=nodes[pick];m.offset=Math.abs(Math.round(p.x*.31+p.z*.17))%40;
  }
}
function streets(cells:Iterable<CityCell>,left:boolean){
  const graph:Graph={marks:new Map(),lanes:new Map(),exits:new Map(),spawns:[]};
  const arms=new Map<string,{p:GroundPoint;n:number}>();
  let used=0;
  outer:for(const cell of cells)for(const piece of cell.roads){
    if(used++>=maxEdges)break outer;
    const {a,b,length,kind,width,oneway}=piece;
    if(!Object.hasOwn(directions,kind)||width<3.1||length<.25)continue;
    const mark=(p:GroundPoint,kind?:Crossing)=>{
      if(!kind||piece.deck)return;
      const key=node(p),prior=graph.marks.get(key);
      if(prior&&prior.width>=width)return;
      const offset=Math.abs(Math.round(p.x*.31+p.z*.17))%40;
      graph.marks.set(key,{kind,width,p,offset,dx:(b.x-a.x)/length,dz:(b.z-a.z)/length});
    };
    if(!piece.deck&&kind!=='service')for(const p of [a,b]){const at=arms.get(node(p));if(at)at.n++;else arms.set(node(p),{p,n:1});}
    mark(a,piece.startMark);mark(b,piece.endMark);
    const add=(from:GroundPoint,to:GroundPoint,reverse:boolean)=>{
      const key=orient(from,to);
      if(graph.lanes.has(key))return;
      const side=oneway||width<4.8?0:(left?-1:1)*Math.min(1.95,width/4);
      const lane:Lane={piece,from,to,key,end:node(to),speed:Math.min(directions[kind],(piece.speedKmh??160)/3.6),side,reverse,
        dx:(to.x-from.x)/length,dz:(to.z-from.z)/length};
      graph.lanes.set(key,lane);
      const start=node(from),list=graph.exits.get(start);
      if(list)list.push(lane);else graph.exits.set(start,[lane]);
      if(length>17)graph.spawns.push(lane);
    };
    if(oneway!==-1)add(a,b,false);
    if(oneway===-1||!oneway&&width>=4.8)add(b,a,true);
  }
  joinLights(graph.marks.values(),[...arms].filter(([,at])=>at.n>=3).sort(([a],[b])=>a<b?-1:1).map(([,at])=>at.p));
  return graph;
}
function following(graph:Graph,d:Driver,lane=d.lane){
  let pick:Lane|undefined,rank=-Infinity;
  for(const out of graph.exits.get(lane.end)??[]){
    const straight=lane.dx*out.dx+lane.dz*out.dz;
    if(straight<-.7)continue;
    const score=straight+.86*random(d.seed+Math.round(out.dx*207+out.dz*931));
    if(score>rank){pick=out;rank=score;}
  }
  return pick;
}
function centre(d:Driver){
  const {s,lane:{dx,dz,side,from,piece,reverse},entry}=d;
  const t=(reverse?1-s/piece.length:s/piece.length),w=reverse?-side:side;
  const nx=piece.left.x+(piece.right.x-piece.left.x)*t;
  const nz=piece.left.z+(piece.right.z-piece.left.z)*t;
  const x=from.x+s*dx+w*nx,z=from.z+s*dz+w*nz;
  if(!entry||s>=Math.min(5,piece.length))return {x,z};
  // Separate ways meeting at a junction have no shared miter.
  const blend=1-s/Math.min(5,piece.length),n=reverse?piece.right:piece.left;
  return {x:x+blend*(entry.x-from.x-w*n.x),z:z+blend*(entry.z-from.z-w*n.z)};
}
function pavedHeight(d:Driver,s:number,survey:CitySurvey,chart:Chart){
  const {piece:p,reverse,from,dx,dz}=d.lane;
  if(p.deck){
    survey.refreshDeck(p.deck);
    return deckHeight(p.deck,p.offset+(reverse?p.length-s:s));
  }
  const q=chart.project(from.x+dx*s,from.z+dz*s);
  if(q.wet&&(q.harbour??0)>.5)return;
  return q.height+.075;
}

function carriage(){
  // Share one coloured mesh and one dynamic instance buffer per active fleet.
  const pieces:T.BufferGeometry[]=[];
  function part(shape:T.BufferGeometry,x:number,y:number,z:number,tint:number){
    shape.translate(x,y,z);
    const color=new T.Color(tint),array=new Float32Array(shape.attributes.position.count*3);
    for(let i=0;i<array.length;i+=3)color.toArray(array,i);
    shape.setAttribute('color',new T.BufferAttribute(array,3));pieces.push(shape);
  }
  const box=(x:number,y:number,z:number,w:number,h:number,l:number,c:number)=>part(new T.BoxGeometry(w,h,l),x,y,z,c);
  box(0,.61,0,1.81,.59,4.22,0xe5e7ee);
  box(0,.23,0,1.65,.23,4.16,0x35383c);
  box(0,1.14,-.12,1.62,.55,2.38,0x404f5e);
  box(0,1.43,-.12,1.65,.1,2.4,0xdedee3);
  for(const sign of [-1,1]){
    for(const z of [-1.34,1.32]){
      part(new T.CylinderGeometry(.351,.351,.22,10).rotateZ(Math.PI/2),sign*.825,.35,z,0x19191b);
      part(new T.CylinderGeometry(.176,.176,.015,8).rotateZ(Math.PI/2),sign*.94,.35,z,0x979fa2);
    }
    box(.818*sign,1.14,-.16,.035,.56,.11,0x212327);
    box(.65*sign,.67,2.118,.37,.14,.026,0xffffea);
    box(.67*sign,.67,-2.118,.32,.19,.026,0xff3325);
  }
  const g=mergeGeometries(pieces);
  for(const p of pieces)p.dispose();
  const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),maxCars);
  mesh.name='OSM · circulation simulée';mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}
const paint=[0x88afce,0xf6e6c6,0xc5342c,0x708482,0xbfbec0,0x445470,0xefd06e];
const pose=new T.Object3D(),color=new T.Color();

export class StreetTraffic{
  private mesh?:ReturnType<typeof carriage>;
  private crossings=new CrossingBatch();
  signs?:ReturnType<CrossingBatch['update']>;
  /** The modelled vehicles and people; until their files are there, the plain ones are drawn. */
  readonly fleet=new StreetFleet();
  readonly people=new StreetPeople();
  readonly trains=new StreetTrains();
  private district?:CitySurvey;
  private cells:CityCell[]=[];
  private graph:Graph=streets([],false);
  private cars:Driver[]=[];
  private last=-1;
  private seed=0;
  private cursor=0;
  readonly stats={cars:0,stopped:0,turns:0,lanes:0,signals:0,yielding:0,street:this.crossings.stats,people:this.people.stats,trains:this.trains.stats};
  clear(){
    if(!this.district)return;
    this.mesh?.removeFromParent();this.fleet.hide();this.people.clear();this.trains.clear();
    this.crossings.clear();this.signs=undefined;
    this.stats.yielding=this.stats.signals=0;
    this.graph=streets([],false);this.cars=[];this.cells=[];this.district=undefined;
    this.last=-1;this.cursor=this.seed=0;
    this.stats.cars=this.stats.stopped=this.stats.lanes=this.stats.turns=0;
  }
  private routes(data:CitySurvey,cells:CityCell[]){
    if(this.district!==data)this.clear();
    if(cells.length===this.cells.length&&cells.every(c=>this.cells.includes(c)))return;
    this.district=data;this.cells=cells;
    this.graph=streets(cells,data.lat>1&&data.lat<1.6&&data.lon>103.5&&data.lon<104.2);
    this.stats.lanes=this.graph.lanes.size;
    this.cars=this.cars.filter(d=>{
      const lane=this.graph.lanes.get(d.lane.key);
      if(lane)d.lane=lane;
      return !!lane;
    });
  }
  update(f:PlanetFrame,data:CitySurvey,chart:Chart,parent:T.Group,cells:CityCell[]){
    this.routes(data,cells);
    const dt=Math.max(0,Math.min(.2,this.last<0?0:f.time-this.last));
    const {spawns}=this.graph,eye=data.locate(f.lat,f.lon),ship=f.ship?data.locate(f.ship.lat,f.ship.lon):null;
    const distance=(p:GroundPoint)=>Math.hypot(p.x-eye.x,p.z-eye.z);
    this.crossings.sculpted=this.people.ready;
    this.signs=this.crossings.update(this.graph.marks,f,chart,parent,eye);
    this.trains.update(f,data,chart,parent);
    this.people.update(f,data,chart,parent,this.crossings.passers,dt,darkness(f));
    const drivers=this.cars,positions=drivers.map(centre);
    const volume=activityAt(f);
    const motorway=spawns.some(q=>q.piece.kind==='motorway'||q.piece.kind==='trunk');
    const target=Math.round(maxCars*Math.max(motorway?.4:0,volume?.driving??1));
    // Keep neighbours on all sides of the player. A paused or repeated
    // render cannot move the stream, duplicate a car or change a junction.
    if(this.last!==f.time)for(let k=0;k<8&&drivers.length<target&&spawns.length;k++){
      const lane=spawns[(this.cursor++)%spawns.length],seed=++this.seed;
      const d={lane,seed,s:this.last<0?lane.piece.length*(.22+.56*random(seed)):2.3,speed:lane.speed*.58,kind:vehicleOf(random(seed*7+3),lane.piece.width,data.lat,data.lon)};
      const p=centre(d);
      if(distance(p)>315||distance(p)<(this.last<0?12:35)||ship&&Math.hypot(p.x-ship.x,p.z-ship.z)<14||
        positions.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<18))continue;
      drivers.push(d);positions.push(p);
    }
    this.last=f.time;
    const mesh=this.mesh??=carriage();
    if(mesh.parent!==parent)parent.add(mesh);
    const surfaces=drivers.map(d=>d.lane.piece);
    this.fleet.begin();
    const heights=drivers.map(d=>pavedHeight(d,d.s,data,chart)??Infinity);
    const locks=new Set<string>();
    for(const d of drivers)if(d.entry&&d.s<6)locks.add(node(d.lane.from));
    this.stats.stopped=this.stats.signals=this.stats.yielding=0;
    let count=0;
    for(let i=0;i<drivers.length;i++){
      const d=drivers[i],{lane}=d,p=positions[i];
      if(distance(p)>375)continue;
      const end=lane.piece.length-d.s;
      const branch=(this.graph.exits.get(lane.end)?.length??0)>2;
      let gap=Infinity;
      const front=vehicleHalf[d.kind]+.25;
      const check=(q:GroundPoint,r:number,length=r)=>{
        const x=q.x-p.x,z=q.z-p.z;
        const ahead=x*lane.dx+z*lane.dz,across=Math.abs(x*lane.dz-z*lane.dx);
        if(ahead>0&&across<r)gap=Math.min(gap,ahead-length-front);
      };
      // Cars on different bridge levels never queue behind one another.
      const level=heights[i];
      if(!Number.isFinite(level))continue;
      for(let j=0;j<positions.length;j++)if(i!==j){
        if(lane.piece.deck!==surfaces[j].deck&&Math.abs(level-heights[j])>2.6)continue;
        check(positions[j],2.08,vehicleHalf[drivers[j].kind]);
      }
      if(f.onFoot&&Math.abs(f.altitude-level)<2.5)check(eye,1.65);
      if(ship)check(ship,10);
      if(!lane.piece.deck)for(const q of this.people.walkers)if(Math.abs(q.x-p.x)<14&&Math.abs(q.z-p.z)<14)check(q,1.35);
      for(const q of this.trains.body)if(Math.abs(level-q.height)<2.6&&Math.abs(q.x-p.x)<30&&Math.abs(q.z-p.z)<30)check(q,2.7);
      // Look through short road segments before entering the stopping
      // distance. Signals and crossing movements share the same clock.
      let remaining=end;
      const look=Math.max(15,d.speed*d.speed/8+6);
      let approach:Lane|undefined=lane;
      for(let k=0;k<8&&approach&&remaining<look;k++){
        const mark=this.graph.marks.get(approach.end);
        if(mark&&!approach.piece.deck){
          const {kind,p:q,width}=mark;
          const limit=remaining-(zebra(kind)?4.2:3.3);
          if(kind==='stop'){
            if(k===0&&limit<.45&&d.speed<.2)d.wait=(d.wait??0)+dt;
            if((d.wait??0)<1.25)gap=Math.min(gap,Math.max(k===0?0:end+.001,limit));
          }else if((kind==='signal'||kind==='lights')&&!(mark.toward&&(mark.toward.x-q.x)*approach.dx+(mark.toward.z-q.z)*approach.dz<0)){
            const signal=light(mark,f.time,approach.dx,approach.dz);
            if(signal==='red'||signal==='amber'&&limit>d.speed*d.speed/12){
              gap=Math.min(gap,limit);this.stats.signals++;
            }
          }
          if(zebra(kind)){
            const x=eye.x-q.x,z=eye.z-q.z;
            const near=f.onFoot&&Math.abs(f.altitude-level)<2.5&&
              Math.abs(x*mark.dx+z*mark.dz)<2&&Math.abs(z*mark.dx-x*mark.dz)<width*.5+1.5;
            if(near||pedestrianPriority(mark,f.time)){
              gap=Math.min(gap,limit);this.stats.yielding++;
            }
          }
        }
        approach=following(this.graph,d,approach);
        if(approach)remaining+=approach.piece.length;
      }
      if(branch&&end<15){
        if(locks.has(lane.end))gap=Math.min(gap,end-4);
        else if(gap>end-2)locks.add(lane.end);
      }
      const target=Math.min(lane.speed,branch&&end<15?6.2:Infinity,Math.sqrt(Math.max(0,8*gap)));
      d.speed+=Math.max(-10*dt,Math.min(2.6*dt,target-d.speed));
      d.s+=Math.min(Math.max(0,gap),d.speed*dt);
      if(d.speed<.1)this.stats.stopped++;
      if(d.s>=lane.piece.length){
        const next=following(this.graph,d);
        if(!next)continue;
        const carry=d.s-lane.piece.length;
        d.s=lane.piece.length;d.entry=centre(d);
        d.lane=next;d.wait=0;d.s=Math.min(carry,next.piece.length-.0001);
        this.stats.turns++;
      }
      const at=centre(d),y=pavedHeight(d,d.s,data,chart);
      if(y===undefined)continue;
      const {piece,dx,dz}=d.lane;
      const left=Math.max(0,d.s-1.42),right=Math.min(piece.length,d.s+1.42);
      const slope=((pavedHeight(d,right,data,chart)??y)-(pavedHeight(d,left,data,chart)??y))/(right-left);
      const foot=chart.foot(at.x,at.z);
      pose.position.set(at.x*(1+y/foot.length),foot.y+y,at.z*(1+y/foot.length));
      pose.rotation.set(-Math.atan(slope),Math.atan2(dx,dz),0,'YXZ');
      pose.updateMatrix();
      mesh.setMatrixAt(count,pose.matrix);
      mesh.setColorAt(count,color.setHex(paint[d.seed%paint.length]));
      this.fleet.add(d.kind,pose.matrix,d.seed,Math.hypot(at.x-eye.x,f.agl,at.z-eye.z));
      drivers[count++]=d;
    }
    drivers.length=count;
    const modelled=this.fleet.flush(parent,f);
    mesh.count=this.stats.cars=count;
    mesh.visible=count>0&&!modelled;
    if(count){
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
      mesh.computeBoundingSphere();
      mesh.material.emissive.setHex(f.thermal?0x982e0c:0x11151a);
    }
    return mesh;
  }
  dispose(){
    this.clear();this.crossings.dispose();this.fleet.dispose();this.people.dispose();this.trains.dispose();
    if(this.mesh){this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh.dispose();this.mesh=undefined;}
  }
}
