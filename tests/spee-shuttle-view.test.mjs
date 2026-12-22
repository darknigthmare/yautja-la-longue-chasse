import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));

test('the skiff holds the same camera, solar lighting and framebuffer through 120 km in both directions',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH to run the WebGL test.'},async t=>{
  const bundle=await build({stdin:{resolveDir:root,contents:`
    import * as T from 'three';
    import {orbitalFrame} from './app/game/spee/ShuttleView';
    import {PlanetView} from './app/game/spee/PlanetView';
    import {Orbit} from './app/game/spee/Orbit';
    import {SpaceView} from './app/game/spee/SpaceView';
    import {flightFrame} from './app/game/spee/planetFlight';
    import {enterAtmosphere,leaveAtmosphere} from './app/game/spee/pilotTransition';
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true});
    const canvas=renderer.domElement;
    document.body.appendChild(canvas);
    renderer.setSize(640,360);
    const helm={lat:43.7,lon:7.42,heading:1.142,pitch:-.192,roll:.32,altitude:120000,east:6700,north:1650,up:-1100};
    const orbit=new Orbit(renderer,helm,()=>{});
    const view=new PlanetView(renderer,orbit.bayMaps);
    const world={renderer,orbit,fit:()=>true};
    const space=new SpaceView(world);
    const s={space:{skiff:helm,carrier:{...helm,altitude:408000},order:'manual'},time:38,
      epoch:2451545,physical:865,third:true,charge:100};
    const gl=renderer.getContext();
    const pixels=()=>{
      const v=new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,v);
      return v;
    };
    const telemetry=()=>{
      const camera=view.camera;
      const axis=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion)
        .applyMatrix3(view.globe.material.uniforms.toEarth.value);
      return [...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov,
        ...view.sun.toArray(),view.key.intensity,...axis.toArray(),...view.actors.ship.quaternion.toArray()];
    };
    function frame(altitude,third,source,opts={}){
      Object.assign(helm,opts,{altitude});
      s.third=third;
      const f=orbitalFrame(s,0);
      const before=JSON.stringify(f);
      let cabinError=0;
      if(source==='orbit'){
        view.renderOrbital(f,orbit,local=>{
          const offset=local.position.clone();
          offset.y+=altitude;
          cabinError=offset.distanceTo(view.camera.position);
        });
      }else{
        const flight=enterAtmosphere(helm,f.jd,false,third);
        view.render(flightFrame(flight,0));
      }
      if(JSON.stringify(f)!==before)throw Error('Mutated steering state');
      return {pose:telemetry(),cabinError,opacity:view.globe.material.uniforms.globeOpacity.value,
        power:view.actors.ship.getObjectByName('pilot-grips').visible,wake:view.actors.wake.shell.visible,
        controls:view.actors.root.getObjectByName('planet-console').visible,
        reset:renderer.autoClear&&renderer.info.autoReset};
    }
    function crossing(third,ascend){
      const params={up:ascend?1830:-1100,roll:ascend?-.47:.32,pitch:ascend?.043:-.192};
      Object.assign(helm,params,{altitude:120000});
      s.third=third;
      const flight=enterAtmosphere(helm,s.epoch+s.physical/86400,false,third);
      const pass=air=>{
        if(air)view.render(flightFrame(flight,0));
        else{
          if(ascend)Object.assign(helm,leaveAtmosphere(flight));
          space.render(s,0,view);
        }
        const carrierCamera=space.camera;
        return {pose:telemetry(),controls:view.actors.root.getObjectByName('planet-console').visible,
          reset:renderer.autoClear&&renderer.info.autoReset,
          cabinError:air?0:view.helmCamera.position.distanceTo(carrierCamera.position)};
      };
      const first=pass(ascend);
      const before=pixels();
      const last=pass(!ascend);
      const after=pixels();
      let error=0,light=0;
      for(let i=0;i<before.length;i+=4){
        for(let k=0;k<3;k++){
          error+=Math.abs(before[i+k]-after[i+k]);
          light+=after[i+k];
        }
      }
      return {camera:Math.max(...first.pose.map((value,i)=>Math.abs(last.pose[i]-value))),
        handoff:Math.max(first.cabinError,last.cabinError),brightness:light/before.length,
        delta:error/before.length,reset:first.reset&&last.reset,controls:last.controls};
    }
    function basis(){
      const earth=orbit.camera.getWorldDirection(new T.Vector3());
      const air=view.camera.getWorldDirection(new T.Vector3()).applyMatrix3(view.globe.material.uniforms.toEarth.value);
      return {angular:earth.angleTo(air),lens:Math.abs(view.camera.fov-orbit.camera.fov)};
    }
    function overlap(third,pulse){
      Object.assign(helm,{altitude:230000});
      s.space.pulse=pulse;s.third=third;
      space.render(s,0);
      const orbital=space.camera;
      space.render(s,0,view);
      const local=view.helmCamera;
      s.space.pulse=false;
      return {arm:orbital.position.distanceTo(local.position),
        direction:orbital.quaternion.angleTo(local.quaternion),lens:Math.abs(orbital.fov-local.fov)};
    }
    function dispose(){
      let disposed=0;
      for(const map of Object.values(orbit.bayMaps))map.addEventListener('dispose',()=>disposed++);
      space.dispose();
      view.dispose();
      const held=disposed===0;
      orbit.dispose();
      renderer.dispose();
      return {held,disposed};
    }
    Object.assign(window,{frame,crossing,basis,overlap,dispose,ready:()=>orbit.ready,portrait:()=>renderer.setSize(390,600)});
  `},bundle:true,format:'iife',platform:'browser',write:false});
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({offline:true,viewport:{width:640,height:720}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Shader Error/.test(m.text()))errors.push(m.text());});
  await page.route('https://spee.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(/^\/game\/spee\/(earth|solar)\//.test(path)){
      const file=root+'public'+path;
      return existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404, body:''});
    }
    return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"></body>'});
  });
  await page.goto('https://spee.test/');
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.waitForFunction(()=>window.ready());
  const capture=async (name,...args)=>{
    const data=await page.evaluate(a=>window.frame(...a),args);
    assert.deepEqual(errors,[]);
    assert.ok(data.reset);
    if(process.env.SPEE_QA_CAPTURE){
      await page.locator('canvas').screenshot({path:process.env.SPEE_QA_CAPTURE+'/shuttle-'+name+'.png'});
    }
    return data;
  };
  const measure=async(third,ascend)=>{
    const p=await page.evaluate(([third,ascend])=>window.crossing(third,ascend),[third,ascend]);
    assert.deepEqual(errors,[]);
    if(process.env.SPEE_QA_CAPTURE)console.log({third,ascend,...p});
    assert.ok(p.reset&&p.brightness>4);
    assert.equal(p.controls,!third);
    assert.ok(p.camera<1e-8&&p.handoff<1e-8);
    assert.ok(p.delta<.35,JSON.stringify(p));
  };
  await capture('orbit',230000,true,'orbit');
  await capture('helm',225000,false,'orbit');
  for(const third of [true,false]){
    const join=await page.evaluate(third=>window.overlap(third,third),third);
    assert.ok(join.arm<1e-6&&join.direction<1e-6&&join.lens<1e-6,JSON.stringify(join));
    const fade=await capture(third?'blend':'console',195000,third,'orbit');
    assert.ok(fade.opacity>0&&fade.opacity<1);
    const delta=await page.evaluate(()=>window.basis());
    assert.ok(delta.angular<1e-7&&delta.lens<1e-7,JSON.stringify(delta));
    for(const ascend of [false,true])await measure(third,ascend);
  }
  await capture('limit',120000,true,'orbit',{roll:.34,up:-1200,pitch:-.21});
  await capture('upper',102000,true,'air');
  const wake=await capture('entry',56500,true,'air',{roll:-.41,pitch:-.183});
  assert.ok(wake.wake);
  await capture('windscreen',56500,false,'air');
  await capture('brake',7500,true,'air',{east:260,north:195,up:-110,pitch:-.28});
  await page.evaluate(()=>window.portrait());
  await capture('midnight',194000,true,'orbit',{lon:179.999,lat:63.371,roll:.62});
  const delta=await page.evaluate(()=>window.basis());
  assert.ok(delta.angular<1e-7&&delta.lens<1e-7);
  await measure(true,false);
  await measure(false,true);
  await capture('polar',121000,false,'orbit',{lat:89.99999,lon:-179.999});
  assert.deepEqual(await page.evaluate(()=>window.dispose()),{held:true,disposed:3});
  assert.deepEqual(errors,[]);
});

test('roll lowers the right wing and the re-entry flow follows course independently of the nose',async t=>{
  const bundle=await build({stdin:{resolveDir:root,contents:`
    export {PlanetActors} from './app/game/spee/PlanetRig';
    export {Vector3,PerspectiveCamera} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false});
  const {PlanetActors,Vector3,PerspectiveCamera}=await import(
    'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const actors=new PlanetActors(),camera=new PerspectiveCamera(64,16/9,.075,1e6);
  t.after(()=>actors.dispose());
  const frame={lat:50,lon:2,pitch:-.3,heading:1.04,course:0,manual:true,roll:.73,
    altitude:53000,agl:53000,jd:2451545,speed:7100,vertical:-1320,time:41,dt:0,
    onFoot:false,third:false,thermal:false,ship:null,cloak:false,entryHeat:.85};
  const sun=new Vector3(.3,.48,.12).normalize();
  const draw=patch=>{
    const f={...frame,...patch};
    camera.position.set(0,f.altitude+2.42,0);
    camera.rotation.set(f.pitch,-f.heading,0,'YXZ');
    actors.update(Object.freeze(f),sun,camera);
    actors.root.updateMatrixWorld(true);
  };
  draw({});
  const ship=actors.ship;
  const eye=ship.localToWorld(new Vector3(0,2.42,-2.28)); // ancre classique
  assert.ok(eye.distanceTo(camera.position)<1e-6);
  const right=new Vector3(1,0,0).applyQuaternion(ship.quaternion);
  assert.ok(Math.abs(right.y+Math.cos(frame.pitch)*Math.sin(frame.roll))<1e-8);
  const wake=actors.root.getObjectByName('planet-entry-wake');
  const threads=actors.root.getObjectByName('planet-plasma-threads');
  assert.ok(wake.visible&&threads.visible);
  const direction=new Vector3(0,0,1).applyQuaternion(wake.quaternion);
  assert.ok(direction.distanceTo(new Vector3(0,1320,7100).normalize())<1e-8);
  const high=camera.fov;
  draw({speed:220,entryHeat:0,vertical:0});
  assert.ok(!wake.visible&&camera.fov<high);
  draw({third:true,course:Math.PI/2,roll:-.4});
  assert.ok(new Vector3(1,0,0).applyQuaternion(ship.quaternion).y>0);
  assert.ok(new Vector3(0,0,1).applyQuaternion(wake.quaternion).x<-.98);
});
