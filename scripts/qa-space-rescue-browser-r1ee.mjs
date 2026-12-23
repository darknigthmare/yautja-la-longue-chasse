/** Real production ShipInterior25D -> rescue walking scene -> ClanShipHub,
 * with campaign reducers and import/export in an isolated owner. This is not a
 * full GameClient/deployment or artistic-fidelity certification.
 * CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/qa-space-rescue-browser-r1ee.mjs
 * QA_RESCUE_PLAYER_OUTPUT may point outside the checkout. */
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { createRescuePlayerJourneyR1EE, createRescueInterventionHandoffR1EF } from '../tests/helpers/space-rescue-player-campaign-r1ee.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.env.QA_RESCUE_PLAYER_OUTPUT ?? resolve(root, 'outputs/qa-space-rescue-player-browser-r1ee'));
await mkdir(output, { recursive: true });
const qa = homeworldSceneSsrV78(root);
const journey = createRescuePlayerJourneyR1EE(qa);
const handoff = createRescueInterventionHandoffR1EF(qa, journey);
const geometry = qa.load('app/game/systems/spaceRescueWalkR1EE.ts');
const shipGeometry = qa.load('app/game/systems/shipInterior25d.ts');
const fixtures = { open: journey.open, transfer0: journey.transfer[0], transfer3: journey.transfer[3],
  aboard: journey.transfer[6], atClan: journey.atClan, reception1: journey.reception1, received: journey.received,
  handoff: handoff.save };
let budget = journey.transfer[1];
while (journey.read(budget).readout.ordersUsed < 96) {
  const checkpoint = journey.read(budget).player.checkpoint;
  const next = checkpoint === 1 ? 2 : 1;
  budget = journey.propose(budget, journey.order('player-transfer-step', {
    direction: next > checkpoint ? 1 : -1, observation: journey.observe('transfer', next),
  }));
}
fixtures.budget = budget;
const tracked = [
  'app/game/ShipInterior25D.tsx', 'app/game/ShipInterior25D.module.css', 'app/game/systems/shipInterior25d.ts',
  'app/game/SpaceRescueTransferSceneR1EE.tsx', 'app/game/SpaceRescueTransferSceneR1EE.module.css',
  'app/game/SpaceRescueSafeReturnPanelR1E.tsx', 'app/game/SpaceRescueSortiePanelR1EB.module.css',
  'app/game/systems/spaceRescueWalkR1EE.ts', 'app/game/systems/spaceRescueTransferR1EE.ts',
  'app/game/systems/spaceRescuePresenceR1EE.ts', 'app/game/systems/spaceRescueContinuityR1E.ts',
  'app/game/systems/spaceRescueSortieR1EB.ts', 'app/game/systems/spaceRescueSafeReturnR1E.ts',
  'app/game/systems/spaceRescueInterventionR1EF.ts', 'app/game/systems/spaceRescueCrewProofR1E.ts',
  'app/game/systems/spaceRescuePilotR1EC.ts', 'app/game/systems/spaceRescueDockingR1ED.ts',
  'app/game/systems/spaceRoutesV159.ts', 'app/game/save.ts', 'app/game/systems/clanShipDocking.ts',
  'app/game/ClanShipHub.tsx', 'app/game/ClanShipHub.module.css',
  'app/game/ClanShipInterior.tsx', 'app/game/ClanShipInterior.module.css', 'app/game/systems/clanShipInterior.ts',
  'app/game/HunterRigPreview.tsx', 'app/game/hunterRig.ts', 'app/game/systems/controlBindings.ts',
  'tests/helpers/space-rescue-player-campaign-r1ee.mjs', 'tests/helpers/space-rescue-campaign-r1e.mjs',
  'tests/browser/space-rescue-r1ee/fixture.tsx', 'scripts/qa-space-rescue-browser-r1ee.mjs',
];
const hashes = async () => Object.fromEntries(await Promise.all(tracked.map(async path => [path,
  createHash('sha256').update(await readFile(resolve(root, path))).digest('hex')])));
const report = {
  scope: 'Isolated production ShipInterior25D, SpaceRescueTransferSceneR1EE and ClanShipHub with real campaign reducers, successor guards and import/export. Storage-failure injection is in the harness, not a full GameClient run. Checkpoint coordinates, not every rendered position, survive reload.',
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  node: process.version, browser: null, sourceSha256: await hashes(), checks: [], captures: [],
  errors: [], missingAssets: [], servedAssets: [], passed: false,
};
const bundle = await build({ absWorkingDir: root, entryPoints: { fixture: 'tests/browser/space-rescue-r1ee/fixture.tsx' },
  bundle: true, write: false, outdir: 'out', jsx: 'automatic', platform: 'browser', format: 'iife',
  external: ['/game/*', '/audio/*'], logLevel: 'silent' });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js'));
const css = bundle.outputFiles.find(file => file.path.endsWith('.css'));
assert.ok(js);
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rescue player physical journey QA</title><link rel="stylesheet" href="/fixture.css"><style>*{box-sizing:border-box}body{margin:0;padding:8px;background:#081411;color:#e8f2eb;font:16px system-ui}main{max-width:1180px;margin:auto}.qa-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.qa-heading h1{font-size:1.15rem}button{font:inherit}.qa-heading button{min-height:44px}</style><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const assetCache = new Map();
let assetReads = 0;
const assetQueue = [];
const readGitAsset = pathname => new Promise((accept, reject) => {
  const start = () => {
    assetReads++;
    execFile('git', ['show', `HEAD:public${pathname}`], { cwd: root, maxBuffer: 32 * 1024 * 1024,
      encoding: 'buffer', timeout: 30000 }, (error, stdout) => {
      assetReads--; assetQueue.shift()?.();
      if (error) reject(error); else accept(stdout);
    });
  };
  if (assetReads < 4) start(); else assetQueue.push(start);
});
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const files = { '/': ['text/html; charset=utf-8', html], '/fixture.js': ['text/javascript', js.contents],
    '/fixture.css': ['text/css', css?.contents ?? ''], '/fixtures.json': ['application/json', JSON.stringify(fixtures)] };
  const file = files[pathname];
  if (file) { response.writeHead(200, { 'Content-Type': file[0] }); response.end(file[1]); return; }
  // Sparse local checkouts can read the exact tracked production art from Git;
  // no replacement artwork or mocked image endpoint is used.
  if (/^\/game\/[A-Za-z0-9_./%-]+$/.test(pathname) && !pathname.includes('..')) {
    try {
      if (!assetCache.has(pathname)) assetCache.set(pathname, (async () => {
        let contents;
        try { contents = await readFile(resolve(root, 'public' + pathname)); }
        catch { contents = await readGitAsset(pathname); }
        report.servedAssets.push(pathname); return contents;
      })());
      const contents = await assetCache.get(pathname);
      const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' }[extname(pathname)] ?? 'application/octet-stream';
      response.writeHead(200, { 'Content-Type': mime }); response.end(contents); return;
    } catch { if (!report.missingAssets.includes(pathname)) report.missingAssets.push(pathname); }
  }
  response.writeHead(404, { 'Content-Type': 'text/plain' }); response.end('Not found');
});

let browser, page;
try {
  await new Promise((accept, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', accept); });
  const address = server.address(); assert.ok(address && typeof address === 'object');
  browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  report.browser = browser.version();
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
  page = await context.newPage(); page.setDefaultTimeout(20000);
  page.on('pageerror', error => report.errors.push(error.message));
  await page.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: 'domcontentloaded' });
  const ready = () => page.waitForFunction(() => !!window.__rescuePlayerBrowserQA && !!document.querySelector('[data-qa-screen]'));
  await ready();
  const snapshot = () => page.evaluate(() => window.__rescuePlayerBrowserQA.snapshot());
  const walk = () => page.locator('[data-rescue-transfer-scene-r1ee]');
  const deck = () => page.locator('[data-ship-interior="2.5d"]');
  const observed = () => walk().evaluate(element => ({ x: Number(element.dataset.playerX), y: Number(element.dataset.playerY), checkpoint: Number(element.dataset.rescueWalkCheckpoint) }));
  const singlePlayer = async () => assert.equal(await page.locator('[data-rescue-walk-actor],[data-interior-hunter],[data-ship-actor]').count(), 1, 'exactly one physical hunter is mounted');
  const install = async name => {
    await page.evaluate(name => window.__rescuePlayerBrowserQA.install(name), name); await ready();
    await page.waitForFunction(name => document.querySelector('[data-qa-screen]')?.getAttribute('data-qa-screen') === (name === 'open' || name === 'handoff' ? 'deck' : name === 'received' ? 'clan' : 'transfer'), name);
    await singlePlayer();
  };
  const capture = async (name, area = walk()) => {
    // The sparse-checkout fallback can fetch a newly visited room's real art.
    // Retain a finished scene rather than a screenshot of pending sprite loads.
    await page.waitForLoadState('networkidle', { timeout: 45000 });
    const failedImages = await area.locator('img').evaluateAll(images => images
      .filter(image => image.complete && image.naturalWidth === 0).map(image => image.getAttribute('src')));
    assert.deepEqual(failedImages, [], 'capture contains unavailable production art');
    await area.screenshot({ path: resolve(output, name) }); report.captures.push(name);
  };
  const hold = async (key, milliseconds) => {
    await walk().focus(); await page.keyboard.down(key); await page.waitForTimeout(milliseconds); await page.keyboard.up(key);
  };
  const reach = async checkpoint => {
    const before = await observed();
    const key = checkpoint >= before.checkpoint ? 'ArrowRight' : 'ArrowLeft';
    await walk().focus(); await page.keyboard.down(key);
    await page.waitForFunction(target => Number(document.querySelector('[data-rescue-transfer-scene-r1ee]')?.getAttribute('data-rescue-walk-checkpoint')) === target, checkpoint);
    await page.keyboard.up(key);
  };
  const safeReturn = async () => {
    let commands = 0;
    while ((await snapshot()).presence.phase !== 'at-clan-with-player') {
      const button = walk().locator('[data-rescue-safe-return-r1e] button');
      await button.click(); commands++;
      assert.ok(commands <= 24, 'one explicit return maneuver per click; bounded completion');
      await singlePlayer();
    }
    return commands;
  };

  const original = await snapshot();
  await deck().locator('[data-ship-shortcuts] summary').click();
  await deck().locator('[data-ship-shortcut="launch-airlock"]').click();
  assert.equal((await snapshot()).presence.player, null, 'a distant shortcut never attests physical airlock entry');
  await deck().locator('[data-ship-plan-toggle]').click();
  await deck().locator('[data-ship-guide="launch-airlock"]').click();
  const rooms = [];
  while (await deck().getAttribute('data-ship-room') !== 'launch-airlock') {
    rooms.push(await deck().getAttribute('data-ship-room'));
    assert.ok(rooms.length <= 5, 'existing connected room route stays bounded');
    await page.waitForFunction(() => { const root = document.querySelector('[data-ship-interior="2.5d"]'); return root?.getAttribute('data-ship-nearby') === 'door' && root?.getAttribute('data-ship-navigation') === 'false'; });
    const roomBefore = await deck().getAttribute('data-ship-room');
    await deck().focus(); await page.keyboard.press('KeyE');
    await page.waitForFunction(before => document.querySelector('[data-ship-interior="2.5d"]')?.getAttribute('data-ship-room') !== before, roomBefore);
  }
  await page.waitForFunction(() => { const root = document.querySelector('[data-ship-interior="2.5d"]'); return root?.getAttribute('data-ship-nearby') === 'launch-airlock' && root?.getAttribute('data-ship-navigation') === 'false'; });
  const actualEntry = await deck().evaluate(element => ({ roomId: element.dataset.shipRoom, x: Number(element.dataset.playerX), y: Number(element.dataset.playerY) }));
  assert.equal(shipGeometry.isNearShipInterior25dStation(actualEntry.roomId, actualEntry), true);
  await deck().focus(); await page.keyboard.press('KeyE'); await walk().waitFor(); await singlePlayer();
  const entered = await snapshot();
  assert.equal(entered.presence.player.checkpoint, 0);
  // The page shows the position to two decimals; the command carries the raw value.
  const { observation, ...entry } = entered.dispatched.at(-1);
  assert.deepEqual({ ...entry, observation: { ...observation, x: Number(observation.x.toFixed(2)), y: Number(observation.y.toFixed(2)) } }, { kind: 'rescue-sortie', command: 'player-transfer-enter', observation: actualEntry });
  report.checks.push(`Actual personal-ship path ${rooms.join(' → ')} → launch-airlock, furniture-aware walk and explicit native door input; shortcut cannot enter; measured airlock observation starts the single hunter.`);
  await capture('01-entree-liaison.png');

  await hold('ArrowUp', 1100);
  const collision = await observed();
  assert.ok(collision.y >= 359 && collision.y < 380, 'the personal-console footprint blocks the full actor');
  assert.equal(collision.checkpoint, 0);
  assert.ok(geometry.isRescueWalkableR1EE(geometry.RESCUE_TRANSFER_LAYOUT_R1EE, collision));
  await install('transfer0');
  await walk().focus(); await page.keyboard.down('ArrowRight'); await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(120); await page.keyboard.up('ArrowRight');
  const repeated = await observed();
  assert.ok(repeated.x > 160 && repeated.x < 225, 'held/repeated key starts the continuous clock once');
  await walk().focus(); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(80);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(50);
  const blurred = await observed(); await page.waitForTimeout(150);
  assert.deepEqual(await observed(), blurred, 'blur clears a direction that is still physically held');
  await page.keyboard.up('ArrowRight');
  await page.evaluate(() => window.__rescuePlayerBrowserQA.setSuspended(true));
  await page.waitForFunction(() => document.querySelector('[data-rescue-transfer-scene-r1ee]')?.hasAttribute('inert'));
  const beforePause = await observed();
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(180); await page.keyboard.up('ArrowRight');
  assert.deepEqual(await observed(), beforePause, 'pause rejects held movement');
  await page.evaluate(() => window.__rescuePlayerBrowserQA.setSuspended(false));
  await install('transfer0');
  const beforeChild = await snapshot();
  await walk().locator('[data-rescue-transfer-cancel]').focus(); await page.keyboard.press('Space');
  await deck().waitFor();
  assert.equal((await snapshot()).dispatched.length, beforeChild.dispatched.length + 1);
  assert.equal((await snapshot()).dispatched.at(-1).command, 'player-transfer-cancel');
  assert.equal(await deck().getAttribute('data-ship-room'), 'launch-airlock');
  report.checks.push('Real furniture collision, bounded repeated-key movement, native blur handler clears a held direction, pause suspension, and child-button Space executes only cancellation from the physically reached hull threshold; deck restores at its proved airlock.');

  await install('transfer0');
  const beforeFailure = await snapshot();
  await page.evaluate(() => window.__rescuePlayerBrowserQA.refuseWrites(true));
  await walk().focus(); await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => document.querySelector('[data-rescue-transfer-scene-r1ee]')?.getAttribute('data-rescue-walk-frozen') === 'true');
  await page.keyboard.up('ArrowRight');
  const refused = await snapshot(), rolledBack = await observed();
  assert.equal(refused.persisted, beforeFailure.persisted); assert.deepEqual(refused.save, beforeFailure.save);
  assert.equal(rolledBack.x, 160); assert.equal(rolledBack.y, 500); assert.equal(rolledBack.checkpoint, 0);
  await page.evaluate(() => window.__rescuePlayerBrowserQA.refuseWrites(false));
  await walk().locator('[data-rescue-walk-retry]').click(); await reach(1);
  assert.equal((await snapshot()).presence.player.checkpoint, 1);
  report.checks.push('Injected write failure at an observed threshold leaves campaign bytes unchanged, rolls the physical hunter back to checkpoint0, freezes controls, and a real second crossing after retry persists checkpoint1.');

  await reach(3);
  const checkpoint3 = await snapshot();
  await hold('ArrowRight', 180);
  assert.ok((await observed()).x > 700, 'unconfirmed movement advances between saved thresholds');
  await page.reload(); await ready(); await walk().waitFor();
  assert.equal((await observed()).x, 700); assert.equal((await observed()).y, 500);
  assert.deepEqual((await snapshot()).save, checkpoint3.save);
  await capture('02-passage-reprise.png');
  await reach(6); await singlePlayer();
  assert.equal((await snapshot()).presence.location, 'cutter');
  assert.match(await walk().innerText(), /Tu voyages dans le cotre/);
  const returnCommands = await safeReturn();
  assert.equal((await snapshot()).presence.player.stage, 'reception');
  await capture('03-reception-clan.png');
  await reach(1);
  const reception1 = await snapshot(); await page.reload(); await ready(); await walk().waitFor();
  assert.equal((await observed()).x, 480); assert.equal((await observed()).checkpoint, 1);
  assert.deepEqual((await snapshot()).save, reception1.save);
  await walk().focus(); await page.keyboard.down('ArrowRight');
  await page.locator('[data-clan-ship-arrival="rescue-cutter"]').waitFor(); await page.keyboard.up('ArrowRight');
  await singlePlayer();
  const received = await snapshot();
  assert.equal(received.presence.phase, 'closed-player-rescued');
  assert.equal(received.save.clanShipDocking.arrival.kind, 'rescue-cutter');
  assert.equal(received.save.spaceRoutesV159.hullConditionsR1C[0].integrityPercent, 0);
  assert.deepEqual(received.save.spaceRoutesV159.trip, original.save.spaceRoutesV159.trip);
  assert.equal(received.save.profile.clanMarks, original.save.profile.clanMarks);
  assert.equal(await page.locator('[data-interior-personal-ship]').count(), 0);
  assert.equal(await page.getByRole('button', { name: /Rejoindre mon vaisseau|Désamarrer|Réparer la coque/ }).count(), 0);
  const clan = page.locator('[data-clan-ship-arrival="rescue-cutter"]');
  assert.match(await clan.innerText(), /coque personnelle/);
  const hunterPosition = await page.locator('[data-interior-hunter]').evaluate(element => ({ x: parseFloat(element.style.left), y: parseFloat(element.style.top) }));
  assert.deepEqual(hunterPosition, { x: geometry.RESCUE_CLAN_ENTRY_R1EE.x, y: geometry.RESCUE_CLAN_ENTRY_R1EE.y });
  await capture('04-accueil-clan.png', clan);
  await page.reload(); await ready(); await clan.waitFor(); await singlePlayer();
  assert.equal((await snapshot()).presence.phase, 'closed-player-rescued');
  report.checks.push(`Continuous physical transfer, sparse checkpoint3 reload, single hunter aboard, ${returnCommands} explicit safe-return commands, two physically walked reception thresholds with reload at reception1, atomic received/clan-arrival save. Clan landing uses the real arrival lane; abandoned hull, route and marks unchanged; no personal hull silhouette, return or repair control.`);

  await install('aboard');
  await walk().locator('[data-rescue-safe-return-r1e] button').click();
  assert.equal((await snapshot()).presence.readout.docking.phase, 'equalized');
  await hold('ArrowLeft', 1300);
  const closedDoor = await observed();
  assert.ok(closedDoor.x >= 1078 && closedDoor.x <= 1092, 'closed cutter door blocks the full-footprint actor');
  assert.equal(closedDoor.checkpoint, 6);
  report.checks.push('The physically closed cutter door remains a real collision after the hunter boards; walking back cannot enter an unpressurized passage.');

  await install('handoff');
  const source = (await snapshot()).presence.readout.intervention.player;
  assert.equal(source.kind, 'source');
  const restored = await deck().evaluate(element => ({ roomId: element.dataset.shipRoom,
    x: Number(element.dataset.playerX), y: Number(element.dataset.playerY) }));
  assert.deepEqual(restored, { roomId: source.roomId, x: source.actor.x, y: source.actor.y });
  await deck().focus(); await page.keyboard.press('KeyE');
  assert.equal((await snapshot()).presence.player, null, 'restored intervention source is not an invented airlock service observation');
  await deck().locator('[data-ship-approach-service]').click();
  await page.waitForFunction(() => { const root = document.querySelector('[data-ship-interior="2.5d"]'); return root?.getAttribute('data-ship-nearby') === 'launch-airlock' && root?.getAttribute('data-ship-navigation') === 'false'; });
  await deck().focus(); await page.keyboard.press('KeyE'); await walk().waitFor(); await singlePlayer();
  assert.equal((await snapshot()).presence.player.checkpoint, 0);
  assert.equal((await snapshot()).presence.player.actorId, (await snapshot()).presence.readout.intervention.playerId);
  report.checks.push('F→E handoff: a real escorted/boarded/returned intervention restores its replayed source actor exactly at launch-airlock600/686, preserves identity, and still requires a real walk to the service850/395 before E entry.');

  await install('budget');
  const beforeBudget = await snapshot(); const budgetPosition = await observed();
  assert.equal(beforeBudget.presence.readout.ordersUsed, 96);
  await hold('ArrowLeft', 260);
  assert.equal((await observed()).checkpoint, budgetPosition.checkpoint);
  assert.ok((await observed()).x >= budgetPosition.x, 'at the cap the real passage only advances toward the cutter');
  await reach(6); const budgetReturn = await safeReturn();
  await reach(1);
  await walk().focus(); await page.keyboard.down('ArrowRight');
  await page.locator('[data-clan-ship-arrival="rescue-cutter"]').waitFor(); await page.keyboard.up('ArrowRight');
  const budgetDone = await snapshot();
  assert.equal(budgetDone.presence.phase, 'closed-player-rescued');
  assert.ok(budgetDone.presence.readout.safeReturnSteps <= 32);
  report.checks.push(`Full96 journal recovered by real forward walking, ${budgetReturn} guided craft commands and real reception within the32 reserve; no safe command fabricates a footstep.`);

  await install('transfer3'); await page.setViewportSize({ width: 320, height: 900 });
  const mobile = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(mobile.document <= mobile.viewport + 1, JSON.stringify(mobile));
  const controls = await walk().locator('[data-rescue-walk-direction]').evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect(); return { width: box.width, height: box.height };
  }));
  assert.ok(controls.every(box => box.width >= 44 && box.height >= 44));
  const touchRight = walk().locator('[data-rescue-walk-direction="right"]');
  const touchBox = await touchRight.boundingBox(); assert.ok(touchBox);
  await page.mouse.move(touchBox.x + touchBox.width / 2, touchBox.y + touchBox.height / 2);
  const beforeTouch = await observed(); await page.mouse.down(); await page.waitForTimeout(200); await page.mouse.up();
  assert.ok((await observed()).x > beforeTouch.x + 20, 'holding the production pointer control actually moves the actor');
  await capture('05-mobile-passage-320px.png');
  await install('atClan'); await capture('06-mobile-reception-320px.png');
  await install('received');
  const clanMobile = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(clanMobile.document <= clanMobile.viewport + 1, JSON.stringify(clanMobile));
  await capture('07-mobile-clan-320px.png', page.locator('[data-clan-ship-arrival="rescue-cutter"]'));
  report.checks.push('320px passage, reception and existing clan scene have no horizontal page overflow; production direction controls are at least44px and held pointer input drives actual walking.');
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.missingAssets, [], 'all requested hunter and interior art is actual available project art');
  report.finalSourceSha256 = await hashes();
  report.sourceChangesDuringRun = Object.keys(report.sourceSha256).filter(path => report.sourceSha256[path] !== report.finalSourceSha256[path]);
  assert.deepEqual(report.sourceChangesDuringRun, [], 'source files changed during the verification; rerun the stable worktree');
  report.passed = true;
} catch (error) {
  report.error = error.stack;
  if (page) await page.screenshot({ path: resolve(output, 'failure.png'), fullPage: true }).catch(() => {});
  throw error;
} finally {
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('SPACE_RESCUE_PLAYER_R1EE_BROWSER ' + JSON.stringify({ passed: report.passed, checks: report.checks,
    errors: report.errors, missingAssets: report.missingAssets, captures: report.captures, output }));
  await browser?.close(); await new Promise(accept => server.close(accept));
}
