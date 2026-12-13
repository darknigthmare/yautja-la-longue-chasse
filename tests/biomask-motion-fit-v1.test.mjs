import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { build, transform } from 'esbuild';
import ts from 'typescript';

const root = new URL('../', import.meta.url).pathname;
const bundle = await build({
  stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/hunterVisuals';
export * from './app/game/hunterRig';
export * from './app/game/hunterLaserOptics';
export * from './app/game/hunterMaskEyes';
export * from './app/game/userHunterVariants';
export * from './app/game/biomaskFitProfilesV1';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/pitPersonalFighterArt';
export * from './app/game/pitPersonalFighterRenderingV147';
export * from './app/game/pitFighterAnimation';
export { createPitCombatState, stepPitCombat } from './app/game/systems/pitCombat';
export { normalizeYautjaEffectsPreferences, yautjaMaskHasLensesV267 } from './app/game/biomaskStealthEffectsV267';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
});
const loaded = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const bind = m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
const loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
const poses = ['idle', 'walk', 'run', 'mounted', 'jump', 'fall', 'climb', 'extract'];
const phases = Array.from({ length: 25 }, (_, i) => i / 24);
const nativeLook = (bodyMorphId = 'super', headStyleId = 'reference', biomaskId = 'jungle') =>
  m.pitPersonalAppearance({ bodyMorphId, headStyleId, biomaskId, trophyAdornmentId: 'none' });
const correction = { ...m.DEFAULT_BIOMASK_FIT_V1, offsetX: 6, offsetY: -4,
  scaleX: 1.12, scaleY: .94, rotationDeg: 11, pivotU: .28, pivotV: .6, depthOffset: -8 };
const fitted = a => {
  const fit = a.userVariant ? m.userHunterBiomaskFitV1(a) : m.hunterMaskFitV1(a);
  assert.ok(fit);
  return { ...a, biomaskFitsV1: { ...a.biomaskFitsV1, [fit.key]: { ...correction } } };
};
const inspect = (appearance, frame, maskWorn = true, extra = {}) =>
  m.traversalAvatarLayersV246({ appearance, ...loadout, inspectionMode: 'biomask', maskWorn, ...extra }, frame);
const findMask = rows => rows.find(row => row.id === 'biomask' || row.userPartSlot === 'mask');
const nearPoint = (actual, expected, label = '') => {
  assert.ok(Number.isFinite(actual.x) && Number.isFinite(actual.y), label + ' finite point');
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-7,
    `${label}: (${actual.x}, ${actual.y}) != (${expected.x}, ${expected.y})`);
};
const nearMatrix = (actual, expected, label = '') => {
  for (const point of [{ x: 0, y: 0 }, { x: 256, y: 0 }, { x: 0, y: 384 }])
    nearPoint(m.transformPoint(actual, point), m.transformPoint(expected, point), label);
};
function* cycleFrames() {
  for (const facing of [-1, 1]) for (const pose of poses) for (const phase of phases) {
    yield { label: `${pose}/${facing}/${phase}`, frame: m.solveHunterRig({ pose, facing, phase,
      extractionProgress: phase, speed: pose === 'walk' ? 65 : 210, verticalVelocity: 650,
      worldX: 213, worldY: -47, scale: .8 }) };
  }
}
const assertBare = rows => {
  assert.equal(rows.filter(row => row.id.startsWith('body-') || row.userPartSlot && row.userPartSlot !== 'mask').length, 15);
  assert.ok(rows.every(row => row.id.startsWith('body-') || row.id === 'biomask'
    || m.USER_HUNTER_BODY_SLOTS.includes(row.userPartSlot) || row.userPartSlot === 'mask'));
};

test('temporary removal reveals the native source head and restores exactly the same fit without editing the look', () => {
  for (const morph of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) {
    for (const style of ['reference', 'legacy-clan']) for (const mask of ['jungle', 'feral']) {
      const a = fitted(nativeLook(morph, style, mask)), before = JSON.stringify(a);
      for (const inspectionMode of [undefined, 'biomask']) {
        const visual = { appearance: a, ...loadout, inspectionMode };
        const equipped = m.traversalAvatarLayersV246(visual, bind);
        const removed = m.traversalAvatarLayersV246({ ...visual, maskWorn: false }, bind);
        assert.ok(findMask(equipped)); assert.equal(findMask(removed), undefined);
        assert.equal(removed.find(row => row.id === 'body-head').src, m.hunterBodyPartPath(morph, 'head', style));
        assert.equal(equipped.find(row => row.id === 'body-head').src, m.hunterBodyPartPath(morph, 'head', style, mask));
        assert.deepEqual(m.traversalAvatarLayersV246({ ...visual, maskWorn: true }, bind), equipped);
      }
      assert.equal(JSON.stringify(a), before, 'Temporary visibility cannot reset a fit or saved equipment.');
    }
  }
});

test('temporary modular removal preserves the selected anatomy, overrides and correction', () => {
  const a = fitted({ ...nativeLook(), userVariant: { variantId: 'observations-spiked-tail',
    partOverrides: { head: 'observations-hornhead-head', mask: 'observations-bone-crown-mask' } } });
  const before = JSON.stringify(a);
  for (const inspectionMode of [undefined, 'biomask']) {
    const on = m.traversalAvatarLayersV246({ appearance: a, ...loadout, inspectionMode }, bind);
    const off = m.traversalAvatarLayersV246({ appearance: a, ...loadout, inspectionMode, maskWorn: false }, bind);
    assert.ok(findMask(on)); assert.equal(findMask(off), undefined);
    assert.deepEqual(off, on.filter(row => row.userPartSlot !== 'mask'));
    assert.equal(off.find(row => row.userPartSlot === 'head').id, 'observations-hornhead-head');
  }
  assert.equal(JSON.stringify(a), before);
});

test('native masks, measured lens points and laser origins stay in head space over complete locomotion and action cycles', () => {
  let samples = 0;
  for (const morph of ['classic', 'elder', 'super', 'feral', 'huntress', 'young']) for (const style of ['reference', 'legacy-clan']) {
    const a = fitted(nativeLook(morph, style)), localMask = findMask(inspect(a, bind));
    const localPorts = m.hunterLaserEmitter(bind, a.biomaskId, morph, style, a.biomaskFitsV1);
    const lensPoints = m.hunterMaskEyePolygons(a.biomaskId, localMask.placement).flat();
    assert.ok(lensPoints.length);
    for (const { frame, label } of cycleFrames()) {
      const layers = inspect(a, frame), mask = findMask(layers), head = layers.find(row => row.id === 'body-head');
      assertBare(layers);
      const inverseHead = m.invertAffine(head.matrix);
      nearMatrix(m.multiplyAffine(inverseHead, mask.matrix), localMask.matrix, `${morph}/${style}/${label}`);
      const ports = m.hunterLaserEmitter(frame, a.biomaskId, morph, style, a.biomaskFitsV1);
      ports.forEach((point, i) => nearPoint(m.transformPoint(inverseHead, point), localPorts[i], label + '/laser'));
      for (const point of lensPoints) nearPoint(m.transformPoint(inverseHead, m.transformPoint(mask.matrix, point)),
        m.transformPoint(localMask.matrix, point), label + '/lens');
      assert.equal(Math.sign(mask.matrix.a * mask.matrix.d - mask.matrix.b * mask.matrix.c), frame.facing);
      samples++;
    }
  }
  assert.equal(samples, 4800, '6 bodies × 2 head styles × 8 poses × 2 facings × 25 phases');
});

test('three modular head/body/mask combinations keep their independent source registrations through every cycle phase', () => {
  const looks = [
    { variantId: 'observations-spiked-tail', partOverrides: {} },
    { variantId: 'observations-hornhead', partOverrides: {} },
    { variantId: 'observations-bone-crown', partOverrides: {
      head: 'observations-hornhead-head', mask: 'observations-spiked-tail-mask' } },
  ];
  let samples = 0;
  for (const userVariant of looks) {
    const a = fitted({ ...nativeLook(), userVariant }), local = inspect(a, bind);
    const localMask = findMask(local), localHead = local.find(row => row.userPartSlot === 'head');
    const localRelative = m.multiplyAffine(m.invertAffine(localHead.matrix), localMask.matrix);
    const before = JSON.stringify(a);
    for (const { frame, label } of cycleFrames()) {
      const rows = inspect(a, frame), mask = findMask(rows), head = rows.find(row => row.userPartSlot === 'head');
      assertBare(rows);
      assert.equal(mask.src, localMask.src); assert.equal(head.src, localHead.src);
      nearMatrix(m.multiplyAffine(m.invertAffine(head.matrix), mask.matrix), localRelative, label);
      samples++;
    }
    assert.equal(JSON.stringify(a), before);
  }
  assert.equal(samples, 1200);
});

test('THE PIT real combat ticks preserve fitted head attachment through startup, active, recovery and jumping', () => {
  const looks = [fitted(nativeLook()), fitted({ ...nativeLook(), userVariant: {
    variantId: 'observations-spiked-tail', partOverrides: { head: 'observations-hornhead-head' } } })];
  const seen = new Set(); let samples = 0;
  for (const appearance of looks) {
    const plan = m.getPitPersonalFighterArtPlan(appearance, { ...loadout, weaponIds: [], gearIds: [] });
    const bank = { plan, supports: new Map() };
    const maskId = plan.layers.find(layer => layer.id === 'mask' || layer.part?.slot === 'mask').id;
    for (const facing of [-1, 1]) for (const input of [{ attack: 'light' }, { attack: 'medium' }, { attack: 'heavy' }, { attack: 'technique' }, { throw: true }, { jump: true }]) {
      let state = m.createPitCombatState('jungle-hunter', 'berserker');
      state.fighters[0].x = facing > 0 ? 300 : 1100; state.fighters[1].x = facing > 0 ? 1100 : 300;
      state.fighters[0].facing = facing; state.fighters[1].facing = -facing;
      for (let tick = 0; tick < 100; tick++) {
        state = m.stepPitCombat(state, [tick === 0 ? input : {}, {}]);
        const before = JSON.stringify(state), fighter = state.fighters[0];
        const pose = m.resolvePitPersonalFighterPose(bank, fighter, state.frame, appearance);
        const bare = inspect(appearance, pose.frame);
        assertBare(bare);
        nearMatrix(pose.matrices.get(maskId), findMask(bare).matrix, `PIT/${pose.motion}/${tick}`);
        assert.equal(JSON.stringify(state), before, 'Presentation must not mutate combat.');
        seen.add(pose.motion); samples++;
      }
    }
  }
  for (const motion of ['light-startup', 'light-active', 'light-recovery', 'medium-active', 'heavy-active', 'jump', 'fall'])
    assert.ok(seen.has(motion), `Actual simulation reached ${motion}.`);
  assert.equal(samples, 2400);
});

test('THE PIT guard, impact and fall presentations carry the same mask through the entire sampled fall', () => {
  const looks = [fitted(nativeLook()), fitted({ ...nativeLook(), userVariant: {
    variantId: 'observations-spiked-tail', partOverrides: { head: 'observations-hornhead-head' } } })];
  const cases = [
    ['guard-high', { guard: 'high' }], ['guard-low', { guard: 'low', crouching: true }],
    ['blockstun-high', { phase: 'blockstun', guard: 'high' }], ['blockstun-low', { phase: 'blockstun', guard: 'low' }],
    ['hitstun', { phase: 'hitstun', comboLastHitFrame: 0 }],
    ['knockdown', { phase: 'knockdown', knockdownFrames: 30, comboLastHitFrame: 0 }],
    ['ko', { health: 0, comboLastHitFrame: 0 }],
  ];
  let samples = 0;
  for (const appearance of looks) {
    const plan = m.getPitPersonalFighterArtPlan(appearance, { ...loadout, weaponIds: [], gearIds: [] });
    const bank = { plan, supports: new Map() };
    const maskId = plan.layers.find(layer => layer.id === 'mask' || layer.part?.slot === 'mask').id;
    for (const facing of [-1, 1]) for (const [motion, fields] of cases) for (let tick = 0; tick <= 24; tick++) {
      const state = m.createPitCombatState('jungle-hunter', 'berserker');
      Object.assign(state.fighters[0], fields, { facing });
      const before = JSON.stringify(state);
      const pose = m.resolvePitPersonalFighterPose(bank, state.fighters[0], tick, appearance);
      assert.equal(pose.motion, motion);
      const bare = inspect(appearance, pose.frame);
      assertBare(bare);
      nearMatrix(pose.matrices.get(maskId), findMask(bare).matrix, `PIT/${motion}/${tick}`);
      assert.equal(JSON.stringify(state), before);
      samples++;
    }
  }
  assert.equal(samples, 700);
});

// Exercise the real private drawing functions, extracted as AST nodes, with a
// recording context. No stub anatomy or generated artwork is involved.
const huntSource = await readFile(new URL('../app/game/HuntCanvas.tsx', import.meta.url), 'utf8');
const huntAst = ts.createSourceFile('HuntCanvas.tsx', huntSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
async function privateFunction(name, dependencies) {
  const node = huntAst.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(node, name);
  const compiled = await transform(node.getText(huntAst), { loader: 'ts', format: 'cjs', target: 'es2022' });
  return new Function(...Object.keys(dependencies), compiled.code + `\nreturn ${name};`)(...Object.values(dependencies));
}

test('native emissive optics refuse a latent native mask ID on a modular shell and remain silent when removed', async () => {
  const calls = [];
  const draw = await privateFunction('drawHuntMaskLenses', {
    ...m, HUNTER_BIND_FRAME: bind, sampleHunterMask: () => { calls.push('sample'); return .7; },
    applyAffine: (_context, matrix) => calls.push({ matrix }),
    withVisionSignature: (_context, _signature, callback) => callback(),
    drawHunterMaskEyes: (_context, options) => { calls.push(options); return true; },
  });
  const context = { save() {}, restore() {} }, state = { player: { maskOn: true, aiming: true }, elapsed: 2, scanPulse: 0 };
  const appearance = fitted(nativeLook());
  const frame = m.solveHunterRig({ pose: 'run', phase: .73, facing: -1 });
  const expected = m.hunterMaskMatrixV1(appearance, m.relativeBoneMatrix(frame, bind, 'head'));
  assert.equal(draw(context, state, appearance, frame, false), .7);
  nearMatrix(calls.find(call => call.matrix).matrix, expected);
  const count = calls.length;
  assert.equal(draw(context, state, { ...appearance, userVariant: { variantId: 'observations-spiked-tail', partOverrides: {} } }, frame, false), 0);
  assert.equal(draw(context, { ...state, player: { ...state.player, maskOn: false } }, appearance, frame, false), 0);
  assert.equal(draw(context, state, { ...appearance, biomaskId: 'feral' }, frame, false), 0);
  assert.equal(calls.length, count, 'Unregistered or unworn shells cannot sample or draw native lenses.');
});

test('laser drawing accepts the exact rendered frame instead of resolving a second pose', async () => {
  const observed = [];
  const source = huntAst.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'drawAimAssist').getText(huntAst);
  // The reticle draws into a recording context; the actual native laser block
  // receives the already resolved visible skeleton.
  const context = new Proxy({}, { get: (_target, key) => key === 'canvas' ? {} : (...args) => observed.push([key, ...args]), set: () => true });
  const draw = await privateFunction('drawAimAssist', {
    ...m, equippedWeapon: () => ({ id: 'bow' }), hunterLaserHex: () => '#f00',
    weaponModelChargeRatio: () => 0, selectedProducedArsenal: () => undefined,
    solvePlayerRigFrame: () => { throw new Error('A second skeleton must not be resolved.'); },
    hunterLaserEmitter: (frame, ...args) => { observed.push(['frame', frame]); return m.hunterLaserEmitter(frame, ...args); },
  });
  const appearance = fitted(nativeLook()), frame = m.solveHunterRig({ pose: 'mounted', phase: .7, facing: -1, worldY: -114 });
  const state = { player: { aiming: true, aimPoint: { x: 10, y: 20 }, activeWeaponSlot: 0, maskOn: true, facing: -1 } };
  const before = JSON.stringify(state);
  draw(context, state, { weaponIds: ['bow'] }, appearance, frame);
  assert.equal(observed.find(row => row[0] === 'frame')?.[1], frame);
  assert.equal(JSON.stringify(state), before);
  assert.match(source, /renderedRigFrame\s*\?\?\s*solvePlayerRigFrame/);
});
