import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';
import { reserveHabitatCampaignV4, RESERVE_HABITAT_CAMPAIGN_RULES_V4 as RULES } from './helpers/reserve-habitat-campaign-v4.mjs';

const source = homeworldSceneSsrV78();
const saves = source.load('app/game/save.ts');
const domain = source.load('app/game/systems/reserveHuntV1.ts');
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const habitat = source.load('app/game/systems/reserveHuntHabitatWorldsV2.ts');
const OWNER = '2026-12-09T15:00:00.000Z', KEY = 'reserve-habitat-campaign-v4';
const CONTEXT = { shipId: 'game-preserve-ship', personalShipAvailable: true };
let serial = 0;

const fixture = (worldId = 'vharuun') => reserveHabitatCampaignV4(source, { worldId, launch: false });
const restored = campaign => campaign.restored();
const proposal = (campaign, payload) => campaign.proposal(payload);
const commit = (campaign, prepared) => campaign.commit(prepared);
const act = (campaign, payload) => campaign.act(payload);
const advance = (campaign, choose, stop, limit) => campaign.advance(choose, stop, limit);

test('quatre mondes : v4 engage habitat3, canopée1, secours1 et dossier médical dans une seule transaction', () => {
  for (const world of worlds.RESERVE_HUNT_WORLDS_V2) {
    const c = fixture(world.id), marks = c.game.save.profile.clanMarks;
    const ids = c.game.save.reserveHuntV1.captives.map(c => c.id), command = act(c, { type: 'launch', ...RULES });
    const field = c.game.save.reserveHuntV1.active;
    assert.equal(field.hybrid.habitat.version, 3); assert.equal(field.hybrid.canopy.version, 1);
    assert.equal(field.hybrid.rescue.version, 1); assert.equal(field.recoveryV1.version, 1);
    assert.equal(c.game.save.reserveHuntV1.lastCommand.terrainRules, 'habitat-v4');
    assert.deepEqual(field.prey.map(prey => prey.id), ids); assert.equal(c.game.save.profile.clanMarks, marks - field.paidCost);
    assert.deepEqual(restored(c).reserveHuntV1.active, field);
    assert.deepEqual(domain.runReserveHuntCommand(c.game.save, command, CONTEXT).update, {});
  }
});

test('les anciens départs gardent leur habitat sans ajout implicite et refusent une conversion forgée', () => {
  for (const [rules, version, canopy] of [
    [{}, undefined, undefined], [{ layout: 'hybrid-v2' }, undefined, undefined],
    [{ layout: 'hybrid-v2', encounterRules: 'tactics-v1' }, undefined, undefined],
    [{ layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v1' }, 1, undefined],
    [{ layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v2' }, 1, 1],
    [{ layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v3' }, 2, 1],
  ]) {
    const c = fixture(); act(c, { type: 'launch', ...rules });
    const field = c.game.save.reserveHuntV1.active, bytes = c.game.storage.getItem(KEY);
    assert.equal(field.hybrid?.habitat?.version, version); assert.equal(field.hybrid?.canopy?.version, canopy);
    assert.equal(field.hybrid?.rescue, undefined); assert.equal(field.recoveryV1, undefined);
    assert.deepEqual(restored(c).reserveHuntV1.active, field);
    if (version) {
      assert.equal(habitat.reserveHuntHabitatSceneForRulesV1('vharuun-landing', version), undefined);
      const forged = structuredClone(c.game.save); forged.reserveHuntV1.active.hybrid.habitat.version = 3;
      assert.equal(saves.writeSaveWithStatus(forged, c.game.storage, KEY).persisted, false);
      assert.equal(c.game.storage.getItem(KEY), bytes);
    }
  }
});

test('v4 refuse les combinaisons incomplètes ; secours et médical restent des choix explicites', () => {
  const c = fixture(), bytes = c.game.storage.getItem(KEY);
  for (const rules of [{ terrainRules: 'habitat-v4' }, { layout: 'hybrid-v2', terrainRules: 'habitat-v4' },
    { ...RULES, encounterRules: 'tactics-v99' }, { ...RULES, terrainRules: 'habitat-v99' }]) {
    const result = domain.runReserveHuntCommand(c.game.save, { type: 'launch', ...rules, ownerCreatedAt: OWNER,
      expectedRevision: c.game.save.reserveHuntV1.revision, commandId: `invalid-habitat-v4:${++serial}` }, CONTEXT);
    assert.equal(result.ok, false); assert.equal(c.game.storage.getItem(KEY), bytes);
  }
  act(c, { type: 'launch', layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v4' });
  const field = c.game.save.reserveHuntV1.active;
  assert.equal(field.hybrid.habitat.version, 3); assert.equal(field.hybrid.canopy.version, 1);
  assert.equal(field.hybrid.rescue, undefined); assert.equal(field.recoveryV1, undefined);
});

test('montée isométrique, refus quota, reprise, arbre latéral et franchissement se jouent sans pose injectée', () => {
  const c = fixture(); act(c, { type: 'launch', ...RULES });
  const pilot = reserveHuntDriverV2(worlds), iso = habitat.reserveHuntHabitatSceneForRulesV1('vharuun-landing', 3);
  const tree = iso.trees[0], perch = iso.perches.find(perch => perch.id === tree.entryPerchId);
  advance(c, () => ({}), field => field.phase === 'hunt', 200);
  advance(c, field => pilot.toward(field, tree), field => Math.hypot(field.player.x - tree.x, field.player.y - tree.y) < 20);
  act(c, { type: 'field-advance', frames: [{}, { interact: true }, ...Array.from({ length: 8 }, () => ({}))] });
  const climbing = c.game.save.reserveHuntV1.active;
  assert.equal(climbing.hybrid.sceneId, iso.sceneId); assert.equal(climbing.hybrid.habitat.actors.player.traversal.kind, 'climb');
  assert(climbing.hybrid.player.z > 0 && climbing.hybrid.player.z < perch.z);
  c.game.save = restored(c); assert.deepEqual(c.game.save.reserveHuntV1.active, climbing);
  const prepared = proposal(c, { type: 'field-advance', frames: Array.from({ length: 9 }, () => ({})) });
  const bytes = c.game.storage.getItem(KEY); c.game.storage.failPrimary = true;
  const refused = saves.writeSaveWithStatus(prepared.candidate, c.game.storage, KEY);
  assert.equal(refused.persisted, false); assert.equal(refused.failure, 'write-failed'); assert.equal(c.game.storage.getItem(KEY), bytes);
  c.game.storage.failPrimary = false; commit(c, prepared);
  assert.deepEqual(domain.runReserveHuntCommand(c.game.save, prepared.command, CONTEXT).update, {});
  advance(c, () => ({}), field => field.hybrid.habitat.actors.player.perchId === perch.id, 180);
  act(c, { type: 'field-advance', frames: [{}, { interact: true }] });
  advance(c, () => ({}), field => field.hybrid.player.grounded && field.hybrid.player.z === 0, 180);
  advance(c, field => pilot.travel(field, 'vharuun-roots'),
    field => field.hybrid.sceneId === 'vharuun-roots' && field.tick - (field.hybrid.transition?.tick ?? 0) >= 18);
  const side = habitat.reserveHuntHabitatSceneForRulesV1('vharuun-roots', 3), sideTree = side.trees[0];
  const sidePerch = side.perches.find(perch => perch.id === sideTree.entryPerchId);
  advance(c, field => pilot.toward(field, sideTree), field => Math.abs(field.player.x - sideTree.x) < 20 && field.hybrid.player.grounded);
  act(c, { type: 'field-advance', frames: [{}, { interact: true }, ...Array.from({ length: 8 }, () => ({}))] });
  assert.equal(c.game.save.reserveHuntV1.active.hybrid.habitat.actors.player.traversal.kind, 'climb');
  let a = c.game.save.reserveHuntV1.active, b = restored(c).reserveHuntV1.active;
  for (let i = 0; i < 10; i++) { a = sim.stepReserveHuntField(a, {}); b = sim.stepReserveHuntField(b, {}); assert.deepEqual(a, b); }
  c.game.save = restored(c);
  advance(c, () => ({}), field => field.hybrid.habitat.actors.player.perchId === sidePerch.id, 180);
  act(c, { type: 'field-advance', frames: [{}, { interact: true }] });
  advance(c, () => ({}), field => field.hybrid.player.grounded && field.hybrid.player.z === 0, 180);
  const health = c.game.save.reserveHuntV1.active.player.hp;
  advance(c, field => pilot.toward(field, { x: 1100, y: 120 }), field => field.player.x >= 1092 && field.hybrid.player.grounded);
  assert.equal(c.game.save.reserveHuntV1.active.hybrid.sceneId, 'vharuun-roots');
  assert.equal(c.game.save.reserveHuntV1.active.player.hp, health, 'le saut franchit la crevasse sans chute ni retour au dernier appui');
  assert.deepEqual(restored(c).reserveHuntV1.active, c.game.save.reserveHuntV1.active);
});

test('import v4 : version inconnue et appui inventé restent refusés sans altérer la campagne', () => {
  const c = fixture(); act(c, { type: 'launch', ...RULES });
  const bytes = c.game.storage.getItem(KEY);
  for (const mutate of [state => { state.version = 99; }, state => { state.extra = true; },
    state => { state.actors.player.perchId = 'vharuun-landing:invented:perch'; }, state => { state.actors = null; }]) {
    const corrupt = JSON.parse(bytes); mutate(corrupt.reserveHuntV1.active.hybrid.habitat);
    let parsed; assert.doesNotThrow(() => { parsed = saves.parseSaveImport(JSON.stringify(corrupt)); });
    assert.equal(parsed.save, null); assert.equal(parsed.failure, 'invalid-save');
  }
  assert.equal(c.game.storage.getItem(KEY), bytes);
});
