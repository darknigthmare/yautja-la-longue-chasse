import * as T from 'three';
import {gearMaterial} from './yautjaForge';
import {maskGesture,type MaskKit,type MaskSite} from './visor';

export type RestingPoint={pos:T.Vector3;yaw:number;normal?:T.Vector3};
type Plate=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
const up=new T.Vector3(0,1,0),tip=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
const flip=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI);

/** Also used by the fitting mirror and by the carrier's walking body. */
export function dressPlate(hunter:T.Group,k?:MaskKit){
  const source=hunter.userData.faceplate as Plate|undefined;
  if(!source)return;
  const wear=source.material.userData.shellWear;
  if(wear)wear.value=1-(k?.unit?.condition??100)/100;
  source.visible=!k?.anchor||maskGesture(k).fall<=0;
  return source;
}

/** One shell. The moving copy borrows the exact geometry of the face.
 * Its finish doesn't share the hunter's cloak or cutaway shader. */
export class VisorView{
  private loose?:Plate;
  private readonly rest=new T.Quaternion();
  private readonly frame=new T.Quaternion();
  private readonly offset=new T.Vector3();
  private readonly centre=new T.Vector3();
  get resting(){return this.shadow?.visible?this.shadow.position:undefined;}
  private shadow?:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
  constructor(private readonly root:T.Object3D){}

  hide(){
    if(this.shadow)this.shadow.visible=false;
    if(this.loose)this.loose.visible=false;
  }
  update(hunter:T.Group,k:MaskKit|undefined,at:(site:MaskSite)=>RestingPoint|undefined){
    const source=dressPlate(hunter,k);
    this.hide();
    if(!k?.anchor||!source||source.visible)return;
    const floor=at(k.anchor);
    if(!floor)return;
    const {fall}=maskGesture(k),geo=source.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    if(!this.loose){
      const cover=this.loose=new T.Mesh(geo,gearMaterial());
      cover.name='dropped-visor';cover.receiveShadow=true;cover.castShadow=true;
      const shade=this.shadow=new T.Mesh(new T.PlaneGeometry(.61,.49),new T.MeshBasicMaterial({
        transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,color:0x100b08}));
      shade.material.onBeforeCompile=g=>{
        g.vertexShader='varying vec2 shadePt;\n'+g.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshadePt=uv-.5;');
        g.fragmentShader='varying vec2 shadePt;\n'+g.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.17,.5,length(shadePt));');
      };
      this.root.add(cover,shade);
    }
    const cover=this.loose,shade=this.shadow!,box=geo.boundingBox!;
    cover.geometry=geo;cover.visible=true;
    const alloy=source.material.userData.alloy;
    if(alloy)cover.material.userData.alloy.value.copy(alloy.value);
    cover.material.userData.shellWear.value=1-(k.unit?.condition??100)/100;
    source.updateWorldMatrix(true,false);
    source.matrixWorld.decompose(cover.position,cover.quaternion,cover.scale);
    // Interpolate the centre of mass, never the neck hinge. Rest on the
    // rear rim (local +Z), face looking outwards, tangent to the floor.
    const n=floor.normal??up;
    this.frame.setFromUnitVectors(up,n);
    this.rest.setFromAxisAngle(up,-floor.yaw).premultiply(this.frame).multiply(tip);
    const centre=box.getCenter(this.centre).multiply(cover.scale);
    const offset=this.offset.copy(centre).applyQuaternion(cover.quaternion);
    cover.position.add(offset);
    const depth=box.max.z*cover.scale.z-centre.z;
    offset.copy(floor.pos).addScaledVector(n,depth+.003);
    cover.position.lerp(offset,fall);
    cover.quaternion.slerp(this.rest,fall);
    cover.position.sub(centre.applyQuaternion(cover.quaternion));
    shade.visible=fall>.5;shade.material.opacity=(fall-.5)*.95;
    shade.position.copy(floor.pos).addScaledVector(n,.004);
    shade.quaternion.copy(this.rest).multiply(flip);
    shade.scale.copy(cover.scale);
  }
  dispose(){
    this.loose?.removeFromParent();this.loose?.material.dispose();
    this.shadow?.removeFromParent();this.shadow?.material.dispose();this.shadow?.geometry.dispose();
    this.loose=undefined;this.shadow=undefined;
  }
}
