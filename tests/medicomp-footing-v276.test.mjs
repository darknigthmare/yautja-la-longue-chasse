import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const source = await readFile(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
const bundle = await build({ stdin: { contents: `${source}
export { makeGameState, stepGame, solvePlayerRigFrame };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = compiled.exports;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} expected ${b}`);
const feet = state => {
  const frame = r.solvePlayerRigFrame(state);
  return ['footFront', 'footBack'].map(name => ({ x: frame.bones[name].e, y: frame.bones[name].f }));
};
function fixture() {
  const save = r.defaultSave('2026-12-09T08:00:00.000Z'), mission = r.MISSION_BY_ID['jungle-vey'];
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 0, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  state.player.health = state.player.maxHealth * .35; state.player.medicomps = 1;
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const f = { state, input, tick(count = 1) {
    for (let i = 0; i < count; i++) r.stepGame(state, mission, save.loadout, save.inventory, save.appearance,
      'hunter', input, 1 / 60, () => {});
  }, press(action) { input.pressed.add(action); f.tick(); }, run() {
    input.keyboardHeld.add('right'); f.tick(60); assert.ok(state.player.velocityX > 100 && state.player.grounded);
  } };
  f.tick(30);
  return f;
}
function assertPlanted(f, x, samples = 15) {
  const anchors = feet(f.state);
  for (let i = 0; i < samples; i++) {
    f.tick(); near(f.state.player.x, x); near(f.state.player.velocityX, 0);
    feet(f.state).forEach((actual, index) => { near(actual.x, anchors[index].x); near(actual.y, anchors[index].y); });
  }
}

test('releasing a real run then starting medical preparation plants the actor before that same movement tick', () => {
  const f = fixture(); f.run();
  const player = f.state.player, x = player.x;
  f.input.keyboardHeld.delete('right'); f.press('heal');
  assert.equal(player.medicompTreatment?.phase, 'preparation');
  assert.equal(player.medicompTreatment.interrupted, false);
  near(player.x, x); near(player.velocityX, 0); assert.equal(player.medicomps, 1);
  assertPlanted(f, x);
  assert.equal(player.medicomps, 1, 'settling the pose does not engage the dose early');
});

test('resuming a paid dose after a real interruption plants both feet without replaying the dose or pain', () => {
  const f = fixture(), player = f.state.player, initialHealth = player.health;
  f.press('heal');
  for (let i = 0; player.medicompTreatment?.phase !== 'application' && i < 60; i++) f.tick();
  assert.equal(player.medicompTreatment.phase, 'application'); f.tick(8);
  const remaining = player.medicompTreatment.remainingSeconds;
  assert.equal(player.medicomps, 0);
  f.run();
  assert.equal(player.medicompTreatment.interrupted, true); near(player.medicompTreatment.remainingSeconds, remaining);
  const x = player.x;
  f.input.keyboardHeld.delete('right'); f.press('heal');
  assert.equal(player.medicompTreatment.interrupted, false); near(player.medicompTreatment.remainingSeconds, remaining - 1 / 60);
  near(player.x, x); assertPlanted(f, x);
  for (let i = 0; player.medicompTreatment && i < 100; i++) f.tick();
  assert.equal(player.medicompTreatment, undefined); assert.equal(player.medicomps, 0);
  near(player.health, initialHealth + player.maxHealth * .46);
  assert.equal(f.state.soundEvents.filter(sound => sound === 'medicomp').length, 1);
  assert.equal(f.state.soundEvents.filter(sound => sound === 'yautja-pain').length, 1);
});

test('held movement refuses the medical action; other refusals leave the actor’s residual momentum intact', () => {
  for (const reason of ['movement-held', 'full-health', 'no-charge', 'cooldown']) {
    const f = fixture(); f.run();
    const player = f.state.player, x = player.x;
    if (reason !== 'movement-held') f.input.keyboardHeld.delete('right');
    if (reason === 'full-health') player.health = player.maxHealth;
    if (reason === 'no-charge') player.medicomps = 0;
    if (reason === 'cooldown') player.healCooldown = 1;
    const charges = player.medicomps;
    f.press('heal');
    assert.equal(player.medicompTreatment, undefined, reason);
    assert.ok(player.x > x && player.velocityX > 0, `${reason}: refused heal must not brake movement`);
    assert.equal(player.medicomps, charges); assert.equal(f.state.soundEvents.includes('medicomp'), false);
  }
});
