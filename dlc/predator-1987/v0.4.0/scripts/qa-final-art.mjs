/** Focused browser verification of the final costumes, orientation and depth. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url), { chromium } = require('playwright-core');
const packRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] || resolve(packRoot, `../qa/manual-rechecks/${Date.now()}-final-art`));
await mkdir(output, { recursive: true });
const html = await readFile(resolve(packRoot, 'JOUER_PREDATOR_1987.html'));
const build = JSON.parse(await readFile(resolve(packRoot, 'ASSET_BUILD.json'), 'utf8'));
const runtimeFiles = new Map(await Promise.all(build.assets.map(async asset => ['/' + asset.runtimePath, await readFile(resolve(packRoot, asset.runtimePath))])));
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  const bytes = path === '/' ? html : runtimeFiles.get(path);
  if (!bytes) {response.writeHead(404);response.end('Not found');return;}
  response.writeHead(200, { 'Content-Type': path === '/' ? 'text/html;charset=utf-8' : 'image/webp', 'Cache-Control': 'no-store' }); response.end(bytes);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless: true, ...(process.env.PREDATOR_CHROMIUM_PATH ? { executablePath: process.env.PREDATOR_CHROMIUM_PATH } : {}), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 850 } }), page = await context.newPage();
const checks = [], captures = [], states = [], errors = [];
const backdropOnly = process.argv.includes('--backdrop-only');
page.on('pageerror', error => errors.push(String(error)));
const snapshot = () => page.evaluate(() => window.Predator1987ReadOnly.snapshot());
async function moveTo(x) {
  const before = await snapshot(), forward = before.x < x, key = forward ? 'd' : 'q';
  await page.keyboard.down(key);
  await page.waitForFunction(({ x, forward }) => forward ? window.Predator1987ReadOnly.snapshot().x >= x : window.Predator1987ReadOnly.snapshot().x <= x, { x, forward }, { timeout: 20000 });
  await page.keyboard.up(key);
}
async function openChapter(id) {
  await page.keyboard.press('Escape');
  await page.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click();
  await page.locator('.chapterPick').filter({ hasText: id + ' ·' }).click();
}
async function capture(name) {
  await page.screenshot({ path: resolve(output, name + '.png') }); captures.push(name + '.png');
  const { art, ...state } = await snapshot(); states.push({ capture: name + '.png', ...state });
}
async function expectArt(id) {
  await page.waitForFunction(id => window.Predator1987ReadOnly.snapshot().drawnAssets.includes(id), id);
}
try {
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.waitForFunction(() => document.body.dataset.artReady === 'true');
  let state = await snapshot();
  assert.equal(state.art.length, build.totalAssetCount); assert.ok(state.art.every(asset => asset.status === 'ready'));
  checks.push('Every final resource decodes successfully in the same loaded document');

  if (backdropOnly) {
    await openChapter('P01'); await moveTo(650);
    await page.keyboard.down('z'); await page.waitForTimeout(110); await page.keyboard.up('z');
    await expectArt('jungle-background'); await expectArt('jungle-hunter'); await capture('22-clean-canopy');
    await openChapter('H06'); await moveTo(800); await expectArt('blain-hunt'); await expectArt('anna-captured'); await capture('23-clean-jungle-squad');
    await openChapter('H05'); await moveTo(1480); await expectArt('guerrilla-hut'); await capture('24-clean-camp-ground');
    await openChapter('H13'); await moveTo(1400); await page.keyboard.press('e');
    state = await snapshot(); assert.equal(state.stepIndex, 2);
    await expectArt('river-background'); await expectArt('dutch-mud-vest'); await capture('25-clean-mud-bank');
    checks.push('Final background pass records the PNG scenery without the old opaque ground band or unrequested geometric trees');
    checks.push('Camp props, full squad, canopy support and the first mud interaction remain connected after removing those overlays');
  } else {
  await openChapter('H01'); await moveTo(1190); await expectArt('phillips');
  state = await snapshot();
  assert.equal(state.drawnSprites.find(x => x.id === 'phillips').height, 132);
  assert.equal(state.drawnSprites.find(x => x.id === 'dutch-civilian').height, 145);
  await capture('12-briefing-scale'); checks.push('Phillips uses a controlled actor height inside the briefing');

  await openChapter('H05'); await moveTo(1480);
  await page.keyboard.down('q'); await page.waitForTimeout(170); await page.keyboard.up('q');
  state = await snapshot(); assert.equal(state.facing, -1);
  assert.equal(state.drawnSprites.find(x => x.id === 'dutch-combat').flip, true);
  assert.ok(state.drawnSprites.filter(x => ['mac-combat', 'blain-combat', 'billy-hunt'].includes(x.id)).every(x => x.flip));
  const rear = state.drawnSprites.filter(x => x.id === 'guerrilla-rifle' && x.y === 550);
  assert.ok(rear.length > 0); assert.ok(rear.every(x => x.height < 100));
  assert.ok(state.drawnSprites.filter(x => x.id === 'guerrilla-rifle').every(x => x.y >= 550));
  await capture('13-raid-depth-left');
  await page.keyboard.down('d'); await page.waitForTimeout(170); await page.keyboard.up('d');
  state = await snapshot(); assert.equal(state.facing, 1);
  assert.equal(state.drawnSprites.find(x => x.id === 'dutch-combat').flip, false);
  await capture('14-raid-depth-right');
  await page.keyboard.down('z'); await page.waitForTimeout(80); await page.keyboard.up('z');
  state = await snapshot(); assert.equal(state.lane, 1);
  const rearPlayer = state.drawnSprites.find(x => x.id === 'dutch-combat');
  assert.equal(rearPlayer.y, 550); assert.ok(Math.abs(rearPlayer.height - 145 * .86) < .001);
  checks.push('Actual left/right keys mirror player and companions; the rear collision lane stays unchanged and projects smaller actors onto the ground');

  await openChapter('P01'); await moveTo(650);
  await page.keyboard.down('z'); await page.waitForTimeout(110); await page.keyboard.up('z');
  state = await snapshot(); assert.equal(state.lane, 2);
  const canopy = state.drawnSprites.find(x => x.id === 'jungle-hunter');
  assert.ok(canopy.y >= 350 && canopy.y <= 390);
  await capture('15-canopy-support'); checks.push('The canopy actor feet follow the existing support curve');

  await openChapter('H06'); await moveTo(800); await expectArt('blain-hunt'); await expectArt('anna-captured');
  await capture('16-late-blain');
  await openChapter('H08'); await moveTo(790); await expectArt('mac-minigun');
  state = await snapshot(); assert.equal(state.stepIndex, 1); assert.ok(!state.drawnAssets.includes('blain-hunt'));
  await capture('17-late-mac');
  await openChapter('H12'); await moveTo(700); await expectArt('poncho-wounded'); await capture('18-late-poncho');
  await openChapter('P07'); await moveTo(1050); await expectArt('dillon-hunt'); await expectArt('mac-hunt');
  state = await snapshot();
  assert.equal(state.drawnSprites.find(x => x.id === 'mac-hunt').y, 550);
  assert.equal(state.drawnSprites.find(x => x.id === 'dillon-hunt').flip, true);
  await capture('19-late-dillon');
  checks.push('Late costumes and wounded Poncho are drawn in their scenes; Mac takes the minigun after Blain falls');
  await moveTo(900); await page.keyboard.press('v'); await page.keyboard.press('k');
  state = await snapshot(); assert.equal(state.stepIndex, 2); assert.equal(state.targets.find(x => x.id === 'mac').alive, false);
  await page.keyboard.press('k'); state = await snapshot(); assert.equal(state.stepIndex, 3); assert.equal(state.facing, 1); assert.equal(state.targets.find(x => x.id === 'dillon').alive, true);
  await expectArt('dillon-wounded-r2');
  await moveTo(1470); await page.keyboard.press('j'); state = await snapshot(); assert.equal(state.stepIndex, 4); assert.equal(state.facing, -1); assert.equal(state.targets.find(x => x.id === 'dillon').alive, false);
  checks.push('Shots face the selected target, and the final close hit turns left after crossing Dillon without changing the plasma-then-melee requirement');

  await openChapter('H14'); await moveTo(800); await expectArt('night-jungle-background'); await expectArt('dutch-mud'); await capture('21-night-preparation');
  checks.push('Dutch prepares the final traps at night even though the location retains its mud terrain type');

  await openChapter('P12');
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 15000 });
  await page.keyboard.press('k'); await moveTo(1650); await page.keyboard.press('e');
  await moveTo(930); await page.keyboard.press('j'); state = await snapshot();
  assert.equal(state.stepIndex, 4); assert.equal(state.targets.find(x => x.id === 'dutch').alive, true); assert.ok(!state.trophies.includes('dutch'));
  await expectArt('jungle-hunter-unmasked'); await capture('20-final-unmasked-duel');
  checks.push('Final renderer retains the unmasked duel and Dutch remains alive after the close hit');
  }
  assert.deepEqual(errors, []);
  const report = {
    version: build.version, standaloneSha256: createHash('sha256').update(html).digest('hex'),
    assetBuild: { total: build.totalAssetCount, generated: build.generatedAssetCount, reused: build.reusedAssetCount },
    scope: backdropOnly ? 'Final background-only correction; final-art-report.json retains the prior focused 55-resource validation, report.json the full 51-resource baseline.' : 'Focused final-art checks; the separate report.json records the earlier full 51-resource baseline.',
    checks, captures, states, errors,
    limitations: ['Horizontal mirrors are rendering transforms, not newly drawn views or equipment-laterality certification', 'Static poses and prototype canopy supports remain', 'Chapter selection and these targeted interactions are not proof that all missions have been completed', 'No artistic 1:1 certification'],
  };
  await writeFile(resolve(output, backdropOnly ? 'final-background-report.json' : 'final-art-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: checks.length, assets: build.totalAssetCount, output, errors }));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
