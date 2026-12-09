import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';

const source = homeworldSceneSsrV78();
const { defaultSave, writeSaveWithStatus, parseSaveImport } = source.load('app/game/save.ts');
const { runReserveHuntCommand, getReserveHuntView, normalizeReserveHuntV1 } = source.load('app/game/systems/reserveHuntV1.ts');
const { stepReserveHuntField } = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const { campaignWorldResumeV70 } = source.load('app/game/systems/campaignWorldResumeV70.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const OWNER = '2026-12-08T14:00:00.000Z', KEY = 'reserve-hybrid-campaign-test';
const CONTEXT = { shipId: 'game-preserve-ship', personalShipAvailable: true };
let serial = 0;
function fixture() {
  const save = defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  const values = new Map();
  const storage = { failPrimary: false,
    getItem: key => values.get(key) ?? null, removeItem: key => values.delete(key),
    setItem(key, value) { if (key === KEY && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError'); values.set(key, value); },
  };
  const first = writeSaveWithStatus(save, storage, KEY); assert(first.persisted, first.failure);
  return { save: first.save, storage };
}
function read(game) {
  const parsed = parseSaveImport(game.storage.getItem(KEY)); assert(parsed.save, parsed.failure); return parsed.save;
}
function proposal(game, payload) {
  const command = { ...payload, ownerCreatedAt: OWNER, expectedRevision: game.save.reserveHuntV1?.revision ?? 0, commandId: `reserve-hybrid-test:${++serial}` };
  const before = JSON.stringify(game.save), result = runReserveHuntCommand(game.save, command, CONTEXT);
  assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before, 'le réducteur ne modifie pas son entrée');
  return { command, candidate: { ...game.save, ...result.update } };
}
function commit(game, prepared) {
  const written = writeSaveWithStatus(prepared.candidate, game.storage, KEY); assert(written.persisted, `${prepared.command.type}: ${written.failure}`);
  game.save = written.save; assert.deepEqual(read(game).reserveHuntV1, written.save.reserveHuntV1);
  return prepared.command;
}
const act = (game, payload) => commit(game, proposal(game, payload));
function launch(game, worldId = 'vharuun', layout = 'hybrid-v2') {
  act(game, { type: 'buy', offerId: getReserveHuntView(game.save, CONTEXT).offers[0].id });
  act(game, { type: 'configure', draft: { ...game.save.reserveHuntV1.draft, worldId,
    preyIds: game.save.reserveHuntV1.captives.map(c => c.id), doctrine: 'rogue', preyArmament: 'disarmed', headStartSeconds: 0 } });
  return act(game, { type: 'launch', ...(layout ? { layout } : {}) });
}
const terminal = f => f.phase === 'returned' || f.phase === 'incapacitated';
function advance(game, choose, stop, { limit = 10000, rejectOnce = false } = {}) {
  let steps = 0, rejected = false, lastCommand = null;
  while (!stop(game.save.reserveHuntV1.active) && steps < limit) {
    let predicted = game.save.reserveHuntV1.active; const frames = [];
    while (frames.length < 120 && steps < limit && !stop(predicted) && !terminal(predicted)) {
      const input = choose(predicted); frames.push(input); predicted = stepReserveHuntField(predicted, input); steps++;
    }
    assert(frames.length, 'la chasse reste jouable jusqu’à l’objectif');
    const prepared = proposal(game, { type: 'field-advance', frames });
    if (rejectOnce && !rejected) {
      const bytes = game.storage.getItem(KEY); game.storage.failPrimary = true;
      const refused = writeSaveWithStatus(prepared.candidate, game.storage, KEY);
      assert.equal(refused.persisted, false); assert.equal(refused.failure, 'write-failed');
      assert.equal(game.storage.getItem(KEY), bytes, 'le refus conserve tous les secteurs au même checkpoint');
      game.storage.failPrimary = false; rejected = true;
    }
    lastCommand = commit(game, prepared);
    assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'chaque lot de contrôles rejoue le même territoire');
  }
  assert(stop(game.save.reserveHuntV1.active), `objectif physique atteint en ${limit} ticks; dernier état ${JSON.stringify({ scene: game.save.reserveHuntV1.active.hybrid?.sceneId, player: game.save.reserveHuntV1.active.player, event: game.save.reserveHuntV1.active.lastEvent })}`);
  if (rejectOnce) assert(rejected);
  return lastCommand;
}

test('quatre départs hybrides : coût unique, sauvegarde relue et ancien départ inchangé', () => {
  for (const world of worlds.RESERVE_HUNT_WORLDS_V2) {
    const game = fixture(), command = launch(game, world.id), field = game.save.reserveHuntV1.active;
    assert.equal(field.hybrid.version, 2); assert.equal(field.hybrid.sceneId, world.entrySceneId);
    assert.equal(game.save.profile.clanMarks, 10000 - 110 - field.paidCost);
    assert.equal(normalizeReserveHuntV1(game.save.reserveHuntV1, OWNER)?.active.hybrid.version, 2);
    assert.equal(campaignWorldResumeV70(read(game), 'deck'), 'reserve-command');
    const repeated = runReserveHuntCommand(game.save, command, CONTEXT); assert(repeated.ok); assert.deepEqual(repeated.update, {});
  }
  const legacy = fixture(); launch(legacy, 'vharuun', null);
  assert.equal(legacy.save.reserveHuntV1.active.hybrid, undefined);
  const corrupt = { ...legacy.save.reserveHuntV1.lastCommand, layout: 'hybrid-v9' };
  assert.equal(runReserveHuntCommand(legacy.save, corrupt, CONTEXT).ok, false);
});

test('passages physiques des trois vues : identité, reprise, refus puis réessai atomique', () => {
  const game = fixture(); launch(game);
  const pilot = reserveHuntDriverV2(worlds), world = worlds.reserveHuntWorldV2('vharuun');
  const identity = game.save.reserveHuntV1.active.prey[0].id, balance = game.save.profile.clanMarks;
  advance(game, () => ({}), f => f.phase === 'hunt');
  const side = world.scenes.find(s => s.mode === 'side');
  advance(game, f => pilot.travel(f, side.id), f => f.hybrid.sceneId === side.id, { rejectOnce: true });
  const sideCheckpoint = read(game); assert.equal(sideCheckpoint.reserveHuntV1.active.hybrid.sceneId, side.id);
  assert.equal(sideCheckpoint.reserveHuntV1.active.prey[0].id, identity); game.save = sideCheckpoint;
  const belt = world.scenes.find(s => s.mode === 'belt'); let jumped = false;
  advance(game, f => { const input = pilot.travel(f, belt.id); if (f.hybrid.player.z > 20) jumped = true; return input; }, f => f.hybrid.sceneId === belt.id);
  assert(jumped, 'la traversée latérale utilise le vrai saut pour franchir le relief');
  assert(game.save.reserveHuntV1.active.hybrid.visitedSceneIds.includes(side.id));
  assert.equal(game.save.profile.clanMarks, balance, 'un changement de caméra ne débite rien');
  assert.equal(game.save.reserveHuntV1.active.prey[0].id, identity, 'aucune nouvelle vague ou identité à l’entrée du combat');
  assert.equal(game.save.reserveHuntV1.captives[0].status, 'deployed');
  const good = read(game), forged = structuredClone(good);
  forged.reserveHuntV1.active.hybrid.sceneId = world.entrySceneId;
  assert.equal(writeSaveWithStatus(forged, game.storage, KEY).persisted, false, 'un changement de scène hors commande est refusé');
  assert.deepEqual(read(game).reserveHuntV1, good.reserveHuntV1);
});

test('recapture réelle, retour à travers les secteurs et bilan unique conservent le même captif', () => {
  const game = fixture(); launch(game); const pilot = reserveHuntDriverV2(worlds), world = worlds.reserveHuntWorldV2('vharuun');
  const identity = game.save.reserveHuntV1.captives[0].id;
  advance(game, f => {
    if (f.phase === 'insertion') return {};
    const target = f.prey[0], location = f.hybrid.actors[target.id];
    if (location.sceneId !== f.hybrid.sceneId) return pilot.travel(f, location.sceneId);
    return { ...pilot.toward(f, target), attack: 'stun', capture: true };
  }, f => f.prey[0].status === 'captured', { limit: 9000 });
  assert.equal(game.save.reserveHuntV1.captives[0].status, 'deployed', 'la stase attend le retour');
  const finalCommand = advance(game, f => f.hybrid.sceneId !== world.extraction.sceneId
    ? pilot.travel(f, world.extraction.sceneId)
    : { ...pilot.toward(f, world.extraction), extract: true }, terminal);
  assert.equal(game.save.reserveHuntV1.active.phase, 'returned');
  assert.equal(read(game).reserveHuntV1.captives[0].status, 'stasis');
  assert.equal(game.save.reserveHuntV1.captives[0].id, identity);
  assert.equal(game.save.reserveHuntV1.captives[0].recaptures, 1);
  assert.deepEqual(game.save.reserveHuntV1.history[0].capturedIds, [identity]);
  const replay = runReserveHuntCommand(game.save, finalCommand, CONTEXT); assert(replay.ok); assert.deepEqual(replay.update, {});
  act(game, { type: 'archive' }); assert.equal(read(game).reserveHuntV1.active, null);
  assert.equal(game.save.reserveHuntV1.history.length, 1);
});
