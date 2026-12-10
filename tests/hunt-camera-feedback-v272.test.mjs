import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { sampleHuntCameraShakeV272 } from '../app/game/systems/huntCameraFeedbackV272.ts';

const near = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon, `${a} expected ${b}`);

test('the impact offset is bounded, continuous and changes only with simulation time or strength', () => {
  const samples = new Set();
  for (let frame = 0; frame < 360; frame++) {
    const time = frame / 120, value = sampleHuntCameraShakeV272(time, 18);
    assert.ok(Number.isFinite(value) && Math.abs(value) <= 9);
    near(sampleHuntCameraShakeV272(time, 9), value / 2);
    for (let repaint = 0; repaint < 5; repaint++) assert.equal(sampleHuntCameraShakeV272(time, 18), value);
    samples.add(value);
  }
  assert.ok(samples.size > 300, 'a running simulation still visibly shakes');
  for (let frame = 1; frame < 60; frame++) {
    const edge = frame / 38;
    near(sampleHuntCameraShakeV272(edge - 1e-8, 18), sampleHuntCameraShakeV272(edge + 1e-8, 18), 1e-8);
  }
});

test('reduced motion, absent strength and invalid clocks yield no camera displacement', () => {
  for (const time of [0, .35, 18, 3600]) {
    assert.equal(sampleHuntCameraShakeV272(time, 18, true), 0);
    for (const strength of [0, -1, NaN, Infinity]) assert.equal(sampleHuntCameraShakeV272(time, strength), 0);
  }
  for (const time of [-1, NaN, Infinity]) assert.equal(sampleHuntCameraShakeV272(time, 18), 0);
});

function recordingCanvas() {
  const translations = [], stack = [];
  let matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const state = { globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none',
    shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 };
  const canvas = { width: 1600, height: 900, translations, getContext: () => context };
  const methods = {
    save() { stack.push({ matrix: { ...matrix }, state: { ...state } }); },
    restore() { const previous = stack.pop(); assert.ok(previous); matrix = previous.matrix; Object.assign(state, previous.state); },
    getTransform: () => ({ ...matrix }),
    setTransform(a, b, c, d, e, f) { matrix = typeof a === 'object' ? { ...a } : { a, b, c, d, e, f }; },
    transform(a, b, c, d, e, f) { matrix = {
      a: matrix.a * a + matrix.c * b, b: matrix.b * a + matrix.d * b,
      c: matrix.a * c + matrix.c * d, d: matrix.b * c + matrix.d * d,
      e: matrix.a * e + matrix.c * f + matrix.e, f: matrix.b * e + matrix.d * f + matrix.f,
    }; },
    translate(x, y) { translations.push([x, y]); methods.transform(1, 0, 0, 1, x, y); },
    scale(x, y) { methods.transform(x, 0, 0, y, 0, 0); },
    rotate(a) { methods.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); },
    measureText: text => ({ width: String(text).length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  const context = new Proxy(Object.assign(state, { canvas }), {
    get(target, key) { if (key in methods) return methods[key]; if (key in target) return target[key]; return () => {}; },
    set(target, key, value) { target[key] = value; state[key] = value; return true; },
  });
  return canvas;
}

const canvasUrl = new URL('../app/game/HuntCanvas.tsx', import.meta.url);
const source = await readFile(canvasUrl, 'utf8');
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, stepGame, renderGame, createEmptyHunterAssetBank, hurtPlayer };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), sourcefile: fileURLToPath(canvasUrl), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const mod = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: mod, exports: mod.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true, createElement: tag => {
    assert.equal(tag, 'canvas'); return recordingCanvas();
  } }, navigator: { getGamepads: () => [] } });
const r = mod.exports;

function fixture() {
  const save = r.defaultSave('2026-12-08T00:00:00.000Z');
  save.appearance.userVariant = undefined;
  const mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, true, 7, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = [];
  state.dropShip = null; state.phase = 'tracking';
  state.cameraX = 150.25; state.cameraY = 500.375; state.elapsed = 3.125;
  Object.assign(state.player, { health: 65, invulnerability: 0, maskOn: false, cloaked: false,
    grounded: true, velocityX: 0, velocityY: 0 });
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  return { state, save, mission, input, assets: r.createEmptyHunterAssetBank() };
}
function render(f, reducedMotion = false) {
  const canvas = recordingCanvas();
  r.renderGame(canvas.getContext('2d'), f.state, f.mission, f.save.loadout, f.save.appearance,
    f.assets, 7, 1.25, reducedMotion);
  return canvas.translations;
}
function tick(f) {
  r.stepGame(f.state, f.mission, f.save.loadout, f.save.inventory, f.save.appearance,
    'hunter', f.input, 1 / 60, () => {});
}

test('an actual hit followed by native pause freezes the camera across repeated production renders', () => {
  const f = fixture();
  r.hurtPlayer(f.state, 6, f.mission);
  assert.ok(f.state.screenShake > 0);
  f.input.pressed.add('pause'); tick(f);
  assert.equal(f.state.paused, true);
  const before = { elapsed: f.state.elapsed, shake: f.state.screenShake, health: f.state.player.health };
  const first = render(f);
  for (let frame = 0; frame < 5; frame++) {
    tick(f);
    assert.deepEqual(render(f), first, 'painting a paused hunt cannot sample a new camera position');
  }
  assert.deepEqual({ elapsed: f.state.elapsed, shake: f.state.screenShake, health: f.state.player.health }, before);
  f.input.pressed.add('pause'); tick(f);
  assert.equal(f.state.paused, false);
  assert.ok(f.state.screenShake < before.shake);
  assert.notDeepEqual(render(f), first, 'the native simulation and camera resume together');
});

test('the production render suppresses residual impact displacement when reduced motion is selected', () => {
  const f = fixture();
  r.hurtPlayer(f.state, 6, f.mission);
  const strength = f.state.screenShake;
  const reduced = render(f, true);
  f.state.screenShake = 0;
  assert.deepEqual(render(f, true), reduced);
  f.state.screenShake = strength;
  assert.notDeepEqual(render(f), reduced, 'the scenario retains a visible normal-motion impact');
  assert.equal(f.state.screenShake, strength, 'the preference only changes presentation');
});
