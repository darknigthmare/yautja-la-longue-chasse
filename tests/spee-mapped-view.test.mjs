import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));

test('Six mapped bodies · terrain, cockpit and pursuit stay aligned at the surface gate',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const bundle=await build({stdin:{resolveDir:root,contents:`
    import {World} from './app/game/spee/World';
    import {SpaceView} from './app/game/spee/SpaceView';
    import {pilotSpace,createSpeeState,step,neutral,missionJD,act} from './app/game/spee/simulation';
    import {worldSun} from './app/game/spee/worlds';
    import {groundGate} from './app/game/spee/space';
    const canvas=document.querySelector('canvas'),world=new World(canvas,createSpeeState(),()=>{});
    const space=new SpaceView(world),gl=world.renderer.getContext();
    const read=()=>{
      const v=new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,v);
      return v;
    };
    function frame(id,third,height,phase,polar){
      const s=createSpeeState();
      s.phase='orbit';
      pilotSpace(s,'free',{lat:0,lon:0});
      s.space.body=id;
      const light=worldSun(id,missionJD(s));
      const lon=polar?179.99999:Math.atan2(light.y,light.x)*180/Math.PI-49;
      const lat=polar?89.99999:id==='moon'?12:-16;
      const h=s.space.skiff;
      s.third=third;
      Object.assign(h,{lat,lon,altitude:Math.max(height,groundGate(id)),heading:.42,pitch:-.241,roll:.32,east:0,north:0,up:-1});
      let delta=0,axis=0,old=null;
      if(phase==='orbit') space.render(s,0);
      else {
        step(s,neutral());
        world.prepare(s);
        if(phase==='foot'){
          act(s,'interact',world.ground);
          for(let i=0;i<12000&&s.phase==='landing';i++)step(s,neutral(),world.ground);
          act(s,'interact',world.ground);
          for(let i=0;i<180&&s.phase==='disembark';i++)step(s,neutral(),world.ground);
          if(s.phase!=='foot')throw new Error(s.phase+' instead of EVA');
        }else s.ship.y=height;
        let before;
        if(phase==='compare'){
          space.render(s,0);
          before=read();if(window.capture)old=canvas.toDataURL('image/png').split(',')[1];
        }
        world.render(s,false,0,false);
        if(before){
          const after=read();
          let sum=0;
          for(let i=0;i<before.length;i++)sum+=Math.abs(before[i]-after[i]);
          delta=sum/after.length;
          axis=space.camera.quaternion.angleTo(world.camera.quaternion);
        }
      }
      const pixels=read();
      let sum=0,squared=0;
      for(let i=0;i<pixels.length;i+=4){
        sum+=pixels[i];squared+=pixels[i]*pixels[i];
      }
      const mean=4*sum/pixels.length;
      return {old,mean,contrast:Math.sqrt(4*squared/pixels.length-mean*mean),delta,axis,reset:world.renderer.autoClear,
        terrain:world.relief?.surface.geometry.drawRange.count/3,
        triangles:world.renderer.info.render.triangles,
        url:window.capture?canvas.toDataURL('image/png').split(',')[1]:null};
    }
    Object.assign(window,{frame,dispose(){space.dispose();world.dispose();}});
    `},bundle:true,format:'iife',platform:'browser',write:false});
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({offline:true,viewport:{width:640,height:360}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Shader Error/.test(m.text()))errors.push(m.text());});
  await page.route('https://spee.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><canvas width="640" height="360"></canvas><script src="/test.js"></script></body>'});
    if(path==='/test.js')return route.fulfill({contentType:'application/javascript',body:Buffer.from(bundle.outputFiles[0].contents)});
    return route.fulfill({status:404});
  });
  await page.goto('https://spee.test/',{timeout:60000});
  assert.deepEqual(errors,[]);
  const folder=process.env.SPEE_QA_CAPTURE;
  await page.evaluate(b=>{window.capture=b;},!!folder);
  for(const id of ['moon','mars','mercury','venus','ceres','enceladus']){
    let approach;
    for(const [name,third,height,phase,polar] of [
      ['orbit',true,105000,'orbit'],['approach',true,48000,'orbit'],['ridge',true,3900,'orbit'],
      ['gate',true,650,'compare'],['canopy',false,650,'compare'],['low',true,36,'local'],
      ['ground',true,0,'foot'],['pole',false,645,'local',true],
    ]){
      const {url,old,...result}=await page.evaluate(a=>window.frame(...a),[id,third,height,phase,polar]);
      if(folder){
        console.log(id,name,JSON.stringify(result));if(old)writeFileSync(folder+'/'+id+'-'+name+'-old.png',Buffer.from(old,'base64'));
        writeFileSync(folder+'/'+id+'-'+name+'.png',Buffer.from(url,'base64'));
      }
      assert.deepEqual(errors,[]);
      assert.ok(result.reset&&result.mean>1&&result.contrast>8&&result.triangles>200,JSON.stringify(result));
      if(name==='approach')approach=result.terrain;
      if(name==='ground')assert.ok(approach>0&&approach<.6*result.terrain,'orbital LOD on '+id);
      assert.ok(result.axis<1e-6&&result.delta<.15,JSON.stringify(result));
    }
  }
  await page.evaluate(()=>window.dispose());
  assert.deepEqual(errors,[]);
});
