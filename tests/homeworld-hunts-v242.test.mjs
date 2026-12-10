import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const E = loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const regions = loader.load('app/game/systems/homeworldRegionsV68.ts').HOMEWORLD_REGION_IDS_V68;
const owner = '2026-12-04T20:00:00.000Z';
const setup = { rankId: 'elite', expeditions: [], completedContracts: [] };
const basePlayer = { x: 650, y: 2050, heading: 0, health: 100, energy: 100 };
const clone = value => JSON.parse(JSON.stringify(value));
function cave(region = 'ash-marches', level = -1) {
  const zone = I.instanceZoneV241(`cave-${region}-${level === -1 ? 'upper' : 'lower'}`);
  return { zoneId: zone.id, region, kind: 'cave', level, width: zone.width, height: zone.height, spawn: zone.spawn,
    collision: (p, r, from) => I.instanceCollisionV241(zone, p, r, from) };
}
function arena(role = 'guard', region = 'ash-marches') {
  return { zoneId: `elite-${region}`, region, kind: 'elite', level: 0, width: 10000, height: 10000, spawn: { x: 650, y: 900 },
    enemySpawns: [{ id: `elite-${region}-${role}`, role, x: 2000, y: 2000 }],
    collision: (p, radius) => p.x < radius || p.y < radius || p.x > 10000 - radius || p.y > 10000 - radius };
}
function begin(scene = arena(), player = basePlayer) {
  return H.stepHuntsV242(H.createHuntsV242(setup), player, scene, {}, 0);
}
function advance(result, scene, ticks, inputs = {}) {
  for (let n = 0; n < ticks; n++) result = H.stepHuntsV242(result.hunts, result.player, scene, inputs, result.hunts.tick + 1);
  return result;
}
const enemyOf = result => Object.values(result.hunts.zones)[0].enemies[0];
function defeated(hunts, zoneId, roles = ['guard', 'boss', 'giant', 'world-boss']) {
  const next = clone(hunts);
  for (const enemy of next.zones[zoneId].enemies) if (roles.includes(enemy.role)) { enemy.hp = 0; enemy.phase = 'down'; next.kills.push(enemy.id); }
  return next;
}

test('V242 progression is explicit, strictly validated and gates every elite region by rank, report and delivered deep contract', () => {
  assert.equal(H.validHuntsSetupV242(setup), true);
  for (const invalid of [{}, { ...setup, rankId: 'king' }, { ...setup, expeditions: ['not-a-region'] },
    { ...setup, expeditions: ['ash-marches', 'ash-marches'] }, { ...setup, completedContracts: ['__proto__'] }]) {
    assert.equal(H.validHuntsSetupV242(invalid), false); assert.throws(() => H.createHuntsV242(invalid));
  }
  for (const region of regions) {
    const eligible = { rankId: 'elite', expeditions: [region], completedContracts: [`cave-${region}-guardian`] };
    assert.equal(H.eliteAccessV242(eligible, region).allowed, true);
    for (const missing of [{ ...eligible, rankId: 'blooded' }, { ...eligible, expeditions: [] }, { ...eligible, completedContracts: [] }])
      assert.equal(H.eliteAccessV242(missing, region).allowed, false);
  }
});

test('V242 all twenty cave floors have collision-safe fauna, ten deep bosses and a protected initial grace period', () => {
  let enemies = 0, bosses = 0;
  for (const region of regions) for (const level of [-1, -2]) {
    const scene = cave(region, level), result = begin(scene, { ...basePlayer, ...scene.spawn });
    enemies += result.hunts.zones[scene.zoneId].enemies.length;
    for (const enemy of result.hunts.zones[scene.zoneId].enemies) {
      assert.equal(scene.collision(enemy, enemy.radius), false, enemy.id); bosses += Number(enemy.role === 'boss');
    }
    const grace = advance(result, scene, 89);
    assert.equal(grace.player.health, 100); assert.ok(grace.hunts.zones[scene.zoneId].enemies.every(e => e.phase === 'idle'));
  }
  assert.equal(enemies, 70); assert.equal(bosses, 10);
});

test('V242 ten elite maps safely place twenty-four patrol enemies and three boss grades each', () => {
  for (const region of regions) {
    const zone = E.eliteZoneV242(`elite-${region}`);
    const spawns = E.eliteEncounterSitesV242(zone.id).flatMap(site => site.kind === 'patrol'
      ? [-1, 0, 1].map((n, i) => ({ id: `${site.id}-guard-${i + 1}`, role: 'guard', x: site.x + n * 100, y: site.y + n * 60 }))
      : [{ ...site, role: site.kind }]);
    const scene = { zoneId: zone.id, region, kind: 'elite', level: 0, width: zone.width, height: zone.height, spawn: zone.spawn,
      enemySpawns: spawns, collision: (p, r, from) => E.eliteCollisionV242(zone, p, r, from) };
    const result = begin(scene, { ...basePlayer, ...zone.spawn });
    assert.equal(result.hunts.zones[zone.id].enemies.length, 27);
    for (const enemy of result.hunts.zones[zone.id].enemies) assert.equal(scene.collision(enemy, enemy.radius), false, enemy.id);
    assert.equal(result.hunts.zones[zone.id].enemies.find(e => e.role === 'world-boss').phase, 'sealed');
  }
});

test('V242 forward melee kills through timed commands, freezes inactive zones and leaves input snapshots immutable', () => {
  const scene = arena(), initial = begin(scene, { ...basePlayer, x: 1890, y: 2000 });
  const before = JSON.stringify(initial), other = begin(cave());
  initial.hunts.zones[other.hunts.visitedZones[0]] = other.hunts.zones[other.hunts.visitedZones[0]];
  const frozen = clone(initial.hunts.zones[other.hunts.visitedZones[0]]);
  let result = advance(initial, scene, 145, { melee: true });
  assert.equal(enemyOf(result).hp, 0); assert.equal(result.hunts.kills.length, 1);
  result = advance(result, scene, 160, { melee: true });
  assert.equal(result.hunts.kills.length, 1); assert.deepEqual(result.hunts.zones[other.hunts.visitedZones[0]], frozen);
  delete initial.hunts.zones[other.hunts.visitedZones[0]]; assert.equal(JSON.stringify(initial), before);
});

test('V242 plasma uses its cooldown and finite energy, and neither weapon damages through a solid wall', () => {
  const scene = arena(), player = { ...basePlayer, x: 1800, y: 2000 };
  const before = begin(scene, player), once = advance(before, scene, 1, { ranged: true });
  assert.ok(enemyOf(once).hp < enemyOf(before).hp); assert.ok(once.player.energy < 89);
  const held = advance(once, scene, 20, { ranged: true }); assert.equal(enemyOf(held).hp, enemyOf(once).hp);
  const blocked = { ...scene, collision: (p, r, from) => scene.collision(p, r) || !!from && Math.min(p.x, from.x) < 1900 && Math.max(p.x, from.x) > 1900 };
  const cover = advance(begin(blocked, { ...player, x: 1890 }), blocked, 1, { ranged: true, melee: true });
  assert.equal(enemyOf(cover).hp, H.HUNT_ROLE_STATS_V242.guard.eliteHp);
  const dry = advance(begin(scene, { ...player, energy: 0 }), scene, 1, { ranged: true });
  assert.equal(enemyOf(dry).hp, H.HUNT_ROLE_STATS_V242.guard.eliteHp);
});

test('V242 anticipation freezes aim and allows walking clear before the attack', () => {
  const scene = arena(), player = { ...basePlayer, x: 2100, y: 2000, heading: Math.PI };
  let result = advance(begin(scene, player), scene, 91);
  assert.equal(enemyOf(result).phase, 'windup');
  const target = clone(enemyOf(result).target), origin = clone(enemyOf(result).attackOrigin);
  result.player = { ...result.player, x: 2500, y: 2400 };
  result = advance(result, scene, 70);
  assert.equal(result.player.health, 100); assert.deepEqual(enemyOf(result).target, target); assert.deepEqual(enemyOf(result).attackOrigin, origin);
  assert.equal(enemyOf(result).phase, 'recovery');
});

test('V242 a strike damages at most once and respects physical cover using the same displayed hit shape', () => {
  const scene = arena(), result = begin(scene, { ...basePlayer, x: 2050, y: 2000 });
  const enemy = enemyOf(result); Object.assign(enemy, { phase: 'strike', phaseTicks: 10, attack: 'claw', heading: 0,
    attackOrigin: { x: 2000, y: 2000 }, target: { x: 2050, y: 2000 }, attackRadius: 125 });
  assert.equal(H.huntShapeContainsV242(H.huntAttackShapeV242(enemy), result.player), true);
  const hit = advance(result, scene, 9); assert.equal(hit.player.health, 86);
  const cover = { ...scene, collision: (p, r, from) => !!from && Math.min(p.x, from.x) < 2025 && Math.max(p.x, from.x) > 2025 };
  const hidden = advance(result, cover, 9); assert.equal(hidden.player.health, 100);
});

test('V242 evasion is edge triggered, costs stamina and sweeps against walls', () => {
  const scene = { ...arena(), collision: (p, r) => p.x + r > 2110 || p.x - r < 100 };
  const start = begin(scene, { ...basePlayer, x: 1900, y: 2300 }), once = advance(start, scene, 1, { dodge: true });
  assert.equal(once.player.x, 2050); assert.equal(once.hunts.invulnerableTicks, 24);
  assert.ok(once.player.energy <= 80.2); const held = advance(once, scene, 100, { dodge: true });
  assert.equal(held.player.x, 2050, 'holding V does not dash again when cooldown expires');
  const next = advance(advance(held, scene, 1), scene, 1, { dodge: true });
  assert.ok(next.player.x <= 2100); assert.equal(scene.collision(next.player, 10), false);
});

test('V242 live and dormant bosses block bodies and swept evasion without trapping an overlapping hunter', () => {
  const scene = arena('world-boss'), start = begin(scene, { ...basePlayer, x: 1800, y: 2000 });
  assert.equal(H.huntBodyCollisionV242(start.hunts, scene.zoneId, { x: 2200, y: 2000 }, 10, start.player), true);
  assert.equal(H.huntBodyCollisionV242(start.hunts, scene.zoneId, { x: 2200, y: 2300 }, 10, { x: 1800, y: 2300 }), false);
  assert.equal(H.huntBodyCollisionV242(start.hunts, scene.zoneId, { x: 2100, y: 2000 }, 10, { x: 2050, y: 2000 }), false, 'escape from overlap is allowed');
  assert.equal(H.huntBodyCollisionV242(start.hunts, scene.zoneId, { x: 2020, y: 2000 }, 10, { x: 2050, y: 2000 }), true, 'moving deeper into overlap is blocked');
  assert.equal(H.huntBodyCollisionV242(start.hunts, scene.zoneId, { x: 1800, y: 2000 }, 10, { x: 2050, y: 2000 }), true, 'escaping cannot tunnel through the opposite side');
  const evasion = advance(start, scene, 1, { dodge: true }); assert.ok(evasion.player.x <= 1840);
});

test('V242 bosses expose recovery weaknesses and cross two real health phases', () => {
  const scene = arena('boss'), beginAt = () => begin(scene, { ...basePlayer, x: 1880, y: 2000 });
  const armored = advance(beginAt(), scene, 1, { ranged: true }), open = beginAt();
  enemyOf(open).phase = 'recovery'; enemyOf(open).phaseTicks = 100;
  const exposed = advance(open, scene, 1, { ranged: true });
  assert.ok(enemyOf(open).hp - enemyOf(exposed).hp > 2 * (enemyOf(beginAt()).hp - enemyOf(armored).hp));
  enemyOf(exposed).hp = enemyOf(exposed).maxHp * .59;
  const phase2 = advance(exposed, scene, 1); assert.equal(enemyOf(phase2).phaseIndex, 2);
  enemyOf(phase2).hp = enemyOf(phase2).maxHp * .29;
  const phase3 = advance(phase2, scene, 1); assert.equal(enemyOf(phase3).phaseIndex, 3);
  assert.ok(phase3.events.some(e => e.action === 'phase'));
});

test('V242 a charge hurts only when its moving body arrives, not along its future telegraph', () => {
  const scene = arena('boss'), start = begin(scene, { ...basePlayer, x: 2400, y: 2000 });
  const enemy = enemyOf(start); Object.assign(enemy, { phase: 'strike', phaseTicks: 24, attack: 'charge', heading: 0,
    attackOrigin: { x: 2000, y: 2000 }, target: { x: 2480, y: 2000 }, attackRadius: 154 });
  const early = advance(start, scene, 1); assert.equal(early.player.health, 100);
  const crossing = advance(early, scene, 20); assert.equal(crossing.player.health, 82);
  assert.ok(enemyOf(crossing).x > 2300);
});

test('V242 a leashed enemy returns and heals only after reaching its home', () => {
  const scene = arena('boss'), start = begin(scene, { ...basePlayer, x: 8000, y: 8000 });
  Object.assign(enemyOf(start), { x: 2400, hp: 100, phase: 'pursuit' });
  const returning = advance(start, scene, 1); assert.equal(enemyOf(returning).phase, 'returning'); assert.equal(enemyOf(returning).hp, 100);
  const home = advance(returning, scene, 260); assert.equal(enemyOf(home).phase, 'idle'); assert.equal(enemyOf(home).hp, enemyOf(home).maxHp);
  assert.equal(home.player.health, 100);
});

test('V242 world boss stays sealed until both named dominants are defeated and uses distinct slam/ring patterns', () => {
  const scene = arena('world-boss'); scene.enemySpawns.push({ id: 'elite-ash-marches-boss', role: 'boss', x: 4000, y: 2000 }, { id: 'elite-ash-marches-giant', role: 'giant', x: 6000, y: 2000 });
  const start = begin(scene, { ...basePlayer, x: 2200, y: 2000, heading: Math.PI });
  const sealed = advance(start, scene, 1, { ranged: true }); assert.equal(enemyOf(sealed).hp, enemyOf(start).maxHp);
  const staged = { ...sealed, hunts: defeated(sealed.hunts, scene.zoneId, ['boss']) };
  assert.equal(enemyOf(advance(staged, scene, 1)).phase, 'sealed');
  const unlocked = advance({ ...staged, hunts: defeated(staged.hunts, scene.zoneId, ['giant']) }, scene, 1);
  assert.equal(enemyOf(unlocked).phase, 'idle'); assert.ok(unlocked.events.some(e => e.action === 'awakened'));
  const engaged = advance(unlocked, scene, 121); assert.equal(enemyOf(engaged).attack, 'ring');
  const ring = H.huntAttackShapeV242(enemyOf(engaged)); assert.equal(ring.kind, 'ring');
  assert.equal(H.huntShapeContainsV242(ring, ring.center, 10), false, 'inner pocket is safe');
});

test('V242 quests require their own floor evidence and are ready before they are returned', () => {
  const upper = cave(), lower = cave('ash-marches', -2);
  let result = begin(upper); result.hunts = defeated(result.hunts, upper.zoneId);
  result.hunts = H.recordHuntFeatureV242(result.hunts, upper.zoneId, upper.zoneId + '-record');
  let views = H.huntContractViewsV242(result.hunts, 'ash-marches');
  assert.equal(views[0].status, 'ready'); assert.equal(views[1].status, 'active');
  result = H.stepHuntsV242(result.hunts, basePlayer, lower, {}, 1);
  result.hunts = defeated(result.hunts, lower.zoneId, ['boss']);
  result.hunts = H.recordHuntFeatureV242(result.hunts, lower.zoneId, lower.zoneId + '-record');
  views = H.huntContractViewsV242(result.hunts, 'ash-marches'); assert.equal(views[1].status, 'ready');
  assert.equal(H.eliteAccessV242(result.hunts.progression, 'ash-marches').allowed, false, 'carried proof has not unlocked a campaign gate');
  assert.equal(H.huntContractViewsV242(result.hunts).length, 30);
});

test('V242 settlement denies carried rewards on rescue/death and deduplicates delivered contracts and named trophies across runs', () => {
  const scene = cave('ash-marches', -2); let hunts = defeated(begin(scene).hunts, scene.zoneId);
  hunts = H.recordHuntFeatureV242(hunts, scene.zoneId, scene.zoneId + '-record');
  for (const context of [{ health: 100, returned: false }, { health: 0, returned: true }]) {
    const lost = H.settleHuntsV242(null, owner, 'lost-run-242', hunts, context);
    assert.equal(lost.honorDelta, 0); assert.equal(lost.marksDelta, 0); assert.deepEqual(lost.trophies, []); assert.deepEqual(lost.state.completedContracts, []);
  }
  const first = H.settleHuntsV242(null, owner, 'safe-run-242', hunts, { health: 80, returned: true });
  assert.ok(first.honorDelta > 0 && first.marksDelta > 0); assert.equal(first.trophies.length, 1);
  assert.ok(first.state.completedContracts.includes('cave-ash-marches-guardian'));
  assert.equal(H.settleHuntsV242(first.state, owner, 'safe-run-242', hunts, { health: 80, returned: true }), null);
  const next = H.settleHuntsV242(first.state, owner, 'next-run-242', hunts, { health: 80, returned: true });
  assert.equal(next.trophies.length, 0); assert.equal(next.marksDelta, 0); assert.equal(next.honorDelta, 3, 'only bounded ordinary quarry can be hunted again');
  assert.deepEqual(next.state.completedContracts, first.state.completedContracts);
  const progress = { ...setup, expeditions: ['ash-marches'], completedContracts: first.state.completedContracts };
  assert.equal(H.eliteAccessV242(progress, 'ash-marches').allowed, true);
  const restored = H.normalizeHuntsCampaignV242(JSON.parse(JSON.stringify(first.state)), owner); assert.deepEqual(restored, first.state);
  assert.equal(H.normalizeHuntsCampaignV242(first.state, 'different-owner'), undefined);
});

test('V242 serialized command replay reconstructs exact HP, phases, cooldowns and quarry evidence', () => {
  const scene = arena(), player = { ...basePlayer, x: 1890, y: 2000 };
  const commands = Array.from({ length: 240 }, (_, tick) => ({ melee: tick % 5 < 3, ranged: tick % 79 === 0, dodge: tick === 190 }));
  const play = source => source.reduce((result, input) => H.stepHuntsV242(result.hunts, result.player, scene, input, result.hunts.tick + 1), begin(scene, player));
  assert.deepEqual(play(JSON.parse(JSON.stringify(commands))), play(commands));
});

test('V242 combat effects belong to a scene and are cleared across a level change or a suspended visit', () => {
  const scene = cave(), shot = advance(begin(scene), scene, 1, { ranged: true });
  assert.ok(shot.hunts.effects.length > 0); assert.ok(shot.hunts.effects.every(effect => effect.zoneId === scene.zoneId));
  const other = cave('ash-marches', -2);
  const changed = H.stepHuntsV242(shot.hunts, basePlayer, other, {}, shot.hunts.tick + 1);
  assert.deepEqual(changed.hunts.effects, []);
  const suspended = H.stepHuntsV242(shot.hunts, basePlayer, scene, {}, shot.hunts.tick + 90);
  assert.deepEqual(suspended.hunts.effects, []);
});

test('V242 failed path requests are throttled instead of recomputed at every step', () => {
  let requests = 0;
  const base = arena(), scene = { ...base,
    collision: (p, r, from) => base.collision(p, r) || !!from && Math.min(p.x, from.x) < 2250 && Math.max(p.x, from.x) > 2250,
    navigate: () => { requests++; return []; } };
  const start = begin(scene, { ...basePlayer, x: 2500, y: 2000 }); enemyOf(start).phase = 'pursuit';
  advance(start, scene, 180); assert.ok(requests <= 3, 'bounded retry after a path cannot be found');
});
