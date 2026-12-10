/** Interaction proof for the actual DevAppearanceExercise, not an artistic qualification.
 * Image requests intentionally receive synthetic 1x1 PNGs. No screenshot is presented as art.
 * BIOMASK_WORKBENCH_QA_LAUNCH_CONFIG: JSON executablePath/args for Chromium.
 * BIOMASK_WORKBENCH_QA_OUTPUT: fresh directory under production/biomask-fit-v1.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const generatedAt = new Date().toISOString();
const evidenceRoot = resolve(root, 'production/biomask-fit-v1');
const output = resolve(root, process.env.BIOMASK_WORKBENCH_QA_OUTPUT
  ?? `production/biomask-fit-v1/workbench-${generatedAt.replace(/[:.]/g, '-')}`);
assert.ok(output.startsWith(evidenceRoot + sep), 'Evidence stays in the biomask production folder.');
await mkdir(dirname(output), { recursive: true });
await mkdir(output);
const run = promisify(execFile);
const digest = value => createHash('sha256').update(value).digest('hex');
const image = await sharp({ create: { width: 1, height: 1, channels: 4,
  background: { r: 1, g: 1, b: 1, alpha: 1 } } }).png().toBuffer();
const imageRequest = url => /\.(?:png|webp|jpe?g|svg)(?:\?.*)?$/.test(url);
const report = {
  generatedAt, output: relative(root, output),
  scope: 'Actual DevAppearanceExercise, HunterLookBasics, HunterPieceForgeV146 and BiomaskInspectionPreviewV1 interactions.',
  artEvidence: false, imageResponses: 'Synthetic 1x1 PNGs for interaction-only assertions; no artistic screenshot.',
  limitations: ['This exercises the developer workshop with its real components, not the full GameClient campaign or a deployed build.',
    'It does not establish anatomy fidelity, mask coverage or original sprite rendering. Those require the separate original-image renderer QA.'],
  viewport: { width: 390, height: 844 }, tests: [], sources: [], requests: [], runtimeErrors: [], failedRequests: [], httpErrors: [], passed: false,
};
const fixture = `
import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import DevAppearanceExercise from './app/dev/appearance-exercise';
import {defaultSave} from './app/game/save';
const initial=defaultSave('2026-12-10T00:00:00.000Z');
initial.appearance={...initial.appearance,presetId:'custom',bodyMorphId:'classic',headStyleId:'reference',biomaskId:'jungle'};
function App(){const[save,setSave]=useState(initial),[disabled,setDisabled]=useState(false);
const current=useRef(save),writes=useRef(0);current.current=save;
useEffect(()=>{window.workbenchQA={getSave:()=>current.current,getWrites:()=>writes.current,setDisabled}},[]);
return <DevAppearanceExercise save={save} readSave={()=>current.current} disabled={disabled}
  replaceSave={next=>{writes.current++;current.current=next;setSave(next)}} onNotify={()=>{}}/>}
createRoot(document.getElementById('root')).render(<App/>);`;
let browser, server;
try {
  report.sourceCommit = (await run('git', ['rev-parse', 'HEAD'], { cwd: root,
    env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } })).stdout.trim();
  let launch = { executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] };
  if (process.env.BIOMASK_WORKBENCH_QA_LAUNCH_CONFIG) {
    const raw = await readFile(resolve(root, process.env.BIOMASK_WORKBENCH_QA_LAUNCH_CONFIG));
    const config = JSON.parse(raw);
    assert.equal(typeof config.executablePath, 'string');
    assert.ok(Array.isArray(config.args) && config.args.every(arg => typeof arg === 'string'));
    launch = { executablePath: config.executablePath, args: config.args };
    report.launchConfigSha256 = digest(raw);
  }
  report.launch = launch;
  const bundle = await build({ stdin: { contents: fixture, resolveDir: root, loader: 'tsx' },
    absWorkingDir: root, bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', write: false,
    metafile: true, outfile: resolve(output, 'fixture.js'), external: ['/game/*'], logLevel: 'silent',
    plugins: [{ name: 'case-sensitive-biomask-modules', setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }] });
  const js = bundle.outputFiles.find(file => file.path.endsWith('.js')).contents;
  const css = bundle.outputFiles.find(file => file.path.endsWith('.css')).contents;
  report.fixtureSha256 = digest(fixture);
  report.bundleSha256 = { javascript: digest(js), css: digest(css), syntheticImage: digest(image) };
  report.sources = await Promise.all([...new Set([relative(root, fileURLToPath(import.meta.url)), 'package-lock.json',
    ...Object.keys(bundle.metafile.inputs).filter(path => path.startsWith('app/'))])].sort()
    .map(async path => ({ path, sha256: digest(await readFile(resolve(root, path))) })));
  const html = '<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>Biomask workshop interaction proof</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/fixture.css">'
    + '<style>body{margin:0;color:#dce7df;background:#10251e;font-family:Arial,sans-serif}*{box-sizing:border-box}</style>'
    + '<main id="root"></main><script src="/fixture.js"></script></html>';
  const requests = new Set();
  server = createServer((req, res) => {
    requests.add(req.url);
    if (imageRequest(req.url)) { res.setHeader('content-type', 'image/png'); res.end(image); return; }
    if (!['/', '/fixture.js', '/fixture.css'].includes(req.url)) { res.writeHead(404); res.end(); return; }
    res.setHeader('content-type', req.url === '/fixture.js' ? 'text/javascript'
      : req.url === '/fixture.css' ? 'text/css' : 'text/html');
    res.end(req.url === '/fixture.js' ? js : req.url === '/fixture.css' ? css : html);
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ ...launch, headless: true });
  report.browser = browser.version();
  const page = await browser.newPage({ viewport: report.viewport, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => report.runtimeErrors.push(String(error)));
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), failure: request.failure() }));
  page.on('response', response => { if (response.status() >= 400) report.httpErrors.push({ url: response.url(), status: response.status() }); });
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.workbenchQA);
  const host = page.locator('[data-dev-appearance-preview]');
  const preview = host.locator('[data-biomask-inspection-preview]');
  const rig = host.locator('[data-hunter-rig]');
  const saved = () => page.evaluate(() => JSON.stringify(window.workbenchQA.getSave()));
  const writes = () => page.evaluate(() => window.workbenchQA.getWrites());
  const check = async (name, action) => {
    const beganAt = new Date().toISOString();
    try { await action(); report.tests.push({ name, beganAt, finishedAt: new Date().toISOString(), passed: true }); console.log('PASS ' + name); }
    catch (error) { report.tests.push({ name, beganAt, finishedAt: new Date().toISOString(), passed: false, failure: String(error) }); throw error; }
  };
  const original = await saved();
  await check('Opening the actual mask drawer automatically uses anatomy-only rendering without a save write', async () => {
    await page.getByRole('tab', { name: 'Masque', exact: true }).click();
    assert.equal(await preview.getAttribute('data-biomask-inspection-mode'), 'anatomy');
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
    assert.equal(await rig.getAttribute('data-armor-equipped'), 'none');
    assert.equal(await rig.getAttribute('data-gauntlet-equipped'), 'none');
    assert.equal(await rig.getAttribute('data-mask'), 'jungle');
    assert.equal(await preview.getAttribute('data-biomask-inspection-phase'), '0', 'The inspection never autoplays, including reduced-motion preferences.');
    assert.equal(await writes(), 0); assert.equal(await saved(), original);
  });
  await check('Changing the actual fit control keeps the selected biomask visible on bare anatomy', async () => {
    await page.locator('[data-biomask-fit-value="offsetY"]').fill('3.5');
    await page.locator('[data-biomask-fit-value="offsetY"]').blur();
    assert.equal(await rig.getAttribute('data-mask'), 'jungle');
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
    assert.ok(await writes() > 0);
    const state = await page.evaluate(() => window.workbenchQA.getSave());
    assert.ok(Object.values(state.appearance.biomaskFitsV1).some(fit => fit.offsetY === 3.5));
    assert.deepEqual(state.loadout, JSON.parse(original).loadout);
  });
  await check('Pose, scrubbing, both facings, equipment comparison and playback do not write campaign appearance', async () => {
    const before = await saved(), count = await writes();
    await host.locator('[data-biomask-inspection-pose-control]').selectOption('run');
    const timeline = host.locator('[data-biomask-inspection-phase-control]');
    await timeline.fill('62');
    assert.equal(await rig.getAttribute('data-pose'), 'run');
    assert.equal(await preview.getAttribute('data-biomask-inspection-phase'), '0.62');
    await host.getByRole('button', { name: 'Profil opposé', exact: true }).click();
    assert.equal(await rig.getAttribute('data-profile-facing'), 'left');
    await host.locator('[data-biomask-inspection-equipment]').click();
    assert.equal(await rig.getAttribute('data-inspection-mode'), null);
    assert.equal(await rig.getAttribute('data-armor-equipped'), JSON.parse(before).loadout.armorId);
    assert.equal(await preview.getAttribute('data-biomask-inspection-phase'), '0.62', 'Comparison retains the same pose phase.');
    await host.locator('[data-biomask-inspection-anatomy]').click();
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
    assert.equal(await preview.getAttribute('data-biomask-inspection-phase'), '0.62');
    await host.locator('[data-biomask-inspection-play]').click();
    await page.waitForFunction(() => Number(document.querySelector('[data-biomask-inspection-preview]').dataset.biomaskInspectionPhase) !== .62);
    await host.locator('[data-biomask-inspection-play]').click();
    const stopped = await preview.getAttribute('data-biomask-inspection-phase');
    await page.waitForTimeout(100);
    assert.equal(await preview.getAttribute('data-biomask-inspection-phase'), stopped);
    assert.equal(await writes(), count); assert.equal(await saved(), before);
  });
  await check('The face drawer reveals the selected head without armor and the fit action restores its mask', async () => {
    const before = await saved(), count = await writes();
    await page.getByRole('tab', { name: 'Visage', exact: true }).click();
    await page.getByRole('button', { name: 'Examiner le visage sans masque', exact: true }).click();
    assert.equal(await rig.getAttribute('data-mask'), 'off');
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
    await page.getByRole('tab', { name: 'Masque', exact: true }).click();
    assert.equal(await rig.getAttribute('data-mask'), 'jungle');
    assert.equal(await saved(), before); assert.equal(await writes(), count);
  });
  await check('The real piece forge opens anatomy inspection and previewing a draft does not commit it', async () => {
    const before = await saved(), count = await writes();
    await host.locator('[data-biomask-inspection-equipment]').click();
    const forge = page.locator('#dev-hunter-pieces');
    await forge.getByRole('button', { name: 'Ajuster le biomask sur cette tête', exact: true }).click();
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
    assert.equal(await rig.getAttribute('data-mask'), 'jungle');
    await forge.locator('[data-biomask-fit-value="offsetX"]').fill('4.25');
    await forge.locator('[data-biomask-fit-value="offsetX"]').blur();
    assert.equal(await saved(), before); assert.equal(await writes(), count);
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
  });
  await check('Inspection controls obey the disabled state and fit the mobile preview column', async () => {
    await page.evaluate(() => window.workbenchQA.setDisabled(true));
    assert.equal(await host.locator('[data-biomask-inspection-play]').isDisabled(), true);
    assert.equal(await host.locator('[data-biomask-inspection-pose-control]').isDisabled(), true);
    assert.equal(await host.locator('[data-biomask-inspection-equipment]').isDisabled(), true);
    assert.equal(await preview.evaluate(node => node.scrollWidth <= node.clientWidth), true);
    await page.evaluate(() => window.workbenchQA.setDisabled(false));
  });
  await check('Removing the native mask leaves an explicit anatomy-only state with no phantom biomask', async () => {
    await page.getByRole('tab', { name: 'Masque', exact: true }).click();
    await page.getByLabel('Biomask', { exact: true }).selectOption('');
    assert.equal(await rig.getAttribute('data-mask'), 'off');
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
    assert.match(await host.locator('[data-biomask-inspection-mask-status]').innerText(), /Aucun biomask sélectionné/);
    assert.equal(await host.getByRole('button', { name: 'Porter le biomasque dans l’aperçu', exact: true }).isDisabled(), true);
  });
  await check('Selecting a modular body and removing/restoring its own mask uses its actual part identity', async () => {
    await page.getByRole('tab', { name: 'Variantes', exact: true }).click();
    await page.locator('[data-user-variant-select]').selectOption('observations-spiked-tail');
    assert.equal(await rig.getAttribute('data-user-variant'), 'observations-spiked-tail');
    assert.equal(await rig.getAttribute('data-inspection-mode'), 'biomask');
    const mask = await rig.getAttribute('data-mask');
    assert.ok(mask && mask !== 'off' && mask !== 'jungle');
    await page.locator('[data-user-part-slot="mask"]').selectOption('none');
    assert.equal(await rig.getAttribute('data-mask'), 'off');
    assert.match(await host.locator('[data-biomask-inspection-mask-status]').innerText(), /Aucun biomask sélectionné/);
    await page.locator('[data-user-part-slot="mask"]').selectOption('default');
    assert.equal(await rig.getAttribute('data-mask'), mask);
    const before = await saved(), count = await writes();
    await host.getByRole('button', { name: 'Porter le biomasque dans l’aperçu', exact: true }).click();
    assert.equal(await rig.getAttribute('data-mask'), 'off');
    assert.match(await host.locator('[data-biomask-inspection-mask-status]').innerText(), /Biomask retiré dans l’aperçu/);
    await host.getByRole('button', { name: 'Porter le biomasque dans l’aperçu', exact: true }).click();
    assert.equal(await rig.getAttribute('data-mask'), mask);
    assert.equal(await saved(), before); assert.equal(await writes(), count);
  });
  await check('All seven movements can be scrubbed and a non-looping action stops at its final pose and replays', async () => {
    const before = await saved(), count = await writes();
    const choosePose = host.locator('[data-biomask-inspection-pose-control]');
    const timeline = host.locator('[data-biomask-inspection-phase-control]');
    for (const pose of ['idle', 'walk', 'run', 'jump', 'fall', 'climb', 'extract']) {
      await choosePose.selectOption(pose);
      assert.equal(await rig.getAttribute('data-pose'), pose);
      assert.equal(await preview.getAttribute('data-biomask-inspection-phase'), '0');
      await timeline.fill('50');
      assert.equal(await preview.getAttribute('data-biomask-inspection-phase'), '0.5');
    }
    await timeline.fill('99');
    await host.locator('[data-biomask-inspection-play]').click();
    await page.waitForFunction(() => document.querySelector('[data-biomask-inspection-preview]').dataset.biomaskInspectionPhase === '1');
    assert.equal(await host.locator('[data-biomask-inspection-play]').getAttribute('aria-pressed'), 'false');
    await host.locator('[data-biomask-inspection-play]').click();
    await page.waitForFunction(() => {
      const phase = Number(document.querySelector('[data-biomask-inspection-preview]').dataset.biomaskInspectionPhase);
      return phase > 0 && phase < 1;
    });
    await host.locator('[data-biomask-inspection-play]').click();
    assert.equal(await saved(), before); assert.equal(await writes(), count);
  });
  report.requests = [...requests].sort();
  report.syntheticImagesServed = report.requests.filter(imageRequest).length;
  assert.deepEqual(report.runtimeErrors, []); assert.deepEqual(report.failedRequests, []); assert.deepEqual(report.httpErrors, []);
  assert.ok(report.syntheticImagesServed > 0);
  report.passed = true;
} catch (error) {
  report.failure = error.stack ?? String(error); process.exitCode = 1;
} finally {
  report.finishedAt = new Date().toISOString();
  await browser?.close();
  if (server) await new Promise(ok => server.close(ok));
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify({ passed: report.passed, tests: report.tests.length, output: report.output, failure: report.failure ?? null }));
