/** A02 / QA-005. Real campaign menu and SPEE in an isolated Chromium profile.
 * The campaign session component is deliberately absent. No live save is opened.
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(root,process.env.SPEE_QA_CAPTURE||'work/spee-endurance');
await mkdir(output,{recursive:true});
const bundle=await build({
  absWorkingDir:root,
  stdin:{resolveDir:root,loader:'tsx',contents:`
    import {createRoot} from "react-dom/client";
    import Front from "./app/game/CampaignFrontEnd";
    createRoot(document.querySelector("#root")).render(<Front SessionComponent={()=>null}/>);
  `},
  bundle:true,format:'esm',splitting:true,write:false,jsx:'automatic',outdir:'qa',
  minify:true,target:'es2022',external:['/game/*','/images/*','/fonts/*'],
  define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_SPEE':'"1"'},
});
const assets=new Map(bundle.outputFiles.map(f=>['/'+basename(f.path),f.contents]));
const modulePath=[...assets.keys()].find(p=>/^\/SpeeMode-.*\.js$/.test(p));
assert.ok(modulePath);
const browser=await chromium.launch({
  executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'],
});
const results={browser:browser.version(),cycles:[],errors:[]};
try {
  const page=await browser.newPage({viewport:{width:384,height:216}});
  page.setDefaultTimeout(30000);
  const cdp=await page.context().newCDPSession(page);
  const origin='https://spee.test';
  let release,requested=0;
  const gate=new Promise(resolve=>{release=resolve;});
  page.on('pageerror',err=>results.errors.push(err.message));
  page.on('console',msg=>{
    if(/too many active WebGL contexts|THREE\.WebGLProgram/i.test(msg.text())) results.errors.push(msg.text());
  });
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),p=url.pathname;
    if(url.origin!==origin) return route.abort();
    if(p==='/') return route.fulfill({contentType:'text/html',body:
      '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/stdin.css"><div id="root"></div><script type="module" src="/stdin.js"></script>'});
    if(p===modulePath){requested++;await gate;}
    if(assets.has(p)) return route.fulfill({contentType:p.endsWith('.css')?'text/css':'text/javascript',body:Buffer.from(assets.get(p))});
    if(/^\/game\/spee\/(earth|solar)\/[\w.-]+$/.test(p)) return route.fulfill({path:join(root,'public',p)});
    return route.fulfill({status:204});
  });

  await page.addInitScript(()=>{
    const request=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window);
    const frames=new Set(),audio=new Set(),graphics=new Set(),workers=new Set();
    const qa=window.qa={frames,audio,graphics,workers,glCount:0,audioCount:0,peak:0,
      next:()=>new Promise(request),gl:null,meter:null};
    window.requestAnimationFrame=fn=>{
      const id=request(now=>{frames.delete(id);fn(now);});
      frames.add(id);return id;
    };
    window.cancelAnimationFrame=id=>{frames.delete(id);cancel(id);};
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...args){
      const ctx=get.apply(this,args);
      if(args[0]==='webgl2'&&ctx&&!graphics.has(ctx)){
        qa.gl=ctx;qa.glCount++;graphics.add(ctx);
      }
      return ctx;
    };
    window.Worker=class extends Worker {
      constructor(...args){super(...args);workers.add(this);}
      terminate(){workers.delete(this);super.terminate();}
    };
    window.AudioContext=class extends AudioContext {
      constructor(...args){
        super(...args);audio.add(this);qa.audioCount++;
        qa.peak=0;qa.meter=this.createAnalyser();
      }
    };
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(...args) {
      if(args[0]===this.context.destination&&qa.meter?.context===this.context) connect.call(this,qa.meter);
      return connect.apply(this,args);
    };
    qa.measure=()=>{
      if(!qa.meter) return 0;
      const data=new Float32Array(qa.meter.fftSize);
      qa.meter.getFloatTimeDomainData(data);
      for(const sample of data) qa.peak=Math.max(qa.peak,Math.abs(sample));
      return qa.peak;
    };
  });

  async function snapshot(){
    await page.evaluate(async()=>{await window.qa.next();await window.qa.next();});
    const {result,exceptionDetails}=await cdp.send('Runtime.evaluate',{
      includeCommandLineAPI:true,returnByValue:true,expression:`(()=>{
        const q=window.qa;
        const events=[window,document,q.gl?.canvas].map(t=>Object.entries(t?getEventListeners(t):{})
          .map(([k,v])=>[k,v.length]).sort());
        for(const gl of q.graphics) if(gl.isContextLost()) q.graphics.delete(gl);
        for(const ctx of q.audio) if(ctx.state==='closed') q.audio.delete(ctx);
        q.meter=q.gl=null;
        return {events,frames:q.frames.size,contexts:q.graphics.size,audio:q.audio.size,workers:q.workers.size,
          canvases:document.querySelectorAll('canvas').length,storage:{...localStorage},
          focus:document.activeElement?.dataset.menuAction};
      })()`,
    });
    assert.equal(exceptionDetails,undefined);
    return result.value;
  }
  const open=()=>page.evaluate(()=>document.querySelector('[data-menu-action="spee"]').click());
  await page.goto(origin);
  await page.waitForFunction(()=>document.querySelector('[data-menu-section="modes"]:not(:disabled),[data-menu-action="spee"]:not(:disabled)'));
  await page.evaluate(()=>document.querySelector('[data-menu-section="modes"]')?.click());
  await page.waitForFunction(()=>document.querySelector('[data-menu-action="spee"]'));
  assert.equal(requested,0);
  await page.evaluate(()=>{
    for(const [key,value] of Object.entries({
      'yautja-long-hunt.save':'campaign','yautja.isles.profile.v1':'isles',
      'yautja-long-hunt.the-pit':'pit','yautja.clan-war.rts25d.v244':'clan',
    })) localStorage.setItem(key,value);
  });
  results.baseline=await snapshot();
  console.log('baseline',JSON.stringify(results.baseline));
  await open();
  await page.getByText('Annuler',{exact:true}).waitFor({state:'attached'});
  await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Annuler').click());
  await page.waitForFunction(()=>document.querySelector('[data-menu-action="spee"]'));
  const delivered=page.waitForResponse(origin+modulePath);
  release();
  await delivered;
  await page.evaluate(path=>import(path).then(()=>true),modulePath);
  results.cancelled=await snapshot();
  assert.equal(await page.evaluate(()=>window.qa.glCount),0);
  console.log('cancelled',JSON.stringify(results.cancelled));
  const failures=[];
  for(let n=1;n<=20;n++) {
    await open();
    await page.waitForFunction(()=>document.querySelector('[data-spee="atlas"]'));
    await page.keyboard.press('e');
    await page.waitForFunction(()=>document.querySelector('[data-spee="hangar"]'));
    await page.evaluate(()=>document.querySelector('button[aria-label="Son"]').click());
    const live=await page.evaluate(async()=>{
      const q=window.qa;
      for(let i=0;i<8;i++){await q.next();if(q.measure()>0)break;}
      return {frames:q.frames.size,gl:q.glCount,context:!!q.gl&&!q.gl.isContextLost(),
        audio:q.audioCount,peak:q.peak,resume:document.querySelector('[data-spee]')?.dataset.spee};
    });
    if(n===1||n===20) await page.screenshot({path:join(output,'cycle-'+n+'.png')});
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.querySelector('[aria-label="SPEE en pause"]'));
    await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Retour au menu').click());
    await page.waitForFunction(()=>document.querySelector('[data-menu-action="spee"]'));
    const after=await snapshot();
    const ok=live.frames===1&&live.gl===n&&live.audio===n&&live.context&&live.peak>0&&live.resume==='hangar'&&
      JSON.stringify(after)===JSON.stringify(results.cancelled);
    if(!ok) failures.push(n);
    results.cycles.push({n,live,after,ok});
    console.log(n,JSON.stringify(live),ok?'OK':JSON.stringify(after));
  }
  assert.deepEqual(failures,[]);
  assert.deepEqual(results.cancelled,{...results.baseline,focus:'spee'});
  assert.deepEqual(results.errors,[]);
  assert.equal(requested,1);
} finally {
  await writeFile(join(output,'endurance.json'),JSON.stringify(results,null,2)+'\n');
  await browser.close();
}
