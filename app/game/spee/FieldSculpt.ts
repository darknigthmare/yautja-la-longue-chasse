import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {clad} from './matter';

export type Point=[number,number,number];
export type Hinge={bone:T.Bone;index:number;at:Point};
/** Build in a neutral pose, facing the length of the path (+X).
 * Points are in the same frame throughout. Every limb shares the
 * skin draw, with its own pivot in the rest skeleton. */
const vector=(p:Point)=>new T.Vector3(...p);
export class FieldSculpt{
  private readonly shapes:T.BufferGeometry[]=[];
  readonly bones:T.Bone[]=[];
  readonly root=this.hinge([0,0,0]);
  constructor(private detail=1){}
  hinge(at:Point,parent?:Hinge){
    const bone=new T.Bone(),index=this.bones.length;
    this.bones.push(bone);
    bone.position.set(...at);
    if(parent){parent.bone.add(bone);bone.position.sub(vector(parent.at));}
    return {bone,index,at};
  }
  private put(g:T.BufferGeometry,j:Hinge,c:number){
    const h=g;
    const n=h.attributes.position.count,color=new T.Color(c);
    const colors=new Float32Array(n*3),indices=new Uint16Array(n*4),weights=new Float32Array(n*4);
    for(let i=0;i<n;i++){
      color.toArray(colors,3*i);indices[i*4]=j.index;weights[i*4]=1;
    }
    h.deleteAttribute('uv');
    h.setAttribute('color',new T.BufferAttribute(colors,3));
    h.setAttribute('skinIndex',new T.BufferAttribute(indices,4));
    h.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
    this.shapes.push(h);
  }
  ball(j:Hinge,c:number,at:Point,r:Point,tilt=0,steps=11){
    const n=Math.max(5,Math.round(steps*this.detail));
    const g=new T.SphereGeometry(1,n,Math.max(3,Math.floor(n*.61))).scale(...r);
    if(tilt)g.rotateZ(tilt);
    this.put(g.translate(...at),j,c);
  }
  rod(j:Hinge,c:number,start:Point,end:Point,r:number,w=r,steps=7){
    const v=vector(start),b=vector(end),d=v.distanceTo(b);
    if(d<1e-6)return;
    const g=new T.CylinderGeometry(w,r,d,Math.max(4,Math.round(steps*this.detail)));
    const orient=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(v).divideScalar(d));
    g.applyQuaternion(orient);
    v.lerp(b,.5);
    this.put(g.translate(v.x,v.y,v.z),j,c);
  }
  band(j:Hinge,c:number,at:Point,r:number,w:number){
    const n=Math.max(6,Math.round(16*this.detail));
    this.put(new T.TorusGeometry(r,w,5,n).rotateY(Math.PI*.5).translate(...at),j,c);
  }
  finish(name:string,metal=.12){
    const g=mergeGeometries(this.shapes);
    for(const shape of this.shapes)shape.dispose();
    this.shapes.length=0;
    g.computeBoundingSphere();
    const m=clad(new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:metal}),'hide',.38,.33);
    const mesh=new T.SkinnedMesh(g,m);
    mesh.name=name;mesh.add(this.root.bone);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(this.bones));
    mesh.boundingSphere=g.boundingSphere!.clone();
    mesh.boundingSphere.radius*=1.46;
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
}
