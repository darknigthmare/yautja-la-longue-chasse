// Exercise the real atlas and ground shaders with a local, generated XYZ
// patch. No external tile request is allowed, even if a service is reachable.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
    import * as T from 'three';
    import {Orbit} from './app/game/spee/Orbit.ts';
    import {PlanetView} from './app/game/spee/PlanetView.ts';
    import {surfaceHeight} from './app/game/spee/planetSurface.ts';
    import {START_JD} from './app/game/spee/physics.ts';
    import {globeDetailStatus,setGlobeDetailLocal,setGlobeDetailOnline,updateGlobeDetail} from './app/game/spee/globeDetail.ts';
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
    renderer.setSize(400,300);
    document.body.appendChild(renderer.domElement);
    const point={lat:24.3,lon:9.5,altitude:surfaceHeight(24.3,9.5)};
    const orbit=new Orbit(renderer,point,()=>{});
    const planet=new PlanetView(renderer,orbit.bayMaps);
    const gl=renderer.getContext();
    const draw=mode=>{
      const {lat,lon,altitude}=point;
      if(mode==='atlas'){
        orbit.inspect(point,150);
        orbit.render(.1,undefined,undefined,START_JD);
      }else{
        const agl=mode==='foot'?0:40;
        planet.render({lat,lon,jd:START_JD,heading:0,pitch:-1.35,agl,
          dt:1/60,time:3,cloak:false,third:false,onFoot:agl===0,thermal:false,ship:null,speed:0,altitude:altitude+agl});
      }
      const rgba=new Uint8Array(400*300*4);
      gl.readPixels(0,0,400,300,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
      return rgba;
    };
    const modes=['atlas','flight','foot'];
    window.ready=()=>orbit.ready;
    window.verify=async()=>{
      const initial=modes.map(draw);
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=512;
      const ctx=canvas.getContext('2d');
      for(let x=0;x<512;x+=8){
        ctx.fillStyle=x%16?'#ff3030':'#30ff30';
        ctx.fillRect(x,0,8,512);
      }
      const png=await new Promise(r=>canvas.toBlob(r,'image/png'));
      const files=[],n=2**20;
      const cx=Math.round((point.lon+180)/360*n),cy=Math.round((1-Math.asinh(Math.tan(point.lat*Math.PI/180))/Math.PI)*n/2);
      for(let y=cy-4;y<cy+4;y++)for(let x=cx-4;x<cx+4;x++)
        files.push(new File([png],'20-'+x+'-'+y+'.png',{type:'image/png'}));
      setGlobeDetailLocal(files);
      for(let i=0;i<200;i++){
        updateGlobeDetail(point.lat,point.lon,160,renderer.capabilities.maxTextureSize);
        if(!globeDetailStatus().loading)break;
        await new Promise(r=>setTimeout(r,10));
      }
      const state=globeDetailStatus();
      const scenes=modes.map((mode,j)=>{
        const final=draw(mode),before=initial[j];
        let changed=0,red=0,green=0;
        for(let i=0;i<final.length;i+=4){
          if(Math.abs(final[i]-before[i])+Math.abs(final[i+1]-before[i+1])>32)changed++;
          if(final[i]>final[i+1]+24)red++;
          if(final[i+1]>final[i]+24)green++;
        }
        return {mode,changed,red,green};
      });
      setGlobeDetailOnline(false);
      const cleared=globeDetailStatus();
      planet.dispose();orbit.dispose();renderer.dispose();
      return {state,scenes,cleared,error:gl.getError()};
    };
  `},bundle:true,write:false,minify:true,target:'es2022',logLevel:'silent',
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const errors=[];
try{
  const page=await browser.newPage({offline:true,viewport:{width:400,height:300}});
  page.on('pageerror',e=>errors.push(e.message.slice(0,300)));
  page.on('console',m=>{if(/WebGLProgram|GL_INVALID|Shader Error/.test(m.text()))errors.push(m.text().slice(-460));});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.href==='http://localhost/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    if(url.host==='localhost'&&url.pathname.startsWith('/game/spee/'))return route.fulfill({path:resolve('public'+url.pathname)});
    errors.push(url.href);
    return route.abort();
  });
  await page.goto('http://localhost/');
  await page.addScriptTag({content:outputFiles[0].text});
  await page.waitForFunction(()=>window.ready());
  const {state,scenes,cleared,error}=await page.evaluate(()=>window.verify());
  console.log({state,scenes,error});
  assert.deepEqual(errors,[]);
  assert.equal(error,0);
  assert.equal(state.pixelWidth,4096);
  assert.equal(state.loaded,64);
  assert.equal(state.mode,'local');
  assert.equal(state.loading,false);
  for(const {mode,changed,red,green} of scenes){
    assert.ok(changed>6000,mode);
    assert.ok(red>500&&green>500,mode);
  }
  assert.equal(cleared.cached,0);
  assert.equal(cleared.active,false);
}finally{await browser.close();}
