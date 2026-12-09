#!/usr/bin/env node
/** Real Chromium interaction QA for the cadet mentor slice. The fixture controls
 * RAF time for reproducible inputs; this is not a frame-rate benchmark.
 * Example: CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node scripts/qa-cadet-mentors-v25.mjs
 * Sparse checkout: add --git-assets to read the exact missing assets from HEAD.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { createCadetMentorQaCampaignV25 } from '../tests/fixtures/cadet-mentors-v25/campaign.mjs';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { cadetSparringSolutionV24 } from '../tests/helpers/cadet-sparring-v24.mjs';

const base = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const option = name => { const index = args.indexOf(name); return index < 0 ? undefined : args[index + 1]; };
const executable = option('--chromium') ?? process.env.CHROMIUM_EXECUTABLE_PATH;
if (!executable) throw new Error('Provide --chromium /path/to/chromium or CHROMIUM_EXECUTABLE_PATH. No browser is downloaded by this script.');
await fs.access(executable);
const output = path.resolve(base, option('--output') ?? 'tmp/qa-cadet-mentors-v25');
const useGitAssets = args.includes('--git-assets');
const execFileAsync = promisify(execFile);
const sourceCommit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: base })).stdout.trim();
const assetPromises = new Map(), assetManifest = new Map(), missingAssets = new Set();
const sha256 = content => createHash('sha256').update(content).digest('hex');
await fs.mkdir(output, { recursive: true });

async function readAsset(urlPath) {
  if (!/^\/game\//.test(urlPath) || urlPath.includes('..') || urlPath.includes('\0')) throw new Error('Unknown asset path');
  if (!assetPromises.has(urlPath)) assetPromises.set(urlPath, (async () => {
    const relative = `public${urlPath}`;
    let data, source = 'working-tree-public';
    try { data = await fs.readFile(path.join(base, relative)); }
    catch (error) {
      if (error.code !== 'ENOENT' || !useGitAssets) { missingAssets.add(relative); throw error; }
      const cache = path.join(output, 'asset-cache', sourceCommit, sha256(urlPath));
      try { data = await fs.readFile(cache); }
      catch {
        try {
          ({ stdout: data } = await execFileAsync('git', ['show', `${sourceCommit}:${relative}`], {
            cwd: base, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024,
          }));
          await fs.mkdir(path.dirname(cache), { recursive: true }); await fs.writeFile(cache, data);
        } catch (gitError) { missingAssets.add(relative); throw gitError; }
      }
      source = `git:${sourceCommit}`;
    }
    assetManifest.set(relative, { path: relative, source, bytes: data.length, sha256: sha256(data) });
    return data;
  })());
  return assetPromises.get(urlPath);
}

const campaign = createCadetMentorQaCampaignV25();
const fixtureFile = path.join(base, 'tests/fixtures/cadet-mentors-v25/fixture.tsx');
await build({ entryPoints: [fixtureFile], outfile: path.join(output, 'fixture.js'), bundle: true,
  format: 'iife', jsx: 'automatic', loader: { '.css': 'local-css' }, logLevel: 'silent' });
const html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
  'body{background:#091719;color:#e3eddf;font:14px system-ui;margin:20px}button{font:inherit}' +
  '.arena-fixture{max-width:640px;margin:auto}.campaign-fixture{max-width:1100px;margin:auto}' +
  '.quarters-fixture{position:relative;width:1800px;height:1100px;margin-top:30px;overflow:hidden}' +
  '</style><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script src="/fixture.js"></script>';
const server = http.createServer(async (req, res) => {
  try {
    const urlPath = new URL(req.url, 'http://127.0.0.1').pathname;
    if (urlPath === '/') { res.setHeader('content-type', 'text/html'); res.end(html); return; }
    if (urlPath === '/ready.json') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(campaign)); return; }
    if (urlPath === '/favicon.ico') { res.statusCode = 204; res.end(); return; }
    const isBundle = urlPath === '/fixture.js' || urlPath === '/fixture.css';
    res.setHeader('content-type', urlPath.endsWith('.js') ? 'text/javascript' : urlPath.endsWith('.css') ? 'text/css' :
      urlPath.endsWith('.svg') ? 'image/svg+xml' : urlPath.endsWith('.webp') ? 'image/webp' : 'image/png');
    res.end(isBundle ? await fs.readFile(path.join(output, urlPath)) : await readAsset(urlPath));
  } catch { res.statusCode = 404; res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
const errors = [], networkErrors = [], checks = [], screenshots = [], screenshotMetadata = [];
try {
  browser = await chromium.launch({ executablePath: executable, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 720, height: 980 }, hasTouch: true });
  const cdp = await page.context().newCDPSession(page);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) networkErrors.push({ url: response.url(), status: response.status() }); });
  page.on('requestfailed', request => networkErrors.push({ url: request.url(), failure: request.failure()?.errorText }));
  const engine = homeworldSceneSsrV78(base).load('app/game/systems/cadetSparringV24.ts');
  const residence = homeworldSceneSsrV78(base).load('app/game/systems/companionResidence.ts');
  const url = `http://127.0.0.1:${server.address().port}/`;
  const attr = name => page.locator('[data-cadet-sparring-v24]').getAttribute(name);
  const playerX = async () => Number(await page.locator('[data-sparring-player-x]').getAttribute('data-sparring-player-x'));
  const tick = async count => {
    // Let React commit effects before advancing the controlled simulation clock.
    await page.waitForTimeout(30);
    const callbacks = await page.evaluate(n => window.__cadetMentorQa.advance(n), count);
    await page.waitForTimeout(15); return callbacks;
  };
  const start = async () => {
    const before = await attr('data-sparring-tick');
    await page.locator('[data-sparring-start]').click();
    await page.waitForFunction(() => window.__cadetMentorQa.pending() > 0, undefined, { polling: 10 });
    assert.ok(await tick(1) > 0, 'the first RAF callback is installed before replay starts');
    assert.equal(await attr('data-sparring-tick'), before, 'first RAF callback primes the clock without consuming an input');
  };
  const select = async (id, mentor) => {
    const previous = await attr('data-sparring-session');
    await page.evaluate(([id, mentor]) => window.__cadetMentorQa.select(id, mentor), [id, mentor]);
    await page.waitForFunction(previous => document.querySelector('[data-cadet-sparring-v24]')?.getAttribute('data-sparring-session') !== previous, previous);
    await page.locator(`[data-cadet-sparring-v24="${id}"][data-sparring-mentor="${mentor}"]`).waitFor();
  };
  const screenshot = async (name, locator) => {
    await page.waitForLoadState('networkidle', { timeout: 120000 });
    const file = path.join(output, name);
    if (locator) await locator.screenshot({ path: file }); else await page.screenshot({ path: file, fullPage: true });
    screenshots.push(file);
    const png = await fs.readFile(file);
    screenshotMetadata.push({ path: file, viewport: page.viewportSize(), width: png.readUInt32BE(16), height: png.readUInt32BE(20), sha256: sha256(png) });
  };
  const playSolution = async id => {
    const { tape, state } = cadetSparringSolutionV24(engine, id);
    let held = new Set();
    for (const segment of tape) {
      const desired = new Set([...(segment.x < 0 ? ['ArrowLeft'] : segment.x > 0 ? ['ArrowRight'] : []),
        ...(segment.y < 0 ? ['ArrowUp'] : segment.y > 0 ? ['ArrowDown'] : []), ...(segment.action ? ['KeyE'] : [])]);
      for (const key of held) if (!desired.has(key)) await page.keyboard.up(key);
      for (const key of desired) if (!held.has(key)) await page.keyboard.down(key);
      held = desired; await tick(segment.frames);
    }
    for (const key of held) await page.keyboard.up(key);
    assert.equal(await attr('data-sparring-status'), 'success', `${id}: all physical objectives complete`);
    assert.equal(Number(await attr('data-sparring-tick')), state.tick, `${id}: UI matches deterministic engine ticks`);
  };
  const open = async mode => {
    await page.goto(url + (mode === 'panel' ? '?mode=panel' : ''), { timeout: 120000 });
    await page.waitForFunction(() => window.__cadetMentorQa?.ready === true);
  };
  await open('arena');
  await start(); await page.keyboard.down('ArrowRight'); await tick(10);
  const x = await playerX(); assert.equal(x, 120);
  await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await tick(15);
  assert.equal(await attr('data-sparring-paused'), 'yes'); assert.equal(await playerX(), x);
  await page.keyboard.up('ArrowRight'); await start(); await tick(10);
  assert.equal(await playerX(), x); checks.push('Keyboard movement and blur pause clear held controls.');
  await page.locator('#outside').click(); await tick(10);
  assert.equal(await attr('data-sparring-paused'), 'yes'); assert.equal(await playerX(), x);
  checks.push('Native focus leaving the controls pauses the arena.');
  await page.evaluate(() => window.__cadetMentorQa.setEnabled(false)); await tick(10);
  const stopped = await attr('data-sparring-tick');
  await page.evaluate(() => window.__cadetMentorQa.setEnabled(true)); await tick(10);
  assert.equal(await attr('data-sparring-tick'), stopped); checks.push('Station re-enabling requires explicit resume.');
  await page.locator('[data-sparring-restart]').click(); assert.equal(await attr('data-sparring-tick'), '0');

  for (const mentor of ['lance-fendue', 'ash-scar']) for (const id of ['cadet-sable', 'cadet-cendre']) {
    await select(id, mentor);
    assert.ok((await page.locator('[data-sparring-coaching]').innerText()).length > 20);
    if (id === 'cadet-sable') {
      await page.setViewportSize({ width: 980, height: 1000 }); await screenshot(`${mentor}-desktop.png`, page.locator('[data-cadet-sparring-v24]'));
      await page.setViewportSize({ width: 390, height: 844 }); await screenshot(`${mentor}-mobile.png`, page.locator('[data-cadet-sparring-v24]'));
      await page.setViewportSize({ width: 720, height: 980 });
    }
    await start(); await playSolution(id);
    if (id === 'cadet-sable') {
      for (const fault of ['reject', 'throw']) {
        await page.evaluate(fault => { window.__cadetMentorQa.writer = fault; }, fault);
        await page.locator('[data-sparring-submit]').click();
        assert.equal(await page.locator('[data-sparring-submit]').isEnabled(), true, 'failed writer keeps retry');
      }
      await page.evaluate(() => { window.__cadetMentorQa.writer = 'accept'; });
    }
    await page.locator('[data-sparring-submit]').click(); assert.equal(await page.locator('[data-sparring-submit]').isDisabled(), true);
    const received = await page.evaluate(() => window.__cadetMentorQa.received.at(-1));
    assert.equal(engine.replayCadetSparringV24(id, received)?.status, 'success');
    checks.push(`${id} + ${mentor}: physical keyboard route, matching ticks, successful replay and writer acknowledgement.`);
  }
  await select('cadet-cendre', 'ash-scar'); await page.setViewportSize({ width: 390, height: 844 }); await start();
  const box = await page.locator('[data-sparring-control="right"]').boundingBox();
  const touch = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] }); await tick(5);
  assert.equal(await playerX(), 100, 'native touch drives pointer capture');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await tick(5);
  assert.equal(await playerX(), 100, 'touch release clears direction');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...touch, id: 2 }] }); await tick(3);
  assert.equal(await playerX(), 112);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await tick(5);
  assert.equal(await playerX(), 112, 'touch cancel clears direction');
  checks.push('Native CDP touch movement, release and cancellation at 390px.');
  await page.locator('[data-sparring-cancel]').click(); assert.equal(await page.evaluate(() => window.__cadetMentorQa.cancels), 1);

  await page.setViewportSize({ width: 1280, height: 1000 }); await open('panel');
  const openPanel = async () => {
    await page.locator('[data-companion-residence-panel] > summary').click();
    await page.locator('[data-cadet-drill-v23="cadet-sable"]').waitFor();
  };
  await openPanel();
  const initial = await page.evaluate(() => window.__cadetMentorQa.readSave());
  const begin = (id, mentor) => page.locator(`[data-cadet-sparring-begin="${id}"][data-cadet-sparring-mentor="${mentor}"]`);
  for (const id of ['cadet-sable', 'cadet-cendre']) for (const mentor of ['lance-fendue', 'ash-scar']) assert.equal(await begin(id, mentor).isEnabled(), true);
  await begin('cadet-sable', 'ash-scar').click();
  await page.locator('[data-cadet-sparring-v24="cadet-sable"][data-sparring-mentor="ash-scar"]').waitFor();
  const reserved = await page.evaluate(() => window.__cadetMentorQa.readSave());
  assert.equal(reserved.companionResidence.trainingV23.find(record => record.id === 'cadet-sable').active.mentorId, 'ash-scar');
  for (const mentor of ['lance-fendue', 'ash-scar']) assert.equal(await begin('cadet-cendre', mentor).isDisabled(), true, 'other cadet cannot reserve the occupied circle');
  assert.equal(await page.locator('[data-companion-avatar="ash-scar"]').count(), 1);
  assert.equal(await page.locator('[data-companion-avatar="cadet-sable"]').count(), 1);
  await start(); await page.keyboard.down('ArrowRight'); await tick(8); await page.keyboard.up('ArrowRight');
  assert.equal(await attr('data-sparring-tick'), '8');
  await page.reload({ timeout: 120000 }); await page.waitForFunction(() => window.__cadetMentorQa?.ready === true); await openPanel();
  assert.equal(await attr('data-sparring-tick'), '0'); assert.equal(await attr('data-sparring-paused'), 'yes');
  const restored = await page.evaluate(() => window.__cadetMentorQa.readSave());
  assert.deepEqual(restored.companionResidence.trainingV23, reserved.companionResidence.trainingV23);
  checks.push('Real panel reserves Ash-Scar, blocks the shared circle, projects unique attendees and reloads the same reservation without a reward.');
  await start(); await playSolution('cadet-sable');
  await page.evaluate(() => { window.__cadetMentorQa.writer = 'reject'; });
  await page.locator('[data-sparring-submit]').click();
  assert.equal(await page.locator('[data-sparring-submit]').isEnabled(), true);
  assert.deepEqual((await page.evaluate(() => window.__cadetMentorQa.readSave())).companionResidence.trainingV23, reserved.companionResidence.trainingV23);
  await page.evaluate(() => { window.__cadetMentorQa.writer = 'accept'; });
  await page.locator('[data-sparring-submit]').click();
  await page.locator('[data-cadet-sparring-completed="cadet-sable"][data-cadet-sparring-completed-mentor="ash-scar"]').waitFor();
  await screenshot('panel-ash-scar-completed.png', page.locator('[data-cadet-drill-v23="cadet-sable"]'));
  const ashCompleted = await page.evaluate(() => window.__cadetMentorQa.readSave());
  const ashRecord = ashCompleted.companionResidence.trainingV23.find(record => record.id === 'cadet-sable');
  assert.equal(ashRecord.active, null); assert.equal(ashRecord.completed[0].mentorId, 'ash-scar'); assert.equal(ashRecord.fatigue, 30);
  assert.deepEqual(ashCompleted.profile, initial.profile); assert.deepEqual(ashCompleted.companionResidence.masteryV22, initial.companionResidence.masteryV22);
  assert.equal(residence.inspectCompanionResidence(ashCompleted.companionResidence, ashCompleted.createdAt).status, 'valid');
  assert.equal(residence.evaluateCompanionResidenceCampaign(ashCompleted.companionResidence, ashCompleted).allowed, true);
  await begin('cadet-cendre', 'lance-fendue').click(); await start(); await playSolution('cadet-cendre');
  await page.locator('[data-sparring-submit]').click();
  await page.locator('[data-cadet-sparring-completed="cadet-cendre"][data-cadet-sparring-completed-mentor="lance-fendue"]').waitFor();
  const completed = await page.evaluate(() => window.__cadetMentorQa.readSave());
  assert.equal(completed.companionResidence.trainingV23.find(record => record.id === 'cadet-cendre').completed[0].mentorId, 'lance-fendue');
  await page.reload({ timeout: 120000 }); await page.waitForFunction(() => window.__cadetMentorQa?.ready === true); await openPanel();
  assert.deepEqual((await page.evaluate(() => window.__cadetMentorQa.readSave())).companionResidence.trainingV23, completed.companionResidence.trainingV23);
  checks.push('Real panel completes Ash and Lance lessons through the residence reducer; failed writer keeps the reserved proof, retry persists the correct mentor, and reload keeps both receipts without second XP/rank/marks rewards.');
  assert.deepEqual(errors, []); assert.deepEqual(networkErrors, []); assert.deepEqual([...missingAssets], []);
  const brokenImages = await page.locator('img').evaluateAll(imgs => imgs.filter(img => !img.complete || img.naturalWidth === 0).map(img => img.src));
  assert.deepEqual(brokenImages, [], 'all requested existing art loaded');
  const assets = [...assetManifest.values()].sort((a, b) => a.path.localeCompare(b.path));
  const result = { status: 'passed', browser: browser.version(), clock: 'Controlled RAF at 30Hz; not performance evidence',
    sourceCommit, fixture: 'Production components and reducers; synthetic mission outcomes only when preparing the campaign',
    viewportChecks: ['980x1000', '390x844', '1280x1000'], checks, pageErrors: errors, networkErrors, missingAssets: [...missingAssets],
    assets, assetBytes: assets.reduce((sum, asset) => sum + asset.bytes, 0), screenshots, screenshotMetadata };
  await fs.writeFile(path.join(output, 'browser-report.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ status: result.status, browser: result.browser, checks, assetCount: assets.length,
    assetBytes: result.assetBytes, screenshots, report: path.join(output, 'browser-report.json') }, null, 2));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
