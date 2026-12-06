import assert from 'node:assert/strict';
import test from 'node:test';
import { loadRtsV241, runRts15NativeV241 } from '../scripts/qa-clan-war-rts15-v241.mjs';

const api = await loadRtsV241(), rules = api.DEFAULT_WAR_RULES_V6;
const create = (n = 15) => api.createWarRts25dV241('W3-RTS' + String(n).padStart(2, '0'), rules);
const id = key => 'W241-W3-RTS15-' + key;
const alive = s => s.units.filter(u => u.side === 'ally' && u.status === 'active');
const role = (s, n, index = 0) => alive(s).filter(u => u.unitId === 'W3-U' + String(n).padStart(2, '0'))[index];
const unit = (s, uid) => s.units.find(u => u.id === uid);
const step = (s, dt = .1) => api.stepWarRts25dV241(s, dt);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function issue(s, command) { const result = api.commandWarRts25dV241(s, command); assert.equal(result.accepted, true, result.message); return result.state; }
function action(s, key, ...unitIds) { return issue(s, { kind: 'mission-action', actionId: id(key), unitIds }); }
function advance(s, seconds, until = () => false) { for (let n = 0; n < Math.ceil(seconds * 10) && s.phase === 'active' && !until(s); n++) s = step(s); return s; }
function checkpoint(s) {
  const saved = api.serializeWarRts25dV241(s), result = api.restoreWarRts25dV241(saved, rules);
  assert.ok(result, `Checkpoint rejected at ${s.time.toFixed(2)}: ${s.lastMessage}`);
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV241(result)), JSON.parse(saved));
  assert.equal(api.warRtsLogisticsBalanceV235(result).balanced, true); return result;
}
// Explicit test fixture: disable the existing enemies, retaining every source
// identity, body position and ammunition entry. Used for work/geometry tests;
// the separate native route below performs real combat without this fixture.
function quiet(s) { for (const u of s.units.filter(u => u.side === 'enemy')) Object.assign(u, { hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] }); return step(s); }
function climb(s, ids = alive(s).map(u => u.id)) {
  s = action(s, 'west-stairs-up', ...ids);
  s = advance(s, 60, v => ids.every(uid => api.warRtsUnitLevelV241(v, uid) === 1 && !v.missionV241.transits.some(t => t.unitId === uid)));
  assert.equal(ids.every(uid => api.warRtsUnitLevelV241(s, uid) === 1), true); return checkpoint(s);
}
function observe(s) { s = action(s, 'observe', role(s, 2).id); s = advance(s, 30, v => v.missionV241.observed); assert.equal(s.missionV241.observed, true); return checkpoint(s); }
function descend(s, ids = alive(s).map(u => u.id)) {
  s = action(s, 'west-stairs-down', ...ids); s = advance(s, 70, v => ids.every(uid => api.warRtsUnitLevelV241(v, uid) === 0 && !v.missionV241.transits.some(t => t.unitId === uid)));
  assert.equal(ids.every(uid => api.warRtsUnitLevelV241(s, uid) === 0), true); return checkpoint(s);
}

test('only RTS15 gains the new physical contract; all 24 scenarios and the exact older generic roster round-trip', () => {
  for (let n = 1; n <= 24; n++) { const s = create(n); assert.equal(!!s.missionV241, n === 15); checkpoint(s); }
  const old = api.createWarRts25dV240('W3-RTS15', rules), resumed = api.restoreWarRts25dV241(api.serializeWarRts25dV240(old), rules);
  assert.ok(resumed); assert.equal(resumed.missionV241, null); assert.equal(api.warRtsMissionContractV241(resumed).mode, 'legacy');
  assert.deepEqual(resumed.units, old.units); assert.equal(resumed.ravRemaining, old.ravRemaining);
  assert.equal(api.WAR_RTS_PHYSICAL_MISSION_IDS_V241.length, 14);
  const current = create(); assert.equal(alive(current).length, 4); assert.equal(current.units.filter(u => u.side === 'enemy').length, 5);
  assert.deepEqual(current.units.map(u => u.id), old.units.map(u => u.id)); assert.equal(current.missionV241.report.campaignApplied, false);
});

test('stairs move the same bodies continuously, enforce capacity, pause correctly and preserve an interrupted transition', () => {
  let s = quiet(create()); const ids = alive(s).map(u => u.id), start = { ...unit(s, ids[0]) };
  assert.equal(api.commandWarRts25dV241(s, { kind: 'move', unitIds: ids, point: { x: 900, y: 900, level: 1 } }).accepted, false);
  s = action(s, 'west-stairs-up', ...ids); s = advance(s, 30, v => v.missionV241.transits.length > 0);
  assert.equal(s.missionV241.transits.length, 1); const t = s.missionV241.transits[0], u = unit(s, t.unitId);
  assert.equal(api.warRtsUnitStateV241(s, u), 'transiting'); assert.ok(dist(u, start) > 30);
  assert.ok(api.warRtsPointElevationV241(s, u, { unitId: u.id }) > api.elevationWarRts25dV234(s.terrain, u));
  assert.equal(api.commandWarRts25dV241(s, { kind: 'hold', unitIds: [u.id] }).accepted, false);
  s = issue(s, { kind: 'pause', paused: true }); assert.equal(step(s), s); s = checkpoint(s);
  s = issue(s, { kind: 'pause', paused: false }); s = advance(s, 40, v => ids.every(uid => api.warRtsUnitLevelV241(v, uid) === 1) && !v.missionV241.transits.length);
  assert.equal(ids.every(uid => api.warRtsUnitLevelV241(s, uid) === 1), true); checkpoint(s);
  assert.equal(api.commandWarRts25dV241(s, { kind: 'move', unitIds: [ids[0]], point: { x: 1215, y: 1060, level: 1 } }).accepted, false, 'no walking in the void outside the upper bridge');
  const canonical = api.warRtsMissionTargetsV241(s).filter(t => t.kind === 'connection');
  assert.deepEqual(canonical.map(t => t.id), s.missionV241.connections.map(c => c.id));
  assert.equal(api.warRtsMissionActionsV241(s, ids).filter(a => a.targetId === canonical[0].id).length, 2);
});

test('cliff occlusion blocks a lower observer from seeing or shooting through the raised rock', () => {
  let s = create(); const u = role(s, 2), e = s.units.find(u => u.side === 'enemy');
  Object.assign(u, { x: 700, y: 930 }); Object.assign(e, { x: 795, y: 930 });
  assert.equal(api.sightWarRts25dV234(s, u, e), false);
  assert.equal(api.visibleWarRts25dEnemiesV234(s).some(v => v.id === e.id), false);
  const before = e.hp; s = advance(s, 2); assert.equal(unit(s, e.id).hp, before);
  s.missionV241.unitLevels[u.id] = 1; Object.assign(unit(s, u.id), { x: 850, y: 930 }); s = step(s);
  assert.equal(api.sightWarRts25dV234(s, unit(s, u.id), unit(s, e.id)), true);
});

test('observing and disabling require roles, actual arrival and elapsed work; interrupting preserves progress', () => {
  let s = climb(quiet(create())); const scout = role(s, 2).id, operator = role(s, 5).id;
  assert.equal(api.commandWarRts25dV241(s, { kind: 'mission-action', actionId: id('observe'), unitIds: [role(s, 13).id] }).accepted, false);
  assert.equal(api.commandWarRts25dV241(s, { kind: 'mission-action', actionId: id('disable'), unitIds: [operator] }).accepted, false);
  s = action(s, 'observe', scout); s = advance(s, 30, v => v.missionV241.observation.progress >= 1 && !v.missionV241.observed);
  const progress = s.missionV241.observation.progress; assert.ok(progress >= 1);
  s = issue(s, { kind: 'hold', unitIds: [scout] }); s = advance(s, 2); assert.equal(s.missionV241.observation.progress, progress); s = checkpoint(s);
  s = observe(s); s = action(s, 'disable', operator); const before = s.missionV241.tower.progress;
  s = step(s); assert.equal(s.missionV241.tower.progress, before, 'walking toward the distant console grants no work');
  s = advance(s, 40, v => v.missionV241.signal === 'off'); assert.equal(s.missionV241.tower.phase, 'ready'); assert.equal(s.missionV241.lens.integrity, 24); checkpoint(s);
});

test('native RTS15 route fights active source guards, preserves the real casualty, returns its survivors and lens, and replays its checkpoints', () => {
  const { receipt, state } = runRts15NativeV241(api);
  assert.equal(receipt.fixtureMutations.length, 0); assert.equal(receipt.result, 'victory'); assert.equal(receipt.returned.length, 3);
  assert.equal(receipt.lost.length, 1); assert.equal(receipt.lens.placement, 'recovered');
  assert.ok(receipt.combat.allyShots > 0 && receipt.combat.enemyShots > 0);
  assert.ok(receipt.combat.survivors.some(u => u.hp < u.maxHp)); assert.equal(receipt.logistics.balanced, true);
  assert.equal(receipt.checkpoints.length, 13); assert.equal(step(state), state); checkpoint(state);
});

test('long aim is interrupted by announced gusts; optic hits consume real RAV/cadence and leave a damaged tower', () => {
  let s = observe(climb(quiet(create()))); const shooter = role(s, 13).id;
  s = issue(s, { kind: 'move', unitIds: [shooter], point: { x: 1155, y: 920, level: 1 } });
  s = advance(s, 25, v => dist(unit(v, shooter), { x: 1155, y: 920 }) < 12);
  s = advance(s, 25, v => v.missionV241.weather.phase === 'active'); assert.equal(s.missionV241.weather.phase, 'active');
  assert.equal(api.commandWarRts25dV241(s, { kind: 'mission-action', actionId: id('shoot'), unitIds: [shooter] }).accepted, false);
  const rav = s.ravRemaining;
  for (let hit = 0; hit < 3; hit++) {
    s = advance(s, 25, v => v.missionV241.weather.phase !== 'active' && unit(v, shooter).cooldown === 0);
    s = action(s, 'shoot', shooter); assert.equal(s.missionV241.lens.integrity, Math.max(0, 24 - (hit + 1) * 8));
    assert.ok(s.effects.filter(e => e.targetId === id('tower') && ['shot', 'impact'].includes(e.kind)).every(e => e.level === 1));
    if (hit === 0) assert.equal(api.commandWarRts25dV241(s, { kind: 'mission-action', actionId: id('shoot'), unitIds: [shooter] }).accepted, false);
  }
  assert.ok(Math.abs(s.ravRemaining - (rav - .6)) < 1e-8); assert.equal(s.missionV241.signal, 'off'); assert.equal(s.missionV241.towerState, 'damaged');
  assert.equal(api.warRtsMissionTargetsV241(s).find(t => t.id === id('tower')).visualId, 'mission-beacon-tower-damaged'); checkpoint(s);
  s = descend(s); s = action(s, 'relight', role(s, 2).id); s = advance(s, 30, v => v.missionV241.returnBeacon.phase === 'ready');
  s = issue(s, { kind: 'mission-evacuate', unitIds: alive(s).map(u => u.id) }); s = advance(s, 40); assert.equal(s.phase, 'victory'); assert.equal(s.missionV241.report.objectIds.length, 0); checkpoint(s);
});

test('guard magazines and cache are finite, real shots deplete them and reloading needs presence and time', () => {
  let s = create(); const shooter = s.units.find(u => u.side === 'enemy' && u.unitId === 'W3-U13'), target = role(s, 2);
  for (const u of s.units.filter(u => u.side === 'enemy' && u.id !== shooter.id)) Object.assign(u, { hp: 0, status: 'down', path: [], order: { kind: 'hold' } });
  Object.assign(shooter, { x: 1620, y: 1110 }); Object.assign(target, { x: 1650, y: 1030 }); s.missionV241.unitLevels[target.id] = 1;
  s = issue(s, { kind: 'set-stance', unitIds: [target.id], stance: 'hold-fire' });
  // Explicit durability fixture: restore the target's existing HP each tick so
  // the source guard can exhaust a full stock. No ammo or cooldown is altered.
  let observedReload = false;
  for (let tick = 0; tick < 1400; tick++) { unit(s, target.id).hp = target.maxHp; s = step(s); if (Object.keys(s.missionV241.ammunition.reload).length) observedReload = true; }
  const ammo = s.missionV241.ammunition; assert.equal(observedReload, true); assert.equal(ammo.cache, 0); assert.equal(ammo.magazines[shooter.id], 0); assert.equal(ammo.spent, 15);
  assert.equal(ammo.cache + ammo.spent + Object.values(ammo.magazines).reduce((a, b) => a + b, 0), ammo.initial);
  const spent = ammo.spent; s = advance(s, 12); assert.equal(s.missionV241.ammunition.spent, spent); checkpoint(s);
});

test('an unseen flank does not trigger a knowing retreat; an exhausted stock triggers a physical lens withdrawal and enemy exit', () => {
  let hidden = create(); const scout = role(hidden, 2);
  for (const u of hidden.units.filter(u => u.side === 'enemy' && api.warRtsUnitLevelV241(hidden, u) === 0)) Object.assign(u, { hp: 0, status: 'down', path: [], order: { kind: 'hold' } });
  Object.assign(scout, { x: 1780, y: 1000 }); hidden = advance(hidden, 2); assert.equal(hidden.missionV241.retreat, 'holding');
  // Separate legal-position fixture: an actually seen flank threatens the
  // escape approach while every guard and every round is still present.
  let visible = create(); Object.assign(role(visible, 2), { x: 1880, y: 1340 }); visible = step(visible);
  assert.equal(visible.missionV241.retreat, 'packing'); assert.equal(visible.missionV241.lens.placement, 'mounted'); checkpoint(visible);
  let s = create(); const initial = s.units.map(u => u.id);
  // Explicit exhaustion fixture: conserve every round in the spent ledger.
  s.missionV241.ammunition.cache = 0; s.missionV241.ammunition.spent = s.missionV241.ammunition.initial;
  for (const uid of Object.keys(s.missionV241.ammunition.magazines)) s.missionV241.ammunition.magazines[uid] = 0;
  s = advance(s, 20, v => v.missionV241.lens.placement === 'carried');
  assert.equal(s.missionV241.lens.carrierId, s.missionV241.lensRunnerId); assert.equal(s.missionV241.signal, 'off'); checkpoint(s);
  const carriedAt = { ...s.missionV241.lens };
  s = advance(s, 30, v => v.missionV241.transits.some(t => t.unitId === v.missionV241.lensRunnerId));
  assert.ok(s.missionV241.transits.some(t => t.unitId === s.missionV241.lensRunnerId)); checkpoint(s);
  assert.ok(dist(s.missionV241.lens, carriedAt) > 40);
  s = advance(s, 45, v => v.missionV241.retreat === 'gone'); assert.equal(s.missionV241.retreat, 'gone'); assert.equal(s.missionV241.lens.placement, 'escaped');
  assert.equal(unit(s, s.missionV241.lensRunnerId).status, 'evacuated'); assert.deepEqual(s.units.map(u => u.id), initial); checkpoint(s);
});

test('a fallen lens carrier drops the same object and ceases the withdrawal state, including on an interrupted stair', () => {
  let s = create(); s.missionV241.ammunition.cache = 0; s.missionV241.ammunition.spent = s.missionV241.ammunition.initial;
  for (const uid of Object.keys(s.missionV241.ammunition.magazines)) s.missionV241.ammunition.magazines[uid] = 0;
  s = advance(s, 40, v => v.missionV241.transits.some(t => t.unitId === v.missionV241.lensRunnerId));
  const runner = unit(s, s.missionV241.lensRunnerId); assert.equal(s.missionV241.lens.carrierId, runner.id);
  const p = { x: runner.x, y: runner.y }; runner.hp = 0; runner.status = 'down'; s = step(s);
  assert.equal(s.missionV241.retreat, 'holding'); assert.equal(s.missionV241.lens.placement, 'ground'); assert.equal(s.missionV241.lens.carrierId, null); assert.ok(dist(s.missionV241.lens, p) < 1e-5);
  assert.equal(api.warRtsUnitStateV241(s, runner.id), 'down'); checkpoint(s);
  assert.equal(api.warRtsMissionTargetsV241(s).find(t => t.id === id('tower')).visualId, 'mission-beacon-tower-empty');
});

test('partial retreat records only people actually at the exit and never awards campaign or a lens left behind', () => {
  let s = create(); const one = role(s, 2).id;
  s = issue(s, { kind: 'mission-evacuate', unitIds: [one] }); s = advance(s, 2, v => unit(v, one).status === 'evacuated');
  assert.equal(s.phase, 'active'); assert.equal(s.missionV241.extraction.extractedUnitIds.length, 1);
  s = issue(s, { kind: 'retreat' }); assert.equal(s.phase, 'retreat'); assert.equal(s.missionV241.lens.placement, 'mounted');
  assert.equal(s.missionV241.report.objectIds.length, 0); assert.equal(s.missionV241.report.campaignApplied, false);
  assert.equal(s.missionV241.report.extractedUnitIds.length + s.missionV241.report.leftBehindUnitIds.length, 4); checkpoint(s);
});

test('new paid recruits keep ground deployment, PC/RAV accounting and then use the same physical stairs', () => {
  let s = quiet(create()); const initial = alive(s).length;
  s = issue(s, { kind: 'recruit', unitId: 'W3-U20' }); s = advance(s, 55, v => alive(v).length > initial);
  const artisans = alive(s).filter(u => u.unitId === 'W3-U20'); assert.equal(artisans.length, 2); assert.ok(artisans.every(u => api.warRtsUnitLevelV241(s, u) === 0));
  assert.equal(s.logisticsV235.recruitmentSpent, 13); checkpoint(s);
  s = climb(s, artisans.map(u => u.id)); assert.ok(artisans.every(u => api.warRtsUnitLevelV241(s, u.id) === 1)); checkpoint(s);
});

test('malformed saves cannot mint ammo, duplicate a lens, teleport an ascent or declare all work complete at time zero', () => {
  const original = JSON.parse(api.serializeWarRts25dV241(create()));
  const reject = mutate => { const raw = structuredClone(original); mutate(raw); assert.equal(api.restoreWarRts25dV241(raw, rules), null); };
  reject(v => v.missionV241.ammunition.cache++);
  reject(v => v.missionV241.ammunition.magazines[Object.keys(v.missionV241.ammunition.magazines)[0]] = 99);
  reject(v => v.missionV241.unitLevels[Object.keys(v.missionV241.unitLevels)[0]] = 2);
  reject(v => v.missionV241.lens.x += 50);
  reject(v => { const units = v.field.field.field.units; units[0].order = { kind: 'attack', targetId: units[4].id, point: { x: -50, y: 0 } }; });
  reject(v => { v.missionV241.lens.placement = 'carried'; v.missionV241.lens.status = 'carried'; v.missionV241.lens.carrierId = 'fabricated-person'; });
  reject(v => { v.missionV241.observed = true; v.missionV241.observedAt = 0; v.missionV241.devices[1].phase = 'ready'; v.missionV241.devices[1].progress = 3; v.missionV241.signal = 'off'; v.missionV241.disabledAt = 0; v.missionV241.devices[0].phase = 'ready'; v.missionV241.devices[0].progress = 5; v.missionV241.devices[2].phase = 'ready'; v.missionV241.devices[2].progress = 4; v.missionV241.relitAt = 0; });
  reject(v => { const uid = Object.keys(v.missionV241.unitLevels)[0]; v.missionV241.transits = [{ unitId: uid, connectionId: id('west-stairs'), kind: 'connection', from: { x: 700, y: 1040, level: 0 }, to: { x: 795, y: 1015, level: 1 }, required: 4, progress: 2 }]; });
});
