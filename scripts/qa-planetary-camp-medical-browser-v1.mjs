/** Real medical camp service, native healing and durable V4 revisits.
 * The only injury is a declared checkpoint precondition made before entry.
 * Browser hooks observe native state and induce storage faults, never healing. */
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
const S = 'wolf-trace-syringe', C = 'wolf-cleaner', M = 'medicomp';
const BODY = 'planet-oseris-vi', REGION = BODY + '-region-1';
const ZERO = { [S]: 0, [C]: 0 };
const hash = value => createHash('sha256').update(value).digest('hex');
const executablePath = [process.env.PLANETARY_UI_QA_CHROMIUM, process.env.PLANETARY_QA_CHROMIUM_PATH,
  '/tmp/chromium', chromium.executablePath()].find(file => file && existsSync(file));
if (!executablePath) throw new Error('Chromium absent; set PLANETARY_UI_QA_CHROMIUM. This recipe never installs a browser.');
const out = process.env.PLANETARY_CAMP_MEDICAL_QA_OUT ? path.resolve(root, process.env.PLANETARY_CAMP_MEDICAL_QA_OUT)
  : await fs.mkdtemp(path.join(tmpdir(), 'planetary-camp-medical-ui-'));
await fs.mkdir(out, { recursive: true });
if ((await fs.readdir(out)).length) throw new Error('Evidence directory must be empty: ' + out);
const report = {
  date: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), executedAt: new Date().toISOString(),
  status: 'running', scope: 'native-v4-camp-medical-transfers-writer-faults-treatment-page-reload-cross-route-revisit',
  fixturePreparation: 'Blooded hunter, owned/equipped Wolf tools, historic regional camp/cache and a native checkpoint injured to 35% health before browser entry. Native makeGameState supplies the original Medicomp allocation; no charge is fabricated. Ship acquisition, survey, Wolf stock/departure and checkpoint use real reducers. Earlier injury, camp construction, ship acquisition and Wolf supply acquisition are not browser-played. After entry no position, health, charge, objective, cargo, checkpoint or result is injected.',
  limitations: ['Isolated campaign host uses production components/reducers/writer, not complete GameClient navigation.',
    'Each new departure retains the existing native armour/difficulty Medicomp allocation. This is a persistent regional reserve, not a finite medical ship stock.',
    'Return uses native abandonment. No successful physical extraction, other region or other destination is claimed.',
    'The explicitly synthetic pagehide probes pending-write isolation, not a BFCache journey.',
    'Phase observations read the native simulation; screenshots support interaction review, not artistic approval or performance certification.'],
  reactBuild: 'production-minified', canvasBackend: 'software-2d (--disable-gpu --disable-accelerated-2d-canvas)',
  checks: [], errors: [], consoleErrors: [], requests: [], requestFailures: [], missingAssets: [],
  screenshots: [], sourceHashes: {}, changedSources: [], steps: [], observations: [], traces: [], treatmentPhases: [],
};
let buildOut, server, browser, page;
const check = (label, condition) => { assert.ok(condition, label); report.checks.push(label); console.log('PASS ' + label); };
const same = (label, actual, expected) => { assert.deepEqual(actual, expected, label); report.checks.push(label); console.log('PASS ' + label); };
const step = label => { report.steps.push(label); console.log('STEP ' + label); };
const snapshot = () => page.evaluate(() => window.__planetaryCampMedicalQaV1.snapshot());
const durable = () => page.evaluate(() => window.__planetaryCampMedicalQaV1.durable());
const pending = () => page.evaluate(() => window.__planetaryCampMedicalQaV1.pending());
const panel = () => page.locator('[data-planetary-camp-cargo-v1]');
const action = (direction, gearId) => page.locator('[data-camp-cargo-' + direction + '="' + gearId + '"]');
const wolfStored = state => state.cargo?.camps[REGION]?.supplies ?? ZERO;
const medicalStored = state => state.cargo?.camps[REGION]?.medicomps ?? 0;
const used = state => Object.values(wolfStored(state)).reduce((sum, count) => sum + count, 0) + medicalStored(state);
const native = () => page.evaluate(() => {
  const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  if (!game) return null;
  const p = game.player;
  if (!window.__nativeCampMedicalIds.has(game)) window.__nativeCampMedicalIds.set(game, ++window.__nativeCampMedicalNextId);
  return { instance: window.__nativeCampMedicalIds.get(game), elapsed: game.elapsed, paused: game.paused,
    blocked: game.planetaryCheckpointBlockedV1, identity: game.planetarySceneV4,
    player: { x: p.x, y: p.y, width: p.width, height: p.height, health: p.health, maxHealth: p.maxHealth,
      energy: p.energy, stamina: p.stamina, grounded: p.grounded, medicomps: p.medicomps,
      healCooldown: p.healCooldown, treatment: p.medicompTreatment ? { ...p.medicompTreatment } : null,
      weaponAmmo: [...p.weaponAmmo] }, completed: [...game.completedObjectives], arsenal: structuredClone(game.arsenal),
    enemies: game.enemies.map(enemy => ({ id: enemy.id, x: enemy.x, y: enemy.y, health: enemy.health,
      alive: enemy.alive, active: enemy.active, scanned: enemy.scanned })),
  };
});
const screenshot = async name => {
  await page.screenshot({ path: path.join(out, name), fullPage: false }); report.screenshots.push(name);
};
const observe = (label, state) => report.observations.push({ label, cargo: state.cargo, central: state.central,
  centralRevision: state.centralRevision, primaryWrites: state.primaryWrites, medical: state.medical,
  runId: state.journal.active?.runId, routeId: state.journal.active?.routeId,
  checkpointChecksum: state.journal.active?.checkpoint?.snapshot.checksum });
const recordStage = (stage, detail = {}) => fs.writeFile(path.join(out, 'stage-' + stage + '.json'),
  JSON.stringify({ stage, at: new Date().toISOString(), memoryBytes: process.memoryUsage(), ...detail }, null, 2) + '\n', { flag: 'wx' });

async function prepareNativePrecondition() {
  const filename = path.join(root, 'app/game/HuntCanvas.tsx');
  const source = await fs.readFile(filename, 'utf8');
  report.sourceHashes['app/game/HuntCanvas.tsx'] = hash(source);
  const exports = [
    'export { makeGameState, persistencePayloadFor };',
    "export { defaultSave, parseSaveImport } from './save';",
    "export { MISSION_BY_ID } from './data';",
    "export { campaignFieldSupplyStateV3 } from './fieldSupplyCampaignV3';",
    "export { GALAXY_SYSTEM_REGISTRY } from './galaxyRegistry';",
    "export * from './systems/planetaryExpeditionV1';",
    "export * from './systems/planetaryExpeditionV4';",
    "export * from './systems/planetaryRegionsV2';",
    "export * from './systems/planetaryCampCargoV1';",
    "export { planetaryExpeditionAccessV1, planetaryDepartureConditionsV1 } from './systems/planetaryCampaignV1';",
    "export { planetaryPositionForBodyV1 } from './systems/planetaryOrbitV1';",
    "export { actShipAcquisitionV89, shipAcquisitionSceneFactsV89, SHIP_ACQUISITION_BINDING_V89 } from './systems/shipAcquisitionV89';",
    "export { shipAcquisitionAuthorityV161 } from './systems/shipReceiptV161';",
    "export { actSpaceRoutesV159, createSpaceRoutesV159, spacePersonalShipV159 } from './systems/spaceRoutesV159';",
    "export { MEDICOMP_PHASE_SECONDS_V270 } from './systems/medicompPresentationV270';",
  ].join('\n');
  const compiled = await build({ stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + '\n' + exports,
    resolveDir: path.dirname(filename), sourcefile: filename, loader: 'tsx' }, absWorkingDir: root,
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', metafile: true,
    loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
  for (const file of Object.keys(compiled.metafile.inputs).filter(file => !file.startsWith('node_modules/') && !file.startsWith('<')))
    report.sourceHashes[file] = hash(await fs.readFile(path.join(root, file)));
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', 'document', 'navigator', compiled.outputFiles[0].text)(
    mod, mod.exports, createRequire(import.meta.url), { hidden: false, hasFocus: () => true }, { getGamepads: () => [] });
  const api = mod.exports;
  let save = api.defaultSave('2026-12-11T16:00:00.000Z');
  save = { ...save, profile: { ...save.profile, rankId: 'blooded', honor: 250 },
    loadout: { ...save.loadout, gearIds: [S, C] }, inventory: { ...save.inventory,
      unlockedGearIds: [...new Set([...save.inventory.unlockedGearIds, S, C])],
      gearUpgrades: { ...save.inventory.gearUpgrades, [S]: 0, [C]: 0 } } };
  const stock = api.campaignFieldSupplyStateV3(save); assert.ok(stock.ok, stock.message);
  save.fieldSupplyV3 = stock.state;
  const system = api.GALAXY_SYSTEM_REGISTRY.find(item => item.id === 'system-oseris');
  const position = api.planetaryPositionForBodyV1(system.bodies, BODY, 0);
  const binding = api.SHIP_ACQUISITION_BINDING_V89;
  const context = { save, active: true, focused: true, suspended: false,
    ...api.shipAcquisitionSceneFactsV89(), authority: api.shipAcquisitionAuthorityV161(save) };
  let acquisition = null;
  const act = action => {
    const result = api.actShipAcquisitionV89(acquisition, action, context);
    assert.ok(result.accepted && result.state, result.message); acquisition = result.state;
  };
  const walk = x => {
    let count = 0;
    while ((acquisition?.actor.x ?? binding.spawnX) !== x) {
      if (++count > 400) throw new Error('Ship precondition could not reach its actual waypoint');
      act({ kind: 'walk', direction: x > (acquisition?.actor.x ?? binding.spawnX) ? 1 : -1 });
    }
  };
  act({ kind: 'intent', option: 'A' }); walk(480); act({ kind: 'inspect-hull' });
  walk(792); act({ kind: 'inspect-load' }); walk(1080); act({ kind: 'test-sas' });
  act({ kind: 'align-latch', direction: 1 }); act({ kind: 'align-latch', direction: 1 });
  act({ kind: 'seat-latch' }); act({ kind: 'lock-latch' }); act({ kind: 'test-sas' });
  walk(144); act({ kind: 'report' }); act({ kind: 'request-rights' }); walk(binding.entryX);
  save = { ...save, shipAcquisitionV89: acquisition };
  const ship = api.spacePersonalShipV159(save);
  const surveyed = api.actSpaceRoutesV159(api.createSpaceRoutesV159(save.createdAt), { kind: 'survey-pulse',
    systemId: system.id, flightHull: ship.shipId, position, aspect: 1 },
  { ownerCreatedAt: save.createdAt, ship, confirmedYear: 2204, elapsedGameMs: 0 });
  assert.ok(surveyed.accepted && surveyed.state, surveyed.message);
  const historic = api.emptyPlanetaryExpeditionsV4(save.createdAt);
  historic.bodies[BODY] = { bodyId: BODY, claimedCacheRegionIds: [REGION],
    regions: Object.fromEntries(api.planetaryRegionsV2(BODY).map(region =>
      [region.id, api.planetaryRegionProgressV4(undefined, region.id)])) };
  historic.bodies[BODY].regions[REGION] = { ...historic.bodies[BODY].regions[REGION], visited: true,
    campEstablished: true, visits: 1, extractions: 1, environmentSeconds: 30, lastOutcome: 'success',
    completedRouteIds: ['low'], discoveredSiteIds: ['insertion', 'camp', 'low-evidence', 'landmark', 'cache', 'return', 'extraction']
      .map(suffix => api.planetaryRegionSiteV2(REGION, suffix)) };
  save = { ...save, spaceRoutesV159: surveyed.state,
    planetaryExpeditionsV1: api.normalizePlanetaryExpeditionsV4(historic, save.createdAt) };
  assert.ok(save.planetaryExpeditionsV1, 'Historic camp precondition is normalized');
  const approach = { position, aspect: 1, selectedShipId: ship.shipId, displayedSystemId: system.id };
  const access = api.planetaryExpeditionAccessV1(save, BODY, approach, 0);
  assert.ok(access.allowed, access.reason);
  const begun = api.beginPlanetaryExpeditionV4(save.planetaryExpeditionsV1, save.createdAt,
    { bodyId: BODY, regionId: REGION, routeId: 'low', insertionSiteId: 'landing' },
    { elapsedGameMsAtDeparture: 0, surfaceConditionsAtDeparture: api.planetaryDepartureConditionsV1(BODY, 0) });
  assert.ok(begun.accepted, begun.message);
  const prepared = api.preparePlanetaryCampCargoDepartureV1(save, begun.state, { [S]: 3, [C]: 2 });
  assert.ok(prepared.accepted, prepared.message); save = prepared.save;
  const active = save.planetaryExpeditionsV1.active;
  const identity = api.planetaryExpeditionIdentityV4(active), level = api.buildPlanetaryExpeditionLevelV4(active);
  const mission = api.planetaryExpeditionMissionV4(active, api.MISSION_BY_ID[api.planetaryExpeditionHostV1(BODY)]);
  const game = api.makeGameState(mission, save.loadout, save.inventory, save.settings.difficultyId,
    save.appearance, false, false, active.sequence, save.exploration, undefined, active.runId, undefined, level);
  game.planetarySceneV4 = identity; game.paused = true;
  // This earlier injury is the only health write in the recipe, before browser entry.
  // Native charges, enemies, spawn, timers and objectives remain untouched.
  game.player.health = game.player.maxHealth * .35;
  const payload = api.persistencePayloadFor(game); assert.ok(payload, 'Native initial checkpoint envelope exists');
  const checkpoint = api.checkpointPlanetaryExpeditionV4(save.planetaryExpeditionsV1, save.createdAt, active.runId, payload);
  assert.ok(checkpoint.accepted, checkpoint.message);
  save = { ...save, planetaryExpeditionsV1: checkpoint.state };
  const parsed = api.parseSaveImport(JSON.stringify(save)); assert.ok(parsed.save, parsed.failure);
  const bytes = JSON.stringify(parsed.save);
  report.precondition = { bytes: Buffer.byteLength(bytes), sha256: hash(bytes), runId: active.runId,
    source: 'makeGameState + declared earlier injury + persistencePayloadFor + checkpointPlanetaryExpeditionV4 + parseSaveImport',
    actorPositionInjected: false, objectiveInjected: false, chargesInjected: false,
    medicalShipStockIntroduced: false, initialHealth: game.player.health, maxHealth: game.player.maxHealth,
    medicomps: game.player.medicomps, armour: save.loadout.armorId, difficulty: save.settings.difficultyId,
    phaseSeconds: api.MEDICOMP_PHASE_SECONDS_V270, initialWolfCarried: { [S]: 3, [C]: 2 } };
  await fs.writeFile(path.join(out, 'declared-precondition.json'), bytes + '\n', { flag: 'wx' });
  await stop();
  return bytes;
}

async function openField() {
  const saved = await snapshot(), resume = !!saved.journal.active?.checkpoint;
  same('Production V4 geometry validates before entry', saved.levelErrors, []);
  await page.getByRole('button', { name: resume ? 'Reprendre sur le terrain' : 'Commencer la descente', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  await page.waitForFunction(() => !!document.querySelector('canvas.hunt-canvas')?.__huntQaState);
  if (!resume) {
    const start = page.getByRole('button', { name: 'Commencer la chasse', exact: true });
    if (await start.isVisible()) await start.click();
    await page.locator('canvas.hunt-canvas').focus();
    await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > .15);
  }
}
async function pause() {
  if (!(await native()).paused) await page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.paused);
}
async function openCamp() {
  check('Physical camp access is enabled at the saved abri', await page.locator('[data-planetary-camp-open-v1]').isEnabled());
  await page.locator('[data-planetary-camp-open-v1]').click(); await panel().waitFor();
  await page.locator('[data-camp-medical-service]').waitFor();
}
async function closeCamp() {
  await page.keyboard.press('Escape'); await panel().waitFor({ state: 'detached' });
  check('Closing the confirmed service leaves the native hunter paused', (await native()).paused);
}
async function walkToCamp(label) {
  await pause();
  const before = await native();
  check(label + ': landing zone is outside the physical camp service', Math.abs(before.player.x + before.player.width / 2 - 790) > 64 &&
    await page.locator('[data-planetary-camp-open-v1]').isDisabled());
  if (before.paused) await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.locator('canvas.hunt-canvas').focus(); await page.keyboard.down('ArrowRight');
  try { await page.waitForFunction(() => {
    const p = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
    return p && p.x + p.width / 2 >= 790;
  }, null, { timeout: 30000 }); } finally { await page.keyboard.up('ArrowRight'); }
  await page.waitForFunction(() => {
    const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
    return game && game.player.grounded && [...game.completedObjectives].some(id => id.endsWith('-camp'));
  }, null, { timeout: 30000 });
  await pause(); await page.waitForFunction(() => window.__planetaryCampMedicalQaV1.snapshot().access.allowed);
  const after = await native();
  check(label + ': real walking and native camp objective produce the service checkpoint',
    after.elapsed > before.elapsed && after.player.grounded && after.player.health > 0 &&
    Math.abs(after.player.x + after.player.width / 2 - 790) <= 64);
  report.observations.push({ label: label + ' native walk', before, after });
}
async function blockedPending(label, beforeNative) {
  check(label + ': the unconfirmed service is visible', await panel().getAttribute('data-write-pending') === 'true');
  const buttons = panel().locator('button[data-camp-cargo-deposit], button[data-camp-cargo-withdraw], button[data-camp-cargo-reload], button[data-camp-cargo-close]');
  check(label + ': every transfer and close control is disabled', await buttons.evaluateAll(items => items.length > 0 && items.every(item => item.disabled)));
  const held = await pending(), writes = (await snapshot()).primaryWrites;
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await page.waitForTimeout(120);
  check(label + ': Escape cannot close the unconfirmed service', await panel().isVisible());
  same(label + ': native state waits for confirmed storage', await native(), beforeNative);
  same(label + ': the exact candidate survives pagehide', await pending(), held);
  same(label + ': pagehide makes no second write', (await snapshot()).primaryWrites, writes);
}
async function confirmedMedical(direction, beforeNative, beforeSave) {
  const expectedCharges = beforeNative.player.medicomps + (direction === 'deposit' ? -1 : 1);
  const expectedStored = medicalStored(beforeSave) + (direction === 'deposit' ? 1 : -1);
  await page.waitForFunction(expected => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player.medicomps === expected, expectedCharges);
  const after = await native(), saved = await snapshot();
  same(direction + ': native medical charge changes by exactly one', after.player.medicomps, expectedCharges);
  same(direction + ': regional medical reserve changes by exactly one', medicalStored(saved), expectedStored);
  same(direction + ': transfer conserves player plus regional charges',
    after.player.medicomps + medicalStored(saved), beforeNative.player.medicomps + medicalStored(beforeSave));
  same(direction + ': transfer preserves health, position, cooldown and ammunition',
    { ...after.player, medicomps: 0 }, { ...beforeNative.player, medicomps: 0 });
  same(direction + ': transfer preserves Wolf stores, carried doses and central supplies',
    [wolfStored(saved), saved.cargo.active.carried, saved.central], [wolfStored(beforeSave), beforeSave.cargo.active.carried, beforeSave.central]);
  same(direction + ': transfer preserves native actors and objective progress',
    [after.enemies, after.completed, after.arsenal], [beforeNative.enemies, beforeNative.completed, beforeNative.arsenal]);
  same(direction + ': no simulation time advances during the confirmed transfer', after.elapsed, beforeNative.elapsed);
  check(direction + ': only the confirmed receipt rebuilds a paused native instance', after.paused && after.instance !== beforeNative.instance);
  same(direction + ': displayed medical charges are the confirmed value',
    Number(await page.locator('[data-camp-medical-charges]').innerText()), expectedCharges);
  same(direction + ': displayed camp reserve is the confirmed value',
    Number(await page.locator('[data-camp-medical-stored]').innerText()), expectedStored);
  observe('Confirmed medical ' + direction, saved);
}
async function medicalTransfer(direction) {
  const beforeNative = await native(), beforeSave = await snapshot();
  await action(direction, M).click(); await confirmedMedical(direction, beforeNative, beforeSave);
}
async function wolfTransfer(direction, gearId) {
  const beforeNative = await native(), beforeSave = await snapshot();
  const expected = wolfStored(beforeSave)[gearId] + (direction === 'deposit' ? 1 : -1);
  await action(direction, gearId).click();
  await page.waitForFunction(({ gearId, expected, region }) =>
    window.__planetaryCampMedicalQaV1.snapshot().cargo.camps[region].supplies[gearId] === expected,
  { gearId, expected, region: REGION });
  same('Sealed ' + direction + ' keeps the same native actor and medical state', await native(), beforeNative);
}

try {
  await recordStage('00-started', { recipeSha256: hash(await fs.readFile(fileURLToPath(import.meta.url))) });
  const prepared = await prepareNativePrecondition();
  await recordStage('01-precondition', { precondition: report.precondition, sourceFiles: Object.keys(report.sourceHashes).length });
  buildOut = await fs.mkdtemp(path.join(tmpdir(), 'planetary-camp-medical-browser-'));
  const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/planetary-camp-medical-v1.fixture.tsx'],
    bundle: true, write: true, platform: 'browser', format: 'esm', splitting: true, jsx: 'automatic', outdir: buildOut,
    entryNames: 'app', target: 'es2022', metafile: true, minify: true, logLevel: 'warning', conditions: ['style', 'browser'],
    define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
    loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
    external: ['/game/*', '/audio/*', '/sprites/*', '/fonts/*'] });
  await stop();
  await recordStage('02-browser-bundle', { outputs: Object.keys(bundle.metafile.outputs).length });
  const sources = [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.startsWith('node_modules/') && !file.startsWith('<')),
    'scripts/qa-planetary-camp-medical-browser-v1.mjs', '.github/workflows/planetary-regressions-v2.yml'])].sort();
  for (const source of sources) {
    const current = hash(await fs.readFile(path.join(root, source)));
    if (report.sourceHashes[source] && report.sourceHashes[source] !== current) throw new Error('Source changed between precondition and browser bundles: ' + source);
    report.sourceHashes[source] = current;
  }
  const css = Object.keys(bundle.metafile.outputs).filter(file => file.endsWith('.css'));
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<link rel="icon" href="data:,"><title>Réserve Medicomp au camp · contrôle navigateur</title>' +
    css.map(file => '<link rel="stylesheet" href="/' + path.basename(file) + '">').join('') +
    '<style>:root{--font-display:Arial,sans-serif;--font-body:system-ui,sans-serif}body{margin:0;background:#061517;color:#dce7dc;font-family:system-ui}button{cursor:pointer}</style>' +
    '<script type="application/json" id="declared-native-precondition">' + prepared.replaceAll('<', '\\u003c') + '</script>' +
    '<div id="root"></div><script type="module" src="/app.js"></script></html>';
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
    '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
  server = createServer((request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    if (url.pathname === '/') { response.setHeader('content-type', 'text/html;charset=utf-8'); response.end(html); return; }
    if (url.pathname === '/favicon.ico') { response.statusCode = 204; response.end(); return; }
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
  await recordStage('03-browser-launched', { browserVersion: browser.version() });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'fr-FR' });
  page = await context.newPage(); page.setDefaultTimeout(30000);
  await page.addInitScript(() => {
    window.__HUNT_QA_EXPOSE__ = true;
    window.__nativeCampMedicalIds = new WeakMap(); window.__nativeCampMedicalNextId = 0;
    window.__campMedicalPhaseReadings = [];
    let last = '';
    const observe = () => {
      const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState, p = game?.player;
      if (p) {
        const treatment = p.medicompTreatment;
        const key = JSON.stringify([game.planetarySceneV4?.runId, treatment?.phase ?? 'idle', !!treatment?.interrupted, p.medicomps, p.health]);
        if (key !== last) {
          window.__campMedicalPhaseReadings.push({ runId: game.planetarySceneV4?.runId, elapsed: game.elapsed,
            phase: treatment?.phase ?? 'idle', remainingSeconds: treatment?.remainingSeconds ?? null,
            interrupted: !!treatment?.interrupted, charges: p.medicomps, health: p.health, maxHealth: p.maxHealth });
          last = key;
        }
      }
      requestAnimationFrame(observe);
    };
    requestAnimationFrame(observe);
  });
  page.on('pageerror', error => report.errors.push(String(error.stack ?? error)));
  page.on('crash', () => report.errors.push('Chromium page crashed'));
  page.on('console', message => { if (message.type() === 'error') report.consoleErrors.push(message.text()); });
  page.on('requestfailed', request => report.requestFailures.push({ path: new URL(request.url()).pathname, failure: request.failure()?.errorText }));
  page.on('response', response => {
    const url = new URL(response.url()); if (url.origin !== origin) return;
    report.requests.push({ path: url.pathname, status: response.status() });
    if (response.status() >= 400) report.missingAssets.push({ path: url.pathname, status: response.status() });
  });
  step('Resume the declared injured V4 checkpoint and physically reach the camp');
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const initial = await snapshot(); observe('Initial declared checkpoint', initial);
  same('Owned central Wolf supplies were debited once by departure', initial.central, ZERO);
  same('The same five doses are carried in the saved manifest', initial.cargo.active.carried, { [S]: 3, [C]: 2 });
  same('No medical reserve is inferred from the historical camp', medicalStored(initial), 0);
  await openField(); const first = await native(), runId = first.identity.runId;
  same('Native resume keeps the explicitly disclosed prior injury', first.player.health, report.precondition.initialHealth);
  same('Native resume uses the original armour allocation', first.player.medicomps, report.precondition.medicomps);
  await walkToCamp('Low route'); await openCamp();
  const medicalMax = (await snapshot()).medical.maxCharges;
  same('Displayed capacity is the current native armour/difficulty capacity',
    Number(await page.locator('[data-camp-medical-max]').innerText()), medicalMax);
  same('Fresh native charges fill that capacity', (await native()).player.medicomps, medicalMax);
  check('Empty medical reserve cannot reload a Medicomp', await action('reload', M).isDisabled());
  await screenshot('01-camp-medical-empty.png');

  step('Share the six camp places with five real Wolf doses');
  for (const [gearId, count] of [[S, 3], [C, 2]]) for (let i = 0; i < count; i++) await wolfTransfer('deposit', gearId);
  same('Five sealed Wolf doses occupy five places', used(await snapshot()), 5);
  let beforeSave = await snapshot(), beforeNative = await native(), beforeBytes = await durable();
  await page.evaluate(() => window.__planetaryCampMedicalQaV1.refuseNextWrite('before-write'));
  await action('deposit', M).click(); await blockedPending('Medical deposit refused before write', beforeNative);
  same('Refused deposit preserves durable bytes exactly', await durable(), beforeBytes);
  same('Refused deposit leaves the confirmed reserve unchanged', medicalStored(await snapshot()), medicalStored(beforeSave));
  await screenshot('02-medical-deposit-pending.png');
  await page.locator('[data-camp-cargo-retry]').click(); await confirmedMedical('deposit', beforeNative, beforeSave);
  same('One medical charge and five Wolf doses fill the same six places', used(await snapshot()), 6);
  check('The full shared store refuses another medical deposit', await action('deposit', M).isDisabled());
  for (const gearId of [S, C]) check('The full shared store also refuses Wolf deposit ' + gearId, await action('deposit', gearId).isDisabled());
  await screenshot('03-shared-depot-full.png');

  step('Reconcile an already written recharge without a second debit');
  beforeSave = await snapshot(); beforeNative = await native();
  await page.evaluate(() => window.__planetaryCampMedicalQaV1.refuseNextWrite('after-readback'));
  await action('reload', M).click(); await blockedPending('Medical recharge readback fault', beforeNative);
  const candidate = JSON.parse(await durable()), writesAfterFault = (await snapshot()).primaryWrites, held = await pending();
  same('Durable recharge candidate contains the single restored charge',
    candidate.planetaryExpeditionsV1.active.checkpoint.snapshot.checkpoint.player.medicomps, beforeNative.player.medicomps + 1);
  same('The unconfirmed native Medicomp has not gained that charge', (await native()).player.medicomps, beforeNative.player.medicomps);
  await page.setViewportSize({ width: 320, height: 800 }); await screenshot('04-mobile-medical-readback-pending.png');
  await page.evaluate(() => window.__planetaryCampMedicalQaV1.allowReadback());
  same('Restoring storage access keeps the held command exact', await pending(), held);
  await page.locator('[data-camp-cargo-retry]').click(); await confirmedMedical('reload', beforeNative, beforeSave);
  same('Reconciliation performs no second primary write', (await snapshot()).primaryWrites, writesAfterFault);
  check('The native capacity blocks another medical recharge', await action('reload', M).isDisabled());

  step('Deposit the remaining native charges, then take exactly one for real treatment');
  let boundedTransfers = 0;
  while ((await native()).player.medicomps > 0) {
    if (++boundedTransfers > 6) throw new Error('Unexpected native Medicomp allocation exceeds the declared bounded scenario');
    if ((await snapshot()).medical.depositLimit === 0) {
      const stored = wolfStored(await snapshot()), gearId = stored[C] > 0 ? C : S;
      check('A sealed Wolf dose can free the shared place required by medicine', stored[gearId] > 0 && await action('withdraw', gearId).isEnabled());
      await wolfTransfer('withdraw', gearId);
    }
    await medicalTransfer('deposit');
  }
  same('All native charges now exist in the regional reserve', medicalStored(await snapshot()), medicalMax);
  check('An empty native Medicomp cannot deposit another charge', await action('deposit', M).isDisabled());
  await medicalTransfer('reload');
  same('Exactly one previously deposited charge is carried for treatment', (await native()).player.medicomps, 1);
  const beforeTreatment = await native(), reserveBeforeTreatment = medicalStored(await snapshot());
  same('All camp transfers leave the declared injury untreated', beforeTreatment.player.health, report.precondition.initialHealth);
  const geometry = await panel().evaluate(element => { const r = element.getBoundingClientRect();
    return { left: r.left, right: r.right, scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }; });
  check('Medical controls fit 320px without horizontal clipping', geometry.left >= 0 && geometry.right <= 320 && geometry.scrollWidth <= geometry.clientWidth);
  report.observations.push({ label: '320px medical panel geometry', ...geometry });
  await panel().evaluate(element => { element.parentElement.scrollTop = 0; });
  await screenshot('05-mobile-one-charge-ready.png');
  const controls = panel().locator('button:not(:disabled)');
  await controls.last().focus(); await page.keyboard.press('Tab');
  check('Tab stays inside the medical camp service', await controls.first().evaluate(element => element === document.activeElement));
  await closeCamp();
  check('Focus returns to the native camp opener', await page.locator('[data-planetary-camp-open-v1]').evaluate(element => element === document.activeElement));
  await page.setViewportSize({ width: 1440, height: 1100 });

  step('Use the native Medicomp: preparation keeps the charge, application spends it, completion heals');
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.locator('canvas.hunt-canvas').focus(); await page.keyboard.press('KeyH');
  await page.waitForFunction(() => window.__campMedicalPhaseReadings.some(item => item.phase === 'preparation'));
  await page.waitForFunction(() => window.__campMedicalPhaseReadings.some(item => item.phase === 'application'), null, { timeout: 30000 });
  await page.waitForFunction(health => {
    const p = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
    return p && !p.medicompTreatment && p.health > health &&
      window.__campMedicalPhaseReadings.some(item => item.phase === 'idle' && item.health > health);
  }, beforeTreatment.player.health, { timeout: 30000 });
  const readings = await page.evaluate(() => window.__campMedicalPhaseReadings);
  report.treatmentPhases = readings;
  const preparation = readings.find(item => item.runId === runId && item.phase === 'preparation');
  const application = readings.find(item => item.runId === runId && item.phase === 'application');
  const healed = readings.find(item => item.runId === runId && item.phase === 'idle' && item.health > beforeTreatment.player.health);
  check('Native preparation preserves the reloaded charge and injury', preparation?.charges === 1 && preparation.health === beforeTreatment.player.health);
  check('Native application spends exactly one charge before healing', application?.charges === 0 && application.health === beforeTreatment.player.health);
  check('The observed phase order follows native simulation time', preparation.elapsed < application.elapsed && application.elapsed < healed?.elapsed);
  const expectedHealth = Math.min(beforeTreatment.player.maxHealth, beforeTreatment.player.health + beforeTreatment.player.maxHealth * .46);
  check('Only completed native treatment restores the expected health', Math.abs(healed.health - expectedHealth) < 1e-8 && healed.charges === 0);
  same('Treatment leaves the regional reserve unchanged', medicalStored(await snapshot()), reserveBeforeTreatment);
  await page.waitForFunction(() => {
    const p = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
    return p && p.healCooldown <= 0;
  }, null, { timeout: 30000 });
  await pause(); const treated = await native();
  same('Ordinary healing checkpoints preserve the same native instance', treated.instance, beforeTreatment.instance);
  same('The healed checkpoint contains the spent charge, not the previous reload receipt', treated.player.medicomps, 0);
  await screenshot('06-native-treatment-complete.png');

  step('Suspend and fully reload the same healed reconnaissance');
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  const saved = await snapshot(), savedBytes = await durable();
  report.traces.push({ session: 'before-reload', trace: await page.evaluate(() => window.__planetaryCampMedicalQaV1.trace) });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const reloaded = await snapshot();
  same('Full reload preserves the complete cargo ledger', reloaded.cargo, saved.cargo);
  same('Full reload preserves the regional journal and exact checkpoint', reloaded.journal, saved.journal);
  same('Loading causes no primary rewrite', await durable(), savedBytes);
  await openField(); const restored = await native();
  same('The same sortie restores healed health, spent charge and native position',
    [restored.identity.runId, restored.player.health, restored.player.medicomps, restored.player.x, restored.player.y],
    [runId, treated.player.health, 0, treated.player.x, treated.player.y]);
  await pause(); await openCamp();
  same('The regional reserve survives page reload', medicalStored(await snapshot()), reserveBeforeTreatment);
  await screenshot('07-reloaded-medical-reserve.png'); await closeCamp();

  step('Abandon natively, then revisit the same reserve by the other route');
  const beforeAbandon = await snapshot();
  await page.getByRole('button', { name: 'Interrompre la reconnaissance', exact: true }).click();
  await page.locator('[data-planetary-expedition-v1="report"]').waitFor();
  await page.locator('[data-planetary-report-v1]').click();
  await page.waitForFunction(() => window.__planetaryCampMedicalQaV1.snapshot().journal.active === null);
  const abandoned = await snapshot(); observe('Native abandonment', abandoned);
  check('Native abandonment closes the actual sortie', abandoned.journal.lastReturn?.runId === runId &&
    abandoned.journal.lastReturn.outcome === 'abandoned' && abandoned.cargo.active === null);
  same('Abandonment preserves both medical and Wolf regional stores',
    abandoned.cargo.camps[REGION], beforeAbandon.cargo.camps[REGION]);
  same('Abandonment grants no central Wolf refill', abandoned.central, beforeAbandon.central);
  same('No successful extraction is invented', abandoned.journal.bodies[BODY].regions[REGION].extractions, 1);
  check('The production dossier displays the regional medical reserve',
    (await page.locator('[data-planetary-camp-medical-stock-v1]').innerText()).includes(String(reserveBeforeTreatment)));
  for (const gearId of [S, C]) same('The empty central stock leaves the next manifest at zero for ' + gearId,
    await page.locator('[data-planetary-camp-load-v1="' + gearId + '"]').inputValue(), '0');
  await page.locator('[data-planetary-route-v1="high"]').click();
  const revisiting = await snapshot();
  check('High route opens a different sortie in the same region', revisiting.journal.active.runId !== runId &&
    revisiting.journal.active.routeId === 'high' && revisiting.journal.active.regionId === REGION);
  same('Both routes share the exact same regional store', revisiting.cargo.camps[REGION], abandoned.cargo.camps[REGION]);
  same('The empty high-route manifest makes no extra central debit', revisiting.central, abandoned.central);
  await openField(); await walkToCamp('High route'); await openCamp();
  same('A new departure receives the existing native armour allocation', (await native()).player.medicomps, medicalMax);
  same('New-departure allocation does not consume or refill the regional reserve', medicalStored(await snapshot()), reserveBeforeTreatment);
  check('A full native Medicomp cannot withdraw the previously stored reserve', await action('reload', M).isDisabled());
  await medicalTransfer('deposit'); await medicalTransfer('reload');
  same('Cross-route round trip leaves the original reserve unchanged', medicalStored(await snapshot()), reserveBeforeTreatment);
  check('Full capacity still blocks another recharge while stock remains', reserveBeforeTreatment > 0 && await action('reload', M).isDisabled());
  await screenshot('08-high-route-shared-medical-reserve.png'); await closeCamp();
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  report.traces.push({ session: 'after-reload-high-route', trace: await page.evaluate(() => window.__planetaryCampMedicalQaV1.trace) });
  report.finalDurableSha256 = hash(await durable());
  check('No JavaScript exception occurred in the native interactions', report.errors.length === 0);
  check('Every requested original resource loaded', report.missingAssets.length === 0);
  check('No browser console error occurred', report.consoleErrors.length === 0);
  check('No browser request failed', report.requestFailures.length === 0);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error.stack ?? error); console.error(report.failure);
  if (page && !page.isClosed()) {
    report.failureState = await snapshot().catch(() => null); report.failureNative = await native().catch(() => null);
    report.failureText = await page.locator('body').innerText().catch(() => null);
    report.traces.push({ session: 'failure', trace: await page.evaluate(() => window.__planetaryCampMedicalQaV1?.trace ?? []).catch(() => []) });
    report.treatmentPhases = await page.evaluate(() => window.__campMedicalPhaseReadings ?? []).catch(() => []);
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
console.log('Camp medical browser report: ' + path.join(out, 'report.json'));
if (report.status !== 'passed') process.exitCode = 1;
