import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsMissionContractsV237';export * from './app/game/systems/clanWarRtsTacticsV236';export * from './app/game/systems/clanWarRtsLogisticsV235';export * from './app/game/systems/clanWarRts25dV234';export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const create = (n = 1) => api.createWarRts25dV237('W3-RTS' + String(n).padStart(2, '0'), rules);
const step = (s, dt = .1) => api.stepWarRts25dV237(s, dt);
const live = s => s.units.filter(u => u.side === 'ally' && u.status === 'active' && u.hp > 0);
const role = (s, id, n = 0) => live(s).filter(u => u.unitId === 'W3-U' + String(id).padStart(2, '0'))[n];
const device = (s, name) => s.missionV237.devices.find(d => d.id.endsWith('-' + name));
const actionId = (s, name) => 'W237-' + s.mission.id + '-' + name;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function issue(s, c) { const r = api.commandWarRts25dV237(s, c); assert.equal(r.accepted, true, r.message); return r.state; }
function action(s, name, ...ids) { return issue(s, { kind: 'mission-action', actionId: actionId(s, name), unitIds: ids }); }
function advance(s, seconds, until) { for (let n = 0; n < Math.ceil(seconds / .1) && s.phase === 'active' && !until?.(s); n++) s = step(s); return s; }
function quiet(s, except) { for (const u of s.units.filter(u => u.side === 'enemy' && u.id !== except)) Object.assign(u, { hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] }); return s; }
function balanced(s) { assert.equal(api.warRtsLogisticsBalanceV235(s).balanced, true); }
function checkpoint(s) {
  const raw = api.serializeWarRts25dV237(s), restored = api.restoreWarRts25dV237(raw, rules);
  assert.ok(restored, `checkpoint rejected: ${s.mission.id}, ${s.time}, ${s.phase}, ${s.missionV237.orders.map(o => o.actionId + ':' + o.phase).join(',')}`);
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV237(restored)), JSON.parse(raw)); balanced(restored); return restored;
}
// Position a source actor only while arranging a test fixture. Actions below
// then perform their actual path, elapsed work and extraction without teleport.
function place(s, uid, desired) {
  const u = s.units.find(u => u.id === uid), occupied = s.units.filter(v => v.id !== uid && v.status === 'active' && v.hp > 0);
  for (let ring = 0; ring < 15; ring++) for (let i = 0; i < (ring ? 16 : 1); i++) {
    const p = { x: desired.x + Math.cos(i * Math.PI / 8) * ring * 14, y: desired.y + Math.sin(i * Math.PI / 8) * ring * 14 };
    if (!api.canStandWarRts25dV234(s.terrain, p, u.radius, s.power) || occupied.some(v => dist(v, p) < 20)) continue;
    Object.assign(u, p, { order: { kind: 'hold' }, path: [], queue: [] });
    for (const o of s.missionV237.objects.filter(o => o.carrierId === uid)) Object.assign(o, p);
    return u;
  }
  throw new Error('No fixture location');
}

test('24 source exercises restore; six physical contracts own objectives and old checkpoints receive no new cargo or resources', () => {
  for (let n = 1; n <= 24; n++) {
    let s = create(n); assert.equal(s.missionV237.mode, n <= 6 ? 'physical' : 'baseline'); checkpoint(s);
    s = step(s); checkpoint(s); balanced(s);
    if (n <= 6) for (const kind of ['interact', 'extract', 'power', 'stabilize']) assert.equal(api.commandWarRts25dV237(s, { kind, unitIds: [live(s)[0].id] }).accepted, false);
    assert.ok(s.missionV237.sourceCells.some(c => c === 'L' + (n + 5)));
  }
  for (const version of [234, 235, 236]) {
    const s = api['createWarRts25dV' + version]('W3-RTS03', rules), raw = api['serializeWarRts25dV' + version](s), restored = api.restoreWarRts25dV237(raw, rules);
    assert.ok(restored); assert.equal(restored.missionV237.mode, 'legacy'); assert.deepEqual(restored.missionV237.objects, []); assert.deepEqual(restored.missionV237.devices, []);
    assert.equal(restored.ravRemaining, s.ravRemaining); assert.deepEqual(restored.units, s.units); assert.equal(restored.missionV237.report.campaignApplied, false); checkpoint(restored);
  }
});

test('RTS01: a real source porter drops cargo on death; recovery needs the right role, physical approach and work', () => {
  let s = quiet(create()), cargo = s.missionV237.objects[0]; const fallen = s.units.find(u => u.id === cargo.carrierId), p = { x: fallen.x, y: fallen.y };
  Object.assign(fallen, { hp: 0, status: 'down' }); s = step(s); cargo = s.missionV237.objects[0];
  assert.equal(cargo.status, 'ground'); assert.equal(cargo.carrierId, null); assert.equal(dist(cargo, p), 0);
  const wrong = role(s, 1).id, porter = role(s, 19).id;
  assert.equal(api.commandWarRts25dV237(s, { kind: 'mission-action', actionId: actionId(s, 'pickup-cargo'), unitIds: [wrong] }).accepted, false);
  s = action(s, 'pickup-cargo', porter); assert.equal(s.missionV237.objects[0].status, 'ground'); assert.equal(s.time, .1);
  s = checkpoint(issue(s, { kind: 'pause', paused: true })); assert.equal(step(s, 100), s); s = issue(s, { kind: 'pause', paused: false });
  s = advance(s, 5, s => s.missionV237.objects[0].carrierId === porter);
  assert.equal(s.missionV237.objects[0].carrierId, porter); assert.ok(s.time >= 2); checkpoint(s);
  s = issue(s, { kind: 'mission-drop', objectId: cargo.id }); assert.equal(s.missionV237.objects[0].status, 'ground');
  assert.equal(s.units.length, 14); assert.equal(s.objectives.some(o => o.completed || o.progress), false); balanced(s);
});

test('RTS01: scout, two distinct occupied bridge ends, carried crossing and actual named exit form one physical success path', () => {
  let s = quiet(create()); const scout = role(s, 1).id, porter = role(s, 19).id, guards = [role(s, 7).id, role(s, 7, 1).id];
  place(s, scout, device(s, 'watch')); place(s, guards[0], device(s, 'bridge-near')); place(s, guards[1], device(s, 'bridge-far'));
  place(s, porter, { x: device(s, 'bridge-near').x - 85, y: device(s, 'bridge-near').y + 35 });
  s = action(s, 'scout', scout); s = action(s, 'guard-near', guards[0]); s = action(s, 'guard-far', guards[1]);
  s = advance(s, 3); s = action(s, 'cross', porter); const before = { ...s.units.find(u => u.id === porter) };
  s = step(s); assert.ok(dist(before, s.units.find(u => u.id === porter)) > 0); assert.equal(s.missionV237.milestones.includes(actionId(s, 'cross')), false);
  s = advance(s, 12, s => s.missionV237.milestones.includes(actionId(s, 'cross'))); assert.ok(s.missionV237.milestones.includes(actionId(s, 'cross'))); checkpoint(s);
  s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) });
  s = advance(s, 70); assert.equal(s.phase, 'victory'); assert.equal(s.missionV237.objects[0].status, 'extracted'); assert.equal(s.missionV237.extraction.extractedUnitIds.length, 8);
  assert.ok(s.objectives.every(o => !o.completed && o.progress === 0)); assert.equal(s.missionV237.report.campaignApplied, false); checkpoint(s);
});

test('RTS02: holding alone never invents relief; a named deployed U28 travels and arrives while U07 occupies the post', () => {
  let s = quiet(create(2)); const guard = role(s, 7).id, relief = role(s, 28).id, post = device(s, 'post');
  place(s, guard, post); place(s, relief, { x: post.x - 230, y: post.y + 70 });
  s = action(s, 'hold-post', guard); s = advance(s, 10); assert.ok(s.missionV237.milestones.includes(actionId(s, 'hold-post'))); assert.equal(s.missionV237.milestones.includes(actionId(s, 'relief')), false);
  s = action(s, 'relief', relief); const start = { ...s.units.find(u => u.id === relief) }; s = step(s); assert.ok(dist(start, s.units.find(u => u.id === relief)) > 0);
  s = checkpoint(s); s = advance(s, 10); assert.ok(s.missionV237.milestones.includes(actionId(s, 'relief'))); assert.equal(s.units.length, 12); balanced(s);
});

test('RTS03: regulator delivery precedes U20 repair; two different valve operators must remain and interrupted work resumes', () => {
  let s = quiet(create(3)); const porter = role(s, 19).id, engineer = role(s, 20).id, operators = [role(s, 10).id, role(s, 10, 1).id];
  const filter = device(s, 'filter'); place(s, porter, { x: filter.x - 100, y: filter.y }); place(s, engineer, { x: filter.x, y: filter.y + 35 });
  place(s, operators[0], device(s, 'valve-a')); place(s, operators[1], device(s, 'valve-b'));
  assert.equal(api.commandWarRts25dV237(s, { kind: 'mission-action', actionId: actionId(s, 'repair'), unitIds: [engineer] }).accepted, false);
  const rav = s.ravRemaining; s = action(s, 'deliver', porter); s = step(s); assert.equal(s.missionV237.objects[0].status, 'carried');
  s = advance(s, 5, s => s.missionV237.objects[0].status === 'delivered'); assert.equal(s.missionV237.objects[0].status, 'delivered'); checkpoint(s);
  s = action(s, 'valve-a', operators[0]); s = action(s, 'valve-b', operators[1]); s = action(s, 'repair', engineer);
  s = advance(s, 4); const progress = device(s, 'filter').progress; assert.ok(progress > 0 && progress < 6);
  s = issue(s, { kind: 'pause', paused: true }); s = checkpoint(s); assert.equal(step(s, 10), s); s = issue(s, { kind: 'pause', paused: false });
  s = issue(s, { kind: 'move', unitIds: [operators[0]], point: { x: device(s, 'valve-a').x - 130, y: device(s, 'valve-a').y + 50 } });
  s = advance(s, 2); assert.equal(device(s, 'filter').progress, progress); assert.equal(s.missionV237.milestones.includes(actionId(s, 'repair')), false);
  s = action(s, 'valve-a', operators[0]); s = advance(s, 12, s => s.missionV237.milestones.includes(actionId(s, 'repair'))); assert.ok(s.missionV237.milestones.includes(actionId(s, 'repair'))); checkpoint(s);
  s = action(s, 'verify', engineer); s = advance(s, 3, s => s.missionV237.milestones.includes(actionId(s, 'circuit-connected'))); assert.ok(s.missionV237.milestones.includes(actionId(s, 'circuit-connected'))); assert.equal(s.ravRemaining, rav); assert.equal(s.missionV237.objects[0].status, 'delivered'); checkpoint(s);
  s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); s = advance(s, 80);
  assert.equal(s.phase, 'victory'); assert.ok(s.missionV237.devices.every(d => d.operatorIds.length === 0));
  assert.ok(s.missionV237.devices.filter(d => d.kind === 'valve').every(d => d.phase === 'idle' && d.progress === 0)); checkpoint(s);
});

test('RTS04: an uncovered enemy-held lever damages actual circuit integrity; a nearby U07 prevents damage, not an instant power toggle', () => {
  let s = create(4); const enemy = s.units.find(u => u.side === 'enemy' && u.squadId.endsWith('RIVAL-2')).id; quiet(s, enemy);
  const guard = role(s, 7).id, circuit = device(s, 'circuit'); place(s, guard, { x: circuit.x - 35, y: circuit.y }); place(s, enemy, { x: circuit.x + 35, y: circuit.y });
  s.units.find(u => u.id === enemy).vision = 0; s.tacticsV236.stances[guard] = 'hold-fire';
  s = advance(s, 4); assert.equal(device(s, 'circuit').integrity, 3);
  assert.equal(api.commandWarRts25dV237(s, { kind: 'power', unitIds: [guard] }).accepted, false);
  s = issue(s, { kind: 'move', unitIds: [guard], point: { x: circuit.x - 200, y: circuit.y + 70 } }); s = advance(s, 14);
  assert.equal(s.phase, 'defeat'); assert.equal(device(s, 'circuit').integrity, 0); assert.ok(live(s).length); checkpoint(s);
});

test('RTS05: fog never exposes enemy carrier coordinates; decoy identification cannot replace the true beacon, and observed interception can lose to physical escape', () => {
  let s = create(5); const beaconId = s.missionV237.objects.find(o => o.kind === 'beacon').id;
  assert.equal(api.warRtsMissionTargetsV237(s).some(t => t.id === beaconId), false);
  quiet(s); const scout = role(s, 1).id, tracker = role(s, 4).id, decoy = s.missionV237.objects.find(o => o.kind === 'decoy');
  place(s, scout, { x: decoy.x - 65, y: decoy.y }); s = step(s); s = action(s, 'identify-decoy', scout); s = advance(s, 2.2);
  assert.equal(s.missionV237.objects.find(o => o.kind === 'decoy').identified, true); assert.equal(api.warRtsMissionObjectivesV237(s)[0].completed, false);
  const beacon = s.missionV237.objects.find(o => o.kind === 'beacon'); place(s, scout, { x: beacon.x - 90, y: beacon.y }); place(s, tracker, { x: beacon.x - 150, y: beacon.y + 55 });
  assert.equal(api.commandWarRts25dV237(s, { kind: 'mission-action', actionId: actionId(s, 'pickup-beacon'), unitIds: [tracker] }).accepted, false);
  s = action(s, 'identify-beacon', scout); s = advance(s, 2.2); s = action(s, 'pickup-beacon', tracker); s = advance(s, 6);
  assert.equal(s.missionV237.objects.find(o => o.kind === 'beacon').carrierId, tracker); assert.equal(api.warRtsMissionObjectivesV237(s)[0].completed, true); checkpoint(s);
  let escape = create(5); const carried = escape.missionV237.objects.find(o => o.kind === 'beacon'); quiet(escape, carried.carrierId); place(escape, carried.carrierId, { x: escape.terrain.width - 65, y: escape.terrain.height - 110 }); escape.missionV237.enemyAlerted = true;
  escape = advance(escape, 2); assert.equal(escape.phase, 'defeat'); assert.equal(escape.missionV237.objects.find(o => o.kind === 'beacon').status, 'lost'); checkpoint(escape);
});

test('wind limits both teams and steam blocks real sight without changing physical navigation', () => {
  let s = create(6); const scout = role(s, 2).id, foe = s.units.find(u => u.side === 'enemy').id;
  quiet(s, foe); for (const u of live(s).filter(u => u.id !== scout)) Object.assign(u, { hp: 0, status: 'down', path: [], queue: [], order: { kind: 'hold' } });
  const a = place(s, scout, { x: 250, y: 1450 }), b = place(s, foe, { x: 470, y: 1450 }); s.tacticsV236.stances[scout] = 'hold-fire';
  assert.ok(api.clearSegmentWarRts25dV234(s.terrain, a, b, 0, s.power, true)); s = step(s);
  assert.ok(api.visibleWarRts25dEnemiesV234(s).some(u => u.id === foe)); s.time = 6; s = step(s);
  assert.equal(api.visionWarRts25dV234(s, s.units.find(u => u.id === scout)), 144); assert.equal(api.visionWarRts25dV234(s, s.units.find(u => u.id === foe)), 144); assert.equal(api.visibleWarRts25dEnemiesV234(s).some(u => u.id === foe), false);
  let steam = quiet(create(4)), pair;
  const edge = steam.terrain.width * 4 / 9;
  for (let y = steam.terrain.height / 6 + 30; y < steam.terrain.height / 2 - 30 && !pair; y += 24) { const a = { x: edge - 60, y }, b = { x: edge + 60, y }; if (api.canStandWarRts25dV234(steam.terrain, a) && api.canStandWarRts25dV234(steam.terrain, b) && api.clearSegmentWarRts25dV234(steam.terrain, a, b, 8)) pair = [a, b]; }
  assert.ok(pair); const before = api.findPathWarRts25dV234(steam.terrain, ...pair); assert.equal(api.sightWarRts25dV234(steam, ...pair), true);
  steam.time = 6; steam = step(steam); assert.equal(api.sightWarRts25dV234(steam, ...pair), false); assert.deepEqual(api.findPathWarRts25dV234(steam.terrain, ...pair), before);
});

test('RTS06: early individual evacuation remains active; saved named people are never replaced, and all later survivors physically return', () => {
  let s = quiet(create(6)); const early = role(s, 17).id, guide = role(s, 2).id, porter = role(s, 17, 1).id;
  s = issue(s, { kind: 'mission-evacuate', unitIds: [early] }); s = advance(s, 3, s => s.units.find(u => u.id === early).status === 'evacuated');
  assert.equal(s.phase, 'active'); assert.equal(s.units.find(u => u.id === early).status, 'evacuated'); assert.deepEqual(s.missionV237.extraction.extractedUnitIds, [early]); s = checkpoint(s);
  place(s, guide, device(s, 'ridge')); place(s, porter, { x: device(s, 'isolated').x - 90, y: device(s, 'isolated').y });
  s = action(s, 'ridge', guide); s = action(s, 'rendezvous', porter); s = advance(s, 6);
  assert.ok(s.missionV237.milestones.includes(actionId(s, 'ridge'))); assert.ok(s.missionV237.milestones.includes(actionId(s, 'rendezvous')));
  s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); const traveling = s.units.find(u => u.id === guide); assert.ok(traveling.path.length);
  s = checkpoint(issue(s, { kind: 'pause', paused: true })); assert.equal(step(s, 30), s); s = issue(s, { kind: 'pause', paused: false }); s = advance(s, 80);
  assert.equal(s.phase, 'victory'); assert.equal(s.missionV237.extraction.extractedUnitIds.length, 7); assert.equal(s.missionV237.extraction.leftBehindUnitIds.length, 0); checkpoint(s);
});

test('incomplete evacuation is a retreat; contested exit never teleports people, and malformed mission snapshots are rejected transactionally', () => {
  let s = quiet(create(2)); s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); s = advance(s, 8);
  assert.equal(s.phase, 'retreat'); assert.equal(s.missionV237.report.result, 'retreat'); assert.equal(s.objectives.every(o => o.completed), false); checkpoint(s);
  let blocked = create(6); const foe = blocked.units.find(u => u.side === 'enemy').id; quiet(blocked, foe); place(blocked, foe, { x: blocked.missionV237.extraction.x + 70, y: blocked.missionV237.extraction.y });
  assert.equal(api.commandWarRts25dV237(blocked, { kind: 'retreat' }).accepted, false); assert.ok(live(blocked).length === 7);
  const good = create(3), original = api.serializeWarRts25dV237(good);
  const variants = [v => v.missionV237.sourceId = 'W3-RTS02', v => v.missionV237.objects[0].carrierId = role(good, 20).id, v => v.missionV237.objects.push(v.missionV237.objects[0]), v => v.missionV237.milestones.push(actionId(good, 'verify')), v => v.missionV237.extraction.extractedUnitIds.push(role(good, 19).id), v => v.missionV237.nextEnemyAt = Infinity, v => v.field.field.field.ravRemaining += 10];
  for (const mutate of variants) { const v = JSON.parse(original); mutate(v); assert.equal(api.restoreWarRts25dV237(v, rules), null); }
  assert.equal(api.serializeWarRts25dV237(good), original);
});
