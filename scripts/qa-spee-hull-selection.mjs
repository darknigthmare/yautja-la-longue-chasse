// node scripts/qa-spee-hull-selection.mjs [--html > /tmp/coques.html]
// Une scène WebGL réelle, sans serveur, texture importée ni capture sur disque.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game',import.meta.url)),contents:`
    import * as T from 'three';
    import {FLAGSHIP_HULL_IDS} from './systems/flagshipHulls';
    import {createSpeeState,step,act,neutral} from './spee/simulation';
    import {expeditionHull} from './spee/hull';
    import {createShip,setShipFlying} from './spee/models';
    import {bayPose} from './spee/launch';
    import {Hangar} from './spee/Hangar';
    import {Cockpit} from './spee/Cockpit';

    const renderer=new T.WebGLRenderer({antialias:true});
    const gl=renderer.getContext(),camera=new T.PerspectiveCamera(64,16/9,.04,300);
    function size(w,h){
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    }
    function draw(scene){
      renderer.render(scene,camera);
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
      return pixels;
    }
    function compare(scene,target,title){
      // Mesurer la contribution de la coque ou de l'écran sur le framebuffer,
      // pas seulement la présence de la pièce dans le graphe Three.
      if(!target.visible)throw Error(target.name+' invisible');
      target.visible=false;const before=draw(scene);
      target.visible=true;const after=draw(scene);
      let visible=0;
      for(let i=0;i<after.length;i+=4){
        const delta=Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2]);
        if(delta>18)visible++;
      }
      const figure=document.createElement('figure'),canvas=document.createElement('canvas');
      canvas.width=gl.drawingBufferWidth;canvas.height=gl.drawingBufferHeight;
      canvas.getContext('2d').drawImage(renderer.domElement,0,0);
      const caption=document.createElement('figcaption');caption.textContent=title;
      figure.append(canvas,caption);document.body.append(figure);
      return visible;
    }
    window.results=FLAGSHIP_HULL_IDS.map(id=>{
      const s=createSpeeState(id),spec=expeditionHull(s),scene=new T.Scene();
      const bay=new Hangar(scene,{},spec),ship=createShip(false,spec);
      scene.background=new T.Color(0x030916);scene.add(ship);
      // Ciel désactivé dans departure : ni Orbit ni son chargeur de tuiles.
      bay.departure(0,1,false,1);bay.update(0,s.epoch,{lat:0,lon:0});
      setShipFlying(ship,false,false,true,bayPose(0));
      size(960,540);camera.fov=50;camera.updateProjectionMatrix();
      camera.position.set(8.1,5.9,11.8);camera.lookAt(0,spec.dimensions.height*.44,0);
      const hull=compare(scene,ship,spec.label+' · hangar');
      const cockpit=new Cockpit(ship,spec);
      for(let i=0;i<240;i++)step(s,{...neutral(),forward:1});
      act(s,'interact');
      if(s.phase!=='cockpit')throw Error(id+' : siège non atteint');
      for(let i=0;i<100;i++)step(s,neutral());
      camera.fov=64;
      const screen=ship.getObjectByName('flight-display');
      const profile=ship.getObjectByName('pilot-canopy');
      const panels=[[960,540],[390,844]].map(([w,h])=>{
        size(w,h);
        cockpit.update(s,camera.aspect,true,undefined,undefined,camera);
        const count=compare(scene,screen,spec.label+' · cockpit '+w+' × '+h);
        const position=screen.geometry.attributes.position;
        for(let i=0;i<position.count;i++){
          const v=screen.localToWorld(new T.Vector3().fromBufferAttribute(position,i)).project(camera);
          if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>=1)throw Error('Écran hors champ : '+id);
        }
        return count;
      });
      const eye=spec.anchors.pilotEye;
      const offset=camera.position.distanceTo(new T.Vector3(eye.x,eye.y+spec.dimensions.height/2,eye.z));
      const result={id,hull,panels,offset,profile:profile.children[0].geometry.attributes.position.count};
      cockpit.dispose();bay.dispose();
      ship.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      return result;
    });
    renderer.dispose();
  `},bundle:true,write:false,platform:'browser',format:'iife',minify:true,
});
const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><title>SPEE · Coques de chasse</title>
<style>body{display:grid;grid-template-columns:1fr 1fr .26fr;gap:12px;background:#070d12;color:#d7edef;font:14px system-ui}
figure{margin:0}canvas{width:100%;display:block}figcaption{margin:.5em 0}</style>
<body><script>${outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`;
const browser=await chromium.launch();
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1600,height:1080}});
  const errors=[],requests=[];
  page.on('request',request=>requests.push(request.url()));
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.setContent(html);
  const results=await page.evaluate(()=>window.results);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  assert.equal(results.length,4);
  for(const {id,hull,panels,offset} of results){
    assert.ok(hull>5000&&panels.every(n=>n>3000),`${id} : surface visible ${hull} / ${panels}`);
    assert.ok(offset<1e-6,id+' : mauvaise position du pilote');
  }
  assert.equal(new Set(results.map(r=>r.profile)).size,4,'quatre cadres de cockpit différents');
  if(process.argv.includes('--html'))process.stdout.write(html);
  else console.log('SPEE hors ligne · pixels modifiés, écart œil (m), sommets du cadre',results,{requests,errors});
}finally{await browser.close();}
