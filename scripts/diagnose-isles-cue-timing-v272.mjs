#!/usr/bin/env node
/** Read-only production-module diagnosis. This intentionally records current
 * V271 failures; it is not a regression suite asserting the desired behavior.
 * No browser, application mutation, transport substitution or threshold edit.
 */
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterPresentationV269";export * from "./app/game/isles/islesRemoteHunterV269";export * from "./app/game/biomaskOpticsV270";',
  resolveDir: root, loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const session = 'cue-timing-diagnostic-v272';
const profile = M.buildIslesHunterAppearanceV269({appearance: {presetId: 'custom', bodyMorphId: 'classic', headStyleId: 'reference', skinId: 'ochre-mottle', biomaskId: 'jungle',
  dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic', armorTintId: 'bronze', trophyAdornmentId: 'skull-spine', laserColorId: 'crimson'},
  loadout: {armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['audio-decoy', 'motion-sensor']}, gauntletVariantId: 'jungle-hunter'});
assert.ok(profile);
const frame = {pose: 'idle', phase: 0, speed: 0, verticalVelocity: 0, maskWorn: true, weaponSlot: 0, aiming: false, aimAngle: 0,
  bladeExtension: 0, cloakProfile: 'classic-1987', cloakAmount: 1};
const pose = (seq, t, extra = {}) => ({v: 1, session, revision: 1, seq, t, frame: {...frame, ...extra}});

function setup() {
  const store = M.createIslesPresentationStoreV269(), remote = M.createIslesRemoteHuntersV269(), optics = M.createYautjaMaskOpticsV270();
  store.sync([{id: 'actor', presentationSession: session}]);
  assert.ok(store.appearance('actor', {v: 1, session, revision: 1, profile}, 0));
  assert.ok(store.presentation('actor', pose(1, 20), 10000));
  function draw(nowMs, seconds) {
    const view = store.view('actor', nowMs);
    const entity = remote.entity({id: 'actor', presentation: view, nowMs, seconds, yaw: 0,
      state: {x: 0, y: 0, z: 0, facing: 0, cloaked: true, health: 100}});
    const f = entity.hunterFrame;
    // Same control order as the native renderer: bind, adopt, optional lifecycle
    // clear, then sample. This executes the actual optics module, not Canvas/GL.
    optics.bind({maskId: view.profile.appearance.biomaskId, worn: f.maskWorn, now: f.seconds});
    const adopted = optics.adopt({token: f.maskFlashAt, at: f.maskFlashAt, now: f.seconds});
    if (f.paused || entity.alive === false) optics.clear();
    const intensity = optics.sample({now: f.seconds, automatic: false});
    return {nowMs, seconds, sourceMappedAt: view.maskFlashAt, sourceAgeMs: view.maskFlashAt === null ? null : nowMs - view.maskFlashAt * 1000,
      poseAgeMs: view.ageMs, fresh: view.fresh, worn: f.maskWorn, adapterAt: f.maskFlashAt, adopted, opticalEventAt: optics.firedAt, intensity};
  }
  return {store, draw};
}

const cases = [];
{
  const burst = setup();
  const noCue = burst.store.receivePresentation('actor', pose(2, 20.4), 10500);
  const newCue = burst.store.receivePresentation('actor', pose(3, 20.49, {maskFlash: {seq: 1}}), 10501);
  const missed = burst.draw(10501, 5.5);
  burst.store.presentation('actor', pose(4, 20.59, {maskFlash: {seq: 1}}), 10601);
  const duplicate = burst.draw(10601, 5.6);
  burst.store.presentation('actor', pose(5, 20.8, {maskFlash: {seq: 2}}), 10801);
  const laterNew = burst.draw(10801, 5.8);
  const control = setup(); control.store.presentation('actor', pose(2, 20.4), 10500);
  control.store.presentation('actor', pose(3, 20.49, {maskFlash: {seq: 1}}), 10526);
  const spaced = control.draw(10526, 5.5);
  assert.deepEqual(noCue, {accepted: true, publishable: true});
  assert.deepEqual(newCue, {accepted: true, publishable: false});
  assert.equal(missed.sourceMappedAt, null); assert.equal(missed.intensity, 0);
  assert.equal(duplicate.intensity, 0); assert.ok(laterNew.intensity > 0); assert.ok(spaced.intensity > 0);
  cases.push({id: 'pose-without-cue-spends-cue-window', result: 'REPRODUCED',
    sourcePacketSpacingMs: 90, receiptSpacingMs: 1, actualNewCueAgeMs: 11, noCue, newCue, missed, duplicate, laterNew, spaced,
    finding: 'A single new flash after a cue-free pose is consumed at 11ms source age. Source spacing is above 75ms; the 25ms arrival budget alone suppresses it permanently.'});
}
{
  function wornCycle(capped) {
    const s = setup();
    s.store.presentation('actor', pose(2, 20.1, {maskFlash: {seq: 1}}), 10100);
    const first = s.draw(10100, 5);
    s.store.presentation('actor', pose(3, 20.12, {maskWorn: false}), 10120);
    const removed = s.draw(10120, 5.02);
    s.store.presentation('actor', pose(4, 20.28, {maskFlash: {seq: 2}}), 10600);
    const second = s.draw(10600, capped ? 5.27 : 5.5);
    return {first, removed, second};
  }
  const capped = wornCycle(true), normal = wornCycle(false);
  assert.equal(capped.removed.intensity, 0);
  assert.ok(capped.second.sourceAgeMs < 560 && capped.second.fresh);
  assert.ok(capped.second.sourceMappedAt > capped.first.sourceMappedAt);
  assert.ok(capped.second.adapterAt < capped.first.adapterAt);
  assert.equal(capped.second.adopted, false); assert.equal(capped.second.intensity, 0);
  assert.equal(normal.second.adopted, true); assert.ok(normal.second.intensity > 0);
  cases.push({id: 'new-source-event-gets-older-simulation-anchor', result: 'REPRODUCED', capped, normal,
    finding: 'After removal/re-equip and a capped observer step, a newer source flash aged 320ms maps behind the old simulation anchor and is rejected by the optics watermark.'});
}
{
  const s = setup();
  s.store.presentation('actor', pose(2, 20.1, {maskFlash: {seq: 1}}), 10100);
  const start = s.draw(10100, 5);
  s.store.presentation('actor', pose(3, 20.8), 10800);
  const stalled = s.draw(10800, 5.25);
  assert.equal(stalled.sourceAgeMs, 700); assert.equal(stalled.fresh, true);
  assert.ok(stalled.intensity > 0, 'V271 samples the original anchor against capped simulation seconds');
  cases.push({id: 'source-expired-flash-survives-slow-simulation', result: 'REPRODUCED', start, stalled,
    finding: 'At 700ms source age, a fresh cue-free pose retains the 2s store anchor and the native optics still lights because simulation advanced only 250ms.'});
}
{
  const s = setup();
  s.store.presentation('actor', pose(2, 20.1, {maskFlash: {seq: 1}}), 10100);
  const start = s.draw(10100, 5), stale = s.draw(10851, 5.25);
  assert.equal(stale.fresh, false); assert.equal(stale.adapterAt, -100);
  assert.ok(stale.intensity > 0, 'negative adoption consumes a token without clearing the previous optical event');
  cases.push({id: 'stale-pose-sentinel-does-not-clear-native-optics', result: 'REPRODUCED', start, stale,
    finding: 'A pose older than 750ms gives the native renderer maskFlashAt=-100, but invalid adoption leaves the previously adopted pulse alive on the slower simulation clock.'});
}

const sourceSha256 = {};
for (const file of ['app/game/isles/islesHunterPresentationV269.ts', 'app/game/isles/islesRemoteHunterV269.ts', 'app/game/biomaskOpticsV270.ts',
  'app/game/biomaskStealthEffectsV267.ts', 'app/game/IslesModeV1.tsx', 'app/game/HuntCanvas.tsx', 'scripts/diagnose-isles-cue-timing-v272.mjs']) {
  sourceSha256[file] = createHash('sha256').update(await readFile(resolve(root, file))).digest('hex');
}
console.log(JSON.stringify({schema: 1, createdAt: new Date().toISOString(), diagnosticOnly: true,
  scope: 'Deterministic production presentation store, remote adapter and native optics control methods. Synthetic monotonic source/receipt times and simulation deltas; no browser, pixels or full scene.',
  limitations: ['These reproductions do not establish which path caused the V271 two-scene timeout.',
    'The 25ms suppression is the existing V271 tested policy; changing it requires a deliberate bounded cue policy.',
    'Native renderer bind/adopt/sample order is mirrored here; Canvas and shader execution are not claimed.'],
  cases, sourceSha256}, null, 2));
