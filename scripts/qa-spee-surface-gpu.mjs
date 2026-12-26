/** Validate drawIndirect through the actual WebGPU surface → WebGL composition.
 * SPEE_GPU=physical refuses software adapters, SPEE_GPU=off checks fallback. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
const samples=Number(process.env.SPEE_SAMPLES??36);
assert.ok(Number.isInteger(samples)&&samples>=4&&samples<=120);
const mode=process.env.SPEE_GPU??'software';
assert.ok(['software','physical','off'].includes(mode));
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * as T from 'three';
    export {IndirectSurface} from './app/game/spee/VisibilitySurface.ts';`},
  bundle:true,format:'iife',globalName:'visibilityTest',write:false,
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage',...(mode==='physical'?['--enable-gpu','--disable-software-rasterizer']
    :mode==='off'?['--disable-webgpu','--enable-unsafe-swiftshader']
    :['--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--use-vulkan=swiftshader'])]});
try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'||/GL_INVALID|WebGL: INVALID|Shader Error|validation error/i.test(e.text()))errors.push(e.text());});
  await page.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto('http://localhost/');
  await page.addScriptTag({content:outputFiles[0].text});
  const result=await page.evaluate(async({mode,samples})=>{
    const {T,IndirectSurface}=window.visibilityTest;
    const adapter=await navigator.gpu?.requestAdapter();
    const info=adapter?.info;
    const driver={vendor:info?.vendor,architecture:info?.architecture,description:info?.description,
      fallback:info?.isFallbackAdapter??adapter?.isFallbackAdapter};
    if(mode!=='off'&&!adapter)throw Error('WebGPU unavailable');
    if(mode==='physical'&&(!info?.vendor||driver.fallback!==false||/swiftshader|llvmpipe|software/i.test(JSON.stringify(driver)))){
      throw Error('A physical GPU is required. Adapter reported '+JSON.stringify(driver));
    }
    const r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),gl=r.getContext();
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    driver.webgl=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
    if(mode==='physical'&&/unknown|software|swiftshader|llvmpipe/i.test(driver.webgl))throw Error('Physical WebGL renderer required');
    const w=389,h=192;
    r.setSize(w,h);document.body.appendChild(r.domElement);
    const c=new T.PerspectiveCamera(60,w/h,.075,1550000),scene=new T.Scene();
    scene.fog=new T.FogExp2(0xaccfe4,.0008);
    const lights={key:new T.DirectionalLight(0xffecc8,2),fill:new T.DirectionalLight(0x88aaee,.6),
      ambient:new T.HemisphereLight(0xbde2ff,0xd3c174,1)};
    lights.key.position.set(0,.1,1).normalize();
    lights.fill.position.set(.1,.2,1).normalize();
    const pass=new IndirectSurface(),set={buildings:[],trees:[],creatures:[]};
    scene.add(...Object.values(lights),pass.mesh);
    function add(kind,color,x,n){
      const shape=new T.BoxGeometry(28,38,10),material=new T.MeshLambertMaterial();
      if(kind==='trees')shape.setAttribute('leaf',new T.Float32BufferAttribute(new Float32Array(shape.attributes.position.count).fill(1),1));
      const mesh=new T.InstancedMesh(shape,material,n);
      mesh.frustumCulled=false;
      for(let i=0;i<n;i++){
        const hidden=i%3===2;
        const a=i===0?x:((i%24)-11)*6,b=i===0?0:(Math.floor(i/24)%12-6)*4;
        const m=new T.Matrix4().makeScale(i===0?1:.12,i===0?1:.09,i===0?1:.08);
        m.setPosition(a,b,hidden?80:-95-(i%10));
        mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color));
      }
      set[kind].push(mesh);scene.add(mesh);return mesh;
    }
    const a=add('buildings',0xff0000,-60,3);
    const b=add('trees',0x00ff00,0,3);
    const f=add('creatures',0x0000ff,60,3);
    // A real WebGL occluder in front and another one behind the centre box.
    const block=new T.Mesh(new T.BoxGeometry(4,6,2),new T.MeshBasicMaterial({color:0xffffff}));
    block.position.z=-32;scene.add(block);
    const back=block.clone();back.scale.setScalar(7);back.position.z=-140;scene.add(back);
    const check=(test,msg)=>{if(!test)throw Error(msg+' '+JSON.stringify(pass.stats));};
    const next=()=>new Promise(requestAnimationFrame);
    const pixels=()=>{
      const out=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out);
      check(gl.getError()===0,'GL error');
      return out;
    };
    let time=95*.13/1.31;
    const update=(budget=32*1048576)=>{
      c.updateMatrixWorld();pass.update(r,c,lights,set,time,budget);
      check(pass.mesh.visible===pass.stats.active,'visibility');
      for(const k of Object.keys(set))for(const m of set[k])check(m.visible!==pass.mesh.visible,'missing or duplicate '+k);
    };
    const draw=()=>{
      try{r.render(scene,c);}finally{pass.restore();}
      check(a.visible&&b.visible&&f.visible,'restore');
    };
    const wait=async()=>{
      const deadline=performance.now()+30000;
      while(performance.now()<deadline&&!pass.stats.active&&!pass.stats.failures){
        await next();update();
      }
      check(pass.stats.active,'no surface');draw();
    };
    const args=async()=>{
      // Only this fixture copies the argument buffer back to the CPU.
      const d=pass.device,read=d.createBuffer({size:16,usage:1|8});
      const cmd=d.createCommandEncoder();
      cmd.copyBufferToBuffer(pass.batch.args,0,read,0,16);d.queue.submit([cmd.finish()]);
      await read.mapAsync(1);
      const n=Array.from(new Uint32Array(read.getMappedRange()));
      read.unmap();read.destroy();
      return n;
    };
    update();draw();const direct=pixels();
    update();draw();
    if(mode==='off'){
      await next();update();draw();
      check(!pass.stats.draws&&!pass.stats.active,'WebGL fallback');
      pass.dispose();r.dispose();return {driver};
    }
    await wait();const composited=pixels(),arguments0=await args();
    const probe=u=>Array.from(composited.slice((h/2*w+u)*4,(h/2*w+u)*4+3));
    const probes=[probe(85),probe(174),probe(195),probe(301)];
    check(probes[0][0]>140&&probes[1][1]>140&&probes[2].every(x=>x>200)&&probes[3][2]>140,'colour/depth '+JSON.stringify(probes));
    const error=composited.reduce((sum,x,i)=>sum+Math.abs(x-direct[i]),0)/direct.length;
    check(error<1.6,'image error '+error+' probes '+JSON.stringify(probes));
    const before={...pass.stats};
    c.rotation.y=1.6;update();draw();check(!pass.stats.active,'stale camera');
    c.rotation.y=0;update();await wait();
    f.setMatrixAt(0,new T.Matrix4().makeTranslation(3,0,-78));
    update();draw();check(!pass.stats.active,'stale animal pose');
    await wait();check(pass.stats.uploads===before.uploads,'unnecessary geometry upload');
    update(4);draw();check(!pass.stats.active&&!pass.stats.bytes,'budget');
    r.setSize(299,150);update();await wait();
    check(pass.stats.bytes<before.bytes,'resize');
    for(let i=0;i<64;i++){pass.update(r,c,lights,{buildings:[],trees:[],creatures:[]},time,4096000);}
    check(pass.stats.bytes===0&&pass.stats.ram===0,'evict');
    r.setSize(w,h);
    // Dense run, with unchanged geometry and moving instances.
    for(let i=0;i<32;i++)add('buildings',0x887766,i-16,15);
    add('trees',0x117742,8,960);add('creatures',0x894122,15,128);
    const times=[],frames=[],native=[];
    const measure=fn=>{const t=performance.now();fn();gl.finish();return performance.now()-t;};
    for(let i=0;i<samples+6;i++){
      pass.mesh.visible=false;
      native.push(measure(()=>r.render(scene,c)));
      const calls=r.info.render.calls;
      f.setMatrixAt(0,new T.Matrix4().makeTranslation(4+i*.1,0,-78));
      time+=.1;
      update();await wait();
      const directCalls=calls,indirectCalls=r.info.render.calls;
      check(indirectCalls<directCalls,'no draw consolidation');
      update();
      const ms=measure(draw);
      if(i>=6){times.push(pass.stats.latencyMs);frames.push(ms);}
    }
    const quantiles=list=>{
      list.sort((a,b)=>a-b);
      return {p50:list[Math.floor(samples*.5)],p95:list[Math.floor(samples*.95)]};
    };
    const dense={samples,args:await args(),...pass.stats,sourceBatches:Object.values(set).flat().length,draws:r.info.render.calls,
      transferMs:quantiles(times),reusedFrameMs:quantiles(frames),directFrameMs:quantiles(native.slice(6))};
    const device=pass.device;
    device.destroy();await device.lost;await next();
    update();draw();check(!pass.stats.active&&!pass.stats.bytes&&!pass.mesh.visible,'device loss');
    pass.dispose();pass.dispose();
    check(r.info.memory.textures===0,'leaked textures');
    scene.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose();}});
    r.dispose();
    return {driver,arguments0,probes,error,before,dense};
  },{mode,samples});
  console.log(JSON.stringify(result,null,2));
  assert.deepEqual(errors,[]);
  if(mode!=='off'){
    assert.deepEqual(result.arguments0,[3,72,0,0]);
    assert.ok(result.dense.args[1]>0&&result.dense.args[1]<result.dense.triangles);
    assert.equal(result.dense.failures,0);
  }
}finally{await browser.close();}
