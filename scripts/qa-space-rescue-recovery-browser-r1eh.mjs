/** Production post-E recovery UI, physical clan threshold, inverse walking,
 * route reducers and actual SaveGame writer in an isolated owner.
 * CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/qa-space-rescue-recovery-browser-r1eh.mjs
 * QA_RESCUE_RECOVERY_OUTPUT selects reports and screenshots. */
import assert from 'node:assert/strict';
import {execFile, execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {homeworldSceneSsrV78} from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {createRescueRecoveryJourneyR1EH} from '../tests/helpers/space-rescue-recovery-fixture-r1eh.mjs';
import {createRescuePlayerJourneyR1EE} from '../tests/helpers/space-rescue-player-campaign-r1ee.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.env.QA_RESCUE_RECOVERY_OUTPUT ?? resolve(root, 'outputs/qa-space-rescue-recovery-r1eh'));
await mkdir(output, {recursive:true});
const startedAt = new Date();
const qa = homeworldSceneSsrV78(root);
const journey = createRescueRecoveryJourneyR1EH(qa, {hullLeft:10, kitCount:1, clanMarks:1000});
const broken = createRescuePlayerJourneyR1EE(qa, {hullLeft:0}).received;
const geometry = qa.load('app/game/systems/spaceRescueWalkR1EE.ts');
const recovery = qa.load('app/game/systems/spaceRescueRecoveryR1EH.ts');
const saves = qa.load('app/game/save.ts');
const residence = qa.load('app/game/systems/companionResidence.ts');
const crew = qa.load('app/game/systems/spaceRescueCrewProofR1E.ts');
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const ship = journey.received.spaceRoutesV159.trip.manifest.shipId;
const absent = residence.actCompanionResidence({type:'reserve', id:'star-watch', expectedRevision:0,
  ownerCreatedAt:journey.received.createdAt}, {save:journey.received, selectedShipId:ship,
  ownedShipIds:[ship], active:true, site:'clan', observation:{site:'clan', roomId:'hangar',
    ...clan.CLAN_SHIP_INTERIOR_ROOMS.hangar.servicePoint}});
assert.equal(absent.accepted, true, absent.message);
const crewAbsent = {...journey.received, companionResidence:absent.state,
  profile:{...journey.received.profile, clanMarks:absent.clanMarks}};
assert.equal(crew.spaceRescueCrewProofR1E(crewAbsent), null);
let walkCapClan = journey.clanPassage[0];
while (journey.read(walkCapClan).walkSteps < recovery.RESCUE_RECOVERY_WALK_ORDERS_R1EH) {
  const checkpoint = journey.read(walkCapClan).player.checkpoint;
  const next = checkpoint === 0 ? 1 : 0;
  walkCapClan = journey.propose(walkCapClan, journey.order('walk', {
    direction:next > checkpoint ? 1 : -1, observation:journey.observe('reception', next),
  }));
}
let walkCapSource = journey.source6;
while (journey.read(walkCapSource).walkSteps < recovery.RESCUE_RECOVERY_WALK_ORDERS_R1EH) {
  const checkpoint = journey.read(walkCapSource).player.checkpoint;
  const next = checkpoint === 6 ? 5 : 6;
  walkCapSource = journey.propose(walkCapSource, journey.order('walk', {
    direction:next > checkpoint ? 1 : -1, observation:journey.observe('transfer', next),
  }));
}
function exileAfterReception(save) {
  const now = '2026-12-08T19:00:00.000Z';
  const infraction = saves.recordInfractionOnSaveV147(save, {
    kind:'kill-pregnant-or-child', jurisdiction:'internal', recordedAt:now,
    witnesses:[{id:'recovery-witness', name:'Témoin du tribunal', role:'accuser', account:'confirms-accusation'}],
    traces:[{id:'recovery-recording', kind:'mask-recording', label:'Enregistrement du masque', shows:'act'}],
  });
  assert.ok(infraction);
  let next = {...save, tribunalV147:infraction.tribunalV147};
  for (const action of [{type:'open-trial', infractionId:infraction.infractionId},
    {type:'hear-accusation'}, {type:'close-evidence'}, {type:'close-witnesses'}, {type:'hear-verdict'}]) {
    const verdict = saves.applyTribunalActionToSaveV147(next, action, now);
    assert.equal(verdict.result.ok, true, verdict.result.message);
    next = {...next, ...verdict.update};
  }
  return next;
}
const fixtures = {
  received:journey.received, broken, crewAbsent,
  noCredits:{...journey.received, profile:{...journey.received.profile, clanMarks:179}},
  prepared:journey.prepared, clan2:journey.clanPassage[2], clan1:journey.clanPassage[1], clan0:journey.clanPassage[0],
  source6:journey.source6, source3:journey.source3, source0:journey.source0,
  beforeClosed:journey.beforeClosed, returned:journey.returned, walkCapClan, walkCapSource,
  exiled:exileAfterReception(journey.received),
};
for (const [name, save] of Object.entries(fixtures)) assert.ok(saves.parseSaveImport(saves.exportSave(save)).save, `valid ${name} fixture`);

const tracked = [
  'app/game/SpaceRescueRecoverySceneR1EH.tsx','app/game/SpaceRescueRecoverySceneR1EH.module.css',
  'app/game/SpaceRescueTransferSceneR1EE.module.css','app/game/systems/spaceRescueWalkR1EE.ts',
  'app/game/systems/spaceRescueRecoveryR1EH.ts','app/game/systems/spaceRescueRecoveryPresenceR1EH.ts',
  'app/game/ClanShipHub.tsx','app/game/ClanShipHub.module.css',
  'app/game/ClanShipInterior.tsx','app/game/ClanShipInterior.module.css','app/game/systems/clanShipInterior.ts',
  'app/game/ShipInterior25D.tsx','app/game/ShipInterior25D.module.css','app/game/systems/shipInterior25d.ts',
  'app/game/HunterRigPreview.tsx','app/game/hunterRig.ts','app/game/systems/controlBindings.ts',
  'app/game/systems/spaceRoutesV159.ts','app/game/SpaceRoutesPanelV159.tsx','app/game/SpaceRescueSortiePanelR1EB.tsx',
  'app/game/systems/spaceRescueSortieR1EB.ts','app/game/systems/spaceRescueHomingR1E.ts',
  'app/game/systems/spaceRescuePilotR1EC.ts','app/game/systems/spaceRescueDockingR1ED.ts',
  'app/game/systems/spaceRescueSafeReturnR1E.ts','app/game/systems/spaceRescueTransportR1EG.ts',
  'app/game/systems/spaceRescuePresenceR1EE.ts','app/game/systems/spaceRescuePresenceR1EF.ts',
  'app/game/systems/spaceRescueContinuityR1E.ts','app/game/systems/spaceRescueCrewProofR1E.ts',
  'app/game/systems/spaceTravelBoardingV1.ts','app/game/systems/companionResidence.ts',
  'app/game/systems/clanShipDocking.ts','app/game/systems/honorTribunalV147.ts','app/game/save.ts',
  'tests/helpers/space-rescue-campaign-r1e.mjs','tests/helpers/space-rescue-player-campaign-r1ee.mjs',
  'tests/helpers/space-rescue-recovery-fixture-r1eh.mjs',
  'tests/browser/space-rescue-recovery-r1eh/fixture.tsx','scripts/qa-space-rescue-recovery-browser-r1eh.mjs',
];
const hashes = async() => Object.fromEntries(await Promise.all(tracked.map(async path => [path,
  createHash('sha256').update(await readFile(resolve(root, path))).digest('hex')])));
const report = {
  scope:'Isolated production ClanShipHub, ClanShipInterior, SpaceRescueRecoverySceneR1EH, ShipInterior25D and route panel, with actual reducers and writeSaveWithStatus. Explicit model fixtures earn E and H prerequisites; Chromium walks the measured reverse passages. This is not a complete GameClient run.',
  commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  startedAt:startedAt.toISOString(),node:process.version,browser:null,sourceSha256:await hashes(),
  checks:[],captures:[],pageErrors:[],consoleErrors:[],requestErrors:[],httpErrors:[],missingAssets:[],assets:[],
  resources:[],rendererCrashes:[],
  passed:false,
  limits:['The complete GameClient navigation and deployment are outside this harness.',
    'Only confirmed passage thresholds and clan room checkpoints survive reload; local in-between coordinates do not.',
    'Touch is emulated; no physical-device, screen-reader or gamepad certification.',
    'The cutter and passage are original working geometry; this does not certify canonical or final art.',
    'No towing or repair occurs; a zero-integrity hull cannot start this recovery.'],
};
const bundle = await build({absWorkingDir:root,entryPoints:{fixture:'tests/browser/space-rescue-recovery-r1eh/fixture.tsx'},
  bundle:true,write:false,outdir:'out',jsx:'automatic',platform:'browser',format:'iife',
  external:['/game/*','/audio/*'],logLevel:'silent'});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js'));
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'));
assert.ok(js);
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SYS-02 recovery QA</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/fixture.css"><style>*{box-sizing:border-box}body{margin:0;padding:8px;background:#081411;color:#e8f2eb;font:16px system-ui}main{max-width:1180px;margin:auto}.qa-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.qa-heading h1{font-size:1.15rem}button{font:inherit}.qa-heading button{min-height:44px}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const assetCache = new Map(), assetQueue = [];
let assetReads = 0;
const gitAsset = pathname => new Promise((accept,reject) => {
  const start = () => {
    assetReads++;
    execFile('git',['show',`HEAD:public${pathname}`],{cwd:root,maxBuffer:32*1024*1024,encoding:'buffer',timeout:30000},(error,stdout) => {
      assetReads--;assetQueue.shift()?.();
      if (error) reject(error);else accept(stdout);
    });
  };
  if (assetReads < 4) start();else assetQueue.push(start);
});
const server = createServer(async(request,response) => {
  const pathname = new URL(request.url,'http://localhost').pathname;
  const files = {'/':['text/html; charset=utf-8',html],'/fixture.js':['text/javascript',js.contents],
    '/fixture.css':['text/css',css?.contents ?? ''],'/fixtures.json':['application/json',JSON.stringify(fixtures)]};
  const file = files[pathname];
  if (file) { response.writeHead(200,{'Content-Type':file[0]});response.end(file[1]);return; }
  if (/^\/game\/[A-Za-z0-9_./%-]+$/.test(pathname) && !pathname.includes('..')) {
    try {
      if (!assetCache.has(pathname)) assetCache.set(pathname,(async() => {
        let contents;
        try { contents = await readFile(resolve(root,'public'+pathname)); }
        catch { contents = await gitAsset(pathname); }
        report.assets.push({path:pathname,bytes:contents.length,sha256:createHash('sha256').update(contents).digest('hex')});
        return contents;
      })());
      const contents = await assetCache.get(pathname);
      const mime = {'.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg'}[extname(pathname)] ?? 'application/octet-stream';
      response.writeHead(200,{'Content-Type':mime});response.end(contents);return;
    } catch { if (!report.missingAssets.includes(pathname)) report.missingAssets.push(pathname); }
  }
  response.writeHead(404,{'Content-Type':'text/plain'});response.end('Not found');
});

let browser, page;
try {
  await new Promise((accept,reject) => {server.once('error',reject);server.listen(0,'127.0.0.1',accept);});
  const address = server.address();assert.ok(address && typeof address === 'object');
  browser = await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {}),args:['--no-sandbox','--disable-dev-shm-usage']});
  report.browser = browser.version();
  const attach = async context => {
    page = await context.newPage();page.setDefaultTimeout(20000);
    page.on('pageerror',error => report.pageErrors.push(error.message));
    page.on('crash',() => report.rendererCrashes.push({at:new Date().toISOString(),node:process.memoryUsage(),lastResource:report.resources.at(-1) ?? null}));
    page.on('console',message => {if (message.type() === 'error') report.consoleErrors.push(message.text());});
    page.on('requestfailed',request => report.requestErrors.push({url:request.url(),error:request.failure()?.errorText}));
    page.on('response',response => {if (response.status() >= 400) report.httpErrors.push({url:response.url(),status:response.status()});});
    await page.goto(`http://127.0.0.1:${address.port}/`,{waitUntil:'domcontentloaded'});
    await ready();
  };
  const ready = () => page.waitForFunction(() => !!window.__rescueRecoveryQA && !!document.querySelector('[data-qa-recovery-screen]'));
  const snapshot = () => page.evaluate(() => window.__rescueRecoveryQA.snapshot());
  const resources = async label => {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('Performance.enable');
      const {metrics} = await session.send('Performance.getMetrics');
      const dom = await session.send('Memory.getDOMCounters');
      const memory = await readFile('/proc/meminfo','utf8').catch(() => '');
      report.resources.push({label,elapsedMs:Date.now()-startedAt.getTime(),node:process.memoryUsage(),dom,
        renderer:Object.fromEntries(metrics.filter(metric => ['JSHeapUsedSize','JSHeapTotalSize','Documents','Frames','Nodes','LayoutObjects'].includes(metric.name))
          .map(metric => [metric.name,metric.value])),
        hostMemAvailableKiB:Number(memory.match(/^MemAvailable:\s+(\d+)/m)?.[1] ?? 0)});
    } finally {await session.detach();}
  };
  const walk = () => page.locator('[data-recovery-walk-space]');
  const clanScene = () => page.locator('[data-clan-interior]');
  const deck = () => page.locator('[data-ship-interior="2.5d"]');
  const observed = () => walk().evaluate(element => ({x:Number(element.dataset.playerX),y:Number(element.dataset.playerY),checkpoint:Number(element.dataset.recoveryWalkCheckpoint)}));
  const singlePlayer = async() => assert.equal(await page.locator('[data-recovery-walk-actor],[data-interior-hunter],[data-ship-actor]').count(),1);
  const install = async name => {
    await page.evaluate(name => window.__rescueRecoveryQA.install(name),name);await ready();
    await page.waitForFunction(() => !document.querySelector('[data-recovery-walk-frozen="true"]'));
  };
  const capture = async(name,area=walk()) => {
    await page.waitForLoadState('networkidle',{timeout:45000});
    assert.deepEqual(await area.locator('img').evaluateAll(images => images.filter(image => !image.complete || !image.naturalWidth).map(image => image.getAttribute('src'))),[]);
    await area.screenshot({path:resolve(output,name)});report.captures.push(name);
  };
  const approachRearWall = async maximumY => {
    await walk().focus();await page.keyboard.down('ArrowUp');
    try {
      await page.waitForFunction(bound => Number(document.querySelector('[data-recovery-walk-space]')?.getAttribute('data-player-y')) < bound,maximumY);
      await page.waitForTimeout(250);
    } finally {await page.keyboard.up('ArrowUp');}
    return observed();
  };
  const reach = async checkpoint => {
    const current = await observed();
    const key = checkpoint < current.checkpoint ? 'ArrowLeft' : 'ArrowRight';
    await walk().focus();await page.keyboard.down(key);
    await page.waitForFunction(target => Number(document.querySelector('[data-recovery-walk-space]')?.getAttribute('data-recovery-walk-checkpoint')) === target,checkpoint);
    await page.keyboard.up(key);
  };
  const flightTo = async(phase,reload=false) => {
    let count = 0;
    while ((await snapshot()).mission.readout.phase !== phase) {
      assert.ok(count++ < 64,'guided flight remains bounded');
      const before = await snapshot();
      await page.locator('[data-rescue-recovery-flight-step]').click();
      await page.waitForFunction(n => window.__rescueRecoveryQA.snapshot().mission.readout.ordersUsed === n+1,before.mission.readout.ordersUsed);
      if (reload && count === 3) {const saved = await snapshot();await page.reload();await ready();assert.deepEqual((await snapshot()).save,saved.save);}
    }
    return count;
  };
  const assertSource = (actual,expected) => {
    for (const field of ['trip','hullConditionsR1C','distressLogR1C','rescueSortieLogR1EB'])
      assert.deepEqual(actual.spaceRoutesV159[field],expected.spaceRoutesV159[field],`${field} remains unchanged during recovery`);
    assert.deepEqual(actual.shipAcquisitionV89,expected.shipAcquisitionV89);
    assert.deepEqual(actual.inventory,expected.inventory);
  };

  let desktop = await browser.newContext({viewport:{width:1280,height:1000},reducedMotion:'reduce'});
  await attach(desktop);
  await resources('refusal-scenarios-start');
  for (const name of ['broken','noCredits','crewAbsent']) {
    await install(name);
    assert.equal(await page.locator('[data-rescue-recovery-reserve]').isDisabled(),true,`${name} cannot start recovery`);
    assert.equal((await snapshot()).mission,null);
  }
  await install('received');
  const original = await snapshot();
  for (const fault of ['throw','drop']) {
    await page.evaluate(fault => window.__rescueRecoveryQA.storageFault(fault),fault);
    await page.locator('[data-rescue-recovery-reserve]').click();
    const denied = await snapshot();
    assert.deepEqual(denied.save,original.save);assert.equal(denied.persisted,original.persisted);
    assert.match(await page.locator('[data-rescue-recovery-preparation]').innerText(),/non confirmée/);
  }
  await page.evaluate(() => window.__rescueRecoveryQA.storageFault('none'));
  await page.locator('[data-rescue-recovery-reserve]').click();
  assert.equal((await snapshot()).save.profile.clanMarks,original.save.profile.clanMarks-180);
  assert.equal((await snapshot()).mission.readout.phase,'prepared');
  assert.equal((await snapshot()).crewReady,false);
  await page.locator('[data-rescue-recovery-cancel]').click();
  assert.equal((await snapshot()).mission.readout.phase,'cancelled');
  assert.equal((await snapshot()).crewReady,true);
  await page.locator('[data-rescue-recovery-reserve]').click();
  assert.equal((await snapshot()).mission.record.serial,2);
  assert.equal((await snapshot()).save.profile.clanMarks,original.save.profile.clanMarks-360);
  report.checks.push('Zero hull, insufficient marks and a legitimately unposted officer refuse preparation. The actual writer detects quota and silently dropped payment writes. Retry spends180 once; cancellation releases crew without refund, and a second paid serial spends180 again.');

  await resources('refusal-scenarios-finished');
  await page.waitForLoadState('networkidle');await desktop.close();
  // Independent refusals use their own renderer. From here the actual paid H
  // campaign continues through the whole walk, flight, hull return and route;
  // reloads restore that same campaign instead of installing model checkpoints.
  desktop = await browser.newContext({viewport:{width:1280,height:1000},reducedMotion:'reduce'});
  await attach(desktop);
  const mainReceived = await snapshot();
  await page.locator('[data-rescue-recovery-reserve]').click();
  assert.equal((await snapshot()).save.profile.clanMarks,mainReceived.save.profile.clanMarks-180);
  await resources('continuous-journey-paid');
  await page.locator('[data-interior-approach-service]').click();
  await page.waitForFunction(() => document.querySelector('[data-interior-service="hangar"]')?.getAttribute('data-interior-ready') === 'true');
  const atService = await clanScene().evaluate(element => ({x:Number(element.dataset.interiorActorX),y:Number(element.dataset.interiorActorY)}));
  assert.ok(Math.hypot(atService.x-212,atService.y-635)>64);
  await page.locator('[data-rescue-recovery-approach]').click();
  assert.equal((await snapshot()).mission.readout.phase,'prepared','guidance never starts the passage');
  await page.waitForFunction(() => document.querySelector('[data-rescue-recovery-threshold]')?.getAttribute('data-recovery-ready') === 'true');
  await page.waitForFunction(() => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-moving') === 'false');
  await page.locator('[data-interior-world]').focus();await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(500);await page.keyboard.up('ArrowRight');
  await page.evaluate(() => window.__rescueRecoveryQA.setSuspended(true));
  await page.waitForFunction(() => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-suspended') === 'true');
  // The native controller throttles its presentation. Read the paused frame
  // after it has painted, rather than a stale position from before key-up.
  await page.waitForTimeout(80);
  const beforeClanPause = await clanScene().evaluate(element => ({x:element.dataset.interiorActorX,y:element.dataset.interiorActorY}));
  assert.ok(Math.hypot(Number(beforeClanPause.x)-212,Number(beforeClanPause.y)-635)>64);
  await page.evaluate(() => window.__rescueRecoveryQA.setSuspended(false));await page.waitForTimeout(250);
  assert.deepEqual(await clanScene().evaluate(element => ({x:element.dataset.interiorActorX,y:element.dataset.interiorActorY})),beforeClanPause,
    'resuming does not replay a consumed recovery guidance request');
  await page.locator('[data-rescue-recovery-approach]').click();
  await page.waitForFunction(() => document.querySelector('[data-rescue-recovery-threshold]')?.getAttribute('data-recovery-ready') === 'true');
  await page.waitForFunction(() => document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-moving') === 'false');
  const entry = await clanScene().evaluate(element => ({roomId:element.dataset.interiorRoom,x:Number(element.dataset.interiorActorX),y:Number(element.dataset.interiorActorY)}));
  assert.ok(recovery.isRescueRecoveryEntryObservationR1EH(entry));
  await page.evaluate(() => window.__rescueRecoveryQA.storageFault('throw'));
  await page.locator('[data-interior-interact]').click();
  assert.equal((await snapshot()).mission.readout.phase,'prepared');
  await page.evaluate(() => window.__rescueRecoveryQA.storageFault('none'));
  await page.waitForTimeout(280);
  await page.locator('[data-interior-world]').focus();await page.keyboard.press('KeyE');
  await walk().waitFor();await singlePlayer();
  const entered = await snapshot();
  const entryAction = entered.dispatched.at(-1).action;
  assert.equal(entryAction.kind,'rescue-recovery');assert.equal(entryAction.command,'enter');
  assert.ok(recovery.isRescueRecoveryEntryObservationR1EH(entryAction.observation));
  // The scene exposes feet rounded to two decimals; the actual journal keeps
  // the raw controller point, including normal floating-point path residue.
  assert.ok(Math.abs(entryAction.observation.x-entry.x)<=.005 && Math.abs(entryAction.observation.y-entry.y)<=.005);
  assert.deepEqual(entered.mission.record.orders.at(-1),{kind:'enter',observation:entryAction.observation});
  assert.equal(entered.mission.readout.player.checkpoint,2);
  await resources('continuous-journey-entered');
  await capture('01-embarquement-clan.png');
  report.checks.push('The hunter actually walks from the hangar service to the paired212,635 threshold. The guide button creates no observation, and pausing after walking away does not repeat a consumed guide request. A new guide remains usable. A refused entry leaves them in the clan; the measured native position starts the reverse passage after retry, with one hunter mounted.');

  const wall = await approachRearWall(440);
  assert.ok(wall.y>423 && wall.y<440,`full footprint is stopped by reception wall: ${JSON.stringify(wall)}`);
  assert.ok(geometry.isRescueWalkableR1EE(geometry.RESCUE_RECEPTION_LAYOUT_R1EE,wall));
  await page.reload();await ready();
  await walk().focus();await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(120);await page.keyboard.up('ArrowLeft');
  const repeated = await observed();assert.ok(repeated.x<800 && repeated.x>735);
  await walk().focus();await page.keyboard.down('ArrowLeft');await page.waitForTimeout(80);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));await page.waitForTimeout(60);
  const blurred = await observed();await page.waitForTimeout(160);assert.deepEqual(await observed(),blurred);await page.keyboard.up('ArrowLeft');
  await page.evaluate(() => window.__rescueRecoveryQA.setSuspended(true));
  await page.waitForFunction(() => document.querySelector('[data-recovery-walk-space]')?.hasAttribute('inert'));
  const paused = await observed();await page.keyboard.down('ArrowLeft');await page.waitForTimeout(160);await page.keyboard.up('ArrowLeft');assert.deepEqual(await observed(),paused);
  await page.evaluate(() => window.__rescueRecoveryQA.setSuspended(false));
  await page.reload();await ready();
  const beforeWalk = await snapshot();
  await page.evaluate(() => window.__rescueRecoveryQA.storageFault('drop'));
  await walk().focus();await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('[data-recovery-walk-frozen="true"]'));
  await page.keyboard.up('ArrowLeft');
  assert.deepEqual(await observed(),{x:800,y:500,checkpoint:2});
  assert.deepEqual((await snapshot()).save,beforeWalk.save);assert.equal((await snapshot()).persisted,beforeWalk.persisted);
  await page.evaluate(() => window.__rescueRecoveryQA.storageFault('none'));
  await page.locator('[data-recovery-walk-retry]').click();await reach(1);
  const savedOne = await snapshot();await page.reload();await ready();
  assert.deepEqual((await snapshot()).save,savedOne.save);assert.deepEqual(await observed(),{x:480,y:500,checkpoint:1});
  await resources('continuous-journey-reception-reloaded');
  await singlePlayer();await capture('02-passerelle-reprise.png');
  report.checks.push('Reverse reception has swept wall collisions, continuous held keys without repeat duplication, blur and pause stops. A silently dropped threshold write rolls back800,500, freezes movement and requires actual recrossing. Reload resumes only the confirmed480,500 threshold.');

  await reach(0);
  const sourceBefore = (await snapshot()).save;
  report.outboundSteps = await flightTo('source-passage',true);
  const sourceDock = await snapshot();
  assert.equal(sourceDock.mission.readout.flight.docking.phase,'open');
  assert.equal(sourceDock.mission.readout.player.checkpoint,6);assertSource(sourceDock.save,sourceBefore);
  await resources('continuous-journey-source-open');
  await singlePlayer();await capture('03-sas-source-ouvert.png');
  assert.equal(await page.locator('[data-rescue-recovery-flight-step]').count(),0,'no flight while passage remains occupied');
  report.checks.push('Only the observed cutter threshold exposes launch. Existing guided pilot and docking execute individual saved primitives to the same SOS, survive flight reload and open the real liaison. Extraction journal, target hull, acquisition, inventory and route remain unchanged.');

  const consoleCollision = await approachRearWall(395);
  assert.ok(consoleCollision.y>=379 && consoleCollision.y<395,`cutter console collision: ${JSON.stringify(consoleCollision)}`);
  await page.reload();await ready();await reach(3);
  const middle = await snapshot();await page.reload();await ready();
  assert.deepEqual((await snapshot()).save,middle.save);assert.deepEqual(await observed(),{x:700,y:500,checkpoint:3});
  await reach(4);await reach(0);await singlePlayer();
  const sourceZero = await snapshot();assert.equal(sourceZero.mission.readout.phase,'source-passage');
  await capture('04-retour-seuil-coque.png');
  await page.locator('[data-rescue-recovery-confirm-source]').focus();await page.keyboard.press('Space');
  assert.equal((await snapshot()).mission.readout.phase,'returning-empty');
  assert.equal((await snapshot()).mission.record.orders.length,sourceZero.mission.record.orders.length+1);
  assert.equal(await deck().count(),0,'the ordinary deck waits for empty cutter return');
  report.emptyReturnSteps = await flightTo('closed-returned',true);
  const returned = await snapshot();assert.equal(returned.crewReady,true);
  assert.equal(returned.save.clanShipDocking.status,'free-flight');assert.equal(returned.save.clanShipDocking.arrival,undefined);
  assertSource(returned.save,sourceBefore);assert.equal(returned.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent,10);
  await deck().waitFor();await singlePlayer();
  assert.equal(await deck().getAttribute('data-ship-room'),'launch-airlock');
  assert.equal(Number(await deck().getAttribute('data-player-x')),850);
  assert.equal(Number(await deck().getAttribute('data-player-y')),395);
  await resources('continuous-journey-hull-restored');
  await capture('05-coque-retrouvee.png',deck());
  report.checks.push('The hunter walks6→3, reloads at700,500, can reverse before commitment, then crosses to0. Space on the confirmation button causes one source confirmation. The empty cutter returns before crew release and actual ShipInterior25D handoff at850,395; target integrity remains10 and all source receipts are preserved.');

  await deck().locator('[data-ship-plan-toggle]').click();
  await deck().locator('[data-ship-guide="galaxy-map"]').click();
  const nativeReturnRooms = [];
  while (await deck().getAttribute('data-ship-room') !== 'galaxy-map') {
    nativeReturnRooms.push(await deck().getAttribute('data-ship-room'));
    assert.ok(nativeReturnRooms.length < 6);
    await page.waitForFunction(() => {
      const element = document.querySelector('[data-ship-interior="2.5d"]');
      return element?.getAttribute('data-ship-nearby') === 'door' && element?.getAttribute('data-ship-navigation') === 'false';
    });
    const beforeRoom = await deck().getAttribute('data-ship-room');
    await deck().focus();await page.keyboard.press('KeyE');
    await page.waitForFunction(before => document.querySelector('[data-ship-interior="2.5d"]')?.getAttribute('data-ship-room') !== before,beforeRoom);
  }
  await page.waitForFunction(() => {
    const element = document.querySelector('[data-ship-interior="2.5d"]');
    return element?.getAttribute('data-ship-nearby') === 'galaxy-map' && element?.getAttribute('data-ship-navigation') === 'false';
  });
  await deck().focus();await page.keyboard.press('KeyE');
  const routesPanel = page.locator('[data-space-routes-v159]');await routesPanel.waitFor();
  await resources('continuous-journey-route-console');
  const beforeRepair = await snapshot();
  await routesPanel.getByRole('button',{name:'Diagnostiquer les avaries',exact:true}).click();
  await routesPanel.getByRole('button',{name:/Installer le kit embarqué/}).click();
  const repaired = await snapshot();
  assert.ok(repaired.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent>10,'repair uses the carried kit only after physical return');
  assert.deepEqual(repaired.save.spaceRoutesV159.rescueSortieLogR1EB,beforeRepair.save.spaceRoutesV159.rescueSortieLogR1EB);
  const leg = repaired.save.spaceRoutesV159.trip.legsDone;
  await routesPanel.getByRole('button',{name:'Parcourir l’étape suivante',exact:true}).click();
  assert.equal((await snapshot()).save.spaceRoutesV159.trip.legsDone,leg,'the installed kit requires a fresh diagnosis before restricted thrust');
  await routesPanel.getByRole('button',{name:'Diagnostiquer les avaries',exact:true}).click();
  await routesPanel.getByRole('button',{name:'Redistribuer la puissance provisoirement',exact:true}).click();
  await routesPanel.getByRole('button',{name:'Parcourir l’étape suivante',exact:true}).click();
  assert.equal((await snapshot()).save.spaceRoutesV159.trip.legsDone,leg+1);
  await resources('continuous-journey-route-resumed');
  await capture('06-route-reprise.png',routesPanel);
  report.checks.push(`After actual recovered-deck walking through ${nativeReturnRooms.join(' → ')} → galaxy-map, the production route console diagnoses the hull and consumes its previously purchased onboard repair kit. A premature advance remains refused until a new diagnosis and temporary power redistribution; then one real leg advances. Recovery itself made no repair and the old E extraction remains intact.`);

  await page.waitForLoadState('networkidle');await desktop.close();
  desktop = await browser.newContext({viewport:{width:1280,height:1000},reducedMotion:'reduce'});
  await attach(desktop);
  await install('walkCapClan');assert.equal((await snapshot()).mission.readout.walkSteps,64);
  assert.equal(await page.locator('[data-rescue-recovery-flight-step]').count(),0);
  await reach(2);await page.locator('[data-rescue-recovery-cancel]').click();
  assert.equal((await snapshot()).mission.readout.phase,'cancelled');await singlePlayer();
  await install('walkCapSource');await reach(0);
  assert.equal((await snapshot()).mission.readout.walkSteps,70);
  await page.locator('[data-rescue-recovery-confirm-source]').click();await flightTo('closed-returned');
  await install('beforeClosed');const beforeFinal = await snapshot();
  await page.evaluate(() => window.__rescueRecoveryQA.storageFault('drop'));
  await page.locator('[data-rescue-recovery-flight-step]').click();
  assert.deepEqual((await snapshot()).save,beforeFinal.save);assert.equal(await deck().count(),0);
  await page.evaluate(() => window.__rescueRecoveryQA.storageFault('none'));
  await page.locator('[data-rescue-recovery-flight-step]').click();await deck().waitFor();
  report.checks.push('At64 walking orders the actual preflight walk returns to the clan for cancellation; after flight six reserved observed steps finish into the source at70. A dropped final return write retains the old clan receipt and withholds the deck until a successful retry.');

  await resources('budget-scenarios-finished');
  await page.waitForLoadState('networkidle');await desktop.close();
  desktop = await browser.newContext({viewport:{width:1280,height:1000},reducedMotion:'reduce'});
  await attach(desktop);
  await install('exiled');
  assert.equal(await page.locator('[data-rescue-recovery-reserve]').isDisabled(),false,'exile cannot trap an already received hunter');
  assert.equal(await page.locator('[data-clan-ship-room-target="soins"]').isDisabled(),true);
  assert.equal(await page.locator('[data-clan-operation-objective]').count(),0);
  await page.locator('[data-rescue-recovery-reserve]').click();
  await page.locator('[data-interior-world]').focus();await page.keyboard.press('KeyE');await walk().waitFor();
  await page.locator('[data-rescue-recovery-cancel]').click();await clanScene().waitFor();
  report.checks.push('An already received exile keeps the real hangar and the physical departure threshold, while other room destinations and clan services remain closed. Reservation and observed entry still work; cancellation keeps the player at the clan.');
  await resources('exile-scenario-finished');
  await page.waitForLoadState('networkidle');
  await desktop.close();

  const mobile = await browser.newContext({viewport:{width:320,height:900},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  await attach(mobile);await install('clan2');
  const left = walk().locator('[data-recovery-walk-direction="left"]');
  const bounds = await left.boundingBox();assert.ok(bounds && bounds.width>=44 && bounds.height>=44);
  const start = await observed();await left.tap();await page.waitForTimeout(100);
  // A touchscreen tap is brief; held-pointer coverage uses the same production
  // pointer handler with mouse capture, reported separately from device input.
  const center = {x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2};
  await page.mouse.move(center.x,center.y);await page.mouse.down();await page.waitForTimeout(400);await page.mouse.up();
  assert.ok((await observed()).x<start.x-50);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),320);
  await capture('07-mobile-passerelle-320px.png');
  await install('source3');assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),320);
  await capture('08-mobile-liaison-320px.png');
  await install('prepared');assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),320);
  await capture('09-mobile-hangar-320px.png',page.locator('[data-clan-ship-arrival="rescue-cutter"]'));
  report.checks.push('At320px the reverse reception, source liaison and prepared hangar have no horizontal overflow. The measured left direction control is at least44×44 and accepts an emulated touch tap; a captured held mouse pointer exercises continuous movement separately. Other native hangar targets are not measured by this check. Loaded project sprites and original passage geometry are captured for visual review.');
  await resources('mobile-scenarios-finished');
  await mobile.close();
  report.finalSourceSha256 = await hashes();
  assert.deepEqual(report.finalSourceSha256,report.sourceSha256,'sources stay unchanged during browser proof');
  for (const field of ['pageErrors','consoleErrors','requestErrors','httpErrors','missingAssets','rendererCrashes']) assert.deepEqual(report[field],[],field);
  report.passed = true;
} catch (error) {
  report.failure = error.stack ?? String(error);
  if (page && !page.isClosed()) await page.screenshot({path:resolve(output,'failure.png'),fullPage:true}).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise(accept => server.close(accept));
  report.finishedAt = new Date().toISOString();
  report.durationMs = Date.now()-startedAt.getTime();
  await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  process.stdout.write(JSON.stringify({passed:report.passed,checks:report.checks.length,output,failure:report.failure},null,2)+'\n');
}
