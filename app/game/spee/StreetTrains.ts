import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {decorMaterialV1,decorUrlV1,readDecorSheetV1,type DecorSheetV1} from '../isles/islesDecorKitV1.ts';
import {deckHeight,tracks,type CitySurvey,type RoadPiece} from './planetObstacles.ts';
import type {Chart} from './planetGrid.ts';
import type {GroundPoint} from './osm.ts';
import type {PlanetFrame} from './planetFrame.ts';

/** Metres from coupling to coupling, and metres per second by kind of track. */
export const carriage={locomotive:18.4,'coach-car':24.9,'metro-cab':15.9,'metro-car':15.9,'wagon-flat':16.1,'wagon-tank':16.1,'wagon-gondola':16.1} as const;
export type Carriage=keyof typeof carriage;
const speeds:Record<string,number>={rail:22,metro:13,tram:7.5,siding:0};
const node=(p:GroundPoint)=>Math.round(p.x*20)+','+Math.round(p.z*20);
/** A stretch of line: its pieces end to end, straight over the points. */
export type Line={kind:string;length:number;seed:number;pieces:{piece:RoadPiece;back:boolean;from:number}[]};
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
    left.delete(first);const list=[{piece:first,back:false}];
    for(let n=next(first,false);n;n=next(n.piece,n.back))list.push(n);
    for(let n=next(first,true);n;n=next(n.piece,n.back))list.unshift({piece:n.piece,back:!n.back});
    let length=0;const run=list.map(o=>{const from=length;length+=o.piece.length;return {...o,from};});
    out.push({kind:first.kind,length,pieces:run,seed:Math.abs(Math.imul(Math.round(first.a.x*3)^Math.imul(Math.round(first.a.z*3),0x5f356495),2654435761))%100003});
  }
  return out;
}
/** Every line of a survey, joined once. */
export function surveyLines(data:CitySurvey){
  let list=known.get(data);
  if(!list){const all:RoadPiece[]=[];for(let i=-12;i<12;i++)for(let j=-12;j<12;j++)all.push(...data.square(i,j)?.roads??[]);known.set(data,list=railLines(all));}
  return list;
}
/** What a line carries. */
export function trainOf(line:Line):Carriage[]{
  const {seed,kind}=line;
  if(kind==='tram')return ['metro-cab','metro-cab'];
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
/** The cars of a line at a time: the middle of each, front first. The clock alone places them. */
export function trainAt(line:Line,time:number):{car:Carriage;s:number;way:1|-1;turned:boolean}[]{
  const way:1|-1=line.seed%2?1:-1,cars=trainOf(line),long=cars.reduce((n,c)=>n+carriage[c],0),speed=speeds[line.kind]??0;
  if(!cars.length||speed&&line.length<120)return [];
  let head:number;
  if(!speed){if(line.seed%3||line.length<long+8)return [];head=(line.length+long)/2;}
  else{const every=(line.length+long)/speed+(line.kind==='tram'?60:80)+line.seed%120;head=((time+line.seed)%every)*speed;}
  return cars.map((car,i)=>{const s=head-carriage[car]/2;head-=carriage[car];return {car,s:way===1?s:line.length-s,way,turned:i>0&&i===cars.length-1&&car==='metro-cab'};})
    .filter(c=>c.s>carriage[c.car]/2&&c.s<line.length-carriage[c.car]/2);
}

const paints=['#c7cbca','#33566f','#7c2f2b','#40604c','#b9a64a','#8d9498'],room=56,reach=620;
/** Trains, underground trains in the open and trams, on the surveyed tracks. */
export class StreetTrains{
  readonly stats={lines:0,cars:0};
  /** Points along the cars of this moment, for whoever must wait at a crossing. */
  readonly body:GroundPoint[]=[];
  private sheet?:DecorSheetV1;
  private material?:T.MeshStandardMaterial;
  private asked=false;
  private gone=false;
  private readonly pools=new Map<string,T.InstancedMesh>();

  private load(){
    if(this.asked||typeof document==='undefined')return;this.asked=true;
    new GLTFLoader().loadAsync(decorUrlV1('rails')).then(g=>{
      if(this.gone)return;const sheet=readDecorSheetV1(g.scene);if(!sheet)return;
      this.material=decorMaterialV1((sheet.material as T.MeshStandardMaterial).clone());this.sheet=sheet;
    },()=>undefined);
  }
  update(f:PlanetFrame,data:CitySurvey,chart:Chart,parent:T.Group){
    const eye=data.locate(f.lat,f.lon),lines=surveyLines(data);
    this.body.length=0;this.stats.lines=lines.length;this.stats.cars=0;
    if(lines.length)this.load();
    for(const m of this.pools.values())m.count=0;
    const height=(p:{piece:RoadPiece;at:number;x:number;z:number})=>{
      if(p.piece.deck){data.refreshDeck(p.piece.deck);return deckHeight(p.piece.deck,p.piece.offset+p.at)+.15;}
      return chart.project(p.x,p.z).height+.055+.15;
    };
    const m=new T.Matrix4(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3();
    for(const line of lines)for(const {car,s,way,turned} of trainAt(line,f.time)){
      const half=carriage[car]*.36,a=onLine(line,s+half*way),b=onLine(line,s-half*way);if(!a||!b)continue;
      const cx=(a.x+b.x)/2,cz=(a.z+b.z)/2,away=Math.hypot(cx-eye.x,f.agl,cz-eye.z);if(away>reach)continue;
      if(away<150)for(const k of [-.45,-.15,.15,.45])this.body.push({x:cx+(a.x-b.x)*k*1.35,z:cz+(a.z-b.z)*k*1.35});
      const shape=this.sheet?.shapes.get(car);if(!shape)continue;
      const set=(p:NonNullable<ReturnType<typeof onLine>>)=>{const h=height(p),foot=chart.foot(p.x,p.z),k=1+h/foot.length;return new T.Vector3(p.x*k,foot.y+h,p.z*k);};
      const front=set(a),rear=set(b);z.subVectors(front,rear).normalize();if(turned)z.negate();
      x.crossVectors(y.set(0,1,0),z).normalize();y.crossVectors(z,x);
      m.makeBasis(x,y,z).setPosition(front.add(rear).multiplyScalar(.5)).scale(new T.Vector3().setScalar(shape.scale));
      const level=Math.min(shape.levels.length-1,away<45?0:away<150?1:2),key=car+level;
      let mesh=this.pools.get(key);
      if(!mesh){mesh=new T.InstancedMesh(shape.levels[level],this.material!,room);mesh.name='Rail · '+key;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,new T.Color());mesh.count=0;this.pools.set(key,mesh);}
      if(mesh.parent!==parent)parent.add(mesh);
      if(mesh.count>=room)continue;
      mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,new T.Color(paints[line.seed%paints.length]));this.stats.cars++;
    }
    if(this.material){this.material.emissive.setHex(f.thermal?0x5c1c0c:0);this.material.color.setHex(f.thermal?0x555555:0xffffff);}
    for(const mesh of this.pools.values()){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true;}
  }
  clear(){this.body.length=0;for(const m of this.pools.values()){m.count=0;m.removeFromParent();}}
  dispose(){this.gone=true;this.clear();for(const m of this.pools.values())m.dispose();this.pools.clear();this.sheet?.shapes.forEach(s=>s.levels.forEach(g=>g.dispose()));this.material?.dispose();this.sheet=undefined;}
}
