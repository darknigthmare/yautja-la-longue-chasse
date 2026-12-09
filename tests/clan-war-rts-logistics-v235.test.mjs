import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundled = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsLogisticsV235'; export * from './app/game/systems/clanWarRts25dV234'; export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const create = (id = 'W3-RTS01') => api.createWarRts25dV235(id, rules);
const command = (s, c) => api.commandWarRts25dV235(s, c);
const step = (s, dt = .1) => api.stepWarRts25dV235(s, dt);
const live = s => s.units.filter(u => u.side === 'ally' && u.status === 'active' && u.hp > 0);
const base = s => s.logisticsV235.posts[0];
const cache = s => s.logisticsV235.posts[1];
const ledger = s => api.warRtsLogisticsBalanceV235(s);
function issue(s, c) { const result = command(s, c); assert.equal(result.accepted, true, result.message); return result.state; }
function checkpoint(s) {
  const raw = api.serializeWarRts25dV235(s), loaded = api.restoreWarRts25dV235(raw, rules);
  assert.ok(loaded, 'a state emitted by gameplay must reload');
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV235(loaded)), JSON.parse(raw)); return loaded;
}
function advance(s, seconds, until) {
  for (let n = 0; n < Math.ceil(seconds / .1) && s.phase === 'active' && !until?.(s); n++) s = step(s);
  return s;
}
function quiet(s) {
  s.units = s.units.map(u => u.side === 'enemy' ? { ...u, hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] } : u);
  return s;
}
// Small open arena isolates logistics timing/occupancy from combat and terrain
// balance. Source maps and snapshot compatibility are tested separately below.
function arena() {
  const s = quiet(create());
  s.terrain = { ...s.terrain, width: 900, height: 700, obstacles: [], covers: [], hazards: [], start: { x: 120, y: 150 }, extraction: { x: 120, y: 150 } };
  let n = 0;
  s.units = s.units.map(u => u.side === 'ally' ? { ...u, x: 120 + n++ % 4 * 22, y: 180 + Math.floor((n - 1) / 4) * 22, vision: 0, range: 0, order: { kind: 'hold' }, path: [], queue: [] } : u);
  s.logisticsV235.posts = s.logisticsV235.posts.map((p, i) => ({ ...p, x: [120, 450, 700][i], y: [150, 150, 450][i] }));
  s.escort = null;
  return s;
}
function intruder(s, post) {
  const u = s.units.find(u => u.side === 'enemy');
  Object.assign(u, { hp: u.maxHp, status: 'active', x: post.x + 25, y: post.y + 35, vision: 0, range: 0, cooldown: 0, order: { kind: 'hold' }, path: [], queue: [] });
  return u;
}

test('24 source mandates partition their existing RAV into finite reachable posts and retain literal W3 offers', () => {
  for (let n = 1; n <= 24; n++) {
    const s = create('W3-RTS' + String(n).padStart(2, '0')), source = s.mission.initialRav;
    assert.equal(s.sourceSha, rules.metadata.sha256); assert.equal(s.version, 234); assert.equal(s.logisticsV235.version, 235);
    assert.equal(s.logisticsV235.posts.length, 3); assert.equal(ledger(s).total, source); assert.equal(ledger(s).balanced, true);
    assert.equal(s.ravRemaining, source - 2 * Math.floor(source / 6));
    for (const p of s.logisticsV235.posts) {
      assert.ok(p.reserve <= 20); assert.ok(api.canStandWarRts25dV234(s.terrain, p, 8, s.power));
      assert.ok(api.findPathWarRts25dV234(s.terrain, live(s)[0], p, 8, s.power), `${s.mission.id}: ${p.id}`);
    }
    for (const offer of api.warRtsRecruitOptionsV235(s)) {
      const def = rules.units.find(u => u.id === offer.unitId);
      assert.equal(offer.costRav, def.recruitmentRav); assert.equal(offer.commandPoints, def.commandPoints);
      assert.equal(offer.members, def.fullMembers); assert.equal(offer.seconds, def.delayTurns * 3);
    }
    assert.ok(api.restoreWarRts25dV235(api.serializeWarRts25dV235(s), rules), s.mission.id + ' fresh checkpoint');
  }
});

test('post capture needs an assigned physical presence and an uncontested duration; enemies can take abandoned posts', () => {
  let blocked = arena(); const approach = live(blocked)[0]; approach.x = 355; approach.y = 150;
  blocked.terrain.obstacles = [{ id: 'bulkhead', kind: 'rock', shape: 'rect', x: 370, y: 100, width: 30, height: 100, radius: 0, elevation: 20, opaque: true }];
  blocked = issue(blocked, { kind: 'capture-post', postId: cache(blocked).id, unitIds: [approach.id] }); blocked = step(blocked);
  assert.equal(cache(blocked).captureProgress, 0, 'capture cannot work through a wall even inside the displayed perimeter');
  let s = arena(); const id = live(s)[0].id, pId = cache(s).id;
  s = advance(s, 7); assert.equal(cache(s).owner, 'neutral');
  const enemyId = intruder(s, cache(s)).id;
  s = issue(s, { kind: 'capture-post', postId: pId, unitIds: [id] });
  s = advance(s, 14); assert.notEqual(cache(s).owner, 'ally'); assert.equal(cache(s).captureProgress, 0, 'contesting enemy blocks capture');
  const e = s.units.find(u => u.id === enemyId); e.hp = 0; e.status = 'down';
  s = advance(s, 5); assert.notEqual(cache(s).owner, 'ally');
  s = advance(s, 1.2); assert.equal(cache(s).owner, 'ally'); assert.equal(s.logisticsV235.jobs.length, 0);
  s = issue(s, { kind: 'move', unitIds: [id], point: { x: 120, y: 330 } }); s = advance(s, 9);
  intruder(s, cache(s)); s = advance(s, 6.2);
  assert.equal(cache(s).owner, 'enemy'); assert.equal(cache(s).reserve, 8); assert.equal(ledger(s).balanced, true);
});

test('RAV travels as finite cargo, falls with its carrier, and is credited only after physical recovery and return', () => {
  let s = arena(); cache(s).owner = 'ally';
  const carrier = live(s).find(u => u.unitId === 'W3-U19'), rescuer = live(s).find(u => u.unitId === 'W3-U19' && u.id !== carrier.id), available = s.ravRemaining;
  s = issue(s, { kind: 'haul-rav', postId: cache(s).id, unitIds: [carrier.id] });
  const before = JSON.stringify(s);
  s = advance(s, 15, x => (x.logisticsV235.carriedRav[carrier.id] ?? 0) > 0);
  assert.equal(s.logisticsV235.carriedRav[carrier.id], 6); assert.equal(cache(s).reserve, 2); assert.equal(s.ravRemaining, available);
  assert.notEqual(JSON.stringify(s), before); assert.equal(ledger(s).balanced, true);
  Object.assign(s.units.find(u => u.id === carrier.id), { hp: 0, status: 'down', path: [], queue: [], order: { kind: 'hold' } });
  s = step(s); assert.equal(s.logisticsV235.carriedRav[carrier.id], undefined); assert.equal(s.logisticsV235.drops[0].rav, 6);
  const dropId = s.logisticsV235.drops[0].id;
  s = issue(s, { kind: 'recover-drop', dropId, unitIds: [rescuer.id] });
  s = advance(s, 25, x => x.logisticsV235.reserveCollected === 6);
  assert.equal(s.logisticsV235.reserveCollected, 6); assert.equal(s.ravRemaining, available + 6); assert.equal(s.logisticsV235.drops.length, 0);
  const ordinary = live(s).find(u => u.unitId === 'W3-U01');
  s = issue(s, { kind: 'haul-rav', postId: cache(s).id, unitIds: [ordinary.id, rescuer.id] });
  s = advance(s, 30, x => x.logisticsV235.reserveCollected === 8);
  assert.equal(cache(s).reserve, 0); assert.equal(s.ravRemaining, available + 8); assert.equal(s.logisticsV235.reserveCollected, 8);
  s = advance(s, 20); assert.equal(s.ravRemaining, available + 8, 'an exhausted cache creates no new resources');
  assert.equal(ledger(s).balanced, true); assert.equal(command(s, { kind: 'haul-rav', postId: cache(s).id, unitIds: [rescuer.id] }).accepted, false);
});

test('reinforcements reserve exact source PC and RAV, respect delays and pause, and refund a pending cancellation only once', () => {
  let s = arena(), original = s;
  assert.equal(command(s, { kind: 'recruit', unitId: 'W3-U30' }).accepted, false, '5 PC cannot fit in 4 free PC');
  s = issue(s, { kind: 'recruit', unitId: 'W3-U01' }); const cancelled = s.logisticsV235.reinforcements[0].id;
  s = issue(s, { kind: 'recruit', unitId: 'W3-U18' });
  assert.equal(s.ravRemaining, 14); assert.equal(s.pcCommitted, 12); assert.equal(ledger(s).reservedCommand, 4);
  assert.equal(original.ravRemaining, 32); assert.equal(original.logisticsV235.reinforcements.length, 0, 'orders never mutate previous state');
  assert.equal(command(s, { kind: 'recruit', unitId: 'W3-U01' }).accepted, false);
  s = issue(s, { kind: 'cancel-recruit', orderId: cancelled }); assert.equal(s.ravRemaining, 22); assert.equal(s.pcCommitted, 10);
  assert.equal(command(s, { kind: 'cancel-recruit', orderId: cancelled }).accepted, false);
  s = issue(s, { kind: 'pause', paused: true }); assert.equal(step(s, 300), s);
  s = issue(s, { kind: 'pause', paused: false }); s = advance(s, 8.8); assert.equal(s.logisticsV235.reinforcements[1].status, 'pending');
  s = advance(s, .3); assert.equal(s.logisticsV235.reinforcements[1].status, 'arrived');
  const ticket = s.logisticsV235.reinforcements[1], members = live(s).filter(u => u.squadId === ticket.squadId);
  assert.equal(members.length, 1); assert.equal(members[0].unitId, 'W3-U18'); assert.equal(members[0].id, ticket.squadId + '-M1');
  assert.equal(s.ravRemaining, 22); assert.equal(ledger(s).reservedCommand, 0); assert.equal(s.pcCommitted, 10); assert.equal(ledger(s).balanced, true);
  assert.equal(command(s, { kind: 'cancel-recruit', orderId: ticket.id }).accepted, false);
});

test('paid arrivals wait for an allied secure depot, dead squads release PC, and an already paid reserve can prevent premature defeat', () => {
  let s = arena(); s = issue(s, { kind: 'recruit', unitId: 'W3-U01' });
  for (const [i, u] of live(s).entries()) { u.x = 480 + i * 22; u.y = 350; }
  const enemy = intruder(s, base(s));
  s = advance(s, 8); assert.equal(base(s).owner, 'enemy'); assert.equal(s.logisticsV235.reinforcements[0].status, 'pending');
  Object.assign(s.units.find(u => u.id === enemy.id), { hp: 0, status: 'down' });
  s = issue(s, { kind: 'capture-post', postId: base(s).id, unitIds: [live(s)[0].id] });
  s = advance(s, 20, x => x.logisticsV235.reinforcements[0].status === 'arrived');
  assert.equal(base(s).owner, 'ally'); assert.equal(s.logisticsV235.reinforcements[0].status, 'arrived'); assert.equal(s.ravRemaining, 24);
  const group = live(s).filter(u => u.squadId === live(s)[0].squadId), pc = s.pcCommitted;
  Object.assign(group[0], { hp: 0, status: 'down' }); s = step(s); assert.equal(s.pcCommitted, pc, 'partial losses keep the source squad PC cost');
  Object.assign(s.units.find(u => u.id === group[1].id), { hp: 0, status: 'down' }); s = step(s); assert.equal(s.pcCommitted, pc - 2);
  s = arena(); s = issue(s, { kind: 'recruit', unitId: 'W3-U01' });
  for (const u of live(s)) Object.assign(u, { hp: 0, status: 'down', path: [], queue: [], order: { kind: 'hold' } });
  s = advance(s, 6.2); assert.equal(s.phase, 'active'); assert.equal(live(s).length, 2); assert.equal(s.pcCommitted, 2); assert.equal(ledger(s).balanced, true);
});

test('W3-S11 needs a real U18, charges source construction once, preserves interrupted assembly and has only three paid treatments', () => {
  let s = arena(), patientId = live(s)[0].id;
  assert.equal(command(s, { kind: 'build-medical', postId: base(s).id, unitIds: [patientId] }).accepted, false);
  s = issue(s, { kind: 'recruit', unitId: 'W3-U18' }); s = advance(s, 9.1);
  const medicId = live(s).find(u => u.unitId === 'W3-U18').id;
  s = issue(s, { kind: 'build-medical', postId: base(s).id, unitIds: [medicId] }); assert.equal(s.ravRemaining, 8);
  s = advance(s, 3); const work = base(s).medical.progress;
  s = issue(s, { kind: 'hold', unitIds: [medicId] }); s = advance(s, 4); assert.equal(base(s).medical.progress, work);
  s = issue(s, { kind: 'build-medical', postId: base(s).id, unitIds: [medicId] }); assert.equal(s.ravRemaining, 8, 'resuming does not buy a second kit');
  s = advance(s, 6.1); assert.equal(base(s).medical.phase, 'ready'); assert.equal(base(s).medical.charges, 3);
  const patient = s.units.find(u => u.id === patientId); patient.hp -= 10; const wounded = patient.hp;
  s = issue(s, { kind: 'heal-post', postId: base(s).id, unitIds: [patientId] }); s = advance(s, 5.8);
  assert.equal(s.units.find(u => u.id === patientId).hp, wounded); s = advance(s, .3);
  assert.equal(s.units.find(u => u.id === patientId).hp, wounded + 6); assert.equal(base(s).medical.charges, 2);
  s = issue(s, { kind: 'heal-post', postId: base(s).id, unitIds: [patientId] }); s = advance(s, 2);
  s = issue(s, { kind: 'hold', unitIds: [patientId] }); assert.equal(base(s).medical.treatments[1].status, 'interrupted');
  assert.equal(base(s).medical.charges, 1); assert.equal(s.ravRemaining, 4);
  s = issue(s, { kind: 'heal-post', postId: base(s).id, unitIds: [patientId] }); s = advance(s, 6.1);
  assert.equal(s.units.find(u => u.id === patientId).hp, patient.maxHp); assert.equal(base(s).medical.charges, 0); assert.equal(s.ravRemaining, 2);
  assert.equal(command(s, { kind: 'heal-post', postId: base(s).id, unitIds: [patientId] }).accepted, false);
  assert.equal(s.logisticsV235.constructionSpent, 14); assert.equal(s.logisticsV235.medicalSpent, 6); assert.equal(ledger(s).balanced, true);
});

test('V235 snapshots preserve paused paths, source-derived arrivals and ledgers; V234 migration grants no new stock and corrupted data is rejected', () => {
  let s = quiet(create('W3-RTS21')), u = live(s)[0];
  s = issue(s, { kind: 'capture-post', postId: cache(s).id, unitIds: [u.id] });
  s = issue(s, { kind: 'recruit', unitId: 'W3-U18' }); s = advance(s, 3); s = issue(s, { kind: 'pause', paused: true });
  const raw = api.serializeWarRts25dV235(s), restored = api.restoreWarRts25dV235(raw, rules);
  assert.ok(restored); assert.equal(restored.paused, true); assert.deepEqual(restored.units[0].path, s.units[0].path);
  assert.deepEqual(restored.logisticsV235.jobs, s.logisticsV235.jobs); assert.deepEqual(JSON.parse(api.serializeWarRts25dV235(restored)), JSON.parse(raw));
  for (const mutate of [v => v.field.sourceSha = 'foreign', v => v.field.ravRemaining = -1, v => v.logisticsV235.posts[1].reserve++,
    v => v.logisticsV235.reinforcements[0].costRav = 0, v => v.logisticsV235.reinforcements[0].readyAt = 0,
    v => v.logisticsV235.reinforcements.push(v.logisticsV235.reinforcements[0]), v => v.logisticsV235.nextOrder = 1,
    v => v.logisticsV235.jobs[0].unitId = 'foreign', v => v.logisticsV235.carriedRav[u.id] = 100, v => v.logisticsV235.reserveCollected = 999,
    v => v.field.units[0].path = [{ x: -40, y: 5 }], v => v.logisticsV235.posts[0].medical.charges = 100]) {
    const changed = JSON.parse(raw); mutate(changed); assert.equal(api.restoreWarRts25dV235(changed, rules), null);
  }
  s = issue(restored, { kind: 'pause', paused: false }); s = advance(s, 6.2);
  assert.equal(s.logisticsV235.reinforcements[0].status, 'arrived');
  const loaded = api.restoreWarRts25dV235(api.serializeWarRts25dV235(s), rules); assert.ok(loaded);
  assert.equal(loaded.units.length, s.units.length); assert.deepEqual(loaded.units.map(u => u.id), s.units.map(u => u.id));
  s = loaded; const medic = live(s).find(u => u.unitId === 'W3-U18'), patientId = live(s)[1].id;
  s = issue(s, { kind: 'build-medical', postId: base(s).id, unitIds: [medic.id] }); s = checkpoint(advance(s, 3));
  s = issue(s, { kind: 'hold', unitIds: [medic.id] }); s = checkpoint(s);
  s = issue(s, { kind: 'build-medical', postId: base(s).id, unitIds: [medic.id] }); s = checkpoint(advance(s, 6.1));
  s.units.find(u => u.id === patientId).hp -= 8;
  s = issue(s, { kind: 'heal-post', postId: base(s).id, unitIds: [patientId] }); s = checkpoint(advance(s, 2));
  s = issue(s, { kind: 'hold', unitIds: [patientId] }); s = checkpoint(s);
  s = issue(s, { kind: 'heal-post', postId: base(s).id, unitIds: [patientId] }); s = checkpoint(advance(s, 6.1));
  s = advance(s, 60, x => cache(x).owner === 'ally'); assert.equal(cache(s).owner, 'ally');
  s = issue(s, { kind: 'haul-rav', postId: cache(s).id, unitIds: [u.id] });
  s = checkpoint(advance(s, 15, x => (x.logisticsV235.carriedRav[u.id] ?? 0) > 0));
  assert.equal(s.logisticsV235.carriedRav[u.id], 6);
  Object.assign(s.units.find(item => item.id === u.id), { hp: 0, status: 'down', path: [], queue: [], order: { kind: 'hold' } }); s = checkpoint(step(s));
  s = issue(s, { kind: 'recover-drop', dropId: s.logisticsV235.drops[0].id, unitIds: [patientId] }); s = checkpoint(s);
  s = checkpoint(advance(s, 60, x => (x.logisticsV235.carriedRav[patientId] ?? 0) > 0));
  assert.equal(s.logisticsV235.carriedRav[patientId], 6); assert.equal(s.logisticsV235.drops.length, 0);
  const old = quiet(api.createWarRts25dV234('W3-RTS01', rules)); old.ravRemaining -= .4; old.paused = true;
  const upgraded = api.restoreWarRts25dV235(api.serializeWarRts25dV234(old), rules); assert.ok(upgraded);
  assert.equal(upgraded.ravRemaining, old.ravRemaining); assert.equal(upgraded.logisticsV235.reserveInitial, 0); assert.equal(upgraded.logisticsV235.posts[1].reserve, 0);
  assert.equal(upgraded.logisticsV235.ammunitionSpent, .4); assert.equal(upgraded.paused, true); assert.equal(ledger(upgraded).balanced, true);
  assert.ok(api.restoreWarRts25dV235(api.serializeWarRts25dV235(upgraded), rules));
  assert.equal(api.restoreWarRts25dV235('{invalid', rules), null);
  assert.equal(api.restoreWarRts25dV235(raw, { ...rules, metadata: { ...rules.metadata, sha256: 'changed' } }), null);
});

test('an uncontrolled or contested depot blocks extraction and terminal settlement returns only unapplied reinforcement reservations', () => {
  let s = arena(); const gunner = live(s)[0]; gunner.range = 200; gunner.vision = 340;
  const opponent = intruder(s, { x: 195, y: 145 }); s = step(s);
  assert.equal(s.ravRemaining, 31.8); assert.equal(s.logisticsV235.ammunitionSpent, .2); assert.equal(ledger(s).balanced, true);
  assert.ok(s.units.find(u => u.id === opponent.id).hp < opponent.hp);
  s = arena(); s.objectives = s.objectives.map(o => ({ ...o, completed: true, progress: o.required }));
  const ids = live(s).map(u => u.id), enemyId = intruder(s, base(s)).id;
  assert.equal(command(s, { kind: 'extract', unitIds: ids }).accepted, false);
  s.extractionRequested = true; s = step(s); assert.equal(s.phase, 'active');
  Object.assign(s.units.find(u => u.id === enemyId), { hp: 0, status: 'down' }); base(s).owner = 'enemy';
  assert.equal(command(s, { kind: 'extract', unitIds: ids }).accepted, false); base(s).owner = 'ally';
  s = issue(s, { kind: 'recruit', unitId: 'W3-U01' }); assert.equal(s.ravRemaining, 24);
  s = issue(s, { kind: 'extract', unitIds: ids }); s = step(s);
  assert.equal(s.phase, 'victory'); assert.equal(s.ravRemaining, 32); assert.equal(s.logisticsV235.reinforcements[0].status, 'cancelled');
  assert.equal(s.pcCommitted, 0); assert.equal(ledger(s).balanced, true); assert.equal(step(s, 99), s);
});
