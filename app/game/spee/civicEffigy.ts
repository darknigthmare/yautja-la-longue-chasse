import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {animateHunter} from './animateHunter';
import {coarser,installIndices} from './sculpt';
import {hold,yautja} from './yautjaHunter';

const bone = new T.Matrix4(), rest = new T.Vector3();
/** Where a skinned point stands in the world. The locks have no bones, only their matrices. */
function bent(m: T.SkinnedMesh, i: number, out: T.Vector3) {
  const {position, skinIndex, skinWeight} = m.geometry.attributes; rest.fromBufferAttribute(position, i).applyMatrix4(m.bindMatrix); let x = 0, y = 0, z = 0;
  for (let k = 0; k < 4; k++) { const w = skinWeight.getComponent(i, k); if (!w) continue; out.copy(rest).applyMatrix4(bone.fromArray(m.skeleton.boneMatrices!, skinIndex.getComponent(i, k) * 16)); x += out.x * w; y += out.y * w; z += out.z * w; }
  return out.set(x, y, z);
}
/** The whole body of a hunter, hide, mask, locks and gear, frozen into one mesh: what the sculptors of the city copied. */
function cast(look: string, spear: boolean) {
  const group = yautja(look); animateHunter(group, 0, false, false); if (spear) hold(group, 1, true); group.updateMatrixWorld(true);
  const parts: T.BufferGeometry[] = [], p = new T.Vector3(), tone = new T.Color();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.bare || o instanceof T.InstancedMesh) return;
    for (let q: T.Object3D | null = o; q; q = q.parent) if (!q.visible) return;
    const from = o.geometry as T.BufferGeometry, n = from.getAttribute('position').count, at = new Float32Array(n * 3), hue = new Float32Array(n * 3), dye = from.getAttribute('color'), m = o.material as T.MeshStandardMaterial, skin = o instanceof T.SkinnedMesh ? o : null; skin?.skeleton.update();
    for (let i = 0; i < n; i++) { (skin ? bent(skin, i, p) : o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld)).toArray(at, i * 3); tone.copy(m.color ?? tone.set(0x6b5a48)); if (dye) tone.multiply(new T.Color(dye.getX(i), dye.getY(i), dye.getZ(i))); tone.toArray(hue, i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('color', new T.BufferAttribute(hue, 3)); g.setIndex(from.index ? Array.from(from.index.array) : Array.from({length: n}, (_, i) => i)); g.computeVertexNormals(); parts.push(g);
  });
  const whole = mergeGeometries(parts)!; for (const g of parts) g.dispose();
  group.traverse(o => { if (o instanceof T.Mesh) { if(o instanceof T.SkinnedMesh)o.skeleton.dispose(); (o.material as T.Material).dispose(); } });
  return whole;
}
/** What is left of a colossus: everything under a ragged line. */
function broken(g: T.BufferGeometry, side: number) {
  const p = g.getAttribute('position'), index = g.index!, keep: number[] = [];
  for (let i = 0; i < index.count; i += 3) { const v = [0, 1, 2].map(k => index.getX(i + k)); if (v.every(j => p.getX(j) * side > .012 && p.getY(j) < .74 + .06 * Math.sin(p.getX(j) * 60) + .05 * Math.sin(p.getZ(j) * 47))) keep.push(...v); }
  // What no longer holds to the leg has fallen long ago: belts, plates and hands do not hang in the air.
  const key = (j: number) => Math.round(p.getX(j) * 500) + ',' + Math.round(p.getY(j) * 500) + ',' + Math.round(p.getZ(j) * 500), up = new Map<string, string>(), low = new Map<string, number>();
  const root = (k: string) => { let q = k; while (up.get(q)! !== q) q = up.get(q)!; up.set(k, q); return q; }, names = keep.map(key);
  for (const k of names) up.set(k, k);
  for (let i = 0; i < names.length; i += 3) { const r = root(names[i]); up.set(root(names[i + 1]), r); up.set(root(names[i + 2]), root(r)); }
  keep.forEach((j, i) => { const r = root(names[i]); low.set(r, Math.min(low.get(r) ?? 9, p.getY(j))); });
  const held = keep.filter((_, i) => low.get(root(names[i]))! < .5);
  const out = new T.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a); out.setIndex(held); return out;
}

/** A statue never uncurls a finger. Keep only the vertices still used
 * by one of its visible levels. Quantise before pruning so a preserved
 * triangle always chooses exactly the same three points as the old cast. */
function keep(g:T.BufferGeometry,cells:readonly number[]){
  const views=[g,...cells.map(c=>coarser(g,c))];
  const table=new Int32Array(g.attributes.position.count).fill(-1),selected:number[]=[];
  const indices=views.map(view=>{
    const from=view.index!,idx=new Uint32Array(from.count);
    for(let i=0;i<idx.length;i++){
      const n=from.getX(i);
      if(table[n]<0){table[n]=selected.length;selected.push(n);}
      idx[i]=table[n];
    }
    return new T.BufferAttribute(selected.length<65535?Uint16Array.from(idx):idx,1);
  });
  const result=new T.BufferGeometry();
  for(const [key,a] of Object.entries(g.attributes)){
    const packed=new Float32Array(selected.length*a.itemSize);
    for(let i=0;i<selected.length;i++)for(let j=0;j<a.itemSize;j++)packed[i*a.itemSize+j]=a.getComponent(selected[i],j);
    result.setAttribute(key,new T.BufferAttribute(packed,a.itemSize));
  }
  result.setIndex(indices[0]);
  // Leg fragments used to inherit the full guard's bounding box.
  // Size the statues from the unpruned original as the city does.
  g.computeBoundingBox();result.boundingBox=g.boundingBox!.clone();result.computeBoundingSphere();
  cells.forEach((v,i)=>installIndices(result,v,indices[i+1]));
  return result;
}
export function carved(look:string,type:'guard'|'bust'|'crowd'){
  const source=cast(look,type==='guard');
  if(type==='crowd')return [.1,.2].map(n=>keep(coarser(source,n),[]));
  const stone=coarser(source,type==='guard'?.012:.009);
  const items=type==='guard'?[stone,broken(stone,1),broken(stone,-1)]:[stone];
  return items.map(g=>keep(g,[.046,.115]));
}
