import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle=await build({
  stdin:{ resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * as T from 'three';
    export { Terrain } from './app/game/spee/Terrain';
    export { act,canInteract,createSpeeState,isSpeeState,neutral,rescueBlock,step } from './app/game/spee/simulation';
    export { planetarySite,resolveSite } from './app/game/spee/places';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { winchBlock } from './app/game/spee/winchClearance';
    export { surfacePoint } from './app/game/spee/planetSurface';
    export { enuToGeo } from './app/game/spee/geo';
  `},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent',
});
const {T,Terrain,act,canInteract,createSpeeState,isSpeeState,neutral,rescueBlock,step,
  planetarySite,resolveSite,createTerrain,winchBlock,surfacePoint,enuToGeo}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const river=planetarySite({lat:48.85995,lon:2.34893,altitude:0});
const lake=planetarySite({lat:46.51925,lon:6.53,altitude:0});

test('Local Seine mission rejects the water, stops at the bank and allows the winch on dry ground',()=>{
  assert.equal(river.id,'wgs84@48.85995,2.34893~8');
  assert.deepEqual(resolveSite(river.id),river);
  assert.equal(planetarySite({lat:48.8598,lon:river.lon,altitude:0}),undefined);
  assert.equal(planetarySite({lat:48.8585,lon:river.lon,altitude:0}),undefined);
  const m=createTerrain(river),s=createSpeeState();
  s.siteId=river.id;
  const press=action=>act(s,action,m);
  const move=(ticks,input={})=>{
    const controls={...neutral(),...input};
    for(let i=0;i<ticks;i++) step(s,controls,m);
  };
  const wait=phase=>{
    for(let i=0;i<1800&&s.phase!==phase;i++) move(1);
    assert.equal(s.phase,phase);
    assert.ok(isSpeeState(JSON.parse(JSON.stringify(s))),'checkpoint '+phase);
  };

  assert.equal(m.landing(0,0),null);
  assert.equal(m.waterAt(0,72),false);
  assert.equal(m.waterAt(0,80),true);
  assert.equal(m.landing(0,72),'Surface immergée','the deck footprint reaches the water');
  assert.equal(m.landing(0,120),'Surface immergée');
  assert.equal(m.waterAt(0,248),false,'the opposite bank is dry');
  move(240,{forward:1});
  press('interact');press('interact');press('interact');
  wait('flight');
  move(180,{forward:1,sprint:true});
  assert.ok(m.waterAt(s.ship.x,s.ship.z));
  assert.equal(canInteract(s,m),false);
  press('interact');
  assert.equal(s.phase,'flight');
  press('guide');
  for(let i=0;i<900&&s.auto;i++) move(1);
  assert.equal(canInteract(s,m),true);
  press('interact');
  wait('landed');
  press('interact');
  wait('foot');

  // Follow the open western lane around the ledge, facing south.
  move(60,{right:1});
  move(1100,{forward:1});
  const stop={...s.player};
  assert.ok(stop.z>74&&stop.z<75);
  assert.equal(m.waterAt(stop.x,stop.z),false);
  assert.equal(m.waterAt(stop.x,stop.z+.08),true);
  assert.equal(m.blocked(stop.x,stop.z+.08,stop.y),true);
  move(60,{forward:1});
  assert.equal(s.player.z,stop.z);
  assert.equal(rescueBlock(s,m),'Bord de l’eau');
  assert.ok(winchBlock(m,stop,'pod','release'));
  press('recall');
  assert.equal(s.phase,'foot');
  assert.ok(isSpeeState(JSON.parse(JSON.stringify(s))));
  const submerged={x:0,z:120,y:m.floor(0,120)};
  assert.equal(isSpeeState({...s,player:submerged}),false);
  assert.equal(isSpeeState({...s,ship:submerged}),false);

  move(15,{forward:-1});
  move(8);
  assert.equal(rescueBlock(s,m),null);
  press('recall');
  wait('recall');wait('winch');wait('ascent');wait('orbit');
  assert.equal(s.visited,true);
});

test('An elevated lake keeps its geodetic waterline, inland material and dry vegetation in a local mission',()=>{
  assert.equal(lake.id,'wgs84@46.51925,6.53~8');
  assert.equal(planetarySite({lat:46.51917,lon:lake.lon,altitude:0}),undefined);
  const m=createTerrain(lake);
  const level=m.elevation.originMSL;
  assert.ok(level>372);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.05,20000);
  const view=new Terrain(scene,lake,m);
  try {
    camera.position.set(0,125,22);
    view.update(0,camera,false);
    let ground;
    scene.traverse(o=>{if(o.geometry?.attributes.inland) ground=o.geometry;});
    assert.ok(ground);
    const {position,inland}=ground.attributes;
    assert.equal(inland.count,position.count);
    let wet=0,dry=0;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i);
      if(Math.abs(x)>32||z<60||z>144) continue;
      const at=enuToGeo({east:x,north:-z,up:0},lake);
      const sample=surfacePoint(at.lat,at.lon);
      assert.equal(m.waterAt(x,z),sample.wet);
      assert.equal(inland.getX(i),Number(sample.wet));
      if(!sample.wet){dry++;continue;}
      wet++;
      assert.equal(sample.height,372);
      assert.ok(Math.abs(m.height(x,z)+level-sample.height)<.001,'modelled lake at '+x+','+z);
      assert.ok(Math.abs(position.getY(i)+level-sample.height)<.001,'rendered lake at '+x+','+z);
      assert.equal(m.blocked(x,z,m.height(x,z)),true);
      assert.equal(m.landing(x,z),'Surface immergée');
    }
    assert.ok(wet>150&&dry>20);
    const trees=m.features.filter(f=>f.kind==='tree');
    assert.ok(trees.length>0);
    for(const f of m.features) assert.equal(m.waterAt(f.x,f.z),false);
    let roots=0,understory=0;
    const transform=new T.Matrix4();
    for(const name of ['trunks','meadow','ferns','scree','blooms']){
      const mesh=scene.getObjectByName(name);
      assert.ok(mesh?.isInstancedMesh);
      for(let i=0;i<mesh.count;i++) {
        mesh.getMatrixAt(i,transform);
        const a=transform.elements;
        if(name==='trunks'){
          // Secondary branches may overhang water. Count grounded stems only.
          if(Math.hypot(a[4],a[6])>.001) continue;
          roots++;
        } else understory++;
        assert.equal(m.waterAt(a[12],a[14]),false,name+' on water');
      }
    }
    assert.equal(roots,trees.length);
    assert.ok(understory>0);
  } finally {view.dispose();}
});
