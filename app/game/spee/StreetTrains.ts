import * as T from 'three';
import {ModelStream} from './modelStream.ts';
import {trafficSheets} from './earthModels.ts';
import {decorMaterialV1,decorUrlV1,readDecorSheetV1,type DecorSheetV1} from '../isles/islesDecorKitV1.ts';
import type {CitySurvey} from './planetObstacles.ts';
import type {Chart} from './planetGrid.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {wired} from './overheadLines.ts';
import {Railway,type Position} from './planetRail.ts';
import {RailCabin} from './RailCabin.ts';
import {carriage} from './railSchedule.ts';

export {carriage,onLine,railLines,surveyLines,trainAt,trainOf,type Carriage,type Line} from './railSchedule.ts';

const paints=['#c7cbca','#33566f','#7c2f2b','#40604c','#b9a64a','#8d9498'],room=56,reach=620;
/** Trains, underground trains in the open and trams, on the surveyed tracks. */
export class StreetTrains{
  readonly stats={lines:0,cars:0};
  /** Points along the cars of this moment, for whoever must wait at a crossing. */
  readonly body:Position[]=[];
  private readonly local=new Railway();
  private cabin?:RailCabin;
  private readonly fallback=new T.BoxGeometry(1,1,1).translate(0,.5,0);
  private readonly paint=new T.MeshStandardMaterial({roughness:.65,metalness:.18});
  private readonly models=new Map<string,{sheet:DecorSheetV1;material:T.MeshStandardMaterial}>();
  private readonly stream=new ModelStream();
  private readonly pools=new Map<string,T.InstancedMesh>();

  private load(key:string){
    this.stream.request(decorUrlV1(key),model=>{
      const sheet=readDecorSheetV1(model);if(!sheet)return;
      this.models.set(key,{sheet,material:decorMaterialV1((sheet.material as T.MeshStandardMaterial).clone())});
    });
  }
  private draw(parent:T.Group,name:string,level:number,model:string,pose:T.Matrix4,tint:T.Color,box?:T.Vector3){
    const files=this.models.get(model),shape=files?.sheet.shapes.get(name);
    if(!shape&&!box)return;
    const lod=shape?Math.min(shape.levels.length-1,level):0;
    const key=shape?name+lod:model==='joint'?'joint':'silhouette';
    let mesh=this.pools.get(key);
    if(!mesh){
      mesh=new T.InstancedMesh(shape?.levels[lod]??this.fallback,shape?files!.material:this.paint,room);
      mesh.name='Rail · '+key;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0,new T.Color());mesh.count=0;this.pools.set(key,mesh);
    }
    if(mesh.parent!==parent)parent.add(mesh);
    if(mesh.count>=room)return;
    mesh.setMatrixAt(mesh.count,pose.scale(shape?new T.Vector3().setScalar(shape.scale):box!));
    mesh.setColorAt(mesh.count++,tint);
  }
  update(f:PlanetFrame,data:CitySurvey,chart:Chart,parent:T.Group){
    if(this.cabin)this.cabin.root.visible=false;
    const network=f.railway??this.local;
    network.around(f,f.time);
    this.body.length=0;this.stats.lines=network.lines.length;this.stats.cars=0;
    for(const m of this.pools.values())m.count=0;
    const source=network.chart,eye=data.locate(f.lat,f.lon);
    const transform=source?new T.Matrix4().multiplyMatrices(chart.inverse,source.matrix):new T.Matrix4();
    const m=new T.Matrix4(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3();
    const set=(p:Position)=>{
      const foot=source!.foot(p.x,p.z),h=p.height+foot.offset;
      return new T.Vector3(p.x*(1+h/foot.length),foot.y+p.height*foot.up,p.z+h*foot.south).applyMatrix4(transform);
    };
    if(source)for(const seam of network.seams){
      const road=source.project(seam.x,seam.z);
      const p=new T.Vector3(road.x,road.y+.012,road.z).applyMatrix4(transform);
      if(Math.hypot(p.x-eye.x,p.z-eye.z)>350)continue;
      m.makeRotationY(seam.yaw).setPosition(road.x,road.y+.012,road.z).premultiply(transform);
      this.draw(parent,'bed',0,'joint',m.clone(),new T.Color(seam.tram?0x55555a:0x6d6459),new T.Vector3(seam.width,seam.tram?.066:.044,seam.length));
      for(const side of [-.754,.754]){
        this.draw(parent,'track',0,'joint',m.clone().multiply(new T.Matrix4().makeTranslation(side,.04,0)),new T.Color(0x989893),
          new T.Vector3(.072,seam.tram?.03:.153,seam.length));
      }
    }
    for(const coach of network.near(f,f.time,reach)){
      const {car:{car,turned},service:line,height}=coach;
      const front=set(coach.front),rear=set(coach.rear);
      const cx=(front.x+rear.x)*.5,cz=(front.z+rear.z)*.5;
      const away=Math.hypot(cx-eye.x,f.altitude-height,cz-eye.z);if(away>reach)continue;
      const tram=car==='tram-cab',model=tram?trafficSheets.tram:trafficSheets.trains;
      if(!this.models.has(model))this.load(model);
      if(away<150)for(const k of [-.45,-.15,.15,.45]){
        this.body.push({x:cx+(front.x-rear.x)*k*1.35,z:cz+(front.z-rear.z)*k*1.35,height});
      }
      z.subVectors(front,rear).normalize();if(turned)z.negate();
      x.crossVectors(y.set(0,1,0),z).normalize();y.crossVectors(z,x);
      m.makeBasis(x,y,z).setPosition(front.add(rear).multiplyScalar(.5));
      if(!f.third&&f.passenger?.service===line.id&&f.passenger.index===coach.car.index){
        if(tram)m.multiply(new T.Matrix4().makeTranslation(0,-.53,0)).scale(new T.Vector3(.82,1,1));
        (this.cabin??=new RailCabin()).show(parent,m,carriage[car],f.passenger.doors*(turned?-1:1));
        this.stats.cars++;continue;
      }
      const level=away<45?0:away<150?1:2;
      if(tram&&!turned&&wired('tram',data.lat,data.lon)){
        const part=m.clone().multiply(new T.Matrix4().makeTranslation(0,0,-.92));
        this.draw(parent,'tram-contact',level,model,part,new T.Color(0xffffff));
      }
      this.draw(parent,car,level,model,m,new T.Color(paints[line.seed%paints.length]),
        new T.Vector3(tram?2.42:2.91,tram?3.15:3.54,carriage[car]-.3));
      this.stats.cars++;
    }
    for(const mat of [this.paint,...Array.from(this.models.values(),q=>q.material)]){
      mat.emissive.setHex(f.thermal?0x5c1c0c:0);mat.color.setHex(f.thermal?0x555555:0xffffff);
    }
    for(const mesh of this.pools.values()){
      mesh.visible=mesh.count>0;
      if(mesh.visible){mesh.computeBoundingSphere();mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true;}
    }
  }
  clear(){this.cabin?.root.removeFromParent();this.local.clear();this.body.length=0;for(const m of this.pools.values()){m.count=0;m.removeFromParent();}}
  dispose(){
    this.stream.dispose();this.clear();this.cabin?.dispose();for(const m of this.pools.values())m.dispose();
    this.pools.clear();this.paint.dispose();this.fallback.dispose();
    for(const {material} of this.models.values())material.dispose();
    this.models.clear();
  }
}
