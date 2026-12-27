import * as T from 'three';
import type {FinishTier} from './Finish.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {geoToECEF} from './geo.ts';
import {monuments,type Monument} from './monumentPlaces.ts';
import {eyeHub} from './monumentStones.ts';
import {monumentMaterial} from './monumentMason.ts';
import {monumentModel} from './monumentModels.ts';
import {tangent} from './planetGrid.ts';
import {surfaceHeight} from './planetSurface.ts';
import {darkness} from './StreetFurniture.ts';

type Stand={place:Monument;at:T.Vector3;root:T.Group;near?:T.Group;far?:T.Group;turning:{wheel:T.Object3D;cabins?:T.InstancedMesh}[]};
/** Metres a second at the rim of the wheel, sixty metres from its hub. */
const rim=.26,cabins=32;

/** The monuments of the Earth, each at its surveyed place, at its true size. */
export class EarthMonuments{
  readonly root=new T.Group();
  readonly stats={standing:0,built:0};
  private readonly night={value:0};
  private readonly cold={value:0};
  private readonly material=monumentMaterial(this.night,this.cold);
  private readonly stands:Stand[]=monuments.map(place=>{
    const {x,y,z}=geoToECEF({lat:place.lat,lon:place.lon,altitude:0}),root=new T.Group();root.name=place.name;root.matrixAutoUpdate=false;root.visible=false;
    return {place,at:new T.Vector3(x,y,z),root,turning:[]};
  });
  private readonly models=new Map<string,T.BufferGeometry>();
  constructor(){this.root.name='Monuments';}

  private model(id:string,fine:boolean){
    const key=id+(fine?'':'-loin');let g=this.models.get(key);
    if(!g){this.models.set(key,g=monumentModel(id,fine));this.stats.built++;}
    return g;
  }
  private build(s:Stand,fine:boolean){
    const g=new T.Group(),{id}=s.place;g.add(new T.Mesh(this.model(id,fine),this.material));
    if(id==='eye'){
      const wheel=new T.Mesh(this.model('eyeWheel',fine),this.material),cars=new T.InstancedMesh(this.model('eyeCapsule',fine),this.material,cabins);
      wheel.position.set(...eyeHub);cars.position.set(...eyeHub);cars.frustumCulled=false;g.add(wheel,cars);s.turning.push({wheel,cabins:cars});
    }
    s.root.add(g);if(!s.root.parent)this.root.add(s.root);return g;
  }

  update(frame:PlanetFrame,tier:FinishTier){
    const {stats}=this,eye=new T.Vector3().copy(geoToECEF({lat:frame.lat,lon:frame.lon,altitude:frame.altitude}) as T.Vector3);let here:T.Matrix4|undefined,built=false;
    stats.standing=0;
    for(const s of this.stands){
      // Seen as long as it covers a few pixels.
      const d=s.at.distanceTo(eye),{height,lat,lon,front}=s.place;s.root.visible=d<Math.min(60_000,height*200+4000);
      if(!s.root.visible)continue;
      const near=d<(tier==='eco'?450:tier==='auto'?1100:2200)+height;
      // One model a frame: the far one stands in until the near one is ready.
      if(!built&&(near?!s.near:!s.far)){built=true;if(near)s.near=this.build(s,true);else s.far=this.build(s,false);}
      const shown=near?s.near??s.far:s.far??s.near;if(!shown){s.root.visible=false;continue;}
      if(s.near)s.near.visible=shown===s.near;if(s.far)s.far.visible=shown===s.far;
      here??=tangent(frame.lat,frame.lon).inverse;
      s.root.matrix.multiplyMatrices(here,tangent(lat,lon).matrix).multiply(new T.Matrix4().makeRotationY(Math.PI-front*Math.PI/180).setPosition(0,surfaceHeight(lat,lon),0));
      s.root.matrixWorldNeedsUpdate=true;stats.standing++;
      for(const {wheel,cabins:cars} of s.turning){
        const turn=frame.time*rim/60%(2*Math.PI);wheel.rotation.z=-turn;if(!cars)continue;
        for(let i=0;i<cabins;i++){const a=turn+(i+.5)/cabins*2*Math.PI;cars.setMatrixAt(i,new T.Matrix4().makeTranslation(Math.sin(a)*61.6,Math.cos(a)*61.6,0));}
        cars.instanceMatrix.needsUpdate=true;
      }
    }
    this.night.value=darkness(frame);this.cold.value=Number(frame.thermal);
    this.material.color.setHex(frame.thermal?0x33505f:0xffffff);this.material.emissive.setHex(frame.thermal?0x052a46:0);
  }
  dispose(){
    this.root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});
    for(const g of this.models.values())g.dispose();
    this.models.clear();this.root.clear();this.root.removeFromParent();this.material.dispose();
  }
}
