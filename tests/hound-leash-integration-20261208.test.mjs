import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const compiled = await build({ stdin: { contents: `
  export * from './app/game/systems/huntingHoundsV147.ts';
  export * from './app/game/systems/platformCollision.ts';
`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false,
  format: 'esm', platform: 'node', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const hand = { x: 0, y: 0 }, collarOffset = { x: 0, y: -10 };
const identity = { id: 'breche', catalogueId: 'original-companion-05', name: 'Brèche', condition: 'ready',
  bond: 100, sessionId: null, sessionGain: 0, woundedAt: null, diedAt: null };
function tether() {
  const field = api.createHoundFieldV147(identity, { x: 40, y: 0 });
  const attached = api.issueHoundLeashV1(field, true, { hand, collarOffset });
  assert.equal(attached.ok, true);
  return api.issueHoundOrderV147(attached.field, 'attack', 100, 'prey').field;
}
function advance(initial, platforms) {
  let field = initial, motions = 0;
  const preyX = initial.leashV1.length + api.HOUND_FIELD_V147.biteDistance + 100;
  const events = [];
  // The actual swept terrain resolver controls an 18px body whose foot is the
  // hound's field coordinate. This fixture uses real geometry, not a clamp stub.
  const resolveMotion = (from, desired) => {
    motions++;
    const body = { x: from.x - 9, y: from.y - 18, width: 18, height: 18,
      velocityX: (desired.x - from.x) * 60, velocityY: (desired.y - from.y) * 60 };
    const reached = api.resolvePlatformMotion(body, { x: desired.x - 9, y: desired.y - 18 }, platforms, 0);
    return { x: reached.x + 9, y: reached.y + 18 };
  };
  for (let frame = 0; frame < 180; frame++) {
    const next = api.stepHoundFieldV147(field, { dt: 1 / 60, player: hand,
      prey: [{ id: 'prey', alive: true, x: preyX, y: 0 }],
      resolveMotion, leash: { hand, collarOffset } });
    field = next.field; events.push(...next.events);
  }
  assert(motions > 0);
  return { field, events };
}

test('merged leash and terrain keep the animal body before a thin wall without rewarding an unreachable bite', () => {
  const result = advance(tether(), [{ x: 95, y: -80, width: 2, height: 80, collision: 'solid' }]);
  assert(Math.abs(result.field.x - 86) < 1e-6);
  assert.equal(result.field.y, 0);
  assert.equal(result.events.some(event => event.type === 'bite'), false);
  assert.equal(result.field.ordersCompleted, 0);
  assert.equal(result.field.leashV1.attached, true);
});

test('terrain resolution cannot bypass the chain length, while an explicit release permits the same attack', () => {
  const constrained = advance(tether(), []);
  const collar = constrained.field.leashV1.collar;
  assert(Math.hypot(collar.x - hand.x, collar.y - hand.y) <= constrained.field.leashV1.length + 1e-3);
  assert.equal(constrained.events.some(event => event.type === 'bite'), false);
  const released = api.issueHoundLeashV1(constrained.field, false, { hand }).field;
  assert.equal(advance(released, []).events.some(event => event.type === 'bite'), true);
});

test('a retry retains death and detaches the restored leash so its strict saved snapshot remains valid', () => {
  const checkpoint = tether(), before = structuredClone(checkpoint);
  const dead = api.damageHoundFieldV147(checkpoint, checkpoint.health);
  const retained = api.retainHoundInjuryV147(checkpoint, dead);
  assert.equal(retained.dead, true); assert.equal(retained.health, 0);
  assert.equal(retained.order, 'recall'); assert.equal(retained.leashV1.attached, false);
  assert.equal(retained.ordersCompleted, checkpoint.ordersCompleted);
  assert.deepEqual(checkpoint, before, 'a persisted checkpoint is not mutated while retaining the injury');
  const restored = api.restoreHoundFieldV147(api.snapshotHoundFieldV147(retained));
  assert(restored); assert.equal(restored.dead, true); assert.equal(restored.leashV1.attached, false);
  const wounded = { ...api.snapshotHoundFieldV147(checkpoint), health: 1, wounded: false };
  const injured = api.restoreHoundFieldV147(wounded);
  assert(injured); assert.equal(injured.wounded, true); assert.equal(injured.order, 'recall');
  assert.equal(injured.leashV1.attached, true, 'a living wounded animal keeps its physical tether during retreat');
});
