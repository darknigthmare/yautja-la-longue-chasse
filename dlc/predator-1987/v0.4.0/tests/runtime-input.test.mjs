import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Run the actual input handler with its surrounding simulation services replaced.
// Rendering and browser events are covered by the separate Chromium scenario.
const engine = readFileSync(new URL('../src/browser-engine.js', import.meta.url), 'utf8');
const start = engine.indexOf('function isExtractionCabin(');
const end = engine.indexOf('\nfunction nearestTarget(', start);
assert.ok(start >= 0 && end > start, 'The production action handler must be present.');
const handler = engine.slice(start, end);

function inputScenario({ campaign = 'human', chapterId = 'H04', stepIndex = 0, near = true, peaceful = false } = {}) {
  const state = { mode: 'play', campaignId: campaign, stepIndex, thermal: false, scanned: false, cloak: false };
  const messages = [];
  const context = {
    S: state,
    currentStep: () => ({ type: 'scan', x: 1600 }),
    chapter: () => ({ id: chapterId, peaceful }),
    near: () => near,
    showToast: message => messages.push(message),
    advanceStep() {}, updateHud() {},
  };
  runInNewContext(handler + ';globalThis.invoke=onAction;', context);
  return { state, messages, press: key => context.invoke(key) };
}

test('human observation validates the binocular objective without granting thermal vision', () => {
  const scene = inputScenario();
  scene.press('KeyV');
  assert.equal(scene.state.scanned, true);
  assert.equal(scene.state.thermal, false);
  assert.equal(scene.messages.at(-1), 'Observation aux jumelles');
  scene.press('KeyV');
  assert.equal(scene.state.thermal, false);
  const distant = inputScenario({ near: false });
  distant.press('KeyV');
  assert.equal(distant.state.scanned, false);
});

test('Predator thermal scan remains available until the mask has been removed', () => {
  const masked = inputScenario({ campaign: 'predator', chapterId: 'P01' });
  masked.press('KeyV');
  assert.equal(masked.state.scanned, true);
  assert.equal(masked.state.thermal, true);
  masked.press('KeyV');
  assert.equal(masked.state.thermal, false);
  const unmasked = inputScenario({ campaign: 'predator', chapterId: 'P12', stepIndex: 3 });
  unmasked.press('KeyV');
  assert.equal(unmasked.state.thermal, false);
  assert.equal(unmasked.state.scanned, false);
  assert.equal(unmasked.messages.length, 0);
});

test('peaceful briefing does not activate observation or combat vision', () => {
  const scene = inputScenario({ chapterId: 'H01', peaceful: true });
  scene.press('KeyV');
  assert.equal(scene.state.thermal, false);
  assert.equal(scene.state.scanned, false);
  assert.equal(scene.messages.length, 0);
});

test('the extraction cabin does not accept combat or scan input', () => {
  const scene = inputScenario({ chapterId: 'H16', stepIndex: 2 });
  for (const key of ['KeyJ', 'KeyK', 'KeyE', 'KeyF', 'KeyV']) scene.press(key);
  assert.equal(scene.state.thermal, false);
  assert.equal(scene.state.scanned, false);
  assert.equal(scene.messages.length, 0);
});

test('the insertion flight uses the same protected controls without changing the briefing input', () => {
  const scene = inputScenario({chapterId: 'H01', stepIndex: 2, peaceful: true});
  for (const key of ['KeyJ', 'KeyK', 'KeyE', 'KeyF', 'KeyV']) scene.press(key);
  assert.equal(scene.state.thermal, false);
  assert.equal(scene.state.scanned, false);
  assert.equal(scene.messages.length, 0);
});

function medicalScenario(overrides = {}, imageAvailable = true) {
  const state = { mode: 'play', campaignId: 'predator', stepIndex: 1, lane: 0, x: 2700, hp: 40, energy: 55, medicalTreated: false, ...overrides };
  const context = {
    S: state,
    SPRITES: { get: () => imageAvailable ? {} : null },
    chapter: () => ({ id: state.chapterId || 'P05' }),
    currentStep: () => ({ type: 'reach', x: 2860 }),
    near: (x, radius) => Math.abs(state.x - x) < radius,
    loc: () => ({}),
    showToast() {}, advanceStep() {}, updateHud() {}, beginCinematicFor() {},
  };
  runInNewContext(handler + ';globalThis.invoke=onAction;', context);
  return { state, press: key => context.invoke(key) };
}

test('the visible retreat kit can heal once without changing the existing objective', () => {
  const scene = medicalScenario();
  scene.press('KeyE');
  assert.equal(scene.state.hp, 75);
  assert.equal(scene.state.energy, 80);
  assert.equal(scene.state.medicalTreated, true);
  assert.equal(scene.state.stepIndex, 1);
  scene.press('KeyE');
  assert.equal(scene.state.hp, 75);
  assert.equal(scene.state.energy, 80);
  const nearlyFull = medicalScenario({ hp: 95, energy: 90 });
  nearlyFull.press('KeyE');
  assert.equal(nearlyFull.state.hp, 100);
  assert.equal(nearlyFull.state.energy, 100);
});

test('kit use requires its loaded sprite, the retreat phase, the ground and actual proximity', () => {
  for (const [overrides, available] of [
    [{}, false], [{ chapterId: 'P06' }, true], [{ campaignId: 'human' }, true],
    [{ stepIndex: 0 }, true], [{ lane: 2 }, true], [{ x: 2450 }, true],
  ]) {
    const scene = medicalScenario(overrides, available);
    scene.press('KeyE');
    assert.equal(scene.state.medicalTreated, false);
    assert.equal(scene.state.hp, 40);
    assert.equal(scene.state.energy, 55);
  }
});

test('boarding and the nearby dossier both resolve on the same input without losing the optional file', () => {
  const state = {mode: 'play', campaignId: 'human', stepIndex: 1, x: 1830, intelTaken: false, interacted: false};
  const progress = {intel: []};
  let writes = 0;
  const context = {
    S: state, progress,
    chapter: () => ({id: 'H16'}),
    currentStep: () => ({type: 'interact', x: 1830}),
    near: (x, radius) => Math.abs(state.x - x) < radius,
    loc: () => ({id: 'L36', fieldIntel: {x: 1825, label: 'Dossier terrain 36'}}),
    saveProgress() {writes++;}, showToast() {}, advanceStep() {}, updateHud() {}, updateMenuProgress() {},
  };
  runInNewContext(handler + ';globalThis.invoke=onAction;', context);
  context.invoke('KeyE');
  assert.equal(state.interacted, true);
  assert.equal(state.intelTaken, true);
  assert.deepEqual(progress.intel, ['L36']);
  assert.equal(writes, 1);
  context.invoke('KeyE');
  assert.deepEqual(progress.intel, ['L36']);
  assert.equal(writes, 1);
});
