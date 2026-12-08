/** Actual reserve components, pure simulation and canonical writer in an isolated
 * legacy campaign. This does not claim to run the full production GameClient. */
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.resolve(process.env.RESERVE_QA_OUTPUT??path.join(root,'outputs/reserve-hunt-hybrid-v2'));
await fs.mkdir(out,{recursive:true});
const bundle=await build({absWorkingDir:root,entryPoints:['tests/browser/reserve-hunt-v2.fixture.tsx'],bundle:true,write:false,
 outfile:path.join(out,'app.js'),jsx:'automatic',format:'esm',target:'es2022',minify:true,
 define:{'process.env.NODE_ENV':'"production"','process.env':'{}'},
 plugins:[{name:'native-next-image',setup(builder){
  builder.onResolve({filter:/^next\/image$/},()=>({path:'next/image',namespace:'qa-image'}));
  builder.onLoad({filter:/.*/,namespace:'qa-image'},()=>({contents:'export {Image as default} from '+JSON.stringify(path.join(root,'node_modules/next/dist/client/image-component'))+';',loader:'js',resolveDir:root}));
 }}]});
const bundled=new Map(bundle.outputFiles.map(file=>['/'+path.basename(file.path),file.contents]));
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve · Recette interface</title><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const publicRoot=path.join(root,'public');
const server=createServer(async(request,response)=>{
 const pathname=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
 if(pathname==='/'){response.writeHead(200,{'Content-Type':mime['.html']});response.end(html);return;}
 if(bundled.has(pathname)){response.writeHead(200,{'Content-Type':mime[path.extname(pathname)]});response.end(bundled.get(pathname));return;}
 const file=path.resolve(publicRoot,'.'+pathname);
 if(!pathname.startsWith('/game/')||!file.startsWith(publicRoot+path.sep)){response.writeHead(404);response.end();return;}
 try{const data=await fs.readFile(file);response.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store'});response.end(data);}
 catch{response.writeHead(404);response.end('Missing native asset');}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const address=server.address();assert(address&&typeof address==='object');
const browser=await chromium.launch({...(process.env.RESERVE_QA_CHROMIUM?{executablePath:process.env.RESERVE_QA_CHROMIUM}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const sourceHashes={};
for(const name of ['app/game/ReserveHuntFieldV2.tsx','app/game/ReserveHuntFieldV2.module.css','app/game/ReserveHuntTerrainMapV2.tsx','app/game/ReserveHuntTerrainMapV2.module.css','app/game/ReserveHuntCommandV1.tsx','app/game/ReserveHuntCommandV1.module.css','app/game/systems/reserveHuntSimulationV2.ts','app/game/systems/reserveHuntWorldsV2.ts','app/game/systems/reserveHuntSimulationV1.ts','app/game/systems/reserveHuntV1.ts','app/game/GameClient.tsx','tests/browser/reserve-hunt-v2.fixture.tsx'])
 sourceHashes[name]=createHash('sha256').update(await fs.readFile(path.join(root,name))).digest('hex');
const page=await browser.newPage({viewport:{width:1440,height:900}}),checks=[],errors=[],missing=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push({url:r.url(),status:r.status()});});
const check=(name,value)=>{assert.ok(value,name);checks.push(name);console.log('PASS '+name);};
const field=()=>page.locator('[data-reserve-managed-field]');
const getState=()=>field().evaluate(n=>({...n.dataset}));
const pulse=async(code,ms=90)=>{await page.keyboard.down(code);await page.waitForTimeout(ms);await page.keyboard.up(code);};
let down=new Set(),lastInput={};
async function apply(input={}) {
 const desired=new Set();
 if(input.move<0)desired.add('ArrowLeft');if(input.move>0)desired.add('ArrowRight');
 if(input.moveY<0)desired.add('ArrowUp');if(input.moveY>0)desired.add('ArrowDown');
 if(input.jump)desired.add('Space');if(input.interact||input.capture||input.extract)desired.add('KeyE');
 if(input.attack==='stun')desired.add('KeyJ');if(input.attack==='lethal')desired.add('KeyK');
 for(const key of down)if(!desired.has(key))await page.keyboard.up(key);
 for(const key of desired)if(!down.has(key))await page.keyboard.down(key);
 down=desired;lastInput={...input,interact:desired.has('KeyE'),jump:desired.has('Space')};
}
let sawJump=false;
async function navigate(goal,stop,timeout=60000) {
 const start=Date.now(); let lastScene=null;
 while(Date.now()-start<timeout){
  const state=await getState();
  if(stop(state)) {await apply();return state;}
  if(state.fieldPaused==='true')throw Error('Pilot unexpectedly paused: '+await page.locator('[role=alert]').allTextContents());
  if(state.fieldPhase==='incapacitated'||state.fieldPhase==='returned')throw Error('Unexpected terminal during route '+goal);
  if(lastScene&&state.fieldScene!==lastScene){await apply();await page.waitForTimeout(70);}
  lastScene=state.fieldScene;if(state.fieldMode==='side'&&Number(state.fieldZ)>30)sawJump=true;
  const input=await page.evaluate(({goal,lastInput})=>window.__pilot(goal,lastInput),{goal,lastInput});
  await apply(input);await page.waitForTimeout(32);
 }
 throw Error('Route timeout '+goal+' '+JSON.stringify(await getState()));
}
try {
 await page.goto(`http://127.0.0.1:${address.port}/?crew=1`,{waitUntil:'networkidle'});
 await page.getByRole('heading',{name:/Réserve.*Vharuun/i}).waitFor();
 check('Planning describes all three physical play modes',await page.getByText('Traque isométrique',{exact:true}).isVisible()&&await page.getByText('Forêt et corniches en 2D',{exact:true}).isVisible()&&await page.getByText('Combat en profondeur',{exact:true}).isVisible());
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(1).click();
 await page.getByRole('button',{name:'Marché des caissons →',exact:true}).click();
 await page.getByRole('button',{name:/Acquérir ·/}).first().click();
 check('Market and deployment still use the real campaign writer',await page.evaluate(()=>window.__reserveQa.view.captives.length===1&&window.__reserveQa.save.profile.clanMarks===2890));
 await page.getByRole('button',{name:'← Soute de stase'}).click();await page.getByRole('button',{name:'Ajouter à la chasse'}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(2).click();
 const buttons=page.getByRole('button',{name:'Embarquer',exact:true});
 for(let i=0;i<await buttons.count();i++)if(await buttons.nth(i).isEnabled()){await buttons.nth(i).click();break;}
 for(let i=0;i<await buttons.count();i++)if(await buttons.nth(i).isEnabled()){await buttons.nth(i).click();break;}
 check('Owned acolyte and hound join the manifest',await page.evaluate(()=>window.__reserveQa.view.state.draft.allyIds[0]==='karhek'&&window.__reserveQa.view.state.draft.houndId==='hound-qa-breche'));
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(3).click();
 await page.getByRole('button',{name:/^Armement neutralisé/}).click();
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
 await page.getByLabel('Avance accordée aux proies').selectOption('0');
 await page.getByRole('button',{name:/^Chasse sans restriction/}).click();
 check('Connected map has seven authored sectors',await page.locator('[data-reserve-map-scene]').count()===7);
 await page.setViewportSize({width:1440,height:1400});await page.locator('[data-reserve-terrain-v2]').scrollIntoViewIfNeeded();
 await page.screenshot({path:out+'/01-connected-preparation.png'});
 await page.setViewportSize({width:1440,height:900});
 const beforeLaunch=await page.evaluate(()=>({marks:window.__reserveQa.save.profile.clanMarks,cost:window.__reserveQa.view.quote.cost}));
 await page.getByRole('button',{name:'Préparer le départ →'}).click();await page.getByRole('button',{name:/Engager la chasse/}).click();
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).waitFor({timeout:25000});
 check('New sortie freezes the V2 layout and charges only once',await page.evaluate(({marks,cost})=>window.__reserveQa.view.state.active.hybrid.version===2&&window.__reserveQa.save.profile.clanMarks===marks-cost,beforeLaunch));
 check('Scene starts paused until native resources are ready',(await getState()).fieldPaused==='true');
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.waitForFunction(()=>Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick)>185);
 await page.screenshot({path:out+'/02-isometric-hunt.png'});
 check('Native acolyte and hound descend into the same hunt',await page.locator('[data-support-id]').count()===2);
 const start=await getState();await pulse('ArrowUp',250);const moved=await getState();
 check('Isometric screen movement changes both ground coordinates',start.fieldX!==moved.fieldX&&start.fieldY!==moved.fieldY);
 const beforeScan=await page.evaluate(()=>window.__reserveQa.view.state.active.player.energy);
 await pulse('KeyV');await page.waitForTimeout(1100);
 check('Scan consumes energy and creates a timed trail overlay',await page.evaluate(beforeScan=>{
  const active=window.__reserveQa.view.state.active;
  return active.hybrid.scanUntil>active.tick&&active.hybrid.scanCooldownUntil>active.hybrid.scanUntil&&active.player.energy<beforeScan;
 },beforeScan));
 await pulse('KeyT');check('Squad order changes to hold',(await getState()).fieldOrder==='hold');
 await pulse('KeyT');check('Squad order changes to track',(await getState()).fieldOrder==='track');
 await pulse('KeyT');check('Squad order returns to follow',(await getState()).fieldOrder==='follow');
 await page.evaluate(()=>{for(let i=0;i<2;i++){
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT',key:'t',repeat:false,bubbles:true}));
  window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyT',key:'t',bubbles:true}));
 }});
 await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.fieldOrder==='track');
 check('Two brief order presses between physics frames are both consumed',(await getState()).fieldOrder==='track');
 await pulse('KeyT');await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.fieldOrder==='follow');
 await page.evaluate(()=>window.__setExternalPause(true));await page.waitForFunction(()=>document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused==='true');
 const pausedTick=(await getState()).fieldTick;await page.waitForTimeout(250);check('Settings suspension freezes physics',pausedTick===(await getState()).fieldTick);
 await page.evaluate(()=>window.__setExternalPause(false));await page.waitForTimeout(150);check('Closing settings requires a deliberate resume',(await getState()).fieldPaused==='true');
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 const beforeBlur=await getState();
 await page.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight',key:'ArrowRight',bubbles:true}));window.dispatchEvent(new Event('blur'));});
 await page.waitForTimeout(120);
 check('Window blur freezes the field',(await getState()).fieldPaused==='true');
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight',key:'ArrowRight',repeat:false,bubbles:true})));
 await page.waitForTimeout(180);
 await page.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight',key:'ArrowRight',bubbles:true})));
 const afterBlur=await getState();
 check('A fresh key press works after release outside the window',beforeBlur.fieldX!==afterBlur.fieldX||beforeBlur.fieldY!==afterBlur.fieldY);
 await navigate('vharuun-roots',s=>s.fieldScene==='vharuun-roots');await page.waitForTimeout(700);
 check('Physical entrance changes from isometric to side view',(await getState()).fieldMode==='side');
 await page.screenshot({path:out+'/03-side-forest.png'});
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 const storedBefore=await page.evaluate(()=>localStorage.getItem('reserve-qa'));
 await page.evaluate(()=>window.__rejectNext=true);
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();
 await page.getByRole('button',{name:'Réessayer et reprendre',exact:true}).waitFor({timeout:7000});
 check('Rejected field write freezes the input stream',(await getState()).fieldPaused==='true');
 check('Rejected field write preserves previous bytes',storedBefore===await page.evaluate(()=>localStorage.getItem('reserve-qa')));
 const failedCommand=await page.evaluate(()=>JSON.stringify(window.__commandTrace.filter(c=>!c.persisted).at(-1).command));
 await page.getByRole('button',{name:'Réessayer et reprendre',exact:true}).click();
 check('Retry replays exactly the rejected command',await page.evaluate(failedCommand=>window.__commandTrace.some(c=>c.persisted&&JSON.stringify(c.command)===failedCommand),failedCommand));
 await page.getByRole('button',{name:'Mettre la chasse en pause',exact:true}).click();
 const checkpoint=await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active));
 await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).waitFor();
 check('Reload restores exact scene actors and elevation',checkpoint===await page.evaluate(()=>JSON.stringify(window.__reserveQa.view.state.active)));
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.waitForTimeout(100);
 await page.screenshot({path:out+'/04-side-mobile390.png'});
 check('No horizontal document overflow at390',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 check('All touch controls fit390x844',await page.locator('[aria-label="Commandes tactiles de chasse"] button').evaluateAll(ns=>ns.every(n=>n.getBoundingClientRect().bottom<=innerHeight+1)));
 check('Touch controls retain44px targets',await page.locator('[aria-label="Commandes tactiles de chasse"] button').evaluateAll(ns=>ns.every(n=>n.getBoundingClientRect().height>=43.8&&n.getBoundingClientRect().width>=43.8)));
 await page.setViewportSize({width:360,height:800});await page.screenshot({path:out+'/04b-side-mobile360.png'});
 check('All controls fit360x800 without horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll('[aria-label="Commandes tactiles de chasse"] button')).every(n=>n.getBoundingClientRect().bottom<=innerHeight+1)));
 await page.setViewportSize({width:1440,height:900});
 await navigate('vharuun-floodplain',s=>s.fieldScene==='vharuun-floodplain');await page.waitForTimeout(700);
 check('The lateral passage requires and executes a real jump',sawJump);
 check('The next entrance opens combat with depth',(await getState()).fieldMode==='belt');
 await page.screenshot({path:out+'/05-depth-combat.png'});
 const beltBefore=await getState();await pulse('ArrowDown',250);const beltAfter=await getState();
 check('Depth input changes lane without lateral teleport',beltBefore.fieldY!==beltAfter.fieldY&&Math.abs(Number(beltBefore.fieldX)-Number(beltAfter.fieldX))<5);
 await pulse('Digit3',100);await page.waitForTimeout(1000);
 check('Dodge spends energy and starts its cooldown',await page.evaluate(()=>window.__reserveQa.view.state.active.hybrid.dodgeCooldownUntil>0&&window.__reserveQa.view.state.active.player.energy<100));
 await navigate('vharuun-confluence',s=>s.fieldScene==='vharuun-confluence');await page.waitForTimeout(700);
 check('A quieter isometric hub follows the combat clearing',(await getState()).fieldMode==='isometric');
 await page.screenshot({path:out+'/06-isometric-hub.png'});
 await navigate('capture',s=>Number(s.fieldCaptured)>0,90000);
 check('Keyboard stun and context interaction capture the original prey',await page.evaluate(()=>window.__reserveQa.view.state.active.prey[0].id==='stasis:1:sere-voss')&&Number((await getState()).fieldCaptured)===1);
 await navigate('return',s=>s.fieldPhase==='extraction'||s.fieldPhase==='returned',90000);
 await page.waitForFunction(()=>document.querySelector('[data-reserve-command-v1]')?.dataset.reserveCommandV1==='debrief',{},{timeout:20000});
 check('Physical return settles the same captive once',await page.evaluate(()=>window.__reserveQa.view.state.history.length===1&&window.__reserveQa.view.state.captives[0].status==='stasis'&&window.__reserveQa.view.state.captives[0].recaptures===1));
 check('Surviving companions physically return before settlement',await page.evaluate(()=>window.__reserveQa.view.state.active.supports.every(s=>s.status==='extracted')));
 await page.getByRole('region',{name:'Bilan individuel de la chasse'}).scrollIntoViewIfNeeded();await page.screenshot({path:out+'/07-hybrid-debrief.png'});
 await page.getByRole('button',{name:'Archiver et préparer la prochaine chasse'}).click();check('Archive releases the sortie for the next preparation',await page.evaluate(()=>window.__reserveQa.view.phase==='planning'&&window.__reserveQa.view.state.active===null));
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(2).click();
 // The first sortie may have wounded a companion on a physical hazard. Prepare
 // the second challenge in solo through the real manifest instead of healing it.
 while(await page.getByRole('button',{name:'Retirer',exact:true}).count())await page.getByRole('button',{name:'Retirer',exact:true}).first().click();
 check('Next sortie can leave the returned group aboard',await page.evaluate(()=>window.__reserveQa.view.state.draft.allyIds.length===0&&window.__reserveQa.view.state.draft.houndId===null));
 await page.locator('nav[aria-label="Étapes de préparation"] button').nth(3).click();
 await page.getByRole('button',{name:/^Mains nues/}).click();await page.getByRole('button',{name:'Préparer le départ →'}).click();await page.getByRole('button',{name:/Engager la chasse/}).click();
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).waitFor();
 check('Unarmed hybrid hunt strips armor biomask gauntlet and weapons',await page.evaluate(()=>{
  const rig=document.querySelector('[data-reserve-hunter] [data-hunter-rig]');
  return rig?.getAttribute('data-armor-equipped')==='none'&&rig?.getAttribute('data-gauntlet-equipped')==='none'&&rig?.getAttribute('data-mask')==='off'&&!rig?.querySelector('[data-rig-slot^="armor"],[data-rig-slot^="gauntlet"],[data-rig-slot^="mask"],[data-rig-slot^="weapon"],[data-rig-slot^="caster"],[data-rig-slot^="blade"]');
 }));
 await page.getByRole('button',{name:'Reprendre la chasse',exact:true}).click();await page.waitForTimeout(1350);
 await page.getByRole('button',{name:'Retour',exact:true}).click();await page.waitForFunction(()=>window.__fieldExit===true);
 check('Header return flushes remaining hybrid inputs before exiting',await page.evaluate(()=>window.__reserveQa.view.state.active.tick===Number(document.querySelector('[data-reserve-managed-field]')?.dataset.fieldTick)&&document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused==='true'));
 check('No browser exceptions',errors.length===0);check('Every requested native asset is available',missing.length===0);
 await fs.writeFile(out+'/report.json',JSON.stringify({scope:'Isolated real reserve UI, simulation, writer, localStorage and parser; keyboard/pointer, no physical gamepad or full production route.',viewports:[[1440,900],[1440,1400],[390,844],[360,800]],sourceHashes,checks,errors,missing},null,2));
 console.log(JSON.stringify({passed:checks.length,errors,missing}));
} catch(error){await apply().catch(()=>{});await fs.writeFile(out+'/failure.json',JSON.stringify({error:error.message,checks,errors,missing,state:await getState().catch(()=>null)},null,2));await page.screenshot({path:out+'/failure.png'}).catch(()=>{});console.error(error);process.exitCode=1;}
finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
