import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const {outputFiles}=await build({
  stdin:{resolveDir:root,contents:`
    export * as T from 'three';
    export { Carrier } from './app/game/spee/Carrier';
    export { SolarFleet } from './app/game/spee/solarFleet';
  `},
  bundle:true,format:'esm',platform:'node',write:false,
});
const {T,Carrier,SolarFleet}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

test('SPEE · the 600 m carrier leaves an open launch corridor and a physical aft bulkhead',t=>{
  const carrier=new Carrier();
  t.after(()=>carrier.dispose());
  const hull=carrier.root.getObjectByName('carrier-hull');
  carrier.root.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(hull);
  assert.equal(box.min.x,-300);
  assert.equal(box.max.x,300);
  assert.ok(box.min.z>=-12.55);
  assert.ok(box.max.z<=390&&box.max.y<88&&box.min.y> -88);
  const ray=new T.Raycaster();
  for(const x of [-14,-8.5,0,8.5,14])for(const y of [-.5,.9,2.28,6,10,13.5]){
    ray.set(new T.Vector3(x,y,-850),new T.Vector3(0,0,1));
    const hit=ray.intersectObject(carrier.root,true)[0];
    assert.ok(hit&&hit.point.z>22&&hit.point.z<24,'berth at '+x+', '+y);
  }
  for(const x of [-16,16]){
    ray.set(new T.Vector3(x,6,-850),new T.Vector3(0,0,1));
    const hit=ray.intersectObject(carrier.root,true)[0];
    assert.ok(hit&&hit.point.z< -12);
  }
});

test('SPEE · six jets and landing guides share the pilot clock without moving the berth',()=>{
  const carrier=new Carrier(),parent=new T.Group();
  parent.add(carrier.root);
  const jets=carrier.root.getObjectByName('carrier-exhaust');
  assert.equal(jets.count,6);
  const guide=carrier.root.getObjectByName('carrier-guidance').children[0];
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  guide.material.onBeforeCompile(shader);
  const resources=new Set();
  let batches=0;
  carrier.root.traverse(node=>{
    if(!node.isMesh)return;
    batches++;
    if(node.isInstancedMesh)resources.add(node);
    resources.add(node.material);resources.add(node.geometry);
    assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
  });
  assert.equal(batches,4);
  carrier.root.position.set(1,2,3);
  carrier.update(12.5,2,true);
  assert.equal(shader.uniforms.clock.value,12.5);
  assert.equal(shader.uniforms.landing.value,1);
  assert.equal(jets.material.uniforms.power.value,1);
  carrier.update(12.5,-1,false);
  assert.equal(shader.uniforms.clock.value,12.5);
  assert.equal(shader.uniforms.landing.value,0);
  assert.equal(jets.material.uniforms.power.value,0);
  assert.deepEqual(carrier.root.position.toArray(),[1,2,3]);
  for(const item of resources)item.addEventListener('dispose',()=>resources.delete(item));
  carrier.dispose();
  assert.equal(resources.size,0);
  assert.equal(parent.children.length,0);
});

test('SPEE · solar inspection uses the same hull, radial deck normal and prograde bow',t=>{
  const fleet=new SolarFleet();
  t.after(()=>fleet.dispose());
  const entry=fleet.entries.find(obj=>obj.body.id==='clan-ship');
  const model=entry.group.getObjectByName('clan-ship-carrier');
  assert.ok(model);
  const span=new T.Box3().setFromObject(model).getSize(new T.Vector3());
  assert.equal(span.z,entry.body.width);
  const up=new T.Vector3(0,1,0).applyQuaternion(model.quaternion);
  const bow=new T.Vector3(0,0,-1).applyQuaternion(model.quaternion);
  assert.ok(up.x>.999999&&bow.y>.999999);
  fleet.update(2451545.01,new T.Vector3(1,0,0));
  assert.ok(model.getObjectByName('carrier-exhaust').material.uniforms.clock.value>0);
});

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));
test('SPEE · a single Earth limb, chase camera, berth hand-off and shared texture lifetime',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const bundle=await build({stdin:{resolveDir:root,contents:`
    import {World} from './app/game/spee/World';
    import {SpaceView} from './app/game/spee/SpaceView';
    import {createSpeeState} from './app/game/spee/simulation';
    import {newSpace,separate,berthPoint} from './app/game/spee/space';
    import {dockingPose,dockingCamera} from './app/game/spee/docking';
    const s=createSpeeState();
    const canvas=document.createElement('canvas');
    canvas.style.cssText='width:100vw;height:100vh';
    document.body.appendChild(canvas);
    const world=new World(canvas,s,()=>{});
    const v=new SpaceView(world);
    const log=s.space=newSpace({lat:43.72,lon:7.39});
    s.phase='space';
    s.time=1.6;
    window.ready=()=>world.orbit.ready;
    window.check=()=>{
      const r=world.renderer;
      const gl=r.getContext();
      const colour=(y)=>{
        const pixels=new Uint8Array(64*4);
        gl.readPixels(canvas.width/2-32,y,64,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return pixels.filter((_,i)=>i%4===2).sort()[32];
      };
      s.third=true;
      v.render(s,1/60);
      const eye=v.camera.matrixWorld.elements[12];
      s.third=false;
      v.render(s,1/60);
      const sky=colour(canvas.height-4);
      separate(log);
      s.third=true;
      v.render(s,1/60);
      const launch=v.camera.position.y;
      const dock=dockingPose(0),lens=dockingCamera(0,v.camera.aspect);
      log.order='align';
      Object.assign(log.skiff,berthPoint(log.carrier,dock),{heading:log.carrier.heading+Math.PI,east:0,north:0,up:0});
      v.render(s,1/60);
      const delta=Math.hypot(v.camera.position.x-(dock.z-lens.z),v.camera.position.y-(lens.y-dock.y));
      const ship=v.carrier.position.length();
      const maps=world.orbit.bayMaps;
      let disposed=0;
      for(const map of Object.values(maps))map.addEventListener('dispose',()=>disposed++);
      v.dispose();
      const kept=disposed===0;
      world.orbit.render(0,408000,log.carrier,s.epoch);
      const clear=r.autoClear,reset=r.info.autoReset;
      world.dispose();
      return {eye,sky,launch,delta,ship,kept,disposed,clear,reset};
    };
  `},bundle:true,format:'iife',platform:'browser',write:false,minify:true});
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({offline:true,viewport:{width:480,height:270}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Shader Error/.test(msg.text()))errors.push(msg.text());});
  await page.route('https://spee.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.startsWith('/game/spee/earth/')||path.startsWith('/game/spee/solar/')){
      const file=root+'public'+path;
      return existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404, body:''});
    }
    return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"></body>'});
  });
  await page.goto('https://spee.test/');
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.waitForFunction(()=>window.ready());
  const state=await page.evaluate(()=>window.check());
  assert.deepEqual(errors,[]);
  assert.ok(Math.abs(state.eye+650)<.001,'camera has not updated before the far pass');
  assert.ok(state.sky<75,'a second Earth intersects the upward ray');
  assert.ok(state.launch>7&&state.launch<7.1);
  assert.ok(state.delta<1e-5&&state.ship>850&&state.ship<852);
  assert.ok(state.clear&&state.reset&&state.kept&&state.disposed===3);
});
