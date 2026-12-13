import assert from 'node:assert/strict';
import { reserveHuntDriverV2 } from './reserve-hunt-driver-v2.mjs';

/** An established Elite campaign and an already recruited Kar'hek are declared
 * fixtures. After the first write every hunt position, injury and return below
 * comes from deterministic inputs replayed by the production campaign writer. */
export function reserveRescueCampaignV1(source, { rescue = true, terrainRules = 'habitat-v3', presentationRules } = {}) {
  const saves = source.load('app/game/save.ts');
  const domain = source.load('app/game/systems/reserveHuntV1.ts');
  const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
  const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
  const insertion = source.load('app/game/systems/planetInsertion.ts');
  const owner = '2026-12-09T10:00:00.000Z', key = 'reserve-rescue-campaign-v1';
  const context = { shipId: 'game-preserve-ship', personalShipAvailable: true };
  const initial = saves.defaultSave(owner);
  initial.profile = { ...initial.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  initial.inventory = { ...initial.inventory, unlockedGearIds: [...initial.inventory.unlockedGearIds, 'netgun'] };
  initial.loadout = { ...initial.loadout, gearIds: ['netgun', 'motion-sensor'] };
  initial.expeditionRoster = insertion.assignExpeditionMember(insertion.recruitExpeditionMember(null, owner, 'karhek'), owner, context.shipId, 'karhek');
  const values = new Map(), storage = { failPrimary: false, getItem: key => values.get(key) ?? null, removeItem: key => values.delete(key),
    setItem(name, value) { if (name === key && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError'); values.set(name, value); } };
  const written = saves.writeSaveWithStatus(initial, storage, key); assert(written.persisted, written.failure);
  const game = { save: written.save, storage, key, context, commands: [], states: [] };
  let serial = 0;
  function prepare(payload) {
    const command = { ...payload, ownerCreatedAt: owner, expectedRevision: game.save.reserveHuntV1?.revision ?? 0, commandId: `rescue-campaign:${++serial}` };
    const before = JSON.stringify(game.save), result = domain.runReserveHuntCommand(game.save, command, context);
    assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before);
    return { command, candidate: { ...game.save, ...result.update } };
  }
  function commit(prepared) {
    const result = saves.writeSaveWithStatus(prepared.candidate, storage, key); assert(result.persisted, result.failure);
    game.save = result.save; game.commands.push(prepared.command);
    const read = saves.parseSaveImport(storage.getItem(key)); assert(read.save, read.failure);
    assert.deepEqual(read.save.reserveHuntV1, game.save.reserveHuntV1);
    return prepared.command;
  }
  const act = payload => commit(prepare(payload));
  const terminal = field => ['returned', 'incapacitated'].includes(field.phase);
  function advance(choose, stop, limit = 10000, batch = 120) {
    let count = 0;
    while (!stop(game.save.reserveHuntV1.active) && count < limit) {
      let predicted = game.save.reserveHuntV1.active; const frames = [];
      while (frames.length < batch && count < limit && !stop(predicted) && !terminal(predicted)) {
        const input = choose(predicted); frames.push(input); predicted = sim.stepReserveHuntField(predicted, input); count++;
        assert(sim.reserveHuntFieldValidV1(predicted), `valid snapshot at ${predicted.tick}`);
      }
      assert(frames.length, `Unexpected terminal state: ${game.save.reserveHuntV1.active.lastEvent}`);
      act({ type: 'field-advance', frames }); assert.deepEqual(game.save.reserveHuntV1.active, predicted);
    }
    assert(stop(game.save.reserveHuntV1.active), `Goal after ${limit} ticks: ${JSON.stringify({ scene: game.save.reserveHuntV1.active.hybrid?.sceneId, player: game.save.reserveHuntV1.active.player, supports: game.save.reserveHuntV1.active.supports })}`);
  }
  const offer = domain.getReserveHuntView(game.save, context).offers.find(offer => offer.definitionId === 'ilya-rhen');
  act({ type: 'buy', offerId: offer.id });
  // This historical rescue route uses V2 landing/extraction coordinates; V3 is exercised by its dedicated traversal tests.
  act({ type: 'configure', draft: { ...game.save.reserveHuntV1.draft, worldId: 'vharuun', allyIds: ['karhek'],
    preyIds: game.save.reserveHuntV1.captives.map(c => c.id), doctrine: 'clan', dropZoneId: 'near', preyArmament: 'original', headStartSeconds: 0 } });
  act({ type: 'launch', layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules,
    ...(rescue ? { rescueRules: 'support-rescue-v1' } : {}), ...(presentationRules ? { presentationRules } : {}) });
  const pilot = reserveHuntDriverV2(worlds);
  return { game, act, prepare, commit, advance, pilot, sim, domain, saves, worlds };
}

/** Hold the landing position while a real armed sniper engages the group. The
 * hunter withdraws with camouflage, then neutralises the attacker before rescue.
 * This is a QA route, not a recommended player tactic or a scripted story. */
export function playReserveRescueInjuryV1(campaign) {
  const { game, advance, act, pilot } = campaign;
  advance(() => ({}), field => field.phase === 'hunt', 200);
  act({ type: 'field-advance', frames: [{ order: 'hold', attack: 'stun' }, { cloak: true }] });
  // Reposition the actual hold order outside the shuttle radius so the
  // browser can observe a short, physical retreat after stabilisation.
  const post = { x: 430, y: 620 };
  advance(field => pilot.toward(field, post), field => Math.hypot(field.player.x - post.x, field.player.y - post.y) < 8, 200);
  act({ type: 'field-advance', frames: [{ order: 'follow' }, { order: 'hold' }] });
  const safePoint = { x: 70, y: 640 };
  advance(field => pilot.toward(field, safePoint), field => Math.hypot(field.player.x - safePoint.x, field.player.y - safePoint.y) < 8, 250);
  advance(() => ({}), field => field.supports[0].status === 'down', 1800);
  // The actual netgun immobilises the shooter, then the live capture removes
  // the threat long enough for an interrupted rescue/reload browser recipe.
  advance(field => {
    const prey = field.prey[0], location = field.hybrid.actors[prey.id];
    if (location.sceneId !== field.hybrid.sceneId) return pilot.travel(field, location.sceneId);
    return { ...pilot.toward(field, prey), attack: 'stun', capture: true };
  }, field => field.prey[0].status === 'captured', 2000);
  advance(field => {
    const patient = field.supports[0], location = field.hybrid.actors[patient.id];
    return location.sceneId !== field.hybrid.sceneId ? pilot.travel(field, location.sceneId) : pilot.toward(field, patient);
  }, field => field.hybrid.actors[field.supports[0].id].sceneId === field.hybrid.sceneId && Math.hypot(field.player.x - field.supports[0].x, field.player.y - field.supports[0].y) < 38, 2000);
  advance(() => ({}), field => field.player.cooldown === 0, 60);
  assert(game.save.reserveHuntV1.active.player.hp > 0);
  return game.save;
}
