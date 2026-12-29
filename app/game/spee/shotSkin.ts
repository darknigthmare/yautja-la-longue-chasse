import * as T from 'three';
import {flagshipHull} from '../systems/flagshipHulls';
import {Carrier} from './Carrier';
import {createShip,setShipFlying} from './models';
import {fleetShip} from './yautjaFleet';
import type {FoeShip} from './duelSockets';
import type {Vec3} from './solar';

/** Fixed local skin at cruise configuration. Each patch covers 32 consecutive
 * triangles of the original mesh. A passing shot normally misses even the
 * outer box. Avoid allocations and a scene raycast per triangle. */
const stride=32*9;
const tri=new T.Triangle(),p=new T.Vector3(),v=new T.Vector3(),q=new T.Vector3(),n=new T.Vector3();
const vertex=new T.Vector3();
export type SkinHit={fraction:number;point:Vec3};
export class ShotSkin{
  readonly bounds=new T.Box3();
  private readonly faces:Float32Array;
  private readonly patches:Float32Array;
  constructor(root:T.Object3D){
    const shapes:{geometry:T.BufferGeometry;matrix:T.Matrix4}[]=[];
    let count=0;
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert();
    // In-flight shutters and fins belong to the hull. Exclude actors,
    // part scars, transparent tracers and other later effects.
    root.traverseVisible(o=>{
      if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o.material?.transparent&&o.name!=='cockpit-viewport')return;
      const geometry:T.BufferGeometry=o.geometry;
      if(!geometry.attributes.position)return;
      count+=geometry.index?.count??geometry.attributes.position.count;
      shapes.push({geometry,matrix:inverse.clone().multiply(o.matrixWorld)});
    });
    const data=this.faces=new Float32Array(count*3);
    let at=0;
    for(const {geometry:g,matrix} of shapes){
      const src=g.attributes.position,index=g.index;
      const total=index?.count??src.count;
      const direct=matrix.equals(identity)&&!index&&src.itemSize===3&&!('isInterleavedBufferAttribute' in src);
      if(direct){data.set(src.array,at);at+=total*3;continue;}
      for(let j=0;j<total;j++,at+=3){
        vertex.fromBufferAttribute(src,index?index.getX(j):j).applyMatrix4(matrix).toArray(data,at);
      }
    }
    const boxes=this.patches=new Float32Array(Math.ceil(data.length/stride)*6);
    for(let i=0,k=0;i<data.length;i+=stride,k+=6){
      const end=Math.min(data.length,i+stride);
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
      for(let j=i;j<end;j+=3){
        x=Math.min(x,data[j]);X=Math.max(X,data[j]);
        y=Math.min(y,data[j+1]);Y=Math.max(Y,data[j+1]);
        z=Math.min(z,data[j+2]);Z=Math.max(Z,data[j+2]);
      }
      boxes[k]=x;boxes[k+1]=y;boxes[k+2]=z;boxes[k+3]=X;boxes[k+4]=Y;boxes[k+5]=Z;
      this.bounds.expandByPoint(vertex.set(x,y,z)).expandByPoint(vertex.set(X,Y,Z));
    }
  }
  get triangles(){return this.faces.length/9;}
  /** First contact of a swept ball with either face, an edge or a corner.
   * Support-plane advancement is conservative even at orbital speed. */
  sweep(a:Vec3,b:Vec3,radius:number):SkinHit|undefined{
    const x=Math.min(a.x,b.x)-radius,y=Math.min(a.y,b.y)-radius,z=Math.min(a.z,b.z)-radius;
    const X=Math.max(a.x,b.x)+radius,Y=Math.max(a.y,b.y)+radius,Z=Math.max(a.z,b.z)+radius;
    const {min,max}=this.bounds;
    if(min.x>X||min.y>Y||min.z>Z||max.x<x||max.y<y||max.z<z)return;
    const boxes=this.patches,src=this.faces;
    let first=1.0000001,px=0,py=0,pz=0;
    v.subVectors(b,a);
    for(let k=0,i=0;k<boxes.length;k+=6,i+=stride){
      if(boxes[k]>X||boxes[k+1]>Y||boxes[k+2]>Z||boxes[k+3]<x||boxes[k+4]<y||boxes[k+5]<z)continue;
      const end=Math.min(src.length,i+stride);
      for(let j=i;j<end;j+=9){
        if(Math.min(src[j],src[j+3],src[j+6])>X||Math.max(src[j],src[j+3],src[j+6])<x||
          Math.min(src[j+1],src[j+4],src[j+7])>Y||Math.max(src[j+1],src[j+4],src[j+7])<y||
          Math.min(src[j+2],src[j+5],src[j+8])>Z||Math.max(src[j+2],src[j+5],src[j+8])<z)continue;
        tri.a.fromArray(src,j);tri.b.fromArray(src,j+3);tri.c.fromArray(src,j+6);
        for(let t=0,step=0;t<first&&step<16;step++){
          tri.closestPointToPoint(p.copy(a).addScaledVector(v,t),q);
          const distance=n.subVectors(p,q).length();
          if(distance<=radius+.00001){
            first=t;px=q.x;py=q.y;pz=q.z;
            if(t===0)return {fraction:0,point:{x:px,y:py,z:pz}};
            break;
          }
          const along=-n.dot(v);
          if(!(along>1e-12))break;
          t+=distance*(distance-radius)/along;
        }
      }
    }
    if(first<=1)return {fraction:first,point:{x:px,y:py,z:pz}};
  }
}

const identity=new T.Matrix4(),skins=new Map<string,ShotSkin>();
/** Prime with the game's own mesh. Only two combatants and one spare hull
 * can be resident. No references to materials, GPU buffers or actors. */
export function primeSkin(id:string,model:T.Object3D){
  const found=skins.get(id);
  if(found)return found;
  if(skins.size>=3)skins.delete(skins.keys().next().value!);
  const skin=new ShotSkin(model);
  skins.set(id,skin);
  return skin;
}
/** CPU-only games and ticks that precede the first frame use the same models. */
export function shotSkin(id:string){
  const found=skins.get(id);
  if(found)return found;
  if(id==='carrier'){
    const carrier=new Carrier();
    const skin=primeSkin(id,carrier.root.getObjectByName('carrier-hull')!);
    carrier.dispose();return skin;
  }
  const spec=flagshipHull(id),root=spec?createShip(false,spec):fleetShip(id as FoeShip).root;
  if(spec)setShipFlying(root,true);
  const skin=primeSkin(id,root);
  root.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();for(const mat of [m.material].flat())mat.dispose();}});
  return skin;
}
