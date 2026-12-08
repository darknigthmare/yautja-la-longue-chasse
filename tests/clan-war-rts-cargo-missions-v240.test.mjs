import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsCargoMissionsV240';export * from './app/game/systems/clanWarRtsTraversalMissionsV239';export * from './app/game/systems/clanWarRtsTacticsV236';export * from './app/game/systems/clanWarRtsLogisticsV235';export * from './app/game/systems/clanWarRts25dV234';export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const create = (n = 14) => api.createWarRts25dV240('W3-RTS' + String(n).padStart(2, '0'), rules);
const step = (s, dt = .1) => api.stepWarRts25dV240(s, dt);
const live = s => s.units.filter(u => u.side === 'ally' && u.status === 'active');
const unit = (s, uid) => s.units.find(u => u.id === uid);
const role = (s, n, index = 0) => live(s).filter(u => u.unitId === 'W3-U' + String(n).padStart(2, '0'))[index];
const id = name => 'W240-W3-RTS14-' + name;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function issue(s, command) { const r = api.commandWarRts25dV240(s, command); assert.equal(r.accepted, true, r.message); return r.state; }
function action(s, name, ...ids) { return issue(s, { kind: 'mission-action', actionId: id(name), unitIds: ids }); }
function advance(s, duration, until) { for (let n = 0; n < Math.ceil(duration / .1) && s.phase === 'active' && !until?.(s); n++) s = step(s); return s; }
function checkpoint(s) { const raw = api.serializeWarRts25dV240(s), restored = api.restoreWarRts25dV240(raw, rules); assert.ok(restored, `Checkpoint rejected ${s.mission.id} t=${s.time} phase=${s.phase}, orders=${JSON.stringify(s.missionV240?.orders)}`); assert.deepEqual(JSON.parse(api.serializeWarRts25dV240(restored)), JSON.parse(raw)); assert.equal(api.warRtsLogisticsBalanceV235(restored).balanced, true); return restored; }
// Explicit navigation fixtures: enemies are disabled and their bodies placed on
// legal terrain before the traversal. No mission work or movement is simulated
// by fixture flags, and these victories do not establish native combat balance.
function quiet(s) {
  const foes = s.units.filter(u => u.side === 'enemy');
  foes.forEach((u, i) => Object.assign(u, { hp: 0, status: 'down', x: 2200 + (i % 4) * 28, y: 180 + Math.floor(i / 4) * 32, order: { kind: 'hold' }, path: [], queue: [] }));
  s.missionV240.enemyBoat.passengerIds = [];
  return step(s);
}
function prepare(s) {
  const carrier = role(s, 19).id, carrier2 = role(s, 19, 1).id, operator = role(s, 20).id, guards = [role(s, 7).id, role(s, 7, 1).id];
  s = action(s, 'install', operator);
  s = action(s, 'guard', ...guards);
  s = action(s, 'align-' + s.missionV240.lots[0].id, carrier, carrier2);
  s = advance(s, 40, v => v.missionV240.winch.phase === 'ready' && v.missionV240.highRoute.active && v.missionV240.lots[0].aligned);
  assert.equal(s.missionV240.winch.phase, 'ready'); assert.equal(s.missionV240.highRoute.active, true); assert.equal(s.missionV240.lots[0].aligned, true);
  return checkpoint(s);
}
function load(s, index) {
  const l = s.missionV240.lots[index];
  if (!l.aligned) { s = action(s, 'align-' + l.id, role(s, 19).id, role(s, 19, 1).id); s = advance(s, 25, v => v.missionV240.lots[index].aligned); }
  if (s.missionV240.tide.phase === 'high') s = advance(s, 40, v => v.missionV240.tide.phase !== 'high');
  s = action(s, 'haul-' + l.id, role(s, 20).id, role(s, 19, 2).id);
  s = advance(s, 65, v => v.missionV240.lots[index].status === 'delivered');
  assert.equal(s.missionV240.lots[index].status, 'delivered'); return checkpoint(s);
}
function returnPeople(s, ids = live(s).map(u => u.id)) {
  s = action(s, 'board', ...ids); s = advance(s, 40, v => ids.every(uid => v.missionV240.boarding.passengerIds.includes(uid)));
  assert.equal(ids.every(uid => s.missionV240.boarding.passengerIds.includes(uid)), true); checkpoint(s);
  s = action(s, 'sail-home'); s = advance(s, 25, v => v.missionV240.boarding.phase === 'moored'); checkpoint(s);
  s = action(s, 'disembark', ...ids); s = advance(s, 15, v => !v.missionV240.boarding.passengerIds.length && !v.missionV240.transits.length); checkpoint(s);
  s = issue(s, { kind: 'mission-evacuate', unitIds: ids }); s = advance(s, 15); return checkpoint(s);
}

test('24 identities remain source-based; only new RTS14 gains cargo and V239 RTS14 remains legacy with unchanged people/RAV', () => {
  for (let n = 1; n <= 24; n++) { const s = create(n); assert.equal(!!s.missionV240, n === 14); checkpoint(s); }
  const old = api.createWarRts25dV239('W3-RTS14', rules), resumed = api.restoreWarRts25dV240(api.serializeWarRts25dV239(old), rules);
  assert.ok(resumed); assert.equal(resumed.missionV240, null); assert.equal(api.warRtsMissionContractV240(resumed).mode, 'legacy'); assert.deepEqual(resumed.units, old.units); assert.equal(resumed.ravRemaining, old.ravRemaining); checkpoint(resumed);
  assert.equal(api.WAR_RTS_PHYSICAL_MISSION_IDS_V240.length, 13);
  const fresh = create(); assert.equal(fresh.units.length, 16); assert.deepEqual(fresh.units.map(u => u.id), old.units.map(u => u.id)); assert.equal(fresh.missionV240.lots.length, 3); assert.equal(fresh.missionV240.report.campaignApplied, false);
});

test('the existing kit is physically fetched and carried, a pause and checkpoint preserve mid-installation, and hands/roles are enforced', () => {
  let s = quiet(create()), operator = role(s, 20).id;
  assert.equal(api.commandWarRts25dV240(s, { kind: 'mission-action', actionId: id('install'), unitIds: [role(s, 7).id] }).accepted, false);
  s = action(s, 'install', operator); s = advance(s, 15, v => v.missionV240.kit.status === 'carried');
  assert.equal(s.missionV240.kit.carrierId, operator); assert.ok(dist(s.missionV240.kit, unit(s, operator)) < 1e-5); checkpoint(s);
  s = issue(s, { kind: 'pause', paused: true }); assert.equal(step(s, 100), s); s = checkpoint(s);
  s = issue(s, { kind: 'pause', paused: false }); s = advance(s, 25, v => v.missionV240.winch.phase === 'ready');
  assert.equal(s.missionV240.kit.status, 'delivered'); assert.equal(s.missionV240.kit.destinationId, s.missionV240.winch.id); checkpoint(s);
});

test('three cargo lots are aligned, hauled, loaded, returned and unloaded once; the same eight people sail and evacuate', () => {
  let s = prepare(quiet(create())); const roster = s.units.map(u => u.id), rav = s.ravRemaining;
  for (let i = 0; i < 3; i++) s = load(s, i);
  assert.equal(s.missionV240.boarding.load, 6); assert.equal(s.missionV240.report.objectIds.length, 0);
  s = returnPeople(s); assert.equal(s.phase, 'victory'); assert.equal(s.missionV240.report.objectIds.length, 3); assert.equal(s.missionV240.extraction.extractedUnitIds.length, 8);
  assert.deepEqual(s.units.map(u => u.id), roster); assert.equal(s.ravRemaining, rav); assert.equal(s.missionV240.report.campaignApplied, false);
  assert.equal(new Set(s.missionV240.report.objectIds).size, 3); assert.equal(step(s, .1), s);
  assert.equal(s.missionV240.highRoute.active, false);
  assert.equal(api.warRtsMissionObjectivesV240(s).find(o => o.id === id('objective-guard')).completed, true);
});

test('guard departure suspends real traction and releases the whole pair; stop-loading preserves a partial lot outside the manifest', () => {
  let s = prepare(quiet(create())); const lotId = s.missionV240.lots[0].id;
  s = action(s, 'haul-' + lotId, role(s, 20).id, role(s, 19, 2).id); s = advance(s, 20, v => v.missionV240.lots[0].hauled > 1);
  const before = { ...s.missionV240.lots[0] }, guard = role(s, 7).id;
  s = issue(s, { kind: 'hold', unitIds: [guard] }); s = advance(s, 2);
  assert.equal(s.missionV240.highRoute.active, false); assert.equal(s.missionV240.lots[0].hauled, before.hauled); assert.equal(s.missionV240.boarding.load, 0);
  s = action(s, 'stop-loading'); assert.equal(s.missionV240.orders.some(o => o.operation === 'haul'), false); checkpoint(s);
  assert.equal(api.warRtsMissionObjectivesV240(s).find(o => o.id === id('objective-guard')).required, 0);
  s = returnPeople(s); assert.equal(s.phase, 'retreat'); assert.equal(s.missionV240.report.objectIds.length, 0); assert.equal(s.missionV240.lots[0].status, 'ground'); assert.equal(s.missionV240.lots[0].hauled, before.hauled);
});

test('passengers never walk or provide vision through the water; transfers, cargo and people reserve finite capacity', () => {
  let s = prepare(quiet(create())); s = load(s, 0);
  const ids = live(s).map(u => u.id); s = action(s, 'board', ...ids); s = advance(s, 35, v => v.missionV240.transits.length > 0);
  assert.ok(s.missionV240.transits.length); checkpoint(s);
  assert.equal(api.commandWarRts25dV240(s, { kind: 'mission-action', actionId: id('sail-home'), unitIds: [] }).accepted, false);
  s = advance(s, 30, v => v.missionV240.boarding.passengerIds.length === 8);
  const uid = s.missionV240.boarding.passengerIds[0], u = unit(s, uid);
  assert.equal(api.visionWarRts25dV234(s, u), 0); assert.equal(api.warRtsUnitStateV240(s, u), 'boarded');
  assert.equal(api.commandWarRts25dV240(s, { kind: 'move', unitIds: [uid], point: { x: 800, y: 1000 } }).accepted, false);
  assert.ok(s.missionV240.boarding.load <= s.missionV240.boarding.capacity); checkpoint(s);
});

test('the three source raiders arrive by their existing boat during rising water and use actual disembarkation, without hidden-map leakage', () => {
  let s = create(); const ids = [...s.missionV240.enemyBoat.passengerIds], roster = s.units.map(u => u.id);
  assert.equal(api.warRtsMissionContractV240(s).cargo.enemyBoat, null); assert.equal(api.warRtsMissionTargetsV240(s).some(t => t.id === s.missionV240.enemyBoat.id), false);
  s = advance(s, 85, v => v.missionV240.enemyBoat.landedUnitIds.length === ids.length);
  assert.equal(s.missionV240.enemyBoat.landedUnitIds.length, 3); assert.deepEqual(s.units.map(u => u.id), roster); assert.equal(s.missionV240.enemyLaunched, true);
  assert.equal(ids.every(uid => api.canStandWarRts25dV234(s.terrain, unit(s, uid), 8, true)), true); checkpoint(s);
});

test('snapshots reject duplicated cargo, inflated hauling, fake recovery, uncounted passengers and misplaced hulls', () => {
  const good = api.serializeWarRts25dV240(create());
  const edits = [
    v => v.missionV240.lots.push(v.missionV240.lots[0]),
    v => v.missionV240.lots[0].hauled = 10,
    v => v.missionV240.lots[0].recovered = true,
    v => v.missionV240.boarding.passengerIds.push('invented-person'),
    v => v.missionV240.boarding.x += 2,
    v => v.missionV240.enemyLaunched = true,
    v => v.missionV240.winch.progress = 5,
    v => v.missionV240.extraction.extractedUnitIds.push(v.missionV240.extraction.nominatedUnitIds[0]),
  ];
  for (const edit of edits) { const v = JSON.parse(good); edit(v); assert.equal(api.restoreWarRts25dV240(v, rules), null); }
});

test('paid reinforcements travel from the real depot and a boarding order cannot overbook the hull with waiting groups', () => {
  let s = quiet(create()); const initial = live(s).map(u => u.id);
  s = issue(s, { kind: 'recruit', unitId: 'W3-U19' }); s = issue(s, { kind: 'recruit', unitId: 'W3-U19' });
  s = advance(s, 25, v => live(v).length === 14); assert.equal(live(s).length, 14);
  const added = live(s).filter(u => !initial.includes(u.id)).map(u => u.id); assert.equal(added.length, 6);
  s = action(s, 'sail-home'); s = advance(s, 25, v => v.missionV240.boarding.phase === 'moored');
  s = action(s, 'board', ...added); s = advance(s, 25, v => v.missionV240.boarding.passengerIds.length === 6); checkpoint(s);
  s = action(s, 'sail-dock'); s = advance(s, 25, v => v.missionV240.boarding.phase === 'moored');
  const refused = api.commandWarRts25dV240(s, { kind: 'mission-action', actionId: id('board'), unitIds: initial });
  assert.equal(refused.accepted, false); assert.match(refused.message, /Capacité/); assert.equal(s.missionV240.boarding.load, 12); checkpoint(s);
});

test('rising water suspends a real partial haul, then the same lot resumes at ebb without duplication or reset', () => {
  let s = prepare(quiet(create()));
  s = advance(s, 70, v => v.time >= 75); // the next transition is high water at 76s
  s = action(s, 'haul-' + s.missionV240.lots[0].id, role(s, 20).id, role(s, 19, 2).id);
  s = advance(s, 4); const progress = s.missionV240.lots[0].hauled;
  assert.equal(s.missionV240.tide.phase, 'high'); s = advance(s, 4); assert.equal(s.missionV240.lots[0].hauled, progress); checkpoint(s);
  assert.equal(api.warRtsMissionObjectivesV240(s).find(o => o.id === id('objective-guard')).required, 2);
  s = advance(s, 50, v => v.missionV240.lots[0].status === 'delivered'); assert.equal(s.missionV240.lots[0].status, 'delivered'); assert.equal(s.missionV240.boarding.load, 2); checkpoint(s);
});

test('a native hostile hull hit records actual boarded people and loaded cargo as losses; no loaded inventory survives sinking', () => {
  let s = load(prepare(quiet(create())), 0); const ids = live(s).map(u => u.id);
  s = action(s, 'board', ...ids); s = advance(s, 40, v => v.missionV240.boarding.passengerIds.length === 8);
  // Boundary fixture: one source rifleman is restored beside the exposed pier,
  // and the already-loaded hull is one native hit from destruction.
  const attacker = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U13');
  Object.assign(attacker, { hp: attacker.maxHp, status: 'active', x: 1000, y: 1235, cooldown: 0, path: [], queue: [], order: { kind: 'hold' } });
  s.missionV240.boarding.integrity = 1; s.missionV240.nextBoatHitAt = 0;
  s = step(s);
  assert.equal(s.missionV240.boarding.phase, 'destroyed'); assert.equal(s.phase, 'defeat'); assert.equal(s.missionV240.boarding.lostPassengerIds.length, 8);
  assert.equal(s.missionV240.lots[0].status, 'lost'); assert.equal(s.missionV240.report.objectIds.length, 0); assert.equal(s.missionV240.extraction.lostUnitIds.length, 8); checkpoint(s);
});

test('a sunk empty transport allows explicit closure while preserving survivors left on the pier', () => {
  let s = quiet(create());
  const attacker = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U13');
  Object.assign(attacker, { hp: attacker.maxHp, status: 'active', x: 1000, y: 1235, cooldown: 0, path: [], queue: [], order: { kind: 'hold' } });
  for (const [i, u] of live(s).entries()) Object.assign(u, { x: 650 + i * 24, y: 850, order: { kind: 'hold' }, path: [], queue: [] });
  s.missionV240.boarding.integrity = 1; s = step(s);
  assert.equal(s.missionV240.boarding.phase, 'destroyed'); assert.equal(s.phase, 'active');
  s = action(s, 'close-loss'); assert.equal(s.phase, 'defeat'); assert.equal(s.missionV240.extraction.leftBehindUnitIds.length, 8); assert.equal(s.missionV240.extraction.lostUnitIds.length, 0); checkpoint(s);
});

test('coherent forged installation and cargo completion at t=0 is rejected by serial work and transport time bounds', () => {
  const s = create(), v = JSON.parse(api.serializeWarRts25dV240(s)), m = v.missionV240, base = s.missionV240;
  Object.assign(m.kit, { status: 'delivered', carrierId: null, destinationId: base.winch.id, x: base.winch.x, y: base.winch.y });
  m.winch = { phase: 'ready', progress: 5 };
  for (const lot of m.lots) Object.assign(lot, { aligned: true, alignment: 4, hauled: 10, status: 'delivered', destinationId: base.boarding.id, x: base.boarding.x, y: base.boarding.y });
  assert.equal(api.restoreWarRts25dV240(v, rules), null);
});

test('loss of one approaching boarder preserves surviving reservations and an already-running transfer through save/reload', () => {
  let s = quiet(create()), ids = live(s).map(u => u.id);
  s = action(s, 'board', ...ids); s = advance(s, 15, v => v.missionV240.transits.length > 0);
  assert.ok(s.missionV240.transits.length); const moving = s.missionV240.transits[0].unitId;
  const other = ids.map(uid => unit(s, uid)).find(u => u.id !== moving && api.warRtsUnitStateV240(s, u) === 'available');
  assert.ok(other); Object.assign(other, { hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] });
  s = step(s); assert.ok(s.missionV240.orders.some(o => o.operation === 'board' && o.unitIds.includes(moving))); checkpoint(s);
  s = advance(s, 25, v => v.missionV240.boarding.passengerIds.length === 7); assert.equal(s.missionV240.boarding.passengerIds.length, 7); checkpoint(s);
});
