/** Isolated production F2 components, native clan walking, route reducers and
 * writeSaveWithStatus. Does not certify the complete GameClient navigation,
 * physical devices, screen readers, gamepads or final artistic fidelity.
 * CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-space-rescue-transport-browser-r1eg.mjs
 * QA_RESCUE_TRANSPORT_OUTPUT selects the separate report/screenshot directory. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {homeworldSceneSsrV78} from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {createSpaceRescueTransportFixtureR1EG,rescueTransportInteriorDriverR1EG,
  rescueTransportSourceSnapshotR1EG} from '../tests/helpers/space-rescue-transport-fixture-r1eg.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const startedAt = new Date();
const output = resolve(process.env.QA_RESCUE_TRANSPORT_OUTPUT ?? resolve(root,'../qa-transport-browser'));
await mkdir(output,{recursive:true});
const qa = homeworldSceneSsrV78(root);
const clan = qa.load('app/game/systems/clanShipInterior.ts');
const engine = qa.load('app/game/systems/spaceRescueInterventionR1EF.ts');
const f = createSpaceRescueTransportFixtureR1EG(qa,{stage:'escorting',clanMarks:360});
const motion = rescueTransportInteriorDriverR1EG(qa,f);
motion.room('launch-airlock');
motion.walk(engine.RESCUE_INTERVENTION_THRESHOLD_R1EF);
f.reload();
const seed = f.campaign;
assert.equal(f.readout.intervention.player.kind,'source','the browser must perform the actual local boarding');
const tracked = [
  'scripts/qa-space-rescue-transport-browser-r1eg.mjs',
  'tests/browser/space-rescue-transport-r1eg/fixture.tsx',
  'tests/helpers/space-rescue-transport-fixture-r1eg.mjs',
  'tests/helpers/space-rescue-intervention-fixture-r1ef.mjs',
  'app/game/SpaceRescueSortiePanelR1EB.tsx','app/game/SpaceRescueSortiePanelR1EB.module.css',
  'app/game/SpaceRescueInterventionPanelR1EF.tsx','app/game/SpaceRescueInterventionPanelR1EF.module.css',
  'app/game/SpaceRescueTransportPanelR1EG.tsx','app/game/SpaceRescueTransportPanelR1EG.module.css',
  'app/game/ClanShipInterior.tsx','app/game/ClanShipInterior.module.css',
  'app/game/systems/spaceRescueTransportR1EG.ts','app/game/systems/spaceRescueInterventionR1EF.ts',
  'app/game/systems/spaceRescueTransportContinuityR1EG.ts',
  'app/game/systems/spaceRescueSortieR1EB.ts','app/game/systems/spaceRescueSafeReturnR1E.ts',
  'app/game/systems/spaceRescuePresenceR1EF.ts','app/game/systems/spaceRescueCrewProofR1E.ts',
  'app/game/systems/spaceTravelBoardingV1.ts','app/game/systems/companionResidence.ts',
  'app/game/systems/spaceRoutesV159.ts','app/game/systems/clanShipInterior.ts','app/game/save.ts',
];
const hashes = async()=>Object.fromEntries(await Promise.all(tracked.map(async path=>[path,
  createHash('sha256').update(await readFile(resolve(root,path))).digest('hex')])));
const report = {
  scope:'Actual production rescue/transport panels, native ClanShipInterior, route reducers and writeSaveWithStatus in a separate harness. The prerequisite SOS and escort are earned with reducers; the browser performs boarding, payment, reception, native room walking and the paid return. This is not the complete GameClient.',
  node:process.version,browser:null,
  startedAt:startedAt.toISOString(),
  commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  worktree:execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim(),
  sourceSha256:await hashes(),checks:[],pageErrors:[],consoleErrors:[],requestErrors:[],
  httpErrors:[],missingAssets:[],assets:[],screenshots:[],desktopManeuvers:0,
  nativeDoorCrossings:0,fuelRefills:[],passed:false,
  visualReview:'Screenshots must be inspected separately. Native art loading does not establish canonical or artistic approval.',
  limits:['The complete GameClient screen routing is outside this isolated harness.',
    'Storage failures are injected through a Storage adapter passed to the actual production writer.',
    'Within-room clan coordinates remain local scene state; room checkpoints, transport and source hull are persisted.',
    'Touch is emulated; no physical-device, screen-reader or gamepad certification.',
    'The source hull remains at zero integrity and gains no repair, cargo transfer or towing.'],
};
const bundle = await build({absWorkingDir:root,
  entryPoints:{fixture:'tests/browser/space-rescue-transport-r1eg/fixture.tsx'},
  bundle:true,write:false,outdir:'out',jsx:'automatic',platform:'browser',format:'iife',
  external:['/game/*','/audio/*'],logLevel:'silent'});
const js = bundle.outputFiles.find(file=>file.path.endsWith('.js'));
const css = bundle.outputFiles.find(file=>file.path.endsWith('.css'));
assert.ok(js);
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SYS-02 passenger transport QA</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/fixture.css"><style>*{box-sizing:border-box}body{margin:0;padding:8px;background:#081411;color:#e8f2eb;font:16px system-ui}main{max-width:980px;margin:auto}button,select{font:inherit}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const files = {'/':['text/html; charset=utf-8',html],'/fixture.js':['text/javascript',js.contents],
  '/fixture.css':['text/css',css?.contents ?? ''],'/fixture.json':['application/json',JSON.stringify(seed)]};
const publicRoot = resolve(root,'public');
const missing = new Set(),served = new Map();
const types = {'.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml',
  '.json':'application/json','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const server = createServer(async(request,response)=>{
  const pathname = new URL(request.url,'http://127.0.0.1').pathname;
  const generated = files[pathname];
  if (generated) {
    response.writeHead(200,{'Content-Type':generated[0]});response.end(generated[1]);return;
  }
  const path = resolve(publicRoot,'.'+decodeURIComponent(pathname));
  if (!path.startsWith(publicRoot+sep)) { response.writeHead(403);response.end('Outside public');return; }
  try {
    const bytes = await readFile(path);
    served.set(pathname,{path:'public'+pathname,bytes:bytes.length,
      sha256:createHash('sha256').update(bytes).digest('hex')});
    response.writeHead(200,{'Content-Type':types[extname(path)] ?? 'application/octet-stream'});
    response.end(bytes);
  } catch {
    missing.add('public'+pathname);
    response.writeHead(404,{'Content-Type':'text/plain'});response.end('Project asset absent');
  }
});
let browser,page;
try {
  await new Promise((accept,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',accept);});
  const address = server.address();
  assert.ok(address && typeof address==='object');
  const url = `http://127.0.0.1:${address.port}/`;
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {}),
    args:['--no-sandbox'],
  });
  report.browser = browser.version();
  const snapshot = ()=>page.evaluate(()=>window.__rescueTransportQA.snapshot());
  const panel = ()=>page.locator('[data-rescue-transport-r1eg]');
  const ready = ()=>page.waitForFunction(()=>!!window.__rescueTransportQA &&
    !!document.querySelector('[data-rescue-sortie-r1eb]'));
  const attach = async(context,surface)=>{
    page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror',error=>report.pageErrors.push({surface,message:error.message}));
    page.on('console',message=>{if(message.type()==='error') report.consoleErrors.push({surface,message:message.text()});});
    page.on('requestfailed',request=>report.requestErrors.push({surface,url:request.url(),failure:request.failure()}));
    page.on('response',response=>{if(response.status()>=400) report.httpErrors.push({surface,url:response.url(),status:response.status()});});
    await page.goto(url);await page.bringToFront();await ready();
  };
  const capture = async(name,area=panel())=>{
    await area.screenshot({path:resolve(output,name)});report.screenshots.push(name);
  };
  const lastOrder = snap=>snap.save.spaceRoutesV159.rescueSortieLogR1EB
    .find(record=>record.tripId===snap.save.spaceRoutesV159.trip.tripId).orders.at(-1);
  let originalSource;
  let mobileMode = false;
  const activate = locator=>mobileMode ? locator.tap() : locator.click();
  const accept = async(kind,operation)=>{
    const before = await snapshot();
    await operation();
    await page.waitForFunction(orders=>window.__rescueTransportQA.snapshot().readout.ordersUsed===orders+1,
      before.readout.ordersUsed);
    const after = await snapshot();
    assert.equal(lastOrder(after).kind,kind);
    assert.deepEqual(rescueTransportSourceSnapshotR1EG(after.save),originalSource);
    if (after.readout.transport) {
      assert.equal(after.save.profile.clanMarks,0);
      if (after.readout.transport.phase!=='closed') {
        assert.equal(after.crewAvailable,false);
        assert.equal(after.presence.crewIds.length,3);
      }
      if (after.readout.fuelRemaining>before.readout.fuelRemaining && !mobileMode) {
        assert.equal(before.readout.phase,'clan-hangar');
        report.fuelRefills.push(after.readout.fuelRemaining-before.readout.fuelRemaining);
      }
    }
    if (kind==='transport-step' && !mobileMode) report.desktopManeuvers++;
    return after;
  };
  const runTo = async(phase,reloadMidway=false)=>{
    for (let count=0;(await snapshot()).readout.transport.phase!==phase;count++) {
      assert.ok(count<160,`The visible transport protocol must reach ${phase}`);
      const after = await accept('transport-step',()=>activate(panel().locator('[data-rescue-transport-step]')));
      if (reloadMidway && count===2) {
        await page.reload();await ready();
        const loaded = await snapshot();
        assert.deepEqual(loaded.save,after.save);
        assert.deepEqual(loaded.readout,after.readout);
      }
    }
  };
  const boardAndPay = async()=>{
    const board = page.locator('[data-rescue-intervention-r1ef]')
      .getByRole('button',{name:'Embarquer ensemble — passage réversible',exact:true});
    await accept('intervention-board',()=>activate(board));
    const boarded = await snapshot();
    assert.equal(boarded.readout.intervention.player.kind,'cutter');
    assert.deepEqual(boarded.manifest,[boarded.readout.intervention.playerId]);
    assert.equal(boarded.save.profile.clanMarks,180);
    await accept('transport-confirm',()=>activate(panel().locator('[data-rescue-transport-confirm]')));
  };
  const visitRoom = async(destination)=>{
    for (let count=0;(await snapshot()).readout.transport.roomId!==destination;count++) {
      assert.ok(count<8);
      const before = await snapshot();
      const from = before.readout.transport.roomId;
      const next = clan.clanShipInteriorRoomRoute(from,destination)[1];
      assert.ok(next);
      const after = await accept('transport-room',()=>activate(panel().locator(`[data-rescue-clan-room-target="${next}"]`)));
      assert.equal(after.readout.transport.roomId,next);
      const dispatch = after.dispatched.at(-1);
      assert.equal(dispatch.clanActor.roomId,from);
      assert.ok(clan.canClanShipInteriorTransition(from,next,dispatch.clanActor),
        'the rendered native hunter must physically reach the door before its room write');
      await page.waitForFunction(room=>document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-room')===room,next);
      report.nativeDoorCrossings++;
    }
  };
  const station = async(room)=>{
    await visitRoom(room);
    await activate(panel().locator(`[data-rescue-clan-room-target="${room}"]`));
    await page.waitForFunction(room=>document.querySelector(`[data-interior-service="${room}"]`)
      ?.getAttribute('data-interior-ready')==='true',room);
    await panel().locator('[data-interior-world]').focus();
    if (mobileMode) await panel().locator('[data-interior-interact]').tap();
    else await page.keyboard.press('e');
    await panel().locator(`[data-rescue-clan-consultation="${room}"]`).waitFor();
  };
  const checkImages = async()=>{
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-rescue-passenger-clan] img')).every(img=>img.complete));
    return page.locator('[data-rescue-passenger-clan] img').evaluateAll(elements=>
      elements.map(img=>({src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight})));
  };
  const nativeTargets = async(surface)=>{
    const measured = await panel().locator('[data-interior-world]').evaluate(world=>{
      const scale=world.getBoundingClientRect().width/1440;
      return {scale,roomId:world.closest('[data-clan-interior]')?.getAttribute('data-interior-room'),
        buttons:Array.from(world.querySelectorAll('button')).map(button=>{
        const bounds=button.getBoundingClientRect();
        const label=button.querySelector('span:last-child')?.getBoundingClientRect();
        return {door:button.getAttribute('data-interior-door-target'),
          service:button.getAttribute('data-interior-service'),
          anchorX:Number.parseFloat(button.parentElement.style.left),
          anchorY:Number.parseFloat(button.parentElement.style.top),
          width:bounds.width,height:bounds.height,labelWidth:label?.width ?? null};
      })};
    });
    const doors=measured.buttons.filter(button=>button.door);
    const room=clan.CLAN_SHIP_INTERIOR_ROOMS[measured.roomId];
    assert.ok(room,'Native targets must belong to the currently rendered clan room');
    assert.equal(new Set(doors.map(door=>door.door)).size,doors.length,'One native door per destination');
    assert.deepEqual(doors.map(door=>door.door).sort(),room.doors.map(door=>door.targetRoomId).sort(),
      'The scene must retain every authored door, including the added aviary and scout-bay passages');
    for (const door of doors) {
      const authored=room.doors.find(candidate=>candidate.targetRoomId===door.door);
      assert.equal(door.anchorX,authored.x,'Native door must retain its authored horizontal anchor');
      assert.equal(door.anchorY,authored.y,'Native door must retain its authored threshold');
      assert.ok(Math.abs(door.width-196*measured.scale)<1,
        'the rescue panel must preserve the native door width inside its zero-width anchor');
      assert.ok(door.labelWidth>60*measured.scale,
        'the native room label must retain text width instead of a column of individual letters');
    }
    report.nativeTargets ??= [];
    report.nativeTargets.push({surface,...measured});
  };

  const desktop = await browser.newContext({viewport:{width:1180,height:1000},reducedMotion:'reduce'});
  await attach(desktop,'desktop');
  const initial = await snapshot();
  originalSource = rescueTransportSourceSnapshotR1EG(initial.save);
  assert.equal(initial.readout.intervention.player.kind,'source');
  const boarding = page.locator('[data-rescue-intervention-r1ef]')
    .getByRole('button',{name:'Embarquer ensemble — passage réversible',exact:true});
  await accept('intervention-board',()=>boarding.click());
  const beforePayment = await snapshot();
  await page.evaluate(()=>window.__rescueTransportQA.storageFault('throw'));
  await panel().locator('[data-rescue-transport-confirm]').click();
  const refused = await snapshot();
  assert.deepEqual(refused.save,beforePayment.save);
  assert.deepEqual(refused.readout,beforePayment.readout);
  assert.equal(refused.persisted,beforePayment.persisted);
  assert.match(await page.locator('[data-rescue-sortie-r1eb]').innerText(),/Transport non confirmé/);
  await page.evaluate(()=>window.__rescueTransportQA.storageFault('none'));
  await accept('transport-confirm',()=>panel().locator('[data-rescue-transport-confirm]').click());
  await capture('01-passage-confirmed.png');
  report.checks.push('Actual boarding precedes explicit preparation. The production writer refuses an injected quota failure without changing the displayed campaign or durable bytes. A successful retry pays exactly 180 additional marks and leaves a zero balance.');

  await runTo('clan-docked',true);
  const docked = await snapshot();
  assert.equal(docked.readout.intervention.player.kind,'cutter');
  assert.equal(await panel().locator('[data-rescue-passenger-clan]').count(),0);
  await page.evaluate(()=>window.__rescueTransportQA.storageFault('drop'));
  await panel().locator('[data-rescue-disembark-clan]').click();
  const lostReception = await snapshot();
  assert.deepEqual(lostReception.save,docked.save);
  assert.equal(lostReception.persisted,docked.persisted);
  await page.evaluate(()=>window.__rescueTransportQA.storageFault('none'));
  await accept('transport-disembark-clan',()=>panel().locator('[data-rescue-disembark-clan]').click());
  assert.equal((await snapshot()).readout.intervention.player.kind,'clan');
  assert.deepEqual((await snapshot()).manifest,[]);
  await panel().locator('[data-interior-rescue-cutter]').waitFor();
  assert.equal(await panel().locator('[data-interior-personal-ship]').count(),0);
  assert.doesNotMatch(await panel().innerText(),/Vaisseau personnel · amarré|vaisseau personnel à quai/);
  report.desktopImages = await checkImages();
  await nativeTargets('desktop');
  await capture('02-clan-hangar.png');
  report.checks.push('The cutter completes its physical return before disembarkation. A silently dropped reception write is detected by writeSaveWithStatus. The confirmed reception shows the clan cutter while the personal hull, route, SOS, inventory and clan docking remain unchanged.');

  await station('soins');
  const beforeConsultation = await snapshot();
  assert.match(await panel().locator('[data-rescue-clan-consultation="soins"]').innerText(),/Aucun acte de soin/);
  await capture('03-medical-consultation.png');
  await panel().getByRole('button',{name:'Retour à la salle',exact:true}).click();
  assert.deepEqual((await snapshot()).save,beforeConsultation.save,'a dossier consultation grants no medical treatment');
  await visitRoom('archives');
  const atArchives = await snapshot();
  await page.reload();await ready();
  const restored = await snapshot();
  assert.deepEqual(restored.save,atArchives.save);
  assert.equal(restored.readout.transport.roomId,'archives');
  assert.equal(restored.readout.intervention.player.kind,'clan');
  assert.equal(await panel().locator('[data-interior-personal-ship]').count(),0);
  for (const id of ['star-watch','black-suture','threshold-guard'])
    assert.equal(await panel().locator(`[data-clan-crew="${id}"]`).count(),0);
  report.checks.push('The native clan controller walks to actual door thresholds and then commits adjacent room transitions. The medical dossier remains read-only. Reload restores the saved archives room with no personal berth and no duplicated reserved officers; within-room feet use the existing safe scene entry.');

  await station('hangar');
  await accept('transport-reboard',()=>panel().locator('[data-rescue-reboard]').click());
  await runTo('source-docked',true);
  assert.equal((await snapshot()).readout.intervention.player.kind,'cutter');
  assert.equal((await snapshot()).readout.docking.phase,'open');
  await capture('04-source-sas-rejoined.png');
  await accept('transport-disembark-source',()=>panel().locator('[data-rescue-disembark-source]').click());
  await runTo('closed',true);
  const closed = await snapshot();
  assert.equal(closed.readout.phase,'closed-transport');
  assert.equal(closed.readout.intervention.player.kind,'source');
  assert.equal(closed.readout.intervention.rescuer.kind,'cutter');
  assert.equal(closed.crewAvailable,true);
  assert.equal(closed.presence,null);
  assert.equal(closed.save.profile.clanMarks,0);
  assert.equal(closed.readout.fuelRemaining,0);
  assert.deepEqual(report.fuelRefills,[2*closed.readout.legsRequired+2]);
  assert.equal(closed.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent,0);
  assert.deepEqual(rescueTransportSourceSnapshotR1EG(closed.save),originalSource);
  await page.reload();await ready();
  assert.deepEqual((await snapshot()).readout,closed.readout);
  await capture('05-rotation-complete.png');
  report.checks.push('After walking to the hangar service point, reboarding needs no new payment. Exactly one prepaid fuel load supports the return to the same source airlock and the final empty return. Reload works during both flights and after closure; only final closure releases the three officers. The personal hull remains at zero integrity.');
  await desktop.close();

  mobileMode = true;
  const mobile = await browser.newContext({viewport:{width:320,height:900},isMobile:true,
    hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  await attach(mobile,'mobile');
  assert.deepEqual(rescueTransportSourceSnapshotR1EG((await snapshot()).save),originalSource);
  await boardAndPay();
  await runTo('clan-docked');
  await accept('transport-disembark-clan',()=>panel().locator('[data-rescue-disembark-clan]').tap());
  const actorBefore = await panel().locator('[data-clan-interior]').evaluate(element=>({
    x:Number(element.getAttribute('data-interior-actor-x')),y:Number(element.getAttribute('data-interior-actor-y'))}));
  await panel().locator('[data-interior-viewport]').scrollIntoViewIfNeeded();
  const visiblePoint = await panel().locator('[data-interior-world]').evaluate((world,actor)=>{
    const bounds = world.getBoundingClientRect(),scale=bounds.width/1440;
    return {x:bounds.left+(actor.x+80)*scale,y:bounds.top+actor.y*scale};
  },actorBefore);
  assert.ok(Number.isFinite(visiblePoint.x) && Number.isFinite(visiblePoint.y));
  await page.touchscreen.tap(visiblePoint.x,visiblePoint.y);
  await page.waitForFunction(x=>Number(document.querySelector('[data-clan-interior]')?.getAttribute('data-interior-actor-x'))>x+40,actorBefore.x);
  await visitRoom('soins');
  // The scene scales with its camera. Exercise the unscaled equivalent for
  // approaching a service and the separate, unscaled interaction confirmation.
  const approach = panel().locator('[data-interior-approach-service]');
  await approach.tap();
  await page.waitForFunction(()=>document.querySelector('[data-interior-service="soins"]')
    ?.getAttribute('data-interior-ready')==='true');
  const beforeMobileDossier=await snapshot();
  await panel().locator('[data-interior-interact]').tap();
  const mobileDossier=panel().locator('[data-rescue-clan-consultation="soins"]');
  await mobileDossier.waitFor();
  assert.match(await mobileDossier.innerText(),/Aucun acte de soin/);
  assert.deepEqual((await snapshot()).save,beforeMobileDossier.save);
  await panel().getByRole('button',{name:'Retour à la salle',exact:true}).tap();
  assert.ok((await snapshot()).pointerTypes.includes('touch'));
  const dimensions = await page.evaluate(()=>({viewport:innerWidth,
    document:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
  assert.ok(dimensions.document<=dimensions.viewport+1,JSON.stringify(dimensions));
  const controls = await panel().locator('button').evaluateAll(elements=>elements
    .filter(element=>!element.closest('[data-interior-world]') &&
      element.getClientRects().length && getComputedStyle(element).visibility!=='hidden')
    .map(element=>({label:element.getAttribute('aria-label') ?? element.textContent.trim(),
      width:element.getBoundingClientRect().width,height:element.getBoundingClientRect().height})));
  assert.ok(controls.length && controls.every(control=>control.width>=44 && control.height>=44),JSON.stringify(controls));
  await nativeTargets('mobile');
  report.mobileImages = await checkImages();
  await capture('06-mobile-320px.png');
  report.mobile={...dimensions,unscaledControls:controls,
    minimumUnscaledControlHeight:Math.min(...controls.map(control=>control.height)),emulatedTouch:true};
  report.checks.push(`320px emulated touch: actual boarding, preparation, reception, native floor tap, an adjacent-room journey and a medical dossier consultation work. The document is ${dimensions.document}px wide. Navigation and service controls outside the scaled scene are at least 44px in both dimensions, including the actual approach/interact alternatives used here. Native in-scene targets retain their smaller camera-scaled dimensions, recorded separately; this is not a claim that every scene target is 44px or a physical-device test.`);
  report.missingAssets=[...missing].sort();
  report.assets=[...served.values()].sort((a,b)=>a.path.localeCompare(b.path));
  report.finalSourceHashesMatch=JSON.stringify(report.sourceSha256)===JSON.stringify(await hashes());
  assert.equal(report.finalSourceHashesMatch,true,'a source changed during this browser run');
  assert.deepEqual(report.pageErrors,[]);
  assert.deepEqual(report.consoleErrors,[]);
  assert.deepEqual(report.requestErrors,[]);
  assert.deepEqual(report.httpErrors,[]);
  assert.deepEqual(report.missingAssets,[],'real project assets must be present; no placeholders are substituted');
  assert.ok([...report.desktopImages,...report.mobileImages].every(img=>img.width>0 && img.height>0));
  report.passed=true;
} catch (error) {
  report.error=error.stack;
  if (page) {
    report.lastSnapshot=await page.evaluate(()=>window.__rescueTransportQA?.snapshot()).catch(()=>null);
    await page.screenshot({path:resolve(output,'failure.png'),fullPage:true}).catch(()=>{});
  }
  throw error;
} finally {
  report.finishedAt=new Date().toISOString();
  report.durationMs=Date.now()-startedAt.getTime();
  report.missingAssets=[...missing].sort();
  report.assets=[...served.values()].sort((a,b)=>a.path.localeCompare(b.path));
  await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log('SPACE_RESCUE_TRANSPORT_R1EG_BROWSER '+JSON.stringify({passed:report.passed,
    checks:report.checks.length,missingAssets:report.missingAssets,pageErrors:report.pageErrors,
    error:report.error,output}));
  await browser?.close();
  await new Promise(accept=>server.close(accept));
}
