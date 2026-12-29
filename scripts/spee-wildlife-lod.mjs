/** Bake compact metre-scale silhouettes for the whole terrestrial roster.
 * node scripts/spee-wildlife-lod.mjs after updating the regional GLBs.
 * Only positions, ambient colour and principal bones survive. No external
 * texture or additional network request is needed for this first pose. */
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {MeshoptSimplifier as simplify} from 'meshoptimizer';
import sharp from 'sharp';
import {regionalFiles,skinUrl} from '../app/game/spee/earthModels.ts';

await simplify.ready;
const joints=['root','neck','head','leg0','leg1','leg2','leg3','shin0','shin1','shin2','shin3','tail','tail1'];
const rounded=v=>v.map(t=>Math.round(t*10000)/10000);
/** Separate hairs and whiskers are thin closed shells. Simplifying those
 * together with the trunk can spend the entire triangle budget on hairs.
 * Preserve the largest connected components (body, paired ears and horns)
 * before the quadrics are evaluated. */
function majorParts(triangles,count){
  const link=Uint32Array.from({length:count},(_,i)=>i);
  function root(i){
    while(link[i]!==i)i=link[i]=link[link[i]];
    return i;
  }
  for(let i=0;i<triangles.length;i+=3){
    const a=root(triangles[i]);
    link[root(triangles[i+1])]=a;
    link[root(triangles[i+2])]=a;
  }
  const sizes=new Map();
  for(let i=0;i<triangles.length;i+=3){
    const a=root(triangles[i]);
    sizes.set(a,(sizes.get(a)??0)+1);
  }
  const all=[...sizes].sort((a,b)=>b[1]-a[1]);
  const keep=new Set(all.slice(0,9).map(([v])=>v));
  return triangles.filter(v=>keep.has(root(v)));
}

async function bake(name){
  const bytes=await readFile(new URL('../public'+skinUrl(name),import.meta.url));
  const size=bytes.readUInt32LE(12);
  const scene=JSON.parse(bytes.toString('utf8',20,20+size));
  const get=id=>{
    const v=scene.bufferViews[id],start=28+size+(v.byteOffset??0);
    return bytes.subarray(start,start+v.byteLength);
  };
  const accessor=(i,Class,n)=>{
    const a=scene.accessors[i],data=get(a.bufferView);
    const out=new Class(data.buffer,data.byteOffset+(a.byteOffset??0),a.count*n);
    assert.equal(data.byteLength,out.byteLength);
    return out;
  };
  const mesh=scene.meshes.find(m=>m.name.endsWith('_1')).primitives[0],attr=mesh.attributes;
  const point=accessor(attr.POSITION,Float32Array,3);
  const uv=accessor(attr.TEXCOORD_0,Uint16Array,2);
  const bone=accessor(attr.JOINTS_0,Uint8Array,4);
  const weight=accessor(attr.WEIGHTS_0,Uint8Array,4);
  const order=scene.skins[0].joints.map(i=>scene.nodes[i].name);
  const image=scene.textures[scene.materials[mesh.material].pbrMetallicRoughness.baseColorTexture.index];
  const tex=get(scene.images[image.extensions?.EXT_texture_webp.source??image.source].bufferView);
  const {data,info}=await sharp(tex).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.channels,3);
  // UV islands split otherwise identical positions. Weld across those seams
  // before simplification, then sample the original atlas at retained vertices.
  const weld=simplify.generatePositionRemap(point,3);
  const welded=Uint32Array.from(accessor(mesh.indices,Uint16Array,1),v=>weld[v]);
  const kept=majorParts(welded,point.length/3);
  const [triangles]=simplify.simplify(kept,point,3,Math.min(kept.length,300*3),.3,['Regularize','Permissive']);
  const [remap,n]=simplify.compactMesh(triangles);
  assert(n>35&&n<=255&&triangles.length<=1200,name+' '+n+' vertices '+triangles.length/3+' triangles');
  const bounds=scene.accessors[attr.POSITION],lo=rounded(bounds.min),hi=rounded(bounds.max);
  const out=Buffer.alloc(n*7+triangles.length);
  for(let i=0;i<remap.length;i++){
    const index=remap[i];
    if(index>=n)continue;
    const o=index*7;
    for(let j=0;j<3;j++){
      out[o+j]=Math.round(255*(point[3*i+j]-lo[j])/(hi[j]-lo[j]));
    }
    const u=Math.round(uv[2*i]*(info.width-1)/65535),v=Math.round(uv[2*i+1]*(info.height-1)/65535);
    const k=3*(u+v*info.width);
    data.copy(out,o+3,k,k+3);
    let primary=4*i;
    for(let j=1;j<4;j++)if(weight[4*i+j]>weight[primary])primary=4*i+j;
    const part=order[bone[primary]];
    out[o+6]=Math.max(0,joints.indexOf(/^ear|^trunk/.test(part)?'head':part));
  }
  out.set(triangles,n*7);
  const at=name=>scene.nodes.find(b=>b.name===name).translation;
  const hip=rounded([at('leg0')[0],at('leg0')[1],at('leg0')[2],at('leg1')[1],at('leg1')[2]]);
  return {lo,hi,hip,n,mesh:out.toString('base64')};
}

const list=process.argv.slice(2);
const models={};
for(const name of list.length?list:regionalFiles){
  const q=await bake(name);
  models[name]=q;
  console.log(name,q.n,(Buffer.from(q.mesh,'base64').length-7*q.n)/3);
}
if(!list.length){
  const url=new URL('../app/game/spee/data/regionalShapes.json',import.meta.url);
  await writeFile(url,JSON.stringify(models)+'\n');
}
