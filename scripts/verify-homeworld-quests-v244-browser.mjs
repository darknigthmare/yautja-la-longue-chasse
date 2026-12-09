/** Run after qa-homeworld-quests-v244.mjs and an isolated static server.
 * Field presets prepare positions/history; the Garage case uses native storage.
 * This verifies UI behavior, not a human playthrough of all two hundred quests. */
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'node:http';
let base = process.argv[2] ?? 'http://127.0.0.1:8765/qa-v244/';
const output = resolve(process.argv[3] ?? 'work-local/quests-browser-v244');
await mkdir(output, { recursive: true });
let server = null;
// Some executors isolate localhost between command sessions. Serve and launch
// Chromium in this same process when QUEST_QA_SERVE names the built fixture.
if (process.env.QUEST_QA_SERVE) {
  const fixture = resolve(process.env.QUEST_QA_SERVE), publicRoot = resolve('public');
  server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost'), qa = url.pathname.startsWith('/qa-v244/');
    if (url.pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
    const directory = qa ? fixture : publicRoot;
    const file = resolve(directory, qa ? url.pathname.slice('/qa-v244/'.length) || 'index.html' : url.pathname.slice(1));
    if (!file.startsWith(directory + '/')) { response.writeHead(403); response.end(); return; }
    try {
      const data = await readFile(file), extension = file.slice(file.lastIndexOf('.') + 1);
      response.writeHead(200, { 'Content-Type': ({ html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json' })[extension] ?? 'application/octet-stream' });
      response.end(data);
    } catch { response.writeHead(404); response.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/qa-v244/`;
}
const catalogue = JSON.parse(await readFile('app/game/data/quests-v244/ash-marches.json', 'utf8'));
const q = catalogue[0], decisionIndex = q.stages.findIndex(stage => stage.activity === 'choose');
const browser = await chromium.launch({ executablePath: process.env.QUEST_QA_CHROMIUM ?? '/usr/bin/chromium',
  headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
const page = await context.newPage(), checks = [], errors = [], failedRequests = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) failedRequests.push({ status: response.status(), url: response.url() }); });
const world = () => page.locator('[data-quest-version="244"]');
const hud = () => page.locator('[data-quest-hud-v244]');
async function open(query = '') {
  await page.goto(base + query); await page.bringToFront();
  await page.waitForFunction(() => document.querySelector('[data-quest-version="244"]')?.getAttribute('data-open-world-paused') === 'false', { timeout: 20000 });
}
async function focus() { await world().locator('canvas').first().focus(); }
async function journal() { await focus(); await page.keyboard.press('j'); await page.locator('[data-quest-journal-v244]').waitFor(); }
async function capture(name) { await page.screenshot({ path: resolve(output, name + '.jpg'), type: 'jpeg', quality: 85 }); }
async function check(name, run) { await run(); checks.push(name); console.log('PASS ' + name); }
let failure = null;
try {
  await check('Field discovery is unknown, held E can be interrupted, and the first act reveals only its own fact', async () => {
    await open('?quest=' + q.id); await hud().waitFor();
    assert.ok(!(await hud().innerText()).includes(q.title));
    await capture('quest-discovery'); await focus(); await page.keyboard.down('e');
    await page.waitForFunction(() => Number(document.querySelector('[data-quest-hud-v244] progress')?.getAttribute('value')) >= 20);
    await page.keyboard.up('e');
    await page.waitForFunction(() => document.querySelector('[data-quest-hud-v244] progress')?.getAttribute('value') === '0');
    assert.equal(await hud().getAttribute('data-quest-hud-v244'), q.id + ':' + q.stages[0].id);
    await focus(); await page.keyboard.down('e');
    await page.waitForFunction(id => document.querySelector('[data-quest-hud-v244]')?.getAttribute('data-quest-hud-v244') !== id, q.id + ':' + q.stages[0].id);
    await page.keyboard.up('e');
    assert.ok((await world().innerText()).includes(q.stages[0].revelation));
    await journal();
    const panel = page.locator('[data-quest-journal-v244]');
    assert.ok((await panel.innerText()).includes(q.title));
    assert.ok((await panel.innerText()).includes(q.stages[1].objective));
    assert.ok(!(await panel.innerText()).includes(q.stages[1].revelation));
    await capture('quest-journal-desktop');
    await page.locator('[data-quest-guide-v244="' + q.id + '"]').click();
    assert.ok((await world().getAttribute('data-traversal-destination')).length > 0);
    assert.ok((await panel.innerText()).includes('prochain passage'));
  });
  await check('A physical choice changes the next objective and is remembered in the journal', async () => {
    await open(`?quest=${q.id}&act=${decisionIndex}`);
    await page.locator('[data-quest-choice-v244="2"]').waitFor(); await capture('quest-choice');
    await page.locator('[data-quest-choice-v244="2"]').click();
    await page.locator('[data-quest-choice-v244]').first().waitFor({ state: 'hidden' });
    await journal();
    const chosen = q.stages[decisionIndex].choices[1];
    assert.ok((await page.locator('[data-quest-journal-v244]').innerText()).includes(chosen.nextObjective));
    await page.getByText(/^Ce que tu as établi/).click();
    assert.ok((await page.locator('[data-quest-journal-v244]').innerText()).includes(chosen.consequence));
    await capture('quest-branch');
  });
  await check('The keyboard choice reaches the same native branch and the next staircase is guidable', async () => {
    await open(`?quest=${q.id}&act=${decisionIndex}`); await page.locator('[data-quest-choice-v244="1"]').waitFor();
    await focus(); await page.keyboard.press('1');
    await page.locator('[data-quest-choice-v244]').first().waitFor({ state: 'hidden' });
    await journal();
    assert.ok((await page.locator('[data-quest-journal-v244]').innerText()).includes(q.stages[decisionIndex].choices[0].nextObjective));
    await page.locator('[data-quest-guide-v244="' + q.id + '"]').click();
    assert.ok((await world().getAttribute('data-instance-destination')).length > 0);
  });
  await check('A physical hall return leaves a pending campaign handover and no extra field objective', async () => {
    await open(`?quest=${q.id}&act=${q.stages.length - 1}`); await hud().waitFor();
    await focus(); await page.keyboard.down('e');
    await page.waitForFunction(id => document.querySelector('[data-quest-hud-v244]')?.getAttribute('data-quest-hud-v244') !== id, q.id + ':' + q.stages.at(-1).id);
    await page.keyboard.up('e'); await journal();
    assert.ok((await page.locator('[data-quest-journal-v244]').innerText()).includes('À consigner au retour'));
    assert.equal(await page.locator('[data-quest-guide-v244="' + q.id + '"]').count(), 0);
    await capture('quest-hall-return');
  });
  await check('The narrow viewport keeps both choices and the journal inside the screen', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(`?quest=${q.id}&act=${decisionIndex}`); await hud().waitFor();
    for (const button of await page.locator('[data-quest-choice-v244]').all()) {
      const box = await button.boundingBox(); assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= 391 && box.y + box.height <= 844);
    }
    const questBox = await hud().boundingBox();
    const conditionBox = await page.getByLabel('État du chasseur et de sa traversée').boundingBox();
    assert.ok(questBox && conditionBox && questBox.y + questBox.height <= conditionBox.y,
      'The quest choices leave the health and stamina readout unobscured');
    await capture('quest-choice-mobile'); await journal();
    const metrics = await page.locator('[data-quest-journal-v244]').evaluate(element => ({ width: element.clientWidth, scroll: element.scrollWidth, right: element.getBoundingClientRect().right }));
    assert.ok(metrics.scroll <= metrics.width + 2 && metrics.right <= 391);
    await capture('quest-journal-mobile');
    await page.setViewportSize({ width: 1440, height: 1000 });
  });
  await check('A new native Garage outing opts into V244 and resumes its actual recorded commands after reload', async () => {
    await page.goto(base + '?mode=garage'); await page.getByRole('button', { name: 'Partir', exact: true }).click();
    await world().waitFor(); assert.equal(await world().getAttribute('data-quest-version'), '244');
    await focus(); await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => Number(document.querySelector('[data-quest-version="244"]')?.getAttribute('data-open-world-distance')) > 80);
    await page.keyboard.up('ArrowUp');
    // Compare the same stationary state: a released movement key leaves inertia,
    // and the HUD samples every six frames rather than at each saved command.
    await page.keyboard.down('Space');
    await page.waitForFunction(() => Math.abs(Number(document.querySelector('[data-quest-version="244"]')?.getAttribute('data-open-world-speed'))) < .01);
    await page.keyboard.up('Space'); await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-quest-version="244"]')?.getAttribute('data-open-world-paused') === 'true');
    await page.waitForFunction(() => document.querySelector('[data-quest-version="244"]')?.getAttribute('data-traversal-checkpoint') === 'saved');
    const checkpoint = await page.evaluate(() => {
      const entry = Object.keys(localStorage).find(key => key.startsWith('qa-homeworld-v244.') && key !== 'qa-homeworld-v244.campaign');
      return entry ? JSON.parse(localStorage.getItem(entry)) : null;
    });
    assert.equal(checkpoint?.baseline?.setup?.questVersion, 244); assert.ok(checkpoint.segments.length > 0);
    const position = [await world().getAttribute('data-open-world-x'), await world().getAttribute('data-open-world-y')];
    await page.reload(); await page.getByRole('button', { name: 'Reprendre la traversée', exact: true }).click();
    await world().waitFor(); await focus(); await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-quest-version="244"]')?.getAttribute('data-open-world-paused') === 'true');
    assert.equal(await world().getAttribute('data-quest-version'), '244');
    assert.equal(await world().getAttribute('data-traversal-resumed'), 'true');
    const resumed = [await world().getAttribute('data-open-world-x'), await world().getAttribute('data-open-world-y')];
    assert.ok(Math.hypot(Number(resumed[0]) - Number(position[0]), Number(resumed[1]) - Number(position[1])) < .01);
    await capture('quest-garage-resume');
  });
  assert.deepEqual(errors, [], 'No uncaught browser errors');
  assert.deepEqual(failedRequests, [], 'All requested native assets are present');
} catch (error) {
  failure = String(error.stack ?? error); console.error(failure); await capture('quest-browser-failure'); process.exitCode = 1;
} finally {
  await writeFile(resolve(output, 'browser-result.json'), JSON.stringify({ status: failure ? 'failed' : 'passed',
    chromium: await browser.version(), viewport: { desktop: [1440, 1000], mobile: [390, 844] }, checks, failure, errors, failedRequests,
    scope: 'Real components and inputs. Field positions and previous acts are prepared by the fixture; one new native Garage recording is reloaded. This is not a full human playthrough of all quests.' }, null, 2) + '\n');
  await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
}
