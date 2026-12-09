import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsExtendedMissionsV238';export * from './app/game/systems/clanWarRtsMissionContractsV237';export * from './app/game/systems/clanWarRtsTacticsV236';export * from './app/game/systems/clanWarRtsLogisticsV235';export * from './app/game/systems/clanWarRts25dV234';export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const create = n => api.createWarRts25dV238('W3-RTS' + String(n).padStart(2, '0'), rules);
const step = (s, dt = .1) => api.stepWarRts25dV238(s, dt);
const live = s => s.units.filter(u => u.side === 'ally' && u.status === 'active' && u.hp > 0);
const role = (s, n, index = 0) => live(s).filter(u => u.unitId === 'W3-U' + String(n).padStart(2, '0'))[index];
const device = (s, name) => s.missionV238.devices.find(d => d.id.endsWith('-' + name));
const object = (s, name) => s.missionV238.objects.find(o => o.id.endsWith('-' + name));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const actionId = (s, name) => 'W238-' + s.mission.id + '-' + name;
function issue(s, command) { const result = api.commandWarRts25dV238(s, command); assert.equal(result.accepted, true, result.message); return result.state; }
function action(s, name, ...ids) { return issue(s, { kind: 'mission-action', actionId: actionId(s, name), unitIds: ids }); }
function advance(s, duration, until) { for (let n = 0; n < Math.ceil(duration / .1) && s.phase === 'active' && !until?.(s); n++) s = step(s); return s; }
function quiet(s, except) { for (const u of s.units.filter(u => u.side === 'enemy' && u.id !== except)) Object.assign(u, { hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] }); return s; }
function checkpoint(s) {
  const raw = api.serializeWarRts25dV238(s), restored = api.restoreWarRts25dV238(raw, rules);
  assert.ok(restored, 'Checkpoint rejected: ' + s.mission.id + ', t=' + s.time + ', phase=' + s.phase);
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV238(restored)), JSON.parse(raw));
  assert.equal(api.warRtsLogisticsBalanceV235(restored).balanced, true); return restored;
}
// Only fixture arrangement changes initial positions. Every tested action,
// crossing, capture and evacuation subsequently uses actual navigation/work.
function place(s, uid, desired) {
  const u = s.units.find(u => u.id === uid), occupied = s.units.filter(v => v.id !== uid && v.status === 'active' && v.hp > 0), terrain = api.terrainWarRtsUnitV234(s, u);
  for (let ring = 0; ring < 18; ring++) for (let k = 0; k < (ring ? 16 : 1); k++) {
    const p = { x: desired.x + Math.cos(k * Math.PI / 8) * ring * 14, y: desired.y + Math.sin(k * Math.PI / 8) * ring * 14 };
    if (!api.canStandWarRts25dV234(terrain, p, u.radius, s.power) || occupied.some(v => dist(v, p) < 21)) continue;
    Object.assign(u, p, { order: { kind: 'hold' }, path: [], queue: [] });
    for (const o of s.missionV238?.objects.filter(o => o.carrierId === uid) ?? []) Object.assign(o, p);
    return u;
  }
  throw new Error('No valid fixture location for ' + uid);
}

test('24 missions retain their source identity; V234–237 sessions migrate without new objects, geometry or resources', () => {
  for (let n = 1; n <= 24; n++) {
    let s = create(n); assert.equal(api.isWarRtsPhysicalMissionV238(s.mission.id), n <= 8 || [12, 16].includes(n));
    assert.equal(api.warRtsMissionContractV238(s).mode, n <= 8 || [12, 16].includes(n) ? 'physical' : 'baseline');
    checkpoint(s); s = step(s); checkpoint(s);
    assert.equal(api.warRtsMissionContractV238(s).report.campaignApplied, false);
    if ([7, 8, 12, 16].includes(n)) {
      for (const kind of ['interact', 'extract', 'power', 'stabilize']) assert.equal(api.commandWarRts25dV238(s, { kind, unitIds: [live(s)[0].id] }).accepted, false);
      assert.ok(s.objectives.every(o => o.progress === 0 && !o.completed));
    }
  }
  for (const version of [234, 235, 236, 237]) for (const n of [7, 8, 12, 16]) {
    const old = api['createWarRts25dV' + version]('W3-RTS' + String(n).padStart(2, '0'), rules);
    const restored = api.restoreWarRts25dV238(api['serializeWarRts25dV' + version](old), rules);
    assert.ok(restored); assert.equal(restored.missionV238, null); assert.equal(api.warRtsMissionContractV238(restored).mode, 'legacy');
    assert.deepEqual(restored.units, old.units); assert.deepEqual(restored.terrain, old.terrain); assert.equal(restored.ravRemaining, old.ravRemaining);
    assert.deepEqual(api.warRtsMissionContractV238(restored).objects, []); checkpoint(restored);
  }
});

test('RTS07: real device attacks spend source combat ammunition and remove panel collision; the unsafe antenna branch destroys its box', () => {
  let s = step(quiet(create(7))); const attacker = role(s, 13).id, panel = device(s, 'panel-a'), antenna = device(s, 'antenna');
  place(s, attacker, { x: panel.x - 100, y: panel.y }); const initial = s.ravRemaining, shape = s.terrain.obstacles.find(o => o.id === panel.id);
  assert.ok(shape); assert.equal(api.canStandWarRts25dV234(s.terrain, panel), false);
  s = action(s, 'destroy-panel-a', attacker); s = advance(s, 15, state => device(state, 'panel-a').integrity === 0);
  assert.equal(device(s, 'panel-a').phase, 'destroyed'); assert.equal(s.terrain.obstacles.some(o => o.id === panel.id), false);
  assert.ok(s.ravRemaining < initial); assert.ok(s.logisticsV235.ammunitionSpent > 0); checkpoint(s);
  place(s, attacker, { x: antenna.x - 100, y: antenna.y }); s = action(s, 'destroy-antenna', attacker);
  s = advance(s, 20, state => device(state, 'antenna').integrity === 0);
  assert.equal(s.missionV238.relay.emission, 'destroyed'); assert.equal(object(s, 'relay-box').status, 'destroyed');
  const target = api.warRtsMissionTargetsV238(s).find(t => t.id === object(s, 'relay-box').id);
  assert.equal(target.visualId, 'mission-relay-box-broken'); assert.match(target.label, /détruit/i); checkpoint(s);
  const before = s.terrain; s = step(s); assert.equal(s.terrain, before, 'unchanged solids retain the navigation/renderer cache identity');
});

test('RTS07: U20 must cut the relay before a physical pickup; extraction preserves the recovered box when the detached antenna is later destroyed', () => {
  let s = step(quiet(create(7))); const engineer = role(s, 20).id, courier = role(s, 5).id, attacker = role(s, 13).id, relay = device(s, 'relay');
  assert.equal(api.commandWarRts25dV238(s, { kind: 'mission-action', actionId: actionId(s, 'pickup-relay-box'), unitIds: [courier] }).accepted, false);
  assert.equal(api.commandWarRts25dV238(s, { kind: 'mission-action', actionId: actionId(s, 'disable-relay'), unitIds: [courier] }).accepted, false);
  place(s, engineer, { x: relay.x - 25, y: relay.y - 20 }); place(s, courier, { x: relay.x + 25, y: relay.y + 20 });
  s = action(s, 'disable-relay', engineer); s = advance(s, 3); assert.equal(s.missionV238.relay.emission, 'broadcasting');
  s = checkpoint(issue(s, { kind: 'pause', paused: true })); assert.equal(step(s, 100), s); s = issue(s, { kind: 'pause', paused: false });
  s = advance(s, 4); assert.equal(s.missionV238.relay.emission, 'disabled');
  s = action(s, 'pickup-relay-box', courier); s = advance(s, 5); assert.equal(object(s, 'relay-box').carrierId, courier);
  s = checkpoint(s); s = issue(s, { kind: 'mission-evacuate', unitIds: [courier] }); s = advance(s, 80, state => object(state, 'relay-box').status === 'extracted');
  assert.equal(s.phase, 'active'); assert.equal(object(s, 'relay-box').status, 'extracted'); checkpoint(s);
  const antenna = device(s, 'antenna'); place(s, attacker, { x: antenna.x - 100, y: antenna.y }); s = action(s, 'destroy-antenna', attacker); s = advance(s, 20, state => device(state, 'antenna').integrity === 0);
  assert.equal(object(s, 'relay-box').status, 'extracted'); checkpoint(s);
  s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); s = advance(s, 80);
  assert.equal(s.phase, 'victory'); assert.doesNotMatch(s.missionV238.report.summary, /aucun renseignement/); checkpoint(s);
});

test('RTS07: hidden operator is absent from public actions/targets; two real people capture and escort the same actor across the exit boundary', () => {
  let s = create(7); const operatorId = s.missionV238.relay.operatorId;
  assert.equal(api.warRtsMissionTargetsV238(s).some(t => t.id === operatorId), false);
  assert.equal(api.warRtsMissionActionsV238(s, live(s).map(u => u.id)).some(a => a.targetId === operatorId), false);
  quiet(s, operatorId); for (const u of live(s)) s.tacticsV236.stances[u.id] = 'hold-fire';
  const captors = [role(s, 5).id, role(s, 13).id], operator = s.units.find(u => u.id === operatorId), originalCount = s.units.length;
  place(s, captors[0], { x: operator.x - 32, y: operator.y }); place(s, captors[1], { x: operator.x + 32, y: operator.y });
  s = action(s, 'capture-operator', ...captors); s = advance(s, 3.5);
  assert.equal(s.missionV238.relay.phase, 'captured'); assert.equal(s.units.length, originalCount); assert.ok(s.units.find(u => u.id === operatorId).hp > 0); checkpoint(s);
  s = action(s, 'escort-operator', captors[0]); s = advance(s, 3); assert.equal(s.missionV238.relay.escortId, captors[0]);
  // The escort initially reaches the 100-unit exit boundary while its captive
  // is outside. Both must walk inside; neither is teleported or left frozen.
  const exit = s.missionV238.extraction; place(s, captors[0], { x: exit.x + 98, y: exit.y }); place(s, operatorId, { x: exit.x + 139, y: exit.y });
  const captiveBefore = { ...s.units.find(u => u.id === operatorId) };
  s = issue(s, { kind: 'mission-evacuate', unitIds: [captors[0]] }); s = advance(s, 8, state => state.missionV238.relay.phase === 'extracted');
  assert.equal(s.missionV238.relay.phase, 'extracted'); assert.ok(dist(captiveBefore, s.units.find(u => u.id === operatorId)) > 1);
  assert.ok(dist(s.units.find(u => u.id === operatorId), exit) <= exit.radius); checkpoint(s);
});

test('RTS08: advance warning precedes solid opaque collapse, a real alternate route survives, and a named carrier/lot beneath the roof stay lost', () => {
  let s = step(quiet(create(8))), h = s.missionV238.hazards[0]; const courier = role(s, 17).id, lot = object(s, 'light-lot-a');
  place(s, courier, lot); s = action(s, 'pickup-light-lot-a', courier); s = advance(s, 3); assert.equal(object(s, 'light-lot-a').carrierId, courier);
  const from = s.objectives[1], exit = s.missionV238.extraction, before = api.findPathWarRts25dV234(s.terrain, from, exit);
  assert.ok(before); s = advance(s, 32, state => state.time >= 35); assert.equal(s.missionV238.hazards[0].phase, 'warning'); assert.equal(s.terrain.obstacles.some(o => o.id === h.id), false);
  const queued = role(s, 19).id;
  s = issue(s, { kind: 'move', unitIds: [queued], point: s.objectives[2] });
  s = issue(s, { kind: 'move', unitIds: [queued], point: { x: h.x + h.width / 2, y: h.y + h.height / 2 }, queued: true });
  assert.equal(s.units.find(u => u.id === queued).queue.length, 1);
  place(s, courier, { x: h.x + h.width / 2, y: h.y + h.height / 2 }); s = checkpoint(s);
  s = advance(s, 16, state => state.missionV238.hazards[0].phase === 'collapsed');
  h = s.missionV238.hazards[0]; const rubble = s.terrain.obstacles.find(o => o.id === h.id);
  assert.ok(rubble?.opaque); assert.equal(s.units.find(u => u.id === courier).status, 'down'); assert.equal(object(s, 'light-lot-a').status, 'lost');
  assert.equal(s.units.find(u => u.id === queued).queue.length, 0, 'a queued destination buried by the collapse is invalidated before saving');
  const after = api.findPathWarRts25dV234(s.terrain, from, exit); assert.ok(after, 'source demands an alternate access'); assert.notDeepEqual(after, before);
  assert.equal(s.units.filter(u => u.side === 'ally').length, 8); checkpoint(s);
  const laterTerrain = s.terrain; s = step(s); assert.equal(s.terrain, laterTerrain);
});

test('RTS07: the threatened operator can physically escape; a hidden escape never adds a new unit, map target or free recovered box', () => {
  let s = create(7); const operatorId = s.missionV238.relay.operatorId, scout = role(s, 5).id, escape = s.missionV238.relay.escapePoint, originalCount = s.units.length;
  quiet(s, operatorId); for (const u of live(s)) s.tacticsV236.stances[u.id] = 'hold-fire';
  place(s, operatorId, { x: escape.x - 65, y: escape.y }); place(s, scout, { x: escape.x - 150, y: escape.y + 30 });
  const before = { ...s.units.find(u => u.id === operatorId) }; s = advance(s, 3, state => state.missionV238.relay.phase === 'escaped');
  assert.equal(s.missionV238.relay.phase, 'escaped'); assert.equal(s.units.length, originalCount); assert.ok(dist(before, s.units.find(u => u.id === operatorId)) > 1);
  assert.equal(object(s, 'relay-box').status, 'ground'); assert.equal(api.warRtsMissionTargetsV238(s).some(t => t.id === operatorId), false); checkpoint(s);
});

test('RTS08: every original isolated person and all three finite lots can return by real alternate paths after the collapse', () => {
  let s = step(quiet(create(8))), scouts = role(s, 6).id, porters = live(s).filter(u => u.unitId === 'W3-U19').map(u => u.id);
  place(s, scouts, device(s, 'exit-b')); s = action(s, 'mark-exit-b', scouts);
  for (const [n, name] of ['light-lot-a', 'light-lot-b', 'heavy-lot'].entries()) { place(s, porters[n], object(s, name)); s = action(s, 'pickup-' + name, porters[n]); }
  s = advance(s, 51); assert.equal(s.missionV238.hazards[0].phase, 'collapsed'); assert.equal(s.missionV238.objects.every(o => o.status === 'carried'), true);
  s = checkpoint(s); s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); s = advance(s, 100);
  assert.equal(s.phase, 'victory'); assert.equal(s.missionV238.extraction.extractedUnitIds.length, 8); assert.equal(s.missionV238.objects.every(o => o.status === 'extracted'), true);
  assert.equal(s.missionV238.groups.every(g => g.extractedUnitIds.length === g.unitIds.length), true); checkpoint(s);
});

test('RTS08: finite RAV carried into the collapse remains buried in the ledger and cannot be recovered through solid rubble', () => {
  let s = step(quiet(create(8))); const porter = role(s, 19).id, cache = s.logisticsV235.posts.find(p => p.kind === 'cache' && p.reserve > 0), h = s.missionV238.hazards[0];
  place(s, porter, cache); s = issue(s, { kind: 'capture-post', postId: cache.id, unitIds: [porter] }); s = advance(s, 7);
  s = issue(s, { kind: 'haul-rav', postId: cache.id, unitIds: [porter] }); s = advance(s, 3, state => state.logisticsV235.carriedRav[porter] > 0);
  const amount = s.logisticsV235.carriedRav[porter]; assert.ok(amount > 0); s = issue(s, { kind: 'stop', unitIds: [porter] });
  place(s, porter, { x: h.x + h.width / 2, y: h.y + h.height / 2 }); s = advance(s, 51, state => state.missionV238.hazards[0].phase === 'collapsed');
  assert.equal(s.units.find(u => u.id === porter).status, 'down'); const drop = s.logisticsV235.drops.find(d => d.rav === amount); assert.ok(drop);
  assert.equal(api.commandWarRts25dV238(s, { kind: 'recover-drop', dropId: drop.id, unitIds: [role(s, 19).id] }).accepted, false);
  assert.equal(api.warRtsLogisticsBalanceV235(s).balanced, true); checkpoint(s);
});

test('RTS08: two exits and three finite lots use role-valid carriers and count each isolated person; early return remains a precise partial retreat', () => {
  let s = step(quiet(create(8))); const scout = role(s, 6).id, heavy = object(s, 'heavy-lot'), porter = role(s, 19).id;
  assert.equal(api.commandWarRts25dV238(s, { kind: 'mission-action', actionId: actionId(s, 'pickup-heavy-lot'), unitIds: [scout] }).accepted, false);
  place(s, scout, device(s, 'exit-b')); s = action(s, 'mark-exit-b', scout); s = advance(s, 3); assert.equal(device(s, 'exit-b').phase, 'ready');
  place(s, porter, heavy); s = action(s, 'pickup-heavy-lot', porter); s = advance(s, 3); assert.equal(object(s, 'heavy-lot').carrierId, porter);
  s = checkpoint(s); const first = live(s)[0].id; place(s, first, s.missionV238.extraction); s = issue(s, { kind: 'mission-evacuate', unitIds: [first] }); s = advance(s, 1);
  assert.equal(s.phase, 'active'); assert.equal(s.missionV238.extraction.extractedUnitIds.length, 1);
  s = issue(s, { kind: 'retreat' }); assert.equal(s.phase, 'retreat'); assert.ok(s.missionV238.report.leftBehindUnitIds.includes(porter)); assert.equal(s.missionV238.report.objectIds.length, 0); checkpoint(s);
});

test('RTS12: root bridge has a real one-person gate, heavy roles route through the ford, and each group uses its own exit', () => {
  let s = step(quiet(create(12))); const [bridge, ford] = s.missionV238.routes, lights = live(s).filter(u => u.unitId === 'W3-U06').map(u => u.id), heavies = live(s).filter(u => u.unitId === 'W3-U19').map(u => u.id);
  assert.equal(api.commandWarRts25dV238(s, { kind: 'mission-action', actionId: actionId(s, 'cross-bridge'), unitIds: heavies }).accepted, false);
  for (const [n, uid] of lights.entries()) place(s, uid, { x: bridge.entry.x - n * 30, y: bridge.entry.y });
  for (const [n, uid] of heavies.entries()) place(s, uid, { x: ford.entry.x - n * 30, y: ford.entry.y + n * 25 });
  s = action(s, 'cross-bridge', ...lights); s = action(s, 'cross-ford', ...heavies); s = checkpoint(s);
  let max = 0;
  for (let n = 0; n < 300; n++) {
    s = step(s); max = Math.max(max, s.missionV238.routes[0].occupiedUnitIds.length); assert.ok(s.missionV238.routes[0].occupiedUnitIds.length <= 1);
    for (const g of s.missionV238.groups) for (const uid of g.crossingUnitIds) { assert.ok(!g.leftBankUnitIds.includes(uid) && !g.rightBankUnitIds.includes(uid)); const u = s.units.find(u => u.id === uid); assert.ok(u.x >= bridge.x && u.x <= bridge.x + bridge.width); }
    if (lights.every(uid => s.missionV238.routes[0].crossedUnitIds.includes(uid)) && heavies.every(uid => s.missionV238.routes[1].crossedUnitIds.includes(uid))) break;
  }
  assert.equal(max, 1); assert.ok(lights.every(uid => s.missionV238.routes[0].crossedUnitIds.includes(uid))); assert.ok(heavies.every(uid => s.missionV238.routes[1].crossedUnitIds.includes(uid))); checkpoint(s);
  assert.notDeepEqual(api.warRtsMissionExitV238(s, lights[0]), api.warRtsMissionExitV238(s, heavies[0]));
  s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); s = advance(s, 90);
  assert.equal(s.phase, 'victory'); assert.equal(s.missionV238.groups.every(g => g.extractedUnitIds.length === g.unitIds.length), true);
  for (const g of s.missionV238.groups) for (const uid of g.unitIds) assert.ok(dist(s.units.find(u => u.id === uid), g.exit) <= s.missionV238.extraction.radius);
  checkpoint(s);
});

test('RTS12: public route occupancy cannot reveal unseen enemies and a manual heavy move cannot bypass the bridge gabarit', () => {
  let s = create(12); const heavy = role(s, 19).id, bridge = s.missionV238.routes[0], enemy = s.units.find(u => u.side === 'enemy').id;
  quiet(s, enemy); place(s, enemy, { x: bridge.x + bridge.width / 2, y: bridge.y + bridge.height / 2 }); s = step(s);
  assert.ok(s.missionV238.routes[0].occupiedUnitIds.includes(enemy)); assert.equal(api.warRtsMissionContractV238(s).routes[0].occupiedUnitIds.includes(enemy), false);
  assert.equal(api.warRtsMissionContractV238(s).routes[0].crossedUnitIds.includes(enemy), false);
  place(s, heavy, bridge.entry);
  s = checkpoint(issue(s, { kind: 'attack', unitIds: [heavy], targetId: enemy }));
  s = issue(s, { kind: 'move', unitIds: [heavy], point: bridge.exit });
  const u = s.units.find(u => u.id === heavy), terrain = api.terrainWarRtsUnitV234(s, u);
  assert.equal(api.clearSegmentWarRts25dV234(terrain, bridge.entry, bridge.exit, u.radius), false); assert.ok(u.path.some(p => p.y > 1200), 'the heavy path goes to the real ford'); checkpoint(s);
});

test('RTS16: finite carried kits are installed by U20; transports wait until two distinct signals are staffed and stop when one operator leaves', () => {
  let s = step(quiet(create(16))); const engineers = [role(s, 20).id, role(s, 20, 1).id], scouts = [role(s, 6).id, role(s, 6, 1).id], initialRav = s.ravRemaining, initialRoster = s.units.map(u => u.id);
  assert.equal(api.commandWarRts25dV238(s, { kind: 'mission-action', actionId: actionId(s, 'operate-a'), unitIds: [scouts[0]] }).accepted, false);
  for (const [i, suffix] of ['a', 'b'].entries()) { const d = device(s, 'signal-' + suffix); place(s, engineers[i], { x: d.x - 30, y: d.y }); place(s, scouts[i], { x: d.x + 30, y: d.y }); s = action(s, 'install-' + suffix, engineers[i]); }
  s = advance(s, 7); assert.equal(s.missionV238.objects.every(o => o.status === 'delivered'), true); checkpoint(s);
  s = action(s, 'operate-a', scouts[0]); s = advance(s, 48);
  assert.equal(api.warRtsMissionSignalActiveV238(s, device(s, 'signal-a').id), true); assert.equal(api.warRtsMissionSignalActiveV238(s, device(s, 'signal-b').id), false);
  assert.equal(s.missionV238.transports.every(t => t.phase === 'holding'), true); assert.deepEqual(s.units.map(u => u.id), initialRoster);
  s = action(s, 'operate-b', scouts[1]); s = advance(s, 2.1); const before = s.missionV238.transports.map(t => ({ x: t.x, y: t.y }));
  s = issue(s, { kind: 'move', unitIds: [scouts[0]], point: { x: device(s, 'signal-a').x + 170, y: device(s, 'signal-a').y } }); s = advance(s, 1);
  assert.equal(api.warRtsMissionSignalActiveV238(s, device(s, 'signal-a').id), false); assert.deepEqual(s.missionV238.transports.map(t => ({ x: t.x, y: t.y })), before); checkpoint(s);
  s = checkpoint(issue(s, { kind: 'pause', paused: true })); assert.equal(step(s, 50), s); s = issue(s, { kind: 'pause', paused: false });
  s = action(s, 'operate-a', scouts[0]); s = advance(s, 12, state => state.missionV238.transports.every(t => t.phase === 'arrived'));
  assert.equal(s.missionV238.transports.every(t => t.phase === 'arrived'), true); assert.equal(s.ravRemaining, initialRav); checkpoint(s);
  s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); s = advance(s, 80); assert.equal(s.phase, 'victory'); assert.ok(s.missionV238.devices.every(d => d.operatorIds.length === 0)); checkpoint(s);
});

test('V238 rejects wrong sources, forged crossings/roles, duplicate operators, teleported transports and invented campaign completion', () => {
  for (const n of [7, 8, 12, 16]) {
    const s = create(n), original = JSON.parse(api.serializeWarRts25dV238(s));
    const bad = mutate => { const data = structuredClone(original); mutate(data); assert.equal(api.restoreWarRts25dV238(data, rules), null); };
    bad(d => { d.version = 239; }); bad(d => { d.missionV238.sourceId = 'W3-RTS24'; }); bad(d => { d.missionV238.extraction.nominatedUnitIds.pop(); });
    bad(d => { d.field.field.field.phase = 'victory'; }); bad(d => { d.missionV238.milestones.push('W238-W3-RTS01-free-reward'); });
    if (n === 12) {
      bad(d => { d.missionV238.routes[0].crossedUnitIds = [role(s, 19).id]; });
      bad(d => { const r = s.missionV238.routes[0]; d.field.field.field.units.find(u => u.id === role(s, 19).id).queue = [{ kind: 'move', point: { x: r.x + r.width / 2, y: r.y + r.height / 2 } }]; });
    }
    if (n === 16) {
      bad(d => { d.missionV238.transports[0].x += 200; }); bad(d => { d.missionV238.transports[0].phase = 'arrived'; });
      bad(d => { d.missionV238.objects[0].carrierId = role(s, 7).id; });
      bad(d => { d.missionV238.devices[0].operatorIds = [role(s, 6).id]; });
    }
    if (n === 8) bad(d => { d.missionV238.hazards[0].phase = 'collapsed'; });
    if (n === 7) bad(d => { d.missionV238.relay.phase = 'extracted'; });
    assert.deepEqual(JSON.parse(api.serializeWarRts25dV238(s)), original);
  }
});

test('RTS16: on-site sabotage suppresses a signal, wind limits real sight, and an expired approach cannot invent arrival or reinforcements', () => {
  let s = create(16); const enemy = s.units.find(u => u.side === 'enemy' && u.squadId.endsWith('RIVAL-2')).id, engineer = role(s, 20).id, scout = role(s, 6).id, signal = device(s, 'signal-a');
  quiet(s, enemy); for (const u of live(s)) s.tacticsV236.stances[u.id] = 'hold-fire';
  place(s, enemy, { x: 2000, y: 80 }); place(s, engineer, { x: signal.x - 28, y: signal.y }); place(s, scout, { x: signal.x + 28, y: signal.y });
  s = action(s, 'install-a', engineer); s = advance(s, 6.2); assert.equal(s.missionV238.weather.kind, 'wind'); assert.equal(s.missionV238.weather.phase, 'active');
  assert.equal(api.visionWarRts25dV234(s, s.units.find(u => u.id === scout)), Math.min(s.units.find(u => u.id === scout).vision, 144));
  s = action(s, 'operate-a', scout); s = advance(s, 2.2); assert.equal(api.warRtsMissionSignalActiveV238(s, signal.id), true);
  place(s, enemy, { x: signal.x, y: signal.y + 58 }); s = step(s); assert.equal(api.warRtsMissionSignalActiveV238(s, signal.id), false);
  s = advance(s, 3.2); assert.ok(device(s, 'signal-a').integrity < signal.maxIntegrity); checkpoint(s);
  let late = step(quiet(create(16))); const count = late.units.length, rav = late.ravRemaining;
  late = advance(late, 181); assert.equal(late.missionV238.transports.every(t => t.phase === 'missed'), true);
  assert.equal(late.units.length, count); assert.equal(late.ravRemaining, rav); assert.equal(late.missionV238.report.result, 'active');
  assert.equal(api.warRtsMissionObjectivesV238(late).find(o => o.id.endsWith('objective-transports')).completed, false); checkpoint(late);
});
