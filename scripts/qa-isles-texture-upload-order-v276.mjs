/** Real WebGL comparison of native texture upload order against the exact V275
 * scene. Fixture canvases are geometric test patterns, not native art proof. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,relative} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url);
const base='b365b59cfc6bc5b2a423d6acf3612ae5c9d09800',scenePath='app/game/isles/islesSceneV1.ts';
const oldScene=execFileSync('git',['show',`${base}:${scenePath}`],{cwd:root,maxBuffer:4*1024*1024});
const currentScene=await readFile(resolve(root,scenePath));
assert.notDeepEqual(currentScene,oldScene,'Comparison needs the upload-order change');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const out=resolve(root,process.env.ISLES_TEXTURE_ORDER_REPORT_DIR??'production/phg-mimicry-arsenal-20261209/v276/isles/texture-order-webgl');
const three=resolve(dirname(require.resolve('three')),'three.module.js');
const observer=`export * from ${JSON.stringify(three)};
import {CanvasTexture as ActualTexture,WebGLRenderer as ActualRenderer} from ${JSON.stringify(three)};
window.__optics={textures:[],renderer:null,events:[],pass:false};
export class CanvasTexture extends ActualTexture {
  constructor(...args){super(...args);const item={texture:this,updates:0,disposed:0};window.__optics.textures.push(item);
    const previous=this.onUpdate;this.onUpdate=function(...values){item.updates++;window.__optics.events.push({kind:'upload',texture:this.image.dataset.kind,inPass:window.__optics.pass});if(previous)return Reflect.apply(previous,this,values);};
    this.addEventListener('dispose',()=>item.disposed++);}
}
export class WebGLRenderer extends ActualRenderer {constructor(...args){super(...args);window.__optics.renderer=this;
  const actual=this.render;this.render=function(...values){window.__optics.events.push({kind:'pass'});window.__optics.pass=true;try{return Reflect.apply(actual,this,values);}finally{window.__optics.pass=false;}};}}`;
const fixture=`
import {createIslesSceneV1} from './app/game/isles/islesSceneV1';
window.run=async()=>{
  const painters=[];
  const createPainter=()=>{
    const canvas=document.createElement('canvas'),optics=document.createElement('canvas');
    canvas.width=optics.width=384;canvas.height=optics.height=512;
    canvas.dataset.kind='body';optics.dataset.kind='optics';
    const body=canvas.getContext('2d'),light=optics.getContext('2d');
    const p={canvas,maskOpticsCanvas:optics,maskOpticsIntensity:0,footAnchor:{x:.5,y:.94},missingAssets:[],renders:0,
      render(frame){this.renders++;const x=120+Math.round(frame.seconds*17)%90;
        body.clearRect(0,0,384,512);light.clearRect(0,0,384,512);
        body.fillStyle='#648377';body.fillRect(100,75,180,370);body.fillStyle='#d5bc65';body.fillRect(125,40,130,80);
        this.maskOpticsIntensity=frame.maskFlashAt>0?.8:0;
        if(this.maskOpticsIntensity){light.fillStyle='#ff4020';light.fillRect(x,65,21,13);light.fillRect(x+48,65,21,13);body.drawImage(optics,0,0);}},
      dispose(){canvas.width=optics.width=1;}};painters.push(p);return p;
  };
  const map={id:'optics-patterns',name:'optics patterns',width:32,depth:32,tileMeters:1,kinds:[],heights:new Float32Array(),markers:{},sample:()=>({kind:'grass',height:0})};
  const canvas=document.querySelector('canvas'),scene=createIslesSceneV1(canvas,map,{pitchDegrees:35,distance:100,cutawayRadius:2,cutawayMinDepth:1,cutawayFeetMargin:.1},
    {streamRadius:0,loadHunterRenderer:async()=>createPainter()});
  scene.resize(480,360,1);
  const cases=[
    {id:'visible-first',cloaked:false,flash:true},
    {id:'visible-moving-lenses',cloaked:false,flash:true},
    {id:'partial-camouflage',cloaked:true,flash:true,fromAmount:.4},
    {id:'full-camouflage',cloaked:true,flash:true},
    {id:'moving-camouflaged',cloaked:true,flash:true,move:true},
    {id:'thermal',cloaked:true,flash:true,vision:'thermal'},
    {id:'electro',cloaked:true,flash:true,vision:'electro'},
    {id:'predtech',cloaked:true,flash:true,vision:'predtech'},
    {id:'return-normal',cloaked:true,flash:true},
    {id:'flash-off',cloaked:true,flash:false},
    {id:'next-flash',cloaked:true,flash:true},
    {id:'visible-again',cloaked:false,flash:true},
    {id:'remote-outside-frustum',cloaked:false,flash:true,outside:true},
    {id:'remote-hidden',cloaked:false,flash:true,hidden:true},
    {id:'remote-return',cloaked:true,flash:true},
  ];
  const state=(item,index)=>{const seconds=index+1;return{target:{x:16,y:1,z:16},feet:{x:16,y:0,z:16},yaw:0,zoomHalfHeight:4,thermal:false,vision:item.vision??'normal',seconds,
    entities:['me','remote:patterns'].map((id,j)=>({id,kind:'yautja',x:15+j*2+(item.move?.4:0)+(j&&item.outside?100:0),y:0,z:16,facing:0,cloaked:item.cloaked,cloakProfile:'classic-1987',opacity:j&&item.hidden?0:1,
      ...(item.fromAmount===undefined?{}:{cloakFromAmount:item.fromAmount,cloakChangedAt:seconds}),
      ...(j?{hunterKit:{appearance:{},loadout:{}},hunterKitKey:'patterns'}:{}),hunterFrame:{seconds,pose:'idle',maskFlashAt:item.flash?seconds-.08:-100}}))};};
  scene.render(state({cloaked:false,flash:false},0));await new Promise(resolve=>setTimeout(resolve,0));
  scene.render(state({cloaked:false,flash:false},0));await new Promise(resolve=>setTimeout(resolve,0));
  const gl=window.__optics.renderer.getContext();if(!(gl instanceof WebGL2RenderingContext))throw Error('Real WebGL2 required');
  const samples=[];
  for(let i=0;i<cases.length;i++){
    const item=cases[i],before=window.__optics.textures.map(v=>v.updates),eventStart=window.__optics.events.length;scene.render(state(item,i));
    const pixels=new Uint8Array(480*360*4);gl.readPixels(0,0,480,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    const digest=await crypto.subtle.digest('SHA-256',pixels),sha256=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
    const updates=window.__optics.textures.map((v,j)=>({kind:v.texture.image.dataset.kind,count:v.updates-(before[j]??0)}));
    samples.push({id:item.id,sha256,updates,events:window.__optics.events.slice(eventStart),bodyRenders:painters.map(p=>p.renders)});
  }
  // Fixed small workload, with no readPixels, fence, screenshot or PNG encoding
  // inside these windows. These are CPU call durations, not GPU/display time.
  const timing=[];
  for(const cloaked of [false,true])for(let i=0;i<8;i++){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const input=state({cloaked,flash:cloaked},20+i/60),started=performance.now();
    scene.render(input);const milliseconds=performance.now()-started;
    timing.push({cloaked,warmup:i<2,milliseconds});
  }
  const screenshot=canvas.toDataURL('image/png'),glVersion=gl.getParameter(gl.VERSION);
  const loss=gl.getExtension('WEBGL_lose_context');if(!loss)throw Error('Real context-loss extension required');
  const waitEvent=name=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error(name+' timeout')),5000);
    canvas.addEventListener(name,event=>{event.preventDefault();clearTimeout(timer);resolve();},{once:true});
  });
  let arrived=waitEvent('webglcontextlost');loss.loseContext();await arrived;
  const lostStart=window.__optics.events.length;scene.render(state({cloaked:true,flash:true},40));
  const uploadsWhileLost=window.__optics.events.slice(lostStart).filter(event=>event.kind==='upload').length;
  // Return from the loss-event task before requesting restoration: the WebGL
  // implementation must first observe preventDefault on the completed event.
  await new Promise(resolve=>setTimeout(resolve,0));
  arrived=waitEvent('webglcontextrestored');loss.restoreContext();await arrived;
  const restoreStart=window.__optics.events.length;scene.render(state({cloaked:true,flash:true},41));
  const uploadsAfterRestore=window.__optics.events.slice(restoreStart).filter(event=>event.kind==='upload').length;
  const restoredPixels=new Uint8Array(480*360*4);gl.readPixels(0,0,480,360,gl.RGBA,gl.UNSIGNED_BYTE,restoredPixels);
  const restoredDigest=await crypto.subtle.digest('SHA-256',restoredPixels),restoredHash=[...new Uint8Array(restoredDigest)].map(n=>n.toString(16).padStart(2,'0')).join('');
  scene.dispose();
  return{samples,timing,contextLoss:{uploadsWhileLost,uploadsAfterRestore,restoredHash},screenshot,gl:glVersion,resources:scene.stats().resources,
    textures:window.__optics.textures.map(v=>({kind:v.texture.image.dataset.kind,updates:v.updates,disposed:v.disposed})),
    painterCanvases:painters.map(p=>[p.canvas.width,p.maskOpticsCanvas.width])};
};`;
const bundles={};
for(const mode of ['before','after']){
  const sources={};
  const bundle=await build({absWorkingDir:root,stdin:{contents:fixture,resolveDir:root,loader:'js'},bundle:true,write:false,format:'esm',platform:'browser',logLevel:'silent',
    plugins:[{name:'actual-three-optics-observer',setup(builder){
      builder.onResolve({filter:/^three$/},()=>({path:'observed-three',namespace:'optics-observer'}));
      builder.onLoad({filter:/.*/,namespace:'optics-observer'},()=>({contents:observer,loader:'js',resolveDir:root}));
      builder.onLoad({filter:/\.(ts|js|json)$/},async args=>{
        if(args.namespace!=='file'||!args.path.startsWith(root)||args.path.includes('/node_modules/'))return;
        const path=relative(root,args.path),bytes=mode==='before'&&path===scenePath?oldScene:await readFile(args.path);sources[path]=hash(bytes);
        return{contents:bytes,loader:path.split('.').at(-1)};
      });
    }}]});
  bundles[mode]={bytes:bundle.outputFiles[0].contents,sources};
}
assert.deepEqual(Object.keys(bundles.before.sources).sort(),Object.keys(bundles.after.sources).sort());
for(const [file,sha]of Object.entries(bundles.before.sources))if(file!==scenePath)assert.equal(bundles.after.sources[file],sha,`Source changed between bundles: ${file}`);
const server=createServer((req,res)=>{
  const mode=req.url?.startsWith('/before')?'before':'after';
  if(req.url?.endsWith('.js')){res.writeHead(200,{'content-type':'text/javascript'});res.end(bundles[mode].bytes);return;}
  res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><canvas></canvas><script type="module" src="/'+mode+'.js"></script>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
const errors=[];
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??'/tmp/chromium',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--in-process-gpu','--no-zygote','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const results={};
  for(const mode of ['before','after']){
    const page=await browser.newPage({viewport:{width:520,height:400}});page.on('pageerror',error=>errors.push(String(error)));
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+mode);await page.waitForFunction(()=>typeof window.run==='function');
    results[mode]=await page.evaluate(()=>window.run());await page.close();
  }
  assert.deepEqual(errors,[]);
  assert.equal(results.before.samples.length,15);assert.equal(results.after.samples.length,15);
  for(let i=0;i<15;i++){
    const a=results.before.samples[i],b=results.after.samples[i];assert.equal(b.id,a.id);assert.equal(b.sha256,a.sha256,`Changed pixels: ${b.id}`);
    assert.deepEqual(b.bodyRenders,a.bodyRenders,`Skipped body animation: ${b.id}`);
    assert.deepEqual(b.updates,a.updates,`Changed upload admission: ${b.id}`);
    assert.ok(a.events.some(event=>event.kind==='upload'&&event.inPass),`Baseline upload belongs to a pass: ${a.id}`);
    assert.ok(b.events.every(event=>event.kind!=='upload'||!event.inPass),`Upload must precede all 3D passes: ${b.id}`);
    assert.equal(b.events.filter(event=>event.kind==='pass').length,a.events.filter(event=>event.kind==='pass').length,`Changed render pass count: ${b.id}`);
  }
  const count=(sample,kind)=>sample.updates.filter(v=>v.kind===kind).reduce((sum,v)=>sum+v.count,0);
  const skipped=['visible-first','visible-moving-lenses','thermal','electro','predtech','visible-again'];
  for(const sample of results.after.samples){
    const remoteAbsent=['remote-outside-frustum','remote-hidden'].includes(sample.id);
    assert.equal(count(sample,'body'),remoteAbsent?1:2);
    assert.equal(count(sample,'optics'),skipped.includes(sample.id)||sample.id==='flash-off'||remoteAbsent?0:2,`Optics admission: ${sample.id}`);
  }
  for(const value of Object.values(results)){assert.equal(value.resources.resources,0);assert.ok(value.textures.every(v=>v.disposed===1));assert.ok(value.painterCanvases.every(v=>v.every(n=>n===1)));}
  const totals=Object.fromEntries(Object.entries(results).map(([mode,value])=>[mode,{body:value.samples.reduce((sum,v)=>sum+count(v,'body'),0),optics:value.samples.reduce((sum,v)=>sum+count(v,'optics'),0)}]));
  assert.deepEqual(totals.after,totals.before,'Every sampled texture is still uploaded exactly once');
  for(const value of Object.values(results)){assert.equal(value.contextLoss.uploadsWhileLost,0);assert.equal(value.contextLoss.uploadsAfterRestore,4);}
  assert.equal(results.after.contextLoss.restoredHash,results.before.contextLoss.restoredHash,'Same recovered RGBA framebuffer');
  await mkdir(out,{recursive:true});
  for(const [mode,value]of Object.entries(results)){await writeFile(resolve(out,mode+'.png'),Buffer.from(value.screenshot.split(',')[1],'base64'));delete value.screenshot;}
  const report={status:'PASS',baseCommit:base,productionChange:scenePath,sourceSha256:{before:bundles.before.sources,after:bundles.after.sources},
    fixtureSha256:hash(fixture),observerSha256:hash(observer),runnerSha256:hash(await readFile(fileURLToPath(import.meta.url))),
    chromium:browser.version(),pixelPairs:15,totals,errors,results,
    scope:'Real production scene and locked Three renderer with explicit geometric pattern canvases. No native artwork or audio/network fixture.',
    timingConfiguration:{order:['before','after'],states:['visible','cloaked-with-optics'],warmupPerState:2,samplesPerState:6,readbackDuringWindow:false},
    limits:['Upload callbacks count actual Three texture updates, not GPU duration or FPS.','Short CPU duration windows belong only to this small renderer fixture; they are not end-to-end network measurements or hardware performance certification.','These tests do not close the V274 receiver13 and multiclient21 gates.','Pattern canvases isolate upload order, clipping and optical sampling; no artistic 1:1 claim.']};
  await writeFile(resolve(out,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({status:'PASS',pixelPairs:15,totals,output:out}));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
