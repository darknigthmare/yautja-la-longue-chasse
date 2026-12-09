import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { resolveDir: new URL('../', import.meta.url).pathname, loader: 'ts', contents: `
    export * from './app/game/biomaskFitProfilesV1';
    export * from './app/game/hunterVisuals';
    export * from './app/game/hunterRig';
    export * from './app/game/hunterLaserOptics';
    export * from './app/game/hunterLookAppearance';
    export { MASK_OPTIONS } from './app/game/hunterLookOptions';
    export { appearanceForPreset } from './app/game/hunterLore';
    export { defaultSave, normalizeHunterAppearanceV146, writeSaveWithStatus,
      loadSaveWithStatus, exportSave, parseSaveImport } from './app/game/save';
    export { saveOutfitV146, emptyCustomizationV146, encodeOutfitShareCodeV146,
      decodeOutfitShareCodeV146 } from './app/game/systems/hunterCustomizationV146';
  ` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
});
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = () => ({ ...m.defaultSave('2026-12-09T22:00:00.000Z').appearance, biomaskId: 'jungle', bodyMorphId: 'classic' });
const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const key = (mask = 'jungle', morph = 'classic', style = 'reference') => m.nativeBiomaskFitKeyV1(mask, morph, style);
const adjusted = (appearance, patch = { offsetX: 7 }) => ({ ...appearance, presetId: 'custom', biomaskFitsV1:
  m.setBiomaskFitV1(appearance.biomaskFitsV1, m.hunterMaskFitV1(appearance).key, patch) });
const near = (a, b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-8, `${JSON.stringify(a)} != ${JSON.stringify(b)}`);

test('every selectable native mask has twelve independent keys without changing inherited art registration', () => {
  const keys = new Set(), appearance = base();
  const masks = m.MASK_OPTIONS.filter(option => option.id);
  for (const { id } of masks) for (const bodyMorphId of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    for (const headStyleId of ['reference', 'legacy-clan']) {
      const fit = m.hunterMaskFitV1({ ...appearance, biomaskId: id, bodyMorphId, headStyleId });
      assert.equal(fit.status, 'inherited');
      assert.deepEqual(fit.matrix, identity);
      assert.deepEqual(fit.placement, m.hunterMaskRigPlacement(id, bodyMorphId, headStyleId));
      assert.ok(!keys.has(fit.key), fit.key);
      keys.add(fit.key);
    }
  }
  assert.equal(keys.size, masks.length * 12);
  assert.notEqual(key('jungle', 'young'), key('jungle', 'huntress'));
});

test('one mask/head adjustment never changes another body, head style, mask or edition', () => {
  const appearance = adjusted({ ...base(), bodyMorphId: 'super' });
  const active = m.hunterMaskFitV1(appearance);
  assert.equal(active.settings.offsetX, 7);
  for (const change of [{ bodyMorphId: 'classic' }, { headStyleId: 'legacy-clan' }, { biomaskId: 'city' }]) {
    const fit = m.hunterMaskFitV1({ ...appearance, ...change });
    assert.equal(fit.status, 'inherited');
    assert.deepEqual(fit.matrix, identity);
  }
  const editions = m.MASK_OPTIONS.filter(option => option.id?.startsWith('mask-edition-')).slice(0, 2);
  assert.equal(editions.length, 2);
  const editionLook = adjusted({ ...base(), biomaskId: editions[0].id });
  assert.equal(m.hunterMaskFitV1({ ...editionLook, biomaskId: editions[1].id }).status, 'inherited');
});

test('pivot is resolution independent and remains fixed under rotation/scale before translation', () => {
  const p = { x: 80, y: 40, width: 100, height: 50 };
  const profiles = m.setBiomaskFitV1(undefined, key(), {
    offsetX: 3, offsetY: -2, scaleX: 1.5, scaleY: .5, rotationDeg: 30, pivotU: .2, pivotV: .2,
  });
  const fit = m.resolveBiomaskFitV1(key(), p, profiles);
  near(m.transformPoint(fit.matrix, { x: 100, y: 50 }), { x: 103, y: 48 });
  near(m.transformPoint(fit.matrix, { x: 110, y: 60 }), {
    x: 103 + 15 * Math.sqrt(3) / 2 - 2.5,
    y: 48 + 7.5 + 5 * Math.sqrt(3) / 2,
  });
});

test('all three laser ports follow the corrected mask in animated poses and either facing', () => {
  const bind = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
  for (const bodyMorphId of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    for (const headStyleId of ['reference', 'legacy-clan']) {
      const appearance = adjusted({ ...base(), bodyMorphId, headStyleId }, {
        offsetX: -5, offsetY: 3, scaleX: 1.12, scaleY: .91, rotationDeg: 17, pivotU: .3, pivotV: .7,
      });
      const local = m.hunterMaskFitV1(appearance).matrix;
      const oldPorts = m.hunterLaserEmitter(bind, 'jungle', bodyMorphId, headStyleId);
      for (const pose of ['idle', 'run', 'jump', 'climb', 'extract']) for (const facing of [-1, 1]) {
        const frame = m.solveHunterRig({ pose, facing, phase: .37, speed: 170, extractionProgress: .4 });
        const head = m.relativeBoneMatrix(frame, bind, 'head');
        const newPorts = m.hunterLaserEmitter(frame, 'jungle', bodyMorphId, headStyleId, appearance.biomaskFitsV1);
        for (let i = 0; i < 3; i++) near(newPorts[i], m.transformPoint(head, m.transformPoint(local, oldPorts[i])));
        assert.deepEqual(m.hunterLaserEmitter(frame, 'city', bodyMorphId, headStyleId, appearance.biomaskFitsV1),
          m.hunterLaserEmitter(frame, 'city', bodyMorphId, headStyleId));
      }
    }
  }
});

test('legacy saves and absent/corrupt fits retain the previous registration', () => {
  const appearance = m.normalizeHunterAppearanceV146(base());
  assert.ok(!Object.hasOwn(appearance, 'biomaskFitsV1'));
  for (const value of [undefined, null, [], {}, { offsetX: NaN }, { scaleX: Infinity }]) {
    assert.deepEqual(m.normalizeBiomaskFitProfilesV1({ [key()]: value }), {});
    const fit = m.resolveBiomaskFitV1(key(), { x: 10, y: 20, width: 30, height: 40 }, { [key()]: value });
    assert.equal(fit.status, 'inherited');
    assert.deepEqual(fit.matrix, identity);
  }
});

test('invalid input cannot introduce non-finite transforms, prototype entries or out-of-range settings', () => {
  const raw = JSON.parse('{"__proto__":{"offsetX":6},"constructor":{"offsetX":9}}');
  raw[key()] = { offsetX: 1e10, offsetY: -1e10, scaleX: -.2, scaleY: 999,
    rotationDeg: 400, pivotU: -5, pivotV: 9, depthOffset: 6.7, ignored: 'payload' };
  const profiles = m.normalizeBiomaskFitProfilesV1(raw);
  assert.deepEqual(Object.keys(profiles), [key()]);
  assert.deepEqual(profiles[key()], { offsetX: 48, offsetY: -48, scaleX: .5, scaleY: 1.5,
    rotationDeg: 30, pivotU: 0, pivotV: 1, depthOffset: 7 });
  assert.equal({}.offsetX, undefined);
  const matrix = m.resolveBiomaskFitV1(key(), { x: 10, y: 20, width: 30, height: 40 }, profiles).matrix;
  assert.ok(Object.values(matrix).every(Number.isFinite));
});

test('reset affects only the active pair and editing does not mutate an older appearance', () => {
  const first = m.setBiomaskFitV1(undefined, key(), { offsetX: 6 });
  const before = structuredClone(first);
  const second = m.setBiomaskFitV1(first, key('city'), { offsetY: -3 });
  second[key()].offsetX = 12;
  assert.deepEqual(first, before);
  const reset = m.resetBiomaskFitV1(second, key());
  assert.ok(!Object.hasOwn(reset, key()));
  assert.equal(reset[key('city')].offsetY, -3);
  assert.equal(second[key()].offsetX, 12);
});

test('a shared catalogue fit applies without a player save and personal settings override it independently', () => {
  const placement = { x: 80, y: 40, width: 100, height: 50 };
  const shared = m.setBiomaskFitV1(undefined, key(), { offsetX: 4, rotationDeg: 8 });
  const npc = m.resolveBiomaskFitV1(key(), placement, undefined, shared);
  assert.equal(npc.status, 'catalogue');
  assert.equal(npc.settings.offsetX, 4);
  const profiles = m.setBiomaskFitV1(undefined, key(), { offsetX: 9 });
  const player = m.resolveBiomaskFitV1(key(), placement, profiles, shared);
  assert.equal(player.status, 'adjusted');
  assert.equal(player.settings.offsetX, 9);
  assert.equal(shared[key()].offsetX, 4);
  assert.deepEqual(m.resolveBiomaskFitV1(key(), placement, m.resetBiomaskFitV1(profiles, key()), shared), npc);
  assert.equal(m.resolveBiomaskFitV1(key('city'), placement, profiles, shared).status, 'inherited');
  assert.ok(Object.isFrozen(m.BIOMASK_FIT_CATALOGUE_V1), 'Shared registrations cannot be mutated by a player.');
});

test('body/head choices and complete preset/outfit changes preserve inactive fitting records', () => {
  const original = adjusted(base());
  let changed = m.applyHunterLookChoice(original, 'bodyMorphId', 'feral');
  changed = adjusted(changed, { offsetY: 9 });
  changed = m.applyHunterLookChoice(changed, 'headStyleId', 'legacy-clan');
  assert.equal(changed.biomaskFitsV1[key()].offsetX, 7);
  assert.equal(changed.biomaskFitsV1[key('jungle', 'feral')].offsetY, 9);
  const preset = m.preserveBiomaskFitsV1(changed, m.appearanceForPreset('jungle-hunter'));
  assert.deepEqual(preset.biomaskFitsV1, changed.biomaskFitsV1);
  const incoming = adjusted(base(), { offsetX: 11 });
  const merged = m.preserveBiomaskFitsV1(changed, incoming);
  assert.equal(merged.biomaskFitsV1[key()].offsetX, 11);
  assert.equal(merged.biomaskFitsV1[key('jungle', 'feral')].offsetY, 9);
});

test('campaign storage, export/import and normalization retain exact fits for inactive heads too', () => {
  const save = m.defaultSave('2026-12-09T22:00:00.000Z');
  save.appearance = adjusted(base(), { offsetX: 5.25, rotationDeg: -13.5 });
  save.appearance.biomaskFitsV1 = m.setBiomaskFitV1(save.appearance.biomaskFitsV1,
    m.modularBiomaskFitKeyV1('observations-spiked-tail-mask', 'observations-hornhead-head', 'observations-spiked-tail'),
    { offsetY: -7.5, scaleX: 1.23, pivotV: .8 });
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
  const written = m.writeSaveWithStatus(save, storage, 'biomask-fit-test');
  assert.equal(written.persisted, true, written.failure);
  const reloaded = m.loadSaveWithStatus(storage, 'biomask-fit-test');
  assert.equal(reloaded.loaded, true);
  assert.deepEqual(reloaded.save.appearance.biomaskFitsV1, save.appearance.biomaskFitsV1);
  const imported = m.parseSaveImport(m.exportSave(reloaded.save));
  assert.equal(imported.failure, null);
  assert.deepEqual(imported.save.appearance.biomaskFitsV1, save.appearance.biomaskFitsV1);
  const legacy = m.defaultSave('2026-12-09T21:00:00.000Z');
  assert.ok(!Object.hasOwn(m.parseSaveImport(m.exportSave(legacy)).save.appearance, 'biomaskFitsV1'));
});

test('a failed storage write preserves the adjusted draft and reports failure', () => {
  const save = m.defaultSave('2026-12-09T22:00:00.000Z');
  save.appearance = adjusted(base());
  const storage = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
  const result = m.writeSaveWithStatus(save, storage, 'biomask-fit-failure');
  assert.equal(result.persisted, false);
  assert.ok(result.failure);
  assert.deepEqual(result.save.appearance.biomaskFitsV1, save.appearance.biomaskFitsV1);
});

test('outfits and portable share codes retain independent fitting records', () => {
  const appearance = adjusted(base(), { scaleX: 1.17, scaleY: .93, pivotU: .25 });
  const outfits = m.saveOutfitV146(m.emptyCustomizationV146(), 0, 'Essai de raccord', appearance);
  assert.deepEqual(outfits.outfits[0].appearance.biomaskFitsV1, appearance.biomaskFitsV1);
  const code = m.encodeOutfitShareCodeV146(appearance);
  const decoded = m.decodeOutfitShareCodeV146(code, m.normalizeHunterAppearanceV146, []);
  assert.equal(decoded.ok, true);
  assert.deepEqual(decoded.appearance.biomaskFitsV1, appearance.biomaskFitsV1);
  appearance.biomaskFitsV1[key()].scaleX = 1.2;
  assert.equal(outfits.outfits[0].appearance.biomaskFitsV1[key()].scaleX, 1.17);
});
