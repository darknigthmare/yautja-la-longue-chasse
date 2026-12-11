import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = resolve(root, 'tests/browser/hunt-source-continuity-v283.fixture.jsx');
const output = resolve(process.env.HUNT_SOURCE_QA_OUTPUT ?? resolve(root, 'production/hunt-feedback-v283-reprise/browser'));
const reportPath = resolve(output, 'report.json');
assert.ok(!existsSync(reportPath), 'Keep the earlier evidence: choose a fresh HUNT_SOURCE_QA_OUTPUT directory');
await mkdir(output, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex');
const sources = {}, servedAssets = {}, errors = [];
const report = {
  createdAt: new Date().toISOString(), status: 'building', output,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  scope: 'Controlled native hunt scenes: eight admitted source harvests from incision through held part and accepted victory, four admitted suspensions, reduced motion and paused native-loop pixel stability. Separate held, grounded and suspended fallback rows remove a source image or substitute another species without changing gameplay. Five exact roster bodies keep their actual dimensions and the authored jungle terrain. The source bank, rig, receipts and rendering are production functions; this is not a full played hunt, audible review or artistic approval.',
  instrumentation: 'QA only exposes native functions and the renderer asset bank in one in-memory bundle. No admission, clock, rig, source renderer, completion or inventory algorithm is replaced. esbuild stops before native Chromium Canvas starts. Every served texture is verified against its current HEAD blob; every loaded source file and output PNG is fingerprinted.',
  driverSha256: hash(readFileSync(fileURLToPath(import.meta.url))), fixtureSha256: hash(readFileSync(fixture)),
  sources, servedAssets, errors, sheets: [],
};
const saveReport = () => writeFile(reportPath, JSON.stringify(report, null, 2));
await saveReport();
let server, browser, failure;
try {
  const built = await build({
    absWorkingDir: root, entryPoints: [fixture], bundle: true, write: false,
    format: 'esm', jsx: 'automatic', platform: 'browser', target: 'es2022', minify: true,
    define: { 'process.env.NODE_ENV': '"production"' }, external: ['/game/*', '/assets/*'],
    outfile: '/tmp/hunt-source-continuity-v283-memory/fixture.js', logLevel: 'silent',
    plugins: [{ name: 'native-exports-and-source-fingerprints', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
        const extension = extname(args.path).slice(1); let contents = bytes.toString();
        if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
          const anchor = '    canvas,\n    maskOpticsCanvas,';
          assert.equal(contents.split(anchor).length, 2, 'The native renderer return anchor must be unique');
          contents = contents.replace(anchor, '    qaBank: bank,\n' + anchor);
          contents += '\nexport const qaHuntSourceContinuityV283 = { makeGameState, makeEnemy, damageEnemy, stepGame, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, carcassSupportsForWorldV112, createModularHunterCanvasRenderer, currentHuntFieldWorkV112, currentHuntSuspensionV271, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, currentFieldTrophyVictoryV282, cancelFieldTrophyVictoryV282, drawHarvestedSkullInHandV270, drawFieldVictoryTrophyV282, fieldVictoryRigInputV282 };\n';
        }
        return { contents, loader: extension === 'css' ? args.path.endsWith('.module.css') ? 'local-css' : 'css' : extension };
      });
    } }, { name: 'case-sensitive-biomask-import', setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }],
  });
  stop();
  const js = built.outputFiles.find(file => file.path.endsWith('.js')).contents;
  const css = built.outputFiles.find(file => file.path.endsWith('.css'))?.contents ?? '';
  report.bundle = { bytes: js.length, sha256: hash(js), cssBytes: css.length, sourceCount: Object.keys(sources).length };
  console.log('BUILD_COMPLETE', report.bundle.sourceCount, 'fingerprinted native inputs');
  if (process.env.HUNT_SOURCE_QA_BUILD_ONLY === '1') {
    report.status = 'build-only';
    console.log('BUILD_ONLY: no browser or screenshot was run');
  } else {
    report.status = 'loading-native-bank'; await saveReport();
    const types = { '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.json': 'application/json' };
    const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>V283 · Continuité des sources natives</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;background:#09110f}canvas{display:block}</style><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
    server = createServer(async (req, res) => {
      try {
        const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
        if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
        if (path === '/' || path === '/fixture.js' || path === '/fixture.css') {
          res.writeHead(200, { 'content-type': path === '/' ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'text/css' });
          res.end(path === '/' ? html : path.endsWith('.js') ? js : css); return;
        }
        if (!/^\/(game|assets)\//.test(path) || path.includes('..') || path.includes('\\')) throw new Error('Not a repository asset');
        const local = resolve(root, 'public', '.' + path), gitPath = `HEAD:public${path}`;
        const localExists = existsSync(local);
        const bytes = localExists ? await readFile(local) : execFileSync('git', ['show', gitPath],
          { cwd: root, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
        const blobId = execFileSync('git', ['rev-parse', gitPath], { cwd: root, encoding: 'utf8' }).trim();
        assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), blobId,
          'A source texture must match its recorded HEAD blob');
        servedAssets[path] = { bytes: bytes.length, sha256: hash(bytes), gitBlob: blobId,
          source: localExists ? 'workspace-verified-against-HEAD' : 'HEAD-blob-memory' };
        res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }); res.end(bytes);
      } catch (error) { errors.push(`asset ${req.url}: ${String(error)}`); res.writeHead(404); res.end(); }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    report.chromiumArgs = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-accelerated-2d-canvas', '--renderer-process-limit=1'];
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/tmp/chromium', headless: true, args: report.chromiumArgs });
    report.chromiumVersion = browser.version();
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
    page.on('pageerror', error => errors.push(String(error))); page.on('crash', () => errors.push('Chromium page crashed'));
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin);
    await page.waitForFunction(() => window.huntSourceContinuityV283?.ready, null, { timeout: 60000 });
    report.nativeBank = await page.evaluate(() => window.huntSourceContinuityV283.manifest());
    assert.deepEqual(report.nativeBank.missing, []); assert.equal(report.nativeBank.bodyParts, 15);
    assert.equal(report.nativeBank.registrations.length, 5);
    for (const registration of report.nativeBank.registrations) {
      assert.equal(servedAssets[registration.imageSrc]?.sha256, registration.sha256,
        `${registration.speciesId}: the loaded source matches the inspected registration`);
      assert.deepEqual(registration.loadedSize, { width: registration.imageWidth, height: registration.imageHeight });
    }
    report.status = 'rendering-native-sheets'; await saveReport();
    const expectedSize = { 'colonial-marine': [66, 96], 'weyland-synth': [68, 98], 'xeno-drone': [82, 108],
      'bad-blood-duelist': [76, 114], 'hell-hound-stalker': [108, 78] };
    for (const [index, plan] of report.nativeBank.sheets.entries()) {
      const { png, ...evidence } = await page.evaluate(index => window.huntSourceContinuityV283.sheet(index), index);
      const bytes = Buffer.from(png.split(',')[1], 'base64');
      await writeFile(resolve(output, plan.file), bytes);
      report.sheets.push({ file: plan.file, bytes: bytes.length, sha256: hash(bytes), ...evidence });
      await saveReport();
      for (const sample of evidence.samples) {
        assert.deepEqual([sample.enemySize.width, sample.enemySize.height], expectedSize[sample.species], 'Native roster dimensions');
        assert.equal(sample.bodyCount, 1); assert.equal(sample.enemyCount, 1);
        // The native facial-performance compositor can replace the source
        // head image with its own Canvas, while the bank still has all 15 parts.
        assert.ok(sample.nativeBodyPaints >= 14, 'The native modular hunter rendered');
        assert.equal(sample.renderUnchanged, true); assert.equal(sample.worldUnchanged, true);
        if (sample.work || sample.victory || sample.suspension) assert.ok(sample.footDrift < 1e-5, `${sample.id}: soles stay planted`);
        assert.equal(sample.rejectedSourcePaints, 0, 'Another species image must never substitute for the source');
        if (sample.sourceAvailability === 'verified' && !sample.usesFlayedHumanArtwork)
          assert.ok(sample.nativePreyPaints >= 1, `${sample.id}: the real source body rendered`);
        else if (sample.sourceAvailability !== 'verified') assert.equal(sample.nativePreyPaints, 0);
        // Before separation the real blade aims from the solved palm to the
        // work surface. Its bounded reach is the native admission contract;
        // the intended IK grip can be slightly clamped without losing contact.
        if (sample.work?.contact && sample.work.progress < sample.work.releaseProgress) assert.ok(
          sample.toolContactDistance <= report.nativeBank.toolLength - .1 + 1e-6,
          `${sample.id} ${sample.label}: the real blade must reach its work surface`);
        if (sample.work && sample.work.progress >= sample.work.releaseProgress) assert.ok(sample.gripError < 1e-4,
          `${sample.id} ${sample.label}: the detached part must follow the solved hand`);
        if (sample.trophyProbe) {
          assert.equal(sample.trophyProbe.drawn, true);
          if (sample.sourceAvailability === 'verified') assert.ok(sample.trophyProbe.nativeSourcePaints >= 1,
            `${sample.id}: the isolated held object uses the actual prey texture`);
          else assert.equal(sample.trophyProbe.nativeSourcePaints, 0);
          assert.equal(sample.trophyProbe.rejectedSourcePaints, 0);
          assert.equal(sample.trophyProbe.flayedHumanPaints, 0); assert.ok(sample.trophyProbe.nonTransparentPixels > 0);
        }
        if (sample.victory) {
          assert.equal(sample.victory.specimenId, sample.specimen?.id); assert.equal(sample.receiptCount, 1);
          assert.equal(sample.matchingSpecimens, 1); assert.equal(sample.specimen.stage, 'raw');
        } else if (sample.action?.startsWith('harvest-') && sample.work) {
          assert.equal(sample.receiptCount, 0); assert.equal(sample.matchingSpecimens, 0);
        }
        if (sample.suspension) assert.deepEqual(sample.cable.frontGrip, sample.hand);
        if (sample.label === 'SUSPENDU') {
          assert.equal(sample.corpse.supportId, 'carcass-socket:j-tree-center');
          assert.equal(sample.hangReceipts, 1); assert.equal(sample.carryingCorpseId, null);
        }
      }
      for (const check of evidence.checks) assert.equal(check.passed, true, check.name);
      console.log('SHEET', plan.file, evidence.samples.length, 'native samples', bytes.length, 'bytes');
    }
    assert.deepEqual(errors, [], 'No missing texture, browser error or crash');
    assert.equal(report.sheets.length, 9);
    assert.equal(report.sheets.reduce((count, sheet) => count + sheet.samples.length, 0), 54);
    report.status = 'pass';
    console.log('PASS 54 native Canvas samples; source identity, receipts, contacts, pause, suspension and fallback checks');
  }
  const changedSources = Object.entries(sources).filter(([path, digest]) => hash(readFileSync(resolve(root, path))) !== digest).map(([path]) => path);
  report.sourcesUnchangedDuringRun = changedSources.length === 0;
  assert.deepEqual(changedSources, [], 'Production inputs must stay unchanged throughout the evidence run');
} catch (error) { failure = error; report.status = 'fail'; report.failure = String(error); }
finally {
  stop();
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await saveReport(); console.log('REPORT', reportPath);
}
if (failure) throw failure;
