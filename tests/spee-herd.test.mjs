import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const output=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/simulation';
    export * from './app/game/spee/wildlife';
    export { craftBlocks } from './app/game/spee/herd';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { Terrain } from './app/game/spee/Terrain';
    export { VERDANT } from './app/game/spee/geo';
    export { createSpeeStore } from './app/game/spee/storage';
    export { Scene, PerspectiveCamera } from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,logLevel:'silent',
});
const {
  VERDANT, createTerrain, createSpeeState, isSpeeState, act, step, neutral,
  createHerd, rememberHerd, herdStats, isWildlife, isHerdMemory,
  wildlifeCue, stepWildlife, craftBlocks, Scene, PerspectiveCamera, Terrain, createSpeeStore,
}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'));

const m=createTerrain(VERDANT);
const still=neutral();
function start(herd=null,ship={x:0,y:0,z:0}) {
  const s={...createSpeeState(),player:{...ship,z:ship.z+8},ship,herd,
    yaw:Math.PI,pitch:-.08,phase:'foot',visited:true};
  act(s,'field',m);
  assert.ok(isSpeeState(s));
  return s;
}

function run(s,n,controls=still) {
  for(let i=0;i<n;i++) step(s,controls,m);
}

test('Deux pistes et dix-huit individus autonomes. La simulation hors champ reste déterministe.',()=>{
  const s=start(),w=s.wildlife;
  assert.deepEqual(w,start().wildlife);
  assert.equal(herdStats(s).total,20);
  assert.equal(wildlifeCue(s,m).action,'read');
  const identities=new Set([...w.animals,...w.herd.members].map(a=>a.id));
  assert.equal(identities.size,20);
  const copy=structuredClone(s);
  copy.yaw=0;
  for(let i=0;i<60;i++) {
    run(s,60);run(copy,60);
    assert.ok(isWildlife(w,m));
  }
  assert.deepEqual(copy.wildlife.herd,w.herd);
  assert.deepEqual(copy.wildlife.animals,w.animals);
  assert.ok(w.herd.members.every(a=>a.travel>5&&!m.blocked(a.x,a.z,m.height(a.x,a.z))));
  assert.ok(w.tracks.every(t=>[0,1].includes(t.animal)));
  assert.ok(w.herd.members.every(a=>a.x<=-17||a.x>=18||a.z>=63));
});

test('Les seuils de 20 et 25 m empêchent les changements de détail répétés',()=>{
  const s=start(),a=s.wildlife.herd.members[0];
  for(const [d,near] of [[26,false],[22,false],[19,true],[22,true],[24,true],[26,false]]) {
    s.player={x:a.x+d,y:0,z:a.z};
    const {x,z}=a;
    run(s,1);
    assert.equal(a.near,near);
    assert.ok(Math.hypot(a.x-x,a.z-z)<.068);
    const stats=herdStats(s);
    assert.equal(stats.near+stats.far,20);
  }
});

test('La fuite se propage à proximité, sans alerter les autres groupes. Une copie reprend au même pas.',async()=>{
  const s=start(),a=s.wildlife.herd.members[0];
  s.player={x:a.x+5,y:0,z:a.z};
  run(s,24);
  const members=s.wildlife.herd.members;
  assert.ok(members.filter(b=>b.alarm>0).length>=2);
  assert.ok(members.slice(6).every(b=>b.alarm===0));
  assert.ok(s.wildlife.herd.flights>=2);
  const store=createSpeeStore('herd');
  const saved=await store.exportSave(s);
  const copy=(await store.previewImport(saved)).state;
  store.cancelImport();
  for(let i=0;i<20;i++) {
    run(s,60);run(copy,60);
    assert.deepEqual(copy,s);
  }
});

test('La mémoire de retour ne rejoue pas le dépôt et préserve le trajet des deux brouteurs',()=>{
  const s=start();
  const press=()=>act(s,'interact',m);
  function wait(next) {
    for(let i=0;i<5400&&s.phase!==next;i++) run(s,1);
    assert.equal(s.phase,next);
    assert.ok(isSpeeState(s));
  }
  press();act(s,'tracker',m);
  run(s,180);run(s,48,{...still,forward:1});run(s,16,{...still,yaw:2.4});
  press();
  assert.equal(s.wildlife.observed,0);
  run(s,16,{...still,yaw:-2.4});run(s,48,{...still,forward:-1});
  press();wait('landed');
  press();wait('orbit');
  press();wait('hangar');
  run(s,220,{...still,forward:1});
  const prior=structuredClone(s.wildlife);
  const expected=rememberHerd(s.wildlife);
  assert.deepEqual(rememberHerd(s.wildlife),expected);
  assert.deepEqual(s.wildlife,prior);
  press();press();
  assert.deepEqual(s.herd,expected);
  assert.equal(s.herd.visits,1);
  assert.equal(s.herd.observations,1);
  assert.deepEqual(s.herd.pair.map(p=>p.observations),[1,0]);
  assert.deepEqual(s.reports,[VERDANT.id+'/wild0']);
  const next=start(s.herd);
  assert.equal(next.wildlife.evidence.length,0);
  assert.equal(wildlifeCue(next,m).action,'read');
  assert.deepEqual(next.wildlife.animals,start().wildlife.animals);
  for(const [i,a] of next.wildlife.herd.members.entries()) {
    const b=s.herd.members[i];
    assert.deepEqual([a.id,a.x,a.z,a.travel],[b.id,b.x,b.z,b.travel]);
  }
  run(next,60);
  assert.deepEqual(s.herd,expected);
});

test('Une pose décalée libère les anciens emplacements sous la coque',()=>{
  const previous=rememberHerd(start().wildlife);
  for(const [x,z] of [[-21,10],[-18,14],[0,8],[0,11],[-3,9],[-6,11]]) {
    assert.equal(m.landing(x,z),null);
    const s=start(previous,{x,y:0,z});
    for(let i=0;i<120;i++) {
      for(const a of [...s.wildlife.animals,...s.wildlife.herd.members]) {
        assert.ok(!craftBlocks(s,a.x,a.z));
        assert.ok(!m.blocked(a.x,a.z,m.height(a.x,a.z)));
      }
      run(s,1);
    }
    assert.ok(isSpeeState(s));
  }
  const rock=m.features.find(f=>f.kind==='stone'&&f.x<-20&&f.x>-23&&f.z>26&&f.z<28);
  assert.ok(rock);
  const member=previous.members[0];
  member.x=rock.x;member.z=rock.z;
  assert.equal(isHerdMemory(previous,m),false);
  const corrected=start(previous).wildlife.herd.members[0];
  assert.equal(corrected.id,member.id);
  assert.ok(!m.blocked(corrected.x,corrected.z,m.height(corrected.x,corrected.z)));
});

test('Le groupe v5 conserve ses preuves et ses deux identités après migration',async()=>{
  const s=start(),store=createSpeeStore('herd');
  act(s,'interact',m);
  run(s,180);
  const saved=JSON.parse(await store.exportSave(s));
  delete saved.sha256;
  delete saved.payload.herd;
  delete saved.payload.wildlife.herd;
  saved.catalog=saved.catalog.replace('local-v6','local-v5');
  function archive() {
    const sha256=createHash('sha256').update(JSON.stringify(saved)).digest('hex');
    return JSON.stringify({...saved,sha256});
  }
  const {migrated,state}=await store.previewImport(archive());
  assert.ok(migrated&&isSpeeState(state));
  assert.deepEqual(state.wildlife.animals,s.wildlife.animals);
  assert.deepEqual(state.wildlife.evidence,s.wildlife.evidence);
  assert.deepEqual(state.wildlife.herd,createHerd());
  saved.payload.wildlife.animals[1].id=0;
  await assert.rejects(store.previewImport(archive()),/invalides/);
});

test('La validation rejette les identités doublées, positions impossibles et compteurs incohérents',()=>{
  const source=createHerd();
  for(const corrupt of [
    h=>h.members[1].id=2,h=>h.members.pop(),h=>h.members[0].x=0,h=>h.members[3].z=NaN,
    h=>h.members[10].speed=100,h=>h.members[4].near=1,h=>h.members[3].flights++,
    h=>h.flights++,h=>h.observations++,h=>h.tick=-1,
    h=>Object.assign(h.members[0],{x:h.members[1].x,z:h.members[1].z}),
  ]) {
    const h=structuredClone(source);
    corrupt(h);
    assert.equal(isHerdMemory(h,m),false,String(corrupt));
  }
});

test('Le troupeau passe entre les deux lots graphiques sans duplication et sans fuite de ressources',()=>{
  const s=start(),scene=new Scene(),view=new Terrain(scene,VERDANT,m);
  const camera=new PerspectiveCamera(65,1,.04,1400);
  function draw() {
    camera.position.set(s.player.x,1.86,s.player.z);
    view.update(s.time,camera,false,undefined,0,s.epoch,s);
  }
  draw();
  const near=scene.getObjectByName('verdant-herd-near'),far=scene.getObjectByName('verdant-herd-far');
  for(const [x,z] of [[-20,13],[25,40],[0,70],[80,80]]) {
    s.player={x,y:0,z};run(s,3);draw();
    const stats=herdStats(s);
    assert.equal(near.count/25,stats.near-2);
    assert.equal(far.count/11,stats.far);
    for(const mesh of [near,far]) {
      assert.ok(mesh.count<=mesh.instanceMatrix.count);
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    }
  }
  s.wildlife=null;draw();
  assert.ok(!near.visible&&!far.visible);
  let releases=0;
  for(const mesh of [near,far]) for(const r of [mesh,mesh.geometry,mesh.material]) {
    r.addEventListener('dispose',()=>releases++);
  }
  view.dispose();
  assert.equal(releases,6);
});

test('Vingt individus sur un parcours mobile. Mesure CPU de la simulation seule.',t=>{
  const s=start(),w=s.wildlife;
  const seconds=process.env.SPEE_HERD_SOAK==='1'?1800:30;
  const samples=new Float64Array(60*seconds);
  for(let i=0;i<samples.length;i++) {
    s.physical+=1/60;
    s.player.x=25*Math.sin(i/720);
    s.player.z=40+24*Math.cos(i/375);
    const start=performance.now();
    stepWildlife(s,m,1/60);
    samples[i]=performance.now()-start;
    if(i%60===0) assert.ok(isWildlife(w,m));
  }
  samples.sort();
  t.diagnostic(seconds+' s à 60 Hz, médiane '+samples[samples.length/2].toFixed(3)
    +' ms, p95 '+samples[Math.floor(samples.length*.95)].toFixed(3)
    +' ms, mémoire JSON '+JSON.stringify(rememberHerd(w)).length+' octets');
  assert.ok(isWildlife(w,m));
  assert.equal(w.herd.members.length,18);
  assert.ok(isHerdMemory(rememberHerd(w),m));
});
