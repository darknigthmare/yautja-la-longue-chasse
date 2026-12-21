import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/simulation';
    export * from './app/game/spee/wildlife';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { Terrain } from './app/game/spee/Terrain';
    export { VERDANT, MONACO } from './app/game/spee/geo';
    export { createSpeeStore } from './app/game/spee/storage';
    export { Scene, PerspectiveCamera } from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent',
});
const {
  VERDANT, MONACO, createTerrain, createSpeeState, isSpeeState, act, canInteract, step, neutral,
  createWildlife, isWildlife, stepWildlife, wildlifeCue, wildlifeNotes, inspectWildlife, wildMark,
  createSpeeStore, Terrain, Scene, PerspectiveCamera, MAX_TRACKS, target, scanReady,
}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const field=createTerrain(VERDANT);
const calm=2461120+1/24;
const still=neutral();

function start() {
  const s={...createSpeeState(),player:{x:0,y:0,z:8},yaw:Math.PI,pitch:-.08,epoch:calm,
    phase:'foot',visited:true};
  act(s,'field',field);
  assert.ok(isSpeeState(s)&&s.tracker&&s.wildlife);
  return s;
}

function run(s,n,controls=still) {
  for(let i=0;i<n;i++) step(s,controls,field);
}

async function reload(s) {
  const store=createSpeeStore('faune');
  const data=await store.exportSave(s);
  const resumed=(await store.previewImport(data)).state;
  store.cancelImport();
  assert.deepEqual(resumed,s);
  return resumed;
}

test('Chaque dépôt coïncide avec un pas réel et le terrain. Budget et vieillissement bornés.',()=>{
  const s=start(),w=s.wildlife;
  const ids=new Set();
  for(let i=0;i<=60*95;i++) {
    if(i>0) step(s,still,field);
    for(const t of w.tracks) {
      if(ids.has(t.id)) continue;
      const a=w.animals[t.animal];
      assert.equal(t.id%2,t.animal);
      assert.deepEqual([t.x,t.y,t.z,t.yaw],[a.x,a.y,a.z,a.yaw]);
      assert.equal(t.y,field.height(t.x,t.z));
      assert.ok(!field.blocked(t.x,t.z,t.y));
      ids.add(t.id);
    }
    if(i%60===0) assert.ok(isWildlife(w,field));
  }
  assert.ok(w.tracks.length<=MAX_TRACKS);
  assert.equal(w.tracks.length+w.retired.reduce((n,k)=>n+k),ids.size);
  assert.ok(ids.size>MAX_TRACKS);
  assert.ok(w.animals.every(a=>a.stage>1&&a.travel>60));
});

test('Le croisement conserve deux preuves distinctes et suspend le cap précis',async()=>{
  const s=start(),w=s.wildlife;
  assert.equal(wildlifeCue(s,field).action,'read');
  assert.equal(target(s,field),undefined);
  act(s,'interact',field);
  assert.equal(w.evidence[0].soil,'mud');
  assert.equal(w.evidence[0].animal,0);
  assert.equal(wildlifeCue(s,field).bearing,-3*Math.PI/4);
  assert.equal(inspectWildlife(s,field),null);
  run(s,480);
  s.player={x:-5,y:0,z:13};
  s.pitch=-.37;
  for(let i=0;i<3;i++) {
    assert.ok(wildMark(s,field)?.ready);
    act(s,'interact',field);
  }
  assert.ok(w.evidence.some(e=>e.ambiguous&&e.animal===0));
  assert.ok(w.evidence.some(e=>e.ambiguous&&e.animal===1));
  assert.equal(wildlifeCue(s,field).bearing,null);
  const notes=wildlifeNotes(w);
  assert.equal(notes.filter(n=>n.includes('Deux passages')).length,2);
  assert.ok(notes.some(n=>n.includes('Dernier cap exploitable')));
  assert.equal(new Set(notes).size,notes.length);
  assert.equal(new Set(w.evidence.map(e=>e.id)).size,w.evidence.length);
  assert.equal(w.observed,null);
  assert.equal(s.traces,0);
  await reload(s);
});

test('La pluie efface la boue avant les tiges, sans effacer la preuve lue',()=>{
  const dry=start(),wet=start();
  wet.epoch=2451545;
  for(const s of [dry,wet]) {
    act(s,'interact',field);
    stepWildlife(s,field,15);
  }
  assert.ok(wet.wildlife.tracks[0].quality<dry.wildlife.tracks[0].quality);
  assert.ok(wet.wildlife.tracks[0].quality<wet.wildlife.tracks[1].quality);
  stepWildlife(wet,field,10);
  assert.equal(wet.wildlife.tracks.some(t=>t.id===0),false);
  assert.equal(wet.wildlife.tracks.some(t=>t.id===1),true);
  assert.equal(wet.wildlife.evidence[0].quality,1);
  assert.ok(isWildlife(wet.wildlife,field));
});

test('Une approche déclenche la fuite. Recharger et suspendre ne modifient pas les 60 s suivantes',async()=>{
  const s=start(),quiet=start();
  s.player.x=2;s.player.z=14;
  run(s,45);
  run(quiet,45);
  assert.ok(s.wildlife.animals[0].flee>0);
  assert.equal(quiet.wildlife.animals[0].flee,0);
  const copy=await reload(s),before=structuredClone(copy);
  stepWildlife(copy,field,0);
  assert.deepEqual(copy,before);
  s.yaw=copy.yaw=0;
  for(let i=0;i<60;i++) {
    run(s,60);run(copy,60);run(quiet,60);
    assert.deepEqual(copy,s);
    assert.ok(isSpeeState(s));
  }
  assert.notDeepEqual(s.wildlife.tracks,quiet.wildlife.tracks);
  assert.equal(s.wildlife.animals[0].flee,0);
});

test('Les murs de l’affût masquent les signatures, même en thermique',()=>{
  const s=start();
  act(s,'thermal',field);
  run(s,1);
  assert.ok(s.thermal&&!s.tracker);
  assert.equal(wildlifeCue(s,field).contact,true);
  s.player={x:8,y:0,z:31};
  s.yaw=-.48;
  run(s,1);
  assert.equal(wildlifeCue(s,field).contact,false);
  assert.equal(wildlifeCue(s,field).label,'Contact perdu');
  assert.equal(inspectWildlife(s,field),null);
  assert.equal(scanReady(s,field),false);
});

test('Validation des identités, des contacts, de la chronologie et des doublons',()=>{
  const s=start();
  act(s,'interact',field);
  run(s,180);
  for(const mutate of [
    w=>w.animals[0].id=1,
    w=>w.animals[1].flee=-1,
    w=>w.tracks[0].animal=1,
    w=>w.tracks[1].quality=2,
    w=>w.tracks[1].y=5,
    w=>w.evidence[0].readAt=w.time+1,
    w=>w.evidence[0].x+=1,
    w=>w.evidence.push(w.evidence[0]),
    w=>w.retired[0]++,
    w=>w.lastContact=Infinity,
  ]) {
    const w=structuredClone(s.wildlife);
    mutate(w);
    assert.equal(isWildlife(w,field),false,String(mutate));
  }
  assert.throws(()=>createWildlife(createTerrain(MONACO)));
});

test('Les deux modèles et les marques en 3D suivent la simulation et libèrent leurs ressources',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(65,1,.04,1400);
  const view=new Terrain(scene,VERDANT,field),s=start();
  camera.position.set(0,1.86,8);
  const draw=()=>view.update(s.time,camera,false,undefined,0,calm,s);
  run(s,450);
  draw();
  const first=scene.getObjectByName('field-grazer'),second=scene.getObjectByName('striped-grazer');
  assert.ok(first.visible&&second.visible);
  assert.ok(first.position.distanceTo(s.wildlife.animals[0])<1e-6);
  assert.ok(second.position.distanceTo(s.wildlife.animals[1])<1e-6);
  const mesh=scene.getObjectByName('wildlife-prints');
  assert.equal(mesh.count,s.wildlife.tracks.length*7);
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  s.wildlife=null;
  draw();
  assert.ok(!second.visible&&!mesh.visible);
  assert.ok(first.position.distanceTo(field.animal(s.time))<1e-6);
  let disposed=0;
  for(const resource of [mesh,mesh.geometry,mesh.material]) resource.addEventListener('dispose',()=>disposed++);
  view.dispose();
  assert.equal(disposed,3);
  assert.equal(scene.children.length,0);
});

test('Verdant · lecture, observation à vue, retrait possible et dépôt unique au retour',async()=>{
  for(const outcome of ['wild0','sighting1','sighting0','withdraw']) {
    const withdraw=outcome==='withdraw';
    let s=start();
    const wait=phase=>{
      for(let i=0;i<5400&&s.phase!==phase;i++) run(s,1);
      assert.equal(s.phase,phase);
      assert.ok(isSpeeState(s));
    };
    const press=()=>{assert.ok(canInteract(s,field),s.phase);act(s,'interact',field);};
    // The mud print belongs to the first animal. A sighting of the second
    // one cannot qualify as a confirmed trail. Also test no reading at all.
    if(outcome!=='sighting0') press();
    act(s,'tracker',field);
    if(!withdraw) {
      run(s,180);
      run(s,48,{...still,forward:1});
      const striped=outcome==='sighting1',turn=striped?12:16;
      run(s,turn,{...still,yaw:2.4});
      assert.ok(scanReady(s,field));
      press();
      assert.equal(s.wildlife.observed,striped?1:0);
      run(s,turn,{...still,yaw:-2.4});
      run(s,48,{...still,forward:-1});
    }
    press();wait('landed');
    s=await reload(s);
    if(withdraw) act(s,'back',field);else press();
    wait('orbit');
    press();wait('hangar');
    run(s,220,{...still,forward:1});
    press();act(s,'interact',field);
    assert.deepEqual(s.reports,[VERDANT.id+'/'+outcome]);
    assert.equal(s.wildlife,null);
  }
});
