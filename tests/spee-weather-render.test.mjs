import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {surfaceWeather} from '../app/game/spee/planetForecast.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {PlanetPrecipitation} from '../app/game/spee/PlanetPrecipitation.ts';
import {EarthLightProbe} from '../app/game/spee/PlanetLighting.ts';
import {WeatherTiming} from '../app/game/spee/weatherTiming.ts';
import {weatherBudget} from '../app/game/spee/planetWeather.ts';

function mockGL(){
  const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
  return {
    QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,CURRENT_QUERY:5,
    time:6e6,disjoint:false,available:true,created:0,deleted:0,lost:false,current:null,
    isContextLost(){return this.lost;},
    getExtension(){return ext;},
    getParameter(){return this.disjoint;},
    getQuery(){return this.current;},
    createQuery(){return ++this.created;},
    deleteQuery(){this.deleted++;},
    beginQuery(target,query){assert.equal(target,1);assert.equal(this.current,null);this.current=query;},
    endQuery(){this.current=null;},
    getQueryParameter(query,kind){
      assert.equal(query,this.created);
      if(kind===3)return this.available;
      assert.ok(this.available&&!this.disjoint,'only read completed, valid GPU results');
      return this.time;
    },
  };
}

test('Cloud work follows delayed GPU measurements without changing the resident target size',()=>{
  const timer=new WeatherTiming(),gl=mockGL();
  const frames=n=>{
    for(let i=0;i<n;i++){
      timer.prepare(gl,1/60);
      timer.begin();timer.end();
      assert.ok(gl.created-gl.deleted<=1);
    }
  };
  gl.current='external';
  frames(1);
  assert.equal(gl.created,0);
  gl.current=null;
  gl.disjoint=true;
  frames(10);
  assert.equal(timer.stats.measurements,0);
  gl.disjoint=false;
  frames(15);
  assert.equal(timer.stats.pressure,1);
  assert.equal(timer.stats.gpuMs,6);
  frames(15);
  assert.equal(timer.stats.pressure,2);
  const budgets=[0,1,2].map(p=>weatherBudget('auto',3840,2160,0,p));
  assert.deepEqual(budgets.map(b=>b.steps),[14,10,7]);
  for(const b of budgets)assert.equal(b.width*b.height,budgets[0].width*budgets[0].height);
  gl.time=1e6;
  frames(100);
  assert.equal(timer.stats.pressure,1);
  gl.lost=true;
  frames(1);
  assert.equal(timer.stats.pressure,0);
  assert.equal(gl.created,gl.deleted);
  gl.lost=false;
  frames(1);
  timer.modeChanged('eco');
  frames(30);
  assert.equal(gl.created,gl.deleted);
  assert.equal(timer.stats.measurements,0);
  timer.dispose();
});

test('Slow or unsupported GPU queries fall back to frame time, with hysteresis and no blocking reads',()=>{
  for(const available of [true,false]){
    const timer=new WeatherTiming(),gl=mockGL();
    gl.available=false;
    if(!available)gl.getExtension=()=>null;
    const run=(n,dt)=>{
      for(let i=0;i<n;i++){timer.prepare(gl,dt);timer.begin();timer.end();}
    };
    run(60,1/60);
    assert.equal(gl.created,available?1:0);
    assert.equal(gl.created,gl.deleted);
    run(11,.05);
    assert.equal(timer.stats.pressure,0);
    run(1,.05);
    assert.equal(timer.stats.pressure,1);
    run(119,.016);
    assert.equal(timer.stats.pressure,1);
    run(1,.016);
    assert.equal(timer.stats.pressure,0);
    timer.dispose();
  }
});

test('Ground illumination conserves local horizon samples, follows the biome and fades out in flight',()=>{
  let mountain=true,calls=0;
  const chart={matrix:new T.Matrix4(),project(){
    calls++;return {height:mountain?80:0,biome:mountain?'forest':'ice'};
  }};
  const probe=new EarthLightProbe(),sun=new T.Vector3(0,1,0),front=new T.Vector4();
  const update=(agl=1,thermal=false)=>probe.update(chart,{altitude:agl,agl,thermal,dt:1/60},sun,1,0,front);
  update();
  assert.equal(calls,4);
  assert.ok(probe.stats.openness<.1&&probe.bounce.g>probe.bounce.r);
  chart.matrix.makeTranslation(2,0,0);
  update();
  assert.equal(calls,4);
  chart.matrix.makeTranslation(6,0,0);
  update();
  assert.equal(calls,8);
  mountain=false;
  probe.invalidate();
  update();
  assert.equal(calls,12);
  assert.equal(probe.stats.openness,1);
  assert.ok(probe.bounce.b>.8);
  update(1,true);
  assert.equal(probe.bounce.b,0);
  update(7000);
  assert.equal(calls,12);
  assert.equal(probe.bounce.r,0);
});

test('Water and snow travel with the wind and compensate camera motion outside shelter',t=>{
  const layer=new PlanetPrecipitation(),camera=new T.PerspectiveCamera();
  t.after(()=>layer.dispose());
  const frame={lat:-3.27,lon:-60.26,jd:2461120.4166666665,agl:2,speed:0,thermal:false,time:1};
  const update=(tier=2,sheltered=false)=>{
    const {lat,lon,jd,agl}=frame,floor=surfaceHeight(lat,lon);
    const w=surfaceWeather(frame,jd,floor);
    camera.position.y=floor+agl;
    layer.update({...frame,altitude:camera.position.y},camera,tangent(lat,lon),w,tier,1,sheltered);
    return w;
  };
  const {mesh}=layer,u=mesh.material.uniforms;
  const w=update();
  assert.ok(mesh.visible&&w.precipitation>.9);
  assert.equal(u.snow.value,0);
  assert.equal(u.motion.value.x,w.windX);
  assert.equal(mesh.geometry.instanceCount,1024);
  frame.jd+=.1/86400;
  camera.position.x=2;
  const next=update(0);
  assert.ok(Math.abs(u.motion.value.x-next.windX+20)<.01);
  assert.ok(Math.abs(u.drift.value.y+1.1)<.01);
  assert.equal(mesh.geometry.instanceCount,384);
  update(1,true);
  assert.equal(mesh.visible,false);
  Object.assign(frame,{lat:46.5,lon:8.1,jd:2461126.875});
  update();
  assert.ok(mesh.visible&&u.snow.value===1);
  assert.ok(Math.abs(u.motion.value.y+1.4)<.001);
  assert.equal(u.drift.value.length(),0);
  for(const override of [{thermal:true},{thermal:false,speed:200},{speed:0,agl:7000}]){
    Object.assign(frame,override);
    update();
    assert.equal(mesh.visible,false);
  }
});
