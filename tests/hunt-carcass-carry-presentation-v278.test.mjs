import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: `
export * from './systems/huntCarcassCarryPresentationV278';
export { solveHunterRig } from './hunterRig';
export { canopyBackHandGripV112 } from './systems/canopyGripPresentationV112';
export { USER_HUNTER_VARIANTS, retargetUserHunterRigFrame, selectUserHunterVariant } from './userHunterVariants';
export { defaultSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent' });
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const r = compiled.exports, save = r.defaultSave('2026-12-09T00:00:00.000Z');
const variants = r.USER_HUNTER_VARIANTS.filter(variant => variant.bindPoints);
const plain = value => JSON.parse(JSON.stringify(value));
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} expected ${b}`);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (frame, bone) => ({ x: frame.bones[bone].e, y: frame.bones[bone].f });
const armBones = new Set(['armFrontUpper', 'armFrontLower', 'handFront', 'armBackUpper', 'armBackLower', 'handBack']);
const armPairs = [['armFrontUpper', 'armFrontLower'], ['armFrontLower', 'handFront'],
  ['armBackUpper', 'armBackLower'], ['armBackLower', 'handBack']];
const descriptor = {
  carryingCorpseId: 'native-body', corpse: { id: 'native-body', erased: false, supportId: null },
  anchor: { x: 362, y: 617 }, player: { health: 80, grounded: true, climbing: false },
};
function fixture(variant, facing = 1, pose = 'idle', phase = 0) {
  const appearance = variant ? r.selectUserHunterVariant(save.appearance, variant.id) : save.appearance;
  const retarget = variant ? frame => r.retargetUserHunterRigFrame(appearance, frame) : frame => frame;
  const input = { pose, facing, phase, speed: 155, scale: 116 / 384, worldX: 210, worldY: 258,
    aimAngle: facing > 0 ? -.45 : Math.PI + .45, recoil: .2 };
  const carry = r.describeHuntCarcassCarryV278({ ...descriptor, anchor: { x: 338 + facing * 24, y: 617 } });
  return { retarget, input, carry, native: retarget(r.solveHunterRig(input)) };
}

test('only the current eligible carried corpse exposes a strap, and its anchor is copied without moving it', () => {
  const input = plain(descriptor), before = JSON.stringify(input);
  const carry = r.describeHuntCarcassCarryV278(input);
  assert.equal(carry.corpseId, input.corpse.id); assert.deepEqual(plain(carry.anchor), input.anchor);
  assert.notEqual(carry.anchor, input.anchor);
  for (const patch of [
    { carryingCorpseId: null }, { carryingCorpseId: 'other' }, { corpse: null }, { blocked: true },
    { corpse: { ...input.corpse, erased: true } }, { corpse: { ...input.corpse, supportId: 'hook' } },
    { player: { ...input.player, grounded: false } }, { player: { ...input.player, climbing: true } },
    { player: { ...input.player, health: 0 } }, { player: { ...input.player, health: NaN } },
    { anchor: { ...input.anchor, x: Infinity } },
  ]) assert.equal(r.describeHuntCarcassCarryV278({ ...input, ...patch }), null);
  assert.equal(JSON.stringify(input), before);
});

test('native plus 76 retargeted anatomies retain exact locomotion and segment lengths with the load on either side', () => {
  assert.ok(variants.length >= 76);
  for (const variant of [undefined, ...variants]) for (const facing of [-1, 1]) {
    for (const [pose, phase] of [['idle', 0], ['run', .18], ['run', .72]]) {
      const f = fixture(variant, facing, pose, phase);
      for (const offset of [-70, 0, 70]) {
        const carry = { ...f.carry, anchor: { x: 338 + offset, y: 617 } };
        const frame = r.solveHuntCarcassCarryRigV278(f.input, carry, f.retarget);
        const label = `${variant?.id ?? 'native'}/${facing}/${pose}/${phase}/${offset}`;
        for (const bone of Object.keys(frame.bones)) if (!armBones.has(bone)) {
          for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) near(frame.bones[bone][key], f.native.bones[bone][key], `${label}/${bone}.${key}`);
        }
        for (const [upper, lower] of armPairs) near(distance(point(frame, upper), point(frame, lower)),
          distance(point(f.native, upper), point(f.native, lower)), `${label}/${upper}/${lower}`);
        assert.equal(f.retarget(frame), frame, 'rendering does not apply the anatomy twice');
        const cable = r.huntCarcassCarryCableV278(carry, frame);
        near(distance(cable.frontGrip, frame.anchors.handGrip), 0, 'front grasp belongs to actual palm');
        near(distance(cable.backGrip, r.canopyBackHandGripV112(frame)), 0, 'back grasp belongs to actual palm');
        for (const p of [cable.frontGrip, cable.backGrip, cable.control, cable.tail]) assert.ok([p.x, p.y].every(Number.isFinite));
      }
    }
  }
});

test('both hands hold a reachable near strap instead of stretching toward remote loads', () => {
  for (const variant of [undefined, ...variants]) {
    const f = fixture(variant);
    const carry = { ...f.carry, anchor: { x: 10000, y: 10000 } };
    const frame = r.solveHuntCarcassCarryRigV278(f.input, carry, f.retarget);
    for (const [upper, lower] of armPairs) near(distance(point(frame, upper), point(frame, lower)),
      distance(point(f.native, upper), point(f.native, lower)), 'remote load cannot stretch the anatomy');
    assert.ok(distance(frame.anchors.handGrip, carry.anchor) > 1000);
    const cable = r.huntCarcassCarryCableV278(carry, frame);
    assert.ok(distance(cable.frontGrip, cable.backGrip) > .5, 'the two palms are distinct contacts');
    assert.ok(distance(cable.frontGrip, point(frame, 'handFront')) > 2, 'the wrist pivot is not the grasp');
  }
});

test('native carry and load line mirror around the player while retaining the authored walking phase', () => {
  const right = fixture(undefined, 1, 'run', .26), left = fixture(undefined, -1, 'run', .26);
  const a = r.solveHuntCarcassCarryRigV278(right.input, right.carry);
  const b = r.solveHuntCarcassCarryRigV278(left.input, left.carry);
  for (const bone of Object.keys(a.bones)) {
    near(a.bones[bone].e + b.bones[bone].e, 676, `mirrored ${bone}.x`);
    near(a.bones[bone].f, b.bones[bone].f, `mirrored ${bone}.y`);
  }
  const ca = r.huntCarcassCarryCableV278(right.carry, a), cb = r.huntCarcassCarryCableV278(left.carry, b);
  for (const point of ['anchor', 'frontGrip', 'backGrip', 'control', 'tail']) {
    near(ca[point].x + cb[point].x, 676, `mirrored ${point}.x`); near(ca[point].y, cb[point].y, `mirrored ${point}.y`);
  }
});

test('pause/reload and reduced motion reconstruct the same grasp without a second clock or inherited hand weapon aim', () => {
  const f = fixture(variants[0], -1, 'run', .18), before = JSON.stringify({ carry: f.carry, input: f.input });
  Object.freeze(f.carry.anchor); Object.freeze(f.carry); Object.freeze(f.input);
  const a = r.solveHuntCarcassCarryRigV278(f.input, f.carry, f.retarget);
  const b = r.solveHuntCarcassCarryRigV278(plain(f.input), plain(f.carry), f.retarget);
  assert.deepEqual(a, b);
  assert.deepEqual(a, r.solveHuntCarcassCarryRigV278(f.input, { ...f.carry, reducedMotion: true }, f.retarget));
  assert.deepEqual(a, r.solveHuntCarcassCarryRigV278({ ...f.input, handAimAngle: .6, wristAimAngle: -1 }, f.carry, f.retarget));
  assert.equal(JSON.stringify({ carry: f.carry, input: f.input }), before);
});

test('the drawn strap uses both real palms and the load anchor, preserving parent alpha and canvas state', () => {
  const f = fixture(), frame = r.solveHuntCarcassCarryRigV278(f.input, f.carry);
  const cable = r.huntCarcassCarryCableV278(f.carry, frame), calls = [], stack = [];
  const target = { globalAlpha: .25 };
  const context = new Proxy(target, {
    get(obj, name) {
      if (name in obj) return obj[name];
      return (...args) => { calls.push([name, ...args]); if (name === 'save') stack.push(obj.globalAlpha);
        if (name === 'restore') obj.globalAlpha = stack.pop(); };
    },
    set(obj, name, value) { calls.push(['set', name, value]); obj[name] = value; return true; },
  });
  r.drawHuntCarcassCarryV278(context, f.carry, frame);
  assert.deepEqual(calls.find(c => c[0] === 'moveTo'), ['moveTo', cable.anchor.x, cable.anchor.y]);
  assert.deepEqual(calls.find(c => c[0] === 'quadraticCurveTo'),
    ['quadraticCurveTo', cable.control.x, cable.control.y, cable.frontGrip.x, cable.frontGrip.y]);
  assert.deepEqual(calls.find(c => c[0] === 'lineTo'), ['lineTo', cable.backGrip.x, cable.backGrip.y]);
  near(target.globalAlpha, .25, 'the strap does not undo camouflage alpha'); assert.equal(stack.length, 0);
  assert.equal(calls.filter(c => c[0] === 'set' && c[1] === 'globalAlpha').length, 0);
});
