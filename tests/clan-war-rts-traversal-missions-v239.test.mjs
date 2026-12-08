import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsTraversalMissionsV239';export * from './app/game/systems/clanWarRtsExtendedMissionsV238';export * from './app/game/systems/clanWarRtsMissionContractsV237';export * from './app/game/systems/clanWarRtsTacticsV236';export * from './app/game/systems/clanWarRtsLogisticsV235';export * from './app/game/systems/clanWarRts25dV234';export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const create = n => api.createWarRts25dV239('W3-RTS' + String(n).padStart(2, '0'), rules);
const step = (s, dt = .1) => api.stepWarRts25dV239(s, dt);
const live = s => s.units.filter(u => u.side === 'ally' && u.status === 'active');
const role = (s, n, index = 0) => live(s).filter(u => u.unitId === 'W3-U' + String(n).padStart(2, '0'))[index];
const conn = (s, suffix) => s.missionV239.connections.find(c => c.id.endsWith('-' + suffix));
const unit = (s, uid) => s.units.find(u => u.id === uid);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const actionId = (s, name) => 'W239-' + s.mission.id + '-' + name;
function issue(s, command) { const result = api.commandWarRts25dV239(s, command); assert.equal(result.accepted, true, result.message); return result.state; }
function action(s, name, ...ids) { return issue(s, { kind: 'mission-action', actionId: actionId(s, name), unitIds: ids }); }
function advance(s, duration, until) { for (let n = 0; n < Math.ceil(duration / .1) && s.phase === 'active' && !until?.(s); n++) s = step(s); return s; }
// Navigation/transport fixtures disable combatants explicitly; no tested action,
// transfer, carrier movement, operation or extraction is replaced by a flag.
function quiet(s, except) { for (const u of s.units.filter(u => u.side === 'enemy' && u.id !== except)) Object.assign(u, { hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] }); return s; }
function place(s, uid, p, level = 0) { const u = unit(s, uid); Object.assign(u, p, { order: { kind: 'hold' }, path: [], queue: [] }); s.missionV239.unitLevels[uid] = level; for (const o of s.missionV239.objects.filter(o => o.carrierId === uid)) Object.assign(o, p, { level }); return u; }
function checkpoint(s) { const raw = api.serializeWarRts25dV239(s), restored = api.restoreWarRts25dV239(raw, rules); assert.ok(restored, `Checkpoint rejected ${s.mission.id} t=${s.time} phase=${s.phase}`); assert.deepEqual(JSON.parse(api.serializeWarRts25dV239(restored)), JSON.parse(raw)); assert.equal(api.warRtsLogisticsBalanceV235(restored).balanced, true); return restored; }
function cross(s, suffix, uid, reverse = false) { return action(s, (reverse ? 'return-' : 'cross-') + conn(s, suffix).id, uid); }
function sail(s, destination) { s = action(s, 'sail-' + destination); return advance(s, 45, v => v.missionV239.boarding.phase === 'moored'); }
function disembark(s) { s = action(s, 'disembark'); return advance(s, 8, v => !v.missionV239.transits.length && !v.missionV239.orders.some(o => o.operation === 'disembark')); }

test('24 identities retain their source; only fresh 09/13 gain physical traversal and old V234–238 sessions remain legacy without new actors or resources', () => {
  for (let n = 1; n <= 24; n++) { const s = create(n); assert.equal(!!s.missionV239, [9, 13].includes(n)); assert.equal(api.isWarRtsPhysicalMissionV239(s.mission.id), n <= 9 || [12, 13, 16].includes(n)); checkpoint(s); }
  for (const n of [9, 13]) for (const version of [234, 235, 236, 237, 238]) {
    const old = api['createWarRts25dV' + version]('W3-RTS' + n.toString().padStart(2, '0'), rules), raw = api['serializeWarRts25dV' + version](old), s = api.restoreWarRts25dV239(raw, rules);
    assert.ok(s); assert.equal(s.missionV239, null); assert.equal(api.warRtsMissionContractV239(s).mode, 'legacy'); assert.deepEqual(s.units, old.units); assert.deepEqual(s.terrain, old.terrain); assert.equal(s.ravRemaining, old.ravRemaining); assert.equal(s.phase, old.phase); checkpoint(s);
  }
  const canopy = create(9), source = api.createWarRts25dV238('W3-RTS09', rules);
  assert.deepEqual(canopy.units.map(u => u.id), source.units.map(u => u.id)); assert.equal(canopy.missionV239.separated.unitIds.length, 3);
  assert.ok(unit(canopy, canopy.missionV239.separated.woundedUnitId).hp < unit(canopy, canopy.missionV239.separated.woundedUnitId).maxHp);
  assert.equal(canopy.missionV239.report.campaignApplied, false);
});

test('RTS09: continuous ascent is capacity-limited, paused mid-height and restored; a normal order cannot jump planes or mix levels', () => {
  let s = step(quiet(create(9))), climber = role(s, 12).id, second = role(s, 12, 1).id;
  s = action(s, 'cross-' + conn(s, 'stairs-west').id, climber, second);
  s = advance(s, 12, v => v.missionV239.transits.length > 0);
  assert.equal(s.missionV239.transits.length, 1); const movingId = s.missionV239.transits[0].unitId, before = unit(s, movingId), z = api.warRtsPointElevationV239(s, before, { unitId: movingId });
  assert.ok(z > api.elevationWarRts25dV234(s.terrain, before));
  assert.equal(api.visionWarRts25dV234(s, before), 0);
  s = checkpoint(issue(s, { kind: 'pause', paused: true })); assert.equal(step(s, 100), s);
  s = issue(s, { kind: 'pause', paused: false }); s = advance(s, 15, v => [climber, second].every(uid => api.warRtsUnitLevelV239(v, uid) === 1));
  assert.equal(api.warRtsUnitLevelV239(s, climber), 1); assert.equal(api.warRtsUnitLevelV239(s, second), 1); assert.equal(s.missionV239.transits.length, 0); checkpoint(s);
  assert.equal(api.commandWarRts25dV239(s, { kind: 'move', unitIds: [climber], point: { x: 1500, y: 560, level: 2 } }).accepted, false);
  assert.equal(api.commandWarRts25dV239(s, { kind: 'move', unitIds: [climber, role(s, 5).id], point: { x: 595, y: 1300 } }).accepted, false);
  const far = { x: 595, y: 1280, level: 1 }; s = issue(s, { kind: 'move', unitIds: [climber], point: far }); s = advance(s, 10); assert.ok(dist(unit(s, climber), far) < 2); checkpoint(s);
});

test('RTS09: anchor work opens the third plane for climbers, while source gabarits and real 3D sight/range remain enforced', () => {
  let s = step(quiet(create(9))), climber = role(s, 12).id;
  s = cross(s, 'stairs-west', climber); s = advance(s, 15, v => api.warRtsUnitLevelV239(v, climber) === 1);
  s = action(s, 'secure-' + conn(s, 'anchor-west').id, climber); s = advance(s, 30, v => conn(v, 'anchor-west').phase === 'secured');
  assert.equal(conn(s, 'anchor-west').phase, 'secured'); s = cross(s, 'anchor-west', climber); s = advance(s, 8, v => api.warRtsUnitLevelV239(v, climber) === 2); assert.equal(api.warRtsUnitLevelV239(s, climber), 2); checkpoint(s);
  const watcher = role(s, 5).id; place(s, watcher, { x: 620, y: 700 }, 1); s = step(s);
  assert.equal(api.commandWarRts25dV239(s, { kind: 'mission-action', actionId: actionId(s, 'cross-' + conn(s, 'anchor-west').id), unitIds: [watcher] }).accepted, false);
  const foe = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U12'); Object.assign(foe, { hp: foe.maxHp, status: 'active' });
  place(s, foe.id, { x: 1480, y: 560 }, 2); place(s, climber, { x: 1480, y: 560 }, 0); s = step(s);
  assert.equal(api.sightWarRts25dV234(s, unit(s, climber), unit(s, foe.id)), false, 'foliage volume blocks sight without blocking either walking plane');
  assert.equal(api.visibleWarRts25dEnemiesV234(s).some(u => u.id === foe.id), false);
  assert.equal(Object.hasOwn(api.warRtsMissionContractV239(s).unitLevels, foe.id), false);
  place(s, foe.id, { x: 595, y: 560 }, 2); place(s, climber, { x: 595, y: 560 }, 0); const hp = unit(s, climber).hp;
  assert.ok(api.distanceWarRts25dV234(s, unit(s, climber), unit(s, foe.id)) > 200);
  s = advance(s, 1); assert.equal(unit(s, climber).hp, hp, 'melee cannot hit a person 225 height units below');
  assert.ok(api.distanceWarRts25dV234(s, unit(s, climber), unit(s, foe.id)) > unit(s, foe.id).range); checkpoint(s);
  // The shared V236 structure attack must use the same vertical range as the
  // person attack. Recruiting, supplying and constructing this work are real.
  let w = step(quiet(create(9))); w = issue(w, { kind: 'recruit', unitId: 'W3-U02' }); w = advance(w, 15, v => !!role(v, 2)); const builder = role(w, 2).id;
  w = issue(w, { kind: 'move', unitIds: [builder], point: { x: 950, y: 760 } }); w = advance(w, 35, v => dist(unit(v, builder), { x: 950, y: 760 }) < 2);
  w = issue(w, { kind: 'build-structure', structureId: 'W3-S01', unitIds: [builder], point: { x: 950, y: 560 }, facing: 0 }); w = advance(w, 100, v => v.tacticsV236.structures[0].phase === 'ready');
  assert.equal(w.tacticsV236.structures[0].phase, 'ready'); const structureHp = w.tacticsV236.structures[0].hp, upperEnemy = w.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U12');
  Object.assign(upperEnemy, { hp: upperEnemy.maxHp, status: 'active', cooldown: 0 }); place(w, upperEnemy.id, { x: 950, y: 560 }, 2); w = step(w, .034);
  assert.equal(w.tacticsV236.structures[0].hp, structureHp, 'a structure 225 units below cannot be hit with range104'); checkpoint(w);
});

test('RTS09: existing separated people recover physically with their wound/equipment and all return to the named clearing', () => {
  let s = step(quiet(create(9))), climber = role(s, 12).id, scout = role(s, 5).id;
  assert.equal(api.commandWarRts25dV239(s, { kind: 'move', unitIds: [role(s, 17).id], point: s.missionV239.extraction }).accepted, false);
  s = cross(s, 'stairs-west', climber); s = advance(s, 15, v => api.warRtsUnitLevelV239(v, climber) === 1);
  s = action(s, 'secure-' + conn(s, 'anchor-west').id, climber); s = advance(s, 30, v => conn(v, 'anchor-west').phase === 'secured');
  s = cross(s, 'stairs-west', climber, true); s = advance(s, 30, v => api.warRtsUnitLevelV239(v, climber) === 0);
  s = issue(s, { kind: 'move', unitIds: [scout], point: { x: 1660, y: 1370 } }); s = advance(s, 40, v => dist(unit(v, scout), { x: 1660, y: 1370 }) < 2);
  const woundedId = s.missionV239.separated.woundedUnitId, hp = unit(s, woundedId).hp, roster = s.units.map(u => u.id), rav = s.ravRemaining;
  s = action(s, 'recover-team', scout); s = advance(s, 10, v => v.missionV239.separated.recoveredUnitIds.length === 3); assert.equal(s.missionV239.separated.recoveredUnitIds.length, 3); assert.equal(unit(s, woundedId).hp, hp); checkpoint(s);
  s = issue(s, { kind: 'mission-evacuate', unitIds: live(s).map(u => u.id) }); s = advance(s, 100);
  assert.equal(s.phase, 'victory'); assert.equal(s.missionV239.objects[0].status, 'extracted'); assert.equal(s.missionV239.extraction.extractedUnitIds.length, 6); assert.deepEqual(s.units.map(u => u.id), roster); assert.equal(s.ravRemaining, rav); assert.equal(s.missionV239.report.campaignApplied, false); checkpoint(s);
});

test('RTS09: rivals cut real anchors, and the announced prey crosses only the ground with bounded individual hits', () => {
  let s = create(9); const rival = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U12').id; quiet(s, rival); place(s, rival, conn(s, 'anchor-east').to, 2);
  s = advance(s, 9); assert.equal(conn(s, 'anchor-east').phase, 'cut'); checkpoint(s);
  const climber = role(s, 12).id; place(s, climber, conn(s, 'anchor-east').from, 1); s = step(s);
  assert.equal(api.commandWarRts25dV239(s, { kind: 'mission-action', actionId: actionId(s, 'secure-' + conn(s, 'anchor-east').id), unitIds: [climber] }).accepted, false);
  quiet(s); const scout = role(s, 5).id; place(s, scout, { x: 595, y: 1520 }, 0); place(s, climber, { x: 595, y: 1520 }, 1);
  // Isolate the crossing after its separately source-triggered warning state.
  Object.assign(s.missionV239.prey, { phase: 'crossing', x: 570, y: 1520, remaining: 20, hitUnitIds: [] });
  const lowHp = unit(s, scout).hp, highHp = unit(s, climber).hp; s = advance(s, .8);
  assert.equal(unit(s, scout).hp, lowHp - api.WAR_RTS_TRAVERSAL_BALANCE_V239.preyDamage); assert.equal(unit(s, climber).hp, highHp); assert.equal(s.missionV239.prey.hitUnitIds.filter(uid => uid === scout).length, 1); checkpoint(s);
});

test('RTS13: five original passengers, finite source group, moving hull and actual gangway transfer survive pause/reload', () => {
  let s = step(quiet(create(13))); const initial = s.missionV239.boarding.passengerIds.slice(), sourceIds = s.units.map(u => u.id);
  assert.equal(initial.length, 5); assert.equal(s.missionV239.boarding.capacity, 6); assert.equal(s.missionV239.boarding.plannedUnitIds.length, 3);
  for (const uid of initial) { assert.equal(api.warRtsUnitAvailableV239(s, uid), false); assert.equal(api.visionWarRts25dV234(s, unit(s, uid)), 0); }
  assert.equal(api.commandWarRts25dV239(s, { kind: 'mission-action', actionId: actionId(s, 'board'), unitIds: [role(s, 26).id] }).accepted, false);
  s = action(s, 'sail-beach'); s = advance(s, 1); assert.equal(s.missionV239.boarding.phase, 'sailing'); s = checkpoint(issue(s, { kind: 'pause', paused: true })); assert.equal(step(s, 20), s);
  s = issue(s, { kind: 'pause', paused: false }); s = advance(s, 15, v => v.missionV239.boarding.phase === 'moored');
  s = action(s, 'disembark'); s = advance(s, .4); assert.ok(s.missionV239.transits.length > 0); checkpoint(s);
  assert.equal(api.commandWarRts25dV239(s, { kind: 'mission-action', actionId: actionId(s, 'sail-home'), unitIds: [] }).accepted, false);
  s = advance(s, 5, v => v.missionV239.boarding.passengerIds.length === 0); assert.equal(s.missionV239.boarding.passengerIds.length, 0); assert.ok(initial.every(uid => api.warRtsUnitAvailableV239(s, uid))); assert.deepEqual(s.units.map(u => u.id), sourceIds); checkpoint(s);
});

test('RTS13: two real shuttle trips land the planned heavy group under a held lever and return all original people plus the cargo', () => {
  let s = step(quiet(create(13))); const sourceIds = s.units.map(u => u.id), initialRav = s.ravRemaining;
  s = disembark(sail(s, 'beach')); const guard = role(s, 7).id, heavies = live(s).filter(u => u.unitId === 'W3-U26').map(u => u.id), lights = live(s).filter(u => u.unitId !== 'W3-U26').map(u => u.id);
  s = action(s, 'hold-lever', guard); s = sail(s, 'home'); s = action(s, 'board', ...heavies); s = advance(s, 12, v => v.missionV239.boarding.passengerIds.length === 3);
  assert.equal(s.missionV239.boarding.load, 6); checkpoint(s);
  s = sail(s, 'dock'); s = advance(s, 20, v => api.warRtsMissionSignalActiveV239(v, v.missionV239.devices[0].id)); assert.equal(api.warRtsMissionSignalActiveV239(s, s.missionV239.devices[0].id), true);
  s = disembark(s); assert.equal(s.missionV239.boarding.landedUnitIds.length, 3); assert.ok(s.missionV239.milestones.includes('landing-window')); checkpoint(s);
  const cargo = s.missionV239.objects[0]; s = issue(s, { kind: 'move', unitIds: [heavies[0]], point: { x: cargo.x - 100, y: cargo.y + 70 } }); s = advance(s, 30);
  s = action(s, 'pickup-' + cargo.id, heavies[0]); s = advance(s, 8, v => v.missionV239.objects[0].carrierId === heavies[0]); assert.equal(s.missionV239.objects[0].carrierId, heavies[0]);
  s = action(s, 'board', ...heavies); s = advance(s, 40, v => v.missionV239.boarding.passengerIds.length === 3); assert.equal(s.missionV239.boarding.passengerIds.length, 3);
  s = disembark(sail(s, 'home')); s = issue(s, { kind: 'mission-evacuate', unitIds: heavies }); s = advance(s, 8); assert.equal(s.missionV239.objects[0].status, 'extracted'); assert.equal(s.phase, 'active'); checkpoint(s);
  s = sail(s, 'beach'); s = action(s, 'board', ...lights); s = advance(s, 45, v => v.missionV239.boarding.passengerIds.length === 5); assert.equal(s.missionV239.boarding.passengerIds.length, 5); assert.equal(api.warRtsMissionSignalActiveV239(s, s.missionV239.devices[0].id), false);
  s = disembark(sail(s, 'home')); s = issue(s, { kind: 'mission-evacuate', unitIds: lights }); s = advance(s, 10);
  assert.equal(s.phase, 'victory'); assert.equal(s.missionV239.extraction.extractedUnitIds.length, 8); assert.deepEqual(s.units.map(u => u.id), sourceIds); assert.equal(s.ravRemaining, initialRav); assert.equal(s.missionV239.report.campaignApplied, false); checkpoint(s);
});

test('early physical returns stay retreats, contested exits cannot teleport people, and malformed/future/over-capacity saves are rejected transactionally', () => {
  let blocked = create(9); const defender = role(blocked, 12).id, enemy = blocked.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U13').id;
  quiet(blocked, enemy); place(blocked, defender, blocked.missionV239.extraction); place(blocked, enemy, { x: blocked.missionV239.extraction.x + 40, y: blocked.missionV239.extraction.y }); blocked = step(blocked);
  assert.equal(api.warRtsMissionCanRetreatV239(blocked), false); assert.equal(api.commandWarRts25dV239(blocked, { kind: 'retreat' }).accepted, false); assert.equal(unit(blocked, defender).status, 'active');
  let s = step(quiet(create(9))); const first = role(s, 12).id; place(s, first, s.missionV239.extraction); s = step(s);
  s = issue(s, { kind: 'mission-evacuate', unitIds: [first] }); s = advance(s, .2); assert.equal(unit(s, first).status, 'evacuated'); assert.equal(s.phase, 'active');
  s = issue(s, { kind: 'retreat' }); assert.equal(s.phase, 'retreat'); assert.equal(s.missionV239.extraction.leftBehindUnitIds.length, 5); checkpoint(s);
  const boat = create(13), good = JSON.parse(api.serializeWarRts25dV239(boat));
  for (const mutate of [v => v.version = 240, v => v.missionV239.sourceId = 'W3-RTS09', v => v.missionV239.unitLevels[boat.units[0].id] = 2, v => v.missionV239.boarding.passengerIds.push(role(boat, 26).id), v => v.missionV239.boarding.integrity = 9999, v => v.missionV239.boarding.x += 400, v => v.field.field.field.phase = 'victory']) { const bad = structuredClone(good); mutate(bad); assert.equal(api.restoreWarRts25dV239(bad, rules), null); }
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV239(boat)), good); checkpoint(boat);
});

test('RTS13: U25 alone can use the low-water cavity; warning and high water drive a continuous escape while the land staircase remains usable', () => {
  let s = disembark(sail(step(quiet(create(13))), 'beach')); const swimmer = role(s, 25).id, lancer = role(s, 7).id, cave = s.missionV239.tide.cave, destination = { x: cave.x + 130, y: cave.y + 120 };
  assert.equal(api.commandWarRts25dV239(s, { kind: 'move', unitIds: [lancer], point: destination }).accepted, false);
  s = issue(s, { kind: 'move', unitIds: [swimmer], point: destination }); s = advance(s, 20, v => dist(unit(v, swimmer), destination) < 2); assert.ok(dist(unit(s, swimmer), destination) < 2);
  s.time = api.WAR_RTS_TRAVERSAL_BALANCE_V239.tideLowSeconds + api.WAR_RTS_TRAVERSAL_BALANCE_V239.tideWarningSeconds + .01;
  s = step(s); assert.equal(s.missionV239.tide.phase, 'high'); const p = { x: unit(s, swimmer).x, y: unit(s, swimmer).y }; assert.ok(dist(p, destination) < 10, 'rising water never teleports the swimmer'); checkpoint(s);
  assert.equal(api.commandWarRts25dV239(s, { kind: 'move', unitIds: [lancer], point: destination }).accepted, false);
  s = advance(s, 12, v => api.canStandWarRts25dV234(v.terrain, unit(v, swimmer), 8)); assert.equal(api.canStandWarRts25dV234(s.terrain, unit(s, swimmer), 8), true); checkpoint(s);
  s = issue(s, { kind: 'move', unitIds: [lancer], point: { x: 1720, y: 790 } }); s = advance(s, 35, v => dist(unit(v, lancer), { x: 1720, y: 790 }) < 2); assert.ok(dist(unit(s, lancer), { x: 1720, y: 790 }) < 2);
});

test('RTS13: removing the lever guard during a heavy transfer reverses the gangway movement and preserves every passenger and place', () => {
  let s = disembark(sail(step(quiet(create(13))), 'beach')); const guard = role(s, 7).id, heavies = live(s).filter(u => u.unitId === 'W3-U26').map(u => u.id);
  s = action(s, 'hold-lever', guard); s = sail(s, 'home'); s = action(s, 'board', ...heavies); s = advance(s, 12, v => v.missionV239.boarding.passengerIds.length === 3); s = sail(s, 'dock'); s = advance(s, 25, v => api.warRtsMissionSignalActiveV239(v, v.missionV239.devices[0].id));
  s = action(s, 'disembark'); s = advance(s, .5); assert.equal(s.missionV239.transits.length, 3); s = issue(s, { kind: 'hold', unitIds: [guard] }); s = step(s); assert.ok(s.missionV239.transits.every(t => t.returning)); checkpoint(s);
  s = advance(s, 3, v => !v.missionV239.transits.length); assert.equal(s.missionV239.boarding.passengerIds.length, 3); assert.equal(s.missionV239.boarding.load, 6); assert.equal(s.missionV239.boarding.landedUnitIds.length, 0); checkpoint(s);
  s = action(s, 'hold-lever', guard); s = advance(s, 5); s = disembark(s); assert.equal(s.missionV239.boarding.landedUnitIds.length, 3); checkpoint(s);
  // The same security condition applies when loading the heavy group back.
  s = action(s, 'board', ...heavies); s = issue(s, { kind: 'hold', unitIds: [guard] }); s = advance(s, 3);
  assert.equal(s.missionV239.boarding.passengerIds.length, 0); assert.equal(s.missionV239.transits.length, 0); assert.ok(s.missionV239.orders.some(o => o.operation === 'board')); checkpoint(s);
  s = action(s, 'hold-lever', guard); s = advance(s, 8, v => v.missionV239.transits.some(t => t.kind === 'board')); assert.ok(s.missionV239.transits.some(t => t.kind === 'board'));
  s = advance(s, .3); s = issue(s, { kind: 'hold', unitIds: [guard] }); s = step(s); assert.ok(s.missionV239.transits.every(t => t.returning)); checkpoint(s);
  s = advance(s, 4, v => !v.missionV239.transits.length); assert.equal(s.missionV239.boarding.passengerIds.length, 0); assert.ok(heavies.every(uid => api.warRtsUnitAvailableV239(s, uid))); checkpoint(s);
});

test('RTS13: real enemy fire damages the exposed hull, counts the original passengers as losses, and supplies no replacement transport or people', () => {
  let s = create(13); const shooter = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U09').id; quiet(s, shooter); s = sail(s, 'beach'); const roster = s.units.map(u => u.id), passengerIds = s.missionV239.boarding.passengerIds.slice();
  place(s, shooter, { x: s.missionV239.boarding.x + 30, y: 970 }); s = step(s);
  assert.ok(s.missionV239.boarding.integrity < s.missionV239.boarding.maxIntegrity); assert.ok(s.effects.some(e => e.kind === 'shot' && e.sourceId === shooter && e.targetId === s.missionV239.boarding.id)); checkpoint(s);
  s = advance(s, 20, v => v.missionV239.boarding.phase === 'destroyed'); assert.equal(s.missionV239.boarding.phase, 'destroyed'); assert.ok(passengerIds.every(uid => unit(s, uid).status === 'down')); assert.equal(s.missionV239.extraction.lostUnitIds.length, 5); assert.deepEqual(s.units.map(u => u.id), roster); assert.equal(s.missionV239.boarding.passengerIds.length, 0); assert.equal(s.missionV239.report.campaignApplied, false); checkpoint(s);
  assert.equal(api.commandWarRts25dV239(s, { kind: 'mission-action', actionId: actionId(s, 'sail-home'), unitIds: [] }).accepted, false);
});

test('RTS09: real firing triggers the timed prey warning; an observed contact on another level sends a rival through a physical connection', () => {
  let s = create(9); const foe = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U13').id, scout = role(s, 5).id; quiet(s, foe); place(s, foe, { x: 500, y: 1750 }, 0); place(s, scout, { x: 500, y: 1870 }, 0); s.missionV239.noise = 9.9;
  s = step(s); assert.equal(s.missionV239.prey.phase, 'warning'); assert.ok(s.missionV239.prey.remaining > 4); assert.equal(s.missionV239.prey.x, 80);
  quiet(s); s = advance(s, 6); assert.equal(s.missionV239.prey.phase, 'crossing'); assert.ok(s.missionV239.prey.x > 80); checkpoint(s);
  s = create(9); const rival = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U12').id, climber = role(s, 12).id; quiet(s, rival);
  place(s, rival, conn(s, 'anchor-west').to, 2); place(s, climber, { x: 595, y: 760 }, 1); s = advance(s, 2, v => v.missionV239.transits.some(t => t.unitId === rival));
  assert.ok(s.missionV239.transits.some(t => t.unitId === rival)); checkpoint(s);
  place(s, climber, { x: 1895, y: 1450 }, 1);
  assert.equal(api.warRtsMissionContractV239(s).transits.some(t => t.unitId === rival), false); assert.equal(Object.hasOwn(api.warRtsMissionContractV239(s).unitLevels, rival), false); checkpoint(s);
  s = advance(s, 5, v => api.warRtsUnitLevelV239(v, rival) === 1); assert.equal(api.warRtsUnitLevelV239(s, rival), 1); checkpoint(s);
});

test('RTS13: a hull destroyed during cargo disembarkation records the actual lost occupant and restores the submerged cargo beyond the hull radius', () => {
  let s = disembark(sail(step(quiet(create(13))), 'beach')); const guard = role(s, 7).id, heavies = live(s).filter(u => u.unitId === 'W3-U26').map(u => u.id), carrier = heavies[0];
  s = action(s, 'hold-lever', guard); s = sail(s, 'home'); s = action(s, 'board', ...heavies); s = advance(s, 12, v => v.missionV239.boarding.passengerIds.length === 3); s = sail(s, 'dock'); s = advance(s, 20, v => api.warRtsMissionSignalActiveV239(v, v.missionV239.devices[0].id)); s = disembark(s);
  const cargo = s.missionV239.objects[0]; s = issue(s, { kind: 'move', unitIds: [carrier], point: { x: cargo.x - 100, y: cargo.y + 70 } }); s = advance(s, 30); s = action(s, 'pickup-' + cargo.id, carrier); s = advance(s, 8, v => v.missionV239.objects[0].carrierId === carrier);
  s = action(s, 'board', ...heavies); s = advance(s, 40, v => v.missionV239.boarding.passengerIds.length === 3); s = sail(s, 'home'); s = action(s, 'disembark');
  for (let i = 0; i < 140; i++) { s = step(s, .01); if (dist(unit(s, carrier), s.missionV239.boarding) > 76 && !api.canStandWarRts25dV234(s.terrain, unit(s, carrier), 0)) break; }
  assert.ok(dist(unit(s, carrier), s.missionV239.boarding) > 70); assert.equal(api.canStandWarRts25dV234(s.terrain, unit(s, carrier), 0), false); assert.ok(s.missionV239.transits.some(t => t.unitId === carrier));
  // Border fixture: the existing defender and hull integrity are arranged so
  // a real source-profile shot destroys the ship during the moving gangway.
  const shooter = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U09'); Object.assign(shooter, { hp: shooter.maxHp, status: 'active', cooldown: 0 }); place(s, shooter.id, { x: 330, y: 1400 }); s.missionV239.boarding.integrity = 1; s = checkpoint(s);
  s = step(s, .034); assert.equal(s.missionV239.boarding.phase, 'destroyed'); assert.equal(unit(s, carrier).status, 'down'); assert.ok(s.missionV239.boarding.lostPassengerIds.includes(carrier)); assert.equal(s.missionV239.objects[0].status, 'lost'); assert.ok(dist(s.missionV239.objects[0], s.missionV239.boarding) > 70); s = checkpoint(s);
  const corrupted = JSON.parse(api.serializeWarRts25dV239(s)); corrupted.missionV239.boarding.lostPassengerIds = []; assert.equal(api.restoreWarRts25dV239(corrupted, rules), null); checkpoint(s);
});
