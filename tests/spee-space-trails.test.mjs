import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import * as T from 'three';
import {SpaceTrails,opticalRate} from '../app/game/spee/SpaceTrails.ts';
import {fromBody,voyageInfo} from '../app/game/spee/voyage.ts';
import {SOLID_IDS,profile} from '../app/game/spee/worlds.ts';
import {START_JD} from '../app/game/spee/physics.ts';

const forward={x:0,y:0,z:-350};
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);

function bench(t){
  const c=new T.PerspectiveCamera(60,16/9);
  c.position.set(0,130,650);c.updateMatrixWorld();
  const attitude=new T.Quaternion(),trails=new SpaceTrails();
  const passes=[];
  const renderer={render:mesh=>passes.push(mesh)};
  t.after(()=>trails.dispose());
  function draw(time,velocity,options={},pulse=0,jump=0){
    passes.length=0;
    trails.render(renderer,c,attitude,time,pulse,jump,{velocity,...options});
    return passes[0]?.material.uniforms;
  }
  return {draw,passes,c,trails};
}

test('SPEE · no motion at rest on all 30 solids, including the moving heliocentric frame',t=>{
  const {draw}=bench(t);
  for(const id of ['earth',...SOLID_IDS]){
    const helm={lat:69.84,lon:-151.722,altitude:profile(id).orbit,
      heading:1.55,pitch:.42,roll:.32,east:0,north:0,up:0};
    const v=fromBody(helm,id,START_JD,false);
    const info=voyageInfo(v,START_JD);
    near(info.speed,0,1e-5);
    assert.equal(draw(0,info.relativeVelocity,{},1,1),undefined,id);
    const active=fromBody({...helm,east:80,north:34,up:12},id,START_JD,false);
    const flight=voyageInfo(active,START_JD);
    near(flight.speed,Math.hypot(80,34,12),1e-4);
    near(new T.Vector3().copy(flight.relativeVelocity).length(),flight.speed,1e-6);
  }
  const speeds=[0,.001,.1,1,7,100,8300,11500,4e7,3e8,5e12];
  const rates=speeds.map(opticalRate);
  assert.ok(rates.every((r,i)=>i===0?r===0:r>rates[i-1]&&r<=1.2));
  assert.equal(opticalRate(NaN),0);
});

test('SPEE · camera roll, inertial basis, pause and opt-out preserve controls',t=>{
  const {draw,c,passes}=bench(t);
  c.rotation.z=-Math.PI/2;
  c.updateMatrixWorld();
  const before=c.matrixWorld.clone(),lens=c.projectionMatrix.clone();
  const basis=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2);
  const local=new T.Vector3(122,-35,7);
  const world=local.clone().applyQuaternion(basis);
  const frozen=world.clone();
  const u=draw(1,world,{basis,cockpit:true});
  assert.equal(passes.length,1);
  const eye=u.velocity.value.clone().transformDirection(u.toEye.value);
  const expected=local.clone().applyQuaternion(c.quaternion.clone().invert()).normalize();
  near(eye.distanceTo(expected),0);
  const first=u.travel.value.clone();
  draw(1,world,{basis,cockpit:true});
  assert.ok(u.travel.value.equals(first));
  draw(1.1,world,{basis,cockpit:true});
  assert.ok(u.travel.value.distanceTo(first)>0);
  const moved=u.travel.value.clone();
  draw(10,world);
  assert.ok(u.travel.value.equals(moved));
  draw(10.2,world,{reduced:true},1,1);
  assert.equal(passes.length,0);
  assert.ok(c.matrixWorld.equals(before)&&c.projectionMatrix.equals(lens)&&world.equals(frozen));
});

test('SPEE · bounded 3D flow is independent of frame rate and reacts to thrust and braking',t=>{
  const a=bench(t),b=bench(t);
  const u=a.draw(0,forward),v=b.draw(0,forward);
  for(let i=1;i<=360;i++)a.draw(i/30,forward);
  for(let i=1;i<=1440;i++)b.draw(i/120,forward);
  near(u.travel.value.distanceTo(v.travel.value),0);
  assert.ok(u.travel.value.z<0&&u.travel.value.z>=-2);
  a.draw(12.04,{...forward,z:-800});
  assert.ok(u.surge.value>0);
  a.draw(12.14,{...forward,z:-720},{brake:true});
  assert.ok(u.surge.value<0);
  a.draw(12.23,{...forward,z:0});
  assert.equal(a.passes.length,0);
  a.draw(12.3,forward,{},1);
  assert.equal(a.passes.length,2);
  a.draw(12.4,forward,{},0,1);
  assert.equal(a.passes.length,3);
  assert.equal(a.passes[0].geometry,a.passes[2].geometry);
  a.draw(12.5,{x:0,y:0,z:1000},{},0,1);
  assert.equal(u.time.value,-12.5);
  a.draw(12.6,{x:1000,y:0,z:0},{},0,1);
  assert.equal(u.jump.value,0);
  assert.equal(u.pulse.value,1);
  assert.equal(a.passes.length,2);
  assert.ok(u.origin.value.toArray().every(Number.isFinite));
});

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));
test('SPEE · WebGL optical flow reverses, strafes and leaves the reticle clear',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  const result=await build({stdin:{resolveDir:root,contents:`
    import * as T from 'three';
    import {SpaceTrails} from './app/game/spee/SpaceTrails';
    const r=new T.WebGLRenderer();
    r.autoClear=false;
    const w=480,h=270;
    r.setSize(w,h);
    const gl=r.getContext();
    const c=new T.PerspectiveCamera(60,w/h);
    c.updateMatrixWorld();
    const attitude=new T.Quaternion();
    const trails=new SpaceTrails();
    function frame(time,velocity,pulse=0,jump=0){
      r.clear();
      trails.render(r,c,attitude,time,pulse,jump,{velocity});
      const p=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
      return p;
    }
    const empty=data=>!data.some((x,i)=>i%4!==3&&x>0);
    // Compare the cross-correlation with the second frame sampled in both
    // directions. Reading back real pixels catches shader and axis errors.
    window.flow=(x,y,z,dt)=>{
      const v={x,y,z},a=frame(0,v),b=frame(dt,v);
      let withFlow=0,against=0,count=0,center=0;
      for(let j=12;j<h-12;j++)for(let i=12;i<w-12;i++){
        const k=4*(i+j*w)+2;
        if(!a[k])continue;
        count++;
        const px=i-w/2,py=j-h/2;
        if(Math.abs(px)<w*.05&&Math.abs(py)<h*.05)center++;
        const bearing=z?Math.atan2(py,px):Math.atan2(-y,-x);
        for(let l=1;l<=10;l++){
          const step=4*(Math.round(l*Math.cos(bearing))+w*Math.round(l*Math.sin(bearing)))*(z>0?-1:1);
          withFlow+=a[k]*b[k+step];
          against+=a[k]*b[k-step];
        }
      }
      return {withFlow,against,count,center,error:gl.getError()};
    };
    window.blank=z=>empty(frame(1,{x:0,y:0,z},1,1));
    window.release=()=>{trails.dispose();r.dispose();};
  `},bundle:true,format:'iife',platform:'browser',write:false,minify:true});
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({offline:true,reducedMotion:'no-preference',viewport:{width:480,height:270}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addScriptTag({content:result.outputFiles[0].text});
  for(const v of [[0,0,-.2,.25],[0,0,-8300,.035],[0,0,8300,.035],[121,0,0,.03],[-121,0,0,.03],[0,86,0,.03]]){
    const sample=await page.evaluate(vec=>window.flow(...vec),v);
    assert.deepEqual(errors,[]);
    assert.equal(sample.error,0);
    assert.equal(sample.center,0);
    assert.ok(sample.count>25&&sample.count<2000,JSON.stringify(sample));
    assert.ok(sample.withFlow>sample.against*1.1,JSON.stringify({v,...sample}));
  }
  assert.ok(await page.evaluate(()=>window.blank(0)));
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.ok(await page.evaluate(()=>window.blank(4400)));
  await page.evaluate(()=>window.release());
});
