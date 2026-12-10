import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

export async function loadRtsV241() {
  const modules = ['clanWarRtsBeaconMissionsV241', 'clanWarRtsCargoMissionsV240', 'clanWarRtsTraversalMissionsV239', 'clanWarRtsTacticsV236', 'clanWarRtsLogisticsV235', 'clanWarRts25dV234', 'clanWarBibleV6'];
  const bundle = await build({ stdin: { contents: modules.map(name => `export * from './app/game/systems/${name}';`).join('\n'), resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
  return import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
}

/** Player commands only. No positions, health, cooldowns, mission flags, unit
 * identities, resources or enemy state are changed by this native route. */
export function runRts15NativeV241(api) {
  const rules = api.DEFAULT_WAR_RULES_V6;
  let state = api.createWarRts25dV241('W3-RTS15', rules);
  const original = state.units.map(u => ({ id: u.id, side: u.side, role: u.unitId, maxHp: u.maxHp }));
  const people = state.units.filter(u => u.side === 'ally').map(u => u.id), commands = [], checkpoints = [], milestones = [];
  const id = name => 'W241-W3-RTS15-' + name;
  let allyShots = 0, enemyShots = 0;
  function command(value) {
    commands.push({ time: state.time, command: structuredClone(value) });
    const result = api.commandWarRts25dV241(state, value); assert.equal(result.accepted, true, result.message); state = result.state;
  }
  function advance(limit, until) {
    for (let n = 0; n < Math.ceil(limit * 10) && state.phase === 'active' && !until(state); n++) {
      const first = state.nextEffect; state = api.stepWarRts25dV241(state, .1);
      allyShots += state.effects.filter(e => e.id >= first && e.kind === 'shot' && e.side === 'ally').length;
      enemyShots += state.effects.filter(e => e.id >= first && e.kind === 'shot' && e.side === 'enemy').length;
    }
    assert.equal(until(state), true, `Route stopped at ${state.time.toFixed(2)} s: ${state.lastMessage}`);
  }
  function checkpoint(label) {
    const saved = api.serializeWarRts25dV241(state), restored = api.restoreWarRts25dV241(saved, rules);
    assert.ok(restored, `Checkpoint rejected: ${label}`);
    assert.deepEqual(JSON.parse(api.serializeWarRts25dV241(restored)), JSON.parse(saved));
    state = restored;
    checkpoints.push({ label, time: state.time, sha256: createHash('sha256').update(saved).digest('hex') });
    assert.equal(api.warRtsLogisticsBalanceV235(state).balanced, true);
  }
  function milestone(label) { checkpoint(label); milestones.push({ label, time: state.time, phase: state.phase, signal: state.missionV241.signal, lens: state.missionV241.lens.placement, returned: state.missionV241.extraction.extractedUnitIds.length }); }
  checkpoint('native-start');
  command({ kind: 'mission-action', actionId: id('west-stairs-up'), unitIds: people });
  advance(25, s => s.missionV241.transits.length > 0);
  checkpoint('during-first-ascent');
  advance(55, s => people.every(uid => api.warRtsUnitLevelV241(s, uid) === 1 && !s.missionV241.transits.some(t => t.unitId === uid)));
  milestone('four-source-people-on-upper-plane');
  command({ kind: 'mission-action', actionId: id('observe'), unitIds: [people[0]] });
  advance(20, s => s.missionV241.observed); milestone('false-signal-identified');
  command({ kind: 'attack-move', unitIds: people, point: { x: 1400, y: 1020, level: 1 }, formation: 'line' });
  advance(45, () => enemyShots > 0);
  checkpoint('during-upper-guard-combat');
  advance(45, s => !s.units.some(u => u.side === 'enemy' && api.warRtsUnitLevelV241(s, u) === 1 && u.status === 'active'));
  milestone('upper-guards-defeated-by-native-combat');
  const survivors = state.units.filter(u => u.side === 'ally' && u.status === 'active').map(u => u.id);
  assert.deepEqual(survivors, people.slice(1), 'This recorded route loses the forward scout in actual combat.');
  command({ kind: 'mission-action', actionId: id('disable'), unitIds: [people[1]] });
  advance(40, s => s.missionV241.signal === 'off'); milestone('tower-disabled-intact');
  command({ kind: 'mission-action', actionId: id('pickup'), unitIds: [people[1]] });
  advance(8, s => s.missionV241.lens.placement === 'carried'); milestone('same-lens-carried');
  command({ kind: 'mission-action', actionId: id('west-stairs-down'), unitIds: survivors });
  advance(60, s => survivors.every(uid => api.warRtsUnitLevelV241(s, uid) === 0 && !s.missionV241.transits.some(t => t.unitId === uid)));
  milestone('three-survivors-descended');
  command({ kind: 'mission-drop', objectId: state.missionV241.lens.id });
  milestone('same-lens-deposited-on-the-ground');
  command({ kind: 'mission-action', actionId: id('pickup'), unitIds: [people[2]] });
  advance(8, s => s.missionV241.lens.carrierId === people[2]);
  milestone('same-lens-transferred-to-surviving-U13');
  command({ kind: 'mission-action', actionId: id('relight'), unitIds: [people[1]] });
  advance(30, s => s.missionV241.returnBeacon.phase === 'ready'); milestone('return-beacon-relit-on-site');
  command({ kind: 'mission-evacuate', unitIds: survivors });
  advance(35, s => s.phase !== 'active'); milestone('physical-return');
  assert.equal(state.phase, 'victory'); assert.equal(state.missionV241.lens.placement, 'recovered');
  assert.deepEqual(state.missionV241.extraction.extractedUnitIds, survivors);
  assert.deepEqual(state.missionV241.extraction.lostUnitIds, [people[0]]);
  assert.deepEqual(state.units.map(u => ({ id: u.id, side: u.side, role: u.unitId, maxHp: u.maxHp })), original);
  assert.ok(allyShots > 0 && enemyShots > 0);
  assert.ok(state.units.some(u => u.side === 'ally' && u.hp < u.maxHp));
  assert.equal(state.missionV241.report.campaignApplied, false);
  return {
    state,
    receipt: { version: 241, scenario: 'W3-RTS15', fixtureMutations: [], sourcePeople: original, commands, checkpoints, milestones, result: state.phase, time: state.time,
      returned: [...state.missionV241.extraction.extractedUnitIds], lost: [...state.missionV241.extraction.lostUnitIds], lens: { ...state.missionV241.lens }, towerState: state.missionV241.towerState,
      combat: { allyShots, enemyShots, survivors: state.units.filter(u => u.side === 'ally' && u.status === 'evacuated').map(u => ({ id: u.id, hp: u.hp, maxHp: u.maxHp, status: u.status })), casualties: state.units.filter(u => u.side === 'ally' && u.status === 'down').map(u => ({ id: u.id, hp: u.hp, maxHp: u.maxHp, status: u.status, x: u.x, y: u.y, level: api.warRtsUnitLevelV241(state, u) })), enemies: state.units.filter(u => u.side === 'enemy').map(u => ({ id: u.id, hp: u.hp, status: u.status })), enemyAmmunition: structuredClone(state.missionV241.ammunition) },
      logistics: api.warRtsLogisticsBalanceV235(state), campaignApplied: false,
      limits: ['Headless engine command route, not a browser victory or a performance measurement.', 'One authored composition and route; no claim that every composition is balanced.', 'The forward U02 scout is killed in real combat; the other three source people return, including wounded U05 and U13.', 'The lens is deposited and picked up by U13, giving U05 free hands to relight the return beacon.', 'Tower is left physically unoccupied after all allied survivors leave; the lens is actually returned.'] },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const api = await loadRtsV241(), { receipt } = runRts15NativeV241(api);
  const paths = ['scripts/qa-clan-war-rts15-v241.mjs', 'app/game/systems/clanWarRtsBeaconMissionsV241.ts', 'app/game/systems/clanWarRtsCargoMissionsV240.ts', 'app/game/systems/clanWarRtsTraversalMissionsV239.ts', 'app/game/systems/clanWarRtsExtendedMissionsV238.ts', 'app/game/systems/clanWarRtsMissionContractsV237.ts', 'app/game/systems/clanWarRtsTacticsV236.ts', 'app/game/systems/clanWarRtsLogisticsV235.ts', 'app/game/systems/clanWarRts25dV234.ts', 'app/game/systems/clanWarBibleV6.ts', 'app/game/clanWarBibleV6Source.json'];
  receipt.sourceHashes = Object.fromEntries(await Promise.all(paths.map(async path => [path, createHash('sha256').update(await readFile(path)).digest('hex')])));
  const output = resolve(process.argv[2] ?? 'docs/qa/clan-war-rts-v241/native-rts15.json');
  await mkdir(dirname(output), { recursive: true }); await writeFile(output, JSON.stringify(receipt, null, 2) + '\n');
  process.stdout.write(JSON.stringify({ result: receipt.result, time: receipt.time, returned: receipt.returned.length, checkpoints: receipt.checkpoints.length, allyShots: receipt.combat.allyShots, enemyShots: receipt.combat.enemyShots, output }) + '\n');
}
