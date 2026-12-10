/** Played campaign checkpoints followed by the real UI, simulation and writer.
 * No actor coordinates, health or terrain rules are injected into a live hunt.
 * This isolates Reserve components; it does not qualify the full GameClient. */
import { chromium } from 'playwright-core';
import { build, stop as stopBundler } from 'esbuild';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHabitatCampaignV4 } from '../tests/helpers/reserve-habitat-campaign-v4.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const startedAt = new Date().toISOString();
const out = path.resolve(process.env.RESERVE_HABITAT_QA_OUTPUT ?? path.join(root, 'outputs/reserve-hunt-habitat-v4'));
await fs.mkdir(out, { recursive: true });
const source = homeworldSceneSsrV78(root);
const geometry = source.load('app/game/systems/reserveHuntHabitatGeometryV2.ts');
const recipes = [];
for (const [worldId, scenes] of [
  ['vharuun', ['vharuun-landing', 'vharuun-roots']],
  ['avar-kesh', ['avar-landing', 'avar-split-bough']],
  ['khar-duun', ['khar-landing', 'khar-scarp']],
  ['iskhel', ['iskhel-landing', 'iskhel-crevasse']],
]) for (const sceneId of scenes) {
  const c = reserveHabitatCampaignV4(source, { worldId });
  c.advance(() => ({}), field => field.phase === 'hunt', 200);
  c.advance(field => c.pilot.travel(field, sceneId), field => field.hybrid.sceneId === sceneId
    && field.tick - (field.hybrid.transition?.tick ?? 0) >= 18);
  const scene = c.worlds.reserveHuntSceneV2(worldId, sceneId), habitat = c.habitat.reserveHuntHabitatSceneForRulesV1(sceneId, 3);
  const tree = habitat.trees[0], cover = habitat.covers[0];
  const goal = tree ?? { x: cover.x - 36, y: scene.mode === 'side' ? scene.height / 2 : cover.y + cover.height / 2 };
  c.advance(field => c.pilot.toward(field, goal), field => c.pilot.distance(field.player, goal) < (tree ? 19 : 9) && field.hybrid.player.grounded);
  c.act({ type: 'field-advance', frames: Array.from({ length: 8 }, () => ({})) });
  const checkpoint = c.restored();
  recipes.push({ worldId, sceneId, scene, habitat, tree, cover, checkpoint, commands: c.game.commands });
  console.log(`PLAYED ${sceneId} through ${c.game.commands.length} canonical commands to tick ${checkpoint.reserveHuntV1.active.tick}`);
}
await fs.writeFile(path.join(out, 'played-checkpoints.json'), JSON.stringify({
  scope: 'Declared initial Elite rank and 10000 marks. Acquisition, configuration, launch and every approach use canonical commands, writer and parser.',
  recipes: recipes.map(({ worldId, sceneId, checkpoint, commands }) => ({ worldId, sceneId, checkpoint, commands })),
}, null, 2));
const bundle = await build({ absWorkingDir: root, entryPoints: ['tests/browser/reserve-hunt-v2.fixture.tsx'], bundle: true, write: false,
  outfile: path.join(out, 'app.js'), jsx: 'automatic', format: 'esm', target: 'es2022', minify: true, metafile: true,
  define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' },
  plugins: [{ name: 'native-next-image', setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: 'next/image', namespace: 'qa-image' }));
    builder.onLoad({ filter: /.*/, namespace: 'qa-image' }, () => ({ contents: 'export {Image as default} from ' + JSON.stringify(path.join(root, 'node_modules/next/dist/client/image-component')) + ';', loader: 'js', resolveDir: root }));
  } }] });
await stopBundler();
const bundled = new Map(bundle.outputFiles.map(file => ['/' + path.basename(file.path), file.contents]));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réserves · Habitats et appuis</title><link rel="stylesheet" href="/app.css"><style>:root{--font-display:"Arial Narrow","Segoe UI",sans-serif;--font-body:Inter,ui-sans-serif,system-ui,sans-serif}html,body{margin:0;background:#070d0c;color:#edf2e8}button,input,select{font:inherit}</style></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const publicRoot = path.join(root, 'public');
const assetHashes = {};
const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  if (pathname === '/') { response.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }); response.end(html); return; }
  if (bundled.has(pathname)) { response.writeHead(200, { 'Content-Type': mime[path.extname(pathname)] }); response.end(bundled.get(pathname)); return; }
  const file = path.resolve(publicRoot, '.' + pathname);
  if (!pathname.startsWith('/game/') || !file.startsWith(publicRoot + path.sep)) { response.writeHead(404); response.end(); return; }
  try { const bytes = await fs.readFile(file); assetHashes[pathname] = createHash('sha256').update(bytes).digest('hex');
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }); response.end(bytes); }
  catch { response.writeHead(404); response.end('Missing native asset'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const url = `http://127.0.0.1:${server.address().port}/`;
const shared = await fs.statfs('/dev/shm').catch(() => null);
const browser = await chromium.launch({ ...(process.env.RESERVE_QA_CHROMIUM ? { executablePath: process.env.RESERVE_QA_CHROMIUM } : {}), headless: true,
  ...(shared && shared.bavail * shared.bsize >= 256 * 1024 * 1024 ? { ignoreDefaultArgs: ['--disable-dev-shm-usage'] } : {}),
  args: ['--no-sandbox', '--disable-gpu', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=512'] });
const checks = [], errors = [], missing = [], metrics = [], receipts = [], sourceHashes = {};
for (const name of new Set(['scripts/qa-reserve-habitat-browser.mjs', 'tests/helpers/reserve-habitat-campaign-v4.mjs',
  'tests/helpers/homeworld-scene-ssr-v78.mjs', 'package.json', 'package-lock.json', 'tsconfig.json',
  ...Object.keys(bundle.metafile.inputs).filter(name => /^(?:app|tests|public)\//.test(name))])) {
  sourceHashes[name] = createHash('sha256').update(await fs.readFile(path.join(root, name))).digest('hex');
}
const check = (name, value) => { assert.ok(value, name); checks.push(name); console.log('PASS ' + name); };
let context, page, down = new Set(), lastInput = {}, currentRecipe = null;
const state = () => page.locator('[data-reserve-managed-field]').evaluate(node => ({ ...node.dataset }));
const waitState = (key, value) => page.waitForFunction(({ key, value }) => document.querySelector('[data-reserve-managed-field]')?.dataset[key] === value, { key, value }, { timeout: 10000 });
const resume = () => page.getByRole('button', { name: 'Reprendre la chasse', exact: true }).click({ timeout: 30000 });
const pause = async () => { await page.keyboard.press('Escape'); await waitState('fieldPaused', 'true'); };
async function apply(input = {}) {
  const desired = new Set();
  if (input.move < 0) desired.add('ArrowLeft'); if (input.move > 0) desired.add('ArrowRight');
  if (input.moveY < 0) desired.add('ArrowUp'); if (input.moveY > 0) desired.add('ArrowDown');
  if (input.jump) desired.add('Space'); if (input.interact) desired.add('KeyE');
  for (const key of down) if (!desired.has(key)) await page.keyboard.up(key);
  for (const key of desired) if (!down.has(key)) await page.keyboard.down(key);
  down = desired; lastInput = { ...input };
}
async function drive(goal, stop, timeout = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const snapshot = await state();
    if (stop(snapshot)) { await apply(); return; }
    assert.equal(snapshot.fieldPaused, 'false', 'physical route remains active');
    await apply(await page.evaluate(({ goal, previous }) => window.__pilot(goal, previous), { goal, previous: lastInput }));
    await page.waitForTimeout(35);
  }
  await apply(); throw Error(`Route timed out in ${currentRecipe.sceneId}: ${JSON.stringify(await state())}`);
}
async function tapInteract(touch) {
  if (!touch) { await page.keyboard.down('KeyE'); await page.waitForTimeout(80); await page.keyboard.up('KeyE'); return; }
  const button = page.locator('[data-reserve-control="interact"]'), rect = await button.boundingBox(); assert(rect);
  const session = await context.newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: 1 }] });
  await page.waitForTimeout(80);
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await session.detach();
}
async function frameMetric(label, perchId = null) {
  const value = await page.evaluate(perchId => {
    const box = node => { const r = node?.getBoundingClientRect(); return r && { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
    const field = document.querySelector('[data-reserve-managed-field]'), hunter = document.querySelector('[data-reserve-hunter]');
    const art = [...hunter.children].find(node => node.style.bottom), anchor = hunter.getBoundingClientRect();
    return { viewport: box(document.querySelector('[data-reserve-terrain-viewport]')), rig: box(hunter.querySelector('[data-hunter-rig]')),
      hud: box(document.querySelector('[data-reserve-tactical-readout]')), target: box(document.querySelector('[data-reserve-target]')),
      support: perchId ? box([...document.querySelectorAll('[data-perch-support]')].find(node => node.dataset.perchSupport === perchId)?.querySelector('path')) : null,
      foot: { x: anchor.left, y: anchor.top - Number.parseFloat(art.style.bottom) * Number(field.dataset.fieldScale) },
      mode: field.dataset.canopyMode, focus: field.dataset.fieldFocus, width: innerWidth, height: innerHeight };
  }, perchId);
  metrics.push({ label, ...value });
  const { viewport: v, rig, hud, target, support, foot } = value;
  const inside = r => r && r.left >= v.left - 1 && r.right <= v.right + 1 && r.top >= v.top - 1 && r.bottom <= v.bottom + 1;
  const overlap = r => r && Math.min(r.right, rig.right) > Math.max(r.left, rig.left) && Math.min(r.bottom, rig.bottom) > Math.max(r.top, rig.top);
  check(label + ': whole hunter rig remains inside the terrain and below the HUD', inside(rig) && !overlap(hud) && !overlap(target));
  if (perchId) check(label + ': rendered branch supports the actual hunter feet', support && foot.x >= support.left - 1 && foot.x <= support.right + 1 && Math.abs(foot.y - support.top) < 1.5);
}
try {
  for (const recipe of recipes) {
    currentRecipe = recipe;
    const { sceneId, scene, tree, habitat, cover } = recipe;
    const mobile = scene.mode === 'side';
    context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: mobile });
    page = await context.newPage(); down = new Set(); lastInput = {};
    page.on('pageerror', error => errors.push({ sceneId, error: error.message }));
    page.on('response', response => { if (response.status() >= 400) missing.push({ sceneId, url: response.url(), status: response.status() }); });
    await page.addInitScript(saved => { if (!localStorage.getItem('reserve-qa')) localStorage.setItem('reserve-qa', saved); }, JSON.stringify(recipe.checkpoint));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !!window.__reserveQa?.save.reserveHuntV1?.active);
    check(sceneId + ': the played checkpoint reopens without any actor change', JSON.stringify(await page.evaluate(() => window.__reserveQa.save.reserveHuntV1.active)) === JSON.stringify(recipe.checkpoint.reserveHuntV1.active));
    await resume();
    check(sceneId + ': native habitat is active under the explicit v3 saved rules', (await state()).habitatRules === '3' && (await state()).fieldHabitat === 'true');
    const trace = [];
    if (tree) {
      const perch = habitat.perches.find(perch => perch.id === tree.entryPerchId);
      check(sceneId + ': the real tree approach offers climbing', (await state()).canopyMode === 'ground' && await page.getByRole('button', { name: 'Grimper', exact: true }).isEnabled());
      await tapInteract(mobile); await waitState('canopyMode', 'climb');
      if (sceneId === 'vharuun-landing') {
        await pause();
        const saved = await page.evaluate(() => window.__reserveQa.save.reserveHuntV1.active);
        check(sceneId + ': suspension stores an unfinished physical climb', saved.hybrid.habitat.actors.player.traversal?.kind === 'climb');
        trace.push(...await page.evaluate(() => window.__commandTrace));
        await page.reload({ waitUntil: 'networkidle' });
        await page.waitForFunction(() => !!window.__reserveQa?.save.reserveHuntV1?.active);
        check(sceneId + ': reload restores the exact ascent checkpoint', JSON.stringify(await page.evaluate(() => window.__reserveQa.save.reserveHuntV1.active)) === JSON.stringify(saved));
        await resume();
      }
      await waitState('canopyPerch', perch.id);
      await frameMetric(sceneId + ' perch', perch.id);
      const before = await state();
      await apply({ move: 1 }); await page.waitForTimeout(180); await apply();
      const after = await state();
      check(sceneId + ': screen-right movement follows the visible branch axis', Number(after.fieldX) > Number(before.fieldX)
        && (scene.mode === 'side' ? after.fieldY === before.fieldY : Number(after.fieldY) < Number(before.fieldY)) && after.canopyPerch === perch.id);
      await frameMetric(sceneId + ' walked perch', perch.id);
      const link = habitat.links.find(link => link.fromPerchId === perch.id), destination = habitat.perches.find(candidate => candidate.id === link.toPerchId);
      check(sceneId + ': linked branch prompt uses screen-right direction', (await page.locator('[data-canopy-link-direction]').first().textContent()).includes('DROITE'));
      await page.screenshot({ path: path.join(out, `${sceneId}-perch.png`) });
      await apply({ move: 1, jump: true }); await waitState('canopyMode', 'leap'); await apply();
      await frameMetric(sceneId + ' linked leap');
      await waitState('canopyPerch', destination.id);
      check(sceneId + ': the linked jump reaches its authored destination', (await state()).fieldZ === String(destination.z));
      await frameMetric(sceneId + ' destination', destination.id);
      await tapInteract(mobile); await waitState('canopyMode', 'ground');
      const landing = geometry.reserveHuntHabitatLandingPointV2(scene, destination, destination.z);
      check(sceneId + ': descent lands on the actual ground or platform height', landing && Number((await state()).fieldZ) === landing.z);
      if (scene.mode === 'side') {
        check(sceneId + ': the raised platform has its own stable-support readout', landing.z > 0 && await page.locator('[data-reserve-habitat-readout][data-habitat-mode="platform"]').isVisible());
        await page.screenshot({ path: path.join(out, `${sceneId}-platform.png`) });
      }
    } else {
      check(sceneId + ': the mineral habitat has no invented trees', await page.locator('[data-reserve-tree]').count() === 0);
      const center = { x: cover.x + cover.width / 2, y: scene.mode === 'side' ? scene.height / 2 : cover.y + cover.height / 2 };
      await drive(center, state => Math.hypot(Number(state.fieldX) - center.x, Number(state.fieldY) - center.y) < 9);
      await waitState('fieldCoverReason', 'hidden');
      check(sceneId + ': standing in the authored cover conceals the hunter', (await state()).fieldCover === cover.id && await page.locator('[data-reserve-hunter][data-hunter-cover="true"]').count() === 1);
      check(sceneId + ': native cover art uses the authored mineral material', await page.locator(`[data-reserve-cover="${cover.id}"][data-cover-kind="${cover.kind}"]`).count() > 0);
      await page.screenshot({ path: path.join(out, `${sceneId}-cover.png`) });
      await apply({ move: 1 }); await waitState('fieldCoverReason', 'moving'); await apply();
      check(sceneId + ': ordinary movement exposes the hunter inside cover', (await state()).fieldCover === cover.id);
      await waitState('fieldCoverReason', 'hidden');
      if (scene.mode === 'side') check(sceneId + ': side cover occupies one physical lane', await page.locator('[data-reserve-cover]').evaluateAll(nodes => nodes.every(node => node.dataset.coverRow === '0' && node.dataset.habitatPlane === 'lane')));
    }
    await pause();
    trace.push(...await page.evaluate(() => window.__commandTrace));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('reserve-qa')));
    check(sceneId + ': every browser movement is durably accepted by the canonical writer', trace.length > 0 && trace.every(entry => entry.persisted));
    receipts.push({ sceneId, trace, finalSave: saved });
    await context.close(); context = null;
  }
  check('The eight new-sector browser recipes produced no page exceptions', errors.length === 0);
  check('Every requested native habitat asset loaded', missing.length === 0);
  const changedSources = [];
  for (const [name, expected] of Object.entries(sourceHashes)) {
    if (createHash('sha256').update(await fs.readFile(path.join(root, name))).digest('hex') !== expected) changedSources.push(name);
  }
  check('Project sources, writer, parser and dependency lock remained unchanged during the browser run', changedSources.length === 0);
  await fs.writeFile(path.join(out, 'browser-receipts.json'), JSON.stringify(receipts, null, 2));
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify({
    scope: 'Eight representative new sectors: four isometric desktop scenes and four side scenes at 390px. Played checkpoints and real keyboard controls; native touch climbs/descents on the two forest side scenes. Reduced-motion fixture, real components, writer and parser. The foot measurement uses the geometry support line, not PNG alpha pixels. No full GameClient, physical gamepad or hardware performance qualification.',
    startedAt, completedAt: new Date().toISOString(), browser: browser.version(), viewports: [[1440, 900], [390, 844]], sourceHashes, assetHashes,
    bundleHashes: Object.fromEntries([...bundled].map(([name, bytes]) => [name, createHash('sha256').update(bytes).digest('hex')])),
    checks, metrics, errors, missing,
  }, null, 2));
  console.log(JSON.stringify({ passed: checks.length, errors, missing }));
} catch (error) {
  await apply().catch(() => {});
  await fs.writeFile(path.join(out, 'failure.json'), JSON.stringify({ error: error.stack, sceneId: currentRecipe?.sceneId, checks, metrics, errors, missing,
    state: await state().catch(() => null), campaign: await page?.evaluate(() => window.__reserveQa).catch(() => null) }, null, 2));
  await page?.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
  console.error(error); process.exitCode = 1;
} finally {
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
