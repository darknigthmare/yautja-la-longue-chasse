/** Compare the same native query pass with/without an eligible depth buffer. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * as T from 'three';
    export {VisibilityDepth} from './app/game/spee/VisibilityDepth';
    export {VisibilityPass} from './app/game/spee/VisibilityPass';`},
  bundle:true,format:'iife',globalName:'visibilityTest',write:false,
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',e=>{if(e.type()==='error'||/GL_INVALID|WebGL: INVALID|Shader Error/.test(e.text()))errors.push(e.text());});
  await page.route('http://localhost/',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto('http://localhost/');
  await page.addScriptTag({content:outputFiles[0].text});
  const sample=(stencil,antialias)=>page.evaluate(async({stencil,antialias,bench})=>{
    const {T,VisibilityPass}=window.visibilityTest;
    const renderer=new T.WebGLRenderer({stencil,antialias,alpha:false}),scene=new T.Scene();
    const camera=new T.PerspectiveCamera(60,493/251,.075,1550000);
    renderer.setSize(493,251);
    document.body.append(renderer.domElement);
    const pass=new VisibilityPass(renderer),gl=renderer.getContext();
    const geometry=new T.BoxGeometry(2.95,6,.1),material=new T.MeshBasicMaterial();
    for(const sign of [-1,1]){
      const wall=new T.Mesh(geometry,material);
      wall.position.set(1.525*sign,0,-6);
      scene.add(wall);
    }
    const box=(x,y,z)=>new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(.26,.26,.26));
    const boxes=[box(0,0,-18),box(.7,0,-4),box(17,0,-16)];
    for(let i=0;i<80;i++)boxes.push(box(13+i%4,(i%11)-5,-18));
    const firstHidden=boxes.length;
    for(let i=0;i<10;i++)boxes.push(box(i%2?-4:4,Math.floor(i/2)-2,-18));
    let queries=0,spared=0,hidden=0,confirmed=0,maxPending=0,culled=0;
    const draw=()=>{
      camera.updateMatrixWorld();
      pass.begin(camera,true,1,1/60);
      const visible=boxes.map(bounds=>pass.visible(bounds,bounds));
      renderer.render(scene,camera);
      const before=renderer.info.render.calls;
      pass.end();
      if(renderer.getRenderTarget()!==null||!renderer.autoClear||!renderer.info.autoReset||
         renderer.info.render.calls<before)throw Error('État de rendu modifié');
      gl.flush();
      if(gl.getError()!==0)throw Error('Erreur GL');
      return visible;
    };
    const next=()=>new Promise(requestAnimationFrame);
    const start=performance.now();
    for(let frame=0;frame<52;frame++){
      const flags=draw();
      if(flags.slice(0,firstHidden).some(x=>!x))throw Error('Masquage devant le mur ou dans sa fente');
      const n=flags.slice(firstHidden).filter(x=>!x).length;
      if(frame===0&&n)throw Error('Rejet à froid');
      hidden=Math.max(hidden,n);culled+=n;
      queries+=pass.stats.queries;spared+=pass.stats.spared;
      confirmed=Math.max(confirmed,pass.stats.confirmed);
      maxPending=Math.max(maxPending,pass.stats.pending);
      await next();
    }
    const stats={...pass.stats.depth,timing:{...pass.stats.depth.timing}};
    const elapsed=performance.now()-start;
    const changed=boxes[firstHidden];
    changed.translate(new T.Vector3(-10,0,0));
    if(!draw()[firstHidden])throw Error('Rejet après déplacement');
    camera.fov=65;camera.updateProjectionMatrix();
    if(!draw().every(Boolean))throw Error('Rejet après changement de focale');
    camera.rotation.y=Math.PI;
    if(draw().some(Boolean))throw Error('Demi-tour ignoré');
    camera.rotation.y=0;
    if(!draw().every(Boolean))throw Error('Rejet au retour');
    // Invalidate while the asynchronous mask is still in flight, then
    // verify that an empty view cannot inherit a negative.
    for(let i=0;i<3;i++)draw();
    pass.invalidate();scene.clear();renderer.setSize(320,180);
    for(let i=0;i<16;i++){
      if(!draw().every(Boolean))throw Error('Occlusion périmée');
      await next();
    }
    const resizedBytes=pass.stats.depth.bytes;
    for(let i=0;i<61;i++)pass.begin(camera,false);
    if(pass.stats.depth.bytes!==0)throw Error('Copie de profondeur conservée hors de la surface');
    if(stencil&&pass.stats.depth.late<1)throw Error('Réponse périmée acceptée');
    pass.dispose();
    if(bench&&stencil&&antialias){
      // QA only. Compare the time to receive a tiny asynchronous strip
      // before/after a D24S8 copy. This duration includes browser scheduling.
      renderer.setSize(1920,1080);
      const depth=new window.visibilityTest.VisibilityDepth(renderer);
      const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const probes=boxes.map(box=>({box}));
      const output=new T.WebGLRenderTarget(probes.length,1,{depthBuffer:false});
      const data=new Uint8Array(probes.length*4);
      renderer.setRenderTarget(output);
      renderer.clear();
      renderer.setRenderTarget(null);
      const baseline=[],withDepth=[];
      for(let i=0;i<10;i++)for(const copy of i%2?[true,false]:[false,true]){
        renderer.render(scene,camera);
        const t=performance.now();
        if(copy){
          await new Promise((resolve,reject)=>{
            if(!depth.submit(gl,clip,probes,resolve))reject(Error('Copie 1080p impossible'));
          });
        }else await renderer.readRenderTargetPixelsAsync(output,0,0,probes.length,1,data);
        if(i>0)(copy?withDepth:baseline).push(performance.now()-t);
      }
      const median=values=>values.sort((a,b)=>a-b)[4];
      stats.measure={emptyMs:median(baseline),depthMs:median(withDepth),bytes:depth.stats.bytes};
      depth.dispose();output.dispose();
    }
    geometry.dispose();material.dispose();
    const textures=renderer.info.memory.textures;
    renderer.dispose();renderer.domElement.remove();
    return {stencil,antialias,queries,spared,hidden,culled,confirmed,maxPending,stats,resizedBytes,textures,elapsed};
  },{stencil,antialias,bench:process.env.SPEE_HIZ_BENCH==='1'});
  const baseline=await sample(false,true);
  console.log('Requêtes seules',baseline);
  assert.equal(baseline.stats.passes,0);
  assert.ok(baseline.queries>0&&baseline.hidden>0);
  for(const msaa of [false,true]){
    const result=await sample(true,msaa);
    console.log('Hi-Z',result);
    assert.deepEqual(errors,[]);
    assert.equal(result.stats.failures,0);
    assert.ok(result.stats.solutions>0&&result.stats.covered>=8&&result.stats.boxes===93);
    assert.equal(result.hidden,10);
    assert.ok(result.culled>=baseline.culled);
    assert.ok(result.confirmed>0&&result.spared>0&&result.queries<baseline.queries);
    assert.ok(result.resizedBytes>0&&result.resizedBytes<result.stats.bytes);
    assert.ok(result.maxPending<=18);
    assert.equal(result.textures,0);
  }
}finally{await browser.close();}
