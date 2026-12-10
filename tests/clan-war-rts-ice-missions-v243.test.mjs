import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRtsV243, runRts17NativeV243 } from '../scripts/qa-clan-war-rts17-v243.mjs';
const api = await loadRtsV243(), rules = api.DEFAULT_WAR_RULES_V6;
const id = key => 'W243-W3-RTS17-' + key;
const create = () => api.createWarRts25dV243('W3-RTS17', rules);
const ally = s => s.units.filter(u => u.side === 'ally');
const role = (s, name) => ally(s).filter(u => u.unitId === 'W3-' + name);
const save = s => api.serializeWarRts25dV243(s);
function command(s, value) { const result = api.commandWarRts25dV243(s, value); assert.equal(result.accepted, true, result.message); return result.state; }
function action(s, name, unitIds = []) { return command(s, { kind: 'mission-action', actionId: id(name), unitIds }); }
function advance(s, seconds, until = () => false) { for (let i = 0; i < Math.ceil(seconds * 10) && s.phase === 'active' && !until(s); i++) s = api.stepWarRts25dV243(s, .1); return s; }
function roundtrip(s) { const raw = save(s), restored = api.restoreWarRts25dV243(raw, rules); assert.ok(restored); assert.deepEqual(JSON.parse(save(restored)), JSON.parse(raw)); return restored; }
let native;
const result = () => native ??= runRts17NativeV243(api);
const snapshot = name => { const s = api.restoreWarRts25dV243(result().snapshots[name], rules); assert.ok(s, name); return s; };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('RTS17 preserves eight source hunters, seven rivals and the same hp8 tracked person; all 24 facades round-trip', () => {
  const s = create(); assert.equal(ally(s).length, 8); assert.equal(s.units.filter(u => u.side === 'enemy').length, 7);
  assert.deepEqual(['U24', 'U17', 'U19'].map(r => role(s, r).length), [2, 3, 3]);
  assert.equal(s.missionV243.survivor.id, 'W3-RTS17-TRACKED-01'); assert.equal(s.missionV243.survivor.hp, 8);
  assert.equal(s.escort, null); assert.equal(s.units.some(u => u.id === s.missionV243.survivor.id), false);
  assert.equal(api.commandWarRts25dV243(s, { kind: 'recruit', unitId: 'W3-U24' }).accepted, false);
  assert.equal(api.WAR_RTS_PHYSICAL_MISSION_IDS_V243.length, 16); assert.equal(s.missionV243.sled.y < s.missionV243.extraction.y, true);
  for (let n = 1; n <= 24; n++) roundtrip(api.createWarRts25dV243('W3-RTS' + String(n).padStart(2, '0'), rules));
});

test('legacy RTS17 remains legacy, and only an explicit exact source escort owner permits a null generic escort', () => {
  const old = api.createWarRts25dV242('W3-RTS17', rules), current = api.restoreWarRts25dV243(api.serializeWarRts25dV242(old), rules);
  assert.ok(current); assert.equal(current.missionV243, null); assert.equal(current.missionV237.mode, 'legacy'); assert.deepEqual(current.units, old.units); assert.deepEqual(current.escort, old.escort); roundtrip(current);
  const s = create(), envelope = JSON.parse(save(s)).field;
  assert.equal(api.restoreWarRts25dV236(envelope, rules), null);
  assert.equal(api.restoreWarRts25dV236(envelope, rules, { missionManaged: true, terrain: s.terrain }), null);
  assert.equal(api.restoreWarRts25dV236(envelope, rules, { missionManaged: true, terrain: s.terrain, managedEscortId: 'invented' }), null);
  assert.ok(api.restoreWarRts25dV236(envelope, rules, { missionManaged: true, terrain: s.terrain, managedEscortId: s.missionV243.survivor.id, missionDepotPoint: s.missionV243.extraction }));
});

test('the same V235 return depot is at the southern refuge without changing identity, caches or stocks; only its mission owner can load that position', () => {
  const s = create(), old = api.createWarRts25dV242('W3-RTS17', rules), currentPost = s.logisticsV235.posts.find(p => p.kind === 'depot'), oldPost = old.logisticsV235.posts.find(p => p.kind === 'depot');
  assert.deepEqual({ ...currentPost, x: oldPost.x, y: oldPost.y }, oldPost); assert.deepEqual({ x: currentPost.x, y: currentPost.y }, { x: 1112, y: 1760 }); assert.deepEqual(s.logisticsV235.posts.filter(p => p.kind === 'cache'), old.logisticsV235.posts.filter(p => p.kind === 'cache')); assert.deepEqual(api.warRtsLogisticsBalanceV235(s), api.warRtsLogisticsBalanceV235(old));
  const raw = JSON.parse(save(s)), policy = { missionManaged: true, terrain: s.terrain, managedEscortId: s.missionV243.survivor.id };
  assert.equal(api.restoreWarRts25dV236(raw.field, rules, policy), null); assert.equal(api.restoreWarRts25dV236(raw.field, rules, { ...policy, missionDepotPoint: { x: 1200, y: 1760 } }), null); roundtrip(s);
  const copy = JSON.parse(save(s)); copy.field.field.logisticsV235.posts[0].x += 10; assert.equal(api.restoreWarRts25dV243(copy, rules), null);
});

test('source-only native victory returns seven hunters and the patient/cargo while preserving one real casualty, with exact replay', () => {
  const { state, receipt } = result(); assert.equal(state.phase, 'victory'); assert.equal(receipt.returned.length, 7); assert.deepEqual(receipt.lost, ['W234-W3-RTS17-ALLY-2-M3']); assert.deepEqual(receipt.fixtureMutations, []); assert.equal(receipt.checkpoints.length, 8);
  assert.equal(state.missionV243.survivor.hp, 8); assert.equal(state.missionV243.survivor.phase, 'safe'); assert.equal(state.missionV243.sled.phase, 'returned'); assert.equal(state.missionV243.sled.distanceTravelled, 950); assert.equal(state.missionV243.braceKit.status, 'delivered');
  assert.equal(receipt.combat.allyShots, 0); assert.equal(receipt.combat.enemyShots, 8); assert.equal(receipt.campaignApplied, false); assert.ok(state.units.filter(u => u.side === 'ally' && u.status === 'evacuated').some(u => u.hp < u.maxHp));
  const initialPlans = create().missionV243.rivalPlans; assert.equal(initialPlans.filter(p => p.approach === 'ledge').length, 2); assert.equal(initialPlans.filter(p => p.approach === 'moraine').length, 5);
  let s = create(), cursor = 0;
  for (let n = 0; n < 1800 && s.phase === 'active'; n++) { while (cursor < receipt.commands.length && receipt.commands[cursor].time <= s.time + 1e-8) s = command(s, receipt.commands[cursor++].command); s = api.stepWarRts25dV243(s, .1); }
  assert.deepEqual(JSON.parse(save(s)), JSON.parse(save(state))); roundtrip(state);
});

test('probe requires the U24 role, a real approach, work time and an announced priority; pause freezes everything', () => {
  let s = create(); const guide = role(s, 'U24')[0].id, porter = role(s, 'U19')[0].id;
  assert.equal(api.commandWarRts25dV243(s, { kind: 'mission-action', actionId: id('south-plate-probe'), unitIds: [guide] }).accepted, false);
  s = action(s, 'choose-cargo'); assert.equal(api.commandWarRts25dV243(s, { kind: 'mission-action', actionId: id('south-plate-probe'), unitIds: [porter] }).accepted, false);
  s = action(s, 'south-plate-probe', [guide]); s = advance(s, 15, v => v.missionV243.plates[1].probeProgress > 0);
  assert.ok(s.time > 3); assert.ok(s.missionV243.plates[1].probeProgress < 3); s = command(s, { kind: 'pause', paused: true }); const before = save(s); s = api.stepWarRts25dV243(s, .25); assert.equal(save(s), before); roundtrip(s);
  s = command(s, { kind: 'pause', paused: false }); s = advance(s, 4, v => v.missionV243.plates[1].probedAt !== null); assert.equal(s.missionV243.plates[1].probeProgress, 3); roundtrip(s);
});

test('seeing an unsounded surface never reveals measured capacity, stress or load, including its dated last sighting', () => {
  let s = create(); const u = role(s, 'U24')[0];
  // Explicit geometry fixture, only for the observation boundary.
  Object.assign(u, { x: 1112, y: 1290 }); s = advance(s, .1);
  let p = api.warRtsMissionContractV243(s).ice.plates[1]; assert.equal(p.visible, true); assert.equal(p.phase, 'sound'); assert.equal(p.capacity, null); assert.equal(p.load, null); assert.equal(p.stress, null);
  Object.assign(s.units.find(v => v.id === u.id), { x: 100, y: 1700 }); s = advance(s, .1); p = api.warRtsMissionContractV243(s).ice.plates[1]; assert.equal(p.visible, false); assert.ok(p.observedAt !== null); assert.equal(p.capacity, null); assert.equal(p.load, null); assert.equal(p.stress, null); roundtrip(s);
});

test('a completed old observation stays dated when wind changes real capacity outside allied line of sight', () => {
  let s = snapshot('both-supports-probed');
  // Knowledge fixture: relocate existing observers out of view, then advance
  // the real climate. It is not part of the native victory receipt.
  for (const [i, u] of ally(s).entries()) Object.assign(u, { x: 100 + i * 25, y: 1850, order: { kind: 'hold' }, path: [], queue: [] });
  s.missionV243.orders = []; s.time = 55; s = advance(s, .1);
  const p = api.warRtsMissionContractV243(s).ice.plates[0]; assert.equal(s.missionV243.plates[0].capacity, 2); assert.equal(p.visible, false); assert.equal(p.capacity, 3); assert.ok(p.observedAt < 16); assert.equal(api.warRtsMissionContractV243(s).ice.survivorVisible, false);
});

test('the same patient occupies one U17, slows it, takes the moraine and survives contact drop/recovery with no duplicate', () => {
  let s = snapshot('source-patient-carried'); const p = s.missionV243.survivor, uid = p.carrierId;
  assert.equal(s.scenarioControl.movementScale[uid], .62); assert.equal(s.scenarioControl.passiveUnitIds.includes(uid), true);
  assert.equal(api.commandWarRts25dV243(s, { kind: 'attack-move', unitIds: [uid], point: { x: 1300, y: 750 } }).accepted, false);
  s = command(s, { kind: 'mission-evacuate', unitIds: [uid] }); assert.ok(s.units.find(u => u.id === uid).path.some(q => q.x < 370));
  const at = { x: s.missionV243.survivor.x, y: s.missionV243.survivor.y }; s = command(s, { kind: 'mission-drop', objectId: p.id }); assert.equal(s.missionV243.survivor.phase, 'waiting'); assert.ok(distance(s.missionV243.survivor, at) <= 52); assert.equal(s.missionV243.survivor.hp, 8); roundtrip(s);
  s = action(s, 'rescue', [uid]); s = advance(s, 8, v => v.missionV243.survivor.carrierId === uid); assert.equal(s.missionV243.survivor.id, p.id); assert.equal(s.missionV243.survivor.carrierId, uid); assert.equal(s.units.length, 15); assert.equal(s.escort, null); roundtrip(s);
});

test('the same sled requires two U19, translates its actual operators, stops on drop and resumes without reset', () => {
  let s = snapshot('finite-support-installed'); const people = role(s, 'U19').slice(1).map(u => u.id);
  assert.equal(api.commandWarRts25dV243(s, { kind: 'mission-action', actionId: id('haul'), unitIds: [people[0]] }).accepted, false);
  s = snapshot('same-sled-in-traction'); const start = s.missionV243.sled.y, old = people.map(uid => s.units.find(u => u.id === uid).y);
  s = advance(s, 1); const delta = s.missionV243.sled.y - start; assert.ok(delta > 0 && delta <= 22.01); people.forEach((uid, i) => assert.ok(Math.abs(s.units.find(u => u.id === uid).y - old[i] - delta) < 1e-6));
  s = command(s, { kind: 'mission-drop', objectId: id('sled') }); const y = s.missionV243.sled.y; assert.equal(s.missionV243.sled.phase, 'released'); s = advance(s, 1); assert.equal(s.missionV243.sled.y, y); roundtrip(s);
  s = action(s, 'haul', people); s = advance(s, 5, v => v.missionV243.sled.y > y + 1); assert.ok(s.missionV243.sled.y > y); assert.equal(s.missionV243.objects.filter(o => o.id === id('sled')).length, 1); roundtrip(s);
});

test('U19 and a patient carrier have heavier physical paths; reinforcement consumes exactly one finite support kit', () => {
  let s = create(); const porter = role(s, 'U19')[0].id, guide = role(s, 'U24')[0].id;
  s = command(s, { kind: 'move', unitIds: [porter], point: { x: 1112, y: 800 } }); assert.ok(s.units.find(u => u.id === porter).path.some(q => q.x < 370));
  s = command(s, { kind: 'move', unitIds: [guide], point: { x: 1112, y: 800 } }); assert.ok(!s.units.find(u => u.id === guide).path.some(q => q.x < 370));
  assert.equal(api.canStandWarRts25dV234(s.scenarioControl.unitTerrain[porter], { x: 1810, y: 1080 }, 8), false);
  s = snapshot('finite-support-installed'); assert.equal(s.missionV243.braceKit.status, 'delivered'); assert.equal(s.missionV243.braceKit.destinationId, id('north-plate')); assert.equal(s.missionV243.plates[0].capacity, 8);
  assert.equal(api.commandWarRts25dV243(s, { kind: 'mission-action', actionId: id('brace'), unitIds: [porter] }).accepted, false); roundtrip(s);
});

test('the upper cornice has real elevation, a connected traversable path and one physical occupant at a time', () => {
  let s = create(), people = role(s, 'U24'); for (const [i, u] of people.entries()) Object.assign(u, { x: 1810 + i * 28, y: 752 - i * 28 });
  s = command(s, { kind: 'move', unitIds: people.map(u => u.id), point: { x: 1810, y: 1410 }, formation: 'column' }); let maximum = 0, sawLevel = false;
  for (let i = 0; i < 360; i++) { s = api.stepWarRts25dV243(s, .1); const r = s.missionV243.routes[1], inside = s.units.filter(u => u.status === 'active' && u.x >= r.x && u.x <= r.x + r.width && u.y >= r.y && u.y <= r.y + r.height); maximum = Math.max(maximum, inside.length); assert.ok(inside.length <= 1); sawLevel ||= people.some(u => api.warRtsUnitLevelV243(s, u.id) === 1); if (people.every(u => s.units.find(v => v.id === u.id).y > 1360)) break; }
  assert.equal(maximum, 1); assert.equal(sawLevel, true); assert.ok(people.every(u => s.units.find(v => v.id === u.id).y > 1360));
  assert.ok(api.warRtsPointElevationV243(s, { x: 1810, y: 1080 }) - api.elevationWarRts25dV234(s.terrain, { x: 1810, y: 1080 }) > 75); roundtrip(s);
});

test('wind actually reduces vision and cornice speed, and lowers the unbraced northern load limit', () => {
  function branch(time) { let s = create(); const uid = role(s, 'U24')[0].id; Object.assign(s.units.find(u => u.id === uid), { x: 1810, y: 1000 }); s.time = time; s = advance(s, .1); s = command(s, { kind: 'move', unitIds: [uid], point: { x: 1810, y: 1200, level: 1 } }); const y = s.units.find(u => u.id === uid).y; s = advance(s, 1); return { s, uid, distance: s.units.find(u => u.id === uid).y - y }; }
  const clear = branch(20), wind = branch(55); assert.ok(clear.distance > wind.distance * 2); assert.equal(wind.s.scenarioControl.movementScale[wind.uid], .45); assert.ok(api.visionWarRts25dV234(wind.s, wind.s.units.find(u => u.id === wind.uid)) <= 180); assert.equal(clear.s.missionV243.plates[0].capacity, 3); assert.equal(wind.s.missionV243.plates[0].capacity, 2);
});

test('sustained real overload cracks and removes a plate, downs only its occupants and records locally heard events', () => {
  let s = create(); const people = ally(s).filter(u => u.unitId !== 'W3-U19').slice(0, 4);
  // Explicit mass/geometry boundary fixture; source identities and stats stay.
  for (const [i, u] of people.entries()) Object.assign(u, { x: 1068 + i * 30, y: 980 });
  s = advance(s, 3.2); const plate = s.missionV243.plates[0]; assert.equal(plate.phase, 'broken'); assert.equal(plate.capacity, 0); assert.equal(plate.stress, 3); assert.ok(people.every(u => s.units.find(v => v.id === u.id).status === 'down'));
  assert.equal(api.canStandWarRts25dV234(s.terrain, { x: 1112, y: 990 }, 8), false); assert.equal(s.missionV243.plates[1].phase, 'sound');
  const cracks = api.warRtsMissionContractV243(s).ice.cracks; assert.equal(cracks.length, 2); assert.ok(cracks.every(c => c.heardByUnitIds.length && Object.keys(c).sort().join() === 'at,heardByUnitIds,id')); assert.ok(cracks.every(c => c.heardByUnitIds.every(uid => people.some(u => u.id === uid)))); roundtrip(s);
});

test('unheard remote fractures do not become player sound events, surface observations or exact targets', () => {
  let s = create(); const rivals = s.units.filter(u => u.side === 'enemy').slice(0, 4);
  for (const [i, u] of rivals.entries()) Object.assign(u, { x: 1068 + i * 30, y: 980 }); s = advance(s, 3.2);
  assert.equal(s.missionV243.plates[0].phase, 'broken'); const ice = api.warRtsMissionContractV243(s).ice; assert.equal(ice.cracks.length, 0); assert.equal(ice.plates[0].phase, 'unknown'); assert.equal(ice.plates[0].capacity, null); assert.equal(api.warRtsMissionTargetsV243(s).find(t => t.id === id('north-plate')).visualId, undefined); roundtrip(s);
});

test('a carrier casualty puts the same wounded person on its actual support, while an operator casualty releases the sled', () => {
  let s = snapshot('source-patient-carried'); const carrier = s.units.find(u => u.id === s.missionV243.survivor.carrierId), enemy = s.units.find(u => u.side === 'enemy');
  // Explicit casualty fixture: low remaining carrier health and nearby rival,
  // followed by production damage. It is not a native victory modification.
  Object.assign(carrier, { x: 1330, y: 780, hp: 1 }); Object.assign(s.missionV243.survivor, { x: 1330, y: 780 }); Object.assign(enemy, { x: 1430, y: 780 }); s.time = 42; s = advance(s, .2);
  assert.equal(s.units.find(u => u.id === carrier.id).status, 'down'); assert.equal(s.missionV243.survivor.phase, 'waiting'); assert.equal(s.missionV243.survivor.carrierId, null); assert.equal(s.missionV243.survivor.hp, 8); assert.equal(s.missionV243.survivor.x, 1330); roundtrip(s);
  s = snapshot('same-sled-in-traction'); const operator = s.units.find(u => u.id === s.missionV243.sled.operatorIds[0]), rival = s.units.find(u => u.side === 'enemy'), oldY = s.missionV243.sled.y;
  operator.hp = 1; Object.assign(rival, { x: operator.x - 100, y: operator.y, order: { kind: 'hold' }, path: [], queue: [] }); s = advance(s, 1);
  assert.equal(s.units.find(u => u.id === operator.id).status, 'down'); assert.equal(s.missionV243.sled.phase, 'released'); assert.deepEqual(s.missionV243.sled.operatorIds, []); assert.ok(s.missionV243.sled.y >= oldY); const releasedY = s.missionV243.sled.y; s = advance(s, .3); assert.equal(s.missionV243.sled.y, releasedY); roundtrip(s);
});

test('an overloaded reinforced support can still fail, keeping the lost unique cargo at the actual break', () => {
  let s = snapshot('same-sled-in-traction'); const porter = role(s, 'U19')[0].id; s = command(s, { kind: 'move', unitIds: [porter], point: { x: 1430, y: 1500 } }); s = advance(s, 30, v => v.missionV243.sled.y > 990); assert.ok(s.missionV243.sled.y > 990); s = command(s, { kind: 'mission-drop', objectId: id('sled') }); const y = s.missionV243.sled.y;
  // Boundary fixture adds two existing light bodies to the loaded plate.
  for (const [i, u] of role(s, 'U24').entries()) Object.assign(u, { x: 1060 + i * 105, y, order: { kind: 'hold' }, path: [], queue: [] }); s = advance(s, 3.2);
  assert.equal(s.missionV243.plates[0].phase, 'broken'); assert.equal(s.missionV243.sled.phase, 'lost'); assert.equal(s.missionV243.sled.status, 'lost'); assert.equal(s.missionV243.sled.y, y); assert.equal(s.missionV243.sled.id, id('sled')); assert.equal(s.missionV243.objects.filter(o => o.id === id('sled')).length, 1); roundtrip(s);
});

test('wind can turn a previously tolerable three-person load into a sustained overload and physical rupture', () => {
  let s = create(); const people = ally(s).filter(u => u.unitId !== 'W3-U19').slice(0, 3); for (const [i, u] of people.entries()) Object.assign(u, { x: 1080 + i * 30, y: 980 }); s.time = 49.8;
  s = advance(s, .1); assert.equal(s.missionV243.plates[0].load, 3); assert.equal(s.missionV243.plates[0].capacity, 3); assert.equal(s.missionV243.plates[0].stress, 0);
  s = advance(s, 3.5); assert.equal(s.missionV243.plates[0].phase, 'broken'); assert.ok(people.every(u => s.units.find(v => v.id === u.id).status === 'down')); roundtrip(s);
});

test('the production combat and rival contact memory require real sight; hidden later positions are not copied', () => {
  let s = create(); const a = role(s, 'U24')[0], e = s.units.find(u => u.side === 'enemy');
  // Combat fixture is distinct from the peaceful native victory path.
  Object.assign(a, { x: 1330, y: 780 }); Object.assign(e, { x: 1430, y: 780 }); s.time = 42; s = advance(s, 1);
  assert.ok(s.units.find(u => u.id === a.id).hp < a.maxHp || s.units.find(u => u.id === e.id).hp < e.maxHp); const contact = s.missionV243.rivalPlans.find(p => p.unitId === e.id).lastContact; assert.ok(contact && contact.unitId === a.id);
  for (const [i, u] of ally(s).entries()) Object.assign(u, { x: 100 + i * 25, y: 1800, order: { kind: 'hold' }, path: [], queue: [] }); const remembered = structuredClone(s.missionV243.rivalPlans.map(p => p.lastContact)); s = advance(s, 3); assert.deepEqual(s.missionV243.rivalPlans.map(p => p.lastContact), remembered); roundtrip(s);
});

test('people-first victory physically returns the same patient while the main cargo remains located at the convoy', () => {
  let s = create(); const guides = role(s, 'U24').map(u => u.id), carrier = role(s, 'U17')[0].id; s = action(s, 'choose-people'); s = action(s, 'south-plate-probe', [guides[0]]); s = action(s, 'north-plate-probe', [guides[1]]); s = command(s, { kind: 'move', unitIds: [carrier], point: { x: 1214, y: 756 } });
  s = advance(s, 35, v => v.missionV243.plates.every(p => p.probedAt !== null) && distance(v.units.find(u => u.id === carrier), v.missionV243.survivor) < 52); s = action(s, 'rescue', [carrier]); s = advance(s, 8, v => v.missionV243.survivor.carrierId === carrier);
  s = command(s, { kind: 'mission-evacuate', unitIds: ally(s).map(u => u.id) }); s = advance(s, 100, v => v.phase !== 'active'); assert.equal(s.phase, 'victory'); assert.equal(s.missionV243.choice, 'people'); assert.equal(s.missionV243.survivor.phase, 'safe'); assert.equal(s.missionV243.sled.phase, 'stuck'); assert.deepEqual({ x: s.missionV243.sled.x, y: s.missionV243.sled.y }, { x: 1112, y: 730 }); assert.equal(s.missionV243.report.campaignApplied, false); roundtrip(s);
});

test('partial retreat keeps people, patient, used kit and cargo in their physical state without awarding the mandate', () => {
  let s = snapshot('same-sled-in-traction'); s = command(s, { kind: 'mission-drop', objectId: id('sled') }); const before = { x: s.missionV243.sled.x, y: s.missionV243.sled.y, distance: s.missionV243.sled.distanceTravelled };
  const carrier = s.missionV243.survivor.carrierId; s = advance(s, 40, v => v.units.find(u => u.id === carrier).status === 'evacuated'); assert.equal(s.missionV243.survivor.phase, 'safe'); s = command(s, { kind: 'retreat' }); assert.equal(s.phase, 'retreat'); assert.equal(s.missionV243.sled.phase, 'released'); assert.deepEqual({ x: s.missionV243.sled.x, y: s.missionV243.sled.y, distance: s.missionV243.sled.distanceTravelled }, before); assert.equal(s.missionV243.braceKit.status, 'delivered'); assert.ok(s.missionV243.extraction.leftBehindUnitIds.length > 0); roundtrip(s);
});

test('the save reader rejects replacement people, duplicated load, impossible time/position, hidden future knowledge and fabricated outcomes', () => {
  const initial = JSON.parse(save(create())), carried = JSON.parse(result().snapshots['source-patient-carried']), hauling = JSON.parse(result().snapshots['same-sled-in-traction']), done = JSON.parse(save(result().state));
  const rejects = (source, edit) => { const copy = structuredClone(source); edit(copy); assert.equal(api.restoreWarRts25dV243(copy, rules), null); };
  rejects(initial, x => { x.missionV243.survivor.id = 'invented'; }); rejects(initial, x => { x.missionV243.survivor.hp = 80; }); rejects(initial, x => { x.missionV243.survivor.x += 500; });
  rejects(initial, x => { x.missionV243.sled.load = 0; }); rejects(initial, x => { x.missionV243.plates.push(structuredClone(x.missionV243.plates[0])); }); rejects(initial, x => { x.missionV243.plates[0].bracedAt = 0; x.missionV243.plates[0].braceProgress = 6; });
  rejects(carried, x => { x.missionV243.survivor.carrierId = x.field.field.field.units[0].id; }); rejects(carried, x => { x.missionV243.survivor.x += 30; }); rejects(carried, x => { x.missionV243.survivorSighting.observedAt = 9999; });
  rejects(hauling, x => { x.missionV243.sled.y += 100; }); rejects(hauling, x => { x.missionV243.sled.operatorIds = [x.missionV243.sled.operatorIds[0], x.missionV243.sled.operatorIds[0]]; }); rejects(hauling, x => { x.missionV243.braceKit.status = 'ground'; }); rejects(hauling, x => { x.missionV243.plateSightings[0].observedAt = 9999; });
  rejects(done, x => { x.missionV243.extraction.extractedUnitIds = []; }); rejects(done, x => { x.missionV243.sled.distanceTravelled = 0; }); rejects(done, x => { x.missionV243.survivor.returnedAt = 1; });
});
