// Run from the repository root:
//   node art-source/clan-war-v239/rts-independent-review.mjs
// Independent, bounded reproductions of two RTS13 review findings. These are
// navigation/boundary fixtures, not victories under native combat conditions.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';

const root = process.cwd();
const modules = [
  'clanWarRtsTraversalMissionsV239', 'clanWarRtsExtendedMissionsV238',
  'clanWarRtsMissionContractsV237', 'clanWarRtsTacticsV236',
  'clanWarRtsLogisticsV235', 'clanWarRts25dV234', 'clanWarBibleV6',
];
const bundle = await build({
  stdin: { contents: modules.map(name => `export * from './app/game/systems/${name}';`).join(''), resolveDir: root },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent',
});
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const live = state => state.units.filter(unit => unit.side === 'ally' && unit.status === 'active');
const findUnit = (state, id) => state.units.find(unit => unit.id === id);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = item => ({ x: item.x, y: item.y });
const step = (state, seconds = .1) => api.stepWarRts25dV239(state, seconds);
const signal = state => api.warRtsMissionSignalActiveV239(state, state.missionV239.devices[0].id);
const proofPath = 'art-source/clan-war-v239/rts-independent-review-proof.json';
let commandCount = 0;
let checkpointCount = 0;

function command(state, order) {
  const result = api.commandWarRts25dV239(state, order);
  assert.equal(result.accepted, true, result.message);
  commandCount++;
  return result.state;
}
function action(state, name, ...ids) {
  return command(state, { kind: 'mission-action', actionId: `W239-${state.mission.id}-${name}`, unitIds: ids });
}
function advance(state, seconds, until) {
  for (let i = 0; i < Math.ceil(seconds / .1) && state.phase === 'active' && !until?.(state); i++) state = step(state);
  return state;
}
function checkpoint(state) {
  const raw = api.serializeWarRts25dV239(state);
  const restored = api.restoreWarRts25dV239(raw, rules);
  assert.ok(restored, `Checkpoint rejected at ${state.time}s`);
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV239(restored)), JSON.parse(raw));
  assert.equal(api.warRtsLogisticsBalanceV235(restored).balanced, true);
  checkpointCount++;
  return restored;
}
function sail(state, berth) {
  state = advance(action(state, `sail-${berth}`), 45, next => next.missionV239.boarding.phase === 'moored');
  assert.equal(state.missionV239.boarding.berthId, `W239-${state.mission.id}-${berth}`);
  return state;
}
function disembark(state) {
  return advance(action(state, 'disembark'), 8, next => !next.missionV239.transits.length && !next.missionV239.orders.some(order => order.operation === 'disembark'));
}
function heavyGroupAtDock() {
  let state = api.createWarRts25dV239('W3-RTS13', rules);
  // Explicit fixture: disable every enemy. Allied movement, occupations,
  // loading, unloading, lever work and inventory all use public commands.
  for (const enemy of state.units.filter(unit => unit.side === 'enemy')) {
    Object.assign(enemy, { hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] });
  }
  state = step(state);
  state = disembark(sail(state, 'beach'));
  const guard = live(state).find(unit => unit.unitId === 'W3-U07').id;
  const heavies = live(state).filter(unit => unit.unitId === 'W3-U26').map(unit => unit.id);
  assert.equal(heavies.length, 3);
  state = action(state, 'hold-lever', guard);
  state = sail(state, 'home');
  state = advance(action(state, 'board', ...heavies), 12, next => next.missionV239.boarding.passengerIds.length === 3);
  assert.equal(state.missionV239.boarding.passengerIds.length, 3);
  state = sail(state, 'dock');
  state = advance(state, 20, signal);
  assert.equal(signal(state), true);
  state = disembark(state);
  assert.equal(state.missionV239.boarding.passengerIds.length, 0);
  assert.equal(state.missionV239.boarding.landedUnitIds.length, 3);
  return { state: checkpoint(state), guard, heavies };
}

function heldLeverProbe() {
  const counts = { commands: commandCount, checkpoints: checkpointCount };
  let { state, guard, heavies } = heavyGroupAtDock();
  const ids = state.units.map(unit => unit.id), rav = state.ravRemaining;
  state = action(state, 'board', ...heavies);
  state = command(state, { kind: 'hold', unitIds: [guard] });
  assert.equal(signal(state), false);
  assert.equal(state.missionV239.transits.length, 0);
  const before = {
    time: state.time, leverActive: signal(state), passengers: [...state.missionV239.boarding.passengerIds],
    pendingBoardIds: state.missionV239.orders.filter(order => order.operation === 'board').flatMap(order => order.unitIds),
  };
  state = checkpoint(state);
  state = advance(state, 12, next => next.missionV239.boarding.passengerIds.length === 3);
  assert.equal(signal(state), false);
  assert.equal(state.missionV239.boarding.passengerIds.length, 0, 'Heavy boarding completed without the held lever');
  assert.equal(state.missionV239.transits.some(transit => transit.kind === 'board'), false);
  assert.ok(heavies.every(id => findUnit(state, id).status === 'active'));
  assert.deepEqual(state.units.map(unit => unit.id), ids);
  assert.equal(state.ravRemaining, rav);
  state = checkpoint(state);
  return {
    id: 'heavy-boarding-after-lever-release', passed: true,
    fixture: 'All enemy combatants disabled at setup; lever and transport use public commands. Release occurs before the first boarding step.',
    before,
    after: { time: state.time, leverActive: signal(state), passengers: state.missionV239.boarding.passengerIds, transits: state.missionV239.transits, heavyIds: heavies, restorable: true, ravUnchanged: true, identitiesUnchanged: true },
    acceptedCommands: commandCount - counts.commands, exactCheckpointRoundTrips: checkpointCount - counts.checkpoints,
  };
}

function sinkingCarrierProbe() {
  const counts = { commands: commandCount, checkpoints: checkpointCount };
  let { state, heavies } = heavyGroupAtDock();
  const cargoId = state.missionV239.objects[0].id, carrierId = heavies[0];
  const cargo = state.missionV239.objects[0];
  state = command(state, { kind: 'move', unitIds: [carrierId], point: { x: cargo.x - 100, y: cargo.y + 70 } });
  state = advance(state, 30);
  state = advance(action(state, `pickup-${cargoId}`, carrierId), 8, next => next.missionV239.objects[0].carrierId === carrierId);
  assert.equal(state.missionV239.objects[0].carrierId, carrierId);
  state = advance(action(state, 'board', ...heavies), 40, next => next.missionV239.boarding.passengerIds.length === 3);
  assert.equal(state.missionV239.boarding.passengerIds.length, 3);
  state = sail(state, 'home');
  state = advance(action(state, 'disembark'), .9);
  const transit = state.missionV239.transits.find(item => item.unitId === carrierId);
  assert.equal(transit?.kind, 'disembark');
  assert.ok(distance(findUnit(state, carrierId), state.missionV239.boarding) > 70);
  assert.equal(api.canStandWarRts25dV234(state.missionV239.planeTerrains[0], state.missionV239.objects[0], 0, true), false);

  // Boundary fixture: reactivate one ORIGINAL U09, preserving its role and
  // combat statistics, and put the hull at one HP. The engine executes the hit.
  const shooter = state.units.find(unit => unit.side === 'enemy' && unit.unitId === 'W3-U09');
  assert.ok(shooter);
  Object.assign(shooter, { status: 'active', hp: shooter.maxHp, cooldown: 0, x: 330, y: 1400, order: { kind: 'hold' }, path: [], queue: [] });
  state.missionV239.unitLevels[shooter.id] = 0;
  state.missionV239.boarding.integrity = 1;
  state.missionV239.nextBoatHitAt = state.time;
  assert.equal(api.sightWarRts25dV234(state, shooter, state.missionV239.boarding), true);
  assert.ok(distance(shooter, state.missionV239.boarding) <= shooter.range);
  const ids = state.units.map(unit => unit.id), rav = state.ravRemaining;
  const before = {
    time: state.time, restorable: true, boat: point(state.missionV239.boarding), boatHp: 1,
    carrier: { id: carrierId, ...point(findUnit(state, carrierId)), distanceFromBoat: distance(findUnit(state, carrierId), state.missionV239.boarding) },
    transit: structuredClone(transit), cargo: structuredClone(state.missionV239.objects[0]),
    shooter: { id: shooter.id, role: shooter.unitId, ...point(shooter), attack: shooter.attack, range: shooter.range },
  };
  state = checkpoint(state);
  state = step(state, .034);
  const body = findUnit(state, carrierId), lostCargo = state.missionV239.objects[0], boat = state.missionV239.boarding;
  assert.equal(boat.phase, 'destroyed');
  assert.equal(body.status, 'down');
  assert.equal(body.hp, 0);
  assert.ok(boat.lostPassengerIds.includes(carrierId));
  assert.equal(lostCargo.id, cargoId);
  assert.equal(lostCargo.status, 'lost', 'Sunk passenger cargo was dropped onto inaccessible water');
  assert.equal(lostCargo.carrierId, null);
  assert.deepEqual(point(lostCargo), point(body));
  assert.equal(api.canStandWarRts25dV234(state.missionV239.planeTerrains[0], lostCargo, 0, true), false);
  assert.ok(state.effects.some(effect => effect.kind === 'shot' && effect.sourceId === shooter.id && effect.targetId === boat.id));
  assert.deepEqual(state.units.map(unit => unit.id), ids);
  assert.equal(state.ravRemaining, rav);
  state = checkpoint(state);
  const corpse = point(findUnit(state, carrierId));
  state = checkpoint(step(state, .1));
  assert.deepEqual(point(findUnit(state, carrierId)), corpse, 'The corpse moved after the sinking');
  assert.deepEqual(point(state.missionV239.objects[0]), corpse);
  return {
    id: 'sinking-carrier-over-70-pixels-from-hull', passed: true,
    fixture: 'Enemy combatants disabled during the genuine command-driven cargo route; one original U09 reactivated at (330,1400), hull set to 1 HP and boat-hit timer made due during a 0.9-second disembark. Native damage resolves the sinking.',
    before,
    after: { time: state.time, boatPhase: boat.phase, lostPassengerIds: boat.lostPassengerIds, carrier: { id: carrierId, status: body.status, hp: body.hp, ...corpse }, cargo: state.missionV239.objects[0], restorable: true, corpseRemainedInPlace: true, ravUnchanged: true, identitiesUnchanged: true },
    acceptedCommands: commandCount - counts.commands, exactCheckpointRoundTrips: checkpointCount - counts.checkpoints,
  };
}

const probes = [heldLeverProbe(), sinkingCarrierProbe()];
const scriptPath = 'art-source/clan-war-v239/rts-independent-review.mjs';
const sourceFiles = [...modules.map(name => `app/game/systems/${name}.ts`), scriptPath];
const proof = {
  schemaVersion: 1, command: `node ${scriptPath}`, passed: probes.length, failed: 0,
  scope: 'Independent confirmation of the two previously reproduced RTS13 defects only.',
  limitations: [
    'These are explicit navigation and boundary fixtures, not victories under native combat conditions.',
    'No browser, visual/pixel assessment, global test suite, TypeScript compilation or production build is performed.',
    'This confirmation checks release before boarding starts; the engine regression suite owns additional mid-transit guard-loss cases.',
    'The sinking fixture carries the mission cargo with no hauled RAV; it does not independently exercise an immersed RAV shipment.',
    'Source hashes identify the reviewed code. No claim is made about complete Bible coverage or exhaustive checkpoint validation.',
  ],
  sourceSha256: Object.fromEntries(sourceFiles.map(path => [path, createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex')])),
  acceptedCommands: commandCount, exactCheckpointRoundTrips: checkpointCount, probes,
};
writeFileSync(resolve(root, proofPath), JSON.stringify(proof, null, 2) + '\n');
console.log(JSON.stringify({ passed: proof.passed, failed: proof.failed, acceptedCommands: commandCount, exactCheckpointRoundTrips: checkpointCount, proofPath }, null, 2));
