import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4} from 'three';
import {cloudBase,cloudTop,cloudCover,weatherBudget,weatherDensity,weatherVolume} from '../app/game/spee/planetWeather.ts';
import {maxSwell,swellUniforms,updateSwell} from '../app/game/spee/planetOcean.ts';

test('SPEE · weather budgets follow the drawing buffer and cap ray counts in 4K and portrait',()=>{
  for(const [tier,mode,pixels,steps] of [[0,'eco',57600,8],[1,'auto',147456,14],[2,'high',368640,24]]){
    for(const [width,height] of [[3840,2160],[980,2840],[640,360],[1,1],[0,0]]){
      const a=weatherBudget(mode,width,height,0);
      assert.equal(a.tier,tier);
      assert.ok(a.width*a.height<=pixels&&a.width>0&&a.height>0);
      assert.equal(a.steps,steps);
      const b=weatherBudget(mode,width,height,120000);
      const c=weatherBudget(mode,width,height,190000);
      assert.equal(c.steps,0);
      assert.equal(weatherBudget(mode,width,height,170000).steps,4);
      assert.ok(b.steps>a.steps*.4&&b.steps<a.steps&&b.steps>c.steps);
    }
  }
});

test('SPEE · cloud volume has a continuous wind phase, antimeridian and polar limits',()=>{
  const bytes=weatherVolume(),map=bytes.subarray(0,65536);
  assert.equal(bytes.length,64**3);
  assert.deepEqual(bytes,weatherVolume());
  for(const lon of [-180,-145,0,180]){
    assert.equal(cloudCover(map,90,lon,.33),0);
    assert.equal(cloudCover(map,-90,lon,.33),0);
    for(const phase of [-.25,0,.25,1]){
      const a=cloudCover(map,0,lon,phase);
      assert.ok(a>=0&&a<=1);
      assert.ok(Math.abs(a-cloudCover(map,0,lon,phase+1))<1e-10);
      assert.ok(Math.abs(a-cloudCover(map,0,lon+360,phase))<1e-10);
    }
  }
  const p={x:6381137,y:0,z:0};
  assert.equal(weatherDensity(bytes,p,cloudBase,.9,0),0);
  assert.equal(weatherDensity(bytes,p,cloudTop,.9,0),0);
  const section=[];
  for(let y=-18000;y<=18000;y+=250){
    const q={...p,y},rotated={x:-y,y:p.x,z:0};
    const d=weatherDensity(bytes,q,3000,.48,0);
    assert.ok(d>=0&&d<=1);
    assert.ok(Math.abs(weatherDensity(bytes,rotated,3000,.48,.25)-d)<1e-10);
    section.push(d);
  }
  assert.ok(Math.min(...section)<.1&&Math.max(...section)>.75);
});

test('SPEE · four gravity waves keep their phase across chart changes and stay inside the visibility bounds',()=>{
  const sample=(basis,time,x,z)=>{
    const waves=swellUniforms();
    updateSwell(waves,basis,time);
    return waves.map(w=>Math.sin(w.x*x+w.y*z+w.z)*w.w);
  };
  const basis=new Matrix4().makeTranslation(1492440,2541200,5624000);
  const next=basis.clone().multiply(new Matrix4().makeTranslation(123,0,-445))
    .multiply(new Matrix4().makeRotationY(.27));
  const a=sample(basis,86400,123,-445),b=sample(next,86400,0,0),c=sample(next,86401,0,0);
  assert.equal(a.length,4);
  assert.ok(maxSwell>0&&maxSwell<=.40);
  for(let i=0;i<4;i++){
    assert.ok(Math.abs(a[i]-b[i])<1e-8);
    assert.ok(Math.abs(b[i]-c[i])>1e-5);
  }
});
