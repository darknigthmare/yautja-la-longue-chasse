import assert from 'node:assert/strict';
import test from 'node:test';
import {build, transform} from 'esbuild';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';

const bundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesHunterPresentationV269";export * from "./app/game/isles/islesRemoteHunterV269";export * from "./app/game/huntFacePerformance";export {weaponModelChargeRatio} from "./app/game/systems/weaponModelGameplay";export {selectedProducedArsenal} from "./app/game/producedArsenal";export {hunterMuzzleFlashSampleV258} from "./app/game/hunterMuzzleFlashV258";',
  resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const session = 'native-optics-clock-v272';
const profile = M.buildIslesHunterAppearanceV269({appearance: {presetId: 'custom', bodyMorphId: 'classic', headStyleId: 'reference', skinId: 'ochre-mottle', biomaskId: 'jungle',
  dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic', armorTintId: 'bronze', trophyAdornmentId: 'skull-spine', laserColorId: 'crimson'},
  loadout: {armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['audio-decoy', 'motion-sensor']}, gauntletVariantId: 'jungle-hunter'});
assert.ok(profile);
const frame = {pose: 'idle', phase: 0, speed: 0, verticalVelocity: 0, maskWorn: true, weaponSlot: 0, aiming: false, aimAngle: 0,
  bladeExtension: 0, cloakProfile: 'classic-1987', cloakAmount: 1};
const pose = (seq, t, extra = {}) => ({v: 1, session, revision: 1, seq, t, frame: {...frame, ...extra}});
function nativeMask(owner, f, active = true) {
  M.bindHunterMask(owner, {maskId: 'jungle', worn: f.maskWorn ?? true, now: f.seconds, opticsNow: f.maskFlashNow});
  if (f.maskFlashAt !== undefined) M.adoptHunterMaskFlash(owner, {token: f.maskFlashAt, at: f.maskFlashAt, now: f.seconds});
  if (f.paused || !active) M.clearHunterMask(owner);
  return M.sampleHunterMask(owner, {now: f.seconds, automatic: false});
}
function setup() {
  const store = M.createIslesPresentationStoreV269(), remote = M.createIslesRemoteHuntersV269(), owner = {};
  store.sync([{id: 'actor', presentationSession: session}]);
  assert.ok(store.appearance('actor', {v: 1, session, revision: 1, profile}, 0));
  assert.ok(store.presentation('actor', pose(1, 20), 10000));
  const draw = (nowMs, seconds, extra = {}) => {
    const entity = remote.entity({id: 'actor', presentation: store.view('actor', nowMs), nowMs, seconds, yaw: 0,
      state: {x: 0, y: 0, z: 0, facing: 0, cloaked: true, health: 100}, ...extra});
    return {frame: entity.hunterFrame, intensity: nativeMask(owner, entity.hunterFrame, entity.alive), entity};
  };
  return {store, remote, owner, draw};
}

test('a cue-free pose cannot spend the following source-paced flash slot in a received batch', () => {
  const s = setup();
  assert.deepEqual(s.store.receivePresentation('actor', pose(2, 20.4), 10500), {accepted: true, publishable: true});
  assert.deepEqual(s.store.receivePresentation('actor', pose(3, 20.49, {maskFlash: {seq: 1}}), 10501), {accepted: true, publishable: false});
  const view = s.store.view('actor', 10501), rendered = s.draw(10501, 5.5);
  assert.equal(view.ageMs, 11); assert.equal(view.maskFlashAt, 10.49);
  assert.equal(rendered.frame.maskFlashAt, 10.49); assert.equal(rendered.frame.maskFlashNow, 10.501);
  assert.ok(rendered.intensity > 0);
  s.store.presentation('actor', pose(4, 20.59, {maskFlash: {seq: 1}}), 10601);
  assert.equal(s.store.view('actor', 10601).maskFlashAt, 10.49, 'repeated seq never re-anchors the pulse');
});

test('a new facial fallback cue can follow a cue-free pose, while optics and face share the actual cue budget', () => {
  const s = setup(); s.store.presentation('actor', pose(2, 20.4), 10500);
  assert.equal(s.store.presentation('actor', pose(3, 20.49, {faceCue: {seq: 1, cue: 'growl'}}), 10501), false);
  assert.equal(s.store.view('actor', 10501).faceCue.cue, 'growl');
  s.store.presentation('actor', pose(4, 20.5, {maskFlash: {seq: 1}}), 10502);
  assert.equal(s.store.view('actor', 10502).maskFlashAt, null, 'the face cue already spent this 25ms arrival slot');
  s.store.presentation('actor', pose(5, 20.6, {maskFlash: {seq: 1}}), 10600);
  assert.equal(s.store.view('actor', 10600).maskFlashAt, null, 'the refused flash remains consumed');
  s.store.presentation('actor', pose(6, 20.7, {maskFlash: {seq: 2}}), 10701);
  assert.ok(s.draw(10701, 5.7).intensity > 0);
});

test('new-cue flood remains bounded to 25ms and duplicate or cue-free poses do not move that budget', () => {
  const s = setup(), anchors = new Set();
  for (let i = 0; i < 50; i++) {
    const now = 10500 + i / 10;
    s.store.presentation('actor', pose(i + 2, 20.5 + i / 10000, {maskFlash: {seq: i + 1}}), now);
    anchors.add(s.store.view('actor', now).maskFlashAt);
  }
  assert.deepEqual([...anchors], [10.5]);
  s.store.presentation('actor', pose(52, 20.524, {maskFlash: {seq: 50}}), 10524);
  s.store.presentation('actor', pose(53, 20.525, {maskFlash: {seq: 51}}), 10525);
  const nextAnchor = s.store.view('actor', 10525).maskFlashAt;
  assert.ok(Math.abs(nextAnchor - 10.525) < 1e-10, 'a repeated seq at 24ms cannot postpone the next actual slot');
  s.store.presentation('actor', pose(54, 20.6, {maskFlash: {seq: 50}}), 10600);
  assert.equal(s.store.view('actor', 10600).maskFlashAt, nextAnchor, 'a rejected historical seq cannot acquire a fresh timestamp');
});

test('baseline and stale event IDs stay consumed without spending the next genuine live cue slot', () => {
  for (const baseline of [true, false]) {
    const s = setup();
    const now = baseline ? 10500 : 13000;
    s.store.presentation('actor', {...pose(2, 20.5, {maskFlash: {seq: 5}}), ...(baseline ? {baseline: true} : {})}, now);
    assert.equal(s.store.view('actor', now).maskFlashAt, null);
    s.store.presentation('actor', pose(3, now / 1000 + 10, {maskFlash: {seq: 5}}), now + .5);
    assert.equal(s.store.view('actor', now + .5).maskFlashAt, null);
    s.store.presentation('actor', pose(4, now / 1000 + 10 + .001, {maskFlash: {seq: 6}}), now + 1);
    assert.ok(s.draw(now + 2, 5.5).intensity > 0);
  }
});

test('a newer fresh flash survives slow simulation and removal/re-equip without being ordered by its old simulation anchor', () => {
  const s = setup();
  s.store.presentation('actor', pose(2, 20.1, {maskFlash: {seq: 1}}), 10100);
  const first = s.draw(10100, 5); assert.equal(first.frame.maskFlashAt, 10.1);
  s.store.presentation('actor', pose(3, 20.12, {maskWorn: false}), 10120);
  assert.equal(s.draw(10120, 5.02).intensity, 0);
  s.store.presentation('actor', pose(4, 20.28, {maskFlash: {seq: 2}}), 10600);
  const second = s.draw(10600, 5.27);
  assert.equal(second.frame.seconds, 5.27, 'body retains its capped simulation time');
  assert.equal(second.frame.maskFlashAt, 10.28); assert.equal(second.frame.maskFlashNow, 10.6);
  assert.ok(second.intensity > 0); assert.equal(M.getHuntFacePerformance(s.owner).maskFlashAt, 10.28);
});

test('a 700ms source-aged flash is dark even when simulation advanced only 250ms and the current pose is fresh', () => {
  const s = setup(); s.store.presentation('actor', pose(2, 20.1, {maskFlash: {seq: 1}}), 10100);
  s.draw(10100, 5); assert.ok(s.draw(10110, 5.01).intensity > 0);
  s.store.presentation('actor', pose(3, 20.8), 10800);
  assert.equal(s.store.view('actor', 10800).fresh, true);
  const expired = s.draw(10800, 5.25);
  assert.equal(expired.frame.maskFlashAt, -100); assert.equal(expired.intensity, 0);
  assert.equal(M.getHuntFacePerformance(s.owner).maskFlashAt, undefined);
});

test('stale presentation cancels native optics and return of fresh pose cannot revive the consumed source flash', () => {
  const s = setup(); s.store.presentation('actor', pose(2, 20.1, {maskFlash: {seq: 1}}), 10100);
  assert.ok(s.draw(10110, 5).intensity > 0);
  assert.equal(s.store.view('actor', 10851).fresh, false);
  const stale = s.draw(10851, 5.25); assert.equal(stale.frame.maskFlashAt, -100); assert.equal(stale.intensity, 0);
  s.store.presentation('actor', pose(3, 20.86, {maskFlash: {seq: 1}}), 10860);
  assert.equal(s.store.view('actor', 10860).fresh, true); assert.equal(s.draw(10860, 5.26).intensity, 0);
  // Even an artificial observer clock rewind cannot revive the old adapter token.
  assert.equal(s.draw(10200, 5.27).intensity, 0);
});

test('a negative sentinel clears a still-young native pulse without reopening its event watermark', () => {
  const owner = {}, f = {seconds: 5, maskFlashAt: 10.1, maskFlashNow: 10.2};
  assert.ok(nativeMask(owner, f) > 0);
  assert.equal(nativeMask(owner, {...f, seconds: 5.01, maskFlashAt: -100, maskFlashNow: 10.21}), 0);
  assert.equal(nativeMask(owner, {...f, seconds: 5.02, maskFlashNow: 10.22}), 0);
  assert.ok(nativeMask(owner, {...f, seconds: 5.03, maskFlashAt: 10.25, maskFlashNow: 10.26}) > 0);
});

test('the actual layered-body render guard preserves the factory optical clock across its second mask binding', async () => {
  // Execute the actual production wrapper with real mask runtime methods. Only
  // body painting/signature plumbing is stubbed; browser QA draws the full body.
  const source = await readFile(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
  const ast = ts.createSourceFile('HuntCanvas.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'drawHunterLayered');
  assert.ok(declaration);
  const {code} = await transform(declaration.getText(ast), {loader: 'ts', target: 'es2022'});
  let observed = null;
  const scope = {
    bindHunterMask: M.bindHunterMask, clearHunterMask: M.clearHunterMask, getHuntFacePerformance: M.getHuntFacePerformance,
    externalHunterFrames: {has: () => true}, hunterDeathVisionAtV269: new WeakMap(), huntCasterAssetBanksV1: new WeakMap(),
    weaponModelChargeRatio: M.weaponModelChargeRatio, selectedProducedArsenal: M.selectedProducedArsenal,
    hunterMuzzleFlashSampleV258: M.hunterMuzzleFlashSampleV258,
    withHunterVisionSignalsV269: (_context, _signature, paint) => paint(),
    drawHunterLayeredParts: (_context, state) => { observed = M.sampleHunterMask(state, {now: state.elapsed, automatic: false}); },
  };
  const drawLayered = new Function(...Object.keys(scope), code + '\nreturn drawHunterLayered;')(...Object.values(scope));
  const state = {elapsed: 5, paused: false, phase: 'tracking', player: {maskOn: true, activeWeaponSlot: 0, weaponChargeSeconds: 0}, mud: {thermalVisibility: 1}};
  const draw = () => drawLayered({}, state, {weaponIds: ['wristblades']}, {biomaskId: 'jungle'}, {}, 1);
  M.bindHunterMask(state, {maskId: 'jungle', worn: true, now: 5, opticsNow: 10.2});
  M.adoptHunterMaskFlash(state, {token: 10.1, at: 10.1, now: 5});
  const expected = M.sampleHunterMask(state, {now: 5, automatic: false}); assert.ok(expected > 0);
  draw(); assert.equal(observed, expected); assert.equal(M.getHuntFacePerformance(state).maskOpticsNow, 10.2);
  state.elapsed = 5.25;
  M.bindHunterMask(state, {maskId: 'jungle', worn: true, now: state.elapsed, opticsNow: 10.8});
  draw(); assert.equal(observed, 0, 'body binding cannot restore a source-expired pulse');
  M.bindHunterMask(state, {maskId: 'jungle', worn: true, now: 12.1});
  M.adoptHunterMaskFlash(state, {token: 12, at: 12, now: 12.1}); state.elapsed = 12.1;
  draw(); assert.ok(observed > 0); assert.equal(M.getHuntFacePerformance(state).maskOpticsNow, undefined, 'factory resets explicitly to the local scene clock');
});

test('pause, death and mask removal consume both active and newly received flashes without replay on recovery', () => {
  for (const inactive of ['pause', 'death', 'mask']) {
    const s = setup();
    const extra = inactive === 'pause' ? {paused: true} : inactive === 'death' ? {state: {x: 0, y: 0, z: 0, facing: 0, cloaked: true, health: 0}} : {};
    s.store.presentation('actor', pose(2, 20.1, {maskFlash: {seq: 1}}), 10100);
    assert.ok(s.draw(10110, 5).intensity > 0);
    s.store.presentation('actor', pose(3, 20.12, {maskWorn: inactive !== 'mask'}), 10120);
    assert.equal(s.draw(10120, 5.02, extra).intensity, 0, inactive);
    s.store.presentation('actor', pose(4, 20.3, {maskWorn: inactive !== 'mask', maskFlash: {seq: 2}}), 10300);
    assert.equal(s.draw(10310, 5.2, extra).intensity, 0, inactive);
    s.store.presentation('actor', pose(5, 20.32, {maskFlash: {seq: 2}}), 10320);
    assert.equal(s.draw(10320, 5.21).intensity, 0, inactive + ' replays no event seen while inactive');
    s.store.presentation('actor', pose(6, 20.5, {maskFlash: {seq: 3}}), 10500);
    assert.ok(s.draw(10510, 5.4).intensity > 0, inactive + ' permits a new event');
  }
});

test('invalid optical times fail closed and consume the rejected event, while local frames use scene time by default', () => {
  for (const bad of [NaN, Infinity, -Infinity, -1]) {
    const owner = {};
    assert.equal(nativeMask(owner, {seconds: 5, maskFlashAt: 10.1, maskFlashNow: bad}), 0);
    assert.equal(nativeMask(owner, {seconds: 5.01, maskFlashAt: 10.1, maskFlashNow: 10.2}), 0, 'same rejected event cannot play after a valid clock appears');
    assert.ok(nativeMask(owner, {seconds: 5.02, maskFlashAt: 10.3, maskFlashNow: 10.31}) > 0);
  }
  const owner = {};
  assert.ok(nativeMask(owner, {seconds: 5, maskFlashAt: 10.1, maskFlashNow: 10.2}) > 0);
  assert.ok(nativeMask(owner, {seconds: 12.1, maskFlashAt: 12}) > 0);
  assert.equal(M.getHuntFacePerformance(owner).maskOpticsNow, undefined);
  assert.equal(M.sampleHunterMask(owner, {now: 12.56, automatic: false}), 0, 'local scene-time expiry remains 0.56s');
});
