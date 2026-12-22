/** Local WebGL check of both vehicle passes and the clickable survey HUD. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const target=process.env.SPEE_QA_CAPTURE||'work/space-survey';
await mkdir(target,{recursive:true});
const {outputFiles}=await build({
  stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
    import * as T from 'three';
    import {createRoot} from 'react-dom/client';
    import {Orbit} from './app/game/spee/Orbit.ts';
    import {PlanetView} from './app/game/spee/PlanetView.ts';
    import {SpaceView} from './app/game/spee/SpaceView.ts';
    import {SpaceHud} from './app/game/spee/SpaceHud';
    import {createSpeeState} from './app/game/spee/simulation';
    import {newSpace} from './app/game/spee/space';
    import {surveyCommand,stepSurvey,surveyInfo} from './app/game/spee/spaceSurvey.ts';
    import {enuToGeo} from './app/game/spee/geo.ts';
    import {fieldKit} from './app/game/spee/fieldKit.ts';
    import css from './app/game/spee/SpeeMode.module.css';
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true});
    const p={lat:12,lon:24,altitude:0};
    const orbit=new Orbit(renderer,p,()=>{});
    const world={renderer,orbit,fit:()=>true};
    const view=new SpaceView(world),planet=new PlanetView(renderer,orbit.bayMaps);
    const s=createSpeeState();
    s.phase='space';s.third=true;
    const root=createRoot(document.getElementById('hud'));
    const container=document.getElementById('qa');
    container.className=css.root;container.dataset.spee='space';container.dataset.camera='external';
    renderer.domElement.className=css.canvas;
    container.appendChild(renderer.domElement);
    const command=action=>{surveyCommand(s.space,action);draw(0)};
    const game={survey:command,command:()=>{}};
    function draw(count){
      for(let i=0;i<count;i++){s.time+=1/60;stepSurvey(s.space,1/60);}
      renderer.setSize(innerWidth,innerHeight);
      view.render(s,.016,planet);
      const f={s,detail:{online:false},streets:{mode:'off'}};
      root.render(<SpaceHud f={f} game={game} pad={null}/>);
      const info=surveyInfo(s.space);
      return {phase:info?.phase,ore:info?.ore,capacity:fieldKit().snapshot().ore,warning:info?.warning};
    }
    function start(skiff){
      const log=s.space=newSpace(p);
      if(skiff)log.skiff={...log.carrier,...enuToGeo({east:4000,north:0,up:0},log.carrier)};
      surveyCommand(log,'scan');return draw(82);
    }
    window.qa={start,draw,ready:()=>orbit.ready,close:()=>{root.unmount();view.dispose();planet.dispose();orbit.dispose();renderer.dispose();}};
  `},bundle:true,jsx:'automatic',write:false,minify:true,target:'es2022',logLevel:'silent',outfile:'survey.js',
  define:{'process.env.NODE_ENV':'"production"'},
});
const file=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text;
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
const errors=[];
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:720},hasTouch:true});
  page.setDefaultTimeout(45000);
  page.on('pageerror',err=>errors.push(err.message.slice(0,200)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(-440));});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.href==='http://localhost/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"><div id="qa"><div id="hud"></div></div></body>'});
    if(url.host==='localhost'&&url.pathname.startsWith('/game/spee/'))return route.fulfill({path:resolve('public'+url.pathname)});
    errors.push(url.href);return route.abort();
  });
  await page.goto('http://localhost/');
  await page.addStyleTag({content:file('.css')});
  await page.addScriptTag({content:file('.js')});
  await page.waitForFunction(()=>window.qa?.ready());
  const snap=async name=>{await page.screenshot({path:join(target,name+'.png')});console.log(name);};
  const action=name=>page.locator('[data-spee-action="survey-'+name+'"]');
  const advance=frames=>page.evaluate(n=>window.qa.draw(n),frames);
  await page.evaluate(()=>window.qa.start(false));
  await action('beam').waitFor();
  await snap('01-Prospection-vaisseau-mere');
  for(let i=0;i<3;i++){
    await action('beam').tap();
    await advance(10);
    if(!i)await snap('02-Rayon');
    await advance(26);
  }
  const mined=await advance(124);
  assert.equal(mined.ore,1);assert.equal(mined.capacity,1);assert.equal(mined.warning,true);
  await snap('03-Alerte');
  await action('scan').tap();
  assert.equal((await advance(12)).warning,false);
  await action('leave').tap();
  await page.evaluate(()=>window.qa.start(true));
  await action('beam').tap();
  await advance(12);
  await snap('04-Navette');
  for(const [width,height] of [[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    await advance(30);
    const hud=await page.locator('[data-survey-phase]').boundingBox();
    assert.ok(hud.x>=0&&hud.x+hud.width<=width&&hud.y>=0&&hud.y+hud.height<=height);
    await snap('05-Navette-'+width);
  }
  await page.evaluate(()=>window.qa.close());
  assert.deepEqual(errors,[]);
}catch(error){
  console.error(errors.slice(0,3));throw error;
}finally{await browser.close();}
