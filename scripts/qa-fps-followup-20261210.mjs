/** Focused optical/HUD/world follow-up. Previous qualified scripts and reports are immutable. */
import assert from 'node:assert/strict';
import {openFollowupHost} from './qa-fps-followup-harness-20261210.mjs';

const host=process.env.FPS_FOLLOWUP_HOST??'clan';
assert.ok(['clan','campaign','isles'].includes(host),'An actual follow-up host must be selected');
const preflight=process.argv.includes('--preflight');
const qa=await openFollowupHost({host,preflight,output:process.env.FPS_FOLLOWUP_OUTPUT??`production/fps-followup-20261210/${host}-${preflight?'preflight':'final'}`});
const {page,state,canvas}=qa;
function close(actual,expected,tolerance=.02){assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} must agree with ${expected} ±${tolerance}`);}
function physicalUnchanged(a,b){
  for(const key of host==='isles'?['x','y','z']:['x','y','facing'])close(a.player[key],b.player[key],.002);
  if(host==='isles'){assert.deepEqual(a.equipment.ammo,b.equipment.ammo);assert.deepEqual(a.equipment.charges,b.equipment.charges);assert.equal(a.equipment.medicomps,b.equipment.medicomps);}
  else{assert.deepEqual(a.player.weaponAmmo,b.player.weaponAmmo);assert.equal(a.player.health,b.player.health);}
}
async function settled(){await page.waitForLoadState('networkidle');await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));}
async function movePointer(){await canvas().scrollIntoViewIfNeeded();const box=await canvas().boundingBox();assert.ok(box);await canvas().hover({position:{x:box.width*.72,y:box.height*.57}});await settled();return box;}
async function wheel(delta){
  // Observe the actual trusted wheel event after handlers finish; do not cancel,
  // synthesize, redispatch or alter it.
  await page.evaluate(()=>{window.__followupWheel=null;window.addEventListener('wheel',event=>requestAnimationFrame(()=>{window.__followupWheel={trusted:event.isTrusted,prevented:event.defaultPrevented,onCanvas:event.target instanceof HTMLCanvasElement};}),{once:true});});
  await page.mouse.wheel(0,delta);await page.waitForFunction(()=>window.__followupWheel!==null);return page.evaluate(()=>window.__followupWheel);
}
async function nativeZoom(){
  await page.waitForFunction(()=>typeof document.querySelector('canvas.hunt-canvas')?.__huntQaFirstPerson==='function');
  const control=qa.hunt().getByRole('button',{name:'Changer le grossissement du biomask',exact:true});
  const base=await state();assert.equal(base.view.zoom,1);assert.ok(base.view.camera.focal>0);
  const frames=[await qa.capture('zoom-1')];
  for(const value of [2,4,1]){
    await control.click();await page.waitForFunction(z=>document.querySelector('canvas.hunt-canvas').__huntQaFirstPerson().zoom===z,value);await settled();const next=await state();
    physicalUnchanged(base,next);for(const field of ['x','eyeY','facing','width','height'])assert.equal(next.view.camera[field],base.view.camera[field]);
    close(next.view.camera.focal,base.view.camera.focal*value,.002);close(next.view.reticle.x,base.view.reticle.x,1);close(next.view.reticle.y,base.view.reticle.y,1);
    frames.push(await qa.capture('zoom-'+value+(value===1?'-returned':'')));
  }
  qa.pass('actual optical button cycles 1/2/4/1; world focal changes while native position/stock and pointer reticle stay stable',{frames:frames.map(f=>({name:f.name,camera:f.after.view.camera,reticle:f.after.view.reticle})),limit:'World magnification follows the camera axis/horizon. Hand size is reviewed from actual captures, not inferred from a fabricated pose.'});
  await movePointer();const enabled=await wheel(-120);assert.equal(enabled.trusted,true);assert.equal(enabled.onCanvas,true);assert.equal(enabled.prevented,true);await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaFirstPerson().zoom===2);await wheel(120);await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaFirstPerson().zoom===1);qa.pass('trusted Canvas wheel controls native optical zoom and consumes only its enabled event',{event:enabled});
}
async function nativeLaserAndMask(){
  await canvas().focus();await page.keyboard.down('ShiftLeft');
  let aiming;
  try{await qa.waitSim(.35);aiming=await state();assert.equal(aiming.player.aiming,true);assert.equal(aiming.view.laser?.active,true);
    if(aiming.view.plasmaLock){assert.ok(aiming.plasmaLock);close(aiming.view.plasmaLock.progress,aiming.plasmaLock.progress,.001);assert.ok(aiming.view.plasmaLock.progress>=0&&aiming.view.plasmaLock.progress<=1);const expected=Math.hypot(aiming.plasmaLock.point.x-aiming.view.camera.x,aiming.plasmaLock.point.y-aiming.view.camera.eyeY)/40;close(aiming.view.aimDistance,expected,.05);}
    else{assert.equal(aiming.plasmaLock,null,'This empty-ray recipe must not create an unreported native lock');assert.equal(aiming.view.aimDistance,null,'An empty spawn ray must not report a fabricated body range');}
    await qa.capture('actual-aim-laser');
  }finally{await page.keyboard.up('ShiftLeft');}
  qa.pass('real native aim enables tri-laser; any displayed lock/progress/range comes from actual native state',{state:aiming,limit:aiming.view.plasmaLock?'An actual native lock was observed; no target or terminal state was arranged.':'No valid target was acquired in this recipe; positive lock acquisition remains an engine-test witness.'});
  await qa.hunt().getByRole('button',{name:'Changer le grossissement du biomask',exact:true}).click();await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaFirstPerson().zoom===2);await canvas().focus();await page.keyboard.press('KeyM');await page.waitForFunction(()=>!document.querySelector('canvas.hunt-canvas').__huntQaState.player.maskOn);const bare=await state();assert.equal(bare.view.zoom,1);assert.equal(bare.view.laser?.active,false);assert.equal(bare.view.plasmaLock,null);await page.waitForFunction(()=>document.querySelector('[aria-label="Changer le grossissement du biomask"]')?.disabled);await qa.capture('actual-mask-off');
  await movePointer();const event=await wheel(-120);assert.equal(event.trusted,true);assert.equal(event.prevented,false);assert.equal((await state()).view.zoom,1);
  qa.pass('real mask-off action resets and disables optics, tri-laser and lock',{state:bare,event,limit:'Any world geometry or external DOM controls still visible without a mask are not called biomask HUD.'});
}
async function nativeCase(){
  await qa.start();await qa.mode(host==='clan'?'mobile':'fixed');await page.waitForFunction(()=>!!document.querySelector('canvas.hunt-canvas')?.__huntQaFirstPerson?.());await movePointer();const first=await state();assert.equal(first.view.mode,host==='clan'?'mobile':'fixed');
  const firstFrame=await qa.capture('native-entry');const f=firstFrame.framing;assert.ok(Math.abs((f.backingWidth/f.backingHeight)/(f.width/f.height)-1)<.01);if(host==='campaign'){assert.ok(f.y>=-.5&&f.bottom<=f.viewportHeight+.5);assert.ok(f.x>=-.5&&f.x+f.width<=f.viewportWidth+.5);}
  close(first.view.reticle.x,f.backingWidth*.72,1);close(first.view.reticle.y,f.backingHeight*.57,1);qa.pass('actual native host and off-center pointer reticle; backing/CSS aspect preserved',{state:first,framing:f});
  await nativeZoom();await nativeLaserAndMask();
  await qa.mode('classic');await canvas().scrollIntoViewIfNeeded();await canvas().hover();const event=await wheel(120);assert.equal(event.trusted,true);assert.equal(event.onCanvas,true);assert.equal(event.prevented,false);qa.pass('classic native Canvas wheel is not intercepted by FPS optics',{event});
}
async function islesCase(){
  await qa.start();await qa.mode('fps-fixed');await canvas().focus();await page.keyboard.press('KeyU');await page.waitForFunction(()=>{const q=window.__islesV1,v=q.firstPerson();return q.equipment().selected===1&&v.hands.weaponId==='plasma-caster'&&v.assets.length>0&&v.assets.every(a=>a.ready);});
  await page.keyboard.down('ArrowRight');try{await qa.waitSim(.2);}finally{await page.keyboard.up('ArrowRight');}await page.keyboard.down('ArrowDown');try{await qa.waitSim(.2);}finally{await page.keyboard.up('ArrowDown');}
  await settled();const base=await state();assert.ok(base.view.post);qa.pass('real WebGL2 host, equipped caster and independent fixed aim',{state:base});
  // A fixed mathematical point on the native road only probes the actual
  // Three projection matrix. It is not inserted into the scene or game state.
  const c=base.view.camera,landmark={x:c.x+Math.sin(c.yaw)*10-Math.cos(c.yaw)*.3,y:base.player.y,z:c.z+Math.cos(c.yaw)*10+Math.sin(c.yaw)*.3};
  const screen=await canvas().boundingBox();assert.ok(screen);
  const reference=await page.evaluate(p=>window.__islesV1.project(p.x,p.y,p.z),landmark);assert.ok(reference?.visible);assert.ok(Math.abs(reference.x-screen.width/2)>1);assert.ok(Math.abs(reference.y-screen.height/2)>1);
  const projectionSamples=[];
  for(const value of [1,2,4,1]){
    if(value!==(await state()).view.zoom){await canvas().focus();await page.keyboard.press('KeyV');await page.waitForFunction(z=>window.__islesV1.firstPerson().zoom===z,value);}
    await settled();const now=await state();physicalUnchanged(base,now);assert.deepEqual(now.view.camera,base.view.camera);assert.deepEqual(now.view.post,base.view.post);const projected=await page.evaluate(()=>{const q=window.__islesV1,v=q.firstPerson();return v.aimPoint?q.project(v.aimPoint.x,v.aimPoint.y,v.aimPoint.z):null;});assert.ok(projected?.visible);close(projected.x,now.view.reticle.x,.1);close(projected.y,now.view.reticle.y,.1);
    const magnified=await page.evaluate(p=>window.__islesV1.project(p.x,p.y,p.z),landmark);assert.ok(magnified);close(magnified.x-screen.width/2,(reference.x-screen.width/2)*value,.2);close(magnified.y-screen.height/2,(reference.y-screen.height/2)*value,.2);projectionSamples.push({zoom:value,point:landmark,projection:magnified});
    await qa.capture('isles-zoom-'+value+(value===1&&qa.report.captures.length?'-returned':''));
  }
  qa.pass('real Isles optical cycle magnifies the actual Three projection and keeps physical post/camera/stocks',{projectionSamples,limit:'The road reference is a mathematical projection probe, not an inserted scene marker. Independent angular aim may project to different pixels as FOV changes.'});
  await canvas().focus();await page.keyboard.down('KeyK');let aiming;
  try{await qa.waitSim(.35);aiming=await state();assert.equal(aiming.view.laser?.active,true);assert.equal(aiming.view.plasmaLock,null);
    if(aiming.view.rayHit==='range')assert.equal(aiming.view.aimDistance,null);
    else{assert.ok(aiming.view.aimPoint);const p=aiming.view.aimPoint,c=aiming.view.camera;close(aiming.view.aimDistance,Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z),.05);}
    await qa.capture('isles-actual-aim-laser');
  }finally{await page.keyboard.up('KeyK');}
  qa.pass('actual Isles aim laser and measured ray range, with no invented acquisition lock',{state:aiming,limit:'A terrain intersection is a real ray distance, not an acquired enemy. Positive enemy locking is not claimed.'});
  await page.keyboard.press('KeyV');await page.waitForFunction(()=>window.__islesV1.firstPerson().zoom===2);await page.keyboard.press('KeyO');await page.waitForFunction(()=>!window.__islesV1.mask());const bare=await state();assert.equal(bare.view.zoom,1);assert.equal(bare.view.laser?.active,false);assert.equal(bare.view.plasmaLock,null);await qa.capture('isles-actual-mask-off');await page.keyboard.press('KeyV');assert.equal((await state()).view.zoom,1);qa.pass('actual Isles mask-off resets optics and suppresses laser/lock',{state:bare});
  await page.getByRole('button',{name:'Visée souris',exact:true}).click();
  const granted=await page.waitForFunction(()=>document.pointerLockElement instanceof HTMLCanvasElement,null,{timeout:1500}).then(()=>true).catch(()=>false);
  qa.report.pointerLock={requestedVia:'Actual accessible button click from Playwright trusted input',granted,scope:'Browser support/permission observation only; no pointerlockchange event or lock property is fabricated.'};
  if(granted){await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__islesV1.paused());await page.waitForFunction(()=>document.pointerLockElement===null);}
  else{await qa.waitSim(.2);qa.report.pointerLock.fallbackMessage=await page.evaluate(()=>window.__islesV1.equipment().message);}
  qa.pass('actual pointer-lock request and browser result recorded honestly',{observation:qa.report.pointerLock});
}
let failure;
try{if(host==='isles')await islesCase();else await nativeCase();}
catch(error){failure=error;console.error(error.stack??error);}
const result=await qa.finish(failure);assert.ok(result.checks.length>0);assert.equal(result.technicalPass,true);if(failure)throw failure;
