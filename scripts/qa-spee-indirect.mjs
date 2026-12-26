/** Validate drawIndirect through the actual WebGPU surface → WebGL composition.
 * SPEE_GPU=physical refuses software adapters, SPEE_GPU=off checks fallback. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
const mode=process.env.SPEE_GPU??'software';
assert.ok(['software','physical','off'].includes(mode));
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * as T from 'three';
    export {IndirectStars} from './app/game/spee/VisibilityStars.ts';`},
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
  const stars=JSON.parse(await readFile('public/game/spee/earth/stars.json','utf8')).data;
  const result=await page.evaluate(async({mode,stars})=>{
    const {T,IndirectStars}=window.visibilityTest;
    const adapter=await navigator.gpu?.requestAdapter();
    const info=adapter?.info;
    const driver={vendor:info?.vendor,architecture:info?.architecture,description:info?.description,
      fallback:info?.isFallbackAdapter??adapter?.isFallbackAdapter};
    if(mode!=='off'&&!adapter)throw Error('WebGPU unavailable');
    if(mode==='physical'&&(!info?.vendor||driver.fallback!==false||/swiftshader|llvmpipe|software/i.test(JSON.stringify(driver)))){
      throw Error('A physical GPU is required. Adapter reported '+JSON.stringify(driver));
    }
    const r=new T.WebGLRenderer({stencil:true,antialias:true}),gl=r.getContext();
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    driver.webgl=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
    r.setSize(512,256);document.body.appendChild(r.domElement);
    const c=new T.PerspectiveCamera(60,2,.075,1550000),scene=new T.Scene();
    const next=()=>new Promise(requestAnimationFrame);
    const run=async rays=>{
      const pass=new IndirectStars(mode==='software'),geo=new T.BufferGeometry();
      scene.add(pass.mesh);
      const positions=rays.flatMap(([x,y,z])=>new T.Vector3(x,y,z).normalize().toArray());
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('mag',new T.Float32BufferAttribute(rays.map(ray=>ray[3]),1));
      const values={starFrame:new T.Matrix3(),localFrame:new T.Matrix3(),eye:new T.Vector3(0,0,-1.1),eyeNorm:.21,
        solar:new T.Vector3(1,0,0),lunar:new T.Vector3(0,1,0),pixelRatio:1,flatten:1.003,exposure:1};
      const source=new T.Points(geo,new T.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(values)
        .map(([k,value])=>[k,{value}]))}));
      const draw=(budget=18*1048576)=>{
        c.updateMatrixWorld();pass.update(r,c,source,budget);r.render(scene,c);
        const error=gl.getError();if(error!==0)throw Error('WebGL error '+error);
        if(pass.stats.active===source.material.visible)throw Error('Missing or duplicated sky');
      };
      draw();
      if(mode==='off'){
        await next();draw();
        if(!source.material.visible||pass.stats.draws)throw Error('Missing WebGL fallback');
        pass.dispose();geo.dispose();source.material.dispose();
        return;
      }
      for(let i=0;i<180&&!pass.stats.active&&!pass.stats.failures;i++){await next();if(pass.gpu)draw();}
      if(!pass.stats.active)throw Error('No indirect draw '+JSON.stringify(pass.stats));
      const pixels=new Uint8Array(512*256*4);
      const sample=()=>{
        // Only this fixture reads back pixels and the GPU-written indirect count.
        gl.readPixels(0,0,512,256,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let lit=0,above=0;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i]>10){lit++;above+=Number(i>=pixels.length/2);}
        return {lit,above};
      };
      const coverage=sample();
      const d=pass.device;
      const read=d.createBuffer({size:16,usage:1|8});
      const cmd=d.createCommandEncoder();
      cmd.copyBufferToBuffer(pass.gpu.args,0,read,0,16);d.queue.submit([cmd.finish()]);
      await read.mapAsync(1);
      const args=Array.from(new Uint32Array(read.getMappedRange()));
      read.unmap();read.destroy();
      const times=[];
      if(rays.length>100){
        for(let i=0;i<42;i++){
          await next();c.rotation.y=i*.012;
          draw();draw();
          await d.queue.onSubmittedWorkDone();
          while(pass.stats.inFlight)await new Promise(r=>setTimeout(r,1));
          draw();
          if(!pass.stats.active)throw Error('No composited star layer');
          if(i>=6)times.push(pass.stats.latencyMs);
        }
        times.sort((a,b)=>a-b);
      }
      const stats={...pass.stats};
      draw(32);
      if(!source.material.visible||pass.mesh.visible)throw Error('Budget fallback failed');
      r.setSize(300,180);
      await next();draw();draw();
      while(pass.stats.inFlight)await new Promise(r=>setTimeout(r,1));
      draw();
      if(!pass.mesh.visible||pass.stats.bytes>=stats.bytes)throw Error('Resize failed');
      source.visible=false;
      for(let i=0;i<62;i++)pass.update(r,c,source,18*1048576);
      if(pass.stats.bytes>32*rays.length+208)throw Error('Surface held after leaving orbit');
      pass.dispose();pass.dispose();geo.dispose();source.material.dispose();
      r.setSize(512,256);c.rotation.y=0;
      if(r.info.memory.textures!==0||pass.stats.bytes!==0)throw Error('Sky leaked');
      return {args,coverage,stats,medianMs:times[18],p95Ms:times[34]};
    };
    const probes=await run([[.32,.4,-1,1],[0,0,1,1],[3,0,-1,1]]);
    const rad=Math.PI/180;
    const catalog=mode==='off'?null:await run(stars.map(([mag,a,b])=>
      [Math.cos(b*rad)*Math.cos(a*rad),Math.cos(b*rad)*Math.sin(a*rad),Math.sin(b*rad),mag]));
    r.dispose();
    return {driver,probes,catalog};
  },{mode,stars});
  console.log(JSON.stringify(result,null,2));
  assert.deepEqual(errors,[]);
  if(mode!=='off'){
    assert.deepEqual(result.probes.args,[6,1,0,0]);
    assert.ok(result.probes.coverage.lit>0&&result.probes.coverage.lit===result.probes.coverage.above);
    assert.ok(result.catalog.args[1]>100&&result.catalog.args[1]<stars.length&&result.catalog.coverage.lit>100);
    assert.equal(result.catalog.stats.failures,0);
  }
}finally{await browser.close();}
