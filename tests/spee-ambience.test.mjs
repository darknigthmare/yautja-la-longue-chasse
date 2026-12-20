import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { VERDANT } from '../app/game/spee/geo.ts';
import { createTerrain } from '../app/game/spee/terrainModel.ts';
import { weather } from '../app/game/spee/weather.ts';
import { WORLD_SITES, surfaceSun } from '../app/game/spee/worlds.ts';

const result = await build({
  stdin: {resolveDir:process.cwd(), contents:`
    export { Terrain } from './app/game/spee/Terrain';
    export { localWeather } from './app/game/spee/surfaceWeather';
    export * as T from 'three';
  `}, bundle:true, format:'esm', platform:'node', write:false,
});
const {Terrain,T,localWeather} = await import(
  'data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const clear = 2461120+1/24;
const storm = 2461120+(4+55/60)/24;

test('Dynamic vegetation, shelter, grazer and precipitation keep their own instance budgets', () => {
  const model = createTerrain(VERDANT);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(64,400/720,.04,6000);
  camera.position.set(0,1.8,8);
  const terrain = new Terrain(scene,VERDANT,model);
  const update = (t,jd,thermal=false) =>
    terrain.update(t,camera,thermal,surfaceSun(VERDANT,jd),0,jd,{phase:'foot',tracker:false});
  const get = name => scene.getObjectByName(name);
  update(0,clear);
  const skin = get('articulated-hide');
  const pose = skin.instanceMatrix.array.slice();
  assert.ok(get('timber-blind').isInstancedMesh);
  assert.ok(get('meadow').count>0);
  assert.equal(get('understory').visible,true);
  assert.equal(get('precipitation').visible,false);
  const fog = scene.fog.density;
  update(2,storm);
  assert.notDeepEqual(skin.instanceMatrix.array,pose);
  assert.ok(get('field-grazer').position.distanceTo(model.animal(2))<1e-6);
  assert.ok(scene.fog.density>fog);
  assert.ok(get('precipitation').visible);
  assert.equal(get('precipitation').material.uniforms.roundness.value,0);
  assert.ok(get('precipitation').geometry.instanceCount<=2400);
  update(3,storm,true);
  assert.equal(get('precipitation').visible,false);
  for(const x of [180,-230,350,0]) {
    camera.position.set(x,320,-x);
    update(4,clear);
    assert.equal(get('understory').visible,false);
    scene.traverse(node=>{
      if(node.isInstancedMesh) assert.ok(node.count<=node.instanceMatrix.count,node.name);
    });
  }
  terrain.dispose();
  assert.equal(scene.children.length,0);
});

test('Local precipitation distinguishes snow, methane and light dust without a rain fallback on Mars', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera();
  const model = createTerrain(WORLD_SITES.find(s=>s.id==='mars-jezero'));
  const update = localWeather(scene,model);
  const sky = new T.ShaderMaterial({uniforms:{horizon:{value:new T.Color()},zenith:{value:new T.Color()},glow:{value:1}}});
  const drops = scene.getObjectByName('precipitation');
  for(const [kind,dust,precipitation,round] of [['snow',0,.6,1],['rain',0,.6,0],['clear',.04,0,1]]) {
    const w={...weather(VERDANT,clear),kind,dust,precipitation};
    update(2,camera,w,false,1,new T.FogExp2(),new T.DirectionalLight(),new T.HemisphereLight(),sky);
    assert.equal(drops.visible,true);
    assert.equal(drops.material.uniforms.roundness.value,round);
  }
  drops.geometry.dispose();
  drops.material.dispose();
  sky.dispose();
});
