import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

export async function loadRtsV243() {
  const modules = ['clanWarRtsIceMissionsV243', 'clanWarRtsPassageMissionsV242', 'clanWarRtsTacticsV236', 'clanWarRtsLogisticsV235', 'clanWarRts25dV234', 'clanWarBibleV6'];
  const result = await build({ stdin: { contents: modules.map(name => `export * from './app/game/systems/${name}';`).join('\n'), resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
}
/** Source construction, production ticks and public commands only. Checkpoints
 * are exact save envelopes; there is no position, health or roster fixture. */
export function runRts17NativeV243(api) {
  const rules = api.DEFAULT_WAR_RULES_V6; let state = api.createWarRts25dV243('W3-RTS17', rules);
  const original = state.units.map(u => ({ id: u.id, side: u.side, unitId: u.unitId, maxHp: u.maxHp })), role = name => state.units.filter(u => u.side === 'ally' && u.unitId === 'W3-' + name).map(u => u.id);
  const guides = role('U24'), rescue = role('U17'), porters = role('U19'), id = name => 'W243-W3-RTS17-' + name;
  const commands = [], checkpoints = [], snapshots = {}, milestones = []; let allyShots = 0, enemyShots = 0;
  const brief = () => ({ phase: state.phase, plates: state.missionV243.plates, sled: state.missionV243.sled, patient: state.missionV243.survivor, orders: state.missionV243.orders, people: state.units.map(u => ({ id: u.id, hp: u.hp, status: u.status, x: u.x, y: u.y, order: u.order, path: u.path.length })) });
  function command(value) { const result = api.commandWarRts25dV243(state, value); assert.equal(result.accepted, true, result.message + '\n' + JSON.stringify(brief())); commands.push({ time: state.time, command: structuredClone(value) }); state = result.state; }
  function advance(limit, until) { for (let i = 0; i < Math.ceil(limit * 10) && state.phase === 'active' && !until(state); i++) { const first = state.nextEffect; state = api.stepWarRts25dV243(state, .1); allyShots += state.effects.filter(e => e.id >= first && e.kind === 'shot' && e.side === 'ally').length; enemyShots += state.effects.filter(e => e.id >= first && e.kind === 'shot' && e.side === 'enemy').length; } assert.equal(until(state), true, `Native route stopped at ${state.time.toFixed(2)}: ${state.lastMessage}\n${JSON.stringify(brief())}`); }
  function checkpoint(label) { const saved = api.serializeWarRts25dV243(state), restored = api.restoreWarRts25dV243(saved, rules); assert.ok(restored, `Checkpoint rejected: ${label}`); assert.deepEqual(JSON.parse(api.serializeWarRts25dV243(restored)), JSON.parse(saved)); state = restored; snapshots[label] = saved; checkpoints.push({ label, time: state.time, sha256: createHash('sha256').update(saved).digest('hex') }); assert.equal(api.warRtsLogisticsBalanceV235(state).balanced, true); }
  function milestone(label) { checkpoint(label); milestones.push({ label, time: state.time, plates: state.missionV243.plates.map(p => ({ id: p.id, phase: p.phase, probedAt: p.probedAt, bracedAt: p.bracedAt })), patient: state.missionV243.survivor.phase, sled: state.missionV243.sled.phase, distance: state.missionV243.sled.distanceTravelled }); }
  const action = (name, unitIds = []) => command({ kind: 'mission-action', actionId: id(name), unitIds });
  checkpoint('source-start'); action('choose-cargo');
  action('south-plate-probe', [guides[0]]); action('north-plate-probe', [guides[1]]);
  command({ kind: 'move', unitIds: [rescue[0]], point: { x: 1214, y: 756 } });
  command({ kind: 'move', unitIds: porters, point: { x: 1040, y: 790 } });
  action('guard', rescue.slice(1));
  advance(35, s => s.missionV243.plates.every(p => p.probedAt !== null)); milestone('both-supports-probed');
  action('brace', [porters[0]]);
  command({ kind: 'move', unitIds: [guides[1]], point: { x: 1112, y: 1320 } });
  advance(60, s => api.warRtsMissionContractV243(s).ice.survivorVisible && Math.hypot(s.units.find(u => u.id === rescue[0]).x - 1214, s.units.find(u => u.id === rescue[0]).y - 756) < 70);
  action('rescue', [rescue[0]]);
  advance(12, s => s.missionV243.survivor.phase === 'carried'); milestone('source-patient-carried');
  command({ kind: 'mission-evacuate', unitIds: [rescue[0]] });
  command({ kind: 'hold', unitIds: rescue.slice(1) });
  command({ kind: 'attack-move', unitIds: [guides[0], ...rescue.slice(1)], point: { x: 1810, y: 1380 } });
  advance(70, s => s.missionV243.support.phase === 'ready'); milestone('finite-support-installed');
  command({ kind: 'attack-move', unitIds: [guides[1]], point: { x: 1810, y: 1380 } });
  action('haul', porters.slice(1));
  advance(25, s => s.missionV243.sled.phase === 'hauling' && s.missionV243.sled.distanceTravelled > 10); milestone('same-sled-in-traction');
  command({ kind: 'move', unitIds: [porters[0]], point: { x: 1430, y: 1500 } });
  advance(80, s => s.missionV243.sled.phase === 'returned'); milestone('same-cargo-returned');
  advance(100, s => s.missionV243.survivor.phase === 'safe'); milestone('same-patient-returned');
  command({ kind: 'mission-evacuate', unitIds: state.units.filter(u => u.side === 'ally' && u.status === 'active').map(u => u.id) });
  advance(100, s => s.phase !== 'active'); milestone('physical-return');
  assert.equal(state.phase, 'victory'); assert.deepEqual(state.units.map(u => ({ id: u.id, side: u.side, unitId: u.unitId, maxHp: u.maxHp })), original);
  assert.equal(state.missionV243.survivor.id, 'W3-RTS17-TRACKED-01'); assert.equal(state.missionV243.report.campaignApplied, false);
  return { state, snapshots, receipt: { version: 243, scenario: 'W3-RTS17', fixtureMutations: [], sourcePeople: original, sourcePatient: { id: state.missionV243.survivor.id, initialHp: state.missionV243.survivor.initialHp }, commands, checkpoints, milestones, result: state.phase, time: state.time,
    returned: [...state.missionV243.extraction.extractedUnitIds], lost: [...state.missionV243.extraction.lostUnitIds], sled: structuredClone(state.missionV243.sled), patient: structuredClone(state.missionV243.survivor), plates: structuredClone(state.missionV243.plates),
    combat: { allyShots, enemyShots, people: state.units.map(u => ({ id: u.id, side: u.side, hp: u.hp, status: u.status, x: u.x, y: u.y })) }, rivalPlans: structuredClone(state.missionV243.rivalPlans), cracks: structuredClone(state.missionV243.cracks), logistics: api.warRtsLogisticsBalanceV235(state), campaignApplied: false,
    validationScope: { native: 'Source route: the two-rival cornice group is delayed, while five rivals take the moraine; eight enemy shots cause one hunter casualty and persistent wounds during the physical retreat.', separateBoundaryTests: ['Real ranged combat and locally acquired rival contact memory.', 'Overload and climate-driven fracture, occupant casualties and locally heard cracks.', 'Single-patient deposit/recovery and casualty; unique sled release/resumption and loss.', 'Current versus dated observations, measured support knowledge only after U24 probing.', 'Heavy routes, shared ramp/cornice capacity, wind speed and vision, save rejection, legacy migration and partial retreat.'] },
    limits: ['Headless production engine route, not a browser playthrough or a frame-rate measurement.', 'The native victory preserves one real loss and wounds; it is not a no-casualty solution or proof of optimal play.', 'Fracture and abandoned/recovered cargo fixtures are explicitly separate tests, not additional source-only victories.', 'One finite sled, one brace kit, loads and wind timings are authored exercise tuning.', 'Observed ice and persons remain dated outside line of sight; sound reveals no stability value or exact map marker.', 'No campaign territory, common rank, trophy or XP transaction is applied.'] } };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { receipt, snapshots } = runRts17NativeV243(await loadRtsV243()); const out = resolve('docs/qa/clan-war-rts-v243/native-rts17.json'); await mkdir(dirname(out), { recursive: true }); await writeFile(out, JSON.stringify(receipt, null, 2) + '\n');
  for (const [label, raw] of Object.entries(snapshots)) await writeFile(resolve(dirname(out), label + '.save.json'), raw + '\n');
  console.log(JSON.stringify({ result: receipt.result, time: receipt.time, returned: receipt.returned.length, lost: receipt.lost.length, checkpoints: receipt.checkpoints.length, shots: [receipt.combat.allyShots, receipt.combat.enemyShots], out }, null, 2));
}
