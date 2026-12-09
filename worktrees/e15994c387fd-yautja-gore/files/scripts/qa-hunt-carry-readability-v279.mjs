import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseOutput = resolve(root, 'production/hunt-feedback-v279/visual');
await mkdir(baseOutput, { recursive: true });
const attempts = (await readdir(baseOutput)).filter(name => /^attempt\d+$/.test(name)).map(name => Number(name.slice(7)));
const output = resolve(baseOutput, `attempt${String(Math.max(0, ...attempts) + 1).padStart(2, '0')}`);
await mkdir(output);
const hash = data => createHash('sha256').update(data).digest('hex');
const baselineRef = execFileSync('git', ['rev-parse', process.env.HUNT_CARRY_BASELINE ?? 'dd85aa113c2794397d695392791bad731558b4cb'],
  { cwd: root, encoding: 'utf8' }).trim();
const baselineLabel = baselineRef === 'dd85aa113c2794397d695392791bad731558b4cb' ? 'V278' : baselineRef.slice(0, 12);
const driverPath = fileURLToPath(import.meta.url), fixturePath = resolve(root, 'tests/browser/hunt-carry-readability-v279.fixture.jsx');
const driverSource = readFileSync(driverPath), fixtureSource = readFileSync(fixturePath);
await Promise.all([writeFile(resolve(output, 'driver.mjs.txt'), driverSource),
  writeFile(resolve(output, 'fixture.jsx.txt'), fixtureSource)]);
// Every tracked production change is substituted from V278 in the before
// bundle. New V279 modules are reached only by current production imports.
const changedPaths = execFileSync('git', ['diff', '--name-only', baselineRef, '--', 'app'],
  { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
const baselineSources = new Map();
for (const path of changedPaths) {
  try { baselineSources.set(resolve(root, path), execFileSync('git', ['show', `${baselineRef}:${path}`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] })); }
  catch { /* An added V279-only module has no V278 source or baseline import. */ }
}
const sources = { baseline: {}, current: {} }, assets = new Map(), missing = new Set(), errors = [], checks = [];
const report = { createdAt: new Date().toISOString(), status: 'running', baselineRef, baselineLabel,
  currentLabel: 'V279', changedProductionPaths: changedPaths,
  driverSha256: hash(driverSource), fixtureSha256: hash(fixtureSource), checks,
  scope: 'Native Canvas comparison and native simulation of carried turns, with makeEnemy marine dimensions 66 x 96 left intact. Controlled prey admission and defeated actor; static suspended samples use a documented hydrated socket, while the separate eight-frame hoist uses one admitted native operation through its final receipt. Not a mounted campaign, benchmark, full build or artistic 1:1 certification.',
  instrumentation: 'QA exports expose existing production functions and the V270 native asset bank. No production function is replaced; the baseline uses tracked production files at the recorded V278 commit. No synthetic sprites or browser events.',
  chromiumArgs: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-accelerated-2d-canvas'] };
const bundles = {}, samples = { baseline: {}, current: {} }, hoists = {};
const scenarios = [
  { id: '01-carry-right', title: 'Portage · droite', facing: 1 },
  { id: '02-carry-left', title: 'Portage · gauche', facing: -1 },
  { id: '03-carry-turn', title: 'Demi-tour · inertie réelle', facing: -1, turn: true },
  { id: '04-reduced-motion', title: 'Mouvements réduits', facing: 1, reducedMotion: true },
  { id: '05-reduced-gore', title: 'Gore réduit', facing: -1, reducedGore: true },
  { id: '06-modular', title: 'Anatomie modulaire · bouclier rangé', facing: -1, variantId: 'series03-bone-shield-spear' },
  { id: '07-cloak', title: 'Camouflage · transition native', facing: 1, cloak: true },
  { id: '08-thermal', title: 'Vision thermique', facing: 1, vision: 'thermal' },
  { id: '09-electro', title: 'Vision électromagnétique', facing: 1, vision: 'electro' },
  { id: '10-predtech', title: 'Vision technologie Yautja', facing: 1, vision: 'predtech' },
  { id: '11-suspended-right', title: 'Suspension · chasseur proche à droite', kind: 'suspended', facing: 1 },
  { id: '12-suspended-left', title: 'Suspension · chasseur proche à gauche', kind: 'suspended', facing: -1 },
  { id: '13-suspended-clear-right', title: 'Suspension · éloignement réel à droite', kind: 'suspended', facing: 1, away: true },
  { id: '14-suspended-clear-left', title: 'Suspension · éloignement réel à gauche', kind: 'suspended', facing: -1, away: true },
];
const nearPoint = (a, b, label) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-8, label);
// Native trophy claims receive fresh UUIDs in each independent encounter.
// Preserve their actual IDs in the report and compare their semantic fields;
// pause/repaint comparisons below still require each original ID unchanged.
const comparablePhysical = state => ({ ...state,
  drops: state.drops.map(drop => ({ ...drop, claim: { ...drop.claim, id: '<native-per-run-claim-id>' } })) });
const strip = sample => { const result = { ...sample }; delete result.png; return result; };
function assertNativeDimensions(sample) {
  assert.deepEqual(sample.nativeDimensions, { width: 66, height: 96 }, 'makeEnemy supplies the unchanged marine dimensions');
  assert.equal(sample.physical.body.width, 66); assert.equal(sample.physical.body.height, 96);
}
function assertProtectedCues(sample) {
  assert.ok(sample.cues.length > 0, 'the real secondary trophy remains present');
  for (const { layout } of sample.cues) {
    assert.equal(layout?.compact, true, 'the current annotation leaves the protected silhouette');
    const b = layout.protectedBounds, p = layout.point, halfWidth = Math.max(19, layout.labelMaxWidth / 2);
    assert.ok(b, 'production provides a body/cable envelope');
    assert.ok(p.x + halfWidth <= b.x || p.x - halfWidth >= b.x + b.width ||
      p.y + 19 <= b.y || p.y - 44 >= b.y + b.height, 'ring and label bounds do not overlap the protected body/cable');
  }
}
async function saveImage(name, png) {
  const bytes = Buffer.from(png.split(',')[1], 'base64');
  await writeFile(resolve(output, name + '.png'), bytes);
  return { file: name + '.png', sha256: hash(bytes), bytes: bytes.length };
}
async function check(name, run) {
  try { const evidence = await run(); checks.push({ name, status: 'pass', evidence }); console.log('PASS', name); }
  catch (error) { checks.push({ name, status: 'fail', error: String(error) }); throw error; }
}
let server, browser, failure;
try {
  for (const variant of ['baseline', 'current']) {
    const result = await build({ absWorkingDir: root, entryPoints: ['tests/browser/hunt-carry-readability-v279.fixture.jsx'],
      bundle: true, write: false, format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022',
      external: ['/game/*', '/assets/*'], outfile: '/tmp/hunt-carry-readability-v279/fixture.js', logLevel: 'silent',
      plugins: [{ name: 'native-source-comparison-and-qa-exports', setup(builder) {
        builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
          if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
          const bytes = variant === 'baseline' && baselineSources.has(args.path)
            ? baselineSources.get(args.path) : readFileSync(args.path);
          sources[variant][relative(root, args.path)] = hash(bytes);
          let contents = bytes.toString();
          if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
            const anchor = '    canvas,\n    /** Ground anchor in top-left texture coordinates';
            assert.ok(contents.includes(anchor)); contents = contents.replace(anchor, '    qaBank: bank,\n' + anchor);
            const hasCarry = /function currentHuntCarcassCarryV278\b/.test(contents);
            const hasCue = /function currentHuntTrophyCueV278\b/.test(contents);
            if (hasCarry) contents += '\nimport { huntCarcassCarryCableV278 as qaCarryCableV278 } from "./systems/huntCarcassCarryPresentationV278";\n';
            contents += '\nimport { huntSuspensionCableV271 as qaHuntSuspensionCableV271 } from "./systems/huntSuspensionPresentationV271";\n';
            contents += '\nexport const qaHuntFeedbackV270 = { makeGameState, makeEnemy, stepGame, damageEnemy, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, currentHuntFieldWorkV112, currentHuntSuspensionV271, forceDecloak, renderGame, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, drawNamedTrophyAtAnchor, createModularHunterCanvasRenderer, cullEnvironmentDecorPlacements, environmentDecorPlacementsForMission, trophyHarvestPoint, trophyHarvestInReach, ' +
              (hasCarry ? 'currentHuntCarcassCarryV278, qaCarryCableV278' : 'currentHuntCarcassCarryV278: null, qaCarryCableV278: null') + ', ' +
              (hasCue ? 'currentHuntTrophyCueV278' : 'currentHuntTrophyCueV278: null') + ', qaHuntSuspensionCableV271 };\n';
          }
          if (args.path === resolve(root, 'tests/browser/hunt-feedback-v270.fixture.tsx'))
            contents += '\nexport const qaHuntCarryBaseV279 = { native, bank, mission, loadout, appearance, renderer, newGame };\n';
          const extension = extname(args.path).slice(1);
          return { contents, loader: extension === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : extension };
        });
      } }, { name: 'case-sensitive-biomask-modules', setup(builder) {
        builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
          args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
      } }],
    });
    bundles[variant] = { js: result.outputFiles.find(file => file.path.endsWith('.js')).contents,
      css: result.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '' };
  }
  report.bundles = Object.fromEntries(Object.entries(bundles).map(([name, value]) => [name, hash(value.js)]));
  const comparisonPath = 'tests/browser/hunt-carry-image-comparison-v279.mjs';
  const comparison = await build({ absWorkingDir: root, entryPoints: [comparisonPath],
    bundle: true, write: false, format: 'esm', platform: 'browser', target: 'es2022', logLevel: 'silent' });
  const comparisonJs = comparison.outputFiles[0].contents;
  report.comparison = { source: comparisonPath, sha256: hash(readFileSync(resolve(root, comparisonPath))),
    bundleSha256: hash(comparisonJs), scope: 'Exact PNG pixel comparison in a fresh document without loading the game.' };
  const publicRoot = await realpath(resolve(root, 'public'));
  const mime = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json' };
  server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
      if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      if (path === '/comparison' || path === '/comparison.js') {
        res.writeHead(200, { 'content-type': path.endsWith('.js') ? 'text/javascript' : 'text/html' });
        res.end(path.endsWith('.js') ? comparisonJs : '<!doctype html><meta charset="utf-8"><script type="module" src="/comparison.js"></script>');
        return;
      }
      const match = /^\/(baseline|current)(?:\/(fixture\.(js|css)))?\/?$/.exec(path);
      if (match) {
        const variant = match[1], extension = match[3];
        res.writeHead(200, { 'content-type': extension === 'js' ? 'text/javascript' : extension === 'css' ? 'text/css' : 'text/html' });
        res.end(extension ? bundles[variant][extension] : `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#09110f}canvas{display:block;max-width:100%}</style><link rel="stylesheet" href="/${variant}/fixture.css"><div id="root"></div><script type="module" src="/${variant}/fixture.js"></script>`);
        return;
      }
      if (!/^\/(game|assets|audio)\//.test(path) || path.includes('\\')) throw new Error('Not a native asset path');
      const target = await realpath(resolve(publicRoot, '.' + path));
      if (!target.startsWith(publicRoot + sep)) throw new Error('Outside the native public root');
      const bytes = await readFile(target); assets.set(path, { bytes: bytes.length, sha256: hash(bytes) });
      res.writeHead(200, { 'content-type': mime[extname(target)] ?? 'application/octet-stream' }); res.end(bytes);
    } catch { missing.add((req.url ?? '').split('?')[0]); res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium',
    headless: true, args: report.chromiumArgs });
  report.chromiumVersion = browser.version();
  let page;
  const loaded = {};
  for (const variant of ['baseline', 'current']) {
    // Keep the before and after documents in separate renderer lifetimes.
    // Historical attempts record page crashes while reusing one loaded page;
    // the production bundle and browser flags are unchanged by this isolation.
    if (page) { await browser.close(); browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true, args: report.chromiumArgs }); }
    page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    page.on('pageerror', error => errors.push(String(error))); page.on('crash', () => errors.push('Page crashed'));
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(`${origin}/${variant}`);
    await page.waitForFunction(() => window.huntCarryReadabilityV279, null, { timeout: 60000 });
    loaded[variant] = await page.evaluate(() => window.huntCarryReadabilityV279.assets());
    assert.deepEqual(loaded[variant].missing, []); assert.deepEqual(loaded[variant].body, [1024, 1536]);
    assert.equal(loaded[variant].trophy.loaded, true, 'the actual native V18 object must be loaded');
    for (const scenario of scenarios) {
      const sample = await page.evaluate(options => window.huntCarryReadabilityV279.render(options), scenario);
      samples[variant][scenario.id] = sample;
      sample.image = await saveImage(`${variant}-${scenario.id}`, sample.png);
      console.log('RENDER', variant, scenario.id);
    }
    const hoist = await page.evaluate(() => window.huntCarryReadabilityV279.hoistSequence());
    for (const [index, frame] of hoist.frames.entries())
      frame.image = await saveImage(`${variant}-hoist-${String(index + 1).padStart(2, '0')}`, frame.png);
    hoists[variant] = hoist;
    console.log('RENDER', variant, 'native-hoist-sequence', hoist.frames.length);
  }
  report.loaded = loaded;
  await browser.close();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium',
    headless: true, args: report.chromiumArgs });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error))); page.on('crash', () => errors.push('Comparison page crashed'));
  await page.goto(`${origin}/comparison`);
  await page.waitForFunction(() => window.huntCarryImageComparisonV279);
  for (const scenario of scenarios) await check(scenario.title, async () => {
    const before = samples.baseline[scenario.id], after = samples.current[scenario.id];
    assertNativeDimensions(before); assertNativeDimensions(after);
    assert.deepEqual(after.missing, []);
    assert.deepEqual(comparablePhysical(after.physical), comparablePhysical(before.physical),
      'visual work does not move bodies, drops or receipts (claim UUIDs are generated per run)');
    assert.deepEqual(after.pickup, before.pickup, 'physical pickup point and reach are unchanged');
    assert.deepEqual(after.frame.retainedBones, before.frame.retainedBones, 'root, torso, head and locomotion stay native');
    assert.deepEqual(after.frame.allBones, before.frame.allBones, 'annotation work preserves every native rig bone');
    assert.deepEqual(after.pausedPhysical, after.physical, 'a paused native tick preserves the state');
    assert.equal(after.pixelDigest, after.pausedPixelDigest, 'pause keeps the rendered instant');
    assert.equal(after.bodyCount, 1);
    assertProtectedCues(after);
    if (scenario.kind !== 'suspended') {
      assert.equal(after.carry?.corpseId, after.physical.body.id); assert.ok(after.cable);
      nearPoint(after.cable.frontGrip, after.frame.frontGrip, 'strap passes through the front hand socket');
      nearPoint(after.cable.backGrip, after.frame.backGrip, 'strap passes through the rear palm socket');
      nearPoint(after.cable.anchor, after.carry.anchor, 'strap retains the native corpse attachment');
      for (const move of after.motion) assert.ok(Math.hypot(move.after.body.x - move.before.body.x,
        move.after.body.y - move.before.body.y) <= 6 + 1e-8, 'body moves at most once per 60 Hz native tick');
    } else {
      assert.equal(after.carry, null, 'the suspended body leaves no carry strap in the hands');
      assert.deepEqual(after.pose, before.pose, 'a completed suspension retains its existing body pose');
      if (scenario.away) assert.ok(Math.abs(after.physical.player.x + 36 - after.support.x) > 110,
        'native movement actually clears the hanging body');
    }
    if (scenario.turn) {
      const last = after.motion.at(-1);
      assert.equal(last.after.player.facing, -1);
      assert.ok(last.after.player.x > last.before.player.x, 'turn still has its previous forward inertia');
      assert.ok(last.after.body.x < last.before.body.x, 'the actual body has begun crossing sides');
    }
    if (scenario.cloak) {
      assert.deepEqual(after.cloakRelease, before.cloakRelease, 'camouflage preserves the native release before reacquisition');
      assert.equal(after.cloakRelease.carrying, null);
      assert.equal(after.cloakRelease.carry, null);
      assert.equal(after.cloakRelease.bodyCount, 1);
      assert.ok(after.cloakAmount > 0 && after.cloakAmount < 1, 'a real cloak transition is visible');
    }
    if (scenario.variantId) assert.ok(after.loadedVariant.length > 10, 'the named modular anatomy is actually loaded');
    const difference = await page.evaluate(({ before, after, crop }) => window.huntCarryImageComparisonV279.compare(before, after, crop),
      { before: before.png, after: after.png, crop: after.crop });
    if (scenario.kind === 'suspended') assert.equal(difference.changedPixels, 0,
      'completed suspended scenes remain identical; only carry and active hoisting change');
    else assert.ok(difference.changedPixels > 0, 'the carried annotation visibly moves away from the load');
    return { before: strip(before), after: strip(after), difference };
  });
  await check('Hissage natif · deux tractions, reprise et attache unique', async () => {
    const before = hoists.baseline, after = hoists.current;
    assert.equal(after.frames.length, 8); assert.equal(before.frames.length, 8);
    assert.equal(after.admission.operation.action, 'hang');
    assert.equal(after.admission.operation.elapsed, 0);
    assert.equal(after.operationComplete, true); assert.equal(after.receiptCount, 1); assert.equal(after.bodyCount, 1);
    assert.equal(after.finalBody.id, after.admission.bodyId);
    assert.equal(after.finalBody.supportId, after.admission.supportId);
    const differences = [];
    for (let index = 0; index < after.frames.length; index++) {
      const current = after.frames[index], previous = before.frames[index];
      assertNativeDimensions(current); assertNativeDimensions(previous);
      assert.deepEqual(comparablePhysical(current.physical), comparablePhysical(previous.physical),
        'presentation timing does not change the native operation or its receipt');
      assert.deepEqual(current.pickup, previous.pickup);
      assert.deepEqual(current.pausedPhysical, current.physical);
      assert.equal(current.pixelDigest, current.pausedPixelDigest, 'pause keeps each hoist instant');
      assertProtectedCues(current);
      if (current.suspension) {
        assert.equal(current.suspension.corpseId, after.admission.bodyId);
        nearPoint(current.hoistCable.frontGrip, current.frame.frontGrip, 'hoist cable uses the front palm');
        nearPoint(current.hoistCable.backGrip, current.frame.backGrip, 'hoist cable uses the back palm');
        assert.equal(current.physical.body.supportId, null, 'only final admission confirmation attaches the body');
        assert.equal(current.physical.receipts.includes(`hang:${after.admission.bodyId}`), false);
      }
      const difference = await page.evaluate(({ before, after, crop }) => window.huntCarryImageComparisonV279.compare(before, after, crop),
        { before: previous.png, after: current.png, crop: current.crop });
      if (index < 7) assert.ok(difference.changedPixels > 0, 'the active hoist timing or protected cue visibly changes');
      differences.push(difference);
    }
    const frames = after.frames, start = frames[0].pose.ankles, end = frames[5].pose.ankles;
    const rise = start.y - end.y;
    assert.ok(rise > 20, 'a real load rises toward the structural socket');
    for (const [index, expected] of [[0, 0], [1, .25], [2, .5], [3, .5], [4, .75], [5, 1], [6, 1], [7, 1]])
      assert.ok(Math.abs((start.y - frames[index].pose.ankles.y) / rise - expected) < 1e-6,
        `native lift at frame ${index + 1} matches ${expected * 100}%`);
    nearPoint(frames[2].pose.ankles, frames[3].pose.ankles, 'the charge holds while the hands regrasp');
    nearPoint(frames[5].pose.ankles, frames[6].pose.ankles, 'the charge holds during locking');
    nearPoint(frames[6].pose.ankles, frames[7].pose.ankles, 'the final receipt introduces no body jump');
    return { before: { ...before, frames: before.frames.map(strip) },
      after: { ...after, frames: after.frames.map(strip) }, differences };
  });
  const representativeIds = ['01-carry-right', '03-carry-turn', '06-modular', '07-cloak', '08-thermal', '13-suspended-clear-right'];
  const sheetRows = representativeIds.map(id => ({ title: scenarios.find(s => s.id === id).title,
    before: samples.baseline[id].png, after: samples.current[id].png, crop: samples.current[id].crop }));
  report.contactSheet = await saveImage('carry-and-trophies-v279',
    await page.evaluate(({ rows, captions }) => window.huntCarryImageComparisonV279.contactSheet(rows, captions),
      { rows: sheetRows, captions: { before: baselineLabel, after: 'V279' } }));
  const hoistTitles = ['SAISIE DU BRIN · 0 %', 'TRACTION 1 · 25 %', 'TRACTION 1 · 50 %', 'REPRISE · 50 %',
    'TRACTION 2 · 75 %', 'TRACTION 2 · 100 %', 'VERROUILLAGE · 100 %', 'ATTACHE CONFIRMÉE'];
  report.hoistStrip = await saveImage('hoist-two-pulls-v279', await page.evaluate(rows =>
    window.huntCarryImageComparisonV279.hoistStrip(rows, 'V279'), hoists.current.frames.map((frame, index) =>
    ({ title: hoistTitles[index], png: frame.png, crop: frame.crop }))));
  assert.deepEqual([...missing], []); assert.deepEqual(errors, []);
  const drift = [];
  for (const [path, expected] of Object.entries(sources.current))
    if (hash(readFileSync(resolve(root, path))) !== expected) drift.push(path);
  assert.deepEqual(drift, [], 'source inputs are unchanged during the native comparison');
  report.status = 'PASS';
} catch (error) { failure = error; report.status = 'FAIL'; report.failure = String(error); }
finally {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  report.sources = sources; report.assets = Object.fromEntries([...assets].sort());
  report.errors = errors; report.missing = [...missing]; report.finishedAt = new Date().toISOString();
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(report.status, output);
}
if (failure) throw failure;
