import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const bundle = await build({ stdin: { contents: [
  'export * from "./app/game/systems/pitCombat";',
  'export * from "./app/game/systems/pitCompanion";',
  'export * from "./app/game/systems/pitDlcCatalogue";',
  'export * from "./app/game/systems/pitDlcChallenges";',
  'export * from "./app/game/systems/pitReplay";',
  'export * from "./app/game/systems/pitTraining";',
].join('\n'), loader: 'ts', resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm' });
const p = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const owner = '2026-12-04T10:00:00.000Z';
const recipe = p.PIT_TRACKER_GAUNTLET_RECIPE;
const pack = p.getPitDlcPack('pit-tracker');
const challenge = pack.challenges.find(item => item.id === 'tracker-challenge-2');
const options = slot => ({ resultId: 'tracker-gauntlet-' + slot, ownerSaveCreatedAt: owner,
  playerSlot: slot, mode: 'cpu', installedPackIds: ['pit-tracker', 'pit-berserker'] });
const fighters = slot => slot === 0 ? ['tracker', 'berserker'] : ['berserker', 'tracker'];
const create = (slot = 0, extra = {}) => p.createPitCombatState(...fighters(slot), {
  arenaId: pack.stageIds[0], trackerTechnique: recipe, ...extra,
});

// Every state after frame zero comes from public inputs. No injected health,
// victory, positions, action phases or challenge counter can earn the reward.
function driveMatch(slot = 0, requestedCounters = 3) {
  let state = create(slot), session = p.createPitDlcChallengeSession(state, options(slot));
  const inputs = [], events = [];
  assert(session);
  for (let tick = 0; tick < 25_000 && state.phase !== 'match-over'; tick++) {
    const pair = [{}, {}], player = state.fighters[slot], rival = state.fighters[1 - slot];
    if (state.phase === 'round') {
      const distance = rival.x - player.x;
      if (Math.abs(distance) > 62) pair[slot] = distance > 0 ? { right: true } : { left: true };
      else if (player.phase === 'idle' && rival.phase === 'idle' && !rival.wakeInvulnerabilityFrames) {
        if (session.parries < requestedCounters) {
          pair[slot] = { attack: 'technique' };
          pair[1 - slot] = { attack: 'heavy' };
        } else pair[slot] = { attack: 'heavy' };
      }
    }
    inputs.push(pair);
    state = p.stepPitCombat(state, pair);
    events.push(...state.events);
    session = p.recordPitDlcChallengeFrame(session, state);
    assert.equal(state.fighters[slot].trackerTechnique, recipe, 'round transition retains the chosen technique');
    assert.equal(state.fighters[1 - slot].trackerTechnique, undefined, 'the rival never owns Tracker’s recipe');
    assert(state.techniqueEffects.every(effect => effect.techniqueId !== p.PIT_TRACKER_HOUND.id), 'the gauntlet never spawns a hound');
  }
  assert.equal(state.phase, 'match-over');
  assert.equal(state.matchWinnerId, 'tracker');
  assert.equal(session.valid, true);
  return { state, session, inputs, events, completion: p.finishPitDlcChallenges(session, state, p.createPitDlcProgress(owner)) };
}

test('the explicit technique is exactly the delivered archive; the default and other moves remain current', async () => {
  const source = JSON.parse(await readFile('dlc/the-pit/packs/pit-tracker/assets/data/fighter.json', 'utf8'));
  const chosen = p.getPitCombatFighterDefinition(create().fighters[0]);
  assert.deepEqual(chosen.technique, source.technique);
  assert.deepEqual(chosen.attacks.technique, source.attacks.technique);
  for (const move of ['light', 'medium', 'heavy']) assert.deepEqual(chosen.attacks[move], p.PIT_FIGHTERS.tracker.attacks[move]);
  const defaultState = p.createPitCombatState('tracker', 'berserker');
  assert.equal(defaultState.rules.trackerTechnique, undefined);
  assert.equal(defaultState.fighters[0].trackerTechnique, undefined);
  assert.equal(p.getPitCombatFighterDefinition(defaultState.fighters[0]).technique.id, p.PIT_TRACKER_HOUND.id);
  assert.equal(p.getPitDlcChallengeAvailability(challenge, 'tracker').available, true);
  assert.deepEqual(p.getPitDlcChallengeCombatOptions(challenge, 'tracker'), { trackerTechnique: recipe });
  assert.deepEqual(p.getPitDlcChallengeCombatOptions(pack.challenges[0], 'tracker'), {});
  assert.deepEqual(p.getPitDlcChallengeCombatOptions(challenge, 'berserker'), {});
  assert.equal(p.PIT_DLC_CATALOGUE.packs.filter(item => item.panorama && !item.runtimeArenaId).flatMap(item => item.challenges.filter(objective =>
    p.getPitDlcChallengeAvailability(objective, item.role === 'boss' ? 'jungle-hunter' : item.fighterId).available)).length, 54);
});

test('three actual counter impacts followed by a full win earn the original cosmetic from both player slots', () => {
  for (const slot of [0, 1]) {
    const run = driveMatch(slot);
    assert.equal(run.session.parries, 3);
    assert.equal(run.events.filter(event => event.type === 'hit' && event.attackerId === 'tracker' && event.attack === 'technique').length, 3);
    assert.equal(run.events.filter(event => event.type === 'hit' && event.defenderId === 'tracker').length, 0, 'successful counters cancel the real incoming contacts');
    assert.equal(run.completion.accepted, true);
    assert(run.completion.unlockedChallengeIds.includes(challenge.id));
    assert(run.completion.unlockedCosmeticIds.includes('tracker-cosmetic-2'));
    assert.deepEqual(p.deserializePitCombat(p.serializePitCombat(run.state)), run.state);
    assert.equal(p.rematchPitCombat(run.state).rules.trackerTechnique, recipe);
  }
});

test('guards, whiffs, distant attacks and ordinary hound hits never count as gauntlet counters', () => {
  for (const slot of [0, 1]) for (const scenario of ['guard', 'whiff', 'distant', 'hound']) {
    let state = create(slot, scenario === 'hound' ? { trackerTechnique: undefined } : {});
    const player = state.fighters[slot], rival = state.fighters[1 - slot];
    player.x = slot === 0 ? 420 : 482; rival.x = slot === 0 ? 482 : 420;
    if (scenario === 'distant') rival.x = slot === 0 ? 800 : 100;
    let session = p.createPitDlcChallengeSession(state, options(slot));
    const events = [];
    for (let frame = 0; frame < 110; frame++) {
      const pair = [{}, {}];
      if (scenario === 'guard') {
        pair[slot] = { guardHigh: true };
        if (frame === 0) pair[1 - slot] = { attack: 'medium' };
      } else {
        if (frame === 0) pair[slot] = { attack: 'technique' };
        if (scenario === 'distant' && frame === 0) pair[1 - slot] = { attack: 'heavy' };
      }
      state = p.stepPitCombat(state, pair); events.push(...state.events);
      session = p.recordPitDlcChallengeFrame(session, state);
    }
    assert.equal(session.parries, 0, scenario + ' J' + (slot + 1));
    if (scenario === 'guard') assert(events.some(event => event.type === 'block'));
    if (scenario === 'hound') assert(session.techniqueHits > 0, 'a real hound hit is still a technique hit, not a counter');
  }
  const two = driveMatch(0, 2);
  assert.equal(two.session.parries, 2);
  assert(!two.completion.unlockedChallengeIds.includes(challenge.id), 'two counters and a victory are insufficient');
});

test('counter recipes survive recording, serialization and playback without changing old V6/V11 behavior', async () => {
  for (const slot of [0, 1]) {
    const run = driveMatch(slot);
    const replay = p.recordPitReplay(run.inputs, { fighters: fighters(slot), arenaId: pack.stageIds[0], rules: { mode: 'match', trackerTechnique: recipe } });
    assert.equal(replay.engineVersion, 11);
    assert.equal(replay.rules.trackerTechnique, recipe);
    const restored = p.deserializePitReplay(p.serializePitReplay(replay));
    assert.deepEqual(p.playPitReplay(restored), run.state);
    assert.equal(p.createPitReplayCombatState(restored).fighters[slot].trackerTechnique, recipe);
    assert.equal(p.normalizePitReplay({ ...replay, rules: { mode: 'match' } }), null, 'removing the technique breaks the checksum');
    assert.equal(p.normalizePitReplay({ ...replay, engineVersion: 10 }), null, 'historical input engines reject the new opt-in field');
  }
  const old = JSON.parse(await readFile('tests/fixtures/pit-replay-v6-tracker-counter.json', 'utf8'));
  const normalized = p.normalizePitReplay(old);
  assert(normalized); assert.equal(normalized.metadata.checksum, old.metadata.checksum);
  assert.equal(p.playPitReplay(normalized).rules.trackerTechnique, undefined);
  const inputs = Array.from({ length: 60 }, (_, frame) => [frame === 0 ? { attack: 'technique' } : {}, {}]);
  const hound = p.recordPitReplay(inputs, { fighters: ['tracker', 'berserker'], rules: { mode: 'training' } });
  assert.equal(hound.rules.trackerTechnique, undefined);
  assert(p.playPitReplay(p.deserializePitReplay(p.serializePitReplay(hound))).techniqueEffects.some(effect => effect.techniqueId === p.PIT_TRACKER_HOUND.id));
});

test('saving an active counter resumes exactly; training reset retains its recipe and clears transient effects', () => {
  for (const slot of [0, 1]) {
    let direct = create(slot, { mode: 'training' });
    direct.fighters[0].x = 420; direct.fighters[1].x = 482;
    for (let frame = 0; frame < 10; frame++) {
      const inputs = [{}, {}];
      if (frame === 0) { inputs[slot] = { attack: 'technique' }; inputs[1 - slot] = { attack: 'heavy' }; }
      direct = p.stepPitCombat(direct, inputs);
    }
    assert(direct.techniqueEffects.some(effect => effect.techniqueId === p.PIT_TRACKER_LEGACY_COUNTER.id));
    let resumed = p.deserializePitCombat(p.serializePitCombat(direct));
    for (let frame = 0; frame < 60; frame++) {
      direct = p.stepPitCombat(direct, [{}, {}]);
      resumed = p.stepPitCombat(resumed, [{}, {}]);
      assert.deepEqual(resumed, direct);
    }
    const reset = p.resetPitTrainingPositions(resumed);
    assert.equal(reset.frame, 0); assert.deepEqual(reset.techniqueEffects, []);
    assert.equal(reset.rules.trackerTechnique, recipe);
    assert.equal(reset.fighters[slot].trackerTechnique, recipe);
    assert.equal(p.getPitCombatFighterDefinition(reset.fighters[slot]).technique.id, p.PIT_TRACKER_LEGACY_COUNTER.id);
    assert.deepEqual(p.deserializePitCombat(p.serializePitCombat(reset)), reset);
  }
});

test('Tracker’s selected counter coexists with the opponent’s versioned workbook recipe in states and replays', () => {
  for (const normalMoves of ['workbook-v104', 'workbook-v105', 'workbook-v106', 'workbook-v107']) {
    const rules = { mode: 'training', trackerTechnique: recipe, normalMoves };
    let direct = p.createPitCombatState('tracker', 'scar', rules);
    const inputs = Array.from({ length: 60 }, (_, frame) => [frame === 0 ? { attack: 'technique' } : {}, {}]);
    for (const pair of inputs) direct = p.stepPitCombat(direct, pair);
    const replay = p.recordPitReplay(inputs, { fighters: ['tracker', 'scar'], rules });
    assert.deepEqual(p.playPitReplay(p.deserializePitReplay(p.serializePitReplay(replay))), direct);
    assert.deepEqual(p.deserializePitCombat(p.serializePitCombat(direct)), direct);
    assert.equal(direct.fighters[0].normalMovesRecipe, undefined);
    assert.equal(direct.fighters[1].trackerTechnique, undefined);
    assert.equal(direct.fighters[1].normalMovesRecipe, normalMoves);
  }
});

test('unknown, foreign, changing and legacy-injected recipes are rejected', () => {
  assert.throws(() => create(0, { trackerTechnique: 'invented' }));
  assert.equal(create(0, { movesets: 'legacy' }).rules.trackerTechnique, recipe, 'authored-profile opt-out is independent from an explicitly selected Tracker technique');
  assert.throws(() => p.createPitCombatState('scar', 'berserker', { trackerTechnique: recipe }));
  for (const mutate of [
    state => { delete state.rules.trackerTechnique; },
    state => { delete state.fighters[0].trackerTechnique; },
    state => { state.fighters[1].trackerTechnique = recipe; },
    state => { state.rules.trackerTechnique = 'invented'; },
    state => { state.version = 6; },
  ]) {
    const state = create(); mutate(state);
    assert.throws(() => p.deserializePitCombat(JSON.stringify(state)));
  }
  const state = create(), session = p.createPitDlcChallengeSession(state, options(0));
  const next = p.stepPitCombat(state, [{}, {}]);
  delete next.rules.trackerTechnique; delete next.fighters[0].trackerTechnique;
  assert.equal(p.recordPitDlcChallengeFrame(session, next).valid, false);
});

test('the reward remains installed-pack and owner scoped, durable, and deduplicated', () => {
  const state = create();
  for (const mode of ['local', 'training', 'replay']) assert.equal(p.createPitDlcChallengeSession(state, { ...options(0), mode }), null);
  assert.equal(p.createPitDlcChallengeSession(state, { ...options(0), installedPackIds: [] }), null);
  const run = driveMatch(), other = '2026-12-04T11:00:00.000Z';
  assert.equal(p.finishPitDlcChallenges(run.session, run.state, p.createPitDlcProgress(other)).accepted, false);
  assert.equal(p.finishPitDlcChallenges(run.session, run.state, run.completion.progress).accepted, false);
  const storage = new Map([['yautja-long-hunt.the-pit', 'canonical-save-untouched']]);
  const adapter = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  assert(p.savePitDlcProgress(run.completion.progress, adapter));
  assert.deepEqual(p.loadPitDlcProgress(owner, adapter).progress, run.completion.progress);
  assert.equal(p.loadPitDlcProgress(other, adapter).progress.completedChallengeIds.length, 0);
  assert.equal(storage.get('yautja-long-hunt.the-pit'), 'canonical-save-untouched');
  const foreignKey = p.pitDlcProgressStorageKey(other);
  storage.set(foreignKey, JSON.stringify(run.completion.progress));
  assert.equal(p.loadPitDlcProgress(other, adapter).failure, 'owner-conflict');
  assert.equal(p.savePitDlcProgress(p.createPitDlcProgress(other), adapter), false);
  assert.equal(storage.get(foreignKey), JSON.stringify(run.completion.progress));
});
