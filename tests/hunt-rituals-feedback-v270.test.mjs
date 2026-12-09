import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const source = await readFile(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
const bundle = await build({
  stdin: { contents: `${source}
export { makeGameState, stepGame, snapshot, captureCheckpoint, restoreCheckpoint,
  serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, solvePlayerRigFrame,
  drawHunterLayeredParts, drawUserHunterInHunt, createEmptyHunterAssetBank, companionPlayerState };
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';
export { getHuntFacePerformance } from './huntFacePerformance';
export { solveHunterRig } from './hunterRig';
export { USER_HUNTER_VARIANTS, selectUserHunterVariant, userHunterVariantParts, retargetUserHunterRigFrame } from './userHunterVariants';
export { solveMedicompRigV270, sampleMedicompV270, medicompWoundAnchorV270, medicompKitAnchorV270 } from './systems/medicompPresentationV270';
export const decodeStoredCheckpoint = serialized => deserializeActiveHuntCheckpoint(JSON.parse(serialized));`,
    resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'tsx' },
  bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic',
  loader: { '.module.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom'], logLevel: 'silent',
});
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, {
  module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] },
});
const runtime = compiled.exports;
const near = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) <= epsilon, `${a} expected ${b}`);

function fixture() {
  const save = runtime.defaultSave('2026-12-08T00:00:00.000Z');
  const mission = runtime.MISSION_BY_ID['jungle-vey'];
  const state = runtime.makeGameState(mission, save.loadout, save.inventory, 'hunter', save.appearance,
    false, false, 0, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  state.enemies = []; state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  state.player.health = state.player.maxHealth * .35; state.player.medicomps = 1;
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true, gamepadDialogActions: [], pointerScreen: null };
  const sounds = [], noises = new Map();
  const f = { state, save, mission, input, sounds, noises,
    tick(frames = 1) {
      for (let frame = 0; frame < frames; frame++) {
        runtime.stepGame(f.state, mission, save.loadout, save.inventory, save.appearance, 'hunter', input, 1 / 60, () => {});
        sounds.push(...f.state.soundEvents.splice(0));
        for (const event of f.state.noiseEvents) noises.set(event.id, event);
      }
    },
    press(action) { input.pressed.add(action); f.tick(); },
    until(predicate, maxFrames = 150) { for (let i = 0; !predicate() && i < maxFrames; i++) f.tick(); assert.ok(predicate(), 'requested native state reached'); },
  };
  return f;
}
const painCount = f => f.sounds.filter(sound => sound === 'yautja-pain').length;

test('native treatment produces no early scream, one painful clamp, and one bounded hearing event at the head', () => {
  const f = fixture(), player = f.state.player, initialHealth = player.health;
  f.press('heal');
  f.until(() => player.medicompTreatment?.phase === 'application');
  assert.equal(painCount(f), 0); assert.equal(player.medicomps, 0);
  f.tick(15);
  assert.ok(player.medicompTreatment.remainingSeconds > .99);
  assert.equal(painCount(f), 0);
  f.tick();
  assert.ok(player.medicompTreatment.remainingSeconds <= .99);
  assert.equal(painCount(f), 1);
  const cries = [...f.noises.values()].filter(event => event.kind === 'vocalization');
  assert.equal(cries.length, 1);
  assert.equal(cries[0].sourceId, 'hunter'); assert.equal(cries[0].radius, 420); near(cries[0].loudness, .68);
  near(cries[0].x, player.x + player.width / 2); near(cries[0].y, player.y + player.height * .2);
  assert.equal(runtime.getHuntFacePerformance(f.state).faceCue.cue, 'pain');
  f.until(() => !player.medicompTreatment);
  assert.equal(painCount(f), 1); assert.equal(f.sounds.filter(sound => sound === 'medicomp').length, 1);
  near(player.health, initialHealth + player.maxHealth * .46); assert.equal(player.medicomps, 0);
});

test('pause before the clamp and resume after an interrupted clamp preserve dose and never duplicate the cry', () => {
  const f = fixture(), player = f.state.player;
  f.press('heal'); f.until(() => player.medicompTreatment?.phase === 'application'); f.tick(8);
  f.press('pause');
  const before = player.medicompTreatment.remainingSeconds;
  f.tick(90); assert.equal(player.medicompTreatment.remainingSeconds, before); assert.equal(painCount(f), 0);
  f.press('pause'); f.until(() => painCount(f) === 1);
  f.input.keyboardHeld.add('right'); f.tick(); f.input.keyboardHeld.delete('right');
  assert.equal(player.medicompTreatment.interrupted, true);
  const interrupted = player.medicompTreatment.remainingSeconds;
  f.tick(15); assert.equal(player.medicompTreatment.remainingSeconds, interrupted);
  f.press('heal'); f.until(() => !player.medicompTreatment);
  assert.equal(painCount(f), 1); assert.equal(player.medicomps, 0);
});

test('a checkpoint on either side of the clamp resumes the same operation, with only an unplayed cry remaining', () => {
  for (const beforeCry of [true, false]) {
    const original = fixture(); original.press('heal');
    original.until(() => original.state.player.medicompTreatment?.phase === 'application');
    original.tick(beforeCry ? 8 : 20);
    assert.equal(painCount(original), beforeCry ? 0 : 1);
    const stored = runtime.serializeActiveHuntCheckpoint(runtime.captureCheckpoint(original.state, 'resume'), 0);
    const decoded = runtime.decodeStoredCheckpoint(JSON.stringify(stored));
    assert.ok(decoded);
    const f = fixture(); f.state = runtime.restoreCheckpoint(f.state, decoded.checkpoint, 'resume');
    const player = f.state.player;
    assert.equal(player.medicompTreatment.interrupted, true); assert.equal(player.medicomps, 0);
    f.press('pause'); f.press('heal'); f.until(() => !player.medicompTreatment);
    assert.equal(painCount(f), beforeCry ? 1 : 0); assert.equal(player.medicomps, 0);
    assert.equal(f.sounds.filter(sound => sound === 'medicomp').length, 0);
  }
});

test('the native hunt solver uses the medical pose, releases it on interruption and obeys reduced motion', () => {
  const f = fixture(), p = f.state.player;
  p.grounded = true; p.velocityX = 0; p.velocityY = 0; f.state.elapsed = 0;
  p.medicompTreatment = { phase: 'application', remainingSeconds: .8, interrupted: false };
  const input = { pose: 'idle', phase: 0, facing: p.facing, scale: p.height / 384,
    worldX: p.x + p.width / 2 - 128, worldY: p.y + p.height - 366 };
  f.state.reducedMotionV270 = true;
  const actual = runtime.solvePlayerRigFrame(f.state);
  const expected = runtime.solveMedicompRigV270(input, runtime.sampleMedicompV270(p.medicompTreatment, { reducedMotion: true }));
  for (const bone of ['head', 'torso', 'handFront', 'footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) near(actual.bones[bone][key], expected.bones[bone][key]);
  f.state.reducedMotionV270 = false;
  assert.notEqual(runtime.solvePlayerRigFrame(f.state).bones.head.a, actual.bones.head.a);
  p.medicompTreatment.interrupted = true;
  const released = runtime.solvePlayerRigFrame(f.state), standing = runtime.solveHunterRig(input);
  for (const bone of ['head', 'torso', 'handFront']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) near(released.bones[bone][key], standing.bones[bone][key]);
});

test('every registered user anatomy preserves both feet and reaches its own thigh in the medical hunt solver', () => {
  const f = fixture(), p = f.state.player;
  p.grounded = true; p.velocityX = 0; p.velocityY = 0; f.state.elapsed = 0; f.state.reducedMotionV270 = true;
  p.medicompTreatment = { phase: 'application', remainingSeconds: .8, interrupted: false };
  const variants = runtime.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints);
  assert.ok(variants.length > 0);
  for (const variant of variants) for (const facing of [-1, 1]) {
    p.facing = facing;
    const appearance = runtime.selectUserHunterVariant(f.save.appearance, variant.id);
    const frame = runtime.solvePlayerRigFrame(f.state, p, undefined, undefined, appearance);
    const scale = p.height / 384;
    const input = { pose: 'idle', phase: 0, facing, scale,
      worldX: p.x + p.width / 2 - 128, worldY: p.y + p.height - 366 };
    const standing = runtime.retargetUserHunterRigFrame(appearance, runtime.solveHunterRig(input));
    for (const foot of ['footFront', 'footBack']) for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) near(frame.bones[foot][key], standing.bones[foot][key]);
    const wound = runtime.medicompWoundAnchorV270(frame);
    assert.ok(Math.hypot(wound.x - frame.anchors.handGrip.x, wound.y - frame.anchors.handGrip.y) <= 23 * scale + 1e-6,
      `${variant.id} / ${facing}: tool must touch selected anatomy`);
    assert.equal(runtime.retargetUserHunterRigFrame(appearance, frame), frame, 'rendering must not retarget twice');
  }
});

test('every loaded anatomy puts the visible clamp back in its kit before releasing its medical pose', () => {
  const f = fixture(), p = f.state.player;
  p.grounded = true; p.velocityX = 0; p.velocityY = 0; f.state.elapsed = 0; f.state.reducedMotionV270 = true;
  const variants = runtime.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints);
  assert.ok(variants.length >= 76);
  for (const variant of variants) for (const facing of [-1, 1]) for (const elapsed of [1.63, 1.66]) {
    p.facing = facing;
    p.medicompTreatment = { phase: 'application', remainingSeconds: 1.9 - elapsed, interrupted: false };
    const appearance = runtime.selectUserHunterVariant(f.save.appearance, variant.id);
    const sample = runtime.sampleMedicompV270(p.medicompTreatment, { reducedMotion: true });
    const frame = runtime.solvePlayerRigFrame(f.state, p, undefined, undefined, appearance);
    const kit = runtime.medicompKitAnchorV270(frame), scale = p.height / 384;
    assert.ok(sample.toolVisibility > 0); near(sample.drawer, 1); near(sample.settle, 1);
    assert.ok(Math.hypot(frame.anchors.handGrip.x - kit.x - 14 * scale * facing,
      frame.anchors.handGrip.y - kit.y + 2 * scale) < scale,
    `${variant.id}/${facing}: tool is returned into the actual kit, within one authored pixel`);
  }
});

function drawingRecorder() {
  const calls = [], stack = []; const state = { globalAlpha: 1, filter: 'none', fillStyle: '', strokeStyle: '' };
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({ save() { stack.push({ ...state }); }, restore() { assert.ok(stack.length); Object.assign(state, stack.pop()); } }, {
    get(target, key) {
      if (key in target) return target[key]; if (key in state) return state[key];
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
      if (key === 'measureText') return () => ({ width: 10 });
      return (...args) => { calls.push([key, ...args]); };
    },
    set(target, key, value) { calls.push([key, value]); state[key] = value; return true; },
  });
  return { ctx, calls, balanced: () => stack.length === 0 };
}

test('native and user rendering paths both draw articulated kit parts and respect reduced gore', () => {
  const f = fixture(), p = f.state.player;
  p.medicompTreatment = { phase: 'application', remainingSeconds: .8, interrupted: false };
  const user = runtime.selectUserHunterVariant(f.save.appearance, runtime.USER_HUNTER_VARIANTS[0].id);
  user.userVariant.slotColors = Object.fromEntries(runtime.userHunterVariantParts(user).map(part => [part.slot, null]));
  for (const appearance of [f.save.appearance, user]) for (const reducedGore of [false, true]) {
    f.state.reducedGore = reducedGore;
    const assets = runtime.createEmptyHunterAssetBank();
    if (appearance.userVariant) for (const part of runtime.userHunterVariantParts(appearance)) assets.hunterUserVariants[part.id] = { width: 256, height: 384, complete: true, naturalWidth: 256 };
    const recorder = drawingRecorder();
    runtime.drawHunterLayeredParts(recorder.ctx, f.state, { ...f.save.loadout, weaponIds: [], gearIds: [] }, appearance, assets, 1, true);
    assert.ok(recorder.balanced());
    assert.ok(recorder.calls.some(([op, x, y, w, h]) => op === 'roundRect' && x === -26 && y === -8 && w === 52 && h === 23), 'articulated kit drawn');
    assert.equal(recorder.calls.some(([op, value]) => op === 'shadowColor' && value === '#8aff26'), !reducedGore);
    if (appearance.userVariant) assert.ok(recorder.calls.some(([op]) => op === 'drawImage'), 'selected user anatomy actually rendered');
  }
});

test('a companion render facade cannot inherit the player’s active treatment', () => {
  const f = fixture(), p = f.state.player;
  p.medicompTreatment = { phase: 'application', remainingSeconds: .8, interrupted: false };
  const member = { id: 'observer-fixture', x: p.x + 80, y: p.y, width: 48, height: 110,
    facing: -1, attackFlash: 0, health: 70, maxHealth: 100, status: 'active' };
  const companion = runtime.companionPlayerState(p, member);
  assert.equal(companion.medicompTreatment, undefined);
  assert.equal(p.medicompTreatment.remainingSeconds, .8);
  assert.equal(companion.x, member.x);
});

test('cosmetic shield and held trophy are temporarily stowed while both hands perform treatment', () => {
  const f = fixture(), p = f.state.player;
  for (const [variantId, slot] of [['series03-bone-shield-spear', 'shield'], ['series03-gold-trophy-red-cape', 'held-trophy']]) {
    const appearance = runtime.selectUserHunterVariant(f.save.appearance, variantId);
    const parts = runtime.userHunterVariantParts(appearance), carried = parts.find(part => part.slot === slot);
    assert.ok(carried);
    appearance.userVariant.slotColors = Object.fromEntries(parts.map(part => [part.slot, null]));
    const originalSelection = JSON.stringify(appearance.userVariant);
    const assets = runtime.createEmptyHunterAssetBank();
    for (const part of parts) assets.hunterUserVariants[part.id] = { fixtureId: part.id, width: 256, height: 384, complete: true, naturalWidth: 256 };
    for (const interrupted of [false, true]) {
      p.medicompTreatment = { phase: 'application', remainingSeconds: .8, interrupted };
      const recorder = drawingRecorder();
      runtime.drawHunterLayeredParts(recorder.ctx, f.state, { ...f.save.loadout, weaponIds: [], gearIds: [] }, appearance, assets, 1, true);
      const rendered = recorder.calls.some(([op, img]) => op === 'drawImage' && img?.fixtureId === carried.id);
      assert.equal(rendered, interrupted, `${slot} restored only after medical action releases the hands`);
    }
    assert.equal(JSON.stringify(appearance.userVariant), originalSelection, 'presentation cannot change equipment selection');
  }
});

test('a claimed hunt trophy is stowed during treatment without losing the earned claim', () => {
  const f = fixture(), p = f.state.player;
  f.state.trophyCarried = true;
  f.state.trophyClaim = { definitionId: 'trophy-cryostalker', partId: 'skull-and-spine' };
  const claim = f.state.trophyClaim;
  const user = runtime.selectUserHunterVariant(f.save.appearance, runtime.USER_HUNTER_VARIANTS[0].id);
  user.userVariant.slotColors = Object.fromEntries(runtime.userHunterVariantParts(user).map(part => [part.slot, null]));
  for (const appearance of [f.save.appearance, user]) {
    const assets = runtime.createEmptyHunterAssetBank();
    assets.campaignTrophies['trophy-cryostalker'] = { fixtureId: 'earned-cryostalker', width: 1792, height: 1024,
      complete: true, naturalWidth: 1792, naturalHeight: 1024 };
    if (appearance.userVariant) for (const part of runtime.userHunterVariantParts(appearance)) {
      assets.hunterUserVariants[part.id] = { width: 256, height: 384, complete: true, naturalWidth: 256 };
    }
    for (const interrupted of [false, true]) {
      p.medicompTreatment = { phase: 'application', remainingSeconds: .8, interrupted };
      const recorder = drawingRecorder();
      runtime.drawHunterLayeredParts(recorder.ctx, f.state, { ...f.save.loadout, weaponIds: [], gearIds: [] }, appearance, assets, 1, true);
      assert.equal(recorder.calls.some(([op, img]) => op === 'drawImage' && img?.fixtureId === 'earned-cryostalker'), interrupted);
      assert.equal(f.state.trophyClaim, claim);
      assert.equal(f.state.trophyCarried, true);
    }
  }
});
