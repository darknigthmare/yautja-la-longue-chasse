import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { contents: `
    export { fpsHandsAssetPathsV1, resolveFpsHandsLayoutV1, drawFpsHandsV1 } from './app/game/fps/fpsHandsV1';
    export { resolveFpsArsenalItemV1 } from './app/game/fps/fpsArsenalV1';
    export { PRODUCED_ARSENAL } from './app/game/producedArsenal';
    export { FPS_REFERENCE_VIEWMODEL_ART_V1 } from './app/game/fps/fpsReferenceViewmodelsV1';`,
    resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const families = ['classic', 'avp', 'feral'];
const cases = [
  ['burner', 'rifle', 'broken-tusk-rifle-neca'],
  ['wolf', 'energy-rifle', 'wolf-plasma-pistol-avpr'],
  ['ahab', 'energy-rifle', 'ahab-engineer-gun'],
  ['scarface', 'spear-gun', 'scarface-spear-gun'],
  ['bolter', 'spear-gun', 'feral-spear-gun-neca'],
  ['sword', 'sword', 'golden-angel-sword'],
  ['net', 'netgun', 'net-gun-phg'],
  ['netgun', 'netgun'],
  ['combi', 'combistick'],
  ['disc', 'smart-disc'],
];
const frameFor = (family, id, modelId, state) => ({
  appearance: { bodyMorphId: family === 'feral' ? 'feral' : 'classic', armorStyleId: family === 'avp' ? 'avp' : 'classic' },
  weaponId: id === 'netgun' ? 'wristblades' : id,
  activeItem: { kind: id === 'netgun' ? 'gear' : 'weapon', id, modelId, state },
  seconds: 1, attack: 0, charge: 0, vanishingPoint: { x: .5, y: .44 },
});
const pathFor = (family, pose) => '/game/assets/fps/materials-v2/' + family + '-' + pose + '.png';
const completePaths = frame => m.fpsHandsAssetPathsV1(frame).filter(p => /\/fps\/(materials-v2|reference-v1)\//.test(p)).sort();
const layout = frame => m.resolveFpsHandsLayoutV1(frame, 640, 480);

for (const family of families) {
  test(family + ' uses only the actual held model and medical interrupt, with a matching fallback', () => {
    for (const [pose, id, model] of cases) {
      const frame = frameFor(family, id, model);
      const before = JSON.stringify(frame);
      const selected = m.resolveFpsArsenalItemV1(frame.activeItem, frame.appearance);
      assert.equal(selected.modelId, model ?? null);
      const expected = pathFor(family, pose);
      const medical = '/game/assets/fps/reference-v1/' + family + '-medicomp.png';
      assert.deepEqual(completePaths(frame), [expected, medical].sort(), pose);
      const { foreground: f, items } = layout(frame);
      assert.equal(f?.src, expected, pose);
      assert.equal(f.framingStatus, 'ready');
      assert.equal(items[0].sourceVisualId, selected.visuals[0].id);
      assert.equal(layout({ ...frame, held: false }).foreground, null, 'released ' + pose);
      assert.equal(layout({ ...frame, medicalAction: { kind: 'medicomp', phase: 'apply', progress: .5 } }).foreground?.src, medical);
      const draws = [];
      const ctx = new Proxy({ canvas: { width: 640, height: 480 }, drawImage(image) { draws.push(image.src); } },
        { get: (target, key) => target[key] ?? (() => {}) });
      const receipt = m.drawFpsHandsV1(ctx, frame, src => src === expected
        ? { src, complete: true, naturalWidth: f.width, naturalHeight: f.height } : null);
      assert.equal(receipt.foregroundDrawn, true);
      assert.deepEqual(draws, [expected]);
      const failed = m.drawFpsHandsV1(ctx, frame, src => src === expected
        ? { src, complete: true, naturalWidth: 1, naturalHeight: 1 }
        : src === selected.visuals[0].src ? { src, complete: true, naturalWidth: selected.visuals[0].width, naturalHeight: selected.visuals[0].height } : null);
      assert.equal(failed.foregroundDrawn, false);
      assert.ok(draws.includes(selected.visuals[0].src), 'missing artwork preserves ' + pose);
      assert.equal(JSON.stringify(frame), before);
    }
  });
}

test('no other produced model can borrow an upgraded full view, even inside the same family', () => {
  for (const entry of m.PRODUCED_ARSENAL) {
    const expected = cases.find(([, , model]) => model === entry.id);
    const frame = frameFor('classic', entry.binding.id, entry.id);
    frame.activeItem.kind = entry.binding.kind;
    const art = completePaths(frame).filter(p => p.includes('/materials-v2/'));
    assert.deepEqual(art, expected ? [pathFor('classic', expected[0])] : [], entry.id);
  }
  for (const [id, model] of [['rifle', 'emissary-neca-rifle'], ['combistick', 'city-combistick'], ['rifle', 'wolf-plasma-pistol-avpr']]) {
    assert.equal(layout(frameFor('classic', id, model)).foreground, null);
  }
});

test('the native and produced defaults, saved variants and deployment states keep their exact identity', () => {
  const burner = frameFor('classic', 'rifle');
  const catalogue = m.PRODUCED_ARSENAL.find(entry => entry.id === 'broken-tusk-rifle-neca');
  assert.match(catalogue.label, /NECA/);
  assert.equal(m.resolveFpsArsenalItemV1(burner.activeItem).label, 'Burner · Broken Tusk');
  for (const [id, pose] of [['rifle', 'burner'], ['energy-rifle', 'ahab'], ['spear-gun', 'bolter'], ['sword', 'sword']]) {
    assert.equal(layout(frameFor('avp', id)).foreground?.src, pathFor('avp', pose));
  }
  const variant = frameFor('feral', 'energy-rifle');
  variant.appearance.producedArsenalSelections = { 'energy-rifle': 'wolf-plasma-pistol-avpr' };
  assert.equal(layout(variant).foreground?.src, pathFor('feral', 'wolf'));
  for (const [id, pose] of [['combistick', 'combi'], ['sword', 'sword']]) {
    const frame = frameFor('classic', id, undefined, 'folded');
    assert.equal(layout(frame).foreground, null);
    assert.ok(completePaths(frame).includes(pathFor('classic', pose)));
    assert.equal(layout(frameFor('classic', id, undefined, 'extended')).foreground?.src, pathFor('classic', pose));
  }
  for (const family of families) {
    const blades = frameFor(family, 'wristblades', 'jungle-wrist-blades', 'extended');
    assert.equal(!!layout(blades).foreground, family === 'classic');
    assert.equal(completePaths(blades).some(p => p.endsWith('-wristblades.png')), family === 'classic');
  }
  assert.equal(new Set(m.FPS_REFERENCE_VIEWMODEL_ART_V1.map(entry => entry.id)).size, m.FPS_REFERENCE_VIEWMODEL_ART_V1.length);
});
