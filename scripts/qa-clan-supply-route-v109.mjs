/** V109 real UI route. The declared V108 starting checkpoint is prepared by
 * accepted model commands, never reported as six new browser constructions. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {prepareLegacySupplyFixtureV109} from '../tests/helpers/clan-supply-route-v109-fixture.mjs';
const mode=process.env.YAUTJA_QA_MODE??'compiled-app',runtimeCommit=process.env.YAUTJA_QA_RUNTIME_COMMIT??null,buildId=process.env.YAUTJA_QA_BUILD_ID??null;
const scenario=process.env.YAUTJA_LOGISTICS_V108_QA_SCENARIO??'full';
assert.ok(['compiled-app','development','isolated-component'].includes(mode));
assert.ok(['full','storage-recovery'].includes(scenario));
if(mode==='compiled-app'){assert.match(runtimeCommit??'',/^[a-f0-9]{40}$/);assert.ok(buildId);}
const output=path.resolve(process.env.YAUTJA_CLAN_SUPPLY_V109_OUTPUT??'outputs/qa-v109-clan-supply');await fs.mkdir(output,{recursive:true});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bundled=await build({stdin:{contents:"export * from './app/game/systems/clanLogisticsV108';export * from './app/game/systems/clanSupplyRouteV109';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',target:'es2022',logLevel:'silent'});
const api=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const fixture=scenario==='full'?prepareLegacySupplyFixtureV109(api,{overlappedMounts:true}):null,key=api.CLAN_SUPPLY_KEY_V109;
const paths=['scripts/qa-clan-supply-route-v109.mjs','tests/helpers/clan-supply-route-v109-fixture.mjs','app/game/ClanSupplyRouteV109.tsx','app/game/ClanSupplyRouteV109.module.css','app/game/ClanLogisticsV108.module.css','app/game/ClanWarBibleV6Panel.tsx','app/game/ClanWarSpecializedV107.tsx','app/game/systems/clanSupplyRouteV109.ts','app/game/systems/clanSupplySessionV109.ts','app/game/systems/clanLogisticsV108.ts','app/game/systems/clanLogisticsSessionV108.ts','app/game/systems/clanWarSpecializedV107.ts','app/game/systems/clanWarBibleV6.ts','app/game/clanWarBibleV6Source.json','public/game/homeworld/v77/lava-transit-skiff.png','public/game/homeworld/v77/fauna/yautja-horse-corrected.png','public/game/homeworld/v64/clan-shuttle.png','public/audio/ambience/ship/v54.wav','public/audio/sfx/scan/v54.wav',...(mode==='isolated-component'?['tests/browser/clan-supply-route-v109.fixture.tsx']:[])];
const snapshot=()=>Promise.all(paths.map(async file=>{const bytes=await fs.readFile(file);return {file,sha256:sha(bytes),bytes:bytes.length};}));
const sourceBefore=await snapshot(),checks=[],captures=[],errors=[],servedBuilds=[],fixtures=fixture?[{kind:'model-prepared-legacy-checkpoint',description:fixture.description,originalArchive:fixture.archive,sha256:sha(fixture.archive),bytes:Buffer.byteLength(fixture.archive),constructionsEarnedInThisBrowser:0}]:[];
let server,browser,failure,finalState,baseUrl=process.env.YAUTJA_QA_BASE_URL??'http://127.0.0.1:3101';
if(mode==='isolated-component'){
 const compiled=await build({external:['/game/*'],entryPoints:['tests/browser/clan-supply-route-v109.fixture.tsx'],bundle:true,write:false,outdir:'outputs/qa-v109-supply-component',format:'esm',platform:'browser',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
 const js=compiled.outputFiles.find(file=>file.path.endsWith('.js')).contents,css=compiled.outputFiles.find(file=>file.path.endsWith('.css'))?.contents??'';
 server=http.createServer(async(request,response)=>{try{
  const pathname=new URL(request.url,'http://127.0.0.1').pathname;
  if(pathname==='/fixture.js'){response.setHeader('Content-Type','text/javascript');response.end(js);}
  else if(pathname==='/fixture.css'){response.setHeader('Content-Type','text/css');response.end(css);}
  else if(pathname==='/favicon.ico'){response.statusCode=204;response.end();}
  else if(pathname==='/'){response.setHeader('Content-Type','text/html');response.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>V109 component preflight</title><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script>');}
  else if(paths.includes('public'+pathname)){response.setHeader('Content-Type',pathname.endsWith('.wav')?'audio/wav':'image/png');response.end(await fs.readFile('public'+pathname));}
  else{response.statusCode=404;response.end('Not found');}
 }catch{response.statusCode=500;response.end('Fixture read failed');}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));baseUrl='http://127.0.0.1:'+server.address().port;
}
assert.ok(['localhost','127.0.0.1'].includes(new URL(baseUrl).hostname));
const check=(name,value,detail)=>{checks.push({name,status:value?'PASS':'FAIL',...(detail===undefined?{}:{detail})});console.log((value?'PASS ':'FAIL ')+name);if(!value&&detail!==undefined)console.error(JSON.stringify(detail));assert.ok(value,name);};
const root=page=>page.locator('[data-logistics-v109]');
const state=page=>page.evaluate(key=>{const text=localStorage.getItem(key);return text?JSON.parse(text):null;},key);
async function settled(page){await page.waitForFunction(()=>{const root=document.querySelector('[data-logistics-v109]');return root&&!root.querySelector('[role="status"]')?.textContent.includes('Confirmation en cours');});}
async function click(page,label){await root(page).getByRole('button',{name:label,exact:true}).click();await settled(page);}
async function send(page,label){const before=Number(await root(page).getAttribute('data-revision'));await click(page,label);const after=Number(await root(page).getAttribute('data-revision'));assert.ok(after>before,`${label}: ${await root(page).getByRole('status').innerText()}`);}
async function enter(page){
 const response=await page.goto(baseUrl,{waitUntil:'domcontentloaded',timeout:120000});assert.ok(response?.ok());const html=await response.text();servedBuilds.push({status:response.status(),expectedBuildId:buildId,foundInHtml:buildId?html.includes(buildId):null,htmlSha256:sha(html)});if(buildId)check('Served compiled HTML identifies the common build',html.includes(buildId));
 if(mode!=='isolated-component'){
  await page.locator('button[data-menu-section="modes"]').click();
  await page.getByRole('button',{name:/^Guerres des clans/}).click();
  await page.getByRole('button',{name:'Accéder malgré les spoilers',exact:true}).click();
  await page.getByRole('button',{name:'Bible V6 · règles actuelles',exact:true}).click();
  await page.locator('button[data-war-tool-group="forces"]').click();
  await page.getByRole('button',{name:'Convoi des six ouvrages',exact:true}).click();
 }
 await root(page).waitFor();await settled(page);
}
async function select(page,id){await root(page).getByRole('combobox',{name:/^Équipe contrôlée/}).selectOption(id);}
async function walk(page,id,x,y){
 await select(page,id);const terrain=root(page).getByRole('group',{name:'Terrain logistique jouable'}),actor=root(page).locator(`[data-logistics-actor="${id}"]`),before=await actor.evaluate(node=>({x:Number(node.dataset.x),y:Number(node.dataset.y)}));if(Math.hypot(before.x-x,before.y-y)<4.5)return;
 await terrain.scrollIntoViewIfNeeded();const target=await terrain.evaluate((svg,p)=>{const point=svg.createSVGPoint();point.x=p.x;point.y=p.y;const screen=point.matrixTransform(svg.getScreenCTM()),bounds=svg.getBoundingClientRect();return{x:screen.x-bounds.left,y:screen.y-bounds.top};},{x,y});await terrain.click({position:target});
 await page.waitForFunction(({id,x,y})=>{const node=document.querySelector(`[data-logistics-actor="${id}"]`);return node&&Math.hypot(Number(node.dataset.x)-x,Number(node.dataset.y)-y)<4.5;},{id,x,y},{timeout:30000});await click(page,'Stopper le déplacement');
}
async function east(page,id,x,y){const actor=(await state(page)).convoy.actors.find(a=>a.id===id);if(actor.x<430){await walk(page,id,390,450);await walk(page,id,570,450);await walk(page,id,570,390);await walk(page,id,667,390);}else if(actor.x<640){await walk(page,id,570,390);await walk(page,id,667,390);}else{await walk(page,id,actor.x,390);await walk(page,id,667,390);}await walk(page,id,667,y);await walk(page,id,x,y);}
async function home(page,id){const actor=(await state(page)).convoy.actors.find(a=>a.id===id);if(actor.x>540){if(actor.x<640){await walk(page,id,570,actor.y);await walk(page,id,570,390);}else{await walk(page,id,actor.x,390);await walk(page,id,667,390);await walk(page,id,570,390);}await walk(page,id,570,450);await walk(page,id,390,450);}await walk(page,id,100,540);}
async function choose(page,id){await root(page).getByRole('button',{name:new RegExp('^'+id+' ·')}).click();}
async function capture(page,file,locator=root(page).getByRole('group',{name:'Terrain logistique jouable'})){
 await locator.scrollIntoViewIfNeeded();await root(page).locator('svg').evaluate(async svg=>{await Promise.all([...svg.querySelectorAll('image')].map(node=>new Promise((resolve,reject)=>{const image=new Image();image.onload=resolve;image.onerror=reject;image.src=node.getAttribute('href');})));});await locator.screenshot({path:path.join(output,file)});const bytes=await fs.readFile(path.join(output,file));captures.push({file,sha256:sha(bytes),bytes:bytes.length});
}
async function playStorageRecovery(page,context){
 await enter(page);
 const campaignBefore=await page.evaluate(k=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([name])=>name!==k))),key);
 assert.equal(await state(page),null,'Start from the actual blank exercise, without an injected archive.');
 const op='operator:W3-S09';
 for(const id of ['carrier',op]){await select(page,id);await send(page,'Recruter cette équipe');}
 for(let i=0;i<3;i++)await send(page,'Avancer un tour et payer l’entretien');
 for(const [id,amount] of [[op,6],['carrier',20]]){
  await select(page,id);
  await root(page).getByRole('combobox',{name:/^Stock à rejoindre/}).selectOption('depot');
  await send(page,`Prendre ${amount} RAV`);
 }
 await send(page,'Réserver le kit au dépôt');
 await send(page,'Charger ce kit avec U19');
 await click(page,'Marcher vers ce chantier');
 await page.waitForFunction(()=>{const actor=document.querySelector('[data-logistics-actor="carrier"]');return Math.hypot(Number(actor.dataset.x)-350,Number(actor.dataset.y)-300)<4.5;});
 await click(page,'Stopper le déplacement');
 await send(page,'Livrer ce kit au chantier');
 await root(page).getByRole('combobox',{name:/^Stock à rejoindre/}).selectOption('W3-S09');
 await send(page,'Déposer la charge (20)');
 await root(page).getByRole('combobox',{name:/^Stock à rejoindre/}).selectOption('boat');
 await click(page,'Marcher vers ce stock');
 await page.waitForFunction(()=>{const actor=document.querySelector('[data-logistics-actor="carrier"]');return Math.hypot(Number(actor.dataset.x)-362,Number(actor.dataset.y)-328)<4.5;});
 await click(page,'Stopper le déplacement');
 await walk(page,op,343,302);
 const terrain=root(page).getByRole('group',{name:'Terrain logistique jouable'});
 const terrainKeys=await terrain.getAttribute('aria-keyshortcuts');
 const terrainHelp=await terrain.evaluate(node=>document.getElementById(node.getAttribute('aria-describedby'))?.textContent);
 const pad=root(page).getByRole('group',{name:'Commandes de déplacement'});
 const padButtons=await pad.getByRole('button').all();
 const padRects=await Promise.all(padButtons.map(button=>button.boundingBox()));
 check('The map exposes four keyboard shortcuts, focused instructions and five 44-pixel movement targets',
  terrainKeys==='ArrowUp ArrowDown ArrowLeft ArrowRight'&&terrainHelp?.includes('focus clavier')&&
  padRects.length===5&&padRects.every(rect=>rect&&rect.width>=44&&rect.height>=44)&&
  await pad.getByRole('button',{name:'Arrêter le déplacement',exact:true}).count()===1);
 const beforeKeys=await state(page);
 for(const modifier of ['Control','Alt','Meta','Shift'])await terrain.press(`${modifier}+ArrowRight`);
 await terrain.dispatchEvent('keydown',{key:'ArrowRight',code:'ArrowRight',isComposing:true});
 await settled(page);
 check('Modified arrows and composition leave the confirmed archive untouched',JSON.stringify(await state(page))===JSON.stringify(beforeKeys));
 await terrain.press('ArrowRight');
 await page.waitForFunction(revision=>Number(document.querySelector('[data-logistics-v109]')?.dataset.revision)>revision,beforeKeys.revision);
 await settled(page);
 const afterKey=await state(page),operatorBefore=api.logisticsActorV108(beforeKeys.convoy,op);
 const operatorAfter=api.logisticsActorV108(afterKey.convoy,op);
 check('One plain arrow moves only the focused selected team by one step',afterKey.revision===beforeKeys.revision+1&&
  operatorAfter.x===operatorBefore.x+18&&operatorAfter.y===operatorBefore.y&&
  await terrain.evaluate(node=>node===document.activeElement));
 const westButton=pad.getByRole('button',{name:'Marcher ouest',exact:true});
 await westButton.click();
 await page.waitForFunction(revision=>Number(document.querySelector('[data-logistics-v109]')?.dataset.revision)>revision,afterKey.revision);
 await settled(page);
 const afterTap=await state(page);
 check('A native pointer tap moves the selected team by exactly one step',afterTap.revision===afterKey.revision+1&&
  api.logisticsActorV108(afterTap.convoy,op).x===operatorBefore.x);
 await westButton.dispatchEvent('click',{detail:1});
 await settled(page);
 check('The pointer compatibility click cannot add a release step',JSON.stringify(await state(page))===JSON.stringify(afterTap));
 await pad.getByRole('button',{name:'Marcher est',exact:true}).press('Enter');
 await page.waitForFunction(revision=>Number(document.querySelector('[data-logistics-v109]')?.dataset.revision)>revision,afterTap.revision);
 await settled(page);
 check('The movement pad still activates on Enter with exactly one step',(await state(page)).revision===afterTap.revision+1&&
  api.logisticsActorV108((await state(page)).convoy,op).x===operatorAfter.x);
 await terrain.focus();
 await send(page,'Poser l’appui gauche');
 for(let i=0;i<3;i++){await terrain.press('ArrowRight');await settled(page);}
 await send(page,'Poser l’appui droit');
 for(let i=0;i<3;i++)await send(page,'Travailler un tour réel');
 await send(page,'Prendre le service');
 check('The W3-S09 quay is constructed with the delivered kit and the two physical supports',api.logisticsFunctionalV108((await state(page)).convoy,'W3-S09'));
 await send(page,'Embarquer les mêmes U19');
 while((await state(page)).convoy.turn%4>1)await send(page,'Avancer un tour et payer l’entretien');
 await send(page,'Partir sur le chenal');
 for(let i=0;i<6;i++)await send(page,'Avancer le skiff');
 const before=await state(page),second=await context.newPage();
 try{
  second.setDefaultTimeout(30000);
  second.on('pageerror',error=>errors.push(String(error)));
  second.on('console',entry=>{if(entry.type()==='error')errors.push([entry.text(),entry.location().url].filter(Boolean).join(' · '));});second.on('response',response=>{if(response.status()>=400)errors.push('HTTP '+response.status()+' '+response.url());});
  await enter(second);
  check('The second tab opens the exact mid-channel revision',Number(await root(second).getAttribute('data-revision'))===before.revision&&before.convoy.boat.progress===6);
  await click(second,'Débarquer les porteurs');
  check('Disembarkation mid-channel refuses without changing the whole archive',/Arrivée effective/.test(await root(second).getByRole('status').innerText())&&JSON.stringify(await state(second))===JSON.stringify(before));
  await send(second,'Avancer le skiff');
  const winner=await state(second),bytes=await second.evaluate(k=>localStorage.getItem(k),key);
  await root(page).getByRole('button',{name:'Relire le carnet confirmé',exact:true}).waitFor();
  check('The stale tab keeps its original view and cannot issue another order',Number(await root(page).getAttribute('data-revision'))===before.revision&&await root(page).getByRole('button',{name:'Avancer le skiff',exact:true}).isDisabled());
  await page.bringToFront();
  const staleMessage=await root(page).getByRole('status').innerText();
  await terrain.press('ArrowRight');
  await settled(page);
  check('An arrow in the stale tab keeps the durable bytes and reload instruction intact',
   staleMessage===await root(page).getByRole('status').innerText()&&
   bytes===await page.evaluate(k=>localStorage.getItem(k),key));
  await click(page,'Relire le carnet confirmé');
  check('The same confirmed position, manifest, and stock are reread without rewriting',winner.convoy.boat.progress===7&&Number(await root(page).getAttribute('data-revision'))===winner.revision&&await page.evaluate(k=>localStorage.getItem(k),key)===bytes);
 }finally{await second.close();await page.bringToFront();}
 for(let i=7;i<12;i++)await send(page,'Avancer le skiff');
 await send(page,'Débarquer les porteurs');
 const arrived=await state(page),a=arrived.convoy,b=before.convoy;
 check('Same U19 members, hull and civil pilot reach the east bank with a conserved ledger',a.boat.id===b.boat.id&&a.boat.pilotId===b.boat.pilotId&&a.boat.phase==='east'&&a.boat.trip===b.boat.trip&&a.actors[0].x===590&&JSON.stringify(a.actors[0].members)===JSON.stringify(b.actors[0].members)&&a.boat.cargo<=b.boat.cargo&&api.supplyConservationV109(arrived));
 check('Campaign and historical archive keys do not change',await page.evaluate(k=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([name])=>name!==k))),key)===campaignBefore);
 await capture(page,'same-skiff-confirmed-after-two-tabs.png');
 return arrived;
}
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH??process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH??'/usr/bin/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const legacyBundle=await build({stdin:{contents:"export {createLogisticsSessionV108} from './app/game/systems/clanLogisticsSessionV108';",resolveDir:process.cwd()},bundle:true,write:false,format:'iife',globalName:'__legacySupplyQaV109',platform:'browser',target:'es2022',logLevel:'silent'});
 const context=await browser.newContext({viewport:{width:1440,height:1080},reducedMotion:'reduce',acceptDownloads:true}),page=await context.newPage();page.setDefaultTimeout(30000);page.on('pageerror',error=>errors.push(String(error)));page.on('console',entry=>{if(entry.type()==='error')errors.push([entry.text(),entry.location().url].filter(Boolean).join(' · '));});page.on('response',response=>{if(response.status()>=400)errors.push('HTTP '+response.status()+' '+response.url());});
 if(scenario==='storage-recovery'){
  finalState=await playStorageRecovery(page,context);
  check('No JavaScript or console error occurred',errors.length===0,errors);
 }else{
 await context.addInitScript(({key,archive})=>{if(window.name==='supply-v109-migration-confirmed')return;if(!localStorage.getItem(key))localStorage.setItem(key,archive);window.__supplyOriginalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,value){if(k===key)throw new DOMException('V109 migration quota fixture','QuotaExceededError');return window.__supplyOriginalSetItem.call(this,k,value);};},{key,archive:fixture.archive});
 fixtures.push({kind:'migration-write-denial',scope:'Only the logistics setItem throws; the original accepted V108 fixture is unchanged. No route result or position is injected.'});
 await enter(page);const original=await page.evaluate(key=>localStorage.getItem(key),key),initialActor=await root(page).locator('[data-logistics-actor="carrier"]').getAttribute('data-x');
 check('A refused migration preserves the exact original V108 archive',original===fixture.archive&&await root(page).getByRole('button',{name:'Réessayer la reprise du carnet V108',exact:true}).count()===1);
 await root(page).getByRole('group',{name:'Terrain logistique jouable'}).press('ArrowRight');await page.waitForTimeout(250);check('Unconfirmed migration cannot move the native U19 or spend stocks',await root(page).locator('[data-logistics-actor="carrier"]').getAttribute('data-x')===initialActor&&await page.evaluate(key=>localStorage.getItem(key),key)===original);
 await click(page,'Réessayer la reprise du carnet V108');check('Repeated migration refusal still preserves every original byte',await page.evaluate(key=>localStorage.getItem(key),key)===original);await capture(page,'01-original-migration-refused.png',root(page).locator('[role="alert"]'));
 const oldPage=await context.newPage();oldPage.on('pageerror',error=>errors.push(String(error)));oldPage.on('console',entry=>{if(entry.type()==='error')errors.push(entry.text());});const oldResponse=await oldPage.goto(baseUrl,{waitUntil:'domcontentloaded'});assert.ok(oldResponse?.ok());const oldHtml=await oldResponse.text();servedBuilds.push({status:oldResponse.status(),expectedBuildId:buildId,foundInHtml:buildId?oldHtml.includes(buildId):null,htmlSha256:sha(oldHtml)});if(buildId)check('The real legacy-controller tab shares the compiled build',oldHtml.includes(buildId));if(mode==='isolated-component'){await root(oldPage).waitFor();await oldPage.waitForFunction(()=>document.querySelector('[data-logistics-v109] [role="status"]')?.textContent.includes('quota fixture'));await settled(oldPage);}await oldPage.addScriptTag({content:legacyBundle.outputFiles[0].text});
 const oldLoaded=await oldPage.evaluate(()=>{Storage.prototype.setItem=window.__supplyOriginalSetItem;delete window.__supplyOriginalSetItem;window.__oldSupplySession=window.__legacySupplyQaV109.createLogisticsSessionV108(localStorage,operation=>navigator.locks.request('yautja-clan-logistics-v108',()=>operation()));window.__oldSupplySession.hydrate();return window.__oldSupplySession.getSnapshot().loaded&&!window.__oldSupplySession.getSnapshot().blocked;});assert.equal(oldLoaded,true,'The old session must have actually observed the original V108 archive');await page.bringToFront();
 fixtures.push({kind:'legacy-session-CAS-in-real-second-tab',scope:'The exact V108 session reads the old archive before migration. Its later normal wait intent uses the actual shared WebLock and localStorage without a storage-event shortcut. No model state is assigned.'});
 await page.evaluate(()=>{Storage.prototype.setItem=window.__supplyOriginalSetItem;delete window.__supplyOriginalSetItem;});await click(page,'Réessayer la reprise du carnet V108');
 check('Retry confirms one envelope containing the exact old archive before play',(await state(page)).version===2&&(await state(page)).originalV108Archive===original&&await root(page).getByRole('button',{name:'Réessayer la reprise du carnet V108',exact:true}).count()===0);
 const migratedBytes=await page.evaluate(key=>localStorage.getItem(key),key),oldRefused=await oldPage.evaluate(async()=>{await window.__oldSupplySession.act({kind:'wait'});return window.__oldSupplySession.getSnapshot().blocked;});check('A real stale V108 tab cannot overwrite the confirmed V109 envelope',oldRefused&&await page.evaluate(key=>localStorage.getItem(key),key)===migratedBytes);await oldPage.close();await page.bringToFront();
 // A browser-window marker disarms only the declared I/O fixture on later reloads.
 await page.evaluate(()=>{window.name='supply-v109-migration-confirmed';});
 const campaignBefore=await page.evaluate(key=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!==key))),key);
 const route=root(page).getByRole('region',{name:'Tournée de ravitaillement',exact:true});
 for(const id of ['W3-S09','W3-S10','W3-S13','W3-S14','W3-S15','W3-S18'])await route.locator(`[data-supply-plan-work="${id}"]`).check();
 const draftStart=await state(page);
 const draftOrder=route.getByRole('list',{name:'Ordre des livraisons',exact:true});
 const firstDraftStop=draftOrder.locator('[data-supply-draft-stop="W3-S09"]');
 const firstQuantity=route.getByRole('spinbutton').first();
 const reserveButton=route.getByRole('button',{name:'Réserver la tournée dans ce stock',exact:true});
 await firstQuantity.fill('');
 check('An empty delivery amount disables reservation before any balance changes',await reserveButton.isDisabled());
 await firstQuantity.fill('5');
 await firstDraftStop.getByRole('button',{name:/^Descendre /}).press('Enter');
 check('Keyboard reordering preserves delivery amount, focus and confirmed balances',
  await draftOrder.getByRole('listitem').first().getAttribute('data-supply-draft-stop')==='W3-S10'&&
  (await firstDraftStop.textContent())?.includes('5 RAV')&&
  await firstDraftStop.getByRole('button',{name:/^Descendre /}).evaluate(button=>document.activeElement===button)&&
  JSON.stringify(await state(page))===JSON.stringify(draftStart));
 await firstDraftStop.getByRole('button',{name:/^Monter /}).press('Enter');
 check('Moving to the route start keeps focus on the remaining available direction',
  await draftOrder.getByRole('listitem').first().getAttribute('data-supply-draft-stop')==='W3-S09'&&
  await firstDraftStop.getByRole('button',{name:/^Descendre /}).evaluate(button=>document.activeElement===button));
 await firstQuantity.fill('2');
 const boatBefore=(await state(page)).convoy.boat.cargo;await send(page,'Réserver la tournée dans ce stock');check('Six stops reserve16 existing RAV without creating another stock',(await state(page)).route.stops.length===6&&api.supplyReservationV109((await state(page)).route)===16&&(await state(page)).convoy.boat.cargo===boatBefore);await capture(page,'02-reservation-in-existing-source.png');
 await root(page).getByRole('combobox',{name:/^Stock à rejoindre/}).selectOption('boat');await click(page,'Marcher vers ce stock');await page.waitForFunction(()=>{const n=document.querySelector('[data-logistics-actor="carrier"]');return Math.hypot(Number(n.dataset.x)-362,Number(n.dataset.y)-328)<3;});await click(page,'Stopper le déplacement');await send(page,'Charger ou reprendre le même lot');const loaded=await state(page);check('The native U19 physically load the exact lot and its four provisions',loaded.convoy.actors[0].rav===16&&loaded.convoy.boat.cargo===boatBefore-16&&loaded.route.holder==='carrier');await send(page,'Déposer la prochaine étape');
 await choose(page,'W3-S09');await send(page,'Embarquer les mêmes U19');while((await state(page)).convoy.turn%4>1)await send(page,'Avancer un tour et payer l’entretien');await send(page,'Partir sur le chenal');for(let i=0;i<7;i++)await send(page,'Avancer le skiff');
 const firstArchive=await page.evaluate(key=>localStorage.getItem(key),key),mid=await state(page);check('Same skiff and all original U19 carry the reservation seven actual water steps',mid.route.holder==='boat'&&mid.convoy.boat.progress===7&&mid.convoy.boat.passenger==='carrier'&&JSON.stringify(mid.route.carrierMembers)===JSON.stringify(fixture.state.actors[0].members));await capture(page,'03-same-lot-mid-channel.png');
 // The ordinary application reload must retain its own exact persistent checkpoint.
 await enter(page);const reloaded=await state(page);check('Ordinary reload resumes the exact whole convoy and its mid-channel reservation',JSON.stringify(reloaded)===JSON.stringify(mid));
 for(let i=7;i<12;i++)await send(page,'Avancer le skiff');await send(page,'Débarquer les porteurs');const docked=await state(page);await click(page,'Déposer la prochaine étape');check('Disembarking cannot teleport the reserved lot out of the skiff',JSON.stringify(await state(page))===JSON.stringify(docked)&&docked.route.holder==='boat');await send(page,'Charger ou reprendre le même lot');
 await send(page,'Interrompre la tournée');const paused=await state(page);check('Paused route disables delivery without losing its real carried load',await root(page).getByRole('button',{name:'Déposer la prochaine étape',exact:true}).isDisabled()&&JSON.stringify(await state(page))===JSON.stringify(paused));await send(page,'Reprendre la tournée');
 fixtures.push({kind:'DOM-inert-activity-boundary',scope:'HTML inert is applied to the mounted component only. No movement, checkpoint or route result is assigned.'});
 await select(page,'carrier');const terrain=root(page).getByRole('group',{name:'Terrain logistique jouable'});await terrain.scrollIntoViewIfNeeded();const inertAim=await terrain.evaluate(svg=>{const point=svg.createSVGPoint();point.x=590;point.y=390;const screen=point.matrixTransform(svg.getScreenCTM()),bounds=svg.getBoundingClientRect();return{x:screen.x-bounds.left,y:screen.y-bounds.top};});await terrain.click({position:inertAim});await page.waitForFunction(()=>Number(document.querySelector('[data-logistics-actor="carrier"]').dataset.y)>310);await root(page).evaluate(node=>node.setAttribute('inert',''));await page.waitForTimeout(250);const inert=JSON.stringify(await state(page));await page.waitForTimeout(350);check('An inert settings boundary stops movement without altering the reservation',JSON.stringify(await state(page))===inert);await root(page).evaluate(node=>node.removeAttribute('inert'));await page.waitForTimeout(300);check('Leaving settings does not resume a buffered walk',JSON.stringify(await state(page))===inert);
 for(const workId of ['W3-S10','W3-S13','W3-S14','W3-S15','W3-S18']){const point=api.CLAN_LOGISTICS_SITES_V108[workId];await east(page,'carrier',667,point.y);await choose(page,workId);await click(page,'Marcher vers ce chantier');await page.waitForFunction(p=>{const a=document.querySelector('[data-logistics-actor="carrier"]');return Math.hypot(Number(a.dataset.x)-(p.x+40),Number(a.dataset.y)-p.y)<3;},point);await click(page,'Stopper le déplacement');const before=(await state(page)).convoy.works.find(w=>w.id===workId).bin;await send(page,'Déposer la prochaine étape');check(workId+' receives its own actual two RAV once, in order',(await state(page)).convoy.works.find(w=>w.id===workId).bin===before+2);}
 const delivered=await state(page);check('The six-step route waits for an actual return instead of closing remotely',delivered.route.cursor===6&&delivered.route.heldAmount===0&&delivered.route.phase==='returning');await click(page,'Clore la tournée au dépôt');check('Remote closure cannot move or refund the remaining provisions',JSON.stringify(await state(page))===JSON.stringify(delivered));await home(page,'carrier');await send(page,'Clore la tournée au dépôt');const closed=await state(page);check('U19 physically return and deposit the exact remainder before one completed tour',closed.route.phase==='completed'&&closed.completedRoutes.length===1&&closed.completedRoutes[0].deliveredRav===12&&closed.convoy.actors[0].rav===0&&api.logisticsConservationV108(closed.convoy));await capture(page,'04-six-stops-closed-at-depot.png',route);
 // The original legacy overlap is preserved at migration, then resolved by actual movement.
 await select(page,'operator:W3-S10');await send(page,'Reprendre un contrat de 12 tours');await send(page,'Avancer un tour et payer l’entretien');await choose(page,'W3-S10');await east(page,'operator:W3-S10',667,530);await click(page,'Rejoindre monture 1');await page.waitForFunction(()=>{const a=document.querySelector('[data-logistics-actor="operator:W3-S10"]');return Math.hypot(Number(a.dataset.x)-720,Number(a.dataset.y)-530)<3;});await click(page,'Stopper le déplacement');await send(page,'Conduire monture 1');await click(page,'Rejoindre le dégagement');await page.waitForFunction(()=>{const a=document.querySelector('[data-logistics-mount="mount-v108-1"]');return Math.hypot(Number(a.dataset.x)-660,Number(a.dataset.y)-565)<3;});await click(page,'Stopper le déplacement');await send(page,'Libérer monture 1');await click(page,'Rejoindre monture 2');await page.waitForFunction(()=>{const a=document.querySelector('[data-logistics-actor="operator:W3-S10"]');return Math.hypot(Number(a.dataset.x)-720,Number(a.dataset.y)-530)<3;});await click(page,'Stopper le déplacement');await send(page,'Conduire monture 2');await click(page,'Marcher vers la place 2');await page.waitForFunction(()=>{const a=document.querySelector('[data-logistics-mount="mount-v108-2"]');return Math.hypot(Number(a.dataset.x)-760,Number(a.dataset.y)-545)<3;});await click(page,'Stopper le déplacement');await send(page,'Libérer monture 2');await click(page,'Rejoindre monture 1');await page.waitForFunction(()=>{const a=document.querySelector('[data-logistics-actor="operator:W3-S10"]'),m=document.querySelector('[data-logistics-mount="mount-v108-1"]');return Math.hypot(Number(a.dataset.x)-Number(m.dataset.x),Number(a.dataset.y)-Number(m.dataset.y))<3;});await click(page,'Stopper le déplacement');await send(page,'Conduire monture 1');await click(page,'Marcher vers la place 1');await page.waitForFunction(()=>{const a=document.querySelector('[data-logistics-mount="mount-v108-1"]');return Math.hypot(Number(a.dataset.x)-680,Number(a.dataset.y)-545)<3;});await click(page,'Stopper le déplacement');await send(page,'Libérer monture 1');
 const mounts=(await state(page)).convoy.mounts;check('Both legacy mount IDs occupy two physically separated native parking places',Math.hypot(mounts[0].x-mounts[1].x,mounts[0].y-mounts[1].y)>=api.CLAN_MOUNT_CLEARANCE_V109&&Math.hypot(mounts[0].x-680,mounts[0].y-545)<3&&Math.hypot(mounts[1].x-760,mounts[1].y-545)<3&&(await state(page)).convoy.water.consumed===4);await capture(page,'05-two-mounts-real-distinct-parking.png');
 await send(page,'Conduire monture 1');const beforeOverlap=await state(page);await root(page).getByRole('group',{name:'Terrain logistique jouable'}).press('ArrowRight');await settled(page);await root(page).getByRole('group',{name:'Terrain logistique jouable'}).press('ArrowRight');await settled(page);const safelyStopped=await state(page);check('Actual repeated movement refuses a new mounted overlap',Math.hypot(safelyStopped.convoy.mounts[0].x-safelyStopped.convoy.mounts[1].x,safelyStopped.convoy.mounts[0].y-safelyStopped.convoy.mounts[1].y)>=api.CLAN_MOUNT_CLEARANCE_V109&&safelyStopped.revision===beforeOverlap.revision+1);await send(page,'Libérer monture 1');
 const archive=root(page).locator('details').filter({has:page.locator('summary').filter({hasText:'Archive V109'})});await archive.locator('summary').click();await click(page,'Préparer l’export logistique');const downloadEvent=page.waitForEvent('download');await click(page,'Télécharger l’archive V109');const download=await downloadEvent,exported=await fs.readFile(await download.path(),'utf8'),completeBefore=await state(page);check('The actual UI download retains the complete envelope and exact original despite its bounded preview',exported===await page.evaluate(key=>localStorage.getItem(key),key)&&exported.length>20000&&await root(page).getByLabel(/^Export logistique V109/).inputValue()!==exported&&JSON.parse(exported).originalV108Archive===fixture.archive);
 fixtures.push({kind:'actual-ui-export-and-deferred-files',scope:'Only File.text scheduling is controlled. Both file contents are complete authentic archives actually earned in this browser; the original source and complete downloaded bytes are retained below.',firstArchive:{name:'deferred-v109-a.json',text:firstArchive,sha256:sha(firstArchive),bytes:Buffer.byteLength(firstArchive)},completeExport:{name:download.suggestedFilename(),text:exported,sha256:sha(exported),bytes:Buffer.byteLength(exported)}});
 const input=root(page).getByLabel(/^Ou choisir un carnet V109/),draft=root(page).getByLabel(/^Importer une archive logistique V109/);await page.evaluate(()=>{window.__supplyOriginalFileText=File.prototype.text;File.prototype.text=function(){if(this.name==='deferred-v109-a.json')return new Promise(resolve=>{window.__supplyResolveOldFile=resolve;});return window.__supplyOriginalFileText.call(this);};});
 await input.setInputFiles({name:'deferred-v109-a.json',mimeType:'application/json',buffer:Buffer.from(firstArchive)});check('Selecting a pending file invalidates the previous import text immediately',await draft.isDisabled()&&await draft.inputValue()==='');await input.setInputFiles({name:'current-v109-b.json',mimeType:'application/json',buffer:Buffer.from(exported)});await page.waitForFunction(()=>!document.querySelector('[data-logistics-v109] textarea:not([readonly])')?.disabled&&[...document.querySelectorAll('[data-logistics-v109] textarea')].some(e=>e.value.startsWith('{"version":2')));await page.evaluate(text=>window.__supplyResolveOldFile(text),firstArchive);await page.waitForTimeout(100);check('A late old file cannot replace the current complete file preview',(await draft.inputValue()).startsWith(exported.slice(0,1800)));await click(page,'Vérifier et reprendre le convoi');check('The current full file imports with its exact route instead of rewinding to the older one',JSON.stringify(await state(page))===JSON.stringify(completeBefore));
 await input.setInputFiles({name:'deferred-v109-a.json',mimeType:'application/json',buffer:Buffer.from(firstArchive)});await click(page,'Annuler la lecture du carnet');await page.evaluate(text=>window.__supplyResolveOldFile(text),firstArchive);await page.waitForTimeout(100);check('Cancelling an old pending read leaves an empty non-importable draft',await draft.inputValue()===''&&await root(page).getByRole('button',{name:'Vérifier et reprendre le convoi',exact:true}).isDisabled());await page.evaluate(()=>{File.prototype.text=window.__supplyOriginalFileText;delete window.__supplyOriginalFileText;delete window.__supplyResolveOldFile;});
 await input.setInputFiles({name:'future-v109.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...JSON.parse(exported),version:3}))});await page.waitForFunction(()=>![...document.querySelectorAll('[data-logistics-v109] button')].find(e=>e.textContent==='Vérifier et reprendre le convoi')?.disabled);await click(page,'Vérifier et reprendre le convoi');check('A future version import refuses atomically with the complete confirmed route intact',JSON.stringify(await state(page))===JSON.stringify(completeBefore)&&/incompatible/.test(await root(page).getByRole('status').innerText()));await click(page,'Annuler la lecture du carnet');await archive.locator('summary').click();
 const finalBeforeQuota=await state(page),confirmedBytes=await page.evaluate(key=>localStorage.getItem(key),key);fixtures.push({kind:'current-write-denial',scope:'The next logistics setItem throws quota. Only I/O is changed; no gameplay outcome is assigned.'});await page.evaluate(key=>{window.__supplyRestoreWrite=Storage.prototype.setItem;Storage.prototype.setItem=function(k,value){if(k===key)throw new DOMException('V109 ordinary quota fixture','QuotaExceededError');return window.__supplyRestoreWrite.call(this,k,value);};},key);await click(page,'Avancer un tour et payer l’entretien');check('A denied current write retains the whole previously confirmed route and convoy',await page.evaluate(key=>localStorage.getItem(key),key)===confirmedBytes&&JSON.stringify(await state(page))===JSON.stringify(finalBeforeQuota));await capture(page,'06-current-write-refused.png',root(page).getByRole('status'));await page.evaluate(()=>{Storage.prototype.setItem=window.__supplyRestoreWrite;delete window.__supplyRestoreWrite;});
 await page.setViewportSize({width:390,height:844});await click(page,'Agrandir le terrain');await capture(page,'07-mobile-terrain-and-zoom.png',terrain.locator('..'));await capture(page,'08-mobile-actor-selection.png',root(page).locator('[aria-label="Sélection des équipes"]'));
 check('Mobile component has no page overflow and its actor selection targets reach44px',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&await root(page).locator('button').evaluateAll(buttons=>buttons.every(button=>button.getBoundingClientRect().height>=43.9)));
 check('Campaign and other historical storage bytes remain unchanged',await page.evaluate(key=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!==key))),key)===campaignBefore);
 finalState=await state(page);check('Every native RAV remains accounted for and the old archive is still byte-exact',api.supplyConservationV109(finalState)&&finalState.originalV108Archive===fixture.archive);check('No JavaScript or console error occurred',errors.length===0,errors);
 }
}catch(error){failure=error;console.error(error?.stack??error);const page=browser?.contexts()[0]?.pages()[0];if(page){await page.screenshot({path:path.join(output,'failure.png'),fullPage:true}).catch(()=>{});await fs.writeFile(path.join(output,'failure-state.json'),JSON.stringify(await state(page).catch(()=>null),null,2));}}
finally{
 const sourceAfter=await snapshot();if(JSON.stringify(sourceBefore)!==JSON.stringify(sourceAfter)){failure??=Error('Sources changed during the recipe');checks.push({name:'Source, driver and public bytes unchanged',status:'FAIL'});}else checks.push({name:'Source, driver and public bytes unchanged',status:'PASS'});
 const report={schemaVersion:1,status:failure?'FAIL':mode==='compiled-app'?'PASS':'PASS_EXPLORATORY',mode,scenario,runtimeCommit,buildId,baseUrl,production:{mode,runtimeCommit,buildId,browserErrors:errors.length,checksPassed:checks.filter(c=>c.status==='PASS').length,checksFailed:checks.filter(c=>c.status==='FAIL').length,servedBuilds},scope:scenario==='storage-recovery'?'V109 live W3-S09 construction and same-hull trip: no starting archive, premature disembarkation refuted, and confirmed competing tab resumed without rewriting its archive.':'V109 physical supply route from an explicitly model-prepared V108 legacy front. The six constructions and prior mount care belong to that declared fixture. This browser earns the six ordered supply deliveries, same-hull water travel/reload, physical return, and separation of both legacy mounts; no campaign hull, territory mapping, resources, XP or new native art is awarded.',invocation:{command:'node scripts/qa-clan-supply-route-v109.mjs',nodeExecutable:process.execPath,nodeVersion:process.version,environment:{YAUTJA_QA_MODE:mode,YAUTJA_QA_BASE_URL:baseUrl,YAUTJA_QA_BUILD_ID:buildId,YAUTJA_QA_RUNTIME_COMMIT:runtimeCommit,YAUTJA_CLAN_SUPPLY_V109_OUTPUT:output}},servedBuilds,sourceBefore,sourceAfter,fixtures,checks,captures,errors,finalState:finalState?{revision:finalState.revision,turn:finalState.convoy.turn,route:finalState.route,completedRoutes:finalState.completedRoutes,mounts:finalState.convoy.mounts,conserved:api.supplyConservationV109(finalState)}:null,failure:failure?String(failure):null};
 await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));
}
if(failure)process.exitCode=1;else console.log(JSON.stringify({status:mode==='compiled-app'?'PASS':'PASS_EXPLORATORY',checks:checks.length,captures:captures.length,output}));
