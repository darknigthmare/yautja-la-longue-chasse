/** Actual-input lock witnesses and a separate rendering-only arsenal gallery. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {openLockArsenalHost,sha256} from './qa-fps-lock-arsenal-harness-20261210.mjs';

const host=process.env.FPS_LOCK_HOST??'native',preflight=process.argv.includes('--preflight');
assert.ok(['native','gallery','isles'].includes(host));
const output=process.env.FPS_LOCK_OUTPUT??`production/fps-lock-arsenal-20261210/${host}-${preflight?'preflight':'final'}`;
const qa=await openLockArsenalHost({host,output,preflight}),{page}=qa;
console.log('Technical local route (only while this process runs): '+qa.origin+'/');
const near=(a,b,tolerance=.05)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} differs from ${b} ±${tolerance}`);
function boreError(bore,target){const a=bore.rear,b=bore.muzzle;assert.ok(a&&b);const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);assert.ok(length>.001);return{miss:Math.abs(dx*(target.y-b.y)-dy*(target.x-b.x))/length,forward:(target.x-b.x)*dx+(target.y-b.y)*dy};}
function correlate(view){
  const pose=view.targetingPose;assert.ok(pose);
  const target=pose.phase==='off'?(view.handsAim?{x:view.handsAim.x*view.camera.width,y:view.handsAim.y*view.camera.height}:{x:view.camera.width*.5,y:view.camera.horizon}):pose.aimPixels;
  assert.ok(target);assert.ok(view.bore.length>0,'The native default caster must have its measured bore');
  for(const bore of view.bore){const error=boreError(bore,target);assert.ok(error.miss<1,`Actual projected tube miss ${error.miss}px at ${JSON.stringify(target)}`);assert.ok(error.forward>0);}
  if(pose.phase!=='off'){assert.equal(pose.points.length,3);near(view.handsAim.x,pose.aimNormalized.x,.00001);near(view.handsAim.y,pose.aimNormalized.y,.00001);if(pose.phase==='locked')assert.equal(pose.triangle.length,3);else assert.equal(pose.triangle,null);}
  return{target,bore:view.bore.map(b=>({...b,error:boreError(b,target)}))};
}
function islesCorrelation(sample){const view=sample.view;return correlate({...view,
  camera:{width:sample.dimensions.width,height:sample.dimensions.height,horizon:sample.dimensions.height*.5},
  handsAim:view.hands.aim,bore:view.hands.bore});}
async function installSampler(phases,{gap=.15,timeout=14000}={}){
  await page.evaluate(({phases,gap,timeout,host})=>{
    const canvas=document.querySelector(host==='isles'?'[data-isles-first-person-overlay]':'canvas.hunt-canvas'),started=performance.now();
    window.__fpsLockSamples=new Promise(resolve=>{const samples=[];let last=-Infinity;
      const read=()=>{if(host==='isles'){const q=window.__islesV1,view=q.firstPerson();return{elapsed:q.seconds(),paused:q.paused(),view,nativeLock:view.plasmaLock,dimensions:{width:canvas.width,height:canvas.height},player:structuredClone(q.actor())};}const game=canvas.__huntQaState,view=canvas.__huntQaFirstPerson();return{elapsed:game.elapsed,paused:game.paused,view,nativeLock:structuredClone(game.plasmaLock),player:{x:game.player.x,y:game.player.y,facing:game.player.facing,health:game.player.health,energy:game.player.energy},enemy:game.enemies.map(e=>({id:e.id,alive:e.alive,active:e.active,health:e.health,x:e.x,y:e.y}))};};
      const tick=()=>{const before=read(),want=phases[samples.length],pose=before.view.targetingPose;
        if(pose?.phase===want&&before.elapsed-last>=gap&&(want!=='acquiring'||pose.progress>0&&pose.progress<1)){
          const png=canvas.toDataURL('image/png'),after=read();samples.push({phase:want,before,after,png});last=before.elapsed;
          if(samples.length===phases.length){resolve({samples});return;}
        }
        if(performance.now()-started>timeout){resolve({samples,error:'Native phase sampling timed out',last:before});return;}requestAnimationFrame(tick);
      };requestAnimationFrame(tick);
    });
  },{phases,gap,timeout,host});
}
async function collectSamples(prefix){
  const result=await page.evaluate(()=>window.__fpsLockSamples);
  for(let i=0;i<result.samples.length;i++){
    const sample=result.samples[i],bytes=Buffer.from(sample.png.split(',')[1],'base64'),file=`${prefix}-${i+1}-${sample.phase}-${host==='isles'?'overlay':'canvas'}.png`;
    await fs.writeFile(path.join(qa.out,file),bytes);delete sample.png;
    assert.equal(sample.before.elapsed,sample.after.elapsed);assert.equal(sample.before.view.targetingPose.phase,sample.after.view.targetingPose.phase);
    sample.boreCorrelation=host==='isles'?islesCorrelation(sample.before):correlate(sample.before.view);
    if(sample.phase==='acquiring'||sample.phase==='locked'){assert.ok(sample.before.nativeLock);near(sample.before.nativeLock.progress,sample.before.view.targetingPose.progress,.00001);}
    qa.report.captures.push({file,sha256:sha256(bytes),...sample,scope:host==='isles'?'Actual transparent hands/HUD overlay sampled in the recorded phase; it is not a world screenshot or an acquired target.':'Raw native canvas sampled synchronously during the recorded actual simulation phase. No target, progress, clock or game state is assigned by the sampler.'});
  }
  assert.equal(result.error,undefined,result.error);return result.samples;
}
async function nativeCase(){
  await qa.start();await qa.mode(process.env.FPS_LOCK_MODE==='fixed'?'fixed':'mobile');await qa.canvas().focus();await page.keyboard.press('Digit2');
  await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaFirstPerson().activeItem?.id==='plasma-caster');
  const initial=await qa.state(),initialBox=await qa.canvas().boundingBox();await qa.canvas().hover({position:{x:initialBox.width*.5,y:initialBox.height*initial.view.camera.horizon/initial.view.camera.height}});await qa.waitSim(.1);const restCapture=await qa.capture('native-rest-vp');
  const framing=restCapture.framing;assert.ok(Math.abs((framing.backingWidth/framing.backingHeight)/(framing.width/framing.height)-1)<.01);if(framing.viewportWidth===390)assert.ok(framing.y>=-.5&&framing.bottom<=framing.viewportHeight+.5,'Native portrait canvas and hands must fit the actual viewport');
  const rest=await qa.state();assert.equal(rest.view.targetingPose.phase,'off');const restBore=correlate(rest.view);near(rest.view.handsAim.x,.5,.005);near(rest.view.handsAim.y,rest.view.camera.horizon/rest.view.camera.height,.005);qa.pass('native authored encounter admitted; real default caster rests on the actual vanishing point',{restBore,scope:'Technical authored encounter, not campaign or inventory progression.'});
  const box=await qa.canvas().boundingBox();assert.ok(box);await qa.canvas().hover({position:{x:box.width*.82,y:box.height*.48}});
  await installSampler(['searching','searching']);await qa.canvas().focus();await page.keyboard.down('ShiftLeft');
  const searching=await collectSamples('native-search');
  assert.equal(searching[0].before.view.targetingPose.progress,null);assert.equal(searching[1].before.view.targetingPose.progress,null);
  const a=searching[0].before.view.targetingPose,b=searching[1].before.view.targetingPose;near(a.aimPixels.x,b.aimPixels.x,1);near(a.aimPixels.y,b.aimPixels.y,1);assert.ok(a.points.some((p,i)=>Math.hypot(p.x-b.points[i].x,p.y-b.points[i].y)>.1));
  qa.pass('actual held aim produces three clock-animated searching points without a triangle or invented lock',{samples:searching.map(s=>({elapsed:s.before.elapsed,pose:s.before.view.targetingPose}))});await page.keyboard.up('ShiftLeft');
  const target=await page.evaluate(()=>{const canvas=document.querySelector('canvas.hunt-canvas'),g=canvas.__huntQaState,c=canvas.__huntQaFirstPerson().camera,e=g.enemies.find(e=>e.active&&e.alive);if(!e)throw Error('No live native authored enemy');const depth=(e.x+e.width/2-c.x)*c.facing,scale=c.focal/depth;return{id:e.id,x:c.width*.5,y:c.horizon+(e.y+e.height*.42-c.eyeY)*scale,width:c.width,height:c.height};});
  const currentBox=await qa.canvas().boundingBox();await qa.canvas().hover({position:{x:target.x/target.width*currentBox.width,y:target.y/target.height*currentBox.height}});
  await installSampler(['acquiring','locked'],{gap:0});await qa.canvas().focus();await page.keyboard.down('ShiftLeft');const acquired=await collectSamples('native-acquisition');
  assert.equal(acquired[0].before.nativeLock.targetId,target.id);assert.equal(acquired[1].before.nativeLock.targetId,target.id);assert.ok(acquired[0].before.view.targetingPose.progress<1);assert.equal(acquired[1].before.view.targetingPose.progress,1);
  qa.pass('actual native enemy acquisition reaches progress1; common cannon/HUD centre yields the closed triangle only then',{targetId:target.id,phases:acquired.map(s=>({elapsed:s.before.elapsed,pose:s.before.view.targetingPose,nativeLock:s.before.nativeLock,bore:s.boreCorrelation}))});
  await qa.capture('native-locked-later');const before=await qa.state();await qa.canvas().click();await page.waitForFunction(id=>document.querySelector('canvas.hunt-canvas').__huntQaState.nextProjectileId>id,before.nextProjectileId);const after=await qa.state();assert.ok(after.player.energy<before.player.energy);qa.pass('actual locked primary click emits a paid native projectile',{before,after,limit:'No kill, objective completion or victory is required or injected.'});await page.keyboard.up('ShiftLeft');
  for(const index of [0,1]){
    const expectedId=(await qa.state()).arsenalSlots[index].gearId;
    await qa.hunt().getByRole('combobox',{name:'Objet tenu en FPS',exact:true}).selectOption(String(index));await page.waitForFunction(id=>{const item=document.querySelector('canvas.hunt-canvas').__huntQaFirstPerson().activeItem;return item?.kind==='gear'&&item.id===id;},expectedId);
    const before=await qa.state(),slot=before.arsenalSlots[index];await qa.canvas().click({position:{x:box.width*.8,y:box.height*.6}});await page.waitForFunction(([index,charges])=>document.querySelector('canvas.hunt-canvas').__huntQaState.arsenal.slots[index].charges<charges,[index,slot.charges]);const after=await qa.state();assert.equal(after.arsenalSlots[index].charges,slot.charges-1);await qa.capture('native-owned-gear-'+index);qa.pass('actual owned native gear slot'+index+' consumes one real charge',{gearId:slot.gearId,before,after});
  }
  assert.equal(await page.locator('[data-fps-lock-native-outcome]').textContent(),'');
}
async function galleryCase(){
  qa.report.phase='technical-gallery';await qa.start();const catalogue=await page.evaluate(()=>window.__fpsLockArsenalGallery.catalogue);assert.ok(catalogue.length>0);
  const measured=['weapon:plasma-caster','model:jungle-plasmacaster','model:city-plasma-caster'];
  const scope=process.env.FPS_GALLERY_SCOPE??'measured';assert.ok(['all','models','families','measured','diagnostic','raised','coiled'].includes(scope));qa.report.galleryScope=scope;
  if(scope==='diagnostic'){await page.goto(qa.origin+'/?diagnostic=1');await page.waitForFunction(()=>!!window.__fpsLockArsenalGallery);}
  const raised=['weapon:sword','weapon:heavy-melee','weapon:hook','weapon:grappling-hook','weapon:whip'];
  const rows=scope==='all'?catalogue:scope==='models'?catalogue.filter(row=>row.key.startsWith('model:')):scope==='families'?catalogue.filter(row=>!row.key.startsWith('model:')):scope==='diagnostic'?catalogue.filter(row=>row.key==='gear:motion-sensor'):scope==='raised'?catalogue.filter(row=>raised.includes(row.key)):scope==='coiled'?catalogue.filter(row=>row.key==='weapon:whip'):catalogue.filter(row=>measured.includes(row.key));assert.ok(rows.length>0);qa.report.presentations=[];qa.report.zeroVisibleItems=[];
  const formats=scope==='measured'||scope==='raised'||scope==='coiled'?['desktop','portrait']:['desktop'];
  for(const format of formats){await page.getByRole('combobox',{name:'Format technique',exact:true}).selectOption(format);
    for(const aim of scope==='measured'?['rest','manual']:['rest']){await page.getByRole('combobox',{name:'Présentation de visée',exact:true}).selectOption(aim);
      for(const row of rows){await page.getByRole('combobox',{name:'Équipement technique',exact:true}).selectOption(row.key);
        for(const state of scope==='coiled'?['coiled']:scope==='all'||scope==='models'?row.availableStates:['default']){await page.getByRole('combobox',{name:'État visuel natif',exact:true}).selectOption(state);
          await page.waitForFunction(({key,state,format,aim})=>{const s=window.__fpsLockArsenalGallery.snapshot();return s?.selected===key&&s.requestedState===state&&s.width===(format==='desktop'?1280:390)&&s.aim===aim&&!s.error;},{key:row.key,state,format,aim});
          const observation=await page.evaluate(()=>window.__fpsLockArsenalGallery.snapshot());assert.equal(observation.resolved!==null,row.resolved);if(row.resolved){assert.ok(observation.assets.every(a=>a.ready));assert.ok(observation.usedModelPaths.length>0,'The production renderer must really draw a closed model source');assert.ok(observation.itemLayouts.length>0);if(observation.itemPixelDifference.pixels===0)qa.report.zeroVisibleItems.push({key:row.key,state,format,aim});}
          const calibrated=observation.itemLayouts.filter(i=>i.boreCalibrationId&&i.boreRear&&i.muzzle);for(const item of calibrated){const error=boreError({rear:item.boreRear,muzzle:item.muzzle},observation.aimPixels);assert.ok(error.miss<1);assert.ok(error.forward>0);}
          qa.report.presentations.push(observation);
          if(scope==='diagnostic'){const diagnostic=await page.evaluate(()=>window.__fpsLockArsenalGallery.diagnostic());for(const[name,png]of Object.entries(diagnostic)){const bytes=Buffer.from(png.split(',')[1],'base64'),file='diagnostic-'+name+'.png';await fs.writeFile(path.join(qa.out,file),bytes);qa.report.captures.push({file,sha256:sha256(bytes),scope:'Numerical renderer diagnostic, not game state or gameplay.'});}}
          assert.equal(observation.sameFrameControl.differentPixels,0,'Identical unmasked rendering must be bit-identical before item visibility is trusted');
          if(scope==='measured'||scope==='raised'||scope==='coiled'||scope==='families'&&row.resolved){const bytes=Buffer.from(await page.locator('[data-fps-arsenal-canvas]').evaluate(c=>c.toDataURL('image/png').split(',')[1]),'base64'),file=`gallery-${row.key.replaceAll(':','-')}-${format}-${aim}.png`;await fs.writeFile(path.join(qa.out,file),bytes);qa.report.captures.push({file,sha256:sha256(bytes),observation,scope:'Static technical renderer presentation; not a played action, owned item, native target or acquired lock.'});}
        }
      }
    }
  }
  assert.deepEqual(qa.report.zeroVisibleItems,[],'Every resolved presented object must change visible pixels against the same-hands numerical reference');qa.pass('closed technical catalogue presentations use real verified and actually visible model images',{presentationCount:qa.report.presentations.length,resolverEntries:rows.length,limit:'Presentation counts are not attacks or campaign equipment grants. Uncalibrated source bores remain unattested.'});
}
async function islesCase(){
  await qa.start();await qa.mode('fps-mobile');await qa.canvas().focus();await page.keyboard.press('KeyU');await page.waitForFunction(()=>{const v=window.__islesV1.firstPerson();return v.activeItem?.id==='plasma-caster'&&v.assets.length>0&&v.assets.every(a=>a.ready);});await qa.waitSim(.1);
  let state=await qa.state();let dimensions=await page.locator('[data-isles-first-person-overlay]').evaluate(c=>({width:c.width,height:c.height}));const rest=islesCorrelation({view:state.view,dimensions});await qa.capture('isles-rest-vp');qa.pass('actual Isles default caster and common firing point are projected consistently',{rest});
  await installSampler(['searching','searching']);await qa.canvas().focus();await page.keyboard.down('KeyK');const samples=await collectSamples('isles-search');assert.equal(samples[0].before.view.targetingPose.triangle,null);assert.equal(samples[1].before.view.targetingPose.progress,null);assert.ok(samples[0].before.view.targetingPose.points.some((p,i)=>Math.hypot(p.x-samples[1].before.view.targetingPose.points[i].x,p.y-samples[1].before.view.targetingPose.points[i].y)>.1));await qa.capture('isles-search-later');await page.keyboard.up('KeyK');qa.pass('actual Isles native clock animates three search points, without fabricating a lock on the empty island');
  await qa.mode('fps-fixed');await qa.canvas().focus();await page.keyboard.down('ArrowRight');try{await qa.waitSim(.2);}finally{await page.keyboard.up('ArrowRight');}await qa.canvas().focus();await page.keyboard.down('KeyK');await qa.waitSim(.1);state=await qa.state();dimensions=await page.locator('[data-isles-first-person-overlay]').evaluate(c=>({width:c.width,height:c.height}));const offset=islesCorrelation({view:state.view,dimensions});assert.equal(state.view.targetingPose.phase,'searching');await qa.capture('isles-fixed-offset-search');await page.keyboard.up('KeyK');qa.pass('actual fixed Isles aim uses the same off-center cannon/HUD point',{offset});
  for(const index of [0,1]){
    const expectedId=await page.evaluate(index=>JSON.parse(window.__fpsLatestFixture.campaignBytes).loadout.gearIds[index],index);
    await page.getByRole('combobox',{name:'Objet tenu en FPS',exact:true}).selectOption(String(index));await page.waitForFunction(id=>{const item=window.__islesV1.firstPerson().activeItem;return item?.kind==='gear'&&item.id===id;},expectedId);const before=await qa.state(),id=before.view.activeItem.id;
    await qa.canvas().focus();await page.keyboard.press('KeyF');await page.waitForFunction(([id,charges])=>window.__islesV1.equipment().charges[id]<charges,[id,before.equipment.charges[id]]);const after=await qa.state();assert.equal(after.equipment.charges[id],before.equipment.charges[id]-1);assert.equal(after.view.gearReceipt?.id,id);await qa.capture('isles-owned-gear-'+index);qa.pass('actual owned Isles gear slot'+index+' consumes a real charge and records its native receipt',{id,before,after});
  }
}
let failure;
try{if(host==='native')await nativeCase();else if(host==='gallery')await galleryCase();else await islesCase();}
catch(error){failure=error;console.error(error.stack??error);if(host!=='gallery')qa.report.failureState=await qa.state().catch(()=>null);}
const result=await qa.finish(failure);assert.ok(result.checks.length>0);assert.equal(result.technicalPass,true);if(failure)throw failure;
