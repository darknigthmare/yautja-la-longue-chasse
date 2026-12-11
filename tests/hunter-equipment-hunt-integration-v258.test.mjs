import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

// Execute production integration, including the native/modular layer filters
// and the articulated weapon painter. Image markers stand in for decoded PNGs;
// the source receipts and artistic inspection belong to separate checks.
const source = readFileSync(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
const bundle = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'tsx', contents: source + `
    export { makeGameState, createEmptyHunterAssetBank, solvePlayerRigFrame,
      readyHuntOfficialEquipmentV258, huntLasershotHandReadyV258,
      drawProducedHunterArsenal, drawUserHunterInHunt, drawHunterLayeredParts, producedArsenalRuntimeVisuals };
    export { defaultSave } from './save';
    export { MISSION_BY_ID } from './data';
    export * from './hunterOfficialEquipmentV258';
    export * from './hunterOfficialEquipmentArsenalV258';
    export * from './feralMedicompV258';
    export * from './hunterKneeGuardsV259';
    export * from './producedArsenal';
    export * from './hunterRig';
    export * from './modularWeapons';
    export * from './playerProstheticsVisualV1';
    export { selectUserHunterVariant, userHunterVariantParts, retargetUserHunterRigFrame } from './userHunterVariants';
  ` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false,
  jsx: 'automatic', loader: { '.module.css': 'empty' }, logLevel: 'silent',
});
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports,
  require: createRequire(import.meta.url), performance, URL,
  document: {
    baseURI: 'http://localhost/',
    // These image markers preserve identity and geometry, without pixels. The
    // native no-context fallback keeps the actual layer and readiness rules.
    createElement(tag) {
      assert.equal(tag, 'canvas');
      return { width: 0, height: 0, getContext(kind) { assert.equal(kind, '2d'); return null; } };
    },
  }, HTMLImageElement: class {} });
const r = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const boar = r.HUNTER_OFFICIAL_EQUIPMENT_V258.find(spec => spec.id === 'boar-chest-v258');
const city = r.HUNTER_OFFICIAL_EQUIPMENT_V258.find(spec => spec.id === 'city-wrist-computer-v258');
const marker = (id, width = 256, height = 384, src = id) =>
  ({ id, src, width, height, naturalWidth: width, naturalHeight: height, complete: true });

function recorder() {
  let state = { globalAlpha: .61, globalCompositeOperation: 'source-over', filter: 'none',
    fillStyle: '#123456', strokeStyle: '#234567', shadowColor: '#000000', shadowBlur: 0,
    shadowOffsetX: 0, shadowOffsetY: 0, lineWidth: 1,
    matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } };
  const stack = [], images = [];
  const transform = (a, b, c, d, e, f) => {
    state.matrix = plain(r.multiplyAffine(state.matrix, { a, b, c, d, e, f }));
  };
  const context = new Proxy({
    canvas: { width: 12000, height: 12000 },
    save() { stack.push(structuredClone(state)); },
    restore() { assert.ok(stack.length, 'balanced Canvas state'); state = stack.pop(); },
    getTransform() { return { ...state.matrix }; }, transform,
    translate: (x, y) => transform(1, 0, 0, 1, x, y),
    scale: (x, y) => transform(x, 0, 0, y, 0, 0),
    rotate: angle => transform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0),
    drawImage(image, ...args) { images.push({ id: image.id, src: image.src, args,
      alpha: state.globalAlpha, matrix: { ...state.matrix } }); },
    measureText: () => ({ width: 100 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  }, {
    get(object, key) { return key in object ? object[key] : key in state ? state[key] : () => {}; },
    set(_object, key, value) { state[key] = value; return true; },
  });
  return { context, images, state: () => structuredClone(state), depth: () => stack.length };
}

function fixture(modular = false, weaponIds = []) {
  const save = r.defaultSave('2026-12-10T09:00:00.000Z');
  let appearance = { ...save.appearance, biomaskId: null, trophyAdornmentId: 'none' };
  if (modular) appearance = r.selectUserHunterVariant(appearance, 'observations-spiked-tail');
  if (appearance.userVariant) appearance.userVariant.slotColors = Object.fromEntries(
    r.userHunterVariantParts(appearance).map(part => [part.slot, null]));
  const loadout = { ...save.loadout, weaponIds, gearIds: [], armorId: 'scout' };
  const state = r.makeGameState(r.MISSION_BY_ID['jungle-vey'], loadout, save.inventory,
    'hunter', appearance, false, false, 0, save.exploration);
  state.phase = 'tracking'; state.elapsed = 10; state.player.maskOn = false;
  state.player.grounded = true; state.player.bladeExtension = 0;
  const assets = r.createEmptyHunterAssetBank();
  for (const id of Object.keys(assets.hunterBodyParts)) assets.hunterBodyParts[id] = marker(`native/body/${id}`);
  assets.hunterArmor.chest = marker('native/chest');
  assets.hunterGauntlet.base = marker('native/gauntlet-base');
  assets.hunterGauntlet.lid = marker('native/gauntlet-lid');
  assets.hunterWristblades.housing = marker('native/wristblade-housing');
  assets.hunterWristblades.blades = marker('native/wristblade-blades');
  for (const part of r.userHunterVariantParts(appearance)) assets.hunterUserVariants[part.id] = marker(part.id, 256, 384, part.src);
  return { appearance, loadout, state, assets, modular };
}

function select(f, spec) {
  f.appearance = r.selectHunterOfficialEquipmentV258(f.appearance, spec.referenceId);
  for (const source of r.hunterOfficialEquipmentAssetsV258(f.appearance))
    f.assets.hunterProducedArsenal[source.id] = marker(source.id, source.width, source.height, source.src);
}

function paint(f) {
  const draw = recorder(), before = draw.state();
  if (f.modular) {
    const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
    assert.equal(r.drawUserHunterInHunt(draw.context, f.state, f.loadout, f.appearance, f.assets, frame, .37, true), true,
      'the actual modular painter completes without native fallback');
  } else r.drawHunterLayeredParts(draw.context, f.state, f.loadout, f.appearance, f.assets, .37, true);
  assert.equal(draw.depth(), 0);
  assert.deepEqual(draw.state(), before, 'actor drawing restores its inherited Canvas state');
  return draw.images;
}

const has = (draws, id) => draws.some(draw => draw.id === id);
function bodySlot(f, slot) {
  return f.modular ? r.userHunterVariantParts(f.appearance).find(part => part.slot === slot)?.id
    : slot === 'chest' ? 'native/chest' : slot === 'gauntlet-front' ? 'native/gauntlet-base'
    : `native/body/${slot}`;
}

function selectLasershot(f) {
  f.appearance = { ...f.appearance, producedArsenalSelections: { ...f.appearance.producedArsenalSelections,
    wristblades: 'lasershot-cyber-claw' } };
  const visual = r.producedArsenalVisualFor(f.appearance, 'wristblades');
  for (const source of r.hunterLasershotAssetsV258(visual)) {
    const key = source.src === visual.src ? visual.id : source.src;
    f.assets.hunterProducedArsenal[key] = marker(key, source.width, source.height, source.src);
  }
  return visual;
}

test('native and modular Hunt replace the chest only after the actual source is ready, and restore it on failure', () => {
  for (const modular of [false, true]) {
    const f = fixture(modular); select(f, boar);
    const original = bodySlot(f, 'chest'), image = f.assets.hunterProducedArsenal[boar.source.id];
    assert.ok(original, 'fixture contains a real original chest slot');
    const before = JSON.stringify({ appearance: f.appearance, state: f.state, loadout: f.loadout });
    const ready = paint(f);
    assert.equal(has(ready, original), false);
    assert.equal(ready.filter(draw => draw.id === boar.source.id).length, 1);
    for (const invalid of [undefined, { ...image, complete: false }, { ...image, naturalWidth: image.width - 1 }]) {
      f.assets.hunterProducedArsenal[boar.source.id] = invalid;
      const draws = paint(f);
      assert.equal(has(draws, original), true, `${modular ? 'modular' : 'native'}: existing chest survives an unready replacement`);
      assert.equal(has(draws, boar.source.id), false);
    }
    assert.equal(JSON.stringify({ appearance: f.appearance, state: f.state, loadout: f.loadout }), before,
      'render readiness cannot mutate anatomy, equipment ownership or the live game');
  }
});

test('City artwork requires the equipped City gauntlet and a complete current cuff/lid assembly', () => {
  for (const modular of [false, true]) {
    const f = fixture(modular); select(f, city);
    const original = bodySlot(f, 'gauntlet-front');
    const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
    assert.ok(original, 'fixture contains an original gauntlet');
    for (const equipped of [undefined, 'jungle-hunter']) {
      f.assets.hunterGauntletVariantId = equipped;
      assert.equal(r.readyHuntOfficialEquipmentV258(f.appearance, frame, f.state, f.loadout, f.assets, modular).length, 0);
      const draws = paint(f);
      assert.ok(has(draws, original)); assert.equal(has(draws, city.source.id), false);
    }
    f.assets.hunterGauntletVariantId = 'city-hunter';
    for (const opening of [0, 1]) {
      f.state.player.gauntletOpen = opening;
      const ready = r.readyHuntOfficialEquipmentV258(f.appearance, frame, f.state, f.loadout, f.assets, modular);
      assert.equal(ready.length, 2);
      const draws = paint(f);
      assert.equal(has(draws, original), false);
      assert.ok(has(draws, city.source.id));
      const lid = ready.find(layer => layer.role === 'lid');
      assert.ok(has(draws, lid.visual.id));
      const image = f.assets.hunterProducedArsenal[lid.visual.id];
      f.assets.hunterProducedArsenal[lid.visual.id] = { ...image, complete: false };
      assert.equal(r.readyHuntOfficialEquipmentV258(f.appearance, frame, f.state, f.loadout, f.assets, modular).length, 0);
      const failed = paint(f);
      assert.ok(has(failed, original));
      assert.equal(has(failed, city.source.id), false, 'no floating cuff if the visible lid fails');
      f.assets.hunterProducedArsenal[lid.visual.id] = image;
    }
    for (const weaponId of ['wrist-gauntlet', 'wrist-shield']) {
      const loadout = { ...f.loadout, weaponIds: [weaponId] };
      assert.equal(r.readyHuntOfficialEquipmentV258(f.appearance, frame, f.state, loadout, f.assets, modular).length, 0,
        'a real occupied wrist blocks the decorative computer');
    }
  }
});

test('official cuffs and Lasershot respect absent anatomy and compose with a reconstructed hand', () => {
  for (const modular of [false, true]) {
    const f = fixture(modular, ['wristblades']); select(f, city);
    const visual = { version: 1, ownerCreatedAt: '2026-12-10T09:00:00.000Z', revision: 1,
      arms: [], missingArms: ['left-arm'] };
    f.assets.hunterProstheticsVisualV1 = visual;
    const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
    assert.equal(r.readyHuntOfficialEquipmentV258(f.appearance, frame, f.state, f.loadout, f.assets, modular).length, 0);
    assert.equal(has(paint(f), city.source.id), false, 'a wrist computer cannot float on a missing arm');

    const laser = selectLasershot(f), kit = r.modularWeaponKit(laser.id);
    f.assets.hunterProstheticsVisualV1 = { ...visual, missingArms: ['right-arm'] };
    assert.equal(r.huntLasershotHandReadyV258(f.appearance, f.loadout, f.assets), false);
    assert.equal(paint(f).some(draw => kit.parts.some(part => draw.src === part.src)), false,
      'an absent rear arm cannot acquire a decorative weapon hand');

    f.assets.hunterProstheticsVisualV1 = { ...visual, missingArms: [],
      arms: [{ slot: 'right-arm', modelId: 'clan-arm', damaged: false }] };
    for (const layer of r.playerProstheticArmPartsV1(f.assets.hunterProstheticsVisualV1))
      f.assets.hunterProstheticsV1[layer.part.src] = marker(`clinical/${layer.slot}`, 256, 384, layer.part.src);
    const fitted = paint(f);
    assert.equal(has(fitted, 'clinical/hand-back'), false, 'the decoded Lasershot hand replaces the clinical hand once');
    assert.ok(has(fitted, 'clinical/upper-arm-back') && has(fitted, 'clinical/forearm-back'),
      'the reconstructed arm remains fitted behind its weapon hand');
    assert.ok(fitted.some(draw => kit.parts.some(part => draw.src === part.src)));
    delete f.assets.hunterProducedArsenal[laser.id];
    const failed = paint(f);
    assert.ok(has(failed, 'clinical/hand-back'), 'a missing weapon source restores the real clinical hand');
    assert.equal(has(failed, bodySlot(f, 'hand-back')), false, 'no biological hand is invented after reconstruction');
    assert.deepEqual(f.loadout.weaponIds, ['wristblades'], 'presentation preserves gameplay equipment');
  }
});

test('Lasershot readiness requires the carried model, master and all nine correctly decoded pieces', () => {
  const f = fixture(false, ['wristblades']), visual = selectLasershot(f);
  assert.equal(r.huntLasershotHandReadyV258(f.appearance, f.loadout, f.assets), true);
  assert.equal(r.huntLasershotHandReadyV258(f.appearance, { ...f.loadout, weaponIds: [] }, f.assets), false);
  const frame = r.solvePlayerRigFrame(f.state, f.state.player, undefined, undefined, f.appearance);
  for (const source of r.hunterLasershotAssetsV258(visual)) {
    const key = source.src === visual.src ? visual.id : source.src, image = f.assets.hunterProducedArsenal[key];
    for (const invalid of [undefined, { ...image, complete: false }, { ...image, naturalHeight: image.height - 1 }]) {
      f.assets.hunterProducedArsenal[key] = invalid;
      assert.equal(r.huntLasershotHandReadyV258(f.appearance, f.loadout, f.assets), false, key);
      const draw = recorder();
      assert.equal(r.drawProducedHunterArsenal(draw.context, f.assets, visual, frame, 'armBackLower'), false);
      assert.equal(draw.images.length, 0, 'an incomplete replacement cannot draw an incomplete hand');
    }
    f.assets.hunterProducedArsenal[key] = image;
  }
});

test('actual native and modular layers replace the Lasershot hand, glove and housing together and recover together', () => {
  for (const modular of [false, true]) {
    const f = fixture(modular, ['wristblades']), visual = selectLasershot(f);
    const kit = r.modularWeaponKit(visual.id);
    const originalIds = [bodySlot(f, 'hand-back'), ...(modular ? [bodySlot(f, 'glove-back'), bodySlot(f, 'gauntlet-back')]
      : ['native/wristblade-housing'])];
    assert.ok(originalIds.every(Boolean));
    const ready = paint(f);
    for (const id of originalIds) assert.equal(has(ready, id), false, `${id} must be replaced only once`);
    assert.equal(ready.filter(draw => kit.parts.some(part => draw.src === part.src)).length, 9);
    for (const missing of [visual.id, kit.parts[3].src]) {
      const image = f.assets.hunterProducedArsenal[missing];
      delete f.assets.hunterProducedArsenal[missing];
      const failed = paint(f);
      for (const id of originalIds) assert.ok(has(failed, id), `${id} must return while ${missing} is unavailable`);
      assert.equal(failed.filter(draw => kit.parts.some(part => draw.src === part.src)).length, 0);
      f.assets.hunterProducedArsenal[missing] = image;
    }
  }
});

test('the real nine-part Lasershot draw follows the solved wrist for both anatomies and headings without blade fading', () => {
  for (const modular of [false, true]) for (const facing of [-1, 1]) for (const pose of ['idle', 'run', 'climb']) {
    const f = fixture(modular, ['wristblades']), visual = selectLasershot(f);
    const sourceFrame = r.solveHunterRig({ pose, facing, phase: .37, scale: .8 });
    const frame = modular ? r.retargetUserHunterRigFrame(f.appearance, sourceFrame) : sourceFrame;
    const beforeRig = JSON.stringify(frame), draw = recorder(), beforeCanvas = draw.state();
    assert.equal(r.drawProducedHunterArsenal(draw.context, f.assets, visual, frame, 'armBackLower',
      { alpha: 0, modularPose: { deployment: 0 } }), true);
    assert.equal(draw.images.length, 9);
    const palm = r.modularWeaponKit(visual.id).parts.find(part => part.id === 'palm');
    const base = draw.images.find(image => image.src === palm.src);
    const coupling = r.transformPoint(base.matrix,
      { x: visual.pivot.x - palm.sourceRect.x, y: visual.pivot.y - palm.sourceRect.y });
    assert.ok(Math.hypot(coupling.x - frame.bones.handBack.e, coupling.y - frame.bones.handBack.f) < 1e-8,
      `${modular ? 'modular' : 'native'}/${pose}/${facing}: coupling stays on actual solved wrist`);
    for (const image of draw.images) assert.equal(image.alpha, .61, 'a replacement hand cannot disappear when blades retract');
    assert.equal(JSON.stringify(frame), beforeRig);
    assert.deepEqual(draw.state(), beforeCanvas);
    assert.equal(draw.depth(), 0);
  }
});

test('a replaced native hand is not an image dependency of the ready Lasershot anatomy', () => {
  const f = fixture(false, ['wristblades']), visual = selectLasershot(f), kit = r.modularWeaponKit(visual.id);
  // Keep the genuine complete-body fallback available to detect accidentally
  // abandoning the articulated anatomy for an invisible original hand.
  f.assets.hunterBodyFull = marker('native/full-body-fallback');
  delete f.assets.hunterBodyParts['hand-back'];
  assert.equal(r.huntLasershotHandReadyV258(f.appearance, f.loadout, f.assets), true);
  const draws = paint(f);
  assert.equal(draws.filter(draw => kit.parts.some(part => draw.src === part.src)).length, 9);
  assert.equal(has(draws, 'native/body/hand-back'), false);
  assert.equal(has(draws, 'native/full-body-fallback'), false);
  assert.ok(has(draws, 'native/body/torso'), 'remaining native anatomy still uses its actual articulated pieces');
});

test('medical contact redraws the replacement claw above the kit without reviving the original hand or glove', () => {
  for (const modular of [false, true]) for (const facing of [-1, 1]) {
    const f = fixture(modular, ['wristblades']), visual = selectLasershot(f), kit = r.modularWeaponKit(visual.id);
    f.appearance = r.selectFeralMedicompV258(f.appearance, r.FERAL_MEDICOMP_V258.referenceId);
    const medical = r.feralMedicompSourceV258();
    f.assets.hunterProducedArsenal[medical.id] = marker(medical.id, medical.width, medical.height, medical.src);
    f.state.player.facing = facing;
    f.state.player.medicompTreatment = { phase: 'application', remainingSeconds: .82, interrupted: false };
    f.state.player.health = f.state.player.maxHealth * .35; f.state.player.medicomps = 0;
    const before = JSON.stringify({ appearance: f.appearance, state: f.state, loadout: f.loadout });
    const draws = paint(f), medicalIndex = draws.findIndex(draw => draw.id === medical.id);
    assert.ok(medicalIndex >= 0, 'the real Feral treatment tool is drawn');
    for (const part of kit.parts) {
      const indices = draws.flatMap((draw, index) => draw.src === part.src ? [index] : []);
      assert.equal(indices.length, 2, 'one original layer and one foreground hand pass');
      assert.ok(indices[0] < medicalIndex && indices[1] > medicalIndex, 'replacement fingers cover the medical kit/tool pass');
      assert.deepEqual(draws[indices[1]].matrix, draws[indices[0]].matrix, 'foreground repaint retains the solved coupling');
      assert.equal(draws[indices[1]].alpha, .37, 'foreground hand preserves actor transparency');
    }
    for (const id of [bodySlot(f, 'hand-back'), ...(modular ? [bodySlot(f, 'glove-back'), bodySlot(f, 'gauntlet-back')]
      : ['native/wristblade-housing'])]) assert.equal(has(draws, id), false, 'no original hand/glove/housing returns over the replacement');
    assert.equal(JSON.stringify({ appearance: f.appearance, state: f.state, loadout: f.loadout }), before,
      'medical presentation does not change paid treatment progress or equipment selection');
  }
});

function selectKnees(f) {
  f.appearance = r.selectJungleKneePairV259(f.appearance);
  const sources = r.hunterKneeGuardAssetsV259(f.appearance);
  for (const source of sources)
    f.assets.hunterProducedArsenal[source.id] = marker(source.id, source.width, source.height, source.src);
  return sources;
}

test('Hunt preloads only the selected knee sources and deduplicates a source used on both sides', () => {
  const f = fixture(false);
  const sources = selectKnees(f);
  const queue = r.producedArsenalRuntimeVisuals(f.appearance, f.loadout);
  for (const source of sources) assert.equal(queue.filter(item => item.id === source.id).length, 1);
  f.appearance = r.selectHunterKneeGuardV259(f.appearance, 'front', f.appearance.kneeGuardsV259.back);
  assert.equal(r.producedArsenalRuntimeVisuals(f.appearance, f.loadout).filter(item => item.id === sources[0].id).length, 1);
  f.appearance = r.clearHunterKneeGuardV259(f.appearance);
  assert.equal(r.producedArsenalRuntimeVisuals(f.appearance, f.loadout).some(item => sources.some(source => source.id === item.id)), false);
});

test('Hunt replaces each knee independently only after its exact source decodes, keeping inherited alpha', () => {
  for (const modular of [false, true]) for (const facing of [-1, 1]) {
    const f = fixture(modular); f.loadout.armorId = 'hunter'; f.state.player.facing = facing;
    f.assets.hunterArmor.knee = marker('native/knee');
    const oldFront = modular ? bodySlot(f, 'knee-front') : 'native/knee';
    const oldBack = modular ? bodySlot(f, 'knee-back') : null;
    assert.ok(oldFront);
    selectKnees(f);
    const front = r.hunterKneeGuardV259(f.appearance.kneeGuardsV259.front).source;
    const back = r.hunterKneeGuardV259(f.appearance.kneeGuardsV259.back).source;
    const before = JSON.stringify({ appearance: f.appearance, state: f.state, loadout: f.loadout });
    const ready = paint(f);
    assert.equal(has(ready, oldFront), false);
    if (oldBack) assert.equal(has(ready, oldBack), false);
    for (const source of [front, back]) {
      assert.equal(ready.filter(draw => draw.id === source.id).length, 1);
      assert.equal(ready.find(draw => draw.id === source.id).alpha, .37, 'the actor opacity also applies to the selected knee');
    }
    const image = f.assets.hunterProducedArsenal[front.id];
    for (const failure of [undefined, { ...image, complete: false }, { ...image, naturalWidth: image.width - 1 }]) {
      f.assets.hunterProducedArsenal[front.id] = failure;
      const partial = paint(f);
      assert.equal(has(partial, oldFront), true);
      assert.equal(has(partial, front.id), false);
      assert.equal(has(partial, back.id), true);
      if (oldBack) assert.equal(has(partial, oldBack), false);
    }
    assert.equal(JSON.stringify({ appearance: f.appearance, state: f.state, loadout: f.loadout }), before);
  }
});

test('native knees stay in their leg passes before arms, hands and wrist equipment', () => {
  const f = fixture(false); f.loadout.armorId = 'hunter';
  selectKnees(f);
  const front = r.hunterKneeGuardV259(f.appearance.kneeGuardsV259.front).source;
  const back = r.hunterKneeGuardV259(f.appearance.kneeGuardsV259.back).source;
  const draws = paint(f), index = id => draws.findIndex(draw => draw.id === id);
  assert.ok(index(back.id) > index('native/body/thigh-back'));
  assert.ok(index(back.id) < index('native/body/upper-arm-back'));
  assert.ok(index(back.id) < index('native/body/torso'));
  assert.ok(index(front.id) > index('native/body/shin-front'));
  assert.ok(index(front.id) < index('native/body/foot-front'));
  assert.ok(index(front.id) < index('native/body/upper-arm-front'));
  assert.ok(index(front.id) < index('native/gauntlet-base'));
});
