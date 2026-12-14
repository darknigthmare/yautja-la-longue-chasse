import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuitePadV1"; export {defaultIslesBindingsV1, rebindIslesPadV1} from "./app/game/isles/islesBibleSuiteSettingsV1";'
  + ' export {DEFAULT_HUNT_ACCESSIBILITY_V112, rebindHuntGamepadV112} from "./app/game/systems/huntAccessibilityV112";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const P = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

/** A standard pad with `held` buttons down. */
const pad = (...held) => ({axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, (_, i) => held.includes(i) ? {pressed: true, value: 1} : {pressed: false, value: 0})});
const DT = 1 / 60;
const run = (frames, access, bindings = P.defaultIslesBindingsV1()) => {
  let state = P.createIslesSuitePadV1(), last = null;
  for (const p of frames) { last = P.stepIslesSuitePadV1(state, p, bindings, access, DT); state = last.state; }
  return last;
};

test('unedited suite pad: the player\'s own button assignment (hunt accessibility) still drives the actions', () => {
  // The player moved « jump » to Y (3); the old path swaps it with cloak.
  const access = P.rebindHuntGamepadV112(P.DEFAULT_HUNT_ACCESSIBILITY_V112, 'jump', 3);
  assert.equal(P.islesSuitePadCustomV1(P.defaultIslesBindingsV1()), false);
  assert.ok(run([pad(3)], access).codes.has('Space'), 'Y jumps, as the player set it');
  assert.ok(run([pad(0)], access).codes.has('KeyC'), 'A cloaks (swapped)');
});

test('unedited suite pad: LB + a button gives the layer action and hides both from the old path; a short LB tap still scans', () => {
  const access = P.DEFAULT_HUNT_ACCESSIBILITY_V112;
  const chord = run([pad(4), pad(4, 0)], access).codes;
  assert.ok(chord.has('ShiftLeft'), 'LB + A runs');
  assert.equal(chord.has('Space'), false, 'A does not jump while LB holds the layer');
  assert.equal(chord.has('KeyN'), false, 'LB held is not Scan');
  const tap = run([pad(4), pad(4), pad()], access).codes;
  assert.ok(tap.has('KeyN'), 'a short tap of LB fires Scan once');
  const long = run([...Array.from({length: 30}, () => pad(4)), pad()], access).codes;
  assert.equal(long.has('KeyN'), false, 'a long hold is not a tap');
  const radial = run([pad(4, 8)], access);
  assert.ok(radial.radial && radial.radial.entries.length > 0, 'LB + Select opens the radial menu');
});

test('edited suite pad: the suite bindings drive the pad', () => {
  const edited = P.rebindIslesPadV1(P.defaultIslesBindingsV1(), 'jump', 3).bindings;
  assert.equal(P.islesSuitePadCustomV1(edited), true);
  assert.ok(run([pad(3)], P.DEFAULT_HUNT_ACCESSIBILITY_V112, edited).codes.has('Space'));
});
