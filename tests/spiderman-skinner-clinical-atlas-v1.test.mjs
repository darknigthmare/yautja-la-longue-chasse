import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// The full production host is compiled. Only browser decoding/Canvas pixels
// are adapted below; no collision, facial or clinical implementation is copied.
const root = new URL('../', import.meta.url).pathname;
const source = await readFile(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
const built = await build({ stdin: { contents: source + `
export { makeGameState, commandHunterBiomaskV1, updateHunterBiomaskV1, createEmptyHunterAssetBank,
  huntBiomaskSourceBoundsV4, huntGroundBiomaskColliderV4, hunterBiomaskAttachmentV1, huntGroundBiomaskFrameV4,
  updateProjectiles, captureCheckpoint, restoreCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, drawHuntBiomaskObjectV1 };
export * from './userHunterVariants';
export * from './userHunterFaceCanvasV264';
export * from './homeworldTraversalAvatarV246';
export * from './playerProstheticsVisualV1';
export * from './systems/playerProstheticsV1';
export * from './hunterRig';
export { sampleYautjaFaceV267 } from './facialPerformanceV267';
export { HunterRigPreview } from './HunterRigPreview';
export { biomaskWorkshopIdentityV2 } from './BiomaskWorkshopPreviewV2';
export { defaultSave } from './save';
export { MISSION_BY_ID } from './data';`, resolveDir: root + 'app/game', loader: 'tsx' },
  bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic', write: false,
  loader: { '.module.css': 'empty' }, logLevel: 'silent' });
const calls = [];
const plain = value => JSON.parse(JSON.stringify(value));
function alphaAt(surface, x, y) {
  if (surface.alpha) return surface.alpha[y * surface.naturalWidth + x] ?? 0;
  const draw = surface.lastDraw;
  if (!draw) return 0;
  const [sx, sy, sw, sh, dx, dy, dw, dh] = draw.rect;
  if (x < dx || y < dy || x >= dx + dw || y >= dy + dh) return 0;
  return alphaAt(draw.image, Math.floor(sx + (x - dx) * sw / dw), Math.floor(sy + (y - dy) * sh / dh));
}
function canvas() {
  const surface = { width: 0, height: 0 };
  const context = new Proxy({ canvas: surface, globalAlpha: 1,
    drawImage(image, ...args) {
      calls.push({ image, args });
      const w = image.naturalWidth ?? image.width, h = image.naturalHeight ?? image.height;
      surface.lastDraw = { image, rect: args.length === 8 ? args : [0, 0, w, h, ...args.slice(0, 2), ...(args.length === 2 ? [w, h] : args.slice(2))] };
    },
    fillRect() { if (context.globalCompositeOperation === 'source-in') surface.neutralMaterial = context.fillStyle; },
    getImageData(x, y, width, height) {
      const data = new Uint8ClampedArray(width * height * 4);
      for (let py = 0; py < height; py++) for (let px = 0; px < width; px++) data[(py * width + px) * 4 + 3] = alphaAt(surface, x + px, y + py);
      return { data, width, height };
    },
  }, { get: (target, key) => key in target ? target[key] : () => {} });
  surface.getContext = () => context;
  return surface;
}
const compiled = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url),
  structuredClone, TextEncoder, TextDecoder, Path2D: class {},
  document: { hidden: false, hasFocus: () => true, createElement(tag) { assert.equal(tag, 'canvas'); return canvas(); } },
  navigator: { getGamepads: () => [] } });
const m = compiled.exports;
const ids = ['spiderman-hunter-01', 'spiderman-hunter-02', 'spiderman-hunter-03', 'spiderman-skinner', 'spiderman-skinner-rat-outfit'];
const owner = '2026-12-11T12:00:00.000Z';
const saved = m.defaultSave(owner);
const appearanceFor = id => ({ ...m.selectUserHunterVariant(saved.appearance, id), piecesV146: {}, chromaticsV113: undefined, skinPatternIdV146: null });
const loadout = { armorId: 'hunter', weaponIds: [], gearIds: [] };
const clinicalContext = { ownerCreatedAt: owner, now: '2026-12-11T12:30:00.000Z', clanMarks: 80, isBadBlood: false,
  presence: { kind: 'homeworld-interior', buildingId: 'clan-lodge', pointId: 'medbay-service', inInteractionRange: true } };
function clinical(side) {
  const severe = m.transactPlayerProstheticsV1(null, clinicalContext, { id: 'mode', expectedRevision: 0, action: 'set-mode', mode: 'severe' });
  assert.equal(severe.ok, true);
  const wound = m.recordPlayerSevereInjuryV1(severe.state, owner, { id: 'declared-fixture-' + side, sessionId: 'declared-fixture',
    missionId: 'ruins-ancient-guardian', slot: side, source: 'boss-finisher', severity: 'severed', at: clinicalContext.now },
    { confirmedSevere: true, protectedEncounter: false });
  assert.equal(wound.ok, true);
  const repair = m.transactPlayerProstheticsV1(wound.state, clinicalContext,
    { id: 'restore', expectedRevision: wound.state.revision, action: 'restore', slot: side });
  assert.equal(repair.ok, true);
  return { missing: m.playerProstheticsVisualV1(wound.state, owner), repaired: m.playerProstheticsVisualV1(repair.state, owner) };
}

test('all five atlas heads survive the real facial compositor with exactly their own crop', () => {
  for (const id of ids) {
    const appearance = appearanceFor(id), frame = m.solveHunterRig({ pose: 'idle', facing: -1, phase: .37 });
    const layer = m.userHunterVariantLayers(appearance, frame, false).find(layer => layer.part.slot === 'head');
    const rect = layer.part.sourceRect, image = { naturalWidth: rect.imageWidth, naturalHeight: rect.imageHeight };
    const sample = { ...m.sampleYautjaFaceV267({ morph: appearance.bodyMorphId, now: 1 }), jawOpen: .3 };
    const output = canvas().getContext('2d'); calls.length = 0;
    assert.equal(m.drawUserHunterFaceV264(output, image, layer, appearance, sample), true, id);
    assert.ok(calls.some(call => call.image === image && JSON.stringify(call.args) === JSON.stringify(
      [rect.x, rect.y, rect.width, rect.height, 0, 0, rect.width, rect.height])), id + ': the head cell is selected before facial UVs');
    assert.equal(calls.at(-1).args.length, 4, 'the composed surface must not be cropped against the original atlas again');
    assert.notEqual(calls.at(-1).image, image, 'facial composition is actually used');
    const before = calls.length;
    assert.equal(m.drawUserHunterFaceV264(output, { ...image, naturalWidth: image.naturalWidth - 1 }, layer, appearance, sample), false);
    assert.equal(calls.length, before, 'a mismatched source cannot draw a full-atlas fallback');
  }
});

test('normal and bare DOM/traversal views retain the same source cells and selected identities', () => {
  for (const id of ids) for (const inspectionMode of [undefined, 'biomask']) {
    const appearance = appearanceFor(id), frame = m.solveHunterRig({ pose: 'run', facing: -1, phase: .37 });
    const layers = m.traversalAvatarLayersV246({ appearance, ...loadout, inspectionMode }, frame);
    const head = layers.find(layer => layer.userPartSlot === 'head');
    const selected = m.userHunterVariantParts(appearance, false).find(part => part.slot === 'head');
    assert.deepEqual(plain(head.userPart), plain(selected), id + ': traversal retains the complete head and viewport');
    assert.ok(layers.filter(layer => layer.userPartSlot).every(layer => layer.userPart?.sourceRect), 'no atlas-backed layer loses its viewport');
    const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance, ...loadout, inspectionMode, rigFrame: frame }));
    const rect = selected.sourceRect;
    assert.ok(html.includes('data-rig-slot="user-variant-head" data-user-source-rect-v1="' + [rect.x, rect.y, rect.width, rect.height].join(',') + '"'));
    assert.ok(html.includes(selected.src));
  }
});

test('a missing or rebuilt limb remains owner-specific in every new identity and both mirrored views', () => {
  for (const side of ['left-arm', 'right-arm', 'left-leg', 'right-leg']) {
    const states = clinical(side), bones = side.endsWith('leg') ? m.PLAYER_PROSTHETIC_LEG_BONES_V1[side] : m.PLAYER_PROSTHETIC_ARM_BONES_V1[side];
    for (const id of ids) for (const facing of [-1, 1]) {
      const appearance = appearanceFor(id), frame = m.solveHunterRig({ pose: 'run', facing, phase: .37 });
      const healthy = m.traversalAvatarLayersV246({ appearance, ...loadout }, frame);
      for (const [kind, prostheticsVisualV1] of Object.entries(states)) {
        const before = JSON.stringify(prostheticsVisualV1);
        const layers = m.traversalAvatarLayersV246({ appearance, ...loadout, prostheticsVisualV1 }, frame);
        const affected = layers.filter(layer => bones.includes(layer.bone));
        assert.equal(affected.filter(layer => layer.prosthesisSide === side).length, kind === 'missing' ? 0 : 3, `${id}/${side}/${kind}/${facing}`);
        if (kind === 'missing') assert.equal(affected.length, 0, 'a missing limb also removes its equipment');
        else assert.ok(affected.every(layer => layer.prosthesisSide === side || !m.USER_HUNTER_BODY_SLOTS.includes(layer.userPartSlot)), 'organic anatomy cannot overlay the three reconstructed segments');
        assert.deepEqual(plain(layers.filter(layer => !bones.includes(layer.bone))), plain(healthy.filter(layer => !bones.includes(layer.bone))));
        assert.equal(JSON.stringify(prostheticsVisualV1), before);
        const html = renderToStaticMarkup(createElement(m.HunterRigPreview, { appearance, ...loadout, rigFrame: frame, prostheticsVisualV1 }));
        const attribute = side.endsWith('leg') ? 'data-prosthesis-leg' : 'data-prosthesis-arm';
        assert.equal((html.match(new RegExp(attribute + '="' + side + '"', 'g')) ?? []).length, kind === 'missing' ? 0 : 3);
      }
      assert.deepEqual(plain(m.traversalAvatarLayersV246({ appearance, ...loadout }, frame)), plain(healthy), 'another actor retains its organic anatomy');
    }
  }
});

test('atlas alpha measurement isolates the selected mask and cannot reuse a neighboring cell', () => {
  const alpha = new Uint8Array(64); for (const [x, y] of [[2, 2], [3, 2], [2, 3], [3, 3], [7, 7]]) alpha[y * 8 + x] = 255;
  const image = { src: 'synthetic-alpha-atlas', complete: true, naturalWidth: 8, naturalHeight: 8, alpha };
  const rect = { x: 2, y: 2, width: 2, height: 2, imageWidth: 8, imageHeight: 8 };
  assert.deepEqual(plain(m.huntBiomaskSourceBoundsV4(image)), { x: 2, y: 2, width: 6, height: 6 });
  assert.deepEqual(plain(m.huntBiomaskSourceBoundsV4(image, rect)), { x: 0, y: 0, width: 2, height: 2 });
  assert.equal(m.huntBiomaskSourceBoundsV4(image, { ...rect, x: 4, y: 4 }), null);
  assert.equal(m.huntBiomaskSourceBoundsV4({ ...image, naturalWidth: 9 }, rect), null);
  assert.equal(m.huntBiomaskSourceBoundsV4({ ...image, complete: false }, rect), null);
});

test('the actual ground host crops the selected mask before collision, damage and checkpoint restore', () => {
  const appearance = appearanceFor('spiderman-hunter-01'), part = m.userHunterVariantParts(appearance).find(p => p.slot === 'mask');
  const rect = part.sourceRect, alpha = new Uint8Array(rect.imageWidth * rect.imageHeight);
  // Synthetic alpha has unrelated pixels outside the real selected viewport.
  for (let y = rect.y + 2; y < rect.y + rect.height - 2; y++) for (let x = rect.x + 2; x < rect.x + rect.width - 2; x++) alpha[y * rect.imageWidth + x] = 255;
  alpha[0] = 255; alpha[alpha.length - 1] = 255;
  const image = { src: part.src, complete: true, naturalWidth: rect.imageWidth, naturalHeight: rect.imageHeight, alpha };
  const mission = m.MISSION_BY_ID['jungle-vey'];
  const create = () => {
    const state = m.makeGameState(mission, saved.loadout, saved.inventory, 'hunter', appearance, false, false, 0, saved.exploration);
    state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] }; state.enemies = []; state.boss.active = false;
    state.insertion.patrolIds = []; state.insertion.alertedIds = []; state.insertion.companions = []; state.paused = false;
    return state;
  };
  const state = create(); assert.equal(m.commandHunterBiomaskV1(state, { type: 'drop' }), true); state.elapsed += 2;
  m.updateHunterBiomaskV1(state, { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set() }, 2);
  const assets = m.createEmptyHunterAssetBank(); assets.hunterUserVariants[part.id] = image;
  const collider = m.huntGroundBiomaskColliderV4(state, assets); assert.ok(collider);
  const p = part.placement;
  assert.deepEqual(plain(collider.sourceBounds), { x: p.x + 2 / rect.width * p.width, y: p.y + 2 / rect.height * p.height,
    width: (rect.width - 4) / rect.width * p.width, height: (rect.height - 4) / rect.height * p.height });
  const centre = { x: collider.bounds.x + collider.bounds.width / 2, y: collider.bounds.y + collider.bounds.height / 2 };
  state.player.x = centre.x + 400;
  state.projectiles = [{ id: 'atlas-mask-contact', x: centre.x - 100, y: centre.y, velocityX: 4000, velocityY: 0,
    radius: 2, life: 1, damage: 17, hostile: true, coverGraceSeconds: 0, recovery: 'none', maxTargetHits: 1 }];
  m.updateProjectiles(state, mission, .05, assets);
  assert.equal(state.player.biomaskV1.maskId, part.id); assert.equal(state.player.biomaskV1.condition, 83);
  const decoded = m.deserializeActiveHuntCheckpoint(m.serializeActiveHuntCheckpoint(m.captureCheckpoint(state, 'resume'), 0));
  assert.ok(decoded); const restored = m.restoreCheckpoint(create(), decoded.checkpoint, 'resume');
  assert.deepEqual(plain(restored.player.biomaskV1), plain(state.player.biomaskV1));
  assert.deepEqual(plain(m.huntGroundBiomaskColliderV4(restored, assets)), plain(collider));
  const identity = m.biomaskWorkshopIdentityV2(part.id);
  assert.equal(identity.source, part.src); assert.deepEqual(plain(identity.sourceRect), plain(rect));
});


test('gore reduction keeps only the same ground mask alpha while its collider and saved identity stay unchanged', () => {
  let appearance = appearanceFor('spiderman-skinner');
  appearance = m.selectUserHunterPart(appearance, 'mask', 'spiderman-skinner-human-face-biomask');
  const part = m.userHunterVariantParts(appearance).find(p => p.slot === 'mask');
  assert.equal(part.goreLevel, 'explicit');
  const rect = part.sourceRect, alpha = new Uint8Array(rect.imageWidth * rect.imageHeight);
  for (let y = rect.y + 3; y < rect.y + rect.height - 3; y++) for (let x = rect.x + 3; x < rect.x + rect.width - 3; x++) alpha[y * rect.imageWidth + x] = 128;
  const image = { src: part.src, complete: true, naturalWidth: rect.imageWidth, naturalHeight: rect.imageHeight, alpha };
  const state = m.makeGameState(m.MISSION_BY_ID['jungle-vey'], saved.loadout, saved.inventory, 'hunter', appearance, false, false, 0, saved.exploration);
  state.paused = false;
  assert.equal(m.commandHunterBiomaskV1(state, { type: 'drop' }), true); state.elapsed += 2;
  m.updateHunterBiomaskV1(state, { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set() }, 2);
  const assets = m.createEmptyHunterAssetBank(); assets.hunterUserVariants[part.id] = image;
  const frame = m.huntGroundBiomaskFrameV4(state, appearance), collider = m.huntGroundBiomaskColliderV4(state, assets);
  assert.ok(collider); const before = JSON.stringify(state.player.biomaskV1);
  const normal = canvas(), sober = canvas();
  m.drawHuntBiomaskObjectV1(normal.getContext('2d'), state, appearance, assets, frame, collider.matrix);
  state.reducedGore = true;
  m.drawHuntBiomaskObjectV1(sober.getContext('2d'), state, appearance, assets, frame, collider.matrix);
  assert.equal(sober.lastDraw.image.neutralMaterial, '#514b42', 'the source RGB is entirely covered by the existing neutral material');
  assert.notEqual(sober.lastDraw.image, image);
  assert.deepEqual(sober.lastDraw.rect.slice(2), normal.lastDraw.rect.slice(2), 'same viewport dimensions and placement after the crop');
  for (const [x, y] of [[0, 0], [rect.width / 2 | 0, rect.height / 2 | 0], [rect.width - 1, rect.height - 1]])
    assert.equal(alphaAt(sober.lastDraw.image, x, y), alpha[(rect.y + y) * rect.imageWidth + rect.x + x], 'source alpha is retained');
  assert.deepEqual(plain(m.huntGroundBiomaskColliderV4(state, assets)), plain(collider));
  assert.equal(JSON.stringify(state.player.biomaskV1), before, 'identity, condition, location and recovery state do not change');
});
