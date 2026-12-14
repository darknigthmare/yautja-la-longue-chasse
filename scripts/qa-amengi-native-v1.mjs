/** Actual Amengi host, native combat controls and durable storage. The owner fixture is not the full GameClient. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, statfs } from 'node:fs/promises';
import { freemem } from 'node:os';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, process.env.AMENGI_NATIVE_QA_OUTPUT ?? 'outputs/qa-amengi-native-v1');
const publicRoot = resolve(root, 'public');
const gitFile = promisify(execFile);
const imagePlugin = { name: 'qa-static-next-image', setup(compiler) {
  compiler.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'image', namespace: 'qa' }));
  compiler.onLoad({ filter: /.*/, namespace: 'qa' }, () => ({ loader: 'tsx', resolveDir: root,
    contents: 'import React from "react";export default function Image({src,alt,width,height,loading,style,className}){return <img src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style} className={className}/>;}' }));
} };
const bundle = await build({ absWorkingDir: root,
  entryPoints: ['tests/browser/amengi-campaign-v1.fixture.tsx'], bundle: true,
  platform: 'browser', format: 'iife', jsx: 'automatic', outfile: 'amengi-native-qa.js', write: false,
  define: { 'process.env.NODE_ENV': '"development"' }, logLevel: 'warning',
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
  publicPath: '/assets-qa', external: ['/game/*', '/sprites/*', '/audio/*', '/fonts/*'], plugins: [imagePlugin] });
const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
const html = '<!doctype html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Amengi native QA</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/qa.css"></head><body><div id="root"></div><script src="/qa.js"></script></body></html>';
const mime = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
  if (path === '/') { res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }); res.end(html); return; }
  if (path === '/qa.js' || path === '/qa.css') { res.writeHead(200, { 'content-type': path.endsWith('.js') ? 'text/javascript' : 'text/css' }); res.end(path.endsWith('.js') ? js : css); return; }
  const bundled = bundle.outputFiles.find(file => path.startsWith('/assets-qa/') && file.path.endsWith(path.slice('/assets-qa'.length)));
  if (bundled) { res.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }); res.end(bundled.contents); return; }
  const asset = resolve(publicRoot, path.slice(1));
  if (!asset.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
  try {
    let data;
    try { data = await readFile(asset); }
    catch {
      // Sparse checkouts omit existing art. Read its exact committed blob;
      // no mock texture, placeholder, repository edit or asset generation.
      data = (await gitFile('git', ['show', `HEAD:public/${path.slice(1)}`], {
        cwd: root, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024,
      })).stdout;
    }
    res.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }); res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
const report = {
  scope: 'Actual AmengiCampaignV1, HuntCanvas, Homeworld threshold and SaveGame serializer; synthetic campaign owner, not the complete GameClient. Memory prerequisites are seeded separately from the native controls under test.',
  checks: [], errors: [], missingAssets: [], captures: [],
};
report.sourceInputs = Object.fromEntries(await Promise.all([
  'app/game/AmengiCampaignV1.tsx', 'app/game/HuntCanvas.tsx', 'app/game/GameClient.tsx',
  'app/game/HomeworldHub.tsx', 'app/game/BadlandsNativeHuntV1.tsx', 'app/game/save.ts', 'app/game/types.ts',
  'app/game/huntAuthoredSceneV1.ts', 'app/game/systems/amengiCampaignV1.ts', 'app/game/systems/amengiNativeHuntV1.ts',
  'app/game/systems/amengiPlayerKitV1.ts', 'app/game/systems/huntAuthoredObjectivesV1.ts',
  'app/game/systems/amengiPlayerMedicalV1.ts', 'app/game/systems/playerProstheticsV1.ts',
  'app/game/systems/playerProstheticsCombatV1.ts', 'app/game/systems/playerProstheticsReturnV1.ts',
  'app/game/PlayerMedicalReturnNoticeV1.tsx',
  'app/game/systems/huntCustomLevelV1.ts', 'public/game/amengi-v1/production-v2/manifest.json',
  'scripts/qa-amengi-native-v1.mjs', 'tests/browser/amengi-campaign-v1.fixture.tsx',
].map(async file => [file, createHash('sha256').update(await readFile(resolve(root, file))).digest('hex')])));
await mkdir(out, { recursive: true });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;
// Some review hosts mount /tmp as a nearly full tmpfs. Let those hosts use
// their separately available /dev/shm without changing the game or its clock.
const useSharedMemory = process.env.QA_CHROMIUM_USE_SHM === '1';
const browser = await chromium.launch({ ...(process.env.QA_CHROMIUM ? { executablePath: process.env.QA_CHROMIUM } : {}), headless: true,
  ...(useSharedMemory ? { ignoreDefaultArgs: ['--disable-dev-shm-usage'] } : {}),
  args: ['--no-sandbox', '--disable-setuid-sandbox', ...(useSharedMemory ? [] : ['--disable-dev-shm-usage'])] });
report.browserEnvironment = { executable: process.env.QA_CHROMIUM ?? 'playwright-managed', version: browser.version(), useSharedMemory };
const resourceSamples = [];
const browserDiagnostics = process.env.QA_AMENGI_TELEMETRY === '1' ? await browser.newBrowserCDPSession() : null;
if (browserDiagnostics) {
  await browserDiagnostics.send('Target.setDiscoverTargets', { discover: true });
  browserDiagnostics.on('Target.targetCrashed', event => {
    (report.browserTargetCrashes ??= []).push(event);
    console.log('Browser target crash:', JSON.stringify(event));
  });
}
let diagnosticPageIndex = 0;
async function pageFor(query = '', viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, locale: 'fr-FR' });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror', error => { report.errors.push(error.message); console.log('Page error:', error.message); });
  page.on('crash', () => report.errors.push('Chromium page crashed before qualification completed'));
  page.on('response', response => { if (response.status() === 404) report.missingAssets.push(new URL(response.url()).pathname); });
  if (browserDiagnostics) {
    const pageIndex = ++diagnosticPageIndex;
    const diagnostics = await context.newCDPSession(page);
    await diagnostics.send('Performance.enable');
    let sampling = false;
    const sample = async () => {
      if (sampling || page.isClosed()) return;
      sampling = true;
      try {
        const [performance, processInfo, temporary, shared] = await Promise.all([
          diagnostics.send('Performance.getMetrics'), browserDiagnostics.send('SystemInfo.getProcessInfo'),
          statfs('/tmp'), statfs('/dev/shm'),
        ]);
        const processes = await Promise.all(processInfo.processInfo.map(async process => {
          const status = await readFile(`/proc/${process.id}/status`, 'utf8').catch(() => '');
          return { type: process.type, id: process.id, cpuTime: process.cpuTime,
            rssBytes: Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0) * 1024 };
        }));
        resourceSamples.push({ at: new Date().toISOString(), query, freeMemoryBytes: freemem(),
          temporaryFreeBytes: temporary.bavail * temporary.bsize, sharedFreeBytes: shared.bavail * shared.bsize,
          processes, metrics: Object.fromEntries(performance.metrics.filter(metric =>
            ['JSHeapUsedSize', 'JSHeapTotalSize', 'Nodes', 'Documents', 'JSEventListeners', 'TaskDuration'].includes(metric.name))
            .map(metric => [metric.name, metric.value])) });
        await writeFile(resolve(out, 'resource-telemetry.json'), JSON.stringify(resourceSamples, null, 2));
      } catch (error) { console.log('Resource observation unavailable:', error.message); }
      finally { sampling = false; }
    };
    const timer = setInterval(sample, 15000);
    page.once('close', () => clearInterval(timer));
    await sample();
    if (process.env.QA_AMENGI_CPU_PROFILE === '1') {
      await diagnostics.send('Profiler.enable');
      await diagnostics.send('Profiler.setSamplingInterval', { interval: 10000 });
      await diagnostics.send('Profiler.start');
      const profileTimer = setTimeout(async () => {
        try {
          const result = await diagnostics.send('Profiler.stop');
          await writeFile(resolve(out, `cpu-profile-${pageIndex}.json`), JSON.stringify(result.profile));
        } catch (error) { console.log('CPU observation unavailable:', error.message); }
      }, 60000);
      page.once('close', () => clearTimeout(profileTimer));
    }
  }
  await page.goto(url + query, { waitUntil: 'domcontentloaded' });
  return { page, context };
}
async function capture(page, name, fullPage = false) {
  await page.screenshot({ path: resolve(out, name + '.png'), fullPage }); report.captures.push(name + '.png');
}
async function run(name, action, group = 'smoke') {
  if (process.env.QA_AMENGI_ONLY && !name.includes(process.env.QA_AMENGI_ONLY)) return;
  if (process.env.QA_AMENGI_GROUP && process.env.QA_AMENGI_GROUP !== group) return;
  console.log('Checking:', name);
  try { const evidence = await action(); report.checks.push({ name, passed: true, ...(evidence ? { evidence } : {}) }); console.log('Passed:', name); }
  catch (error) { report.checks.push({ name, passed: false, error: error.stack ?? String(error) }); console.log('Failed:', name, error.message); }
}
async function saved(page) { return page.evaluate(() => JSON.parse(localStorage.getItem('amengi-native-campaign-qa'))); }
async function openHunt(page, id, resume = false) {
  await page.locator(resume ? '[data-amengi-resume-start]' : `[data-amengi-start="${id}"]`).click();
  await page.locator('[data-amengi-campaign="hunt"] canvas').first().waitFor();
  const opening = page.locator('[data-mission-opening-v78]');
  await opening.waitFor();
  await opening.getByRole('button', { name: 'Commencer la chasse' }).click();
  await page.locator('[data-hunt-native-x][data-hunt-authored-assets-ready="true"]').waitFor({ timeout: 90000 });
  assert.equal(await page.locator('[data-hunt-authored-asset-errors]').count(), 0);
  await page.locator('[data-hunt-native-x]').focus();
}
async function abandon(page) {
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Abandonner la chasse', exact: true }).click();
  const confirm = page.getByRole('button', { name: 'Abandonner', exact: true });
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await page.locator('[data-amengi-campaign="debrief"]').waitFor();
  assert.equal(await page.locator('[data-amengi-outcome]').getAttribute('data-amengi-outcome'), 'abandoned');
}
// The pilot reads public observations, then operates only the ordinary keyboard.
// It never writes a position, health, objective, receipt or simulation clock.
async function field(page) {
  return page.locator('[data-hunt-native-x]').evaluate(node => ({
    x: Number(node.getAttribute('data-hunt-native-x')),
    feet: Number(node.getAttribute('data-hunt-native-y')) + 58,
    facing: Number(node.getAttribute('data-hunt-native-facing')),
    health: Number(node.getAttribute('data-hunt-native-health')),
    elapsed: Number(node.getAttribute('data-hunt-native-elapsed')),
    objective: node.getAttribute('data-hunt-authored-objective'),
    completed: (node.getAttribute('data-hunt-authored-completed') ?? '').split(',').filter(Boolean),
    actors: JSON.parse(node.getAttribute('data-hunt-authored-actors') ?? '[]'),
    sites: JSON.parse(node.getAttribute('data-hunt-authored-sites') ?? '[]'),
    focus: document.activeElement?.tagName,
  }));
}
async function advanceObserved(page, seconds = .2) {
  const start = (await field(page)).elapsed;
  await page.waitForFunction(({ start, seconds }) => {
    const node = document.querySelector('[data-hunt-native-elapsed]');
    return !node || Number(node.getAttribute('data-hunt-native-elapsed')) >= start + seconds ||
      Number(node.getAttribute('data-hunt-native-health')) <= 0;
  }, { start, seconds }, { timeout: 45000 });
}
async function releaseDirections(page) {
  for (const key of ['KeyD', 'KeyQ', 'KeyZ', 'KeyS', 'Space']) await page.keyboard.up(key);
}
async function walkTo(page, targetX) {
  const start = await field(page);
  if (Math.abs(start.x - targetX) <= 24) return;
  const sign = start.x < targetX ? 1 : -1, key = sign === 1 ? 'KeyD' : 'KeyQ';
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ targetX, sign }) => {
      const node = document.querySelector('[data-hunt-native-x]');
      return !node || (Number(node.getAttribute('data-hunt-native-x')) - targetX) * sign >= -18 ||
        Number(node.getAttribute('data-hunt-native-health')) <= 0;
    }, { targetX, sign }, { timeout: 90000 });
  } finally { await page.keyboard.up(key); }
  assert((await field(page)).health > 0, 'Pilot died while walking');
}
async function fight(page, actorIds, level) {
  const started = (await field(page)).elapsed;
  let previousX = null, previousTargetHealth = null;
  const engaged = new Set(actorIds), escapeAttempts = new Map();
  const coverAt = (x, feet) => level.world.covers.find(cover =>
    feet >= cover.y && feet <= cover.y + cover.height + 24 &&
    x >= cover.x && x <= cover.x + cover.width);
  const candidates = state => {
    // A guard can join the encounter after playRoute took its first snapshot.
    // Only observed, active hostiles become additional targets of this pilot.
    for (const actor of state.actors) {
      if (actor.alive && actor.active && actor.disposition === 'hostile' && Math.abs(actor.x - state.x) < 550) engaged.add(actor.id);
    }
    return state.actors.filter(actor => engaged.has(actor.id) && actor.alive && actor.active)
      .sort((a, b) => Number(!!coverAt(a.x, a.y)) - Number(!!coverAt(b.x, b.y)) ||
        Math.abs(a.x - state.x) - Math.abs(b.x - state.x));
  };
  const escapeCover = async (cover, target, state, reason) => {
    const key = `${cover.id}:${target.id}:${target.health}:${reason}`;
    const count = (escapeAttempts.get(key) ?? 0) + 1;
    escapeAttempts.set(key, count);
    assert(count <= 2, `Bounded cover exit did not create an exposed engagement: ${JSON.stringify(state)}`);
    // A melee guard stops before reaching the hunter. Leave enough distance
    // for the guard's centre to clear the rock too; never repeat an unbounded
    // reposition whose destination still satisfies its own trigger.
    const clearX = target.x < cover.x ? Math.max(100, cover.x - 260)
      : Math.min(level.world.width - 100, cover.x + cover.width + 260);
    console.log('Combat reposition:', JSON.stringify({ cover: cover.id, target: target.id, reason, from: state.x, to: clearX }));
    await walkTo(page, clearX);
    await advanceObserved(page, .55);
    previousX = null; previousTargetHealth = null;
  };
  const canHeal = await page.locator('[data-amengi-era]').getAttribute('data-amengi-era') === 'present';
  await page.keyboard.press('Digit1');
  try {
    for (let attempt = 0; attempt < 340; attempt++) {
      // Stop before reading: protocol/render latency must not keep the hunter
      // running through a target while the controller decides its next action.
      await page.keyboard.up('KeyQ'); await page.keyboard.up('KeyD');
      let state = await field(page);
      assert(state.health > 0, 'Pilot died during a real fight');
      let target = candidates(state)[0];
      if (!target) return;
      if (attempt % 8 === 0) console.log('Combat observation:', JSON.stringify({ playerX: state.x, facing: state.facing, health: state.health, elapsed: state.elapsed, focus: state.focus, target }));
      assert(state.elapsed - started < 85, `Combat did not resolve: ${JSON.stringify(target)}`);
      const playerCover = coverAt(state.x, state.feet), targetCover = coverAt(target.x, target.y);
      if (playerCover) {
        await escapeCover(playerCover, target, state, 'player-inside');
        continue;
      }
      if (targetCover) {
        await escapeCover(targetCover, target, state, 'target-inside');
        const lureStarted = (await field(page)).elapsed;
        await page.waitForFunction(({ covers, engagedIds, started }) => {
          const node = document.querySelector('[data-hunt-native-x]');
          if (!node || Number(node.getAttribute('data-hunt-native-health')) <= 0) return true;
          if (Number(node.getAttribute('data-hunt-native-elapsed')) >= started + 2) return true;
          const x = Number(node.getAttribute('data-hunt-native-x'));
          return JSON.parse(node.getAttribute('data-hunt-authored-actors') ?? '[]').some(actor =>
            actor.alive && actor.active && actor.disposition === 'hostile' &&
            (engagedIds.includes(actor.id) || Math.abs(actor.x - x) < 550) &&
            !covers.some(cover => actor.y >= cover.y && actor.y <= cover.y + cover.height + 24 &&
              actor.x >= cover.x && actor.x <= cover.x + cover.width));
        }, { covers: level.world.covers, engagedIds: [...engaged], started: lureStarted }, { timeout: 45000 });
        const lured = await field(page);
        assert(lured.health > 0, 'Pilot died while drawing a guard out of cover');
        const remaining = candidates(lured);
        assert(!remaining.length || remaining.some(actor => !coverAt(actor.x, actor.y)), 'No exposed target after bounded lure');
        continue;
      }
      const direction = target.x >= state.x ? 'KeyD' : 'KeyQ';
      const gap = Math.abs(target.x - state.x);
      // Leave room for target movement between the last public observation and
      // the keyboard event, especially when an injured guard retreats.
      const approachRange = 45;
      const sign = direction === 'KeyD' ? 1 : -1;
      if (gap > approachRange) {
        const stuck = previousX !== null && Math.abs(state.x - previousX) < 4 && target.health === previousTargetHealth;
        await page.keyboard.down(direction);
        if (stuck) await page.keyboard.down('Space');
        // Follow the moving target until ordinary melee range. The bounded
        // movement window permits a fresh decision if an obstacle intervenes.
        try {
          await page.waitForFunction(({ targetId, sign, range, started }) => {
            const node = document.querySelector('[data-hunt-native-x]');
            if (!node || Number(node.getAttribute('data-hunt-native-health')) <= 0) return true;
            const actor = JSON.parse(node.getAttribute('data-hunt-authored-actors') ?? '[]')
              .find(item => item.id === targetId && item.alive && item.active);
            if (!actor) return true;
            const delta = actor.x - Number(node.getAttribute('data-hunt-native-x'));
            return Math.abs(delta) <= range || delta * sign < 0 ||
              Number(node.getAttribute('data-hunt-native-elapsed')) >= started + 1;
          }, { targetId: target.id, sign, range: approachRange, started: state.elapsed }, { timeout: 45000 });
        } finally {
          await page.keyboard.up(direction);
          if (stuck) await page.keyboard.up('Space');
        }
        previousX = state.x; previousTargetHealth = target.health;
        // Continue toward a strike in this cycle. Requiring another approach
        // after every protocol round trip can endlessly chase a fleeing guard.
        state = await field(page);
        assert(state.health > 0, 'Pilot died while approaching a hostile');
        target = state.actors.find(actor => actor.id === target.id && actor.alive && actor.active);
        if (!target) continue;
      }
      if (coverAt(state.x, state.feet) || coverAt(target.x, target.y) || Math.abs(target.x - state.x) > 150) continue;
      const strikeSign = target.x >= state.x ? 1 : -1;
      const strikeDirection = strikeSign === 1 ? 'KeyD' : 'KeyQ';
      if (state.facing !== strikeSign) {
        await page.keyboard.down(strikeDirection);
        try {
          await page.waitForFunction(sign => Number(document.querySelector('[data-hunt-native-facing]')
            ?.getAttribute('data-hunt-native-facing')) === sign, strikeSign, { timeout: 20000 });
        } finally { await page.keyboard.up(strikeDirection); }
      }
      // Re-read the distance after turning. Overlapping bodies can straddle the
      // hunter's centre, so a centre-sign veto would cancel valid close strikes.
      const strike = await field(page), liveTarget = strike.actors.find(actor => actor.id === target.id && actor.alive && actor.active);
      assert(strike.health > 0, 'Pilot died before a melee input');
      if (liveTarget && Math.abs(liveTarget.x - strike.x) <= 150 &&
          !coverAt(strike.x, strike.feet) && !coverAt(liveTarget.x, liveTarget.y)) {
        console.log('Combat input J:', JSON.stringify({ target: target.id, playerX: strike.x, facing: strike.facing,
          targetX: liveTarget.x, health: liveTarget.health, elapsed: strike.elapsed }));
        await page.keyboard.press('KeyJ');
        await advanceObserved(page, .55);
      }
      if (canHeal && state.health < 48) await page.keyboard.press('KeyH');
      previousX = state.x; previousTargetHealth = target.health;
    }
    assert.fail('Real combat exceeded pilot input budget');
  } finally { await releaseDirections(page); }
}
async function reachSite(page, site, level) {
  const current = await field(page);
  if (site.y < level.world.floorY - 30 && Math.abs(current.feet - site.y) > 26) {
    const platform = level.world.platforms.find(item => Math.abs(item.y - site.y) < 2 && site.x >= item.x && site.x <= item.x + item.width);
    assert(platform, `No authored platform for ${site.id}`);
    const climb = level.world.climbables.find(item => Math.abs(item.y - site.y) < 2 && item.x >= platform.x && item.x < platform.x + platform.width);
    assert(climb, `No real climbing route for ${site.id}`);
    await walkTo(page, climb.x + climb.width / 2);
    await page.keyboard.down('KeyZ');
    try {
      await page.waitForFunction(y => {
        const node = document.querySelector('[data-hunt-native-y]');
        // The climbing pose keeps the feet below the hands at the rim.
        return node && Number(node.getAttribute('data-hunt-native-y')) + 58 <= y + 78;
      }, site.y, { timeout: 90000 });
      // Keep the grip while requesting the ordinary directional climb-jump.
      // Releasing Up before Right would deliberately detach without jumping.
      await page.keyboard.down('KeyD'); await page.keyboard.down('Space');
      await advanceObserved(page, .35);
    } finally {
      await page.keyboard.up('Space'); await page.keyboard.up('KeyZ'); await page.keyboard.up('KeyD');
    }
  }
  await walkTo(page, site.x);
  await page.waitForFunction(y => {
    const node = document.querySelector('[data-hunt-native-y]');
    return node && Math.abs(Number(node.getAttribute('data-hunt-native-y')) + 58 - y) <= 24;
  }, site.y, { timeout: 45000 });
}
async function playRoute(page, missionKey, capturePrefix) {
  const levels = await page.locator('#qa-amengi-levels').evaluate(node => JSON.parse(node.textContent));
  const level = levels[missionKey], observations = [];
  await openHunt(page, missionKey);
  await page.locator('[data-amengi-campaign="hunt"] canvas').first().scrollIntoViewIfNeeded();
  for (const objective of level.authoredScene.objectives) {
    console.log('Playing:', missionKey, objective.id, objective.action);
    if (objective.action === 'defeat') await fight(page, objective.targetActorIds, level);
    else {
      for (const site of objective.sites) {
        // Clear an actual threatening actor before approaching a guarded site.
        const state = await field(page);
        const guards = state.actors.filter(actor => actor.alive && actor.active && actor.disposition === 'hostile' &&
          (Math.abs(actor.x - site.x) < (objective.clearRadius ?? 180) + 180 ||
            Math.abs(actor.x - state.x) < 550)).map(actor => actor.id);
        if (guards.length) await fight(page, guards, level);
        await reachSite(page, site, level);
        if (objective.action === 'scan' || objective.action === 'interact') {
          for (let tries = 0; tries < 8; tries++) {
            await page.keyboard.press(objective.action === 'scan' ? 'KeyV' : 'KeyE');
            await advanceObserved(page, .35);
            if ((await field(page)).sites.find(item => item.id === site.id)?.complete) break;
          }
        }
        await page.waitForFunction(id => {
          const node = document.querySelector('[data-hunt-authored-sites]');
          return node && JSON.parse(node.getAttribute('data-hunt-authored-sites')).some(item => item.id === id && item.complete);
        }, site.id, { timeout: 90000 });
      }
    }
    await page.waitForFunction(id => (document.querySelector('[data-hunt-authored-completed]')?.getAttribute('data-hunt-authored-completed') ?? '').split(',').includes(id), objective.id, { timeout: 20000 });
    const observed = await field(page);
    observations.push({ id: objective.id, elapsed: observed.elapsed, health: observed.health, position: { x: observed.x, feet: observed.feet } });
    if (observations.length === 1 || observations.length === 3) await capture(page, `${capturePrefix}-step-${observations.length}`, true);
  }
  await walkTo(page, level.world.extraction.x);
  for (let tries = 0; tries < 45 && !(await page.locator('[data-amengi-campaign="debrief"]').count()); tries++) {
    await page.keyboard.press('KeyE');
    if (await page.locator('[data-hunt-native-elapsed]').count()) await advanceObserved(page, .6);
  }
  await page.locator('[data-amengi-outcome="success"]').waitFor();
  await capture(page, `${capturePrefix}-success`, true);
  await page.locator('[data-amengi-report]').click();
  await page.locator('[data-amengi-campaign="journal"]').waitFor();
  const result = await saved(page);
  assert(result.amengiCampaignV1.completedMissionIds.includes(missionKey));
  assert.equal(result.amengiCampaignV1.records[missionKey].completions, 1);
  const receipt = result.amengiCampaignV1.receipts.at(-1);
  assert.equal(receipt.report.completedObjectiveIds.length, level.authoredScene.objectives.length + 1);
  return { missionKey, observations, receipt };
}
try {
  await run('journal opens only P01 and seals the ancestral memory on an old campaign', async () => {
    const { page, context } = await pageFor();
    try {
      await page.locator('[data-amengi-campaign="journal"]').waitFor();
      assert.equal(await page.locator('[data-amengi-select]').count(), 10);
      assert.equal(await page.locator('[data-amengi-unlocked="true"]').count(), 1);
      assert.equal(await page.locator('[data-amengi-start="AME-P-M01"]').isEnabled(), true);
      await capture(page, '01-present-journal');
      await page.locator('[data-amengi-select="AME-P-M02"]').click();
      assert.equal(await page.locator('[data-amengi-start="AME-P-M02"]').isEnabled(), false);
      await page.getByRole('button', { name: /La Première Chasse.*passages/ }).click();
      await page.locator('[data-amengi-memory-locked]').waitFor();
      assert.equal(await page.locator('[data-amengi-unlocked="true"]').count(), 0);
      assert.equal(await page.locator('[data-amengi-start="AME-A-M01"]').isEnabled(), false);
      assert.equal((await saved(page)).amengiCampaignV1, undefined);
      await capture(page, '02-memory-sealed');
    } finally { await context.close(); }
  });
  await run('physical Homeworld threshold opens the Amengi journal and preserves the return position', async () => {
    const { page, context } = await pageFor('?mode=threshold');
    try {
      const actor = page.locator('[data-homeworld-actor]');
      await actor.waitFor({ state: 'attached' });
      const before = await actor.evaluate(node => ({ x: node.getAttribute('data-x'), y: node.getAttribute('data-y') }));
      await page.locator('[data-homeworld-motion-ready="true"]').waitFor({ timeout: 90000 });
      await page.getByRole('button', { name: 'Interagir avec le point proche', exact: true }).click();
      const depart = page.locator('[data-homeworld-amengi-depart]');
      await depart.waitFor(); assert.equal(await depart.isEnabled(), true);
      await capture(page, '03-physical-threshold');
      await depart.click();
      await page.locator('[data-amengi-campaign="journal"]').waitFor();
      await page.getByRole('button', { name: 'Revenir au seuil du Désert de Verre', exact: true }).click();
      await actor.waitFor({ state: 'attached' });
      const after = await actor.evaluate(node => ({ x: node.getAttribute('data-x'), y: node.getAttribute('data-y') }));
      assert.deepEqual(after, before);
      assert.equal((await saved(page)).amengiCampaignV1, undefined);
      return { before, after };
    } finally { await context.close(); }
  });
  await run('durable departure, real movement and abandon survive failed writes and reload', async () => {
    const { page, context } = await pageFor();
    try {
      const baseline = await saved(page);
      await page.locator('[data-qa-storage-fail]').click();
      await page.locator('[data-amengi-start="AME-P-M01"]').click();
      await page.getByText('Le départ attend sa sauvegarde. Réessaie pour prendre la piste.', { exact: true }).waitFor();
      assert.equal(await page.locator('[data-amengi-campaign="hunt"]').count(), 0);
      assert.equal((await saved(page)).amengiCampaignV1, undefined);
      await page.locator('[data-qa-storage-fail]').click();
      await openHunt(page, 'AME-P-M01');
      const begun = await saved(page), native = page.locator('[data-hunt-native-x]');
      assert(begun.amengiCampaignV1.activeRun);
      const start = Number(await native.getAttribute('data-hunt-native-x'));
      await page.keyboard.down('KeyD');
      try { await page.waitForFunction(begin => Number(document.querySelector('[data-hunt-native-x]')?.getAttribute('data-hunt-native-x')) > begin + 100, start, { timeout: 20000 }); }
      finally { await page.keyboard.up('KeyD'); }
      await capture(page, '04-present-native');
      await abandon(page);
      await page.locator('[data-qa-storage-fail]').evaluate(node => node.click());
      await page.locator('[data-amengi-report]').click();
      await page.getByText('Le rapport attend sa sauvegarde. Tu peux réessayer sans perdre ce résultat.', { exact: true }).waitFor();
      assert.deepEqual((await saved(page)).amengiCampaignV1, begun.amengiCampaignV1);
      await page.locator('[data-qa-storage-fail]').evaluate(node => node.click());
      await page.locator('[data-amengi-report]').click();
      await page.locator('[data-amengi-campaign="journal"]').waitFor();
      const after = await saved(page);
      assert.equal(after.amengiCampaignV1.records['AME-P-M01'].attempts, 1);
      assert.equal(after.amengiCampaignV1.records['AME-P-M01'].lastOutcome, 'abandoned');
      assert.deepEqual(after.amengiCampaignV1.completedMissionIds, []);
      for (const field of ['profile', 'appearance', 'loadout', 'inventory', 'settings']) assert.deepEqual(after[field], baseline[field], field);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-amengi-campaign="journal"]').waitFor();
      assert.equal((await saved(page)).amengiCampaignV1.records['AME-P-M01'].attempts, 1);
      await capture(page, '05-abandon-durable');
      await openHunt(page, 'AME-P-M01');
      const activeBeforeReload = (await saved(page)).amengiCampaignV1.activeRun;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-amengi-resume]').waitFor();
      assert.deepEqual((await saved(page)).amengiCampaignV1.activeRun, activeBeforeReload);
      await openHunt(page, 'AME-P-M01', true);
      assert.deepEqual((await saved(page)).amengiCampaignV1.activeRun, activeBeforeReload);
      await abandon(page); await page.locator('[data-amengi-report]').click();
      assert.equal((await saved(page)).amengiCampaignV1.records['AME-P-M01'].attempts, 2);
      return { terminalAttempts: 2, completedMissions: 0, sameRunAfterReload: activeBeforeReload.runId };
    } catch (error) { await capture(page, 'present-failure', true).catch(() => {}); throw error; }
    finally { await context.close(); }
  });
  await run('ancestral memory launches with its isolated kit and cannot use modern cloak or equipped vision', async () => {
    const { page, context } = await pageFor('?memory=1');
    try {
      const baseline = await saved(page);
      await page.locator('[data-amengi-start="AME-A-M01"]').waitFor();
      assert.equal(await page.locator('[data-amengi-start="AME-A-M01"]').isEnabled(), true);
      await capture(page, '06-memory-journal');
      await openHunt(page, 'AME-A-M01');
      assert.equal(await page.locator('[data-amengi-era]').getAttribute('data-amengi-era'), 'ancestral');
      assert.equal(await page.locator('[data-hunt-vision]').getAttribute('data-hunt-vision'), 'normal');
      await page.keyboard.press('KeyF');
      await page.getByText('Cette mémoire se lit à vue nue ; les visions équipées sont indisponibles.', { exact: true }).waitFor();
      assert.equal(await page.locator('[data-hunt-vision]').getAttribute('data-hunt-vision'), 'normal');
      await page.keyboard.press('KeyC');
      await advanceObserved(page, .5);
      assert.equal(await page.locator('[data-hunt-native-cloaked]').getAttribute('data-hunt-native-cloaked'), 'false');
      const native = page.locator('[data-hunt-native-x]');
      const start = Number(await native.getAttribute('data-hunt-native-x'));
      await page.keyboard.down('KeyD');
      try { await page.waitForFunction(begin => Number(document.querySelector('[data-hunt-native-x]')?.getAttribute('data-hunt-native-x')) > begin + 80, start, { timeout: 20000 }); }
      finally { await page.keyboard.up('KeyD'); }
      await capture(page, '07-memory-native');
      await abandon(page); await page.locator('[data-amengi-report]').click();
      await page.locator('[data-amengi-campaign="journal"]').waitFor();
      const after = await saved(page);
      assert.equal(after.amengiCampaignV1.records['AME-A-M01'].lastOutcome, 'abandoned');
      assert.equal(after.amengiCampaignV1.completedMissionIds.length, 7);
      for (const field of ['profile', 'appearance', 'loadout', 'inventory', 'settings', 'spaceRoutesV159']) assert.deepEqual(after[field], baseline[field], field);
      return { seededPresentMissions: 7, actualMemoryAttempts: 1, presentFieldsPreserved: true };
    } catch (error) { await capture(page, 'memory-failure', true).catch(() => {}); throw error; }
    finally { await context.close(); }
  });
  await run('mobile journal fits 390 pixels and keeps mission actions reachable', async () => {
    const { page, context } = await pageFor('', { width: 390, height: 844 });
    try {
      await page.locator('[data-amengi-start="AME-P-M01"]').waitFor();
      const sizes = await page.evaluate(() => ({ inner: innerWidth, scroll: document.documentElement.scrollWidth }));
      assert(sizes.scroll <= sizes.inner + 1, JSON.stringify(sizes));
      await page.locator('[data-amengi-start="AME-P-M01"]').scrollIntoViewIfNeeded();
      await capture(page, '08-mobile-journal', true);
      return sizes;
    } finally { await context.close(); }
  });
  await run('P01 real combat, elevated observation and ship extraction open P02', async () => {
    const { page, context } = await pageFor('', { width: 1100, height: 900 });
    try {
      const baseline = await saved(page), evidence = await playRoute(page, 'AME-P-M01', '09-p01');
      const after = await saved(page);
      for (const field of ['profile', 'appearance', 'loadout', 'inventory', 'settings']) assert.deepEqual(after[field], baseline[field], field);
      assert.equal(await page.locator('[data-amengi-select="AME-P-M02"]').getAttribute('data-amengi-unlocked'), 'true');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-amengi-start="AME-P-M02"]').waitFor();
      assert.equal(await page.locator('[data-amengi-start="AME-P-M02"]').isEnabled(), true);
      return evidence;
    } catch (error) {
      console.log('P01 final observation:', await field(page).catch(() => null));
      await capture(page, 'p01-pilot-failure', true).catch(() => {}); throw error;
    }
    finally { await context.close(); }
  }, 'route');
  await run('A01 real observation, relay, defended hold and grounded memory exit open A02', async () => {
    const { page, context } = await pageFor('?memory=1', { width: 1100, height: 900 });
    try {
      const baseline = await saved(page), evidence = await playRoute(page, 'AME-A-M01', '10-a01');
      const after = await saved(page);
      for (const field of ['profile', 'appearance', 'loadout', 'inventory', 'settings', 'spaceRoutesV159']) assert.deepEqual(after[field], baseline[field], field);
      assert.equal(await page.locator('[data-amengi-select="AME-A-M02"]').getAttribute('data-amengi-unlocked'), 'true');
      return { ...evidence, seededPresentMissions: 7, actualMemorySuccesses: 1 };
    } catch (error) {
      console.log('A01 final observation:', await field(page).catch(() => null));
      await capture(page, 'a01-pilot-failure', true).catch(() => {}); throw error;
    }
    finally { await context.close(); }
  }, 'route');
  // Keep the longer two-sortie qualification separately selectable from the single-route jobs.
  await run('P02 chain from a fresh journal through the workshop to the cisterns', async () => {
    const { page, context } = await pageFor('', { width: 1100, height: 900 });
    const workshop = page.locator('[data-amengi-select="AME-P-M02"]');
    const cisterns = page.locator('[data-amengi-select="AME-P-M03"]');
    try {
      await page.locator('[data-amengi-start="AME-P-M01"]').waitFor();
      const baseline = await saved(page);
      assert.deepEqual(baseline.amengiCampaignV1?.completedMissionIds ?? [], []);
      assert.equal(await workshop.getAttribute('data-amengi-unlocked'), 'false');
      assert.equal(await cisterns.getAttribute('data-amengi-unlocked'), 'false');

      const prerequisite = await playRoute(page, 'AME-P-M01', '11-p02-prerequisite');
      const first = (await saved(page)).amengiCampaignV1;
      assert.deepEqual(first.completedMissionIds, ['AME-P-M01']);
      assert.equal(await workshop.getAttribute('data-amengi-unlocked'), 'true');
      assert.equal(await cisterns.getAttribute('data-amengi-unlocked'), 'false');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('[data-amengi-start="AME-P-M02"]').waitFor();
      assert.deepEqual((await saved(page)).amengiCampaignV1, first);

      const evidence = await playRoute(page, 'AME-P-M02', '12-p02');
      const after = await saved(page), progress = after.amengiCampaignV1;
      const steps = ['AME-P-M02-step-01', 'AME-P-M02-step-02', 'AME-P-M02-step-03', 'AME-P-M02-step-04', 'AME-P-M02-step-05'];
      assert.deepEqual(evidence.observations.map(item => item.id), steps);
      assert(Math.abs(evidence.observations[1].position.feet - 396) <= 24, 'Workshop must be reached on its raised platform');
      assert.equal(evidence.receipt.report.outcome, 'success');
      assert.deepEqual(evidence.receipt.report.completedObjectiveIds, [...steps, 'AME-P-M02-extract']);
      assert.equal(progress.ownerCreatedAt, baseline.createdAt);
      assert.equal(progress.activeRun, null);
      assert.equal(progress.runSequence, 2);
      assert.deepEqual(progress.completedMissionIds, ['AME-P-M01', 'AME-P-M02']);
      assert.deepEqual(progress.receipts.map(item => [item.missionKey, item.sequence]), [['AME-P-M01', 1], ['AME-P-M02', 2]]);
      assert.deepEqual(progress.receipts[0], prerequisite.receipt);
      assert.notEqual(prerequisite.receipt.runId, evidence.receipt.runId);
      assert.equal(progress.records['AME-P-M02'].attempts, 1);
      for (const field of ['profile', 'appearance', 'loadout', 'inventory', 'settings', 'spaceRoutesV159']) assert.deepEqual(after[field], baseline[field], field);

      assert.equal(await cisterns.getAttribute('data-amengi-unlocked'), 'true');
      await page.reload({ waitUntil: 'domcontentloaded' });
      const next = page.locator('[data-amengi-start="AME-P-M03"]');
      await next.waitFor();
      assert.equal(await next.isEnabled(), true);
      assert.deepEqual((await saved(page)).amengiCampaignV1, progress);
      await capture(page, '13-p03-unlocked', true);
      return { ...evidence, prerequisite, seededPresentMissions: 0, reloadedNextMission: 'AME-P-M03' };
    } catch (error) {
      console.log('P02 chain final observation:', await field(page).catch(() => null));
      await capture(page, 'p02-chain-failure', true).catch(() => {}); throw error;
    }
    finally { await context.close(); }
  }, 'continuation');
} finally {
  report.missingAssets = [...new Set(report.missingAssets)];
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close(); await new Promise(ok => server.close(ok));
}
console.log(JSON.stringify(report, null, 2));
if (!report.checks.length || report.checks.some(check => !check.passed) || report.errors.length ||
    report.missingAssets.some(path => path !== '/favicon.ico')) process.exitCode = 1;
