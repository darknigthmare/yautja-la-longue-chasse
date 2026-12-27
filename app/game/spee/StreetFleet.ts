import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {decorMaterialV1,decorTintsV1,decorUrlV1,readDecorSheetV1,type DecorSheetV1} from '../isles/islesDecorKitV1.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {darkness} from './StreetFurniture.ts';

/** The modelled vehicles of the streets, from the props made in Blender, at their true sizes. */
export type Vehicle='car'|'taxi'|'van'|'truck'|'bus'|'motorbike';
/** Half length in metres, as measured on the models. */
export const vehicleHalf:Record<Vehicle,number>={car:2.12,taxi:2.12,van:2.43,truck:3.45,bus:5.07,motorbike:1.03};
const wide:Record<Vehicle,number>={car:.72,taxi:.72,van:.78,truck:.95,bus:1.1,motorbike:0};
/** What drives on a street of this width; yellow cabs only where they are at home. */
export function vehicleOf(draw:number,width:number,lat:number,lon:number):Vehicle{
  if(draw<.06&&width>=8)return 'bus';
  if(draw<.13&&width>=6)return 'truck';
  if(draw<.26)return 'van';
  if(draw<.35)return 'motorbike';
  if(draw<.62&&lat>40.4&&lat<41&&lon> -74.3&&lon< -73.6)return 'taxi';
  return 'car';
}
const paints=['#c9ccc9','#1f2225','#7d868b','#d9d8d2','#26405f','#7a2322','#4a4f52','#e6e5df','#3a5145','#8b7a5c'];
type Ride={at:T.Matrix4;tint:T.Color;distance:number;kind:Vehicle};
const room=64;

export class StreetFleet{
  private sheet?:DecorSheetV1;
  private asked=false;
  private gone=false;
  private material?:T.MeshStandardMaterial;
  private readonly pools=new Map<string,T.InstancedMesh>();
  private readonly rides:Ride[]=[];
  private readonly beams=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  private readonly glow=new T.MeshBasicMaterial({color:0xfff0cf,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  get ready(){return !!this.sheet;}
  private load(){
    if(this.asked||typeof document==='undefined')return;
    this.asked=true;
    // Without the file (offline page, lost network) the plain cars stay.
    new GLTFLoader().loadAsync(decorUrlV1('vehicules')).then(g=>{
      if(this.gone)return;const sheet=readDecorSheetV1(g.scene);if(!sheet)return;
      this.material=decorMaterialV1((sheet.material as T.MeshStandardMaterial).clone());this.sheet=sheet;
    },()=>undefined);
  }
  begin(){this.rides.length=0;}
  add(kind:Vehicle,at:T.Matrix4,seed:number,distance:number){
    const list=kind==='car'||kind==='van'||kind==='truck'||kind==='motorbike'?paints:decorTintsV1(kind,['#d8dcd8','#3f6f86','#a8b34a']);
    this.rides.push({kind,at:at.clone(),tint:new T.Color(list[Math.abs(Math.imul(seed,2654435761)>>>8)%list.length]),distance});
  }
  private pool(key:string,make:()=>[T.BufferGeometry,T.Material],parent:T.Group){
    let mesh=this.pools.get(key);
    if(!mesh){mesh=new T.InstancedMesh(...make(),room);mesh.name='Rue · '+key;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,new T.Color());mesh.count=0;this.pools.set(key,mesh);}
    if(mesh.parent!==parent)parent.add(mesh);
    return mesh;
  }
  /** Draws what was added. False while the models are not there. */
  flush(parent:T.Group,f:PlanetFrame){
    this.load();if(!this.sheet||!this.material){return false;}
    for(const m of this.pools.values())m.count=0;
    const night=f.thermal?0:darkness(f),m=new T.Matrix4(),white=new T.Color(1,1,1),put=(mesh:T.InstancedMesh,at:T.Matrix4,tint:T.Color)=>{if(mesh.count<room){mesh.setMatrixAt(mesh.count,at);mesh.setColorAt(mesh.count++,tint);}};
    for(const {kind,at,tint,distance} of this.rides){
      const shape=this.sheet.shapes.get(kind);if(!shape)continue;
      const level=Math.min(shape.levels.length-1,distance<18?0:distance<60?1:2);
      put(this.pool(kind+level,()=>[shape.levels[level],this.material!],parent),m.copy(at).scale(new T.Vector3().setScalar(shape.scale)),tint);
      if(night<=.05)continue;
      const half=vehicleHalf[kind],w=wide[kind];
      for(const s of w?[-1,1]:[0]){
        put(this.pool('phares',()=>[lens(1,.95,.82),this.beams],parent),m.copy(at).multiply(new T.Matrix4().makeTranslation(s*w,kind==='truck'||kind==='bus'?.85:.68,half-.02)),white);
        put(this.pool('feux',()=>[lens(1,.06,.03),this.beams],parent),m.copy(at).multiply(new T.Matrix4().makeRotationY(Math.PI).setPosition(s*w,kind==='truck'||kind==='bus'?.95:.78,.02-half)),white);
      }
      put(this.pool('faisceaux',()=>{const g=new T.CircleGeometry(1,26).rotateX(-Math.PI/2),p=g.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.fill(i?0:1,3*i,3*i+3);g.setAttribute('color',new T.BufferAttribute(c,3));this.glow.vertexColors=true;return [g,this.glow];},parent),m.copy(at).multiply(new T.Matrix4().makeScale(2.3,1,6).setPosition(0,.1,half+4.4)),white);
    }
    this.glow.opacity=.17*night;this.material.emissive.setHex(f.thermal?0x982e0c:0);this.material.color.setHex(f.thermal?0x555555:0xffffff);
    for(const mesh of this.pools.values()){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true;}
    return true;
  }
  hide(){for(const m of this.pools.values()){m.count=0;m.visible=false;m.removeFromParent();}}
  dispose(){this.gone=true;for(const m of this.pools.values()){m.removeFromParent();m.dispose();}this.pools.clear();this.sheet?.shapes.forEach(s=>s.levels.forEach(g=>g.dispose()));this.material?.dispose();this.beams.dispose();this.glow.dispose();this.sheet=undefined;}
}
function lens(r:number,g:number,b:number){
  const geo=new T.SphereGeometry(.085,10,6).scale(1.35,.8,.35),n=geo.getAttribute('position').count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set([r*2.4,g*2.4,b*2.4],3*i);
  geo.setAttribute('color',new T.BufferAttribute(c,3));return geo;
}
