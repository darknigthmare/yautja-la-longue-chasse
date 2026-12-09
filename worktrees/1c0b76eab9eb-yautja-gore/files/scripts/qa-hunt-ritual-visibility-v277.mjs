import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, process.env.HUNT_VISIBILITY_OUTPUT ?? 'production/hunt-feedback-v277/visibility/attempt01');
await mkdir(dirname(output), { recursive: true });
await mkdir(output, { recursive: false });
const hash = data => createHash('sha256').update(data).digest('hex');
const baselineRef = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const driverSource = readFileSync(fileURLToPath(import.meta.url));
const fixtureSource = readFileSync(resolve(root, 'tests/browser/hunt-ritual-visibility-v277.fixture.jsx'));
await Promise.all([
  writeFile(resolve(output, 'driver.mjs.txt'), driverSource),
  writeFile(resolve(output, 'fixture.jsx.txt'), fixtureSource),
]);
const comparedPaths = ['app/game/HuntCanvas.tsx', 'app/game/systems/huntRitualPresentationV270.ts'];
const baselineSources = new Map(comparedPaths.map(path => [resolve(root, path), execFileSync('git', ['show', `${baselineRef}:${path}`], { cwd: root })]));
const sources = { baseline: {}, current: {} }, assets = new Map(), missing = new Set(), errors = [], checks = [];
const bundles = {};
for (const variant of ['baseline', 'current']) {
  const result = await build({ absWorkingDir: root, entryPoints: ['tests/browser/hunt-ritual-visibility-v277.fixture.jsx'],
    bundle: true, write: false, format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022',
    external: ['/game/*', '/assets/*'], outfile: '/tmp/hunt-visibility-v277/fixture.js', logLevel: 'silent',
    plugins: [{ name: 'native-source-comparison-and-qa-exports', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = variant === 'baseline' && baselineSources.has(args.path) ? baselineSources.get(args.path) : readFileSync(args.path);
        sources[variant][relative(root, args.path)] = hash(bytes);
        let contents = bytes.toString();
        if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
          const anchor = '    canvas,\n    /** Ground anchor in top-left texture coordinates';
          assert.ok(contents.includes(anchor)); contents = contents.replace(anchor, '    qaBank: bank,\n' + anchor);
          contents += '\nexport const qaHuntFeedbackV270 = { makeGameState, makeEnemy, stepGame, damageEnemy, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, currentHuntFieldWorkV112, currentHuntSuspensionV271, forceDecloak, renderGame, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, drawNamedTrophyAtAnchor, createModularHunterCanvasRenderer, cullEnvironmentDecorPlacements, environmentDecorPlacementsForMission };\n';
        }
        if (args.path === resolve(root, 'tests/browser/hunt-feedback-v270.fixture.tsx')) {
          contents += '\nexport const qaHuntVisibilityBaseV277 = { native, bank, mission, loadout, appearance, renderer, newGame };\n';
        }
        const extension = extname(args.path).slice(1);
        return { contents, loader: extension === 'css' ? (args.path.endsWith('.module.css') ? 'local-css' : 'css') : extension };
      });
    } }, { name: 'case-sensitive-biomask-modules', setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }],
  });
  bundles[variant] = { js: result.outputFiles.find(file => file.path.endsWith('.js')).contents,
    css: result.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '' };
}
const publicRoot = await realpath(resolve(root, 'public'));
const types = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const match = /^\/(baseline|current)(?:\/(fixture\.(js|css)))?\/?$/.exec(path);
    if (match) {
      const variant = match[1], extension = match[3];
      res.writeHead(200, { 'content-type': extension === 'js' ? 'text/javascript' : extension === 'css' ? 'text/css' : 'text/html' });
      res.end(extension ? bundles[variant][extension] : `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#09110f}canvas{display:block;max-width:100%}</style><link rel="stylesheet" href="/${variant}/fixture.css"><div id="root"></div><script type="module" src="/${variant}/fixture.js"></script>`);
      return;
    }
    if (!/^\/(game|assets|audio)\//.test(path) || path.includes('\\')) { res.writeHead(404); res.end(); return; }
    const target = await realpath(resolve(publicRoot, '.' + path));
    if (!target.startsWith(publicRoot + sep)) { res.writeHead(403); res.end(); return; }
    const bytes = await readFile(target); assets.set(path, { bytes: bytes.length, sha256: hash(bytes) });
    res.writeHead(200, { 'content-type': types[extname(target)] ?? 'application/octet-stream' }); res.end(bytes);
  } catch { missing.add((req.url ?? '').split('?')[0]); res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = { createdAt: new Date().toISOString(), status: 'running', baselineRef,
  driverSha256: hash(driverSource), fixtureSha256: hash(fixtureSource),
  scope: 'Deterministic native render comparison. One defeated actor is registered by native damageEnemy, then hydrated as an attached body at the real socket. These frames do not claim a played or mounted route.',
  baselineScope: 'Only HuntCanvas and huntRitualPresentationV270 are read from the published baseline; all other source dependencies are the same current checkout in both bundles. No simulation runs in this comparison.',
  instrumentation: 'QA exports reveal existing native functions and the existing V270 fixture asset bank. No production render code is replaced except choosing the exact two baseline files. No fake production sprite or altered context hint.',
  chromiumArgs: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-accelerated-2d-canvas'], checks,
  bundles: Object.fromEntries(Object.entries(bundles).map(([name, value]) => [name, hash(value.js)])) };
const samples = { baseline: {}, current: {} };
const cases = [
  { id: '01-right', title: 'SUSPENSION · ORIENTATION DROITE', facing: 1 },
  { id: '02-left', title: 'SUSPENSION · ORIENTATION GAUCHE', facing: -1 },
  { id: '03-reduced-motion', title: 'SUSPENSION · MOUVEMENTS RÉDUITS', facing: 1, reducedMotion: true },
  { id: '04-reduced-gore', title: 'SUSPENSION · GORE RÉDUIT', facing: -1, reducedGore: true },
  { id: '05-headless', title: 'SUSPENSION · CORPS APRÈS PRÉLÈVEMENT', facing: 1, headless: true },
  { id: '06-separated', title: 'SUSPENSION · CHASSEUR ÉCARTÉ', facing: 1, separated: true },
  { id: '07-extraction-right', title: 'TÊTE ET COLONNE · PRISE DROITE PRÉSERVÉE', facing: 1, operation: 'harvest-skull' },
  { id: '08-extraction-left', title: 'TÊTE ET COLONNE · PRISE GAUCHE PRÉSERVÉE', facing: -1, operation: 'harvest-skull' },
  { id: '09-flaying', title: 'DÉPEÇAGE · MAIN ET LAME PRÉSERVÉES', facing: 1, operation: 'flay' },
];
async function saveImage(name, png) {
  const bytes = Buffer.from(png.split(',')[1], 'base64');
  await writeFile(resolve(output, name + '.png'), bytes);
  return { file: name + '.png', sha256: hash(bytes), bytes: bytes.length };
}
async function check(name, run) {
  try { const evidence = await run(); checks.push({ name, status: 'pass', evidence }); console.log('PASS', name); }
  catch (error) { checks.push({ name, status: 'fail', error: String(error) }); throw error; }
}
let browser, failure;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true, args: report.chromiumArgs });
  report.chromiumVersion = browser.version();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(String(error))); page.on('crash', () => errors.push('Page crashed'));
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  for (const variant of ['baseline', 'current']) {
    await page.goto(`${origin}/${variant}`);
    await page.waitForFunction(() => window.huntVisibilityV277, null, { timeout: 45000 });
    await check(`${variant}: native character, ritual and nearby world artwork loads`, async () => {
      const details = await page.evaluate(() => window.huntVisibilityV277.assets());
      assert.deepEqual(details.missing, []); assert.deepEqual(details.body, [1024, 1536]); return details;
    });
    for (const scenario of cases) {
      samples[variant][scenario.id] = await page.evaluate(options => window.huntVisibilityV277.render(options), scenario);
      console.log('RENDER', variant, scenario.id);
    }
  }
  for (const scenario of cases) await check(scenario.title, async () => {
    const before = samples.baseline[scenario.id], after = samples.current[scenario.id];
    assert.deepEqual(after.support, before.support); assert.deepEqual(after.body, before.body); assert.deepEqual(after.pose, before.pose);
    assert.equal(after.bodyCount, 1); assert.equal(after.receiptCount, before.receiptCount);
    const { png, ...comparison } = await page.evaluate(options => window.huntVisibilityV277.comparison(options),
      { before: before.png, after: after.png, crop: after.crop, title: scenario.title });
    const image = await saveImage(scenario.id, png);
    if (scenario.operation) {
      assert.equal(after.fieldwork.facing, scenario.facing);
      assert.deepEqual(after.fieldwork, before.fieldwork);
      assert.equal(comparison.changedPixels, 0, 'active hand, tool and trophy composites remain pixel-identical');
    }
    else if (scenario.separated) {
      assert.ok(after.visibility.body >= before.visibility.body);
      assert.ok(after.visibility.cable >= before.visibility.cable);
      comparison.note = 'The native secondary trophy marker also overlaps this body; foreground attachment may restore pixels previously covered by that marker even after the hunter steps away.';
    }
    else {
      assert.ok(comparison.changedPixels > 0);
      assert.ok(after.visibility.body > before.visibility.body, 'more actual body pixels survive the hunter overlap');
      assert.ok(after.visibility.cable >= before.visibility.cable, 'the cable never loses visibility');
    }
    const strip = sample => { const rest = { ...sample }; delete rest.png; return rest; };
    return { before: strip(before), after: strip(after), comparison, image };
  });
  await check('solid obstacles subtract their union; destroyed covers and non-solid platforms restore exact pixels', async () => {
    const { png, ...evidence } = await page.evaluate(() => window.huntVisibilityV277.occlusionChecks());
    assert.equal(evidence.blockedAlpha, 0); assert.ok(evidence.removedVisiblePixels > 0);
    assert.equal(evidence.changedExterior, 0); assert.equal(evidence.restoredAfterDestruction, true);
    assert.equal(evidence.oneWayUnchanged, true); assert.equal(evidence.invalidAndRemoteIgnored, true);
    return { ...evidence, image: await saveImage('10-solid-obstacle-union', png) };
  });
  await check('no missing assets, page errors, or source changes during comparison', async () => {
    assert.deepEqual([...missing], []); assert.deepEqual(errors, []);
    const currentHashes = Object.fromEntries(comparedPaths.map(path => [path, hash(readFileSync(resolve(root, path)))]));
    for (const path of comparedPaths) assert.equal(currentHashes[path], sources.current[path]);
    return { currentHashes, assetCount: assets.size, errors, missing: [...missing] };
  });
  report.status = 'PASS';
} catch (error) { failure = error; report.status = 'FAIL'; report.failure = String(error); }
finally {
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  report.sources = sources; report.assets = Object.fromEntries([...assets].sort()); report.errors = errors; report.missing = [...missing];
  report.finishedAt = new Date().toISOString();
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(report.status, output);
}
if (failure) throw failure;
