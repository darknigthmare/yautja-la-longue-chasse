/** Regression in the half-resolution pass. A flat floor seen from above
 * alternated dark and light rows on even-sized drawing buffers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));
test('occlusion en WebGL2 · un sol uniforme reste uniforme, même avec une taille impaire',
  {skip:executablePath?false:'Chromium absent'},async t=>{
  const bundle=await build({stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * as T from 'three';
    export {Finish} from './app/game/spee/Finish';
  `},write:false,bundle:true,format:'iife',globalName:'draw',platform:'browser'});
  const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try {
    const page=await browser.newPage(),errors=[];
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-800))});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const rows=await page.evaluate(()=>{
      const {T,Finish}=window.draw;
      const c=new T.PerspectiveCamera(64,1,.08,48000);
      const r=new T.WebGLRenderer({preserveDrawingBuffer:true,alpha:false});
      const scene=new T.Scene(),finish=new Finish();
      const grey=new T.MeshBasicMaterial({color:0x858585,toneMapped:false});
      const floor=new T.Mesh(new T.PlaneGeometry(2000,2000).rotateX(-Math.PI/2),grey);
      // The box is exactly the same colour, so the contact shadow is the
      // only contrast visible in this part of the picture.
      const box=new T.Mesh(new T.BoxGeometry(2,2,2),grey);
      box.position.set(0,1,-3.6);
      scene.add(floor,box);
      const cases=[];
      for(const [w,h,alt,corner] of [[640,368,17,false],[631,363,20,false],[1260,736,15,false],[640,368,3,true]]){
        r.setSize(w,h);c.aspect=w/h;c.position.set(0,alt,0);c.rotation.x=-.52;c.updateProjectionMatrix();c.updateMatrixWorld(true);
        box.visible=corner;
        if(!finish.begin(r,'high'))return null;
        r.render(scene,c);finish.end(r,{camera:c,tier:'high',time:0,lens:false,dry:true,film:0});finish.drop(r);
        const a=new Uint8Array(w*h*4),gl=r.getContext();
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);
        const means=[];
        let darkest=255;
        for(let y=12;y<h*.53;y++){
          let sum=0;
          for(let x=12;x<w-12;x++){
            const light=a[(y*w+x)*4];
            sum+=light;
            darkest=Math.min(darkest,light);
          }
          means.push(sum/(w-24));
        }
        cases.push({w,h,corner,span:Math.max(...means)-Math.min(...means),darkest,error:gl.getError()});
      }
      finish.dispose();r.dispose();return cases;
    });
    assert.deepEqual(errors,[]);
    if(!rows){t.skip('Cible flottante indisponible sur ce pilote');return;}
    for(const a of rows){
      t.diagnostic(JSON.stringify(a));
      assert.equal(a.error,0);
      if(a.corner)assert.ok(a.darkest<124,'le coin du bloc doit rester ombré');
      else assert.ok(a.span<.25 && a.darkest>127,JSON.stringify(a));
    }
  }finally{await browser.close();}
});
