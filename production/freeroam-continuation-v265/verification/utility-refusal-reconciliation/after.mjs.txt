/** Existing native rights must stay closed when the utility card exposes a
 * counter service. A catalogue story or an impressive trophy is not a grant. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, stop } from 'esbuild';

const directory = mkdtempSync(join(tmpdir(), 'utility-availability-v265-'));
const bundle = join(directory, 'native.cjs');
let native;
try {
  await build({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as L from './app/game/systems/mobility/ledger';
export * as W from './app/game/systems/homeworldUtilityWorkV263';
export {createTraversalBaselineV236} from './app/game/systems/homeworldTraversalCheckpointV236';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', minify: true,
    outfile: bundle, logLevel: 'silent' });
  native = createRequire(import.meta.url)(bundle);
} finally { stop(); rmSync(directory, { recursive: true, force: true }); }
const { L, W, createTraversalBaselineV236 } = native;
const owner = '2026-12-11T00:00:00.000Z';
function campaign(proof = false) {
  const save = { createdAt: owner, prologue: null,
    profile: { clanMarks: 10000, rankId: proof ? 'elder' : 'blooded', honor: 500 },
    mobilityV1: L.createMobilityLedger(owner), homeworld: { expeditions: {} }, trophies: [] };
  save.mobilityV1.circulationPermit = true;
  if (proof) {
    save.trophies = [{ id: 'existing-ordinary-claim', definitionId: 'trophy-desert-sandmaw',
      missionId: 'desert-sandmaw', difficultyId: 'hunter', score: 9000, claimedAt: owner,
      targetName: 'Colossus', targetKind: 'beast', partId: 'skull', condition: 'intact', quality: 'flawless',
      workshop: { completedActions: ['clean', 'prepare', 'display', 'rite'], bestScore: 100, lastCompletedAt: owner } }];
    save.trophyUsagesV147 = { version: 1, studies: {}, exchanges: [], assignments: { 'existing-ordinary-claim': { usage: 'displayed', site: 'ship', since: owner } } };
    save.homeworld.regionHuntsV1 = { 'pillar-jungle': { outcome: 'trophy-taken', lastOutcome: 'trophy-taken', trophyId: 'region-colossus', attempts: 1, seed: 1, dishonour: 0, lastPlayedAt: owner } };
    save.missionProgress = { 'desert-sandmaw': { status: 'completed', completions: 1 } };
  }
  return save;
}
for (const modelId of ['mobile_forge', 'grand_trophy_hauler']) {
  await test('V265 counter availability never grants, sells or loans ' + modelId, () => {
    for (const proof of [false, true]) {
      const save = campaign(proof), before = JSON.stringify(save);
      for (const order of [{ type: 'buy', expectedCost: 420 }, { type: 'start', loaned: true },
        { type: 'start', loaned: false }, { type: 'repair', expectedCost: 1 }]) {
        const receipt = L.actMobility(save, { ...order, modelId, ownerCreatedAt: owner, expectedRevision: 0 });
        assert.equal(receipt.accepted, false, JSON.stringify({ modelId, proof, order }));
        assert.equal(receipt.state, null, 'a native refusal provides no replacement ledger');
        assert.equal(receipt.clanMarks, save.profile.clanMarks);
      }
      assert.equal(createTraversalBaselineV236(save, { modelId, isMount: false }), null);
      assert.equal(W.utilityWorkPlanV263(save, { modelId, service: 'repair' }).plan, null);
      assert.equal(JSON.stringify(save), before, 'Counter access and denied commands preserve all original evidence');
    }
  });
}
await test('V265 utility entry cannot start either manipulation without its source scene', () => {
  const save = campaign(), bought = L.actMobility(save, { type: 'buy', modelId: 'clan_hoverbike',
    expectedCost: 420, ownerCreatedAt: owner, expectedRevision: 0 });
  assert.ok(bought.accepted, bought.message);
  save.mobilityV1 = bought.state; save.profile.clanMarks = bought.clanMarks;
  save.mobilityV1.owned[0].condition = 62;
  const before = JSON.stringify(save), plan = W.utilityWorkPlanV263(save, { modelId: 'clan_hoverbike', service: 'repair' }).plan;
  assert.ok(plan);
  const receipt = L.actMobility(save, plan.command);
  const observation = { atCounter: true, stationary: true, visible: true, sourceReady: false, localDanger: false, suspended: false };
  assert.equal(W.beginUtilityPaidWorkV263(plan, receipt, observation), null);
  assert.equal(W.beginUtilityInspectionV263(owner, save.mobilityV1.revision, observation), null);
  assert.equal(JSON.stringify(save), before);
});
