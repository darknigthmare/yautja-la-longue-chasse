import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1, RESERVE_INTAKE_RULES_V1 } from './helpers/reserve-intake-campaign-v1.mjs';
const source = homeworldSceneSsrV78();
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const hybrid = source.load('app/game/systems/reserveHuntSimulationV2.ts');
const deployment = source.load('app/game/systems/reserveHuntDeploymentV1.ts');
const { enableReserveHuntTacticsV1 } = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const { enableReserveHuntHabitatV1 } = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const { enableReserveHuntCanopyV1 } = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const { enableReserveHuntRescueV1 } = source.load('app/game/systems/reserveHuntRescueV1.ts');
const owner = '2026-12-09T18:00:00.000Z';
const loadout = { armorId: 'hunter', weaponIds: ['wristblades', 'plasma-caster'], gearIds: ['netgun', 'motion-sensor'] };
/** Simulation fixtures use real factories. They do not claim campaign acquisition. */
function fixture(headStartSeconds = 0, wild = false, enabled = true, count = 3, worldId = 'vharuun') {
  const prey = Array.from({ length: wild ? 1 : count }, (_, i) => ({ id: wild ? `native:reserve:${owner}:1:hound-obsidian` : `fixture:${i}`,
    definitionId: wild ? 'hound-obsidian' : ['sere-voss', 'ghost-amber', 'cryo-slate'][i % 3], source: wild ? 'wild' : 'stasis' }));
  const draft = { ...domain.createReserveHuntV1(owner).draft, worldId, headStartSeconds, preyIds: wild ? [] : prey.map(p => p.id),
    source: wild ? 'wild' : 'stasis', dropZoneId: 'far', allyIds: ['karhek'], houndId: 'fixture-hound' };
  const basic = sim.createReserveHuntFieldV1({ runId: `reserve:${owner}:1`, shipId: 'game-preserve-ship', draft,
    loadout, paidCost: 124, launchRevision: 1, prey,
    supports: [{ id: 'karhek', name: 'Ka’rhek', kind: 'acolyte', maxHealth: 100 }, { id: 'fixture-hound', name: 'Chien engagé', kind: 'hound', maxHealth: 90 }] });
  const field = enableReserveHuntRescueV1(enableReserveHuntCanopyV1(enableReserveHuntHabitatV1(enableReserveHuntTacticsV1(hybrid.upgradeReserveHuntFieldV2(basic)), 3)));
  return enabled ? deployment.enableReserveHuntDeploymentV1(field) : field;
}
function advance(field, tick, input = {}) {
  while (field.tick < tick) {
    field = sim.stepReserveHuntField(field, input);
    assert(sim.reserveHuntFieldValidV1(field), `valid physical deployment at tick ${field.tick}`);
  }
  return field;
}
test('one frozen manifest contains the actual individuals, support roster and existing loadout, with each transport phase', () => {
  const field = fixture(), before = JSON.stringify(field), d = field.deploymentV1;
  assert(sim.reserveHuntFieldValidV1(field));
  assert.equal(new Set(d.events.map(e => e.id)).size, d.events.length);
  assert.deepEqual(d.events.filter(e => e.kind === 'prey').map(e => e.id), field.prey.map(p => p.id));
  assert.deepEqual(d.events.filter(e => e.kind === 'support').map(e => e.id), field.supports.map(p => p.id));
  assert.deepEqual(d.loadout, { equipment: 'standard', weaponIds: loadout.weaponIds, gearIds: loadout.gearIds });
  for (const event of d.events) {
    assert(event.releaseTick < event.openTick && event.openTick < event.landTick && event.landTick < event.readyTick);
    assert.equal(deployment.reserveHuntDeploymentHeightV1(event, event.releaseTick), 480);
    assert(deployment.reserveHuntDeploymentHeightV1(event, event.openTick) > 0);
    assert.equal(deployment.reserveHuntDeploymentHeightV1(event, event.landTick), 0);
    for (let tick = event.releaseTick + 1; tick <= event.landTick; tick++)
      assert(deployment.reserveHuntDeploymentHeightV1(event, tick) <= deployment.reserveHuntDeploymentHeightV1(event, tick - 1));
  }
  assert.equal(JSON.stringify(field), before, 'readouts and measurements cannot consume or move a body');
});
test('zero, fifteen and sixty seconds show all stages and simulate exactly the same world when skipped', () => {
  for (const seconds of [0, 15, 60]) {
    const field = fixture(seconds, false, true, 8), manifest = field.deploymentV1;
    const cargo = manifest.events.find(e => e.kind === 'cargo'), hunter = manifest.events.find(e => e.kind === 'player');
    assert.equal(cargo.releaseTick, manifest.preyReadyTick + seconds * 30);
    assert(cargo.releaseTick < hunter.releaseTick && manifest.readyTick < 2400);
    const continuous = advance(field, manifest.readyTick);
    const skipped = hybrid.skipReserveHuntDeploymentV1(field);
    assert.deepEqual(skipped, continuous, 'skip plays the same neutral-input source ticks');
    assert.equal(skipped.phase, 'hunt'); assert.equal(skipped.player.hp, field.player.hp);
    assert.deepEqual(skipped.loadout, field.loadout);
    assert.equal(skipped.paidCost, field.paidCost);
    assert.equal(skipped.prey.length, field.prey.length);
    assert.throws(() => hybrid.skipReserveHuntDeploymentV1(skipped), 'skip is no longer an available field mutation');
  }
});
test('held combat, motion and rescue controls cannot affect the descent or its handoff tick', () => {
  const field = fixture(15), dirty = { move: 1, moveY: 1, attack: 'lethal', capture: true, extract: true,
    jump: true, interact: true, cloak: true, mount: true, scan: true, dodge: true, order: 'track', rescue: true, dive: 'lethal' };
  const quiet = advance(field, field.deploymentV1.readyTick);
  const held = advance(field, field.deploymentV1.readyTick, dirty);
  assert.deepEqual(held, quiet);
  assert.equal(held.honorIncidents, 0); assert.equal(held.player.cooldown, 0);
  assert(held.supports.every((s, i) => s.hp === field.supports[i].hp));
});
test('wild fauna is already on the ground, legacy sessions keep their own clocks and opt-in is closed after launch', () => {
  const wild = fixture(0, true), old = fixture(0, false, false);
  assert.equal(wild.deploymentV1.events.filter(e => e.kind === 'prey').length, 0);
  assert.equal(wild.prey[0].status, 'active'); assert.equal(wild.prey[0].landTick, 0);
  assert.equal(old.player.landTick, 120); assert.equal(old.deploymentV1, undefined);
  assert.throws(() => hybrid.skipReserveHuntDeploymentV1(old));
  const next = sim.stepReserveHuntField(old, {});
  assert.throws(() => deployment.enableReserveHuntDeploymentV1(next));
  assert.equal(advance(old, 120).phase, 'hunt');
});
test('imports reject changed clocks, cargo, identities, locations and future deployment payloads', () => {
  const field = fixture();
  const mutations = [f => f.deploymentV1.version++, f => f.deploymentV1.events.pop(),
    f => f.deploymentV1.events[0].id = 'another-body', f => f.deploymentV1.events[0].landTick++,
    f => f.deploymentV1.events[0].x += 10, f => f.deploymentV1.loadout.weaponIds.reverse(),
    f => f.deploymentV1.readyTick--, f => f.player.landTick--, f => f.hybrid.player.z = 0,
    f => f.deploymentV1.extra = true, f => delete f.hybrid, f => f.deploymentV1 = null];
  for (const mutate of mutations) { const forged = structuredClone(field); mutate(forged); assert.equal(sim.reserveHuntFieldValidV1(forged), false); }
  assert.deepEqual(JSON.parse(JSON.stringify(field)), field);
});
test('all four Reserve worlds use their actual scene anchors and valid collision ground at the handoff', () => {
  const worlds = qaWorlds();
  for (const world of worlds) {
    const field = fixture(0, false, true, 3, world.id);
    assert(sim.reserveHuntFieldValidV1(field), world.id);
    const ready = advance(field, field.deploymentV1.readyTick);
    const player = ready.deploymentV1.events.find(e => e.id === 'player');
    assert.equal(ready.hybrid.sceneId, player.sceneId); assert.equal(ready.player.x, player.x); assert.equal(ready.player.y, player.y);
    assert.equal(ready.hybrid.player.z, 0); assert.equal(ready.hybrid.player.grounded, true);
  }
});
function qaWorlds() { return source.load('app/game/systems/reserveHuntCatalogueV1.ts').RESERVE_HUNT_WORLDS_V1; }
test('a real admitted capture launches, reloads and retries the exact skip after quota/readback refusal without charging twice', () => {
  const c = reserveIntakeCampaignV1(source); const id = c.capture(); c.commit(c.admissionProposal());
  c.launch(id, 'vharuun', { ...RESERVE_INTAKE_RULES_V1, deploymentRules: 'airdrop-v1' });
  const marks = c.game.save.profile.clanMarks, run = c.game.save.reserveHuntV1.active;
  assert.deepEqual(c.restored().reserveHuntV1.active, run);
  const proposal = c.reserveProposal({ type: 'deployment-skip' });
  c.game.storage.failPrimary = true;
  const failed = c.saves.writeSaveWithStatus(proposal.candidate, c.game.storage, c.game.key);
  assert.equal(failed.persisted, false); assert.deepEqual(c.restored().reserveHuntV1.active, run);
  c.game.storage.failPrimary = false; c.game.storage.failNextReadback = true;
  const ambiguous = c.saves.writeSaveWithStatus(proposal.candidate, c.game.storage, c.game.key);
  assert.equal(ambiguous.persisted, false);
  const reconciled = c.saves.reconcileSaveWrite(ambiguous, c.game.save.createdAt, c.game.storage, c.game.key);
  assert.equal(reconciled.status, 'confirmed'); c.game.save = reconciled.save;
  assert.deepEqual(c.domain.runReserveHuntCommand(c.game.save, proposal.command).update, {});
  assert.deepEqual(c.game.save.reserveHuntV1.active, hybrid.skipReserveHuntDeploymentV1(run));
  assert.equal(c.game.save.profile.clanMarks, marks);
  assert.equal(c.game.save.reserveHuntV1.captives.filter(c => c.id === id).length, 1);
});
