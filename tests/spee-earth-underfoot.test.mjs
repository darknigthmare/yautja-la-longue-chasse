import test from 'node:test';
import assert from 'node:assert/strict';
import {playMedia,executablePath} from './helpers/spee-media-offline.mjs';
import atlas from '../app/game/spee/data/sols.json' with {type:'json'};

test('SPEE · les matières de sol et les touffes bougent indépendamment sur le même relief sans réseau',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const pages=atlas.files.map(p=>({path:p.file,type:'image/webp'}));
  const {page,verify}=await playMedia(t,pages,`
    import * as T from 'three';
    import {GroundRing,tangent} from './app/game/spee/planetGrid.ts';
    import {EarthGrass} from './app/game/spee/EarthGrass.ts';
    import {EarthBeds} from './app/game/spee/EarthBeds.ts';
    import {soilShader} from './app/game/spee/planetSoil.ts';
    const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,alpha:true,antialias:true});
    renderer.setSize(300,192);
    document.body.appendChild(renderer.domElement);
    const gl=renderer.getContext();
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,300/192,.03,160);
    const light=new T.DirectionalLight(0xfff3dd,2.4);
    light.position.set(-2.8,4,1.3);
    scene.add(light,new T.HemisphereLight(0xfffdfb,0xcdab98,1.31));
    const blank=new T.DataTexture(new Uint8Array(4),1,1);
    blank.needsUpdate=true;
    const floor=soilShader(blank,new T.Vector2()),u=floor.uniforms;
    const chart=tangent(48,66),ring=new GroundRing(.5,floor);
    ring.update(chart,0,0,true);
    const pos=ring.geometry.attributes.position.array.slice(),level=chart.project(0,0).y;
    const maps=new EarthBeds(floor),grass=new EarthGrass();
    scene.add(ring.mesh,grass.root);
    u.sunlight.value.copy(light.position).normalize();
    u.earthBasis.value.copy(chart.matrix);
    u.heightScale.value=.5;
    camera.position.set(0,level+1.91,0);camera.lookAt(0,level,-1.47);
    camera.updateMatrixWorld(true);
    const out=new Uint8Array(300*192*4);
    function draw(){
      renderer.render(scene,camera);
      gl.readPixels(0,0,300,192,gl.RGBA,gl.UNSIGNED_BYTE,out);
      if(gl.getError()!==0)throw Error('WebGL');
      let area=0,hash=17;
      for(let i=0;i<out.length;i+=4){
        area+=Number(out[i+3]!==0);
        hash=Math.imul(65599,hash)^out[i]^(out[i+1]<<8)^(out[i+2]<<16);
      }
      if(area<300*192*.92)throw Error('Sol incomplet '+area);
      return hash;
    }
    const before=draw(),count=renderer.info.memory.textures;
    window.ground=async id=>{
      const flags=ring.geometry.getAttribute('soilFlags');
      for(let i=0;i<flags.count;i++)flags.setX(i,id/255);
      flags.needsUpdate=true;
      const start=performance.now();
      while(!maps.status().ids.includes(id)){
        maps.draw([id],id%3===0?1:3,.1);
        if(maps.status().errors||performance.now()-start>12000)throw Error('Sol '+id+' '+JSON.stringify(maps.status()));
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
      for(let i=0;i<7;i++)maps.draw([id],id%3===0?1:3,.1);
      const full=draw();
      return {id,before,full,stable:draw()===full,delta:renderer.info.memory.textures-count};
    };
    window.leave=()=>{
      const terrain=draw();
      grass.reach=30;
      grass.update(chart,0,0,1.9,10,false,true);
      const walker=draw();
      grass.update(chart,0,0,1.9,11,false,true);
      const breeze=draw();
      grass.update(chart,0,0,1.9,12,true,true);
      const hidden=draw();
      const unchanged=pos.every((p,i)=>ring.geometry.attributes.position.array[i]===p);
      grass.dispose();maps.dispose();
      const after=renderer.info.memory.textures-count;
      ring.dispose();floor.dispose();blank.dispose();renderer.dispose();
      return {terrain,walker,breeze,hidden,unchanged,after};
    };
  `);
  await page.waitForFunction(()=>typeof window.ground==='function');
  const seen=new Set();
  for(const p of atlas.files){
    const r=await page.evaluate(id=>window.ground(id),p.id);
    assert.notEqual(r.before,r.full,p.name);assert.equal(r.stable,true);
    assert.equal(r.delta,1);
    seen.add(r.full);
  }
  assert.equal(seen.size,atlas.files.length);
  const end=await page.evaluate(()=>window.leave());
  assert.notEqual(end.walker,end.terrain);assert.notEqual(end.breeze,end.walker);
  assert.equal(end.hidden,end.terrain);assert.equal(end.unchanged,true);assert.equal(end.after,0);
  verify();
});
