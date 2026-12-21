import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle=await build({
  stdin:{
    contents:`
      export { Scene } from 'three';
      export * from './app/game/spee/simulation';
      export * from './app/game/spee/tracking';
      export { TrailView } from './app/game/spee/TrailView';
      export { createTerrain } from './app/game/spee/terrainModel';
      export { SITES, VERDANT } from './app/game/spee/geo';
      export { WORLD_SITES } from './app/game/spee/worlds';
      export { createSpeeStore } from './app/game/spee/storage';
    `, resolveDir:fileURLToPath(new URL('../',import.meta.url)),
  },
  bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent',
});
const {
  Scene, TrailView, SITES, VERDANT, WORLD_SITES, createTerrain, createSpeeState, createSpeeStore,
  trail, visibleClue, readableClue, neutral, act, canInteract, step, scanReady, message, isSpeeState, target, wrap,
}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const field=createTerrain(VERDANT);
const clues=trail(field);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const look=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);

test('Les traces du pâturage se rejoignent à pied, sans sauter le tronc',()=>{
  assert.deepEqual(trail(createTerrain(VERDANT)),clues);
  assert.equal(trail(field),clues);
  const detour=trail({...field,blocked:(x,z,y)=>x<-7||field.blocked(x,z,y)});
  assert.equal(detour.length,3);
  assert.ok(detour.every(p=>p.x>=-7));
  assert.notDeepEqual(detour,clues);
  const first=new Set();
  let sectors=0;
  for(const site of SITES) {
    const m=createTerrain(site), points=trail(m);
    if(m.osm) {
      assert.deepEqual(points,[]);
      continue;
    }
    sectors++;
    assert.equal(points.length,3,site.id);
    first.add(points[0].x);
    let from={x:0,z:8};
    for (const clue of points) {
      assert.equal(clue.y,m.height(clue.x,clue.z));
      assert.ok(clue.name&&clue.detail);
      assert.ok(distance(from,clue)>7);
      assert.ok(m.visiblePoint({...from,y:1.86},{...clue,y:clue.y+.07}));
      for(let i=0;i<=160;i++) {
        const x=from.x+(clue.x-from.x)*i/160, z=from.z+(clue.z-from.z)*i/160;
        assert.ok(!m.blocked(x,z,m.height(x,z)),site.id);
      }
      from=clue;
    }
  }
  assert.equal(first.size,sectors);
  const moon=createTerrain(WORLD_SITES.find(site=>site.bodyId==='moon'));
  assert.deepEqual(trail(moon),[]);
  const scene=new Scene(), view=new TrailView(scene,moon);
  assert.equal(scene.children.length,0);
  view.dispose();
});

function tracking() {
  return {...createSpeeState(),phase:'foot',visited:true,tracker:true,
    player:{x:clues[0].x,y:clues[0].y,z:clues[0].z-4},yaw:-Math.PI,pitch:-.42};
}

test('Portée, visée, masque, appui et ligne de vue conditionnent la lecture',()=>{
  const s=tracking();
  assert.ok(readableClue(s,field));
  assert.equal(visibleClue(s,field),clues[0]);
  for(const change of [
    {tracker:false},{mask:false},{thermal:true},{charge:0},{supply:0},{phase:'flight'},
    {observed:true},{vertical:.01},{yaw:0},{pitch:.45},{traces:1},{traces:3},
    {player:{...s.player,z:clues[0].z-6.9}},
  ]) assert.equal(readableClue({...s,...change},field),false,JSON.stringify(change));
  assert.equal(readableClue(s,{...field,visiblePoint:()=>false}),false);
  const blind={x:5.6,y:0,z:31};
  const inside={...s,traces:1,player:blind,yaw:look(blind,clues[1])};
  assert.equal(visibleClue(inside,field),undefined);
  assert.ok(visibleClue(inside,{...field,visiblePoint:()=>true}));
  const low={x:0,y:.07,z:22};
  assert.equal(field.visiblePoint({x:0,y:1.86,z:16},low),false);
  assert.equal(field.visiblePoint({x:0,y:1.86,z:16},{...low,y:.94}),true);
});

test('La pluie et l’âge atténuent uniquement le signal distant',()=>{
  const s={...tracking(),epoch:2451545+3/24};
  const distant={...s,player:{...s.player,z:clues[0].z-17.4}};
  assert.ok(visibleClue(distant,field));
  assert.equal(visibleClue({...distant,time:250},field),undefined);
  assert.equal(visibleClue({...distant,epoch:2451545},field),undefined);
  assert.ok(readableClue({...s,time:250,epoch:2451545},field));
});

test('Les indices physiques et le repère du masque sont séparés et libérés',()=>{
  const scene=new Scene(), view=new TrailView(scene,field), s=tracking();
  const root=scene.children[0];
  const meshes=()=>root.children.filter(m=>m.visible);
  view.update({...s,tracker:false});
  assert.equal(meshes().length,1);
  view.update(s);
  assert.equal(meshes().length,3);
  for(const m of meshes()) {
    assert.ok(m.isInstancedMesh&&m.count<=m.instanceMatrix.count);
    assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  }
  view.update({...s,yaw:0});
  assert.equal(meshes().length,1);
  view.update({...s,phase:'board'});
  assert.equal(root.visible,false);
  const resources=new Set(root.children.flatMap(m=>[m,m.geometry,m.material]));
  for(const resource of resources) resource.addEventListener('dispose',()=>assert.ok(resources.delete(resource)));
  view.dispose();
  assert.equal(resources.size,0);
  assert.equal(scene.children.length,0);
});

test('Verdant · trois analyses, reprise, observation distincte et rapport unique au hangar',async()=>{
  let s=createSpeeState();
  const store=createSpeeStore('pistage');
  function run(ticks,delta={}) {
    const controls={...neutral(),...delta};
    for(let i=0;i<ticks;i++) step(s,controls,field);
  }
  function wait(next) {
    const phase=s.phase;
    for(let tick=0;tick<5400&&s.phase===phase;tick++) run(1);
    assert.equal(s.phase,next);
    assert.ok(isSpeeState(s),next);
  }
  function press(action='interact') {
    act(s,action,field);
    assert.ok(isSpeeState(s),action+' / '+s.phase);
  }
  function face(point) {
    const angle=wrap(look(s.player,point)-s.yaw);
    // Same discrete turn rate as the left and right arrow keys.
    run(Math.round(Math.abs(angle)*60/2.4),{yaw:Math.sign(angle)*2.4});
  }
  function walk(point,stop) {
    face(point);
    for(let i=0;i<650&&distance(s.player,point)>stop;i++) {
      if(i%30===0) face(point);
      run(1,{forward:1});
    }
    assert.ok(distance(s.player,point)<=stop,'Obstacle avant '+JSON.stringify(point));
  }
  run(240,{forward:1});
  press();press();wait('descent');wait('flight');
  press();wait('landed');
  press();wait('foot');
  press('tracker');
  assert.equal(s.tracker,true);
  press('mask');
  assert.equal(s.tracker,false);
  press('mask');
  press('thermal');
  press('tracker');
  assert.equal(s.thermal,false);
  for(const [index,clue] of clues.entries()) {
    assert.equal(target(s,field),clue);
    assert.equal(canInteract(s,field),false);
    press();
    assert.equal(s.traces,index);
    walk(clue,4.5);
    assert.equal(message(s,field),'Analyser l’indice '+(index+1));
    assert.equal(canInteract(s,field),true);
    assert.equal(scanReady(s,field),false);
    press();
    assert.equal(s.traces,index+1);
    assert.equal(s.observed,false);
    const saved=await store.exportSave(s);
    const resumed=(await store.previewImport(saved)).state;
    store.cancelImport();
    assert.deepEqual(resumed,s);
    s=resumed;
  }
  assert.equal(s.tracker,false);
  assert.ok(s.charge<100);
  face(field.animal(s.time));
  assert.equal(scanReady(s,field),true);
  press();
  assert.equal(s.observed,true);
  walk(target(s,field),.6);
  press();wait('landed');
  press();wait('orbit');
  press();wait('hangar');
  run(220,{forward:1});
  press();press();
  assert.deepEqual(s.reports,[VERDANT.id+'/trail']);
  assert.equal(s.traces,0);
  assert.equal(s.visited,false);
});
