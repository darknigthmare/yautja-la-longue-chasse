/** Trophy pass (finished campaign hunt, end of Act I) + real-hub QA for the five Homeworld acts (HomeworldCampaignActsV1).
 * Declared normalized checkpoint (not browser travel) at the First City Ruins gate,
 * then real UI: act panel, a choice through persistProgress, a campaign hunt from the
 * region gate, withdrawal through the hunt pause menu, debrief + toast + saved ledgers. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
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
const baseUrl='http://127.0.0.1:3127';
const viewport={width:Number(process.env.YAUTJA_ACTS_W??1440),height:Number(process.env.YAUTJA_ACTS_H??1000)};
const layoutOnly=process.env.YAUTJA_ACTS_LAYOUT_ONLY==='1';
const suffix=process.env.YAUTJA_ACTS_SUFFIX??'';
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
const report={staging:['S1 settings.huntAccessibility.ritualTiming=unlimited (player option)','S2 profile.rankId mirrored to the chronicle rank (blooded), clan marks 10000; kha_rha recruited via V153 trust exercises, bond set to 50','S3 hunt: Alpha health set to 1 and hunter placed beside it','S4 hunt: hunter placed on the extraction beacon after the trophy rite'],viewport,httpErrors:[],rankPath:'bloodedTempleAdmissionV174 + Temple of the Three Shadows played to blooding-mark; getChronicleRank === blooded asserted in node',scope:'Declared normalized checkpoint at the First City Ruins gate; real UI afterwards. Not browser travel, not a played First Tracks, not a completed hunt.',gate:{id:gate.id,levelId:gate.levelId,x:gate.x,y:gate.y},checks:[],observations:{},captures:[],errors:[],consoleErrors:[]};
const flush=()=>fs.writeFile(path.join(output,'report'+suffix+'.json'),JSON.stringify(report,null,1)).catch(()=>{});
const check=(name,ok,detail)=>{report.checks.push({name,passed:!!ok,detail});flush();console.log((ok?'PASS ':'FAIL ')+name,detail===undefined?'':JSON.stringify(detail).slice(0,400));};
let server,browser,page;
const KEY={left:'ArrowLeft',right:'ArrowRight',melee:'KeyJ',interact:'KeyE'};
try{
 server=await createServer({configFile:path.join(root,'desktop/vite.config.ts'),plugins:[{name:'acts-qa-icon-v1',transformIndexHtml(html){return html.replace('</head>','<link rel="icon" type="image/png" href="/game/homeworld/v81/prime-sky.png"/></head>');}}],server:{host:'127.0.0.1',port:3127,strictPort:true}});await server.listen();
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 const context=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:'reduce'});
 await context.addInitScript(()=>{window.__HUNT_QA_EXPOSE__=true;});
 context.on('response',r=>{if(r.status()>=400)report.httpErrors.push({url:r.url(),status:r.status(),type:r.request().resourceType(),frame:r.frame()?.url?.()??null});});
 context.on('requestfailed',r=>report.httpErrors.push({url:r.url(),failed:r.failure()?.errorText,type:r.resourceType()}));
 page=await context.newPage();page.setDefaultTimeout(60000);
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push({text:m.text().slice(0,300),url:m.location()?.url??null});});
 const shot=async name=>{const file=name+suffix+'.png';await page.screenshot({path:path.join(output,file)});report.captures.push(file);report.lastStage=name;await flush();};
 const until=ms=>{const end=Date.now()+ms;return()=>Date.now()<end;};
 await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:180000});
 await page.locator('[data-campaign-menu="main"]').waitFor({timeout:180000});
 await page.addScriptTag({content:bootstrap.outputFiles[0].text});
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
 const disk=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).homeworld,fixture.storageKey);
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-campaign-menu="main"]').waitFor({timeout:180000});
 const campaign=page.locator('[data-menu-section="campaign"]');if(await campaign.isVisible())await campaign.click();
 await page.locator('[data-menu-action="continue"]').click();
 await page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]').waitFor({timeout:180000});
 await page.waitForTimeout(1000);
 const panel=page.locator('[data-homeworld-campaign-acts-v1]');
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
 const S=fn=>page.evaluate(fn);
 const peek=()=>S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const b=s.boss,p=s.player;return{phase:s.phase,boss:{x:Math.round(b.x),y:Math.round(b.y),w:b.width,h:b.height,active:b.active,alive:b.alive,health:b.health},player:{x:Math.round(p.x),y:Math.round(p.y),w:p.width,h:p.height,onGround:p.onGround},extraction:s.world.extraction,ritual:s.trophyRitual?{phase:s.trophyRitual.phase,cue:s.trophyRitual.cueIndex,seq:s.trophyRitual.sequence,status:s.trophyRitual.status}:null,extracting:s.trophyExtracting,mount:s.mountV1?{phase:s.mountV1.state?.phase,mountId:s.mountV1.rider?.mountId??s.mountV1.mountId??null}:null};});
 report.observations.huntStart=await peek();
 await shot('t3-hunt-start');
 // STAGING S3 (named): Alpha active at 1 HP, hunter placed just west of it, facing east.
 await S(()=>{const s=document.querySelector('canvas.hunt-canvas').__huntQaState;const b=s.boss,p=s.player;b.active=true;b.health=1;p.x=b.x-p.width-14;p.y=b.y+b.height-p.height;p.vx=0;p.vy=0;if('velocityX'in p)p.velocityX=0;if('facing'in p)p.facing=1;if(s.phase==='tracking')s.phase='target';});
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
  await page.keyboard.press('KeyE');await page.waitForTimeout(400);}
 report.observations.beforeDebrief=await peek().catch(()=>null);
 await page.locator('[data-homeworld-region-hunt-v1="debrief"]').waitFor({timeout:30000});
 const result=page.locator('[data-homeworld-campaign-result]');
 check('Debrief campaign row says the condition is met',/condition remplie/i.test(await result.innerText().catch(()=>'')),await result.innerText().catch(()=>null));
 await shot('t6-debrief-trophy');
 await page.locator('[data-homeworld-region-hunt-continue]').click();
 const readToasts=()=>page.evaluate(()=>[...document.querySelectorAll('[role="status"],[aria-live]')].map(e=>e.innerText.trim()).filter(Boolean).slice(0,6));
 let toast=[];for(let i=0;i<100;i++){toast=await readToasts();if(toast.some(t=>/étape|acte|campagne|licence/i.test(t)))break;await page.waitForTimeout(100);}
 report.observations.toast=toast;
 check('Toast after the trophy names the step / act',toast.some(t=>/étape|acte|campagne|licence/i.test(t)),toast);
 await shot('t7-hub-toast');
 const final=await disk();
 report.observations.ledger=final.campaignActsV1;report.observations.regionHunt=final.regionHuntsV1;
 check('Step marked done in the save',!!final.campaignActsV1?.steps?.['act1-flanc-marque']?.seed!==undefined&&final.campaignActsV1?.steps?.['act1-flanc-marque']?.dishonour===0,final.campaignActsV1?.steps?.['act1-flanc-marque']);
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
 const second=await peek();report.observations.secondHunt=second;
 check('A mount is offered in the next region hunt',!!second.mount,second.mount);
 await shot('t10-next-hunt-mount');
}catch(error){try{await page?.screenshot({path:path.join(output,'failure'+suffix+'.png')});report.captures.push('failure.png');}catch{}report.failure=String(error?.stack??error).slice(0,1200);console.error(error);}
finally{await fs.writeFile(path.join(output,'report'+suffix+'.json'),JSON.stringify(report,null,1));await browser?.close();await server?.close();}
