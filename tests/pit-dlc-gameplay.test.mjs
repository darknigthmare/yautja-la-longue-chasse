import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import { build } from 'esbuild';

// A small closed catalogue exercises the complete runtime independently from
// pack artwork. The fixture uses registered fighters and the production IDs.
const kinds = ['victory', 'perfect', 'time-limit', 'technique-hits', 'throws', 'parries'];
const packs = ['jungle-hunter', 'city-hunter', 'scarface', 'kok-warlord'].map(fighterId => ({
  id: `pit-${fighterId}`, fighterId, title: fighterId, role: fighterId === 'kok-warlord' ? 'boss' : 'fighter',
  stageIds: [1, 2].map(sector => `arena-dlc-${fighterId}-0${sector}`),
  stages: [0, 1].map(sector => ({ id: `arena-dlc-${fighterId}-0${sector + 1}`, name: `${fighterId} ${sector + 1}`, setting: 'Test route', sector })),
  challenges: kinds.map(kind => ({ id: `${fighterId}-${kind}`, title: kind, objective: kind, kind,
    target: kind === 'time-limit' ? 80 : 1, cosmeticReward: `${fighterId}-reward-${kind}` })),
  rewards: kinds.map(kind => `${fighterId}-reward-${kind}`),
}));
const shippedCatalogue = JSON.parse(await fs.readFile(new URL('../app/game/systems/pitDlcCatalogue.generated.json', import.meta.url), 'utf8'));
const campaignRivals = JSON.parse(await fs.readFile(new URL('../app/game/data/pitCampaignRivals.json', import.meta.url), 'utf8'));
const [arid, mutated] = ['original-arid-ermit-yautja', 'original-mutated-yautja'].map(id => shippedCatalogue.packs.find(pack => pack.fighterId === id));
const catalogue = { schemaVersion: 1, gameId: 'yautja-the-pit', contentVersion: 'pit-dlc-v1', packs: [...packs, arid, mutated] };
const bundle = await build({
  stdin: { contents: [
    'export * from "./app/game/systems/pitCombat";',
    'export * from "./app/game/systems/pitStageJourney";',
    'export * from "./app/game/systems/pitReplay";',
    'export * from "./app/game/systems/pitDlcChallenges";',
  ].join('\n'), loader: 'ts', resolveDir: process.cwd() },
  plugins: [{ name: 'closed-dlc-fixture', setup(builder) {
    builder.onLoad({ filter: /pitDlcCatalogue\.generated\.json$/ }, () => ({ contents: JSON.stringify(catalogue), loader: 'json' }));
  } }],
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const p = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const owner = '2026-09-20T12:00:00.000Z';
const installedPackIds = packs.map(pack => pack.id);
const arena = 'arena-dlc-jungle-hunter-01';
const sessionOptions = (extra = {}) => ({ resultId: 'pit-dlc-result-1', ownerSaveCreatedAt: owner, playerSlot: 0, mode: 'cpu', installedPackIds, ...extra });
function create(extra = {}) {
  return p.createPitCombatState('jungle-hunter', 'city-hunter', { arenaId: arena, ...extra });
}
function project(state) {
  const frames = [];
  for (let i = 0; i < 56; i += 1) {
    state = p.stepPitCombat(state, [i === 0 ? { throw: true } : {}, {}]);
    frames.push(state);
  }
  return { state, frames, transfer: frames.find(frame => frame.events.some(event => event.type === 'stage-transfer')) };
}
function driveMatch({ resultId = 'pit-dlc-result-1', winnerSlot = 0, waitFrames = 0, chip = false, counter = false, throws = false, technique = false, boss = false, initialState, installed = installedPackIds } = {}) {
  let state = initialState ?? p.createPitCombatState(counter ? 'scarface' : 'jungle-hunter', boss ? 'kok-warlord' : 'city-hunter', {
    arenaId: boss ? 'arena-dlc-kok-warlord-01' : counter ? 'arena-dlc-scarface-01' : arena,
  });
  if (chip || counter) { state.fighters[0].x = 420; state.fighters[1].x = 482; }
  let session = p.createPitDlcChallengeSession(state, sessionOptions({ resultId, installedPackIds: installed }));
  assert(session);
  const events = [];
  let specialUsed = false;
  for (let guard = 0; guard < 25_000 && state.phase !== 'match-over'; guard += 1) {
    let inputs = [{}, {}];
    if (chip && guard < 42) {
      inputs = [{ guardHigh: true }, guard === 0 ? { attack: 'heavy' } : {}];
    } else if (counter && guard < 80) {
      inputs = guard === 0 ? [{ attack: 'technique' }, { attack: 'heavy' }] : [{}, {}];
    } else if (state.frame >= waitFrames && state.phase === 'round') {
      const attacker = state.fighters[winnerSlot], defender = state.fighters[winnerSlot === 0 ? 1 : 0];
      const distance = defender.x - attacker.x;
      if (Math.abs(distance) > 72) inputs[winnerSlot] = distance > 0 ? { right: true } : { left: true };
      else if (defender.phase !== 'knockdown' && defender.wakeInvulnerabilityFrames === 0 && attacker.phase === 'idle') {
        if (!specialUsed && (throws || technique)) {
          inputs[winnerSlot] = throws ? { throw: true } : { attack: 'technique' };
          specialUsed = true;
        } else inputs[winnerSlot] = { attack: 'heavy' };
      }
    }
    state = p.stepPitCombat(state, inputs);
    events.push(...state.events);
    session = p.recordPitDlcChallengeFrame(session, state);
  }
  assert.equal(state.phase, 'match-over', 'scripted authoritative duel reaches a real final result');
  assert.equal(session.valid, true);
  return { state, session, events, result: p.finishPitDlcChallenges(session, state, p.createPitDlcProgress(owner)) };
}

test('every registered pack has its own route, second-sector art and neutral direct selection', () => {
  for (const pack of packs) {
    const [first, second] = pack.stageIds;
    assert(p.PIT_ARENA_IDS.includes(first)); assert(p.PIT_ARENA_IDS.includes(second));
    const journey = p.getPitStageJourneyForArena(first)?.id;
    assert(journey); assert.equal(p.getPitStageJourneyForArena(second), undefined);
    assert.deepEqual(p.pitStageJourneyArtIds(first, journey), [first, second]);
    assert.deepEqual(p.pitStageJourneyArtIds(second), [second]);
    const neutral = create({ arenaId: second });
    assert.equal(neutral.stageJourney, undefined);
    assert.throws(() => create({ arenaId: second, stageJourney: journey }));
    assert.throws(() => create({ arenaId: first, stageJourney: 'dlc-invented-passage-v1' }));
  }
});
test('a confirmed DLC border throw transfers both actors atomically, retaining health and all resolved combat resources', () => {
  for (const pack of packs) for (const side of [-1, 1]) {
    const state = create({ mode: 'training', arenaId: pack.stageIds[0], stageJourney: p.getPitStageJourneyForArena(pack.stageIds[0])?.id });
    state.fighters[0].x = side === 1 ? 800 : 160; state.fighters[1].x = side === 1 ? 862 : 98;
    state.fighters[0].facing = side; state.fighters[1].facing = -side;
    const neutral = structuredClone(state); delete neutral.rules.stageJourney; delete neutral.stageJourney;
    const moved = project(state), control = project(neutral);
    assert(moved.transfer); assert.equal(moved.state.stageJourney.id, state.rules.stageJourney);
    assert.equal(p.pitStageSceneArena(moved.state), pack.stageIds[1]);
    assert.equal(moved.state.arenaId, pack.stageIds[0]);
    const corresponding = control.frames.find(frame => frame.frame === moved.transfer.frame);
    for (const slot of [0, 1]) for (const field of ['health', 'traque', 'roundsWon', 'knockdownFrames', 'stunFrames']) {
      assert.equal(moved.transfer.fighters[slot][field], corresponding.fighters[slot][field], field);
    }
    assert.deepEqual(moved.transfer.fighters.map(fighter => fighter.x), side === 1 ? [300, 660] : [660, 300]);
    assert.deepEqual(p.deserializePitCombat(p.serializePitCombat(moved.state)), moved.state);
  }
});
test('DLC transfer obeys KO precedence and resets to the correct first sector next round', () => {
  const state = create({ stageJourney: p.getPitStageJourneyForArena(arena)?.id });
  state.fighters[0].x = 800; state.fighters[1].x = 862; state.fighters[1].health = 1;
  let result = project(state).state;
  assert.equal(result.phase, 'round-over'); assert.equal(result.stageJourney.sector, 'sas');
  while (result.phase === 'round-over') result = p.stepPitCombat(result, [{}, {}]);
  assert.equal(result.round, 2); assert.equal(result.stageJourney.id, state.rules.stageJourney);
  assert.equal(p.pitStageSceneArena(result), arena);
});
test('public input replay preserves each DLC route deterministically and legacy V5 remains compatible', async () => {
  const old = JSON.parse(await fs.readFile(new URL('./fixtures/pit-replay-v5-reserve-throw.json', import.meta.url), 'utf8'));
  const normalized = p.normalizePitReplay(old); assert(normalized);
  assert.equal(normalized.metadata.checksum, 'fe79febd');
  assert.equal(p.playPitReplay(normalized).stageJourney, undefined);
  const reader = p.createPitReplayReader(normalized), inputs = [];
  while (!reader.done) inputs.push(reader.next().value.inputs);
  for (const pack of packs) {
    const arenaId = pack.stageIds[0], stageJourney = p.getPitStageJourneyForArena(arenaId)?.id;
    const replay = p.recordPitReplay(inputs, { fighters: old.fighters, arenaId, rules: { mode: 'training', stageJourney } });
    const restored = p.deserializePitReplay(p.serializePitReplay(replay));
    const final = p.playPitReplay(restored);
    let direct = p.createPitCombatState(...old.fighters, { arenaId, stageJourney, mode: 'training' });
    for (const pair of inputs) direct = p.stepPitCombat(direct, pair);
    assert.equal(p.serializePitCombat(final), p.serializePitCombat(direct));
    assert.equal(p.pitStageSceneArena(final), pack.stageIds[1]);
    assert.equal(p.normalizePitReplay({ ...replay, arenaId: pack.stageIds[1] }), null);
    assert.equal(p.normalizePitReplay({ ...replay, engineVersion: 5 }), null);
  }
});
test('only installed live solo matches with the pack fighter or an opposing boss can start a challenge', () => {
  const state = create(); assert(p.createPitDlcChallengeSession(state, sessionOptions()));
  for (const mode of ['local', 'training', 'replay']) assert.equal(p.createPitDlcChallengeSession(state, sessionOptions({ mode })), null);
  assert.equal(p.createPitDlcChallengeSession(state, sessionOptions({ installedPackIds: [] })), null);
  assert.equal(p.createPitDlcChallengeSession(state, sessionOptions({ installedPackIds: ['pit-jungle-hunter'] })), null);
  assert.equal(p.createPitDlcChallengeSession(state, sessionOptions({ ownerSaveCreatedAt: 'invalid' })), null);
  assert.equal(p.createPitDlcChallengeSession(create({ arenaId: 'arena-dlc-city-hunter-01' }), sessionOptions()), null);
  assert.equal(p.createPitDlcChallengeSession(p.stepPitCombat(state, [{}, {}]), sessionOptions()), null);
  const bossPlayer = p.createPitCombatState('kok-warlord', 'jungle-hunter', { arenaId: 'arena-dlc-kok-warlord-01' });
  assert.equal(p.createPitDlcChallengeSession(bossPlayer, sessionOptions()), null);
  const bossOpponent = p.createPitCombatState('jungle-hunter', 'kok-warlord', { arenaId: 'arena-dlc-kok-warlord-01' });
  assert(p.createPitDlcChallengeSession(bossOpponent, sessionOptions()));
});
test('existing original-fighter titles survive reclassification, and native campaign rivals need no optional grant', () => {
  const state = p.createPitCombatState(arid.fighterId, mutated.fighterId, { arenaId: arid.stageIds[0] });
  assert.equal(p.createPitDlcChallengeSession(state, sessionOptions({ installedPackIds: [] })), null);
  assert.equal(p.createPitDlcChallengeSession(state, sessionOptions({ installedPackIds: [arid.id] })), null);
  const won = driveMatch({ initialState: state, installed: [arid.id, mutated.id], resultId: 'base-victory' });
  const challenge = arid.challenges.find(entry => entry.kind === 'victory');
  assert.ok(won.result.unlockedChallengeIds.includes(challenge.id));
  assert.ok(won.result.unlockedCosmeticIds.includes(challenge.cosmeticReward));
  const storage = new Map();
  const adapter = {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)};
  assert.equal(p.savePitDlcProgress(won.result.progress, adapter), true);
  assert.deepEqual(p.loadPitDlcProgress(owner, adapter).progress, won.result.progress);
  const versusNative = p.createPitCombatState('jungle-hunter', campaignRivals[0].id, { arenaId: arena });
  assert.equal(p.createPitDlcChallengeSession(versusNative, sessionOptions({ installedPackIds: [] })), null);
  assert.ok(p.createPitDlcChallengeSession(versusNative, sessionOptions({ installedPackIds: ['pit-jungle-hunter'] })));
});
test('real final wins unlock matching cosmetics once; losses and unfinished duels never unlock', () => {
  const win = driveMatch(); assert(win.result.accepted);
  assert(win.result.unlockedChallengeIds.includes('jungle-hunter-victory'));
  assert(win.result.unlockedChallengeIds.includes('jungle-hunter-perfect'));
  assert(win.result.unlockedChallengeIds.includes('jungle-hunter-time-limit'));
  assert.equal(win.result.unlockedCosmeticIds.length, win.result.unlockedChallengeIds.length);
  const duplicate = p.finishPitDlcChallenges(win.session, win.state, win.result.progress);
  assert.equal(duplicate.accepted, false); assert.deepEqual(duplicate.unlockedChallengeIds, []);
  const lose = driveMatch({ winnerSlot: 1, resultId: 'pit-loss' });
  assert(lose.result.accepted); assert.deepEqual(lose.result.unlockedChallengeIds, []);
  assert.deepEqual(lose.result.progress.unlockedCosmeticIds, []);
  const initial = create(), session = p.createPitDlcChallengeSession(initial, sessionOptions());
  assert.equal(p.finishPitDlcChallenges(session, initial, p.createPitDlcProgress(owner)).accepted, false);
});
test('perfect checks earlier chip damage across rounds, and time limits count active whole-match frames', () => {
  const chipped = driveMatch({ chip: true });
  assert(chipped.events.some(event => event.type === 'block' && event.defenderId === 'jungle-hunter' && event.damage > 0));
  assert.equal(chipped.state.fighters[0].health, p.PIT_FIGHTERS['jungle-hunter'].maxHealth, 'final round alone looks perfect');
  assert(chipped.session.damageTaken > 0);
  assert(chipped.result.unlockedChallengeIds.includes('jungle-hunter-victory'));
  assert(!chipped.result.unlockedChallengeIds.includes('jungle-hunter-perfect'));
  const slow = driveMatch({ waitFrames: 5_500 });
  assert(slow.session.activeFrames > 80 * 60);
  assert(!slow.result.unlockedChallengeIds.includes('jungle-hunter-time-limit'));
  assert(slow.result.unlockedChallengeIds.includes('jungle-hunter-victory'));
});
test('only confirmed damaging special hits and counter techniques satisfy their challenge kinds', () => {
  const thrown = driveMatch({ throws: true });
  assert(thrown.events.some(event => event.type === 'hit' && event.attack === 'throw'));
  assert(thrown.result.unlockedChallengeIds.includes('jungle-hunter-throws'));
  const technique = driveMatch({ technique: true });
  assert(technique.session.techniqueHits > 0);
  assert(technique.result.unlockedChallengeIds.includes('jungle-hunter-technique-hits'));
  assert(!technique.result.unlockedChallengeIds.includes('jungle-hunter-parries'));
  const counter = driveMatch({ counter: true });
  assert(counter.session.parries > 0);
  assert(counter.result.unlockedChallengeIds.includes('scarface-parries'));
});
test('boss rewards are earned by defeating the boss, without making it a playable fighter', () => {
  const boss = driveMatch({ boss: true });
  assert.equal(boss.state.matchWinnerId, 'jungle-hunter');
  assert(boss.result.unlockedChallengeIds.includes('kok-warlord-victory'));
  assert(!p.PIT_PLAYABLE_FIGHTER_IDS.includes('kok-warlord'));
});
test('frame deduplication prevents multiplied hits and skipped simulation cannot issue rewards', () => {
  let state = create(), session = p.createPitDlcChallengeSession(state, sessionOptions());
  state = p.stepPitCombat(state, [{}, {}]); session = p.recordPitDlcChallengeFrame(session, state);
  assert.equal(p.recordPitDlcChallengeFrame(session, state), session);
  state = p.stepPitCombat(p.stepPitCombat(state, [{}, {}]), [{}, {}]);
  assert.equal(p.recordPitDlcChallengeFrame(session, state).valid, false);
  const win = driveMatch();
  assert.equal(p.finishPitDlcChallenges({ ...win.session, valid: false }, win.state, p.createPitDlcProgress(owner)).accepted, false);
});
test('validated profile sidecar survives uninstall, rejects forged rewards, isolates owners and retains dedupe across reload', () => {
  const map = new Map(), storage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  const win = driveMatch();
  assert(p.savePitDlcProgress(win.result.progress, storage));
  const loaded = p.loadPitDlcProgress(owner, storage); assert.equal(loaded.failure, null);
  assert.deepEqual(loaded.progress, win.result.progress);
  // No installed-pack argument is involved in load: absence never strips unlocks.
  assert.equal(p.createPitDlcChallengeSession(create(), sessionOptions({ installedPackIds: [] })), null);
  assert.deepEqual(p.loadPitDlcProgress(owner, storage).progress, win.result.progress);
  assert.equal(p.finishPitDlcChallenges(win.session, win.state, loaded.progress).accepted, false);
  assert.equal(p.validatePitDlcProgress({ ...loaded.progress, unlockedCosmeticIds: ['invented-reward'] }), null);
  assert.equal(p.validatePitDlcProgress({ ...loaded.progress, processedResultIds: [] }), null);
  const other = '2026-09-21T12:00:00.000Z';
  assert.deepEqual(p.loadPitDlcProgress(other, storage).progress.completedChallengeIds, []);
  const key = p.pitDlcProgressStorageKey(other);
  map.set(key, JSON.stringify(loaded.progress));
  assert.equal(p.loadPitDlcProgress(other, storage).failure, 'owner-conflict');
  assert.equal(p.savePitDlcProgress(p.createPitDlcProgress(other), storage), false);
  assert.equal(map.get(key), JSON.stringify(loaded.progress));
});
test('sidecar persistence merges concurrent unlocks without resetting prior results or the base PIT save', () => {
  const map = new Map([['yautja-long-hunt.the-pit', 'canonical-save-untouched']]);
  const storage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  const first = driveMatch({ resultId: 'pit-one' }), second = driveMatch({ throws: true, resultId: 'pit-two' });
  assert(p.savePitDlcProgress(first.result.progress, storage));
  assert(p.savePitDlcProgress(second.result.progress, storage));
  const progress = p.loadPitDlcProgress(owner, storage).progress;
  assert.deepEqual(progress.processedResultIds, ['pit-one', 'pit-two']);
  assert(progress.completedChallengeIds.includes('jungle-hunter-throws'));
  assert.equal(map.get('yautja-long-hunt.the-pit'), 'canonical-save-untouched');
  const unavailable = { getItem() { throw new Error('disabled'); }, setItem() { throw new Error('disabled'); } };
  assert.equal(p.loadPitDlcProgress(owner, unavailable).failure, 'unavailable');
  assert.equal(p.savePitDlcProgress(progress, unavailable), false);
});

test('the eighteen historical packs expose thirty-six valid stages, deterministic routes and achievable authored challenge kinds', async () => {
  const actualBundle = await build({
    stdin: { contents: [
      'export * from "./app/game/systems/pitCombat";',
      'export * from "./app/game/systems/pitStageJourney";',
      'export * from "./app/game/systems/pitReplay";',
      'export * from "./app/game/systems/pitDlcCatalogue";',
      'export * from "./app/game/systems/pitDlcChallenges";',
    ].join('\n'), loader: 'ts', resolveDir: process.cwd() },
    bundle: true, write: false, platform: 'node', format: 'esm',
  });
  const live = await import(`data:text/javascript;base64,${Buffer.from(actualBundle.outputFiles[0].text).toString('base64')}`);
  const historicalPacks = live.PIT_DLC_CATALOGUE.packs.filter(pack => pack.panorama);
  assert.equal(historicalPacks.length, 18);
  const historicalStageIds = historicalPacks.flatMap(pack => pack.stageIds);
  assert.equal(historicalStageIds.length, 36);
  assert.equal(new Set(historicalStageIds).size, 36);
  const old = JSON.parse(await fs.readFile(new URL('./fixtures/pit-replay-v5-reserve-throw.json', import.meta.url), 'utf8'));
  const reader = live.createPitReplayReader(live.normalizePitReplay(old)), inputs = [];
  while (!reader.done) inputs.push(reader.next().value.inputs);
  const challengeIds = new Set();
  for (const pack of historicalPacks) {
    const arenaId = pack.stageIds[0], stageJourney = live.getPitStageJourneyForArena(arenaId)?.id;
    assert(stageJourney); assert.equal(pack.stageIds.length, 2); assert.equal(pack.challenges.length, 3);
    const replay = live.recordPitReplay(inputs, { fighters: old.fighters, arenaId, rules: { mode: 'training', stageJourney } });
    const final = live.playPitReplay(live.deserializePitReplay(live.serializePitReplay(replay)));
    assert.equal(live.pitStageSceneArena(final), pack.stageIds[1]);
    assert.equal(final.stageJourney.id, stageJourney);
    assert.deepEqual(live.deserializePitCombat(live.serializePitCombat(final)), final);
    for (const challenge of pack.challenges) {
      assert(!challengeIds.has(challenge.id)); challengeIds.add(challenge.id);
      assert(kinds.includes(challenge.kind)); assert(challenge.target > 0);
      assert(pack.rewards.includes(challenge.cosmeticReward));
      if (pack.role === 'fighter' && challenge.kind === 'parries') {
        assert.equal(live.getPitCurrentFighterDefinition(pack.fighterId, undefined, live.getPitDlcChallengeCombatOptions(challenge, pack.fighterId).trackerTechnique).technique.trigger, 'counter');
      }
      if (pack.role === 'fighter' && challenge.kind === 'technique-hits') {
        assert.notEqual(live.PIT_FIGHTERS[pack.fighterId].technique.contactEffect, 'mark');
      }
    }
  }
  assert.equal(challengeIds.size, 54);
});

test('Tracker’s default Hellhound stays playable without satisfying the archived counter objective', async () => {
  const bundle = await build({
    stdin: { contents: [
      'export * from "./app/game/systems/pitCombat";',
      'export * from "./app/game/systems/pitDlcChallenges";',
      'export * from "./app/game/systems/pitDlcCatalogue";',
    ].join('\n'), resolveDir: process.cwd() },
    bundle: true, write: false, platform: 'node', format: 'esm',
  });
  const live = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const pack = live.getPitDlcPack('tracker');
  const challenge = pack.challenges.find(item => item.id === 'tracker-challenge-2');
  assert.equal(challenge.kind, 'parries');
  assert.equal(live.getPitDlcChallengeAvailability(challenge, 'tracker').available, true);
  let state = live.createPitCombatState('tracker', 'city-hunter', { arenaId: pack.stageIds[0] });
  let session = live.createPitDlcChallengeSession(state, sessionOptions({ installedPackIds: [pack.id, 'pit-city-hunter'] }));
  assert(session);
  for (let guard = 0; guard < 20000 && state.phase !== 'match-over'; guard++) {
    const [attacker, defender] = state.fighters;
    const distance = defender.x - attacker.x;
    let input = {};
    if (Math.abs(distance) > 72) input = distance > 0 ? { right: true } : { left: true };
    else if (attacker.phase === 'idle' && defender.phase !== 'knockdown' && !defender.wakeInvulnerabilityFrames) {
      input = { attack: session.techniqueHits < challenge.target ? 'technique' : 'heavy' };
    }
    state = live.stepPitCombat(state, [input, {}]);
    session = live.recordPitDlcChallengeFrame(session, state);
  }
  assert.equal(state.matchWinnerId, 'tracker');
  assert(session.techniqueHits >= 3);
  const completion = live.finishPitDlcChallenges(session, state, live.createPitDlcProgress(owner));
  assert.equal(session.parries, 0);
  assert(!completion.unlockedChallengeIds.includes('tracker-challenge-2'));
  assert(!completion.unlockedCosmeticIds.includes('tracker-cosmetic-2'));
});
