import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const C = qa.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const W = qa.load('app/game/systems/homeworldOpenWorldV225.ts');
const E = qa.load('app/game/systems/endgameV213.ts');
const S = qa.load('app/game/save.ts');
const owner = '2026-12-08T10:00:00.000Z';
const species = 'camp-pillar-jungle-2-1';

function departure(reserveCeded = true) {
  const save = S.defaultSave(owner);
  save.clanLeaderV212 = { ...save.clanLeaderV212, reserveCeded };
  save.inventory.unlockedGearIds.push('netgun');
  delete save.endgameV213;
  const baseline = C.createTraversalBaselineV236(save, { modelId: 'foot', isMount: false }, { rulesVersion: 2 });
  assert(baseline);
  const checkpoint = { ...C.newTraversalCheckpointV236(baseline, 'reserve-capture-236', 'reserve-lease-236', owner),
    sequence: 1, savedAt: '2026-12-08T10:01:00.000Z', segments: [[0, 0, 4, 1]] };
  assert(C.validTraversalCheckpointV236(checkpoint));
  return { save, checkpoint };
}
function replayCapture(t, captured = [species]) {
  // Control only the terminal replay: settlement, profile isolation, endgame
  // defaults and campaign serialization execute the production implementation.
  t.mock.method(W, 'replayOpenTravelV227', (modelId, baseline, setup) => ({
    ...W.createOpenWorldV225(modelId, { ...baseline, ...setup, expeditions: {} }), captured,
  }));
}

test('V236 first reserve capture creates the deferred registry and persists exactly once', t => {
  replayCapture(t);
  const { save, checkpoint } = departure();
  const original = JSON.stringify(save);
  const plan = C.planTraversalReturnV236(save, checkpoint);
  assert.equal(plan.accepted, true, plan.lines.join(' '));
  assert.equal(JSON.stringify(save), original);
  assert.deepEqual(plan.update.endgameV213, { ...E.emptyEndgameV213(owner), wildReserve: [species] });
  assert.equal(plan.update.homeworldWildsV229.tally.captures, 1);
  const restored = S.normalizeSave(JSON.parse(JSON.stringify({ ...save, ...plan.update })));
  assert.deepEqual(restored.endgameV213.wildReserve, [species]);
  assert.equal(C.planTraversalReturnV236(restored, checkpoint).update, null);
  assert.deepEqual(restored.endgameV213.wildReserve, [species]);
});

test('V236 reserve captures retain existing endgame progression and release without a granted reserve', t => {
  replayCapture(t);
  const { save, checkpoint } = departure();
  save.endgameV213 = { ...E.emptyEndgameV213(owner), wildReserve: ['camp-glass-desert-2-1'], philosopher: true, arenaHunts: 7 };
  const plan = C.planTraversalReturnV236(save, checkpoint);
  assert.equal(plan.accepted, true, plan.lines.join(' '));
  assert.deepEqual(plan.update.endgameV213, { ...save.endgameV213, wildReserve: ['camp-glass-desert-2-1', species] });
  const ungranted = departure(false);
  const release = C.planTraversalReturnV236(ungranted.save, ungranted.checkpoint);
  assert.equal(release.accepted, true, release.lines.join(' '));
  assert.equal(release.update.endgameV213, undefined);
  assert.equal(release.update.homeworldWildsV229.tally.released, 1);
});

test('V236 empty and foreign returns cannot create a reserve registry', t => {
  replayCapture(t, []);
  const { save, checkpoint } = departure();
  assert.equal(C.planTraversalReturnV236(save, checkpoint).update.endgameV213, undefined);
  const foreign = { ...save, createdAt: '2026-12-07T10:00:00.000Z' };
  assert.equal(C.planTraversalReturnV236(foreign, checkpoint).accepted, false);
  assert.equal(foreign.endgameV213, undefined);
});
