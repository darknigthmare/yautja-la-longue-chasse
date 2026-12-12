import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = new URL('../', import.meta.url).pathname;
const raw = JSON.parse(await readFile(resolve(root, 'app/game/data/spidermanSkinnerVariantsV1.json'), 'utf8'));
const arms = JSON.parse(await readFile(resolve(root, 'app/game/data/spidermanSkinnerArsenalV1.json'), 'utf8'));
const bundle = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
export * from './app/game/userHunterVariants';
export * from './app/game/userHunterSourceRectV1';
export * from './app/game/producedArsenal';
export * from './app/game/hunterRig';
export {HunterRigPreview} from './app/game/HunterRigPreview';
export {default as HomeworldModularHunter} from './app/game/HomeworldModularHunter';
export {traversalAvatarLayersV246} from './app/game/homeworldTraversalAvatarV246';
export {defaultSave,normalizeSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const ids = ['spiderman-hunter-01', 'spiderman-hunter-02', 'spiderman-hunter-03', 'spiderman-skinner', 'spiderman-skinner-rat-outfit'];
// Skinner's looks are reserved for Bad Bloods: the persistence checks below use a hunter the clan has declared one.
const recognized = m.defaultSave('2026-12-11T00:00:00.000Z');
const save = { ...recognized, justice: { ...recognized.justice, declaration: 'bad-blood' } };
const appearance = id => ({ ...m.selectUserHunterVariant(save.appearance, id), piecesV146: {}, chromaticsV113: undefined, skinPatternIdV146: null });

test('four identities and the named Skinner outfit use complete movable anatomy in the live catalogue', () => {
  assert.deepEqual(raw.variants.map(v => v.id), ids);
  for (const id of ids) {
    const preset = m.userHunterVariantById(id); assert.ok(preset);
    const parts = m.userHunterVariantParts(appearance(id));
    assert.equal(parts.filter(p => !p.removable).length, 15);
    assert.deepEqual(new Set(parts.filter(p => !p.removable).map(p => p.slot)), new Set(m.USER_HUNTER_BODY_SLOTS));
    assert.equal(preset.artStatus, 'generated-unvalidated');
    assert.ok(parts.every(p => p.sourceRect && m.validUserHunterSourceRectV1(p.sourceRect)));
    assert.ok(m.normalizeSave({ ...save, appearance: appearance(id) }).appearance.userVariant.variantId === id);
    assert.equal(m.normalizeSave({ ...recognized, appearance: appearance(id) }).appearance.userVariant?.variantId,
      id.startsWith('spiderman-skinner') ? undefined : id, 'a recognised hunter keeps the three hunters and loses Skinner');
  }
  const skinner = m.userHunterVariantParts(appearance('spiderman-skinner'));
  assert.match(skinner.find(p => p.slot === 'head').src, /skinner-head-corrected\.png$/);
  assert.match(skinner.find(p => p.slot === 'mask').src, /skinner-mask\.png$/);
  assert.match(skinner.find(p => p.slot === 'dreads').src, /skinner-single-braid\.png$/);
  assert.equal(skinner.find(p => p.slot === 'dreads').sourceMirrorX, true);
  assert.equal(raw.parts.some(p => p.slot === 'mask' && p.src.endsWith('skinner-equipment.png')), false);
});

test('out-of-atlas, fractional and mismatched source declarations fail closed', () => {
  const base = raw.parts.find(p => p.slot === 'head');
  for (const mutation of [r => { r.x = -1; }, r => { r.width = r.imageWidth + 1; }, r => { r.y += .5; }, r => { r.imageHeight = NaN; }]) {
    const changed = structuredClone(raw); const part = changed.parts.find(p => p.id === base.id); mutation(part.sourceRect);
    assert.equal(m.compileUserHunterVariants(changed).variants.some(v => v.id === base.variantId), false);
  }
  const part = m.USER_HUNTER_PARTS.find(p => p.id === base.id);
  const layer = { part, matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } };
  const calls = []; const context = { save() {}, restore() {}, transform() {}, drawImage(...args) { calls.push(args); } };
  const image = { width: part.sourceRect.imageWidth, height: part.sourceRect.imageHeight };
  assert.equal(m.drawUserHunterVariantLayer(context, image, layer), true);
  const r = part.sourceRect, p = part.placement;
  assert.deepEqual(calls[0], [image, r.x, r.y, r.width, r.height, p.x, p.y, p.width, p.height]);
  assert.equal(m.drawUserHunterVariantLayer(context, { ...image, width: image.width - 1 }, layer), false);
  assert.equal(calls.length, 1);
});

test('the rat outfit starts with its sewn mouth covering and hood while its metal biomask and face garment stay optional', () => {
  const selected = appearance('spiderman-skinner-rat-outfit');
  const defaults = m.userHunterVariantParts(selected);
  assert.equal(m.hunterAppearanceHasMask(selected), false);
  assert.equal(defaults.some(p => p.slot === 'mask'), false);
  assert.equal(defaults.some(p => p.slot === 'chest-accent'), false);
  for (const slot of ['head', 'head-crown', 'neck-wrap']) assert.ok(defaults.some(p => p.slot === slot));
  const render = value => renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance: value, armorId: 'hunter', weaponIds: [], gearIds: [], size: 256,
  }));
  assert.doesNotMatch(render(selected), /skinner-mask\.png/);
  assert.match(render(selected), /skinner-rat-hood-front-v2\.png/);
  assert.match(render(selected), /skinner-rat-mouth-cover-front-v1\.png/);
  assert.doesNotMatch(render(selected), /skinner-rat-hood\.png/);
  const worn = m.selectUserHunterPart(selected, 'mask', 'spiderman-skinner-rat-outfit-mask');
  const restored = m.normalizeSave({ ...save, appearance: worn }).appearance;
  assert.equal(m.hunterAppearanceHasMask(restored), true);
  assert.match(render(restored), /skinner-mask\.png/);
  const removed = m.userHunterVariantParts(restored, false);
  assert.equal(removed.some(p => p.slot === 'mask'), false);
  for (const slot of ['head', 'head-crown', 'neck-wrap']) assert.ok(removed.some(p => p.slot === slot));
  const garmentId = 'spiderman-skinner-rat-outfit-chest-accent';
  const garment = m.normalizeSave({ ...save, appearance: m.selectUserHunterPart(selected, 'chest-accent', garmentId) }).appearance;
  assert.ok(m.userHunterVariantParts(garment).some(p => p.id === garmentId));
});

test('the sewn mouth covering keeps saved slot choices and follows head inclination in both facings', () => {
  for (const id of ['spiderman-skinner', 'spiderman-skinner-rat-outfit']) {
    const partId = id + '-neck-wrap';
    const colors = { primary: '#596474', secondary: '#302c39', accent: '#c4b392' };
    const selected = m.selectUserHunterSlotColors(m.selectUserHunterPart(appearance(id), 'neck-wrap', partId), 'neck-wrap', colors);
    const restored = m.normalizeSave({ ...save, appearance: selected }).appearance;
    assert.equal(m.userHunterVariantParts(restored).find(p => p.slot === 'neck-wrap').id, partId);
    assert.deepEqual(restored.userVariant.slotColors['neck-wrap'], colors);
    for (const facing of [1, -1]) for (const headAngle of [-.3, .3]) {
      const frame = m.solveHunterRig({ pose: 'idle', facing, phase: 0, jointRotations: { head: headAngle } });
      const layers = m.userHunterVariantLayers(restored, frame);
      const cover = layers.find(layer => layer.part.id === partId);
      const head = layers.find(layer => layer.part.slot === 'head');
      const torso = layers.find(layer => layer.part.slot === 'torso');
      assert.deepEqual(cover.matrix, head.matrix, id + ' follows the same head transform');
      assert.notDeepEqual(cover.matrix, torso.matrix, id + ' does not remain fixed to the torso');
      assert.ok(m.userHunterVariantLayers(restored, frame, true, [], true).some(layer => layer.part.id === partId));
    }
    const removed = m.normalizeSave({ ...save, appearance: m.selectUserHunterPart(restored, 'neck-wrap', null) }).appearance;
    assert.equal(m.userHunterVariantParts(removed).some(p => p.id === partId), false);
  }
  const legacy = structuredClone(raw);
  const oldWrap = legacy.parts.find(p => p.id === 'spiderman-skinner-neck-wrap');
  oldWrap.bone = 'torso';
  assert.ok(m.compileUserHunterVariants(legacy).parts.some(p => p.id === oldWrap.id));
  oldWrap.bone = 'handFront';
  assert.equal(m.compileUserHunterVariants(legacy).parts.some(p => p.id === oldWrap.id), false);
  const badHead = legacy.parts.find(p => p.id === 'spiderman-skinner-head');
  badHead.bone = 'torso';
  assert.equal(m.compileUserHunterVariants(legacy).parts.some(p => p.id === badHead.id), false);
});

test('marks and independent face coverings persist while reduced gore retains the anatomy', () => {
  let selected = appearance('spiderman-skinner');
  const mark = raw.parts.find(p => p.slot === 'head-mark');
  selected = m.selectUserHunterPart(selected, 'head-mark', mark.id);
  selected = m.selectUserHunterPart(selected, 'face-cover', 'spiderman-skinner-human-face-cover');
  selected = m.selectUserHunterPart(selected, 'mask', 'spiderman-skinner-human-face-biomask');
  const restored = m.normalizeSave({ ...save, appearance: selected }).appearance;
  assert.equal(restored.userVariant.partOverrides['head-mark'], mark.id);
  assert.equal(restored.userVariant.partOverrides['face-cover'], 'spiderman-skinner-human-face-cover');
  const frame = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
  assert.equal(m.userHunterVariantLayers(restored, frame).filter(l => l.part.goreLevel === 'explicit').length, 2);
  const sober = m.userHunterVariantLayers(restored, frame, true, [], true);
  assert.equal(sober.filter(l => l.part.goreLevel === 'explicit').length, 0);
  assert.equal(sober.filter(l => !l.part.removable).length, 15);
  assert.ok(sober.some(l => l.part.id === mark.id));
});

test('the six real arsenal models expose only their own native views and retain exact bytes', async () => {
  assert.equal(arms.entries.length, 6);
  for (const rawEntry of arms.entries) {
    const entry = m.producedArsenalById(rawEntry.id); assert.ok(entry, rawEntry.id);
    const chosen = m.selectedProducedArsenal({ producedArsenalSelections: { [entry.binding.id]: entry.id } }, entry.binding.id);
    assert.equal(chosen.id, entry.id);
    for (const visual of entry.visuals) {
      const bytes = await readFile(resolve(root, 'public', '.' + visual.src));
      assert.equal(bytes.length, visual.bytes);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), visual.sha256);
      assert.ok(m.validUserHunterSourceRectV1(visual.sourceRect));
      const fit = m.producedArsenalRigPlacement(visual), r = visual.sourceRect;
      const grip = m.transformPoint(fit.registration, { x: fit.placement.x + (visual.pivot.x - r.x) * fit.scale,
        y: fit.placement.y + (visual.pivot.y - r.y) * fit.scale });
      assert.ok(Math.abs(grip.x - visual.registration.rigPivot.x) < 1e-8);
      assert.ok(Math.abs(grip.y - visual.registration.rigPivot.y) < 1e-8);
    }
  }
  assert.equal(m.producedArsenalById('spiderman-hunter-01-wristblades').visuals.filter(v => v.role === 'component').length, 2);
});

test('the real DOM rig uses source viewports for selected parts instead of whole atlas sheets', () => {
  const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance: appearance('spiderman-skinner'),
    armorId: 'hunter', weaponIds: [], gearIds: [], pose: 'idle', phase: 0, size: 256 }));
  assert.ok([...html.matchAll(/data-user-source-rect-v1=/g)].length >= 25);
  assert.match(html, /skinner-head-corrected\.png/);
  assert.doesNotMatch(html, /data-user-variant-error/);
});

test('complete static wristblade housings replace borrowed gauntlets only while deployed', () => {
  for (const id of ['spiderman-hunter-01-wristblades', 'spiderman-skinner-wristblade']) {
    const entry = m.producedArsenalById(id), visual = entry.visuals.find(v => v.role === 'main');
    assert.equal(visual.includesHousing, true);
    assert.equal(m.producedArsenalWristbladeReplacesGauntlet(visual, 0), false);
    assert.equal(m.producedArsenalWristbladeReplacesGauntlet(visual, .5), true);
    assert.equal(m.producedArsenalWristbladeReplacesGauntlet(visual, 1), true);
    assert.deepEqual(m.producedArsenalWristbladeRegistration(visual, 'classic', 0),
      m.producedArsenalWristbladeRegistration(visual, 'classic', 1));
    for (const loose of entry.visuals.filter(v => v.role === 'component'))
      assert.equal(m.producedArsenalWristbladeReplacesGauntlet(loose, 1), false);
    const selected = { ...appearance('spiderman-hunter-02'), producedArsenalSelections: { wristblades: id } };
    const render = bladesExtended => renderToStaticMarkup(createElement(m.HunterRigPreview, {
      appearance: selected, armorId: 'hunter', weaponIds: ['wristblades'], bladesExtended, size: 256,
    }));
    assert.match(render(false), /data-rig-placement="user-variant-gauntlet-back"/);
    assert.doesNotMatch(render(true), /data-rig-placement="user-variant-gauntlet-back"/);
    assert.match(render(true), /data-rig-placement="user-variant-gauntlet-front"/);
  }
  const invalid = structuredClone(arms);
  invalid.assets.find(v => v.id === 'spiderman-skinner-sword').includesHousing = true;
  assert.equal(m.compileProducedArsenalCatalogue(invalid).entries.some(e => e.id === 'spiderman-skinner-sword'), false);
});

test('Homeworld DOM and foot or mounted Canvas respect reduced gore without dropping anatomy', () => {
  let selected = appearance('spiderman-skinner');
  selected = m.selectUserHunterPart(selected, 'face-cover', 'spiderman-skinner-human-face-cover');
  selected = m.selectUserHunterPart(selected, 'mask', 'spiderman-skinner-human-face-biomask');
  selected = m.selectUserHunterPart(selected, 'chest-accent', 'spiderman-skinner-chest-accent');
  const frame = m.solveHunterRig({ pose: 'idle', facing: -1, phase: 0 });
  const visual = { appearance: selected, armorId: 'hunter', weaponIds: [], reducedGore: true };
  for (const mounted of [false, true]) {
    const normal = m.traversalAvatarLayersV246({ ...visual, reducedGore: false }, frame, mounted);
    const sober = m.traversalAvatarLayersV246(visual, frame, mounted);
    assert.equal(normal.filter(l => l.userPart?.goreLevel === 'explicit').length, 3);
    assert.equal(sober.filter(l => l.userPart?.goreLevel === 'explicit').length, 0);
    assert.equal(sober.filter(l => l.userPart && !l.userPart.removable).length, 15);
  }
  const render = reducedGore => renderToStaticMarkup(createElement(m.HomeworldModularHunter, {
    appearance: selected, morphId: selected.bodyMorphId, dreadStyleId: selected.dreadStyleId,
    showArmor: true, weaponIds: [], animated: true, reducedGore,
  }));
  assert.match(render(false), /human-face-mask-v2\.png/);
  assert.doesNotMatch(render(true), /human-face-(?:mask|biomask)-v2\.png|skinner-face-pelt-torso\.png/);
  assert.match(render(true), /skinner-head-corrected\.png/);
});

test('browser: DOM, hunting cutouts and Homeworld traversal share atlas cells, pigments and mirrored poses',
  { skip: !process.env.CHROMIUM_PATH }, async () => {
    const { chromium } = await import('playwright-core');
    const body = await build({ stdin: { resolveDir: root, loader: 'tsx', contents: `
import React from'react';import{createRoot}from'react-dom/client';import{flushSync}from'react-dom';
import{HunterRigPreview}from'./app/game/HunterRigPreview';import{defaultSave}from'./app/game/save';
import{selectUserHunterVariant,userHunterVariantLayers}from'./app/game/userHunterVariants';
import{drawPaintedUserHunterLayerV251}from'./app/game/userHunterPartCanvasV251';
import{drawUserHunterFaceV264}from'./app/game/userHunterFaceCanvasV264';import{sampleYautjaFaceV267}from'./app/game/facialPerformanceV267';
import{drawTraversalAvatarV246}from'./app/game/homeworldTraversalAvatarV246';import{solveHunterRig}from'./app/game/hunterRig';
const base=defaultSave('2026-12-11T00:00:00.000Z'),root=createRoot(document.getElementById('dom')),cache=new Map;
window.qa={async draw(id,paint=false,facing=1){const appearance={...selectUserHunterVariant(base.appearance,id),piecesV146:paint?{skin:{primary:'#3f759e',secondary:null,accent:null,light:null}}:{},chromaticsV113:undefined,skinPatternIdV146:paint?'spots':null};const frame=solveHunterRig({pose:'run',facing,phase:.34,speed:240});
flushSync(()=>root.render(<HunterRigPreview appearance={appearance} armorId="hunter" weaponIds={[]} gearIds={[]} size={256} pose="run" facing={facing} phase={.34} speed={240}/>));
const a=document.getElementById('hunt'),b=document.getElementById('travel'),ga=a.getContext('2d'),gb=b.getContext('2d');ga.clearRect(0,0,256,384);gb.clearRect(0,0,256,384);
const layers=userHunterVariantLayers(appearance,frame),mask=layers.some(layer=>layer.part.slot==='mask');
const neutral=sampleYautjaFaceV267({morph:appearance.bodyMorphId,now:1}),face=mask?{...neutral,jawOpen:0,throatCompression:0,mandibles:{upperLeft:0,upperRight:0,lowerLeft:0,lowerRight:0}}:neutral;
for(const layer of layers){let image=cache.get(layer.part.src);if(!image){image=new Image;image.src=layer.part.src;await image.decode();cache.set(layer.part.src,image)}
if(layer.part.slot==='head')drawUserHunterFaceV264(ga,image,layer,appearance,face);else drawPaintedUserHunterLayerV251(ga,image,layer,appearance)}
let result;for(let i=0;i<80;i++){gb.clearRect(0,0,256,384);result=drawTraversalAvatarV246(gb,{appearance,armorId:'hunter',weaponIds:[],gearIds:[]},frame);if(result.ready===result.selected)break;await new Promise(r=>setTimeout(r,20))}
const pa=ga.getImageData(0,0,256,384).data,pb=gb.getImageData(0,0,256,384).data;
return {result,identical:pa.every((v,i)=>v===pb[i]),visible:pa.filter((v,i)=>i%4===3&&v>0).length};}};
` }, bundle: true, platform: 'browser', format: 'iife', jsx: 'automatic', write: false, logLevel: 'silent' });
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-zygote', '--single-process', '--disable-gpu'] });
    try {
      const page = await browser.newPage(); const errors = [], failedRequests = [], consoleErrors = []; page.on('pageerror', e => errors.push(e.message));
      page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
      page.on('response', response => { if (response.status() >= 400) failedRequests.push(new URL(response.url()).pathname); });
      await page.route('http://sprites.test/**', async route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<div id="dom"></div><canvas id="hunt" width="256" height="384"></canvas><canvas id="travel" width="256" height="384"></canvas><script src="/bundle.js"></script>' });
        if (path === '/favicon.ico') return route.fulfill({ status: 204, body: '' });
        if (path === '/bundle.js') return route.fulfill({ contentType: 'application/javascript', body: body.outputFiles[0].text });
        try { return route.fulfill({ contentType: 'image/png', body: await readFile(resolve(root, 'public', '.' + path)) }); }
        catch { return route.fulfill({ status: 404, body: '' }); }
      });
      await page.goto('http://sprites.test/'); await page.waitForFunction(() => window.qa);
      for (const id of ids) for (const facing of [1, -1]) {
        const result = await page.evaluate(([id, facing]) => window.qa.draw(id, false, facing), [id, facing]);
        assert.ok(result.visible > 4000, JSON.stringify({ id, facing, ...result }));
        assert.ok(result.identical, JSON.stringify({ id, facing, ...result }));
      }
      const painted = await page.evaluate(() => window.qa.draw('spiderman-skinner', true, -1));
      assert.ok(painted.identical, JSON.stringify(painted));
      await page.waitForFunction(() => document.querySelectorAll('canvas[data-user-painted-surface-v251="ready"]').length >= 15);
      assert.deepEqual(errors, []); assert.deepEqual(consoleErrors, []); assert.deepEqual(failedRequests, []);
    } finally { await browser.close(); }
  });
