/** Production camp recharge controls and native resume, with a declared partly
 * used checkpoint prepared BEFORE browser entry. No gameplay mutation through
 * the browser QA hook. Choose a fresh output directory for each attempt. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const S = 'wolf-trace-syringe', C = 'wolf-cleaner';
const BODY = 'planet-oseris-vi', REGION = BODY + '-region-1';
const ZERO = { [S]: 0, [C]: 0 };
const hash = value => createHash('sha256').update(value).digest('hex');
const executablePath = [process.env.PLANETARY_UI_QA_CHROMIUM, process.env.PLANETARY_QA_CHROMIUM_PATH,
  '/tmp/chromium', chromium.executablePath()].find(file => file && existsSync(file));
if (!executablePath) throw new Error('Chromium absent; set PLANETARY_UI_QA_CHROMIUM. This recipe never installs a browser.');
const out = process.env.PLANETARY_CAMP_RELOAD_QA_OUT ? path.resolve(root, process.env.PLANETARY_CAMP_RELOAD_QA_OUT)
  : await fs.mkdtemp(path.join(path.dirname(root), 'planetary-camp-reload-ui-'));
await fs.mkdir(out, { recursive: true });
if ((await fs.readdir(out)).length) throw new Error('Evidence directory must be empty: ' + out);
const report = {
  date: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), executedAt: new Date().toISOString(),
  status: 'running', scope: 'native-resume-walk-camp-deposit-reload-writer-faults-full-tools-suspension-and-page-reload',
  fixturePreparation: 'Blooded hunter, owned/equipped Wolf tools, historic camp and a native-format checkpoint with trace charges 1/3 and cleaner charges 0/2 are explicit preconditions generated before browser entry. The earlier uses of these tools, ship acquisition and camp establishment are not played by this recipe. The cargo departure and central debit use real reducers. After browser entry no position, health, charge, objective, cargo, checkpoint or result is injected.',
  limitations: ['Isolated campaign host uses production components/reducers/writer; it does not certify complete GameClient navigation.',
    'No earlier trace sampling, corpse cleaning, successful extraction or acquisition is claimed.',
    'A pagehide fault is explicitly synthetic; it checks pending-write isolation, not a BFCache journey.',
    'Screenshots support interaction review, not artistic approval or performance certification.'],
  reactBuild: 'production-minified', canvasBackend: 'software-2d (--disable-gpu --disable-accelerated-2d-canvas)',
  checks: [], errors: [], consoleErrors: [], requests: [], requestFailures: [], missingAssets: [],
  screenshots: [], sourceHashes: {}, changedSources: [], steps: [], observations: [], traces: [],
};
let buildOut, server, browser, page;
const check = (label, condition) => { assert.ok(condition, label); report.checks.push(label); console.log('PASS ' + label); };
const same = (label, actual, expected) => { assert.deepEqual(actual, expected, label); report.checks.push(label); console.log('PASS ' + label); };
const step = label => { report.steps.push(label); console.log('STEP ' + label); };
const snapshot = () => page.evaluate(() => window.__planetaryCampReloadQaV1.snapshot());
const durable = () => page.evaluate(() => window.__planetaryCampReloadQaV1.durable());
const pending = () => page.evaluate(() => window.__planetaryCampReloadQaV1.pending());
const panel = () => page.locator('[data-planetary-camp-cargo-v1]');
const action = (direction, gearId) => page.locator('[data-camp-cargo-' + direction + '="' + gearId + '"]');
const stored = state => state.cargo?.camps[REGION]?.supplies ?? ZERO;
const native = () => page.evaluate(() => {
  const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  if (!game) return null;
  const p = game.player;
  if (!window.__nativeCampReloadIds.has(game)) window.__nativeCampReloadIds.set(game, ++window.__nativeCampReloadNextId);
  return { instance: window.__nativeCampReloadIds.get(game), elapsed: game.elapsed, paused: game.paused,
    blocked: game.planetaryCheckpointBlockedV1, identity: game.planetarySceneV3,
    player: { x: p.x, y: p.y, width: p.width, height: p.height, health: p.health, energy: p.energy,
      stamina: p.stamina, grounded: p.grounded, medicomps: p.medicomps, weaponAmmo: [...p.weaponAmmo] },
    completed: [...game.completedObjectives], arsenal: structuredClone(game.arsenal),
    enemies: game.enemies.map(enemy => ({ id: enemy.id, x: enemy.x, y: enemy.y, health: enemy.health,
      alive: enemy.alive, active: enemy.active, scanned: enemy.scanned })),
  };
});
const charge = (state, gearId) => state.arsenal.slots.find(slot => slot.gearId === gearId)?.charges;
const screenshot = async name => {
  await page.screenshot({ path: path.join(out, name), fullPage: false }); report.screenshots.push(name);
};
const observe = (label, state) => report.observations.push({ label, cargo: state.cargo, central: state.central,
  centralRevision: state.centralRevision, primaryWrites: state.primaryWrites, reload: state.reload,
  checkpointChecksum: state.journal.active?.checkpoint?.snapshot.checksum });

async function prepareNativePrecondition() {
  const filename = path.join(root, 'app/game/HuntCanvas.tsx');
  const source = await fs.readFile(filename, 'utf8');
  const compiled = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, persistencePayloadFor };
export { defaultSave, normalizeSave, parseSaveImport, writeSaveWithStatus } from './save';
export { MISSION_BY_ID } from './data';
export { campaignFieldSupplyStateV3 } from './fieldSupplyCampaignV3';
export * from './systems/planetaryExpeditionV1';
export * from './systems/planetaryExpeditionV3';
export * from './systems/planetaryRegionsV2';
export * from './systems/planetaryCampCargoV1';
`, resolveDir: path.dirname(filename), sourcefile: filename, loader: 'tsx' },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', loader: { '.module.css': 'empty' },
    external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', 'document', 'navigator', compiled.outputFiles[0].text)(
    mod, mod.exports, createRequire(import.meta.url), { hidden: false, hasFocus: () => true }, { getGamepads: () => [] });
  const api = mod.exports;
  let save = api.defaultSave('2026-12-11T12:00:00.000Z');
  save = { ...save, profile: { ...save.profile, rankId: 'blooded', honor: 250 },
    loadout: { ...save.loadout, gearIds: [S, C] }, inventory: { ...save.inventory,
      unlockedGearIds: [...new Set([...save.inventory.unlockedGearIds, S, C])],
      gearUpgrades: { ...save.inventory.gearUpgrades, [S]: 0, [C]: 0 } } };
  const stock = api.campaignFieldSupplyStateV3(save); assert.ok(stock.ok, stock.message);
  save.fieldSupplyV3 = stock.state;
  const historic = api.emptyPlanetaryExpeditionsV3(save.createdAt);
  historic.bodies[BODY] = { bodyId: BODY, claimedCacheRegionIds: [REGION],
    regions: Object.fromEntries(api.planetaryRegionsV2(BODY).map(region =>
      [region.id, api.planetaryRegionProgressV3(undefined, region.id)])) };
  historic.bodies[BODY].regions[REGION] = { ...historic.bodies[BODY].regions[REGION], visited: true,
    campEstablished: true, visits: 1, extractions: 1, environmentSeconds: 30, lastOutcome: 'success',
    completedRouteIds: ['low'], discoveredSiteIds: ['insertion', 'camp', 'low-evidence', 'landmark', 'cache', 'return', 'extraction']
      .map(suffix => api.planetaryRegionSiteV2(REGION, suffix)) };
  save.planetaryExpeditionsV1 = api.normalizePlanetaryExpeditionsV3(historic, save.createdAt);
  assert.ok(save.planetaryExpeditionsV1, 'Historic camp precondition is normalized');
  const begun = api.beginPlanetaryExpeditionV3(save.planetaryExpeditionsV1, save.createdAt,
    { bodyId: BODY, regionId: REGION, routeId: 'low', insertionSiteId: 'landing' });
  assert.ok(begun.accepted, begun.message);
  const prepared = api.preparePlanetaryCampCargoDepartureV1(save, begun.state, { [S]: 3, [C]: 2 });
  assert.ok(prepared.accepted, prepared.message); save = prepared.save;
  const active = save.planetaryExpeditionsV1.active;
  const identity = api.planetaryExpeditionIdentityV3(active), level = api.buildPlanetaryExpeditionLevelV3(active);
  const mission = api.planetaryExpeditionMissionV3(active, api.MISSION_BY_ID[api.planetaryExpeditionHostV1(BODY)]);
  const game = api.makeGameState(mission, save.loadout, save.inventory, save.settings.difficultyId,
    save.appearance, false, false, active.sequence, save.exploration, undefined, active.runId, undefined, level);
  game.planetarySceneV3 = identity; game.paused = true;
  // Explicit precondition only: the campaign already spent these charges before
  // this browser scenario. No production function or browser state is patched.
  for (const slot of game.arsenal.slots) slot.charges = slot.gearId === S ? 1 : 0;
  const payload = api.persistencePayloadFor(game); assert.ok(payload, 'Native initial checkpoint envelope exists');
  const checkpoint = api.checkpointPlanetaryExpeditionV3(save.planetaryExpeditionsV1, save.createdAt, active.runId, payload);
  assert.ok(checkpoint.accepted, checkpoint.message);
  save = { ...save, planetaryExpeditionsV1: checkpoint.state };
  const parsed = api.parseSaveImport(JSON.stringify(save)); assert.ok(parsed.save, parsed.failure);
  const bytes = JSON.stringify(parsed.save);
  report.precondition = { bytes: Buffer.byteLength(bytes), sha256: hash(bytes), runId: active.runId,
    source: 'makeGameState + declared partly used tool slots + persistencePayloadFor + checkpointPlanetaryExpeditionV3 + parseSaveImport',
    actorPositionInjected: false, objectiveInjected: false, initialChargesFixture: { [S]: 1, [C]: 0 } };
  await fs.writeFile(path.join(out, 'declared-precondition.json'), bytes + '\n', { flag: 'wx' });
  return bytes;
}

async function openField() {
  same('Production regional geometry validates before entry', (await snapshot()).levelErrors, []);
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  await page.waitForFunction(() => !!document.querySelector('canvas.hunt-canvas')?.__huntQaState);
}
async function pause() {
  if (!(await native()).paused) await page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.paused);
}
async function openCamp() {
  check('Physical camp access is enabled only at the saved abri', await page.locator('[data-planetary-camp-open-v1]').isEnabled());
  await page.locator('[data-planetary-camp-open-v1]').click(); await panel().waitFor();
}
async function walkToCamp() {
  const before = await native();
  check('Initial native checkpoint starts outside the camp radius', Math.abs(before.player.x + before.player.width / 2 - 790) > 64);
  check('Camp opener is disabled at the landing zone', await page.locator('[data-planetary-camp-open-v1]').isDisabled());
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.locator('canvas.hunt-canvas').focus();
  await page.keyboard.down('ArrowRight');
  try { await page.waitForFunction(() => {
    const p = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
    return p && p.x + p.width / 2 >= 790;
  }, null, { timeout: 20000 }); } finally { await page.keyboard.up('ArrowRight'); }
  await page.waitForFunction(() => {
    const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
    return game && game.player.grounded && [...game.completedObjectives].some(id => id.endsWith('-camp'));
  }, null, { timeout: 12000 });
  await pause();
  await page.waitForFunction(() => window.__planetaryCampReloadQaV1.snapshot().access.allowed);
  const after = await native();
  check('Real walking and camp verification produce the service checkpoint', after.elapsed > before.elapsed &&
    after.player.grounded && after.player.health > 0 && Math.abs(after.player.x + after.player.width / 2 - 790) <= 64);
  report.observations.push({ label: 'Native walk to camp', before, after });
}
async function blockedPending(label) {
  check(label + ': pending state is visible', await panel().getAttribute('data-write-pending') === 'true');
  for (const gearId of [S, C]) for (const direction of ['deposit', 'withdraw', 'reload'])
    check(label + ': ' + direction + ' ' + gearId + ' is blocked', await action(direction, gearId).isDisabled());
  check(label + ': closing is blocked', await page.locator('[data-camp-cargo-close]').isDisabled());
  const before = await native(), held = await pending(), writes = (await snapshot()).primaryWrites;
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await page.waitForTimeout(140);
  check(label + ': Escape cannot close the unconfirmed service', await panel().isVisible());
  same(label + ': no native charge or time changes before confirmation', await native(), before);
  same(label + ': the exact candidate survives synthetic pagehide', await pending(), held);
  same(label + ': no extra write occurs during pending lifecycle handling', (await snapshot()).primaryWrites, writes);
}
async function confirmedReload(gearId, expectedCharges, beforeNative, beforeSave) {
  await page.waitForFunction(({ gearId, expectedCharges }) =>
    document.querySelector('canvas.hunt-canvas')?.__huntQaState?.arsenal.slots.find(slot => slot.gearId === gearId)?.charges === expectedCharges,
  { gearId, expectedCharges });
  const after = await native(), save = await snapshot();
  same('Confirmed recharge adds one native charge for ' + gearId, charge(after, gearId), expectedCharges);
  same('Confirmed recharge consumes one regional sealed dose for ' + gearId, stored(save)[gearId], stored(beforeSave)[gearId] - 1);
  same('Confirmed recharge leaves central supplies untouched for ' + gearId, save.central, beforeSave.central);
  same('Confirmed recharge leaves carried cargo untouched for ' + gearId, save.cargo.active.carried, beforeSave.cargo.active.carried);
  same('Confirmed recharge preserves native player state for ' + gearId, after.player, beforeNative.player);
  same('Confirmed recharge preserves native enemies for ' + gearId, after.enemies, beforeNative.enemies);
  same('Confirmed recharge preserves native objective progress for ' + gearId, after.completed, beforeNative.completed);
  same('Confirmed recharge preserves native time for ' + gearId, after.elapsed, beforeNative.elapsed);
  check('Confirmed recharge restores one paused native instance for ' + gearId, after.paused && after.instance !== beforeNative.instance);
  same('Confirmed recharge leaves the other gadget unchanged for ' + gearId,
    charge(after, gearId === S ? C : S), charge(beforeNative, gearId === S ? C : S));
  same('Displayed charge is the confirmed native value for ' + gearId,
    (await page.locator('[data-camp-reload-charges="' + gearId + '"]').innerText()).trim(), String(expectedCharges));
  observe('Confirmed recharge ' + gearId, save);
  return after;
}

try {
  const prepared = await prepareNativePrecondition();
  buildOut = await fs.mkdtemp(path.join(tmpdir(), 'planetary-camp-reload-browser-'));
  const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/planetary-camp-reload-v1.fixture.tsx'],
    bundle: true, write: true, platform: 'browser', format: 'esm', splitting: true, jsx: 'automatic', outdir: buildOut,
    entryNames: 'app', target: 'es2022', metafile: true, minify: true, logLevel: 'warning', conditions: ['style', 'browser'],
    define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
    loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
    external: ['/game/*', '/audio/*', '/sprites/*', '/fonts/*'] });
  await stop();
  const sources = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('node_modules/') && !file.startsWith('<')),
    'scripts/qa-planetary-camp-reload-browser-v1.mjs'])].sort();
  for (const source of sources) report.sourceHashes[source] = hash(await fs.readFile(path.join(root, source)));
  const css = Object.keys(bundle.metafile.outputs).filter(file => file.endsWith('.css'));
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<link rel="icon" href="data:,"><title>Recharge au camp · contrôle navigateur</title>' +
    css.map(file => '<link rel="stylesheet" href="/' + path.basename(file) + '">').join('') +
    '<style>:root{--font-display:Arial,sans-serif;--font-body:system-ui,sans-serif}body{margin:0;background:#061517;color:#dce7dc;font-family:system-ui}button{cursor:pointer}</style>' +
    '<script type="application/json" id="declared-native-precondition">' + prepared.replaceAll('<', '\\u003c') + '</script>' +
    '<div id="root"></div><script type="module" src="/app.js"></script></html>';
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
    '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
  server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/') { response.setHeader('content-type', 'text/html;charset=utf-8'); response.end(html); return; }
    const built = path.resolve(buildOut, '.' + url.pathname), source = path.resolve(root, 'public', '.' + url.pathname);
    const file = built.startsWith(buildOut + path.sep) && existsSync(built) ? built : source;
    if (!file.startsWith(buildOut + path.sep) && !file.startsWith(path.resolve(root, 'public') + path.sep)) {
      response.statusCode = 403; response.end(); return;
    }
    if (!existsSync(file)) { response.statusCode = 404; response.end('Missing original asset'); return; }
    response.setHeader('content-type', mime[path.extname(file)] ?? 'application/octet-stream');
    createReadStream(file).on('error', () => response.destroy()).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ executablePath, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'fr-FR' });
  page = await context.newPage(); page.setDefaultTimeout(25000);
  await page.addInitScript(() => { window.__HUNT_QA_EXPOSE__ = true;
    window.__nativeCampReloadIds = new WeakMap(); window.__nativeCampReloadNextId = 0; });
  page.on('pageerror', error => report.errors.push(String(error.stack ?? error)));
  page.on('crash', () => report.errors.push('Chromium page crashed'));
  page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(message.text()); });
  page.on('requestfailed', request => report.requestFailures.push({ path: new URL(request.url()).pathname, failure: request.failure()?.errorText }));
  page.on('response', response => {
    const url = new URL(response.url()); if (url.origin !== origin) return;
    report.requests.push({ path: url.pathname, status: response.status() });
    if (response.status() >= 400) report.missingAssets.push({ path: url.pathname, status: response.status() });
  });
  step('Resume the declared partly used equipment at the real landing zone');
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const initial = await snapshot(); observe('Declared checkpoint before browser actions', initial);
  same('Owned central doses were debited by the departure reducer', initial.central, ZERO);
  same('The same doses are carried in the saved manifest', initial.cargo.active.carried, { [S]: 3, [C]: 2 });
  await openField(); const first = await native();
  same('Native resume keeps the declared trace charges', charge(first, S), 1);
  same('Native resume keeps the declared empty cleaner', charge(first, C), 0);
  await walkToCamp(); await openCamp(); await screenshot('01-camp-empty-depot.png');
  for (const gearId of [S, C]) check('Empty depot cannot recharge ' + gearId, await action('reload', gearId).isDisabled());
  step('Deposit only owned doses and preserve existing native charges');
  for (const [gearId, count] of [[S, 3], [C, 2]]) for (let i = 1; i <= count; i++) {
    await action('deposit', gearId).click();
    await page.waitForFunction(({ gearId, count }) => window.__planetaryCampReloadQaV1.snapshot().cargo.camps['planet-oseris-vi-region-1'].supplies[gearId] === count,
      { gearId, count: i });
  }
  const deposited = await snapshot(), nativeDeposited = await native();
  same('All five owned doses are held by this regional depot', stored(deposited), { [S]: 3, [C]: 2 });
  same('Deposit does not recharge native equipment', [charge(nativeDeposited, S), charge(nativeDeposited, C)], [1, 0]);
  await screenshot('02-depot-ready-reload.png');

  step('Refuse a trace recharge before the primary write');
  let beforeSave = await snapshot(), beforeNative = await native(), beforeBytes = await durable();
  await page.evaluate(() => window.__planetaryCampReloadQaV1.refuseNextWrite('before-write'));
  await action('reload', S).click(); await blockedPending('Before-write fault');
  same('Before-write fault preserves the durable campaign byte for byte', await durable(), beforeBytes);
  same('Before-write fault does not spend the camp dose', stored(await snapshot()), stored(beforeSave));
  await screenshot('03-before-write-pending.png');
  await page.locator('[data-camp-cargo-retry]').click();
  await confirmedReload(S, 2, beforeNative, beforeSave);

  step('Refuse the readback after a cleaner recharge was already written');
  beforeSave = await snapshot(); beforeNative = await native();
  await page.evaluate(() => window.__planetaryCampReloadQaV1.refuseNextWrite('after-readback'));
  await action('reload', C).click(); await blockedPending('After-write readback fault');
  const durableCandidate = JSON.parse(await durable());
  same('The already-written candidate contains one cleaner charge',
    durableCandidate.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint.arsenal.slots.find(slot => slot.gearId === C).charges, 1);
  same('Native charge remains old until this candidate is confirmed', charge(await native(), C), 0);
  const writesAfterFault = (await snapshot()).primaryWrites, heldAfterFault = await pending();
  await page.setViewportSize({ width: 320, height: 800 }); await screenshot('04-mobile-readback-pending.png');
  await page.evaluate(() => window.__planetaryCampReloadQaV1.allowReadback());
  same('Restoring readback leaves the exact held operation intact', await pending(), heldAfterFault);
  await page.locator('[data-camp-cargo-retry]').click();
  await confirmedReload(C, 1, beforeNative, beforeSave);
  same('Readback reconciliation writes no second primary save', (await snapshot()).primaryWrites, writesAfterFault);

  step('Fill tools to their real native capacities and keep surplus sealed');
  for (const [gearId, expected] of [[S, 3], [C, 2]]) {
    beforeSave = await snapshot(); beforeNative = await native();
    await action('reload', gearId).click(); await confirmedReload(gearId, expected, beforeNative, beforeSave);
    check('Full equipped tool cannot consume another camp dose: ' + gearId, await action('reload', gearId).isDisabled());
  }
  same('One surplus trace dose remains sealed', stored(await snapshot()), { [S]: 1, [C]: 0 });
  const geometry = await panel().evaluate(element => { const r = element.getBoundingClientRect();
    return { left: r.left, right: r.right, scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }; });
  check('Recharge controls fit 320px without horizontal clipping', geometry.left >= 0 && geometry.right <= 320 && geometry.scrollWidth <= geometry.clientWidth);
  report.observations.push({ label: '320px panel geometry', ...geometry });
  await panel().evaluate(element => { element.parentElement.scrollTop = 0; });
  await screenshot('05-mobile-full-tools.png');
  const controls = panel().locator('button:not(:disabled)');
  await controls.last().focus(); await page.keyboard.press('Tab');
  check('Tab wraps inside the camp service', await controls.first().evaluate(element => element === document.activeElement));
  await page.keyboard.press('Shift+Tab');
  check('Shift+Tab wraps back to the final service control', await controls.last().evaluate(element => element === document.activeElement));
  await page.keyboard.press('Escape'); await panel().waitFor({ state: 'detached' });
  check('Closing the confirmed service keeps the hunter paused', (await native()).paused);
  check('Focus returns to the native camp opener', await page.locator('[data-planetary-camp-open-v1]').evaluate(element => element === document.activeElement));
  await page.setViewportSize({ width: 1440, height: 1100 });

  step('Resume and save ordinary gameplay without rebuilding or granting charges');
  const stable = await native();
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.waitForFunction(elapsed => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > elapsed + .3, stable.elapsed);
  await pause();
  const continued = await native();
  same('An ordinary checkpoint preserves the same running native instance', continued.instance, stable.instance);
  same('An ordinary checkpoint never reapplies the previous reload receipt', [charge(continued, S), charge(continued, C)], [3, 2]);
  same('An ordinary checkpoint never consumes more sealed stock', stored(await snapshot()), { [S]: 1, [C]: 0 });
  await screenshot('06-native-recharged-and-paused.png');

  step('Suspend and fully reload the saved arsenal, camp and actor');
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  const saved = await snapshot(), savedBytes = await durable();
  report.traces.push({ session: 'before-reload', trace: await page.evaluate(() => window.__planetaryCampReloadQaV1.trace) });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const reloaded = await snapshot();
  same('Full page reload preserves the cargo ledger exactly', reloaded.cargo, saved.cargo);
  same('Full page reload preserves the regional journal and checkpoint exactly', reloaded.journal, saved.journal);
  same('Loading the campaign makes no primary rewrite', await durable(), savedBytes);
  await openField(); const restored = await native();
  same('Native restore retains both fully recharged tools', [charge(restored, S), charge(restored, C)], [3, 2]);
  same('Native restore keeps the saved player position', [restored.player.x, restored.player.y], [continued.player.x, continued.player.y]);
  same('Native restore keeps the saved health and weapon ammunition', [restored.player.health, restored.player.weaponAmmo], [continued.player.health, continued.player.weaponAmmo]);
  await pause(); await openCamp();
  same('The surplus camp dose is still available after reload', stored(await snapshot()), { [S]: 1, [C]: 0 });
  for (const gearId of [S, C]) check('Full native tool remains blocked after page reload: ' + gearId, await action('reload', gearId).isDisabled());
  await screenshot('07-reloaded-tools-and-camp.png');
  await page.keyboard.press('Escape'); await panel().waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  report.traces.push({ session: 'after-reload', trace: await page.evaluate(() => window.__planetaryCampReloadQaV1.trace) });
  report.finalDurableSha256 = hash(await durable());
  check('No JavaScript page error occurred during the real service interactions', report.errors.length === 0);
  check('Every requested source asset loaded without replacement', report.missingAssets.length === 0);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error.stack ?? error); console.error(report.failure);
  if (page && !page.isClosed()) {
    report.failureState = await snapshot().catch(() => null); report.failureNative = await native().catch(() => null);
    report.failureText = await page.locator('body').innerText().catch(() => null);
    report.traces.push({ session: 'failure', trace: await page.evaluate(() => window.__planetaryCampReloadQaV1?.trace ?? []).catch(() => []) });
    await screenshot('failure.png').catch(() => {});
  }
} finally {
  await stop();
  for (const [source, expected] of Object.entries(report.sourceHashes)) {
    const actual = await fs.readFile(path.join(root, source)).then(hash).catch(() => null);
    if (actual !== expected) report.changedSources.push({ source, expected, actual });
  }
  if (report.changedSources.length) { report.status = 'failed'; report.errors.push('Sources changed while the recipe ran; rerun on stable inputs.'); }
  report.missingAssets = [...new Map(report.missingAssets.map(item => [item.path, item])).values()];
  const observedAssets = [...new Set(report.requests.filter(item => /^\/(?:game|assets|audio|sprites|fonts)\//.test(item.path))
    .map(item => 'public' + item.path))].sort();
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(out, 'observed-assets.json'), JSON.stringify(observedAssets, null, 2) + '\n', { flag: 'wx' });
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  if (buildOut) await fs.rm(buildOut, { recursive: true, force: true });
}
console.log('Camp reload browser report: ' + path.join(out, 'report.json'));
if (report.status !== 'passed') process.exitCode = 1;
