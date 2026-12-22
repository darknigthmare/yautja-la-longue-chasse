import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root=new URL('../',import.meta.url);
const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()]
  .find(path=>path&&existsSync(path));

test('SPEE · Riviera coverage, three independent orbital missions and metric walking chart',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const {outputFiles}=await build({
    stdin:{resolveDir:fileURLToPath(root),contents:`
      import * as T from 'three';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {createElement} from 'react';
      import {RIVIERA} from './app/game/spee/places';
      import {MONACO} from './app/game/spee/geo';
      import {Orbit} from './app/game/spee/Orbit';
      import {StreetMap} from './app/game/spee/StreetMap';
      import {rivieraFrame} from './app/game/spee/RivieraAtlas';
      import {createTerrain} from './app/game/spee/terrainModel';
      import {walkingRoute} from './app/game/spee/rivieraWalk';
      const r=new T.WebGLRenderer({preserveDrawingBuffer:true});
      r.setSize(innerWidth,innerHeight);
      document.body.appendChild(r.domElement);
      const orbit=new Orbit(r,MONACO,p=>window.hit=p.id);
      const draw=()=>{
        r.setSize(innerWidth,innerHeight);
        orbit.focus(RIVIERA);
        for(let i=0;i<14;i++) orbit.render(.1,undefined,RIVIERA);
        return orbit.labels.visible.filter(l=>l.site).map(l=>[(l.left+l.right)/2,(l.top+l.bottom)/2,l.site.id]);
      };
      const box=document.getElementById('maps');
      const chart=createRoot(box);
      const districts=createTerrain(RIVIERA).districts;
      const render=(mode,width,height)=>{
        box.style.cssText='width:'+width+'px;height:'+height+'px;';
        const input={site:RIVIERA,districts,target:1,onTarget:i=>window.target=i};
        if(mode==='walk'||mode==='direct'){
          input.player={x:0,z:13};
          input.ship={x:0,z:0};
          input.goal=districts[1].pad;
          if(mode==='walk') input.route=walkingRoute(0,1).slice(1);
        } else if(mode==='flight'||mode==='approach'){
          input.player=input.ship=districts[0].pad;
          input.target=2;
          input.goal=mode==='flight'?districts[2].pad:{x:52,z:53};
          input.shipYaw=input.yaw=Math.PI/4;
        } else if(mode==='verified') input.verified=3;
        flushSync(()=>chart.render(createElement(StreetMap,input)));
        const canvas=box.querySelector('canvas');
        const ctx=canvas.getContext('2d');
        const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
        return {image:canvas.toDataURL(),hull:pixel(width/2,(height-14)/2-13*(height-14)/88),
          player:pixel(width/2,(height-14)/2)};
      };
      Object.assign(window,{r,orbit,draw,chart,render,extent:rivieraFrame});
    `},bundle:true,jsx:'automatic',write:false,platform:'browser',format:'iife',
  });
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:548},hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',message=>{
    if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Error creating WebGL context/i.test(message.text())) errors.push(message.text());
  });
  await page.route('https://spee.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(/^\/game\/spee\/(earth|solar)\//.test(path)){
      const file=fileURLToPath(new URL('public'+path,root));
      return existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404, body:''});
    }
    return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><div id="maps"></div></body>'});
  });
  await page.goto('https://spee.test/');
  await page.addScriptTag({content:outputFiles[0].text});
  await page.waitForFunction(()=>orbit.ready);
  const names=['monaco','cap-d-ail','roquebrune'];
  const captions=await page.evaluate(()=>draw());
  assert.deepEqual(captions.map(c=>c[2]),names);
  for(const [x,y,id] of captions) {
    await page.touchscreen.tap(x,y);
    assert.equal(await page.evaluate(()=>window.hit),id);
  }
  const [width,height,altitude]=await page.evaluate(()=>[extent.width,extent.height,orbit.altitude]);
  assert.ok(width>6300&&width<6500&&height>5200&&height<5400);
  assert.ok(altitude>10000&&altitude<16000);
  const card=async(mode,w=230,h=170)=>{
    const data=await page.evaluate(([mode,w,h])=>render(mode,w,h),[mode,w,h]);
    if(process.env.SPEE_QA_CAPTURE){
      await page.locator('#maps').screenshot({path:process.env.SPEE_QA_CAPTURE+'/riviera-'+mode+'.png'});
    }
    return data;
  };
  const full=await card('overview');
  // Use the canonical chart projection to hit the three pad centres.
  const stops=await page.evaluate(()=>extent.stops);
  const scale=Math.min(212/width,138/height);
  for(const [i,[x,y]] of stops.entries()) {
    await page.mouse.click(115+(x-.5)*scale*width,78+(y-.5)*scale*height);
    assert.equal(await page.evaluate(()=>window.target),i);
  }
  await page.locator('#maps canvas').focus();
  await page.keyboard.press('2');
  assert.equal(await page.evaluate(()=>window.target),1);
  assert.notEqual(full.image,(await card('verified')).image);
  const walk=await card('walk');
  assert.deepEqual(walk.hull,[115,223,255,255]);
  assert.deepEqual(walk.player,[146,255,224,255]);
  assert.notEqual(walk.image,(await card('direct')).image);
  await card('compact',125,95);
  await card('flight',190,155);
  await page.touchscreen.tap(95+(stops[2][0]-.5)*width*123/height,70.5+(stops[2][1]-.5)*123);
  assert.equal(await page.evaluate(()=>window.target),2);
  await card('approach',190,155);
  await page.touchscreen.tap(14,14);
  assert.equal(await page.evaluate(()=>window.target),0);
  await page.evaluate(()=>{chart.unmount();orbit.dispose();r.dispose();});
  assert.deepEqual(errors,[]);
});
