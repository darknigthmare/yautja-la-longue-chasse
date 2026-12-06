/** Trophy pass (finished campaign hunt, end of Act I) + real-hub QA for the five Homeworld acts (HomeworldCampaignActsV1).
 * Declared normalized checkpoint (not browser travel) at the First City Ruins gate,
 * then real UI: act panel, a choice through persistProgress, a campaign hunt from the
 * region gate, withdrawal through the hunt pause menu, debrief + toast + saved ledgers. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
import {homeworldSceneSsrV78} from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {bloodedTempleAdmissionV174} from '../tests/helpers/blooded-temple-fixture-v174.mjs';
/** Blooded through the real rank path: Quatza-Rij triad admission, then the Temple of the
 * Three Shadows played to its blooding mark (same sequence as elite-recognition-played-v175). */
function bloodedThroughTemple(){
 const temple=qa.load('app/game/systems/bloodedTempleV174.ts'),chronicle=qa.load('app/game/systems/clanChronicle.ts');
 let save=bloodedTempleAdmissionV174();let time=Date.parse(save.createdAt)+86400000;
 const play=action=>{const result=temple.advanceBloodedTempleV174(save,{action,expectedRevision:save.bloodedTempleV174?.events.length??0},time+=100);assert.ok(result.ok,result.notice);save={...save,...result.update};};
 play('present');
 for(const [index,room]of temple.BLOODED_ROOMS.entries()){
  if(room.lane)play('lane');play('right');play('right');play('interact');
  if(index===0){play('interact');play('lane');}
  play('right');
  if('hunter' in room)for(const attack of room.attacks){play(attack==='charge'?'guard':'dodge');play('signal');play('strike');}
  if(index===4)play('interact');
  play('right');play('right');play('next');
 }
 for(let r=0;r<2;r++){for(const mark of [0,1,4,7])play({mark});play('seal-mark');}
 play('return-tools');
 const rank=chronicle.getChronicleRank(save.prologue?.chronicle);assert.equal(rank,'blooded','real rank path must reach blooded');
 return save;
}
const root=fileURLToPath(new URL('..',import.meta.url));process.chdir(root);
const port=Number(process.env.YAUTJA_ACTS_PORT??3312);
const baseUrl=`http://127.0.0.1:${port}`;
const viewport={width:Number(process.env.YAUTJA_ACTS_W??1440),height:Number(process.env.YAUTJA_ACTS_H??1000)};
const layoutOnly=process.env.YAUTJA_ACTS_LAYOUT_ONLY==='1';
/* The run is split in two capped phases (each under 5 min at ~2 fps headless):
 * hunt  — fixture, hub, campaign hunt to its end, debrief, toast, save; stores the browser storage;
 * after — reopens the hub from that storage: Act II panel, reward chip, next region hunt mount. */
const phase=process.env.YAUTJA_ACTS_PHASE==='after'?'after':'hunt';
const stateFile=process.env.YAUTJA_ACTS_STATE??path.join(os.tmpdir(),'yautja-acts-trophy-state.json');
const suffix=process.env.YAUTJA_ACTS_SUFFIX??(phase==='after'?'-after':'');
const output=path.resolve('production/qa/evidence/homeworld-campaign-acts-v1-20261206/trophy');
await fs.mkdir(output,{recursive:true});
const qa=homeworldSceneSsrV78();
const bloodedSource=bloodedThroughTemple();
/* STAGING S2 (named): recruit kha_rha through the real V153 trust-exercise path, then set bond 50 (hunt minBond). */
const mounts=qa.load('app/game/systems/mobility/mountsV153.ts');
function withRecruitedMount(save){
 const GOOD={'approach-without-fire':'no-fire','shared-scent':'scent-first','short-circuit':'stop-return'};let ev=0;
 let s={...save,profile:{...save.profile,rankId:'blooded',acquiredRankIdV166:'blooded',clanMarks:Math.max(10000,save.profile.clanMarks??0)}};
 const act=cmd=>{const r=mounts.actMountsV153(s,{ownerCreatedAt:s.createdAt,expectedRevision:s.mountsV153?.revision??0,...cmd});assert(r.accepted,r.message);s={...s,mountsV153:r.state,profile:{...s.profile,clanMarks:r.clanMarks}};};
 act({type:'begin-trial',mountId:'kha_rha'});
 for(const [exerciseId,optionId]of Object.entries(GOOD))act({type:'trust-exercise',trialId:'trial-kha-rha',exerciseId,optionId,eventId:'ev-acts-'+(++ev)});
 act({type:'recruit',mountId:'kha_rha',trialId:'trial-kha-rha'});
 Object.assign(s.mountsV153.mounts[0],{bond:50,fatigue:0,injury:0});
 assert.equal(mounts.inspectMountsV153(s.mountsV153,s.createdAt).status,'valid');
 return s;
}
const stagedSource=withRecruitedMount(bloodedSource);
const world=qa.load('app/game/systems/homeworldWorldV77.ts');
const gate=world.HOMEWORLD_POINTS_V77.find(p=>p.regionId==='ash-marches');assert(gate,'gate');
const bootstrap=await build({stdin:{contents:"import * as save from './app/game/save';import * as slots from './app/game/systems/campaignSlots';import * as location from './app/game/systems/homeworldLocationV77';window.__actsHubV1={...save,...slots,...location};",resolveDir:root,loader:'ts'},bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',logLevel:'silent'});
const report={staging:['S5 capture only (after phase): in the next hunt, hunter moved beside the mount post for the screenshot',"S3b' capture only: after the break, hunter moved beside the broken pillar for the stump screenshot",'S1 settings.huntAccessibility.ritualTiming=unlimited (player option)','S2 profile.rankId mirrored to the chronicle rank (blooded), clan marks 10000; kha_rha recruited via V153 trust exercises, bond set to 50','S3a hunt: hunter placed beside each wristcomp trace node; the scan itself is a real V press','S3b hunt: Alpha activated and hunter placed beyond a breakable arena pillar so the real charge AI runs into it (no plate edited)','S3c hunt: Alpha health set to 1 and hunter placed beside it; kill by real J presses','S4 hunt: hunter placed on the extraction beacon after the trophy rite'],viewport,httpErrors:[],rankPath:'bloodedTempleAdmissionV174 + Temple of the Three Shadows played to blooding-mark; getChronicleRank === blooded asserted in node',scope:'Declared normalized checkpoint at the First City Ruins gate; real UI afterwards. Not browser travel, not a played First Tracks. The hunt runs to its end with the stagings S3a–S4 named here.',gate:{id:gate.id,levelId:gate.levelId,x:gate.x,y:gate.y},checks:[],observations:{},captures:[],errors:[],consoleErrors:[]};
const flush=()=>fs.writeFile(path.join(output,'report'+suffix+'.json'),JSON.stringify(report,null,1)).catch(()=>{});
const check=(name,ok,detail)=>{report.checks.push({name,passed:!!ok,detail});flush();console.log((ok?'PASS ':'FAIL ')+name,detail===undefined?'':JSON.stringify(detail).slice(0,400));};
let server,browser,page;
const KEY={left:'ArrowLeft',right:'ArrowRight',melee:'KeyJ',interact:'KeyE'};
try{
 server=await createServer({configFile:path.join(root,'desktop/vite.config.ts'),plugins:[{name:'acts-qa-icon-v1',transformIndexHtml(html){return html.replace('</head>','<link rel="icon" type="image/png" href="/game/homeworld/v81/prime-sky.png"/></head>');}}],server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 const context=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:'reduce',...(phase==='after'?{storageState:stateFile}:{})});
 report.phase=phase;
 await context.addInitScript(()=>{window.__HUNT_QA_EXPOSE__=true;});
 context.on('response',r=>{if(r.status()>=400)report.httpErrors.push({url:r.url(),status:r.status(),type:r.request().resourceType(),frame:r.frame()?.url?.()??null});});
 context.on('requestfailed',r=>report.httpErrors.push({url:r.url(),failed:r.failure()?.errorText,type:r.resourceType()}));
 page=await context.newPage();page.setDefaultTimeout(60000);
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push({text:m.text().slice(0,300),url:m.location()?.url??null});});
 const cdp=await context.newCDPSession(page);
 const dpr=f=>cdp.send('Emulation.setDeviceMetricsOverride',{width:viewport.width,height:viewport.height,deviceScaleFactor:f,mobile:false});
 /* Interaction runs at DPR 1; captures use YAUTJA_ACTS_SHOT_DPR (default 2), then the page is put back to DPR 1.
    The DPR-2 switch crashed the renderer on the hub on 2026-12-06 (memory); use 1 on a tight machine. */
 const shotDpr=Number(process.env.YAUTJA_ACTS_SHOT_DPR??2);report.shotDpr=shotDpr;
 const shot=async name=>{const file=name+suffix+'.png';if(shotDpr!==1){await dpr(shotDpr);await page.waitForTimeout(900);}await page.screenshot({path:path.join(output,file)});if(shotDpr!==1){await dpr(1);await page.waitForTimeout(200);}report.captures.push(file);report.lastStage=name;await flush();};
 const until=ms=>{const end=Date.now()+ms;return()=>Date.now()<end;};
 const S=(fn,arg)=>page.evaluate(fn,arg);
 const peek=()=>S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const b=s.boss,p=s.player;return{phase:s.phase,boss:{x:Math.round(b.x),y:Math.round(b.y),w:b.width,h:b.height,active:b.active,alive:b.alive,health:b.health},player:{x:Math.round(p.x),y:Math.round(p.y),w:p.width,h:p.height,onGround:p.onGround},extraction:s.world.extraction,ritual:s.trophyRitual?{phase:s.trophyRitual.phase,cue:s.trophyRitual.cueIndex,seq:s.trophyRitual.sequence,status:s.trophyRitual.status}:null,extracting:s.trophyExtracting,mount:s.mountV1?{phase:s.mountV1.state?.phase,mountId:s.mountV1.rider?.mountId??s.mountV1.mountId??null}:null,armorPlates:s.bossMechanics?.armorPlates??null,brokenPillars:[...(s.brokenPillarIds??[])],scans:(s.scanNodes??[]).map(n=>n.scanned),honorEvents:(s.honorEvents??[]).map(e=>({id:e.id,kind:e.kind,value:e.value,label:e.label})),health:Math.round(p.health??0)};});
 const panel=page.locator('[data-homeworld-campaign-acts-v1]');
 let storageKey=null;const disk=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).homeworld,storageKey);
 const openHub=async()=>{const campaign=page.locator('[data-menu-section="campaign"]');if(await campaign.isVisible())await campaign.click();
  await page.locator('[data-menu-action="continue"]').click();
  await page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]').waitFor({timeout:180000});await page.waitForTimeout(1000);};
 const checkSaved=async()=>{const final=await disk();
  report.observations.ledger=final.campaignActsV1;report.observations.regionHunt=final.regionHuntsV1;
  const doneEntry=final.campaignActsV1?.steps?.['act1-flanc-marque'];
  check('Step marked done in the save',!!doneEntry&&Number.isInteger(doneEntry.seed)&&doneEntry.dishonour===0,doneEntry??null);};
 await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:180000});
 await page.locator('[data-campaign-menu="main"]').waitFor({timeout:180000});
 await page.addScriptTag({content:bootstrap.outputFiles[0].text});
 if(phase==='hunt'){
 const fixture=await page.evaluate(async({source,gate})=>{
  const q=window.__actsHubV1,defaults=q.defaultSave(source.createdAt);
  const save=q.normalizeSave({...defaults,...source,inventory:{...defaults.inventory,...source.inventory}});
  save.settings.masterVolume=0;
  save.settings.huntAccessibility={...(save.settings.huntAccessibility??{}),ritualTiming:'unlimited'};
  const at=save.createdAt;
  save.homeworld={...save.homeworld,
   evidenceIds:['suspect-trophy','memory-register'],
   expeditions:{...(save.homeworld.expeditions??{}),'ash-marches':{expeditionId:'ash-marches',trueTrailInspected:true,falseTrailRejected:true,obstacleMoved:true,convoyRecovered:true,shortcutOpened:true,secretFound:true,ticks:1500}}};
  delete save.homeworld.campaignActsV1;
  save.homeworld.locationV77=q.createHomeworldCheckpointV77(at,gate.levelId,{x:gate.x,y:gate.y},null,{x:gate.x,y:gate.y});
  const normalized=q.normalizeSave(save);
  if(!q.parseSaveImport(JSON.stringify(normalized)).save)throw Error('Invalid fixture');
  localStorage.setItem(q.SAVE_STORAGE_KEY,JSON.stringify(normalized));
  const migration=await q.migrateLegacyCampaignSlot();if(!migration.ok)throw Error(migration.message);
  const saved=await q.saveCampaignCheckpoint(1,{kind:'manual',index:1,location:'homeworld',expectedRevision:q.loadCampaignSlots().slots[0].revision});if(!saved.ok)throw Error(saved.message);
  return{storageKey:q.SAVE_STORAGE_KEY,kept:{evidence:normalized.homeworld.evidenceIds,ash:!!normalized.homeworld.expeditions['ash-marches'],ritual:normalized.settings.huntAccessibility?.ritualTiming,mounts:normalized.mountsV153?.mounts?.map(m=>({id:m.id,bond:m.bond}))??null}};
 },{source:stagedSource,gate:{levelId:gate.levelId,x:gate.x,y:gate.y}});
 report.observations.fixture=fixture.kept;
storageKey=fixture.storageKey;
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-campaign-menu="main"]').waitFor({timeout:180000});
await openHub();
 const step0=await panel.getAttribute('data-homeworld-campaign-step');
 check('Hub opens on the last Act I hunt step',step0==='act1-flanc-marque',{step0});
 await panel.locator('summary').click();await page.waitForTimeout(300);await shot('t1-panel-act1-before');await panel.locator('summary').click();
 await page.locator('[data-homeworld-viewport]').focus();await page.keyboard.press('KeyE');await page.waitForTimeout(1000);
 const regionText=await page.locator('[data-homeworld-campaign-gate]').locator('xpath=..').innerText().catch(()=>'');
 report.observations.dialogText=regionText.slice(0,900);
 await shot('t2-region-dialog');
 await page.locator('[data-homeworld-region-hunt-v1="ash-marches"]').click();await page.locator('[data-homeworld-region-hunt-v1="briefing"]').waitFor();
 await page.locator('[data-homeworld-region-hunt-start]').click();
 await page.locator('[data-homeworld-region-hunt-v1="hunt"]').waitFor();
 await page.getByRole('button',{name:'Commencer la chasse',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas')?.__huntQaState,null,{timeout:60000});
 await page.evaluate(()=>document.querySelector('canvas.hunt-canvas')?.scrollIntoView({block:'end'}));
 report.observations.huntStart=await peek();
 await shot('t3-hunt-start');
 const Q=`document.querySelector('canvas.hunt-canvas').__huntQaState`;void Q;
 // STAGING S3a (named): hunter placed beside each trace node; the scan is a real V press.
 const nodes=await S(()=>document.querySelector('canvas.hunt-canvas').__huntQaState.scanNodes.map(n=>({id:n.id,x:n.x,y:n.y})));
 report.observations.scanNodes=nodes;
 for(const [index,node]of nodes.entries()){
  for(const live=until(20000);live();){const v=await peek();if(v.scans[index])break;
   await S(n=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState,p=s.player;p.x=n.x-p.width/2;p.vx=0;if('velocityX'in p)p.velocityX=0;},node);
   await page.keyboard.press('KeyV');await page.waitForTimeout(900);}
 }
 for(const live=until(10000);live();){const v=await peek();if(v.phase!=='tracking')break;await page.waitForTimeout(300);}
 report.observations.afterScans=await peek();await flush();
 check('Scan objective completed by real V presses',(await peek()).scans.every(Boolean),{scans:(await peek()).scans,phase:(await peek()).phase});
 // STAGING S3b (named): Alpha activated, hunter placed beyond a breakable pillar; the real charge AI breaks it.
 const pillars=await S(()=>document.querySelector('canvas.hunt-canvas').__huntQaState.world.covers.filter(c=>c.destructible).map(c=>({id:c.id,x:c.x,y:c.y,w:c.width,h:c.height})));
 report.observations.pillars=pillars;
 let pillarShot=false,breakShot=false;
 for(const live=until(90000);live();){const v=await peek();
  if(v.brokenPillars.length){if(!breakShot){await shot('t4a-pillar-break');breakShot=true;}
   // CAPTURE-ONLY placement (named, S3b'): hunter moved beside the broken pillar so the stump is in view.
   const broken=pillars.find(q=>v.brokenPillars.includes(q.id));
   if(broken){await S(({x})=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState,p=s.player;p.x=x;p.vx=0;if('velocityX'in p)p.velocityX=0;},{x:broken.x-220});await page.waitForTimeout(1200);await shot('t4b-pillar-stump');}
   break;}
  const bc=v.boss.x+v.boss.w/2;
  const target=pillars.filter(q=>Math.abs(q.x+q.w/2-bc)>=150).sort((a,b)=>Math.abs(a.x-bc)-Math.abs(b.x-bc))[0]??pillars[0];
  if(!target)break;
  const side=target.x+target.w/2<bc?-1:1;const px=side<0?target.x-260:target.x+target.w+190;
  await S(({px})=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState,p=s.player;s.boss.active=true;if(Math.abs(p.x-px)>120){p.x=px;p.vx=0;if('velocityX'in p)p.velocityX=0;}},{px});
  if(!pillarShot){await page.waitForTimeout(600);await shot('t3b-arena-pillar');pillarShot=true;}
  await page.waitForTimeout(400);}
 report.observations.afterPillar=await peek();await flush();
 check('A region pillar breaks a plate under the real charge',(await peek()).brokenPillars.length>0&&(await peek()).armorPlates<3,{broken:(await peek()).brokenPillars,plates:(await peek()).armorPlates});
 // STAGING S3c (named): Alpha active at 1 HP, hunter placed just west of it, facing east.
 await S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const b=s.boss,p=s.player;b.active=true;b.health=1;p.x=b.x-p.width-14;p.y=b.y+b.height-p.height;p.vx=0;p.vy=0;if('velocityX'in p)p.velocityX=0;if('facing'in p)p.facing=1;});
 report.observations.afterS3=await peek();
 for(const live=until(45000);live();){const v=await peek();if(!v.boss.alive||v.phase==='trophy'){await page.keyboard.press('KeyE');break;}
  await S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const b=s.boss,p=s.player;if(b.health>1)b.health=1;if(Math.abs(p.x+p.width-b.x)>40){p.x=b.x-p.width-14;p.y=b.y+b.height-p.height;}});
  await page.keyboard.press('KeyJ');await page.waitForTimeout(120);}
 report.observations.afterKill=await peek();await flush();
 for(const live=until(10000);live();){const v=await peek();if(v.extracting||v.ritual)break;
  await S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const b=s.boss,p=s.player;if(Math.abs(p.x+p.width/2-(b.x+b.width/2))>60){p.x=b.x+b.width/2-p.width/2-30;p.y=b.y+b.height-p.height;}});
  await page.keyboard.press('KeyE');await page.waitForTimeout(150);}
 report.observations.riteStart=await peek();await flush();
 await shot('t4-alpha-down');
 let riteShot=false,lastCue=-1;
 for(const live=until(60000);live();){const v=await peek();if(v.phase==='extraction'||v.phase==='finished')break;
  if(v.ritual&&v.ritual.phase==='cue'&&v.ritual.status==='active'&&v.ritual.cue!==lastCue){if(!riteShot){await shot('t5-trophy-rite');riteShot=true;}
   await page.keyboard.press(KEY[v.ritual.seq[v.ritual.cue]]);lastCue=v.ritual.cue;}
  else if(v.ritual&&v.ritual.status==='failed'){report.observations.riteFailed=v;break;}
  await page.waitForTimeout(80);}
 report.observations.afterRite=await peek();await flush();
 // STAGING S4 (named): hunter placed on the extraction beacon (drop ship boards on its own).
 for(let i=0,live=until(60000);live();i++){const ok=await page.locator('[data-homeworld-region-hunt-v1="debrief"]').count();if(ok)break;
  if(i%10===0)await S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const p=s.player,e=s.world.extraction;p.x=e.x-p.width/2;p.y=(e.y??p.y)-p.height-20;p.vx=0;});
  const last=await peek().catch(()=>null);if(last)report.observations.lastHuntState=last;
  await page.keyboard.press('KeyE');await page.waitForTimeout(400);}
 report.observations.beforeDebrief=await peek().catch(()=>null);
 report.observations.honorEventsAtEnd=report.observations.beforeDebrief?.honorEvents??report.observations.lastHuntState?.honorEvents??null;await flush();
 await page.locator('[data-homeworld-region-hunt-v1="debrief"]').waitFor({timeout:30000});
 const result=page.locator('[data-homeworld-campaign-result]');
 check('Debrief campaign row says the condition is met',/condition remplie/i.test(await result.innerText().catch(()=>'')),await result.innerText().catch(()=>null));
 await shot('t6-debrief-trophy');
 await page.locator('[data-homeworld-region-hunt-continue]').click();
 // The toast lives 2.6 s of real time; at ~2 fps headless, capture it the moment it is attached.
 const toastNode=page.locator('.toast',{hasText:/étape|acte|campagne|licence/i});
 const toastSeen=await toastNode.waitFor({state:'attached',timeout:20000}).then(()=>true).catch(()=>false);
 const toastText=toastSeen?await toastNode.first().textContent().catch(()=>null):null;
 if(toastSeen){await page.screenshot({path:path.join(output,'t7a-toast-visible'+suffix+'.png')}).catch(()=>{});report.captures.push('t7a-toast-visible'+suffix+'.png');}
 report.observations.toastVisibleCapture=toastSeen;
 const readToasts=()=>page.evaluate(()=>[...document.querySelectorAll('[role="status"],[aria-live]')].map(e=>e.innerText.trim()).filter(Boolean).slice(0,6));
 let toast=toastText?[toastText.trim()]:[];for(let i=0;i<100&&!toast.some(t=>/étape|acte|campagne|licence/i.test(t));i++){toast=await readToasts();if(toast.some(t=>/étape|acte|campagne|licence/i.test(t)))break;await page.waitForTimeout(100);}
 report.observations.toast=toast;
 check('Toast after the trophy names the step / act',toast.some(t=>/étape|acte|campagne|licence/i.test(t)),toast);
 await shot('t7-hub-toast');
 await checkSaved();
 await context.storageState({path:stateFile});report.observations.stateFile=stateFile;await flush();
 }else{
 storageKey=await page.evaluate(()=>window.__actsHubV1.SAVE_STORAGE_KEY);
 await openHub();
 await checkSaved();
 const step1=await panel.getAttribute('data-homeworld-campaign-step');
 check('Panel advances to Act II',step1==='act2-balise'||/^act2-/.test(step1??''),{step1,act:await panel.getAttribute('data-homeworld-campaign-acts-v1')});
 await panel.locator('summary').click();await page.waitForTimeout(300);
 const chips=await panel.innerText();
 check('Reward chip « Licence des enclos » shown',chips.includes('Licence des enclos'),null);
 await shot('t8-panel-act2-licence');
 await panel.locator('summary').click();
 await page.locator('[data-homeworld-viewport]').focus();await page.keyboard.press('KeyE');await page.waitForTimeout(1000);
 await page.locator('[data-homeworld-region-hunt-v1="ash-marches"]').click();await page.locator('[data-homeworld-region-hunt-v1="briefing"]').waitFor();
 await shot('t9-next-briefing');
 await page.locator('[data-homeworld-region-hunt-start]').click();await page.locator('[data-homeworld-region-hunt-v1="hunt"]').waitFor();
 await page.getByRole('button',{name:'Commencer la chasse',exact:true}).click().catch(()=>{});
 await page.waitForFunction(()=>document.querySelector('canvas.hunt-canvas')?.__huntQaState,null,{timeout:60000});await page.waitForTimeout(1500);
 const second=await peek();
 second.ride=await S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const m=s.customLevel?.mounts;return m?{rider:{mountId:m.rider.mountId,name:m.rider.name,bond:m.rider.bond},zones:m.zones.map(z=>({id:z.id,x0:z.x0,x1:z.x1,postX:z.postX})),mountX:s.mountV1?.state?.mountX??null,phase:s.mountV1?.state?.phase??null}:null;});
 report.observations.secondHunt=second;
 check('A mount is offered in the next region hunt',second.ride?.rider?.mountId==='kha_rha'&&second.ride.zones.length>0&&Number.isFinite(second.ride.mountX),second.ride);
 // CAPTURE-ONLY placement (named, S5): hunter moved beside the mount's post so the waiting mount is in view.
 if(Number.isFinite(second.ride?.mountX)){await S(({x})=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState,p=s.player;p.x=x;p.vx=0;if('velocityX'in p)p.velocityX=0;},{x:second.ride.mountX-260});await page.waitForTimeout(1500);}
 await page.evaluate(()=>document.querySelector('canvas.hunt-canvas')?.scrollIntoView({block:'end'}));
 await shot('t10-next-hunt-mount');
 }
}catch(error){try{await page?.screenshot({path:path.join(output,'failure'+suffix+'.png')});report.captures.push('failure.png');}catch{}report.failure=String(error?.stack??error).slice(0,1200);console.error(error);}
finally{await fs.writeFile(path.join(output,'report'+suffix+'.json'),JSON.stringify(report,null,1));await browser?.close();await server?.close();}
