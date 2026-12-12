/** Real Endgame and Reserve components, canonical save writer and native art.
 * This isolates those components; GameClient navigation is not mounted here.
 * Only initial played checkpoints and explicit storage faults are injected. */
import { chromium } from 'playwright-core';
import { build, stop as stopBundler } from 'esbuild';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { waitForReserveDeploymentPauseV1 } from './lib/qa-reserve-deployment-browser-v1.mjs';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1, RESERVE_INTAKE_FIXTURE_V1 } from '../tests/helpers/reserve-intake-campaign-v1.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.resolve(process.env.RESERVE_INTAKE_QA_OUTPUT ?? path.join(root, 'outputs/reserve-hunt-intake-v1'));
const startedAt = new Date().toISOString(), KEY = 'reserve-intake-qa-v1';
await fs.mkdir(out, { recursive: true });
const source = homeworldSceneSsrV78(root), campaign = reserveIntakeCampaignV1(source);
const ready = { save: campaign.beforeCapture, commands: structuredClone(campaign.game.commands), foundation: campaign.game.foundation };
campaign.capture();
const pending = { save: campaign.restored(), commands: structuredClone(campaign.game.commands), foundation: campaign.game.foundation };
const fullCampaign = reserveIntakeCampaignV1(source); fullCampaign.fillStasis(); fullCampaign.capture();
const full = { save: fullCampaign.restored(), commands: fullCampaign.game.commands, foundation: fullCampaign.game.foundation };
await fs.writeFile(path.join(out, 'played-checkpoints.json'), JSON.stringify({ fixture: RESERVE_INTAKE_FIXTURE_V1,
  scope: 'Established prerequisites are explicit. Ship acquisition, capture and stock preparation use real reducers, writer and import. No supplied Reserve ship context.',
  ready, pending, full }, null, 2));
console.log('PLAYED V161 acquisition, pending source capture and 16 occupied stasis positions');

const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-intake-v1.fixture.tsx'], bundle: true, write: false,
  outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  external: ['/game/*'],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
  } }] });
await stopBundler();
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceHashes = {}, assetHashes = {}, bundleHashes = {};
for (const name of new Set(['scripts/qa-reserve-intake-browser.mjs', 'scripts/lib/qa-reserve-deployment-browser-v1.mjs', 'tests/helpers/reserve-intake-campaign-v1.mjs',
  'tests/helpers/homeworld-scene-ssr-v78.mjs', 'package.json', 'package-lock.json', 'tsconfig.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) {
  sourceHashes[name] = hash(await fs.readFile(path.join(root, name)));
}
const bundled = new Map(bundle.outputFiles.map(file => {
  const name = '/' + path.basename(file.path); bundleHashes[name] = hash(file.contents); return [name, file.contents];
}));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserve · Capture et stase</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8;font-family:var(--font-body)}button,input,select{font:inherit}button{cursor:pointer}button:disabled{cursor:default}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const publicRoot = path.join(root, 'public'), changedAssets = [];
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (bundled.has(pathname)) { response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] }); response.end(bundled.get(pathname)); return; }
  const file = path.resolve(publicRoot, '.' + pathname);
  if (!pathname.startsWith('/game/') || !file.startsWith(publicRoot + path.sep)) { response.writeHead(404); response.end(); return; }
  try {
    const bytes = await fs.readFile(file), digest = hash(bytes);
    if (assetHashes[pathname] && assetHashes[pathname] !== digest) changedAssets.push(pathname);
    assetHashes[pathname] ??= digest;
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }); response.end(bytes);
  } catch { response.writeHead(404); response.end('Missing native asset'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const shared = await fs.statfs('/dev/shm').catch(() => null);
const sharedAvailableBytes = shared ? shared.bavail * shared.bsize : null;
const useSharedMemory = sharedAvailableBytes !== null && sharedAvailableBytes >= 256 * 1024 * 1024;
const browser = await chromium.launch({ ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}),
  ...(useSharedMemory ? { ignoreDefaultArgs: ['--disable-dev-shm-usage'] } : {}),
  headless: true, args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
const browserVersion = browser.version();
const checks = [], errors = [], missing = [], receipts = [], screenshots = [];
const check = (name, value) => { assert.ok(value, name); checks.push(name); console.log('PASS ' + name); };
let context, page, scenario, trace = [], down = new Set(), lastInput = {}, failure = null;
const read = () => page.evaluate(() => window.__reserveIntakeQa);
async function open(name, checkpoint, viewport) {
  scenario = name; trace = []; down = new Set(); lastInput = {};
  context = await browser.newContext({ viewport, hasTouch: viewport.width < 600 }); page = await context.newPage();
  page.on('pageerror', error => errors.push({ scenario: name, error: error.message }));
  page.on('response', response => { if (response.status() >= 400) missing.push({ scenario: name, url: response.url(), status: response.status() }); });
  await page.addInitScript(({ key, saved }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, saved); }, { key: KEY, saved: JSON.stringify(checkpoint) });
  await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForFunction(() => !!window.__reserveIntakeQa);
  assert.deepEqual((await read()).save, checkpoint);
  check(name + ': the played checkpoint reopens unchanged', true);
}
async function screenshot(name, locator) {
  if (locator) await locator.scrollIntoViewIfNeeded();
  const file = name + '.png'; await page.screenshot({ path: path.join(out, file) }); screenshots.push(file);
}
async function reload() {
  trace.push(...await page.evaluate(() => window.__reserveIntakeTrace ?? []));
  const before = (await read()).save;
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForFunction(() => !!window.__reserveIntakeQa);
  assert.deepEqual((await read()).save, before);
}
async function close() {
  trace.push(...await page.evaluate(() => window.__reserveIntakeTrace ?? []));
  receipts.push({ scenario, trace, finalSave: (await read()).save,
    primary: await page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY) });
  await context.close(); context = null; page = null;
}
const fieldState = () => page.evaluate(() => {
  const node = document.querySelector('[data-reserve-managed-field]');
  return node ? { ...node.dataset } : { fieldPhase: window.__reserveIntakeQa.save.reserveHuntV1?.active?.phase };
});
async function resumeField() {
  await page.waitForFunction(() => {
    const field = document.querySelector('[data-reserve-managed-field]');
    if (!field) return false;
    if (field.dataset.fieldPaused === 'false') return true;
    const name = field.dataset.fieldDeploymentActive === 'true' ? 'Continuer le déploiement' : 'Reprendre la chasse';
    return [...field.querySelectorAll('button')].some(button => button.textContent.trim() === name && !button.disabled);
  }, null, { timeout: 30000 });
  const state = await fieldState();
  if (state.fieldPaused === 'true') {
    const name = state.fieldDeploymentActive === 'true' ? 'Continuer le déploiement' : 'Reprendre la chasse';
    try { await page.getByRole('button', { name, exact: true }).click({ timeout: 3000 }); }
    catch (error) {
      // Resource readiness may have resumed a new departure before the click.
      if ((await fieldState()).fieldPaused !== 'false') throw error;
    }
  }
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'false');
}
async function apply(input = {}) {
  const desired = new Set();
  if (input.move < 0) desired.add('ArrowLeft'); if (input.move > 0) desired.add('ArrowRight');
  if (input.moveY < 0) desired.add('ArrowUp'); if (input.moveY > 0) desired.add('ArrowDown');
  if (input.jump) desired.add('Space'); if (input.interact || input.capture || input.extract) desired.add('KeyE');
  if (input.attack === 'stun') desired.add('KeyJ');
  for (const key of down) if (!desired.has(key)) await page.keyboard.up(key);
  for (const key of desired) if (!down.has(key)) await page.keyboard.down(key);
  down = desired; lastInput = { ...input };
}
async function drive(goal, stop, timeout = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const state = await fieldState();
    if (stop(state)) { await apply(); return; }
    assert.notEqual(state.fieldPhase, 'incapacitated', 'the real hunter survives the intended route');
    assert.equal(state.fieldPaused, 'false', 'the physical field stays active');
    await apply(await page.evaluate(({ goal, previous }) => window.__reserveIntakePilot(goal, previous), { goal, previous: lastInput }));
    await page.waitForTimeout(60);
  }
  await apply(); throw new Error('Physical route timed out: ' + JSON.stringify(await fieldState()));
}

try {
  await open('desktop-capture-and-recapture', ready.save, { width: 1440, height: 900 });
  await page.locator('[data-reserve-intake-start-v1="mission"]').click();
  await page.waitForFunction(() => !!window.__reserveIntakeQa.save.endgameV213?.captureIntakeV1?.active);
  const captureId = (await read()).save.endgameV213.captureIntakeV1.active.captureId;
  for (let turn = 0; turn < 40 && (await read()).save.endgameV213.capture?.view.phase === 'duel'; turn++) {
    const stage = page.locator('[data-endgame-encounter="capture"] [data-earth-duel-v208]');
    const cue = await stage.getAttribute('data-earth-duel-v208'), opening = await stage.getAttribute('data-opening');
    const key = opening === 'true' ? 'f' : { charge: 'g', guard: 'r', danger: 'Space', escape: 't' }[cue];
    assert(key, 'a visible cue determines the next gesture');
    const revision = (await read()).save.endgameV213.captureIntakeV1.revision;
    await stage.click({ position: { x: 8, y: 8 } }); await page.keyboard.press(key);
    await page.waitForFunction(revision => window.__reserveIntakeQa.save.endgameV213.captureIntakeV1.revision > revision, revision);
    if (turn === 1) {
      await reload();
      check('desktop: an unfinished source capture resumes with the same identity and transcript', (await read()).save.endgameV213.captureIntakeV1.active.captureId === captureId);
    }
  }
  check('desktop: real cue responses immobilize the living Cryostalker', (await read()).save.endgameV213.capture.view.phase === 'decision');
  // The reducer confirms the capture before the V7 throw reaches its target.
  // Observe the actual arriving mesh rather than sampling that transition's
  // first frame. This still fails if the living net never becomes visible.
  await page.locator('[data-endgame-encounter="capture"] [data-earth-duel-net]').waitFor({ state: 'visible', timeout: 5000 });
  check('desktop: the authored Cryostalker art and live net are visible together',
    await page.locator('[data-earth-duel-native-target="/game/sprites/cryostalker.webp"]').isVisible() && await page.locator('[data-earth-duel-net]').isVisible());
  await screenshot('desktop-capture-net', page.locator('[data-endgame-encounter="capture"]'));
  await page.locator('[data-earth-duel-v208]').click({ position: { x: 8, y: 8 } }); await page.keyboard.press('x');
  await page.waitForFunction(() => !!window.__reserveIntakeQa.view.intake.pending);
  check('desktop: securing the net produces one pending individual and no legacy hold entry',
    (await read()).view.intake.pending.captureId === captureId && (await read()).save.endgameV213.hold.length === 0 && (await read()).view.captives.length === 0);
  await screenshot('desktop-pending-capture', page.locator('[data-reserve-intake-v1]'));
  const beforeQuota = await page.evaluate(key => localStorage.getItem(key), KEY);
  await page.evaluate(() => { window.__reserveIntakeFault = 'quota-next'; });
  await page.locator('[data-reserve-intake-admit]').click();
  await page.locator('[data-reserve-write-retry]').waitFor({ state: 'visible' });
  check('desktop: a quota refusal preserves both the pending source and durable primary',
    await page.evaluate(key => localStorage.getItem(key), KEY) === beforeQuota && (await read()).view.intake.pending.captureId === captureId);
  check('desktop: admission stays disabled while the exact command awaits retry', await page.locator('[data-reserve-intake-admit]').isDisabled());
  await screenshot('desktop-admission-retry', page.locator('[data-reserve-write-retry]'));
  await page.locator('[data-reserve-write-retry]').click();
  await page.waitForFunction(() => window.__reserveIntakeQa.view.captives.length === 1 && !window.__reserveIntakeQa.view.intake.pending);
  const admittedTrace = (await page.evaluate(() => window.__reserveIntakeTrace)).filter(entry => entry.command.type === 'admit-capture');
  assert.equal(admittedTrace.length, 2); assert.deepEqual(admittedTrace[0].command, admittedTrace[1].command);
  check('desktop: the retry reuses the full command and admits the same individual exactly once',
    !admittedTrace[0].persisted && admittedTrace[1].persisted && (await read()).view.captives[0].id === captureId);
  await reload(); check('desktop: reload preserves the consumed source and its single stasis occupant',
    (await read()).save.endgameV213.captureIntakeV1.closedThrough === 1 && (await read()).view.captives.length === 1);
  await page.locator('[data-intake-qa-open-reserve]').click();
  await page.locator('nav[aria-label="Étapes de préparation"] button').nth(1).click();
  check('desktop: stasis identifies the source animal with its own Cryostalker profile', await page.getByText('Cryostalker de Nivalis-K · prise 1', { exact: true }).count() > 0);
  await screenshot('desktop-stasis-selection');
  await page.getByRole('button', { name: 'Ajouter à la chasse', exact: true }).click();
  await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
  await page.getByLabel('Avance accordée aux proies', { exact: true }).selectOption('0');
  await page.getByLabel('Secteur de largage des proies', { exact: true }).selectOption('near');
  await page.getByRole('button', { name: 'Préparer le départ →', exact: true }).click();
  await page.getByRole('button', { name: /^Engager la chasse/ }).click();
  await page.locator('[data-reserve-managed-field]').waitFor();
  check('desktop: the real deployment retains the captured identity under habitat-v4',
    (await read()).save.reserveHuntV1.active.prey[0].id === captureId && (await read()).save.reserveHuntV1.active.hybrid.habitat.version === 3);
  const departure = (await read()).save.reserveHuntV1.active;
  assert.ok(departure.deploymentV1, 'the new departure owns its real deployment timeline');
  // The recapture journey now observes the whole native deployment; the two
  // explicit skip cases remain covered by the hybrid/continuation recipes.
  await waitForReserveDeploymentPauseV1(page);
  await resumeField();
  await page.waitForFunction(({ runId, readyTick }) => {
    const field = document.querySelector('[data-reserve-managed-field]');
    const confirmed = window.__reserveIntakeQa.save.reserveHuntV1.active;
    return field?.dataset.runId === runId && field.dataset.fieldDeploymentActive === 'false'
      && field.dataset.fieldPhase === 'hunt' && field.dataset.fieldPaused === 'false'
      && Number(field.dataset.fieldTick) >= readyTick && confirmed?.runId === runId && confirmed.tick >= readyTick;
  }, { runId: departure.runId, readyTick: departure.deploymentV1.readyTick });
  assert.deepEqual((await read()).save.reserveHuntV1.active.deploymentV1, departure.deploymentV1,
    'the confirmed handoff preserves the original deployment manifest');
  await drive('capture', state => Number(state.fieldCaptured) === 1);
  await screenshot('desktop-field-recapture', page.locator('[data-reserve-managed-field]'));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('[data-reserve-managed-field]')?.dataset.fieldPaused === 'true');
  check('desktop: real keyboard movement, stun attacks and securing inputs recapture the same animal',
    (await read()).save.reserveHuntV1.active.prey[0].status === 'captured' && (await read()).save.reserveHuntV1.active.prey[0].id === captureId);
  await resumeField();
  await drive('return', state => state.fieldPhase === 'returned');
  await page.getByRole('button', { name: 'Archiver et préparer la prochaine chasse', exact: true }).waitFor();
  const returned = (await read()).save;
  check('desktop: physical return puts the original individual back in stasis with one recapture',
    returned.reserveHuntV1.captives.length === 1 && returned.reserveHuntV1.captives[0].id === captureId
      && returned.reserveHuntV1.captives[0].status === 'stasis' && returned.reserveHuntV1.captives[0].recaptures === 1
      && returned.reserveHuntV1.history.at(-1).capturedIds[0] === captureId);
  await screenshot('desktop-return-same-individual');
  await page.getByRole('button', { name: 'Archiver et préparer la prochaine chasse', exact: true }).click();
  await reload();
  check('desktop: archival and reload preserve one occupant and no pending source receipt',
    (await read()).save.reserveHuntV1.active === null && (await read()).view.captives.length === 1 && !(await read()).view.intake.pending);
  await close();

  await open('mobile-full-stasis', full.save, { width: 390, height: 844 });
  const waitingId = (await read()).view.intake.pending.captureId;
  check('mobile: sixteen real stock acquisitions leave the source capture waiting',
    (await read()).view.quote.stasisUsed === 16 && !(await read()).view.intake.pending.available);
  check('mobile: admission and a second intake capture are disabled with an explicit capacity reason',
    await page.locator('[data-reserve-intake-admit]').isDisabled() && await page.locator('[data-reserve-intake-start-v1="origin"]').isDisabled()
      && /pleine/i.test((await read()).view.intake.pending.reason));
  await screenshot('mobile-full-stasis-pending', page.locator('[data-reserve-intake-v1]'));
  check('mobile: the pending capture card fits the viewport without horizontal scrolling',
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await reload();
  check('mobile: reloading a full stasis retains the same pending capture and occupied capacity',
    (await read()).view.intake.pending.captureId === waitingId && (await read()).view.quote.stasisUsed === 16
      && await page.locator('[data-reserve-intake-admit]').isDisabled());
  await close();

  await open('desktop-readback-reconciliation', pending.save, { width: 1440, height: 900 });
  const pendingId = (await read()).view.intake.pending.captureId;
  await page.evaluate(() => { window.__reserveIntakeFault = 'readback-next'; });
  await page.locator('[data-reserve-intake-admit]').click(); await page.locator('[data-reserve-write-retry]').waitFor({ state: 'visible' });
  const durable = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
  const primaryWrites = await page.evaluate(key => window.__reserveIntakeWrites.filter(write => write.key === key).length, KEY);
  check('readback: the unconfirmed UI retains its pending source while the primary already contains one admitted individual',
    (await read()).view.intake.pending.captureId === pendingId && durable.reserveHuntV1.captives.length === 1
      && durable.reserveHuntV1.captives[0].id === pendingId && durable.endgameV213.captureIntakeV1.pending === null);
  await page.locator('[data-reserve-write-retry]').click();
  await page.waitForFunction(() => !window.__reserveIntakeQa.view.intake.pending);
  const retryTrace = await page.evaluate(() => window.__reserveIntakeTrace);
  assert.deepEqual(retryTrace[0].command, retryTrace[1].command);
  check('readback: exact retry confirms the existing primary without another write or duplicate',
    retryTrace[1].reconciliation === 'confirmed' && (await read()).view.captives.length === 1
      && await page.evaluate(key => window.__reserveIntakeWrites.filter(write => write.key === key).length, KEY) === primaryWrites);
  await close();
  check('All three browser scenarios complete without page exceptions', errors.length === 0);
  check('All requested native images and assets load', missing.length === 0);
  const changedSources = [];
  for (const [name, expected] of Object.entries(sourceHashes)) if (hash(await fs.readFile(path.join(root, name))) !== expected) changedSources.push(name);
  for (const [name, expected] of Object.entries(assetHashes)) if (hash(await fs.readFile(path.join(publicRoot, name.slice(1)))) !== expected) changedAssets.push(name);
  check('The executed sources and requested native assets remain unchanged during the run', changedSources.length === 0 && changedAssets.length === 0);
} catch (error) {
  failure = error;
  if (page) {
    await page.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
    const state = await read().catch(() => null);
    receipts.push({ scenario, failure: String(error), state, trace: [...trace, ...await page.evaluate(() => window.__reserveIntakeTrace ?? []).catch(() => [])] });
  }
} finally {
  if (context) await context.close();
  await browser.close(); await new Promise(resolve => server.close(resolve));
  await fs.writeFile(path.join(out, 'browser-receipts.json'), JSON.stringify(receipts, null, 2));
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(),
    status: failure ? 'failed' : 'passed', scope: 'Isolated production Endgame and Reserve components with real campaign persistence. Source capture uses the existing cue duel; Reserve recapture uses its physical field. GameClient navigation is not mounted.',
    fixture: RESERVE_INTAKE_FIXTURE_V1, browser: 'Chromium', browserVersion,
    sharedMemory: { mode: useSharedMemory ? 'dev-shm' : 'temporary-directory', availableBytesAtLaunch: sharedAvailableBytes },
    viewports: [{ width: 1440, height: 900 }, { width: 390, height: 844 }],
    checks, errors, missing, screenshots, sourceHashes, assetHashes, bundleHashes,
    failure: failure ? { message: failure.message, stack: failure.stack } : null }, null, 2));
}
if (failure) throw failure;
console.log('RESULT ' + path.join(out, 'report.json'));
