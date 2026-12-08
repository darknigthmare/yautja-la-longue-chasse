/** Actual route/rescue React components and reducers, in an isolated browser
 * harness. This does not certify GameClient, art, controllers or a deployment.
 * Run: CHROMIUM_EXECUTABLE=/usr/bin/chromium node scripts/qa-space-rescue-browser-r1e.mjs
 * Set QA_RESCUE_OUTPUT to put screenshots/report outside the checkout. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {homeworldSceneSsrV78} from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueCampaignR1E} from '../tests/helpers/space-rescue-campaign-r1e.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(process.env.QA_RESCUE_OUTPUT??resolve(root,'outputs/qa-space-rescue-browser-r1e'));
await mkdir(output,{recursive:true});
const qa=homeworldSceneSsrV78(root);
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const hull=qa.load('app/game/systems/spaceRouteHullR1C.ts');
const radio=qa.load('app/game/systems/spaceRescueHomingR1E.ts');
const crew=qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const presence=qa.load('app/game/systems/spaceRescuePresenceR1EE.ts');
const saves=qa.load('app/game/save.ts');
function readout(save){
  return presence.spaceRescuePlayerPresenceR1EE(save).readout;
}
function act(save,action){
  const result=routes.actSpaceRoutesV159(save.spaceRoutesV159,action,{
    ownerCreatedAt:save.createdAt,ship:routes.spacePersonalShipV159(save),
    rescueCrewProof:crew.spaceRescueCrewProofR1E(save),clanMarks:save.profile.clanMarks,
  });
  assert.equal(result.accepted,true,result.message);
  const next={...save,spaceRoutesV159:result.state,profile:{...save.profile,
    clanMarks:result.clanMarksAfterRescueR1EB??save.profile.clanMarks}};
  const parsed=saves.parseSaveImport(saves.exportSave(next));
  assert.ok(parsed.save,parsed.failure);
  return parsed.save;
}
const order=(save,command,direction)=>act(save,{kind:'rescue-sortie',command,
  ...(direction===undefined?{}:{direction})});
let seed=createRescueCampaignR1E(qa,'2026-12-08T15:15:00.000Z');
seed=act(seed,{kind:'engage',routeId:'route-oseris-nivalis'});
const personal=routes.spacePersonalShipV159(seed);
const damage=hull.recordSpaceRouteBattleHullR1C(undefined,{
  ownerCreatedAt:seed.createdAt,hullInstanceId:personal.instanceId,shipId:personal.shipId,
  tripId:seed.spaceRoutesV159.trip.tripId,incidentId:'SPACE-E33',hullLeft:0,
});
assert.ok(damage);
seed={...seed,spaceRoutesV159:{...seed.spaceRoutesV159,hullConditionsR1C:damage}};
seed=act(seed,{kind:'send-distress'});
const trip=seed.spaceRoutesV159.trip;
const target=radio.rescueHomingTargetR1E({ownerCreatedAt:seed.createdAt,tripId:trip.tripId,
  routeId:trip.routeId,hullInstanceId:personal.instanceId,atLeg:trip.distressR1C.atLeg});
for(let i=0;i<Math.abs(target.bearing);i++)seed=act(seed,{kind:'rescue-homing',command:'turn',direction:Math.sign(target.bearing)});
for(let i=0;i<target.band;i++)seed=act(seed,{kind:'rescue-homing',command:'band',direction:1});
for(const command of ['scan','transmit','request-clan'])seed=act(seed,{kind:'rescue-homing',command});
const fixtures={acknowledged:seed};
let launched=seed;
for(const command of ['reserve','configure-pilot','launch'])launched=order(launched,command);
let station=launched;
for(const [command,direction] of [['pilot-steer',1],['pilot-throttle',1],['pilot-burn'],
  ['pilot-throttle',-1],['pilot-steer',-1],['pilot-hold']])station=order(station,command,direction);
fixtures.station=station;
let dockingBudget=order(order(station,'dock-start'),'dock-scan');
assert.equal(readout(dockingBudget).docking.sealUnstable,false,'browser fixture uses a stable seal');
while(readout(dockingBudget).docking.lateral!==readout(dockingBudget).docking.targetLateral){
  const d=readout(dockingBudget).docking;
  dockingBudget=order(dockingBudget,'dock-align',Math.sign(d.targetLateral-d.lateral));
}
for(const command of ['dock-approach','dock-approach','dock-clamp-port','dock-clamp-starboard',
  'dock-seal','dock-equalize','dock-open'])dockingBudget=order(dockingBudget,command);
while(readout(dockingBudget).docking.steps<31)dockingBudget=order(dockingBudget,
  readout(dockingBudget).docking.phase==='open'?'dock-close':'dock-open');
assert.equal(readout(dockingBudget).docking.phase,'open');
fixtures.dockingBudget=dockingBudget;
let pilotBudget=launched;
while(readout(pilotBudget).pilot.tacticalTicks<80)pilotBudget=order(pilotBudget,
  'pilot-steer',readout(pilotBudget).pilot.lateral===0?1:-1);
fixtures.pilotBudget=pilotBudget;

const tracked=['app/game/SpaceRoutesPanelV159.tsx','app/game/SpaceRescuePilotPanelR1EC.tsx',
  'app/game/SpaceRescueDockingPanelR1ED.tsx','app/game/SpaceRescueSortiePanelR1EB.tsx',
  'app/game/SpaceRescueSafeReturnPanelR1E.tsx','app/game/systems/spaceRescueSafeReturnR1E.ts',
  'app/game/systems/spaceTravelBoardingV1.ts',
  'app/game/SpaceRescueHomingPanelR1E.tsx','app/game/SpaceRescueHomingPanelR1E.module.css',
  'app/game/systems/spaceRescueHomingR1E.ts',
  'app/game/SpaceRescuePilotPanelR1EC.module.css','app/game/SpaceRescueDockingPanelR1ED.module.css',
  'app/game/SpaceRescueSortiePanelR1EB.module.css','tests/browser/space-rescue-r1e/fixture.tsx',
  'tests/helpers/space-rescue-campaign-r1e.mjs','scripts/qa-space-rescue-browser-r1e.mjs',
  'app/game/systems/spaceRoutesV159.ts','app/game/systems/spaceRescueSortieR1EB.ts',
  'app/game/systems/spaceRescuePresenceR1EE.ts','app/game/systems/spaceRescueTransferR1EE.ts',
  'app/game/systems/spaceRescueWalkR1EE.ts','app/game/systems/spaceRescueCrewProofR1E.ts',
  'app/game/SpaceRescueInterventionPanelR1EF.tsx','app/game/SpaceRescueInterventionPanelR1EF.module.css',
  'app/game/systems/spaceRescueInterventionR1EF.ts',
  'app/game/systems/spaceRescuePilotR1EC.ts','app/game/systems/spaceRescueDockingR1ED.ts'];
const report={scope:'Isolated production SpaceRoutesPanelV159, rescue components and reducers; real campaign import/export. Storage-failure injection is in the harness, not a full GameClient run.',
  node:process.version,browser:null,
  commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  worktree:execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim(),
  sourceSha256:Object.fromEntries(await Promise.all(tracked.map(async path=>[path,
    createHash('sha256').update(await readFile(resolve(root,path))).digest('hex')]))),
  checks:[],errors:[],screenshots:[],passed:false};
const bundle=await build({absWorkingDir:root,entryPoints:{fixture:'tests/browser/space-rescue-r1e/fixture.tsx'},
  bundle:true,write:false,outdir:'out',jsx:'automatic',platform:'browser',format:'iife',
  external:['/game/*','/audio/*'],logLevel:'silent'});
const js=bundle.outputFiles.find(file=>file.path.endsWith('.js'));
const css=bundle.outputFiles.find(file=>file.path.endsWith('.css'));
assert.ok(js);
const html='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SYS-02 rescue browser QA</title><link rel="stylesheet" href="/fixture.css"><style>*{box-sizing:border-box}body{margin:0;padding:8px;background:#081411;color:#e8f2eb;font:16px system-ui}main{max-width:980px;margin:auto}button,select{font:inherit}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const server=createServer((request,response)=>{
  const files={'/':['text/html; charset=utf-8',html],'/fixture.js':['text/javascript',js.contents],
    '/fixture.css':['text/css',css?.contents??''], '/fixtures.json':['application/json',JSON.stringify(fixtures)]};
  const file=files[request.url];
  response.writeHead(file?200:404,{'Content-Type':file?.[0]??'text/plain'});response.end(file?.[1]??'Not found');
});
let browser,page;
try{
  await new Promise((accept,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',accept);});
  const address=server.address();assert.ok(address&&typeof address==='object');
  browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox']});
  report.browser=browser.version();
  const context=await browser.newContext({viewport:{width:1180,height:1000},reducedMotion:'reduce'});
  page=await context.newPage();page.setDefaultTimeout(10000);
  page.on('pageerror',error=>report.errors.push(error.message));
  await page.goto(`http://127.0.0.1:${address.port}/`);
  const ready=()=>page.waitForFunction(()=>!!window.__rescueBrowserQA&&!!document.querySelector('[data-rescue-sortie-r1eb]'));
  await ready();
  const snapshot=()=>page.evaluate(()=>window.__rescueBrowserQA.snapshot());
  const rescue=()=>page.locator('[data-rescue-sortie-r1eb]');
  const pilot=()=>rescue().locator('[data-rescue-pilot-r1ec]');
  const dock=()=>rescue().locator('[data-rescue-docking-r1ed]');
  const click=(area,name)=>area.getByRole('button',{name,exact:true}).click();
  const install=async name=>{await page.evaluate(name=>window.__rescueBrowserQA.install(name),name);await ready();};
  const capture=async(name,area=rescue())=>{await area.screenshot({path:resolve(output,name)});report.screenshots.push(name);};
  const initial=await snapshot();
  await page.evaluate(()=>window.__rescueBrowserQA.setUnsettledBoarding(true));
  await click(rescue(),'Réserver l’équipage et le carburant');
  assert.match(await rescue().innerText(),/résultat d’abordage reste à enregistrer/);
  assert.deepEqual((await snapshot()).save,initial.save);assert.equal((await snapshot()).persisted,initial.persisted);
  await page.evaluate(()=>window.__rescueBrowserQA.setUnsettledBoarding(false));
  await page.evaluate(()=>window.__rescueBrowserQA.refuseWrites(true));
  await click(rescue(),'Réserver l’équipage et le carburant');
  assert.match(await rescue().innerText(),/non confirmée dans la sauvegarde/);
  assert.deepEqual((await snapshot()).save,initial.save);assert.equal((await snapshot()).persisted,initial.persisted);
  report.checks.push('Reservation storage refusal: no fee, no record, saved campaign unchanged.');
  await page.evaluate(()=>window.__rescueBrowserQA.refuseWrites(false));
  await click(rescue(),'Réserver l’équipage et le carburant');
  assert.equal((await snapshot()).save.profile.clanMarks,initial.save.profile.clanMarks-180);
  assert.equal((await snapshot()).save.spaceRoutesV159.rescueSortieLogR1EB.length,1);
  await page.reload();await ready();
  assert.equal((await snapshot()).save.profile.clanMarks,initial.save.profile.clanMarks-180);
  await click(rescue(),'Préparer les commandes de vol');await click(rescue(),'Décoller avec pilotage manuel');
  await click(pilot(),'Scanner obstacles');
  await pilot().getByRole('button',{name:'Voie +',exact:true}).focus();
  await page.keyboard.press('Shift+Tab');
  assert.ok(await pilot().evaluate(element=>element===document.activeElement),'Tab navigation must reach the console itself');
  const beforeKeys=await snapshot();
  await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowUp');await page.keyboard.up('ArrowUp');
  assert.equal((await snapshot()).readout.pilot.lateral,1);
  assert.equal((await snapshot()).readout.ordersUsed,beforeKeys.readout.ordersUsed+1);
  assert.deepEqual((await snapshot()).propagatedKeys,beforeKeys.propagatedKeys);
  await page.keyboard.press('ArrowUp');const edge=await snapshot();await page.keyboard.press('ArrowUp');
  assert.equal((await snapshot()).readout.ordersUsed,edge.readout.ordersUsed);
  assert.equal((await snapshot()).dispatched.length,edge.dispatched.length,'out-of-range key must not dispatch an action');
  await pilot().getByRole('button',{name:'Voie −',exact:true}).focus();await page.keyboard.press('Space');
  assert.equal((await snapshot()).readout.pilot.lateral,1);
  assert.equal((await snapshot()).readout.legsFromBase,0,'button Space must not also execute pilot-burn');
  assert.equal((await snapshot()).dispatched.length,edge.dispatched.length+1);
  assert.deepEqual((await snapshot()).dispatched.at(-1),{kind:'rescue-sortie',command:'pilot-steer',direction:-1});
  await pilot().focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Space');
  assert.equal((await snapshot()).readout.legsFromBase,1);
  assert.equal((await snapshot()).readout.pilot.integrityPercent,100);
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowDown');
  await click(pilot(),'Stabiliser le cotre au signal');
  report.checks.push('Paid reservation/import, Tab focus and keyboard manual flight, repeat suppression, bounds, exactly one dispatched command for child-button Space, hazard avoided.');
  await click(dock(),'Commencer la procédure d’arrimage');
  assert.match(await dock().getByRole('img').getAttribute('aria-label'),/cible inconnue avant analyse/);
  assert.match(await dock().innerText(),/À analyser/);
  await capture('01-sas-avant-scan.png',dock());
  await click(dock(),'Analyser le sas et sa signature');
  let d=(await snapshot()).readout.docking;
  while(d.lateral!==d.targetLateral){await click(dock(),d.lateral<d.targetLateral?'Corriger axe +':'Corriger axe −');d=(await snapshot()).readout.docking;}
  const gap=()=>dock().locator('svg').evaluate(svg=>{
    const target=svg.querySelector('g > rect').getBoundingClientRect();
    const cutter=svg.querySelector('[data-docking-cutter] rect').getBoundingClientRect();
    return cutter.left-target.right;
  });
  const gaps=[await gap()];
  await click(dock(),'Approcher d’un cran (−1 carburant)');gaps.push(await gap());
  await click(dock(),'Approcher d’un cran');gaps.push(await gap());
  assert.ok(gaps[0]>gaps[1]&&gaps[1]>gaps[2]&&Math.abs(gaps[2])<1,JSON.stringify(gaps));
  for(const name of ['Verrouiller pince bâbord','Verrouiller pince tribord','Isoler les deux sas','Équilibrer la pression','Ouvrir les trappes du sas'])await click(dock(),name);
  assert.equal(await dock().locator('[data-docking-clamp]').count(),2);
  const opened=await snapshot();await capture('02-sas-ouvert.png',dock());
  await page.reload();await ready();assert.deepEqual((await snapshot()).readout,opened.readout);
  for(const name of ['Refermer les trappes du sas','Dépressuriser le raccord','Défaire l’isolation','Libérer pince tribord','Libérer pince bâbord','Reculer le cotre et dégager le couloir (−1 carburant)'])await click(dock(),name);
  await click(rescue(),'Rappeler le cotre sans extraction');
  await pilot().focus();
  for(const key of ['ArrowUp','ArrowRight','Space','ArrowLeft','ArrowDown'])await page.keyboard.press(key);
  await click(pilot(),'Confirmer le retour au point de départ');
  const closed=await snapshot();assert.equal(closed.readout.phase,'closed-no-extraction');
  assert.equal(closed.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent,0);
  assert.equal(closed.save.spaceRoutesV159.trip.tripId,initial.save.spaceRoutesV159.trip.tripId);
  assert.equal(closed.save.spaceRoutesV159.arrivals.length,0);
  report.checks.push(`Dock scan conceals target; visual separation ${gaps.map(value=>value.toFixed(1)).join('→')}px; two clamps, pressure/open, full campaign reload, safe closure and piloted return without extraction or hull repair.`);
  await capture('03-retour-sans-extraction.png');
  await install('dockingBudget');await click(dock(),'Refermer les trappes du sas');
  await rescue().locator('[data-rescue-return-required]').waitFor();
  assert.equal((await snapshot()).readout.docking.steps,32);
  let returnSteps=0;
  while((await snapshot()).readout.phase!=='closed-no-extraction'){
    const active=rescue().locator('button:not(:disabled)');assert.equal(await active.count(),1);
    await rescue().locator('[data-rescue-return-required] button').click();returnSteps++;
    if(returnSteps===3){const checkpoint=await snapshot();await page.reload();await ready();assert.deepEqual((await snapshot()).readout,checkpoint.readout);}
    assert.ok(returnSteps<=20,'return must remain bounded');
  }
  report.checks.push(`Docking step budget recovered through ${returnSteps} explicit safe commands, including reload mid-separation; only the safe command enabled.`);
  await install('pilotBudget');await rescue().locator('[data-rescue-return-required]').waitFor();
  await rescue().locator('[data-rescue-return-required] button').click();
  assert.equal((await snapshot()).readout.phase,'closed-no-extraction');
  assert.equal((await snapshot()).readout.pilot.tacticalTicks,80);
  report.checks.push('Pilot budget reached at 80 commands: physical origin cancellation remains possible without resetting history.');
  await install('station');
  const beforeHostile=await snapshot();
  await page.evaluate(()=>window.__rescueBrowserQA.setUnsettledBoarding(true));
  await click(dock(),'Commencer la procédure d’arrimage');
  assert.deepEqual((await snapshot()).save,beforeHostile.save,'hostile/report guard must reject a new docking operation');
  let hostileReturnSteps=0;
  while((await snapshot()).readout.phase!=='closed-no-extraction'){
    await rescue().locator('[data-rescue-safe-return-r1e] button').click();
    hostileReturnSteps++;assert.ok(hostileReturnSteps<=20);
  }
  const afterHostile=await snapshot();
  assert.equal(afterHostile.unsettledBoarding,true,'return must not pretend the report has been settled');
  assert.equal(afterHostile.save.spaceRoutesV159.trip.tripId,beforeHostile.save.spaceRoutesV159.trip.tripId);
  assert.equal(afterHostile.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent,0);
  report.checks.push(`Production hostile/report guard rejects reservation and new operations, but allows ${hostileReturnSteps} explicit safe-return commands for an already active cutter; simulated unsettled-report context stays pending.`);
  await install('station');await page.setViewportSize({width:320,height:900});
  await click(dock(),'Commencer la procédure d’arrimage');
  const dimensions=await page.evaluate(()=>({viewport:innerWidth,body:document.body.scrollWidth,document:document.documentElement.scrollWidth}));
  assert.ok(dimensions.document<=dimensions.viewport+1,JSON.stringify(dimensions));
  const buttonHeights=await rescue().locator('button').evaluateAll(elements=>elements.map(element=>element.getBoundingClientRect().height));
  assert.ok(buttonHeights.length>0&&buttonHeights.every(height=>height>=44),JSON.stringify(buttonHeights));
  await capture('04-mobile-320px.png');
  report.checks.push(`320px viewport: full route panel has no horizontal page overflow; rendered rescue buttons are at least ${Math.min(...buttonHeights).toFixed(1)}px high under production CSS.`);
  await page.evaluate(()=>window.__rescueBrowserQA.duplicatePilot());await page.locator('[data-qa-duplicate]').waitFor();
  const gradients=await page.locator('linearGradient').evaluateAll(elements=>elements.map(element=>element.id));
  assert.equal(new Set(gradients).size,gradients.length);assert.ok(gradients.length>=3);
  report.checks.push('Two simultaneous pilot consoles plus radio use unique SVG gradient IDs.');
  assert.deepEqual(report.errors,[]);report.passed=true;
}catch(error){
  report.error=error.stack;
  if(page)await page.screenshot({path:resolve(output,'failure.png'),fullPage:true}).catch(()=>{});
  throw error;
}finally{
  await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log('SPACE_RESCUE_R1E_BROWSER '+JSON.stringify(report));
  await browser?.close();await new Promise(accept=>server.close(accept));
}
