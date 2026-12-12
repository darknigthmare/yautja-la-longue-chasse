/** Native V3 fauna in a real regional host and writer; explicit geometry fixtures only. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';
import { HUNT_PLANETARY_FAUNA_SHEETS_V3 } from '../app/game/huntPlanetaryFaunaSpriteV3.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const executablePath = [process.env.PLANETARY_UI_QA_CHROMIUM, process.env.PLANETARY_QA_CHROMIUM_PATH,
  '/tmp/chromium', chromium.executablePath()].find(candidate => candidate && existsSync(candidate));
if (!executablePath) throw new Error('Chromium absent; set PLANETARY_UI_QA_CHROMIUM.');
const buildOut = await fs.mkdtemp(path.join(tmpdir(), 'planetary-fauna-browser-'));
const out = path.resolve(root, process.env.PLANETARY_FAUNA_UI_QA_OUT ??
  'docs/campagne/planetes-vivantes-20261210/art-verification/v3/fauna-ui');
await fs.mkdir(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/planetary-fauna-v3.fixture.tsx'],
  bundle: true, write: true, platform: 'browser', format: 'esm', splitting: true, jsx: 'automatic', outdir: buildOut,
  entryNames: 'app', target: 'es2022', metafile: true, minify: true, logLevel: 'warning', conditions: ['style', 'browser'],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
  external: ['/game/*', '/audio/*', '/sprites/*', '/fonts/*'] });
await stop();
const css = Object.keys(bundle.metafile.outputs).filter(file => file.endsWith('.css'));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Faune régionale · contrôle navigateur</title>' + css.map(file => '<link rel="stylesheet" href="/' + path.basename(file) + '">').join('') +
  '<style>:root{--font-display:Arial,sans-serif;--font-body:system-ui,sans-serif}body{margin:0;background:#061517;color:#dce7dc;font-family:system-ui}button{cursor:pointer}</style>' +
  '<div id="root"></div><script type="module" src="/app.js"></script></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (url.pathname === '/') { response.setHeader('content-type', 'text/html;charset=utf-8'); response.end(html); return; }
  const built = path.resolve(buildOut, '.' + url.pathname), source = path.resolve(root, 'public', '.' + url.pathname);
  const file = built.startsWith(buildOut + path.sep) && existsSync(built) ? built : source;
  if (!file.startsWith(buildOut + path.sep) && !file.startsWith(path.resolve(root, 'public') + path.sep)) {
    response.statusCode = 403; response.end(); return;
  }
  if (!existsSync(file)) { response.statusCode = 404; response.end('Missing asset'); return; }
  response.setHeader('content-type', mime[path.extname(file)] ?? 'application/octet-stream');
  createReadStream(file).on('error', () => response.destroy()).pipe(response);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const report = { date: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }),
  executedAt: new Date().toISOString(), scope: 'real-dossier-v3-native-fauna-combat-scan-checkpoint-and-writer',
  reactBuild: 'production-minified',
  fixturePreparation: 'Blooded fixture; ship acquisition and orbital scan use their real reducers. Player placements and one temporary solid obstacle isolate geometry checks. No scan flag, health, objective completion, checkpoint or result is injected.',
  checks: [], errors: [], requests: [], missingAssets: [], screenshots: [], sourceHashes: {}, steps: [], heapSamples: [], scenarios: [], geometrySetups: [], drawSamples: [], campActivationWaits: [] };
for (const source of [
  'app/game/PlanetaryExpeditionV1.tsx', 'app/game/HuntCanvas.tsx',
  'app/game/huntPlanetaryFaunaSpriteV3.ts', 'app/game/huntAuthoredSceneV1.ts',
  'app/game/systems/planetaryFaunaV3.ts', 'app/game/systems/planetaryExpeditionV3.ts',
  'app/game/systems/planetarySceneCheckpointV3.ts', 'app/game/systems/huntCaptureCheckpointCodecV2.ts',
  'app/game/systems/planetaryJournalV2.ts', 'app/game/systems/planetaryPersistenceV1.ts',
  'app/game/systems/planetaryRegionsV2.ts', 'app/game/systems/planetaryExpeditionV2.ts',
  'app/game/systems/huntCustomLevelV1.ts', 'app/game/systems/huntAuthoredObjectivesV1.ts',
  'app/game/save.ts', 'tests/browser/planetary-fauna-v3.fixture.tsx',
  'scripts/qa-planetary-fauna-browser-v3.mjs',
]) {
  report.sourceHashes[source] = createHash('sha256').update(await fs.readFile(path.join(root, source))).digest('hex');
}
const browser = await chromium.launch({ executablePath, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1',
    '--disable-gpu', '--disable-accelerated-2d-canvas'] });
const browserMetrics = await browser.newBrowserCDPSession();
report.canvasBackend = 'software-2d (--disable-gpu --disable-accelerated-2d-canvas)';
let page;
const monitors = [];
const check = (label, passed) => { assert.ok(passed, label); report.checks.push(label); console.log('PASS ' + label); };
const newPage = async (scenario, bodyId) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, locale: 'fr-FR' });
  const next = await context.newPage(); next.setDefaultTimeout(25000);
  next.on('crash', () => { report.browserCrash = scenario; });
  const metrics = await context.newCDPSession(next); await metrics.send('Performance.enable');
  const monitor = setInterval(async () => {
    try {
      const sample = await metrics.send('Performance.getMetrics');
      const value = name => sample.metrics.find(item => item.name === name)?.value;
      const processInfo = await browserMetrics.send('SystemInfo.getProcessInfo');
      const processes = await Promise.all(processInfo.processInfo.map(async item => {
        const status = await fs.readFile('/proc/' + item.id + '/status', 'utf8').catch(() => '');
        return { type: item.type, pid: item.id, rssKiB: Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0) };
      }));
      report.heapSamples.push({ scenario, at: Date.now(), used: value('JSHeapUsedSize'), total: value('JSHeapTotalSize'),
        nodeRss: process.memoryUsage().rss, processes });
    } catch { clearInterval(monitor); }
  }, 1500);
  monitors.push(monitor);
  next.on('pageerror', error => report.errors.push({ scenario, message: error.message }));
  next.on('response', response => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.includes('/planetary-v1/') || pathname.includes('/sprites/v8/ecology/common/')) report.requests.push({ scenario, path: pathname, status: response.status() });
    if (response.status() >= 400) report.missingAssets.push({ scenario, path: pathname, status: response.status() });
  });
  await next.addInitScript(() => {
    window.__HUNT_QA_EXPOSE__ = true;
    window.__planetaryFaunaDrawsV3 = [];
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      const image = args[0];
      const src = image instanceof HTMLImageElement ? image.currentSrc || image.src : '';
      if (src.includes('/sprites/v8/ecology/common/')) {
        const state = this.canvas.__huntQaState;
        const enemy = state?.enemies.find(actor => actor.authoredRosterIdV1 && src.includes(actor.authoredRosterIdV1.slice(8)));
        const matrix = this.getTransform();
        window.__planetaryFaunaDrawsV3.push({
          at: performance.now(), path: new URL(src).pathname, source: args.slice(1, 5), destination: args.slice(5),
          matrix: { a: matrix.a, b: matrix.b, c: matrix.c, d: matrix.d, e: matrix.e, f: matrix.f },
          alpha: this.globalAlpha, canvas: { width: this.canvas.width, height: this.canvas.height },
          enemy: enemy ? { id: enemy.id, rosterId: enemy.authoredRosterIdV1, x: enemy.x, y: enemy.y,
            width: enemy.width, height: enemy.height, facing: enemy.facing, alive: enemy.alive,
            health: enemy.health, maxHealth: enemy.maxHealth, active: enemy.active, velocityX: enemy.velocityX } : null,
          floorY: state?.world.floorY,
        });
        if (window.__planetaryFaunaDrawsV3.length > 240) window.__planetaryFaunaDrawsV3.shift();
      }
      return drawImage.apply(this, args);
    };
  });
  await next.goto(origin + '/?body=' + bodyId, { waitUntil: 'networkidle' });
  await next.locator('[data-planetary-dossier-v1]').waitFor();
  return next;
};

const native = () => page.evaluate(() => {
  const state = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  if (!state) return null;
  const p = state.player, e = state.enemies[0], center = body => ({ x: body.x + body.width / 2, y: body.y + body.height / 2 });
  const camp = state.customLevel?.authoredScene?.objectives.find(objective => objective.id.endsWith('-camp'));
  const campSite = camp?.sites[0];
  return {
    elapsed: state.elapsed, paused: state.paused, blocked: state.planetaryCheckpointBlockedV1,
    identity: state.planetarySceneV3, floorY: state.world.floorY, completed: [...state.completedObjectives],
    camp: campSite ? { objectiveId: camp.id, action: camp.action, siteId: campSite.id,
      x: campSite.x, y: campSite.y, radius: campSite.radius, holdSeconds: campSite.holdSeconds ?? null,
      heldSeconds: state.authoredRuntimeV1?.heldSeconds[campSite.id] ?? 0,
      completed: state.completedObjectives.has(camp.id),
      siteCompleted: state.authoredRuntimeV1?.completedSiteIds.includes(campSite.id) ?? false } : null,
    player: { x: p.x, y: p.y, width: p.width, height: p.height, health: p.health, energy: p.energy,
      scanCooldown: p.scanCooldown, grounded: p.grounded, meleePhase: p.melee.phase, defensePhase: p.melee.defensePhase },
    enemy: e ? { id: e.id, rosterId: e.authoredRosterIdV1, archetype: e.archetype, x: e.x, y: e.y,
      width: e.width, height: e.height, facing: e.facing, health: e.health, maxHealth: e.maxHealth,
      alive: e.alive, active: e.active, scanned: e.scanned, observedAtSeconds: e.planetaryObservedAtV3 ?? null } : null,
    lineOfSight: e ? window.__planetaryFaunaUiQaV3.lineOfSight(center(p), center(e), state.world,
      state.world.covers.filter(c => !state.brokenPillarIds.has(c.id))) : false,
    range: e ? Math.hypot(center(p).x - center(e).x, center(p).y - center(e).y) : null,
  };
});
const screenshot = async (name, locator = null) => {
  if (locator) await locator.screenshot({ path: path.join(out, name) });
  else await page.screenshot({ path: path.join(out, name), fullPage: true });
  report.screenshots.push(name);
};
const route = id => page.locator('[data-planetary-route-v1="' + id + '"]');
const pause = () => page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
const scanReady = () => page.waitForFunction(() => {
  const s = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  return s && !s.paused && s.player.scanCooldown <= 0;
});
const liveSnapshot = () => page.evaluate(() => window.__planetaryFaunaUiQaV3.save.planetaryExpeditionsV1);
const drawSamples = async (scenario, stage) => {
  const samples = await page.evaluate(() => window.__planetaryFaunaDrawsV3.slice(-180));
  report.drawSamples.push({ scenario, stage, samples });
  return samples;
};
const openField = async () => {
  const errors = await page.evaluate(() => window.__planetaryFaunaUiQaV3.levelErrors);
  assert.deepEqual(errors, [], 'Actual V3 level validates before entering the scene');
  await page.getByRole('button', { name: 'Commencer la descente', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  const start = page.getByRole('button', { name: 'Commencer la chasse', exact: true });
  if (await start.isVisible()) await start.click();
  await page.locator('canvas.hunt-canvas').focus();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > .15);
};
const walkTo = async centerX => {
  await page.locator('canvas.hunt-canvas').focus();
  const before = await native(), right = before.player.x + before.player.width / 2 < centerX;
  const key = right ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ centerX, right }) => {
      const p = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
      return p && (right ? p.x + p.width / 2 >= centerX : p.x + p.width / 2 <= centerX);
    }, { centerX, right }, { timeout: 20000 });
  } finally { await page.keyboard.up(key); }
};
const activateAtCamp = async scenario => {
  await walkTo(790);
  const before = await native();
  assert.ok(before?.camp?.action === 'hold' && Number.isFinite(before.camp.holdSeconds) &&
    before.camp.holdSeconds > 0 && Number.isFinite(before.camp.heldSeconds), 'The actual camp exposes its native hold duration');
  // Software rendering can advance less than 50 ms of simulation per wall
  // frame. Allow the remaining authored hold, not an assumed wall-clock rate.
  // Completion enables the actor in the same native tick; 0.25 native seconds
  // cover tick/poll alignment. A stalled or regressed scene must still fail.
  const nativeBudgetSeconds = Math.max(0, before.camp.holdSeconds - before.camp.heldSeconds) + 0.25;
  const nativeDeadline = before.elapsed + nativeBudgetSeconds, wallGuardMs = 60000;
  const observation = { scenario, before, nativeBudgetSeconds, nativeDeadline, wallGuardMs, status: 'waiting' };
  report.campActivationWaits.push(observation);
  const startedAt = performance.now();
  try {
    const result = await page.waitForFunction(({ runId, startElapsed, nativeDeadline }) => {
      const s = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
      if (!s) return false;
      if (s.planetarySceneV3?.runId !== runId || s.elapsed < startElapsed) return 'native-scene-changed';
      if (s.elapsed > nativeDeadline) return 'native-budget-exhausted';
      return [...s.completedObjectives].some(id => id.endsWith('-camp')) && s.enemies[0]?.active ? 'complete' : false;
    }, { runId: before.identity.runId, startElapsed: before.elapsed, nativeDeadline }, { timeout: wallGuardMs });
    observation.status = await result.jsonValue();
    await result.dispose();
  } catch (error) {
    observation.status = error.name === 'TimeoutError' ? 'wall-guard-exhausted' : 'observation-error';
    observation.error = String(error);
    throw error;
  } finally {
    observation.after = await native().catch(() => null);
    observation.wallElapsedMs = Math.round(performance.now() - startedAt);
    observation.nativeElapsedSeconds = observation.after ? observation.after.elapsed - before.elapsed : null;
    console.log('CAMP_ACTIVATION_WAIT ' + JSON.stringify(observation));
  }
  assert.equal(observation.status, 'complete', 'The camp must complete and activate its animal within its native hold budget: ' + JSON.stringify(observation));
};
const placeFor = async (scenario, mode) => {
  const setup = await page.evaluate(mode => {
    const s = document.querySelector('canvas.hunt-canvas').__huntQaState, p = s.player, e = s.enemies[0];
    const original = { x: p.x, y: p.y }, center = e.x + e.width / 2;
    // Geometry setup only. Never write health, scanned, alive, active,
    // objectives, timers, actor IDs, campaign progress, checkpoints or results.
    s.world = { ...s.world, platforms: s.world.platforms.filter(item => item.id !== 'qa-v3-los-barrier') };
    const offset = mode === 'right' ? 180 : mode === 'melee' ? -(e.width / 2 + p.width / 2 + 8) : -180;
    p.x = center + offset - p.width / 2; p.y = s.world.floorY - p.height;
    p.velocityX = 0; p.velocityY = 0; p.grounded = true; p.climbing = false; p.climbZoneId = null;
    let barrier = null;
    if (mode === 'blocked') {
      barrier = { ...s.world.platforms[0], id: 'qa-v3-los-barrier', x: center - 106, y: s.world.floorY - 210,
        width: 32, height: 210, collision: 'solid', routeId: 'ground' };
      s.world.platforms.push(barrier);
    }
    return { mode, originalPlayerPosition: original, placedPlayerPosition: { x: p.x, y: p.y },
      enemyUnmodified: { id: e.id, x: e.x, y: e.y, health: e.health, alive: e.alive, scanned: e.scanned },
      barrier: barrier ? { id: barrier.id, x: barrier.x, y: barrier.y, width: barrier.width, height: barrier.height, collision: barrier.collision } : null };
  }, mode);
  report.geometrySetups.push({ scenario, ...setup });
  await page.locator('canvas.hunt-canvas').focus();
};
function visibleDraw(row, sheet) {
  if (!row.enemy || row.source.length !== 4 || row.destination.length !== 4 || row.alpha <= 0) return false;
  const index = row.source[0] / 256, bounds = sheet.alphaBounds[index];
  if (!bounds) return false;
  const [dx, dy, dw, dh] = row.destination, m = row.matrix;
  const x0 = dx + bounds[0] * dw / 256, x1 = x0 + bounds[2] * dw / 256;
  const y0 = dy + bounds[1] * dh / 192, y1 = y0 + bounds[3] * dh / 192;
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => ({
    x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f,
  }));
  return Math.max(...corners.map(p => p.x)) > 0 && Math.min(...corners.map(p => p.x)) < row.canvas.width &&
    Math.max(...corners.map(p => p.y)) > 0 && Math.min(...corners.map(p => p.y)) < row.canvas.height;
}
const pauseReload = async (scenario, expectedId) => {
  if (!(await native()).paused) await pause();
  await page.waitForFunction(() => !!window.__planetaryFaunaUiQaV3.save.planetaryExpeditionsV1.active?.checkpoint);
  const paused = await native();
  await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
  await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
  const saved = (await liveSnapshot()).active, point = saved.checkpoint.snapshot.checkpoint;
  check(scenario + ': real suspension confirms the checkpoint before unmounting the native Canvas',
    !await page.locator('canvas.hunt-canvas').count() && point.enemies[0].id === expectedId &&
    point.enemies[0].health === paused.enemy.health);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
  const loaded = (await liveSnapshot()).active;
  check(scenario + ': page reload preserves the exact V3 active run and native checkpoint', JSON.stringify(saved) === JSON.stringify(loaded));
  await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  await page.waitForFunction(() => !!document.querySelector('canvas.hunt-canvas')?.__huntQaState);
  const restored = await native(), before = point.enemies[0];
  check(scenario + ': native restore keeps individual, species, wounds and live observation',
    restored.identity.runId === saved.runId && restored.enemy.id === before.id &&
    restored.enemy.rosterId === before.authoredRosterIdV1 && restored.enemy.health === before.health &&
    restored.enemy.maxHealth === before.maxHealth && restored.enemy.scanned === before.scanned &&
    restored.enemy.observedAtSeconds === (before.planetaryObservedAtV3 ?? null));
  check(scenario + ': the real scene reports no checkpoint recovery error',
    !await page.getByText('Ce point de reprise ne peut pas être rétabli.', { exact: false }).count());
  await screenshot(scenario + '-04-reprise.png');
  return { saved, paused, restored };
};

try {
  for (const specimen of [
    { scenario: 'charognard', bodyId: 'planet-oseris-vi', rosterId: 'common--interplanetary-scavenger', label: 'Charognard interplanétaire' },
    { scenario: 'tique', bodyId: 'planet-oseris-ii', rosterId: 'common--spore-tick', label: 'Tique à spores voyageuse' },
  ]) {
    const { scenario, bodyId, rosterId } = specimen, sheet = HUNT_PLANETARY_FAUNA_SHEETS_V3[rosterId];
    const evidence = { ...specimen };
    report.scenarios.push(evidence);
    report.steps.push(scenario + ': starting real dossier'); console.log('STEP ' + scenario + ': real dossier');
    page = await newPage(scenario, bodyId);
    check(scenario + ': real acquired-ship approach opens the V3 dossier',
      await page.evaluate(() => window.__planetaryFaunaUiQaV3.access.allowed && window.__planetaryFaunaUiQaV3.save.planetaryExpeditionsV1.version === 3));
    check(scenario + ': the dossier describes living visible observation as optional',
      (await page.locator('[data-planetary-fauna-v3]').innerText()).includes('reste facultatif') &&
      (await page.locator('[data-planetary-fauna-v3]').innerText()).includes('vivant'));
    await route('low').click();
    const initial = (await liveSnapshot()).active;
    check(scenario + ': departure freezes exactly one existing local individual',
      initial.encounterVersion === 3 && initial.encountersAtDeparture.length === 1 &&
      initial.encountersAtDeparture[0].rosterId === rosterId && initial.encountersAtDeparture[0].healthRatio === 1);
    await openField();
    const dormant = await native(), actorId = dormant.enemy.id;
    check(scenario + ': the real enemy is alive but dormant before its actual camp prerequisite',
      dormant.enemy.alive && !dormant.enemy.active && !dormant.enemy.scanned && dormant.enemy.rosterId === rosterId);
    await scanReady(); const dormantEnergy = (await native()).player.energy; await page.keyboard.press('KeyV');
    await page.waitForFunction(energy => document.querySelector('canvas.hunt-canvas').__huntQaState.player.energy < energy, dormantEnergy);
    check(scenario + ': a real scan cannot record the dormant distant animal', !(await native()).enemy.scanned);
    await activateAtCamp(scenario);
    check(scenario + ': walking and the real camp hold activate that same individual',
      (await native()).enemy.active && (await native()).enemy.id === actorId && (await native()).elapsed >= 4);

    await scanReady(); await placeFor(scenario, 'blocked');
    await page.waitForFunction(() => {
      const s = document.querySelector('canvas.hunt-canvas').__huntQaState;
      return s.enemies[0].active && s.player.grounded;
    });
    const blocked = await native();
    check(scenario + ': temporary physical obstacle blocks LOS while the living animal is in scan range',
      blocked.enemy.alive && blocked.enemy.active && blocked.range <= 230 && !blocked.lineOfSight);
    await page.keyboard.press('KeyV');
    await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas').__huntQaState.player.scanCooldown > 0);
    check(scenario + ': the actual V key scan refuses observation through the obstacle',
      !(await native()).enemy.scanned && (await native()).enemy.observedAtSeconds === null);
    // The explicit player placement precedes native camera catch-up. Wait for
    // a fresh actual sprite draw and the whole barrier inside that same view.
    const captureAfter = await page.evaluate(() => performance.now());
    await page.waitForFunction(({ rosterId, alphaBounds, captureAfter }) => {
      const state = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
      const wall = state?.world.platforms.find(item => item.id === 'qa-v3-los-barrier');
      const row = window.__planetaryFaunaDrawsV3.findLast(item => item.enemy?.rosterId === rosterId);
      if (!wall || !row || row.at <= captureAfter || performance.now() - row.at > 250 || row.alpha <= 0) return false;
      const bounds = alphaBounds[row.source[0] / 256];
      if (!bounds || row.destination.length !== 4) return false;
      const [dx, dy, dw, dh] = row.destination, m = row.matrix, enemy = row.enemy;
      const inside = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].every(([x, y]) => {
        const screenX = m.a * x + m.c * y + m.e, screenY = m.b * x + m.d * y + m.f;
        return screenX >= 16 && screenX <= row.canvas.width - 16 &&
          screenY >= 16 && screenY <= row.canvas.height - 16;
      });
      const x0 = dx + bounds[0] * dw / 256, y0 = dy + bounds[1] * dh / 192;
      const anchorX = enemy.x + enemy.width / 2, anchorY = enemy.y + enemy.height;
      return inside(x0, y0, x0 + bounds[2] * dw / 256, y0 + bounds[3] * dh / 192) &&
        inside((wall.x - anchorX) * enemy.facing, wall.y - anchorY,
          (wall.x + wall.width - anchorX) * enemy.facing, wall.y + wall.height - anchorY);
    }, { rosterId, alphaBounds: sheet.alphaBounds, captureAfter });
    await screenshot(scenario + '-01-obstacle.png', page.locator('canvas.hunt-canvas'));
    evidence.blocked = await native();
    evidence.leftDraws = await drawSamples(scenario, 'left-before-observation');

    await scanReady(); await placeFor(scenario, 'clear');
    const clear = await native();
    check(scenario + ': removing only the fixture obstacle restores a nearby native line of sight',
      clear.lineOfSight && clear.range <= 230 && clear.enemy.alive && !clear.enemy.scanned);
    const scanEnergy = clear.player.energy, scanAt = clear.elapsed;
    await page.keyboard.press('KeyV');
    await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas').__huntQaState.enemies[0].planetaryObservedAtV3 !== undefined);
    evidence.observed = await native();
    check(scenario + ': V records the live native individual and consumes real scan energy',
      evidence.observed.enemy.scanned && evidence.observed.enemy.observedAtSeconds >= scanAt &&
      evidence.observed.player.energy < scanEnergy && evidence.observed.enemy.id === actorId);
    await screenshot(scenario + '-02-observation.png', page.locator('canvas.hunt-canvas'));

    await placeFor(scenario, 'right');
    await page.waitForFunction(rosterId => window.__planetaryFaunaDrawsV3.some(row =>
      row.enemy?.rosterId === rosterId && row.enemy.facing === 1 && row.matrix.a > 0), rosterId);
    evidence.rightDraws = await drawSamples(scenario, 'right-after-observation');
    const calls = [...evidence.leftDraws, ...evidence.rightDraws].filter(row => row.path === sheet.src);
    check(scenario + ': the real Canvas draws the correct loaded species sheet visibly',
      calls.some(row => visibleDraw(row, sheet)) && calls.every(row => row.source[1] === 0 && row.source[2] === 256 && row.source[3] === 192));
    check(scenario + ': native facing selects both source-right and mirrored-left display',
      calls.some(row => row.enemy?.facing === -1 && row.matrix.a < 0) &&
      calls.some(row => row.enemy?.facing === 1 && row.matrix.a > 0));
    const movingFrames = new Set(calls.filter(row => row.enemy && Math.abs(row.enemy.velocityX) > 18).map(row => row.source[0] / 256));
    check(scenario + ': native locomotion uses both existing movement poses', movingFrames.has(1) && movingFrames.has(2));
    check(scenario + ': visible feet use the fixed source pivot on the real ground support', calls.some(row => {
      if (!visibleDraw(row, sheet) || !row.enemy || Math.abs(row.enemy.y + row.enemy.height - row.floorY) > .01) return false;
      const index = row.source[0] / 256, bounds = sheet.alphaBounds[index], [, dy, , dh] = row.destination;
      const scale = row.enemy.height / 185;
      const outlineFromFeet = dy + (bounds[1] + bounds[3]) * dh / 192;
      return Math.abs(dy + 185 * scale) < 1e-8 && outlineFromFeet <= 1e-8 && outlineFromFeet >= -scale - 1e-8;
    }));

    await placeFor(scenario, 'melee');
    await page.waitForFunction(() => {
      const p = document.querySelector('canvas.hunt-canvas').__huntQaState.player;
      return p.grounded && p.melee.phase === 'idle' && p.melee.defensePhase === 'neutral';
    });
    const healthy = await native();
    await page.keyboard.press('KeyJ');
    await page.waitForFunction(health => document.querySelector('canvas.hunt-canvas').__huntQaState.enemies[0].health < health, healthy.enemy.health);
    evidence.wounded = await native();
    check(scenario + ': a real J melee attack wounds without replacing or killing the animal',
      evidence.wounded.enemy.health > 0 && evidence.wounded.enemy.health < healthy.enemy.health &&
      evidence.wounded.enemy.id === actorId && evidence.wounded.enemy.alive);
    await screenshot(scenario + '-03-blessure.png', page.locator('canvas.hunt-canvas'));
    evidence.combatDraws = await drawSamples(scenario, 'native-combat');
    check(scenario + ': the native hit state draws the existing hurt pose',
      evidence.combatDraws.some(row => row.path === sheet.src && row.source[0] / 256 === 4));
    evidence.resume = await pauseReload(scenario, actorId);

    if (!(await native()).paused) await pause();
    await page.getByRole('button', { name: 'Interrompre la reconnaissance', exact: true }).click();
    await page.locator('[data-planetary-expedition-v1="report"]').waitFor();
    const resultText = await page.locator('[data-planetary-expedition-v1="report"]').innerText();
    check(scenario + ': the real return report identifies the observed animal', resultText.includes(specimen.label));
    await page.locator('[data-planetary-report-v1]').click();
    await page.waitForFunction(() => window.__planetaryFaunaUiQaV3.save.planetaryExpeditionsV1.active === null);
    const settled = await liveSnapshot(), progress = settled.bodies[bodyId].regions[bodyId + '-region-1'];
    evidence.settledFauna = progress.fauna; evidence.returnReceipt = settled.lastReturn;
    check(scenario + ': confirmed native withdrawal preserves the same living wound and observation in the journal',
      progress.fauna.actorId === actorId && progress.fauna.observed &&
      progress.fauna.healthRatio > 0 && progress.fauna.healthRatio < 1 &&
      progress.fauna.healthRatio === evidence.resume.restored.enemy.health / evidence.resume.restored.enemy.maxHealth &&
      settled.lastReturn.planetaryEncounterReportV3.actors[0].actorId === actorId);
    check(scenario + ': an animal encounter does not fabricate a successful extraction or a cache',
      settled.lastReturn.outcome === 'abandoned' && progress.extractions === 0 &&
      settled.bodies[bodyId].claimedCacheRegionIds.length === 0);
    check(scenario + ': the real dossier displays the stored species and persistent injury',
      (await page.locator('[data-planetary-fauna-v3]').innerText()).includes(specimen.label) &&
      (await page.locator('[data-planetary-fauna-v3]').innerText()).includes('blessures sont conservées'));
    await screenshot(scenario + '-05-carnet.png', page.locator('[data-planetary-dossier-v1]'));

    await route('high').click();
    const revisit = (await liveSnapshot()).active;
    check(scenario + ': the high route revisits the same individual with its confirmed departure state',
      revisit.routeId === 'high' && revisit.runId !== initial.runId &&
      revisit.encountersAtDeparture[0].actorId === actorId && revisit.encountersAtDeparture[0].observed &&
      revisit.encountersAtDeparture[0].healthRatio === progress.fauna.healthRatio);
    await openField();
    const returned = await native();
    check(scenario + ': the next real native body starts with the retained species, wound and observation',
      returned.enemy.id === actorId && returned.enemy.rosterId === rosterId && returned.enemy.scanned &&
      Math.abs(returned.enemy.health / returned.enemy.maxHealth - progress.fauna.healthRatio) < 1e-12);
    evidence.revisited = returned;
    evidence.trace = await page.evaluate(() => window.__planetaryFaunaUiQaV3.trace);
    await pause();
    await page.context().close();
    page = null;
    console.log('STEP ' + scenario + ': completed native scan/combat/resume/return/revisit');
  }
  check('Both existing fauna PNGs and the required planetary props load successfully',
    Object.values(HUNT_PLANETARY_FAUNA_SHEETS_V3).every(sheet => report.requests.some(row => row.path === sheet.src && row.status === 200)) &&
    report.requests.some(row => row.path.endsWith('/expedition-props-atlas.png') && row.status === 200) &&
    report.requests.every(row => row.status === 200));
  check('No resource belonging to the regional props or the two chosen fauna is missing',
    !report.missingAssets.some(row => row.path.startsWith('/game/planetary-v1/') || row.path.includes('/sprites/v8/ecology/common/')));
  check('Real dossier, scans, combat, save reloads and revisits raise no JavaScript error', report.errors.length === 0);
  report.changedSourcesDuringRun = [];
  for (const [source, digest] of Object.entries(report.sourceHashes)) {
    if (createHash('sha256').update(await fs.readFile(path.join(root, source))).digest('hex') !== digest) report.changedSourcesDuringRun.push(source);
  }
  check('The compiled production source set remains unchanged throughout the proof', report.changedSourcesDuringRun.length === 0);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error); process.exitCode = 1;
  if (page) {
    report.nativeAtFailure = await native().catch(() => null);
    report.traceAtFailure = await page.evaluate(() => window.__planetaryFaunaUiQaV3?.trace).catch(() => null);
    report.visibleText = await page.locator('body').innerText().catch(() => 'unavailable');
    await screenshot('failure.png').catch(() => undefined);
  }
  console.error(report.failure);
} finally {
  for (const monitor of monitors) clearInterval(monitor);
  report.browser = browser.version();
  report.missingAssets = Array.from(new Map(report.missingAssets.map(item => [item.path, item])).values());
  report.assetScope = 'Only the two existing fauna sheets and planetary props are certified by this run. Missing historical hunter/HUD/ship resources remain listed; no substitute fauna is injected.';
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
  await fs.rm(buildOut, { recursive: true, force: true });
  console.log('Report: ' + path.join(out, 'report.json'));
}
