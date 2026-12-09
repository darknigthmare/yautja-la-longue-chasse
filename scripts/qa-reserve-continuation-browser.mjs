/** Real reserve components and campaign writer. Virtual standard gamepads cover
 * input routing only; no physical controller or production performance claim. */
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
import { reserveRescueCampaignV1, playReserveRescueInjuryV1 } from '../tests/helpers/reserve-rescue-campaign-v1.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.resolve(process.env.RESERVE_CONTINUATION_QA_OUTPUT ?? path.join(root, 'outputs/reserve-hunt-continuation-v3'));
await fs.mkdir(out, { recursive: true });
const campaign = reserveRescueCampaignV1(homeworldSceneSsrV78(root));
const checkpoint = playReserveRescueInjuryV1(campaign);
await fs.writeFile(path.join(out, 'played-injury.json'), JSON.stringify({ scope: 'Established Elite fixture; the writer plays every subsequent injury and capture.',
  commands: campaign.game.commands, checkpoint }, null, 2));
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-hunt-v2.fixture.tsx'], bundle: true, write: false,
  outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
  } }] });
await stopBundler();
const files = new Map(bundle.outputFiles.map(file => ['/' + path.basename(file.path), file.contents]));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserves · Secours et commandes</title><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const publicRoot = path.join(root, 'public');
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (files.has(pathname)) { response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] }); response.end(files.get(pathname)); return; }
  const file = path.resolve(publicRoot, '.' + pathname);
  if (!pathname.startsWith('/game/') || !file.startsWith(publicRoot + path.sep)) { response.writeHead(404); response.end(); return; }
  try { const bytes = await fs.readFile(file); response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }); response.end(bytes); }
  catch { response.writeHead(404); response.end('Missing native asset'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}), headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
const checks = [], errors = [], missing = [], metrics = [], sourceHashes = {};
for (const name of ['scripts/qa-reserve-continuation-browser.mjs', 'scripts/lib/qa-reserve-deployment-browser-v1.mjs', 'tests/helpers/reserve-rescue-campaign-v1.mjs',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^app\/game\/(?:systems\/)?[Rr]eserveHunt/.test(name) || /^tests\/(?:browser|helpers)\/reserve-hunt/.test(name))]) {
  sourceHashes[name] = createHash('sha256').update(await fs.readFile(path.join(root, name))).digest('hex');
}
const check = (name, value) => { assert.ok(value, name); checks.push(name); console.log('PASS ' + name); };
let context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
let page;
async function openPage(seed = null) {
  const next = await context.newPage();
  next.on('pageerror', error => errors.push(error.message));
  next.on('response', response => { if (response.status() >= 400) missing.push({ url: response.url(), status: response.status() }); });
  await next.addInitScript(saved => {
    window.__qaPads = []; window.__qaPadPolls = 0;
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => { window.__qaPadPolls++; return window.__qaPads; } });
    if (saved && !localStorage.getItem('reserve-qa')) localStorage.setItem('reserve-qa', saved);
  }, seed ? JSON.stringify(seed) : null);
  return next;
}
const field = () => page.locator('[data-reserve-managed-field]');
const state = () => field().evaluate(node => ({ ...node.dataset }));
const waitState = (key, value) => page.waitForFunction(({ key, value }) => document.querySelector('[data-reserve-managed-field]')?.dataset[key] === value, { key, value });
const resume = async () => {
  const name = (await state()).fieldDeploymentActive === 'true' ? 'Continuer le déploiement' : 'Reprendre la chasse';
  await page.getByRole('button', { name, exact: true }).click({ timeout: 30000 });
  await waitState('fieldPaused', 'false');
};
const pause = async () => { await page.keyboard.press('Escape'); await waitState('fieldPaused', 'true'); };
const pad = async (id, index = 0, held = []) => {
  const polls = await page.evaluate(({ id, index, held }) => {
    window.__qaPads = id ? [{ id, index, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, n) => ({ pressed: held.includes(n), touched: held.includes(n), value: held.includes(n) ? 1 : 0 })) }] : [];
    return window.__qaPadPolls;
  }, { id, index, held });
  await page.waitForFunction(count => window.__qaPadPolls >= count + 2, polls);
};
const button = async (index, pressed) => {
  const polls = await page.evaluate(({ index, pressed }) => { window.__qaPads[0].buttons[index] = { pressed, touched: pressed, value: pressed ? 1 : 0 }; return window.__qaPadPolls; }, { index, pressed });
  await page.waitForFunction(count => window.__qaPadPolls > count, polls);
};
const padPress = async index => { await button(index, true); await page.waitForTimeout(70); await button(index, false); await page.waitForTimeout(70); };
const resize = (width, height) => page.setViewportSize({ width, height });
let down = new Set(), lastInput = {};
async function apply(input = {}) {
  const desired = new Set();
  if (input.move < 0) desired.add('ArrowLeft'); if (input.move > 0) desired.add('ArrowRight');
  if (input.moveY < 0) desired.add('ArrowUp'); if (input.moveY > 0) desired.add('ArrowDown');
  if (input.jump) desired.add('Space'); if (input.interact || input.capture || input.extract) desired.add('KeyE');
  for (const key of down) if (!desired.has(key)) await page.keyboard.up(key);
  for (const key of desired) if (!down.has(key)) await page.keyboard.down(key);
  down = desired; lastInput = { ...input, interact: desired.has('KeyE'), jump: desired.has('Space') };
}
try {
  page = await openPage();
  await page.goto(url + '?crew=1&controls=1', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /Réserve.*Vharuun/i }).waitFor();
  await page.bringToFront(); await page.getByRole('heading', { name: /Réserve.*Vharuun/i }).click();
  const stasis = page.locator('nav[aria-label="Étapes de préparation"] button').nth(1);
  await pad('Reserve QA A'); await stasis.focus(); await padPress(2);
  await page.getByRole('button', { name: 'Marché des caissons →', exact: true }).waitFor({ timeout: 5000 });
  check('Preparation confirmation follows the remapped X / Square button', await page.getByRole('button', { name: 'Marché des caissons →', exact: true }).isVisible());
  await page.getByRole('button', { name: 'Marché des caissons →', exact: true }).click();
  await page.getByRole('button', { name: /Acquérir ·/ }).first().click();
  await page.getByRole('button', { name: '← Soute de stase' }).click();
  await page.getByRole('button', { name: 'Ajouter à la chasse' }).click();
  await page.locator('nav[aria-label="Étapes de préparation"] button').nth(3).click();
  await page.getByRole('button', { name: /^Armement neutralisé/ }).click();
  await page.locator('nav[aria-label="Étapes de préparation"] button').nth(4).click();
  await page.getByLabel('Avance accordée aux proies').selectOption('0');
  await page.getByRole('button', { name: /^Chasse sans restriction/ }).click();
  await page.getByRole('button', { name: 'Préparer le départ →' }).click();
  await page.getByRole('button', { name: /Engager la chasse/ }).click();
  await page.locator('[data-reserve-deployment-v1]').waitFor();
  const departure = await page.evaluate(() => ({ runId: window.__reserveQa.save.reserveHuntV1.active.runId,
    manifest: window.__reserveQa.save.reserveHuntV1.active.deploymentV1, traceIndex: window.__commandTrace.length }));
  // Keep this explicit skip regression alongside the complete native airdrops
  // in the hybrid and intake journeys. Both paths use only the real UI.
  await waitForReserveDeploymentPauseV1(page, { skip: true });
  await resume(); await waitState('fieldPhase', 'hunt');
  const deployed = await page.evaluate(start => ({ field: window.__reserveQa.save.reserveHuntV1.active,
    skips: window.__commandTrace.slice(start).filter(entry => entry.command.type === 'deployment-skip') }), departure.traceIndex);
  check('The official deployment skip is confirmed once with the same run and frozen manifest',
    deployed.skips.length === 1 && deployed.skips[0].persisted && deployed.field.runId === departure.runId &&
    JSON.stringify(deployed.field.deploymentV1) === JSON.stringify(departure.manifest) &&
    deployed.field.tick >= departure.manifest.readyTick && deployed.field.phase === 'hunt');
  const rules = await page.evaluate(() => window.__reserveQa.save.reserveHuntV1.active.hybrid);
  check('The actual console freezes all-sector habitat v3, canopy and rescue rules together', rules.habitat.version === 3 && rules.canopy.version === 1 && rules.rescue.version === 1);
  // Resume and deployment handoff intentionally disarm held gamepad inputs.
  // Observe neutral input during real advancing physics ticks before making
  // a fresh press; menu polling alone does not prove the field has re-armed.
  const neutralTick = Number((await state()).fieldTick);
  await pad('Reserve QA A');
  await page.waitForFunction(tick => {
    const field = document.querySelector('[data-reserve-managed-field]')?.dataset;
    return field?.fieldPaused === 'false' && field.fieldDeploymentActive === 'false'
      && field.fieldPhase === 'hunt' && Number(field.fieldTick) >= tick + 2;
  }, neutralTick, { timeout: 5000 });
  await padPress(2);
  check('The remapped gamepad button produces a real jump', Number((await state()).fieldZ) > 0);
  check('The jump prompt displays the configured gamepad button', (await page.locator('[data-control-prompt="jump"]').textContent()).includes('X / Carré'));
  check('The last input modality becomes gamepad', (await state()).inputModality === 'gamepad');
  await page.screenshot({ path: path.join(out, '01-remapped-gamepad.png') });
  await pad('Reserve QA B', 1, [7]);
  check('Replacing the active gamepad suspends the hunt', (await state()).fieldPaused === 'true');
  const switchTrace = await page.evaluate(() => window.__commandTrace.length);
  await resume(); await page.waitForTimeout(160); await pause();
  const heldFrames = await page.evaluate(start => window.__commandTrace.slice(start).flatMap(entry => entry.command.frames ?? []), switchTrace);
  check('A held attack on the replacement pad does not become an action', heldFrames.length > 0 && heldFrames.every(input => !input.attack));
  await pad('Reserve QA B', 1); await resume(); await padPress(9);
  check('The configured Start button opens the pause', (await state()).fieldPaused === 'true');
  await padPress(9); await waitState('fieldPaused', 'false');
  check('The configured Start button resumes without a leaked attack', (await state()).fieldPaused === 'false');
  await pad(null); await waitState('fieldPaused', 'true'); await resume();
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(120); await page.keyboard.up('ArrowRight');
  const blurred = await page.evaluate(() => {
    const visible = Number(document.querySelector('[data-reserve-managed-field]').dataset.fieldTick);
    const before = JSON.parse(localStorage.getItem('reserve-qa')).reserveHuntV1.active.tick;
    window.dispatchEvent(new Event('blur'));
    const after = JSON.parse(localStorage.getItem('reserve-qa')).reserveHuntV1.active.tick;
    return { visible, before, after };
  });
  check('Focus loss flushes pending movement through the real writer', blurred.after >= blurred.visible && blurred.after > blurred.before);
  await waitState('fieldPaused', 'true');
  const duplicate = await page.evaluate(() => {
    const before = window.__commandTrace.length;
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    window.dispatchEvent(new Event('blur'));
    return window.__commandTrace.length === before;
  });
  check('Repeated suspension events do not duplicate a saved command', duplicate);
  await resume(); await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(120); await page.keyboard.up('ArrowLeft');
  const rejected = await page.evaluate(() => {
    const bytes = localStorage.getItem('reserve-qa'); window.__rejectNext = true; window.dispatchEvent(new Event('blur'));
    const command = window.__commandTrace.at(-1), count = window.__commandTrace.length;
    window.dispatchEvent(new PageTransitionEvent('pagehide')); window.dispatchEvent(new Event('blur'));
    return { before: bytes, after: localStorage.getItem('reserve-qa'), command, noRetry: window.__commandTrace.length === count };
  });
  check('A refused blur write preserves the last durable campaign', rejected.before === rejected.after && !rejected.command.persisted);
  check('Pagehide does not silently retry a refused write', rejected.noRetry);
  await page.getByRole('button', { name: 'Réessayer et reprendre', exact: true }).click();
  const retried = await page.evaluate(id => window.__commandTrace.find(entry => entry.persisted && entry.command.commandId === id), rejected.command.command.commandId);
  check('The explicit retry replays exactly the refused command', JSON.stringify(retried?.command) === JSON.stringify(rejected.command.command));
  await pause(); const bytes = await page.evaluate(() => localStorage.getItem('reserve-qa'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!window.__reserveQa?.save.reserveHuntV1?.active);
  check('Reload retains the exact final field checkpoint', JSON.stringify((await page.evaluate(() => window.__reserveQa.save.reserveHuntV1.active))) === JSON.stringify(JSON.parse(bytes).reserveHuntV1.active));

  await context.close(); context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page = await openPage(checkpoint); down = new Set(); lastInput = {};
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre la chasse', exact: true }).waitFor();
  await page.getByRole('tab', { name: 'Territoire', exact: true }).click();
  const rescueCap = page.locator('[data-map-rescue="karhek"]');
  check('The tactical map gives the downed ally a real sector destination', await rescueCap.isVisible());
  await rescueCap.click();
  check('Choosing the rescue cap keeps the casualty and player in their physical positions', await page.evaluate(seed => {
    const active = window.__reserveQa.save.reserveHuntV1.active;
    return active.player.x === seed.player.x && active.player.y === seed.player.y && active.supports[0].x === seed.supports[0].x;
  }, checkpoint.reserveHuntV1.active));
  await resume(); await page.locator('[data-reserve-rescue-hud]').waitFor();
  const metric = await page.evaluate(() => {
    const box = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
    return { width: innerWidth, height: innerHeight, hud: box('[data-reserve-rescue-hud]'), readout: box('[data-reserve-tactical-readout]'), button: box('[data-reserve-control="interact"]'), terrain: box('[data-reserve-terrain-viewport]') };
  }); metrics.push(metric);
  check('The mobile rescue panel stays inside the terrain and uses a 44px control', metric.hud.left >= 0 && metric.hud.right <= metric.width + 1 && metric.hud.top >= metric.terrain.top && metric.hud.bottom <= metric.terrain.bottom && metric.button.height >= 44 && metric.button.width >= 44);
  check('The rescue panel leaves the group readout unobstructed', metric.readout.top >= metric.hud.bottom);
  await page.screenshot({ path: path.join(out, '02-rescue-mobile.png') });
  const rescueButton = page.locator('[data-reserve-control="interact"]');
  const touchBox = await rescueButton.boundingBox(), touch = await context.newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: touchBox.x + touchBox.width / 2, y: touchBox.y + touchBox.height / 2 }] });
  await page.waitForFunction(() => Number(document.querySelector('[data-reserve-managed-field]').dataset.rescueProgress) >= 10);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await waitState('rescueProgress', '0');
  check('Releasing the rescue control interrupts rather than completing treatment', (await state()).rescueProgress === '0' && await page.locator('[data-support-status="down"]').count() === 1);
  await page.keyboard.down('KeyE');
  await page.waitForFunction(() => Number(document.querySelector('[data-reserve-managed-field]').dataset.rescueProgress) >= 15);
  const channel = await page.evaluate(() => {
    window.dispatchEvent(new Event('blur'));
    return JSON.parse(localStorage.getItem('reserve-qa')).reserveHuntV1.active;
  });
  await page.keyboard.up('KeyE');
  check('Partial rescue is written with the injured ally before reload', channel.hybrid.rescue.attempt.progress >= 15 && channel.supports[0].status === 'down');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!window.__reserveQa?.save.reserveHuntV1?.active);
  check('Reload restores the exact rescue attempt and patient', JSON.stringify(await page.evaluate(() => window.__reserveQa.save.reserveHuntV1.active)) === JSON.stringify(channel));
  await resume(); await page.keyboard.down('KeyE');
  await page.waitForFunction(() => document.querySelector('[data-support-id="karhek"]')?.dataset.supportEvacuating === 'true', null, { timeout: 10000 });
  await page.keyboard.up('KeyE');
  check('Completed stabilisation starts evacuation while the hunt continues', (await state()).fieldPhase === 'hunt');
  const casualtyPosition = checkpoint.reserveHuntV1.active.supports[0];
  await pause();
  const recovering = await page.evaluate(() => window.__reserveQa.save.reserveHuntV1.active);
  check('Stabilisation restores only one fifth of health and preserves the same individual', recovering.supports[0].id === casualtyPosition.id && recovering.supports[0].hp <= Math.ceil(recovering.supports[0].maxHealth * .2) && recovering.supports[0].hp > 0);
  check('The ally begins a real route rather than being teleported aboard', recovering.supports[0].status === 'active' && recovering.hybrid.actors.karhek.sceneId === checkpoint.reserveHuntV1.active.hybrid.actors.karhek.sceneId);
  await page.getByRole('tab', { name: 'Territoire', exact: true }).click();
  check('The map distinguishes evacuation from combat and holding position', (await page.locator('[data-map-support="karhek"]').textContent()).includes('Rejoint la navette'));
  await resize(1440, 900); await page.screenshot({ path: path.join(out, '04-rescue-route-desktop.png') });
  await resume(); await page.screenshot({ path: path.join(out, '03-physical-retreat.png') });
  await page.waitForFunction(() => window.__reserveQa.save.reserveHuntV1.active.supports[0].status === 'extracted', null, { timeout: 60000 });
  check('The rescued ally physically reaches the shuttle while the hunt continues', await page.evaluate(() => {
    const field = window.__reserveQa.save.reserveHuntV1.active;
    return field.supports[0].status === 'extracted' && field.hybrid.actors.karhek.sceneId === 'vharuun-landing' && field.phase === 'hunt';
  }));
  const routeStart = Date.now();
  while (Date.now() - routeStart < 60000) {
    if (await page.evaluate(() => window.__reserveQa.view.phase === 'debrief')) break;
    const s = await state();
    if (s.fieldPhase === 'extraction' || s.fieldPhase === 'returned') { await apply(); await page.waitForTimeout(100); continue; }
    if (s.fieldPaused === 'true') throw new Error('Unexpected pause during player return');
    const input = await page.evaluate(previous => window.__pilot('return', previous), lastInput);
    await apply(input); await page.waitForTimeout(40);
  }
  await apply();
  check('The player returns and settles the same rescued companion', await page.evaluate(() => window.__reserveQa.view.phase === 'debrief' && !window.__reserveQa.view.state.history.at(-1).missingAllyIds.includes('karhek')));
  const settled = await page.evaluate(() => ({ save: window.__reserveQa.save, result: window.__reserveQa.view.state.history.at(-1) }));
  check('The report still records the injury for subsequent care', settled.result.injuredSupportIds.includes('karhek'));
  await page.screenshot({ path: path.join(out, '05-rescue-debrief.png') });
  check('No browser exceptions in the continuation recipe', errors.length === 0);
  check('Every requested native image is present', missing.length === 0);
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({ scope: 'Real components, simulation, writer and parser in isolated established campaigns; standard virtual gamepad, keyboard and touch events. No full production GameClient or physical gamepad qualification.',
    sourceHashes, checks, metrics, errors, missing, injury: { tick: checkpoint.reserveHuntV1.active.tick, commands: campaign.game.commands.length }, result: settled.result }, null, 2));
  console.log(JSON.stringify({ passed: checks.length, errors, missing }));
} catch (error) {
  await apply().catch(() => {});
  await fs.writeFile(path.join(out, 'failure.json'), JSON.stringify({ error: error.stack, checks, errors, missing, metrics,
    state: await state().catch(() => null), campaign: await page?.evaluate(() => window.__reserveQa).catch(() => null),
    input: await page?.evaluate(() => ({ focus: document.hasFocus(), hidden: document.hidden, active: { tag: document.activeElement?.tagName, role: document.activeElement?.getAttribute('role'), label: document.activeElement?.getAttribute('aria-label') }, pads: window.__qaPads })).catch(() => null) }, null, 2));
  await page?.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
  console.error(error); process.exitCode = 1;
} finally {
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
