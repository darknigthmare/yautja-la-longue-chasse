import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave, writeSaveWithStatus, parseSaveImport } = source.load('app/game/save.ts');
const { runReserveHuntCommand, getReserveHuntView } = source.load('app/game/systems/reserveHuntV1.ts');
const { stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { enableReserveHuntCanopyV1, reserveHuntDiveReadoutV1 } = source.load('app/game/systems/reserveHuntCanopyV1.ts');
const { reserveHuntHabitatSceneV1 } = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const OWNER = '2026-12-08T22:00:00.000Z', KEY = 'reserve-canopy-campaign';
const CONTEXT = { shipId: 'game-preserve-ship', personalShipAvailable: true };
const RULES = { layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v2' };
let serial = 0;

function fixture({ worldId = 'vharuun', definitionId = 'sere-voss', draft = {} } = {}) {
  const save = defaultSave(OWNER), values = new Map();
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  save.inventory = { ...save.inventory, unlockedGearIds: [...save.inventory.unlockedGearIds, 'netgun'] };
  save.loadout = { ...save.loadout, gearIds: ['netgun', 'motion-sensor'] };
  const storage = { failPrimary: false, getItem: key => values.get(key) ?? null,
    removeItem: key => values.delete(key), setItem(key, value) {
      if (key === KEY && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError');
      values.set(key, value);
    } };
  const initial = writeSaveWithStatus(save, storage, KEY); assert(initial.persisted, initial.failure);
  const game = { save: initial.save, storage };
  const offer = getReserveHuntView(game.save, CONTEXT).offers.find(offer => offer.definitionId === definitionId);
  assert(offer); act(game, { type: 'buy', offerId: offer.id });
  act(game, { type: 'configure', draft: { ...game.save.reserveHuntV1.draft, worldId,
    preyIds: game.save.reserveHuntV1.captives.map(c => c.id), doctrine: 'rogue',
    dropZoneId: 'far', preyArmament: 'disarmed', headStartSeconds: 0, ...draft } });
  return game;
}
function restored(game) {
  const parsed = parseSaveImport(game.storage.getItem(KEY)); assert(parsed.save, parsed.failure); return parsed.save;
}
function command(game, payload) {
  return { ...payload, ownerCreatedAt: OWNER, expectedRevision: game.save.reserveHuntV1?.revision ?? 0,
    commandId: `reserve-canopy-campaign:${++serial}` };
}
function proposal(game, payload) {
  const next = command(game, payload), before = JSON.stringify(game.save);
  const result = runReserveHuntCommand(game.save, next, CONTEXT);
  assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before);
  return { command: next, candidate: { ...game.save, ...result.update } };
}
function commit(game, prepared) {
  const result = writeSaveWithStatus(prepared.candidate, game.storage, KEY); assert(result.persisted, result.failure);
  game.save = result.save;
  assert.deepEqual(restored(game).reserveHuntV1, game.save.reserveHuntV1);
  return prepared.command;
}
function act(game, payload) { return commit(game, proposal(game, payload)); }
function advance(game, choose, stop, limit = 10000, batch = 120) {
  let count = 0;
  while (!stop(game.save.reserveHuntV1.active) && count < limit) {
    let predicted = game.save.reserveHuntV1.active;
    const frames = [];
    while (frames.length < batch && count < limit && !stop(predicted) && !['returned', 'incapacitated'].includes(predicted.phase)) {
      const input = choose(predicted); frames.push(input); predicted = stepReserveHuntField(predicted, input); count++;
    }
    assert(frames.length, 'la chasse reste active avant le point de contrôle');
    act(game, { type: 'field-advance', frames });
    assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'le writer rejoue la même trajectoire et les mêmes décisions');
  }
  assert(stop(game.save.reserveHuntV1.active), `objectif atteint en ${limit} ticks : ${game.save.reserveHuntV1.active.lastEvent}`);
}

test('quatre mondes : le nouveau contrat fige canopée, manifeste et coût en une transaction', () => {
  for (const world of worlds.RESERVE_HUNT_WORLDS_V2) {
    const game = fixture({ worldId: world.id }), marks = game.save.profile.clanMarks;
    const ids = game.save.reserveHuntV1.captives.map(c => c.id), launched = act(game, { type: 'launch', ...RULES });
    const field = game.save.reserveHuntV1.active;
    assert.equal(field.hybrid.habitat.version, 1);
    assert.equal(field.hybrid.canopy.version, 1);
    assert.equal(game.save.reserveHuntV1.lastCommand.terrainRules, 'habitat-v2');
    assert.deepEqual(field.prey.map(p => p.id), ids);
    assert.equal(game.save.profile.clanMarks, marks - field.paidCost);
    assert.deepEqual(restored(game).reserveHuntV1.active, field);
    assert.deepEqual(runReserveHuntCommand(game.save, launched, CONTEXT).update, {});
  }
});

test('quatre anciens contrats : aucun plongeon ni ajout silencieux de nouvelles règles', () => {
  for (const rules of [{}, { layout: 'hybrid-v2' }, { layout: 'hybrid-v2', encounterRules: 'tactics-v1' },
    { layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v1' }]) {
    const game = fixture(); act(game, { type: 'launch', ...rules });
    assert.equal(game.save.reserveHuntV1.active.hybrid?.canopy, undefined);
    const bytes = game.storage.getItem(KEY), original = JSON.stringify(game.save);
    for (const dive of ['stun', 'lethal']) {
      const result = runReserveHuntCommand(game.save, command(game, { type: 'field-advance', frames: [{ dive }] }), CONTEXT);
      assert.equal(result.ok, false);
      assert.equal(JSON.stringify(game.save), original); assert.equal(game.storage.getItem(KEY), bytes);
    }
    if (rules.terrainRules) {
      const forged = structuredClone(game.save);
      forged.reserveHuntV1.active = enableReserveHuntCanopyV1(forged.reserveHuntV1.active);
      assert.equal(writeSaveWithStatus(forged, game.storage, KEY).persisted, false);
      assert.equal(restored(game).reserveHuntV1.active.hybrid.canopy, undefined);
    }
  }
});

test('les lancements et les entrées forgés sont refusés avant toute écriture', () => {
  const game = fixture(), bytes = game.storage.getItem(KEY);
  for (const rules of [{ terrainRules: 'habitat-v2' }, { layout: 'hybrid-v2', terrainRules: 'habitat-v2' },
    { ...RULES, terrainRules: 'habitat-v99' }, { ...RULES, encounterRules: 'tactics-v99' }]) {
    assert.equal(runReserveHuntCommand(game.save, command(game, { type: 'launch', ...rules }), CONTEXT).ok, false);
    assert.equal(game.storage.getItem(KEY), bytes);
  }
  act(game, { type: 'launch', ...RULES });
  for (const input of [{ dive: 'capture' }, { dive: true }, { dive: { targetId: 'forged' } }, { dive: 'stun', targetId: 'forged' }])
    assert.equal(runReserveHuntCommand(game.save, command(game, { type: 'field-advance', frames: [input] }), CONTEXT).ok, false);
  assert.deepEqual(restored(game).reserveHuntV1, game.save.reserveHuntV1);
});

test('l’import refuse les versions, acteurs et actions de canopée inconnus sans exception', () => {
  const game = fixture(); act(game, { type: 'launch', ...RULES });
  for (const mutate of [state => { state.version = 99; }, state => { state.forged = true; },
    state => { state.rivals = null; }, state => { state.dive = {}; }, state => { state.previousDive = 'true'; }]) {
    const corrupt = JSON.parse(game.storage.getItem(KEY)); mutate(corrupt.reserveHuntV1.active.hybrid.canopy);
    let result; assert.doesNotThrow(() => { result = parseSaveImport(JSON.stringify(corrupt)); });
    assert.equal(result.save, null); assert.equal(result.failure, 'invalid-save');
  }
});

test('parcours réel : plongeon, refus atomique en vol, reprise et retour du même captif', () => {
  const game = fixture({ definitionId: 'ghost-amber', draft: { preyArmament: 'original' } });
  act(game, { type: 'launch', ...RULES });
  const pilot = reserveHuntDriverV2(worlds), data = reserveHuntHabitatSceneV1('vharuun-ring');
  const tree = data.trees.find(tree => tree.id.endsWith(':front-east'));
  const id = game.save.reserveHuntV1.active.prey[0].id;
  const readout = field => reserveHuntDiveReadoutV1(field, 'stun');
  advance(game, field => pilot.travel(field, data.sceneId),
    field => field.hybrid.sceneId === data.sceneId && field.tick - field.hybrid.transition.tick >= 18);
  advance(game, field => pilot.toward(field, tree), field => Math.hypot(field.player.x - tree.x, field.player.y - tree.y) < 18);
  act(game, { type: 'field-advance', frames: [{ interact: true }] });
  advance(game, () => ({}), field => field.hybrid.habitat.actors.player.perchId === tree.entryPerchId, 100);
  // The target is restrained with the actual frozen netgun. No actor, timer or
  // outcome is injected into the live campaign to manufacture this checkpoint.
  advance(game, field => ({ move: field.prey[0].x < field.player.x ? -1 : 1, attack: 'stun' }),
    field => field.prey[0].status === 'stunned', 600);
  advance(game, () => ({}), field => readout(field).canStart, 100);
  const before = game.save.reserveHuntV1.active, preview = readout(before);
  assert.equal(preview.targetId, id); assert.equal(preview.energyCost, 18);
  const committed = act(game, { type: 'field-advance', frames: [{ dive: 'stun' }, {}, {}, {}, {}] });
  const windup = game.save.reserveHuntV1.active;
  assert.equal(readout(windup).phase, 'windup');
  assert(windup.player.energy <= before.player.energy - 17 && windup.player.energy >= before.player.energy - 18);
  assert.deepEqual(runReserveHuntCommand(game.save, committed, CONTEXT).update, {}, 'la répétition ne repayait pas l’engagement');
  assert.deepEqual(readout(restored(game).reserveHuntV1.active).targetPoint, preview.targetPoint);
  advance(game, () => ({}), field => readout(field).phase === 'dive', 30, 5);
  const prepared = proposal(game, { type: 'field-advance', frames: Array.from({ length: 6 }, () => ({})) });
  const bytes = game.storage.getItem(KEY); game.storage.failPrimary = true;
  const refused = writeSaveWithStatus(prepared.candidate, game.storage, KEY);
  assert.equal(refused.persisted, false); assert.equal(refused.failure, 'write-failed');
  assert.equal(game.storage.getItem(KEY), bytes);
  game.storage.failPrimary = false; commit(game, prepared);
  const flight = game.save.reserveHuntV1.active;
  assert.equal(readout(flight).phase, 'dive');
  assert(flight.hybrid.player.z > 0 && flight.hybrid.player.z < before.hybrid.player.z);
  let a = flight, b = restored(game).reserveHuntV1.active;
  for (let i = 0; i < 100; i++) {
    a = stepReserveHuntField(a, {}); b = stepReserveHuntField(b, {}); assert.deepEqual(a, b);
  }
  advance(game, () => ({}), field => readout(field).phase === 'recover', 40, 5);
  assert.equal(game.save.reserveHuntV1.active.hybrid.canopy.feedback.hit, true);
  assert.equal(game.save.reserveHuntV1.active.prey[0].status, 'stunned', 'un impact ne ferme pas le caisson');
  act(game, { type: 'field-advance', frames: [{ capture: true }] });
  assert.equal(game.save.reserveHuntV1.active.prey[0].captureTicks, 0, 'la récupération interdit une capture simultanée');
  advance(game, () => ({}), field => readout(field).phase === 'idle', 50);
  advance(game, field => ({ ...pilot.toward(field, field.prey[0]), capture: true }), field => field.prey[0].status === 'captured', 150);
  const world = worlds.reserveHuntWorldV2('vharuun');
  advance(game, field => field.hybrid.sceneId !== world.extraction.sceneId ? pilot.travel(field, world.extraction.sceneId)
    : { ...pilot.toward(field, world.extraction), extract: true }, field => ['returned', 'incapacitated'].includes(field.phase));
  assert.equal(game.save.reserveHuntV1.active.phase, 'returned');
  assert.deepEqual(game.save.reserveHuntV1.history[0].capturedIds, [id]);
  assert.equal(game.save.reserveHuntV1.captives[0].recaptures, 1);
  act(game, { type: 'archive' });
  assert.equal(restored(game).reserveHuntV1.active, null);
  assert.equal(restored(game).reserveHuntV1.captives[0].status, 'stasis');
});
