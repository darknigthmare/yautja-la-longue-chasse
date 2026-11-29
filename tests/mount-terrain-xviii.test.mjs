import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const riding = qa.load('app/game/systems/mobility/mountRidingV156.ts');
const terrain = qa.load('app/game/systems/mobility/mountTerrainXVIII.ts');
const saves = qa.load('app/game/save.ts');
const dev = qa.load('app/dev/exercise-fixtures.ts');
const owner = '2026-11-29T17:00:00.000Z';
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
const go = { ...idle, throttle: 1 };
const flight = terrain.FLIGHT_CLIFFS_XVIII;
const galleries = terrain.WYRM_GALLERIES_XVIII;

function fixture() {
  return dev.prepareDevExercise(saves.defaultSave(owner), 'dev-mount-terrain');
}

function transact(save, order, accepted = true) {
  const snapshot = JSON.stringify(save);
  const result = riding.actMountRideV156(save, {
    ownerCreatedAt: owner, expectedRevision: save.mountRidesV156?.revision ?? 0, ...order,
  });
  assert.equal(result.accepted, accepted, result.message);
  assert.equal(JSON.stringify(save), snapshot, 'la transaction est pure');
  if (!accepted) return save;
  return { ...save, mountRidesV156: result.rides, mountsV153: result.mounts ?? save.mountsV153 };
}

function begin(save, layout) {
  return transact(save, { type: 'mount', mountId: layout.mountId, arena: layout.id });
}

function pose(save) {
  return save.mountRidesV156.active.course;
}

function batch(save, input, n) {
  return transact(save, { type: 'ride', rideId: save.mountRidesV156.active.id, inputs: Array(n).fill(input) });
}

function aim(course, x, y) {
  const relative = Math.atan2(y - course.y, x - course.x) - course.heading;
  const difference = Math.atan2(Math.sin(relative), Math.cos(relative));
  return Math.abs(difference) > .036 ? Math.sign(difference) : 0;
}

const near = (x, y, distance) => course => Math.hypot(course.x - x, course.y - y) < distance;
const face = (x, y) => course => ({ ...idle, brake: true, steer: aim(course, x, y) });
const faced = (x, y) => course => aim(course, x, y) === 0 && Math.abs(course.speed) < 6;
const runTo = (x, y, boost = false) => course => ({ ...go, boost, steer: aim(course, x, y) });
const landAt = (x, y) => course => ({
  ...runTo(x, y)(course),
  brake: near(x, y, (course.terrain.height - 8) * 34 / 27 + 45)(course),
});

function playLeg(save, inputFor, finished) {
  const startingTick = pose(save).tick;
  const active = save.mountRidesV156.active;
  const arena = riding.mountRideArenaV156(active.arena, active.mountId);
  while (!finished(pose(save)) && pose(save).tick - startingTick < 1800) {
    let predicted = pose(save);
    const inputs = [];
    while (!finished(predicted) && inputs.length < 60) {
      assert.equal(predicted.panicked, false, JSON.stringify(predicted));
      const input = inputFor(predicted);
      inputs.push(input);
      predicted = riding.stepMountRideV156(predicted, input, active.mountId, active.bond, arena);
    }
    save = transact(save, { type: 'ride', rideId: active.id, inputs });
    assert.deepEqual(pose(save), predicted, 'la prédiction et la commande de campagne rejouent la même course');
  }
  assert.ok(finished(pose(save)), JSON.stringify(pose(save)));
  return save;
}

function restore(save) {
  const values = new Map();
  const storage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  };
  const receipt = saves.writeSaveWithStatus(save, storage);
  assert.ok(receipt.persisted, receipt.failure);
  const restored = saves.loadSaveWithStatus(storage).save;
  assert.deepEqual(restored.mountRidesV156, save.mountRidesV156);
  assert.deepEqual(saves.parseSaveImport(saves.exportSave(restored)).save.mountRidesV156, save.mountRidesV156);
  return restored;
}

function acceptReturn(save, layout) {
  const rideId = save.mountRidesV156.active.id;
  assert.equal(pose(save).impacts, 0);
  assert.ok(riding.mountRidePassedV156(pose(save), layout.id));
  const done = transact(save, { type: 'return', rideId });
  assert.equal(done.mountRidesV156.lastReport.result, 'passed');
  assert.equal(done.mountRidesV156.lastReport.arena, layout.id);
  assert.equal(done.mountRidesV156.lastReport.bondGain, 4);
  assert.equal(done.mountsV153.mounts.find(m => m.id === layout.mountId).bond, 54);
  assert.ok(done.mountsV153.mounts.find(m => m.id === layout.mountId).fatigue > 0);
  transact(done, { type: 'return', rideId }, false);
  return restore(done);
}

test('les deux sorties exigent leur monture et préservent les anciennes chevauchées sans terrain', () => {
  const save = fixture();
  assert.deepEqual(save.mountsV153.mounts.map(m => [m.id, m.bond]), [[flight.mountId, 50], [galleries.mountId, 50]]);
  transact(save, { type: 'mount', mountId: galleries.mountId, arena: flight.id }, false);
  const untamed = structuredClone(save);
  untamed.mountsV153.mounts[0].bond = 49;
  transact(untamed, { type: 'mount', mountId: flight.mountId, arena: flight.id }, false);

  const legacy = transact(save, { type: 'mount', mountId: flight.mountId });
  assert.equal(Object.hasOwn(pose(legacy), 'terrain'), false);
  restore(batch(legacy, go, 60));
  const tampered = begin(save, flight);
  delete pose(tampered).terrain;
  assert.equal(riding.inspectMountRidesV156(tampered.mountRidesV156, owner, tampered.mountsV153).status, 'invalid-save');
});

test('Razorwing : vol et reprise, franchissement de l’éperon, deux atterrissages et crédit unique', () => {
  let save = begin(fixture(), flight);
  save = playLeg(save, runTo(510, 490, true), course => course.checkpoint === 1);
  assert.ok(pose(save).terrain.height >= 18);
  assert.deepEqual(pose(save).npcTicks, [0, 0]);
  transact(save, { type: 'return', rideId: save.mountRidesV156.active.id }, false);
  save = restore(save);
  save = playLeg(save, runTo(810, 460), course => course.checkpoint === 2);
  assert.ok(pose(save).terrain.height >= 38);
  save = playLeg(save, landAt(780, 145), course => course.checkpoint === 3);
  assert.equal(pose(save).terrain.height, 0);
  assert.equal(pose(save).speed, 0);
  assert.equal(riding.mountRideAtDepotV156(pose(save)), false);
  save = playLeg(save, face(660, 490), faced(660, 490));
  save = playLeg(save, runTo(660, 490, true), near(660, 490, 80));
  save = playLeg(save, landAt(140, 490), riding.mountRideAtDepotV156);
  acceptReturn(save, flight);
});

test('Razorwing : perdre son élan hors d’une corniche force la récupération et conserve la blessure', () => {
  let save = begin(fixture(), flight);
  save = playLeg(save, () => ({ ...go, boost: true }), course => course.x >= 223);
  save = playLeg(save, () => idle, course => course.panicked);
  const course = pose(save);
  assert.equal(course.terrain.height, 0);
  assert.equal(course.impacts, 1);
  assert.equal(course.injury, 15);
  const recovered = transact(save, { type: 'dismount', rideId: save.mountRidesV156.active.id });
  assert.equal(recovered.mountsV153.mounts[0].injury, 15);
  assert.equal(recovered.mountRidesV156.lastReport.bondGain, 0);
});

test('Burrow Wyrm : la roche bloque sans blesser, cavité détectée, reprise et retour après émergence', () => {
  let save = begin(fixture(), galleries);
  save = batch(save, { ...idle, interact: true }, 18);
  assert.equal(pose(save).terrain.underground, true, 'maintenir Interagir ne bascule pas plusieurs fois');
  save = playLeg(save, runTo(540, 490), near(540, 490, 38));
  save = playLeg(save, face(540, 320), faced(540, 320));
  save = playLeg(save, runTo(540, 320), course => course.terrain.rockRefusal);
  assert.equal(pose(save).injury, 0);
  assert.equal(pose(save).speed, 0);
  assert.ok(pose(save).y >= 420);

  save = begin(fixture(), galleries);
  save = batch(save, { ...idle, interact: true }, 1);
  save = playLeg(save, runTo(786, 490), near(786, 490, 38));
  assert.equal(pose(save).checkpoint, 1);
  save = playLeg(save, face(782, 160), faced(782, 160));
  save = playLeg(save, runTo(782, 147), near(782, 147, 36));
  assert.equal(pose(save).checkpoint, 2);
  assert.equal(pose(save).terrain.cavityFound, true);
  save = restore(save);
  save = playLeg(save, face(541, 147), faced(541, 147));
  save = playLeg(save, runTo(541, 147), near(541, 147, 41));
  save = batch(save, { ...idle, brake: true, interact: true }, 1);
  assert.equal(pose(save).checkpoint, 3);
  assert.equal(pose(save).terrain.underground, false);
  assert.ok(pose(save).terrain.opening.closesAt > pose(save).tick);
  let waiting = save;
  for (let i = 0; i < 13; i++) waiting = batch(waiting, { ...idle, brake: true }, 60);
  assert.equal(pose(waiting).terrain.opening, null);
  save = playLeg(save, runTo(140, 147), near(140, 147, 37));
  save = playLeg(save, face(140, 490), faced(140, 490));
  save = playLeg(save, course => ({ ...runTo(140, 490)(course), brake: near(140, 490, 38)(course) }), riding.mountRideAtDepotV156);
  acceptReturn(save, galleries);
});
