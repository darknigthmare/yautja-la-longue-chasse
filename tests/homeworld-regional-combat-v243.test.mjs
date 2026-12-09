import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const H = loader.load('app/game/systems/homeworldHuntsV242.ts');
const R = loader.load('app/game/systems/homeworldRegionalCombatV243.ts');
const regions = loader.load('app/game/systems/homeworldRegionsV68.ts').HOMEWORLD_REGION_IDS_V68;
const setup = { rankId: 'elite', expeditions: [], completedContracts: [] };
const clone = value => JSON.parse(JSON.stringify(value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function scene(region = 'ash-marches', role = 'boss', regional = true) {
  return { zoneId: 'elite-' + region, region, kind: 'elite', level: 0, width: 8000, height: 8000, spawn: { x: 650, y: 900 },
    ...(regional ? { regionalCombatVersion: 243 } : {}), enemySpawns: [{ id: `elite-${region}-${role}`, role, x: 2000, y: 2000 }],
    collision: (p, r) => p.x < r || p.y < r || p.x > 8000 - r || p.y > 8000 - r };
}
function begin(definition, player = { x: 2180, y: 2000, heading: Math.PI, health: 100, energy: 100 }) {
  return H.stepHuntsV242(H.createHuntsV242(setup), player, definition, {}, 0);
}
const enemy = result => result.hunts.zones[result.hunts.activeZoneId].enemies[0];
function advance(result, definition, steps = 1, input = {}) {
  for (let i = 0; i < steps; i++) result = H.stepHuntsV242(result.hunts, result.player, definition, input, result.hunts.tick + 1);
  return result;
}
function arm(definition, serial = 0, player) {
  const result = begin(definition, player);
  Object.assign(enemy(result), { phase: 'pursuit', attackSerial: serial, cooldown: 0 });
  result.hunts.zones[definition.zoneId].enteredTick = -100;
  return advance(result, definition);
}
function afterAttack(definition, serial = 0) {
  let result = arm(definition, serial);
  result = advance(result, definition, enemy(result).phaseTicks);
  assert.equal(enemy(result).phase, 'strike');
  // The pending attack has already been resolved in this boundary fixture; this
  // isolates secondary danger from the primary strike's health loss.
  enemy(result).strikeHit = true;
  result = advance(result, definition, enemy(result).phaseTicks);
  assert.equal(enemy(result).phase, 'recovery'); return result;
}
function onlyHazards(result) {
  const next = clone(result);
  for (const foe of next.hunts.zones[next.hunts.activeZoneId].enemies) { foe.hp = 0; foe.phase = 'down'; }
  return next;
}

test('V243 is opt-in and forty historical V242 simulations retain the exact published digest', () => {
  const finals = [];
  for (const region of regions) for (const role of ['guard', 'boss', 'giant', 'world-boss']) {
    const definition = scene(region, role, false); let result = begin(definition);
    if (role === 'world-boss') enemy(result).phase = 'idle';
    for (let tick = 1; tick <= 900; tick++) {
      const a = tick / 180;
      result = H.stepHuntsV242(result.hunts, { ...result.player, x: 2000 + Math.cos(a) * 180,
        y: 2000 + Math.sin(a) * 180, heading: a + Math.PI }, definition,
      { melee: tick % 70 < 50, ranged: tick % 97 < 40, dodge: tick % 180 === 40 }, tick);
      if (tick === 450) result = clone(result);
    }
    assert.equal(result.hunts.regionalCombatV243, undefined);
    assert.equal(result.hunts.zones[definition.zoneId].regionalCombatV243, undefined);
    assert.equal(enemy(result).regionalCombatV243, undefined); finals.push(result);
  }
  // Computed directly from a0e77c02ed21a599507cff53513590557b055197's source,
  // not from the implementation under test. Forty 900-step complete snapshots.
  assert.equal(createHash('sha256').update(JSON.stringify(finals)).digest('hex'), 'e572bff13bac04233767e503b8657348dbcc9c90b5f32e68fbe19a3419a3ce24');
});

test('V243 ten biome profiles drive actual attack cycles and disclose a counter', () => {
  const signatures = new Set();
  for (const region of regions) {
    const profile = R.regionalCombatProfileV243(region); assert.ok(profile.counter.length > 40); assert.ok(Object.isFrozen(profile));
    signatures.add(JSON.stringify([profile.cycles, profile.windupBonus, profile.chargeExtra, profile.guard, profile.hazard]));
    for (const role of ['guard', 'boss', 'giant']) {
      const cycle = role === 'guard' ? profile.guardCycle : profile.cycles;
      for (let serial = 0; serial < cycle.length + 1; serial++) {
        const definition = scene(region, role), result = arm(definition, serial, { x: 2100, y: 2000, heading: Math.PI, health: 100, energy: 100 });
        assert.equal(enemy(result).phase, 'windup'); assert.equal(enemy(result).attack, cycle[serial % cycle.length]);
        assert.equal(enemy(result).phaseTicks, enemy(result).regionalCombatV243.windupTotal);
      }
    }
  }
  assert.equal(signatures.size, 10);
});

test('V243 offensive commitment separates simultaneous X+C while V242 keeps its original combo', () => {
  const old = scene('ash-marches', 'guard', false), fresh = scene('ash-marches', 'guard');
  const player = { x: 2100, y: 2000, heading: Math.PI, health: 100, energy: 100 };
  const legacy = advance(begin(old, player), old, 1, { melee: true, ranged: true });
  assert.equal(enemy(legacy).hp, 86); assert.equal(legacy.player.energy, 88);
  let next = advance(begin(fresh, player), fresh, 1, { melee: true, ranged: true });
  assert.equal(enemy(next).hp, 144); assert.equal(next.player.energy, 100); assert.equal(next.hunts.rangedCooldown, 0);
  next = advance(next, fresh, 17, { melee: true, ranged: true }); assert.equal(enemy(next).hp, 144);
  next = advance(next, fresh, 1, { melee: true, ranged: true }); assert.equal(enemy(next).hp, 86); assert.ok(next.player.energy < 89);
  assert.equal(next.hunts.regionalCombatV243.attackCommitTicks, 18);
});

test('V243 glass charges overshoot farther, stop at a wall and expose a longer recovery', () => {
  const old = scene('glass-desert', 'boss', false), fresh = scene('glass-desert');
  const player = { x: 2200, y: 2000, heading: Math.PI, health: 100, energy: 100 };
  const legacy = arm(old, 1, player), extended = arm(fresh, 0, player);
  assert.equal(enemy(legacy).attack, 'charge'); assert.equal(enemy(extended).attack, 'charge');
  assert.ok(distance(enemy(extended).target, enemy(extended).attackOrigin) > distance(enemy(legacy).target, enemy(legacy).attackOrigin) + 200);
  assert.ok(enemy(extended).regionalCombatV243.recoveryTotal >= H.HUNT_ROLE_STATS_V242.boss.recovery + 80);
  const blocked = { ...fresh, collision: (p, r, from) => fresh.collision(p, r) || p.x + r >= 2300 || !!from && Math.min(p.x, from.x) < 2300 && Math.max(p.x, from.x) > 2300 };
  const limited = arm(blocked, 0, player); assert.ok(enemy(limited).target.x + enemy(limited).radius < 2300);
  const warned = H.huntAttackShapeV242(enemy(limited));
  const end = advance(limited, blocked, enemy(limited).phaseTicks + 35);
  assert.equal(enemy(end).phase, 'recovery'); assert.ok(enemy(end).x + enemy(end).radius < 2300);
  assert.deepEqual(H.huntAttackShapeV242(enemy(end)), warned, 'telegraph geometry stays fixed throughout the charge');
});

test('V243 directional armor is visible, can be flanked, and opens during recovery', () => {
  const definition = scene('first-city-ruins');
  const strike = (x, phase) => {
    const start = begin(definition, { x, y: 2000, heading: x > 2000 ? Math.PI : 0, health: 100, energy: 100 });
    Object.assign(enemy(start), { heading: 0, phase, phaseTicks: 150 });
    const shape = R.regionalGuardShapeV243(enemy(start));
    if (phase === 'recovery') assert.equal(shape, null); else assert.equal(shape.kind, 'cone');
    return advance(start, definition, 1, { melee: true });
  };
  const front = strike(2120, 'windup'), flank = strike(1880, 'windup'), open = strike(2120, 'recovery');
  const hp = H.HUNT_ROLE_STATS_V242.boss.eliteHp;
  assert.equal(hp - enemy(front).hp, 16); assert.equal(hp - enemy(flank).hp, 51); assert.equal(hp - enemy(open).hp, 78);
  assert.ok(front.events.some(event => event.text.includes('garde frontale')));
  assert.ok(flank.events.some(event => event.text.includes('flanc exposé')));
});

test('V243 storm echo is announced after the primary attack, hits once and can be walked clear', () => {
  const definition = scene('storm-chain'), start = onlyHazards(afterAttack(definition));
  const hazard = R.regionalHazardsV243(start.hunts, definition.zoneId)[0];
  assert.equal(hazard.kind, 'echo'); assert.equal(hazard.phase, 'warning'); assert.equal(hazard.shape.kind, 'disc');
  const announced = advance(start, definition, hazard.warningTicks); assert.equal(announced.player.health, 100);
  assert.equal(R.regionalHazardsV243(announced.hunts, definition.zoneId)[0].phase, 'active');
  const hit = advance(announced, definition, 12); assert.equal(hit.player.health, 100 - hazard.damage);
  assert.deepEqual(R.regionalHazardsV243(hit.hunts, definition.zoneId), []);
  const escaped = { ...start, player: { ...start.player, x: 3000, y: 2500 } };
  assert.equal(advance(escaped, definition, hazard.warningTicks + hazard.activeTicks).player.health, 100);
});

test('V243 coastal second wave has a larger announced annulus with its own safe center', () => {
  const definition = scene('leviathan-coast'), start = afterAttack(definition), foe = enemy(start);
  const primary = H.huntAttackShapeV242(foe), hazard = R.regionalHazardsV243(start.hunts, definition.zoneId)[0];
  assert.equal(primary.kind, 'ring'); assert.equal(hazard.shape.kind, 'ring');
  assert.equal(hazard.shape.innerRadius, primary.innerRadius + 80); assert.equal(hazard.shape.outerRadius, primary.outerRadius + 120);
  assert.equal(H.huntShapeContainsV242(hazard.shape, hazard.shape.center), false);
  assert.equal(H.huntShapeContainsV242(hazard.shape, { x: hazard.shape.center.x + primary.outerRadius + 60, y: hazard.shape.center.y }), true);
  assert.equal(hazard.warningTicks, 72);
});

test('V243 persistent pools survive source death, pulse at bounded intervals and honor cover', () => {
  const definition = scene('luminous-marshes'), start = onlyHazards(afterAttack(definition));
  const hazard = R.regionalHazardsV243(start.hunts, definition.zoneId)[0];
  assert.equal(hazard.kind, 'pool');
  assert.ok(R.regionalHazardAtV243(start.hunts, definition.zoneId, start.player, definition.collision));
  const cover = { ...definition, collision: (p, r, from) => definition.collision(p, r) || !!from && Math.min(p.x, from.x) < 2090 && Math.max(p.x, from.x) > 2090 };
  assert.equal(R.regionalHazardAtV243(start.hunts, definition.zoneId, start.player, cover.collision), null);
  const hidden = advance(start, cover, hazard.warningTicks + hazard.activeTicks); assert.equal(hidden.player.health, 100);
  const standing = advance(start, definition, hazard.warningTicks + hazard.activeTicks);
  assert.equal(standing.player.health, 76, 'six pulses of four damage, no every-frame damage');
  assert.deepEqual(R.regionalHazardsV243(standing.hunts, definition.zoneId), []);
});

test('V243 hazards pause between levels, preserve immutable snapshots and resume by local steps', () => {
  const first = scene('ash-marches'), start = afterAttack(first), before = JSON.stringify(start);
  const other = scene('cold-crown'); let away = H.stepHuntsV242(start.hunts, start.player, other, {}, start.hunts.tick + 1);
  away = advance(away, other, 150);
  assert.deepEqual(away.hunts.zones[first.zoneId], start.hunts.zones[first.zoneId]); assert.equal(JSON.stringify(start), before);
  const back = H.stepHuntsV242(away.hunts, start.player, first, {}, away.hunts.tick + 1);
  assert.equal(R.regionalHazardsV243(back.hunts, first.zoneId)[0].remaining, R.regionalHazardsV243(start.hunts, first.zoneId)[0].remaining - 1);
});

test('V243 hazard creation caps sources and total count, while overlapping pools share a damage interval', () => {
  const definition = scene('thermal-caves');
  definition.enemySpawns = Array.from({ length: 14 }, (_, i) => ({ id: 'elite-thermal-caves-source-' + i, role: 'boss', x: 1900 + i * 10, y: 2000 }));
  const start = begin(definition, { x: 2150, y: 2000, heading: Math.PI, health: 100, energy: 100 });
  for (const foe of start.hunts.zones[definition.zoneId].enemies) Object.assign(foe, { phase: 'strike', phaseTicks: 1, strikeHit: true,
    attack: 'slam', target: { x: 2150, y: 2000 }, attackOrigin: { x: foe.x, y: foe.y }, attackRadius: 164 });
  const capped = advance(start, definition);
  assert.equal(R.regionalHazardsV243(capped.hunts, definition.zoneId).length, 12);
  const repeated = clone(capped);
  Object.assign(enemy(repeated), { phase: 'strike', phaseTicks: 1, strikeHit: true });
  const again = advance(repeated, definition); assert.equal(R.regionalHazardsV243(again.hunts, definition.zoneId).length, 12);
  assert.equal(R.regionalHazardsV243(again.hunts, definition.zoneId).filter(hazard => hazard.enemyId === enemy(again).id).length, 1);
  const standing = advance(onlyHazards(capped), definition, 61);
  assert.equal(standing.player.health, 95, 'twelve simultaneous pools cannot deal twelve hits in one step');
});

test('V243 every hazard uses the same public shape and evasion protection as primary attacks', () => {
  for (const region of regions) {
    const profile = R.regionalCombatProfileV243(region); if (!profile.hazard) continue;
    const definition = scene(region), serial = profile.cycles.indexOf(profile.hazard.on);
    const start = onlyHazards(afterAttack(definition, serial));
    const hazard = R.regionalHazardsV243(start.hunts, definition.zoneId)[0]; assert.ok(hazard, region);
    for (const point of [{ x: 2000, y: 2000 }, { x: 2180, y: 2000 }, { x: 2500, y: 2150 }])
      assert.equal(!!R.regionalHazardAtV243(start.hunts, definition.zoneId, point, definition.collision), H.huntShapeContainsV242(hazard.shape, point), region);
    const active = advance(start, definition, hazard.warningTicks); active.hunts.invulnerableTicks = 20;
    const protectedStep = advance(active, definition); assert.equal(protectedStep.player.health, active.player.health);
  }
});

test('V243 JSON checkpoint replay reproduces counters, danger lifetime, combat outcome and commitment', () => {
  const definition = scene('luminous-marshes');
  const run = split => {
    let result = arm(definition);
    for (let tick = 1; tick <= 700; tick++) {
      result = advance(result, definition, 1, { melee: tick % 80 < 40, ranged: tick % 160 > 130, dodge: tick % 185 === 6 });
      if (tick === split) result = clone(result);
    }
    return result;
  };
  assert.deepEqual(run(320), run(-1));
});
