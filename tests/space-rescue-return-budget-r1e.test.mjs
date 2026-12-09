import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const sortie = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const docking = qa.load('app/game/systems/spaceRescueDockingR1ED.ts');
const ownerCreatedAt = '2026-12-08T10:00:00.000Z';
const proof = {ownerCreatedAt, rosterRevision: 11,
  crewIds: ['star-watch', 'black-suture', 'threshold-guard'],
  postIds: ['conseil', 'soins', 'hangar']};

function origin(atLeg = 8) {
  // Select an explicit deterministic zero-axis, sound port. No guessed hull ID
  // or campaign acquisition is used: these tests exercise the pure journal.
  for (let id = 1; id <= 100; id++) {
    const candidate = {ownerCreatedAt, tripId: `voyage-v159-${id}`,
      routeId: 'route-budget-test', hullInstanceId: 'owned-hull-budget-test',
      sourceSystemId: 'system-oseris', atLeg};
    const target = docking.rescueDockingTargetR1ED(candidate);
    if (target.lateral === 0 && !target.sealUnstable) return candidate;
  }
  throw Error('No deterministic sound zero-axis port in test seeds');
}

function mission(atLeg = 8) {
  const source = origin(atLeg);
  let state = null;
  return {
    get readout() { return state?.readout; },
    get record() { return state?.record; },
    get source() { return source; },
    try(command) { return sortie.actRescueSortieR1EB(state?.record ?? null, source, proof, command); },
    take(kind, direction) {
      const command = direction === undefined ? {kind} : {kind, direction};
      if (kind === 'reserve') command.proof = proof;
      const next = this.try(command);
      assert.ok(next, `rejected ${JSON.stringify(command)} at ${JSON.stringify(state?.readout)}`);
      // Re-import after every maneuver, so the rescue path cannot rely on
      // unsaved state, hidden counters or a reset of fuel and hull damage.
      const restored = sortie.inspectRescueSortieR1EB(
        JSON.parse(JSON.stringify(next.record)), source, proof);
      assert.deepEqual(restored.readout, next.readout);
      assert.deepEqual(restored.record, next.record);
      state = restored;
      return state.readout;
    },
  };
}

function launch(m) {
  m.take('reserve'); m.take('configure-pilot'); m.take('launch');
}
function arrive(m) {
  launch(m);
  m.take('pilot-steer', 1); m.take('pilot-throttle', 1);
  for (let sector = 0; sector < m.readout.legsRequired; sector++) m.take('pilot-burn');
  m.take('pilot-throttle', -1); m.take('pilot-steer', -1); m.take('pilot-hold');
}
function openAirlock(m) {
  for (const kind of ['dock-start', 'dock-scan', 'dock-approach', 'dock-approach',
    'dock-clamp-port', 'dock-clamp-starboard', 'dock-seal', 'dock-equalize', 'dock-open']) m.take(kind);
  assert.equal(m.readout.docking.phase, 'open');
}
function finishReturn(m) {
  const start = structuredClone(m.readout);
  let steps = 0;
  while (m.readout.phase !== 'closed-no-extraction') {
    const order = sortie.rescueSortieReturnOrderR1EB(m.readout);
    assert.ok(order, 'every active state has a real next exit maneuver');
    m.take(order.kind, order.direction);
    assert.ok(++steps <= 20, 'bounded safe return must terminate');
  }
  assert.equal(m.readout.legsFromBase, 0);
  assert.equal(m.readout.pilot.throttle, 0);
  assert.equal(m.readout.pilot.lateral, 0);
  assert.equal(m.readout.fuelRemaining, start.fuelRemaining - start.legsFromBase -
    (start.docking && start.docking.phase !== 'clear' ? 1 : 0));
  assert.equal(m.readout.pilot.integrityPercent, start.pilot.integrityPercent);
  assert.ok(m.record.orders.length <= sortie.RESCUE_SORTIE_MAX_REPLAY_ORDERS_R1EB);
  assert.equal(sortie.rescueSortieReturnRequiredR1EB(m.readout), false);
  assert.equal(sortie.rescueSortieReturnOrderR1EB(m.readout), null);
  return steps;
}

test('80 pilot maneuvers still allow braking, manual return and saved docking', () => {
  const m = mission(); launch(m);
  m.take('pilot-steer', 1); m.take('pilot-throttle', 1);
  for (let sector = 0; sector < 8; sector++) m.take('pilot-burn');
  while (m.readout.pilot.tacticalTicks < 80) {
    m.take('pilot-steer', m.readout.pilot.lateral === 1 ? 1 : -1);
  }
  assert.equal(m.readout.pilot.tacticalTicks, 80);
  assert.equal(sortie.rescueSortieReturnRequiredR1EB(m.readout), true);
  assert.equal(m.try({kind: 'recall'}), null, 'must brake first');
  assert.equal(m.try({kind: 'pilot-scan'}), null, 'reserve is not an unlimited play budget');
  finishReturn(m);
  assert.equal(m.readout.fuelRemaining, 2);
});

test('32 airlock operations cannot strand open doors, pressure or either clamp', () => {
  const m = mission(); arrive(m); openAirlock(m);
  while (m.readout.docking.steps < 32) {
    m.take(m.readout.docking.phase === 'open' ? 'dock-close' : 'dock-open');
  }
  assert.equal(m.readout.docking.phase, 'open');
  assert.equal(m.try({kind: 'recall'}), null, 'connected ships cannot turn away');
  assert.equal(sortie.rescueSortieReturnRequiredR1EB(m.readout), true);
  assert.equal(finishReturn(m), 20);
  assert.equal(m.readout.docking.phase, 'clear');
  assert.equal(m.readout.docking.portClamp, false);
  assert.equal(m.readout.docking.starboardClamp, false);
  assert.equal(m.readout.fuelRemaining, 0, 'both micro-burns and return were paid');
});

test('96-order historical journal remains readable and receives a bounded real return', () => {
  const m = mission(); arrive(m); openAirlock(m);
  // Closing and reopening nine times leaves six ordinary steps to disengage.
  for (let cycle = 0; cycle < 9; cycle++) { m.take('dock-close'); m.take('dock-open'); }
  for (const kind of ['dock-close', 'dock-depressurize', 'dock-unseal',
    'dock-release-starboard', 'dock-release-port', 'dock-withdraw']) m.take(kind);
  assert.equal(m.readout.docking.steps, 32);
  assert.equal(m.readout.docking.phase, 'clear');
  m.take('recall');
  // These controls were valid in the old journal despite the cleared sas
  // having reached its own cap. Do not retroactively reject that history.
  while (m.readout.ordersUsed < 96) {
    m.take('pilot-steer', m.readout.pilot.lateral === 0 ? 1 : -1);
  }
  assert.ok(m.readout.pilot.tacticalTicks < 80);
  assert.equal(m.readout.ordersUsed, 96);
  assert.ok(sortie.inspectRescueSortieR1EB(m.record, m.source, proof).record);
  assert.equal(m.try({kind: 'pilot-scan'}), null);
  finishReturn(m);
  assert.ok(m.readout.ordersUsed > 96);
});

test('crossing a cap rejects new optional operations even when forged into the saved journal', () => {
  const m = mission(); arrive(m); openAirlock(m);
  while (m.readout.docking.steps < 32) {
    m.take(m.readout.docking.phase === 'open' ? 'dock-close' : 'dock-open');
  }
  m.take('safe-return-step');
  assert.equal(m.readout.docking.steps, 33);
  assert.equal(m.try({kind: 'dock-open'}), null);
  const forged = structuredClone(m.record);
  forged.orders.push({kind: 'dock-open'});
  assert.equal(sortie.inspectRescueSortieR1EB(forged, m.source, proof).record, null);
  finishReturn(m);
});

test('return reserve handles every allowed route length without new damage or fuel', () => {
  for (let atLeg = 0; atLeg <= 8; atLeg++) {
    const m = mission(atLeg); arrive(m); openAirlock(m);
    while (m.readout.docking.steps < 32) {
      m.take(m.readout.docking.phase === 'open' ? 'dock-close' : 'dock-open');
    }
    finishReturn(m);
    assert.equal(m.readout.fuelRemaining, 0);
    assert.equal(m.readout.pilot.integrityPercent, 100);
  }
});

test('return reserve aligns at the launch bay before an exhausted outbound cancellation', () => {
  const m = mission(); launch(m);
  for (let index = 0; index < 79; index++) m.take('pilot-steer', index % 2 === 0 ? 1 : -1);
  m.take('pilot-throttle', 1);
  assert.equal(m.readout.pilot.lateral, 1);
  assert.equal(m.readout.pilot.throttle, 1);
  finishReturn(m);
  assert.equal(m.readout.fuelRemaining, 18);
});
