import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const directory = fileURLToPath(new URL('../app/game/', import.meta.url));
const compiled = await build({ stdin: { resolveDir: directory, loader: 'ts', contents:
  readFileSync(directory + 'homeworldTraversalAvatarV246.ts', 'utf8') + `
    export { images as qaImages };
    export * from './hunterOfficialEquipmentV258';
    export * from './hunterOfficialEquipmentArsenalV258';
    export * from './hunterKneeGuardsV259';
    export * from './hunterRig';
    export * from './userHunterVariants';
    export * from './producedArsenal';
    export * from './playerProstheticsVisualV1';
    export { defaultSave } from './save';
  ` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const sourceSizes = new Map(), missing = new Set();
class ImageMarker {
  complete = false;
  set src(src) {
    this.url = src;
    const size = sourceSizes.get(src) ?? { width: 256, height: 384 };
    this.naturalWidth = this.width = size.width; this.naturalHeight = this.height = size.height;
    this.complete = true;
    if (missing.has(src)) this.onerror?.(); else this.onload?.();
  }
  get src() { return this.url; }
}
const loaded = { exports: {} };
runInNewContext(compiled.outputFiles[0].text, { require: createRequire(import.meta.url),
  module: loaded, exports: loaded.exports, Image: ImageMarker });
const m = loaded.exports;
const boar = m.HUNTER_OFFICIAL_EQUIPMENT_V258.find(spec => spec.kind === 'chest');
const city = m.HUNTER_OFFICIAL_EQUIPMENT_V258.find(spec => spec.requiresGauntletId === 'city-hunter');
const copy = value => JSON.parse(JSON.stringify(value));

function recorder() {
  let state = { alpha: .43, matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } };
  const stack = [], draws = [];
  return { draws, context: new Proxy({
    get globalAlpha() { return state.alpha; }, set globalAlpha(value) { state.alpha = value; },
    save() { stack.push(structuredClone(state)); }, restore() { state = stack.pop(); },
    transform(a, b, c, d, e, f) { state.matrix = copy(m.multiplyAffine(state.matrix, { a, b, c, d, e, f })); },
    drawImage(image) { draws.push({ src: image.src, matrix: { ...state.matrix }, alpha: state.alpha }); },
  }, { get: (target, key) => key in target ? target[key] : () => {} }) };
}

function fixture(modular) {
  let appearance = m.defaultSave('2026-12-10T09:00:00Z').appearance;
  if (modular) appearance = m.selectUserHunterVariant(appearance, 'observations-spiked-tail');
  appearance = { ...appearance, biomaskId: null, trophyAdornmentId: 'none' };
  return { appearance, armorId: 'hunter', weaponIds: [], gearIds: [], gauntletVariantId: 'city-hunter' };
}
function paint(visual, frame, mounted = false) {
  m.qaImages.clear();
  const recorded = recorder();
  m.drawTraversalAvatarV246(recorded.context, visual, frame, mounted);
  return recorded.draws;
}
const has = (draws, src) => draws.some(draw => draw.src === src);

test('traversal retains the original chest and wrist until each selected assembly is decoded', () => {
  for (const modular of [false, true]) for (const facing of [-1, 1]) {
    missing.clear(); sourceSizes.clear();
    const visual = fixture(modular), frame = m.solveHunterRig({ pose: 'idle', facing });
    const originals = m.traversalAvatarLayersV246(visual, frame);
    const chest = originals.find(layer => modular ? layer.userPartSlot === 'chest' : layer.nativeEquipmentSlot === 'chest');
    const cuff = originals.find(layer => modular ? layer.userPartSlot === 'gauntlet-front' : layer.nativeEquipmentSlot === 'gauntlet-base');
    assert.ok(chest && cuff);
    visual.appearance = m.selectHunterOfficialEquipmentV258(m.selectHunterOfficialEquipmentV258(visual.appearance, boar.referenceId), city.referenceId);
    for (const source of m.hunterOfficialEquipmentAssetsV258(visual.appearance)) sourceSizes.set(source.src, source);
    const before = JSON.stringify(visual);
    const ready = paint(visual, frame);
    assert.equal(has(ready, chest.src), false); assert.equal(has(ready, cuff.src), false);
    assert.ok(has(ready, boar.source.src)); assert.ok(has(ready, city.closedFace.source.src));
    missing.add(city.closedFace.source.src);
    const partial = paint(visual, frame);
    assert.ok(has(partial, cuff.src), 'the whole previous wrist is restored');
    assert.equal(has(partial, city.source.src), false, 'no partial cuff or floating lid');
    assert.ok(has(partial, boar.source.src), 'independent ready chest remains selected');
    missing.add(boar.source.src);
    assert.ok(has(paint(visual, frame), chest.src));
    assert.equal(JSON.stringify(visual), before);
  }
});

test('traversal never applies City artwork through a different equipped wrist computer', () => {
  missing.clear(); sourceSizes.clear();
  const visual = fixture(false), frame = m.solveHunterRig({ pose: 'idle' });
  visual.appearance = m.selectHunterOfficialEquipmentV258(visual.appearance, city.referenceId);
  for (const source of m.hunterOfficialEquipmentAssetsV258(visual.appearance)) sourceSizes.set(source.src, source);
  visual.gauntletVariantId = 'jungle-hunter';
  const draws = paint(visual, frame);
  assert.equal(has(draws, city.source.src), false);
  assert.ok(draws.some(draw => draw.src.includes('/jungle-hunter/base.svg')));
});

test('the traversal replacement hand draws nine parts and restores anatomy on any missing part', () => {
  for (const modular of [false, true]) for (const mounted of [false, true]) for (const facing of [-1, 1]) {
    missing.clear(); sourceSizes.clear();
    const visual = fixture(modular), frame = m.solveHunterRig({ pose: 'run', phase: .3, facing });
    visual.weaponIds = ['wristblades'];
    visual.appearance.producedArsenalSelections = { wristblades: 'lasershot-cyber-claw' };
    const claw = m.producedArsenalVisualFor(visual.appearance, 'wristblades');
    const sources = m.hunterLasershotAssetsV258(claw);
    for (const source of sources) sourceSizes.set(source.src, source);
    const originals = m.traversalAvatarLayersV246(visual, frame, mounted).filter(layer =>
      layer.id === 'body-hand-back' || ['hand-back', 'glove-back', 'gauntlet-back'].includes(layer.userPartSlot));
    assert.ok(originals.length);
    const ready = paint(visual, frame, mounted);
    assert.equal(ready.filter(draw => sources.slice(1).some(source => source.src === draw.src)).length, 9);
    for (const original of originals) assert.equal(has(ready, original.src), false, original.id);
    assert.ok(ready.filter(draw => sources.slice(1).some(source => source.src === draw.src)).every(draw => draw.alpha === .43));
    missing.add(sources[3].src);
    const fallback = paint(visual, frame, mounted);
    assert.equal(fallback.some(draw => sources.some(source => source.src === draw.src)), false);
    for (const original of originals) assert.ok(has(fallback, original.src), original.id);
  }
});

const clinicalArm = (side, fitted) => ({ version: 1, ownerCreatedAt: '2026-12-10T09:00:00Z', revision: 1,
  arms: fitted ? [{ slot: side, modelId: 'clan-arm', damaged: false }] : [], missingArms: fitted ? [] : [side] });

test('official wrist artwork follows its living owner bone and never fills an absent arm', () => {
  for (const modular of [false, true]) for (const facing of [-1, 1]) {
    missing.clear(); sourceSizes.clear();
    const visual = fixture(modular), frame = m.solveHunterRig({ pose: 'run', phase: .3, facing });
    visual.appearance = m.selectHunterOfficialEquipmentV258(m.selectHunterOfficialEquipmentV258(visual.appearance, boar.referenceId), city.referenceId);
    for (const source of m.hunterOfficialEquipmentAssetsV258(visual.appearance)) sourceSizes.set(source.src, source);
    visual.prostheticsVisualV1 = clinicalArm('left-arm', false);
    const absentBones = m.PLAYER_PROSTHETIC_ARM_BONES_V1['left-arm'];
    assert.ok(!m.traversalAvatarLayersV246(visual, frame).some(layer => absentBones.includes(layer.bone)));
    const absent = paint(visual, frame);
    assert.equal(has(absent, city.source.src), false);
    assert.equal(has(absent, city.closedFace.source.src), false);
    assert.equal(m.qaImages.has(city.source.src), false, 'an absent owner cannot request a floating cuff');
    assert.ok(has(absent, boar.source.src), 'the unrelated selected chest remains present');
    visual.prostheticsVisualV1 = clinicalArm('left-arm', true);
    const fitted = paint(visual, frame);
    assert.ok(has(fitted, city.source.src) && has(fitted, city.closedFace.source.src));
    for (const { part } of m.playerProstheticArmPartsV1(visual.prostheticsVisualV1)) assert.ok(has(fitted, part.src));
  }
});

test('Lasershot replaces only the fitted back hand and a failed source restores that clinical hand', () => {
  for (const modular of [false, true]) for (const mounted of [false, true]) for (const facing of [-1, 1]) {
    missing.clear(); sourceSizes.clear();
    const visual = fixture(modular), frame = m.solveHunterRig({ pose: 'run', phase: .3, facing });
    visual.weaponIds = ['wristblades'];
    visual.appearance.producedArsenalSelections = { wristblades: 'lasershot-cyber-claw' };
    visual.prostheticsVisualV1 = clinicalArm('right-arm', true);
    const sources = m.hunterLasershotAssetsV258(m.producedArsenalVisualFor(visual.appearance, 'wristblades'));
    for (const source of sources) sourceSizes.set(source.src, source);
    const clinical = m.playerProstheticArmPartsV1(visual.prostheticsVisualV1);
    const hand = clinical.find(part => part.part.bone === 'handBack').part;
    const originalHand = m.traversalAvatarLayersV246({ ...visual, prostheticsVisualV1: null }, frame, mounted)
      .filter(layer => layer.id === 'body-hand-back' || layer.userPartSlot === 'hand-back');
    const before = JSON.stringify(visual), ready = paint(visual, frame, mounted);
    assert.equal(ready.filter(draw => sources.slice(1).some(source => source.src === draw.src)).length, 9);
    assert.equal(has(ready, hand.src), false, 'one hand: the ready weapon replaces the prosthetic hand segment');
    for (const item of clinical.filter(item => item.part.bone !== 'handBack')) assert.ok(has(ready, item.part.src));
    missing.add(sources[3].src);
    const failed = paint(visual, frame, mounted);
    assert.equal(failed.some(draw => sources.some(source => source.src === draw.src)), false);
    assert.ok(has(failed, hand.src), 'the owned clinical hand remains the fallback');
    for (const item of originalHand) assert.equal(has(failed, item.src), false, 'no invented organic hand');
    visual.prostheticsVisualV1 = clinicalArm('right-arm', false);
    missing.clear();
    const absent = paint(visual, frame, mounted);
    assert.equal(absent.some(draw => sources.some(source => source.src === draw.src)), false, 'a weapon cannot fill a lost arm');
    assert.equal(m.qaImages.has(sources[0].src), false);
    assert.equal(has(absent, hand.src), false);
    visual.prostheticsVisualV1 = clinicalArm('right-arm', true);
    assert.equal(JSON.stringify(visual), before);
  }
});

test('traversal replaces each knee independently in native, modular and mounted views', () => {
  for (const modular of [false, true]) for (const mounted of [false, true]) for (const facing of [-1, 1]) {
    missing.clear(); sourceSizes.clear();
    const visual = fixture(modular), frame = m.solveHunterRig({ pose: 'run', phase: .3, facing });
    const originals = m.traversalAvatarLayersV246(visual, frame, mounted);
    const originalFront = originals.find(layer => modular ? layer.userPartSlot === 'knee-front' : layer.nativeEquipmentSlot === 'knee');
    const originalBack = originals.find(layer => layer.userPartSlot === 'knee-back');
    assert.ok(originalFront);
    visual.appearance = m.selectJungleKneePairV259(visual.appearance);
    const front = m.hunterKneeGuardV259(visual.appearance.kneeGuardsV259.front).source;
    const back = m.hunterKneeGuardV259(visual.appearance.kneeGuardsV259.back).source;
    for (const source of m.hunterKneeGuardAssetsV259(visual.appearance)) sourceSizes.set(source.src, source);
    const before = JSON.stringify(visual);
    const ready = paint(visual, frame, mounted);
    assert.equal(has(ready, originalFront.src), false);
    if (originalBack) assert.equal(has(ready, originalBack.src), false);
    for (const source of [front, back]) {
      const draws = ready.filter(draw => draw.src === source.src);
      assert.equal(draws.length, 1); assert.equal(draws[0].alpha, .43);
    }
    missing.add(front.src);
    const partial = paint(visual, frame, mounted);
    assert.ok(has(partial, originalFront.src));
    assert.equal(has(partial, front.src), false);
    assert.ok(has(partial, back.src));
    if (originalBack) assert.equal(has(partial, originalBack.src), false);
    assert.equal(JSON.stringify(visual), before);
  }
});

test('traversal keeps knee layers attached to the mounted near/far leg passes', () => {
  missing.clear(); sourceSizes.clear();
  const visual = fixture(false), frame = m.solveHunterRig({ pose: 'idle' });
  visual.appearance = m.selectJungleKneePairV259(visual.appearance);
  const front = m.hunterKneeGuardV259(visual.appearance.kneeGuardsV259.front).source;
  const back = m.hunterKneeGuardV259(visual.appearance.kneeGuardsV259.back).source;
  for (const source of m.hunterKneeGuardAssetsV259(visual.appearance)) sourceSizes.set(source.src, source);
  for (const pass of ['near', 'far', 'grip']) {
    m.qaImages.clear(); const draw = recorder();
    m.drawTraversalAvatarV246(draw.context, visual, frame, true, pass);
    // The existing mounted contact map puts native Front on the far flank.
    assert.equal(has(draw.draws, front.src), pass === 'far');
    assert.equal(has(draw.draws, back.src), pass === 'near');
  }
});
