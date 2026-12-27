import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { OSM_SITES } from '../app/game/spee/geo.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';

const result = await build({
  entryPoints: ['app/game/spee/osmView.ts'],
  bundle: true, write: false, format: 'esm', platform: 'node',
});
const {cityBlocks,streetMap,streetDetail} = await import('data:text/javascript;base64,'+
  Buffer.from(result.outputFiles[0].text).toString('base64'));

test('All OSM cities keep one building mesh, exact roof heights, finite UVs and capped relief', () => {
  for (const site of OSM_SITES) {
    const {city} = createTerrain(site);
    const mesh = cityBlocks(city);
    assert.equal(mesh.name, 'osm-buildings');
    assert.equal(mesh.children.length, 0);
    assert.equal(mesh.geometry.groups.length, 0);
    const a=mesh.geometry.attributes;
    for(const key of ['position','normal','color','uv','district']) {
      assert.equal(a[key].count,a.position.count);
      assert.ok(a[key].array.every(Number.isFinite), site.id);
    }
    const source = city.buildings.flatMap(b=>[b.ring,...b.holes].flatMap(r=>r.map(()=>b.roof)));
    const extras=a.position.count-source.length*5;
    assert.ok(extras>0 && extras<=7200*4,site.id);
    let roofs=0;
    for(let i=0;i<a.position.count;i++) {
      if(a.district.getX(i)!==4) continue;
      assert.ok(Math.abs(a.position.getY(i)-source[roofs++])<.001,site.id);
    }
    assert.equal(roofs,source.length);
    assert.ok(mesh.material.emissiveMap.image.data.some((v,i)=>i%4===0&&v>0));
    assert.equal(mesh.material.map.image.width,2048);
    mesh.material.map.dispose();
    mesh.material.emissiveMap.dispose();
    mesh.material.dispose();
    mesh.geometry.dispose();
  }
});

test('Close pavement map follows the camera-independent origin and is released on departure',t=>{
  const city = createTerrain(OSM_SITES[0]).city;
  assert.equal(streetMap(city),null);
  const oldDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
  const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
  t.after(()=>{
    if(oldDocument) Object.defineProperty(globalThis,'document',oldDocument);
    else delete globalThis.document;
    if(oldWindow) Object.defineProperty(globalThis,'window',oldWindow);
    else delete globalThis.window;
  });
  const canvasContext=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}),
  },{get:(target,key)=>target[key]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>canvasContext})};
  for(const mobile of [false,true]) {
    globalThis.window={matchMedia:()=>({matches:mobile})};
    const map=streetMap(city);
    const mat={map};
    const time=streetDetail(mat,null,3072);
    const shader={fragmentShader:'#include <map_fragment>\n#include <emissivemap_fragment>', uniforms:{}};
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.clock,time);
    const close=shader.uniforms.streetClose.value;
    assert.equal(shader.uniforms.focusSpan.value,256);
    assert.equal(map.image.width,mobile?2048:3072);
    assert.equal(close.image.width,mobile?768:1280);
    assert.equal(close.offset.x,.5);
    assert.equal(close.offset.y,.5);
    let released=0;
    close.addEventListener('dispose',()=>released++);
    map.dispose();
    assert.equal(released,1);
  }
});
