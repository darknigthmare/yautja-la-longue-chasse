/** Real-hub QA for the five Homeworld acts (HomeworldCampaignActsV1).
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
const output=path.resolve('production/qa/evidence/homeworld-campaign-acts-v1-20261206/hub');
await fs.mkdir(output,{recursive:true});
const qa=homeworldSceneSsrV78();
const bloodedSource=bloodedThroughTemple();
const world=qa.load('app/game/systems/homeworldWorldV77.ts');
const gate=world.HOMEWORLD_POINTS_V77.find(p=>p.regionId==='first-city-ruins');assert(gate,'gate');
const bootstrap=await build({stdin:{contents:"import * as save from './app/game/save';import * as slots from './app/game/systems/campaignSlots';import * as location from './app/game/systems/homeworldLocationV77';window.__actsHubV1={...save,...slots,...location};",resolveDir:root,loader:'ts'},bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',logLevel:'silent'});
const report={viewport,httpErrors:[],rankPath:'bloodedTempleAdmissionV174 + Temple of the Three Shadows played to blooding-mark; getChronicleRank === blooded asserted in node',scope:'Declared normalized checkpoint at the First City Ruins gate; real UI afterwards. Not browser travel, not a played First Tracks, not a completed hunt.',gate:{id:gate.id,levelId:gate.levelId,x:gate.x,y:gate.y},checks:[],observations:{},captures:[],errors:[],consoleErrors:[]};
const check=(name,ok,detail)=>{report.checks.push({name,passed:!!ok,detail});console.log((ok?'PASS ':'FAIL ')+name,detail===undefined?'':JSON.stringify(detail).slice(0,400));};
let server,browser,page;
try{
 server=await createServer({configFile:path.join(root,'desktop/vite.config.ts'),server:{host:'127.0.0.1',port:3127,strictPort:true}});await server.listen();
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 const context=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:'reduce'});
 page=await context.newPage();page.setDefaultTimeout(60000);
 page.on('response',r=>{if(r.status()>=400)report.httpErrors.push({url:r.url(),status:r.status()});});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text().slice(0,300));});
 const shot=async name=>{const file=name+suffix+'.png';await page.screenshot({path:path.join(output,file)});report.captures.push(file);};
 await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:180000});
 await page.locator('[data-campaign-menu="main"]').waitFor({timeout:180000});
 await page.addScriptTag({content:bootstrap.outputFiles[0].text});
 const fixture=await page.evaluate(async({source,gate})=>{
  const q=window.__actsHubV1,defaults=q.defaultSave(source.createdAt);
  const save=q.normalizeSave({...defaults,...source,inventory:{...defaults.inventory,...source.inventory}});
  save.settings.masterVolume=0;
  const at=save.createdAt;
  save.homeworld={...save.homeworld,
   evidenceIds:[...new Set([...(save.homeworld.evidenceIds??[]),'suspect-trophy','memory-register','undercity-testimony'])],
   expeditions:{...(save.homeworld.expeditions??{}),
    'ash-marches':{expeditionId:'ash-marches',trueTrailInspected:true,falseTrailRejected:true,obstacleMoved:true,convoyRecovered:true,shortcutOpened:true,secretFound:true,ticks:1500},
    'glass-desert':{expeditionId:'glass-desert',terrainSurveyed:true,transportLogRecovered:true,diversionCorroborated:true,safePassageOpened:true,crossingRoute:'decoy-corridor',beaconDisposition:'disable',secretFound:false,ticks:2400}},
   witnessChoice:'protect',audienceOutcome:'protected-witness',
   inquiry:{...(save.homeworld.inquiry??{}),convoyReviewed:true},
   campaignActsV1:{version:1,steps:{'act1-flanc-marque':{at,seed:7,dishonour:0},'act2-rides':{at,seed:7,dishonour:0},'act2-enclos-detournes':{at,seed:7,dishonour:0}}}};
  save.homeworld.locationV77=q.createHomeworldCheckpointV77(at,gate.levelId,{x:gate.x,y:gate.y},null,{x:gate.x,y:gate.y});
  const normalized=q.normalizeSave(save);
  if(!q.parseSaveImport(JSON.stringify(normalized)).save)throw Error('Invalid fixture');
  localStorage.setItem(q.SAVE_STORAGE_KEY,JSON.stringify(normalized));
  const migration=await q.migrateLegacyCampaignSlot();if(!migration.ok)throw Error(migration.message);
  const saved=await q.saveCampaignCheckpoint(1,{kind:'manual',index:1,location:'homeworld',expectedRevision:q.loadCampaignSlots().slots[0].revision});if(!saved.ok)throw Error(saved.message);
  return{storageKey:q.SAVE_STORAGE_KEY,kept:{prologue:normalized.prologue??null,audience:normalized.homeworld.audienceOutcome??null,inquiry:normalized.homeworld.inquiry??null,acts:normalized.homeworld.campaignActsV1??null,evidence:normalized.homeworld.evidenceIds}};
 },{source:bloodedSource,gate:{levelId:gate.levelId,x:gate.x,y:gate.y}});
 report.observations.fixture=fixture.kept;
 const disk=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).homeworld,fixture.storageKey);
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-campaign-menu="main"]').waitFor({timeout:180000});
 const campaign=page.locator('[data-menu-section="campaign"]');if(await campaign.isVisible())await campaign.click();
 await page.locator('[data-menu-action="continue"]').click();
 await page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]').waitFor({timeout:180000});
 await page.waitForTimeout(1500);
 const panel=page.locator('[data-homeworld-campaign-acts-v1]');
 const step0=await panel.getAttribute('data-homeworld-campaign-step');
 check('Hub shows the act panel at the seeded step',step0==='act3-accusation',{step0,act:await panel.getAttribute('data-homeworld-campaign-acts-v1')});
 const overlap=await page.evaluate(()=>{const p=document.querySelector('[data-homeworld-campaign-acts-v1]').getBoundingClientRect();const hits=[];for(const el of document.querySelectorAll('[data-homeworld-hub] *')){if(el.closest('[data-homeworld-campaign-acts-v1]')||p.width===0)continue;const s=getComputedStyle(el);if(s.position!=='absolute'&&s.position!=='fixed')continue;if(s.visibility==='hidden'||s.display==='none'||Number(s.opacity)===0)continue;const r=el.getBoundingClientRect();if(r.width<4||r.height<4||r.width>=innerWidth*.9)continue;const x=Math.max(0,Math.min(p.right,r.right)-Math.max(p.left,r.left)),y=Math.max(0,Math.min(p.bottom,r.bottom)-Math.max(p.top,r.top));if(x*y>200&&!el.closest('[data-homeworld-viewport]'))hits.push({tag:el.tagName,cls:String(el.className).slice(0,60),data:Object.keys(el.dataset).slice(0,3),rect:[r.left,r.top,r.width,r.height].map(Math.round),area:Math.round(x*y)});}return{panel:[p.left,p.top,p.width,p.height].map(Math.round),viewport:[innerWidth,innerHeight],hits:hits.slice(0,12)};});
 report.observations.folded=overlap;
 const geometry=()=>page.evaluate(()=>{const box=e=>e?[e.left,e.top,e.width,e.height].map(Math.round):null;const rect=el=>el?box(el.getBoundingClientRect()):null;
  const panel=document.querySelector('[data-homeworld-campaign-acts-v1]');const header=document.querySelector('[data-homeworld-hub] header');
  const controls=header?[...header.querySelectorAll('button')].map(b=>({text:b.innerText.trim().slice(0,30),rect:rect(b)})):[];
  const atlas=[...document.querySelectorAll('[data-homeworld-hub] button')].filter(b=>/Atlas/.test(b.innerText)).map(rect);
  const mini=[...document.querySelectorAll('[data-homeworld-hub] *')].filter(e=>/minimap|mini-map|cityMap|atlasMap/i.test(String(e.className)+Object.keys(e.dataset).join(' '))).slice(0,3).map(e=>({cls:String(e.className).slice(0,50),rect:rect(e)}));
  const pr=panel?.getBoundingClientRect();const covered=pr?controls.filter(c=>c.rect&&c.rect[0]<pr.right&&c.rect[0]+c.rect[2]>pr.left&&c.rect[1]<pr.bottom&&c.rect[1]+c.rect[3]>pr.top).map(c=>c.text):[];
  return{panel:rect(panel),offsetParent:rect(panel?.offsetParent),header:rect(header),controls,atlas,mini,coveredHeaderButtons:covered};});
 report.observations.geometryFolded=await geometry();
 await shot('h1-hub-panel-folded');
 await panel.locator('summary').click();await page.waitForTimeout(500);
 const open=await page.evaluate(()=>{const p=document.querySelector('[data-homeworld-campaign-acts-v1]').getBoundingClientRect();return[p.left,p.top,p.width,p.height].map(Math.round);});
 report.observations.openRect=open;
 report.observations.geometryOpen=await geometry();
 await shot('h2-hub-panel-open-act3');
 if(layoutOnly)throw Object.assign(Error('layout-only stop'),{layoutOnly:true});
 await panel.locator('[data-homeworld-campaign-option="galeries"]').click();await page.waitForTimeout(800);
 const afterChoice=await disk();
 check('Choice persisted through the real save path',afterChoice.campaignActsV1?.steps?.['act3-accusation']?.choice==='galeries',afterChoice.campaignActsV1?.steps?.['act3-accusation']);
 const step1=await panel.getAttribute('data-homeworld-campaign-step');
 check('Panel advanced past the choice',step1!=='act3-accusation',{step1});
 await shot('h3-hub-after-choice');
 await panel.locator('summary').click();await page.waitForTimeout(300);
 await page.locator('[data-homeworld-viewport]').focus();await page.keyboard.press('KeyE');await page.waitForTimeout(1200);
 const hint=page.locator('[data-homeworld-campaign-gate]');
 const hintVisible=await hint.isVisible().catch(()=>false);
 check('Region dialog shows the campaign-step hint',hintVisible,hintVisible?{step:await hint.getAttribute('data-homeworld-campaign-gate'),text:(await hint.innerText()).slice(0,240)}:null);
 await shot('h4-region-dialog-hint');
 const start=page.locator('[data-homeworld-region-hunt-v1="first-city-ruins"]');
 await start.click();await page.locator('[data-homeworld-region-hunt-v1="briefing"]').waitFor();
 const line=page.locator('[data-homeworld-campaign-hunt]');
 check('Briefing carries the campaign line',await line.isVisible(),await line.innerText().catch(()=>null));
 await shot('h5-campaign-briefing');
 await page.locator('[data-homeworld-region-hunt-start]').click();
 await page.locator('[data-homeworld-region-hunt-v1="hunt"]').waitFor();await page.waitForTimeout(1500);
 await shot('h6a-hunt-insertion-briefing');
 await page.getByRole('button',{name:'Commencer la chasse',exact:true}).click();await page.waitForTimeout(4000);
 await shot('h6-campaign-hunt-in-play');
 await page.keyboard.press('Escape');await page.waitForTimeout(1200);
 await page.getByRole('button',{name:'Abandonner la chasse',exact:true}).click();await page.waitForTimeout(800);
 const confirm=page.getByRole('button',{name:/^Abandonner|Confirmer/});
 if(await page.locator('[data-homeworld-region-hunt-v1="debrief"]').count()===0&&await confirm.count())await confirm.first().click();
 await page.locator('[data-homeworld-region-hunt-v1="debrief"]').waitFor();
 const result=page.locator('[data-homeworld-campaign-result]');
 check('Debrief shows the campaign step result',await result.isVisible(),await result.innerText().catch(()=>null));
 await shot('h7-debrief-withdrawn');
 await page.locator('[data-homeworld-region-hunt-continue]').click();
 const readToasts=()=>page.evaluate(()=>[...document.querySelectorAll('[role="status"],[aria-live]')].map(e=>e.innerText.trim()).filter(Boolean).slice(0,6));
 let toast=[];const toastStart=Date.now();
 for(let i=0;i<100&&!toast.some(t=>/étape|campagne|acte/i.test(t));i++){toast=await readToasts();if(!toast.some(t=>/étape|campagne|acte/i.test(t)))await page.waitForTimeout(100);}
 report.observations.toastWaitMs=Date.now()-toastStart;
 await shot('h8-hub-after-withdrawal');
 report.observations.toastCandidates=toast;
 check('Toast mentions the campaign step after withdrawal',toast.some(t=>/étape|campagne|acte/i.test(t)),toast);
 const final=await disk();
 report.observations.finalLedger={acts:final.campaignActsV1,regionHunt:final.regionHuntsV1?.['first-city-ruins']??final.regionHuntsV1??null};
 check('Withdrawal did not complete the campaign step',!final.campaignActsV1?.steps?.[step1],{step1});
}catch(error){if(error?.layoutOnly){report.layoutOnly=true;}else{try{await page?.screenshot({path:path.join(output,'failure.png')});report.captures.push('failure.png');}catch{}report.failure=String(error?.stack??error).slice(0,1200);console.error(error);}}
finally{await fs.writeFile(path.join(output,'report'+suffix+'.json'),JSON.stringify(report,null,1));await browser?.close();await server?.close();}
