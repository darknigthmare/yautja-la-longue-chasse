import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave, writeSaveWithStatus, parseSaveImport } = source.load('app/game/save.ts');
const { runReserveHuntCommand, getReserveHuntView } = source.load('app/game/systems/reserveHuntV1.ts');
const { stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { enableReserveHuntTacticsV1 } = source.load('app/game/systems/reserveHuntTacticsV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const OWNER = '2026-12-08T15:00:00.000Z', KEY = 'reserve-tactics-campaign-test';
const CONTEXT = { shipId: 'game-preserve-ship', personalShipAvailable: true };
let serial = 0;

function fixture() {
  const save = defaultSave(OWNER), values = new Map();
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  const storage = { failPrimary: false, getItem: key => values.get(key) ?? null,
    removeItem: key => values.delete(key), setItem(key, value) {
      if (key === KEY && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError');
      values.set(key, value);
    } };
  const first = writeSaveWithStatus(save, storage, KEY); assert(first.persisted, first.failure);
  return { save: first.save, storage };
}
function restored(game) {
  const result = parseSaveImport(game.storage.getItem(KEY)); assert(result.save, result.failure); return result.save;
}
function proposal(game, payload) {
  const command = { ...payload, ownerCreatedAt: OWNER, expectedRevision: game.save.reserveHuntV1?.revision ?? 0,
    commandId: `reserve-tactics-campaign:${++serial}` };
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
const act = (game, payload) => commit(game, proposal(game, payload));
function prepare(game, { worldId = 'vharuun', mixed = false } = {}) {
  const ids = mixed ? ['sere-voss', 'ghost-amber', 'khar-vek'] : ['sere-voss'];
  for (const id of ids) {
    const offer = getReserveHuntView(game.save, CONTEXT).offers.find(offer => offer.definitionId === id || offer.id.endsWith(':' + id));
    assert(offer); act(game, { type: 'buy', offerId: offer.id });
  }
  act(game, { type: 'configure', draft: { ...game.save.reserveHuntV1.draft, worldId,
    preyIds: game.save.reserveHuntV1.captives.map(c => c.id), doctrine: 'rogue',
    preyArmament: mixed ? 'original' : 'disarmed', headStartSeconds: 0 } });
}
const launch = game => act(game, { type: 'launch', layout: 'hybrid-v2', encounterRules: 'tactics-v1' });
const finished = field => field.phase === 'returned' || field.phase === 'incapacitated';
function advance(game, choose, stop, limit = 10000) {
  let count = 0, last;
  while (!stop(game.save.reserveHuntV1.active) && count < limit) {
    let predicted = game.save.reserveHuntV1.active; const frames = [];
    while (frames.length < 120 && count < limit && !stop(predicted) && !finished(predicted)) {
      const input = choose(predicted); frames.push(input); predicted = stepReserveHuntField(predicted, input); count++;
    }
    assert(frames.length, 'la scène reste jouable avant la fin du scénario');
    last = act(game, { type: 'field-advance', frames });
    assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'le writer rejoue aussi la perception et les préparations d’attaque');
  }
  assert(stop(game.save.reserveHuntV1.active), `objectif atteint en ${limit} ticks : ${game.save.reserveHuntV1.active.lastEvent}`);
  return last;
}

test('quatre départs tactiques : trois espèces, identités, coût et version sont engagés dans la même sauvegarde', () => {
  for (const world of worlds.RESERVE_HUNT_WORLDS_V2) {
    const game = fixture(); prepare(game, { worldId: world.id, mixed: true });
    const ids = game.save.reserveHuntV1.captives.map(c => c.id), balance = game.save.profile.clanMarks;
    const command = launch(game), field = game.save.reserveHuntV1.active;
    assert.equal(field.hybrid.tactics.version, 1);
    assert.equal(field.hybrid.sceneId, world.entrySceneId);
    assert.deepEqual(field.prey.map(p => p.id), ids);
    assert.equal(game.save.profile.clanMarks, balance - field.paidCost);
    assert.deepEqual(restored(game).reserveHuntV1.active, field);
    const duplicate = runReserveHuntCommand(game.save, command, CONTEXT);
    assert(duplicate.ok); assert.deepEqual(duplicate.update, {});
  }
});

test('les anciennes commandes gardent leurs règles et aucune extension ne peut être injectée hors lancement', () => {
  for (const layout of [undefined, 'hybrid-v2']) {
    const game = fixture(); prepare(game);
    act(game, { type: 'launch', ...(layout ? { layout } : {}) });
    assert.equal(game.save.reserveHuntV1.active.hybrid?.tactics, undefined);
    if (layout) {
      const forged = structuredClone(game.save);
      forged.reserveHuntV1.active = enableReserveHuntTacticsV1(forged.reserveHuntV1.active);
      assert.equal(writeSaveWithStatus(forged, game.storage, KEY).persisted, false);
      assert.equal(restored(game).reserveHuntV1.active.hybrid.tactics, undefined);
    }
  }
  const game = fixture(); prepare(game); const before = JSON.stringify(game.save);
  for (const payload of [{ type: 'launch', encounterRules: 'tactics-v1' },
    { type: 'launch', layout: 'hybrid-v2', encounterRules: 'tactics-v99' }]) {
    const command = { ...payload, ownerCreatedAt: OWNER, expectedRevision: game.save.reserveHuntV1.revision,
      commandId: `reserve-tactics-invalid:${++serial}` };
    assert.equal(runReserveHuntCommand(game.save, command, CONTEXT).ok, false);
    assert.equal(JSON.stringify(game.save), before);
  }
});

test('perception persistante : refus atomique, réessai exact et rechargement rejouent les mêmes décisions', () => {
  const game = fixture(); prepare(game, { mixed: true }); launch(game);
  advance(game, () => ({}), field => field.phase === 'hunt');
  const frames = Array.from({ length: 60 }, (_, i) => ({ move: 1, moveY: i < 30 ? 0 : 1,
    ...(i === 0 ? { scan: true } : {}), ...(i === 40 ? { attack: 'stun' } : {}) }));
  const prepared = proposal(game, { type: 'field-advance', frames }), bytes = game.storage.getItem(KEY);
  game.storage.failPrimary = true;
  const refused = writeSaveWithStatus(prepared.candidate, game.storage, KEY);
  assert.equal(refused.persisted, false); assert.equal(refused.failure, 'write-failed');
  assert.equal(game.storage.getItem(KEY), bytes);
  game.storage.failPrimary = false; commit(game, prepared);
  assert.deepEqual(runReserveHuntCommand(game.save, prepared.command, CONTEXT).update, {});
  let a = game.save.reserveHuntV1.active, b = restored(game).reserveHuntV1.active;
  for (let i = 0; i < 120; i++) {
    const input = i < 40 ? { move: -1, moveY: 0 } : i === 41 ? { cloak: true } : {};
    a = stepReserveHuntField(a, input); b = stepReserveHuntField(b, input);
  }
  assert.deepEqual(a, b);
  const corrupt = JSON.parse(game.storage.getItem(KEY));
  corrupt.reserveHuntV1.active.hybrid.tactics.version = 99;
  assert(!parseSaveImport(JSON.stringify(corrupt)).save, 'une version tactique inconnue ne doit pas être importée');
});

test('traque tactique, recapture et retour appliquent une seule fois les conséquences au captif initial', () => {
  const game = fixture(); prepare(game); launch(game);
  const pilot = reserveHuntDriverV2(worlds), world = worlds.reserveHuntWorldV2('vharuun');
  const id = game.save.reserveHuntV1.captives[0].id;
  advance(game, field => {
    if (field.phase === 'insertion') return {};
    const prey = field.prey[0], location = field.hybrid.actors[prey.id];
    return location.sceneId !== field.hybrid.sceneId ? pilot.travel(field, location.sceneId)
      : { ...pilot.toward(field, prey), attack: 'stun', capture: true };
  }, field => field.prey[0].status === 'captured');
  assert.equal(game.save.reserveHuntV1.captives[0].status, 'deployed');
  const command = advance(game, field => field.hybrid.sceneId !== world.extraction.sceneId
    ? pilot.travel(field, world.extraction.sceneId) : { ...pilot.toward(field, world.extraction), extract: true }, finished);
  assert.equal(game.save.reserveHuntV1.active.phase, 'returned');
  assert.equal(game.save.reserveHuntV1.captives[0].id, id);
  assert.equal(game.save.reserveHuntV1.captives[0].recaptures, 1);
  assert.equal(game.save.reserveHuntV1.captives[0].status, 'stasis');
  assert.deepEqual(game.save.reserveHuntV1.history[0].capturedIds, [id]);
  assert.deepEqual(runReserveHuntCommand(game.save, command, CONTEXT).update, {});
  act(game, { type: 'archive' }); assert.equal(restored(game).reserveHuntV1.active, null);
});
