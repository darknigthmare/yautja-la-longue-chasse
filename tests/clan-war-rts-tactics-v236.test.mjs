import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRtsTacticsV236';export * from './app/game/systems/clanWarRtsLogisticsV235';export * from './app/game/systems/clanWarRts25dV234';export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const create = (id = 'W3-RTS01') => api.createWarRts25dV236(id, rules);
const step = (s, dt = .1) => api.stepWarRts25dV236(s, dt);
const live = s => s.units.filter(u => u.side === 'ally' && u.status === 'active' && u.hp > 0);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const base = s => s.logisticsV235.posts[0];
const balanced = s => assert.equal(api.warRtsLogisticsBalanceV235(s).balanced, true);
function issue(s, c) { const r = api.commandWarRts25dV236(s, c); assert.equal(r.accepted, true, r.message); return r.state; }
function advance(s, seconds, until) { for (let n = 0; n < Math.ceil(seconds / .1) && s.phase === 'active' && !until?.(s); n++) s = step(s); return s; }
function checkpoint(s) {
  const raw = api.serializeWarRts25dV236(s), restored = api.restoreWarRts25dV236(raw, rules);
  assert.ok(restored, `checkpoint rejected at ${s.time}: ${s.tacticsV236.structures.map(b => b.phase).join(',')}`);
  assert.deepEqual(JSON.parse(api.serializeWarRts25dV236(restored)), JSON.parse(raw)); return restored;
}
function quiet(s) {
  s.units = s.units.map(u => u.side === 'enemy' ? { ...u, hp: 0, status: 'down', order: { kind: 'hold' }, path: [], queue: [] } : u); return s;
}
function arena() {
  const s = quiet(create());
  s.terrain = { ...s.terrain, width: 900, height: 700, obstacles: [], covers: [], hazards: [], start: { x: 120, y: 150 }, extraction: { x: 120, y: 150 } };
  s.tacticsV236.baseTerrain = s.terrain;
  let i = 0; s.units = s.units.map(u => u.side === 'ally' ? { ...u, x: 120 + i++ % 4 * 26, y: 200 + Math.floor((i - 1) / 4) * 26, range: 0, vision: 340, order: { kind: 'hold' }, path: [], queue: [] } : u);
  s.logisticsV235.posts = s.logisticsV235.posts.map((p, i) => ({ ...p, x: [120, 450, 700][i], y: [150, 450, 500][i] }));
  s.objectives = s.objectives.map((o, i) => ({ ...o, x: 800, y: 70 + i * 160 })); s.escort = null; return s;
}
function intruder(s, point, extra = {}) {
  const e = s.units.find(u => u.side === 'enemy'); Object.assign(e, { ...point, hp: e.maxHp, status: 'active', vision: 0, range: 0, order: { kind: 'hold' }, path: [], queue: [], cooldown: 0, ...extra });
  const plan = s.tacticsV236.enemyPlans.find(p => p.squadId === e.squadId); plan.home = { ...point }; plan.goal = { ...point }; plan.task = 'watch'; plan.targetId = null; return e;
}
function buildOrder(s, structureId = 'W3-S07', point = { x: 350, y: 150 }) {
  const def = api.warRtsBuildOptionsV236(s).find(d => d.structureId === structureId), operator = live(s).find(u => u.unitId === def.operatorUnitId);
  return issue(s, { kind: 'build-structure', structureId, point, facing: 0, unitIds: [operator.id] });
}
function findSourceSite(s, structureId) {
  const operator = live(s).find(u => u.unitId === api.warRtsBuildOptionsV236(s).find(d => d.structureId === structureId).operatorUnitId);
  for (const radius of [190, 230, 270, 310]) for (const angle of [-.5, -1, 0, -1.5, .5, 1, 2, -2]) {
    const point = { x: base(s).x + Math.cos(angle) * radius, y: base(s).y + Math.sin(angle) * radius };
    if (api.previewWarRtsBuildV236(s, structureId, point, 0, [operator.id]).valid) return point;
  }
  throw new Error('No source fixture site found');
}

test('all 24 exercises expose literal W3 construction terms and migrate V234/V235 without additional resources', () => {
  for (let i = 1; i <= 24; i++) {
    const s = create('W3-RTS' + String(i).padStart(2, '0')); balanced(s); checkpoint(s);
    assert.equal(s.tacticsV236.structures.length, 0); assert.equal(s.version, 234);
    for (const d of api.warRtsBuildOptionsV236(s)) {
      const source = rules.entries.find(e => e.id === d.structureId && e.sheet === 'Structures de guerre'), f = c => source.fields.find(f => f.column === c).value;
      assert.equal(d.costRav, f('D')); assert.equal(d.upkeepRav, f('E')); assert.equal(d.requiredSeconds, f('F') * 3); assert.equal(d.operatorUnitId, f('G'));
    }
  }
  for (const version of [234, 235]) {
    const s = version === 234 ? api.createWarRts25dV234('W3-RTS01', rules) : api.createWarRts25dV235('W3-RTS01', rules);
    const serialized = version === 234 ? api.serializeWarRts25dV234(s) : api.serializeWarRts25dV235(s), loaded = api.restoreWarRts25dV236(serialized, rules);
    assert.ok(loaded); assert.equal(loaded.ravRemaining, s.ravRemaining); assert.equal(loaded.tacticsV236.structures.length, 0); balanced(loaded);
    assert.equal(loaded.logisticsV235.reserveInitial, version === 234 ? 0 : s.logisticsV235.reserveInitial);
  }
});

test('oriented formations arrive at continuous slots; patrols loop, pause completely, and individual manual orders override their assignment', () => {
  let s = arena(), ids = live(s).map(u => u.id);
  s = issue(s, { kind: 'formation', unitIds: ids, point: { x: 600, y: 280 }, formation: 'line', facing: Math.PI / 2 });
  const before = s; assert.equal(s.time, 0); const slots = structuredClone(s.tacticsV236.orders[0].slots);
  s = advance(s, 30, x => !x.tacticsV236.orders.length);
  for (const u of live(s)) { assert.ok(dist(u, slots[u.id]) <= 4); assert.equal(u.facing, Math.PI / 2); }
  assert.equal(before.time, 0); assert.ok(Math.max(...live(s).map(u => u.y)) - Math.min(...live(s).map(u => u.y)) < 8);
  ids = ids.slice(0, 2); s = issue(s, { kind: 'patrol', unitIds: ids, points: [{ x: 600, y: 280 }, { x: 650, y: 500 }], formation: 'line', facing: Math.PI / 2 });
  s = advance(s, 15, x => x.tacticsV236.orders[0].waypointIndex === 1); assert.equal(s.tacticsV236.orders[0].waypointIndex, 1);
  s = advance(s, 15, x => x.tacticsV236.orders[0].waypointIndex === 0); assert.equal(s.tacticsV236.orders[0].waypointIndex, 0);
  s = issue(s, { kind: 'pause', paused: true }); assert.equal(step(s, 50), s); s = issue(s, { kind: 'pause', paused: false });
  s = issue(s, { kind: 'stop', unitIds: [ids[0]] }); const at = { ...s.units.find(u => u.id === ids[0]) };
  assert.deepEqual(s.tacticsV236.orders[0].unitIds, [ids[1]]); s = advance(s, 4); assert.equal(dist(at, s.units.find(u => u.id === ids[0])), 0);
});

test('guard sectors, hold fire and bounded aggressive pursuit have distinct combat behavior', () => {
  let s = arena(), u = live(s)[0]; u.x = 400; u.y = 300; u.range = 190; const uid = u.id;
  const enemyId = intruder(s, { x: 280, y: 300 }).id; s.tacticsV236.nextAiAt = 99999;
  s = issue(s, { kind: 'guard-position', unitIds: [uid], point: { x: 400, y: 300 }, facing: 0, formation: 'line' });
  const hp = s.units.find(u => u.id === enemyId).hp, rav = s.ravRemaining;
  s = advance(s, 2); assert.equal(s.units.find(u => u.id === enemyId).hp, hp); assert.equal(s.ravRemaining, rav, 'rear contact is outside the chosen firing sector');
  Object.assign(s.units.find(u => u.id === enemyId), { x: 520, y: 300 }); s = step(s); assert.ok(s.units.find(u => u.id === enemyId).hp < hp);
  s = issue(s, { kind: 'set-stance', unitIds: [uid], stance: 'hold-fire' }); const stock = s.ravRemaining;
  s = advance(s, 3); assert.equal(s.ravRemaining, stock);
  s = issue(s, { kind: 'attack', unitIds: [uid], targetId: enemyId }); s = step(s); assert.ok(s.ravRemaining < stock, 'an explicit attack is allowed under hold fire');
  s = arena(); u = live(s)[0]; Object.assign(u, { x: 400, y: 300, range: 50 }); const chaseId = u.id;
  const targetId = intruder(s, { x: 560, y: 300 }).id; s.tacticsV236.nextAiAt = 99999;
  s = issue(s, { kind: 'guard-position', unitIds: [chaseId], point: { x: 400, y: 300 }, facing: 0 });
  s = issue(s, { kind: 'set-stance', unitIds: [chaseId], stance: 'aggressive' }); s = advance(s, 2);
  assert.ok(s.units.find(u => u.id === chaseId).x > 430, 'aggressive guard pursues a contact within its sector');
  s.units.find(u => u.id === targetId).x = 800; s = advance(s, 6);
  assert.ok(dist(s.units.find(u => u.id === chaseId), { x: 400, y: 300 }) <= 4, 'guard returns instead of pursuing indefinitely'); balanced(s);
});

test('paid kits travel from the depot, survive a carrier loss, resume construction and preserve dynamic terrain identity', () => {
  let s = arena(); const originalRav = s.ravRemaining;
  s = buildOrder(s); const first = s.tacticsV236.structures[0].id; assert.equal(s.ravRemaining, originalRav - 12);
  s = issue(s, { kind: 'cancel-build', buildId: first }); assert.equal(s.ravRemaining, originalRav);
  assert.equal(api.commandWarRts25dV236(s, { kind: 'cancel-build', buildId: first }).accepted, false);
  s = buildOrder(s); const workId = s.tacticsV236.structures[1].id;
  assert.equal(s.tacticsV236.structures[1].kit.state, 'depot'); assert.equal(s.terrain.obstacles.length, 0);
  s = advance(s, 5, x => x.tacticsV236.structures[1].phase === 'carrying'); const carrierId = s.tacticsV236.structures[1].builderId;
  assert.equal(s.tacticsV236.structures[1].phase, 'carrying'); assert.equal(s.tacticsV236.structures[1].progress, 0);
  Object.assign(s.units.find(u => u.id === carrierId), { hp: 0, status: 'down', path: [], queue: [], order: { kind: 'hold' } }); s = step(s);
  const dropped = s.tacticsV236.structures[1]; assert.equal(dropped.kit.state, 'ground'); assert.equal(dropped.builderId, null); assert.equal(s.ravRemaining, originalRav - 12);
  const replacement = live(s).find(u => u.unitId === 'W3-U07'); s = issue(s, { kind: 'resume-build', buildId: workId, unitIds: [replacement.id] });
  s = advance(s, 25, x => x.tacticsV236.structures[1].phase === 'building'); assert.equal(s.tacticsV236.structures[1].phase, 'building');
  const terrain = s.terrain, builder = s.tacticsV236.structures[1].builderId; s = advance(s, 2); const progress = s.tacticsV236.structures[1].progress;
  s = issue(s, { kind: 'stop', unitIds: [builder] }); s = advance(s, 3); assert.equal(s.tacticsV236.structures[1].progress, progress); assert.equal(s.terrain, terrain);
  s = issue(s, { kind: 'resume-build', buildId: workId, unitIds: [builder] }); s = advance(s, 8, x => x.tacticsV236.structures[1].phase === 'ready');
  assert.equal(s.tacticsV236.structures[1].phase, 'ready'); assert.equal(s.terrain, terrain); assert.equal(api.canStandWarRts25dV234(s.terrain, { x: 350, y: 150 }, 8), false);
  s = advance(s, .2); const after = s.terrain; s = advance(s, 2); assert.equal(s.terrain, after); balanced(s);
});

test('occupied source works consume finite upkeep, give directional defense, and remain destructible by real opponents', () => {
  let s = buildOrder(arena()); s = advance(s, 25, x => x.tacticsV236.structures[0].phase === 'ready'); s = advance(s, .2);
  const work = s.tacticsV236.structures[0], operatorId = live(s).find(u => u.unitId === 'W3-U07' && dist(u, work) < 80).id;
  assert.equal(work.maintenancePaid, 1); assert.equal(s.logisticsV235.engineeringSpent, 13); assert.equal(s.ravRemaining, 19);
  assert.equal(api.warRtsStructureActiveV236(s, work), true, 'staffed, paid, uncontested works are active');
  let contested = structuredClone(s); intruder(contested, { x: 430, y: 150 });
  assert.equal(api.warRtsStructureActiveV236(contested, contested.tacticsV236.structures[0]), false, 'contestation suspends a paid operating window');
  contested = step(contested); assert.equal(contested.combatModifiers.covers.length, 0, 'contested works confer no cover bonus');
  let front = structuredClone(s); intruder(front, { x: 480, y: 150 }, { range: 190, vision: 340, attack: 6 }); const starting = front.units.find(u => u.id === operatorId).hp;
  front = step(front); const protectedDamage = starting - front.units.find(u => u.id === operatorId).hp;
  let rear = structuredClone(s); intruder(rear, { x: 250, y: 150 }, { range: 190, vision: 340, attack: 6 }); rear = step(rear);
  assert.ok(protectedDamage > 0 && protectedDamage < 6); assert.equal(starting - rear.units.find(u => u.id === operatorId).hp, 6, 'rear attack bypasses directional defense');
  for (const [i, u] of live(s).entries()) { u.x = 40 + i * 22; u.y = 600; }
  assert.equal(api.warRtsStructureActiveV236(s, work), false, 'operator departure suspends the effect before the paid window expires');
  s = step(s); assert.equal(s.combatModifiers.covers.length, 0, 'unoccupied works confer no remote bonus');
  const money = s.ravRemaining; s = advance(s, 15); assert.equal(s.ravRemaining, money, 'unoccupied works do not silently drain the reserve');
  intruder(s, { x: 480, y: 150 }, { range: 190, vision: 340, attack: 6 }); const population = s.units.length;
  s = advance(s, 12, x => x.tacticsV236.structures[0].phase === 'destroyed');
  assert.equal(s.tacticsV236.structures[0].phase, 'destroyed'); assert.equal(s.units.length, population); assert.equal(s.ravRemaining, money); assert.equal(s.terrain, s.tacticsV236.baseTerrain); balanced(s);
});

test('a staffed paid watch post extends actual visibility while opaque terrain and operator departure still limit sight', () => {
  let s = arena(); s = issue(s, { kind: 'recruit', unitId: 'W3-U02' }); s = advance(s, 6.2);
  s = buildOrder(s, 'W3-S01'); s = advance(s, 25, x => x.tacticsV236.structures[0].phase === 'ready'); s = advance(s, .2);
  const point = { x: 750, y: 150 }; assert.equal(api.visiblePointWarRts25dV234(s, point), true);
  const blocked = structuredClone(s); blocked.terrain.obstacles.push({ id: 'opaque', kind: 'rock', shape: 'rect', x: 600, y: 80, width: 30, height: 200, radius: 0, elevation: 30, opaque: true });
  assert.equal(api.visiblePointWarRts25dV234(blocked, point), false);
  const observer = live(s).find(u => u.unitId === 'W3-U02'); s = issue(s, { kind: 'move', unitIds: [observer.id], point: { x: 120, y: 350 } }); s = advance(s, 8);
  assert.equal(api.visiblePointWarRts25dV234(s, point), false); assert.deepEqual(s.combatModifiers.visionBonus, {}); balanced(s);
});

test('enemy plans use observed posts and visible carriers, withdraw injured units without regenerating, and freeze in pause', () => {
  let s = arena(); const e = intruder(s, { x: 650, y: 350 }, { vision: 240, range: 52 });
  const plan = s.tacticsV236.enemyPlans.find(p => p.squadId === e.squadId); plan.role = 'raider';
  for (const [i, u] of live(s).entries()) { u.x = 80 + i * 24; u.y = 120; }
  s = step(s); assert.ok(s.tacticsV236.knownEnemyPosts.includes(s.logisticsV235.posts[2].id)); assert.ok(!s.tacticsV236.knownEnemyPosts.includes(base(s).id));
  assert.equal(s.tacticsV236.enemyPlans.find(p => p.squadId === e.squadId).task, 'raid');
  const carrier = live(s).find(u => u.unitId === 'W3-U19'), ordinary = live(s)[0];
  Object.assign(s.units.find(u => u.id === carrier.id), { x: 550, y: 350 }); Object.assign(s.units.find(u => u.id === ordinary.id), { x: 600, y: 350 });
  s.logisticsV235.posts[1].reserve -= 2; s.logisticsV235.carriedRav[carrier.id] = 2;
  s = advance(s, 1); assert.equal(s.tacticsV236.enemyPlans.find(p => p.squadId === e.squadId).targetId, carrier.id, 'seen supply carrier outranks closer ordinary contact');
  const enemy = s.units.find(u => u.id === e.id); enemy.hp = 4; enemy.range = 0; const start = { x: enemy.x, y: enemy.y };
  s = advance(s, 3); const retreating = s.units.find(u => u.id === e.id);
  assert.equal(s.tacticsV236.enemyPlans.find(p => p.squadId === e.squadId).task, 'retreat'); assert.ok(dist(start, retreating) > 40); assert.equal(retreating.hp, 4);
  s = issue(s, { kind: 'pause', paused: true }); assert.equal(step(s, 60), s); balanced(s);
});

test('source checkpoints preserve patrols, delivered kits and interrupted works and reject forged prices, identities and paths', () => {
  let s = quiet(create()), builder = live(s).find(u => u.unitId === 'W3-U07'); const point = findSourceSite(s, 'W3-S07');
  s = issue(s, { kind: 'build-structure', structureId: 'W3-S07', point, facing: 0, unitIds: [builder.id] }); s = checkpoint(s);
  s = checkpoint(advance(s, 6, x => x.tacticsV236.structures[0].phase === 'carrying'));
  assert.equal(s.tacticsV236.structures[0].phase, 'carrying');
  s = issue(s, { kind: 'pause', paused: true }); s = checkpoint(s); assert.equal(step(s, 12), s); s = issue(s, { kind: 'pause', paused: false });
  s = checkpoint(advance(s, 30, x => x.tacticsV236.structures[0].phase === 'building'));
  s = advance(s, 2); const id = s.tacticsV236.structures[0].id; s = issue(s, { kind: 'stop', unitIds: [builder.id] }); s = checkpoint(s);
  s = issue(s, { kind: 'resume-build', buildId: id, unitIds: [builder.id] }); s = checkpoint(advance(s, 8, x => x.tacticsV236.structures[0].phase === 'ready')); s = checkpoint(advance(s, .2));
  const other = live(s).find(u => u.unitId === 'W3-U01');
  const patrolPoint = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: base(s).x + Math.cos(i * Math.PI / 4) * 96, y: base(s).y + Math.sin(i * Math.PI / 4) * 96 }))
    .find(p => api.canStandWarRts25dV234(s.terrain, p, 8, s.power) && api.findPathWarRts25dV234(s.terrain, base(s), p, 8, s.power));
  assert.ok(patrolPoint);
  s = issue(s, { kind: 'patrol', unitIds: [other.id], points: [base(s), patrolPoint], formation: 'column' }); s = checkpoint(advance(s, 2));
  const raw = api.serializeWarRts25dV236(s);
  for (const mutate of [v => v.field.field.sourceSha = 'foreign', v => v.tacticsV236.structures[0].costRav = 0, v => v.tacticsV236.structures[0].radius = 1,
    v => v.tacticsV236.structures[0].maintenancePaid++, v => v.tacticsV236.structures[0].kit.state = 'depot', v => v.tacticsV236.structures[0].x += 200,
    v => v.tacticsV236.orders[0].unitIds = ['foreign'], v => v.tacticsV236.orders[0].slots[other.id] = { x: -1, y: 0 }, v => v.tacticsV236.nextId = 1,
    v => v.tacticsV236.enemyPlans[0].home = { x: 200, y: 200 }, v => v.field.field.units[0].path = [{ x: -1, y: 0 }]]) {
    const changed = JSON.parse(raw); mutate(changed); assert.equal(api.restoreWarRts25dV236(changed, rules), null);
  }
  const withoutProof = JSON.parse(raw).field; assert.equal(api.restoreWarRts25dV235(withoutProof, rules), null, 'engineering expenditure requires the validated V236 work ledger');
  assert.equal(api.restoreWarRts25dV236('{bad', rules), null); balanced(s);
});
