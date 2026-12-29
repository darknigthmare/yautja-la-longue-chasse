import * as T from 'three';
import {indicesOf,installIndices} from './sculpt';

type Slot={name:string;stride:number;normalized:boolean;data:T.TypedArray};
type Scalar=[number,number,number];
export type Solid={
  attributes:Slot[];
  index?:T.TypedArray;
  sight?:Float32Array;
  box?:[Scalar,Scalar];
  sphere?:[Scalar,number];
  levels:[number,T.TypedArray][];
};
/** A worker keeps its source library for the next resident. Transfer
 * private copies of shared buffers and send private stone casts directly.
 * A light level is only a list of indices into the same original skin. */
export class Crate{
  readonly buffers:ArrayBuffer[]=[];
  bytes=0;
  private move(a:T.TypedArray,held:boolean){
    const data=held?a.slice():a;
    const buffer=data.buffer as ArrayBuffer;
    this.buffers.push(buffer);this.bytes+=buffer.byteLength;
    return data;
  }
  pack(g:T.BufferGeometry,held=true):Solid{
    if(!g.boundingSphere)g.computeBoundingSphere();
    const box=g.boundingBox,s=g.boundingSphere!,levels=indicesOf(g);
    return {
      attributes:Object.entries(g.attributes).map(([name,a])=>({
        name,stride:a.itemSize,normalized:a.normalized,data:this.move(a.array,held),
      })),
      ...(g.userData.sight?{sight:this.move(g.userData.sight as Float32Array,held) as Float32Array}:{}),
      index:g.index?this.move(g.index.array,held):undefined,
      box:box?[box.min.toArray(),box.max.toArray()]:undefined,
      sphere:[s.center.toArray(),s.radius],
      levels:levels?[...levels].map(([n,mesh])=>[n,this.move(mesh.index!.array,held)]):[],
    };
  }
}
export function unpack(s:Solid){
  const g=new T.BufferGeometry();
  for(const a of s.attributes)g.setAttribute(a.name,new T.BufferAttribute(a.data,a.stride,a.normalized));
  if(s.sight)g.userData.sight=s.sight;
  if(s.index)g.setIndex(new T.BufferAttribute(s.index,1));
  if(s.box)g.boundingBox=new T.Box3(new T.Vector3(...s.box[0]),new T.Vector3(...s.box[1]));
  if(s.sphere)g.boundingSphere=new T.Sphere(new T.Vector3(...s.sphere[0]),s.sphere[1]);
  for(const [cell,index] of s.levels)installIndices(g,cell,new T.BufferAttribute(index,1));
  return g;
}
