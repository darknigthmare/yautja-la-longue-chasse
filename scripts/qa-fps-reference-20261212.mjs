/** Reference composition witnesses. Static pictures and accepted host actions are reported separately. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {openFpsReferenceHost,sha256} from './qa-fps-reference-harness-20261212.mjs';

const host=process.env.FPS_REFERENCE_HOST??'gallery',preflight=process.argv.includes('--preflight');
const output=process.env.FPS_REFERENCE_OUTPUT??`production/fps-reference-20261212/${host}-${preflight?'preflight':'final'}`;
const qa=await openFpsReferenceHost({host,output,preflight}),{page}=qa;
qa.report.artIdentityScope='Closed native identifiers and source registrations verify API lineage. They do not independently certify the physical artwork or every catalogue variant.';
console.log('Technical local route (only while this process runs): '+qa.origin+'/');
const near=(a,b,tolerance=1e-5)=>assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tolerance,`${a} differs from ${b} ±${tolerance}`);
const foregroundOf=sample=>host==='isles'?sample.view.hands?.grips?.foreground:sample.view.grips?.foreground;
const hudOf=sample=>sample.view.hudFrame;
const barOf=sample=>sample.view.hudChargeBar;
const handsOf=foreground=>Array.isArray(foreground.hands)?foreground.hands:Object.entries(foreground.hands).map(([side,hand])=>({side,...hand}));
function wholeCutOutside(points,width,height){
  assert.ok(points.length>=2&&points.every(point=>point&&Number.isFinite(point.x)&&Number.isFinite(point.y)),'All measured cut vertices must really project');
  const margin=8*Math.min(width/390,height/520)-1e-5;
  return points.every(point=>point.y>height+margin)||points.every(point=>point.x< -margin)||points.every(point=>point.x>width+margin);
}
function assertForeground(observation,expectedMode){
  const foreground=observation.foreground;assert.ok(foreground,'No authored reference foreground selected');
  assert.equal(foreground.mode,expectedMode);assert.equal(foreground.framingStatus,'ready','An unresolved crop cannot qualify');
  assert.equal(foreground.presentation,'authored-viewmodel-study');assert.equal(foreground.status,'generated-unvalidated');
  assert.equal(observation.paintReceipt?.foregroundDrawn,true,'The production painter must actually accept the decoded complete sprite');
  assert.equal(observation.paintReceipt.foregroundId,foreground.id);assert.equal(observation.paintReceipt.foregroundSrc,foreground.src);
  assert.ok(observation.draws.some(draw=>draw.src===foreground.src&&draw.crop.every((value,index)=>value===foreground.crop[index])),'The selected complete source crop must actually be passed to drawImage');
  assert.ok(observation.draws.every(draw=>draw.src===foreground.src),'Complete foreground may not double-paint legacy hands or inventory masters');
  assert.deepEqual([...foreground.sourceVisualIds].sort(),[...observation.resolved.visualIds].sort(),'The complete image must retain closed native item identity');
  for(const hand of handsOf(foreground))assert.ok(wholeCutOutside(hand.cutBoundary,observation.width,observation.height),`Internal ${hand.side} arm cut`);
  if(expectedMode==='wrist-computer'){
    const mounted=observation.itemLayouts.filter(item=>item.mount==='shoulder-cannon');assert.ok(mounted.length>0);
    for(const item of mounted){assert.equal(item.offscreenByReference,true);assert.ok(!observation.draws.some(draw=>draw.src===item.src),'Shoulder tube is offscreen in the supplied reference composition');}
  }
  return foreground;
}
async function galleryCase(){
  await qa.start();qa.report.phase='static-reference-presentations';
  const catalogue=await page.evaluate(()=>window.__fpsReferenceGallery.catalogue);
  const defaults=[
    {key:'weapon:rifle',action:'idle',state:'default',mode:'rifle'},
    {key:'weapon:plasma-caster',action:'idle',state:'default',mode:'wrist-computer'},
    {key:'weapon:plasma-caster',action:'charge',state:'default',mode:'wrist-computer'},
    {key:'weapon:wristblades',action:'idle',state:'extended',mode:'wristblades'},
    {key:'weapon:wristblades',action:'heal',state:'extended',mode:'medicomp'},
  ];
  const cases=process.env.FPS_REFERENCE_CASES?JSON.parse(process.env.FPS_REFERENCE_CASES):defaults;
  const formats=(process.env.FPS_REFERENCE_FORMATS??'reference-4x3,desktop,portrait-tall').split(',');
  const families=(process.env.FPS_REFERENCE_FAMILIES??'classic').split(','),aims=(process.env.FPS_REFERENCE_AIMS??'rest').split(',');
  qa.report.presentations=[];
  for(const family of families)for(const format of formats)for(const aim of aims)for(const item of cases){
    const row=catalogue.find(value=>value.key===item.key);assert.ok(row,'Unknown closed native identity: '+item.key);assert.ok(row.availableStates.includes(item.state));
    await page.getByRole('combobox',{name:'Famille anatomique',exact:true}).selectOption(family);
    await page.getByRole('combobox',{name:'Format technique',exact:true}).selectOption(format);
    await page.getByRole('combobox',{name:'Visée',exact:true}).selectOption(aim);
    await page.getByRole('combobox',{name:'Équipement technique',exact:true}).selectOption(item.key);
    await page.getByRole('combobox',{name:'État visuel natif',exact:true}).selectOption(item.state);
    await page.getByRole('combobox',{name:'Pose illustrative',exact:true}).selectOption(item.action);
    await page.waitForFunction(({key,state,action,format,family,aim})=>{const s=window.__fpsReferenceGallery.snapshot();return s?.selected===key&&s.requestedState===state&&s.action===action&&s.format===format&&s.family===family&&s.aim===aim&&!s.error;},{key:item.key,state:item.state,action:item.action,format,family,aim});
    const observation=await page.evaluate(()=>window.__fpsReferenceGallery.snapshot());
    assert.ok(observation.resolved);assert.ok(observation.assets.every(asset=>asset.ready));
    assert.equal(observation.sameFrameControl.differentPixels,0,'Identical frame must be pixel-identical before a masked control is considered');
    let foreground=null;
    if(item.mode!==null){foreground=assertForeground(observation,item.mode);assert.ok(observation.foregroundPixelDifference.pixels>0,'The authored foreground contributes actual pixels');}
    else{assert.equal(observation.foreground,null);assert.equal(observation.paintReceipt?.foregroundDrawn,false);assert.ok(!observation.draws.some(draw=>draw.src.includes('/fps/reference-v1/')),'An absent/retracted reference pose may not paint the extended complete image');
      if(item.requireNativeItem){assert.ok(observation.draws.some(draw=>!observation.legacyHandSources.includes(draw.src)),'A legacy item needs an actual distinct native image draw');assert.ok(observation.foregroundPixelDifference.pixels>0);}}
    if(item.action==='charge'){assert.equal(observation.hud.chargeWeapon,'plasma-caster');near(observation.hud.charge,.75);near(observation.hud.bar.ratio,.75);}
    if(item.action==='heal')assert.deepEqual(observation.actionValues.medicalAction,{kind:'medicomp',phase:'apply',progress:.5});
    const file=['reference',item.key.replaceAll(':','-'),family,format,aim,item.action,item.state].join('-')+'.png';
    const raw=await page.locator('[data-fps-reference-canvas]').evaluate(canvas=>canvas.toDataURL('image/png'));
    const bytes=Buffer.from(raw.split(',')[1],'base64');await fs.writeFile(path.join(qa.out,file),bytes);
    qa.report.captures.push({file,sha256:sha256(bytes),observation,scope:'Static shared renderer and HUD only. Charge/heal/attack inputs are not accepted native actions.'});
    qa.report.presentations.push({key:item.key,family,format,aim,action:item.action,state:item.state,foregroundId:foreground?.id??null,src:foreground?.src??null,file});
    qa.pass((item.mode===null?'native fallback':'authored '+item.mode)+' '+family+' '+format+' '+aim+' '+item.action,{file,foregroundId:foreground?.id??null});
  }
}
function liveForegroundReceipt(sample,mode){
  const foreground=foregroundOf(sample);assert.ok(foreground,'Actual host must report the frame it supplied to the shared foreground renderer');assert.equal(foreground.mode,mode);
  assert.equal(foreground.framingStatus,'ready');
  const current=(sample.observedPaint??[]).filter(draw=>Number.isFinite(draw.lastElapsed)&&Math.abs(draw.lastElapsed-sample.elapsed)<1e-8);
  assert.ok(current.some(draw=>draw.src===foreground.src&&draw.calls>0),'Current simulation frame must really draw the selected foreground source');
  return foreground;
}
async function chargeBarVisibility(label){
  const visibility=await page.evaluate(host=>{
    const canvas=document.querySelector(host==='isles'?'[data-isles-first-person-overlay]':'canvas.hunt-canvas');
    const state=()=>host==='isles'?{elapsed:window.__islesV1.seconds(),view:window.__islesV1.firstPerson(),message:null}:
      {elapsed:canvas.__huntQaState.elapsed,view:canvas.__huntQaFirstPerson(),message:{text:canvas.__huntQaState.message,remaining:canvas.__huntQaState.messageTimer}};
    const before=state(),bar=before.view.hudChargeBar;if(!bar)return{error:'Actual charge rail is absent',before};
    const ctx=canvas.getContext('2d'),pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const start=Math.max(0,Math.ceil(bar.x)+1),end=Math.min(canvas.width,Math.floor(bar.x+bar.width*bar.ratio)-1);
    let columns=0,inkColumns=0,graduationColumns=0;
    const graduationRadius=Math.max(2,3*bar.scale),graduations=Array.from({length:bar.ticks+1},(_,i)=>bar.x+bar.width*i/bar.ticks);
    for(let x=start;x<end;x++){
      // Tick strokes have their own dark shadows. Sample the flat filled spans,
      // retaining the same strict visibility threshold for their actual ink.
      if(graduations.some(tick=>Math.abs(x+.5-tick)<=graduationRadius)){graduationColumns++;continue;}
      columns++;let ink=false;
      for(let y=Math.max(0,Math.floor(bar.y));y<Math.min(canvas.height,Math.ceil(bar.y+bar.height));y++){
        const at=(y*canvas.width+x)*4;
        if(Math.abs(pixels[at]-179)<=16&&Math.abs(pixels[at+1]-160)<=16&&pixels[at+2]>=239&&pixels[at+3]>=240){ink=true;break;}}
      if(ink)inkColumns++;
    }
    const bounds=canvas.getBoundingClientRect(),pad=4*bar.scale;
    const box={x:bounds.x+(bar.x-pad)/canvas.width*bounds.width,y:bounds.y+(bar.y-pad)/canvas.height*bounds.height,
      width:(bar.width+2*pad)/canvas.width*bounds.width,height:(bar.height+2*pad)/canvas.height*bounds.height};
    const collisions=[...document.querySelectorAll('button,select,summary,input,[role="button"],[data-hunt-fps-announcement],[data-mimicry-caption-v275],[data-isles-fps-footer]')].flatMap(element=>{
      const style=getComputedStyle(element),r=element.getBoundingClientRect();
      if(!r.width||!r.height||style.visibility==='hidden'||style.display==='none'||Number(style.opacity)===0)return[];
      const width=Math.min(box.x+box.width,r.right)-Math.max(box.x,r.left),height=Math.min(box.y+box.height,r.bottom)-Math.max(box.y,r.top);
      return width>0&&height>0?[{tag:element.tagName,label:element.getAttribute('aria-label')??element.textContent?.trim().slice(0,80),rect:{x:r.x,y:r.y,width:r.width,height:r.height},overlapArea:width*height}]:[];
    });
    const after=state();return{bar,columns,inkColumns,graduationColumns,graduationRadius,inkCoverage:columns?inkColumns/columns:0,inkTolerance:{red:16,green:16,minBlue:239,minAlpha:240},
      box,glowPaddingPixels:pad,collisions,measuredHostOcclusion:before.view.hudOcclusion??null,viewport:{width:innerWidth,height:innerHeight},beforeElapsed:before.elapsed,afterElapsed:after.elapsed,nativeMessage:before.message,
      source:'Actual backing-store pixels plus actual visible interactive DOM rectangles in the same synchronous task.'};
  },host);
  assert.equal(visibility.error,undefined,visibility.error);near(visibility.beforeElapsed,visibility.afterElapsed);
  assert.ok(visibility.bar.ratio>0&&visibility.columns>=5,'A real filled section is required for the visibility witness');
  assert.ok(visibility.inkCoverage>=.9,`Charge fill is covered or missing (${Math.round(visibility.inkCoverage*100)}% visible columns)`);
  assert.deepEqual(visibility.collisions,[],'Interactive native UI covers the charge rail');
  assert.ok(visibility.box.x>=-.5&&visibility.box.y>=-.5&&visibility.box.x+visibility.box.width<=visibility.viewport.width+.5&&visibility.box.y+visibility.box.height<=visibility.viewport.height+.5,'The charge rail must lie in the actual viewport');
  (qa.report.chargeBarVisibility??=[]).push({label,...visibility});return visibility;
}
async function nativeCase(){
  await qa.start();const mode=process.env.FPS_REFERENCE_MODE==='fixed'?'fixed':'mobile';await qa.mode(mode);
  await qa.canvas().focus();await page.keyboard.press('Digit2');await qa.waitSim(.15);
  let state=await qa.state();assert.equal(state.view.activeItem?.id,'plasma-caster');liveForegroundReceipt(state,'wrist-computer');
  const hud=hudOf(state);assert.ok(hud,'Actual native HUD frame diagnostics required');assert.equal(hud.chargeWeapon,'plasma-caster');near(hud.charge,0);
  await qa.capture('native-computer-idle');qa.pass('native '+mode+' selects the owned cannon and actually paints the offscreen-cannon wrist-computer composition');
  near(state.player.health,state.player.maxHealth);await qa.canvas().focus();await page.keyboard.press('KeyH');await qa.waitSim(.08);const fullHealth=await qa.state();
  assert.equal(fullHealth.player.medicomps,state.player.medicomps);assert.equal(fullHealth.player.medicompTreatment,null);assert.equal(fullHealth.view.medicalAction,null);assert.notEqual(foregroundOf(fullHealth)?.mode,'medicomp');
  qa.pass('actual H input at full native health admits no treatment, spends no charge and paints no false healing pose',{before:state,after:fullHealth});
  const box=await qa.canvas().boundingBox();await qa.canvas().hover({position:{x:box.width*.8,y:box.height*.36}});await qa.canvas().focus();await page.keyboard.down('ShiftLeft');
  await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaState.player.weaponChargeSeconds>.2);
  const early=await qa.state();await qa.waitSim(.25);const late=await qa.state();
  assert.ok(late.player.weaponChargeSeconds>early.player.weaponChargeSeconds);assert.ok(hudOf(late).charge>hudOf(early).charge);assert.equal(hudOf(late).chargeWeapon,'plasma-caster');
  near(barOf(late)?.ratio,hudOf(late).charge);liveForegroundReceipt(late,'wrist-computer');const visibility=await chargeBarVisibility('native-computer-charge-with-announcement');assert.ok(visibility.nativeMessage?.remaining>0,'An active native announcement must exercise the separate rail gutter');await qa.capture('native-computer-charging');
  qa.pass('real native aim hold advances the native charge and matching visible HUD rail beside its active announcement',{early,late,visibility});
  await qa.pause();await page.waitForFunction(()=>{const g=document.querySelector('canvas.hunt-canvas').__huntQaState;return g.paused&&g.player.weaponChargeSeconds===0;});const pausedBefore=await qa.state();await page.waitForTimeout(150);const pausedAfter=await qa.state();near(pausedAfter.elapsed,pausedBefore.elapsed);near(pausedBefore.player.weaponChargeSeconds,0);near(pausedAfter.player.weaponChargeSeconds,0);near(hudOf(pausedAfter).charge,0);await qa.resume();
  qa.pass('actual pause cancels the real active native charge and freezes time; the HUD rail follows its zero owner',{chargingBeforePause:late,before:pausedBefore,after:pausedAfter});
  await page.keyboard.up('ShiftLeft');await qa.canvas().focus();await page.keyboard.down('ShiftLeft');await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaState.player.weaponChargeSeconds>.2);
  const before=await qa.state();await qa.canvas().click();await page.waitForFunction(id=>document.querySelector('canvas.hunt-canvas').__huntQaState.nextProjectileId>id,before.nextProjectileId);
  await page.keyboard.up('ShiftLeft');await qa.waitSim(.08);const fired=await qa.state();assert.ok(fired.player.energy<before.player.energy);near(fired.player.weaponChargeSeconds,0);near(hudOf(fired).charge,0);
  qa.pass('primary click emits a paid real projectile; releasing native aim clears both charge owner and rail',{before,after:fired});
  if(mode==='mobile')await nativeHealing();
}
async function nativeHealing(){
  let state=await qa.state();assert.ok(state.player.medicomps>0,'The existing armour must supply a native medicomp; no grant is made');
  const initialHealth=state.player.health;
  await qa.canvas().focus();await page.keyboard.down('KeyD');
  try{await page.waitForFunction(health=>{const p=document.querySelector('canvas.hunt-canvas').__huntQaState.player;return p.health<health||p.x>625;},initialHealth,{timeout:15000});}finally{await page.keyboard.up('KeyD');}
  await page.waitForFunction(health=>document.querySelector('canvas.hunt-canvas').__huntQaState.player.health<health,initialHealth,{timeout:20000});
  const wounded=await qa.state();assert.ok(wounded.player.health>0&&wounded.player.health<wounded.player.maxHealth);
  await qa.canvas().focus();await page.keyboard.down('KeyQ');
  try{await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas').__huntQaState.player.x<430,null,{timeout:15000});}finally{await page.keyboard.up('KeyQ');}
  await qa.waitSim(.15);state=await qa.state();qa.pass('native movement entered the real stationary hostile reach, incurred actual damage and retreated',{beforeHealth:initialHealth,wounded,retreated:state});
  await page.evaluate(()=>{window.__fpsReferenceMedicalSamples=new Promise(resolve=>{const samples=[],started=performance.now();
    const read=()=>{const c=document.querySelector('canvas.hunt-canvas'),g=c.__huntQaState;return{elapsed:g.elapsed,health:g.player.health,medicomps:g.player.medicomps,treatment:structuredClone(g.player.medicompTreatment??null),view:structuredClone(c.__huntQaFirstPerson()),observedPaint:window.__fpsReferenceObservedPaint?.()??[]};};
    const tick=()=>{const before=read(),phase=before.treatment?.phase,wanted=samples.length===0?'preparation':'application';
      if(phase===wanted){const png=document.querySelector('canvas.hunt-canvas').toDataURL('image/png'),after=read();samples.push({phase,before,after,png});if(samples.length===2){resolve({samples});return;}}
      if(performance.now()-started>10000){resolve({samples,error:'Native treatment phase sampling timed out',last:before});return;}requestAnimationFrame(tick);};requestAnimationFrame(tick);});});
  await qa.canvas().focus();await page.keyboard.press('KeyH');const result=await page.evaluate(()=>window.__fpsReferenceMedicalSamples);
  assert.equal(result.error,undefined,result.error);assert.equal(result.samples.length,2);
  for(const sample of result.samples){near(sample.before.elapsed,sample.after.elapsed);assert.equal(sample.before.treatment.interrupted,false);
    assert.equal(sample.before.view.medicalAction?.kind,'medicomp');assert.equal(sample.before.view.medicalAction.phase,sample.phase==='preparation'?'prepare':'apply');
    near(sample.before.view.medicalAction.progress,Math.min(1,Math.max(0,1-sample.before.treatment.remainingSeconds/(sample.phase==='preparation'?.65:1.25))));
    liveForegroundReceipt({...sample.before,player:{health:sample.before.health}},'medicomp');
    const bytes=Buffer.from(sample.png.split(',')[1],'base64'),file='native-medical-'+sample.phase+'-canvas.png';delete sample.png;await fs.writeFile(path.join(qa.out,file),bytes);qa.report.captures.push({file,sha256:sha256(bytes),...sample,scope:'Synchronous real treatment phase; health, time, charges and treatment were only read.'});}
  assert.equal(result.samples[0].before.medicomps,state.player.medicomps);assert.equal(result.samples[1].before.medicomps,state.player.medicomps-1);
  await page.waitForFunction(()=>!document.querySelector('canvas.hunt-canvas').__huntQaState.player.medicompTreatment);const healed=await qa.state();
  assert.ok(healed.player.health>state.player.health);assert.equal(healed.player.medicomps,state.player.medicomps-1);assert.equal(healed.view.medicalAction,null);assert.notEqual(foregroundOf(healed)?.mode,'medicomp');
  qa.pass('actual H treatment owns both healing-tool poses, consumes at the native application phase and completes real healing',{before:state,phases:result.samples.map(sample=>({phase:sample.phase,before:sample.before})),after:healed});
}
async function islesCase(){
  await qa.start();await qa.mode('fps-mobile');await qa.canvas().focus();await page.keyboard.press('KeyU');await qa.waitSim(.15);
  const state=await qa.state();assert.equal(state.view.activeItem?.id,'plasma-caster');liveForegroundReceipt(state,'wrist-computer');assert.equal(hudOf(state).chargeWeapon,'plasma-caster');
  await page.keyboard.down('KeyK');await page.keyboard.down('KeyF');await qa.waitSim(.3);const charging=await qa.state();assert.ok(charging.equipment.chargeSeconds>0);assert.ok(hudOf(charging).charge>0);near(barOf(charging)?.ratio,hudOf(charging).charge);const visibility=await chargeBarVisibility('isles-computer-charge-above-touch-footer');await qa.capture('isles-computer-charging');
  const before=await qa.state();await page.keyboard.up('KeyF');await page.keyboard.up('KeyK');await qa.waitSim(.1);const fired=await qa.state();assert.ok(fired.equipment.energy<before.equipment.energy);assert.ok(fired.equipment.sequence>before.equipment.sequence||fired.view.firedReceipt?.id==='plasma-caster'&&fired.view.firedReceipt.startedAt>=before.elapsed,'A real native projectile/accepted fired receipt must corroborate the debit');near(fired.equipment.chargeSeconds,0);near(hudOf(fired).charge,0);
  qa.pass('actual Isles aim hold and fire use native charge, a visible HUD rail above touch controls and real energy debit',{before,charging,visibility,after:fired});
  const beforeHeal=await qa.state();near(hudOf(beforeHeal).health,hudOf(beforeHeal).maxHealth);await page.keyboard.press('KeyH');await qa.waitSim(.1);const afterHeal=await qa.state();assert.equal(afterHeal.equipment.medicomps,beforeHeal.equipment.medicomps);assert.equal(afterHeal.equipment.healRemaining,0);assert.notEqual(foregroundOf(afterHeal)?.mode,'medicomp');
  qa.pass('actual H input at full Isles health leaves stock and healing pose unchanged',{before:beforeHeal,after:afterHeal,scope:'Observed full-health input guard; no separate acceptance/refusal receipt is invented.'});
  await qa.mode('fps-fixed');await qa.capture('isles-fixed-computer');qa.pass('real Isles fixed mode paints the same owned wrist-computer reference foreground',{state:await qa.state()});
}
let failure;
try{if(host==='gallery')await galleryCase();else if(host==='native')await nativeCase();else if(host==='isles')await islesCase();else throw Error('Unknown reference host '+host);}
catch(error){failure=error;qa.report.failureState=host==='gallery'?await page.evaluate(()=>window.__fpsReferenceGallery.snapshot()).catch(()=>null):await qa.state().catch(()=>null);console.error(error.stack??error);}
const result=await qa.finish(failure);assert.ok(result.checks.length>0);assert.equal(result.technicalPass,true);if(failure)throw failure;
