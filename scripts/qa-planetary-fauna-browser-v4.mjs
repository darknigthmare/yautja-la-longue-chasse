/** Actual V4 scene, identified native contacts, camp ownership and campaign writer. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, writeFileSync, statfsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { tmpdir, freemem } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const specimens = [
  { scenario: 'nivalis-patrol', bodyId: 'planet-nivalis-c', region: 1, rosterId: 'common--colonial-patrol', count: 3 },
  { scenario: 'ferrum-synth', bodyId: 'planet-ferrum-6', region: 1, rosterId: 'common--weyland-security-synth', count: 2 },
  { scenario: 'acheron-scout', bodyId: 'planet-acheron-tau', region: 1, rosterId: 'common--bad-blood-scout', count: 2 },
  { scenario: 'ferrum-drone', bodyId: 'planet-ferrum-6', region: 3, rosterId: 'common--wandering-xeno-drone', count: 2 },
];
const selectedCase = process.env.PLANETARY_FAUNA_V4_QA_CASE;
const evidenceOut = path.resolve(root, process.env.PLANETARY_FAUNA_V4_QA_OUT ?? 'outputs/planetary-fauna-v4/browser');
const resourceSample = pid => {
  const processes = [], seen = new Set();
  const visit = current => {
    if (seen.has(current)) return;
    seen.add(current);
    try {
      const status = readFileSync('/proc/' + current + '/status', 'utf8');
      processes.push({ pid: current, name: /^Name:\s*(.+)$/m.exec(status)?.[1] ?? null,
        rssBytes: Number(/^VmRSS:\s*(\d+)/m.exec(status)?.[1] ?? 0) * 1024 });
      const children = readFileSync('/proc/' + current + '/task/' + current + '/children', 'utf8').trim();
      for (const child of children ? children.split(/\s+/).map(Number) : []) visit(child);
    } catch { /* The process may exit between two observations. */ }
  };
  visit(pid);
  const sample = { at: new Date().toISOString(), processes,
    summedRssBytes: processes.reduce((total, row) => total + row.rssBytes, 0), hostFreeBytes: freemem() };
  sample.rssScope = 'Sum of resident sets of this test process and its descendants; shared pages may be counted more than once.';
  for (const [label, directory] of [['temporary', tmpdir()], ['workspace', root]]) {
    const stat = statfsSync(directory); sample[label + 'FreeBytes'] = stat.bavail * stat.bsize;
  }
  sample.cgroup = {};
  for (const name of ['memory.current', 'memory.max', 'memory.events']) {
    try { sample.cgroup[name] = readFileSync('/sys/fs/cgroup/' + name, 'utf8').trim(); } catch { /* Not available on every runner. */ }
  }
  return sample;
};
const within = (promise, milliseconds, label) => {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error(label + ' exceeded ' + milliseconds + ' ms')), milliseconds);
  })]).finally(() => clearTimeout(timer));
};

// Every scene gets a new Node process as well as a new Chromium process. The
// largest contact group runs first, so success cannot depend on earlier scenes.
if (!selectedCase) {
  await fs.mkdir(evidenceOut, { recursive: true });
  assert.equal((await fs.readdir(evidenceOut)).length, 0, 'Choose a new V4 evidence directory');
  const receipt = { status: 'running', executedAt: new Date().toISOString(),
    sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    processIsolation: 'Four sequential, independently supervised Node and Chromium processes; no scene shares a browser or Node heap.',
    wallGuardMsPerCase: 240000, cases: [], resourceSamples: [] };
  const saveSupervisor = () => writeFileSync(path.join(evidenceOut, 'supervisor.json'), JSON.stringify(receipt, null, 2) + '\n');
  saveSupervisor();
  const reports = [];
  for (const specimen of specimens) {
    const caseOut = path.join(evidenceOut, specimen.scenario), caseTmp = await fs.mkdtemp(path.join(tmpdir(), 'planetary-v4-case-'));
    const entry = { scenario: specimen.scenario, temporaryRoot: caseTmp, startedAt: new Date().toISOString() };
    receipt.cases.push(entry); saveSupervisor();
    const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url)], { cwd: root, stdio: 'inherit',
      env: { ...process.env, TMPDIR: caseTmp, PLANETARY_FAUNA_V4_QA_CASE: specimen.scenario, PLANETARY_FAUNA_V4_QA_OUT: caseOut } });
    const capture = () => {
      const sample = resourceSample(child.pid); receipt.resourceSamples.push({ scenario: specimen.scenario, ...sample }); saveSupervisor();
    };
    capture();
    const monitor = setInterval(capture, 5000);
    let timedOut = false;
    const wallGuard = setTimeout(() => {
      timedOut = true; entry.failure = 'The independently supervised case exceeded its wall guard; it is not a PASS.';
      const descendants = resourceSample(child.pid).processes.map(row => row.pid).reverse();
      saveSupervisor();
      for (const pid of descendants) { try { process.kill(pid, 'SIGKILL'); } catch { /* Already exited. */ } }
    }, receipt.wallGuardMsPerCase);
    const outcome = await new Promise(resolve => {
      child.once('error', error => resolve({ exitCode: null, signal: null, error: String(error) }));
      child.once('exit', (exitCode, signal) => resolve({ exitCode, signal }));
    });
    clearInterval(monitor); clearTimeout(wallGuard);
    Object.assign(entry, outcome, { timedOut, finishedAt: new Date().toISOString() });
    const reportPath = path.join(caseOut, 'summary.json');
    const childReport = await fs.readFile(reportPath, 'utf8').then(JSON.parse).catch(() => null);
    if (childReport) reports.push({ scenario: specimen.scenario, report: childReport });
    entry.status = outcome.exitCode === 0 && !timedOut && childReport?.status === 'passed' ? 'passed' : 'failed';
    entry.report = childReport ? specimen.scenario + '/summary.json' : null;
    entry.temporaryRemaining = await fs.readdir(caseTmp).catch(() => []);
    await fs.rm(caseTmp, { recursive: true, force: true });
    saveSupervisor();
    if (entry.status !== 'passed') break;
  }
  receipt.status = receipt.cases.length === specimens.length && receipt.cases.every(row => row.status === 'passed') ? 'passed' : 'failed';
  receipt.finishedAt = new Date().toISOString(); saveSupervisor();
  const first = reports[0]?.report;
  const finalReport = { ...first, sourceCommit: first?.sourceCommit ?? receipt.sourceCommit,
    status: receipt.status, executedAt: receipt.executedAt, finishedAt: receipt.finishedAt,
    processIsolation: receipt.processIsolation, supervisor: 'supervisor.json', caseReports: receipt.cases,
    sourceHashes: first?.sourceHashes ?? {}, contactAssetHashes: Object.assign({}, ...reports.map(row => row.report.contactAssetHashes ?? {})) };
  for (const key of ['checks', 'errors', 'consoleErrors', 'requests', 'missingAssets', 'scenarios', 'geometrySetups', 'nativeWaits',
    'drawSamples', 'memorySamples', 'crashes', 'temporaryRuns', 'changedSourcesDuringRun', 'unattributedConsoleErrors']) {
    finalReport[key] = reports.flatMap(row => row.report[key] ?? []);
  }
  finalReport.screenshots = reports.flatMap(row => (row.report.screenshots ?? []).map(name => row.scenario + '/' + name));
  finalReport.sourceSetsAgree = reports.every(row => JSON.stringify(row.report.sourceHashes) === JSON.stringify(finalReport.sourceHashes));
  if (!finalReport.sourceSetsAgree || Object.keys(finalReport.contactAssetHashes).length !== 4) finalReport.status = 'failed';
  if (finalReport.status === 'passed') finalReport.checks.push('All four independent source sets agree and cover the four original V8 sheets');
  else finalReport.failure = receipt.cases.find(row => row.status !== 'passed')?.failure ??
    reports.find(row => row.report.status !== 'passed')?.report.failure ?? 'Incomplete independent browser proof';
  await fs.writeFile(path.join(evidenceOut, 'observed-assets.json'), JSON.stringify({
    source: 'Four independently supervised native V4 scenarios', paths: [...new Set(finalReport.requests.map(row => 'public' + row.path))].sort(),
  }, null, 2) + '\n');
  await fs.writeFile(path.join(evidenceOut, 'summary.json'), JSON.stringify(finalReport, null, 2) + '\n');
  console.log('Report: ' + path.join(evidenceOut, 'summary.json'));
  process.exit(finalReport.status === 'passed' ? 0 : 1);
}
assert.ok(specimens.some(row => row.scenario === selectedCase), 'Unknown V4 case');
const spriteModule = await build({ stdin: { resolveDir: root,
  contents: "export { HUNT_PLANETARY_FAUNA_SHEETS_V4 } from './app/game/huntPlanetaryFaunaSpriteV4';" },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const { HUNT_PLANETARY_FAUNA_SHEETS_V4 } = await import('data:text/javascript;base64,' +
  Buffer.from(spriteModule.outputFiles[0].text).toString('base64'));
const executablePath = [process.env.PLANETARY_UI_QA_CHROMIUM, process.env.PLANETARY_QA_CHROMIUM_PATH,
  '/tmp/chromium', chromium.executablePath()].find(candidate => candidate && existsSync(candidate));
if (!executablePath) throw Error('Chromium absent; set PLANETARY_UI_QA_CHROMIUM.');
const out = evidenceOut;
await fs.mkdir(out, { recursive: true });
assert.equal((await fs.readdir(out)).length, 0, 'Choose a new V4 case evidence directory');
const buildOut = await fs.mkdtemp(path.join(tmpdir(), 'planetary-fauna-v4-'));
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/planetary-fauna-v4.fixture.tsx'],
  bundle: true, write: true, platform: 'browser', format: 'esm', splitting: true, jsx: 'automatic', outdir: buildOut,
  entryNames: 'app', target: 'es2022', metafile: true, minify: true, logLevel: 'warning', conditions: ['style', 'browser'],
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.mp3': 'file', '.ogg': 'file', '.wav': 'file' },
  external: ['/game/*', '/assets/*', '/audio/*', '/sprites/*', '/fonts/*'] });
await stop();
const css = Object.keys(bundle.metafile.outputs).filter(file => file.endsWith('.css'));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Rencontres régionales V4 · contrôle navigateur</title>' + css.map(file => '<link rel="stylesheet" href="/' + path.basename(file) + '">').join('') +
  '<style>:root{--font-display:Arial,sans-serif;--font-body:system-ui,sans-serif}body{margin:0;background:#061517;color:#dce7dc;font-family:system-ui}button{cursor:pointer}</style>' +
  '<div id="root"></div><script type="module" src="/app.js"></script></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  if (url.pathname === '/favicon.ico') { response.statusCode = 204; response.end(); return; }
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
const digest = value => createHash('sha256').update(value).digest('hex');
const report = { status: 'running', date: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), executedAt: new Date().toISOString(),
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  scope: 'isolated production V4 dossier, HuntCanvas, reducers and actual campaign writer',
  preparation: 'Rank, unlocked/equipped Wolf tools, earlier system arrival and historical camps/caches are declared fixtures. Ship acquisition and orbital survey use their reducers. Recorded player placements isolate contact geometry; no health, observation, objectives, native clock, actor identity or checkpoint is injected.',
  limits: ['This is not the complete GameClient menu route or a production Next build.',
    'Earlier intersystem travel, camp/cache acquisition and gear acquisition are not played.',
    'Four fixed sites cover the four added V8 profiles; the whole campaign is not traversed.',
    'No human art approval, physical-device behavior or audio listening is inferred.'],
  checks: [], errors: [], consoleErrors: [], requests: [], missingAssets: [], screenshots: [], sourceHashes: {},
  scenarios: [], geometrySetups: [], nativeWaits: [], drawSamples: [], memorySamples: [], crashes: [],
  temporaryRoot: tmpdir(), temporaryRuns: [], steps: [] };
for (const source of [...new Set([...Object.keys(bundle.metafile.inputs).filter(file => !file.includes('node_modules/') && !file.startsWith('<')),
  'scripts/qa-planetary-fauna-browser-v4.mjs'])].sort()) {
  report.sourceHashes[source] = digest(await fs.readFile(path.resolve(root, source)));
}
const launchBrowser = () => chromium.launch({ executablePath, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
report.canvasBackend = 'software-2d (--disable-gpu --disable-accelerated-2d-canvas)';
report.processIsolation = 'A fresh Chromium process owns each independent scenario and is closed before the next one.';
let page, browser, pageMetrics;
const persistProgress = () => writeFileSync(path.join(out, 'progress.json'), JSON.stringify(report, null, 2) + '\n');
const mark = (stage, detail) => {
  report.steps.push({ at: new Date().toISOString(), scenario: selectedCase, stage, ...(detail ? { detail } : {}) });
  persistProgress(); console.log('STEP ' + selectedCase + ': ' + stage);
};
const evaluatePage = (...args) => within(page.evaluate(...args), 10000, selectedCase + ': page.evaluate');
const sampleMemory = async (scenario, stage) => {
  const sample = { scenario, stage, at: new Date().toISOString(), nodeRss: process.memoryUsage().rss,
    resources: resourceSample(process.pid) };
  try {
    const metrics = await within(pageMetrics.send('Performance.getMetrics'), 2500, 'CDP memory observation');
    for (const name of ['JSHeapUsedSize', 'JSHeapTotalSize', 'Nodes', 'Documents'])
      sample[name] = metrics.metrics.find(metric => metric.name === name)?.value ?? null;
  } catch (error) { sample.unavailable = String(error); }
  report.memorySamples.push(sample);
};
const check = (label, condition) => { assert.ok(condition, label); report.checks.push(label); persistProgress(); console.log('PASS ' + label); };
const state = () => evaluatePage(() => {
  const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  if (!game) return null;
  const p = game.player;
  return { identity: game.planetarySceneV4, elapsed: game.elapsed, paused: game.paused,
    blocked: game.planetaryCheckpointBlockedV1, completed: [...game.completedObjectives], floorY: game.world.floorY,
    player: { x: p.x, y: p.y, width: p.width, height: p.height, health: p.health, energy: p.energy,
      grounded: p.grounded, scanCooldown: p.scanCooldown, meleePhase: p.melee.phase },
    enemies: game.enemies.map(e => ({ id: e.id, rosterId: e.authoredRosterIdV1, x: e.x, y: e.y,
      width: e.width, height: e.height, facing: e.facing, alive: e.alive, active: e.active,
      health: e.health, maxHealth: e.maxHealth, scanned: e.scanned, observedAtSeconds: e.planetaryObservedAtV3 ?? null })),
    objectives: game.customLevel.authoredScene.objectives.map(objective => ({ id: objective.id, action: objective.action,
      complete: game.completedObjectives.has(objective.id), sites: objective.sites.map(site => ({ ...site,
        heldSeconds: game.authoredRuntimeV1?.heldSeconds[site.id] ?? 0 })) })) };
});
const campaign = () => evaluatePage(() => window.__planetaryFaunaUiQaV4.snapshot());
const journal = async () => (await campaign()).journal;
const screenshot = async (name, locator) => {
  mark('capture ' + name);
  const capture = locator ? locator.screenshot({ path: path.join(out, name), timeout: 20000 }) :
    page.screenshot({ path: path.join(out, name), fullPage: true, timeout: 20000 });
  await within(capture, 22000, 'capture ' + name);
  report.screenshots.push(name); persistProgress();
};
const pause = async () => {
  if (!(await state()).paused) await page.getByRole('button', { name: 'Mettre en pause, consulter la carte et le sac', exact: true }).click();
};
const resume = async () => {
  if ((await state()).paused) await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.locator('canvas.hunt-canvas').focus();
};
const scanReady = () => page.waitForFunction(() => {
  const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
  return game && !game.paused && game.player.scanCooldown <= 0;
}, null, { timeout: 60000 });
const openField = async () => {
  assert.deepEqual((await campaign()).levelErrors, []);
  await page.getByRole('button', { name: 'Commencer la descente', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
  const start = page.getByRole('button', { name: 'Commencer la chasse', exact: true });
  if (await start.isVisible()) await start.click();
  await page.locator('canvas.hunt-canvas').focus();
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas')?.__huntQaState?.elapsed > .1);
};
const walkTo = async centerX => {
  await resume(); const before = await state(), right = before.player.x + before.player.width / 2 < centerX;
  const key = right ? 'ArrowRight' : 'ArrowLeft'; await page.keyboard.down(key);
  try { await page.waitForFunction(({ centerX, right }) => {
    const p = document.querySelector('canvas.hunt-canvas')?.__huntQaState?.player;
    return p && (right ? p.x + p.width / 2 >= centerX : p.x + p.width / 2 <= centerX);
  }, { centerX, right }, { timeout: 30000 }); } finally { await page.keyboard.up(key); }
};
const activate = async scenario => {
  const camp = (await state()).objectives.find(objective => objective.id.endsWith('-camp'));
  await walkTo(camp.sites[0].x);
  const before = await state(), held = before.objectives.find(objective => objective.id === camp.id).sites[0];
  const nativeDeadline = before.elapsed + Math.max(0, held.holdSeconds - held.heldSeconds) + .3;
  const evidence = { scenario, before, nativeDeadline, wallGuardMs: 60000 };
  report.nativeWaits.push(evidence);
  try {
    const outcome = await page.waitForFunction(({ objectiveId, nativeDeadline }) => {
      const game = document.querySelector('canvas.hunt-canvas')?.__huntQaState;
      if (!game) return false;
      if (game.completedObjectives.has(objectiveId)) return 'complete';
      return game.elapsed > nativeDeadline ? 'native-budget-exhausted' : false;
    }, { objectiveId: camp.id, nativeDeadline }, { timeout: 60000 });
    evidence.status = await outcome.jsonValue(); await outcome.dispose();
  } catch (error) {
    evidence.status = error.name === 'TimeoutError' ? 'wall-guard-exhausted' : 'observation-error';
    evidence.error = String(error); throw error;
  } finally { evidence.after = await state().catch(() => null); }
  assert.equal(evidence.status, 'complete', JSON.stringify(evidence));
  const entry = evidence.after.objectives.find(objective => objective.id.endsWith('-entry'));
  if (entry) {
    await walkTo(entry.sites[0].x); await page.keyboard.press('KeyE');
    await page.waitForFunction(id => document.querySelector('canvas.hunt-canvas').__huntQaState.completedObjectives.has(id), entry.id);
  }
  await page.waitForFunction(() => document.querySelector('canvas.hunt-canvas').__huntQaState.enemies.every(enemy => enemy.active));
};
const place = async (scenario, actorId, mode = 'scan') => {
  const observation = await evaluatePage(({ actorId, mode }) => {
    const game = document.querySelector('canvas.hunt-canvas').__huntQaState, p = game.player;
    const e = game.enemies.find(enemy => enemy.id === actorId), original = { x: p.x, y: p.y };
    const gap = mode === 'melee' ? 8 : 130;
    p.x = e.x - p.width - gap; p.y = game.world.floorY - p.height;
    p.velocityX = 0; p.velocityY = 0; p.grounded = true; p.climbing = false; p.climbZoneId = null;
    const center = actor => ({ x: actor.x + actor.width / 2, y: actor.y + actor.height / 2 });
    return { actorId, mode, original, placed: { x: p.x, y: p.y },
      enemy: { id: e.id, x: e.x, y: e.y, health: e.health, scanned: e.scanned, active: e.active },
      range: Math.hypot(center(p).x - center(e).x, center(p).y - center(e).y),
      lineOfSight: window.__planetaryFaunaUiQaV4.lineOfSight(center(p), center(e), game.world,
        game.world.covers.filter(cover => !game.brokenPillarIds.has(cover.id))) };
  }, { actorId, mode });
  report.geometrySetups.push({ scenario, ...observation });
  await page.locator('canvas.hunt-canvas').focus(); return observation;
};
const visibleDraw = (row, sheet) => {
  if (row.source.length !== 4 || row.destination.length !== 4 || row.alpha <= 0) return false;
  const bounds = sheet.alphaBounds[row.source[0] / sheet.frameWidth]; if (!bounds) return false;
  const [dx, dy, dw, dh] = row.destination, m = row.matrix;
  const left = dx + bounds[0] * dw / sheet.frameWidth, top = dy + bounds[1] * dh / sheet.frameHeight;
  const right = left + bounds[2] * dw / sheet.frameWidth, bottom = top + bounds[3] * dh / sheet.frameHeight;
  const points = [[left, top], [right, top], [left, bottom], [right, bottom]].map(([x, y]) =>
    ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f }));
  return Math.max(...points.map(p => p.x)) > 0 && Math.min(...points.map(p => p.x)) < row.canvas.width &&
    Math.max(...points.map(p => p.y)) > 0 && Math.min(...points.map(p => p.y)) < row.canvas.height;
};

try {
  for (const specimen of specimens.filter(row => row.scenario === selectedCase)) {
    const { scenario, bodyId, region, rosterId, count } = specimen;
    const temporaryBefore = new Set(await fs.readdir(tmpdir()));
    browser = await launchBrowser(); report.browser = browser.version();
    const temporaryRun = { scenario, directories: (await fs.readdir(tmpdir()))
      .filter(name => !temporaryBefore.has(name) && /^playwright[_-]/.test(name)) };
    report.temporaryRuns.push(temporaryRun);
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'fr-FR' });
    page = await context.newPage(); page.setDefaultTimeout(30000);
    pageMetrics = await context.newCDPSession(page); await within(pageMetrics.send('Performance.enable'), 10000, 'CDP observation startup');
    page.on('crash', () => report.crashes.push({ scenario, at: new Date().toISOString() }));
    page.on('pageerror', error => report.errors.push({ scenario, message: error.message }));
    page.on('console', message => {
      if (message.type() !== 'error') return;
      const location = message.location(), url = location.url;
      report.consoleErrors.push({ scenario, message: message.text(), url,
        path: url && /^https?:/.test(url) ? new URL(url).pathname : null,
        lineNumber: location.lineNumber, columnNumber: location.columnNumber });
    });
    page.on('response', response => {
      const pathname = new URL(response.url()).pathname;
      if (/^\/(?:game|assets|audio|sprites|fonts)\//.test(pathname)) report.requests.push({ scenario, path: pathname, status: response.status() });
      if (response.status() >= 400) report.missingAssets.push({ scenario, path: pathname, status: response.status() });
    });
    await page.addInitScript(() => {
      window.__HUNT_QA_EXPOSE__ = true; window.__planetaryFaunaDrawsV4 = [];
      const original = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        const image = args[0], src = image instanceof HTMLImageElement ? image.currentSrc || image.src : '';
        if (src.includes('/sprites/v8/ecology/common/')) {
          const matrix = this.getTransform();
          window.__planetaryFaunaDrawsV4.push({ at: performance.now(), path: new URL(src).pathname,
            source: args.slice(1, 5), destination: args.slice(5), alpha: this.globalAlpha,
            matrix: { a: matrix.a, b: matrix.b, c: matrix.c, d: matrix.d, e: matrix.e, f: matrix.f },
            canvas: { width: this.canvas.width, height: this.canvas.height } });
          if (window.__planetaryFaunaDrawsV4.length > 1200) window.__planetaryFaunaDrawsV4.shift();
        }
        return original.apply(this, args);
      };
    });
    const evidence = { ...specimen, contacts: [] }; report.scenarios.push(evidence);
    console.log('STEP ' + scenario + ': dossier, camp and native contacts');
    await page.goto(origin + '/?body=' + bodyId + '&region=' + region, { waitUntil: 'networkidle' });
    await page.locator('[data-planetary-dossier-v1]').waitFor();
    await page.locator('[data-planetary-region-v2="' + bodyId + '-region-' + region + '"]').click();
    check(scenario + ': V4 dossier describes optional contact observation',
      (await page.locator('[data-planetary-fauna-v4]').innerText()).includes('facultatifs'));
    if (scenario === 'ferrum-synth') await page.locator('[data-planetary-camp-load-v1="wolf-trace-syringe"]').fill('1');
    await page.locator('[data-planetary-route-v1="low"]').click();
    const departure = (await journal()).active;
    check(scenario + ': departure freezes the original animal and all distinct additions',
      departure.encounterVersion === 4 && departure.encountersAtDeparture.length === count &&
      new Set(departure.encountersAtDeparture.map(contact => contact.actorId)).size === count &&
      departure.encountersAtDeparture.slice(1).every(contact => contact.rosterId === rosterId));
    await openField(); const dormant = await state();
    await sampleMemory(scenario, 'native-entry');
    check(scenario + ': all native bodies remain dormant before their real prerequisite',
      dormant.enemies.length === count && dormant.enemies.every(enemy => enemy.alive && !enemy.active && !enemy.scanned));
    await activate(scenario);
    check(scenario + ': real camp/entry actions activate all the same individuals', (await state()).enemies.every(enemy => enemy.active));
    if (scenario === 'ferrum-synth') {
      await pause(); await page.locator('[data-planetary-camp-open-v1]').click();
      await page.locator('[data-camp-cargo-deposit="wolf-trace-syringe"]').click();
      check('V4 camp: the existing depot accepts one owned carried dose',
        (await campaign()).cargo.camps[bodyId + '-region-1'].supplies['wolf-trace-syringe'] === 1);
      check('V4 camp: full native Wolf tools cannot consume another depot dose',
        await page.locator('[data-camp-cargo-reload="wolf-trace-syringe"]').isDisabled());
      await screenshot(scenario + '-01-depot.png');
      await page.locator('[data-camp-cargo-close]').click(); await resume();
    }
    const targets = departure.encountersAtDeparture.slice(1);
    for (const [index, target] of targets.entries()) {
      mark('target ' + index + ': await native scan readiness');
      await resume(); await scanReady();
      const setup = await place(scenario, target.actorId);
      check(scenario + ': target ' + index + ' is physically visible and within scan reach', setup.lineOfSight && setup.range <= 230);
      const beforeScan = await state(); await page.keyboard.press('KeyV');
      await page.waitForFunction(id => document.querySelector('canvas.hunt-canvas').__huntQaState.enemies
        .some(enemy => enemy.id === id && enemy.scanned && enemy.planetaryObservedAtV3 !== undefined), target.actorId);
      const observed = await state(), actor = observed.enemies.find(enemy => enemy.id === target.actorId);
      check(scenario + ': V records only the active identified target with native time and energy',
        actor.scanned && actor.observedAtSeconds >= beforeScan.elapsed && observed.player.energy < beforeScan.player.energy);
      await page.waitForFunction(src => window.__planetaryFaunaDrawsV4.some(row => row.path === src), HUNT_PLANETARY_FAUNA_SHEETS_V4[rosterId].src);
      await screenshot(scenario + '-02-observation-' + index + '.png', page.locator('canvas.hunt-canvas'));
      mark('target ' + index + ': place player for native melee', { target: target.actorId });
      const meleePlacement = await place(scenario, target.actorId, 'melee');
      mark('target ' + index + ': wait for grounded idle player', meleePlacement);
      await page.waitForFunction(() => {
        const p = document.querySelector('canvas.hunt-canvas').__huntQaState.player;
        return p.grounded && p.melee.phase === 'idle' && p.melee.defensePhase === 'neutral';
      });
      const healthy = (await state()).enemies.find(enemy => enemy.id === target.actorId);
      mark('target ' + index + ': press native melee key', { native: await state() });
      await page.keyboard.press('KeyJ');
      mark('target ' + index + ': wait for real native wound');
      await page.waitForFunction(({ id, health }) => document.querySelector('canvas.hunt-canvas').__huntQaState.enemies
        .some(enemy => enemy.id === id && enemy.health < health), { id: target.actorId, health: healthy.health });
      mark('target ' + index + ': pause after native wound');
      await pause(); const wounded = (await state()).enemies.find(enemy => enemy.id === target.actorId);
      check(scenario + ': real melee wounds the same individual without replacing it', wounded.alive && wounded.health > 0 && wounded.health < healthy.health);
      evidence.contacts.push({ target, observed: actor, wounded });
      await screenshot(scenario + '-03-blessure-' + index + '.png', page.locator('canvas.hunt-canvas'));
    }
    const draws = await evaluatePage(() => window.__planetaryFaunaDrawsV4);
    const sheet = HUNT_PLANETARY_FAUNA_SHEETS_V4[rosterId], selectedDraws = draws.filter(row => row.path === sheet.src);
    report.drawSamples.push({ scenario, rosterId, samples: selectedDraws.slice(-240) });
    check(scenario + ': the correct existing V8 image is actually drawn with visible pixels', selectedDraws.some(row => visibleDraw(row, sheet)));
    check(scenario + ': native hit state uses the existing hurt frame', selectedDraws.some(row => row.source[0] === 4 * sheet.frameWidth));
    mark('save fault and exact retry');
    await evaluatePage(() => window.__planetaryFaunaUiQaV4.refuseNextWrite('before-write'));
    const beforeFault = await evaluatePage(() => window.__planetaryFaunaUiQaV4.durable());
    await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
    await page.locator('[data-planetary-checkpoint-retry]').waitFor();
    const refused = await state(), retained = await evaluatePage(() => window.__planetaryFaunaUiQaV4.pending());
    check(scenario + ': failed checkpoint keeps the scene paused and durable bytes unchanged', refused.paused && retained &&
      await evaluatePage(() => window.__planetaryFaunaUiQaV4.durable()) === beforeFault);
    await page.locator('[data-planetary-checkpoint-retry]').click();
    await page.waitForFunction(() => window.__planetaryFaunaUiQaV4.pending() === null);
    await page.getByRole('button', { name: 'Suspendre et sauvegarder', exact: true }).click();
    await page.getByRole('button', { name: 'Rouvrir la reconnaissance conservée', exact: true }).waitFor();
    const saved = (await journal()).active;
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).waitFor();
    check(scenario + ': complete page reload preserves every byte of the confirmed V4 active scene', JSON.stringify(saved) === JSON.stringify((await journal()).active));
    await page.getByRole('button', { name: 'Reprendre sur le terrain', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-hunt-authored-assets-ready]')?.dataset.huntAuthoredAssetsReady === 'true');
    await page.waitForFunction(() => !!document.querySelector('canvas.hunt-canvas')?.__huntQaState);
    const restored = await state(), nativeBefore = saved.checkpoint.snapshot.checkpoint.enemies;
    check(scenario + ': native restoration retains all actor IDs, species, wounds and observations',
      restored.enemies.length === nativeBefore.length && restored.enemies.every((enemy, index) => {
        const before = nativeBefore[index];
        return enemy.id === before.id && enemy.rosterId === before.authoredRosterIdV1 && enemy.health === before.health &&
          enemy.maxHealth === before.maxHealth && enemy.alive === before.alive && enemy.scanned === before.scanned;
      }));
    await screenshot(scenario + '-04-reprise.png');
    await pause(); await page.getByRole('button', { name: 'Interrompre la reconnaissance', exact: true }).click();
    await page.locator('[data-planetary-fauna-report-v4]').waitFor();
    check(scenario + ': return UI separates the identified contacts',
      await page.locator('[data-planetary-contact-report-v4]').count() === count);
    await page.locator('[data-planetary-report-v1]').click();
    await page.waitForFunction(() => window.__planetaryFaunaUiQaV4.snapshot().journal.active === null);
    const closed = await journal(), progress = closed.bodies[bodyId].regions[bodyId + '-region-' + region];
    evidence.receipt = closed.lastReturn; evidence.progress = progress.contacts;
    check(scenario + ': confirmed return retains independent wounds and observations for every target', targets.every(target => {
      const stored = progress.contacts.find(contact => contact.actorId === target.actorId);
      const before = restored.enemies.find(enemy => enemy.id === target.actorId);
      return stored.observed && stored.healthRatio > 0 && stored.healthRatio < 1 &&
        Math.abs(stored.healthRatio - before.health / before.maxHealth) < 1e-12;
    }));
    check(scenario + ': withdrawal grants no extra cache or extraction', closed.lastReturn.outcome === 'abandoned' && progress.extractions === 1 &&
      closed.bodies[bodyId].claimedCacheRegionIds.length === region);
    await page.locator('[data-planetary-region-v2="' + bodyId + '-region-' + region + '"]').click();
    check(scenario + ': dossier exposes each recorded contact independently', await page.locator('[data-planetary-contact-v4]').count() === targets.length);
    await page.setViewportSize({ width: 320, height: 850 });
    check(scenario + ': 320px dossier has no horizontal page overflow',
      await evaluatePage(() => document.documentElement.scrollWidth <= innerWidth));
    await screenshot(scenario + '-05-carnet-mobile.png', page.locator('[data-planetary-dossier-v1]'));
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.locator('[data-planetary-route-v1="high"]').click();
    const revisit = (await journal()).active;
    check(scenario + ': the second route keeps the same regional identities and saved health',
      revisit.routeId === 'high' && revisit.runId !== departure.runId && revisit.encountersAtDeparture.every((contact, index) =>
        contact.actorId === progress.contacts[index].actorId && contact.healthRatio === progress.contacts[index].healthRatio &&
        contact.observed === progress.contacts[index].observed));
    await openField(); const revisited = await state();
    check(scenario + ': actual revisit instantiates every contact with the retained state', revisited.enemies.every((enemy, index) =>
      enemy.id === progress.contacts[index].actorId && enemy.scanned === progress.contacts[index].observed &&
      Math.abs(enemy.health / enemy.maxHealth - progress.contacts[index].healthRatio) < 1e-12));
    evidence.trace = await evaluatePage(() => window.__planetaryFaunaUiQaV4.trace);
    await sampleMemory(scenario, 'after-revisit');
    await within(context.close(), 10000, 'Chromium context closure'); page = null; pageMetrics = null;
    await within(browser.close(), 10000, 'Chromium process closure'); browser = null;
    temporaryRun.remainingAfterClose = temporaryRun.directories.filter(name => existsSync(path.join(tmpdir(), name)));
    check(scenario + ': Chromium temporary profile and artifacts are removed before the next scenario',
      temporaryRun.remainingAfterClose.length === 0);
    console.log('STEP ' + scenario + ': passed');
  }
  const added = specimens.filter(row => row.scenario === selectedCase).map(row => row.rosterId);
  check(selectedCase + ': its original V8 sheet was served successfully to the real native scene', added.every(id =>
    report.requests.some(row => row.path === HUNT_PLANETARY_FAUNA_SHEETS_V4[id].src && row.status === 200)));
  report.contactAssetHashes = {};
  for (const id of added) {
    const sheet = HUNT_PLANETARY_FAUNA_SHEETS_V4[id], bytes = await fs.readFile(path.join(root, 'public', sheet.src));
    report.contactAssetHashes[id] = { path: 'public' + sheet.src, bytes: bytes.length, sha256: digest(bytes) };
    check('Original PNG bytes preserved for ' + id, digest(bytes) === sheet.sourceSha256);
  }
  check('No required regional, V8 contact or Wolf asset is missing', !report.missingAssets.some(row =>
    row.path.startsWith('/game/planetary-v1/') || row.path.includes('/sprites/v8/ecology/common/') || row.path.includes('/wolf-')));
  report.unattributedConsoleErrors = report.consoleErrors.filter(error => !error.path ||
    !report.missingAssets.some(failed => failed.path === error.path && failed.scenario === error.scenario));
  check('Every console error is attributed to its observed failed HTTP resource', report.unattributedConsoleErrors.length === 0);
  check('No JavaScript error occurred during the V4 scenarios', report.errors.length === 0);
  report.changedSourcesDuringRun = [];
  for (const [source, hash] of Object.entries(report.sourceHashes)) {
    if (digest(await fs.readFile(path.resolve(root, source))) !== hash) report.changedSourcesDuringRun.push(source);
  }
  check('The complete compiled production source set stayed unchanged during this proof', report.changedSourcesDuringRun.length === 0);
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = String(error); process.exitCode = 1;
  console.error(report.failure); persistProgress();
  if (page) {
    const observations = await Promise.allSettled([
      within(state(), 3000, 'failure native state'), within(campaign(), 3000, 'failure campaign state'),
      within(evaluatePage(() => window.__planetaryFaunaUiQaV4?.trace), 3000, 'failure persistence trace'),
      within(page.locator('body').innerText(), 3000, 'failure visible text'),
      sampleMemory(report.scenarios.at(-1)?.scenario ?? 'unknown', 'failure'),
      within(screenshot('failure.png'), 3000, 'failure capture'),
    ]);
    for (const [index, key] of ['nativeAtFailure', 'campaignAtFailure', 'traceAtFailure', 'visibleText'].entries()) {
      const observed = observations[index];
      report[key] = observed.status === 'fulfilled' ? observed.value : { unavailable: String(observed.reason) };
    }
    report.failureCollection = observations.map((result, index) => ({ index, status: result.status,
      ...(result.status === 'rejected' ? { error: String(result.reason) } : {}) }));
  }
} finally {
  if (browser) report.browser = browser.version();
  report.missingAssets = [...new Map(report.missingAssets.map(item => [item.path, { ...item,
    scenarios: [...new Set(report.missingAssets.filter(other => other.path === item.path).map(other => other.scenario))] }])).values()];
  report.assetScope = 'Regional props, the actual V8 contact sheets and Wolf assets are required. Every other failed host resource remains listed with its URL and all affected scenarios; it is not counted as successfully loaded.';
  const observed = [...new Set(report.requests.map(item => 'public' + item.path))].sort();
  if (browser) {
    try { await within(browser.close(), 10000, 'Final Chromium closure'); }
    catch (error) {
      report.cleanupFailure = String(error); report.status = 'failed'; process.exitCode = 1;
      report.terminatedChildren = resourceSample(process.pid).processes.filter(row => row.pid !== process.pid);
      for (const child of [...report.terminatedChildren].reverse()) { try { process.kill(child.pid, 'SIGKILL'); } catch { /* Already exited. */ } }
    }
  }
  server.closeAllConnections();
  await within(new Promise(resolve => server.close(resolve)), 3000, 'Evidence server closure');
  await fs.rm(buildOut, { recursive: true, force: true });
  report.finishedAt = new Date().toISOString(); persistProgress();
  await fs.writeFile(path.join(out, 'observed-assets.json'), JSON.stringify({ source: report.scope, paths: observed }, null, 2) + '\n');
  await fs.writeFile(path.join(out, 'summary.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('Report: ' + path.join(out, 'summary.json'));
}
