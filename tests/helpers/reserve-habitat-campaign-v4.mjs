import assert from 'node:assert/strict';
import { reserveHuntDriverV2 } from './reserve-hunt-driver-v2.mjs';

export const RESERVE_HABITAT_CAMPAIGN_RULES_V4 = { layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v4',
  rescueRules: 'support-rescue-v1', medicalRules: 'recovery-v1' };

/** Only the established Elite rank and starting balance are declared fixtures.
 * Every subsequent acquisition, launch, position and height uses real commands.
 * This helper is independent of node:test; browser recipes can import its played
 * checkpoint and command journal without any live actor injection. */
export function reserveHabitatCampaignV4(source, { worldId = 'vharuun', launch = true, rules = RESERVE_HABITAT_CAMPAIGN_RULES_V4 } = {}) {
  const saves = source.load('app/game/save.ts');
  const domain = source.load('app/game/systems/reserveHuntV1.ts');
  const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
  const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
  const habitat = source.load('app/game/systems/reserveHuntHabitatWorldsV2.ts');
  const owner = '2026-12-09T15:00:00.000Z', key = 'reserve-habitat-campaign-v4';
  const context = { shipId: 'game-preserve-ship', personalShipAvailable: true };
  const initial = saves.defaultSave(owner), values = new Map();
  initial.profile = { ...initial.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  const storage = { failPrimary: false, getItem: key => values.get(key) ?? null,
    removeItem: key => values.delete(key), setItem(name, value) {
      if (name === key && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError');
      values.set(name, value);
    } };
  const written = saves.writeSaveWithStatus(initial, storage, key); assert(written.persisted, written.failure);
  const parsedInitial = saves.parseSaveImport(storage.getItem(key)); assert(parsedInitial.save, parsedInitial.failure);
  const game = { save: parsedInitial.save, storage, key, context, commands: [] };
  let serial = 0;
  function restored() {
    const parsed = saves.parseSaveImport(storage.getItem(key)); assert(parsed.save, parsed.failure); return parsed.save;
  }
  function proposal(payload) {
    const command = { ...payload, ownerCreatedAt: owner, expectedRevision: game.save.reserveHuntV1?.revision ?? 0,
      commandId: `reserve-habitat-v4:${++serial}` };
    const before = JSON.stringify(game.save), result = domain.runReserveHuntCommand(game.save, command, context);
    assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before);
    return { command, candidate: { ...game.save, ...result.update } };
  }
  function commit(prepared) {
    const written = saves.writeSaveWithStatus(prepared.candidate, storage, key); assert(written.persisted, written.failure);
    game.save = written.save; game.commands.push(prepared.command);
    assert.deepEqual(restored().reserveHuntV1, game.save.reserveHuntV1);
    return prepared.command;
  }
  function act(payload) { return commit(proposal(payload)); }
  function advance(choose, stop, limit = 3000, batch = 120) {
    let count = 0;
    while (!stop(game.save.reserveHuntV1.active) && count < limit) {
      let predicted = game.save.reserveHuntV1.active; const frames = [];
      while (frames.length < batch && count < limit && !stop(predicted) && !['returned', 'incapacitated'].includes(predicted.phase)) {
        const input = choose(predicted); frames.push(input); predicted = sim.stepReserveHuntField(predicted, input); count++;
        assert(sim.reserveHuntFieldValidV1(predicted), `snapshot valide au tick ${predicted.tick}`);
      }
      assert(frames.length, 'la chasse reste active avant le point de contrôle');
      act({ type: 'field-advance', frames });
      assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'le writer rejoue le déplacement physique exact');
    }
    const field = game.save.reserveHuntV1.active;
    assert(stop(field), `objectif en ${limit} ticks : ${JSON.stringify({ scene: field.hybrid?.sceneId, player: field.player,
      motion: field.hybrid?.player, habitat: field.hybrid?.habitat?.actors.player, event: field.lastEvent })}`);
  }
  const offer = domain.getReserveHuntView(game.save, context).offers.find(offer => offer.definitionId === 'sere-voss');
  act({ type: 'buy', offerId: offer.id });
  act({ type: 'configure', draft: { ...game.save.reserveHuntV1.draft, worldId,
    preyIds: game.save.reserveHuntV1.captives.map(c => c.id), doctrine: 'rogue',
    dropZoneId: 'far', preyArmament: 'disarmed', headStartSeconds: 0 } });
  if (launch) act({ type: 'launch', ...rules });
  return { game, act, proposal, commit, advance, restored, pilot: reserveHuntDriverV2(worlds), saves, domain, sim, worlds, habitat };
}
