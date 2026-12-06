import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';

// Run from the repository root.
const repo = process.cwd();
const require = createRequire(`${repo}/package.json`);
const { transformSync } = require('esbuild');
// Runtime-only loading of engine modules. No application build or type checker.
require.extensions['.ts'] = (module, filename) => {
  const { code } = transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'ts', format: 'cjs', target: 'es2022', sourcefile: filename, sourcemap: false });
  module._compile(code, filename);
};
const api = require(`${repo}/app/game/systems/clanWarRtsTacticsV236.ts`);
const { DEFAULT_WAR_RULES_V6 } = require(`${repo}/app/game/systems/clanWarBibleV6.ts`);
let state = api.createWarRts25dV236('W3-RTS01', DEFAULT_WAR_RULES_V6);
const alive = u => u.status === 'active' && u.hp > 0;
const allies = state.units.filter(u => u.side === 'ally' && alive(u));
assert.equal(allies.length, 8, 'Use the unmodified eight initial allies');
const initialEnemyCount = state.units.filter(u => u.side === 'enemy' && alive(u)).length;
const depot = state.logisticsV235.posts[0];
const patrolIds = allies.slice(0, 4).map(u => u.id), guardIds = allies.slice(4).map(u => u.id);
const point = (dx, dy) => ({ x: depot.x + dx, y: depot.y + dy });
const preparation = { rejectedPatrolCandidates: 0, rejectedGuardCandidates: 0 };
let patrolCommand;
for (const [a, b] of [[[80, 0], [180, 0]], [[0, -80], [0, -180]], [[0, 80], [0, 180]], [[120, -50], [210, -50]], [[120, 60], [210, 60]]]) {
  const command = { kind: 'patrol', unitIds: patrolIds, points: [point(...a), point(...b)], formation: 'line', facing: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  const result = api.commandWarRts25dV236(state, command);
  if (result.accepted) { state = result.state; patrolCommand = command; break; }
  preparation.rejectedPatrolCandidates++;
}
assert.ok(patrolCommand, 'One of the five bounded nearby patrol candidates must be valid');
let guardCommand;
for (const offset of [[0, 80], [0, -80], [40, 100], [40, -100], [0, 0]]) {
  const command = { kind: 'guard-position', unitIds: guardIds, point: point(...offset), formation: 'line', facing: 0 };
  const result = api.commandWarRts25dV236(state, command);
  if (result.accepted) { state = result.state; guardCommand = command; break; }
  preparation.rejectedGuardCandidates++;
}
assert.ok(guardCommand, 'One of the five bounded nearby guard candidates must be valid');
assert.equal(state.time, 0, 'Preparation does not advance simulation');
assert.equal(state.paused, false);
assert.equal(state.tacticsV236.orders.filter(o => o.kind === 'patrol').length, 1);
assert.equal(state.tacticsV236.orders.filter(o => o.kind === 'guard').length, 1);

const mib = value => value / 1048576;
const samples = [], heapStart = process.memoryUsage().heapUsed;
let heapMax = heapStart, heapMin = heapStart, waypointChanges = 0;
let waypoint = state.tacticsV236.orders.find(o => o.kind === 'patrol').waypointIndex;
const wholeStart = performance.now();
for (let i = 0; i < 900; i++) {
  assert.equal(state.phase, 'active', 'Keep all 900 measured calls active');
  const before = performance.now();
  state = api.stepWarRts25dV236(state, 1 / 30);
  samples.push(performance.now() - before);
  const heap = process.memoryUsage().heapUsed;
  heapMax = Math.max(heapMax, heap); heapMin = Math.min(heapMin, heap);
  const next = state.tacticsV236.orders.find(o => o.kind === 'patrol')?.waypointIndex;
  if (next !== waypoint) { waypointChanges++; waypoint = next; }
}
const loopWallMs = performance.now() - wholeStart, heapEnd = process.memoryUsage().heapUsed;
assert.ok(Math.abs(state.time - 30) < 1e-8, 'Exactly 30 simulated seconds');
const stats = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return { calls: values.length, meanMs: values.reduce((a, b) => a + b, 0) / values.length, p95Ms: sorted[Math.ceil(sorted.length * .95) - 1], maxMs: sorted.at(-1) };
};
const result = {
  scope: 'One Node engine-only run; no renderer, browser, image decoding, React, FPS claim, application build, or TypeScript checking.',
  runtimeLoader: 'esbuild transformSync in memory for .ts engine modules before timing; CommonJS execution.',
  node: process.version,
  missionId: state.mission.id,
  stepSeconds: 1 / 30,
  calls: samples.length,
  simulatedSeconds: state.time,
  initialAllies: allies.length,
  initialEnemies: initialEnemyCount,
  finalActiveAllies: state.units.filter(u => u.side === 'ally' && alive(u)).length,
  finalActiveEnemies: state.units.filter(u => u.side === 'enemy' && alive(u)).length,
  finalPhase: state.phase,
  orders: { patrol: patrolCommand, guard: guardCommand },
  preparation,
  patrolWaypointChanges: waypointChanges,
  timing: { ...stats(samples), summedStepMs: samples.reduce((a, b) => a + b, 0), loopWallMs, warmupDiscarded: false },
  windowsOfFiveSimulatedSeconds: Array.from({ length: 6 }, (_, i) => ({ fromSecond: i * 5, toSecond: (i + 1) * 5, ...stats(samples.slice(i * 150, (i + 1) * 150)) })),
  heap: { measurement: 'Node process heapUsed, sampled between calls; includes loaded modules and benchmark data; normal GC, no forced collection; not a within-step peak.', startMiB: mib(heapStart), endMiB: mib(heapEnd), deltaMiB: mib(heapEnd - heapStart), minimumObservedMiB: mib(heapMin), maximumObservedMiB: mib(heapMax) },
  limitations: 'One short scenario on this host cannot establish browser frame rate, rule out renderer/driver faults, prove absence of leaks, or identify the cloud-browser crash cause.',
};
fs.writeFileSync(`${repo}/art-source/clan-war-v236/engine-benchmark.json`, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
