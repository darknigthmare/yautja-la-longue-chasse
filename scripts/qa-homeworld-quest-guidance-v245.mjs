/** Isolated journal interaction QA. The two starting places and prior acts
 * are prepared. End-to-end proofs belong to the separate V245 pilot. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const root = resolve(import.meta.dirname, '..');
const fixture = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import Journal from './app/game/HomeworldQuestPanelV245';
import { createOpenWorldV225, stepOpenWorldV225 } from './app/game/systems/homeworldOpenWorldV225';
import { regionalQuestByIdV245 } from './app/game/systems/homeworldQuestCatalogueV245';
import { instanceEntrancesV241, instanceZoneV241 } from './app/game/systems/homeworldInstancesV241';
import { planLocalJourneyV245 } from './app/game/systems/homeworldInstanceNavigationV241';
import { planInstanceAwareTraversalV242 } from './app/game/systems/homeworldInstanceAwareNavigationV242';

const quest = regionalQuestByIdV245('ash-marches-q01')!;
const field = document.documentElement.dataset.scenario === 'field';
const stage = quest.stages.length - Number(!field);
const choices = Object.fromEntries(quest.stages.slice(0, stage).filter(s => s.activity === 'choose').map(s => [s.id, s.choices![0].id]));
let world = createOpenWorldV225('foot', { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237,
  traversalMobilityVersion: 238, instancesVersion: 241, huntsVersion: 242,
  huntsSetupV242: { rankId: 'elite', expeditions: [], completedContracts: [] },
  questVersion: 245, questSetupV245: { owner: 'journal-check', completed: [], legacyCompleted: [], progress: {} } });
world.questsV245!.progress[quest.id] = { stage, choices, encounterKills: [], dialogueLine: 0 };
const entries = instanceEntrancesV241(world).filter(entry => entry.region === quest.regionId);
const hall = entries.find(entry => entry.kind === 'clan-hall')!;
const cave = entries.find(entry => entry.kind === 'cave')!;
const rest = instanceZoneV241(hall.zoneId)!.features.find(feature => feature.kind === 'rest')!;
if (field) {
  world.x = cave.x; world.y = cave.y;
} else {
  world.x = hall.x; world.y = hall.y;
  const entry = { throttle: 0, steer: 0, brake: false, boost: false, interact: true };
  world = stepOpenWorldV225(world, entry).state;
  if (world.instancesV241?.returnPoint?.entranceId !== hall.id) throw Error('Hall entrance refused');
  world = stepOpenWorldV225(world, { ...entry, interact: false }).state;
  world.x = rest.x - 180; world.y = rest.y; world.heading = 0; world.health = 48;
}
const root = createRoot(document.getElementById('root')!);
let guidance = null;
const before = JSON.stringify(world.questsV245!.progress);
const host = document.documentElement;
function render() {
  if (before !== JSON.stringify(world.questsV245!.progress)) throw Error('A guidance action advanced the story');
  host.dataset.health = String(world.health);
  host.dataset.tick = String(world.tick);
  host.dataset.used = String(world.instancesV241!.restedZones.length);
  root.render(<Journal world={world} region={quest.regionId} guidance={guidance} onGuide={guide} />);
}
function guide(target) {
  const routed = field ? hall : rest;
  if (target.zoneId !== (field ? null : hall.zoneId) || target.x !== routed.x || target.y !== routed.y) throw Error('Wrong destination');
  const route = field ? planInstanceAwareTraversalV242(world, target) : planLocalJourneyV245(hall.zoneId, world, target);
  if (route.status !== 'ready' || route.points.length < 2) throw Error(route.message);
  guidance = { label: target.label, message: route.message, distance: route.distance };
  host.dataset.goal = field ? 'hall' : 'rest';
  render();
}
// Deterministic keyboard pulses in the isolated fixture. The regular engine
// alone controls collisions, recovery and the once-per-shelter limit.
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
function advance(input, ticks) {
  for (let i = 0; i < ticks; i++) world = stepOpenWorldV225(world, input).state;
}
window.addEventListener('keydown', event => {
  if (field || event.repeat) return;
  if (event.code === 'ArrowUp') {
    advance({ ...idle, throttle: 1 }, 66);
    advance({ ...idle, brake: true }, 40);
    guidance = null;
  } else if (event.code === 'KeyE') {
    advance({ ...idle, interact: true }, 1);
    advance(idle, 1);
  } else return;
  render();
});
render();
`;
const bundle = await build({ stdin: { contents: fixture, loader: 'tsx', resolveDir: root },
  write: false, outdir: resolve(root, 'work-local/journal-v245'), bundle: true, minify: true,
  platform: 'browser', format: 'iife', target: 'es2022', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } });
const output = extension => bundle.outputFiles.find(file => file.path.endsWith(extension)).text;
const executablePath = [process.env.CHROMIUM_PATH, process.env.CHROME_PATH, '/usr/bin/google-chrome',
  '/usr/bin/chromium', '/tmp/chromium'].find(path => path && existsSync(path));
const browser = await chromium.launch({ executablePath, headless: true, args: ['--disable-dev-shm-usage'] });
const results = [];
try {
  for (const width of [1280, 390]) for (const scenario of ['shelter', 'field']) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
    await page.route('**/*', route => route.abort());
    await page.setContent('<!doctype html><html lang="fr"><meta charset="utf-8"><style>body{margin:0;padding:8px;font:16px system-ui;background:#10251e}</style><div id="root"></div></html>');
    await page.evaluate(id => { document.documentElement.dataset.scenario = id; }, scenario);
    await page.addStyleTag({ content: output('.css') });
    await page.addScriptTag({ content: output('.js') });
    const field = scenario === 'field';
    const button = page.locator(field ? '[data-quest-return-guide-v245]' : '[data-quest-shelter-v245] button');
    await button.click({ timeout: 10000 });
    await page.locator('html[data-goal="' + (field ? 'hall' : 'rest') + '"]').waitFor({ state: 'attached', timeout: 5000 });
    const feedback = page.locator('[data-quest-selected-v245] [role="status"]');
    await feedback.waitFor({ timeout: 5000 });
    assert.match(await feedback.textContent(), /Repère · .+ · [\d\s]+ u/);
    const status = () => page.evaluate(() => ({ ...document.documentElement.dataset }));
    const guided = await status();
    assert.equal(guided.tick, field ? '0' : '2');
    assert.equal(guided.used, '0');
    assert.equal(guided.health, field ? '100' : '48');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    if (!field) {
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('e');
      await button.waitFor({ state: 'detached', timeout: 5000 });
      await page.keyboard.press('e');
      const rested = await status();
      assert.equal(rested.health, '73');
      assert.equal(rested.used, '1');
      assert.equal(rested.tick, '112');
    }
    assert.deepEqual(errors, []);
    results.push({ width, ...await status() });
    await page.close();
  }
} finally { await browser.close(); }
console.log('HOMEWORLD_V245_JOURNAL:' + JSON.stringify({ scope: 'isolated journal, prepared positions', results }));
