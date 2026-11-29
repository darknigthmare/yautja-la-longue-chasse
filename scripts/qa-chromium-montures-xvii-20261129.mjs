
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import {build} from 'esbuild';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';

const runtime=homeworldSceneSsrV78();
const {defaultSave,SAVE_STORAGE_KEY}=runtime.load('app/game/save.ts');
const expeditions=runtime.load('app/game/systems/mobility/mountExpeditionsV153.ts');
const {HOMEWORLD_BUILDINGS_V77}=runtime.load('app/game/systems/homeworldWorldV77.ts');
const {homeworldBuildingDoorwayV64}=runtime.load('app/game/systems/homeworldGeometryV64.ts');
const {homeworldInteriorForBuildingV64,isHomeworldInteriorWalkableV64,nearestHomeworldInteriorTargetV64}=runtime.load('app/game/systems/homeworldInteriorsV64.ts');
const {resolveHomeworldLocationV77}=runtime.load('app/game/systems/homeworldLocationV77.ts');
const {homeworldCivicWalkableV80}=runtime.load('app/game/systems/homeworldCivicWorldV80.ts');

const out=path.resolve('outputs/qa-montures-xvii');
fs.mkdirSync(out,{recursive:true});
const report={scope:'Desktop application GameClient, actual Forge counter, real campaign writer. Elder at a valid Forge interior checkpoint with declared honor and 10000 marks. All ten expeditions are played from an empty stable; three rides also reload and resume.',checks:[],errors:[],sourceCommit:process.env.MOBILITY_QA_COMMIT};
const check=(name,value)=>{assert(value,name);report.checks.push(name);console.log('PASS',name);};
const seed=defaultSave('2026-11-28T11:00:00.000Z');
seed.profile={...seed.profile,hunterName:'QA dix expéditions',honor:40000,rankId:'elder',acquiredRankIdV166:'elder',clanMarks:10000};
seed.settings.masterVolume=0;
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


 const click=name=>page.getByRole('button',{name,exact:true}).click();

 const control=name=>page.getByRole('button',{name,exact:true});
 // The managed-slot checkpoint can start between a ready state and the actual click.
 // Retry the same UI edge only while its original revision is still persisted.
 async function commitControl(button, ledger='mountsV153') {
  const old=(await stored())[ledger]?.revision??0;
  for(let attempt=0;attempt<10;attempt++){
   await button.click();
   const current=(await stored())[ledger]?.revision??0;
   if(current===old+1)return;
   assert.equal(current,old);
   await page.waitForTimeout(120);
  }
  throw Error('Aucune confirmation d’écriture pour '+ledger);
 }

 const yard=page.locator('[data-mount-ride-yard]');
 const route=page.locator('[data-mount-expedition]');
 const forward=seed.settings.controlBindings['hunt.moveUp'][0];
 const select=async(id)=>{
  await page.locator('#mobility-filter').selectOption('mount');
  await page.locator('[data-mobility-model="'+id+'"]').click();
  const panel=page.locator('[data-mount-panel="'+id+'"]');
  await panel.waitFor();
  return panel;
 };
 const exercise = async(stage,option)=>{
  while (Number(await route.getAttribute('data-field-position'))<stage.position) {
   await commitControl(route.locator('[data-mount-field-step="forward"]'));
  }
  await commitControl(route.locator('[data-mount-field-choice="'+option.id+'"]'));
 };
 const ride=async(start)=>{
  await click('Reprendre la chevauchée');
  await page.keyboard.down(forward);
  try {
   await page.waitForFunction(({id,x})=>{
    const element=document.querySelector('[data-mount-ride-yard]');
    return element?.dataset.rideId===String(id)&&Number(element.dataset.x)>x+14;
   },{id:start.id,x:start.course.x});
  } finally { await page.keyboard.up(forward); }
  await click('Pause et enregistrer');
  await page.waitForFunction(()=>document.querySelector('[data-mount-ride-yard]')?.dataset.paused==='true');
  return (await stored()).mountRidesV156.active;
 };
 const diskStart=await stored();
 check('Campagne Elder au comptoir, sans monture préattribuée',diskStart.profile.rankId==='elder'&&diskStart.profile.honor===40000&&!diskStart.mountsV153);
 const all=expeditions.MOUNT_EXPEDITION_IDS_V153.slice(-10);
 for(const id of all){
  let panel=await select(id);
  const definition=expeditions.mountExpeditionV153(id);
  const image=panel.locator('img[src="'+definition.portrait+'"]');
  await image.waitFor();
  await page.waitForFunction(source=>Array.from(document.images).some(img=>img.getAttribute('src')===source&&img.complete&&img.naturalWidth===480),definition.portrait);
  await commitControl(panel.locator('[data-mount-begin="'+id+'"]'));
  const stages=definition.stages;
  await exercise(stages[0],stages[0].options.find(o=>!o.ok));
  check(id+' · le mauvais choix ramène au départ',Number(await route.getAttribute('data-field-position'))===0&&(await stored()).mountsV153.trial.passed.length===0);
  for(const stage of stages)await exercise(stage,stage.options.find(o=>o.ok));
  const before=(await stored()).mountsV153;
  check(id+' · preuves localisées avant remise',before.trial.status==='complete'&&before.trial.passed.length===stages.length&&!before.mounts.some(m=>m.id===id));
  await commitControl(panel.getByRole('button',{name:/^Confirmer le recrutement/}));
  await panel.locator('[data-mount-recruited="'+id+'"]').waitFor();
  const allocated=(await stored()).mountsV153.mounts.find(m=>m.id===id);
  check(id+' · remise unique, lien initial nul',allocated?.bond===0&&allocated.proof.eventIds.length===stages.length&&await panel.locator('[data-mount-ride-start]').isDisabled());
  for(let round=0;round<10;round++){
   await commitControl(control('Ouvrir une séance de lien'));
   for(let j=0;j<3;j++)await commitControl(panel.locator('[data-mount-exercise="groundwork"]'));
   await commitControl(control('Clore la séance'));
   await commitControl(panel.getByRole('button',{name:/^Soigner \/ reposer · 5 marques$/}));
  }
  await commitControl(panel.locator('[data-mount-ride-start]'),'mountRidesV156');
  await yard.waitFor();
  const start=(await stored()).mountRidesV156.active;
  check(id+' · monte avec BOND 50 et bon profil',start.mountId===id&&start.bond===50&&await yard.locator('[data-mount-model="'+id+'"]').count()===1);
  const first=await ride(start);
  check(id+' · avance au clavier, distance et fatigue conservées',first.course.x>start.course.x&&first.course.distance>0&&first.course.fatigue>0);
  if(id==='blood_beast'){
   check(id+' · refuge hors cité, sans convois',await yard.getAttribute('data-mount-ride-arena')==='outlands'&&await yard.locator('[data-mobility-npc]').count()===0);
  }
  if(id==='blood_beast'||id==='elder_great_beast'||id==='storm_runner'){
   await shot(id+'.png');
   await page.reload({waitUntil:'networkidle'});
   await enter();
   await yard.waitFor();
   assert.deepEqual((await stored()).mountRidesV156.active,first);
   const second=await ride(first);
   check(id+' · rechargée au même point, reprise sous le même identifiant',second.id===first.id&&second.course.distance>first.course.distance);
  }
  await click('Descendre et ramener en main');
  await commitControl(control('Confirmer'),'mountRidesV156');
  panel=await select(id);
  await panel.locator('[data-mount-ride-report="recovered"]').waitFor();
  const finished=await stored();
  check(id+' · retour en main, monture et preuve conservées',finished.mountRidesV156.active===null&&finished.mountRidesV156.lastReport.mountId===id&&finished.mountsV153.mounts.find(m=>m.id===id).bond===50);
 }
 const total=await stored();
 check('Dix montures et neuf archives intermédiaires distinctes',total.mountsV153.mounts.length===10&&total.mountsV153.completedTrials.length===9);
 check('Les soins vérifiés coûtent 500 marques pour les dix montures',total.profile.clanMarks===seed.profile.clanMarks-500);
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
 fs.writeFileSync(path.join(out,'adoption-report.json'),JSON.stringify(report,null,2)+'\n');
 await browser?.close();
 await server.close();
}
