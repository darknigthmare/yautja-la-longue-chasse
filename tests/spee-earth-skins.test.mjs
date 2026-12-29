import test from 'node:test';
import assert from 'node:assert/strict';
import {skinUrl,regionalFiles} from '../app/game/spee/earthModels.ts';
import {playMedia,executablePath} from './helpers/spee-media-offline.mjs';
const cases=process.env.SPEE_EARTH_ALL==='1'?regionalFiles:
  ['maki-roux','elephant-asie','kangourou-roux','cerf-elaphe','chital','bighorn','loup','koudou'];

test('SPEE · fragments autonomes de la faune, transitions et vision thermique dans Chromium',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const plates=cases.map(name=>({path:skinUrl(name),type:'model/gltf-binary'}));
  const {page,verify}=await playMedia(t,plates,`
    import * as T from 'three';
    import {PlanetFauna} from './app/game/spee/PlanetFauna.ts';
    import shapes from './app/game/spee/data/regionalShapes.json';
    import {surfaceHeight} from './app/game/spee/planetSurface.ts';
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,alpha:true,antialias:true});
    renderer.setSize(300,192);
    document.body.appendChild(renderer.domElement);
    const gl=renderer.getContext();
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,300/192,.005,60);
    // Three keeps the renderer's shared 16 × 16 DFG_LUT after its first PBR draw.
    // Warm it on a disposable mesh before measuring the cost of the herd.
    const probe=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
    probe.position.z=-2;
    scene.add(probe);
    renderer.render(scene,camera);
    scene.remove(probe);
    probe.geometry.dispose();
    probe.material.dispose();
    const baseline={...renderer.info.memory};
    const sun=new T.DirectionalLight(0xffeed3,2.4);
    sun.position.set(1.7,3.8,1.3);
    const rim=new T.DirectionalLight(0xa6c8ff,1.54);
    rim.position.set(-1.3,1.2,-2.1);
    const fauna=new PlanetFauna();
    scene.add(sun,rim,new T.HemisphereLight(0xfffdfb,0xcdab98,1.31),fauna.root);
    const lat=46.41039,lon=6.53217,altitude=surfaceHeight(lat,lon);
    const view={lat,lon,altitude,heading:0,pitch:0,jd:2461000,agl:0,thermal:false,onFoot:true,
      cloak:true,third:false,ship:null,time:1,dt:0,speed:0};
    const colour=new Uint8Array(300*192*4);
    function draw(record,distance,thermal){
      const f={...view,thermal};
      fauna.update(f,{animals:[{...record,distance}],tracks:[]});
      renderer.render(scene,camera);
      gl.readPixels(0,0,300,192,gl.RGBA,gl.UNSIGNED_BYTE,colour);
      let area=0,rgb=0;
      for(let i=0;i<colour.length;i+=4)if(colour[i+3]){
        area++;
        rgb+=colour[i]+2*colour[i+1]+colour[i+2];
      }
      if(gl.getError()!==0||!area)throw Error(record.kind+' · empty or invalid frame');
      return {area,rgb};
    }
    window.runSkin=async name=>{
      const a={id:'2-4-7-0',lat,lon,altitude,species:'deer',kind:name,heading:0,
        scale:1,speed:0,state:'alert'};
      const {lo,hi}=shapes[name],h=hi[1],z=-(lo[2]+hi[2])*.5;
      const d=Math.max(h*1.954,(hi[2]-lo[2])*1.34);
      camera.position.set(d*.912,altitude+h*.62,z-d*.417);
      camera.lookAt(0,altitude+h*.5,z);
      const preview=draw(a,6,false),heatPreview=draw(a,6,true);
      if(!fauna.lod.root.visible)throw Error('Missing local first frame '+name);
      const start=performance.now();
      while(!fauna.herd.kinds.has(name)){
        if(performance.now()-start>16000)throw Error('Missing GLB '+name);
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
      const heat=draw(a,5,true),full=draw(a,5,false);
      if(!fauna.herd.root.visible||fauna.lod.root.visible)throw Error('Invalid swap '+name);
      return {name,preview,heatPreview,full,heat,cached:fauna.herd.size,
        textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries};
    };
    window.releaseSkins=()=>{
      fauna.dispose();
      const {textures,geometries}=renderer.info.memory;
      renderer.dispose();
      return {textures:textures-baseline.textures,geometries:geometries-baseline.geometries};
    };
  `);
  await page.waitForFunction(()=>typeof window.runSkin==='function');
  for(const name of cases){
    const r=await page.evaluate(key=>window.runSkin(key),name);
    assert.ok(r.full.area>400&&r.preview.area>340,JSON.stringify(r));
    assert.ok(Math.abs(r.full.area/r.preview.area-1)<.24,JSON.stringify(r));
    assert.notEqual(r.heat.rgb,r.full.rgb,name);
    assert.notEqual(r.heatPreview.rgb,r.preview.rgb,name);
    assert.ok(r.cached<=12&&r.textures<=52&&r.geometries<=32,JSON.stringify(r));
  }
  const left=await page.evaluate(()=>window.releaseSkins());
  assert.deepEqual(left,{textures:0,geometries:0});
  verify();
});
