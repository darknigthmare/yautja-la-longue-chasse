import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave, parseSaveImport, writeSaveWithStatus } = source.load('app/game/save.ts');
const { createGameReserveV66 } = source.load('app/game/systems/gameReserveV66.ts');
const { campaignWorldResumeV70 } = source.load('app/game/systems/campaignWorldResumeV70.ts');
const { getReserveHuntView, runReserveHuntCommand } = source.load('app/game/systems/reserveHuntV1.ts');
const { stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');

const OWNER = '2026-12-08T14:00:00.000Z';
const KEY = 'reserve-hunt-campaign-test';
const CONTEXT = { shipId: 'classic-predator-spaceship', personalShipAvailable: true };
let commandSerial = 0;

function eligibleFixture() {
  const save = defaultSave(OWNER);
  // An established legacy campaign fixture, not a way to award ranks in gameplay.
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  return save;
}

function memoryStorage() {
  const values = new Map();
  return {
    values,
    failPrimary: false,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) {
      if (key === KEY && this.failPrimary) throw new DOMException('Test quota exceeded', 'QuotaExceededError');
      values.set(key, value);
    },
    removeItem(key) { values.delete(key); },
  };
}

function fixture(initial = eligibleFixture()) {
  const storage = memoryStorage();
  const first = writeSaveWithStatus(initial, storage, KEY);
  assert.equal(first.persisted, true, first.failure);
  return { save: first.save, storage };
}

function readStored(game) {
  const parsed = parseSaveImport(game.storage.getItem(KEY));
  assert(parsed.save, parsed.failure);
  return parsed.save;
}

function proposal(game, payload) {
  const command = {
    ...payload, ownerCreatedAt: game.save.createdAt,
    expectedRevision: game.save.reserveHuntV1?.revision ?? 0,
    commandId: `reserve-campaign:${++commandSerial}`,
  };
  const result = runReserveHuntCommand(game.save, command, CONTEXT);
  assert.equal(result.ok, true, result.message);
  return { command, candidate: { ...game.save, ...result.update } };
}

function commit(game, prepared) {
  const written = writeSaveWithStatus(prepared.candidate, game.storage, KEY);
  assert.equal(written.persisted, true, `${prepared.command.type}: ${written.failure}`);
  game.save = written.save;
  assert.deepEqual(readStored(game).reserveHuntV1, game.save.reserveHuntV1);
  return prepared.command;
}

function act(game, payload) { return commit(game, proposal(game, payload)); }

function buyFirst(game) {
  const offer = getReserveHuntView(game.save, CONTEXT).offers[0];
  act(game, { type: 'buy', offerId: offer.id });
  return offer;
}

function launchFirst(game) {
  buyFirst(game);
  act(game, { type: 'configure', draft: {
    ...game.save.reserveHuntV1.draft,
    preyIds: game.save.reserveHuntV1.captives.map(captive => captive.id), headStartSeconds: 0,
  } });
  act(game, { type: 'launch' });
}

const terminal = field => field.phase === 'returned' || field.phase === 'incapacitated';

/** Use real simulated controls, then pass every bounded input batch through the
 * actual campaign writer. No positions, health, capture flags or results are patched. */
function advanceUntil(game, decide, stop, { rejectTerminalOnce = false } = {}) {
  let steps = 0, rejectedTerminal = false, lastCommand = null;
  while (!stop(game.save.reserveHuntV1.active) && steps < 8000) {
    let predicted = game.save.reserveHuntV1.active;
    const frames = [];
    while (frames.length < 120 && !stop(predicted) && !terminal(predicted)) {
      const input = decide(predicted);
      predicted = stepReserveHuntField(predicted, input);
      frames.push(input);
      steps += 1;
    }
    assert(frames.length, 'un état terminal inattendu ne doit pas produire un lot vide');
    const prepared = proposal(game, { type: 'field-advance', frames });
    if (rejectTerminalOnce && terminal(predicted) && !rejectedTerminal) {
      const storedBefore = game.storage.getItem(KEY);
      const balanceBefore = game.save.profile.clanMarks;
      game.storage.failPrimary = true;
      const failed = writeSaveWithStatus(prepared.candidate, game.storage, KEY);
      assert.equal(failed.persisted, false);
      assert.equal(failed.failure, 'write-failed');
      assert.equal(game.storage.getItem(KEY), storedBefore, 'aucun bilan partiel durable');
      const retained = readStored(game);
      assert.equal(retained.reserveHuntV1.history.length, 0);
      assert.equal(retained.reserveHuntV1.captives[0].status, 'deployed');
      assert.equal(retained.profile.clanMarks, balanceBefore);
      game.storage.failPrimary = false;
      rejectedTerminal = true;
    }
    lastCommand = commit(game, prepared);
    assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'le writer conserve le résultat réellement rejoué');
  }
  assert(stop(game.save.reserveHuntV1.active), 'objectif atteint par les commandes du terrain');
  if (rejectTerminalOnce) assert(rejectedTerminal, 'le refus doit toucher le règlement du retour');
  return lastCommand;
}

test('ancien format : une prise V66 reste un trophée et ne devient pas un captif', () => {
  const legacy = eligibleFixture();
  delete legacy.reserveHuntV1;
  legacy.gameReserveV66 = createGameReserveV66(23);
  // Valid historical corpse fixture: secured is a trophy at zero health.
  Object.assign(legacy.gameReserveV66.humans[0], { hp: 0, status: 'down', downAt: 0, secured: true });
  const parsed = parseSaveImport(JSON.stringify(legacy));
  assert(parsed.save, parsed.failure);
  assert.equal(parsed.save.gameReserveV66.humans[0].secured, true);
  assert.equal(parsed.save.gameReserveV66.humans[0].hp, 0);
  assert.equal(parsed.save.reserveHuntV1, undefined);
  const game = fixture(parsed.save);
  assert.equal(readStored(game).reserveHuntV1, undefined);
  assert.equal(getReserveHuntView(game.save, CONTEXT).captives.length, 0);
  assert.deepEqual(readStored(game).gameReserveV66, parsed.save.gameReserveV66);
});

test('achat : échec Storage sans débit durable, réessai exact et rejeu sans doublon', () => {
  const game = fixture(), balanceBefore = game.save.profile.clanMarks;
  const offer = getReserveHuntView(game.save, CONTEXT).offers[0];
  const prepared = proposal(game, { type: 'buy', offerId: offer.id });
  const storedBefore = game.storage.getItem(KEY), backupBefore = new Map(game.storage.values);
  game.storage.failPrimary = true;
  const failed = writeSaveWithStatus(prepared.candidate, game.storage, KEY);
  assert.equal(failed.persisted, false);
  assert.equal(failed.failure, 'write-failed');
  assert.equal(game.storage.getItem(KEY), storedBefore);
  assert.deepEqual(game.storage.values, backupBefore);
  assert.equal(readStored(game).profile.clanMarks, balanceBefore);
  assert.equal(readStored(game).reserveHuntV1, undefined);

  game.storage.failPrimary = false;
  commit(game, prepared);
  assert.equal(game.save.profile.clanMarks, balanceBefore - offer.price);
  assert.equal(game.save.reserveHuntV1.captives.length, 1);
  const replay = runReserveHuntCommand(game.save, prepared.command, CONTEXT);
  assert(replay.ok, replay.message);
  assert.deepEqual(replay.update, {});
  const repeatWrite = writeSaveWithStatus({ ...game.save, ...replay.update }, game.storage, KEY);
  assert.equal(repeatWrite.persisted, true, repeatWrite.failure);
  game.save = repeatWrite.save;
  assert.equal(readStored(game).profile.clanMarks, balanceBefore - offer.price);
  assert.equal(readStored(game).reserveHuntV1.captives.length, 1);

  const secondOffer = getReserveHuntView(game.save, CONTEXT).offers[1];
  const divergent = runReserveHuntCommand(game.save, { ...prepared.command, offerId: secondOffer.id }, CONTEXT);
  assert.equal(divergent.ok, false);
  const forged = proposal(game, { type: 'buy', offerId: secondOffer.id });
  forged.candidate.reserveHuntV1.lastCommand.commandId = prepared.command.commandId;
  const stable = game.storage.getItem(KEY);
  const rejected = writeSaveWithStatus(forged.candidate, game.storage, KEY);
  assert.equal(rejected.persisted, false);
  assert.equal(rejected.failure, 'save-conflict');
  assert.equal(game.storage.getItem(KEY), stable);
});

test('writer : suppression, régression, remboursement associé et mauvaise campagne sont refusés', () => {
  const game = fixture();
  buyFirst(game);
  const old = structuredClone(game.save);
  act(game, { type: 'configure', draft: { ...game.save.reserveHuntV1.draft, headStartSeconds: 30 } });
  const stable = game.storage.getItem(KEY);
  const without = { ...game.save }; delete without.reserveHuntV1;
  for (const candidate of [without, { ...game.save, reserveHuntV1: null }, old]) {
    const result = writeSaveWithStatus(candidate, game.storage, KEY);
    assert.equal(result.persisted, false);
    assert.equal(result.failure, 'save-conflict');
    assert.equal(game.storage.getItem(KEY), stable);
  }
  const refund = proposal(game, { type: 'configure', draft: { ...game.save.reserveHuntV1.draft, headStartSeconds: 0 } });
  refund.candidate.profile = { ...refund.candidate.profile, clanMarks: refund.candidate.profile.clanMarks + 110 };
  const refusedRefund = writeSaveWithStatus(refund.candidate, game.storage, KEY);
  assert.equal(refusedRefund.persisted, false);
  assert.equal(refusedRefund.failure, 'save-conflict');
  assert.equal(game.storage.getItem(KEY), stable);
  const foreign = structuredClone(game.save);
  foreign.reserveHuntV1.ownerCreatedAt = '2026-12-09T14:00:00.000Z';
  assert.equal(parseSaveImport(JSON.stringify(foreign)).failure, 'invalid-save');
  assert.equal(writeSaveWithStatus(foreign, game.storage, KEY).persisted, false);
  assert.equal(game.storage.getItem(KEY), stable);
});

test('capture, reprise, bilan atomique en échec puis réessai et archivage passent par le writer réel', () => {
  const game = fixture();
  launchFirst(game);
  const identity = game.save.reserveHuntV1.captives[0].id;
  const launchBalance = game.save.profile.clanMarks;
  const activeParsed = parseSaveImport(game.storage.getItem(KEY));
  assert(activeParsed.save, activeParsed.failure);
  assert.equal(campaignWorldResumeV70(activeParsed.save, 'deck'), 'reserve-command');
  assert.equal(activeParsed.save.reserveHuntV1.active.runId, game.save.reserveHuntV1.active.runId);
  game.save = activeParsed.save;

  advanceUntil(game, field => {
    if (field.phase === 'insertion') return {};
    const target = field.prey[0], gap = target.x - field.player.x;
    return { move: gap > 55 ? 1 : gap < -55 ? -1 : 0, attack: 'stun', capture: true };
  }, field => field.prey[0].status === 'captured');
  assert(game.save.reserveHuntV1.active.prey[0].hp > 0);
  assert.equal(readStored(game).reserveHuntV1.captives[0].status, 'deployed');
  assert.equal(game.save.reserveHuntV1.history.length, 0);

  const terminalCommand = advanceUntil(game, field => ({
    move: field.player.x > 130 ? -1 : field.player.x < 110 ? 1 : 0, extract: true,
  }), terminal, { rejectTerminalOnce: true });
  assert.equal(game.save.reserveHuntV1.active.phase, 'returned');
  const returned = parseSaveImport(game.storage.getItem(KEY));
  assert(returned.save, returned.failure);
  assert.equal(returned.save.profile.clanMarks, launchBalance);
  assert.equal(returned.save.reserveHuntV1.captives[0].id, identity);
  assert.equal(returned.save.reserveHuntV1.captives[0].status, 'stasis');
  assert.equal(returned.save.reserveHuntV1.captives[0].recaptures, 1);
  assert.deepEqual(returned.save.reserveHuntV1.history[0].capturedIds, [identity]);
  assert.equal(campaignWorldResumeV70(returned.save, 'deck'), 'reserve-command', 'le bilan attend son archivage');

  const replay = runReserveHuntCommand(game.save, terminalCommand, CONTEXT);
  assert(replay.ok, replay.message);
  assert.deepEqual(replay.update, {});
  assert.equal(writeSaveWithStatus({ ...game.save, ...replay.update }, game.storage, KEY).persisted, true);
  assert.equal(readStored(game).reserveHuntV1.history.length, 1);
  assert.equal(readStored(game).reserveHuntV1.captives[0].recaptures, 1);
  act(game, { type: 'archive' });
  const archived = readStored(game);
  assert.equal(archived.reserveHuntV1.active, null);
  assert.equal(archived.reserveHuntV1.history.length, 1);
  assert.equal(campaignWorldResumeV70(archived, 'deck'), null);
  act(game, { type: 'restock' });
  assert.equal(readStored(game).reserveHuntV1.marketShipment, 2);
  assert.equal(readStored(game).reserveHuntV1.captives[0].id, identity);
});
