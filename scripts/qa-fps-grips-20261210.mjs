/** Actual-input lock witnesses and a separate rendering-only arsenal gallery. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {openFpsGripsHost,sha256} from './qa-fps-grips-harness-20261210.mjs';

const host=process.env.FPS_GRIPS_HOST??'native',preflight=process.argv.includes('--preflight');
assert.ok(['native','gallery','isles'].includes(host));
const output=process.env.FPS_GRIPS_OUTPUT??`production/fps-grips-20261210/${host}-${preflight?'preflight':'final'}`;
const qa=await openFpsGripsHost({host,output,preflight}),{page}=qa;
console.log('Technical local route (only while this process runs): '+qa.origin+'/');
const near=(a,b,tolerance=.05)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} differs from ${b} ±${tolerance}`);
function boreError(bore,target){const a=bore.rear,b=bore.muzzle;assert.ok(a&&b);const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);assert.ok(length>.001);return{miss:Math.abs(dx*(target.y-b.y)-dy*(target.x-b.x))/length,forward:(target.x-b.x)*dx+(target.y-b.y)*dy};}
function correlate(view){
  const pose=view.targetingPose;assert.ok(pose);
  const target=pose.phase==='off'?(view.handsAim?{x:view.handsAim.x*view.camera.width,y:view.handsAim.y*view.camera.height}:{x:view.camera.width*.5,y:view.camera.horizon}):pose.aimPixels;
  assert.ok(target);const bores=view.bore??[];
  // New authored POV sprites need not expose an invented internal bore.
  // Retain existing measurements as an additional check, never as art acceptance.
  for(const bore of bores){const error=boreError(bore,target);assert.ok(error.miss<1,`Actual projected tube miss ${error.miss}px at ${JSON.stringify(target)}`);assert.ok(error.forward>0);}
  if(pose.phase!=='off'){assert.equal(pose.points.length,3);near(view.handsAim.x,pose.aimNormalized.x,.00001);near(view.handsAim.y,pose.aimNormalized.y,.00001);if(pose.phase==='locked')assert.equal(pose.triangle.length,3);else assert.equal(pose.triangle,null);}
  return{target,bore:bores.map(b=>({...b,error:boreError(b,target)}))};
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
function gripReceipt(label,sample){
  const receipt=host==='isles'?sample.view.hands?.grips:sample.view.grips;
  assert.ok(receipt?.gripProfileId,'The actual host must expose its consumed grip profile');
  const used=[receipt.left,receipt.right].filter(hand=>hand.artSource==='specialized');
  const paint=sample.observedPaint??[];
  for(const hand of used)assert.ok(paint.some(record=>record.src===hand.src&&record.calls>0&&record.sourceRects.some(rect=>rect.every((coordinate,index)=>coordinate===hand.crop[index]))),'Specialized art metadata must have an actual native drawImage source-cell witness: '+hand.src+' '+JSON.stringify(hand.crop));
  const required=[receipt.left,receipt.right].filter(hand=>!['free-open','mounted-relaxed'].includes(hand.requestedRole));
  const incomplete=required.filter(hand=>hand.artSource!=='specialized');
  (qa.report.gripReceipts??=[]).push({label,elapsed:sample.elapsed,receipt,drawnSpecializedSources:[...new Set(used.map(hand=>hand.src))],incomplete,scope:'Read-only host frame receipt corroborated by observational drawImage source-cell rectangles. It does not prove finger wrapping or franchise1:1.'});
  if(!preflight)assert.deepEqual(incomplete,[],'Actual held native item must not present a generic fallback as completed grip art');
  return receipt;
}
async function nativeCase(){
  await qa.start();await qa.mode(process.env.FPS_GRIPS_MODE==='fixed'?'fixed':'mobile');await qa.canvas().focus();await page.keyboard.press('Digit1');await qa.waitSim(.12);
  const combistick=await qa.state();assert.equal(combistick.view.activeItem?.id,'combistick');gripReceipt('native-owned-combistick',combistick);await qa.capture('native-owned-combistick');qa.pass('actual owned native combistick selects and draws its hand-grip profile without an inventory grant');
  await qa.canvas().focus();await page.keyboard.press('Digit2');
  await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaFirstPerson().activeItem?.id==='plasma-caster');
  const initial=await qa.state(),initialBox=await qa.canvas().boundingBox();await qa.canvas().hover({position:{x:initialBox.width*.5,y:initialBox.height*initial.view.camera.horizon/initial.view.camera.height}});await qa.waitSim(.1);const restCapture=await qa.capture('native-rest-vp');
  const framing=restCapture.framing;assert.ok(Math.abs((framing.backingWidth/framing.backingHeight)/(framing.width/framing.height)-1)<.01);if(framing.viewportWidth===390)assert.ok(framing.y>=-.5&&framing.bottom<=framing.viewportHeight+.5,'Native portrait canvas and hands must fit the actual viewport');
  const rest=await qa.state();gripReceipt('native-caster-rest',rest);assert.equal(rest.view.targetingPose.phase,'off');const restBore=correlate(rest.view);near(rest.view.handsAim.x,.5,.005);near(rest.view.handsAim.y,rest.view.camera.horizon/rest.view.camera.height,.005);qa.pass('native authored encounter admitted; real default caster rests on the actual vanishing point',{restBore,scope:'Technical authored encounter, not campaign or inventory progression.'});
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
    const before=await qa.state(),slot=before.arsenalSlots[index];await qa.canvas().click({position:{x:box.width*.8,y:box.height*.6}});await page.waitForFunction(([index,charges])=>document.querySelector('canvas.hunt-canvas').__huntQaState.arsenal.slots[index].charges<charges,[index,slot.charges]);const after=await qa.state();gripReceipt('native-owned-gear-'+index,after);assert.equal(after.arsenalSlots[index].charges,slot.charges-1);await qa.capture('native-owned-gear-'+index);qa.pass('actual owned native gear slot'+index+' consumes one real charge',{gearId:slot.gearId,before,after});
  }
  assert.equal(await page.locator('[data-fps-lock-native-outcome]').textContent(),'');
}
async function galleryCase(){
  qa.report.phase='technical-grip-gallery';await qa.start();
  const catalogue=await page.evaluate(()=>window.__fpsGripsGallery.catalogue);
  const defaults=['weapon:plasma-caster','model:jungle-plasmacaster','model:city-plasma-caster','weapon:combistick','weapon:rifle','weapon:sword','weapon:smart-disc','gear:netgun'];
  const keys=(process.env.FPS_GRIPS_CASES??defaults.join(',')).split(',').filter(Boolean);
  const rows=keys.map(key=>{const row=catalogue.find(row=>row.key===key);assert.ok(row,'Unknown closed presentation: '+key);return row;});
  const formats=(process.env.FPS_GRIPS_FORMATS??'desktop').split(',');
  const families=(process.env.FPS_GRIPS_FAMILIES??'classic').split(',');
  const aims=(process.env.FPS_GRIPS_AIMS??'rest').split(',');
  const actions=(process.env.FPS_GRIPS_ACTIONS??'idle').split(',');
  const requestedState=process.env.FPS_GRIPS_STATE??'default';
  qa.report.presentations=[];qa.report.incompleteHandArt=[];qa.report.nonPovCannons=[];qa.report.missingContactMeasurements=[];
  for(const family of families)for(const format of formats)for(const aim of aims)for(const action of actions){
    await page.getByRole('combobox',{name:'Famille anatomique',exact:true}).selectOption(family);
    await page.getByRole('combobox',{name:'Format technique',exact:true}).selectOption(format);
    await page.getByRole('combobox',{name:'Présentation de visée',exact:true}).selectOption(aim);
    await page.getByRole('combobox',{name:'Pose illustrative',exact:true}).selectOption(action);
    for(const row of rows){
      await page.getByRole('combobox',{name:'Équipement technique',exact:true}).selectOption(row.key);
      assert.ok(row.availableStates.includes(requestedState),'Unavailable authored state '+requestedState+' for '+row.key);
      await page.getByRole('combobox',{name:'État visuel natif',exact:true}).selectOption(requestedState);
      await page.waitForFunction(({key,state,family,format,aim,action})=>{const value=window.__fpsGripsGallery.snapshot();return value?.selected===key&&value.requestedState===state&&value.family===family&&value.format===format&&value.width===(format==='desktop'?1280:390)&&value.aim===aim&&value.action===action&&!value.error;},{key:row.key,state:requestedState,family,format,aim,action});
      const observation=await page.evaluate(()=>window.__fpsGripsGallery.snapshot());
      assert.equal(!!observation.resolved,row.resolved);
      assert.equal(observation.sameFrameControl.differentPixels,0,'Identical rendering must be pixel-identical');
      if(row.resolved){
        assert.ok(observation.assets.every(asset=>asset.ready),'Every declared source must really decode');
        assert.ok(observation.drawnImagePaths.length>0,'The shared renderer must actually draw source art');
        if(observation.itemLayouts.length){
          assert.ok(observation.usedModelPaths.length>0,'A declared item needs an actual distinct native-source draw');
          assert.ok(observation.itemPixelDifference.pixels>0,'Declared item source must contribute visible pixels after the identical-frame control');
        }
        assert.ok(observation.independentGripLookup,'Closed native item needs a grip-profile receipt');
        for(const hand of observation.hands){
          if(!hand.art)continue;
          const exit=hand.projectedCutBoundary?.length?hand.projectedCutBoundary:hand.projectedExit,margin=8-1e-5;
          assert.ok(exit?.length>=2&&exit.every(point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.y)),'A registered arm needs its complete projected source cut');
          const outside=exit.every(point=>point.x<=-margin)||exit.every(point=>point.x>=observation.width+margin)||exit.every(point=>point.y<=-margin)||exit.every(point=>point.y>=observation.height+margin);
          assert.ok(outside,'The entire '+hand.side+' forearm source cut must remain at least8px outside the actual viewport: '+JSON.stringify(exit));
        }
        for(const item of observation.itemLayouts)if(item.coupledPose){
          assert.equal(item.coupledPose.targetBeyondMuzzle,true,'An inspected coupled source must point forward toward the actual aim, including the attack phase');
          assert.notEqual(item.coupledPose.framingStatus,'unresolved','An unresolved bounded pose cannot be qualified as a usable presentation');
        }
        if(observation.independentGripLookup.missingMeasurements.length)qa.report.missingContactMeasurements.push({key:row.key,family,format,missing:observation.independentGripLookup.missingMeasurements});
        if(action!=='released')qa.report.incompleteHandArt.push(...observation.incompleteHandRoles.map(hand=>({key:row.key,family,format,action,...hand})));
        // Worn cannons remain present when a thrown hand item is released.
        for(const item of observation.itemLayouts)if(item.mount==='shoulder-cannon'&&item.presentation!=='pov-sprite')qa.report.nonPovCannons.push({key:row.key,family,format,action,presentation:item.presentation});
      }
      const bytes=Buffer.from(await page.locator('[data-fps-grips-canvas]').evaluate(canvas=>canvas.toDataURL('image/png').split(',')[1]),'base64');
      const file=`grip-${row.key.replaceAll(':','-')}-${family}-${format}-${aim}-${action}-${requestedState}.png`;
      await fs.writeFile(path.join(qa.out,file),bytes);qa.report.captures.push({file,sha256:sha256(bytes),observation,scope:'Raw static shared-renderer presentation. A specialized role, a source contact or a loaded image is not anatomical/artistic1:1 certification.'});
      qa.report.presentations.push(observation);
      qa.pass('rendered closed grip presentation '+row.key+' '+family+' '+format+' '+aim+' '+action,{file,artSources:observation.hands.map(hand=>({side:hand.side,role:hand.requestedRole,source:hand.artSource,src:hand.art?.src??null})),itemPresentations:observation.itemLayouts.map(item=>({id:item.id,presentation:item.presentation,povArtId:item.povArtId})),manualArtReview:'REQUIRED'});
    }
  }
  qa.report.handArtCoverageComplete=qa.report.incompleteHandArt.length===0;
  qa.report.cannonPovCoverageComplete=qa.report.presentations.some(value=>value.itemLayouts.some(item=>item.mount==='shoulder-cannon'))&&qa.report.nonPovCannons.length===0;
  qa.report.goalSatisfied=false;
  qa.report.blockedCriteria=[{id:'canonical-rear-dorsal-cannon-pov',status:'BLOCKED_NEW_ART_NOT_PRODUCED',observations:qa.report.nonPovCannons},{id:'all-models-canonical-grip-mapping',status:'NOT_ESTABLISHED',observations:qa.report.missingContactMeasurements}];
  qa.report.artisticCertification='NOT_ESTABLISHED_BY_AUTOMATIC_CHECKS';
  if(!preflight)assert.deepEqual(qa.report.incompleteHandArt,[],'A legacy fallback is not a completed weapon-specific grip sprite');
  if(process.env.FPS_GRIPS_REQUIRE_NEW_POV==='1')assert.deepEqual(qa.report.nonPovCannons,[],'The unchanged rear/dorsal POV acceptance criterion is not satisfied by a lateral/rigid source study');
}
async function islesCase(){
  await qa.start();await qa.mode('fps-mobile');await qa.canvas().focus();await qa.waitSim(.12);const ownedMelee=await qa.state();assert.equal(ownedMelee.view.activeItem?.id,'combistick');gripReceipt('isles-owned-combistick',ownedMelee);await qa.capture('isles-owned-combistick');qa.pass('actual owned Isles combistick draws the equipped grip profile without granting equipment');await page.keyboard.press('KeyU');await page.waitForFunction(()=>{const v=window.__islesV1.firstPerson();return v.activeItem?.id==='plasma-caster'&&v.assets.length>0&&v.assets.every(a=>a.ready);});await qa.waitSim(.1);
  let state=await qa.state();gripReceipt('isles-caster-rest',state);let dimensions=await page.locator('[data-isles-first-person-overlay]').evaluate(c=>({width:c.width,height:c.height}));const rest=islesCorrelation({view:state.view,dimensions});await qa.capture('isles-rest-vp');qa.pass('actual Isles default caster and common firing point are projected consistently',{rest});
  await installSampler(['searching','searching']);await qa.canvas().focus();await page.keyboard.down('KeyK');const samples=await collectSamples('isles-search');assert.equal(samples[0].before.view.targetingPose.triangle,null);assert.equal(samples[1].before.view.targetingPose.progress,null);assert.ok(samples[0].before.view.targetingPose.points.some((p,i)=>Math.hypot(p.x-samples[1].before.view.targetingPose.points[i].x,p.y-samples[1].before.view.targetingPose.points[i].y)>.1));await qa.capture('isles-search-later');await page.keyboard.up('KeyK');qa.pass('actual Isles native clock animates three search points, without fabricating a lock on the empty island');
  await qa.mode('fps-fixed');await qa.canvas().focus();await page.keyboard.down('ArrowRight');try{await qa.waitSim(.2);}finally{await page.keyboard.up('ArrowRight');}await qa.canvas().focus();await page.keyboard.down('KeyK');await qa.waitSim(.1);state=await qa.state();dimensions=await page.locator('[data-isles-first-person-overlay]').evaluate(c=>({width:c.width,height:c.height}));const offset=islesCorrelation({view:state.view,dimensions});assert.equal(state.view.targetingPose.phase,'searching');await qa.capture('isles-fixed-offset-search');await page.keyboard.up('KeyK');qa.pass('actual fixed Isles aim uses the same off-center cannon/HUD point',{offset});
  for(const index of [0,1]){
    const expectedId=await page.evaluate(index=>JSON.parse(window.__fpsLatestFixture.campaignBytes).loadout.gearIds[index],index);
    await page.getByRole('combobox',{name:'Objet tenu en FPS',exact:true}).selectOption(String(index));await page.waitForFunction(id=>{const item=window.__islesV1.firstPerson().activeItem;return item?.kind==='gear'&&item.id===id;},expectedId);const before=await qa.state(),id=before.view.activeItem.id;
    await qa.canvas().focus();await page.keyboard.press('KeyF');await page.waitForFunction(([id,charges])=>window.__islesV1.equipment().charges[id]<charges,[id,before.equipment.charges[id]]);const after=await qa.state();gripReceipt('isles-owned-gear-'+index,after);assert.equal(after.equipment.charges[id],before.equipment.charges[id]-1);assert.equal(after.view.gearReceipt?.id,id);await qa.capture('isles-owned-gear-'+index);qa.pass('actual owned Isles gear slot'+index+' consumes a real charge and records its native receipt',{id,before,after});
  }
}
let failure;
try{if(host==='native')await nativeCase();else if(host==='gallery')await galleryCase();else await islesCase();}
catch(error){failure=error;console.error(error.stack??error);qa.report.failureState=host==='gallery'?await page.evaluate(()=>window.__fpsGripsGallery.snapshot()).catch(()=>null):await qa.state().catch(()=>null);}
const result=await qa.finish(failure);assert.ok(result.checks.length>0);assert.equal(result.technicalPass,true);if(failure)throw failure;
