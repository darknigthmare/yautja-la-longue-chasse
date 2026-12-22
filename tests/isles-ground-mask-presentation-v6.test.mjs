import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, Texture, Vector3 } from 'three';
import { measureBiomaskAlphaBoundsV4 } from '../app/game/biomaskGroundContactV4.ts';
import { createIslesGroundMaskSurfaceV5, sweepIslesGroundMaskV5 } from '../app/game/isles/islesGroundMaskGeometryV5.ts';
import { islesEntityVisionSignatureV268, islesVisionPaletteV268 } from '../app/game/isles/islesVisionV268.ts';

const near = (a, b, label = '', epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon, `${label}: ${a} != ${b}`);
const pointNear = (a, b, label = '') => { for (const axis of ['x', 'y', 'z']) near(a[axis], b[axis], `${label}/${axis}`); };
const source = { width: 384, height: 512, footY: 436, alpha: { x: 200, y: 404, width: 24, height: 32 } };
const identity = { ownerId: 'me', session: 7, maskId: 'jungle', world: 'native-test', ground: { x: 11, y: 3, z: 7 } };
const surface = motion => createIslesGroundMaskSurfaceV5({ ...identity, ...source, motion });
const alphaCorners = alpha => [
  { x: alpha.x, y: alpha.y }, { x: alpha.x + alpha.width, y: alpha.y },
  { x: alpha.x + alpha.width, y: alpha.y + alpha.height }, { x: alpha.x, y: alpha.y + alpha.height },
];

test('native canvas roll inverts into world up around the measured grip and preserves source alpha', () => {
  const before = structuredClone(source), clockwise = surface({ angle: Math.PI / 2, lift: 32 });
  assert.ok(clockwise);
  near(clockwise.left, -.2); near(clockwise.right, .2);
  near(clockwise.bottom, 0); near(clockwise.top, .15);
  const counterclockwise = surface({ angle: -Math.PI / 2, lift: 32 });
  near(counterclockwise.bottom, .25); near(counterclockwise.top, .4);
  assert.deepEqual(clockwise.ground, identity.ground, 'lift does not replace the identity/support anchor');
  assert.deepEqual(source, before);
  assert.deepEqual(clockwise.source, source, 'source is the original unrotated measurement');
  assert.notEqual(clockwise.source.alpha, source.alpha);
  assert.deepEqual(createIslesGroundMaskSurfaceV5({ ...identity, ...clockwise.source, motion: { angle: Math.PI / 2, lift: 32 } }), clockwise);
  assert.deepEqual(createIslesGroundMaskSurfaceV5({ ...identity, ...clockwise.source, motion: { angle: -Math.PI / 2, lift: 32 } }), counterclockwise,
    'a current tick can rebuild geometry from the cached alpha without accumulating old rotation');
  assert.deepEqual(surface({ angle: 0, lift: 0 }), surface(undefined), 'legacy static geometry is unchanged');
});

test('moving Isles contact follows altitude but retains ground ownership and refuses invalid motion', () => {
  const airborne = surface({ angle: 0, lift: 48 });
  const ray = y => [{ x: 10, y, z: 7 }, { x: 12, y, z: 7 }];
  assert.equal(sweepIslesGroundMaskV5(...ray(3.1), 0, airborne), null, 'old ground silhouette is clear');
  const hit = sweepIslesGroundMaskV5(...ray(3.4), 0, airborne);
  assert.ok(hit);
  assert.deepEqual(hit.ground, identity.ground);
  assert.equal(hit.ownerId, identity.ownerId); assert.equal(hit.session, identity.session);
  for (const motion of [{ angle: NaN, lift: 0 }, { angle: Infinity, lift: 0 }, { angle: 0, lift: NaN }, { angle: 0, lift: -1 }]) {
    assert.equal(surface(motion), null);
  }
});

// Execute the production scene closure with an already attached native plane.
// The canvas below supplies explicitly synthetic alpha; this checks transforms
// and readback/cache behaviour, not native artwork decoding or WebGL output.
const sceneSource = ts.createSourceFile('islesSceneV1.ts', readFileSync(new URL('../app/game/isles/islesSceneV1.ts', import.meta.url), 'utf8'),
  ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const declarations = {};
function walk(node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && ['renderGroundMask', 'detachNative'].includes(node.name.text)) {
    declarations[node.name.text] = `const ${node.name.text}=${node.initializer.getText(sceneSource)};`;
  }
  if (ts.isFunctionDeclaration(node) && node.name?.text === 'setIslesMaterialSignature') declarations[node.name.text] = node.getText(sceneSource);
  ts.forEachChild(node, walk);
}
walk(sceneSource);
for (const name of ['renderGroundMask', 'detachNative', 'setIslesMaterialSignature']) assert.ok(declarations[name], `actual scene dependency ${name}`);
const closure = ts.transpileModule(`${declarations.setIslesMaterialSignature}\n${declarations.detachNative}\n${declarations.renderGroundMask}\nreturn renderGroundMask;`,
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;

function fixture() {
  const counts = { paints: 0, reads: 0 }, rgba = new Uint8ClampedArray(source.width * source.height * 4);
  for (let y = source.alpha.y; y < source.alpha.y + source.alpha.height; y++) {
    for (let x = source.alpha.x; x < source.alpha.x + source.alpha.width; x++) rgba[(y * source.width + x) * 4 + 3] = 255;
  }
  const canvas = { width: source.width, height: source.height,
    getContext: () => ({ getImageData: () => { counts.reads++; return { data: rgba }; } }) };
  const painter = { canvas, footAnchor: { x: .5, y: source.footY / source.height },
    renderBiomaskObjectV3: () => { counts.paints++; return true; } };
  const object = new Group(), modular = new Mesh(new PlaneGeometry(2.4, 3.2), new MeshBasicMaterial());
  object.add(modular);
  const slot = { kind: 'biomask', object, modular, maskPainter: painter, maskCanvas: canvas, texture: new Texture() };
  const owner = { id: 'me', kind: 'yautja', hunterKitKey: 'same-authoritative-kit' };
  const entity = { id: 'local-biomask', kind: 'biomask', ...identity.ground, facing: 0,
    biomaskOwnerId: 'me', biomaskWorldV5: identity.world, biomaskSessionV5: identity.session, hunterKitKey: owner.hunterKitKey,
    hunterFrame: { biomaskV1: { version: 1, maskId: 'jungle', condition: 35, location: 'ground',
      ground: { x: 192, y: 436 }, operation: null } } };
  const environment = { modularPainter: painter, pool: new Map(), measureBiomaskAlphaBoundsV4, createIslesGroundMaskSurfaceV5,
    islesEntityVisionSignatureV268, islesVisionPaletteV268, Vector3 };
  const run = new Function(...Object.keys(environment), closure)(...Object.values(environment));
  return { counts, slot, entity, rgba,
    render(yaw = 0, vision = 'normal') {
      // The surrounding production render loop sets the entity's world anchor.
      object.position.set(entity.x, entity.y, entity.z);
      run(slot, entity, new Map([['me', owner]]), vision, yaw);
      object.updateMatrixWorld(true);
    },
    worldPixel(x, y) {
      return new Vector3((x - source.width / 2) / 160, (source.height / 2 - y) / 160, 0).applyMatrix4(modular.matrixWorld);
    },
    dispose() { modular.geometry.dispose(); modular.material.dispose(); slot.texture?.dispose(); },
  };
}

test('the actual scene mesh rolls around its grip and agrees with collision bounds at every billboard yaw', () => {
  const f = fixture();
  try {
    for (const angle of [-Math.PI / 2, -.6, 0, .6, Math.PI / 2, Math.PI]) for (const lift of [0, 17, 48]) {
      let first;
      for (const yaw of [0, .8, Math.PI / 2, Math.PI, 5.2]) {
        f.entity.biomaskMotionV6 = { angle, lift }; f.render(yaw);
        const bounds = f.slot.maskSurfaceV5.bounds;
        if (first) assert.deepEqual(bounds, first, 'turning the camera cannot move contact geometry');
        first = structuredClone(bounds);
        pointNear(f.worldPixel(192, 436), { x: f.entity.x, y: f.entity.y + lift / 160, z: f.entity.z }, 'actual plane grip');
        const worldCorners = alphaCorners(source.alpha).map(p => f.worldPixel(p.x, p.y));
        for (const p of worldCorners) for (const axis of ['x', 'y', 'z']) {
          assert.ok(p[axis] >= bounds.min[axis] - 1e-8 && p[axis] <= bounds.max[axis] + 1e-8, `${axis} drawn corner inside collider`);
        }
        near(Math.min(...worldCorners.map(p => p.y)), bounds.min.y, 'same bottom');
        near(Math.max(...worldCorners.map(p => p.y)), bounds.max.y, 'same top');
        if (angle === Math.PI / 2 && yaw === 0) {
          // A pixel 8px right and 32px above the grip rotates 32px right,
          // 8px below it. This independently catches an inverted roll sign.
          pointNear(f.worldPixel(200, 404), { x: f.entity.x + .2, y: f.entity.y + (lift - 8) / 160, z: f.entity.z });
        }
      }
    }
    assert.deepEqual(f.counts, { paints: 1, reads: 1 }, '90 physical/camera poses reuse the same alpha');
  } finally { f.dispose(); }
});

test('the actual scene cache ignores motion/ground/gesture but refreshes condition and observer palette', () => {
  const f = fixture(), rgbaBefore = f.rgba.slice();
  try {
    f.render(); const alpha = structuredClone(f.slot.maskSurfaceV5.source.alpha);
    for (let i = 1; i <= 30; i++) {
      f.entity.x += .03; f.entity.z -= .01;
      f.entity.biomaskMotionV6 = { angle: i / 30, lift: i % 17 };
      f.entity.hunterFrame.biomaskV1.ground = { x: 192 + i, y: 436 - i };
      f.entity.hunterFrame.biomaskV1.operation = { kind: 'recover', elapsed: i / 100, destination: 'stowed', forced: false };
      f.render(i / 10);
      assert.deepEqual(f.slot.maskSurfaceV5.source.alpha, alpha);
      assert.deepEqual(f.slot.maskSurfaceV5.ground, { x: f.entity.x, y: f.entity.y, z: f.entity.z });
    }
    assert.deepEqual(f.counts, { paints: 1, reads: 1 });
    assert.equal(f.slot.texture.version, 1, 'no extra GPU texture upload is requested for motion');
    f.entity.hunterFrame.biomaskV1.condition = 0; f.render();
    assert.deepEqual(f.counts, { paints: 2, reads: 2 });
    f.render(0, 'thermal'); assert.deepEqual(f.counts, { paints: 3, reads: 3 });
    delete f.entity.biomaskMotionV6; f.render(1.7, 'thermal');
    near(f.slot.modular.rotation.z, 0, 'an absent legacy pose clears a previous roll');
    pointNear(f.worldPixel(192, 436), { x: f.entity.x, y: f.entity.y, z: f.entity.z });
    assert.deepEqual(f.slot.maskSurfaceV5.source.alpha, alpha);
    assert.deepEqual(f.rgba, rgbaBefore, 'motion never rewrites the native alpha buffer');
    assert.deepEqual(f.counts, { paints: 3, reads: 3 });
  } finally { f.dispose(); }
});
