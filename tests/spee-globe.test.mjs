import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = new URL('../',import.meta.url);
const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()]
  .find(path=>path&&existsSync(path));

test('SPEE · Earth atlas labels, WGS84 picking, local maps, sky and 20 km handoff',
  { skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.' }, async t=>{
    const { outputFiles }=await build({
      stdin:{resolveDir:fileURLToPath(root),contents:`
        import * as T from 'three';
        import {Orbit} from './app/game/spee/Orbit';
        import {MONACO,VERDANT,geoToECEF} from './app/game/spee/geo';
        import {START_JD} from './app/game/spee/physics';
        const r=new T.WebGLRenderer({preserveDrawingBuffer:true});
        r.domElement.style.touchAction='pan-y';
        document.body.appendChild(r.domElement);
        const o=new Orbit(r,MONACO,p=>{window.hit=p;});
        let camera;
        const render=r.render.bind(r);
        r.render=(scene,cam)=>{camera=cam;render(scene,cam);};
        const draw=(dt=.016,h,site=MONACO,jd=START_JD)=>{
          r.setSize(innerWidth,innerHeight);
          o.render(dt,h,site,jd);
        };
        const project=(lat,lon)=>{
          const p=new T.Vector3().copy(geoToECEF({lat,lon,altitude:0})).project(camera);
          return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
        };
        Object.assign(window,{r,o,draw,project,MONACO,VERDANT,jd:START_JD});
      `},
      platform:'browser',format:'iife',bundle:true,write:false,
    });
    const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:1024,height:540},hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
      if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Error creating WebGL context/i.test(message.text())) errors.push(message.text());
    });
    await page.route('https://spee.test/**',route=>{
      const path=new URL(route.request().url()).pathname;
      if(/^\/game\/spee\/(earth|solar)\//.test(path)){
        return route.fulfill({path:fileURLToPath(new URL('public'+path,root))});
      }
      return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"></body>'});
    });
    await page.goto('https://spee.test/');
    await page.addScriptTag({content:outputFiles[0].text});
    await page.waitForFunction(()=>o.ready&&o.stars.visible&&o.mappedMoon);
    const center=await page.evaluate(()=>{draw();return project(MONACO.lat,MONACO.lon);});
    assert.ok(Math.abs(center[0]-652)<1e-6&&Math.abs(center[1]-270)<1e-6);
    await page.mouse.click(...center);
    assert.equal(await page.evaluate(()=>hit.id),'monaco');
    const caption=await page.evaluate(()=>{
      const b=o.labels.visible.find(b=>b.site&&b.site!==MONACO);
      return [(b.left+b.right)/2,(b.top+b.bottom)/2,b.site.id];
    });
    await page.mouse.click(caption[0],caption[1]);
    assert.equal(await page.evaluate(()=>hit.id),caption[2]);
    const coord=await page.evaluate(()=>project(16,-3));
    await page.mouse.click(...coord);
    const point=await page.evaluate(()=>hit);
    assert.ok(Math.abs(point.lat-16)<.3&&Math.abs(point.lon+3)<.3);
    await page.setViewportSize({width:390,height:548});
    await page.evaluate(()=>{o.focus(MONACO);draw(0);});
    await page.touchscreen.tap(195,274);
    assert.equal(await page.evaluate(()=>hit.id),'monaco');
    await page.setViewportSize({width:256,height:160});
    const result=await page.evaluate(()=>{
      const image=()=>r.domElement.toDataURL();
      draw(0);
      const day=image();
      draw(0,undefined,MONACO,jd+.5);
      const night=image();
      o.focus(MONACO);
      o.zoom(.00001);
      for(let i=0;i<20;i++) o.render(.1,undefined,MONACO,jd);
      const zoom=o.altitude;
      const u=o.ground.uniforms;
      const local=u.urban.value&&u.regional.value&&u.localCoast.value;
      const town=u.cityMap.value;
      o.render(.1,undefined,MONACO,jd);
      const cached=town===u.cityMap.value;
      draw(.1,20000);
      const before=image();
      r.setClearColor(0xa902d2);
      r.clear();
      o.renderClouds(20000,jd,MONACO);
      const same=before===image();
      r.clear();
      const clear=image();
      o.renderClouds(4000,jd,MONACO);
      o.dispose();
      return {dayNight:day!==night,zoom,cached,local,same,clear:clear===image(),auto:r.autoClear,
        style:r.domElement.style.touchAction,memory:r.info.memory};
    });
    assert.ok(result.dayNight&&result.cached&&result.local&&result.same&&result.clear&&result.auto);
    assert.ok(Math.abs(result.zoom-5000)<1);
    assert.equal(result.style,'pan-y');
    assert.deepEqual(result.memory,{geometries:0,textures:0});
    assert.deepEqual(errors,[]);
  });
