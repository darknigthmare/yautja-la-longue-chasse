import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root=new URL('../',import.meta.url);
const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()]
  .find(path=>path&&existsSync(path));

test('SPEE · viaduct camera, WGS84 mission anchor, stacked levels and evacuation chart',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const {outputFiles}=await build({
    stdin:{resolveDir:fileURLToPath(root),contents:`
      import * as T from 'three';
      import {createRoot} from 'react-dom/client';
      import {flushSync} from 'react-dom';
      import {createElement} from 'react';
      import {VIADUCT} from './app/game/spee/places';
      import {MONACO,ecefToGeo,geoToENU} from './app/game/spee/geo';
      import {Orbit} from './app/game/spee/Orbit';
      import {StreetMap} from './app/game/spee/StreetMap';
      import {BRIDGE_CROSSING} from './app/game/spee/bridge';
      import {createTerrain} from './app/game/spee/terrainModel';
      const r=new T.WebGLRenderer({preserveDrawingBuffer:true});
      r.setSize(innerWidth,innerHeight);
      document.body.appendChild(r.domElement);
      const orbit=new Orbit(r,VIADUCT,p=>window.hits.push(p));
      const draw=()=>{
        orbit.render(0,undefined,VIADUCT);
        const camera=ecefToGeo(orbit.camera.position);
        const {east,north}=geoToENU({...camera,altitude:0},MONACO);
        return {
          offset:Math.hypot(east-BRIDGE_CROSSING.x,-north-BRIDGE_CROSSING.z),
          height:orbit.altitude,
          pins:orbit.bridgeTaps.map(p=>[p.x,p.y]),
          captions:orbit.labels.visible.filter(l=>l.site).map(l=>[(l.left+l.right)/2,(l.top+l.bottom)/2]),
        };
      };
      const box=document.getElementById('maps');
      const chart=createRoot(box);
      const bridge=createTerrain(VIADUCT).bridge;
      const render=(mode,width,height)=>{
        box.style.cssText='width:'+width+'px;height:'+height+'px;';
        const input={site:VIADUCT,bridge,ship:bridge.pad};
        if(mode==='flying'){
          input.player=input.ship;
          input.objective='ramp';
          input.goal=bridge.pad;
        } else if(mode==='ramp'||mode==='plain'){
          input.player=bridge.ramp;
          input.goal=bridge.deck;
          if(mode==='ramp') input.route=bridge.route('ramp','deck').slice(1);
        } else if(mode==='upper'||mode==='lower'||mode==='exit'){
          input.player=mode==='upper'?bridge.deck:bridge.beacon;
          if(mode==='exit'){
            input.verified=3;
            input.goal=bridge.exit;
            input.route=bridge.route('beacon','exit').slice(1);
          }
        } else if(mode==='walk'){
          input.player=bridge.deck;
          input.verified=1;
          input.goal=bridge.beacon;
          input.route=bridge.route('deck','beacon').slice(1);
        } else input.overview=true;
        flushSync(()=>chart.render(createElement(StreetMap,input)));
        const canvas=box.querySelector('canvas');
        const ctx=canvas.getContext('2d');
        return {image:canvas.toDataURL(),label:canvas.ariaLabel,
          player:Array.from(ctx.getImageData(width/2,(height-14)/2,1,1).data)};
      };
      Object.assign(window,{r,orbit,draw,chart,render,hits:[],bridge,MONACO,VIADUCT});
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
  const frame=await page.evaluate(()=>draw());
  assert.ok(frame.offset<.001);
  assert.ok(frame.height>300&&frame.height<1000);
  assert.equal(frame.pins.length,3);
  assert.equal(frame.captions.length,3);
  for(const [x,y] of [...frame.pins,...frame.captions]) await page.touchscreen.tap(x,y);
  const hits=await page.evaluate(()=>window.hits);
  assert.equal(hits.length,6);
  for(const p of hits) {
    assert.equal(p.id,'viaduc');
    assert.equal(p.lon,7.422074);
    assert.equal(p.lat,43.735143);
  }
  const zooms=await page.evaluate(()=>{
    orbit.render(0,20_000,VIADUCT);
    draw();
    const restored=orbit.zoomTarget;
    orbit.zoom(.001);
    const closest=orbit.zoomTarget;
    orbit.focus(MONACO);
    orbit.zoom(.001);
    return [restored,closest,orbit.zoomTarget];
  });
  // The regional bridge and the rest of the planet now share the same limit.
  assert.deepEqual(zooms,[frame.height,150,150]);
  const card=async(mode,w=230,h=170)=>{
    const data=await page.evaluate(([mode,w,h])=>render(mode,w,h),[mode,w,h]);
    if(process.env.SPEE_QA_CAPTURE){
      await page.locator('#maps').screenshot({path:process.env.SPEE_QA_CAPTURE+'/bridge-'+mode+'.png'});
    }
    return data;
  };
  assert.match((await card('overview')).label,/deux niveaux/);
  const upper=await card('upper');
  const lower=await card('lower');
  assert.match(upper.label,/, sur le tablier, 1/);
  assert.match(lower.label,/, au sol, 1/);
  assert.match((await card('flying')).label,/, en vol, 1.*objectif Pose/);
  assert.notEqual(upper.image,lower.image);
  assert.deepEqual(upper.player,[132,255,207,255]);
  assert.deepEqual(lower.player,upper.player);
  assert.notEqual((await card('ramp')).image,(await card('plain')).image);
  assert.match((await card('walk',140,115)).label,/objectif Dessous/);
  assert.match((await card('exit',140,115)).label,/objectif Extraction/);
  await card('compact',125,95);
  await page.evaluate(()=>{chart.unmount();orbit.dispose();r.dispose();});
  assert.deepEqual(errors,[]);
});
