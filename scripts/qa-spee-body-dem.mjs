/** Browser checks of the local atlas, approach and in-flight material. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {buildSync} from 'esbuild';
import {chromium} from 'playwright-core';

const dir=resolve(process.env.SPEE_QA_CAPTURE||'work/body-dem');
await mkdir(dir,{recursive:true});
const script=join(dir,'check-atlas.js');
buildSync({stdin:{resolveDir:process.cwd(),contents:`
  import * as T from 'three';
  import {BodyOrbit,bodyNormal,surfacePoint} from './app/game/spee/BodyOrbit';
  import {worldSite} from './app/game/spee/worlds';
  import {BODY} from './app/game/spee/solar';
  import {bodyHeight} from './app/game/spee/bodyDEM';
  import {SolarMaterials} from './app/game/spee/solarMaterials';
  const jd=2461120+1/24;
  const r=new T.WebGLRenderer({preserveDrawingBuffer:true});
  r.setSize(840,500);document.body.appendChild(r.domElement);
  const orbit=new BodyOrbit(r,()=>{});
  const materials=new SolarMaterials(()=>{});
  window.draw=(id,lat,lon,height)=>{
    const site=worldSite(id,lat,lon);
    const render=()=>orbit.render(.1,height,site,jd);
    render();
    const sphere=orbit.globe.sphere,uniforms=sphere.material.uniforms;
    const c=orbit.camera;
    const normal=bodyNormal({lat:lat-.43,lon:lon-.39});
    const p=normal.multiplyScalar(1+bodyHeight(id,lat-.43,lon-.39)/BODY[id].radius).project(c);
    const ray=new T.Raycaster();
    ray.setFromCamera(p,c);
    const pick=surfacePoint(ray.ray,id);
    const first=r.domElement.toDataURL();
    const k=uniforms.heightScale.value;
    uniforms.heightScale.value=0;
    r.render(orbit.scene,c);
    const difference=first!==r.domElement.toDataURL();
    uniforms.heightScale.value=k;
    orbit.render(.1,height,site,jd,undefined,true);
    const hidden=!sphere.visible;
    render();
    return {difference,hidden,on:sphere.visible,error:Math.max(
      Math.abs(pick.lat-(lat-.43)),Math.abs(pick.lon-(lon-.39)))};
  };
  window.pilot=id=>{
    const c=new T.PerspectiveCamera(42,840/500,.02,16);
    c.updateMatrixWorld();
    const m=materials.create(BODY[id],undefined,{
      clip:c.projectionMatrix,scaleHeight:0,airTint:0,day:null,night:null});
    m.sphere.position.set(0,0,-3.15);
    const orientation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2);
    m.update(new T.Vector3(.5,.2,1).normalize(),0,1,530,0,orientation);
    const uniforms=m.sphere.material.uniforms;
    r.render(m.sphere,c);
    const before=r.domElement.toDataURL(),k=uniforms.heightScale.value;
    uniforms.heightScale.value=0;
    r.render(m.sphere,c);
    const difference=before!==r.domElement.toDataURL();
    uniforms.heightScale.value=k;
    r.render(m.sphere,c);
    m.dispose();
    return difference;
  };
  window.cleanup=()=>{materials.dispose();orbit.dispose();return r.info.memory;};
`},minify:true,bundle:true,outfile:script});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const page=await browser.newPage({offline:true,viewport:{width:840,height:500}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message.slice(0,360)));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,360));});
try{
  await page.route('https://spee.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/check.js')return route.fulfill({path:script});
    if(/^\/game\/spee\/(earth|solar)\//.test(path))return route.fulfill({path:resolve('public'+path)});
    return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><script src="/check.js"></script></body>'});
  });
  await page.goto('https://spee.test/');
  for(const sample of [['moon',-43.3,-11.4,380000],['moon',-20.4,129.1,640000],
    ['mars',18.65,-133.8,1000000],['mars',-13.9,-59.2,180000],
    ['mercury',30.5,162.7,210000],['venus',65.2,3.3,330000],
    ['ceres',19.8,-120.7,43000],['ceres',-78.875,-134.375,12500],
    ['enceladus',-87,0,29000]]){
    const result=await page.evaluate(args=>window.draw(...args),sample);
    const image=sample.join('-')+'.png';
    await page.screenshot({path:join(dir,image)});
    console.log(image,result);
    assert.ok(result.difference&&result.hidden&&result.on&&result.error<.001);
  }
  for(const id of ['moon','mars','mercury','venus','ceres','enceladus']){
    assert.ok(await page.evaluate(id=>window.pilot(id),id));
    await page.screenshot({path:join(dir,id+'-pilot.png')});
  }
  assert.deepEqual(await page.evaluate(()=>window.cleanup()),{textures:0,geometries:0});
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
