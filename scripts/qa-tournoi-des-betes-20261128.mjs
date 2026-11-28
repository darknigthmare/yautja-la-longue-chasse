
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import {build} from 'esbuild';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';

const runtime=homeworldSceneSsrV78();
const {defaultSave,SAVE_STORAGE_KEY}=runtime.load('app/game/save.ts');
const {HOMEWORLD_BUILDINGS_V77}=runtime.load('app/game/systems/homeworldWorldV77.ts');
const {homeworldBuildingDoorwayV64}=runtime.load('app/game/systems/homeworldGeometryV64.ts');
const {homeworldInteriorForBuildingV64,isHomeworldInteriorWalkableV64,nearestHomeworldInteriorTargetV64}=runtime.load('app/game/systems/homeworldInteriorsV64.ts');
const {resolveHomeworldLocationV77}=runtime.load('app/game/systems/homeworldLocationV77.ts');
const {homeworldCivicWalkableV80}=runtime.load('app/game/systems/homeworldCivicWorldV80.ts');

const out=path.resolve('outputs/qa-tournoi-des-betes');
fs.mkdirSync(out,{recursive:true});
const report={scope:'Desktop application GameClient, actual Forge counter, real campaign writer. Adult campaign at the real Forge counter. Elite and 10000 marks are fixture inputs. Admission and BOND 75 are derived through the campaign reducer.',checks:[],errors:[],sourceCommit:process.env.MOBILITY_QA_COMMIT};
const check=(name,value)=>{assert(value,name);report.checks.push(name);console.log('PASS',name);};
const registry=runtime.load('app/game/systems/mobility/mountsV153.ts');
const rules=runtime.load('app/game/systems/mobility/mountTournamentV156.ts');
const seed=defaultSave('2026-11-28T11:00:00.000Z');
seed.profile={...seed.profile,hunterName:'QA Tournoi des Bêtes',honor:300,rankId:'elite',acquiredRankIdV166:'elite',clanMarks:10000};
seed.settings.masterVolume=0;
function writeMount(command) {
 const result=registry.actMountsV153(seed,{...command,ownerCreatedAt:seed.createdAt,expectedRevision:seed.mountsV153?.revision??0});
 assert(result.accepted,result.message);
 seed.mountsV153=result.state;
 seed.profile.clanMarks=result.clanMarks;
}
writeMount({type:'begin-trial',mountId:'kha_rha'});
const trialId=seed.mountsV153.trial.id;
for(const stage of registry.KHA_RHA_TRUST_EXERCISES_V153)writeMount({
 type:'trust-exercise',trialId,exerciseId:stage.id,optionId:stage.options.find(o=>o.ok).id,eventId:'prep-'+stage.id,
});
writeMount({type:'recruit',mountId:'kha_rha',trialId});
for(let i=0;i<15;i++){
 writeMount({type:'open-session',mountId:'kha_rha'});
 const sessionId=seed.mountsV153.session.id;
 for(let j=0;j<3;j++)writeMount({type:'exercise',sessionId,exerciseId:'groundwork',condition:'calm',eventId:'prep-groundwork-'+i+'-'+j});
 writeMount({type:'close-session',sessionId});
 writeMount({type:'care',mountId:'kha_rha',expectedCost:registry.mountCareQuoteV153(seed.mountsV153,'kha_rha')});
}
assert.equal(seed.mountsV153.mounts[0].bond,75);
const building=HOMEWORLD_BUILDINGS_V77.find(b=>b.id==='deep-forge');
const {approach,normal}=homeworldBuildingDoorwayV64(building);
const room=homeworldInteriorForBuildingV64(building.id);
const counter=room.points.find(p=>p.pointId==='forge-service');
const local=[...[40,48,56,60].flatMap(radius=>Array.from({length:32},(_,i)=>{
 const angle=2*Math.PI*i/32;
 return {x:counter.x+radius*Math.cos(angle),y:counter.y+radius*Math.sin(angle)};
}))].find(p=>isHomeworldInteriorWalkableV64(room,p,{halfWidth:32,halfDepth:22})&&nearestHomeworldInteriorTargetV64(room,p)?.pointId==='forge-service');
const exterior=[0,8,16,24,32].map(n=>({x:approach.x+(normal?.x??0)*n,y:approach.y+(normal?.y??1)*n})).find(p=>homeworldCivicWalkableV80(building.levelId,p));
assert(local && exterior);
seed.homeworld.locationV77={version:1,layoutRevision:1,ownerCreatedAt:seed.createdAt,levelId:building.levelId,exterior,interiorId:building.id,local};
assert.equal(resolveHomeworldLocationV77(seed.homeworld.locationV77,seed.createdAt).interiorId,building.id);
report.start=seed.homeworld.locationV77;

const server=await createServer({configFile:path.resolve('desktop/vite.config.ts'),server:{host:'127.0.0.1',port:4273,strictPort:true}});
let browser,page;
try {
 await server.listen();
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1440,height:1050},reducedMotion:'reduce'});
 page=await context.newPage();
 page.setDefaultTimeout(35000);
 page.on('pageerror',error=>report.errors.push(error.message));
 await page.goto('http://127.0.0.1:4273/',{waitUntil:'networkidle',timeout:90000});
 const checkpointModule=await build({
  stdin:{contents:"export {migrateLegacyCampaignSlot,saveCampaignCheckpoint,loadCampaignSlots} from './app/game/systems/campaignSlots.ts';",resolveDir:process.cwd()},
  bundle:true,write:false,format:'iife',globalName:'__qaCampaignCheckpoint',platform:'browser',
 });
 await page.addScriptTag({content:checkpointModule.outputFiles[0].text});
 const checkpoint=await page.evaluate(async({save,key})=>{
  localStorage.setItem(key,JSON.stringify(save));
  const migration=await window.__qaCampaignCheckpoint.migrateLegacyCampaignSlot();
  if(!migration.ok)throw Error(migration.message);
  const catalog=window.__qaCampaignCheckpoint.loadCampaignSlots();
  const result=await window.__qaCampaignCheckpoint.saveCampaignCheckpoint(1,{kind:'manual',index:1,location:'homeworld',expectedRevision:catalog.slots[0].revision});
  if(!result.ok)throw Error(result.message);
  return result.checkpoint.resumeLocation;
 },{save:seed,key:SAVE_STORAGE_KEY});
 check('The actual campaign slot was checkpointed at Homeworld',checkpoint==='homeworld');
 await page.reload({waitUntil:'networkidle'});
 const stored=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_STORAGE_KEY);
 const shot=async(name)=>page.screenshot({path:path.join(out,name),fullPage:true});
 async function enter(){
  await page.locator('[data-campaign-menu]').waitFor({timeout:90000});
  const campaign=page.locator('[data-menu-section="campaign"]');
  if(await campaign.isVisible())await campaign.click();
  await page.locator('[data-menu-action="continue"]').click();
  await page.locator('[data-campaign-session]').waitFor({timeout:60000});
  await page.waitForFunction(()=>document.querySelector('[data-homeworld-hub][data-homeworld-motion-ready="true"]')||document.body.innerText.includes('Sprites indisponibles'),null,{timeout:90000});
  assert.equal(await page.locator('[data-homeworld-hub]').getAttribute('data-homeworld-motion-ready'),'true');
  check('GameClient resumed at the real Forge interior',await page.locator('[data-homeworld-hub]').getAttribute('data-homeworld-interior-id')==='deep-forge');
  await page.locator('[data-homeworld-interior-target="point"]').click();
  await page.locator('[data-mobility-forge-entry]').waitFor();
  await page.getByRole('button',{name:'Ouvrir le comptoir et le garage',exact:true}).click();
  await page.locator('[data-mobility-garage]').waitFor();
  await page.bringToFront();
 }
 await enter();
 await shot('forge-counter.png');


 const find=name=>page.getByRole('button',{name,exact:true});
 const yard=page.locator('[data-mount-ride-yard]');
 const chosen=async id=>{
  await page.locator('#mobility-filter').selectOption('mount');
  await page.locator('[data-mobility-model="'+id+'"]').click();
  const panel=page.locator('[data-mount-panel="'+id+'"]');
  await panel.waitFor();
  return panel;
 };

 let panel=await chosen('war_kha_rha');
 check('Tournament is locked until a registered Kha’Rha reaches BOND 80',await panel.locator('[data-mount-tournament-start]').isDisabled());
 await page.waitForFunction(p=>Array.from(document.images).some(img=>img.getAttribute('src')===p&&img.naturalWidth===1536),rules.WAR_KHA_RHA_PORTRAIT_V156);
 panel=await chosen('kha_rha');
 await panel.getByRole('button',{name:'Ouvrir une séance de lien',exact:true}).click();
 for(let j=0;j<3;j++)await panel.locator('[data-mount-exercise="groundwork"]').click();
 await panel.getByRole('button',{name:'Clore la séance',exact:true}).click();
 await panel.getByRole('button',{name:/^Soigner \/ reposer · 5 marques$/}).click();
 check('A real Forge session raises BOND from 75 to 80',(await stored()).mountsV153.mounts[0].bond===80);
 panel=await chosen('war_kha_rha');
 const balance=(await stored()).profile.clanMarks;
 await panel.locator('[data-mount-tournament-start]').click();
 await yard.waitFor();
 const initial=(await stored()).mountRidesV156.active;
 check('The rider mounts the registered ordinary Kha’Rha',initial.arena==='war-beasts'&&initial.mountId==='kha_rha'&&initial.bond===80&&
  await yard.locator('image[data-mount-portrait][href="'+rules.KHA_RHA_PORTRAIT_V156+'"]').count()===1);
 await find('Reprendre la chevauchée').click();
 await page.keyboard.down('ArrowUp');
 try{
  await page.waitForFunction(x=>Number(document.querySelector('[data-mount-ride-yard]')?.dataset.x)>x+20,initial.course.x);
 }finally{await page.keyboard.up('ArrowUp');}
 await find('Pause et enregistrer').click();
 const paused=(await stored()).mountRidesV156.active;
 check('Movement, clock and fatigue are durable',paused.course.distance>20&&paused.course.fatigue>0&&paused.course.tick>0);
 await shot('01-pause-du-tournoi.png');
 await page.reload({waitUntil:'networkidle'});
 await enter();
 await yard.waitFor();
 assert.deepEqual((await stored()).mountRidesV156.active,paused);
 check('The same mount resumes with the same position, clock, fatigue and arena',await yard.getAttribute('data-paused')==='true');
 await find('Reprendre la chevauchée').click();

 // Drive the live GameClient by held keyboard inputs. The DOM provides the public on-screen telemetry.
 const result=await page.evaluate(async limit=>{
  const elem=()=>document.querySelector('[data-mount-ride-yard]');
  const codes={forward:['ArrowUp','ArrowUp'],left:['ArrowLeft','ArrowLeft'],right:['ArrowRight','ArrowRight'],brake:['Space',' '],boost:['ShiftLeft','Shift']};
  const held=new Set();
  const apply=(name,on)=>{
   if(held.has(name)===on)return;
   const [code,key]=codes[name];
   document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key,bubbles:true,cancelable:true}));
   if(on)held.add(name);else held.delete(name);
  };
  const route=[{x:820,y:490},{x:820,y:130},{x:760,y:212},{x:300,y:212},{x:140,y:130},{x:140,y:490}];
  let index=0;
  const deadline=performance.now()+90000;
  let state={};
  try{
   while(performance.now()<deadline){
    await new Promise(requestAnimationFrame);
    const el=elem();
    if(!el)throw Error('The mount scene was closed before the return');
    state=Object.fromEntries(Object.entries(el.dataset));
    if(state.paused==='true')throw Error('The real mount scene stopped: '+JSON.stringify(state));
    const x=Number(state.x),y=Number(state.y),speed=Number(state.speed),heading=Number(state.heading),tick=Number(state.tick);
    if(state.passed==='true')return state;
    if(tick>limit)throw Error('Simulation time limit: '+JSON.stringify(state));
    const distance=p=>Math.hypot(x-p.x,y-p.y);
    while(index<route.length-1&&distance(route[index])<(index===1||index===4?30:40))index++;
    const target=route[index],destination=index===route.length-1,dist=distance(target);
    const angle=Math.atan2(target.y-y,target.x-x)-heading;
    const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
    const arrival=destination&&dist<32;
    const slow=(Math.abs(delta)>.52&&Math.abs(speed)>40)||(destination&&dist<90&&Math.abs(speed)>40);
    apply('forward',!slow&&!arrival);
    apply('left',!arrival&&delta<-.05);
    apply('right',!arrival&&delta>.05);
    apply('brake',arrival||(slow&&Math.abs(speed)>60));
    const charge=(Number(state.checkpoint)===1&&y<310&&y>139&&Math.abs(heading+Math.PI/2)<.3);
    apply('boost',charge&&!arrival&&!slow);
   }
   throw Error('No completed browser circuit: '+JSON.stringify(state));
  }finally{for(const name of [...held])apply(name,false);}
 },rules.MOUNT_TOURNAMENT_MAX_TICKS_V156);
 check('Live keyboard inputs pass the charge gate and return on time',result.checkpoint==='3'&&Number(result.tick)<=rules.MOUNT_TOURNAMENT_MAX_TICKS_V156);
 // Pause after the live score to flush the result before the confirmation.
 await find('Pause et enregistrer').click();
 await shot('02-sas-tournoi.png');
 await find('Mettre pied à terre au sas').click();
 panel=await chosen('war_kha_rha');
 await panel.locator('[data-mount-tournament-victory]').waitFor();
 const won=await stored();
 const reward=won.mountsV153.mounts.find(m=>m.id==='war_kha_rha');
 check('The real GameClient awards a distinct war mount and preserves the balance',reward.proof.kind==='tournament'&&reward.bond===0&&
  won.mountRidesV156.lastReport.rideId===reward.proof.rideId&&won.mountsV153.mounts.length===2&&won.profile.clanMarks===balance);
 await shot('03-registre-gagnant.png');
 await page.reload({waitUntil:'networkidle'});
 await enter();
 panel=await chosen('war_kha_rha');
 await panel.locator('[data-mount-tournament-victory]').waitFor();
 check('The receipt survives a campaign reload and BOND 50 is still required',
  await panel.locator('[data-mount-ride-start]').isDisabled()&&(await stored()).mountsV153.mounts.filter(m=>m.id==='war_kha_rha').length===1);
 for(let i=0;i<10;i++){
  await panel.getByRole('button',{name:'Ouvrir une séance de lien',exact:true}).click();
  for(let j=0;j<3;j++)await panel.locator('[data-mount-exercise="groundwork"]').click();
  await panel.getByRole('button',{name:'Clore la séance',exact:true}).click();
  await panel.getByRole('button',{name:/^Soigner \/ reposer · 5 marques$/}).click();
 }
 await panel.locator('[data-mount-ride-start]').click();
 await yard.waitFor();
 const warRide=(await stored()).mountRidesV156.active;
 check('The rewarded war mount can be ridden at BOND 50 with its original portrait',warRide.mountId==='war_kha_rha'&&warRide.bond===50&&
  await yard.locator('image[data-mount-portrait][href="'+rules.WAR_KHA_RHA_PORTRAIT_V156+'"]').count()===1);
 await find('Reprendre la chevauchée').click();
 await page.keyboard.down('ArrowUp');
 try{
  await page.waitForFunction(x=>Number(document.querySelector('[data-mount-ride-yard]')?.dataset.x)>x+20,warRide.course.x);
 }finally{await page.keyboard.up('ArrowUp');}
 await find('Descendre et ramener en main').click();
 await find('Confirmer').click();
 const returned=await stored();
 check('Riding the reward does not overwrite the tournament proof',returned.mountRidesV156.lastReport.mountId==='war_kha_rha'&&
  returned.mountsV153.mounts.find(m=>m.id==='war_kha_rha').proof.rideId===reward.proof.rideId);
 assert.deepEqual(report.errors,[]);
 report.passed=true;
} catch(error) {
 report.errors.push(error.stack);
 report.visibleControls=await page?.getByRole('button').allTextContents().catch(()=>[])??[];
 console.error(error);
 if(page)report.visibleText=(await page.locator('body').innerText().catch(()=>'' )).slice(0,4000);
 console.error(JSON.stringify(report));
 if (page) await page.screenshot({path:path.join(out,'error.png'),fullPage:true}).catch(()=>{});
 process.exitCode=1;
} finally {
 fs.writeFileSync(path.join(out,'tournoi-des-betes.json'),JSON.stringify(report,null,2)+'\n');
 await browser?.close();
 await server.close();
}
