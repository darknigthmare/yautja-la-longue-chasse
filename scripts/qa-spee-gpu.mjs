/** Validate asynchronous queries and fallback on the same million bounds. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
const gpu=process.env.SPEE_TEST_WEBGPU==='1';
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * as T from 'three';
    export {VisibilityPass} from './app/game/spee/VisibilityPass';
    export {FrustumBatch} from './app/game/spee/FrustumBatch';`},
  bundle:true,format:'iife',globalName:'visibilityTest',write:false,
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader',
    ...(gpu?['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-angle=vulkan','--use-vulkan=swiftshader']:['--disable-webgpu'])]});
try{
  const page=await browser.newPage({offline:true});
  await page.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto('http://localhost/');
  await page.addScriptTag({content:outputFiles[0].text});
  const data=await page.evaluate(async gpu=>{
    const {T,FrustumBatch,VisibilityPass}=window.visibilityTest;
    const renderer=new T.WebGLRenderer(),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,500);
    renderer.setSize(300,300);document.body.append(renderer.domElement);
    const wall=new T.Mesh(new T.BoxGeometry(6,6,.1),new T.MeshBasicMaterial());
    wall.position.z=-6;scene.add(wall);
    const pass=new VisibilityPass(renderer),gl=renderer.getContext();
    const boxes=[[0,0,-12],[10,0,-20],[0,0,20],[0,0,-4]].map(([x,y,z])=>
      new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(.5,.5,.5)));
    const sample=(depth=true)=>{
      camera.updateMatrixWorld();pass.begin(camera,depth);
      const visible=boxes.map(box=>pass.visible(box,box));
      renderer.render(scene,camera);pass.end();gl.flush();return visible;
    };
    const cold=sample();let hidden=0,submitted=0;
    for(let i=0;i<32;i++){
      await new Promise(requestAnimationFrame);
      const flags=sample();
      if(!flags[0])hidden++;
      if(!flags[1]||flags[2]||!flags[3])throw Error('Rejet incorrect');
      submitted+=pass.stats.queries;
    }
    camera.rotation.y=Math.PI;const reverse=sample();
    camera.rotation.y=0;camera.position.x=.2;const moved=sample();
    const noDepth=sample(false);const error=gl.getError();
    pass.dispose();wall.geometry.dispose();wall.material.dispose();renderer.dispose();
    const count=1_000_000,xyzr=new Float32Array(count*4),world=new T.Matrix4(),batch=new FrustumBatch();
    for(let i=0;i<count;i++){
      xyzr[4*i]=i%31-15;xyzr[4*i+1]=i%17-8;xyzr[4*i+2]=i%2?100:-100;xyzr[4*i+3]=.1;
    }
    const mask=(revision=1)=>batch.mask(camera,world,xyzr,count,revision);
    const start=performance.now();let flags=mask();
    while(gpu&&batch.stats.mode!=='WebGPU'&&performance.now()-start<10000){
      await new Promise(requestAnimationFrame);flags=mask();
    }
    const stats={...batch.stats};let mismatch=0;
    for(let i=0;i<count;i++)if(flags[i]!==1-i%2)mismatch++;
    camera.rotation.y=Math.PI;camera.updateMatrixWorld();
    const turn=[...mask().subarray(0,2)];
    xyzr[2]=100;
    const changed=mask(2)[0];batch.dispose();
    return {cold,hidden,submitted,reverse,moved,noDepth,error,stats,mismatch,turn,changed};
  },gpu);
  console.log(JSON.stringify(data,null,2));
  assert.deepEqual(data.cold,[true,true,false,true]);
  assert.ok(data.hidden>0&&data.submitted>0);
  assert.deepEqual(data.reverse,[false,false,true,false]);
  assert.deepEqual(data.moved,data.cold);assert.deepEqual(data.noDepth,data.cold);
  assert.equal(data.error,0);assert.equal(data.stats.mode,gpu?'WebGPU':'CPU');
  assert.equal(data.stats.visible,500000);assert.equal(data.mismatch,0);
  assert.deepEqual(data.turn,[0,1]);assert.equal(data.changed,1);
}finally{await browser.close();}
