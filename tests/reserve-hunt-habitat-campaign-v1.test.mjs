import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave, writeSaveWithStatus, parseSaveImport } = source.load('app/game/save.ts');
const { runReserveHuntCommand, getReserveHuntView } = source.load('app/game/systems/reserveHuntV1.ts');
const { stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { enableReserveHuntHabitatV1 } = source.load('app/game/systems/reserveHuntHabitatV1.ts');
const { reserveHuntHabitatSceneV1 } = source.load('app/game/systems/reserveHuntHabitatWorldsV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const OWNER = '2026-12-08T19:00:00.000Z', KEY = 'reserve-habitat-campaign';
const CONTEXT = { shipId: 'game-preserve-ship', personalShipAvailable: true };
const RULES = { layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v1' };
let serial = 0;

function fixture(worldId = 'vharuun') {
  const save = defaultSave(OWNER), values = new Map();
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  const storage = { failPrimary: false, getItem: key => values.get(key) ?? null,
    removeItem: key => values.delete(key), setItem(key, value) {
      if (key === KEY && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError');
      values.set(key, value);
    } };
  const initial = writeSaveWithStatus(save, storage, KEY); assert(initial.persisted, initial.failure);
  const game = { save: initial.save, storage };
  const offer = getReserveHuntView(game.save, CONTEXT).offers.find(offer => offer.definitionId === 'sere-voss');
  act(game, { type: 'buy', offerId: offer.id });
  act(game, { type: 'configure', draft: { ...game.save.reserveHuntV1.draft, worldId,
    preyIds: game.save.reserveHuntV1.captives.map(c => c.id), doctrine: 'rogue',
    dropZoneId: 'far', preyArmament: 'disarmed', headStartSeconds: 0 } });
  return game;
}
function restored(game) {
  const parsed = parseSaveImport(game.storage.getItem(KEY)); assert(parsed.save, parsed.failure); return parsed.save;
}
function proposal(game, payload) {
  const command = { ...payload, ownerCreatedAt: OWNER, expectedRevision: game.save.reserveHuntV1?.revision ?? 0,
    commandId: `reserve-habitat-campaign:${++serial}` };
  const before = JSON.stringify(game.save), result = runReserveHuntCommand(game.save, command, CONTEXT);
  assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before);
  return { command, candidate: { ...game.save, ...result.update } };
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
    assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'le writer rejoue exactement le déplacement et la dissimulation');
  }
  assert(stop(game.save.reserveHuntV1.active), `objectif atteint en ${limit} ticks : ${game.save.reserveHuntV1.active.lastEvent}`);
}

test('quatre mondes : habitat engagé avec le manifeste et le coût, sans double lancement', () => {
  for (const world of worlds.RESERVE_HUNT_WORLDS_V2) {
    const game = fixture(world.id), marks = game.save.profile.clanMarks;
    const ids = game.save.reserveHuntV1.captives.map(c => c.id), command = act(game, { type: 'launch', ...RULES });
    const field = game.save.reserveHuntV1.active;
    assert.equal(field.hybrid.habitat.version, 1);
    assert.equal(game.save.reserveHuntV1.lastCommand.terrainRules, 'habitat-v1');
    assert.deepEqual(field.prey.map(p => p.id), ids);
    assert.equal(game.save.profile.clanMarks, marks - field.paidCost);
    assert.deepEqual(restored(game).reserveHuntV1.active, field);
    assert.deepEqual(runReserveHuntCommand(game.save, command, CONTEXT).update, {});
  }
});

test('les trois anciens contrats restent sans habitat et les combinaisons forgées sont refusées', () => {
  for (const rules of [{}, { layout: 'hybrid-v2' }, { layout: 'hybrid-v2', encounterRules: 'tactics-v1' }]) {
    const game = fixture(); act(game, { type: 'launch', ...rules });
    assert.equal(game.save.reserveHuntV1.active.hybrid?.habitat, undefined);
    if (rules.encounterRules) {
      const forged = structuredClone(game.save);
      forged.reserveHuntV1.active = enableReserveHuntHabitatV1(forged.reserveHuntV1.active);
      assert.equal(writeSaveWithStatus(forged, game.storage, KEY).persisted, false);
      assert.equal(restored(game).reserveHuntV1.active.hybrid.habitat, undefined);
    }
  }
  const game = fixture(), bytes = game.storage.getItem(KEY);
  for (const rules of [{ terrainRules: 'habitat-v1' }, { layout: 'hybrid-v2', terrainRules: 'habitat-v1' },
    { ...RULES, terrainRules: 'habitat-v99' }, { ...RULES, encounterRules: 'tactics-v99' }]) {
    const result = runReserveHuntCommand(game.save, { type: 'launch', ...rules, ownerCreatedAt: OWNER,
      expectedRevision: game.save.reserveHuntV1.revision, commandId: `habitat-invalid:${++serial}` }, CONTEXT);
    assert.equal(result.ok, false); assert.equal(game.storage.getItem(KEY), bytes);
  }
});

test('montée physique, saut de ramure, refus d’écriture et reprise exacts par le writer réel', () => {
  const game = fixture(); act(game, { type: 'launch', ...RULES });
  const pilot = reserveHuntDriverV2(worlds), data = reserveHuntHabitatSceneV1('vharuun-floodplain'), tree = data.trees[0];
  advance(game, field => field.phase === 'insertion' ? {} : pilot.travel(field, data.sceneId),
    field => field.hybrid.sceneId === data.sceneId && field.tick - field.hybrid.transition.tick >= 18);
  advance(game, field => pilot.toward(field, tree), field => Math.hypot(field.player.x - tree.x, field.player.y - tree.y) < 20);
  act(game, { type: 'field-advance', frames: [{}, { interact: true }, {}, {}, {}, {}, {}, {}, {}] });
  const inTree = game.save.reserveHuntV1.active;
  assert(inTree.hybrid.player.z > 0 && inTree.hybrid.player.z < data.perches[0].z, 'checkpoint au milieu de la montée');
  assert.deepEqual(restored(game).reserveHuntV1.active, inTree);
  const candidate = proposal(game, { type: 'field-advance', frames: Array.from({ length: 10 }, () => ({})) });
  const bytes = game.storage.getItem(KEY); game.storage.failPrimary = true;
  const refused = writeSaveWithStatus(candidate.candidate, game.storage, KEY);
  assert.equal(refused.persisted, false); assert.equal(refused.failure, 'write-failed'); assert.equal(game.storage.getItem(KEY), bytes);
  game.storage.failPrimary = false; commit(game, candidate);
  assert.deepEqual(runReserveHuntCommand(game.save, candidate.command, CONTEXT).update, {});
  advance(game, () => ({}), field => field.hybrid.player.grounded && field.hybrid.player.z > 100, 150);
  const perched = game.save.reserveHuntV1.active, x = perched.player.x;
  act(game, { type: 'field-advance', frames: [{ move: 1, jump: true }] });
  assert(Math.abs(game.save.reserveHuntV1.active.player.x - x) < 100, 'le saut ne téléporte pas vers le prochain arbre');
  let a = game.save.reserveHuntV1.active, b = restored(game).reserveHuntV1.active;
  for (let i = 0; i < 100; i++) { a = stepReserveHuntField(a, {}); b = stepReserveHuntField(b, {}); assert.deepEqual(a, b); }
  act(game, { type: 'field-advance', frames: Array.from({ length: 100 }, () => ({})) });
  assert(game.save.reserveHuntV1.active.player.x > x + 150, 'une ramure voisine est atteinte par le vrai déplacement');
  act(game, { type: 'field-advance', frames: [{ interact: true }] });
  advance(game, () => ({}), field => field.hybrid.player.grounded && field.hybrid.player.z === 0, 150);
  advance(game, field => pilot.travel(field, 'vharuun-landing'), field => field.hybrid.sceneId === 'vharuun-landing');
  assert.equal(game.save.reserveHuntV1.active.hybrid.player.z, 0, 'retour par une entrée au sol');
});

test('import : version et clés d’habitat inconnues restent refusées sans exception', () => {
  const game = fixture(); act(game, { type: 'launch', ...RULES });
  for (const mutate of [state => { state.version = 99; }, state => { state.forged = true; }, state => { state.actors = null; }]) {
    const corrupt = JSON.parse(game.storage.getItem(KEY)); mutate(corrupt.reserveHuntV1.active.hybrid.habitat);
    let result; assert.doesNotThrow(() => { result = parseSaveImport(JSON.stringify(corrupt)); });
    assert.equal(result.save, null); assert.equal(result.failure, 'invalid-save');
  }
});

test('poursuivre une proie dans l’habitat, la capturer et la rapporter conserve son identité', () => {
  const game = fixture(); act(game, { type: 'launch', ...RULES });
  const pilot = reserveHuntDriverV2(worlds), id = game.save.reserveHuntV1.active.prey[0].id;
  const world = worlds.reserveHuntWorldV2('vharuun');
  advance(game, field => {
    if (field.phase === 'insertion') return {};
    const prey = field.prey[0], location = field.hybrid.actors[prey.id];
    return location.sceneId !== field.hybrid.sceneId ? pilot.travel(field, location.sceneId)
      : { ...pilot.toward(field, prey), attack: 'stun', capture: true };
  }, field => field.prey[0].status === 'captured');
  assert.equal(game.save.reserveHuntV1.captives[0].status, 'deployed');
  advance(game, field => field.hybrid.sceneId !== world.extraction.sceneId ? pilot.travel(field, world.extraction.sceneId)
    : { ...pilot.toward(field, world.extraction), extract: true }, field => ['returned', 'incapacitated'].includes(field.phase));
  assert.equal(game.save.reserveHuntV1.active.phase, 'returned');
  const captive = game.save.reserveHuntV1.captives[0];
  assert.equal(captive.id, id); assert.equal(captive.status, 'stasis'); assert.equal(captive.recaptures, 1);
  assert.equal(game.save.reserveHuntV1.history.length, 1);
  act(game, { type: 'archive' }); assert.equal(game.save.reserveHuntV1.active, null);
  assert.equal(restored(game).reserveHuntV1.captives[0].recaptures, 1);
});
