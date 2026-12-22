#!/usr/bin/env node
/** Story LIQUIDES-E: the sea, a beach and a lake of SPEE through the real PlanetView, at walking height and in flight.
 * Usage: QA_OUT=<dir> [QA_AVANT=<folder with older planetSoil.ts and planetOcean.ts>] [QA_VUES=plage,large] node scripts/qa-spee-ocean-20261222.mjs
 * WebGL runs on SwiftShader: the times only compare two runs of one machine. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url)),old=process.env.QA_AVANT&&resolve(process.env.QA_AVANT);
const out=resolve(process.env.QA_OUT??'work/spee-ocean');await mkdir(out,{recursive:true});
const june=2451545+170,beach={lat:44.8,lon:-1.23901,agl:0,onFoot:true,third:false},open={lat:7,lon:-26,onFoot:true,third:false};
const VIEWS={
  plage:{...beach,heading:4.19,pitch:-.27,jd:june+.02},
  rivage:{...beach,heading:5.75,pitch:-.2,jd:june+.02},
  pieds:{...beach,heading:4.19,pitch:-.85,jd:june+.02},
  large:{...open,heading:1.2,pitch:-.06,agl:4,jd:june+.05},
  contrejour:{...open,heading:4.95,pitch:-.02,agl:2.5,jd:june+.27},
  survol:{...open,heading:.6,pitch:-.35,agl:60,jd:june+.05,onFoot:false,third:true},
  haut:{...beach,heading:5.6,pitch:-.5,agl:420,jd:june+.02,onFoot:false,third:true},
  lac:{lat:46.4505,lon:6.53,heading:.3,pitch:-.12,agl:3,jd:june-.02,onFoot:true,third:false},
};
const wanted=(process.env.QA_VUES??Object.keys(VIEWS).join()).split(',');
const {outputFiles}=await build({
  stdin:{resolveDir:root,contents:`
    import * as T from 'three';
    import {PlanetView} from './app/game/spee/PlanetView.ts';
    import {surfaceHeight} from './app/game/spee/planetSurface.ts';
    const r=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true});
    document.body.appendChild(r.domElement);r.setSize(1100,620);
    const p=new PlanetView(r);p.quality(${JSON.stringify(process.env.QA_QUALITY??'high')});
    window.p=p;window.ready=()=>p.maps.day.image&&p.maps.night.image&&p.stars.geometry.attributes.mag;
    window.draw=(view,time)=>{
      const f={heading:0,pitch:0,agl:0,speed:0,dt:1/60,time,cloak:false,third:true,onFoot:false,thermal:false,ship:null,...view};
      f.altitude=surfaceHeight(f.lat,f.lon)+f.agl;p.render(f);const gl=r.getContext(),px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return gl.getError();
    };
    window.pace=view=>{const start=performance.now();for(let i=0;i<4;i++)window.draw(view,20+i*.1);return Math.round((performance.now()-start)/4);};
  `},bundle:true,jsx:'automatic',write:false,platform:'browser',format:'iife',
  plugins:old?[{name:'avant',setup(b){b.onResolve({filter:/planet(Soil|Ocean)\.ts$/},args=>({path:join(old,args.path.split('/').at(-1))}));
    b.onResolve({filter:/^three$/},()=>({path:join(root,'node_modules/three/build/three.module.js')}));}}]:[],
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH??'/opt/pw-browsers/chromium',args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const errors=[],times={};
try{
  const page=await browser.newPage({viewport:{width:1100,height:620}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',m=>{if(/WebGLProgram|GL_INVALID|Shader Error/i.test(m.text()))errors.push(m.text().slice(0,1500));});
  await page.route('https://spee.test/**',route=>{const path=new URL(route.request().url()).pathname;
    return path.startsWith('/game/spee/earth/')?route.fulfill({path:join(root,'public',path)}):route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"></body>'});});
  await page.goto('https://spee.test/');await page.addScriptTag({content:outputFiles[0].text});
  await page.waitForFunction(()=>window.ready());
  for(const name of wanted){
    for(const time of [18,19.4,20.8])assert.equal(await page.evaluate(([v,t])=>window.draw(v,t),[VIEWS[name],time]),0,name);
    await page.locator('canvas').screenshot({path:join(out,(old?'avant-':'')+name+'.jpg'),type:'jpeg',quality:82});
    times[name]=await page.evaluate(v=>window.pace(v),VIEWS[name]);
  }
}finally{await browser.close();}
console.log(JSON.stringify({story:'LIQUIDES-E',before:!!old,millisecondsPerImage:times,errors}));
assert.deepEqual(errors,[]);
