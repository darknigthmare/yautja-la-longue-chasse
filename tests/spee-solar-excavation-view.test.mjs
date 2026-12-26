import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build,stop} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));

test('Mars and Europa · walk into a real opening, restore a save underground and leave by the ramp',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const bundle=await build({stdin:{resolveDir:root,contents:`
    import {World} from './app/game/spee/World';
    import {pilotSpace,createSpeeState,isSpeeState,step,neutral,missionJD,act,rescueBlock} from './app/game/spee/simulation';
    import {worldSun} from './app/game/spee/worlds';
    import {groundGate} from './app/game/spee/space';
    import {excavateSolar} from './app/game/spee/solarExcavation';
    import {createSpeeStore} from './app/game/spee/storage';
    const canvas=document.querySelector('canvas'),world=new World(canvas,createSpeeState(),()=>{});
    const gl=world.renderer.getContext(),idle=neutral();
    const check=(v,msg)=>{if(!v)throw Error(msg);};
    window.visit=async(id,capture)=>{
      const s=createSpeeState();s.phase='orbit';
      pilotSpace(s,'free',{lat:0,lon:0});
      s.space.body=id;
      const light=worldSun(id,missionJD(s));
      const lon=Math.atan2(light.y,light.x)*180/Math.PI;
      Object.assign(s.space.skiff,{lat:12,lon,altitude:groundGate(id),up:-1,north:0,east:0,heading:0});
      step(s,idle);
      world.prepare(s);
      const m=world.ground;
      for(const phase of ['landing','disembark']){
        act(s,'interact',m);
        for(let i=0;i<12000&&s.phase===phase;i++)step(s,idle,m);
      }
      check(s.phase==='foot','could not disembark on '+id);
      s.third=false;s.yaw=Math.PI;s.pitch=-.35;
      const stand=x=>Object.assign(s.player,{x,y:m.height(x,23),z:23});
      const images={};
      const draw=name=>{
        check(isSpeeState(s),id+' invalid state in '+name);
        world.render(s,false,0,false);
        const pixels=new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(capture)images[name]=canvas.toDataURL('image/png').split(',')[1];
        return pixels;
      };
      const difference=(a,b)=>a.reduce((n,x,i)=>n+(Math.abs(x-b[i])>8),0);
      const use=action=>{
        const error=excavateSolar(s,m,action);
        check(!error,id+' '+action+' '+error);
      };
      stand(16);
      const flat=draw('plain');
      for(let i=0;i<4;i++)use('dig');
      const pit=difference(flat,draw('pit'));
      stand(-16);
      const native=draw('before');
      use('tunnel');
      const portal=difference(native,draw('ramp'));
      const walk=(forward,steps)=>{
        for(let i=0;i<steps;i++)step(s,{...idle,forward},m);
      };
      walk(1,280);
      check(s.player.z>41&&s.player.z<43,id+' stopped at '+JSON.stringify(s.player));
      check(!!rescueBlock(s,m),'recovery through solid rock');
      check(Math.abs(m.nativeHeight(s.player.x,s.player.z)-s.player.y-5.2)<.01,'wrong floor');
      s.pitch=0;
      use('tunnel');
      draw('gallery');
      use('collapse');
      draw('rubble');
      const store=createSpeeStore('solar');
      const snapshot=await store.previewImport(await store.exportSave(s));
      check(snapshot.state.solarCuts[1].gallery.blocked,'missing collapse');
      m.setCuts();
      Object.assign(s,snapshot.state);
      world.prepare(s);
      draw('restored');
      use('dig');
      walk(1,125);
      const front=draw('front');
      use('carve');
      check(difference(front,draw('bore'))>2400,'missing drilled opening');
      walk(1,54);
      check(s.player.z>53,'voxel passage unavailable '+id+' '+JSON.stringify(s.player));
      use('carve');
      const open=draw('cavern');
      use('collapse');
      check(difference(open,draw('fall'))>2400,'missing voxel rubble');
      const reload=await store.previewImport(await store.exportSave(s));
      const saved=reload.state.solarCuts[1].gallery.volume;
      check(saved.strokes.length===2&&Number.isInteger(saved.fall),'voxel save missing');
      m.setCuts();
      Object.assign(s,reload.state);
      world.prepare(s);
      draw('reload');
      use('dig');
      draw('cleared');
      walk(-1,459);
      check(Math.abs(s.player.z-23)<.02&&isSpeeState(s),'return blocked '+id);
      check(Math.abs(s.player.y-m.height(-16,23))<.001,'wrong exit elevation');
      return {images,pit,portal};
    };
    window.dispose=()=>world.dispose();
  `},bundle:true,format:'iife',platform:'browser',write:false});
  await stop();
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
  for(const id of ['mars','europa']){
    const {images,pit,portal}=await page.evaluate(a=>window.visit(...a),[id,!!folder]);
    if(folder)for(const [name,png] of Object.entries(images))writeFileSync(folder+'/'+id+'-'+name+'.png',Buffer.from(png,'base64'));
    assert.deepEqual(errors,[]);
    assert.ok(pit>2400&&portal>2400,JSON.stringify({id,pit,portal}));
  }
  await page.evaluate(()=>window.dispose());
  assert.deepEqual(errors,[]);
});
