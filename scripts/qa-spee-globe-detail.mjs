/** Isolated WebGL smoke test. Optionally supply the EOX JPEG at
 * s2cloudless_3857/default/g/12/1342/2200.jpg for the Berlin centre tile.
 * No external network or permanent cache is used. */
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const target=process.env.SPEE_QA_CAPTURE||'work/globe-detail';
await mkdir(target,{recursive:true});
const {outputFiles}=await build({
  stdin:{loader:'ts',resolveDir:process.cwd(),contents:`
    import * as THREE from 'three';
    import {Orbit} from './app/game/spee/Orbit.ts';
    import {PlanetView} from './app/game/spee/PlanetView.ts';
    import {newFlight,flightFrame} from './app/game/spee/planetFlight.ts';
    import {paintGeography} from './app/game/spee/globeGeography.ts';
    import {globeDetailStatus,setGlobeDetailOnline,updateGlobeDetail} from './app/game/spee/globeDetail.ts';
    const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true});
    renderer.setSize(800,600);
    document.body.appendChild(renderer.domElement);
    const pt={lat:52.562995039558004,lon:13.4033203125,altitude:0};
    const orbit=new Orbit(renderer,pt,()=>{});
    const jd=2461213.00;
    window.ready=()=>orbit.ready;
    window.earth=(lat=pt.lat,lon=pt.lon,h=8900)=>{orbit.inspect({lat,lon,altitude:0},h);orbit.render(.1,undefined,undefined,jd);};
    window.wheelCheck=()=>{
      const point=orbit.pick(556,342);
      renderer.domElement.dispatchEvent(new WheelEvent('wheel',{clientX:556,clientY:342,deltaY:-240,cancelable:true}));
      orbit.render(.1,undefined,undefined,jd);
      const after=orbit.pick(556,342);
      return {delta:Math.hypot(point.lat-after.lat,point.lon-after.lon),altitude:orbit.altitude};
    };
    window.source=setGlobeDetailOnline;
    window.statusDetail=globeDetailStatus;
    window.tick=()=>{updateGlobeDetail(pt.lat,pt.lon,9350);return globeDetailStatus()};
    window.fly=()=>{
      const planet=new PlanetView(renderer,orbit.bayMaps);
      const f=newFlight(pt,jd,3000);
      f.pitch=-1.52;
      planet.render(flightFrame(f,.016));
      planet.dispose();
    };
    window.mask=(lat,lon)=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      paintGeography(ctx,lon,lat,.25);
      return Array.from(ctx.getImageData(128,128,1,1).data);
    };
    window.end=()=>{orbit.dispose();renderer.dispose();};
  `},bundle:true,write:false,minify:true,target:'es2022',logLevel:'silent',
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const errors=[],requests=[];
try{
  // Every request is answered below. The page counts as online: the game asks for nothing otherwise.
  const page=await browser.newPage({viewport:{width:800,height:600}});
  page.setDefaultTimeout(45000);
  page.on('pageerror',err=>errors.push(err.message.slice(0,200)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(-460));});
  const jpeg=process.argv[2]?await readFile(process.argv[2]):null;
  let fixture;
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.href==='http://localhost/')return route.fulfill({contentType:'text/html',body:'<body style="margin:0"></body>'});
    if(url.host==='localhost'&&url.pathname.startsWith('/game/spee/'))return route.fulfill({path:resolve('public'+url.pathname)});
    if(url.host!=='tiles.maps.eox.at'){errors.push(url.href);return route.abort();}
    requests.push(url.pathname);
    const center=url.pathname.endsWith('/12/1342/2200.jpg');
    return route.fulfill({contentType:'image/jpeg',headers:{'Access-Control-Allow-Origin':'*'},body:center&&jpeg?jpeg:fixture});
  });
  await page.goto('http://localhost/');
  fixture=Buffer.from(await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const c=canvas.getContext('2d');
    c.fillStyle='#33644a';c.fillRect(0,0,256,256);
    c.fillStyle='#b1904e';c.fillRect(16,16,96,96);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }),'base64');
  await page.addScriptTag({content:outputFiles[0].text});
  await page.waitForFunction(()=>window.ready());
  const snap=name=>page.screenshot({path:join(target,name+'.png')});
  await page.evaluate(()=>window.earth(46.43,6.53,32000));
  await snap('01-Leman-local');
  await page.evaluate(()=>window.earth(27.988,86.925,17500));
  await snap('02-Himalaya-local');
  await page.evaluate(()=>window.earth());
  const off=await snap('03-Berlin-local');
  const wheel=await page.evaluate(()=>window.wheelCheck());
  assert.ok(wheel.delta<1e-8&&wheel.altitude<8900);
  await page.evaluate(()=>window.earth());
  assert.equal(requests.length,0);
  assert.deepEqual(await page.evaluate(()=>window.mask(46.43,6.53)),[0,45,255,255]);
  assert.deepEqual(await page.evaluate(()=>window.mask(0,-153)),[0,0,0,255]);
  assert.deepEqual(await page.evaluate(()=>window.mask(24.3,9.5)),[255,255,255,255]);
  await page.evaluate(()=>window.source(true));
  await page.waitForFunction(()=>window.tick().loaded===16&&!window.statusDetail().loading);
  await page.evaluate(()=>window.earth());
  const on=await snap('04-Berlin-satellite');
  assert.notDeepEqual(on,off);
  if(jpeg)await page.screenshot({path:join(target,'04b-Berlin-EOX.png'),clip:{x:172,y:72,width:456,height:456}});
  // Sixteen tiles of the view, then those of the horizon three levels coarser.
  const fine=requests.filter(x=>x.includes('/12/'));
  assert.equal(fine.length,16);
  assert.ok(requests.every(x=>x.includes('/12/')||x.includes('/9/'))&&requests.length<=32);
  assert.equal(new Set(requests).size,requests.length);
  assert.ok(requests[0].endsWith('/12/1342/2200.jpg'));
  await page.evaluate(()=>window.fly());
  await snap('05-Berlin-vol');
  await page.evaluate(()=>window.end());
  assert.equal((await page.evaluate(()=>window.statusDetail())).cached,0);
  assert.deepEqual(errors,[]);
  console.log('Atlas et vol WebGL · 16 tuiles simulées · centre Berlin '+(jpeg?'EOX':'synthétique')+' · aucun réseau externe.');
}catch(error){
  console.error(errors.slice(0,2));throw error;
}finally{await browser.close();}
