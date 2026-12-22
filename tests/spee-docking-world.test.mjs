import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'esbuild';

test('WebGL follows the same skiff into the carrier with a free orbital horizon, then releases the berth',
  {skip:!process.env.SPEE_QA_CHROMIUM_PATH&&'Set SPEE_QA_CHROMIUM_PATH for a browser render.'},async t=>{
    const {chromium}=await import('playwright-core');
    const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
      args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:720,height:405},offline:true,serviceWorkers:'block'});
    const output=process.env.SPEE_QA_CAPTURE;
    if(output)await mkdir(output,{recursive:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('https://spee.test/**',route=>{
      const path=new URL(route.request().url()).pathname;
      if(path.startsWith('/game/spee/')){
        const file=fileURLToPath(new URL('../public'+path,import.meta.url));
        return existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404, body:''});
      }
      return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas>'});
    });
    await page.goto('https://spee.test/');
    const bundle=await build({stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
      import { World } from './app/game/spee/World';
      import { createSpeeState, pilotSpace, act, step, neutral, isSpeeState } from './app/game/spee/simulation';
      const s=createSpeeState(),still=neutral();
      pilotSpace(s,'free',{lat:46.4,lon:6.5});
      s.space.carrier.heading=.4;
      s.space.carrier.altitude=525000;
      function until(phase){
        for(let i=0;i<10000&&s.phase!==phase;i++)step(s,still);
        if(s.phase!==phase||!isSpeeState(s))throw Error('Missing phase '+phase);
      }
      for(let i=0;i<240;i++)step(s,{...still,forward:1});
      act(s,'interact');act(s,'interact');until('space');
      act(s,'recall');until('docking');
      const w=new World(document.querySelector('canvas'),s,()=>{});
      const gl=w.renderer.getContext();
      let ship,tick=0;
      export function draw(t){
        for(;tick<Math.round(t*60);tick++)step(s,still);
        if(!isSpeeState(s))throw Error('Invalid state at '+t);
        w.render(s,false,1/60,false);
        if(gl.getError()||gl.isContextLost())throw Error('WebGL at '+t);
        ship??=w.ship;
        const room=w.room.root,orbit=w.orbit;
        if(!room.getObjectByName('clan-ship-carrier')?.visible||!room.getObjectByName('clan-ship-berth')?.visible)
          throw Error('Missing carrier or interior');
        if(w.ship!==ship||ship.position.distanceTo(s.ship)>.001)throw Error('Discontinuous skiff');
        if(orbit.lat!==46.4||orbit.lon!==6.5||orbit.distance!==525000)throw Error('Wrong carrier horizon');
        return {phase:s.phase,gear:ship.getObjectByName('landing-gear').visible,
          ramp:ship.getObjectByName('boarding-ramp').visible,...w.stats};
      }
      export function release(){w.dispose();return gl.isContextLost();}
    `},bundle:true,write:false,format:'iife',globalName:'dock',platform:'browser'});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    for(const seconds of [0,5,9,10.72,13.5,15.2,17.4,19.8,20]){
      const frame=await page.evaluate(t=>window.dock.draw(t),seconds);
      assert.equal(frame.phase,seconds<20?'docking':'hangar');
      assert.equal(frame.gear,seconds>12.25);
      assert.equal(frame.ramp,seconds>19.12);
      assert.ok(frame.calls>0&&frame.triangles>1000);
      if(output)await page.screenshot({path:join(output,'dock-'+seconds+'.png')});
    }
    assert.ok(await page.evaluate(()=>window.dock.release()));
    assert.deepEqual(errors,[]);
  });
