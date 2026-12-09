import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveRescueCampaignV1, playReserveRescueInjuryV1 } from './helpers/reserve-rescue-campaign-v1.mjs';

const source = homeworldSceneSsrV78();
const rescue = source.load('app/game/systems/reserveHuntRescueV1.ts');

test('secours et habitat-v3 sont explicites, compatibles et engagés une seule fois', () => {
  for (const terrainRules of ['habitat-v2', 'habitat-v3']) {
    const c = reserveRescueCampaignV1(source, { terrainRules });
    const state = c.game.save.reserveHuntV1, field = state.active;
    assert.equal(field.hybrid.habitat.version, terrainRules === 'habitat-v3' ? 2 : 1);
    assert.equal(field.hybrid.canopy.version, 1); assert.equal(field.hybrid.rescue.version, 1);
    assert.equal(state.lastCommand.rescueRules, 'support-rescue-v1');
    const repeated = c.domain.runReserveHuntCommand(c.game.save, state.lastCommand, c.game.context);
    assert(repeated.ok); assert.deepEqual(repeated.update, {});
  }
  const c = reserveRescueCampaignV1(source, { rescue: false, terrainRules: 'habitat-v2' });
  const original = JSON.stringify(c.game.save), bytes = c.game.storage.getItem(c.game.key);
  assert.equal(c.game.save.reserveHuntV1.active.hybrid.rescue, undefined);
  for (const value of [true, false]) {
    const command = { type: 'field-advance', ownerCreatedAt: c.game.save.createdAt, expectedRevision: c.game.save.reserveHuntV1.revision,
      commandId: `legacy-rescue:${value}`, frames: [{ rescue: value }] };
    const result = c.domain.runReserveHuntCommand(c.game.save, command, c.game.context);
    assert.equal(result.ok, false); assert.match(result.message, /règles de retour/);
  }
  const forged = structuredClone(c.game.save); forged.reserveHuntV1.active = rescue.enableReserveHuntRescueV1(forged.reserveHuntV1.active);
  assert.equal(c.saves.writeSaveWithStatus(forged, c.game.storage, c.game.key).persisted, false);
  assert.equal(JSON.stringify(c.game.save), original); assert.equal(c.game.storage.getItem(c.game.key), bytes);
});

test('lancements non compatibles et état de secours importé corrompu sont refusés', () => {
  const c = reserveRescueCampaignV1(source), snapshot = c.game.save, originalBytes = c.game.storage.getItem(c.game.key);
  for (const rules of [{ rescueRules: 'support-rescue-v1' }, { layout: 'hybrid-v2', rescueRules: 'support-rescue-v1' },
    { layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v1', rescueRules: 'support-rescue-v1' },
    { layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v3', rescueRules: 'support-rescue-v2' }]) {
    const command = { type: 'launch', ...rules, ownerCreatedAt: snapshot.createdAt, expectedRevision: snapshot.reserveHuntV1.revision, commandId: 'invalid-rescue-launch' };
    assert.equal(c.domain.runReserveHuntCommand(snapshot, command, c.game.context).ok, false);
  }
  for (const mutate of [state => { state.version = 2; }, state => { state.attempt = {}; }, state => { state.stabilizedIds = ['unknown']; },
    state => { state.awaitRelease = true; }, state => { state.stabilizedIds = null; }]) {
    const value = JSON.parse(originalBytes); mutate(value.reserveHuntV1.active.hybrid.rescue);
    let parsed; assert.doesNotThrow(() => { parsed = c.saves.parseSaveImport(JSON.stringify(value)); }); assert.equal(parsed.save, null);
  }
  assert.equal(c.game.storage.getItem(c.game.key), originalBytes);
});

test('blessure réelle, interruption, reprise, refus atomique, stabilisation et retour du même acolyte', () => {
  const c = reserveRescueCampaignV1(source); playReserveRescueInjuryV1(c);
  const field = c.game.save.reserveHuntV1.active, id = field.supports[0].id;
  assert.equal(field.supports[0].status, 'down'); assert.equal(field.supports[0].hp, 0); assert.equal(field.player.hp, 100);
  assert.equal(field.prey[0].status, 'captured'); assert(rescue.reserveHuntRescueReadoutV1(field).canRescue);
  const balance = c.game.save.profile.clanMarks, honor = c.game.save.profile.honor;
  c.act({ type: 'field-advance', frames: Array.from({ length: 20 }, () => ({ rescue: true, interact: true })) });
  assert.equal(c.game.save.reserveHuntV1.active.hybrid.rescue.attempt.progress, 20);
  c.act({ type: 'field-advance', frames: [{ move: 1, rescue: true, interact: true }] });
  assert.equal(c.game.save.reserveHuntV1.active.hybrid.rescue.attempt, null); assert.equal(c.game.save.reserveHuntV1.active.supports[0].hp, 0);
  c.act({ type: 'field-advance', frames: Array.from({ length: 29 }, () => ({ rescue: true, interact: true })) });
  const restored = c.saves.parseSaveImport(c.game.storage.getItem(c.game.key)); assert(restored.save, restored.failure);
  assert.equal(restored.save.reserveHuntV1.active.hybrid.rescue.attempt.progress, 29);
  c.game.save = restored.save;
  c.act({ type: 'field-advance', frames: Array.from({ length: 30 }, () => ({ rescue: true, interact: true })) });
  assert.equal(c.game.save.reserveHuntV1.active.hybrid.rescue.attempt.progress, 59);
  const finalFrame = c.prepare({ type: 'field-advance', frames: [{ rescue: true, interact: true, capture: true, extract: true }] });
  const previousBytes = c.game.storage.getItem(c.game.key);
  c.game.storage.failPrimary = true;
  const refused = c.saves.writeSaveWithStatus(finalFrame.candidate, c.game.storage, c.game.key);
  assert.equal(refused.persisted, false); assert.equal(refused.failure, 'write-failed'); assert.equal(c.game.storage.getItem(c.game.key), previousBytes);
  assert.equal(c.saves.parseSaveImport(previousBytes).save.reserveHuntV1.active.supports[0].hp, 0);
  c.game.storage.failPrimary = false; c.commit(finalFrame);
  const rescued = c.game.save.reserveHuntV1.active;
  assert.equal(rescued.supports[0].hp, 20); assert.equal(rescued.supports[0].status, 'active'); assert.deepEqual(rescued.hybrid.rescue.stabilizedIds, [id]);
  assert.deepEqual(c.domain.runReserveHuntCommand(c.game.save, finalFrame.command, c.game.context).update, {});
  const bytes = c.game.storage.getItem(c.game.key), healed = structuredClone(c.game.save);
  healed.reserveHuntV1.active.supports[0].hp = healed.reserveHuntV1.active.supports[0].maxHealth;
  assert.equal(c.saves.writeSaveWithStatus(healed, c.game.storage, c.game.key).persisted, false);
  assert.equal(c.game.storage.getItem(c.game.key), bytes);
  c.act({ type: 'field-advance', frames: Array.from({ length: 60 }, () => ({ rescue: true, interact: true, capture: true, extract: true })) });
  assert.equal(c.game.save.reserveHuntV1.active.phase, 'hunt'); assert.equal(c.game.save.reserveHuntV1.active.supports[0].status, 'extracted');
  c.act({ type: 'field-advance', frames: [{}] });
  const world = c.worlds.reserveHuntWorldV2('vharuun');
  c.advance(field => ({ ...c.pilot.toward(field, world.extraction), extract: true }), field => field.phase === 'returned', 300);
  const result = c.game.save.reserveHuntV1;
  assert.equal(c.game.save.expeditionRoster.members.find(member => member.id === id).availability, 'recovering');
  assert.deepEqual(result.history[0].missingAllyIds, []); assert.deepEqual(result.history[0].injuredSupportIds, [id]);
  assert.deepEqual(result.history[0].capturedIds, [result.active.prey[0].id]);
  assert.equal(c.game.save.profile.clanMarks, balance); assert.equal(c.game.save.profile.honor, honor);
  const terminalCommand = result.lastCommand;
  assert.deepEqual(c.domain.runReserveHuntCommand(c.game.save, terminalCommand, c.game.context).update, {});
  c.act({ type: 'archive' }); assert.equal(c.game.save.reserveHuntV1.active, null); assert.equal(c.game.save.reserveHuntV1.history.length, 1);
});
