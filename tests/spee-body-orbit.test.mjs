import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = new URL('../',import.meta.url);

test('SPEE · planetocentric projection and inverse ray agree at seams and poles', async () => {
  const { outputFiles } = await build({
    stdin:{ resolveDir:fileURLToPath(root), contents:`
      export {Ray,Vector3} from 'three';
      export {bodyNormal,surfacePoint} from './app/game/spee/BodyOrbit';
    ` },
    platform:'node',bundle:true,format:'esm',write:false,
  });
  const api=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
  for(const lat of [-90,-85,-37,0,18,89,90]) for(const lon of [-180,-179.999,-37,0,65,179.999]){
    const target=api.bodyNormal({lat,lon});
    const origin=new api.Vector3(0,0,0).copy(target).multiplyScalar(3.35);
    const ray=new api.Ray(origin,target.clone().negate());
    const point=api.surfacePoint(ray);
    assert.ok(Math.abs(lat-point.lat)<1e-8);
    assert.ok(Math.abs((Math.abs(lat)===90?0:lon)-point.lon)<1e-8);
    assert.equal(point.altitude,0);
    assert.equal(api.surfacePoint(new api.Ray(origin,target)),null);
  }
});

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()]
  .find(path=>path&&existsSync(path));

test('SPEE · off-Earth atlases, precise pointer/touch positions and terrain handoff',
  { skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.' }, async t=>{
    const { outputFiles }=await build({
      stdin:{resolveDir:fileURLToPath(root),contents:`
        import * as T from 'three';
        import {BodyOrbit,bodyNormal} from './app/game/spee/BodyOrbit';
        import {SOLID_IDS,WORLD_SITES,profile} from './app/game/spee/worlds';
        import {BODY} from './app/game/spee/solar';
        import {approachHeight} from './app/game/spee/simulation';
        const jd=2461120+1/24;
        const r=new T.WebGLRenderer({preserveDrawingBuffer:true});
        r.domElement.style.touchAction='none';
        document.body.appendChild(r.domElement);
        const o=new BodyOrbit(r,p=>{window.hit=p;});
        let camera;
        const render=r.render.bind(r);
        r.render=(scene,cam)=>{camera=cam;render(scene,cam);};
        const focus=id=>{
          r.setSize(innerWidth,innerHeight);
          window.site=WORLD_SITES.find(s=>s.bodyId===id);
          o.focus(window.site);
          o.render(.016,undefined,window.site,jd);
        };
        const project=(lat,lon)=>{
          const p=bodyNormal({lat,lon}).project(camera);
          return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
        };
        const survey=()=>SOLID_IDS.map(id=>{
          focus(id);
          const orbit=o.altitude;
          const h=approachHeight(id);
          o.render(.1,h,window.site,jd);
          const before=r.domElement.toDataURL();
          r.setClearColor(0xa902d2);
          r.clear();
          o.renderTransition(h,window.site,jd);
          const same=before===r.domElement.toDataURL();
          r.clear();
          const clear=r.domElement.toDataURL();
          o.renderTransition(h*.3,window.site,jd);
          return [id,orbit/BODY[id].radius,same,clear===r.domElement.toDataURL(),r.autoClear,
            h<=profile(id).interfaceHeight];
        });
        Object.assign(window,{r,o,jd,selectBody:focus,project,survey});
      `},
      platform:'browser',format:'iife',bundle:true,write:false,
    });
    const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
      if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Error creating WebGL context/i.test(message.text())) errors.push(message.text());
    });
    await page.route('https://spee.test/**',route=>{
      const path=new URL(route.request().url()).pathname;
      if(/^\/game\/spee\/(earth|solar)\//.test(path)) {
        const file=fileURLToPath(new URL('public'+path,root));
        return existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404, body:''});
      }
      return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"></body>'});
    });
    await page.goto('https://spee.test/');
    await page.addScriptTag({content:outputFiles[0].text});
    await page.evaluate(()=>selectBody('moon'));
    const [x,y]=await page.evaluate(()=>project(site.lat,site.lon));
    await page.mouse.click(x,y);
    assert.equal(await page.evaluate(()=>hit.id),'moon-tranquility');
    const target=await page.evaluate(()=>project(16,44));
    await page.mouse.click(...target);
    const probe=await page.evaluate(()=>hit);
    assert.ok(Math.abs(probe.lat-16)<.2&&Math.abs(probe.lon-44)<.2);
    await page.setViewportSize({width:390,height:549});
    await page.evaluate(()=>selectBody('mars'));
    const center=await page.evaluate(()=>project(site.lat,site.lon));
    await page.touchscreen.tap(...center);
    assert.equal(await page.evaluate(()=>hit.id),'mars-jezero');
    const h=await page.evaluate(()=>o.altitude);
    await page.mouse.move(...center);
    await page.mouse.wheel(0,-250);
    await page.waitForFunction(h=>{o.render(.1,undefined,site,jd);return o.altitude<h;},h,{timeout:5000});
    await page.setViewportSize({width:256,height:160});
    const results=await page.evaluate(()=>survey());
    assert.equal(results.length,29);
    for(const [id,ratio,same,cleared,restored,valid] of results){
      assert.ok(Math.abs(ratio-2.35)<1e-10,id);
      assert.ok(same&&cleared&&restored&&valid,id);
    }
    assert.deepEqual(await page.evaluate(()=>{o.dispose();return r.info.memory;}),{geometries:0,textures:0});
    assert.deepEqual(errors,[]);
  });
