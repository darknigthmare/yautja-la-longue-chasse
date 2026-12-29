import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runInThisContext} from 'node:vm';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {SpaceTrails} from '../app/game/spee/SpaceTrails.ts';
import {deckJets,pilotJets,signedDrive,spatialJets,Turbine} from '../app/game/spee/Propulsion.ts';

const dir=fileURLToPath(new URL('../',import.meta.url));
const {outputFiles}=await build({
  stdin:{resolveDir:dir,contents:`
    export * as T from 'three';
    export {engineLamps} from './app/game/spee/Propulsion';
    export {Deployment} from './app/game/spee/Deployment';
    export {flagshipHulls} from './app/game/systems/flagshipHulls';
    export {createShip,setShipFlying} from './app/game/spee/models';
    export {Carrier} from './app/game/spee/Carrier';
  `},bundle:true,format:'iife',globalName:'rigJets',minify:true,write:false,
});
const {T,Deployment,createShip,setShipFlying,flagshipHulls,Carrier,engineLamps}=runInThisContext(outputFiles[0].text+'\nrigJets',{filename:'rig-jets.js'});
const neutral={right:0,lift:0,forward:0,sprint:false};
const vacuum={vacuum:true,gravity:0,density:0,ground:'#000000'};
const body=j=>new T.Vector3(j.side,j.thrust,-j.cruise);
const close=(v,w,tol=1e-5)=>assert.ok(v.distanceTo(w)<tol,v.toArray()+' vs '+w.toArray());

test('SPEE · a tilted hull keeps horizon controls level while the primary drive follows the bow',()=>{
  const heading=1.27;
  const attitude=new T.Quaternion().setFromEuler(new T.Euler(.97,-heading,-.84,'YXZ'));
  const world=c=>body(pilotJets({...neutral,...c},attitude,heading)).applyQuaternion(attitude).normalize();
  close(world({right:1}),new T.Vector3(Math.cos(heading),0,Math.sin(heading)));
  close(world({lift:-1}),new T.Vector3(0,-1,0));
  close(world({forward:1}),new T.Vector3(0,0,-1).applyQuaternion(attitude));
  close(world({forward:-1}),new T.Vector3(0,0,1).applyQuaternion(attitude));
  const stick={...neutral,right:1};
  const v=new T.Vector3(31,-22,82);
  close(body(spatialJets(v,attitude,stick,'coast')),new T.Vector3(.66,0,0));
  assert.ok(body(pilotJets({...stick,forward:1,lift:-1})).length()<=1+1e-8);
});

test('SPEE · deck translation, orbital pitch and bank keep distinct flight axes',()=>{
  const heading=-1.24,pitch=.38,q=new T.Quaternion().setFromEuler(new T.Euler(pitch,-heading,-.84,'YXZ'));
  const nose=new T.Vector3(Math.sin(heading),0,-Math.cos(heading));
  const vertical=new T.Vector3(0,1,0);
  const c={...neutral,forward:1};
  close(body(deckJets(c,q,heading)).applyQuaternion(q).normalize(),nose);
  close(body(deckJets(neutral,q,heading,.35)).applyQuaternion(q),vertical.clone().multiplyScalar(.35));
  close(body(deckJets(neutral,q,heading,0,nose)).applyQuaternion(q).normalize(),nose.clone().negate());
  const space=command=>body(spatialJets(nose,q,{...neutral,...command},'manual',heading,0,pitch));
  const up=nose.clone().multiplyScalar(-Math.sin(pitch)).addScaledVector(vertical,Math.cos(pitch));
  close(space({lift:1}).normalize().applyQuaternion(q),up);
  close(space({sprint:true}),new T.Vector3(0,0,-1));
  close(space({sprint:true,forward:-1}),new T.Vector3(0,0,1));
});

test('SPEE · coasting, retrograde braking, banked lateral braking, reverse jumps and stopped engines',()=>{
  const q=new T.Quaternion().setFromEuler(new T.Euler(.61,-1.47,.52,'YXZ'));
  for(const [x,y,z] of [[0,0,10],[0,0,-10],[10,0,0],[0,-10,0],[27,51,13]]){
    const vector=new T.Vector3(x,y,z),v=vector.clone().applyQuaternion(q);
    const command=(mode,t=0)=>body(spatialJets(v,q,neutral,mode,0,t));
    close(command('manual'),new T.Vector3());
    close(command('coast'),new T.Vector3());
    close(command('docked'),new T.Vector3());
    close(command('brake'),vector.clone().normalize().negate());
    close(command('transit',.2),vector.clone().normalize());
    close(command('jump',.8),vector.clone().normalize().negate());
    close(command('boost'),new T.Vector3(0,0,-1));
  }
  close(body(spatialJets(new T.Vector3(),q,neutral,'brake')),new T.Vector3());
  const rotor=new Turbine();
  assert.equal(rotor.sample(2000,1).aft,0);
  const a=rotor.sample(2000.1,1).aft;
  assert.ok(a>0);
  assert.equal(rotor.sample(2000.1,.5).aft,a);
  assert.equal(rotor.sample(2000.2,0).aft,a);
  assert.equal(rotor.sample(5000,1).aft,a);
  assert.equal(rotor.lift,0);
  assert.equal(rotor.sample(5000.1,-1,.44).aft,a);
  assert.ok(rotor.lift>0&&rotor.combined>a);
  assert.equal(signedDrive(.2,.8),-.8);
  assert.equal(signedDrive(-.2,.8),.8);
  close(body(spatialJets(new T.Vector3(),q,{...neutral,duel:true,sprint:true},'coast')),new T.Vector3());
});

test('SPEE · skiff outlets stay on the physical hull, emit opposite to each command and share one pool',t=>{
  const origin=new T.Scene(),fx=new Deployment(origin),model=createShip();
  t.after(()=>fx.dispose());
  model.position.set(123,36,-168);
  model.rotation.set(.63,-1.27,.85,'YXZ');
  const pool=origin.getObjectByName('exhaust');
  const draw=command=>fx.update({time:24,environment:vacuum,ship:{model,velocity:{x:120,y:7,z:-3700},...command}});
  const m=new T.Matrix4(),local=new T.Vector3();
  const inv=model.quaternion.clone().invert();
  for(const [key,n] of [['cruise',6],['side',4],['thrust',8]])for(const sign of [-1,1]){
    const j={cruise:0,side:0,thrust:0,[key]:sign};
    draw(j);
    assert.equal(pool.count,n);
    for(let i=0;i<pool.count;i++){
      pool.getMatrixAt(i,m);
      local.setFromMatrixPosition(m).sub(model.position).applyQuaternion(inv);
      const axis=new T.Vector3(0,1,0).transformDirection(m).applyQuaternion(inv);
      close(axis,body(j).negate());
      if(key==='cruise')assert.ok(Math.abs(local.z-(sign<0?-2.88:5))<1e-5);
      if(key==='side')assert.ok(Math.abs(local.x+sign*4.5)<1e-5);
      if(key==='thrust')assert.ok(Math.abs(local.y-(sign<0?3.18:1.14))<1e-5);
    }
  }
  draw(pilotJets(neutral));
  assert.equal(pool.count,0);
  assert.equal(pool.visible,false);
  fx.hide();
  draw({thrust:1,cruise:1,side:1});
  assert.equal(pool.count,18);
  assert.ok(pool.count<=pool.instanceMatrix.count);
  assert.equal(origin.getObjectByName('exhaust'),pool);
});

test('SPEE · a banked recovery ship and capsule can strike the ground from twelve ports at once',t=>{
  const scene=new T.Scene(),fx=new Deployment(scene),model=createShip();
  t.after(()=>fx.dispose());
  model.position.y=3;
  model.rotation.set(.45,0,.55);
  const velocity={x:100,y:-18,z:56},dust={x:0,y:0,z:0};
  fx.update({time:2,dust,ship:{model,cruise:1,side:1,thrust:1,velocity},
    pod:{position:{x:1,y:1,z:0},open:0,thrust:1,velocity}});
  assert.equal(fx.impactCount,12);
  for(const p of fx.impacts.slice(0,fx.impactCount))assert.ok(Math.abs(p.y)<1e-6);
  const pool=scene.getObjectByName('exhaust');
  assert.ok(pool.count<=pool.instanceMatrix.count);
});

for(const spec of flagshipHulls())test('SPEE · '+spec.id+' · signed jets, gimbals and damage on a rolled hull',t=>{
  const scene=new T.Scene(),fx=new Deployment(scene),model=createShip(false,spec);
  t.after(()=>fx.dispose());
  model.position.set(13,9,-27);
  model.rotation.set(.63,-1.27,.85,'YXZ');
  const pool=scene.getObjectByName('exhaust'),fans=model.getObjectByName('in-flight');
  const inverse=model.quaternion.clone().invert(),m=new T.Matrix4(),local=new T.Vector3();
  const draw=j=>{
    setShipFlying(model,true,false,true,undefined,.8,j);
    fx.update({time:24,environment:vacuum,ship:{model,...j}});
  };
  const neutral={cruise:0,side:0,thrust:0};
  for(const key of Object.keys(neutral))for(const sign of [-1,1]){
    const j={...neutral,[key]:sign};
    draw(j);
    assert.ok(pool.visible&&pool.count>=2&&pool.count<=pool.instanceMatrix.count);
    const {fore,roof,side}=fans.userData.ports;
    const bank=key==='side'?side:key==='cruise'&&sign<0?[fore]:key==='thrust'&&sign<0?[roof]:null;
    for(let i=0;i<pool.count;i++){
      pool.getMatrixAt(i,m);
      local.setFromMatrixPosition(m).sub(model.position).applyQuaternion(inverse);
      close(new T.Vector3(0,1,0).transformDirection(m).applyQuaternion(inverse),body(j).negate());
      if(bank){
        if(key==='side')assert.equal(Math.sign(local.x),-sign);
        local.x=Math.abs(local.x);
        assert.ok(bank.some(p=>local.distanceTo(new T.Vector3(...p))<1e-5));
      }else assert.ok(fans.children.some(f=>local.distanceTo(f.position)<1e-5));
    }
  }
  draw(neutral);
  assert.equal(pool.count,0);
  if(fans.userData.vectoring){
    const j={...neutral,cruise:.8,thrust:.6};
    draw(j);
    for(const fan of fans.children)close(new T.Vector3(0,0,1).applyQuaternion(fan.quaternion),body(j).negate());
  }
  for(const fan of fans.children)fan.userData.loss=1;
  draw({...neutral,cruise:1});
  assert.equal(pool.count,0);
  assert.equal(scene.getObjectByName('engine-light-0').intensity,0);
});

test('SPEE · les chambres ont des circuits indépendants, asservis à la poussée et aux pertes de la coque',()=>{
  for(const spec of [...flagshipHulls(),undefined]){
    const model=createShip(false,spec),fans=model.getObjectByName('in-flight');
    const lights=engineLamps(fans),meter=new Turbine(),zero={cruise:0,thrust:0,side:0};
    const draw=(j,active=true)=>setShipFlying(model,active,false,true,undefined,meter.sample(2,j.cruise,j.thrust),j);
    assert.deepEqual(lights.toArray(),[0,0,0,0]);
    const covered=new Set();
    model.traverse(o=>{
      const mat=o.material;
      if(!mat?.customProgramCacheKey?.().startsWith('spee-lamp-1'))return;
      const shader={uniforms:{},vertexShader:'#include <color_vertex>'};
      mat.onBeforeCompile(shader);
      assert.equal(shader.uniforms.speeLamp.value,lights);
      for(const row of shader.vertexShader.matchAll(/gl_VertexID >= (\d+) && gl_VertexID < (\d+).*speeLamp\[(\d+)\]/g)){
        assert.ok(+row[1]<+row[2]&&+row[2]<=o.geometry.attributes.position.count);
        covered.add(+row[3]);
      }
    });
    assert.equal(covered.size,fans.children.length,spec?.id);
    for(const j of [zero,{...zero,cruise:-1},{...zero,thrust:-1},{...zero,side:1}]){
      draw(j);assert.deepEqual(lights.toArray(),[0,0,0,0]);
    }
    const demand={cruise:.8,thrust:.6,side:0};
    draw(demand);
    for(const [i,fan] of fans.children.entries()){
      const level=fan.userData.lift ? .6 : (fans.userData.liftRings||!spec ? .8 : 1);
      assert.ok(Math.abs(lights.getComponent(i)-level)<1e-6);
    }
    const other=lights.toArray().slice(1);
    fans.children[0].userData.loss=1;draw(demand);
    assert.equal(lights.x,0);assert.deepEqual(lights.toArray().slice(1),other);
    fans.children[0].userData.loss=.45;draw(demand);
    assert.ok(lights.x>0&&lights.x<.56);
    draw(demand,false);assert.deepEqual(lights.toArray(),[0,0,0,0]);
  }
});

test('SPEE · carrier exhaust uses only the requested banks, plus finite projected motion even in reverse',t=>{
  const ship=new Carrier(),pool=ship.root.getObjectByName('carrier-exhaust');
  t.after(()=>ship.dispose());
  ship.update(1,0,false);assert.equal(pool.visible,false);
  const m=new T.Matrix4();
  for(const [key,count] of [['cruise',6],['side',2],['thrust',2]])for(const sign of [-1,1]){
    const command={cruise:0,side:0,thrust:0,[key]:sign};
    ship.update(2,command,false);
    assert.equal(pool.count,sign<0&&key==='cruise'?2:count);
    for(let i=0;i<pool.count;i++){
      pool.getMatrixAt(i,m);
      close(new T.Vector3(0,0,1).transformDirection(m),body(command).negate());
    }
  }
  const trails=new SpaceTrails(),c=new T.PerspectiveCamera(60,1.2);
  t.after(()=>trails.dispose());
  c.rotation.set(-.04,-.11,.38);c.updateMatrixWorld();
  const passes=[],r={render:mesh=>passes.push(mesh)};
  const heading=new T.Quaternion(),velocity=new T.Vector3(.26,.17,-1);
  trails.render(r,c,heading,6,1,0,{velocity});
  const u=passes[0].material.uniforms;
  close(u.origin.value,velocity.clone().normalize().project(c));
  trails.render(r,c,heading,7,1,0,{velocity:velocity.clone().negate()});
  assert.equal(u.time.value,-7);
  const xy=u.origin.value.clone();xy.z=0;
  const expected=velocity.clone().normalize().project(c);expected.z=0;
  close(xy,expected);
  trails.render(r,c,heading,8,1,0,{velocity:new T.Vector3(1,0,0)});
  assert.equal(u.axial.value,0);
  assert.ok(u.origin.value.toArray().every(Number.isFinite));
});

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));
test('SPEE · Chromium confirms a single carrier exhaust draw and visibly distinct reverse and lateral plumes',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({offline:true,viewport:{width:720,height:420}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addScriptTag({content:outputFiles[0].text});
  await page.evaluate(()=>{
    const {Carrier,T}=window.rigJets;
    const c=new T.PerspectiveCamera(54,720/420,.5,1900),ship=new Carrier(),scene=new T.Scene();
    const r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
    document.body.style.margin=0;
    document.body.appendChild(r.domElement);r.setSize(720,420);
    const light=new T.DirectionalLight(0xffeed9,2.4);light.position.set(-5,7,1);
    scene.add(ship.root,light,new T.HemisphereLight(0xcaedff,0x514333,1.5));
    const gl=r.getContext();
    let base;
    window.readJets=command=>{
      ship.update(10,command,false);
      c.position.set(268,560,347);c.lookAt(0,19,96);
      r.render(scene,c);
      const pixels=new Uint8Array(720*420*4);
      gl.readPixels(0,0,720,420,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      if(!base)base=pixels;
      let changed=0;
      for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-base[i])+Math.abs(pixels[i+1]-base[i+1])+Math.abs(pixels[i+2]-base[i+2])>12)changed++;
      return {draws:r.info.render.calls,error:gl.getError(),changed};
    };
    window.jetRenderer=r;
    window.releaseJets=()=>{ship.dispose();r.dispose();};
  });
  const result=async (name,a)=>{
    const data=await page.evaluate(v=>window.readJets(v),a);
    if(process.env.SPEE_QA_CAPTURE){
      console.log(name,data);
      await page.screenshot({path:process.env.SPEE_QA_CAPTURE+'/reactor-'+name+'.png'});
    }
    assert.deepEqual(errors,[]);
    assert.equal(data.error,0);
    return data;
  };
  const blank=await result('idle',0);
  for(const [name,jet] of [['forward',1],['reverse',-1],['side',{thrust:0,cruise:0,side:-1}],['lift',{thrust:-1,cruise:0,side:0}]]){
    const data=await result(name,jet);
    assert.equal(data.draws,blank.draws+1);
    assert.ok(data.changed>30,JSON.stringify({name,...data}));
  }
  const coast=await result('coast',0);
  assert.deepEqual(blank,coast);
  // Render the catalogue hulls in the same context. Read the actual engine
  // contribution against each idle image, with the same clock, lights and eye.
  const craft=await page.evaluate(()=>{
    const {T,flagshipHulls,createShip,setShipFlying,Deployment}=window.rigJets;
    const c=new T.PerspectiveCamera(54,720/420,.08,120);
    const r=window.jetRenderer,gl=r.getContext();
    const counts=[];
    for(const spec of flagshipHulls()){
      const scene=new T.Scene(),fx=new Deployment(scene),model=createShip(false,spec);
      const light=new T.DirectionalLight(0xffeed9,2.4);light.position.set(-5,7,1);
      scene.add(model,light,new T.HemisphereLight(0xcaedff,0x514333,1.5));
      const draw=(j)=>{
        setShipFlying(model,true,false,true,undefined,0,j);
        fx.update({time:10,environment:{vacuum:true,gravity:0,density:0,ground:0},ship:{model,...j}});
        r.render(scene,c);
        const pixels=new Uint8Array(720*420*4);
        gl.readPixels(0,0,720,420,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return pixels;
      };
      for(const [key,sign,x,y,z] of [['cruise',1,12,10,14],['cruise',-1,12,10,-14],['thrust',-1,14,16,5],['side',-1,14,14,5]]){
        c.position.set(x,y,z);c.lookAt(0,spec.dimensions.height/2,0);
        const zero={cruise:0,thrust:0,side:0},base=draw(zero),pixels=draw({...zero,[key]:sign});
        let changed=0;
        for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-base[i])+Math.abs(pixels[i+1]-base[i+1])+Math.abs(pixels[i+2]-base[i+2])>12)changed++;
        counts.push({id:spec.id,key,sign,changed,error:gl.getError()});
      }
      fx.dispose();
      model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
    }
    return counts;
  });
  assert.deepEqual(errors,[]);
  assert.equal(craft.length,16);
  for(const sample of craft){
    assert.equal(sample.error,0);
    assert.ok(sample.changed>10,JSON.stringify(sample));
  }
  if(process.env.SPEE_QA_CAPTURE)console.log('catalogue',craft);
  // Isolate chamber paint. Equal meshes, rotor phase and exposure in all
  // passes, no particles or extra point lights to fake the change.
  const chambers=await page.evaluate(()=>{
    const {T,flagshipHulls,createShip,setShipFlying}=window.rigJets;
    const r=window.jetRenderer,gl=r.getContext();
    const c=new T.PerspectiveCamera(54,720/420,.08,120);
    const measurements=[];
    for(const spec of [...flagshipHulls(),undefined]){
      const model=createShip(false,spec),scene=new T.Scene();
      scene.add(model,new T.HemisphereLight(0xcaedff,0x514333,1.3));
      c.position.set(1,3.8,16);c.lookAt(0,2,1.8);
      const frame=cruise=>{
        setShipFlying(model,true,false,true,undefined,.8,{cruise,side:0,thrust:0});
        r.render(scene,c);
        const pixels=new Uint8Array(720*420*4);
        gl.readPixels(0,0,720,420,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return pixels;
      };
      const baseline=frame(0);
      const count=other=>{
        let changed=0;
        for(let i=0;i<baseline.length;i+=4){
          if(Math.abs(baseline[i]-other[i])+Math.abs(baseline[i+1]-other[i+1])+Math.abs(baseline[i+2]-other[i+2])>28)changed++;
        }
        return changed;
      };
      const on=count(frame(1)),reverse=count(frame(-1));
      for(const fan of model.getObjectByName('in-flight').children)fan.userData.loss=1;
      const dead=count(frame(1));
      measurements.push({id:spec?.id??'skiff',on,reverse,dead,error:gl.getError()});
      model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
    }
    return measurements;
  });
  assert.deepEqual(errors,[]);
  for(const sample of chambers){
    assert.equal(sample.error,0);assert.ok(sample.on>14,JSON.stringify(sample));
    assert.equal(sample.reverse,0,sample.id);assert.equal(sample.dead,0,sample.id);
  }
  if(process.env.SPEE_QA_CAPTURE)console.log('chambers',chambers);
  await page.evaluate(()=>window.releaseJets());
});
