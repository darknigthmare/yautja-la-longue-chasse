/** Keyboard/click verification of the scene additions, against the built standalone. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url), { chromium } = require('playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] || resolve(root, `../qa/manual-rechecks/${Date.now()}-scene-integration`));
await mkdir(output, { recursive: true });
const html = await readFile(resolve(root, 'JOUER_PREDATOR_1987.html'));
const build = JSON.parse(await readFile(resolve(root, 'ASSET_BUILD.json'), 'utf8'));
const manifest = JSON.parse(await readFile(resolve(root, 'src/art-manifest.json'), 'utf8'));
const runtimeFiles = new Map(await Promise.all(build.assets.map(async asset => ['/' + asset.runtimePath, await readFile(resolve(root, asset.runtimePath))])));
const required = ['medical-kit-open', 'sandbag-barricade', 'trap-net-torn', 'spike-trap', 'camp-water-pump', 'guerrilla-hut-burned', 'dutch-binoculars', 'dutch-torch', 'dutch-explosive-arrow', 'hunter-trophy-skulls', 'boar', 'hunter-wristbomb-open-r2', 'helicopter-cabin-background', 'extraction-pilot', 'mac-minigun', 'poncho-wounded', 'dillon-wounded-r2', 'dutch-improvised-spear', 'dog-tags-hopper', 'hunter-biomask-existing-v62'];
for (const id of required) assert.ok(manifest.assets.some(asset => asset.id === id), 'Missing new resource: ' + id);
assert.ok(html.includes(Buffer.from('function canUseMedicalKit()')), 'Rebuild the standalone before this check.');

const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  const bytes = path === '/' ? html : runtimeFiles.get(path);
  if (!bytes) {response.writeHead(404);response.end('Not found');return;}
  response.writeHead(200, { 'Content-Type': path === '/' ? 'text/html;charset=utf-8' : 'image/webp', 'Cache-Control': 'no-store' });
  response.end(bytes);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PREDATOR_CHROMIUM_PATH ? { executablePath: process.env.PREDATOR_CHROMIUM_PATH } : {}),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
const page = await context.newPage(), errors = [], checks = [], captures = [], states = [];
page.on('pageerror', error => errors.push(String(error)));
const snapshot = () => page.evaluate(() => window.Predator1987ReadOnly.snapshot());
async function openChapter(id) {
  await page.keyboard.press('Escape');
  await page.locator('[data-campaign="' + (id.startsWith('H') ? 'human' : 'predator') + '"]').click();
  await page.locator('.chapterPick').filter({ hasText: id + ' ·' }).click();
  assert.equal((await snapshot()).chapterId, id);
}
async function moveTo(x) {
  const before = await snapshot(), forward = before.x < x, key = forward ? 'd' : 'q';
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ x, forward }) => {
      const state = window.Predator1987ReadOnly.snapshot();
      return forward ? state.x >= x : state.x <= x;
    }, { x, forward }, { timeout: 20000 });
  } finally { await page.keyboard.up(key); }
}
async function expectArt(id) {
  await page.waitForFunction(id => window.Predator1987ReadOnly.snapshot().drawnAssets.includes(id), id);
}
async function capture(name) {
  await page.screenshot({ path: resolve(output, name + '.png') });
  captures.push(name + '.png');
  const { art, ...state } = await snapshot();
  states.push({ capture: name + '.png', ...state });
}

try {
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.waitForFunction(() => document.body.dataset.artReady === 'true');
  const loaded = await snapshot();
  assert.equal(loaded.art.length, build.totalAssetCount);
  assert.ok(loaded.art.every(asset => asset.status === 'ready'));
  checks.push('All manifest images decode in the built standalone');

  await openChapter('H03'); await moveTo(1710);
  await expectArt('dog-tags-hopper');
  assert.equal((await snapshot()).drawnSprites.find(sprite => sprite.id === 'dog-tags-hopper').layer, 'detail');
  await capture('00a-hopper-identification');
  await page.keyboard.press('e');
  assert.equal((await snapshot()).mode, 'chapterDone');
  checks.push('Hopper’s plaque appears beside the existing identification interaction');

  await openChapter('H04');
  await page.keyboard.press('v');
  assert.equal((await snapshot()).stepIndex, 0);
  assert.equal((await snapshot()).thermal, false);
  await moveTo(1610); await expectArt('dutch-binoculars');
  assert.equal((await snapshot()).drawnSprites.find(sprite => sprite.id === 'dutch-binoculars').layer, 'detail');
  await capture('00-binocular-observation');
  await page.keyboard.press('v');
  assert.equal((await snapshot()).stepIndex, 1);
  assert.equal((await snapshot()).thermal, false);
  checks.push('Human binocular observation needs proximity and never grants thermal vision');

  await openChapter('H05'); await moveTo(760);
  await expectArt('sandbag-barricade'); await capture('01-camp-sandbags');
  checks.push('Camp sandbags render in the human assault');
  await moveTo(1780); await expectArt('camp-water-pump'); await capture('01b-camp-pump');
  await openChapter('H06'); await moveTo(600); await expectArt('guerrilla-hut-burned'); await capture('01c-camp-after-assault');
  checks.push('The pump is present during the assault; the exit scene shows the burned camp structure');

  await openChapter('P06'); await moveTo(1510);
  assert.equal((await snapshot()).stepIndex, 1);
  await expectArt('trap-net'); await capture('02-net-before-escape');
  await page.keyboard.press('e');
  assert.equal((await snapshot()).stepIndex, 2);
  await expectArt('trap-net-torn');
  assert.ok(!(await snapshot()).drawnAssets.includes('trap-net'));
  await capture('03-net-after-escape');
  checks.push('The escape interaction replaces the intact net with the torn net');

  await openChapter('H14'); await moveTo(680);
  await expectArt('dutch-torch'); await expectArt('dutch-explosive-arrow'); await expectArt('dutch-improvised-spear'); await capture('04a-preparation-props');
  await page.keyboard.press('e');
  assert.equal((await snapshot()).stepIndex, 1);
  assert.ok(!(await snapshot()).drawnAssets.includes('spike-trap'));
  await moveTo(1240); await page.keyboard.press('f');
  assert.equal((await snapshot()).stepIndex, 2);
  await expectArt('spike-trap'); await capture('04-assembled-spike-trap');
  checks.push('The spike trap appears only after Dutch constructs it');

  await openChapter('P05'); await page.keyboard.press('c');
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 15000 });
  await moveTo(2700); await page.keyboard.press('c');
  await expectArt('medical-kit-open');
  const before = await snapshot();
  assert.equal(before.medicalTreated, false);
  assert.ok(before.energy < 75);
  await page.keyboard.press('e');
  const treated = await snapshot();
  assert.equal(treated.medicalTreated, true);
  assert.equal(treated.stepIndex, 1);
  assert.ok(treated.energy >= before.energy + 24);
  await page.keyboard.press('e');
  const repeated = await snapshot();
  assert.ok(repeated.energy < treated.energy + 2);
  assert.equal(repeated.stepIndex, 1);
  await capture('05-retreat-kit-used');
  await moveTo(2860);
  assert.equal((await snapshot()).mode, 'chapterDone');
  checks.push('The visible retreat kit restores energy once; the original exit objective still completes by movement');
  await openChapter('P05');
  assert.equal((await snapshot()).medicalTreated, false);
  checks.push('Restarting the chapter resets only the local treatment state');

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Carnet visuel', exact: true }).click();
  await page.locator('[data-review-location="L19"]').click();
  await moveTo(1250); await expectArt('medical-kit-open'); await capture('06-medical-kit-review');
  assert.equal((await snapshot()).mode, 'review');
  checks.push('The medical kit is also visible in the explicit L19 scenery review');

  await openChapter('H09');
  await expectArt('boar'); await capture('07-night-watch-boar');
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 10000 });
  await page.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().drawnAssets.includes('boar'));
  checks.push('The boar is visible during the night watch and leaves the daylight construction scene');

  await openChapter('H08'); await moveTo(790);
  assert.equal((await snapshot()).stepIndex, 1);
  await expectArt('mac-minigun');
  assert.ok(!(await snapshot()).drawnAssets.includes('blain-hunt'));
  await capture('07b-mac-suppression');
  checks.push('Mac holds the minigun during the suppression phase after Blain falls');

  await openChapter('H12'); await moveTo(700); await expectArt('poncho-wounded');
  const support = await snapshot(), poncho = support.drawnSprites.find(sprite => sprite.id === 'poncho-wounded'), dutch = support.drawnSprites.find(sprite => sprite.id === 'dutch-hunt-late');
  assert.ok(Math.abs(poncho.x - dutch.x) <= 51);
  assert.equal(poncho.y, dutch.y);
  await capture('07c-wounded-poncho-supported');
  await openChapter('P09'); await moveTo(700); await expectArt('poncho-wounded');
  const huntSupport = await snapshot();
  assert.ok(Math.abs(huntSupport.drawnSprites.find(sprite => sprite.id === 'poncho-wounded').x - huntSupport.drawnSprites.find(sprite => sprite.id === 'dutch-hunt-late').x) <= 51);
  await capture('07d-wounded-poncho-target');
  checks.push('Wounded Poncho remains on the ground beside Dutch in both campaign viewpoints');

  await openChapter('P07'); await moveTo(900);
  await page.keyboard.press('v'); await page.keyboard.press('k');
  assert.equal((await snapshot()).stepIndex, 2);
  await expectArt('dillon-hunt');
  assert.ok(!(await snapshot()).drawnAssets.includes('dillon-wounded-r2'));
  await page.keyboard.press('k');
  assert.equal((await snapshot()).stepIndex, 3);
  assert.equal((await snapshot()).targets.find(target => target.id === 'dillon').alive, true);
  await expectArt('dillon-wounded-r2'); await capture('07e-wounded-dillon');
  await page.keyboard.press('j');
  assert.equal((await snapshot()).stepIndex, 3);
  await moveTo(1420); await page.keyboard.press('j');
  assert.equal((await snapshot()).stepIndex, 4);
  checks.push('Dillon switches to the covered injury pose only after plasma and still requires the close melee hit');

  await openChapter('P11'); await moveTo(700);
  await expectArt('hunter-trophy-skulls'); await capture('08-trophy-collection');
  const trophiesBefore = (await snapshot()).trophies;
  await page.keyboard.press('e');
  assert.equal((await snapshot()).stepIndex, 1);
  await page.waitForFunction(() => !window.Predator1987ReadOnly.snapshot().drawnAssets.includes('hunter-trophy-skulls'));
  assert.deepEqual((await snapshot()).trophies, trophiesBefore);
  checks.push('Collecting the local skull display advances the existing step without inventing extra trophy rewards');

  await openChapter('P12');
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().stepIndex === 1, null, { timeout: 15000 });
  await page.keyboard.press('k');
  await moveTo(1650); await page.keyboard.press('e');
  assert.equal((await snapshot()).stepIndex, 3);
  await expectArt('hunter-biomask-existing-v62'); await capture('09a-detached-mask');
  await moveTo(930); await page.keyboard.press('j');
  assert.equal((await snapshot()).stepIndex, 4);
  assert.equal((await snapshot()).targets.find(target => target.id === 'dutch').alive, true);
  await moveTo(2210); await page.keyboard.press('e');
  assert.equal((await snapshot()).stepIndex, 5);
  await expectArt('hunter-wristbomb-open-r2');
  assert.equal((await snapshot()).drawnSprites.find(sprite => sprite.id === 'hunter-wristbomb-open-r2').layer, 'detail');
  await capture('09-wrist-device-closeup');
  checks.push('The final interaction exposes the open wrist device as a close-up and keeps Dutch alive');

  await openChapter('H16'); await moveTo(1830); await page.keyboard.press('e');
  assert.equal((await snapshot()).stepIndex, 2);
  await expectArt('helicopter-cabin-background'); await expectArt('extraction-pilot');
  const cabinBefore = await snapshot();
  assert.ok(cabinBefore.intel.includes('L36'));
  assert.ok(cabinBefore.drawnSprites.every(sprite => sprite.id === 'extraction-pilot'));
  assert.equal(cabinBefore.drawnSprites[0].layer, 'cabin');
  await page.keyboard.press('j'); await page.keyboard.press('v');
  await page.keyboard.down('d'); await page.waitForTimeout(250); await page.keyboard.up('d');
  const cabinAfter = await snapshot();
  assert.equal(cabinAfter.x, cabinBefore.x);
  assert.equal(cabinAfter.ammo, cabinBefore.ammo);
  assert.equal(cabinAfter.thermal, false);
  await capture('10-extraction-cabin');
  await page.waitForFunction(() => window.Predator1987ReadOnly.snapshot().mode === 'chapterDone', null, { timeout: 9000 });
  checks.push('Boarding starts the six-second cabin shot, locks movement/combat, uses the seated pilot and then completes H16');

  assert.deepEqual(errors, []);
  const report = {
    standaloneSha256: createHash('sha256').update(html).digest('hex'),
    version: build.version,
    totalAssets: build.totalAssetCount,
    testedNewAssets: required,
    viewport: { width: 1280, height: 850 },
    checks, captures, states, errors,
    limitations: ['Static poses and props; no new frame-by-frame animation', 'Targeted scene interactions, not completion of every campaign mission', 'No artistic 1:1 certification'],
  };
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ passed: checks.length, newAssets: required.length, captures: captures.length, output }));
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
