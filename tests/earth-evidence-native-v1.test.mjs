import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

// Like earth-city-native-v1, expose the production simulation in memory only.
// Place the hunter at the authored stations. Inputs, cooldowns, mission progress,
// the encounter clock and the physical flight home all run through stepGame.
const root = fileURLToPath(new URL('../', import.meta.url));
const source = await readFile(root + 'app/game/HuntCanvas.tsx', 'utf8');
const bundle = await build({
  stdin: { contents: source.replace('export default function HuntCanvas', 'function HuntCanvas') + `
export { makeGameState, stepGame };
export { defaultSave } from './save';
export { createEarthContractActionV1, earthContractActionOutcomeV1, earthRealtimeDebriefV1 } from './systems/earthRealtimeV1';
`, resolveDir: root + 'app/game', loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent',
});
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, structuredClone, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const r = loaded.exports;

function fixture(id) {
  const save = r.defaultSave('2026-12-13T12:00:00.000Z');
  const built = r.createEarthContractActionV1(id);
  assert.ok(built);
  assert.deepEqual([...built.errors], []);
  const { mission, level } = built;
  const evidence = mission.earthEvidenceV1;
  assert.ok(evidence, id);
  const state = r.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, built.encounterRun, save.exploration, undefined, undefined, undefined, level);
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const results = [];
  function frame(action) {
    input.pressed = new Set(action ? [action] : []);
    r.stepGame(state, mission, save.loadout, save.inventory, save.appearance, 'hunter', input, 1 / 30, result => results.push(result));
    assert.equal(state.boss.active, false, id + ' must never wake the host boss');
    assert.notEqual(state.phase, 'trophy');
  }
  function until(condition, message) {
    for (let i = 0; i < 300 && !condition(); i++) frame();
    assert.ok(condition(), id + ' ' + message + ' at ' + state.elapsed.toFixed(2) + ' s, phase ' + state.phase);
  }
  function place({ x, y }, airborne = false) {
    const feet = y + 36;
    assert.ok(feet === state.world.floorY || state.world.platforms.some(p => p.y === feet && p.x <= x && x <= p.x + p.width),
      id + ' needs solid footing at ' + x + ', ' + feet);
    const top = feet - state.player.height - (airborne ? 20 : 0);
    Object.assign(state.player, { x: x - state.player.width / 2, y: top, previousY: top,
      velocityX: 0, velocityY: 0, grounded: !airborne, climbing: false, climbZoneId: null });
  }
  return { state, mission, evidence, results, frame, until, place };
}

for (const [id, scanCount, opensAt] of [['T-CT-09C', 2, 4.5], ['T-CT-15B', 1, 3]]) {
  test(id + ' refuses premature collection and airborne or out-of-order scans', () => {
    const { state, evidence, frame, until, place } = fixture(id);
    place(evidence.scans[0], true);
    frame('scan');
    assert.equal(state.scanNodes.some(node => node.scanned), false);
    if (scanCount > 1) {
      until(() => state.player.scanCooldown <= 0, 'scanner ready');
      place(evidence.scans[1]);
      frame('scan');
      assert.equal(state.scanNodes.some(node => node.scanned), false);
    }
    until(() => state.elapsed >= opensAt + 0.1, 'window open');
    place(evidence.interaction);
    frame('interact');
    assert.equal(state.recoveryNodes.some(node => node.recovered), false);
    assert.equal(state.completedObjectives.size, 0);
    assert.equal(state.phase, 'tracking');
  });

  test(id + ' requires the correct time window, recovery and actual shuttle departure', () => {
    const { state, mission, evidence, results, frame, until, place } = fixture(id);
    const objectives = Object.fromEntries(mission.objectives.map(o => [o.kind, o.id]));
    assert.deepEqual(Object.keys(objectives).sort(), ['extract', 'recover', 'scan']);
    assert.equal(evidence.scans.length, scanCount);
    assert.equal(mission.enemyWaves.length, 0);
    assert.equal(r.earthContractActionOutcomeV1({ outcome: 'success', completedObjectiveIds: [] }, id).stage, 'withdrawn');
    assert.equal(r.earthContractActionOutcomeV1({ outcome: 'success', completedObjectiveIds: [objectives.scan, objectives.recover] }, id).stage, 'withdrawn');
    assert.equal(state.scanNodes.length, scanCount);
    assert.equal(state.recoveryNodes.length, 1);
    for (const [i, point] of evidence.scans.entries()) {
      until(() => state.player.scanCooldown <= 0, 'scanner ready');
      place(point);
      frame('scan');
      assert.equal(state.scanNodes.filter(node => node.scanned).length, i + 1);
      assert.equal(state.completedObjectives.has(objectives.scan), i + 1 === scanCount);
    }
    // Stand at the terminal just before its own opening, then cross the edge
    // on the same clock. A shared window for the two missions fails this test.
    until(() => state.elapsed >= opensAt - 0.18, 'closed interval');
    place(evidence.interaction);
    frame('interact');
    assert.ok(state.elapsed < opensAt);
    assert.equal(state.recoveryNodes[0].recovered, false);
    assert.equal(state.completedObjectives.has(objectives.recover), false);
    assert.notEqual(state.phase, 'extraction');
    until(() => state.elapsed >= opensAt + 0.1, 'window open');
    place(evidence.interaction);
    frame('interact');
    assert.equal(state.recoveryNodes[0].recovered, true);
    assert.equal(state.completedObjectives.has(objectives.recover), true);
    assert.equal(state.phase, 'extraction');
    const beacon = state.world.extraction;
    place({ x: beacon.x, y: beacon.y - 36 });
    until(() => state.dropShip?.phase === 'hover', 'waiting for the shuttle');
    assert.equal(state.completedObjectives.has(objectives.extract), false);
    assert.equal(results.length, 0);
    frame('interact');
    assert.equal(state.dropShip.phase, 'boarding');
    assert.equal(results.length, 0);
    until(() => results.length > 0, 'shuttle departure');
    assert.equal(results.length, 1);
    const [result] = results;
    assert.equal(result.outcome, 'success');
    assert.deepEqual([...result.completedObjectiveIds].sort(), Object.values(objectives).sort());
    assert.ok(result.trophyClaim == null);
    const receipt = r.earthContractActionOutcomeV1(result, id);
    assert.equal(receipt.stage, 'archived');
    assert.match(r.earthRealtimeDebriefV1(receipt).body, id === 'T-CT-09C' ? /terminal d’ARGOS reste intact/ : /Hanne Lund a gardé ses notes/);
  });
}
