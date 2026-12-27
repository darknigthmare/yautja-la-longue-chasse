/** Validate drawIndirect through the actual WebGPU surface → WebGL composition.
 * SPEE_GPU=physical refuses software adapters, SPEE_GPU=off checks fallback. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
const samples=Number(process.env.SPEE_SAMPLES??36);
assert.ok(Number.isInteger(samples)&&samples>=4&&samples<=120);
const mode=process.env.SPEE_GPU??'software';
const profile=process.env.SPEE_PROFILE??'probe';
const bench=process.env.SPEE_BENCH??'probe';
assert.ok(['probe','smoke','full'].includes(bench));
if(bench==='full')assert.ok(mode==='physical'&&profile!=='probe','Full measurement requires physical GPU and a resolution profile');
const sizes={probe:[389,192,32],low:[1280,720,36],standard:[1920,1080,72],high:[2560,1440,128]};
assert.ok(Object.hasOwn(sizes,profile));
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
    :['--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--use-vulkan=swiftshader',
      '--use-angle=swiftshader','--enable-features=Vulkan,UseSkiaRenderer,WebGPUService','--enable-gpu-rasterization','--disable-vulkan-surface'])]});
try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'||/GL_INVALID|WebGL: INVALID|Shader Error|validation error/i.test(e.text()))errors.push(e.text());});
  await page.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto('http://localhost/');
  await page.addScriptTag({content:outputFiles[0].text});
  const result=await page.evaluate(async({mode,samples,profile,size,bench})=>{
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
    const [w,h,mib]=size;
    r.setSize(w,h);document.body.appendChild(r.domElement);
    const c=new T.PerspectiveCamera(60,w/h,.075,1550000),scene=new T.Scene();
    scene.fog=new T.FogExp2(0xaccfe4,.0008);
    const lights={key:new T.DirectionalLight(0xffecc8,2),fill:new T.DirectionalLight(0x88aaee,.6),
      ambient:new T.HemisphereLight(0xbde2ff,0xd3c174,1)};
    lights.key.position.set(0,.1,1).normalize();
    lights.fill.position.set(.1,.2,1).normalize();
    const pass=new IndirectSurface(mode==='software'),set={buildings:[],trees:[],creatures:[],traffic:[],quays:[],pasture:[]};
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
    const update=(budget=mib*1048576)=>{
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
    const probes=[85,174,195,301].map(u=>probe(Math.round(w/2+(u-194.5)*h/192)));
    check(probes[0][0]>140&&probes[1][1]>140&&probes[2].every(x=>x>200)&&probes[3][2]>140,'colour/depth '+JSON.stringify(probes));
    const error=composited.reduce((sum,x,i)=>sum+Math.abs(x-direct[i]),0)/direct.length;
    check(error<1.6,'image error '+error+' probes '+JSON.stringify(probes));
    const before={...pass.stats};
    check(before.imports===1&&before.ram<16384,'unexpected raster copy');
    update();draw();check(pass.stats.imports===before.imports,'repeated import of a cached view');
    c.rotation.y=1.6;update();draw();check(!pass.stats.active,'stale camera');
    c.rotation.y=0;update();await wait();
    f.setMatrixAt(0,new T.Matrix4().makeTranslation(3,0,-78));
    update();draw();check(!pass.stats.active,'stale animal pose');
    await wait();check(pass.stats.uploads===before.uploads,'unnecessary geometry upload');
    update(4);draw();check(!pass.stats.active&&!pass.stats.bytes,'budget');
    r.setSize(299,150);update();await wait();
    check(pass.stats.bytes<before.bytes,'resize');
    for(let i=0;i<64;i++){pass.update(r,c,lights,{buildings:[],trees:[],creatures:[],traffic:[],quays:[],pasture:[]},time,4096000);}
    check(pass.stats.bytes===0&&pass.stats.ram===0,'evict');
    r.setSize(w,h);
    // Dense run, with unchanged geometry and moving instances.
    for(let i=0;i<32;i++)add('buildings',0x887766,i-16,15);
    add('trees',0x117742,8,960);add('creatures',0x894122,15,128);
    const times=[],frames=[],native=[],uploads=[],complete=[];
    const measure=fn=>{const t=performance.now();fn();gl.finish();return performance.now()-t;};
    for(let i=0;i<samples+6;i++){
      pass.mesh.visible=false;
      native.push(measure(()=>r.render(scene,c)));
      const calls=r.info.render.calls;
      f.setMatrixAt(0,new T.Matrix4().makeTranslation(4+i*.1,0,-78));f.instanceMatrix.needsUpdate=true;
      time+=.1;
      const start=performance.now();
      update();await wait();
      const elapsed=performance.now()-start;
      const directCalls=calls,indirectCalls=r.info.render.calls;
      check(indirectCalls<directCalls,'no draw consolidation');
      update();
      const ms=measure(draw);
      if(i>=6){times.push(pass.stats.latencyMs);uploads.push(pass.stats.importMs);complete.push(elapsed);frames.push(ms);}
    }
    const quantiles=list=>{
      list.sort((a,b)=>a-b);
      const at=q=>list[Math.floor(list.length*q)];
      return {p50:at(.5),p95:at(.95),p99:at(.99)};
    };
    const dense={samples,args:await args(),...pass.stats,sourceBatches:Object.values(set).flat().length,draws:r.info.render.calls,
      queueMs:quantiles(times),importMs:quantiles(uploads),firstFrameMs:quantiles(complete),
      reusedFrameMs:quantiles(frames),directFrameMs:quantiles(native.slice(6))};
    // Real-time protocol, without gl.finish or a wait for a particular GPU
    // result. Alternate stopped and turning cameras to exercise fallbacks.
    const runs=[];
    if(bench!=='probe'){
      const warmup=bench==='full'?30000:300,duration=warmup*4;
      for(let rep=0;rep<3;rep++){
        let now=performance.now(),previous=now,composited=0;
        const begin=now+warmup,stop=begin+duration;
        const intervals=[],cpu=[],calls=[];
        while(now<stop){
          await next();now=performance.now();
          const dt=now-previous;previous=now;
          const phase=(now-begin)/duration*8;
          c.rotation.y=phase%2>=1?.26*Math.sin(phase*Math.PI*2):0;
          c.updateMatrixWorld();
          time+=Math.min(.1,dt/1000);
          f.setMatrixAt(0,new T.Matrix4().makeTranslation(4+Math.sin(time),0,-78));
          f.instanceMatrix.needsUpdate=true;
          pass.update(r,c,lights,set,time,mib*1048576);
          draw();
          if(now-dt<begin)continue;
          intervals.push(dt);cpu.push(performance.now()-now);calls.push(r.info.render.calls);
          if(pass.stats.active)composited++;
        }
        check(intervals.length>0&&pass.stats.failures===0,'no measured frame');
        const elapsedMs=intervals.reduce((sum,v)=>sum+v,0);
        runs.push({warmup,duration,elapsedMs,frames:intervals.length,fps:1000*intervals.length/elapsedMs,
          over50ms:intervals.filter(v=>v>50).length,composited,frameMs:quantiles(intervals),
          submitMs:quantiles(cpu),calls:quantiles(calls)});
      }
      c.rotation.y=0;c.updateMatrixWorld();
      // Release any latent submissions before the static parity case.
      for(let i=0;i<121;i++)pass.update(r,c,lights,set,time,0);
    }
    // Keep an identical 37-batch comparison above. Exercise all six
    // families together on a second real draw, including vehicle emission.
    for(const list of Object.values(set)){
      for(const m of list){
        m.removeFromParent();m.geometry.dispose();m.material.dispose();m.dispose();
      }
      list.length=0;
    }
    // Disjoint silhouettes and zero wind for parity with the fixture's
    // undeformed WebGL boxes. The dense benchmark uses animated gusts.
    add('buildings',0xaa4933,-85,1).material.side=T.DoubleSide;
    add('trees',0x0aaa33,-51,1).material.side=T.DoubleSide;
    add('creatures',0x8197aa,-17,1);
    const fleet=add('traffic',0x663333,17,1);
    fleet.material.emissive.setHex(0x11151a);
    add('quays',0x665533,51,1).material.side=T.DoubleSide;
    add('pasture',0x407850,85,1).material.side=T.DoubleSide;
    time=(95*.13+Math.PI*6)/1.31;
    update();await wait();
    check(Object.keys(set).every(k=>pass.stats[k]===1),'new surface groups');
    const six={args:await args(),...pass.stats};
    check(six.imports>dense.imports&&six.uploads>dense.uploads,'missing fresh atlas');
    pass.mesh.visible=false;
    const merged=pixels();r.render(scene,c);
    const original=pixels();
    six.meanError=merged.reduce((sum,x,i)=>sum+Math.abs(x-original[i]),0)/original.length;
    check(six.meanError<2.1,'composite error on six groups '+six.meanError);
    if(mode==='software'&&driver.fallback){
      const fallback=new IndirectSurface();
      for(let i=0;i<5;i++){
        fallback.update(r,c,lights,set,time,mib*1048576);
        await next();
      }
      check(!fallback.stats.draws&&!fallback.stats.failures&&!fallback.device,'software compositor guard');
      fallback.dispose();
    }
    const device=pass.device;
    device.destroy();await device.lost;await next();
    update();draw();check(!pass.stats.active&&!pass.stats.bytes&&!pass.mesh.visible,'device loss');
    pass.dispose();pass.dispose();
    check(r.info.memory.textures===0,'leaked textures');
    scene.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose();}});
    r.dispose();
    return {driver,profile,size,bench,runs,arguments0,probes,error,before,dense,six};
  },{mode,samples,profile,bench,size:sizes[profile]});
  console.log(JSON.stringify(result,null,2));
  assert.deepEqual(errors,[]);
  if(mode!=='off'){
    assert.deepEqual(result.arguments0,[3,72,0,0]);
    assert.ok(result.dense.args[1]>0&&result.dense.args[1]<result.dense.triangles);
    assert.equal(result.dense.failures,0);
  }
}finally{await browser.close();}
