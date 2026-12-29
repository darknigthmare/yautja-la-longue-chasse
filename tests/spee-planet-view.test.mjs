import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import {triangle} from './spee-scan-fixture.mjs';
import { chromium } from 'playwright-core';

const root=new URL('../',import.meta.url);
const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()]
  .find(path=>path&&existsSync(path));

test('SPEE · continuous Earth camera from walking height to 20,000 km, poles, night and thermal view',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const {outputFiles}=await build({
    stdin:{resolveDir:fileURLToPath(root),contents:`
      import * as T from 'three';
      import {PlanetView} from './app/game/spee/PlanetView.ts';
      import {surfaceHeight} from './app/game/spee/planetSurface.ts';
      import {inlandWater} from './app/game/spee/planetWater.ts';
      import {selectScans} from './app/game/spee/planetScans.ts';
      import {START_JD} from './app/game/spee/physics.ts';
      const r=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true,stencil:true});
      const canvas=r.domElement;
      document.body.appendChild(canvas);
      r.setSize(640,360);
      const start=performance.now();
      const p=new PlanetView(r);
      window.init=performance.now()-start;
      const shore=p.maps.shore;
      const refresh=shore.update.bind(shore);
      let tileMs=0;
      shore.update=(lat,lon)=>{
        const begin=performance.now();
        refresh(lat,lon);
        tileMs=performance.now()-begin;
      };
      let time=0;
      const draw=(options={})=>{
        const f={lat:15,lon:-20,jd:START_JD,heading:0,pitch:-1.55,agl:20000000,speed:0,
          dt:1/60,time:time+=2,cloak:false,third:true,onFoot:false,thermal:false,ship:null,...options};
        f.altitude=surfaceHeight(f.lat,f.lon)+f.agl;
        tileMs=0;
        const before=performance.now();
        p.render(f);
        const submitMs=performance.now()-before;
        const gl=r.getContext();
        const {width:w,height:h}=canvas;
        const pixels=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let sum=0,ink=0,hash=0,pink=0;
        const bins=new Set();
        for(let i=0;i<pixels.length;i+=40){
          const y=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
          sum+=y;
          if(pixels[i]>200&&pixels[i+1]<30&&pixels[i+2]>200)pink++;
          ink+=Number(y>14);
          bins.add(y|0);
          hash=Math.imul(hash^pixels[i],16777619);
        }
        let waterHash=0,cloudHash=0,opacity=0;
        if(options.measureWeather){
          // Test-only readback. The flight loop never synchronises the GPU.
          const {width,height}=p.weatherStats;
          const layer=new Uint8Array(width*height*4);
          r.readRenderTargetPixels(p.weather.target,0,0,width,height,layer);
          for(let i=3;i<layer.length;i+=4){
            opacity+=layer[i];
            cloudHash=Math.imul(cloudHash^layer[i],16777619);
          }
          opacity/=255*width*height;
          for(let i=0;i<4*w*h/3;i+=4)waterHash=Math.imul(waterHash^pixels[i+1],16777619);
        }
        const eye=p.camera.position;
        const dir=p.camera.getWorldDirection(new T.Vector3()).toArray();
        return {pink,wood:p.ground.woodlandStats,scans:p.ground.scanStats,
          rain:p.precipitation.mesh.visible,snow:p.precipitation.mesh.material.uniforms.snow.value,
          hash,waterHash,cloudHash,opacity,weather:p.weatherStats,glError:gl.getError(),bright:sum*10/(w*h),ink:ink*10/(w*h),spread:bins.size,
          eye:eye.toArray(),altitude:f.altitude,dir,footprint:p.ground.root.visible,
          stars:p.stars.visible,clouds:p.clouds.visible,sky:p.globe.visible,
          clear:r.autoClear,phase:p.globe.material.uniforms.eyeNorm.value,
          tile:p.maps.shore.map.version,direct:p.key.intensity,
          ms:performance.now()-before,tileMs,submitMs};
      };
      const sample=(lat,lon)=>{
        const {map,center}=p.maps.shore;
        const {width:w,height:h}=map.image,ctx=map.image.getContext('2d');
        const x=Math.floor(w*(.5+(lon-center.x)/16)),y=Math.floor(h*(.5-(lat-center.y)/16));
        const basin=inlandWater(lat,lon);
        return {level:basin?.level,rgba:[...ctx.getImageData(x,y,1,1).data]};
      };
      Object.assign(window,{r,p,draw,sample,selectScans,START_JD});
    `},bundle:true,jsx:'automatic',write:false,platform:'browser',format:'iife',
  });
  const indirect=process.env.SPEE_TEST_WEBGPU==='1';
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader',
    ...(indirect?['--enable-unsafe-webgpu','--use-vulkan=swiftshader']:[])]});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:640,height:720}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',message=>{
    if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Error creating WebGL context|Shader Error/i.test(message.text())){
      errors.push(message.text());
      if(process.env.SPEE_QA_CAPTURE)console.warn(message.text().slice(0,1700));
    }
  });
  await page.route('https://spee.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.startsWith('/game/spee/earth/')){
      return route.fulfill({path:fileURLToPath(new URL('public'+path,root))});
    }
    return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"></body>'});
  });
  await page.goto('https://spee.test/');
  await page.addScriptTag({content:outputFiles[0].text});
  assert.deepEqual(errors,[]);
  await page.waitForFunction(()=>p.maps.day.image&&p.maps.night.image&&p.stars.geometry.attributes.mag);
  const frame=async (name,options={})=>{
    const data=await page.evaluate(opts=>draw(opts),options);
    if(process.env.SPEE_QA_CAPTURE) {
      console.log(name,'coast',data.tileMs.toFixed(1),'submit',data.submitMs.toFixed(1),'readback',data.ms.toFixed(1));
      await page.locator('canvas').screenshot({path:process.env.SPEE_QA_CAPTURE+'/planet-view-'+name+'.png'});
    }
    assert.deepEqual(errors,[]);
    assert.equal(data.glError,0,name);
    assert.ok(data.sky&&data.clear&&data.phase>0&&data.spread>30,name+' '+JSON.stringify(data));
    return data;
  };
  const above=await frame('globe');
  assert.ok(above.stars&&!above.footprint&&above.ink>.025);
  const jd=await page.evaluate(()=>START_JD);
  const shadow=await frame('eclipse',{lat:0,lon:166});
  assert.equal(shadow.direct,0,'Earth screens the Sun at midnight, even at 20,000 km');
  assert.ok(above.direct>2);
  const edge=await frame('limb',{lat:0,lon:24,heading:1.04,pitch:-.24,agl:408000});
  assert.notEqual(edge.hash,above.hash);
  await frame('departure',{lat:43.7,lon:7.4,agl:140000,pitch:-.64});
  const night=await frame('night',{lat:33,lon:137,agl:4300000});
  const day=await frame('day',{lat:33,lon:137,agl:4300000,jd:2451545.49});
  assert.ok(night.stars&&night.bright<day.bright);
  if(indirect){
    const sky={lat:33,lon:137,agl:4300000,pitch:.16,third:false,time:15};
    await page.waitForFunction(()=>p.visibilityStats.stars.stars>0);
    const cold=await frame('star-cold',sky);
    await frame('star-submit',sky);
    await page.waitForFunction(()=>p.visibilityStats.stars.draws>0&&!p.visibilityStats.stars.inFlight);
    const cached=await frame('star-indirect',sky);
    const status=await page.evaluate(()=>p.visibilityStats.stars);
    console.log('Indirect',status);
    assert.ok(status.active&&status.reused&&status.bytes>0&&status.stars>8000&&!status.failures);
    assert.ok(Math.abs(cold.bright-cached.bright)<1,'same catalogue exposure');
    await frame('star-turn',{...sky,heading:Math.PI});
    assert.ok(await page.evaluate(()=>!p.visibilityStats.stars.active&&p.stars.material.visible));
  }
  const stratosphere=await frame('coast',{lat:43.7,lon:7.4,agl:37000,heading:1.3,pitch:-.32});
  assert.ok(stratosphere.clouds&&stratosphere.footprint);
  const fjords={lat:67.2,lon:14.3,heading:.85,pitch:-1.12,agl:145000,jd:jd+94};
  const norway=await frame('fjords',fjords);
  const reuse=await frame('fjords-nearby',{...fjords,lat:67.3,lon:14.42,agl:136000});
  assert.equal(reuse.tile,norway.tile);
  await frame('archipelago',{lat:58.3,lon:-135.7,pitch:-1.24,agl:159000,jd:jd+94.33});
  await frame('equator',{lat:0,lon:0,pitch:-.31,agl:123000});
  assert.deepEqual((await page.evaluate(()=>sample(0,0))).rgba,[0,0,0,255]);
  const sea=await frame('ocean',{lat:7,lon:-26,pitch:0,agl:22});
  assert.ok(!sea.clouds&&sea.footprint&&!sea.stars);
  const bank=await frame('atlantic',{lat:44.8,lon:-1.23901,heading:4.19,pitch:-.27,agl:0,onFoot:true,third:false});
  assert.ok(bank.altitude>0&&bank.altitude<1&&bank.footprint,'standing just above the Atlantic strand');
  const surface={lat:7,lon:-26,pitch:.10,agl:12,onFoot:true,third:false,measureWeather:true};
  const calm=await frame('surface',surface);
  const swell=await frame('swell',surface);
  assert.notEqual(calm.waterHash,swell.waterHash,'wind waves move in local simulation seconds');
  assert.equal(calm.cloudHash,swell.cloudHash,'same geographic pose and Julian date give a stable cloud layer');
  assert.ok(swell.weather.reused>calm.weather.reused,'stationary camera reuses the integrated cloud layer');
  assert.equal(calm.weather.immersion,0);
  assert.ok(calm.opacity>.005&&calm.opacity<.65,'the sky contains clouds and clear regions');
  const inside={...surface,lon:-25.69,agl:3458,third:true,onFoot:false};
  await page.evaluate(()=>p.quality('eco'));
  const low=await frame('weather-eco',inside);
  await page.evaluate(()=>p.quality('high'));
  const high=await frame('weather-high',inside);
  const wind=await frame('weather-wind',{...inside,jd:jd+.002});
  await page.evaluate(()=>p.quality('auto'));
  assert.ok(low.weather.width<calm.weather.width&&calm.weather.width<high.weather.width);
  assert.equal(low.weather.steps,8);
  assert.equal(high.weather.steps,24);
  if(process.env.SPEE_QA_CAPTURE){
    for(const f of [calm,low,high,wind])console.log('weather',f.weather,'opacity',f.opacity);
  }
  assert.ok(high.weather.immersion>.15&&high.opacity>calm.opacity);
  assert.notEqual(wind.cloudHash,high.cloudHash,'the wind carries the 3D cloud field');
  const sunset=await frame('sunset',{lat:0,lon:74,heading:4.71,pitch:0,agl:840});
  assert.notEqual(sea.hash,sunset.hash);
  const basin={lat:-15.75,lon:-69.45,jd:jd+.15};
  await frame('titicaca-wide',{...basin,lon:-70.68,agl:214000});
  const lake=await frame('titicaca-orbit',{...basin,agl:144000});
  const [water,land]=await page.evaluate(()=>[sample(-15.75,-69.45),sample(-15.75,-71)]);
  assert.equal(water.level,3812);
  assert.equal(water.rgba[0],0);
  assert.equal(water.rgba[2],255);
  // Channel G stores an unsigned 32 m bin with a -512 m origin. The
  // signed range covers both high lakes and continental depressions.
  const storedLevel=p=>p.rgba[1]*32-512;
  assert.ok(Math.abs(storedLevel(water)-water.level)<=16);
  assert.deepEqual(land.rgba,[255,255,255,255]);
  const approach=await frame('titicaca-approach',{...basin,agl:75000,pitch:-1.04});
  const lower=await frame('titicaca-low',{...basin,agl:1900,pitch:-.19});
  assert.ok(!lake.footprint&&approach.footprint&&lower.footprint);
  assert.equal(lake.tile,approach.tile);
  assert.equal(lake.tile,lower.tile,'same GPU mask at the same coordinates');
  assert.equal(lower.altitude-1900,water.level,'the simulation keeps the complete lake level');
  // The view jumps here from 1,900 m: one image lets the bounced light settle before the two that are compared.
  const [,before,after]=await page.evaluate(options=>[109_990,109_990,110_010].map(agl=>draw({...options,agl})),basin);
  assert.ok(before.footprint&&!after.footprint);
  assert.equal(before.tile,after.tile);
  assert.ok(Math.abs(before.bright-after.bright)<2,'fading the local ground must not cause a flash');
  const deadSea=await frame('dead-sea',{lat:31.5,lon:35.5,agl:195,pitch:-.42});
  const depression=await page.evaluate(()=>sample(31.5,35.5));
  assert.equal(depression.level,-422);
  assert.equal(depression.rgba[0],0);
  assert.equal(depression.rgba[2],255);
  assert.ok(Math.abs(storedLevel(depression)-depression.level)<=16);
  assert.equal(deadSea.altitude-195,depression.level);
  await frame('leman-approach',{lat:46.10,lon:6.45,agl:65000,pitch:-1.36});
  const leman=await frame('leman-low',{lat:46.45,lon:6.53,heading:1.28,agl:625,pitch:-.11});
  const lakeLevel=await page.evaluate(()=>sample(46.45,6.53));
  assert.equal(lakeLevel.rgba[2],255);
  assert.equal(lakeLevel.level,372);
  assert.equal(leman.altitude-625,lakeLevel.level);
  const ground={lat:46.5,lon:8.1,pitch:-.04,agl:0,onFoot:true,third:false,heading:.3};
  const walker=await frame('walking',ground);
  assert.equal(walker.eye[1],walker.altitude+1.86);
  assert.ok(Math.abs(walker.dir[1]-Math.sin(ground.pitch))<1e-8);
  assert.ok(Math.abs(Math.atan2(walker.dir[0],-walker.dir[2])-ground.heading)<1e-8);
  const thermal=await frame('thermal',{...ground,thermal:true,third:true});
  assert.notEqual(thermal.hash,walker.hash);
  const cockpit=await frame('cockpit',{lat:28,lon:13,pitch:-.17,agl:780,third:false});
  assert.equal(cockpit.eye[1],cockpit.altitude+2.42); // œil classique, y = 3.60/2 + .62
  assert.notEqual(cockpit.hash,sea.hash);
  const jungle={lat:-3.27,lon:-60.26,jd:2461120.4166666665,heading:0,pitch:-.06,agl:2,onFoot:true,third:false};
  const rain=await frame('rain',jungle);
  assert.ok(rain.rain&&rain.snow===0&&rain.weather.precipitation>.9);
  const marker=triangle();
  const view=new DataView(marker);
  for(const [i,v] of [[-2,6,1],[2,6,1],[0,6,7]].entries()){
    const at=marker.byteLength-58+i*15;
    for(let j=0;j<3;j++)view.setFloat32(at+4*j,v[j],true);
    view.setUint8(at+12,255);view.setUint8(at+13,0);view.setUint8(at+14,255);
  }
  await page.evaluate(({bytes,altitude,options})=>{
    selectScans([new File([new Uint8Array(bytes)],'-3.27_-60.26_'+altitude+'_2.ply')]);
    draw(options);
  },{bytes:Array.from(new Uint8Array(marker)),altitude:rain.altitude-jungle.agl,options:jungle});
  await page.waitForFunction(()=>!p.ground.scanStats.loading);
  const survey=await frame('survey',jungle);
  assert.ok(survey.wood.trees>0&&survey.scans.drawn===1);
  assert.ok(survey.pink>rain.pink+100,'the imported ENU triangle lands six metres north of the camera');
  await page.evaluate(()=>selectScans(null));
  const snow=await frame('snow',{...ground,jd:2461126.875});
  assert.ok(snow.rain&&snow.snow===1&&snow.scans.resident===0);
  // Exercise the real render order, including the cloud pass and its viewport.
  const snapshot=await page.evaluate(async opts=>{
    const gpu=p.visibilityStats.gpu,gl=r.getContext();
    const glErrors=[];
    for(let i=0;i<5;i++){
      glErrors.push(draw(opts).glError);
      await new Promise(requestAnimationFrame);
    }
    const supported=gl.getContextAttributes()?.stencil&&
      gl.getParameter(gl.DEPTH_BITS)===24&&gl.getParameter(gl.STENCIL_BITS)===8;
    return {glErrors,supported,depth:gpu.depth,tested:gpu.tested,frustum:gpu.frustum};
  },ground);
  assert.deepEqual(snapshot.glErrors,[0,0,0,0,0]);
  assert.ok(snapshot.tested>snapshot.frustum);
  if(snapshot.supported){
    assert.ok(snapshot.depth.passes>0,JSON.stringify(snapshot));
    await page.waitForFunction(()=>p.visibilityStats.gpu.depth.solutions>0,null,{timeout:5000});
    const depth=await page.evaluate(()=>p.visibilityStats.gpu.depth);
    if(process.env.SPEE_QA_CAPTURE)console.log('Hi-Z',depth);
    assert.ok(depth.boxes>=32&&depth.bytes>0&&depth.failures===0);
    const rebased=await page.evaluate(opts=>{
      draw({...opts,lat:opts.lat+.001});
      return p.visibilityStats.gpu;
    },ground);
    assert.equal(rebased.occluded,0);
    assert.equal(rebased.depth.boxes,0);
    assert.equal(rebased.pending,0);
  }
  await page.evaluate(()=>r.setSize(330,554));
  await frame('polar',{lat:90,lon:-180,agl:75000,pitch:-1.1});
  await frame('south-pole',{lat:-90,lon:0,agl:150000,pitch:-.64});
  await frame('seam',{lat:-23,lon:179.999,agl:130000,pitch:-.1,heading:1.57});
  const cleanup=await page.evaluate(()=>{
    const before=r.info.memory.textures;
    const owned=[p.maps.day,p.maps.night,p.maps.relief,p.maps.noise,p.maps.shore.map];
    let disposed=0;
    for(const map of owned)map.addEventListener('dispose',()=>disposed++);
    p.dispose();p.dispose();
    const after=r.info.memory.textures;
    r.dispose();
    return {before,after,disposed};
  });
  if(process.env.SPEE_QA_CAPTURE)console.log(cleanup);
  assert.equal(cleanup.disposed,5);
  assert.ok(cleanup.after<=cleanup.before-cleanup.disposed);
  assert.deepEqual(errors,[]);
});
