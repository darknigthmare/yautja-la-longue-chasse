/** Run after qa-homeworld-quests-v245.mjs and an isolated static server.
 * Field presets prepare positions/history; the Garage case uses native storage.
 * This verifies UI behavior, not a human playthrough of all two hundred quests. */
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'node:http';
let base = process.argv[2] ?? 'http://127.0.0.1:8765/qa-v245/';
const output = resolve(process.argv[3] ?? 'work-local/quests-browser-v245');
await mkdir(output, { recursive: true });
let server = null;
// Some executors isolate localhost between command sessions. Serve and launch
// Chromium in this same process when QUEST_QA_SERVE names the built fixture.
if (process.env.QUEST_QA_SERVE) {
  const fixture = resolve(process.env.QUEST_QA_SERVE), publicRoot = resolve('public');
  server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost'), qa = url.pathname.startsWith('/qa-v245/');
    if (url.pathname === '/favicon.ico') { response.writeHead(204); response.end(); return; }
    const directory = qa ? fixture : publicRoot;
    const file = resolve(directory, qa ? url.pathname.slice('/qa-v245/'.length) || 'index.html' : url.pathname.slice(1));
    if (!file.startsWith(directory + '/')) { response.writeHead(403); response.end(); return; }
    try {
      const data = await readFile(file), extension = file.slice(file.lastIndexOf('.') + 1);
      response.writeHead(200, { 'Content-Type': ({ html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json' })[extension] ?? 'application/octet-stream' });
      response.end(data);
    } catch { response.writeHead(404); response.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/qa-v245/`;
}
const catalogue = JSON.parse(await readFile('app/game/data/quests-v245/ash-marches.json', 'utf8'));
const q = catalogue[0], decisionIndex = q.stages.findIndex(stage => stage.activity === 'choose');
const browser = await chromium.launch({ executablePath: process.env.QUEST_QA_CHROMIUM ?? '/usr/bin/chromium',
  headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
const page = await context.newPage(), checks = [], errors = [], failedRequests = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) failedRequests.push({ status: response.status(), url: response.url() }); });
const world = () => page.locator('[data-quest-version="245"]');
const hud = () => page.locator('[data-quest-hud-v245]');
async function open(query = '') {
  await page.goto(base + query); await page.bringToFront();
  await page.waitForFunction(() => document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-paused') === 'false', { timeout: 20000 });
}
async function focus() { await world().locator('canvas').first().focus(); }
async function journal() { await focus(); await page.keyboard.press('j'); await page.locator('[data-quest-journal-v245]').waitFor(); }
async function capture(name) { await page.screenshot({ path: resolve(output, name + '.jpg'), type: 'jpeg', quality: 85 }); }
async function check(name, run) { await run(); checks.push(name); console.log('PASS ' + name); }
let failure = null;
try {
  await check('A discovered field act prepares the hunt and displays a personal reaction', async () => {
    await open('?quest=' + q.id); await hud().waitFor();
    assert.ok(!(await hud().innerText()).includes(q.title));
    await capture('quest-discovery'); await focus(); await page.keyboard.down('e');
    await page.waitForFunction(() => Number(document.querySelector('[data-quest-hud-v245] progress')?.getAttribute('value')) >= 20);
    await page.keyboard.up('e');
    await page.waitForFunction(() => document.querySelector('[data-quest-hud-v245] progress')?.getAttribute('value') === '0');
    await focus(); await page.keyboard.down('e');
    await page.waitForFunction(() => !!document.querySelector('[data-quest-commentary-v245]'));
    await page.keyboard.up('e');
    assert.ok((await page.locator('[data-quest-commentary-v245]').innerText()).includes(q.stages[0].commentary));
    await capture('quest-personal-reaction'); await journal();
    const panel = page.locator('[data-quest-journal-v245]');
    assert.ok((await panel.innerText()).includes(q.title));
    assert.ok((await panel.innerText()).includes(q.stages[1].objective));
    assert.ok(!(await panel.innerText()).includes(q.stages[1].revelation));
    await capture('quest-journal-desktop');
    await page.locator('[data-quest-guide-v245="' + q.id + '"]').click();
    assert.ok((await world().getAttribute('data-traversal-destination')).length > 0);
  });
  await check('A visible adult contact speaks one line per E press and the final reply survives the act', async () => {
    const last = q.stages.at(-1);
    await open(`?quest=${q.id}&act=${q.stages.length - 1}`); await hud().waitFor();
    await page.waitForFunction(() => Number(document.querySelector('canvas[data-quest-contacts-rendered-v245]')?.getAttribute('data-quest-contacts-rendered-v245')) > 0);
    assert.ok((await hud().innerText()).includes(q.contact.name));
    await focus(); await page.keyboard.down('e');
    await page.waitForFunction(() => document.querySelector('[data-quest-hud-v245]')?.getAttribute('data-quest-dialogue-line') === '1');
    const firstTick = Number(await world().getAttribute('data-open-world-tick'));
    await page.waitForFunction(tick => Number(document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-tick')) > tick + 35, firstTick);
    assert.equal(await hud().getAttribute('data-quest-dialogue-line'), '1', 'Holding E must not skip the exchange');
    await page.keyboard.up('e');
    assert.ok((await page.locator('[data-quest-spoken-v245]').innerText()).includes(last.dialogue[0].text));
    await capture('quest-dialogue-desktop');
    for (let index = 1; index < last.dialogue.length; index++) {
      const button = page.locator('[data-quest-speak-v245]'); await button.waitFor();
      if (index === 1) {
        await page.waitForFunction(() => document.querySelector('[data-quest-speak-v245]')?.disabled === false);
        await button.focus(); await page.keyboard.down('Enter');
        await page.waitForFunction(() => document.querySelector('[data-quest-hud-v245]')?.getAttribute('data-quest-dialogue-line') === '2');
        // Playwright's second keydown emulates the browser's repeat flag after
        // the button returns focus to the canvas. It is still the same hold.
        await page.keyboard.down('Enter');
        const tick = Number(await world().getAttribute('data-open-world-tick'));
        await page.waitForFunction(start => Number(document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-tick')) > start + 35, tick);
        assert.equal(await hud().getAttribute('data-quest-dialogue-line'), '2'); await page.keyboard.up('Enter');
      } else await button.click();
      if (index < last.dialogue.length - 1) await page.waitForFunction(line => document.querySelector('[data-quest-hud-v245]')?.getAttribute('data-quest-dialogue-line') === String(line), index + 1);
    }
    await page.locator('[data-quest-last-speech-v245]').waitFor();
    assert.ok((await page.locator('[data-quest-last-speech-v245]').innerText()).includes(last.dialogue.at(-1).text));
    await capture('quest-final-reply'); await journal();
    assert.equal(await page.locator('[data-quest-guide-v245="' + q.id + '"]').count(), 0);
    await page.getByText(/^Souvenirs de cette aventure/).click();
    for (const line of last.dialogue) assert.ok((await page.locator('[data-quest-journal-v245]').innerText()).includes(line.text));
    assert.ok((await page.locator('[data-quest-journal-v245]').innerText()).includes('Récompense après consignation de la sortie'));
  });
  await check('Both pointer and keyboard decisions change the native next action and leave a remembered consequence', async () => {
    for (const choice of [1, 2]) {
      await open(`?quest=${q.id}&act=${decisionIndex}`);
      await page.locator(`[data-quest-choice-v245="${choice}"]`).waitFor();
      if (choice === 1) { await focus(); await page.keyboard.press('1'); }
      else await page.locator('[data-quest-choice-v245="2"]').click();
      await page.locator('[data-quest-choice-v245]').first().waitFor({ state: 'hidden' });
      await journal();
      const chosen = q.stages[decisionIndex].choices[choice - 1];
      assert.ok((await page.locator('[data-quest-journal-v245]').innerText()).includes(chosen.nextObjective));
      await page.getByText(/^Souvenirs de cette aventure/).click();
      assert.ok((await page.locator('[data-quest-journal-v245]').innerText()).includes(chosen.consequence));
    }
    await capture('quest-branch');
  });
  await check('A nearby physical decision stays visible and owns 1/2 when another hunt is active farther away', async () => {
    const mixed = catalogue.find(quest => quest.id === 'ash-marches-q06'), mixedDecision = mixed.stages.findIndex(stage => stage.activity === 'choose');
    await open(`?quest=${mixed.id}&act=${mixedDecision}&scenario=shared-zone`);
    await page.locator('[data-quest-choice-v245="2"]').waitFor();
    assert.ok((await world().getAttribute('data-quest-encounter-site')).length > 0, 'Another hunt exists within the combat HUD radius');
    assert.equal(await hud().getAttribute('data-quest-hud-v245'), mixed.id + ':' + mixed.stages[mixedDecision].id);
    await focus(); await page.keyboard.press('2');
    await page.locator('[data-quest-choice-v245]').first().waitFor({ state: 'hidden' });
    await journal();
    assert.ok((await page.locator('[data-quest-journal-v245]').innerText()).includes(mixed.stages[mixedDecision].choices[1].nextObjective));
  });
  await check('A multi-quarry objective requires actual combat; E cannot complete it', async () => {
    const index = q.stages.findIndex(stage => stage.encounter?.count >= 2);
    assert.ok(index >= 0);
    await open(`?quest=${q.id}&act=${index}`);
    const encounter = page.locator('[data-quest-hunt-v245]'); await encounter.waitFor();
    assert.ok((await encounter.innerText()).includes('0 / ' + q.stages[index].encounter.count));
    assert.equal(await encounter.locator('button').count(), 0);
    await focus(); await page.keyboard.down('e');
    const start = Number(await world().getAttribute('data-open-world-tick'));
    await page.waitForFunction(tick => Number(document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-tick')) > tick + 20, start);
    await page.keyboard.up('e'); assert.ok((await encounter.innerText()).includes('0 / '));
    await capture('quest-group-encounter'); await focus(); await page.keyboard.down('x'); await page.keyboard.down('c');
    await page.waitForFunction(count => Number(document.querySelector('[data-quest-version="245"]')?.getAttribute('data-hunt-kills')) >= count, q.stages[index].encounter.count, { timeout: 25000 });
    await page.keyboard.up('x'); await page.keyboard.up('c');
    assert.ok(Number(await world().getAttribute('data-hunter-health')) > 0);
    await page.locator('[data-quest-commentary-v245]').waitFor();
    assert.ok((await page.locator('[data-quest-commentary-v245]').innerText()).includes(q.stages[index].commentary));
    await capture('quest-combat-resolution');
  });
  await check('The narrow viewport keeps dialogue, choices, health and journal readable', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const act of [decisionIndex, q.stages.length - 1]) {
      await open(`?quest=${q.id}&act=${act}`); await hud().waitFor();
      if (act === q.stages.length - 1) await page.locator('[data-quest-speak-v245]').click();
      const box = await hud().boundingBox(), condition = await page.getByLabel('État du chasseur et de sa traversée').boundingBox();
      assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= 391 && box.y + box.height <= 844);
      assert.ok(condition && box.y + box.height <= condition.y, 'Conversation and choices leave health unobscured');
      await capture(act === decisionIndex ? 'quest-choice-mobile' : 'quest-dialogue-mobile');
      if (act === q.stages.length - 1) {
        for (let index = 1; index < q.stages.at(-1).dialogue.length; index++) {
          await page.locator('[data-quest-speak-v245]').click();
          if (index < q.stages.at(-1).dialogue.length - 1) await page.waitForFunction(line => document.querySelector('[data-quest-hud-v245]')?.getAttribute('data-quest-dialogue-line') === String(line), index + 1);
        }
        await page.locator('[data-quest-last-speech-v245]').waitFor();
        const speechBox = await page.locator('[data-quest-last-speech-v245]').boundingBox();
        assert.ok(speechBox && speechBox.y + speechBox.height <= condition.y, 'Final subtitles leave health unobscured');
        await capture('quest-final-reply-mobile');
      }
    }
    await journal();
    const metrics = await page.locator('[data-quest-journal-v245]').evaluate(element => ({ width: element.clientWidth, scroll: element.scrollWidth, right: element.getBoundingClientRect().right }));
    assert.ok(metrics.scroll <= metrics.width + 2 && metrics.right <= 391);
    await capture('quest-journal-mobile'); await page.setViewportSize({ width: 1440, height: 1000 });
  });
  await check('A new native Garage outing opts into V245 and resumes its actual recorded commands after reload', async () => {
    await page.goto(base + '?mode=garage'); await page.getByRole('button', { name: 'Partir', exact: true }).click();
    await world().waitFor(); assert.equal(await world().getAttribute('data-quest-version'), '245');
    await focus(); await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => Number(document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-distance')) > 80);
    await page.keyboard.up('ArrowUp'); await page.keyboard.down('Space');
    await page.waitForFunction(() => Math.abs(Number(document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-speed'))) < .01);
    await page.keyboard.up('Space'); await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-paused') === 'true');
    await page.waitForFunction(() => document.querySelector('[data-quest-version="245"]')?.getAttribute('data-traversal-checkpoint') === 'saved');
    const checkpoint = await page.evaluate(() => {
      const entry = Object.keys(localStorage).find(key => key.startsWith('qa-homeworld-v245.') && key !== 'qa-homeworld-v245.campaign');
      return entry ? JSON.parse(localStorage.getItem(entry)) : null;
    });
    assert.equal(checkpoint?.baseline?.setup?.questVersion, 245); assert.ok(checkpoint.segments.length > 0);
    const position = [await world().getAttribute('data-open-world-x'), await world().getAttribute('data-open-world-y')];
    await page.reload(); await page.getByRole('button', { name: 'Reprendre la traversée', exact: true }).click();
    await world().waitFor(); await focus(); await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-quest-version="245"]')?.getAttribute('data-open-world-paused') === 'true');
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
