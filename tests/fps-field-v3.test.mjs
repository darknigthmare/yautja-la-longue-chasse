import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { contents: `
    export { fpsHandsAssetPathsV1, resolveFpsHandsLayoutV1, drawFpsHandsV1 } from './app/game/fps/fpsHandsV1';
    export { resolveFpsArsenalItemV1 } from './app/game/fps/fpsArsenalV1';
    export { PRODUCED_ARSENAL } from './app/game/producedArsenal';
    export { selectFpsReferenceViewmodelV1 } from './app/game/fps/fpsReferenceViewmodelsV1';`,
    resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const { entries } = JSON.parse(await readFile('production/fps-field-20261212/generated-assets.json', 'utf8'));
const families = ['classic', 'avp', 'feral'];
const poses = [
  ['rest', 'wristblades', null, 'folded'],
  ['jungle', 'wrist-gauntlet', 'jungle-wrist-gauntlet'],
  ['jungle-open', 'wrist-gauntlet', 'jungle-wrist-gauntlet', 'deployed'],
  ['shield', 'wrist-shield', 'feral-wrist-shield'],
  ['shield-folded', 'wrist-shield', 'feral-wrist-shield', 'folded'],
  ['assassin', 'wrist-cannon', 'assassin-wrist-cannon-neca'],
  ['city-launcher', 'wrist-cannon', 'city-wrist-launcher-phg'],
  ['alpha', 'shuriken', 'alpha-bone-shuriken'],
  ['wolf-star', 'shuriken', 'wolf-shuriken-avpr'],
  ['spear', 'polearm', 'ahab-spear'],
  ['city-net', 'netgun', 'city-net-launcher'],
];
const frame = (family, id, modelId, state = 'default') => ({
  appearance: { bodyMorphId: family === 'feral' ? 'feral' : 'classic', armorStyleId: family === 'avp' ? 'avp' : 'classic' },
  weaponId: id === 'netgun' ? 'wristblades' : id,
  activeItem: { kind: id === 'netgun' ? 'gear' : 'weapon', id, modelId, state },
  seconds: 1, attack: 0, charge: 0, held: true, vanishingPoint: { x: .5, y: .44 },
});
const path = (family, pose) => '/game/assets/fps/field-v3/' + family + '-' + pose + '.png';
const art = f => m.resolveFpsHandsLayoutV1(f, 640, 480).foreground;
const fieldPaths = f => m.fpsHandsAssetPathsV1(f).filter(src => src.includes('/field-v3/')).sort();

for (const family of families) {
  test(family + ' keeps the selected model, mount and state on both hosts and through medical interruptions', () => {
    for (const [pose, id, modelId, state] of poses) {
      const f = frame(family, id, modelId, state), expected = path(family, pose), before = JSON.stringify(f);
      const model = m.resolveFpsArsenalItemV1(f.activeItem, f.appearance);
      const image = entries.find(e => e.src === expected);
      assert.equal(image.modelId, model.modelId, pose);
      assert.equal(image.visualId, model.visuals[0].id, pose);
      assert.equal(art(f)?.src, expected, pose);
      const saved = frame(family, id, undefined, state);
      if (modelId) saved.appearance.producedArsenalSelections = { [id]: modelId };
      assert.equal(art(saved)?.src, expected, 'saved ' + pose);
      const released = art({ ...f, held: false });
      if (id.startsWith('wrist')) assert.equal(released?.src, expected, 'mounted ' + pose);
      else assert.equal(released, null, 'released ' + pose);
      const wrongMount = id.startsWith('wrist') ? 'hand-grip' : 'wrist-cannon';
      assert.equal(m.selectFpsReferenceViewmodelV1({ family, activeItem: f.activeItem, visualIds: [image.visualId],
        mounts: [wrongMount], state: f.activeItem.state, held: true }), null);
      const medicalAction = { kind: 'medicomp', phase: 'apply', progress: .5 };
      assert.equal(art({ ...f, medicalAction })?.mode, 'medicomp');
      assert.equal(art(f)?.src, expected);
      assert.equal(JSON.stringify(f), before);
    }
  });

  test(family + ' draws a single continuous image, falls back on a cold frame and recovers when decoded', () => {
    for (const [pose, id, modelId, state] of poses) {
      const f = frame(family, id, modelId, state), expected = path(family, pose), draws = [];
      const ctx = new Proxy({ canvas: { width: 640, height: 480 }, drawImage(image) { draws.push(image.src); } },
        { get: (target, key) => target[key] ?? (() => {}) });
      const { width, height } = art(f);
      const draw = complete => m.drawFpsHandsV1(ctx, f, src => src === expected
        ? { src, complete, naturalWidth: width, naturalHeight: height } : null);
      assert.equal(draw(false).foregroundDrawn, false, pose);
      assert.equal(draw(true).foregroundDrawn, true, pose);
      assert.deepEqual(draws, [expected]);
    }
  });

  test(family + ' preloads only the primary model across its states, including the native rest pose', () => {
    for (const { id, binding, visuals } of m.PRODUCED_ARSENAL) {
      const expected = poses.filter(p => p[2] === id).map(p => path(family, p[0])).sort();
      const f = frame(family, binding.id, id);
      f.activeItem.kind = binding.kind;
      for (const state of new Set(['default', ...visuals.filter(v => v.role === 'main').map(v => v.state)])) {
        const input = { ...f, activeItem: { ...f.activeItem, state } };
        assert.deepEqual(fieldPaths(input), expected, id + ' ' + state);
        const selected = art(input);
        if (selected?.src.includes('/field-v3/')) assert.ok(expected.includes(selected.src), id);
      }
    }
    const blades = frame(family, 'wristblades', undefined, 'extended');
    assert.deepEqual(fieldPaths(blades), [path(family, 'rest')]);
    assert.equal(art({ ...blades, bladeExtension: .49 }).src, path(family, 'rest'));
    assert.equal(art({ ...blades, bladeExtension: .5 }).mode, 'wristblades');
    assert.equal(art({ ...frame(family, 'wristblades', undefined, 'folded'), bladeExtension: 1 }).mode, 'wrist-rest');
    for (const state of ['default', 'extended', 'deployed']) {
      assert.equal(art(frame(family, 'wrist-shield', undefined, state))?.src, path(family, 'shield'));
    }
    assert.equal(art(frame(family, 'wrist-cannon', undefined, 'deployed'))?.src, path(family, 'assassin'));
    assert.equal(art(frame(family, 'shuriken', 'ahab-spear')), null);
    assert.deepEqual(fieldPaths(frame(family, 'shuriken', 'ahab-spear')), []);
  });
}
