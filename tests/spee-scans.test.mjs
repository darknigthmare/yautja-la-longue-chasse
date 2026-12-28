import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {decodeScan,scanIndex,selectScans,scanStatus,SurveyMeshes} from '../app/game/spee/planetScans.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {geoToECEF} from '../app/game/spee/geo.ts';

import {triangle} from './spee-scan-fixture.mjs';

const file=(level=2,lon='7.42',data=triangle())=>new File([data],'43.73_'+lon+'_18.3_'+level+'.ply');
const home={lat:43.73,lon:7.42,altitude:18.3,agl:0,thermal:false};
const chart=tangent(home.lat,home.lon);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(layer,frame=home,here=chart){
  for(let i=0;i<60;i++){
    layer.update(frame,here);
    if(!layer.stats.loading)return;
    await flush();
  }
  assert.fail('loader remained busy');
}
function createLayer(t,files){
  selectScans(files);
  const layer=new SurveyMeshes();
  t.after(()=>{layer.dispose();selectScans(null);});
  return layer;
}

test('PLY index reads names and sizes only, groups levels, normalizes ±180° and rejects invalid replacements',t=>{
  const group=[0,1,2].map(n=>file(n));
  const result=scanIndex(group);
  assert.equal(result.patches.length,1);
  assert.equal(result.total,3);
  createLayer(t,group);
  for(const files of [[file(0,'180'),file(0,'-180')],[file(3)],[file(1,'181')],
    [new File(['x'],'0_0_3_0.ply')],[{name:'0_0_3_0.ply',size:4*1024**2+1}]]){
    assert.throws(()=>selectScans(files),RangeError);
    assert.deepEqual(scanStatus(),{files:3,sites:1,errors:0});
  }
});

test('PLY decoder maps east/north/up to east/up/south, preserves colours and rejects malformed geometry',async()=>{
  const data=await decodeScan(triangle());
  assert.equal(data.bytes,78);
  const g=data.geometry;
  assert.deepEqual([...g.attributes.position.array].map(x=>x||0),[1,0,0,0,0,-2,0,3,0]);
  assert.deepEqual([...g.attributes.color.array],[1,0,0,0,1,0,0,0,1]);
  assert.deepEqual([...g.index.array],[0,1,2]);g.dispose();
  const badIndex=triangle(),nan=triangle(),far=triangle();
  new DataView(badIndex).setUint32(badIndex.byteLength-4,3,true);
  for(const [buffer,x] of [[nan,NaN],[far,513]])new DataView(buffer).setFloat32(buffer.byteLength-58,x,true);
  for(const buffer of [triangle().slice(0,-1),badIndex,nan,far,new ArrayBuffer(16)])
    await assert.rejects(decodeScan(buffer),RangeError);
  let checks=0;
  assert.equal(await decodeScan(triangle(4097),()=>++checks>1),undefined);
  assert.equal(checks,2);
});

test('Survey meshes are asynchronous, use 3 distance bands, keep prior LOD while loading and reproject on chart changes',async t=>{
  const layer=createLayer(t,[file(0),file(1),file(2)]);
  const at=h=>({...home,altitude:h+home.altitude,agl:h});
  const visible=()=>layer.root.children.filter(mesh=>mesh.visible);
  await settle(layer,at(2500));
  assert.equal(layer.stats.resident,0);
  await settle(layer,at(1200));
  assert.match(visible()[0].name,/_0\.ply$/);
  layer.update(at(500),chart);
  assert.equal(layer.stats.loading,true);
  assert.match(visible()[0].name,/_0\.ply$/);
  await settle(layer,at(500));
  assert.match(visible()[0].name,/_1\.ply$/);
  await settle(layer);
  const mesh=visible()[0];
  assert.match(mesh.name,/_2\.ply$/);
  assert.equal(visible().length,1);
  const other=tangent(43.74,7.36),point=geoToECEF(home);
  layer.update(home,other);
  const center=new T.Vector3().setFromMatrixPosition(mesh.matrix).applyMatrix4(other.matrix);
  assert.ok(center.distanceTo(new T.Vector3(point.x,point.y,point.z))<1e-6);
  let disposed=0;
  for(const m of layer.root.children)m.geometry.addEventListener('dispose',()=>disposed++);
  layer.update(at(3200),chart);
  assert.equal(disposed,3);
  assert.equal(layer.root.children.length,0);
  assert.equal(layer.stats.bytes,0);
});

test('A damaged level falls back locally, an obsolete read cannot publish, and only five of eight cached tiles are submitted',async t=>{
  const layer=createLayer(t,[file(2,'7.42',new ArrayBuffer(128)),file(1)]);
  await settle(layer);
  assert.equal(scanStatus().errors,1);
  assert.match(layer.root.children[0].name,/_1\.ply$/);
  let finish;
  selectScans([{name:file().name,size:360,arrayBuffer:()=>new Promise(r=>{finish=r;})}]);
  layer.update(home,chart);
  selectScans(null);
  finish(triangle());await flush();
  assert.equal(layer.stats.resident,0);
  selectScans(Array.from({length:20},(_,i)=>file(0,(7.42+i*.001).toFixed(4))));
  for(let i=0;i<20;i++){
    await settle(layer,{...home,lon:7.42+i*.001});
    assert.ok(layer.stats.resident<=8);
    assert.equal(layer.stats.drawn,5);
    assert.ok(layer.stats.bytes<=20*1024**2);
  }
});

test('descent prepares a finer PLY invisibly and promotes it without another read or duplicate contacts',async t=>{
  const layer=createLayer(t,[file(0),file(1),file(2)]);
  const descend=h=>({...home,altitude:home.altitude+h,agl:h,speed:0,vertical:-180});
  await settle(layer,descend(600));
  assert.equal(layer.stats.resident,2);
  assert.equal(layer.stats.predicted,1);
  assert.equal(layer.stats.reused,0);
  const visible=()=>layer.root.children.filter(mesh=>mesh.visible).map(mesh=>mesh.name);
  assert.equal(visible().length,1);assert.match(visible()[0],/_1\.ply$/);
  const count=layer.stats.collisionFaces;
  layer.update(descend(150),chart);
  assert.equal(layer.stats.loading,false);
  assert.equal(layer.stats.reused,1);
  assert.equal(layer.stats.collisionFaces,count);
  assert.equal(visible().length,1);assert.match(visible()[0],/_2\.ply$/);
});

test('binary double coordinates and convex quads share the same two triangles with contact queries',async()=>{
  const header=new TextEncoder().encode([
    'ply','format binary_little_endian 1.0','element vertex 4','property double x','property float64 y',
    'property double z','property uchar red','property uchar green','property uchar blue',
    'element face 1','property list uchar int vertex_indices','end_header','',
  ].join('\n'));
  const bytes=new Uint8Array(header.length+27*4+17);
  bytes.set(header);
  const v=new DataView(bytes.buffer);
  for(const [i,[x,y]] of [[0,0],[4,0],[4,4],[0,4]].entries()){
    const k=header.length+i*27;
    v.setFloat64(k,x,true);v.setFloat64(k+8,y,true);v.setFloat64(k+16,3,true);v.setUint8(k+24,255);
  }
  v.setUint8(bytes.length-17,4);
  for(let i=0;i<4;i++)v.setUint32(bytes.length-16+i*4,i,true);
  const {geometry}=await decodeScan(bytes.buffer);
  assert.deepEqual([...geometry.index.array],[0,1,2,0,2,3]);
  assert.equal(geometry.attributes.position.getY(2),3);
  geometry.dispose();
  v.setUint32(bytes.length-8,3,true);v.setUint32(bytes.length-4,2,true);
  await assert.rejects(decodeScan(bytes.buffer),RangeError);
  await assert.rejects(decodeScan(bytes.buffer.slice(0,-1)),RangeError);
});

test('three PLY sites along a flyby are prefetched, including the sites missed by the endpoint alone',async t=>{
  const longitudes=['7.4240','7.4270','7.4300','7.4320'];
  const layer=createLayer(t,longitudes.flatMap(lon=>[file(0,lon),file(1,lon),file(2,lon)]));
  const f={...home,altitude:home.altitude+25,agl:25,speed:440,course:Math.PI*.5};
  await settle(layer,f);
  assert.equal(layer.stats.predicted,3);
  assert.equal(layer.stats.drawn,4);
  assert.equal(layer.stats.collisionFaces,4);
  assert.equal(layer.root.children.filter(o=>o.visible&&o.name.endsWith('_2.ply')).length,0);
  assert.ok(layer.root.children.some(o=>o.name.endsWith('7.4240_18.3_2.ply')&&!o.visible));
  layer.update({...f,lon:7.424,speed:0},chart);
  assert.ok(layer.stats.reused>0);
  assert.equal(layer.stats.collisionFaces,4);
  assert.ok(layer.root.children.some(o=>o.name.endsWith('7.4240_18.3_2.ply')&&o.visible));
});
