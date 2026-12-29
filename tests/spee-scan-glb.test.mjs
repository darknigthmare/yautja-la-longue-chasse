import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeGlbScan,maxGlbBytes} from '../app/game/spee/scanGlb.ts';
import {selectScans,SurveyMeshes,scanStatus} from '../app/game/spee/planetScans.ts';
import {scanTop} from '../app/game/spee/planetScanContacts.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {footing} from '../app/game/spee/planetWalk.ts';
import {flightRoof} from '../app/game/spee/planetObstacles.ts';

// Blender-style binary tile. The same geometry is reused from a mirrored
// child and a translated sibling. Colours are normalized; positions and
// texture coordinates are interleaved, with padding after the indices.
function binary(change=()=>{}){
  const bin=Buffer.alloc(152);
  const points=[[-10,0,-12],[10,0,-12],[0,0,10]];
  points.forEach(([x,y,z],i)=>{
    [x,y,z,i===0?0:1,i===2?1:0].forEach((v,j)=>bin.writeFloatLE(v,20*i+4*j));
    bin[60+i*4+i]=255;bin[63+i*4]=255;
    bin.writeUInt16LE(i,72+2*i);
  });
  const doc={
    asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{translation:[0,5,0],children:[1,2]},{mesh:0},{mesh:0,translation:[30,2,0],scale:[-1,1,1]}],
    meshes:[{primitives:[{attributes:{POSITION:0,COLOR_0:1,TEXCOORD_0:3},indices:2,material:0}]}],
    materials:[{pbrMetallicRoughness:{baseColorFactor:[.5,.25,1,1]}}],
    buffers:[{byteLength:bin.length}],bufferViews:[
      {buffer:0,byteLength:60,byteStride:20},{buffer:0,byteOffset:60,byteLength:12},
      {buffer:0,byteOffset:72,byteLength:6},{buffer:0,byteOffset:80,byteLength:72}],
    accessors:[
      {componentType:5126,type:'VEC3',bufferView:0,count:3},
      {componentType:5121,type:'VEC4',bufferView:1,count:3,normalized:true},
      {componentType:5123,type:'SCALAR',bufferView:2,count:3},
      {componentType:5126,type:'VEC2',bufferView:0,count:3,byteOffset:12}],
  };
  change(doc,bin);
  const raw=Buffer.from(JSON.stringify(doc)),n=(raw.length+3)&~3;
  const bytes=Buffer.alloc(28+n+bin.length,32);
  [0x46546c67,2,bytes.length,n,0x4e4f534a].forEach((v,i)=>bytes.writeUInt32LE(v,4*i));
  raw.copy(bytes,20);bytes.writeUInt32LE(bin.length,20+n);bytes.writeUInt32LE(0x004e4942,24+n);bin.copy(bytes,28+n);
  return bytes.buffer;
}

function textured(doc,b){
  doc.images=[{bufferView:3,mimeType:'image/png'}];doc.textures=[{source:0}];
  doc.materials[0].pbrMetallicRoughness.baseColorTexture={index:0};
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEAQH/zdnvwQAAAABJRU5ErkJggg==','base64').copy(b,80);
}

test('georeferenced GLB keeps metric node transforms, indices, colour factors and draw groups',async()=>{
  const tile=await decodeGlbScan(binary());
  assert.equal(tile.materials.length,1);assert.equal(tile.geometry.groups.length,2);
  assert.deepEqual([...tile.geometry.index.array],[0,1,2,4,3,5]);
  assert.deepEqual([...tile.geometry.attributes.position.array],[-10,5,-12,10,5,-12,0,5,10,40,7,-12,20,7,-12,30,7,10]);
  assert.deepEqual([...tile.geometry.attributes.color.array.slice(0,9)],[.5,0,0,0,.25,0,0,0,1]);
  assert.equal(tile.bytes,156);
  tile.dispose();
  const raw=await decodeGlbScan(binary(doc=>delete doc.meshes[0].primitives[0].indices));
  assert.deepEqual([...raw.geometry.index.array],[0,1,2,4,3,5]);raw.dispose();
});

test('local texture is decoded once, included in the live budget, and released on eviction or cancellation',async t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'createImageBitmap');
  t.after(()=>original?Object.defineProperty(globalThis,'createImageBitmap',original):delete globalThis.createImageBitmap);
  let reads=0,closes=0;
  Object.defineProperty(globalThis,'createImageBitmap',{configurable:true,value:async(blob,opts)=>{
    assert.equal(blob.type,'image/png');assert.equal(opts.resizeWidth,1);
    reads++;return {close:()=>closes++};
  }});
  const tile=await decodeGlbScan(binary(textured));
  assert.equal(reads,1);assert.equal(closes,0);assert.equal(tile.materials[0].map.flipY,false);
  assert.equal(tile.geometry.getAttribute('uv').count,6);assert.ok(tile.bytes>204);
  tile.dispose();assert.equal(closes,1);
  assert.equal(await decodeGlbScan(binary(textured),()=>reads>1),undefined);
  assert.equal(reads,2);assert.equal(closes,2);
  for(const invalid of [
    (d,b)=>b.writeUInt32BE(20000,80+16),d=>d.images[0].uri='file:///fake.png',
    d=>d.images[0].mimeType='image/svg+xml',d=>d.textures[0].source=-7,
    d=>delete d.meshes[0].primitives[0].attributes.TEXCOORD_0,
  ])await assert.rejects(decodeGlbScan(binary((d,b)=>{textured(d,b);invalid(d,b);})),RangeError);
  assert.equal(reads,2);
});

test('corrupt or oversized packets, out-of-bounds vertices, linked buffers and scene cycles fail before publication',async()=>{
  for(const invalid of [
    d=>d.buffers[0].uri='https://invalid.example/test.bin',d=>d.buffers[0].byteLength++,
    d=>d.nodes[1].children=[0],d=>d.nodes[0].rotation=[0,0,0,0],d=>d.nodes[2].scale[0]=0,
    d=>d.nodes[0].translation[1]=516,d=>d.accessors[0].count=65536,
    d=>d.bufferViews[0].byteStride=8,d=>d.accessors[2].bufferView=42,
    d=>d.accessors[1].normalized=false,d=>d.meshes[0].primitives[0].mode=0,
    d=>d.extensionsRequired=['KHR_draco_mesh_compression'],d=>d.animations=[{}],
    (d,b)=>b.writeUInt16LE(3,72),(d,b)=>b.writeFloatLE(NaN,4),
  ])await assert.rejects(decodeGlbScan(binary(invalid)),RangeError);
  await assert.rejects(decodeGlbScan(binary().slice(0,-1)),RangeError);
  await assert.rejects(decodeGlbScan(new ArrayBuffer(maxGlbBytes+1)),RangeError);
  assert.equal(await decodeGlbScan(binary(),()=>true),undefined);
});

test('the streamed GLB contributes its triangles to flight and walking, then releases both on departure',async t=>{
  const p={lat:24.3,lon:9.5,altitude:surfaceHeight(24.3,9.5)};
  const chart=tangent(p.lat,p.lon),layer=new SurveyMeshes(),prefix=[p.lat,p.lon,p.altitude].join('_');
  const file=new File([binary()],prefix+'_2.glb');
  selectScans([file]);
  t.after(()=>{layer.dispose();selectScans(null);});
  assert.throws(()=>selectScans([file,new File([binary()],prefix+'_2.ply')]),RangeError);
  assert.deepEqual(scanStatus(),{files:1,sites:1,errors:0});
  const step=()=>layer.update({...p,altitude:p.altitude+5,agl:5,thermal:false},chart);
  for(let i=0;i<80;i++){
    step();if(!layer.stats.loading)break;
    await new Promise(resolve=>setTimeout(resolve,2));
  }
  assert.equal(layer.stats.drawn,1);
  assert.equal(layer.stats.collisionFaces,2);
  assert.ok(Math.abs(flightRoof(p.lat,p.lon,.2)-p.altitude-5)<.001);
  assert.equal(footing(p,p.altitude+5,.1,true).deck,'scan');
  layer.update({...p,agl:3100},chart);
  assert.equal(scanTop(p,.2),null);assert.equal(layer.stats.bytes,0);
});
