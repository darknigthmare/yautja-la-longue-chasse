import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './systems/huntFieldworkPresentationV281';
export * from './systems/huntFieldworkPresentationV282';
export * from './systems/huntTrophyVictoryV282';
export * from './systems/huntAnatomyPoseV282';
export { solveHunterRig, transformPoint } from './hunterRig';
export { USER_HUNTER_VARIANTS, retargetUserHunterRigFrame, selectUserHunterVariant } from './userHunterVariants';
export { defaultSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const r = compiled.exports, save = r.defaultSave('2026-12-10T00:00:00.000Z');
const variants = [{ id: 'native' }, ...r.USER_HUNTER_VARIANTS.filter(v => v.bindPoints)];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
const near = (a, b, label, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, `${label}: ${a} expected ${b}`);
const limbPairs = [['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
  ['armBackUpper', 'armBackLower'], ['armBackLower', 'handBack'], ['legFrontUpper', 'legFrontLower'],
  ['legFrontLower', 'footFront'], ['legBackUpper', 'legBackLower'], ['legBackLower', 'footBack']];
function fixture(variant = variants[0], facing = 1) {
  const appearance = variant.id === 'native' ? save.appearance : r.selectUserHunterVariant(save.appearance, variant.id);
  const retarget = variant.id === 'native' ? frame => frame : frame => r.retargetUserHunterRigFrame(appearance, frame);
  const player = { x: 300, y: 508, width: 76, height: 116, grounded: true, climbing: false };
  const corpse = { x: 338 + facing * 30, y: 624, width: 70, height: 40 };
  const input = { pose: 'idle', phase: 0, facing, worldX: 210, worldY: 258, scale: 116 / 384 };
  return { player, corpse, input, retarget, standing: retarget(r.solveHunterRig(input)) };
}
function work(f, progress, action = 'harvest-head', method = 'careful', index = 0, extra = {}) {
  return r.describeHuntFieldWorkV281({ player: f.player, corpse: f.corpse, action, elapsed: progress * 7.14, duration: 7.14 },
    { methodV281: method, techniqueV281: `${action.replace('harvest-', '')}-${method}-${index}`, ...extra });
}
function resolve(f, current) { return r.resolveHuntFieldWorkPoseV282(f.input, current, f.retarget); }
function anatomy(frame, f, label) {
  for (const foot of ['footFront', 'footBack']) for (const component of ['a', 'b', 'c', 'd', 'e', 'f'])
    near(frame.bones[foot][component], f.standing.bones[foot][component], `${label} ${foot}.${component}`);
  for (const [a, b] of limbPairs) near(distance(point(frame, a), point(frame, b)),
    distance(point(f.standing, a), point(f.standing, b)), `${label} ${a}/${b}`);
  assert.equal(f.retarget(frame), frame, `${label}: anatomy map not applied twice`);
}
const context = { x: 300, y: 508, facing: 1, health: 100, damage: 0, grounded: true };
function receipt(id = 'receipt-test-0', shape = 'head') {
  return { accepted: true, receiptId: id, specimenId: `specimen:${id}`, sourceId: 'run:corpse:1',
    speciesId: 'human-marine', partId: 'head', shape };
}
function victory(f = fixture(), variant = 'raise', shape = 'head') {
  const before = resolve(f, work(f, 1)).frame;
  const entry = r.captureHuntTrophyVictoryEntryV282(f.input, before, f.retarget);
  let id;
  for (let i = 0; i < 1000; i++) if ((r.selectHuntTrophyVictoryV282(`receipt:${i}`) ?? 'secure') === variant) { id = `receipt:${i}`; break; }
  assert.ok(id, `deterministic receipt for ${variant}`);
  return { before, state: r.beginHuntTrophyVictoryV282(receipt(id, shape), { ...context, facing: f.input.facing }, entry) };
}

test('spine and forearm inspection targets use real retargeted arms, with exact sole and limb invariants', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    for (const action of ['harvest-spine', 'harvest-limb']) for (const method of ['quick', 'careful']) for (const index of [0, 1]) {
      for (const progress of [.79, .91, .98, 1]) {
        const posed = resolve(f, work(f, progress, action, method, index));
        const label = `${variant.id}/${facing}/${action}/${method}/${index}/${progress}`;
        near(distance(posed.frame.anchors.handGrip, posed.work.workPoint), 0, `${label} honest held target`);
        anatomy(posed.frame, f, label);
      }
    }
  }
});

test('new anatomical families have four reproducible gestures and unchanged separation markers', () => {
  const f = fixture();
  for (const family of ['finger', 'ear', 'eye', 'tooth', 'hand', 'mandible', 'claw', 'horn', 'jaw', 'component']) {
    const poses = new Set();
    for (const method of ['quick', 'careful']) for (const index of [0, 1]) {
      const current = work(f, .23, `harvest-${family}`, method, index,
        { anatomySpeciesIdV282: 'source-species', anatomyPartIdV282: family });
      assert.ok(current, `${family} is presented`);
      const posed = resolve(f, current), timing = r.huntFieldWorkTimingV281(current.action, method, current.techniqueV281);
      assert.equal(current.anatomyPartIdV282, family);
      assert.equal(current.anatomySpeciesIdV282, 'source-species');
      assert.equal(timing.releaseProgress, (method === 'quick' ? .44 : .74) + index * (method === 'quick' ? .04 : .02));
      assert.equal(r.huntFieldWorkCueProgressV281(current.action, method, current.techniqueV281).filter(cue => cue.kind === 'release').length,
        1, 'one source release accent for the newly detached part');
      poses.add(JSON.stringify([posed.frame.bones.torso, posed.frame.anchors.handGrip, current.bracePoint]));
      assert.ok(distance(posed.frame.anchors.handGrip, current.workPoint) <= 13, `${family}: real blade reaches incision`);
      anatomy(posed.frame, f, family);
      const restored = resolve(f, JSON.parse(JSON.stringify(current)));
      assert.equal(JSON.stringify(restored), JSON.stringify(posed), 'saved normalized clock/technique produces the same pose');
    }
    assert.equal(poses.size, 4, `${family}: independent pose choices`);
  }
});

test('source cuts stay fixed and release/inspection/receipt transitions have no pose discontinuity', () => {
  for (const variant of [variants[0], variants[1], variants.at(-1)]) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    for (const action of ['harvest-head', 'harvest-spine', 'harvest-limb', 'harvest-finger']) {
      for (const method of ['quick', 'careful']) for (const index of [0, 1]) {
        const initial = work(f, .23, action, method, index), timing = r.huntFieldWorkTimingV281(action, method, initial.techniqueV281);
        for (const boundary of [.12, ...timing.cuts.flatMap(cut => [cut.start, cut.end]), timing.releaseProgress, timing.liftEnd, .94, 1]) {
          const a = resolve(f, work(f, Math.max(0, boundary - 1e-6), action, method, index)).frame;
          const b = resolve(f, work(f, Math.min(1, boundary + 1e-6), action, method, index)).frame;
          for (const bone of ['root', 'head', 'armFrontLower', 'handFront', 'handBack'])
            assert.ok(distance(point(a, bone), point(b, bone)) < .02,
              `${variant.id}/${facing}/${action}/${method}/${index} ${boundary}: ${bone} discontinuity ${distance(point(a, bone), point(b, bone))}`);
        }
        const after = work(f, .98, action, method, index);
        assert.deepEqual(after.incisionPoint, initial.incisionPoint);
      }
    }
  }
});

test('victory variants preserve the receipt handoff, real anatomy and idle endpoint in both directions', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    for (const kind of ['secure', 'raise', 'present', 'inspect']) {
      const { state, before } = victory(f, kind);
      assert.ok(state);
      const start = r.solveHuntTrophyVictoryRigV282(f.input, state, f.retarget);
      for (const bone of Object.keys(before.bones)) for (const component of ['a', 'b', 'c', 'd', 'e', 'f'])
        near(start.bones[bone][component], before.bones[bone][component], `${variant.id}/${kind} entry ${bone}.${component}`);
      for (const ratio of [.01, .35, .65, .95, 1]) {
        const posed = r.solveHuntTrophyVictoryRigV282(f.input, { ...state, elapsed: ratio * state.duration }, f.retarget);
        anatomy(posed, f, `${variant.id}/${facing}/${kind}/${ratio}`);
        if (ratio === 1) near(distance(posed.anchors.handGrip, f.standing.anchors.handGrip), 0, `${variant.id}/${kind}: idle grip`);
      }
    }
  }
});

test('victory selection is occasional and deterministic; accepted receipts and safe native state are required', () => {
  const f = fixture(), entry = r.captureHuntTrophyVictoryEntryV282(f.input, resolve(f, work(f, 1)).frame, f.retarget);
  const counts = new Map();
  for (let i = 0; i < 1000; i++) {
    const id = `source:${i}`, kind = r.selectHuntTrophyVictoryV282(id);
    assert.equal(r.selectHuntTrophyVictoryV282(id), kind);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  assert.ok(counts.get(null) > 500 && counts.get(null) < 700);
  for (const kind of ['raise', 'present', 'inspect']) assert.ok(counts.get(kind) > 70);
  assert.equal(r.beginHuntTrophyVictoryV282({ ...receipt(), accepted: false }, context, entry), null);
  for (const key of ['moving', 'combat', 'danger', 'handsBusy', 'healing', 'climbing', 'paused'])
    assert.equal(r.beginHuntTrophyVictoryV282(receipt(), { ...context, [key]: true }, entry), null, key);
  assert.equal(r.beginHuntTrophyVictoryV282(receipt(), { ...context, grounded: false }, entry), null);
  assert.equal(r.beginHuntTrophyVictoryV282(receipt(), { ...context, lastReceiptId: receipt().receiptId }, entry), null);
});

test('held object rotation is continuous at the receipt and survives a mid-settle reload', () => {
  const f = fixture(), entry = r.captureHuntTrophyVictoryEntryV282(f.input, resolve(f, work(f, 1)).frame, f.retarget);
  for (const kind of ['secure', 'raise', 'present', 'inspect']) {
    const { state: selected } = victory(f, kind);
    for (const angle of [-.62, .18, .62]) {
      const state = r.beginHuntTrophyVictoryV282({ ...receipt(selected.receiptId), heldRotation: angle }, context, entry);
      near(r.sampleHuntTrophyRotationV282(state), angle, `${kind}: object enters at the work orientation`);
      const middle = { ...state, elapsed: kind === 'secure' ? .18 : .275 };
      const restored = r.normalizeHuntTrophyVictoryV282(JSON.parse(JSON.stringify(middle)));
      near(r.sampleHuntTrophyRotationV282(restored), angle / 2, `${kind}: saved angle clock`);
      near(r.sampleHuntTrophyRotationV282({ ...state, elapsed: kind === 'secure' ? .36 : .55 }), 0, `${kind}: settled orientation`);
    }
  }
  assert.equal(r.beginHuntTrophyVictoryV282({ ...receipt(), heldRotation: NaN }, context, entry), null);
});

test('simulation time owns one roar, pauses and reloads cannot replay it, interruption wins over the cue', () => {
  const { state } = victory();
  const original = JSON.stringify(state);
  assert.equal(r.stepHuntTrophyVictoryV282(state, 20, { ...context, paused: true }).state, state);
  assert.equal(r.stepHuntTrophyVictoryV282(state, NaN, context).state, state);
  let running = state, roars = 0;
  for (let i = 0; i < 1000 && running; i++) {
    const result = r.stepHuntTrophyVictoryV282(running, 1 / 120, context);
    roars += Number(result.roar);
    running = result.state && r.normalizeHuntTrophyVictoryV282(JSON.parse(JSON.stringify(result.state)));
  }
  assert.equal(roars, 1);
  assert.equal(running, null);
  const crossing = r.stepHuntTrophyVictoryV282(state, .9, context);
  assert.equal(crossing.roar, true);
  assert.equal(r.stepHuntTrophyVictoryV282(crossing.state, .1, context).roar, false);
  const restored = r.normalizeHuntTrophyVictoryV282({ ...crossing.state, roarConsumed: false });
  assert.equal(restored.roarConsumed, true);
  assert.equal(r.stepHuntTrophyVictoryV282(restored, .1, context).roar, false);
  for (const changed of [{ moving: true }, { combat: true }, { danger: true }, { health: 99 },
    { damage: 1 }, { x: context.x + 2 }, { facing: -1 }, { grounded: false }, { handsBusy: true }]) {
    const result = r.stepHuntTrophyVictoryV282(state, 1, { ...context, ...changed });
    assert.equal(result.interrupted, true); assert.equal(result.state, null); assert.equal(result.roar, false);
  }
  assert.equal(JSON.stringify(state), original, 'pure state has no inventory/durability mutation');
  assert.equal(r.normalizeHuntTrophyVictoryV282({ ...state, entryPose: { rootOffset: { x: 0, y: Infinity }, joints: {} } }), null);
  assert.equal(r.normalizeHuntTrophyVictoryV282({ ...state, duration: 900 }), null);
});

test('reduced motion is stable and changes neither contact ownership nor the native operation clock', () => {
  const f = fixture();
  for (const progress of [.23, .79, .91, 1]) {
    const current = work(f, progress, 'harvest-finger', 'careful', 1, { reducedMotion: true });
    assert.equal(JSON.stringify(resolve(f, current)), JSON.stringify(resolve(f, JSON.parse(JSON.stringify(current)))));
    assert.equal(current.elapsed, progress * 7.14); assert.equal(current.duration, 7.14);
  }
  const { state } = victory(f, 'inspect', 'small'), held = { ...state, elapsed: .9 };
  const frame = r.solveHuntTrophyVictoryRigV282(f.input, held, f.retarget, { reducedMotion: true });
  assert.deepEqual(frame, r.solveHuntTrophyVictoryRigV282(f.input, held, f.retarget, { reducedMotion: true }));
});

test('heavy trophies are supported under the same resolved attachment by the real second palm', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing), scale = f.input.scale;
    const lifted = resolve(f, work(f, .91, 'harvest-skull')).frame;
    const supporting = r.transformPoint(lifted.bones.handBack, { x: 6, y: 13 });
    near(distance(supporting, { x: lifted.anchors.handGrip.x - facing * 12 * scale,
      y: lifted.anchors.handGrip.y + 16 * scale }), 0, `${variant.id}/${facing}: field-work support`);
    for (const kind of ['raise', 'present', 'inspect']) {
      const { state } = victory(f, kind, 'heavy');
      const frame = r.solveHuntTrophyVictoryRigV282(f.input, { ...state, elapsed: state.duration * .55 }, f.retarget);
      const palm = r.transformPoint(frame.bones.handBack, { x: 6, y: 13 });
      const expected = { x: frame.anchors.handGrip.x - facing * 12 * scale, y: frame.anchors.handGrip.y + 16 * scale };
      near(distance(palm, expected), 0, `${variant.id}/${facing}/${kind}: supporting palm`);
    }
  }
});

test('a quiet planted pose returns every loaded anatomy to its own standing knees and soles on both facings', () => {
  for (const variant of variants) for (const facing of [-1, 1]) {
    const f = fixture(variant, facing);
    const frame = r.solveHuntPlantedPoseV282(f.input, { rootOffset: { x: 0, y: 0 }, joints: {} }, f.retarget);
    for (const bone of ['legFrontUpper', 'legFrontLower', 'footFront', 'legBackUpper', 'legBackLower', 'footBack'])
      for (const component of ['a', 'b', 'c', 'd', 'e', 'f'])
        near(frame.bones[bone][component], f.standing.bones[bone][component], `${variant.id}/${facing}/${bone}.${component}`);
    anatomy(frame, f, `${variant.id}/${facing}: native quiet pose`);
  }
});

test('victory interpolation never wraps a joint through a full turn or snaps back at its natural end', () => {
  for (const variant of [variants[0], variants[1], variants.at(-1)]) for (const facing of [-1, 1])
    for (const kind of ['secure', 'raise', 'present', 'inspect']) {
    const f = fixture(variant, facing), { state } = victory(f, kind);
    let previous = r.solveHuntTrophyVictoryRigV282(f.input, state, f.retarget);
    for (let step = 1; step <= 240; step++) {
      const frame = r.solveHuntTrophyVictoryRigV282(f.input, { ...state, elapsed: state.duration * step / 240 }, f.retarget);
      for (const bone of ['root', 'head', 'armFrontLower', 'handFront', 'armBackLower', 'handBack', 'legFrontLower', 'legBackLower'])
        assert.ok(distance(point(frame, bone), point(previous, bone)) < 3,
          `${variant.id}/${facing}/${kind}/${step}: ${bone} moved ${distance(point(frame, bone), point(previous, bone))} in one sample`);
      previous = frame;
    }
    for (const bone of ['root', 'head', 'armFrontLower', 'handFront', 'armBackLower', 'handBack', 'legFrontLower', 'legBackLower'])
      near(distance(point(previous, bone), point(f.standing, bone)), 0, `${variant.id}/${facing}/${kind} settles ${bone}`);
  }
});
