/** Native RTS14 exercise: run from the repository root. No state fixtures,
 * enemy neutralization, coordinate edits, free resources or mission flags.
 * The JSON on stdout is a reproducible engine proof, not a browser recipe. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsCargoMissionsV240';export * from './app/game/systems/clanWarRtsLogisticsV235';export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
let state = api.createWarRts25dV240('W3-RTS14', rules);
const initialIds = state.units.map(u => u.id), initialHp = Object.fromEntries(state.units.map(u => [u.id, u.hp]));
const checkpoints = [], commands = [];
let maximumLoad = 0;
const live = () => state.units.filter(u => u.side === 'ally' && u.status === 'active');
const role = (roleId, i = 0) => live().filter(u => u.unitId === roleId)[i].id;
function command(value) {
  const result = api.commandWarRts25dV240(state, value);
  assert.equal(result.accepted, true, result.message);
  commands.push({ time: state.time, command: value }); state = result.state;
}
function action(name, ...unitIds) { command({ kind: 'mission-action', actionId: 'W240-W3-RTS14-' + name, unitIds }); }
function advance(seconds, until) {
  for (let i = 0; i < Math.ceil(seconds / .1) && state.phase === 'active' && !until?.(); i++) {
    state = api.stepWarRts25dV240(state, .1);
    maximumLoad = Math.max(maximumLoad, state.missionV240.boarding.load);
  }
}
function checkpoint(stage) {
  const raw = api.serializeWarRts25dV240(state), restored = api.restoreWarRts25dV240(raw, rules);
  assert.ok(restored, `Checkpoint rejected at ${stage}`);
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV240(restored)), JSON.parse(raw));
  assert.equal(api.warRtsLogisticsBalanceV235(restored).balanced, true); state = restored;
  checkpoints.push({ stage, time: state.time, phase: state.phase, liveAllies: live().length,
    loadedLots: state.missionV240.lots.filter(l => l.status === 'delivered').length,
    recoveredLots: state.missionV240.report.objectIds.length, peopleAboard: state.missionV240.boarding.passengerIds.length,
    extractedPeople: state.missionV240.report.extractedUnitIds.length, hullIntegrity: state.missionV240.boarding.integrity,
    rivalPeopleLanded: state.missionV240.enemyBoat.landedUnitIds.length,
    snapshotSha256: createHash('sha256').update(raw).digest('hex') });
}

try {
  checkpoint('initial');
  action('install', role('W3-U20'));
  action('guard', role('W3-U07'), role('W3-U07', 1));
  action('align-' + state.missionV240.lots[0].id, role('W3-U19'), role('W3-U19', 1));
  advance(40, () => state.missionV240.winch.phase === 'ready' && state.missionV240.highRoute.active && state.missionV240.lots[0].aligned);
  assert.equal(state.missionV240.winch.phase, 'ready'); assert.equal(state.missionV240.highRoute.active, true);
  assert.equal(state.missionV240.lots[0].aligned, true); checkpoint('prepared');
  for (let i = 0; i < 3; i++) {
    const lotId = state.missionV240.lots[i].id;
    if (!state.missionV240.lots[i].aligned) {
      action('align-' + lotId, role('W3-U19'), role('W3-U19', 1));
      advance(25, () => state.missionV240.lots[i].aligned);
    }
    if (state.missionV240.tide.phase === 'high') advance(40, () => state.missionV240.tide.phase !== 'high');
    action('haul-' + lotId, role('W3-U20'), role('W3-U19', 2));
    advance(65, () => state.missionV240.lots[i].status === 'delivered');
    assert.equal(state.missionV240.lots[i].status, 'delivered'); checkpoint('loaded-' + (i + 1));
  }
  assert.equal(state.missionV240.report.objectIds.length, 0);
  const people = live().map(u => u.id);
  action('board', ...people); advance(40, () => people.every(id => state.missionV240.boarding.passengerIds.includes(id)));
  assert.equal(state.missionV240.boarding.passengerIds.length, 8); checkpoint('people-boarded');
  assert.equal(state.missionV240.highRoute.active, false);
  assert.equal(api.warRtsMissionObjectivesV240(state).find(o => o.id === 'W240-W3-RTS14-objective-guard').completed, true);
  action('sail-home'); advance(25, () => state.missionV240.boarding.phase === 'moored'); checkpoint('home-berth');
  action('disembark', ...people); advance(15, () => !state.missionV240.boarding.passengerIds.length && !state.missionV240.transits.length); checkpoint('people-landed');
  command({ kind: 'mission-evacuate', unitIds: people }); advance(15); checkpoint('returned');
  assert.equal(state.phase, 'victory'); assert.equal(state.missionV240.report.objectIds.length, 3);
  assert.equal(state.missionV240.report.extractedUnitIds.length, 8); assert.equal(state.missionV240.report.lostUnitIds.length, 0);
  assert.equal(state.missionV240.report.campaignApplied, false); assert.deepEqual(state.units.map(u => u.id), initialIds);
  assert.ok(maximumLoad <= state.missionV240.boarding.capacity);
  const files = ['app/game/systems/clanWarRtsCargoMissionsV240.ts', 'tests/clan-war-rts-cargo-missions-v240.test.mjs', 'scripts/qa-clan-war-rts14-v240.mjs'];
  const hashes = Object.fromEntries(await Promise.all(files.map(async file => [file, createHash('sha256').update(await readFile(file)).digest('hex')])));
  console.log(JSON.stringify({ scenario: 'W3-RTS14', mode: 'native-engine', fixtureMutations: [], enemiesActive: true,
    commands, checkpoints, result: state.missionV240.report, time: state.time, maximumLoad, capacity: state.missionV240.boarding.capacity,
    balance: api.warRtsLogisticsBalanceV235(state), ammunitionRavSpent: state.logisticsV235.ammunitionSpent,
    hpChanges: state.units.filter(u => u.hp !== initialHp[u.id]).map(u => ({ id: u.id, side: u.side, initial: initialHp[u.id], final: u.hp, status: u.status })),
    sourceHashes: hashes, limitations: ['One deterministic route and source composition; not a balance certification.', 'Engine commands and checkpoints; no browser, Canvas or FPS assertion.'] }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ error: String(error.message).slice(0, 1000), phase: state.phase, time: state.time, checkpoints }, null, 2));
  process.exitCode = 1;
}
