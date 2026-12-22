import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { MONACO } from '../app/game/spee/geo.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';

const bundle=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * as T from 'three';
    export { Terrain } from './app/game/spee/Terrain';
    export { streetMap,focusStreets } from './app/game/spee/osmView';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {T,Terrain,streetMap,focusStreets}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const site={...MONACO,id:'viaduc'};
const model=createTerrain(site), bridge=model.bridge;

function close(value,expected) {
  assert.ok(Math.abs(value-expected)<.00015,`${value} != ${expected}`);
}

test('Both faces, parapets and piers agree with the solids, including crossfall at the ends',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.05,6000);
  const view=new Terrain(scene,site,model);
  const group=scene.getObjectByName('larvotto');
  const get=name=>group.getObjectByName('bridge-'+name);
  assert.equal(scene.getObjectByName('district-beacon-0'),undefined);
  const {points,width,railWidth,thickness}=bridge;
  const deck=get('deck'),rails=get('rails'),piers=get('piers');
  const ray=new T.Raycaster();
  scene.updateMatrixWorld();
  const edge=(width-railWidth)/2;
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i];
    for(const t of [.18,.54,.88]) for(const d of [-edge,-3.6,-1.2,0,1.3,3.55,edge]) {
      const x=(a.x+a.nx*d)*(1-t)+(b.x+b.nx*d)*t;
      const z=(a.z+a.nz*d)*(1-t)+(b.z+b.nz*d)*t;
      ray.set(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));
      const hits=ray.intersectObject(deck,false);
      const y=bridge.deckY(x,z);
      close(hits[0].point.y,y);
      close(hits.at(-1).point.y,y-thickness);
      if(Math.abs(d)===edge) close(ray.intersectObject(rails,false)[0].point.y,bridge.top(x,z));
    }
  }
  for(const p of bridge.piers) {
    ray.set(new T.Vector3(p.x+3,(p.top+p.bottom)*.5,p.z),new T.Vector3(-1,0,0));
    close(ray.intersectObject(piers,false)[0].point.x,p.x+p.radius);
  }
  const landmarks=[get('upper'),get('lower'),get('exit')];
  const places=[bridge.deck,bridge.beacon,bridge.exit];
  for(const [stage,verified] of [0,1,3].entries()) {
    const p=places[stage];
    camera.position.set(p.x,p.y+1.8,p.z+2);
    view.update(stage,camera,false,{x:0,y:.8,z:.6},0,2461120,{verified});
    for(const [i,cue] of landmarks.entries()) {
      close(cue.position.distanceTo(places[i]),0);
      assert.equal(cue.children[0].material.color.getHex(),i===stage?0xffb534:i<stage?0x54f7d8:0x849cae);
    }
    assert.equal(get('recovery').visible,verified===3);
  }
  const resources=new Set();
  group.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);}});
  for(const resource of resources) resource.addEventListener('dispose',()=>resources.delete(resource));
  view.dispose();
  assert.equal(resources.size,0);
  assert.equal(scene.children.length,0);
});

test('The elevated route is removed only from the two Viaduc street textures, leaving the source intact',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'document');
  t.after(()=>{if(old) Object.defineProperty(globalThis,'document',old);else delete globalThis.document;});
  let points=[],painted=0;
  const g=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}),
    beginPath(){points=[];},
    moveTo(x,z){points.push({x,z});},
    lineTo(x,z){points.push({x,z});},
    stroke(){
      if(this.strokeStyle==='#555e66' && this.lineWidth===bridge.width &&
        points.length===bridge.points.length && points.every(({x,z},i)=>
          bridge.points[i].x===x && bridge.points[i].z===z)) painted++;
    },
  },{get:(obj,key)=>obj[key]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>g})};
  for (const crossing of [null,bridge,null]) {
    painted=0;
    const map=streetMap(model.city,crossing);
    focusStreets(map,new T.Vector3(bridge.deck.x,0,bridge.deck.z));
    assert.equal(painted,crossing?0:2);
    map.dispose();
  }
});
