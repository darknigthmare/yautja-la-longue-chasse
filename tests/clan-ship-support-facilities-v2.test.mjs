import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const spatial = qa.load('app/game/systems/clanShipInterior.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const { CLAN_SHIP_INTERIOR_ROOMS: rooms, CLAN_SHIP_INTERIOR_METRICS: metrics } = spatial;
const ownerCreatedAt = '2026-12-08T12:00:00.000Z';
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function walk(roomId, from, to) {
  const plan = spatial.planClanShipInteriorPath(roomId, from, to);
  assert.ok(plan, `${roomId}: a usable route must exist`);
  let actor = { ...from, facing: 1 }, remaining = plan.points.slice(1);
  for (let frame = 0; frame < 900 && remaining.length; frame++) {
    const next = spatial.stepClanShipInteriorPath(roomId, actor, remaining, 1 / 60);
    assert.equal(next.blocked, false);
    assert.ok(spatial.isClanShipInteriorSegmentWalkable(roomId, actor, next.actor));
    assert.ok(distance(actor, next.actor) <= metrics.speed / 60 + 1e-6);
    actor = next.actor; remaining = next.remaining;
  }
  assert.equal(remaining.length, 0);
  assert.ok(distance(actor, to) < 0.06);
  return actor;
}

test('facility rooms are explicit durable additions and preserve every historical threshold', () => {
  assert.deepEqual(rooms.voliere.servicePoint, { x: 740, y: 650 });
  assert.deepEqual(rooms.reconnaissance.servicePoint, { x: 760, y: 650 });
  const historical = ['hangar', 'armurerie', 'entrainement', 'conseil', 'archives', 'trophees', 'soins'];
  for (let index = 0; index < historical.length; index++) {
    const roomId = historical[index];
    for (const [direction, offset, x] of [['left', -1, 128], ['right', 1, 1312]]) {
      const target = historical[(index + historical.length + offset) % historical.length];
      assert.deepEqual(rooms[roomId].doors.find(door => door.targetRoomId === target),
        { targetRoomId: target, side: direction, x, y: 635 });
      assert.deepEqual(spatial.clanShipInteriorSpawn(roomId, target),
        { x: direction === 'right' ? 1200 : 240, y: 645, facing: direction === 'right' ? -1 : 1 });
    }
  }
  for (const roomId of ['voliere', 'reconnaissance']) {
    const saved = { ...docking.createClanShipDockingState(ownerCreatedAt, 'classic-predator-spaceship'), status: 'aboard', roomId };
    assert.equal(docking.inspectClanShipDocking(JSON.parse(JSON.stringify(saved)), ownerCreatedAt).status, 'valid');
    assert.equal(docking.inspectClanShipDocking({ ...saved, status: 'docked' }, ownerCreatedAt).status, 'invalid-save');
  }
});

test('new doorways have separate interaction envelopes and reciprocal physical returns', () => {
  for (const roomId of ['hangar', 'armurerie', 'soins', 'voliere', 'reconnaissance']) {
    const room = rooms[roomId];
    for (const door of room.doors) {
      for (const other of room.doors.filter(candidate => candidate !== door)) {
        assert.ok(distance(door, other) > metrics.interactionReach * 2,
          `${roomId}: ${door.targetRoomId} and ${other.targetRoomId} must not share an interaction area`);
      }
      const arrived = walk(roomId, spatial.clanShipInteriorSpawn(roomId), door);
      assert.ok(spatial.canClanShipInteriorTransition(roomId, door.targetRoomId, arrived));
      const reverse = rooms[door.targetRoomId].doors.find(candidate => candidate.targetRoomId === roomId);
      assert.ok(reverse);
      const returnSpawn = spatial.clanShipInteriorSpawn(door.targetRoomId, roomId);
      assert.ok(distance(returnSpawn, reverse) > metrics.interactionReach);
      const returned = walk(door.targetRoomId, returnSpawn, reverse);
      assert.ok(spatial.canClanShipInteriorTransition(door.targetRoomId, roomId, returned));
    }
  }
});

test('both facilities expose a reachable real service and preserve a walkable departure after using it', () => {
  for (const roomId of ['voliere', 'reconnaissance']) {
    const room = rooms[roomId];
    for (const door of room.doors) {
      const spawn = spatial.clanShipInteriorSpawn(roomId, door.targetRoomId);
      const actor = walk(roomId, spawn, room.servicePoint);
      assert.equal(spatial.nearbyClanShipInteriorInteraction(roomId, actor).type, 'service');
      const observation = spatial.observeClanShipSupportFacilityV2(roomId, actor, ownerCreatedAt, true);
      assert.equal(observation.ownerCreatedAt, ownerCreatedAt);
      assert.equal(observation.kind, roomId === 'voliere' ? 'aviary' : 'drone-bay');
      assert.equal(observation.locationId, `clan-ship:${roomId}`);
      assert.equal(observation.active, true);
      assert.equal(observation.accessible, true);
      assert.ok(observation.ownerDistancePx < 0.06);
      for (const exit of room.doors) walk(roomId, actor, exit);
    }
  }
});

test('facility observation reports actual distance, pause and obstruction instead of claiming presence from room selection', () => {
  for (const roomId of ['voliere', 'reconnaissance']) {
    const room = rooms[roomId], actor = spatial.clanShipInteriorSpawn(roomId);
    const far = spatial.observeClanShipSupportFacilityV2(roomId, actor, ownerCreatedAt, true);
    assert.ok(far.ownerDistancePx > metrics.interactionReach);
    const paused = spatial.observeClanShipSupportFacilityV2(roomId, room.servicePoint, ownerCreatedAt, false);
    assert.equal(paused.active, false);
    assert.equal(paused.ownerDistancePx, 0);
    const box = room.fixtures[1].footprint;
    const occupied = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const blocked = spatial.observeClanShipSupportFacilityV2(roomId, occupied, ownerCreatedAt, true);
    assert.equal(blocked.accessible, false);
    assert.equal(spatial.observeClanShipSupportFacilityV2(roomId, { x: NaN, y: 650 }, ownerCreatedAt, true), null);
  }
  assert.equal(spatial.observeClanShipSupportFacilityV2('hangar', rooms.hangar.servicePoint, ownerCreatedAt, true), null);
});

test('new facilities are additive original rooms with full navigation to every established service', () => {
  for (const from of ['voliere', 'reconnaissance']) for (const to of ['hangar', 'armurerie', 'soins', 'conseil', 'archives', 'trophees', 'entrainement']) {
    const route = spatial.clanShipInteriorRoomRoute(from, to);
    assert.equal(route[0], from); assert.equal(route.at(-1), to);
    assert.equal(new Set(route).size, route.length);
    for (let index = 1; index < route.length; index++) {
      assert.ok(rooms[route[index - 1]].doors.some(door => door.targetRoomId === route[index]));
    }
    assert.match(rooms[from].subtitle, /original du clan/);
  }
});
