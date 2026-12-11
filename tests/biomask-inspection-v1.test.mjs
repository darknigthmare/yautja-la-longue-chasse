import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import sharp from 'sharp';

const root = new URL('../', import.meta.url).pathname;
// Execute production selection, drawing and the real preview element/lifecycle
// code. Image decoding, browser layout and visual review have separate QA.
const bundle = await build({
  stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/HunterRigPreview';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/hunterVisuals';
export * from './app/game/hunterRig';
export * from './app/game/userHunterVariants';
export * from './app/game/biomaskFitProfilesV1';
export { hunterBodyPartClipV62, hunterBodyPartClipCssV62 } from './app/game/hunterHeadArtV62';
export { mountedBodyProfileFor } from './app/game/mountedBodyProfiles';
export { FERAL_BACKPACK_V253 } from './app/game/hunterFeralBackpackV253';
export { begin, reset, renderStaticComponent } from 'react';
` },
  bundle: true, write: false, platform: 'node', format: 'esm', jsx: 'automatic', logLevel: 'silent',
  plugins: [{ name: 'inspection-preview-hooks', setup(builder) {
    builder.onResolve({ filter: /^react(?:\/jsx-runtime)?$/ }, args => ({ path: args.path, namespace: 'inspection-hooks' }));
    builder.onLoad({ filter: /.*/, namespace: 'inspection-hooks' }, args => ({ loader: 'js', contents: args.path === 'react' ? `
      let slots=[], cursor=0;
      export const begin=()=>{cursor=0}; export const reset=()=>{slots=[];cursor=0};
      export const useMemo=fn=>fn(), useId=()=>"inspection-test", useEffect=()=>{};
      export const useCallback=fn=>fn;
      export function useRef(value){const i=cursor++;return slots[i]??={current:value};}
      export function useState(initial){const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;
        return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value}];}
      export function renderStaticComponent(type,props){const previous={slots,cursor};slots=[];cursor=0;
        try{return type(props);}finally{({slots,cursor}=previous);}}
    ` : 'export const Fragment="fragment"; export const jsx=(type,props,key)=>({type,props,key}); export const jsxs=jsx;' }));
  } }],
});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const base = { presetId: 'custom', bodyMorphId: 'super', headStyleId: 'reference', biomaskId: 'jungle',
  skinId: 'ochre-mottle', dreadStyleId: 'classic', dreadTintId: 'obsidian', armorStyleId: 'classic',
  armorTintId: 'bronze', trophyAdornmentId: 'skull-spine', laserColorId: 'crimson',
  officialSelectionsV181: { dos: m.FERAL_BACKPACK_V253.referenceId },
  producedArsenalSelections: { sword: 'golden-angel-sword' },
  skinPatternIdV146: 'stripes', marksV146: { 'duel-scar': { color: '#ffffff' }, 'xeno-acid': { color: '#ff0000' } },
  piecesV146: { skin: { primary: '#336699' }, biomask: { primary: '#ccbbaa' } } };
const loadout = { armorId: 'berserker', weaponIds: ['wristblades', 'plasma-caster', 'combistick', 'sword'],
  gearIds: ['netgun', 'motion-sensor'] };
const settings = { ...m.DEFAULT_BIOMASK_FIT_V1, offsetX: 9, offsetY: -5, scaleX: 1.12,
  scaleY: .93, rotationDeg: 8, pivotU: .3, pivotV: .65, depthOffset: -8 };
const fitted = appearance => {
  const fit = appearance.userVariant ? m.userHunterBiomaskFitV1(appearance) : m.hunterMaskFitV1(appearance);
  return fit ? { ...appearance, biomaskFitsV1: { [fit.key]: { ...settings } } } : appearance;
};
const frame = (pose = 'idle', facing = 1) => m.solveHunterRig({ pose, facing, phase: .37, speed: 170 });
const visual = appearance => ({ appearance, ...loadout });
const inspected = appearance => ({ ...visual(appearance), inspectionMode: 'biomask' });
const geometry = layer => ({ src: layer.src, placement: layer.placement, bone: layer.bone, matrix: layer.matrix, z: layer.z, clip: layer.clip });
const freeze = object => { if (object && typeof object === 'object') { Object.freeze(object); for (const value of Object.values(object)) freeze(value); } return object; };
const nearMatrix = (a, b) => { for (const key of ['a','b','c','d','e','f']) assert.ok(Math.abs(a[key] - b[key]) < 1e-7, key); };

test('native inspection keeps the exact anatomy and fit across six morphs, head styles, masks and facings', () => {
  for (const bodyMorphId of ['classic', 'elder', 'super', 'feral', 'huntress', 'young'])
    for (const headStyleId of ['reference', 'legacy-clan']) for (const biomaskId of ['jungle', 'feral', null]) {
      const appearance = freeze(fitted({ ...base, bodyMorphId, headStyleId, biomaskId }));
      const saved = structuredClone(appearance);
      for (const facing of [-1, 1]) {
        const pose = freeze(frame('run', facing)), normal = m.traversalAvatarLayersV246(visual(appearance), pose);
        const layers = m.traversalAvatarLayersV246(inspected(appearance), pose);
        assert.equal(layers.length, biomaskId ? 16 : 15);
        assert.equal(layers.filter(layer => layer.id.startsWith('body-')).length, 15);
        assert.ok(normal.some(layer => layer.id.startsWith('net-')));
        assert.ok(normal.some(layer => layer.id.startsWith('armor-')));
        assert.ok(normal.some(layer => layer.id.startsWith('gauntlet-')));
        for (const layer of layers) {
          assert.ok(layer.id.startsWith('body-') || layer.id === 'biomask');
          assert.deepEqual(geometry(layer), geometry(normal.find(other => other.id === layer.id)));
          for (const field of ['channel','piece','skinPattern','decal','maskSrc','backpack','scabbard']) assert.equal(layer[field], undefined);
        }
        assert.deepEqual(m.traversalAvatarLayersV246(visual(appearance), pose), normal, 'inspection leaves normal rendering unchanged');
      }
      assert.deepEqual(appearance, saved);
    }
});

test('modular inspection keeps the selected native pixels, including baked clothing, and excludes separate equipment', () => {
  const ids = ['observations-spiked-tail', 'ref02-heavy-twin-cannon', 'series02-blue-horns',
    'series03-white-mask-red-streaks', 'series03-crescent-crown-turquoise'];
  for (const variantId of ids) {
    assert.ok(m.userHunterVariantById(variantId), variantId);
    const appearance = freeze(fitted({ ...base, userVariant: { variantId, partOverrides: {} } }));
    const saved = structuredClone(appearance), pose = frame('jump', -1);
    const selected = m.userHunterVariantLayers(appearance, pose);
    const layers = m.traversalAvatarLayersV246(inspected(appearance), pose);
    assert.equal(layers.filter(layer => layer.userPartSlot !== 'mask').length, 15);
    assert.ok(selected.some(layer => !m.USER_HUNTER_BODY_SLOTS.includes(layer.part.slot) && layer.part.slot !== 'mask'));
    for (const layer of layers) {
      assert.ok(m.USER_HUNTER_BODY_SLOTS.includes(layer.userPartSlot) || layer.userPartSlot === 'mask');
      const original = selected.find(other => other.part.id === layer.id);
      assert.equal(layer.src, original.part.src); assert.deepEqual(layer.placement, original.part.placement);
      assert.deepEqual(layer.matrix, original.matrix); assert.equal(layer.z, original.part.z);
    }
    assert.deepEqual(appearance, saved);
    const withoutMask = { ...appearance, userVariant: { ...appearance.userVariant, partOverrides: { mask: null } } };
    assert.equal(m.traversalAvatarLayersV246(inspected(withoutMask), pose).some(layer => layer.userPartSlot === 'mask'), false);
  }
});

test('Canvas inspection draws each selected original image once with no painting or decorative pass', () => {
  const previous = { Image: globalThis.Image, document: globalThis.document, Path2D: globalThis.Path2D };
  class TestImage { naturalWidth = 256; set src(value) { this.source = value; this.onload?.(); } }
  globalThis.Image = TestImage;
  globalThis.document = { createElement() { throw new Error('Inspection must not create a paint canvas'); } };
  globalThis.Path2D = class { constructor() { throw new Error('Inspection must not draw cosmetic marks'); } };
  try {
    for (const appearance of [fitted(base), fitted({ ...base, userVariant: { variantId: 'observations-spiked-tail', partOverrides: {} } })]) {
      const calls = [], pose = frame('run', -1);
      const g = { save() {}, restore() {}, transform(...values) { calls.push(['matrix', values]); },
        beginPath() {}, rect() {}, clip() {}, drawImage(image, ...bounds) { assert.ok(image instanceof TestImage); calls.push(['image', image.source, bounds]); } };
      const layers = m.traversalAvatarLayersV246(inspected(appearance), pose);
      const result = m.drawTraversalAvatarV246(g, inspected(appearance), pose);
      assert.deepEqual(result, { selected: layers.length, ready: layers.length, failed: 0 });
      assert.deepEqual(calls.filter(call => call[0] === 'image').map(call => call[1]), layers.map(layer => layer.src));
      assert.deepEqual(calls.filter(call => call[0] === 'matrix').map(call => call[1]), layers.map(layer => Object.values(layer.matrix)));
    }
  } finally { for (const [key, value] of Object.entries(previous)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } }
});

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  const child = typeof tree.type === 'function' ? m.renderStaticComponent(tree.type, tree.props) : tree.props?.children;
  return [tree, ...nodes(child)];
}
const preview = (appearance, pose, extra = {}) => {
  m.begin(); return m.HunterRigPreview({ appearance, ...loadout, inspectionMode: 'biomask', rigFrame: pose,
    showArmor: true, showGauntlet: true, trophyCarried: true, aiming: true, debugBones: true,
    heavyWearV146: { biomask: 3 }, framing: 'contain', ...extra });
};
function matrixFor(tree, slot) {
  const all = nodes(tree), node = all.find(node => node.props?.['data-rig-placement'] === slot)
    ?? all.find(node => node.type === 'img' && node.props?.['data-rig-slot'] === slot);
  const css = node.props.style.transform;
  const [a,b,c,d,e,f] = css.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number);
  const p = css.match(/translate\(([-\d.e]+)%, ([-\d.e]+)%\)/);
  return { a,b,c,d,e:e+Number(p[1])*256/100,f:f+Number(p[2])*384/100 };
}

test('the real DOM inspection emits only the same registered anatomy and mask as Canvas', () => {
  for (const appearance of [fitted(base), fitted({ ...base, userVariant: { variantId: 'observations-spiked-tail',
    partOverrides: { head: 'observations-hornhead-head', mask: 'observations-hornhead-mask' } } })]) {
    for (const facing of [-1, 1]) {
      m.reset(); const pose = frame('run', facing), tree = preview(appearance, pose), all = nodes(tree);
      const images = all.filter(node => node.type === 'img'), layers = m.traversalAvatarLayersV246(inspected(appearance), pose);
      assert.equal(tree.props['data-inspection-mode'], 'biomask');
      assert.equal(images.length, layers.length);
      assert.equal(all.some(node => node.type === 'svg' || node.type === 'canvas'), false);
      for (const layer of layers) {
        const slot = layer.userPartSlot ? 'user-variant-' + layer.userPartSlot : layer.id === 'biomask' ? 'mask-' + appearance.biomaskId : layer.id;
        const image = images.find(node => node.props['data-rig-slot'] === slot);
        assert.ok(image, slot); assert.equal(image.props.src, layer.src);
        nearMatrix(matrixFor(tree, slot), layer.matrix);
      }
      const bounds = tree.props['data-rig-content-bounds'];
      assert.equal(preview(appearance, pose, { weaponIds: [], gearIds: [], trophyCarried: false }).props['data-rig-content-bounds'], bounds,
        'hidden equipment never enlarges the inspection camera');
    }
  }
});

test('hidden accessory failures cannot force a new body and missing anatomy remains the selected source', () => {
  const appearance = fitted({ ...base, userVariant: { variantId: 'observations-spiked-tail', partOverrides: {} } });
  const pose = frame(); m.reset();
  let tree = preview(appearance, pose, { inspectionMode: undefined });
  const accessory = nodes(tree).find(node => node.type === 'img' && node.props['data-rig-slot'] === 'user-variant-chest');
  assert.ok(accessory); accessory.props.onError();
  tree = preview(appearance, pose);
  assert.equal(tree.props['data-user-variant-status'], 'modular');
  const head = nodes(tree).find(node => node.type === 'img' && node.props['data-rig-slot'] === 'user-variant-head');
  assert.ok(head); const source = head.props.src; head.props.onError();
  tree = preview(appearance, pose);
  assert.equal(tree.props['data-user-variant-status'], 'asset-error-selected-anatomy');
  assert.equal(nodes(tree).find(node => node.type === 'img' && node.props['data-rig-slot'] === 'user-variant-head').props.src, source);
  assert.equal(nodes(tree).some(node => node.props?.['data-rig-slot'] === 'body-head'), false);
  assert.equal(preview(appearance, pose, { inspectionMode: undefined }).props['data-user-variant-status'], 'asset-error-legacy-fallback',
    'normal preview keeps its previous fallback');
});

test('inspection retry remounts the selected images and preserves each error until its image loads', () => {
  const appearance = fitted({ ...base, userVariant: { variantId: 'observations-spiked-tail', partOverrides: {} } });
  const pose = frame(); m.reset();
  const imageFor = (tree, slot) => nodes(tree).find(node => node.type === 'img' && node.props['data-rig-slot'] === 'user-variant-' + slot);
  const layerKeys = tree => nodes(tree).filter(node => node.props?.['data-mounted-body-layer']).map(node => node.key);
  let tree = preview(appearance, pose);
  const headSource = imageFor(tree, 'head').props.src, maskSource = imageFor(tree, 'mask').props.src;
  imageFor(tree, 'head').props.onError(); imageFor(tree, 'mask').props.onError();
  tree = preview(appearance, pose);
  const originalKeys = layerKeys(tree);
  nodes(tree).find(node => node.props?.['data-user-variant-retry'] !== undefined).props.onClick();
  tree = preview(appearance, pose);
  assert.equal(tree.props['data-user-variant-status'], 'asset-error-selected-anatomy', 'retry alone cannot claim successful loading');
  assert.equal(nodes(tree).some(node => node.props?.['data-user-variant-error'] !== undefined), true);
  assert.equal(layerKeys(tree).length, originalKeys.length);
  assert.ok(layerKeys(tree).every((key, index) => key !== originalKeys[index]), 'every selected image is remounted to retry its unchanged source');
  assert.equal(imageFor(tree, 'head').props.src, headSource); assert.equal(imageFor(tree, 'mask').props.src, maskSource);
  assert.equal(nodes(tree).some(node => node.props?.['data-rig-slot'] === 'body-head'), false);
  imageFor(tree, 'head').props.onLoad();
  tree = preview(appearance, pose);
  assert.equal(tree.props['data-user-variant-status'], 'asset-error-selected-anatomy', 'a second unavailable image still requires a successful load');
  imageFor(tree, 'mask').props.onLoad();
  tree = preview(appearance, pose);
  assert.equal(tree.props['data-user-variant-status'], 'modular');
  assert.equal(nodes(tree).some(node => node.props?.['data-user-variant-error'] !== undefined), false);
});

test('inspection ignores temporary mounted views and mask-frame substitutes while retaining the same selected sources', () => {
  for (const variantId of ['series02-biomech-rider', 'observations-spiked-tail']) {
  const appearance = freeze(fitted({ ...base, officialSelectionsV181: undefined,
    userVariant: { variantId, partOverrides: {} } }));
  if (variantId === 'series02-biomech-rider') assert.ok(m.mountedBodyProfileFor(appearance), 'this fixture has a real alternate mounted body projection');
  const saved = structuredClone(appearance), pose = frame('run', -1);
  const mask = m.userHunterVariantParts(appearance).find(part => part.slot === 'mask');
  const substitutes = { mountedBodyProfileAmount: 1, mountedGripHands: true,
    userMaskFrame: mask ? { partId: mask.id, src: '/test/temporary-mask-frame.png', placement: { x: 1, y: 2, width: 3, height: 4 } } : undefined };
  const images = tree => nodes(tree).filter(node => node.type === 'img').map(node => ({
    slot: node.props['data-rig-slot'], src: node.props.src, style: node.props.style }));
  m.reset(); const original = preview(appearance, pose);
  const inspected = preview(appearance, pose, substitutes);
  assert.deepEqual(images(inspected), images(original));
  assert.equal(inspected.props['data-rig-content-bounds'], original.props['data-rig-content-bounds']);
  const normal = preview(appearance, pose, { ...substitutes, inspectionMode: undefined });
  if (variantId === 'series02-biomech-rider') assert.ok(images(normal).some(image => image.src.startsWith('/assets/mounted-body-profiles/')),
    'the same alternate projection still operates in normal mode');
  if (mask) assert.ok(images(normal).some(image => image.src === substitutes.userMaskFrame.src));
  assert.deepEqual(appearance, saved);
  }
});

function alphaComponents(data, width, height) {
  const seen = new Uint8Array(width * height), components = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !data[start * 4 + 3]) continue;
    const stack = [start], pixels = []; seen[start] = 1;
    while (stack.length) {
      const index = stack.pop(), x = index % width, y = Math.floor(index / width); pixels.push(index);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, next = ny * width + nx;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height || seen[next] || !data[next * 4 + 3]) continue;
        seen[next] = 1; stack.push(next);
      }
    }
    components.push(pixels);
  }
  return components.sort((a, b) => b.length - a.length);
}
function polygonContains(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

test('the shared jaw notch removes exactly the audited Elder/Feral islands and preserves every anatomical arm pixel', async () => {
  const audited = [
    { morph: 'elder', sha256: '9b4cc3715f8d1aab0e848092a58090699457e55b772e1859657ee807addcd0e5', arm: 1767, island: 47, removed: 47 },
    { morph: 'feral', sha256: '0d34cfa1a55d912830d3079037996b61e14096894b2e265d2c426ba5b44d5f75', arm: 1852, island: 16, removed: 16 },
    { morph: 'super', sha256: 'a3ebfff4bac56eb182e9e3eb48d307633b5e09a13259e5b9ba15101aac4dfca2', arm: 1961, island: 65, removed: 58 },
  ];
  for (const { morph, sha256, arm, island, removed } of audited) {
    const source = m.hunterBodyPartPath(morph, 'upper-arm-front');
    const bytes = await readFile(root + 'public' + source);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, 'the source art is unchanged');
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height, info.channels], [256, 384, 4]);
    const components = alphaComponents(data, info.width, info.height);
    assert.deepEqual(components.map(pixels => pixels.length), [arm, island]);
    const rectangles = m.hunterBodyPartClipV62(morph, 'upper-arm-front');
    const kept = (x, y) => rectangles.some(([left, top, width, height]) => x >= left && x < left + width && y >= top && y < top + height);
    assert.ok(components[0].every(index => kept(index % 256 + .5, Math.floor(index / 256) + .5)), 'every nontransparent shoulder/arm pixel survives');
    assert.equal(components[1].filter(index => !kept(index % 256 + .5, Math.floor(index / 256) + .5)).length, removed);
    // Test the generated CSS polygon independently of the Canvas rectangles,
    // at every source-pixel centre, including the transparent notch boundary.
    const css = m.hunterBodyPartClipCssV62(morph, 'upper-arm-front');
    const polygon = [...css.matchAll(/([\d.]+)% ([\d.]+)%/g)].map(([, x, y]) => [Number(x) * 2.56, Number(y) * 3.84]);
    assert.equal(polygon.length, 8);
    for (let y = .5; y < 384; y++) for (let x = .5; x < 256; x++)
      assert.equal(polygonContains(polygon, x, y), kept(x, y), morph + ': CSS and Canvas retain the same source pixels');
    const appearance = fitted({ ...base, bodyMorphId: morph }), pose = frame('run', -1);
    m.reset(); const tree = preview(appearance, pose);
    const domArm = nodes(tree).find(node => node.type === 'img' && node.props['data-rig-slot'] === 'body-upper-arm-front');
    const canvasArm = m.traversalAvatarLayersV246(inspected(appearance), pose).find(layer => layer.id === 'body-upper-arm-front');
    assert.equal(domArm.props.style.clipPath, css); assert.deepEqual(canvasArm.clip, rectangles);
    assert.equal(domArm.props.src, source); assert.equal(canvasArm.src, source);
    nearMatrix(matrixFor(tree, 'body-upper-arm-front'), canvasArm.matrix);
    assert.equal(m.hunterBodyPartClipV62(morph, 'torso'), undefined, 'the ambiguous torso boundary is untouched');
  }
  assert.deepEqual(m.hunterBodyPartClipV62('super', 'upper-arm-front'),
    [[0, 0, 182, 384], [190, 0, 66, 384], [182, 105, 8, 279]], 'the existing Super cut is preserved exactly');
  for (const morph of ['classic', 'huntress', 'young']) assert.equal(m.hunterBodyPartClipV62(morph, 'upper-arm-front'), undefined);
});
