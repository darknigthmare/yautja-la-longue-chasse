/** Actual rescue panel, interior controls, production reducers and SaveGame
 * import/export in an isolated browser harness. This does not certify the full
 * GameClient, a physical touch device, gamepad, screen reader or final art.
 * Run after other memory-heavy gates have finished:
 * CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-space-rescue-intervention-browser-r1ef.mjs
 * QA_RESCUE_INTERVENTION_OUTPUT selects the report and screenshot directory. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {homeworldSceneSsrV78} from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {createSpaceRescueCampaignFixtureR1E} from '../tests/helpers/space-rescue-intervention-fixture-r1ef.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.env.QA_RESCUE_INTERVENTION_OUTPUT ??
  resolve(root, '../qa-intervention-browser'));
await mkdir(output, {recursive:true});
const qa = homeworldSceneSsrV78(root);
const geometry = qa.load('app/game/systems/shipInterior25d.ts');
const fixture = createSpaceRescueCampaignFixtureR1E(qa);
const seed = fixture.campaign;
const tracked = [
  'scripts/qa-space-rescue-intervention-browser-r1ef.mjs',
  'tests/browser/space-rescue-intervention-r1ef/fixture.tsx',
  'tests/helpers/space-rescue-intervention-fixture-r1ef.mjs',
  'app/game/SpaceRescueSortiePanelR1EB.tsx', 'app/game/SpaceRescueSortiePanelR1EB.module.css',
  'app/game/SpaceRescueInterventionPanelR1EF.tsx', 'app/game/SpaceRescueInterventionPanelR1EF.module.css',
  'app/game/SpaceRescueDockingPanelR1ED.tsx', 'app/game/SpaceRescueSafeReturnPanelR1E.tsx',
  'app/game/systems/spaceRescueInterventionR1EF.ts', 'app/game/systems/spaceRescuePresenceR1EF.ts',
  'app/game/systems/spaceRescueSortieR1EB.ts', 'app/game/systems/spaceRescueSafeReturnR1E.ts',
  'app/game/systems/spaceRescueCrewProofR1E.ts', 'app/game/systems/spaceTravelBoardingV1.ts',
  'app/game/systems/companionResidence.ts', 'app/game/systems/shipInterior25d.ts',
  'app/game/systems/spaceRoutesV159.ts', 'app/game/save.ts',
];
const report = {
  scope:'Isolated production SpaceRescueSortiePanelR1EB and intervention controls, production reducers and real SaveGame import/export. Write refusal is injected at the harness boundary. No full GameClient, final art or physical-device claim.',
  node:process.version, browser:null,
  commit:execFileSync('git', ['rev-parse', 'HEAD'], {cwd:root, encoding:'utf8'}).trim(),
  worktree:execFileSync('git', ['status', '--porcelain'], {cwd:root, encoding:'utf8'}).trim(),
  sourceSha256:Object.fromEntries(await Promise.all(tracked.map(async path => [path,
    createHash('sha256').update(await readFile(resolve(root, path))).digest('hex')]))),
  checks:[], errors:[], screenshots:[], movementOrders:0, doorCrossings:0,
  visualReview:'Screenshots are retained for a separate visual inspection; this script does not certify art.',
  passed:false,
};
const bundle = await build({absWorkingDir:root,
  entryPoints:{fixture:'tests/browser/space-rescue-intervention-r1ef/fixture.tsx'},
  bundle:true, write:false, outdir:'out', jsx:'automatic', platform:'browser', format:'iife',
  external:['/game/*','/audio/*'], logLevel:'silent'});
const js = bundle.outputFiles.find(file => file.path.endsWith('.js'));
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'));
assert.ok(js);
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SYS-02 intervention browser QA</title><link rel="stylesheet" href="/fixture.css"><style>*{box-sizing:border-box}body{margin:0;padding:8px;background:#081411;color:#e8f2eb;font:16px system-ui}main{max-width:980px;margin:auto}button,select{font:inherit}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const files = {'/':['text/html; charset=utf-8', html], '/fixture.js':['text/javascript', js.contents],
  '/fixture.css':['text/css', css?.contents ?? ''], '/fixture.json':['application/json', JSON.stringify(seed)]};
const server = createServer((request, response) => {
  const file = files[request.url];
  response.writeHead(file ? 200 : 404, {'Content-Type':file?.[0] ?? 'text/plain'});
  response.end(file?.[1] ?? 'Not found');
});
let browser, page;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const sourceState = save => ({profile:save.profile, trip:save.spaceRoutesV159.trip,
  location:save.spaceRoutesV159.location, currentSystemId:save.spaceRoutesV159.currentSystemId,
  hullConditionsR1C:save.spaceRoutesV159.hullConditionsR1C, arrivals:save.spaceRoutesV159.arrivals,
  clanShipDocking:save.clanShipDocking, clanShipOperations:save.clanShipOperations,
  shipAcquisitionV89:save.shipAcquisitionV89});
try {
  await new Promise((accept, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', accept); });
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const url = `http://127.0.0.1:${address.port}/`;
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {}),
    args:['--no-sandbox'],
  });
  report.browser = browser.version();
  const desktop = await browser.newContext({viewport:{width:1180, height:1000}, reducedMotion:'reduce'});
  const attach = async context => {
    page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => report.errors.push(error.message));
    await page.goto(url);
    await ready();
  };
  const ready = () => page.waitForFunction(() => !!window.__rescueInterventionQA &&
    !!document.querySelector('[data-rescue-intervention-r1ef]'));
  const snapshot = () => page.evaluate(() => window.__rescueInterventionQA.snapshot());
  const sortie = () => page.locator('[data-rescue-sortie-r1eb]');
  const intervention = () => page.locator('[data-rescue-intervention-r1ef]');
  const floor = () => intervention().locator('svg[role="group"]');
  const button = name => intervention().getByRole('button', {name, exact:true});
  const capture = async (name, area = intervention()) => {
    await area.screenshot({path:resolve(output, name)});
    report.screenshots.push(name);
  };
  const lastOrder = snap => snap.save.spaceRoutesV159.rescueSortieLogR1EB
    .find(record => record.tripId === snap.save.spaceRoutesV159.trip.tripId).orders.at(-1);
  const acceptAction = async (operation, expected) => {
    const before = await snapshot();
    await operation();
    const after = await snapshot();
    assert.equal(after.readout.ordersUsed, before.readout.ordersUsed + 1, expected);
    const order = lastOrder(after);
    assert.equal(order.kind, expected);
    const one = before.readout.intervention, two = after.readout.intervention;
    if (order.kind === 'intervention-move') {
      assert.equal(one.rescuer.kind, 'source'); assert.equal(two.rescuer.kind, 'source');
      assert.equal(two.rescuer.roomId, one.rescuer.roomId);
      assert.ok(distance(one.rescuer.actor, two.rescuer.actor) <= 160 + 1e-6);
      assert.ok(geometry.isShipInterior25dSegmentWalkable(one.rescuer.roomId, one.rescuer.actor, two.rescuer.actor));
      if (one.escorting) {
        assert.equal(two.player.kind, 'source'); assert.equal(two.player.roomId, two.rescuer.roomId);
        assert.ok(distance(one.player.actor, two.player.actor) <= 160 + 1e-6);
        assert.ok(geometry.isShipInterior25dWalkable(two.player.roomId, two.player.actor));
      } else assert.deepEqual(two.player, one.player, 'the unconsenting player stays where they were');
      report.movementOrders++;
    }
    if (order.kind === 'intervention-door') {
      const door = geometry.SHIP_INTERIOR_25D_ROOMS[one.rescuer.roomId].doors.find(item => item.id === order.doorId);
      assert.ok(geometry.canShipInterior25dTransition(one.rescuer.roomId, door.targetRoomId, one.rescuer.actor));
      assert.equal(two.rescuer.roomId, door.targetRoomId);
      if (one.escorting) {
        assert.ok(geometry.canShipInterior25dTransition(one.player.roomId, door.targetRoomId, one.player.actor));
        assert.equal(two.player.roomId, two.rescuer.roomId);
      } else assert.deepEqual(two.player, one.player);
      report.doorCrossings++;
    }
    return after;
  };
  const clickFloor = async (target, touch = false) => {
    await floor().scrollIntoViewIfNeeded();
    const point = await floor().evaluate((svg, target) => {
      const point = svg.createSVGPoint(); point.x = target.x; point.y = target.y;
      const projected = point.matrixTransform(svg.getScreenCTM());
      return {x:projected.x, y:projected.y};
    }, target);
    if (touch) await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.click(point.x, point.y);
  };
  const walkRooms = async destination => {
    for (let roomCount = 0; roomCount < 8; roomCount++) {
      const state = (await snapshot()).readout.intervention;
      assert.equal(state.rescuer.kind, 'source');
      if (state.rescuer.roomId === destination) return;
      const route = geometry.shipInterior25dRoomRoute(state.rescuer.roomId, destination);
      const door = geometry.SHIP_INTERIOR_25D_ROOMS[state.rescuer.roomId].doors
        .find(item => item.targetRoomId === route[1]);
      assert.ok(door);
      const label = `${door.kind === 'lift' ? 'Ascenseur' : 'Porte'} · ${door.label}`;
      const row = intervention().getByText(label, {exact:true}).locator('..');
      const cross = row.getByRole('button', {name:'Franchir avec le groupe', exact:true});
      let approaches = 0;
      while (!await cross.isEnabled()) {
        assert.ok(++approaches <= 20, `Door approach must converge: ${door.id}`);
        await acceptAction(() => row.getByRole('button', {name:'Approcher', exact:true}).click(), 'intervention-move');
      }
      await acceptAction(() => cross.click(), 'intervention-door');
    }
    assert.fail(`Room route did not reach ${destination}`);
  };

  await attach(desktop);
  const initial = await snapshot(), originalSource = sourceState(initial.save);
  assert.equal(initial.readout.docking.phase, 'open');
  assert.equal(initial.crewAvailable, false, 'the existing paid sortie occupies its actual officers');
  assert.equal(initial.presence.crewIds.length, 3);
  await acceptAction(() => button('Faire entrer Suture Noire par le sas').click(), 'intervention-start');
  assert.equal((await snapshot()).readout.intervention.rescuer.roomId, 'launch-airlock');
  assert.equal((await snapshot()).readout.intervention.player.roomId, 'galaxy-map');
  const consent = () => button("Accepter l'accompagnement de Suture Noire");
  assert.equal(await consent().isDisabled(), true);
  assert.equal(await button('Embarquer ensemble — passage réversible').isDisabled(), true);
  await capture('01-source-airlock.png');

  const refused = await snapshot();
  await page.evaluate(() => window.__rescueInterventionQA.refuseWrites(true));
  await clickFloor({x:720, y:710});
  const afterRefusal = await snapshot();
  assert.deepEqual(afterRefusal.readout, refused.readout);
  assert.deepEqual(afterRefusal.save, refused.save);
  assert.equal(afterRefusal.persisted, refused.persisted);
  assert.match(await sortie().innerText(), /Intervention non confirmée dans la sauvegarde/);
  await page.evaluate(() => window.__rescueInterventionQA.refuseWrites(false));
  await acceptAction(() => clickFloor({x:720, y:710}), 'intervention-move');
  const beforeKey = await snapshot();
  await floor().focus();
  await acceptAction(async () => {
    await page.keyboard.down('ArrowLeft'); await page.keyboard.down('ArrowLeft'); await page.keyboard.up('ArrowLeft');
  }, 'intervention-move');
  assert.equal((await snapshot()).dispatched.length, beforeKey.dispatched.length + 1, 'held key emits one bounded order');
  report.checks.push('Open paid sortie replays through historical radio proof while its three officers are unavailable. Interior start, real floor pointer and focused keyboard repeat suppression work. Injected storage refusal changes neither actor nor persisted campaign.');

  await walkRooms('galaxy-map');
  let approachPlayer = 0;
  while (!await consent().isEnabled()) {
    assert.ok(++approachPlayer <= 20, 'the medic must reach the actual player');
    await acceptAction(() => button('Approcher le chasseur').click(), 'intervention-move');
  }
  const beforeConsent = await snapshot();
  assert.ok(distance(beforeConsent.readout.intervention.rescuer.actor,
    beforeConsent.readout.intervention.player.actor) <= 64 + 1e-6);
  const consented = await acceptAction(() => consent().click(), 'intervention-assist');
  assert.equal(consented.readout.intervention.escorting, true);
  assert.deepEqual(consented.readout.intervention.player, beforeConsent.readout.intervention.player);
  assert.deepEqual(consented.manifest, []);
  await capture('02-consented-escort.png');
  await walkRooms('launch-airlock');
  let approachCutter = 0;
  while (!await button('Embarquer ensemble — passage réversible').isEnabled()) {
    assert.ok(++approachCutter <= 20, 'both actors must reach the physical cutter threshold');
    await acceptAction(() => button('Rejoindre le seuil du cotre').click(), 'intervention-move');
  }
  assert.equal(await button('Faire regagner le cotre à Suture Noire').isDisabled(), true);
  const boarded = await acceptAction(() => button('Embarquer ensemble — passage réversible').click(), 'intervention-board');
  assert.equal(boarded.readout.intervention.player.kind, 'cutter');
  assert.equal(boarded.readout.intervention.rescuer.kind, 'cutter');
  assert.deepEqual(boarded.manifest, [boarded.readout.intervention.playerId]);
  assert.equal(boarded.presence.playerInCutter, true);
  assert.deepEqual(sourceState(boarded.save), originalSource);
  await page.reload(); await ready();
  const reloaded = await snapshot();
  assert.deepEqual(reloaded.readout, boarded.readout);
  assert.deepEqual(reloaded.save, boarded.save);
  assert.deepEqual(reloaded.manifest, boarded.manifest);
  await capture('03-player-boarded.png');
  report.checks.push(`Solo approach and consenting escort used ${report.movementOrders} bounded, collision-checked movement orders and ${report.doorCrossings} physically gated door crossings. Only the actual campaign player boarded; manifest 0→1 and exact campaign state survived browser reload.`);

  let safeSteps = 0;
  while ((await snapshot()).readout.phase !== 'closed-no-extraction') {
    const before = await snapshot();
    const after = await acceptAction(() => sortie().locator('[data-rescue-safe-return-r1e] button').click(), 'safe-return-step');
    assert.ok(++safeSteps <= 160, 'interior withdrawal and navigation reserves remain bounded');
    assert.equal(after.readout.intervention.player.kind, 'source', 'withdrawal returns the hunter to the source hull first');
    assert.deepEqual(after.manifest, []);
    assert.deepEqual(sourceState(after.save), originalSource);
    if (before.readout.docking.phase === 'open' && after.readout.docking.phase !== 'open') {
      assert.equal(before.readout.intervention.player.kind, 'source');
      assert.equal(before.readout.intervention.rescuer.kind, 'cutter');
    }
    if (safeSteps === 1) {
      assert.equal(after.readout.intervention.rescuer.kind, 'source');
      assert.equal(await intervention().locator('button:not(:disabled)').count(), 0);
    }
    if (safeSteps === 3) {
      await page.reload(); await ready();
      assert.deepEqual((await snapshot()).readout, after.readout);
    }
  }
  const closed = await snapshot();
  assert.equal(closed.readout.intervention.rescuer.kind, 'cutter');
  assert.equal(closed.readout.intervention.player.kind, 'source');
  assert.equal(closed.crewAvailable, true);
  assert.equal(closed.presence, null);
  assert.equal(closed.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent, 0);
  assert.equal(closed.save.spaceRoutesV159.arrivals.length, 0);
  await capture('04-return-complete.png', sortie());
  report.checks.push(`${safeSteps} explicit safe-return clicks returned the hunter to their own hull, walked the medic aboard, closed the airlock and returned the same cutter. Reload mid-return stayed exact; no hull repair, player arrival, route change or extra charge occurred; crew became available only after closure.`);
  await desktop.close();

  const mobile = await browser.newContext({viewport:{width:320, height:900}, isMobile:true,
    hasTouch:true, deviceScaleFactor:1, reducedMotion:'reduce'});
  await attach(mobile);
  await acceptAction(() => button('Faire entrer Suture Noire par le sas').tap(), 'intervention-start');
  await acceptAction(() => clickFloor({x:720, y:710}, true), 'intervention-move');
  await acceptAction(() => button('← Gauche').tap(), 'intervention-move');
  const mobileState = await snapshot();
  assert.ok(mobileState.pointerTypes.includes('touch'));
  assert.deepEqual(sourceState(mobileState.save), originalSource);
  const dimensions = await page.evaluate(() => ({viewport:innerWidth,
    document:document.documentElement.scrollWidth, body:document.body.scrollWidth}));
  assert.ok(dimensions.document <= dimensions.viewport + 1, JSON.stringify(dimensions));
  const heights = await intervention().locator('button').evaluateAll(elements =>
    elements.map(element => element.getBoundingClientRect().height));
  assert.ok(heights.length && heights.every(height => height >= 44), JSON.stringify(heights));
  await capture('05-mobile-320px.png');
  report.checks.push(`320px emulated touch viewport: real touch pointer on the floor and tactile direction button each persist one bounded move; page width ${dimensions.document}px; all interior controls ≥${Math.min(...heights).toFixed(1)}px high. This is not a physical-device test.`);
  assert.deepEqual(report.errors, []);
  report.passed = true;
} catch (error) {
  report.error = error.stack;
  if (page) await page.screenshot({path:resolve(output, 'failure.png'), fullPage:true}).catch(() => {});
  throw error;
} finally {
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('SPACE_RESCUE_INTERVENTION_R1EF_BROWSER ' + JSON.stringify(report));
  await browser?.close();
  await new Promise(accept => server.close(accept));
}
